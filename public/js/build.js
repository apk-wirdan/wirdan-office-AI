// Perakit geometri: ribuan balok kecil digabung menjadi sedikit mesh per lantai.
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

export const uNight = {value: 0};
function litInside(m) { // malam: benda di dalam gedung diterangi lampu plafon
  m.onBeforeCompile = s => {
    s.uniforms.uNight = uNight;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvWp=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;uniform float uNight;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      {vec2 q=abs(fract(vWp.xz/vec2(5.,4.3)+vec2(.5,.5))-.5)*2.;float p=1.-smoothstep(0.,1.15,length(q));
      totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.8,.56)*uNight*(.24+.62*p);}`);
  };
  return m;
}
export const MAT = {
  matte: litInside(new THREE.MeshStandardMaterial({vertexColors: true, roughness: .78})),
  skin: litInside(new THREE.MeshStandardMaterial({vertexColors: true, roughness: .62})),
  metal: litInside(new THREE.MeshStandardMaterial({vertexColors: true, roughness: .28, metalness: .65})),
  out: new THREE.MeshStandardMaterial({vertexColors: true, roughness: .85}),
  glass: new THREE.MeshStandardMaterial({vertexColors: true, transparent: true, opacity: .17, roughness: .05, metalness: .3, depthWrite: false, side: THREE.DoubleSide}),
  water: new THREE.MeshStandardMaterial({vertexColors: true, transparent: true, opacity: .75, roughness: .05, metalness: .2}),
  glow: new THREE.MeshBasicMaterial({vertexColors: true}),
};
const C = new THREE.Color(), M = new THREE.Matrix4(), E = new THREE.Euler(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3();
const mat = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => new THREE.Matrix4().compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), S.set(sx, sy, sz));

export class Builder {
  constructor() { this.parts = {}; this.m = new THREE.Matrix4(); this.cap = null; this.colliders = []; this.kind = 'matte'; }
  add(g, color, kind, m) {
    if (g.index) g = g.toNonIndexed();
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    M.multiplyMatrices(this.m, m); g.applyMatrix4(M);
    const n = g.attributes.position.count, a = new Float32Array(n * 3); C.set(color);
    for (let i = 0; i < n; i++) { a[i * 3] = C.r; a[i * 3 + 1] = C.g; a[i * 3 + 2] = C.b; }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    (this.parts[kind || this.kind] ??= []).push(g);
    if (this.cap) { g.computeBoundingBox(); this.cap.union(g.boundingBox); }
    return this;
  }
  // y selalu sisi bawah benda
  box(w, h, d, c, x = 0, y = 0, z = 0, o = {}) { return this.add(new THREE.BoxGeometry(w, h, d), c, o.k, mat(x, y + h / 2, z, o.rx, o.ry, o.rz)); }
  rbox(w, h, d, c, x = 0, y = 0, z = 0, o = {}) { return this.add(new RoundedBoxGeometry(w, h, d, o.s || 1, Math.min(o.r ?? .05, w / 2.01, h / 2.01, d / 2.01)), c, o.k, mat(x, y + h / 2, z, o.rx, o.ry, o.rz)); }
  cyl(rt, rb, h, c, x = 0, y = 0, z = 0, o = {}) { return this.add(new THREE.CylinderGeometry(rt, rb, h, o.n || 16), c, o.k, mat(x, y + h / 2, z, o.rx, o.ry, o.rz)); }
  sph(r, c, x = 0, y = 0, z = 0, o = {}) { return this.add(new THREE.SphereGeometry(r, o.n || 14, o.m || 10, 0, 6.2832, 0, o.t || Math.PI), c, o.k, mat(x, y, z, o.rx, o.ry, o.rz, o.sx, o.sy, o.sz)); }
  ico(r, c, x, y, z, o = {}) { return this.add(new THREE.IcosahedronGeometry(r, o.d ?? 1), c, o.k, mat(x, y, z, o.rx, o.ry, o.rz, o.sx, o.sy, o.sz)); }
  tor(r, t, c, x = 0, y = 0, z = 0, o = {}) { return this.add(new THREE.TorusGeometry(r, t, 8, o.n || 24, o.a || 6.2832), c, o.k, mat(x, y, z, o.rx, o.ry, o.rz)); }
  cap_(r, l, c, x = 0, y = 0, z = 0, o = {}) { return this.add(new THREE.CapsuleGeometry(r, l, 4, 12), c, o.k, mat(x, y, z, o.rx, o.ry, o.rz, o.sx, o.sy, o.sz)); }
  plane(w, h, k, x, y, z, ry = 0, rx = 0) { return this.add(new THREE.PlaneGeometry(w, h), '#ffffff', k, mat(x, y, z, rx, ry)); }
  at(x, y, z, ry, fn) { const o = this.m.clone(); this.m.multiply(mat(x, y, z, 0, ry)); fn(this); this.m.copy(o); return this; }
  furn(x, z, ry, fn, solid = true) { // perabot + kotak tabrakan otomatis
    const outer = this.cap; this.cap = new THREE.Box3(); this.at(x, 0, z, ry, fn);
    if (solid) this.colliders.push([this.cap.min.x, this.cap.min.z, this.cap.max.x, this.cap.max.z]);
    this.cap = outer; return this;
  }
  build(mats = {}) {
    const g = new THREE.Group();
    for (const [k, list] of Object.entries(this.parts)) {
      const mesh = new THREE.Mesh(mergeGeometries(list, false), mats[k] || MAT[k]);
      const solid = ['matte', 'metal', 'out', 'skin'].includes(k);
      mesh.castShadow = solid; mesh.receiveShadow = solid; if (k === 'glass') mesh.renderOrder = 5;
      g.add(mesh); list.forEach(x => x.dispose());
    }
    this.parts = {}; return g;
  }
}
export function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  t.redraw = (...a) => { x.clearRect(0, 0, w, h); draw(x, w, h, ...a); t.needsUpdate = true; }; t.redraw(); return t;
}
