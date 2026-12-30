import * as THREE from 'three';
import { MeshBVH } from 'three-mesh-bvh';
const V = () => new THREE.Vector3(), _p = V(), _c = V(), _d = V(), _n = V(), _box = new THREE.Box3(), _s = new THREE.Sphere(), _t = V(), _e = V(), _ray = new THREE.Ray(), PROBE = [[.31, .9, .3], [-.74, .52, -.43], [.45, .38, -.81]].map(a => new THREE.Vector3(...a).normalize());

// A triangle soup with a BVH, placed by a matrix that may move, turn and scale it evenly. `solid`: closed shapes, so a body that gets inside is let out
export class Collider {
  constructor(geometry, matrix = new THREE.Matrix4()) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', geometry.getAttribute('position')); if (geometry.index) g.setIndex(geometry.index.clone()); this.bvh = new MeshBVH(g, { targetLeafSize: 8 }); this.on = true; this.box = this.bvh.getBoundingBox(new THREE.Box3()); this.place(matrix);
  }
  share(matrix) { const c = Object.create(Collider.prototype); c.bvh = this.bvh; c.on = true; c.solid = this.solid; c.box = this.box; c.place(matrix); return c; }
  place(m) { this.m = m.clone(); this.inv = m.clone().invert(); this.k = m.getMaxScaleOnAxis(); this.wbox = this.box.clone().applyMatrix4(m); return this; }
}
export class Physics {
  constructor() { this.cols = []; this.normal = V(); }
  add(c) { this.cols.push(c); return c; }
  remove(c) { const i = this.cols.indexOf(c); if (i >= 0) this.cols.splice(i, 1); }
  // is a point (in the collider's own space) buried in it? asks three rays whether they leave more surfaces than they enter
  inside(c, p) { let v = 0; for (const d of PROBE) { _ray.origin.copy(p); _ray.direction.copy(d); let n = 0; for (const h of c.bvh.raycast(_ray, THREE.DoubleSide)) n += h.face.normal.dot(d) > 0 ? 1 : -1; if (n > 0) v++; } return v > 1; }
  // push a sphere out of the geometry; returns true if it touched. normal is left in this.normal
  resolve(p, r) {
    let hit = false; for (let it = 0; it < 4; it++) {
      let any = false; for (const c of this.cols) {
        if (!c.on || c.wbox.distanceToPoint(p) > r) continue; const R = r / c.k; _p.copy(p).applyMatrix4(c.inv); _s.center.copy(_p); _s.radius = R; let best = R * R, found = false, side = 0;
        c.bvh.shapecast({ intersectsBounds: b => b.intersectsSphere(_s), intersectsTriangle: t => { t.closestPointToPoint(_p, _c); const d = _c.distanceToSquared(_p); if (!(found ? d <= best + 1e-9 : d < best)) return; t.getNormal(_n); _e.copy(_p).sub(_c); const f = d < 1e-10 ? 0 : _e.dot(_n) / Math.sqrt(d); if (!found || d < best - 1e-9 || Math.abs(f) > Math.abs(side)) { best = d; side = f; found = true; _d.copy(d < 1e-10 ? _n : _e); } } });
        if (found) { let l = Math.sqrt(best) * c.k; if (c.solid && side < -.02 && this.inside(c, _p)) { _d.negate(); l = -l; } _d.normalize().transformDirection(c.m); p.addScaledVector(_d, r - l + 1e-4); this.normal.copy(_d); any = hit = true; }
      } if (!any) break;
    } return hit;
  }
  // move a sphere from a towards b. stops at the first contact unless slide > 0. result written to out
  sweep(a, b, r, out, slide = 0) {
    out.copy(a); _t.copy(b).sub(a); const L = _t.length(), n = Math.min(40, Math.max(1, Math.ceil(L / (r * .6)))), step = _t.clone().multiplyScalar(1 / n); let hit = false;
    for (let i = 0; i < n; i++) { out.add(step); if (this.resolve(out, r)) { hit = true; if (!slide) return true; const k = step.dot(this.normal); if (k < 0) step.addScaledVector(this.normal, -k); step.multiplyScalar(slide); } } return hit;
  }
  ray(o, d, max = 100) { let best = max, hit = null; for (const c of this.cols) { if (!c.on) continue; _ray.origin.copy(o).applyMatrix4(c.inv); _ray.direction.copy(d).transformDirection(c.inv); if (!_ray.intersectsBox(c.box) && !c.box.containsPoint(_ray.origin)) continue; const h = c.bvh.raycastFirst(_ray, THREE.DoubleSide, 0, best / c.k); if (h && h.distance * c.k < best) { best = h.distance * c.k; hit = { distance: best, point: o.clone().addScaledVector(d, best), normal: h.face.normal.clone().transformDirection(c.m), col: c }; } } return hit; }
}

