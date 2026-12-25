import type { Env } from "./env";
import { ApiError } from "./errors";
import { addUsage, checkBudget } from "./store";

interface Msg { role: "user" | "assistant"; content: string }
interface GeminiChunk {
  candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] }; finishReason?: string }[];
  usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number; thoughtsTokenCount?: number; totalTokenCount?: number };
}

const MAX_CHARS = 600_000;
const REFUSAL = new Set(["SAFETY", "PROHIBITED_CONTENT", "BLOCKLIST", "SPII"]);

function parse(b: unknown): Msg[] {
  const { messages } = (b ?? {}) as { messages?: { role: string; content: unknown }[] };
  const ok = Array.isArray(messages) && messages.length > 0 && messages.length <= 100 && messages.at(-1)?.role === "user" &&
    messages.every((m) => (m?.role === "user" || m?.role === "assistant") && typeof m.content === "string" && m.content.length > 0) &&
    messages.reduce((n, m) => n + (m.content as string).length, 0) <= MAX_CHARS;
  if (!ok) throw new ApiError(400, "invalid", "Pesan ke karyawan AI tidak valid");
  return messages as Msg[];
}

function explainStatus(status: number) {
  if (status === 401 || status === 403) return { code: "setup", message: "GEMINI_API_KEY salah atau tidak memiliki izin" };
  if (status === 429) return { code: "rate_limited", message: "Batas pemakaian Gemini tercapai. Tunggu sebentar lalu coba lagi" };
  if (status >= 500) return { code: "gemini_error", message: "Gemini sedang sibuk. Coba lagi sebentar" };
  return { code: "gemini_error", message: "Gemini menolak permintaan. Periksa GEMINI_MODEL dan pengaturan API" };
}

/** Meneruskan jawaban Gemini sebagai NDJSON: {t} potongan teks, {ping}, {done, truncated}, atau {error}. */
export async function chat(env: Env, ctx: ExecutionContext, uid: string, body: unknown): Promise<Response> {
  const messages = parse(body);
  if (!env.GEMINI_API_KEY) throw new ApiError(503, "setup", "GEMINI_API_KEY belum dipasang di Worker");
  await checkBudget(env, uid);

  const model = env.GEMINI_MODEL || "gemini-4-neon";
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:streamGenerateContent?alt=sse`;
  const payload = {
    contents: messages.map((m) => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.content }] })),
    generationConfig: { maxOutputTokens: 65_536 },
  };

  const { readable, writable } = new TransformStream<Uint8Array, Uint8Array>();
  const w = writable.getWriter(), enc = new TextEncoder(), ac = new AbortController();
  const send = (o: unknown) => w.write(enc.encode(JSON.stringify(o) + "\n"));
  w.closed.catch(() => ac.abort());

  ctx.waitUntil((async () => {
    let tokens = 0, chars = 0, finishReason = "";
    const ping = setInterval(() => void send({ ping: 1 }).catch(() => {}), 10_000);
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "content-type": "application/json", "x-goog-api-key": env.GEMINI_API_KEY! },
        body: JSON.stringify(payload),
        signal: ac.signal,
      });
      if (!res.ok) {
        const errText = await res.text().catch(() => "");
        console.error("gemini", res.status, errText.slice(0, 500));
        await send({ error: explainStatus(res.status) }).catch(() => {});
        return;
      }
      if (!res.body) throw new Error("Respons streaming kosong");

      const reader = res.body.getReader(), dec = new TextDecoder();
      let buf = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        const lines = buf.split("\n");
        buf = lines.pop() ?? "";
        for (const raw of lines) {
          const line = raw.trim();
          if (!line.startsWith("data:")) continue;
          const data = line.slice(5).trim();
          if (!data || data === "[DONE]") continue;
          const ev = JSON.parse(data) as GeminiChunk;
          const u = ev.usageMetadata;
          if (u) tokens = u.totalTokenCount ?? ((u.promptTokenCount ?? 0) + (u.candidatesTokenCount ?? 0) + (u.thoughtsTokenCount ?? 0));
          const c = ev.candidates?.[0];
          if (c?.finishReason) finishReason = c.finishReason;
          for (const p of c?.content?.parts ?? []) {
            if (!p.thought && typeof p.text === "string" && p.text.length > 0) {
              chars += p.text.length;
              await send({ t: p.text });
            }
          }
        }
      }

      if (REFUSAL.has(finishReason)) await send({ error: { code: "refusal", message: "Gemini menolak mengerjakan permintaan ini. Ubah targetnya" } });
      else if (finishReason === "MAX_TOKENS" && !chars) await send({ error: { code: "too_long", message: "Tugas terlalu besar. Coba target yang lebih kecil" } });
      else await send({ done: true, truncated: finishReason === "MAX_TOKENS" });
    } catch (e) {
      if (!ac.signal.aborted) {
        console.error("gemini", e instanceof Error ? e.message : e);
        await send({ error: { code: "network", message: "Gemini tidak bisa dihubungi" } }).catch(() => {});
      }
    } finally {
      clearInterval(ping);
      await w.close().catch(() => {});
      await addUsage(env, uid, tokens || Math.ceil(chars / 3));
    }
  })());

  return new Response(readable, { headers: { "content-type": "application/x-ndjson; charset=utf-8", "cache-control": "no-store" } });
}
