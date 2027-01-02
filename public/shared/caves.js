// Cave systems: a mouth in a hillside, a tunnel down through the crust, and one or two halls the size of a planet area.
// Shared by the server (floors and walls for creatures) and the browser (the rock itself), so both agree on every metre.
import { AREA } from './areas.js';
const mix = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), sm = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const h3 = (x, y, z) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1274126177); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967295; };
const n3 = (x, y, z) => { const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z); x -= X; y -= Y; z -= Z; const a = x * x * (3 - 2 * x), b = y * y * (3 - 2 * y), c = z * z * (3 - 2 * z), l = (i, j) => mix(h3(X, Y + i, Z + j), h3(X + 1, Y + i, Z + j), a); return mix(mix(l(0, 0), l(1, 0), b), mix(l(0, 1), l(1, 1), b), c) * 2 - 1; };
export const SLOPE = .46, TUBE_W = 2.15, TUBE_H = 3.3, RUN = 9; // RUN: length of the open cutting in front of a mouth
const CUT = 1.8, HILL = 3.4, DISH = new Set(['glowgrotto', 'sunlesslake', 'hole']); // halls shaped around their middle. the rest are level under the landmark

export class Cave {
  constructor(i, noise) { this.i = i; this.n = noise; this.tunnels = []; this.halls = []; this.solid = []; }
  // ---- the ground above: a rocky hill with a cutting that leads into it
  local(x, z) { const m = this.mouth, dx = x - m.x, dz = z - m.z; return [dx * m.dx + dz * m.dz, -dx * m.dz + dz * m.dx]; }
  shape(x, z, h) {
    const m = this.mouth, [u, v] = this.local(x, z); if (u < -RUN - 1 || u > 15 || Math.abs(v) > 12) return h; const e = Math.hypot((u - 4.6) / (u < 4.6 ? 5.4 : 9.5), v / 8.6); h += HILL * (1 - sm(.25, 1, e)) * (1 + .18 * this.n(x * .4, z * .4));
    if (u < 1) { const t = clamp((u + RUN) / RUN), f = mix(m.y0, m.y, t), w = (1 - sm(1.9, 4.2, Math.abs(v))) * (1 - sm(0, .9, u)) * sm(-RUN - 1, -RUN + 1.5, u); h = mix(h, Math.min(h, f), w); } return h;
  }
  // ---- plan view: how far inside the open space a point is, and the floor there
  col(x, z) {
    const c = { d: -1e9, floor: 0, s: 0, hall: null, amp: .3, t: [], k: [] }; let W = 0, F = 0;
    for (const T of this.tunnels) { let b = 1e9, o = null; for (let i = 0; i < T.length - 1; i++) { const p = T[i], q = T[i + 1], ex = q.x - p.x, ez = q.z - p.z, t = clamp(((x - p.x) * ex + (z - p.z) * ez) / (ex * ex + ez * ez)), d = Math.hypot(x - p.x - ex * t, z - p.z - ez * t); if (d < b) { b = d; o = [d, mix(p.y, q.y, t), mix(p.w, q.w, t), mix(p.h, q.h, t), mix(p.s, q.s, t)]; } } c.t.push(o); const d = o[2] - o[0], w = Math.exp(clamp(d, -9, 9) * 1.5); W += w; F += w * o[1]; if (d > c.d) { c.d = d; c.s = o[4]; } }
    for (const H of this.halls) { const dx = x - H.x, dz = z - H.z, L = Math.hypot(dx, dz), r = H.r * (1 + .13 * this.n(dx / (L || 1) * 1.3 + H.x, dz / (L || 1) * 1.3 + H.z)), q = L / r, f = H.y + (q < 1 ? (1 - sm(.68, .98, q)) * AREA[H.type].h(dx, dz, H.r, this.n) * (DISH.has(H.type) ? 1 : sm(.12, .36, q)) : 0), d = r - L; c.k.push([q, f, H.H, r]); const w = Math.exp(clamp(d, -9, 9) * 1.5); W += w; F += w * f; if (d > c.d) { c.d = d; c.s = 99; } if (d > 0 && d > (c.hd ?? 0)) { c.hd = d; c.hall = H; } }
    c.floor = F / W + this.n(x * .35, z * .35) * .12; c.amp = c.hall ? .3 + .65 * sm(0, 4, c.hd) : .3; return c;
  }
  // positive inside the open space, negative in rock
  sdf(x, y, z, c = this.col(x, z)) {
    const Y = y - c.floor; let s = -1e9; const u = v => { if (s < -1e8) { s = v; return; } const k = 1.1, h = clamp(.5 + .5 * (v - s) / k); s = mix(s, v, h) + k * h * (1 - h); };
    for (const [lat, , w, h] of c.t) { const cy = h * .4, yr = Y > cy ? h - cy : cy + 1.2; u((1 - Math.hypot(lat / w, (Y - cy) / yr)) * Math.min(w, yr)); }
    for (const [q, , H] of c.k) { const y1 = Math.max(0, Y) / H; u((1 - Math.pow(q * q * q + y1 * y1 * y1, 1 / 3)) * H * 1.05); }
    if (s < -3) return s; const a = c.amp; s += n3(x * .33, y * .4, z * .33) * a + Math.abs(n3(x * .8 + 5, y * .8, z * .8)) * a * .55 - a * .25; return Math.min(s, Y);
  }
  ceil(x, z) { const c = this.col(x, z); let y = c.floor + 1; while (y < c.floor + 12 && this.sdf(x, y, z, c) > 0) y += .2; return y; }
  floor(x, z) { return this.col(x, z).floor; }
  // in the open space, doorway included, or only just touching its walls
  open(x, y, z) { const c = this.col(x, z); return c.d > -.6 && this.sdf(x, y, z, c) > -.45; }
  // is this point in (or a little way into the rock around) the cave, rather than on the surface?
  holds(x, y, z, surface) { const c = this.col(x, z); return c.d > -1.4 && c.s > .6 && y < c.floor + 11 && y > c.floor - 1.6 && (c.s > 9 || y < surface - .7) && y < surface + .5 ? c : null; }
}

