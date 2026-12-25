// Pembaca dan penulis ZIP kecil, dipakai untuk .docx, .xlsx, dan .pptx.
const T = new Uint32Array(256).map((_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
const crc = b => { let c = ~0; for (let i = 0; i < b.length; i++) c = T[(c ^ b[i]) & 255] ^ (c >>> 8); return ~c >>> 0; };
const enc = new TextEncoder(), dec = new TextDecoder();

/** files: {nama: string | Uint8Array} → Uint8Array */
export function zip(files) {
  const parts = [], dir = []; let at = 0, dirLen = 0;
  for (const [name, v] of Object.entries(files)) {
    const n = enc.encode(name), d = typeof v === 'string' ? enc.encode(v) : v, c = crc(d);
    const h = new DataView(new ArrayBuffer(30)); h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x800, true); h.setUint16(12, 0x21, true); h.setUint32(14, c, true); h.setUint32(18, d.length, true); h.setUint32(22, d.length, true); h.setUint16(26, n.length, true);
    const e = new DataView(new ArrayBuffer(46)); e.setUint32(0, 0x02014b50, true); e.setUint16(4, 20, true); e.setUint16(6, 20, true); e.setUint16(8, 0x800, true); e.setUint16(14, 0x21, true); e.setUint32(16, c, true); e.setUint32(20, d.length, true); e.setUint32(24, d.length, true); e.setUint16(28, n.length, true); e.setUint32(42, at, true);
    parts.push(new Uint8Array(h.buffer), n, d); dir.push(new Uint8Array(e.buffer), n); at += 30 + n.length + d.length; dirLen += 46 + n.length;
  }
  const z = new DataView(new ArrayBuffer(22)), k = Object.keys(files).length; z.setUint32(0, 0x06054b50, true); z.setUint16(8, k, true); z.setUint16(10, k, true); z.setUint32(12, dirLen, true); z.setUint32(16, at, true);
  const out = new Uint8Array(at + dirLen + 22); let o = 0; for (const p of [...parts, ...dir, new Uint8Array(z.buffer)]) { out.set(p, o); o += p.length; } return out;
}

const MAX = 60_000_000; // penjaga berkas ZIP yang mengembang berlebihan
async function inflate(b, room) {
  const rd = new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(), out = []; let n = 0;
  for (;;) { const {done, value} = await rd.read(); if (done) break; n += value.length; if (n > room) { rd.cancel(); throw new Error('isi berkas terlalu besar'); } out.push(value); }
  const r = new Uint8Array(n); let o = 0; for (const p of out) { r.set(p, o); o += p.length; } return r;
}
/** Membaca berkas yang namanya cocok dengan `want`, hasilnya {nama: teks}. */
export async function unzip(bytes, want) {
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength); let e = bytes.length - 22; while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw new Error('berkas rusak atau bukan format Office modern');
  const out = {}; let p = v.getUint32(e + 16, true), room = MAX;
  for (let i = v.getUint16(e + 10, true); i > 0; i--) {
    if (v.getUint32(p, true) !== 0x02014b50) throw new Error('berkas rusak');
    const how = v.getUint16(p + 10, true), size = v.getUint32(p + 20, true), nl = v.getUint16(p + 28, true), at = v.getUint32(p + 42, true), name = dec.decode(bytes.subarray(p + 46, p + 46 + nl));
    if (want.test(name)) { const s = at + 30 + v.getUint16(at + 26, true) + v.getUint16(at + 28, true), raw = bytes.subarray(s, s + size), d = how ? await inflate(raw, room) : raw; room -= d.length; out[name] = dec.decode(d); }
    p += 46 + nl + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
  }
  return out;
}
