// Gedung, ruangan, perabot, dan lingkungan luar.
import * as THREE from 'three';
import {Builder, MAT} from './build.js';
import {SCREENS, textTex} from './screens.js';

export const FH = 3.7; // tinggi lantai
const W = '#f7f5f1', WOOD = '#c98f58', WOOD2 = '#a86f3f', DARK = '#262b3b', STEEL = '#aeb6c4', LEAF = ['#3f9a57', '#56b36a', '#2f7f4c', '#79c66f'];
let sd = 11; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647, pick = a => a[R() * a.length | 0];

export const ROOMS = {
  lobi:   {f: 0, name: 'Lobi & Resepsionis', x: -5, z: 5.7, w: 20, color: '#2f5bea', aisle: 7.2, lead: [[-1.5, 7.2], [-1.5, 0]], desc: 'Pintu masuk utama, meja resepsionis, dan ruang tunggu tamu.'},
  resepsi:{f: 0, hidden: 1, x: -5, z: 3, w: 6, aisle: 1.9, lead: [[-1.5, 1.9], [-1.5, 0]]},
  main:   {f: 0, name: 'Ruang Main', x: 10, z: 5.7, w: 10, color: '#8a4fff', aisle: 2.5, lead: [[10, 2.5], [10, 0]], desc: 'Pingpong, arkade, dan sofa untuk istirahat tim.'},
  pantry: {f: 0, name: 'Pantry & Kafe', x: -9, z: -5.7, w: 12, color: '#d9622b', aisle: -2.3, lead: [[-9, -2.5], [-9, 0]], desc: 'Kopi, camilan, dan obrolan ringan antar divisi.'},
  brain:  {f: 0, name: 'Company Brain', x: 6, z: -5.7, w: 18, color: '#0b8fc4', aisle: -2.3, lead: [[6, -2.5], [6, 0]], desc: 'Memori bersama perusahaan. Wajib dibaca semua karyawan AI sebelum bekerja.', tab: 'brain'},
  riset:  {f: 1, name: 'Divisi Riset', x: -7.5, z: -5.7, w: 15, color: '#2f7df0', aisle: -2.3, lead: [[-7.5, -2.5], [-7.5, 0]], desc: 'Validasi ide, analisis pesaing, dan penyusunan PRD.'},
  produksi:{f: 1, name: 'Divisi Produksi', x: 7.5, z: -5.7, w: 15, color: '#e8662a', aisle: -2.3, lead: [[7.5, -2.5], [7.5, 0]], desc: 'Mengubah PRD menjadi produk digital yang berfungsi.'},
  kreatif:{f: 1, name: 'Divisi Kreatif', x: -7.5, z: 5.7, w: 15, color: '#e0407b', aisle: 2.5, lead: [[-7.5, 2.5], [-7.5, 0]], desc: 'Design token, tampilan antarmuka, dan aset visual.'},
  qa:     {f: 1, name: 'Kontrol Kualitas', x: 7.5, z: 5.7, w: 15, color: '#12946d', aisle: 2.5, lead: [[7.5, 2.5], [7.5, 0]], desc: 'Penjaga mutu. Maksimal 3 putaran revisi sebelum eskalasi.'},
  ceo:    {f: 2, name: 'Ruang CEO', x: -9, z: -5.7, w: 12, color: '#4a3fd0', aisle: -2.3, lead: [[-9, -2.5], [-9, 0]], desc: 'Memecah target Anda menjadi tiket dan membaginya ke divisi.'},
  rapat:  {f: 2, name: 'Ruang Rapat', x: 6, z: -5.7, w: 18, color: '#33566f', aisle: -2.3, lead: [[6, -2.5], [6, 0]], desc: 'Papan tugas langsung di dinding, meja untuk 10 orang.'},
  promosi:{f: 2, name: 'Divisi Pemasaran', x: -7.5, z: 5.7, w: 15, color: '#b97900', aisle: 2.5, lead: [[-7.5, 2.5], [-7.5, 0]], desc: 'Naskah penawaran, konten promosi, iklan produk, dan studio foto.'},
  pemilik:{f: 2, name: 'Ruang Pemilik', x: 7.5, z: 5.7, w: 15, color: '#c23b2e', aisle: 2.5, lead: [[7.5, 2.5], [7.5, 0]], desc: 'Kursi Anda. Setiap produk jadi menunggu keputusan di Approval Inbox.', tab: 'inbox'},
  admin:  {f: 3, name: 'Divisi Administrasi', x: -7.5, z: -5.7, w: 15, color: '#1d6fa5', aisle: -2.3, lead: [[-7.5, -2.5], [-7.5, 0]], desc: 'Surat menyurat, notulen, arsip, serta tabel dan rumus Excel.'},
  studio: {f: 3, name: 'Studio Video & Animasi', x: 7.5, z: -5.7, w: 15, color: '#7a3ff2', aisle: -2.3, lead: [[7.5, -2.5], [7.5, 0]], desc: 'Reel, TikTok, YouTube, motion graphic, dan animasi.'},
  suara:  {f: 3, name: 'Studio Suara', x: -7.5, z: 5.7, w: 15, color: '#c2410c', aisle: 2.5, lead: [[-7.5, 2.5], [-7.5, 0]], desc: 'Voice note, narasi, dan pengumuman.'},
  cetak:  {f: 3, name: 'Ruang Cetak', x: 7.5, z: 5.7, w: 15, color: '#96690a', aisle: 2.5, lead: [[7.5, 2.5], [7.5, 0]], desc: 'Spanduk, X-banner, poster, dan kartu ucapan.'},
  atap:   {f: 4, name: 'Taman Atap', x: -3, z: 4, w: 20, color: '#2f8f4e', aisle: 0, lead: [], desc: 'Kebun, gazebo, dan panel surya di puncak gedung.'},
  luar:   {f: 0, hidden: 1, x: -5, z: 14, w: 10, aisle: 13.4, lead: [[-5, 13.4], [-5, 9], [-1.5, 7.2], [-1.5, 0]]},
};
export const SPOTS = {};
const spot = (id, room, x, z, ry, o = {}) => SPOTS[id] = {id, room, f: ROOMS[room].f, x, z, ry, ex: x, pose: 'stand', ...o};
export const LIGHTS = []; // titik lampu luar

