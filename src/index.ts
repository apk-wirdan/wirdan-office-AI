import { chat } from "./ai";
import { authenticate } from "./auth";
import type { Env } from "./env";
import { ApiError } from "./errors";
import { speak } from "./suara";
import { loadState, saveBrain, saveProject, touchUser } from "./store";

const json = (data: unknown, status = 200) => Response.json(data, { status, headers: { "cache-control": "no-store" } });
const MAX_BODY = 8_000_000;

async function readBody(req: Request): Promise<unknown> {
  const text = await req.text();
  if (text.length > MAX_BODY) throw new ApiError(413, "too_large", "Data terlalu besar");
  try { return JSON.parse(text); } catch { throw new ApiError(400, "invalid", "JSON tidak valid"); }
}

async function route(req: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
  const path = new URL(req.url).pathname, key = `${req.method} ${path}`;
  // Konfigurasi web Firebase memang bersifat publik.
  if (key === "GET /api/config") return json({ apiKey: env.FIREBASE_API_KEY, authDomain: env.FIREBASE_AUTH_DOMAIN, projectId: env.FIREBASE_PROJECT_ID });

  const user = await authenticate(req, env);
  if (key === "GET /api/me") { await touchUser(env, user); return json({ id: user.id, name: user.name, suara: !!env.GOOGLE_TTS_API_KEY }); }
  if (key === "GET /api/state") return json(await loadState(env, user.id));
  if (key === "PUT /api/brain") { await saveBrain(env, user.id, await readBody(req)); return json({ ok: true }); }
  if (key === "POST /api/ai") return chat(env, ctx, user.id, await readBody(req));
  if (key === "POST /api/suara") return json(await speak(env, user.id, await readBody(req)));
  const project = path.match(/^\/api\/projects\/([\w-]{1,60})$/)?.[1];
  if (project && req.method === "PUT") { await saveProject(env, user.id, project, await readBody(req)); return json({ ok: true }); }
  throw new ApiError(404, "not_found", "Alamat tidak ditemukan");
}

export default {
  async fetch(req, env, ctx) {
    try { return await route(req, env, ctx); } catch (e) {
      if (e instanceof ApiError) return json({ code: e.code, message: e.message }, e.status);
      console.error(e);
      return json({ code: "internal", message: "Terjadi gangguan di server" }, 500);
    }
  },
} satisfies ExportedHandler<Env>;
