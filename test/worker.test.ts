import { readFileSync } from "node:fs";
import { SignJWT, exportJWK, generateKeyPair } from "jose";
import { afterAll, beforeAll, beforeEach, expect, test, vi } from "vitest";
import { getPlatformProxy } from "wrangler";
import type { Env } from "../src/env";
import worker from "../src/index";

const PROJECT = "uji";
let proxy: Awaited<ReturnType<typeof getPlatformProxy<Env>>>, env: Env, key: CryptoKey, bad: CryptoKey;
let pending: Promise<unknown>[] = [], sent: any = null, stop = "end_turn", apiStatus = 200;
const ctx = { waitUntil: (p: Promise<unknown>) => void pending.push(p), passThroughOnException() {} } as unknown as ExecutionContext;

const sse = () => [
  { type: "message_start", message: { id: "m", type: "message", role: "assistant", model: "x", content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: 100, output_tokens: 1 } } },
  { type: "content_block_start", index: 0, content_block: { type: "text", text: "" } },
  { type: "content_block_delta", index: 0, delta: { type: "text_delta", text: "Halo " } },
  { type: "content_block_delta", index: 0, delta: { type: "text_delta", text: "Pemilik" } },
  { type: "content_block_stop", index: 0 },
  { type: "message_delta", delta: { stop_reason: stop, stop_sequence: null }, usage: { output_tokens: 50 } },
  { type: "message_stop" },
].map((e) => `event: ${e.type}\ndata: ${JSON.stringify(e)}\n\n`).join("");

beforeAll(async () => {
  proxy = await getPlatformProxy<Env>({ persist: false });
  env = { ...proxy.env, FIREBASE_PROJECT_ID: PROJECT, ALLOWED_EMAILS: "bos@contoh.id, @tim.id", ANTHROPIC_API_KEY: "uji", DAILY_TOKEN_LIMIT: "300" };
  for (const q of readFileSync("migrations/0001_awal.sql", "utf8").replace(/--.*$/gm, "").split(";").map((s) => s.trim()).filter(Boolean)) await env.DB.prepare(q).run();
  const pair = await generateKeyPair("RS256"); key = pair.privateKey; bad = (await generateKeyPair("RS256")).privateKey;
  const jwk = { ...(await exportJWK(pair.publicKey)), kid: "k", alg: "RS256", use: "sig" };
  vi.stubGlobal("fetch", async (u: any, init: any) => {
    const url = String(u.url ?? u);
    if (url.includes("www.googleapis.com")) return Response.json({ keys: [jwk] });
    if (url.includes("api.anthropic.com")) { sent = JSON.parse(init.body); return apiStatus === 200 ? new Response(sse(), { headers: { "content-type": "text/event-stream" } }) : Response.json({ type: "error", error: { type: "authentication_error", message: "x" } }, { status: apiStatus }); }
    if (url.includes("texttospeech")) { sent = JSON.parse(init.body); return Response.json({ audioContent: "QUJD" }); }
    throw new Error("panggilan tak terduga: " + url);
  });
});
afterAll(() => proxy.dispose());
beforeEach(() => { pending = []; stop = "end_turn"; apiStatus = 200; });

const token = (sub: string, email: string, o: { aud?: string; k?: CryptoKey; provider?: string; verified?: boolean; exp?: string } = {}) =>
  new SignJWT({ email, email_verified: o.verified ?? true, firebase: { sign_in_provider: o.provider ?? "google.com" } })
    .setProtectedHeader({ alg: "RS256", kid: "k" }).setSubject(sub).setIssuedAt().setIssuer(`https://securetoken.google.com/${o.aud ?? PROJECT}`).setAudience(o.aud ?? PROJECT).setExpirationTime(o.exp ?? "1h").sign(o.k ?? key);
const call = async (path: string, t?: string, method = "GET", body?: unknown) =>
  worker.fetch!(new Request("https://x/api" + path, { method, headers: t ? { authorization: "Bearer " + t } : {}, body: body === undefined ? undefined : JSON.stringify(body) }) as any, env, ctx);

test("menolak token yang tidak sah", async () => {
  expect((await call("/me")).status).toBe(401);
  expect((await call("/me", await token("a", "bos@contoh.id", { k: bad }))).status).toBe(401);
  expect((await call("/me", await token("a", "bos@contoh.id", { aud: "lain" }))).status).toBe(401);
  expect((await call("/me", await token("a", "bos@contoh.id", { exp: "-1h" }))).status).toBe(401);
  expect((await call("/me", await token("a", "bos@contoh.id", { provider: "password" }))).status).toBe(403);
  expect((await call("/me", await token("a", "bos@contoh.id", { verified: false }))).status).toBe(403);
  expect((await call("/me", await token("a", "asing@contoh.id"))).status).toBe(403);
  const list = env.ALLOWED_EMAILS; env.ALLOWED_EMAILS = undefined;
  expect((await call("/me", await token("a", "bos@contoh.id"))).status).toBe(403);
  env.ALLOWED_EMAILS = list;
});

