import * as THREE from 'three';
import { organic } from './materials.js';

const store = {}; let bin, geoCache = {};
export const MODELS = store;
export async function loadModels(base = 'assets/', onProgress = () => {}) {
  const j = await (await fetch(base + 'models.json')).json(), total = j.bytes ?? 38e6, ch = []; let got = 0;
  for (const part of j.parts ?? ['models.bin']) { const r = await fetch(base + part); if (!r.ok) throw Error(`${part}: ${r.status}`); const rd = r.body.getReader(); for (;;) { const { done, value } = await rd.read(); if (done) break; ch.push(value); got += value.length; onProgress(Math.min(1, got / total), got); } }
  bin = new Uint8Array(got); let o = 0; for (const c of ch) { bin.set(c, o); o += c.length; } bin = bin.buffer; Object.assign(store, j.models);
}
export function geo(id, lod = 0) {
  const k = id + lod; if (geoCache[k]) return geoCache[k];
  const h = store[id]; if (!h) throw Error('no model ' + id); const l = h.lods[lod], g = new THREE.BufferGeometry(), q = new Uint16Array(bin, l.p, l.n * 4), p = new Float32Array(l.n * 3), s = h.s / 65535;
  for (let i = 0; i < l.n; i++) for (let a = 0; a < 3; a++) p[i * 3 + a] = q[i * 4 + a] * s + h.min[a];
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); const at = (n, T, off, norm) => g.setAttribute(n, new THREE.BufferAttribute(new T(bin, off, l.n * 4), 4, norm));
  at('normal', Int8Array, l.nr, true); at('color', Uint8Array, l.c, true); at('aMat', Uint8Array, l.m, true); if (l.si !== undefined) { at('skinIndex', Uint8Array, l.si, false); at('skinWeight', Uint8Array, l.sw, true); }
  g.setIndex(new THREE.BufferAttribute(l.w === 2 ? new Uint16Array(bin, l.x, l.i) : new Uint32Array(bin, l.x, l.i), 1));
  g.boundingBox = new THREE.Box3(new THREE.Vector3(...h.min), new THREE.Vector3(...h.max)); g.boundingSphere = g.boundingBox.getBoundingSphere(new THREE.Sphere()); if (h.bones) g.boundingSphere.radius *= 1.35;
  return geoCache[k] = g;
}
let sharedStatic, sharedSkin; export const staticMat = () => sharedStatic ??= organic(); export const skinMat = () => sharedSkin ??= organic();
export const mesh = (id, lod = 0, mat = staticMat()) => new THREE.Mesh(geo(id, lod), mat);

const E = new THREE.Euler();
// A living creature: skinned mesh with procedural animation driven by gait phase and attack weight.
export class Creature extends THREE.Group {
  constructor(id, mat = skinMat()) {
    super(); this.id_ = id; const h = store[id]; this.h = h; this.gait = Math.random() * 6; this.t = Math.random() * 20; this.move = 0; this.atk = 0;
    this.bones = (h.bones ?? [[-1, 0, 0, 0]]).map(b => { const o = new THREE.Bone(); o.position.set(b[1], b[2], b[3]); return o; });
    (h.bones ?? []).forEach((b, i) => { if (b[0] >= 0) { const p = h.bones[b[0]]; this.bones[i].position.set(b[1] - p[1], b[2] - p[2], b[3] - p[3]); this.bones[b[0]].add(this.bones[i]); } });
    this.rest = this.bones.map(b => b.position.clone()); this.add(this.bones[0]); this.updateMatrixWorld(true); this.skel = new THREE.Skeleton(this.bones); this.acc = new Float32Array(this.bones.length * 6);
    this.lod = [0, 1].map(l => { const m = new THREE.SkinnedMesh(geo(id, l), mat); m.bind(this.skel, new THREE.Matrix4()); m.bindMode = 'attached'; m.visible = l === 0; m.castShadow = l === 0; this.add(m); return m; });
  }
  setLod(l) { this.lod[0].visible = l === 0; this.lod[1].visible = l === 1; }
  setMat(m) { this.lod.forEach(x => x.material = m); }
  animate(dt, speed = 0, atk = 0, rate = 1) { // speed 0..1 move weight
    this.t += dt * rate; this.move += (Math.min(1, speed) - this.move) * Math.min(1, dt * 6); this.gait += dt * (4 + 7 * speed) * rate; this.atk = atk; const a = this.acc; a.fill(0);
    for (const c of this.h.chan ?? []) { const m = c[5], v = m === 0 ? Math.sin(this.t * c[3] + c[4]) * c[2] : m === 1 ? Math.sin(this.gait * c[3] + c[4]) * c[2] * this.move : c[2] * atk; a[c[0] * 6 + c[1]] += v; }
    this.bones.forEach((b, i) => { const k = i * 6; b.rotation.set(a[k], a[k + 1], a[k + 2]); if (a[k + 3] || a[k + 4] || a[k + 5]) b.position.set(this.rest[i].x + a[k + 3], this.rest[i].y + a[k + 4], this.rest[i].z + a[k + 5]); });
  }
}
export function disposeAll() { geoCache = {}; }
