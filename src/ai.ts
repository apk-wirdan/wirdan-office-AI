import Anthropic from "@anthropic-ai/sdk";
import type { Env } from "./env";
import { ApiError } from "./errors";
import { addUsage, checkBudget } from "./store";

// CEO dan Builder memakai "complex", sesuai anjuran README paket karyawan.
const EFFORT = { quick: "low", default: "medium", complex: "high" } as const;
type Tier = keyof typeof EFFORT;
const MAX_CHARS = 600_000, MAX_FILES = 20;
type Block = Anthropic.Beta.BetaContentBlockParam;

/** Isi pesan boleh teks biasa, atau gabungan teks, gambar, dan PDF dari lampiran Pemilik. */
function content(c: unknown, count: { chars: number; files: number }): string | Block[] | null {
  if (typeof c === "string") { count.chars += c.length; return c || null; }
  if (!Array.isArray(c) || !c.length || c.length > 60) return null;
  const out: Block[] = [];
  for (const b of c as { type?: string; text?: unknown; source?: { type?: string; media_type?: string; data?: unknown } }[]) {
    if (b?.type === "text" && typeof b.text === "string" && b.text) { count.chars += b.text.length; out.push({ type: "text", text: b.text }); continue; }
    const s = b?.source;
    if (s?.type !== "base64" || typeof s.data !== "string" || !/^[A-Za-z0-9+/]+={0,2}$/.test(s.data)) return null;
    count.files++;
    if (b.type === "image" && /^image\/(png|jpeg|webp|gif)$/.test(s.media_type ?? "")) out.push({ type: "image", source: { type: "base64", media_type: s.media_type as "image/png", data: s.data } });
    else if (b.type === "document" && s.media_type === "application/pdf") out.push({ type: "document", source: { type: "base64", media_type: "application/pdf", data: s.data } });
    else return null;
  }
  // PDF dibaca oleh analis lalu QA; cache membuat pembacaan kedua jauh lebih murah.
  const pdf = out.findLast((b) => b.type === "document");
  if (pdf) (pdf as Anthropic.Beta.BetaRequestDocumentBlock).cache_control = { type: "ephemeral" };
  return out;
}

function parse(b: unknown): { messages: Anthropic.Beta.BetaMessageParam[]; tier: Tier } {
  const { messages, tier } = (b ?? {}) as { messages?: { role: string; content: unknown }[]; tier?: string };
  const count = { chars: 0, files: 0 }, clean: Anthropic.Beta.BetaMessageParam[] = [];
  let ok = Array.isArray(messages) && messages.length > 0 && messages.length <= 100 && messages.at(-1)?.role === "user";
  if (ok) for (const m of messages!) {
    const c = m?.role === "user" ? content(m.content, count) : m?.role === "assistant" && typeof m.content === "string" ? content(m.content, count) : null;
    if (!c) { ok = false; break; }
    clean.push({ role: m.role as "user" | "assistant", content: c });
  }
  if (!ok || count.chars > MAX_CHARS || count.files > MAX_FILES) throw new ApiError(400, "invalid", "Pesan ke karyawan AI tidak valid atau terlalu besar");
  return { messages: clean, tier: tier && tier in EFFORT ? (tier as Tier) : "default" };
}

function explain(e: unknown) {
  if (e instanceof Anthropic.AuthenticationError) return { code: "setup", message: "ANTHROPIC_API_KEY salah atau sudah dicabut" };
  if (e instanceof Anthropic.RateLimitError) return { code: "rate_limited", message: "Batas pemakaian Claude tercapai" };
  if (e instanceof Anthropic.APIConnectionError) return { code: "network", message: "Claude tidak bisa dihubungi" };
  if (e instanceof Anthropic.APIError) return { code: "claude_error", message: e.status && e.status >= 500 ? "Claude sedang sibuk" : "Claude menolak permintaan. Periksa saldo dan pengaturan API" };
  return { code: "internal", message: "Terjadi gangguan di server" };
}

/** Meneruskan jawaban Claude sebagai NDJSON: {t} potongan teks, {ping}, {done, truncated}, atau {error}. */
export async function chat(env: Env, ctx: ExecutionContext, uid: string, body: unknown): Promise<Response> {
  const { messages, tier } = parse(body);
  if (!env.ANTHROPIC_API_KEY) throw new ApiError(503, "setup", "ANTHROPIC_API_KEY belum dipasang di Worker");
  await checkBudget(env, uid);

  const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });
  const stream = client.beta.messages.stream({
    model: env.CLAUDE_MODEL,
    max_tokens: 32_000,
    output_config: { effort: EFFORT[tier] },
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default", // bila ditolak pengaman, dicoba lagi di model cadangan
    messages,
  });

  const { readable, writable } = new TransformStream<Uint8Array, Uint8Array>();
  const w = writable.getWriter(), enc = new TextEncoder();
  const send = (o: unknown) => w.write(enc.encode(JSON.stringify(o) + "\n"));
  w.closed.catch(() => stream.abort()); // halaman ditutup atau tombol Hentikan

  ctx.waitUntil((async () => {
    let input = 0, output = 0, chars = 0;
    const ping = setInterval(() => void send({ ping: 1 }).catch(() => {}), 10_000);
    try {
      for await (const ev of stream) {
        if (ev.type === "message_start") { const u = ev.message.usage; input = u.input_tokens + (u.cache_creation_input_tokens ?? 0) + (u.cache_read_input_tokens ?? 0); }
        else if (ev.type === "message_delta") output = ev.usage.output_tokens;
        else if (ev.type === "content_block_delta" && ev.delta.type === "text_delta") { chars += ev.delta.text.length; await send({ t: ev.delta.text }); }
      }
      const { stop_reason } = await stream.finalMessage();
      if (stop_reason === "refusal") await send({ error: { code: "refusal", message: "Claude menolak mengerjakan permintaan ini. Ubah targetnya" } });
      else if (stop_reason === "max_tokens" && !chars) await send({ error: { code: "too_long", message: "Tugas terlalu besar. Coba target yang lebih kecil" } });
      else await send({ done: true, truncated: stop_reason === "max_tokens" });
    } catch (e) {
      console.error("claude", e instanceof Error ? e.message : e);
      await send({ error: explain(e) }).catch(() => {});
    } finally {
      clearInterval(ping);
      await w.close().catch(() => {});
      await addUsage(env, uid, input + (output || Math.ceil(chars / 3))); // saat dihentikan, keluaran diperkirakan
    }
  })());
  return new Response(readable, { headers: { "content-type": "application/x-ndjson; charset=utf-8", "cache-control": "no-store" } });
}
