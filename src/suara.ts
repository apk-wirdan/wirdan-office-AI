import type { Env } from "./env";
import { ApiError } from "./errors";
import { addUsage, checkBudget } from "./store";

const VOICE = { wanita: "id-ID-Wavenet-A", pria: "id-ID-Wavenet-B" } as const;

/** Mengubah naskah menjadi MP3 lewat Google Cloud Text-to-Speech. Hanya aktif bila GOOGLE_TTS_API_KEY dipasang. */
export async function speak(env: Env, uid: string, body: unknown): Promise<{ audio: string }> {
  const { teks, suara, laju } = (body ?? {}) as { teks?: unknown; suara?: unknown; laju?: unknown };
  if (typeof teks !== "string" || !teks.trim()) throw new ApiError(400, "invalid", "Naskah suara kosong");
  if (new TextEncoder().encode(teks).length > 4800) throw new ApiError(400, "too_long", "Naskah suara terlalu panjang. Maksimal sekitar 4.800 huruf");
  if (!env.GOOGLE_TTS_API_KEY) throw new ApiError(503, "setup", "GOOGLE_TTS_API_KEY belum dipasang di Worker");
  await checkBudget(env, uid);
  const rate = typeof laju === "number" && laju >= 0.5 && laju <= 1.5 ? laju : 1;
  const r = await fetch("https://texttospeech.googleapis.com/v1/text:synthesize", {
    method: "POST",
    headers: { "content-type": "application/json", "x-goog-api-key": env.GOOGLE_TTS_API_KEY },
    body: JSON.stringify({ input: { text: teks }, voice: { languageCode: "id-ID", name: VOICE[suara === "pria" ? "pria" : "wanita"] }, audioConfig: { audioEncoding: "MP3", speakingRate: rate } }),
  }).catch(() => { throw new ApiError(502, "network", "Layanan suara tidak bisa dihubungi"); });
  if (!r.ok) {
    console.error("tts", r.status, (await r.text()).slice(0, 300));
    throw new ApiError(502, r.status === 429 ? "rate_limited" : "setup", r.status === 429 ? "Batas pemakaian layanan suara tercapai" : "Layanan suara menolak permintaan. Periksa GOOGLE_TTS_API_KEY dan pastikan Cloud Text-to-Speech API aktif");
  }
  const { audioContent } = (await r.json()) as { audioContent?: string };
  if (!audioContent) throw new ApiError(502, "internal", "Layanan suara tidak mengirim audio");
  await addUsage(env, uid, teks.length); // ikut dihitung dalam batas harian
  return { audio: audioContent };
}
