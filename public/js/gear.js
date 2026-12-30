// How weapons sit in a fist and on the belt.
import * as THREE from 'three';
import { mesh, MODELS } from './assets.js';
import { SLOTS, WEAPONS } from '../shared/config.js';
import { organic } from './materials.js';
const V = (...a) => new THREE.Vector3(...a), D = Math.PI / 180;
// In hand space (fingers +Z, thumb +Y, palm +X): p is where the middle of the grip goes, r how the item is turned, c the point of the model that is its grip, f how far the fingers close
export const GRIP = {
  pistol:   { p: [.041, .002, .032], c: [0, -.045, -.022] },
  revolver: { p: [.041, .002, .032], c: [0, 0, 0] },
  rifle:    { p: [.043, .002, .032], c: [0, -.05, -.03] },
  smg:      { p: [.042, .002, .032], c: [0, 0, 0] },
  knife:    { p: [.041, .004, .032], r: [-52, 0, 0], c: [0, 0, -.036] },
  sword:    { p: [.042, .004, .032], r: [-52, 0, 0], c: [0, 0, 0] },
  bat:      { p: [.043, .004, .032], r: [-52, 0, 0], c: [0, 0, 0] },
  bandage:  { p: [.06, .0, .038], r: [0, 0, 0], c: [0, 0, 0], f: .8 },
  medkit:   { p: [.043, .0, .034], r: [0, 0, 0], c: [0, 0, 0] },
};
export function fit(id, lod = 0) { const g = GRIP[id], o = new THREE.Group(), m = mesh(id, lod); m.position.set(-g.c[0], -g.c[1], -g.c[2]); o.add(m); o.position.set(...g.p); if (g.r) o.rotation.set(g.r[0] * D, g.r[1] * D, g.r[2] * D); o.home = o.position.clone(); o.turn = o.rotation.clone(); o.model = m; return o; }
export const SHOT = { pistol: ['#ffd27a', .009], revolver: ['#ffae5a', .012], rifle: ['#b48aff', .013], smg: ['#7df0ff', .0065] };
export const muzzle = id => { const m = MODELS[id]; return V(0, { pistol: .031, revolver: .066, rifle: .03, smg: .05 }[id] ?? 0, m.max[2]); };

// ---------------- the belt. origin at the eyes, facing -Z
const AT = [V(-.2, -.35, -.05), V(.2, -.35, -.05), V(0, -.35, -.19)]; // primary, secondary, other
const STOW = { pistol: [1, 0], revolver: [.95, 0], smg: [.85, 0], rifle: [.68, .03], knife: [1, 0], sword: [.72, 0], bat: [.76, 0], bandage: [1, 0], medkit: [.62, 0] };
let beltG, padG; const RING = new THREE.MeshBasicMaterial({ color: '#7dffcf', transparent: true, opacity: .5, depthWrite: false, toneMapped: false, fog: false }), BELT = new THREE.MeshStandardMaterial({ color: '#2b2350', roughness: .42, metalness: .55 }), BUCKLE = new THREE.MeshStandardMaterial({ color: '#ffcf7a', roughness: .3, metalness: .8 });
export class Waist extends THREE.Group {
  constructor(own = false) {
    super(); this.own = own; this.ids = [null, null, null]; this.hide = [false, false, false]; this.hot = [0, 0, 0]; this.yaw = null;
    beltG ??= (() => { const s = new THREE.Shape(); s.absellipse(0, 0, .182, .174, 0, Math.PI * 2); const h = new THREE.Path(); h.absellipse(0, 0, .166, .158, 0, Math.PI * 2); s.holes.push(h); return new THREE.ExtrudeGeometry(s, { depth: .026, bevelEnabled: true, bevelSize: .004, bevelThickness: .004, bevelSegments: 2, curveSegments: 48 }).rotateX(Math.PI / 2).translate(0, .013, 0); })(); padG ??= new THREE.TorusGeometry(.036, .0035, 8, 32);
    this.belt = new THREE.Mesh(beltG, BELT); this.belt.position.y = -.33; this.belt.castShadow = true; this.add(this.belt); for (const [x, z, r] of [[-.176, 0, Math.PI / 2], [.176, 0, Math.PI / 2], [0, -.168, 0]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(.05, .036, .012), BUCKLE); b.position.set(x, -.33, z); b.rotation.y = r; this.add(b); }
    this.slots = AT.map((p, i) => { const g = new THREE.Group(); g.position.copy(p); this.add(g); if (own) { g.ring = new THREE.Mesh(padG, RING.clone()); g.ring.rotation.x = -Math.PI / 2 + .5; g.add(g.ring); } g.item = null; return g; });
  }
  set(ids) { (ids ?? []).forEach((id, i) => { if (this.ids[i] === id) return; const s = this.slots[i]; s.item?.removeFromParent(); s.item = null; this.ids[i] = id; if (!id) return; const o = new THREE.Group(), m = mesh(id, this.own ? 0 : 1), g = GRIP[id], k = STOW[id][0]; m.position.set(-g.c[0], -g.c[1], -g.c[2]); o.add(m); o.scale.setScalar(k); o.k = k;
    if (i === 0) o.rotation.set(74 * D, Math.PI, 0, 'YXZ'); else if (i === 1) { o.rotation.set(74 * D, Math.PI, 0, 'YXZ'); } else if (id === 'medkit') { o.rotation.set(0, 0, 90 * D); o.position.set(0, .02, .02); m.position.z -= .12; m.rotation.x = 0; o.rotation.set(90 * D, 0, 90 * D, 'XYZ'); } else o.rotation.set(0, Math.PI, 0);
    o.position.y += STOW[id][1]; m.castShadow = true; s.add(o); s.item = o; }); }
  // hands: where the free hands are (own belt only), so the slot in reach can light up
  update(dt, eye, yaw, hands) {
    this.position.copy(eye); this.rotation.y = yaw; this.updateMatrixWorld(); this.near = [-1, -1]; if (hands) hands.forEach((h, k) => { if (!h) return; let b = .185; this.slots.forEach((s, i) => { if (!this.ids[i] || this.hide[i]) return; const d = s.getWorldPosition(V()).distanceTo(h); if (d < b) { b = d; this.near[k] = i; } }); });
    this.slots.forEach((s, i) => { const on = this.near.includes(i); this.hot[i] += ((on ? 1 : 0) - this.hot[i]) * Math.min(1, dt * 14); if (s.item) { s.item.visible = !this.hide[i]; s.item.scale.setScalar(s.item.k * (1 + this.hot[i] * .16)); } if (s.ring) { s.ring.visible = !!this.ids[i]; s.ring.material.opacity = .22 + this.hot[i] * .7; s.ring.scale.setScalar(1 + this.hot[i] * .35); } });
  }
}
