import Anthropic from "@anthropic-ai/sdk";
import type { Env } from "./env";
import { ApiError } from "./errors";
import { addUsage, checkBudget } from "./store";

// CEO dan Builder memakai "complex", sesuai anjuran README paket karyawan.
const EFFORT = { quick: "low", default: "medium", complex: "high" } as const;
type Tier = keyof typeof EFFORT;
const MAX_CHARS = 600_000;

function parse(b: unknown): { messages: Anthropic.Beta.BetaMessageParam[]; tier: Tier } {
  const { messages, tier } = (b ?? {}) as { messages?: { role: string; content: unknown }[]; tier?: string };
  const ok = Array.isArray(messages) && messages.length > 0 && messages.length <= 100 && messages.at(-1)?.role === "user" &&
    messages.every((m) => (m?.role === "user" || m?.role === "assistant") && typeof m.content === "string" && m.content.length > 0) &&
    messages.reduce((n, m) => n + (m.content as string).length, 0) <= MAX_CHARS;
  if (!ok) throw new ApiError(400, "invalid", "Pesan ke karyawan AI tidak valid");
  return { messages: messages as Anthropic.Beta.BetaMessageParam[], tier: tier && tier in EFFORT ? (tier as Tier) : "default" };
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