test("proyek tersimpan di D1 dan R2, terpisah per pengguna", async () => {
  const a = await token("a", "bos@contoh.id"), b = await token("b", "rekan@tim.id");
  expect((await call("/me", a)).status).toBe(200); expect((await call("/me", b)).status).toBe(200);
  const p = { id: "p1", title: "Uji", status: "menunggu", created: 1, step: null, files: [{ by: "riset", name: "PRD_uji.md", content: "satu" }, { by: "build", name: "index.html", content: "<html>1</html>" }] };
  expect((await call("/projects/p1", a, "PUT", p)).status).toBe(200);
  p.files[1].content = "<html>2</html>";
  expect((await call("/projects/p1", a, "PUT", p)).status).toBe(200);
  expect((await call("/brain", a, "PUT", { brand: "Wirdan Office AI" })).status).toBe(200);
  expect(await (await call("/state", a)).json()).toEqual({ brain: { brand: "Wirdan Office AI" }, projects: [p] });
  expect(await (await call("/state", b)).json()).toEqual({ brain: null, projects: [] });
  expect((await env.FILES.list()).objects.length).toBe(2); // versi lama dibersihkan
  expect((await call("/projects/p1", a, "PUT", { ...p, files: [{ by: "x", name: "../y", content: "" }] })).status).toBe(400);
});

test("Claude dialirkan, dihitung, dan dibatasi per hari", async () => {
  const a = await token("a", "bos@contoh.id"), ask = { messages: [{ role: "user", content: "Halo" }], tier: "complex" };
  const lines = async (r: Response) => { const t = await r.text(); await Promise.all(pending); return t.trim().split("\n").map((l) => JSON.parse(l)); };
  expect(await lines(await call("/ai", a, "POST", ask) as any)).toEqual([{ t: "Halo " }, { t: "Pemilik" }, { done: true, truncated: false }]);
  expect(sent).toMatchObject({ model: "claude-opus-5-6", output_config: { effort: "high" }, stream: true });
  stop = "max_tokens"; expect((await lines(await call("/ai", a, "POST", ask) as any)).at(-1)).toEqual({ done: true, truncated: true });
  const r = await call("/ai", a, "POST", ask); expect(r.status).toBe(429); expect(((await r.json()) as any).code).toBe("daily_limit");
  expect((await call("/ai", a, "POST", { messages: [] })).status).toBe(400);
  const b = await token("b", "rekan@tim.id");
  stop = "refusal"; expect((await lines(await call("/ai", b, "POST", ask) as any)).at(-1).error.code).toBe("refusal");
  apiStatus = 401; expect((await lines(await call("/ai", b, "POST", ask) as any)).at(-1).error.code).toBe("setup");
});

test("lampiran gambar dan PDF diteruskan, isi asing ditolak", async () => {
  const c = await token("c", "rekan3@tim.id"); await call("/me", c);
  const img = { type: "image", source: { type: "base64", media_type: "image/png", data: "QUJD" } }, pdf = { type: "document", source: { type: "base64", media_type: "application/pdf", data: "QUJD" } };
  const ask = (content: unknown) => call("/ai", c, "POST", { messages: [{ role: "user", content }] });
  const r = await ask([pdf, img, { type: "text", text: "Ringkas" }]); await r.text(); await Promise.all(pending);
  expect(r.status).toBe(200);
  expect(sent.messages[0].content).toEqual([{ ...pdf, cache_control: { type: "ephemeral" } }, img, { type: "text", text: "Ringkas" }]);
  expect((await ask([{ type: "document", source: { type: "url", url: "https://x" } }])).status).toBe(400);
  expect((await ask([{ type: "tool_result", text: "x" }])).status).toBe(400);
  expect((await ask([])).status).toBe(400);
});

test("suara AI opsional", async () => {
  const d = await token("d", "rekan4@tim.id");
  expect(((await (await call("/me", d)).json()) as any).suara).toBe(false);
  expect((await call("/suara", d, "POST", { teks: "Halo" })).status).toBe(503);
  env.GOOGLE_TTS_API_KEY = "uji";
  expect(((await (await call("/me", d)).json()) as any).suara).toBe(true);
  expect(await (await call("/suara", d, "POST", { teks: "Halo", suara: "pria", laju: 1.1 })).json()).toEqual({ audio: "QUJD" });
  expect(sent.voice).toEqual({ languageCode: "id-ID", name: "id-ID-Wavenet-B" });
  expect((await call("/suara", d, "POST", { teks: "" })).status).toBe(400);
  env.GOOGLE_TTS_API_KEY = undefined;
});