/* ---------- perabot ---------- */
const chair = (b, c = '#39415c') => { b.rbox(.52, .1, .5, c, 0, .37, 0); b.rbox(.48, .62, .09, c, 0, .5, .25, {rx: .1}); b.cyl(.03, .03, .28, STEEL, 0, .1, 0, {k: 'metal', n: 8}); for (let i = 0; i < 5; i++) b.box(.05, .05, .28, DARK, Math.sin(i * 1.257) * .14, .05, Math.cos(i * 1.257) * .14, {ry: i * 1.257}); b.box(.05, .2, .05, DARK, -.29, .43, 0); b.box(.05, .2, .05, DARK, .29, .43, 0); b.rbox(.07, .04, .3, DARK, -.29, .63, 0); b.rbox(.07, .04, .3, DARK, .29, .63, 0); };
const monitor = (b, x, z, ry, tex, w = .72, y = .76) => b.at(x, y, z, ry, () => { b.cyl(.13, .13, .02, DARK, 0, 0, 0); b.box(.05, .2, .04, DARK, 0, 0, -.02); b.rbox(w, w * .6, .04, DARK, 0, .16, 0, {r: .02}); b.plane(w - .05, w * .6 - .05, 'scr:' + tex, 0, .16 + w * .3, .022); });
const plant = (b, x, z, s = 1, pot = '#f0ede6') => b.at(x, 0, z, R() * 6, () => { b.cyl(.2 * s, .15 * s, .36 * s, pot, 0, 0, 0); b.cyl(.175 * s, .175 * s, .02, '#5a4030', 0, .35 * s, 0); for (let i = 0; i < 9; i++) { const a = i * 2.4, h = (.5 + R() * .55) * s; b.sph(.17 * s, pick(LEAF), Math.sin(a) * .19 * s, .34 * s + h * .72, Math.cos(a) * .19 * s, {sx: .38, sy: 1.7, sz: .9, rz: -Math.sin(a) * .55, rx: Math.cos(a) * .55, n: 8, m: 6}); } });
const mug = (b, x, y, z, c) => { b.cyl(.04, .035, .09, c, x, y, z, {n: 10}); b.tor(.028, .008, c, x + .045, y + .045, z, {n: 10}); };
const desk = (b, x, z, ry, o) => b.furn(x, z, ry, () => {
  b.rbox(1.95, .06, .88, o.top || WOOD, 0, .7, 0, {r: .02});
  [[-.88, -.36], [.88, -.36], [-.88, .36], [.88, .36]].forEach(([a, c]) => b.box(.06, .7, .06, W, a, 0, c));
  b.box(1.7, .35, .03, o.c, 0, .32, -.38); b.rbox(.4, .52, .6, W, .66, .06, 0); [.12, .3].forEach(y => b.box(.18, .02, .02, STEEL, .66, y + .1, .31, {k: 'metal'}));
  const n = o.n || 2; for (let i = 0; i < n; i++) { const k = i - (n - 1) / 2; monitor(b, k * .74, -.2 + Math.abs(k) * .1, -k * .32, o.tex[i % o.tex.length]); }
  b.rbox(.46, .02, .15, W, 0, .76, .2, {r: .01}); for (let i = 0; i < 3; i++) b.box(.4, .008, .03, '#cfd4df', 0, .78, .16 + i * .04); b.rbox(.07, .025, .11, W, .34, .76, .2);
  mug(b, -.62, .76, .22, o.c); b.box(.24, .03, .32, '#fff', -.78, .76, -.05, {ry: .2}); b.box(.22, .02, .3, o.c, -.78, .79, -.05, {ry: .05});
  b.cyl(.05, .04, .1, DARK, .82, .76, -.2); ['#ff5d5d', '#ffb800', '#3a6bff'].forEach((c, i) => b.box(.012, .13, .012, c, .8 + i * .02, .8, -.2, {rz: (i - 1) * .15}));
  b.at(0, 0, .86, 0, () => chair(b, o.c)); if (o.extra) o.extra(b);
});
const sofa = (b, c, w = 2.1) => { b.rbox(w, .3, .85, c, 0, .12, 0, {r: .08}); b.rbox(w, .52, .24, c, 0, .36, -.36, {r: .1}); [-1, 1].forEach(s => b.rbox(.22, .44, .85, c, s * (w / 2 - .1), .16, 0, {r: .09})); const n = Math.round((w - .4) / .85); for (let i = 0; i < n; i++) b.rbox((w - .42) / n - .02, .14, .62, c, (i - (n - 1) / 2) * (w - .42) / n, .38, .08, {r: .06}); b.rbox(.36, .34, .12, '#ffd166', -w / 2 + .42, .5, -.12, {rx: -.25, r: .06}); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, d]) => b.cyl(.03, .02, .13, WOOD2, a * (w / 2 - .15), 0, d * .32, {n: 8})); };
const coffeeTable = (b, c = WOOD) => { b.cyl(.55, .55, .05, c, 0, .36, 0, {n: 28}); [0, 2.1, 4.2].forEach(a => b.cyl(.025, .02, .38, DARK, Math.sin(a) * .36, 0, Math.cos(a) * .36, {n: 8})); b.box(.3, .02, .22, '#e0407b', .1, .41, .1, {ry: .4}); b.box(.28, .02, .2, '#3a6bff', .1, .43, .1, {ry: .1}); mug(b, -.25, .41, -.05, '#fff'); };
const shelf = (b, w = 2.4, h = 2.3, c = WOOD) => { b.box(w, h, .04, c, 0, 0, -.16); [-w / 2, w / 2].forEach(x => b.box(.05, h, .36, c, x, 0, 0)); const n = Math.floor(h / .42); for (let i = 0; i <= n; i++) { const y = i * (h - .05) / n; b.box(w, .04, .36, c, 0, y, 0); if (i < n) { let x = -w / 2 + .1; while (x < w / 2 - .2) { if (R() < .14) { if (R() < .5) b.sph(.09, pick(['#ffd166', '#e0407b', '#7ce0c3']), x + .1, y + .13, 0, {n: 10, m: 8}); else b.box(.16, .2, .16, pick(['#fff', '#2f7df0']), x + .1, y + .04, 0); x += .26; } else { const t = .035 + R() * .04, bh = .2 + R() * .11; b.box(t, bh, .22, pick(['#d9534f', '#2f7df0', '#f0b429', '#3aa675', '#f3eee2', '#6a4fc9', '#33415c', '#e88b5a']), x + t / 2, y + .04, .02); x += t + .006; } } } } };
const board = (b, w, h, tex, y = 1) => { b.rbox(w + .1, h + .1, .06, DARK, 0, y - .05, 0, {r: .02}); b.plane(w, h, 'scr:' + tex, 0, y + h / 2, .035); };
const rug = (b, x, z, r, c, c2) => { b.cyl(r, r, .015, c, x, .012, z, {n: 48}); b.cyl(r * .8, r * .8, .015, c2, x, .017, z, {n: 48}); };
const beanbag = (b, c) => { b.sph(.46, c, 0, .28, 0, {sy: .66}); b.sph(.32, c, 0, .52, -.16, {sy: .8}); };
const lampStand = (b, c = '#ffe2a6') => { b.cyl(.16, .18, .04, DARK, 0, 0, 0); b.cyl(.015, .015, 1.5, DARK, 0, 0, 0, {n: 8}); b.cyl(.14, .24, .3, c, 0, 1.42, 0, {k: 'glow'}); };
const rack = (b, c = '#5ad1ff') => { b.rbox(.8, 2.2, .8, '#1b2136', 0, 0, 0, {r: .03}); for (let i = 0; i < 11; i++) { b.box(.68, .13, .02, '#2c3553', 0, .14 + i * .185, .4); for (let k = 0; k < 4; k++) b.box(.035, .035, .015, R() < .25 ? '#ffb800' : R() < .5 ? '#6bffb0' : c, -.26 + k * .08, .19 + i * .185, .415, {k: 'glow'}); } };
const stool = (b, c = '#d9622b') => { b.cyl(.18, .18, .06, c, 0, .66, 0); b.cyl(.025, .025, .64, STEEL, 0, .02, 0, {k: 'metal', n: 8}); b.cyl(.17, .19, .03, STEEL, 0, 0, 0, {k: 'metal'}); b.tor(.13, .012, STEEL, 0, .24, 0, {rx: 1.57, k: 'metal'}); };
const cafe = (b, c) => { b.cyl(.48, .48, .04, '#fff', 0, .72, 0, {n: 28}); b.cyl(.035, .035, .72, DARK, 0, 0, 0, {n: 8}); b.cyl(.26, .28, .03, DARK, 0, 0, 0); mug(b, .15, .76, .1, c); b.cyl(.05, .04, .1, '#fff', -.12, .76, -.08); b.sph(.08, LEAF[1], -.12, .92, -.08, {n: 8, m: 6}); };
const wchair = (b, c = '#e8b04a') => { b.rbox(.44, .05, .44, c, 0, .44, 0); b.rbox(.42, .32, .04, c, 0, .62, .2, {rx: .12}); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, d]) => b.cyl(.018, .015, .45, WOOD2, a * .18, 0, d * .18, {n: 6})); };

/* ---------- lantai & dinding ---------- */
function floorPat(b, x0, x1, z0, z1, type, c, y = -.005) { const t = new THREE.Color(), q = (w, d, x, z, k) => { t.set(c).offsetHSL(0, 0, k); b.box(w, .02, d, '#' + t.getHexString(), x, y, z); };
  if (type === 'wood') { for (let z = z0; z < z1 - .01; z += .43) { let x = x0; while (x < x1) { const l = Math.min(1.6 + R() * 1.9, x1 - x); q(l - .012, .418, x + l / 2, z + .215, (R() - .5) * .07); x += l; } } }
  else if (type === 'tile') for (let x = x0; x < x1 - .01; x += 1) for (let z = z0; z < z1 - .01; z += 1) { const w = Math.min(1, x1 - x), d = Math.min(1, z1 - z); q(w - .015, d - .015, x + w / 2, z + d / 2, ((Math.round(x + z) & 1) ? .025 : -.02) + (R() - .5) * .012); }
  else q(x1 - x0, z1 - z0, (x0 + x1) / 2, (z0 + z1) / 2, 0); }
function glassWall(b, x0, z0, x1, z1, sill = '#fff', h = 3.1) { // kaca dengan ambang bawah
  const L = Math.hypot(x1 - x0, z1 - z0), ry = -Math.atan2(z1 - z0, x1 - x0);
  b.at((x0 + x1) / 2, 0, (z0 + z1) / 2, ry, () => { b.box(L, .5, .1, sill, 0, 0, 0); b.box(L, h - .5, .03, '#cfe8ff', 0, .5, 0, {k: 'glass'}); b.box(L, .06, .1, DARK, 0, h, 0); const n = Math.max(1, Math.round(L / 2)); for (let i = 0; i <= n; i++) b.box(.05, h, .07, DARK, -L / 2 + i * L / n, 0, 0); });
  b.colliders.push([Math.min(x0, x1) - .08, Math.min(z0, z1) - .08, Math.max(x0, x1) + .08, Math.max(z0, z1) + .08]);
}
function corridorWall(b, x0, x1, z, door, c) { glassWall(b, x0, z, door - .75, z, c); glassWall(b, door + .75, z, x1, z, c);
  b.box(1.5, .08, .12, c, door, 2.5, z); b.box(1.5, .5, .03, '#cfe8ff', door, 2.58, z, {k: 'glass'}); [-1, 1].forEach(s => b.box(.08, 2.55, .14, c, door + s * .75, 0, z));
  b.at(door - .72, 0, z, z < 0 ? -1.9 : 1.9, () => { b.box(1.2, 2.4, .04, '#dff1ff', z < 0 ? .6 : .6, .04, 0, {k: 'glass'}); b.box(.03, .5, .1, STEEL, 1.08, .9, 0, {k: 'metal'}); }); }
function shell(b, f, rooms) { // pelat, fasad, koridor, lift
  const top = f === 4; b.kind = 'out';
  b.box(31.4, .34, 21.4, '#f4f1ea', 0, -.36, 0); b.box(31.5, .08, 21.5, '#d8743c', 0, -.4, 0); b.kind = 'matte';
  if (f) for (let x = -12.5; x < 14; x += 5) for (let z = -8.6; z < 9; z += 4.3) b.box(1.6, .02, .34, '#fff3d6', x, -.43, z, {k: 'glow'}); // lampu plafon lantai bawahnya
  if (top) return;
  floorPat(b, -15, 15, -1.4, 1.4, 'tile', '#e9e6e0'); b.box(24, .012, .5, ['#2f5bea', '#e8662a', '#4a3fd0', '#7a3ff2'][f], -1.5, .012, 0);
  b.kind = 'out';
  // fasad depan & samping
  for (let x = -15; x <= 15.01; x += 2.5) { const gate = f === 0 && x > -8 && x < -2; if (!gate || x === -7.5 || x === -2.5) b.box(.09, 3.36, .16, DARK, x, 0, 10); }
  const front = f === 0 ? [[-15, -7.5], [-2.5, 15]] : [[-15, 15]]; front.forEach(([a, c]) => { b.box(c - a, .28, .14, '#f4f1ea', (a + c) / 2, 0, 10); b.box(c - a, 3, .03, '#bfe0ff', (a + c) / 2, .28, 10, {k: 'glass'}); b.colliders.push([a, 9.9, c, 10.1]); });
  [-15, 15].forEach(x => { for (let z = -10; z <= 10.01; z += 2.5) b.box(.16, 3.36, .09, DARK, x, 0, z); b.box(.14, .28, 20, '#f4f1ea', x, 0, 0); b.box(.03, 3, 20, '#bfe0ff', x, .28, 0, {k: 'glass'}); b.colliders.push([x - .1, -10, x + .1, 10]); for (let z = -9.6; z < -1; z += .42) b.box(.34, 3.36, .07, '#b9723c', x + Math.sign(x) * .36, 0, z); });
  b.colliders.push([-15, -10.1, 15, -9.9]);
  // balkon tanaman di tepi pelat
  if (f) for (let x = -14.2; x < 15; x += .52) { b.ico(.2 + R() * .1, pick(LEAF), x, .12, 10.42 + R() * .1, {d: 0, ry: R() * 3}); if (R() < .16) b.ico(.08, pick(['#ff8fb0', '#ffd166', '#fff']), x, .32, 10.5, {d: 0}); } if (f) b.box(29.4, .22, .4, '#f4f1ea', 0, -.05, 10.45);
  b.kind = 'matte';
  for (const r of rooms) { const back = r.z0 < 0; floorPat(b, r.x0, r.x1, r.z0, r.z1, r.pat, r.fc);
    if (back) { b.box(r.x1 - r.x0, 3.36, .16, r.wall, (r.x0 + r.x1) / 2, 0, -10); b.box(r.x1 - r.x0, .12, .04, '#fff', (r.x0 + r.x1) / 2, 0, -9.9); b.kind = 'out'; b.box(r.x1 - r.x0, 3.36, .1, '#f4f1ea', (r.x0 + r.x1) / 2, 0, -10.12); for (let x = r.x0 + 1.5; x < r.x1 - 1; x += 2.6) b.box(1.3, 1.6, .05, '#3e5f80', x, 1, -10.18); b.kind = 'matte'; }
    if (r.door != null) corridorWall(b, r.x0, Math.min(r.x1, 15), back ? -1.4 : 1.4, r.door, r.c);
    if (r.x1 < 14.9) glassWall(b, r.x1, back ? -9.9 : 1.4, r.x1, back ? -1.4 : 9.9, r.c); }
  // lift
  b.box(.2, 3.3, .62, '#39415c', 13, 0, -1.08); b.box(.2, 3.3, .62, '#39415c', 13, 0, 1.08); b.box(.2, .8, 1.6, '#39415c', 13, 2.5, 0); b.box(.05, .26, .7, '#0f1424', 12.88, 2.72, 0); b.box(.02, .1, .1, '#ff8a4a', 12.85, 2.8, 0, {k: 'glow'}); b.box(1.9, .03, 2.6, '#c9a06a', 14, .005, 0); b.box(.05, .3, .12, '#ffd166', 12.88, 1.05, 1, {k: 'glow'});
  b.colliders.push([12.9, -1.4, 13.1, -.8], [12.9, .8, 13.1, 1.4]);
}
const wdesk = (b, id, room, x, z, o) => { desk(b, x, z, Math.PI / 2, o); const s = Math.sign(ROOMS[room].aisle); spot(id, room, x + .84, z, -Math.PI / 2, {ex: x + 1.55, pose: 'sit'}); spot(id + ':tamu', room, x + .1, z - s * 1.5, s > 0 ? 0 : Math.PI, {ex: x + 1.55}); };