const HAND_R = .05, HEAD_R = .16, BODY_R = .19, BODY_Y = -.4, ARM = 1.5, UNSTICK = .9, HIST = 9, STEP = .5, PULL = 14; // STEP: ledges a walker climbs without jumping. PULL: fastest a hand may drag you, m/s
// Hand-driven locomotion in the style popularised by Gorilla Tag: hands stick to what they touch,
// pushing moves you the other way, and letting go throws you.
export class Locomotion {
  constructor(phys, rig) { this.ph = phys; this.rig = rig; this.vel = V(); this.last = [V(), V()]; this.touch = [false, false]; this.was = [false, false]; this.head = V(); this.lastHead = V(); this.hist = []; this.lastPos = V(); this.speed = 1; this.gravity = 9.8; this.grounded = false; this.onTouch = null; this.hands = [V(), V()]; this.surfVel = [0, 0]; this.body = V(); this.lift = 0; }
  // headLocal: head in rig space. the rig only ever yaws
  sync() { this.head.copy(this.headLocal).applyMatrix4(this.rig.matrixWorld); }
  teleport(p, yaw, headLocal) { this.rig.rotation.y = yaw; this.rig.updateMatrixWorld(); const h = (headLocal ?? this.headLocal ?? V()).clone().applyQuaternion(this.rig.quaternion); this.rig.position.copy(p).sub(h); this.rig.updateMatrixWorld(); this.vel.set(0, 0, 0); this.hist.length = 0; this.head.copy(p); this.lastHead.copy(p); this.lastPos.copy(this.rig.position); this.touch = [false, false]; this.was = [false, false]; this.fresh = true; this.lift = 0; }
  // a hand left behind an obstacle comes back once nothing is in the way, instead of yanking you to it later
  stray(i, cur) { const g = cur.distanceTo(this.last[i]); if (g < .3) return false; if (g < UNSTICK) { const d = cur.clone().sub(this.head), l = d.length(); if (l > .01 && this.ph.ray(this.head, d.divideScalar(l), l)) return false; } this.last[i].copy(cur); return true; }
  // room to climb a low ledge ahead? returns how high it is
  ledge(x, z) { const { ph } = this, a = this.body.clone(), h = this.head.clone(), o = V(), q = V(); if (ph.sweep(h, q.copy(h).setY(h.y + STEP), HEAD_R, o) || ph.sweep(h.setY(h.y + STEP), q.set(h.x + x * .26, h.y, h.z + z * .26), HEAD_R, o)) return 0; if (ph.sweep(a, q.copy(a).setY(a.y + STEP), BODY_R * .96, o)) return 0; const t = a.clone().setY(a.y + STEP); if (ph.sweep(t, q.set(t.x + x * .26, t.y, t.z + z * .26), BODY_R * .96, o)) return 0; t.copy(q); if (!ph.sweep(t, q.setY(q.y - STEP), BODY_R, o) || ph.normal.y < .6) return 0; const up = o.y - a.y; return up > .02 && up <= STEP ? up + .02 : 0; }
  hand(i, out) { out.copy(this.handLocal[i]).applyMatrix4(this.rig.matrixWorld); _t.copy(out).sub(this.head); if (_t.length() > ARM) out.copy(this.head).addScaledVector(_t.normalize(), ARM); return out; }
  update(dt, headLocal, handLocal, walk) {
    dt = Math.min(dt, .05); this.headLocal = headLocal; this.handLocal = handLocal; const { ph, rig, vel } = this, cur = [V(), V()], fin = V(), first = [V(), V()]; rig.updateMatrixWorld(); this.sync(); this.hand(0, cur[0]); this.hand(1, cur[1]);
    if (this.fresh) { this.last[0].copy(cur[0]); this.last[1].copy(cur[1]); this.lastHead.copy(this.head); this.body.set(this.head.x, this.head.y + (this.bodyY ?? BODY_Y), this.head.z); this.fresh = false; }
    const start = this.head.clone(); let wish = 0;
    if (!walk) {
      const col = [false, false], g = 2 * 9.8 * dt * dt; for (const i of [0, 1]) { const to = cur[i].clone(); to.y -= g; if (ph.sweep(this.last[i], to, HAND_R, fin)) { first[i].copy(this.was[i] ? this.last[i] : fin).sub(cur[i]); vel.set(0, 0, 0); col[i] = true; if (!this.was[i]) this.onTouch?.(i, this.surfVel[i], fin); } }
      const both = (col[0] || this.was[0]) && (col[1] || this.was[1]), mv = first[0].add(first[1]); if (both) mv.multiplyScalar(.5); mv.clampLength(0, PULL * dt);
      const target = this.head.clone().add(mv); if (ph.sweep(this.lastHead, target, HEAD_R, fin, 1)) mv.copy(fin).sub(this.head); if (mv.lengthSq()) { rig.position.add(mv); rig.updateMatrixWorld(); this.sync(); }
      for (const i of [0, 1]) { this.hand(i, cur[i]); if (ph.sweep(this.last[i], cur[i], HAND_R, fin, both ? 0 : .97)) { this.surfVel[i] = fin.distanceTo(this.last[i]) / dt; this.last[i].copy(fin); col[i] = true; } else { this.surfVel[i] = cur[i].distanceTo(this.last[i]) / dt; this.last[i].copy(cur[i]); } if (this.stray(i, cur[i])) col[i] = false; }
      this.hist.push(rig.position.clone().sub(this.lastPos).divideScalar(dt)); if (this.hist.length > HIST) this.hist.shift();
      if (col[0] || col[1]) { const a = this.hist.reduce((s, v) => s.add(v), V()).divideScalar(this.hist.length), l = a.length(); if (l > .3) vel.copy(a).multiplyScalar(Math.min(1.12 * this.speed, 6.6 * this.speed / l)); }
      this.touch = col; this.was = [...col];
    } else { this.last[0].copy(cur[0]); this.last[1].copy(cur[1]); const k = 1 - Math.exp(-dt * (this.grounded ? 12 : 3)); vel.x += (walk.x * 4.6 * this.speed - vel.x) * k; vel.z += (walk.z * 4.6 * this.speed - vel.z) * k; if (walk.jump && this.grounded) { vel.y = 5.2 * Math.sqrt(this.speed); this.grounded = false; } }
    // free flight + body
    this.lastPos.copy(rig.position); const held = this.touch[0] || this.touch[1]; if (walk) wish = Math.max(0, vel.x * walk.x + vel.z * walk.z) / (Math.hypot(walk.x, walk.z) || 1); if (this.lift > 0 && walk) { const up = Math.min(this.lift, 2.6 * dt), h0 = this.head.clone(); this.lift = !walk.x && !walk.z ? 0 : this.lift - up; ph.sweep(h0, h0.clone().setY(h0.y + up), HEAD_R, fin); rig.position.add(fin).sub(h0); this.sync2(); vel.y = this.gravity * dt; } if (!held || walk) { vel.y -= this.gravity * dt; const h0 = this.head.clone(), to = h0.clone().addScaledVector(vel, dt); ph.sweep(h0, to, HEAD_R, fin, 1); rig.position.add(fin).sub(h0); }
    // body rests on the ground and is pushed out of walls
    this.sync2(); _p.copy(this.head); const b = V().set(this.head.x, this.head.y + (this.bodyY ?? BODY_Y), this.head.z), b0 = b.clone(); this.grounded = false; const gone = this.body.distanceTo(b0); if (gone > .05 && gone < 1.5 ? ph.sweep(this.body, b0, BODY_R, b, 1) : ph.resolve(b, BODY_R)) { const push = b.clone().sub(b0), n = push.clone().normalize(); /* at rest on a slope: stay put instead of creeping downhill */ if (n.y > .72 && (walk ? !walk.x && !walk.z && Math.hypot(vel.x, vel.z) < .6 : vel.length() < .6)) { push.set(0, push.length() / n.y, 0); vel.set(0, 0, 0); } rig.position.add(push); const k = vel.dot(n); if (k < 0) vel.addScaledVector(n, -k); if (n.y > .55) { this.grounded = true; /* walkable slopes grip: take back the part of gravity that pulls you downhill */ if (!walk && n.y > .72 && n.y < .999) { const g = this.gravity * dt; vel.x -= g * n.x * n.y; vel.y -= g * (n.y * n.y - 1); vel.z -= g * n.z * n.y; } if (!walk) { const f = Math.exp(-dt * 3.2); vel.x *= f; vel.z *= f; } } this.sync2(); }
    const h = this.head.clone(); if (ph.resolve(h, HEAD_R)) { const push = h.clone().sub(this.head), n = push.clone().normalize(), k = vel.dot(n); rig.position.add(push); if (k < 0) vel.addScaledVector(n, -k); this.sync2(); }
    if (vel.length() > 16) vel.setLength(16); this.lastHead.copy(this.head); this.body.set(this.head.x, this.head.y + (this.bodyY ?? BODY_Y), this.head.z);
    if (walk && wish > .5 && !(this.lift > 0) && (this.grounded || this.wasG)) { const l = Math.hypot(walk.x, walk.z), x = walk.x / l, z = walk.z / l; if ((this.head.x - start.x) * x + (this.head.z - start.z) * z < wish * dt * .45) this.lift = this.ledge(x, z); } this.wasG = this.grounded; this.hands[0].copy(this.last[0]); this.hands[1].copy(this.last[1]);
    if (!walk && !held) for (const i of [0, 1]) { this.hand(i, cur[i]); if (this.stray(i, cur[i])) { /* back with you */ } else if (ph.sweep(this.last[i], cur[i], HAND_R, fin, 1)) this.last[i].copy(fin); else this.last[i].copy(cur[i]); this.hands[i].copy(this.last[i]); } else if (walk) for (const i of [0, 1]) this.hand(i, this.hands[i]);
  }
  sync2() { this.rig.updateMatrixWorld(); this.sync(); }
  turn(a) { const h = this.head.clone(); this.rig.rotation.y += a; this.sync2(); this.rig.position.add(h.sub(this.head)); this.sync2(); this.hist.forEach(v => v.applyAxisAngle(V().set(0, 1, 0), a)); this.fresh = !(this.touch[0] || this.touch[1]); if (this.touch[0] || this.touch[1]) { this.touch = [false, false]; this.was = [false, false]; this.fresh = true; } this.lastPos.copy(this.rig.position); }
}
