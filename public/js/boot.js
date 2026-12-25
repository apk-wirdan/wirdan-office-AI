// Masuk dengan Google (Firebase), lalu sambungkan kantor 3D ke API Worker (D1, R2, Claude).
import {initializeApp} from '../vendor/firebase/firebase-app.js';
import {getAuth, GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut} from '../vendor/firebase/firebase-auth.js';

const $ = i => document.getElementById(i), say = t => { $('lt').textContent = t; };
let auth, started = false;

async function api(path, init = {}) {
  const token = await auth.currentUser?.getIdToken();
  const r = await fetch('/api' + path, {...init, headers: {authorization: 'Bearer ' + token, ...(init.body ? {'content-type': 'application/json'} : {})}});
  if (r.ok) return r;
  const e = await r.json().catch(() => ({}));
  throw {code: e.code || 'http_' + r.status, message: e.message || 'Server tidak menjawab dengan benar'};
}

async function sample(input, o = {}) {
  const messages = typeof input === 'string' ? [{role: 'user', content: input}] : input;
  let r; try { r = await api('/ai', {method: 'POST', signal: o.signal, body: JSON.stringify({messages, tier: o.modelTier || 'default'})}); } catch (e) { throw o.signal?.aborted ? {code: 'aborted'} : e; }
  const rd = r.body.pipeThrough(new TextDecoderStream()).getReader(); let buf = '', text = '', end = null;
  try {
    for (;;) { const {done, value} = await rd.read(); if (done) break; buf += value; const lines = buf.split('\n'); buf = lines.pop();
      for (const l of lines) { if (!l) continue; const m = JSON.parse(l); if (m.t) { text += m.t; o.onText?.({text, delta: m.t}); } else if (m.error) throw m.error; else if (m.done) end = m; } }
  } catch (e) { throw o.signal?.aborted ? {code: 'aborted'} : e; }
  if (!end) throw {code: 'terputus', message: 'sambungan ke server terputus'};
  return {text, truncated: end.truncated};
}

// Antarmuka yang sama dengan versi artifact, sehingga main.js dipakai apa adanya.
const services = (u, me) => ({
  sample,
  // suara AI hanya tersedia bila kunci Google Text-to-Speech dipasang di Worker
  suara: me.suara ? async (teks, suara, laju) => { const r = await (await api('/suara', {method: 'POST', body: JSON.stringify({teks, suara, laju})})).json(); return 'data:audio/mpeg;base64,' + r.audio; } : null,
  user: {id: async () => u.uid},
  db: {collection: () => ({
    get: async () => { const s = await (await api('/state')).json(); const docs = s.projects.map(p => ({id: 'proj-' + p.id, data: () => p})); if (s.brain) docs.push({id: 'brain', data: () => s.brain}); return {docs}; },
    doc: id => ({set: d => api(id === 'brain' ? '/brain' : '/projects/' + encodeURIComponent(id.slice(5)), {method: 'PUT', body: JSON.stringify(d)})})})},
  downloads: {save: async ({filename, data}) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data])); a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }},
});

async function enter(u) {
  if (started) return; started = true; $('google').hidden = true; say('Memeriksa akses…');
  let me; try { me = await (await api('/me')).json(); } catch (e) {
    started = false; await signOut(auth); $('google').hidden = false;
    return say(e.code === 'not_allowed' ? 'Akun ini belum terdaftar di Wirdan Office AI. Minta pemilik menambahkan email Anda.' : 'Gagal masuk: ' + e.message + '.');
  }
  say('Membangun gedung…');
  const s = services(u, me); window.claude = {use: async n => s[n] || null};
  window.KANTOR = {ls: 'wirdan-' + u.uid};
  $('logout').hidden = false; $('logout').onclick = async () => { await signOut(auth); location.reload(); };
  await import('./main.js');
}

try {
  const c = await fetch('/api/config').then(r => r.json());
  if (!c.apiKey || !c.projectId || /^GANTI/.test(c.apiKey + c.projectId)) throw new Error('Firebase belum diatur. Isi FIREBASE_* di wrangler.jsonc.');
  auth = getAuth(initializeApp(c)); auth.languageCode = 'id';
  $('google').onclick = async () => { say('Menunggu Google…'); try { await signInWithPopup(auth, new GoogleAuthProvider()); } catch (e) { say(e.code === 'auth/popup-closed-by-user' || e.code === 'auth/cancelled-popup-request' ? 'Jendela Google ditutup. Coba lagi.' : e.code === 'auth/unauthorized-domain' ? 'Domain ini belum diizinkan di Firebase Authentication.' : e.code === 'auth/popup-blocked' ? 'Browser memblokir jendela Google. Izinkan pop-up, lalu coba lagi.' : 'Gagal masuk. Coba lagi.'); } };
  onAuthStateChanged(auth, u => { if (u) enter(u).catch(() => say('Gedung 3D gagal dimuat. Muat ulang halaman.')); else if (!started) { $('google').hidden = false; if (/Menyiapkan/.test($('lt').textContent)) say('Empat belas karyawan AI menunggu tugas Anda.'); } });
} catch (e) { say(e.message); }