function floor0(b) {
  shell(b, 0, [{x0: -15, x1: 5, z0: 1.4, z1: 9.95, pat: 'tile', fc: '#dfe4ee', c: '#fff'}, {x0: 5, x1: 15, z0: 1.4, z1: 9.95, door: 10, pat: 'carpet', fc: '#6b4fc0', c: '#8a4fff'}, {x0: -15, x1: -3, z0: -9.95, z1: -1.4, door: -9, pat: 'tile', fc: '#f0d6bd', c: '#d9622b', wall: '#f3a66f'}, {x0: -3, x1: 15, z0: -9.95, z1: -1.4, door: 6, pat: 'tile', fc: '#2c3b63', c: '#0b8fc4', wall: '#1c2a50'}]);
  // lobi
  b.furn(-5, 3.5, 0, () => { b.rbox(4.4, 1.05, .7, '#fff', 0, 0, 0, {r: .1}); b.box(4.2, .06, .02, '#ffcf87', 0, .12, .36, {k: 'glow'}); b.plane(4, .75, 'scr:batik', 0, .58, .36); b.rbox(4.6, .06, .85, WOOD, 0, 1.05, 0, {r: .02}); monitor(b, -1, -.1, Math.PI, 'chart', .55, 1.1); b.cyl(.06, .05, .16, '#e0407b', 1.6, 1.1, 0); b.sph(.16, '#ff9fb8', 1.6, 1.38, 0, {n: 9, m: 7}); b.sph(.08, '#ffd166', 1.1, 1.14, .15, {n: 10, k: 'metal'}); });
  spot('resep', 'resepsi', -5, 2.6, 0); spot('resep:tamu', 'lobi', -4.4, 4.7, Math.PI);
  rug(b, -11.6, 6.3, 2.3, '#2f5bea', '#4c74f2'); b.furn(-11.6, 4.7, 0, () => sofa(b, '#ff8a5c', 2.6)); b.furn(-11.6, 8.3, Math.PI, () => sofa(b, '#ff8a5c', 2.6)); b.furn(-11.6, 6.45, 0, () => coffeeTable(b));
  spot('lobi1', 'lobi', -12.1, 4.86, 0, {pose: 'sit', ex: -9.6}); spot('lobi2', 'lobi', -11.1, 8.14, Math.PI, {pose: 'sit', ex: -9.6});
  b.furn(3, 7.6, 0, () => { b.cyl(.95, 1.05, .45, '#fff', 0, 0, 0, {n: 32}); b.cyl(.85, .85, .03, '#5a4030', 0, .44, 0, {n: 32}); b.cyl(.09, .14, 1.6, '#7a5236', 0, .4, 0, {n: 8}); for (let i = 0; i < 9; i++) b.ico(.42 + R() * .2, pick(LEAF), Math.sin(i * 2.4) * .55, 2.1 + (i % 3) * .27, Math.cos(i * 2.4) * .55, {d: 1}); });
  [[-14.3, 2.5], [-14.3, 9.2], [-8.6, 9.2], [4.2, 2.3]].forEach(p => plant(b, ...p, 1.2)); [-3.2, -.0].forEach(x => b.furn(x, 5.1, 0, () => { b.rbox(.25, .95, 1.1, STEEL, 0, 0, 0, {k: 'metal'}); b.box(.12, .02, .5, '#6bffb0', 0, .95, 0, {k: 'glow'}); }));
  b.at(-14.4, 0, 6, Math.PI / 2, () => board(b, 1.9, 1.2, 'social', 1));
  spot('satpam', 'lobi', -7.4, 8.4, .3); spot('jaga2', 'lobi', -1.4, 8.8, .2);
  // ruang main
  b.furn(8, 6.6, 0, () => { b.rbox(1.6, .06, 2.8, '#1c6fd0', 0, .74, 0, {r: .01}); b.box(1.6, .005, .03, '#fff', 0, .802, 0); b.box(.03, .005, 2.8, '#fff', 0, .802, 0); b.box(1.8, .16, .02, '#f0f4ff', 0, .8, 0); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, d]) => b.box(.07, .74, .07, DARK, a * .65, 0, d * 1.15)); b.sph(.03, '#ffb800', .2, .95, .6, {n: 8}); });
  spot('pong1', 'main', 8, 4.75, 0, {pose: 'play'}); spot('pong2', 'main', 8, 8.5, Math.PI, {pose: 'play', ex: 9.6});
  [['#e0407b', 5.7], ['#2f7df0', 6.7]].forEach(([c, x], i) => 0); [['#e0407b', 12], ['#2f7df0', 13], ['#ffb800', 14]].forEach(([c, x], i) => b.furn(x, 2.05, 0, () => { b.rbox(.76, 1.9, .7, c, 0, 0, 0, {r: .06}); b.plane(.56, .42, 'scr:' + ['chart', 'code', 'design'][i], 0, 1.38, .36); b.box(.7, .06, .36, DARK, 0, .92, .42); b.sph(.04, '#ff5d5d', -.15, 1.05, .45, {n: 8}); b.box(.66, .16, .02, '#fff3b0', 0, 1.68, .36, {k: 'glow'}); }));
  spot('arkade', 'main', 13, 3.3, Math.PI, {pose: 'play', ex: 11.2}); rug(b, 12.8, 7.4, 1.8, '#ffd166', '#ffdf91'); b.furn(12.8, 8.9, Math.PI, () => sofa(b, '#19b5a0', 2.6)); b.furn(12.2, 6.1, .4, () => beanbag(b, '#ff5d8f')); b.furn(13.9, 6.3, -.3, () => beanbag(b, '#3a6bff'));
  spot('santai1', 'main', 12.3, 8.72, Math.PI, {pose: 'sit', ex: 10.9}); spot('santai2', 'main', 13.4, 8.72, Math.PI, {pose: 'sit', ex: 10.9}); plant(b, 5.7, 9.2, 1.1, '#ffb800'); plant(b, 14.4, 4.4, .9);
  // pantry
  b.furn(-9.4, -9.4, 0, () => { b.rbox(9.6, .88, .7, '#fff', 0, 0, 0, {r: .02}); b.box(9.7, .05, .76, '#39415c', 0, .88, 0); for (let i = 0; i < 12; i++) b.box(.02, .7, .01, '#d5d8e0', -4.4 + i * .8, .1, .36); b.box(9.6, .5, .3, WOOD, 0, 1.95, -.18); b.rbox(.8, .5, .45, '#c8372d', -2.6, .93, 0, {k: 'metal'}); b.box(.5, .06, .3, DARK, -2.6, .98, .14); mug(b, -2.6, 1.03, .16, '#fff'); b.rbox(.6, .4, .45, STEEL, 1, .93, 0, {k: 'metal'}); b.box(.5, .03, .4, '#8e99ab', 2.6, .9, 0, {k: 'metal'}); b.tor(.12, .02, STEEL, 2.6, 1.05, -.12, {k: 'metal'}); for (let i = 0; i < 7; i++) mug(b, -1.6 + i * .2, .93, 0, pick(['#fff', '#ffb800', '#3a6bff', '#e0407b'])); });
  b.furn(-14.2, -7.6, Math.PI / 2, () => { b.rbox(1, 2.1, .8, '#e9eef5', 0, 0, 0, {k: 'metal'}); b.box(.03, 1.4, .04, STEEL, -.1, .5, .42, {k: 'metal'}); ['#ff5d5d', '#ffb800', '#3a6bff'].forEach((c, i) => b.box(.12, .12, .01, c, .2, 1.2 + i * .18, .41, {rz: .1 * i})); });
  b.furn(-11, -6.3, 0, () => { b.rbox(3.6, .98, .75, '#d9622b', 0, 0, 0, {r: .04}); b.rbox(3.8, .06, .95, WOOD, 0, .98, .05, {r: .02}); b.box(.7, .24, .4, '#dff1ff', -1.1, 1.04, 0, {k: 'glass'}); for (let i = 0; i < 4; i++) b.tor(.06, .03, pick(['#ff9fb8', '#c98f58', '#7a4a2a']), -1.33 + i * .16, 1.08, 0, {rx: 1.57, n: 12}); b.box(.7, .02, .4, '#fff', -1.1, 1.03, 0); [0, .55, 1.1].forEach(x => mug(b, x, 1.04, .15, '#fff')); });
  [-12.2, -11, -9.8].forEach(x => b.furn(x, -5.3, 0, () => stool(b))); spot('barista', 'pantry', -10.6, -7.8, 0, {ex: -8.6});
  [['kopi1', -12.2], ['kopi2', -11], ['kopi3', -9.8]].forEach(([i, x]) => spot(i, 'pantry', x, -5.3, Math.PI, {pose: 'stool'}));
  b.furn(-5.4, -7.4, 0, () => { cafe(b, '#d9622b'); }); b.furn(-6.35, -7.4, Math.PI * 1.5, () => wchair(b)); b.furn(-4.45, -7.4, Math.PI / 2, () => wchair(b, '#7ac7b5')); spot('kafe1', 'pantry', -6.35, -7.4, Math.PI / 2, {pose: 'sit', ex: -7.2}); spot('kafe2', 'pantry', -4.45, -7.4, -Math.PI / 2, {pose: 'sit', ex: -3.7});
  b.furn(-5.4, -4.3, 0, () => cafe(b, '#3a6bff')); b.furn(-6.35, -4.3, Math.PI * 1.5, () => wchair(b, '#7ac7b5')); b.furn(-4.45, -4.3, Math.PI / 2, () => wchair(b)); spot('kafe3', 'pantry', -6.35, -4.3, Math.PI / 2, {pose: 'sit', ex: -7.2}); plant(b, -14.3, -2.3, 1.1, '#d9622b'); plant(b, -3.7, -9.3, 1);
  // company brain
  b.cyl(2.5, 2.6, .12, '#24345f', 6, 0, -6, {n: 48}); b.tor(2.45, .03, '#5ad1ff', 6, .13, -6, {rx: 1.57, n: 64, k: 'glow'}); b.furn(6, -6, 0, () => { b.cyl(.9, 1.2, .5, '#1b2136', 0, .1, 0, {n: 32}); b.tor(.9, .03, '#8fe3ff', 0, .6, 0, {rx: 1.57, k: 'glow'}); });
  [-2.2, -1.3, -.4, .5].forEach(x => b.furn(x, -9.3, 0, () => rack(b))); [11.4, 12.3, 13.2, 14.1].forEach(x => b.furn(x, -9.3, 0, () => rack(b, '#ff9fe0'))); b.at(6, 0, -9.86, 0, () => board(b, 4.4, 1.7, 'brain', 1.1)); b.furn(-2.1, -5.2, Math.PI / 2, () => shelf(b, 3, 2.2, '#3d4f80'));
  wdesk(b, 'made', 'brain', 11.4, -5.8, {c: '#0b8fc4', n: 3, tex: ['brain', 'code', 'chart'], top: '#33416b'}); spot('baca', 'brain', 6, -3.1, Math.PI, {pose: 'read'}); spot('baca2', 'brain', 2.9, -5.6, Math.PI / 2, {pose: 'read', ex: 1.9}); spot('baca3', 'brain', 9, -5.6, -Math.PI / 2, {pose: 'read'});
}
function floor1(b) {
  shell(b, 1, [{x0: -15, x1: 0, z0: -9.95, z1: -1.4, door: -7.5, pat: 'wood', fc: '#d8b48a', c: '#2f7df0', wall: '#bcd6fa'}, {x0: 0, x1: 15, z0: -9.95, z1: -1.4, door: 7.5, pat: 'carpet', fc: '#4d5570', c: '#e8662a', wall: '#ffc59f'}, {x0: -15, x1: 0, z0: 1.4, z1: 9.95, door: -7.5, pat: 'wood', fc: '#ead9c4', c: '#e0407b'}, {x0: 0, x1: 15, z0: 1.4, z1: 9.95, door: 7.5, pat: 'tile', fc: '#d5ebe2', c: '#12946d'}]);
  // riset
  wdesk(b, 'riset', 'riset', -13, -6.4, {c: '#2f7df0', tex: ['chart', 'brain']}); wdesk(b, 'data', 'riset', -8.6, -6.4, {c: '#2f7df0', tex: ['chart', 'code']});
  b.at(-10.6, 0, -9.86, 0, () => board(b, 3.8, 1.8, 'sticky', 1)); b.furn(-2.6, -9.6, 0, () => shelf(b, 3.6, 2.5)); b.furn(-5.6, -9.55, 0, () => shelf(b, 1.8, 2.5));
  rug(b, -3.1, -5.4, 1.9, '#ffb800', '#ffc93d'); b.furn(-3.1, -5.4, 0, () => coffeeTable(b, '#fff')); b.furn(-1.7, -6.6, -.8, () => beanbag(b, '#2f7df0')); b.furn(-4.4, -6.7, .8, () => beanbag(b, '#ff8a5c')); b.furn(-1.1, -3, 0, () => { b.cyl(.2, .24, .05, WOOD2, 0, 0, 0); b.cyl(.03, .03, .6, WOOD2, 0, 0, 0); b.sph(.36, '#5aa9e6', 0, .98, 0, {n: 20, m: 14}); [[.2, .2], [1.6, -.3], [3, .4], [4.4, 0]].forEach(([a, v]) => b.sph(.16, '#7fc06f', Math.sin(a) * .25, .98 + v * .4, Math.cos(a) * .25, {n: 8, m: 6})); b.tor(.42, .015, '#d9a441', 0, .98, 0, {rz: .4, k: 'metal'}); }); plant(b, -14.3, -2.2, 1.2);
  spot('papan', 'riset', -10.6, -8.9, Math.PI, {ex: -10.7, pose: 'point'});
  // produksi
  wdesk(b, 'build', 'produksi', 2, -6.4, {c: '#e8662a', n: 3, tex: ['code', 'design', 'code'], top: '#3a3f55'}); wdesk(b, 'dev', 'produksi', 6.6, -6.4, {c: '#e8662a', n: 3, tex: ['code', 'chart', 'code'], top: '#3a3f55'});
  [1, 1.9].forEach(x => b.furn(x + 9.6, -9.3, 0, () => rack(b, '#ffb36b'))); b.at(4.4, 0, -9.86, 0, () => board(b, 3.4, 1.6, 'code', 1.1));
  b.furn(13, -6, -Math.PI / 2, () => { b.rbox(3.6, .08, 1.1, WOOD, 0, .84, 0); [-1.6, 1.6].forEach(x => b.box(.12, .84, .9, DARK, x, 0, 0)); b.rbox(.7, .7, .6, '#30364d', -1.1, .92, 0); b.box(.5, .4, .02, '#ffb36b', -1.1, 1.05, .3, {k: 'glow'}); b.cyl(.12, .16, .2, '#ffb800', .4, .92, 0); b.box(.09, .55, .09, '#ffb800', .4, 1.08, 0, {rz: -.3}); b.box(.08, .5, .08, '#ffb800', .72, 1.42, 0, {rz: -1.7}); b.sph(.08, DARK, .48, 1.6, 0); b.sph(.07, DARK, .98, 1.5, 0); b.box(.2, .16, .2, '#3a6bff', 1.1, .92, .1); b.box(.16, .12, .16, '#19b58a', 1.35, .92, -.15); });
  b.furn(14.2, -2, 0, () => { b.rbox(1.1, 1, .6, '#c9473a', 0, 0, 0, {k: 'metal'}); for (let i = 0; i < 4; i++) b.box(.9, .02, .02, '#fff', 0, .2 + i * .22, .31); }); plant(b, .8, -2.2, 1); plant(b, 14.3, -9.2, 1.1, '#e8662a'); spot('bengkel', 'produksi', 11.9, -5.6, Math.PI / 2, {pose: 'type'});
  // kreatif
  wdesk(b, 'desain', 'kreatif', -13, 6.6, {c: '#e0407b', tex: ['design', 'swatch'], top: '#fff'}); wdesk(b, 'ilus', 'kreatif', -8.6, 6.6, {c: '#ffb800', tex: ['design', 'art'], top: '#fff'});
  b.at(-3.4, 0, 1.52, 0, () => board(b, 3.6, 1.7, 'swatch', .9)); rug(b, -3, 6.6, 2.2, '#ff9fb8', '#ffc2d2');
  b.furn(-3.6, 7.3, .5, () => { [[-.35, 0], [.35, 0], [0, -.5]].forEach(([x, z]) => b.box(.05, 1.7, .05, WOOD2, x, 0, z, {rz: x * .25, rx: z * -.3})); b.box(1.15, .85, .05, '#fff', 0, .85, .08); b.plane(1.05, .75, 'scr:art', 0, 1.27, .11); }); b.furn(-1.2, 4.6, 0, () => { b.cyl(.16, .2, .06, DARK, 0, 0, 0); b.cyl(.025, .025, .8, STEEL, 0, 0, 0, {k: 'metal'}); b.cyl(.2, .13, .62, '#f0e2d0', 0, .8, 0); b.sph(.07, '#f0e2d0', 0, 1.48, 0); b.box(.5, .3, .02, '#e0407b', 0, 1.05, .2); });
  b.furn(-1.1, 8.6, 0, () => { ['#ff5d5d', '#3a6bff', '#ffb800', '#19b58a', '#8a4fff'].forEach((c, i) => b.cyl(.16, .16, .32, c, (i % 3) * .36 - .36, i > 2 ? .33 : 0, 0)); }); plant(b, -14.3, 9.2, 1.1, '#e0407b'); plant(b, -5.6, 9.3, 1); spot('kanvas', 'kreatif', -3, 8.4, Math.PI + .5, {pose: 'point', ex: -5});
  // qa
  wdesk(b, 'qa', 'qa', 2, 6.6, {c: '#12946d', tex: ['check', 'design'], top: '#fff'}); wdesk(b, 'uji', 'qa', 6.6, 6.6, {c: '#12946d', tex: ['check', 'code'], top: '#fff'});
  b.at(3.6, 0, 1.52, 0, () => board(b, 3.4, 1.7, 'check', .9)); b.furn(12.6, 6.6, 0, () => { b.rbox(1.3, .6, 5, '#39415c', 0, .1, 0); b.box(1, .04, 5, '#6e7891', 0, .7, 0); for (let i = 0; i < 4; i++) { b.box(.5, .4, .5, i % 2 ? '#c98f58' : '#e0a970', 0, .74, -1.9 + i * 1.25); b.box(.08, .41, .51, '#fff', 0, .74, -1.9 + i * 1.25); } b.rbox(1.6, .3, .9, '#12946d', 0, 1.85, .1); [-.72, .72].forEach(x => b.box(.12, 1.5, .8, '#12946d', x, .6, .1)); b.box(1, .02, .5, '#6bffb0', 0, 1.83, .1, {k: 'glow'}); b.sph(.1, '#6bffb0', 0, 2.22, .1, {k: 'glow'}); });
  b.furn(10.4, 1.75, 0, () => { b.rbox(2.2, 1.7, .3, '#fff', 0, .2, 0); for (let i = 0; i < 8; i++) { b.rbox(.26, .5, .05, DARK, -.8 + (i % 4) * .53, .5 + (i / 4 | 0) * .7, .16, {r: .03}); b.plane(.21, .42, 'scr:' + ['design', 'check', 'social', 'chart'][i % 4], -.8 + (i % 4) * .53, .75 + (i / 4 | 0) * .7, .19); } }); plant(b, .8, 9.2, 1.1); plant(b, 14.3, 2.2, 1); spot('mesin', 'qa', 11.4, 6.6, Math.PI / 2, {pose: 'type', ex: 10}); spot('hp', 'qa', 10.4, 3.2, Math.PI, {pose: 'point'});
}
function floor2(b) {
  shell(b, 2, [{x0: -15, x1: -3, z0: -9.95, z1: -1.4, door: -9, pat: 'wood', fc: '#9c6b45', c: '#4a3fd0', wall: '#4a4494'}, {x0: -3, x1: 15, z0: -9.95, z1: -1.4, door: 6, pat: 'carpet', fc: '#5d7f96', c: '#33566f', wall: '#cfe0ea'}, {x0: -15, x1: 0, z0: 1.4, z1: 9.95, door: -7.5, pat: 'wood', fc: '#e8cfa6', c: '#e0a100'}, {x0: 0, x1: 15, z0: 1.4, z1: 9.95, door: 7.5, pat: 'wood', fc: '#8a5a3a', c: '#c23b2e'}]);
  // ceo
  rug(b, -9, -6.6, 2.6, '#4a3fd0', '#6a60e0'); b.furn(-9, -7, Math.PI, () => { b.rbox(2.6, .08, 1.05, '#6d4426', 0, .72, 0, {r: .02}); b.box(2.4, .6, .06, '#55331b', 0, .1, -.42); [-1.1, 1.1].forEach(x => b.rbox(.4, .7, .9, '#6d4426', x, .02, 0)); monitor(b, -.5, -.1, .2, 'kanban', .8, .8); b.box(.34, .04, .26, '#fff', .3, .8, .1); b.box(.5, .1, .08, '#d9a441', .6, .8, -.42, {k: 'metal'}); mug(b, .95, .8, .1, '#4a3fd0'); b.at(0, 0, 1, 0, () => chair(b, '#2a2466')); });
  spot('ceo', 'ceo', -9, -7.98, 0, {pose: 'sit', ex: -6.9}); spot('ceo:tamu', 'ceo', -8.4, -5.1, Math.PI); b.furn(-10.1, -5.2, Math.PI * .95, () => wchair(b, '#ffb800'));
  b.furn(-13, -9.6, 0, () => shelf(b, 3.2, 2.7, '#6d4426')); b.furn(-5, -9.6, 0, () => shelf(b, 3.2, 2.7, '#6d4426')); b.at(-9, 0, -9.86, 0, () => { board(b, 2.6, 1.4, 'art', 1.3); }); b.furn(-13.6, -5, Math.PI / 2, () => sofa(b, '#3a6bff', 2.3)); b.furn(-12.2, -5, 0, () => coffeeTable(b, '#6d4426')); b.furn(-4, -4.2, 0, () => { b.rbox(.6, .9, .6, '#fff', 0, 0, 0); b.cyl(.05, .12, .1, '#d9a441', 0, .9, 0, {k: 'metal'}); b.cyl(.14, .05, .24, '#ffcb45', 0, 1.02, 0, {k: 'metal'}); }); b.furn(-14.3, -2.3, 0, () => lampStand(b)); plant(b, -3.8, -2.2, 1.1, '#4a3fd0'); spot('sofaceo', 'ceo', -13.45, -5.5, Math.PI / 2, {pose: 'sit', ex: -11.2});
  // rapat
  b.furn(6, -6, 0, () => { b.rbox(7.6, .08, 1.9, '#f4f1ea', 0, .7, 0, {r: .03}); [-2.6, 0, 2.6].forEach(x => b.box(.2, .7, 1.1, DARK, x, 0, 0)); b.box(5, .01, .3, '#39415c', 0, .785, 0); [-3, -1.5, 0, 1.5, 3].forEach((x, i) => { b.box(.34, .02, .24, '#fff', x, .78, .6, {ry: .1}); b.box(.34, .02, .24, '#fff', x, .78, -.6); if (i % 2) { b.rbox(.4, .02, .28, STEEL, x + .1, .78, -.55, {k: 'metal'}); b.box(.4, .26, .015, STEEL, x + .1, .79, -.38, {rx: .2, k: 'metal'}); } mug(b, x + .4, .78, .5, '#e8662a'); }); });
  [-3, -1.5, 0, 1.5, 3].forEach((x, i) => { b.at(6 + x, 0, -4.55, 0, () => chair(b, '#33566f')); b.at(6 + x, 0, -7.45, Math.PI, () => chair(b, '#33566f')); spot('rapat' + i, 'rapat', 6 + x, -4.6, Math.PI, {pose: 'sit'}); spot('rapat' + (i + 5), 'rapat', 6 + x, -7.4, 0, {pose: 'sit', ex: 10.6}); });
  b.at(6, 0, -9.86, 0, () => board(b, 4.8, 2.1, 'kanban', .95)); b.at(-1, 0, -9.86, 0, () => board(b, 2.6, 1.6, 'sticky', 1.1)); b.furn(-1.6, -5.6, Math.PI / 2, () => { b.rbox(2.4, .8, .5, WOOD, 0, 0, 0); mug(b, .2, .8, 0, '#fff'); b.cyl(.12, .12, .3, STEEL, -.5, .8, 0, {k: 'metal'}); }); plant(b, 14.2, -9.2, 1.3); plant(b, 14.2, -2.2, 1.1); plant(b, 1.6, -9.3, 1.1); spot('presenter', 'rapat', 9.4, -8.9, -.3, {pose: 'point', ex: 10.8});
  // pemasaran
  wdesk(b, 'copy', 'promosi', -13, 6.6, {c: '#e0a100', tex: ['social', 'chart'], top: '#fff'}); wdesk(b, 'fajar', 'promosi', -8.6, 6.6, {c: '#e0407b', tex: ['social', 'chart'], top: '#fff'}); b.at(-3.4, 0, 1.52, 0, () => board(b, 3.6, 1.7, 'social', .9));
  b.box(4, .02, 3, '#ffd166', -2.6, .012, 7.2); b.box(.06, 2.7, 3, '#ffd166', -.4, 0, 7.2); b.furn(-1.7, 7.2, 0, () => { b.rbox(.7, .4, .7, '#fff', 0, 0, 0); b.rbox(.3, .4, .3, '#e0407b', 0, .4, 0); b.box(.05, .41, .31, '#fff', 0, .4, 0); });
  [[-3.9, 5.7, .7], [-3.9, 8.8, 2.4]].forEach(([x, z, r]) => b.furn(x, z, r, () => { [0, 2.1, 4.2].forEach(a => b.box(.03, .9, .03, DARK, Math.sin(a) * .18, 0, Math.cos(a) * .18)); b.cyl(.02, .02, 1.8, DARK, 0, .1, 0, {n: 6}); b.box(.75, .75, .16, DARK, 0, 1.55, 0); b.box(.68, .68, .01, '#fff7e0', 0, 1.58, .09, {k: 'glow'}); })); b.furn(-4.6, 7.2, Math.PI / 2, () => { [0, 2.1, 4.2].forEach(a => b.box(.03, 1.1, .03, DARK, Math.sin(a) * .16, 0, Math.cos(a) * .16)); b.rbox(.26, .22, .34, DARK, 0, 1.1, 0); b.cyl(.08, .09, .2, '#111', 0, 1.12, .24, {rx: 1.57}); });
  b.furn(-14.2, 2.4, 0, () => { b.cyl(.05, .3, .7, '#e0407b', 0, .5, .2, {rx: -1.35}); b.box(.4, .5, .4, '#fff', 0, 0, 0); }); plant(b, -14.3, 9.2, 1.1, '#ffb800'); plant(b, -5.6, 9.3, .9); spot('studio', 'promosi', -5.3, 7.2, Math.PI / 2, {pose: 'point', ex: -5.8});
  // pemilik
  rug(b, 11.2, 6.4, 2.7, '#c23b2e', '#d85a48'); b.furn(11.2, 6.4, Math.PI / 2, () => { b.rbox(3, .09, 1.15, '#4a2c18', 0, .74, 0, {r: .03}); [-1.25, 1.25].forEach(x => b.rbox(.42, .72, .95, '#3b2211', x, .02, 0)); b.box(2.2, .55, .05, '#3b2211', 0, .15, -.45); monitor(b, -.7, 0, .3, 'kanban', .85, .83); [0, .09, .18].forEach((y, i) => { b.box(.46, .015, .36, '#d9a441', .85, .85 + y, -.1, {k: 'metal'}); b.box(.36, .04, .28, '#fff', .85, .865 + y, -.1, {ry: i * .08}); }); b.cyl(.06, .06, .12, '#c23b2e', .3, .83, .1); b.sph(.05, WOOD, .3, .98, .1, {n: 8}); b.at(0, 0, 1.05, 0, () => chair(b, '#5c1d16')); });
  spot('pemilik', 'pemilik', 12.25, 6.4, -Math.PI / 2, {pose: 'sit', ex: 13.6}); spot('inbox', 'pemilik', 9.9, 6, Math.PI / 2, {pose: 'give', ex: 8.9});
  b.furn(3.4, 8.9, Math.PI, () => sofa(b, '#f0e6d6', 2.8)); b.furn(3.4, 7.2, 0, () => coffeeTable(b, '#4a2c18')); b.furn(1.1, 6.4, Math.PI / 2, () => { b.rbox(2.2, .7, .6, '#3b2211', 0, 0, 0); b.box(2.1, .8, .5, '#4fb8e8', 0, .72, 0, {k: 'water'}); b.box(2.2, .06, .6, '#3b2211', 0, 1.52, 0); ['#ff8a3c', '#ffd166', '#ff5d8f', '#fff'].forEach((c, i) => { b.sph(.07, c, -.7 + i * .45, .98 + (i % 2) * .22, .05, {sx: 1.7, sy: 1, sz: .5, n: 8}); b.box(.1, .1, .02, c, -.86 + i * .45, .93 + (i % 2) * .22, .05, {rz: .78}); }); for (let i = 0; i < 5; i++) b.box(.04, .2 + R() * .3, .04, '#3f9a57', -.8 + i * .4, .74, -.1); });
  b.at(3.6, 0, 1.52, 0, () => board(b, 2.4, 1.6, 'batik', 1)); b.furn(14.3, 9.2, 0, () => lampStand(b)); b.furn(11.5, 1.9, 0, () => shelf(b, 3.4, 2.1, '#4a2c18')); plant(b, 6.6, 9.2, 1.2, '#c23b2e'); plant(b, .8, 2.3, 1);
}
const lemari = (b, c = '#8fa3bd') => { b.rbox(.62, 1.5, .6, c, 0, 0, 0, {k: 'metal'}); for (let i = 0; i < 4; i++) { b.box(.54, .32, .02, '#dbe4ef', 0, .06 + i * .36, .3); b.box(.16, .03, .03, DARK, 0, .24 + i * .36, .32); b.box(.14, .06, .005, '#fff', 0, .3 + i * .36, .312); } };
const speaker = b => { b.rbox(.4, .9, .4, '#1b2136', 0, 0, 0, {r: .03}); [[.26, .13], [.62, .09]].forEach(([y, r]) => { b.tor(r, .02, STEEL, 0, y, .2); b.cyl(r * .8, r * .5, .03, '#39415c', 0, y - .015, .2, {rx: 1.57}); }); };
const tripod = (b, h) => { [0, 2.1, 4.2].forEach(a => b.box(.03, h, .03, DARK, Math.sin(a) * .16, 0, Math.cos(a) * .16)); };
function floor3(b) {
  shell(b, 3, [{x0: -15, x1: 0, z0: -9.95, z1: -1.4, door: -7.5, pat: 'wood', fc: '#d3bd9d', c: '#1d6fa5', wall: '#c4dcec'}, {x0: 0, x1: 15, z0: -9.95, z1: -1.4, door: 7.5, pat: 'carpet', fc: '#3f3a63', c: '#7a3ff2', wall: '#574a94'}, {x0: -15, x1: 0, z0: 1.4, z1: 9.95, door: -7.5, pat: 'carpet', fc: '#7a4632', c: '#c2410c'}, {x0: 0, x1: 15, z0: 1.4, z1: 9.95, door: 7.5, pat: 'tile', fc: '#efe6cf', c: '#96690a'}]);
  // administrasi
  wdesk(b, 'ratna', 'admin', -13, -6.4, {c: '#1d6fa5', tex: ['surat', 'kanban']}); wdesk(b, 'hendra', 'admin', -8.6, -6.4, {c: '#2e7d32', n: 3, tex: ['sheet', 'chart', 'sheet']});
  b.at(-10.6, 0, -9.86, 0, () => board(b, 3.8, 1.8, 'sheet', 1)); [-5.8, -5.15, -4.5, -3.85, -3.2].forEach(x => b.furn(x, -9.5, 0, () => lemari(b))); b.furn(-1.2, -9.5, 0, () => shelf(b, 1.9, 2.4));
  b.furn(-1.1, -5.2, -Math.PI / 2, () => { b.rbox(1.3, .85, .7, '#eef1f6', 0, 0, 0); b.rbox(1.3, .22, .72, '#39415c', 0, .85, 0); b.box(.5, .02, .4, '#fff', -.2, 1.07, .05); b.box(.3, .04, .2, '#5ad1ff', .42, 1.07, .2, {k: 'glow'}); b.box(.7, .03, .4, '#fff', 0, .5, .5); }); rug(b, -3.9, -5.4, 1.6, '#1d6fa5', '#3d8dc0'); b.furn(-3.9, -5.4, 0, () => { b.cyl(.6, .6, .05, WOOD, 0, .7, 0, {n: 28}); b.cyl(.05, .05, .7, DARK, 0, 0, 0, {n: 8}); b.cyl(.3, .32, .03, DARK, 0, 0, 0); for (let i = 0; i < 6; i++) b.box(.3, .015, .22, i % 2 ? '#fff' : '#cfe0ff', -.15, .75 + i * .015, .05, {ry: i * .06}); b.cyl(.05, .07, .12, '#7a3d2a', .25, .75, -.1); b.sph(.05, WOOD, .25, .92, -.1, {n: 8}); });
  plant(b, -14.3, -2.2, 1.2); plant(b, -14.3, -9.2, 1, '#1d6fa5'); spot('arsip', 'admin', -4.5, -8.5, Math.PI, {pose: 'read', ex: -5.8});
  // studio video
  wdesk(b, 'mei', 'studio', 2, -6.4, {c: '#7a3ff2', n: 3, tex: ['timeline', 'art', 'timeline'], top: '#2c2a45'}); wdesk(b, 'galih', 'studio', 6.6, -6.4, {c: '#e0552b', n: 3, tex: ['timeline', 'design', 'code'], top: '#2c2a45'});
  b.at(4.4, 0, -9.86, 0, () => board(b, 3.8, 1.9, 'timeline', 1)); b.box(4.6, 2.9, .06, '#22b455', 12.4, 0, -9.7); b.box(4.6, .02, 3.6, '#22b455', 12.4, .012, -7.9); b.furn(12.4, -8.7, 0, () => { b.rbox(.9, .45, .9, '#fff', 0, 0, 0); b.sph(.22, '#ffb800', 0, .68, 0, {n: 14}); b.box(.03, .5, .03, '#fff', 0, .45, 0); });
  b.furn(12.4, -4.9, Math.PI, () => { tripod(b, 1.2); b.rbox(.3, .26, .42, DARK, 0, 1.2, 0); b.cyl(.09, .1, .22, '#111', 0, 1.23, .28, {rx: 1.57}); b.box(.22, .16, .02, '#5ad1ff', 0, 1.26, -.22, {k: 'glow'}); b.sph(.025, '#ff3b3b', .1, 1.49, .15, {k: 'glow', n: 8}); });
  [[10.1, -6.2, 2.5], [14.4, -6.2, -2.5]].forEach(([x, z, r]) => b.furn(x, z, r, () => { tripod(b, .9); b.cyl(.02, .02, 1.9, DARK, 0, .1, 0, {n: 6}); b.box(.8, .8, .16, DARK, 0, 1.6, 0); b.box(.72, .72, .01, '#fff7e0', 0, 1.64, .09, {k: 'glow'}); })); b.furn(14.2, -2.2, 0, () => { b.rbox(.9, .5, .6, '#20242f', 0, 0, 0); b.rbox(.8, .4, .5, '#e0552b', 0, .5, 0); }); plant(b, .8, -2.2, 1); spot('rekam', 'studio', 11.6, -4.4, Math.PI - .3, {pose: 'type', ex: 9.6});
  // studio suara
  wdesk(b, 'melati', 'suara', -13, 6.6, {c: '#c2410c', tex: ['wave', 'surat'], top: '#fff'}); b.at(-11.6, 0, 1.52, 0, () => board(b, 3.4, 1.6, 'wave', 1));
  b.box(5, .03, 4.6, '#3b2a4f', -3, .012, 7.2); glassWall(b, -5.6, 4.9, -1.6, 4.9, '#c2410c', 2.6); for (let i = 0; i < 9; i++) for (let k = 0; k < 4; k++) b.box(.06, .5, .44, (i + k) % 2 ? '#51396e' : '#6d4c91', -.36, .25 + k * .56, 5.3 + i * .52);
  b.furn(-2.4, 7.2, -Math.PI / 2, () => { b.cyl(.2, .24, .04, DARK, 0, 0, 0); b.cyl(.018, .018, 1.42, STEEL, 0, 0, 0, {k: 'metal', n: 8}); b.cap_(.07, .12, '#20242f', 0, 1.5, .06, {rx: .4}); b.tor(.13, .012, STEEL, 0, 1.5, .1, {k: 'metal'}); b.cyl(.13, .13, .01, '#111', 0, 1.42, .3, {rx: 1.57, n: 20}); }); [[-1, 5.6], [-1, 8.9]].forEach(([x, z]) => b.furn(x, z, -Math.PI / 2, () => speaker(b)));
  b.furn(-8.4, 8.6, Math.PI, () => sofa(b, '#e8a13c', 2.4)); b.furn(-8.4, 6.8, 0, () => coffeeTable(b)); plant(b, -14.3, 9.2, 1.1, '#c2410c'); plant(b, -5.2, 9.3, .9); spot('mikrofon', 'suara', -3.3, 7.2, Math.PI / 2, {pose: 'read', ex: -6.3});
  // ruang cetak
  wdesk(b, 'bagas', 'cetak', 2, 6.6, {c: '#96690a', tex: ['design', 'swatch'], top: '#fff'});
  b.furn(7.4, 7.6, 0, () => { b.rbox(3.6, .5, .8, '#39415c', 0, .62, 0, {r: .06}); b.box(3.3, .06, .5, '#1b2136', 0, 1.12, 0); [-1.6, 1.6].forEach(x => b.box(.14, .64, .7, DARK, x, 0, 0)); b.rbox(.4, .3, .5, '#e8662a', -1.55, 1.1, 0); b.box(.24, .14, .02, '#6bffb0', -1.55, 1.2, -.26, {k: 'glow'}); b.plane(3, 1, 'scr:spanduk', 0, .62, -.72, Math.PI, .32); b.cyl(.1, .1, 3.2, '#fff', 0, .1, .1, {rz: 1.57}); }); spot('cetak', 'cetak', 6.4, 5.7, 0, {pose: 'type', ex: 4.6});
  b.at(12.2, 0, 1.52, 0, () => board(b, 4.4, 1.47, 'spanduk', 1)); [['#ff5d5d', 0], ['#3a6bff', .3], ['#ffb800', .6], ['#19b58a', .9], ['#fff', 1.2]].forEach(([c, d], i) => b.furn(10.6 + d, 9.4, 0, () => b.cyl(.12, .12, 1.5 + (i % 3) * .25, c, 0, 0, 0)));
  b.furn(12.8, 6.3, 0, () => { b.rbox(2.6, .08, 1.5, '#2e7d5b', 0, .84, 0, {r: .02}); [[-1.15, -.6], [1.15, -.6], [-1.15, .6], [1.15, .6]].forEach(([x, z]) => b.box(.08, .84, .08, DARK, x, 0, z)); for (let i = 0; i < 6; i++) b.box(.3, .012, .42, ['#ffd1dc', '#fff', '#ffe9a8'][i % 3], -.9 + i * .34, .92, -.2 + (i % 2) * .35, {ry: (i - 3) * .12}); b.box(1.4, .02, .06, STEEL, 0, .92, .6, {k: 'metal'}); }); b.furn(14.4, 9, 0, () => { b.box(.7, .06, .4, DARK, 0, 0, 0); b.box(.62, 1.8, .02, '#e0407b', 0, .06, 0); b.box(.5, .3, .03, '#fff', 0, 1.3, 0); b.box(.5, .06, .03, '#ffd166', 0, 1.1, 0); }); plant(b, .8, 9.2, 1.1);
}
function roof(b) {
  shell(b, 4); b.kind = 'out'; floorPat(b, -15, 15, -10, 10, 'tile', '#cfc8bb'); floorPat(b, -12, 6, 1.6, 9, 'wood', '#c08a5a', .012);
  [[0, 10.3, 30.8, .2], [0, -10.3, 30.8, .2]].forEach(([x, z, w, d]) => { b.box(w, .3, d, '#f4f1ea', x, 0, z); b.box(w, .7, .03, '#bfe0ff', x, .3, z, {k: 'glass'}); b.box(w, .05, .07, DARK, x, 1, z); }); [-15.3, 15.3].forEach(x => { b.box(.2, .3, 20.6, '#f4f1ea', x, 0, 0); b.box(.03, .7, 20.6, '#bfe0ff', x, .3, 0, {k: 'glass'}); b.box(.07, .05, 20.6, DARK, x, 1, 0); }); b.colliders.push([-16, 10, 16, 11], [-16, -11, 16, -10], [-16, -11, -15, 11], [15, -11, 16, 11]);
  b.furn(14, 0, 0, () => { b.box(2.2, 2.9, .2, '#f4f1ea', 0, 0, -1.4); b.box(2.2, 2.9, .2, '#f4f1ea', 0, 0, 1.4); b.box(.2, 2.9, 2.6, '#f4f1ea', 1, 0, 0); b.box(2.7, .2, 3.3, '#d8743c', 0, 2.9, 0); }, false); b.colliders.push([12.9, -1.5, 15, -1.2], [12.9, 1.2, 15, 1.5]);
  // panel surya
  for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) b.furn(-12.4 + i * 2.7, -7.8 + j * 3, 0, () => { b.box(2.3, .06, 1.7, '#17315f', 0, .62, 0, {rx: .42, k: 'metal'}); for (let k = 0; k < 4; k++) b.box(.02, .075, 1.7, '#a9bfe0', -.9 + k * .6, .62, 0, {rx: .42}); [-1, 1].forEach(s => { b.box(.05, .9, .05, STEEL, s, 0, -.55); b.box(.05, .3, .05, STEEL, s, 0, .6); }); });
  // tangki & AC
  b.furn(6, -7.3, 0, () => { b.cyl(1, 1, 1.7, '#e8662a', 0, .7, 0, {n: 28}); b.cyl(.3, 1, .4, '#e8662a', 0, 2.4, 0, {n: 28}); [0, 1.57, 3.14, 4.71].forEach(a => b.box(.1, .7, .1, DARK, Math.sin(a) * .8, 0, Math.cos(a) * .8)); }); [9, 11.4].forEach(x => b.furn(x, -7.6, 0, () => { b.rbox(1.9, 1.1, 1.3, '#dfe3ea', 0, .1, 0); b.cyl(.42, .42, .06, DARK, 0, 1.2, 0, {n: 24}); b.box(.7, .03, .1, STEEL, 0, 1.25, 0); b.box(.1, .03, .7, STEEL, 0, 1.25, 0); }));
  // gazebo
  b.furn(-9, 5.2, 0, () => { [[-1.9, -1.7], [1.9, -1.7], [-1.9, 1.7], [1.9, 1.7]].forEach(([x, z]) => b.box(.14, 2.5, .14, WOOD2, x, 0, z)); for (let i = 0; i < 12; i++) b.box(.09, .12, 4, WOOD, -2.1 + i * .382, 2.55, 0); [-1.7, 1.7].forEach(z => b.box(4.4, .14, .12, WOOD2, 0, 2.42, z)); }, false); b.furn(-9, 3.9, 0, () => sofa(b, '#fff3e0', 2.6)); b.furn(-9, 5.6, 0, () => coffeeTable(b)); spot('gazebo1', 'atap', -9.5, 4.06, 0, {pose: 'sit', ex: -7.1}); spot('gazebo2', 'atap', -8.5, 4.06, 0, {pose: 'sit', ex: -7.1});
  // petak kebun
  [[-1.5, 8.3, 7, 1], [-1.5, 2.9, 5, .8], [10, 6, 1.4, 6]].forEach(([x, z, w, d]) => b.furn(x, z, 0, () => { b.box(w, .5, d, '#b9723c', 0, 0, 0); b.box(w - .12, .04, d - .12, '#4f3726', 0, .49, 0); for (let i = 0; i < w * d * 4; i++) { const a = (R() - .5) * (w - .3), c = (R() - .5) * (d - .3); b.ico(.13 + R() * .14, pick(LEAF), a, .62, c, {d: 0, ry: R() * 3}); if (R() < .4) b.ico(.07, pick(['#ff5d5d', '#ffd166', '#ff9fd0', '#fff']), a, .82, c, {d: 0}); } })); spot('kebun', 'atap', -1.5, 7.2, 0, {pose: 'point', ex: 1.6}); spot('pandang', 'atap', 4.5, 8.8, 0);
  [[2.8, 5.6], [5, 6.6]].forEach(([x, z], i) => b.furn(x, z, 0, () => { cafe(b, '#e0407b'); b.cyl(.03, .03, 2.3, '#fff', 0, .7, 0, {n: 6}); b.add(new THREE.ConeGeometry(1.15, .5, 8), ['#ff7a59', '#ffd166'][i], 'out', new THREE.Matrix4().makeTranslation(0, 2.75, 0)); }));
  for (let i = 0; i <= 22; i++) { const t = i / 22, y = 2.75 - Math.sin((t * 2 % 1) * Math.PI) * .45; b.sph(.055, '#ffdf9a', -6.9 + t * 13, y, 9.4, {k: 'glow', n: 8, m: 6}); } [-6.9, -.4, 6.1].forEach(x => b.box(.07, 2.9, .07, DARK, x, 0, 9.4));
}
function outside(b) {
  b.kind = 'out'; b.cyl(95, 95, .3, '#8fc67c', 0, -.78, 0, {n: 72}); b.box(44, .12, 34, '#dcd6ca', 0, -.5, 3); for (let x = -21; x < 22; x += 2) b.box(.03, .005, 9, '#bdb5a6', x, -.38, 15.3); for (let z = 11.4; z < 20; z += 2) b.box(43, .005, .03, '#bdb5a6', 0, -.38, z);
  b.box(190, .06, 8, '#4a505e', 0, -.5, 26); for (let x = -92; x < 92; x += 5) b.box(2.4, .01, .16, '#fff', x, -.44, 26); [21.7, 30.3].forEach(z => b.box(190, .16, .5, '#e9e4d8', 0, -.5, z)); for (let i = 0; i < 7; i++) b.box(.5, .012, 6.4, '#fff', -8 + i, -.44, 26);
  // kanopi & tangga pintu
 b.box(6.6, .14, 1.2, '#f4f1ea', -5, -.38, 11.3); b.box(5.6, .02, 2.6, '#2f5bea', -5, -.24, 11.4);
  const tree = (x, z, s = 1) => { b.cyl(.13 * s, .2 * s, 1.9 * s, '#8a5f3f', x, -.5, z, {n: 7}); const n = 6; for (let i = 0; i < n; i++) b.ico((.8 + R() * .35) * s, pick(LEAF), x + Math.sin(i * 2.4) * .65 * s, (2 + (i % 3) * .55) * s, z + Math.cos(i * 2.4) * .65 * s, {d: 1, ry: R() * 3}); };
  const palm = (x, z, h = 4.4) => { for (let i = 0; i < 7; i++) b.cyl(.12, .16, h / 7 + .03, i % 2 ? '#a57c52' : '#96704a', x + i * i * .012, -.5 + i * h / 7, z, {n: 8}); for (let i = 0; i < 9; i++) { const a = i * .698; b.at(x + .6, h - .45, z, a, () => { b.box(.32, .03, 1, LEAF[i % 4], 0, .1, .5, {rx: -.25}); b.box(.26, .03, 1, LEAF[i % 4], 0, .02, 1.35, {rx: .35}); b.box(.14, .03, .7, LEAF[i % 4], 0, -.45, 2, {rx: .85}); }); } b.sph(.14, '#7a5236', x + .7, h - .6, z + .15, {n: 8}); b.sph(.14, '#7a5236', x + .5, h - .62, z - .1, {n: 8}); };
  [[-19, 16], [-14.5, 18.4], [5, 18.6], [18.5, 17], [19.4, 3], [-19.4, 1], [-19, -8], [19.3, -9]].forEach(([x, z]) => { b.box(1.8, .3, 1.8, '#f4f1ea', x, -.45, z); b.box(1.6, .06, 1.6, '#5b4230', x, -.18, z); tree(x, z, 1.05); }); [[11.5, 18.2], [-9.6, 18.4], [.6, 18.4]].forEach(([x, z]) => palm(x, z));
  for (let i = 0; i < 90; i++) { const a = R() * 6.283, r = 36 + R() * 52, x = Math.sin(a) * r, z = Math.cos(a) * r; if (z > 14) continue; tree(x, z, 1 + R() * .9); }
  // air mancur
  b.cyl(2.5, 2.6, .5, '#f4f1ea', 12, -.45, 14.8, {n: 40}); b.cyl(2.3, 2.3, .06, '#5cc3ee', 12, 0, 14.8, {n: 40, k: 'water'}); b.cyl(.2, .35, 1.3, '#f4f1ea', 12, -.3, 14.8); b.cyl(.9, .3, .2, '#f4f1ea', 12, .9, 14.8, {n: 28}); b.cyl(.8, .8, .04, '#5cc3ee', 12, 1.09, 14.8, {n: 28, k: 'water'});
  const bench = (x, z, ry) => b.at(x, -.38, z, ry, () => { for (let i = 0; i < 4; i++) b.box(1.9, .05, .11, WOOD, 0, .42, -.2 + i * .14); for (let i = 0; i < 3; i++) b.box(1.9, .1, .04, WOOD, 0, .56 + i * .14, -.3); [-.8, .8].forEach(s => b.box(.07, .44, .5, DARK, s, 0, 0)); }); bench(7.6, 14.8, Math.PI / 2); bench(12, 19, Math.PI); bench(-13, 14.2, 0); spot('bangku', 'luar', 7.7, 14.8, Math.PI / 2, {pose: 'sit', y: -.4}); 
  const lamp = (x, z) => { b.cyl(.05, .08, 3.6, DARK, x, -.45, z, {n: 8}); b.sph(.22, '#fff0c4', x, 3.3, z, {k: 'glow'}); LIGHTS.push([x, 3.3, z]); }; [[-17, 12.6], [-10.6, 13.6], [1, 13.6], [16.6, 12.6], [-16, 21], [0, 21], [16, 21]].forEach(p => lamp(...p));
  // gerobak bakso
  b.at(-14.5, -.4, 20.2, .15, () => { b.box(1.9, .8, .8, '#2f7df0', 0, .45, 0); b.box(2.1, .06, 1, '#fff', 0, 1.25, 0); [[-.9, -.4], [.9, -.4], [-.9, .4], [.9, .4]].forEach(([x, z]) => b.box(.05, .95, .05, '#fff', x, 1.25, z)); for (let i = 0; i < 6; i++) b.box(.38, .1, 1.3, i % 2 ? '#fff' : '#e5484d', -.95 + i * .38, 2.2, 0); b.box(.9, .5, .7, '#dff1ff', -.4, 1.3, 0, {k: 'glass'}); b.cyl(.26, .24, .3, STEEL, .55, 1.3, 0, {k: 'metal'}); [-.6, .6].forEach(x => b.tor(.32, .05, DARK, x, .32, .45)); for (let i = 0; i < 5; i++) b.sph(.06, '#a9805f', -.7 + i * .14, 1.36, .05, {n: 8}); }); spot('bakso', 'luar', -14.6, 19, 0, {y: -.4, ex: -10.5}); spot('beli', 'luar', -13.4, 18.9, -.4, {y: -.4, ex: -10.5}); spot('jalan1', 'luar', 21, 20.4, 0, {y: -.4}); spot('jalan2', 'luar', -21, 13.4, 0, {y: -.4}); spot('selfie', 'luar', 9, 17.6, 2.3, {y: -.4});
  // sepeda motor
  ['#e5484d', '#3a6bff', '#fff', '#19b58a', '#ffb800'].forEach((c, i) => b.at(17.6, -.38, 6.4 - i * 1.15, .2, () => { [-.55, .55].forEach(x => b.tor(.24, .07, '#20242f', x, .3, 0)); b.rbox(.7, .28, .26, c, -.15, .4, 0); b.rbox(.6, .1, .24, DARK, -.25, .68, 0); b.rbox(.12, .6, .3, c, .42, .35, 0, {rz: .3}); b.box(.05, .05, .6, DARK, .36, .98, 0); b.sph(.07, '#fff6d0', .5, .82, 0, {n: 8}); }));
  // tiang bendera
  b.cyl(.05, .07, 7, '#fff', -17.6, -.4, 14.4, {n: 8}); b.cyl(.4, .5, .2, '#f4f1ea', -17.6, -.4, 14.4);
  // kota di kejauhan
  for (let i = 0; i < 46; i++) { const a = i / 46 * 6.283 + R() * .08, r = 62 + R() * 26, x = Math.sin(a) * r, z = Math.cos(a) * r; if (z > 8) continue; const h = 5 + R() * 15, w = 5 + R() * 5, c = pick(['#f3e3d0', '#e2e8f2', '#f6cfae', '#cfdcec', '#f2f0ea', '#e9b793']); b.at(x, -.5, z, a, () => { b.box(w, h, w, c, 0, 0, 0); b.box(w + .3, .4, w + .3, '#fff', 0, h, 0); for (let y = 1.4; y < h - 1; y += 1.9) for (let k = -w / 2 + .9; k < w / 2 - .4; k += 1.4) b.box(.75, 1, .06, R() < .3 ? '#ffe3a1' : '#6d8fb3', k, y, -w / 2 - .02, {k: 'cityglow'}); }); }
}
export function makeWorld(scene) {
  const cityGlow = new THREE.MeshStandardMaterial({vertexColors: true, roughness: .4}), mats = {...SCREENS, cityglow: cityGlow}, floors = [];
  [floor0, floor1, floor2, floor3, roof].forEach((fn, i) => { const b = new Builder(); fn(b); const g = b.build(mats); g.userData = {i, base: i * FH, colliders: b.colliders}; g.position.y = i * FH;
    g.doors = []; [-1, 1].forEach(s => { const d = new THREE.Mesh(new THREE.BoxGeometry(.06, 2.46, .8), new THREE.MeshStandardMaterial({color: '#c3cad6', metalness: .7, roughness: .3})); d.position.set(13, 1.24, s * .4); d.userData.s = s; d.castShadow = true; g.add(d); g.doors.push(d); });
    scene.add(g); floors.push(g); });
  const b = new Builder(); outside(b); const ext = b.build(mats); scene.add(ext);
  const cb = new Builder(); cb.kind = 'out'; cb.box(6.4, .16, 3.4, '#d8743c', -5, 2.95, 11.6); [-7.8, -2.2].forEach(x => cb.box(.16, 3.35, .16, DARK, x, -.4, 13)); cb.box(5.8, .04, .2, '#fff3d6', -5, 2.92, 12.9, {k: 'glow'}); const canopy = cb.build(); scene.add(canopy);
  // papan nama
  const sign = textTex('WIRDAN OFFICE AI', {w: 2048, h: 200, size: 150}); const sm = new THREE.Mesh(new THREE.PlaneGeometry(18, 1.76), new THREE.MeshBasicMaterial({map: sign, transparent: true, toneMapped: false, side: THREE.DoubleSide})); sm.position.set(0, 2.05, 10.36);
  const bg = new THREE.Mesh(new THREE.BoxGeometry(18.6, 1.9, .16), new THREE.MeshStandardMaterial({color: '#c9502c', roughness: .6})); bg.position.set(0, 2.05, 10.26); bg.castShadow = true; floors[4].add(sm, bg);
  // inti Company Brain
  const core = new THREE.Group(); core.position.set(6, 1.75, -6); const cm = new THREE.MeshBasicMaterial({color: '#7fe0ff', wireframe: true}), ball = new THREE.Mesh(new THREE.IcosahedronGeometry(.72, 2), cm), inn = new THREE.Mesh(new THREE.SphereGeometry(.44, 24, 16), new THREE.MeshBasicMaterial({color: '#d8f6ff'})), rings = [1, 1.18, 1.36].map((r, i) => { const m = new THREE.Mesh(new THREE.TorusGeometry(r, .02, 8, 64), new THREE.MeshBasicMaterial({color: ['#5ad1ff', '#ffd166', '#ff9fe0'][i]})); m.rotation.set(i * 1.1 + .6, i, 0); core.add(m); return m; }); core.add(ball, inn); floors[0].add(core);
  // bendera
  const fg = new THREE.PlaneGeometry(1.9, 1.2, 14, 6), fc = new Float32Array(fg.attributes.position.count * 3), red = new THREE.Color('#e01b24'); for (let i = 0; i < fg.attributes.position.count; i++) { const r = fg.attributes.position.getY(i) >= 0; fc.set(r ? [red.r, red.g, red.b] : [1, 1, 1], i * 3); } fg.setAttribute('color', new THREE.BufferAttribute(fc, 3)); const flag = new THREE.Mesh(fg, new THREE.MeshStandardMaterial({vertexColors: true, side: THREE.DoubleSide})); flag.position.set(-16.6, 5.85, 14.4); flag.castShadow = true; scene.add(flag);
  // mobil
  const cars = ['#e5484d', '#ffb800', '#2f7df0', '#f4f1ea', '#19b58a'].map((c, i) => { const q = new Builder(); q.kind = 'out'; const bus = i === 1; q.rbox(bus ? 5.4 : 3.6, bus ? 1.5 : .6, 1.6, c, 0, .35, 0, {r: .15}); q.rbox(bus ? 5 : 2, .6, 1.45, '#2c3a52', -.1, bus ? 1.3 : .85, 0, {r: .15}); if (!bus) q.rbox(1.8, .12, 1.4, c, -.1, 1.4, 0); else q.rbox(5.3, .25, 1.6, '#fff', 0, 1.85, 0); [-1, 1].forEach(s => [-1, 1].forEach(t => q.cyl(.33, .33, .24, '#20242f', s * (bus ? 1.7 : 1.1), .2, t * .72, {rx: 1.57}))); [-.5, .5].forEach(z => q.box(.05, .14, .3, '#fff3c4', bus ? 2.7 : 1.8, .6, z, {k: 'glow'})); const g = q.build(); const dir = i % 2 ? -1 : 1; g.position.set(i * 34 - 80, -.45, 26 + dir * 2); g.rotation.y = dir > 0 ? 0 : Math.PI; g.userData = {dir, v: 7 + i}; scene.add(g); return g; });
  // awan
  const clouds = []; for (let i = 0; i < 9; i++) { const q = new Builder(); for (let k = 0; k < 6; k++) q.ico(2 + R() * 2, '#ffffff', (k - 2.5) * 2.5, R() * 1.2, R() * 2, {d: 2, sy: .6, k: 'cloud'}); const g = q.build({cloud: cloudMat}); g.position.set(-90 + i * 22, 30 + R() * 14, -50 - R() * 40); scene.add(g); clouds.push(g); }
  return {floors, ext, canopy, cityGlow, sign, fx(t, dt, near) {
    core.position.y = 1.75 + Math.sin(t * 1.3) * .08; ball.rotation.y = t * .4; rings.forEach((r, i) => { r.rotation.x += dt * (.5 + i * .2); r.rotation.y += dt * .3; }); inn.scale.setScalar(1 + Math.sin(t * 3) * .05);
    const p = fg.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) + .95; p.setZ(i, Math.sin(x * 3.2 - t * 5) * .12 * x); } p.needsUpdate = true;
    cars.forEach(c => { c.position.x += c.userData.dir * c.userData.v * dt; if (Math.abs(c.position.x) > 92) c.position.x = -92 * c.userData.dir; }); clouds.forEach(c => { c.position.x += dt * .5; if (c.position.x > 100) c.position.x = -100; });
    floors.forEach((f, i) => f.doors.forEach(d => { const z = d.userData.s * (near[i] ? 1.12 : .4); d.position.z += (z - d.position.z) * Math.min(1, dt * 6); }));
  }};
}
export const cloudMat = new THREE.MeshStandardMaterial({vertexColors: true, roughness: 1, emissive: '#ffffff', emissiveIntensity: .35});
