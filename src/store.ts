import type { Env } from "./env";
import { ApiError } from "./errors";

interface OfficeFile { by: string; name: string; content: string }
interface Project { id: string; title: string; status: string; created: number; files: OfficeFile[]; [k: string]: unknown }

const MAX_FILE = 1_000_000;

export async function touchUser(env: Env, u: { id: string; email: string; name: string | null }) {
  const now = Date.now();
  await env.DB.prepare(
    "INSERT INTO users (id, email, name, created_at, last_seen) VALUES (?1, ?2, ?3, ?4, ?4) ON CONFLICT(id) DO UPDATE SET email = ?2, name = ?3, last_seen = ?4",
  ).bind(u.id, u.email, u.name, now).run();
}

export async function saveBrain(env: Env, uid: string, body: unknown) {
  if (!body || typeof body !== "object" || Array.isArray(body)) throw new ApiError(400, "invalid", "Company Brain tidak valid");
  const data = JSON.stringify(Object.fromEntries(Object.entries(body).map(([k, v]) => [k.slice(0, 40), String(v).slice(0, 2000)]).slice(0, 40)));
  await env.DB.prepare("INSERT INTO brains (user_id, data, updated_at) VALUES (?1, ?2, ?3) ON CONFLICT(user_id) DO UPDATE SET data = ?2, updated_at = ?3")
    .bind(uid, data, Date.now()).run();
}

function parseProject(id: string, b: unknown): Project {
  const p = b as Project;
  const ok = p && typeof p === "object" && p.id === id && /^[\w-]{1,60}$/.test(id) && typeof p.title === "string" && typeof p.status === "string" &&
    Number.isFinite(p.created) && Array.isArray(p.files) && p.files.length <= 60 &&
    p.files.every((f) => f && typeof f.name === "string" && /^[\w.-]{1,120}$/.test(f.name) && typeof f.by === "string" && typeof f.content === "string" && f.content.length <= MAX_FILE) &&
    new Set(p.files.map((f) => f.name)).size === p.files.length;
  if (!ok) throw new ApiError(400, "invalid", "Data proyek tidak valid");
  return p;
}

const sha256 = async (s: string) =>
  [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map((x) => x.toString(16).padStart(2, "0")).join("");

/** Berkas ditulis ke R2 lebih dulu dengan nama sesuai isinya, baru daftarnya diganti di D1 dalam satu transaksi. */
export async function saveProject(env: Env, uid: string, id: string, body: unknown) {
  const { files, ...meta } = parseProject(id, body);
  const old = new Set((await env.DB.prepare("SELECT r2_key FROM files WHERE user_id = ? AND project_id = ?").bind(uid, id).all<{ r2_key: string }>()).results.map((r) => r.r2_key));
  const rows = await Promise.all(files.map(async (f) => ({ ...f, key: `users/${uid}/projects/${id}/${await sha256(f.content)}/${f.name}` })));
  for (const f of rows) if (!old.has(f.key)) await env.FILES.put(f.key, f.content, { httpMetadata: { contentType: "text/plain; charset=utf-8" } });
  await env.DB.batch([
    env.DB.prepare(
      "INSERT INTO projects (user_id, id, title, status, data, created_at, updated_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7) ON CONFLICT(user_id, id) DO UPDATE SET title = ?3, status = ?4, data = ?5, updated_at = ?7",
    ).bind(uid, id, meta.title.slice(0, 200), meta.status.slice(0, 30), JSON.stringify(meta), meta.created, Date.now()),
    env.DB.prepare("DELETE FROM files WHERE user_id = ? AND project_id = ?").bind(uid, id),
    ...rows.map((f, i) => env.DB.prepare("INSERT INTO files (user_id, project_id, name, author, position, r2_key) VALUES (?, ?, ?, ?, ?, ?)").bind(uid, id, f.name, f.by, i, f.key)),
  ]);
  const keep = new Set(rows.map((f) => f.key));
  const stale = [...old].filter((k) => !keep.has(k));
  if (stale.length) await env.FILES.delete(stale);
}

export async function loadState(env: Env, uid: string) {
  const brain = await env.DB.prepare("SELECT data FROM brains WHERE user_id = ?").bind(uid).first<{ data: string }>();
  const list = (await env.DB.prepare("SELECT id, data FROM projects WHERE user_id = ? ORDER BY created_at DESC LIMIT 30").bind(uid).all<{ id: string; data: string }>()).results;
  const projects = [];
  for (const row of list) {
    const files = (await env.DB.prepare("SELECT name, author, r2_key FROM files WHERE user_id = ? AND project_id = ? ORDER BY position").bind(uid, row.id).all<{ name: string; author: string; r2_key: string }>()).results;
    projects.push({
      ...JSON.parse(row.data),
      files: await Promise.all(files.map(async (f) => {
        const obj = await env.FILES.get(f.r2_key);
        if (!obj) throw new ApiError(500, "file_missing", `Berkas ${f.name} tidak ditemukan di R2`);
        return { by: f.author, name: f.name, content: await obj.text() };
      })),
    });
  }
  return { brain: brain ? JSON.parse(brain.data) : null, projects };
}

const today = () => new Date().toISOString().slice(0, 10);
export async function checkBudget(env: Env, uid: string) {
  const row = await env.DB.prepare("SELECT tokens FROM usage WHERE user_id = ? AND day = ?").bind(uid, today()).first<{ tokens: number }>();
  if ((row?.tokens ?? 0) >= Number(env.DAILY_TOKEN_LIMIT)) throw new ApiError(429, "daily_limit", "Batas token harian kantor sudah habis. Lanjutkan besok atau naikkan DAILY_TOKEN_LIMIT");
}
export async function addUsage(env: Env, uid: string, tokens: number) {
  await env.DB.prepare("INSERT INTO usage (user_id, day, calls, tokens) VALUES (?1, ?2, 1, ?3) ON CONFLICT(user_id, day) DO UPDATE SET calls = calls + 1, tokens = tokens + ?3").bind(uid, today(), tokens).run();
}