// Finds room for a system. `surf` is the ground without caves, `avoid(x, z, r)` says how crowded a mouth would be.
export function digCave(i, R, rad, surf, areas, others, noise, type, wantTwo, minPad = -99) {
  const inWay = (h, c) => others.some(o => o.halls.some(q => Math.hypot(q.x - h.x, q.z - h.z) < q.r + h.r + 7) || o.tunnels.flat().some(p => Math.hypot(p.x - h.x, p.z - h.z) < h.r + 7) || (c && Math.hypot(o.mouth.x - c.mouth.x, o.mouth.z - c.mouth.z) < 26));
  const low = (x, z, r) => { let m = 1e9; for (let a = 0; a < 12; a++) for (const k of [0, .55, 1]) m = Math.min(m, surf(x + Math.cos(a * .5236) * r * k, z + Math.sin(a * .5236) * r * k)); return m; };
  for (let tr = 0; tr < 600; tr++) {
    const pad = Math.max(minPad, 9 - tr * .022), a = R() * 6.283, dm = 25 + R() * (rad * .74 - 25), dir = R() * 6.283, turn = (R() < .5 ? -1 : 1) * (.35 + R() * .85), c = new Cave(i, noise), m = c.mouth = { x: Math.cos(a) * dm, z: Math.sin(a) * dm, dx: Math.cos(dir), dz: Math.sin(dir), a: Math.atan2(-Math.cos(dir), -Math.sin(dir)) };
    const X = u => m.x + m.dx * u, Z = u => m.z + m.dz * u; if (Math.hypot(X(-RUN - 4), Z(-RUN - 4)) < 15 || Math.hypot(X(6), Z(6)) < 19) continue;
    if (areas.some(q => [-6, 5].some(u => { const d = Math.hypot(q.x - X(u), q.z - Z(u)); return d < (AREA[q.type].water !== undefined ? q.r + 6 : Math.max(11, q.r + pad)); }))) continue;
    m.y0 = surf(X(-RUN), Z(-RUN)); const y1 = surf(m.x, m.z); if (Math.abs(m.y0 - y1) > 1.3) continue; m.y = Math.min(m.y0, y1) - CUT;
    const r = (rad < 60 ? 12.5 : 13.5) + R() * 3, T = type(); let L = 24, H = null, pts = null; const hh = AREA[T].H;
    for (let k = 0; k < 4; k++) { const b = dir + turn, bx = X(L * .5) + Math.cos(b) * (L * .5 + r * .62), bz = Z(L * .5) + Math.sin(b) * (L * .5 + r * .62), y = low(bx, bz, r + 1) - 2.6 - hh; H = { x: bx, z: bz, r, y, H: hh, type: T, rot: R() * 6.283 }; L = Math.max(20, (m.y - y) / SLOPE + 1); }
    if (Math.hypot(H.x, H.z) + r > rad * 1.0 || L > 46 || inWay(H, c)) continue; const path = (P, y0, y1, w = TUBE_W, h = TUBE_H, neck) => { const o = [], N = 14; let s = 0; for (let k = 0; k <= N; k++) { const t = k / N, x = (1 - t) ** 2 * P[0][0] + 2 * t * (1 - t) * P[1][0] + t * t * P[2][0], z = (1 - t) ** 2 * P[0][1] + 2 * t * (1 - t) * P[1][1] + t * t * P[2][1]; if (k) s += Math.hypot(x - o[k - 1].x, z - o[k - 1].z); const n = neck ? 1 - Math.exp(-(((t - .5) / .16) ** 2)) : 1; o.push({ x, z, s, w: mix(1.35, w, n) * (1 + .12 * Math.sin(k * 1.9)), h: mix(2.35, h, n) }); } o.forEach(p => p.y = mix(y0, y1, p.s / s)); return o; };
    const b = dir + turn, e = [H.x - Math.cos(b) * r * .72, H.z - Math.sin(b) * r * .72]; pts = path([[m.x, m.z], [X(L * .45), Z(L * .45)], e], m.y, H.y); const back = { x: X(-3.2), z: Z(-3.2), y: mix(m.y, m.y0, 3.2 / RUN), w: TUBE_W, h: TUBE_H, s: -3.2 }; c.tunnels.push([back, ...pts]); c.halls.push(H);
    if (pts.some(p => p.s > 3 && c.shape(p.x, p.z, surf(p.x, p.z)) - p.y - p.h < .9) || pts.some(p => Math.hypot(p.x, p.z) > rad || inWay({ x: p.x, z: p.z, r: 3 }))) continue;
    if (wantTwo) for (let q = 0; q < 50; q++) { // a second hall further in, behind a narrow neck
      const g = R() * 6.283, r2 = 12.5 + R() * 3, gap = 9 + R() * 4, D = r + gap + r2, T2 = type(T), x = H.x + Math.cos(g) * D, z = H.z + Math.sin(g) * D; if (Math.hypot(x, z) + r2 > rad * 1.0 || inWay({ x, z, r: r2 }) || pts.some(p => Math.hypot(p.x - x, p.z - z) < r2 + 5 || (p.s < pts[14].s - r * .8 && Math.hypot(p.x - H.x - Math.cos(g) * (r + 4), p.z - H.z - Math.sin(g) * (r + 4)) < 8))) continue;
      const y = Math.min(H.y - 1.5 - R() * 2, low(x, z, r2 + 1) - 2.6 - AREA[T2].H); if (H.y - y > (gap + 5) * SLOPE) continue; const k = (R() - .5) * 7, A = [H.x + Math.cos(g) * r * .78, H.z + Math.sin(g) * r * .78], B = [x - Math.cos(g) * r2 * .78, z - Math.sin(g) * r2 * .78]; c.tunnels.push(path([A, [(A[0] + B[0]) / 2 - Math.sin(g) * k, (A[1] + B[1]) / 2 + Math.cos(g) * k], B], H.y, y, TUBE_W, TUBE_H, true)); c.halls.push({ x, z, r: r2, y, H: AREA[T2].H, type: T2, rot: R() * 6.283 }); break;
    }
    c.halls.forEach((h, j) => { h.id = `k${i}${j}`; h.cave = i; }); return c;
  }
  return null;
}
