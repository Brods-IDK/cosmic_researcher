// Sculpting toolkit: signed-distance primitives are blended together and meshed with surface nets,
// then combined with precise analytic parts (eyes, petals, horns, crystals). Everything carries
// colour, glow, roughness, metalness, baked ambient occlusion and bone weights.
export const TAU = Math.PI * 2;
export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len = a => Math.hypot(a[0], a[1], a[2]);
export const norm = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const mix = (a, b, t) => a + (b - a) * t;
export const mix3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const polar = (a, r, y = 0) => [Math.sin(a) * r, y, Math.cos(a) * r];
const hexCache = {};
// hex -> linear rgb
export const C = c => Array.isArray(c) ? c : hexCache[c] ??= [1, 3, 5].map(i => { const v = parseInt(c.slice(i, i + 2), 16) / 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; });

export function rng(seed) {
  let h = 2166136261; for (const ch of String(seed)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return () => { h |= 0; h = h + 0x6D2B79F5 | 0; let t = Math.imul(h ^ h >>> 15, 1 | h); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
const hash = (x, y, z) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1274126177); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967295; };
export function noise(x, y, z) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z); x -= X; y -= Y; z -= Z;
  const u = x * x * (3 - 2 * x), v = y * y * (3 - 2 * y), w = z * z * (3 - 2 * z);
  const l = (a, b, t) => a + (b - a) * t;
  return l(l(l(hash(X, Y, Z), hash(X + 1, Y, Z), u), l(hash(X, Y + 1, Z), hash(X + 1, Y + 1, Z), u), v),
    l(l(hash(X, Y, Z + 1), hash(X + 1, Y, Z + 1), u), l(hash(X, Y + 1, Z + 1), hash(X + 1, Y + 1, Z + 1), u), v), w) * 2 - 1;
}
export const fbm = (p, f = 1, o = 4) => { let s = 0, a = .5; for (let i = 0; i < o; i++) { s += a * noise(p[0] * f + i * 7.1, p[1] * f, p[2] * f); f *= 2.03; a *= .5; } return s; };
// cell noise: distance to nearest and second nearest feature point
export function cells(p, f = 1) {
  const q = mul(p, f), b = q.map(Math.floor); let d1 = 9, d2 = 9, id = 0;
  for (let x = -1; x < 2; x++) for (let y = -1; y < 2; y++) for (let z = -1; z < 2; z++) {
    const X = b[0] + x, Y = b[1] + y, Z = b[2] + z;
    const d = Math.hypot(X + hash(X, Y, Z) - q[0], Y + hash(X + 99, Y, Z) - q[1], Z + hash(X, Y + 99, Z) - q[2]);
    if (d < d1) { d2 = d1; d1 = d; id = hash(X, Y, Z + 99); } else if (d < d2) d2 = d;
  }
  return [d1, d2, id];
}
// euler XYZ rotation matrix rows
export const rotM = ([x, y, z]) => { const [a, b, c, d, e, f] = [Math.cos(x), Math.sin(x), Math.cos(y), Math.sin(y), Math.cos(z), Math.sin(z)]; return [[c * e, -c * f, d], [a * f + b * e * d, a * e - b * f * d, -b * c], [b * f - a * e * d, b * e + a * f * d, a * c]]; };
export const rot = (m, v) => [dot(m[0], v), dot(m[1], v), dot(m[2], v)];
const unrot = (m, v) => [m[0][0] * v[0] + m[1][0] * v[1] + m[2][0] * v[2], m[0][1] * v[0] + m[1][1] * v[1] + m[2][1] * v[2], m[0][2] * v[0] + m[1][2] * v[1] + m[2][2] * v[2]];
export const perp = d => norm(cross(d, Math.abs(d[1]) > .9 ? [1, 0, 0] : [0, 1, 0]));

export function curve(pts, n) { // Catmull-Rom
  if (pts.length < 3) { const o = []; for (let i = 0; i <= n; i++) o.push(mix3(pts[0], pts[1], i / n)); return o; }
  const out = [], s = pts.length - 1;
  for (let i = 0; i <= n; i++) {
    const t = i / n * s, k = Math.min(s - 1, Math.floor(t)), f = t - k;
    const p0 = pts[k - 1] || add(pts[k], sub(pts[k], pts[k + 1])), p1 = pts[k], p2 = pts[k + 1], p3 = pts[k + 2] || add(p2, sub(p2, p1));
    out.push([0, 1, 2].map(a => .5 * (2 * p1[a] + (p2[a] - p0[a]) * f + (2 * p0[a] - 5 * p1[a] + 4 * p2[a] - p3[a]) * f * f + (3 * p1[a] - p0[a] - 3 * p2[a] + p3[a]) * f * f * f)));
  }
  return out;
}
const along = (arr, t) => { if (!Array.isArray(arr)) return arr; const x = t * (arr.length - 1), i = Math.min(arr.length - 2, Math.floor(x)); return mix(arr[i], arr[i + 1], x - i); };

export class Model {
  constructor(id, q = 1) {
    this.id = id; this.q = q; this.rand = rng(id); this.prims = []; this.parts = []; this.bones = []; this.chan = [];
    this.tris = 5200; this.ground = false; this.dispF = null; this.paintF = null; this.det = .5; this.meta = {};
    this.bone('root', null, [0, 0, 0]);
  }
  R(a = 1, b) { return b === undefined ? this.rand() * a : a + this.rand() * (b - a); }
  bone(name, parent, pos) { this.bones.push({ name, parent: parent === null ? -1 : this.bi(parent ?? 'root'), pos }); return name; }
  bi(n) { if (n === undefined) return 0; const i = this.bones.findIndex(b => b.name === n); if (i < 0) throw Error(this.id + ': no bone ' + n); return i; }
  // axis 0-2 rotate xyz, 3-5 move xyz. mode 0 idle, 1 while moving (gait phase), 2 attack
  anim(bone, axis, amp, freq = 1, phase = 0, mode = 0) { if (this.q === 1) this.chan.push([this.bi(bone), axis, +amp.toFixed(3), +freq.toFixed(3), +phase.toFixed(3), mode]); }

  // ---- sculpted primitives (o: color, bone, k blend, op:'sub', glow, rough, metal)
  ell(c, r, o = {}) { if (!Array.isArray(r)) r = [r, r, r]; this.prims.push({ t: 0, c, r, m: o.rot ? rotM(o.rot) : null, br: Math.max(...r), bc: c, ...this.po(o, Math.min(...r)) }); return this; }
  cap(a, b, ra, rb, o = {}) { rb ??= ra; this.prims.push({ t: 1, a, b, ra, rb, br: len(sub(a, b)) / 2 + Math.max(ra, rb), bc: mix3(a, b, .5), ...this.po(o, Math.min(ra, rb)) }); return this; }
  bx(c, s, r, o = {}) { this.prims.push({ t: 2, c, e: s, r, m: o.rot ? rotM(o.rot) : null, br: len(s), bc: c, ...this.po(o, Math.min(...s)) }); return this; }
  tor(c, R, r, o = {}) { this.prims.push({ t: 3, c, R, r, m: o.rot ? rotM(o.rot) : null, br: R + r, bc: c, ...this.po(o, r) }); return this; }
  po(o, rmin) { return { k: o.k ?? rmin * .6, sub: o.op === 'sub', bone: this.bi(o.bone), color: typeof o.color === 'function' ? o.color : C(o.color ?? '#999999'), glow: o.glow ?? 0, rough: o.rough ?? .6, metal: o.metal ?? 0, s: Math.max(.006, rmin * (o.soft ?? .3)) }; }
  // chain of round cones along a curve. bones: list spread along the chain
  chain(pts, radii, o = {}) {
    const n = o.n ?? Math.max(4, pts.length * 3), c = curve(pts, n);
    for (let i = 0; i < n; i++) {
      const t = (i + .5) / n; const bone = o.bones ? o.bones[Math.min(o.bones.length - 1, Math.floor(t * o.bones.length))] : o.bone;
      const col = o.color2 ? mix3(C(o.color), C(o.color2), t) : o.color;
      this.cap(c[i], c[i + 1], along(radii, i / n), along(radii, (i + 1) / n), { ...o, bone, color: col, k: o.k ?? Math.min(...[].concat(radii)) * .5, glow: along(o.glow ?? 0, t) });
    }
    return this;
  }
  disp(f) { this.dispF = f; return this; }
  // f(p, n, color, info) may change color in place; may return {glow, rough, metal}
  paint(f) { this.paintF = f; return this; }

  primD(P, p) {
    if (P.t === 0) { let q = sub(p, P.c); if (P.m) q = unrot(P.m, q); const r = P.r, a = Math.hypot(q[0] / r[0], q[1] / r[1], q[2] / r[2]), b = Math.hypot(q[0] / (r[0] * r[0]), q[1] / (r[1] * r[1]), q[2] / (r[2] * r[2])); return b < 1e-9 ? -Math.min(...r) : a * (a - 1) / b; }
    if (P.t === 1) {
      const ba = sub(P.b, P.a), l2 = dot(ba, ba), rr = P.ra - P.rb, a2 = l2 - rr * rr, il2 = 1 / l2, pa = sub(p, P.a), y = dot(pa, ba), z = y - l2;
      const q = [pa[0] * l2 - ba[0] * y, pa[1] * l2 - ba[1] * y, pa[2] * l2 - ba[2] * y], x2 = dot(q, q), y2 = y * y * l2, z2 = z * z * l2, k = Math.sign(rr) * rr * rr * x2;
      if (a2 <= 0) return Math.min(len(pa) - P.ra, len(sub(p, P.b)) - P.rb);
      if (Math.sign(z) * a2 * z2 > k) return Math.sqrt(x2 + z2) * il2 - P.rb;
      if (Math.sign(y) * a2 * y2 < k) return Math.sqrt(x2 + y2) * il2 - P.ra;
      return (Math.sqrt(x2 * a2 * il2) + y * rr) * il2 - P.ra;
    }
    let q = sub(p, P.c); if (P.m) q = unrot(P.m, q);
    if (P.t === 2) { const d = [0, 1, 2].map(i => Math.abs(q[i]) - P.e[i] + P.r); return Math.hypot(Math.max(d[0], 0), Math.max(d[1], 0), Math.max(d[2], 0)) + Math.min(Math.max(...d), 0) - P.r; }
    return Math.hypot(Math.hypot(q[0], q[2]) - P.R, q[1]) - P.r;
  }
  sdf(p, bare) {
    let d = 1e3;
    for (const P of this.prims) {
      const lb = Math.hypot(p[0] - P.bc[0], p[1] - P.bc[1], p[2] - P.bc[2]) - P.br;
      if (P.sub) { if (lb > P.k - Math.min(0, d) && -lb < d - P.k) continue; const e = -this.primD(P, p), h = clamp(.5 - .5 * (d - e) / P.k); d = mix(d, e, h) + P.k * h * (1 - h); continue; }
      if (lb > d + P.k) continue;
      const e = this.primD(P, p); if (P.k <= 0) { d = Math.min(d, e); continue; }
      const h = clamp(.5 + .5 * (d - e) / P.k); d = mix(d, e, h) - P.k * h * (1 - h);
    }
    if (this.dispF && !bare && d < this.dispR) d += this.dispF(p, d);
    return d;
  }
  grad(p, e = .002) { const f = q => this.sdf(q); return norm([f([p[0] + e, p[1], p[2]]) - f([p[0] - e, p[1], p[2]]), f([p[0], p[1] + e, p[2]]) - f([p[0], p[1] - e, p[2]]), f([p[0], p[1], p[2] + e]) - f([p[0], p[1], p[2] - e])]); }

  // ---- analytic parts
  push(P, o = {}) { // P: {p:[...], n:[...], t:[0..1 along], i:[...]}
    const c1 = C(o.color ?? '#999999'), c2 = o.color2 ? C(o.color2) : null, bone = this.bi(o.bone), chain = o.bones?.map(b => this.bi(b));
    const v = P.p.map((p, k) => {
      const t = P.t?.[k] ?? 0; let c = c2 ? mix3(c1, c2, t) : [...c1], glow = along(o.glow ?? 0, t), rough = o.rough ?? .5, metal = o.metal ?? 0;
      if (o.fn) { const x = o.fn(p, P.n[k], c, t, P.u?.[k] ?? 0); if (x) { c = x.color ?? c; glow = x.glow ?? glow; rough = x.rough ?? rough; metal = x.metal ?? metal; } }
      let w = [[bone, 1]];
      if (chain) { const x = clamp(t * chain.length - .5, 0, chain.length - 1), a = Math.floor(x), b = Math.min(chain.length - 1, a + 1); w = [[chain[a], 1 - (x - a)], [chain[b], x - a]]; }
      return { p, n: P.n[k], c, glow, rough, metal, w, det: o.det ?? .15 };
    });
    this.parts.push({ v, i: P.i }); return this;
  }
  seg(n, min = 3) { return Math.max(min, Math.round(n * (this.q < 1 ? .45 : 1))); }
  grid(nu, nv, f) { // f(u,v) -> [p, t]; computes smooth normals numerically
    const p = [], n = [], t = [], us = [], i = [], e = 1e-3;
    for (let a = 0; a <= nv; a++) for (let b = 0; b <= nu; b++) {
      const u = b / nu, v = a / nv, P = f(u, v), du = sub(f(Math.min(1, u + e), v), f(Math.max(0, u - e), v));
      let vv = v, dv = sub(f(u, Math.min(1, v + e)), f(u, Math.max(0, v - e))), N = cross(du, dv);
      if (len(N) < 1e-9) { vv = v < .5 ? v + .02 : v - .02; N = cross(sub(f(Math.min(1, u + e), vv), f(Math.max(0, u - e), vv)), sub(f(u, vv + e), f(u, vv - e))); }
      p.push(P); n.push(norm(N)); t.push(v); us.push(u);
      if (a < nv && b < nu) { const k = a * (nu + 1) + b; i.push(k, k + 1, k + nu + 2, k, k + nu + 2, k + nu + 1); }
    }
    return { p, n, t, u: us, i };
  }
  sphere(c, r, o = {}) {
    if (!Array.isArray(r)) r = [r, r, r]; const m = rotM(o.rot ?? [0, 0, 0]), s = this.seg(o.seg ?? 16, 6);
    return this.push(this.grid(s, Math.max(4, s >> 1), (u, v) => { const a = -u * TAU, b = v * Math.PI; return add(c, rot(m, [Math.sin(b) * Math.sin(a) * r[0], -Math.cos(b) * r[1], Math.sin(b) * Math.cos(a) * r[2]])); }), o);
  }
  // eyeball looking along dir. rings are placed exactly on the iris/pupil borders so they stay crisp
  eye(c, r, dir, o = {}) {
    const d = norm(dir), x = perp(d), y = cross(d, x), pu = o.pupil ?? .38, ir = o.iris ?? .75, slit = o.slit ?? 1;
    const A = [0, pu * .5, pu, pu + .03, (pu + ir) / 2, ir, ir + .03, 1.2, 1.7, 2.3, Math.PI], S = this.seg(o.seg ?? 20, 8);
    const p = [], n = [], ix = [], rg = [];
    A.forEach((a, j) => { for (let k = 0; k <= S; k++) { const t = k / S * TAU, sx = j > 0 && j < 4 ? slit : 1; const v = norm(add(mul(d, Math.cos(a)), add(mul(x, Math.sin(a) * Math.cos(t) * sx), mul(y, Math.sin(a) * Math.sin(t))))); p.push(add(c, mul(v, r))); n.push(v); rg.push(j); } });
    for (let j = 0; j < A.length - 1; j++) for (let k = 0; k < S; k++) { const a = j * (S + 1) + k; ix.push(a, a + S + 1, a + S + 2, a, a + S + 2, a + 1); }
    const col = { p: C(o.pupilColor ?? '#05060a'), i: C(o.color ?? '#ffb52e'), j: C(o.color2 ?? o.color ?? '#ffb52e'), w: C(o.white ?? '#f4f1ea') };
    let q = 0; this.push({ p, n, i: ix }, { ...o, color: '#ffffff', color2: null, rough: .06, det: 0, fn: () => { const j = rg[q++]; return { color: j < 3 ? col.p : j < 5 ? (j === 3 ? col.j : mix3(col.i, col.j, .5)) : j < 6 ? col.i : col.w, glow: j >= 3 && j < 6 ? (o.glow ?? 0) : j >= 6 ? (o.glowW ?? 0) : 0 }; } });
    if (o.shine !== 0) this.sphere(add(c, mul(norm(add(d, add(mul([0, 1, 0], .55), mul(x, .3)))), r * .92)), r * .16, { color: '#ffffff', glow: .9, bone: o.bone, seg: 8, rough: 0, det: 0 });
    return this;
  }
  tube(pts, radii, o = {}) {
    const n = Math.max(2, this.seg(o.n ?? pts.length * 4, 3)), c = curve(pts, n), S = this.seg(o.seg ?? 10, 4); let N = perp(norm(sub(c[1], c[0])));
    const fr = c.map((p, i) => { const T = norm(sub(c[Math.min(n, i + 1)], c[Math.max(0, i - 1)])); N = norm(sub(N, mul(T, dot(N, T)))); return [N, cross(T, N), T]; });
    const p = [], nn = [], t = [], us = [], ix = [];
    for (let i = 0; i <= n; i++) for (let k = 0; k <= S; k++) {
      const a = k / S * TAU, tt = i / n, tw = (o.twist ?? 0) * tt, rr = along(radii, tt) * (o.wave ? o.wave(a, tt) : 1), dir = add(mul(fr[i][0], Math.cos(a + tw)), mul(fr[i][1], Math.sin(a + tw)));
      const slope = (along(radii, Math.min(1, tt + .02)) - along(radii, Math.max(0, tt - .02))) / .04 / (len(sub(c[n], c[0])) + 1e-6);
      p.push(add(c[i], mul(dir, rr))); nn.push(norm(sub(dir, mul(fr[i][2], slope)))); t.push(tt); us.push(k / S);
      if (i < n && k < S) { const q = i * (S + 1) + k; ix.push(q, q + 1, q + S + 2, q, q + S + 2, q + S + 1); }
    }
    for (const e of [0, n]) if (along(radii, e / n) > 1e-4 && !o.open) { const b = p.length, d = mul(fr[e][2], e ? 1 : -1); p.push(c[e]); nn.push(d); t.push(e / n); us.push(0); for (let k = 0; k <= S; k++) { p.push(p[e * (S + 1) + k]); nn.push(d); t.push(e / n); us.push(0); if (k < S) e ? ix.push(b, b + 1 + k, b + 2 + k) : ix.push(b, b + 2 + k, b + 1 + k); } }
    return this.push({ p, n: nn, t, u: us, i: ix }, o);
  }
  cone(a, b, r, o = {}) { const c = o.bend ? [a, add(mix3(a, b, .55), o.bend), b] : [a, mix3(a, b, .5), b]; return this.tube(c, [r, r * .82, r * .5, .0004], { seg: 8, n: 6, rough: .35, ...o }); }
  // profile [[radius, height]...] spun around `dir`. wave(angle, t) scales radius, lift(angle,t) moves along the axis
  lathe(at, dir, prof, o = {}) {
    const d = norm(dir), x = perp(d), z = cross(x, d), n = this.seg(o.n ?? prof.length * 4, 4), S = this.seg(o.seg ?? 24, 7), pr = curve(prof.map(q => [q[0], q[1], 0]), 60);
    return this.push(this.grid(S, n, (u, v) => { const q = v * 60, i = Math.min(59, Math.floor(q)), P = mix3(pr[i], pr[i + 1], q - i), a = u * TAU, r = Math.max(0, P[0]) * (o.wave ? o.wave(a, v) : 1), y = P[1] + (o.lift ? o.lift(a, v) : 0); return add(at, add(mul(d, y), add(mul(x, Math.cos(a) * r), mul(z, Math.sin(a) * r)))); }), o);
  }
  // leaf / petal / wing blade. curl bends toward -up, cup raises the edges, shape: [base width power, tip power]
  petal(at, dir, L, W, o = {}) {
    let d = norm(dir), up = o.up ? norm(sub(o.up, mul(d, dot(o.up, d)))) : perp(perp(d)); if (!o.up && up[1] < 0) up = mul(up, -1);
    const side = cross(d, up), nu = this.seg(o.nu ?? 6, 2), nv = this.seg(o.nv ?? 9, 3), [a, b] = o.shape ?? [.6, .7], cu = o.curl ?? .5, m = Math.pow(a / (a + b), a) * Math.pow(b / (a + b), b), sp = [];
    let p = at, ang = o.start ?? 0; const N = 40; for (let i = 0; i <= N; i++) { sp.push([p, ang]); const s = i / N; ang += cu / N * (o.curlEase ? 2 * s : 1); p = add(p, add(mul(d, Math.cos(ang) * L / N), mul(up, -Math.sin(ang) * L / N))); }
    const wf = v => Math.pow(clamp(v, 0, 1), a) * Math.pow(1 - clamp(v, 0, 1), b) / m;
    return this.push(this.grid(nu, nv, (u, v) => {
      const q = v * N, i = Math.min(N - 1, Math.floor(q)), P = mix3(sp[i][0], sp[i + 1][0], q - i), g = mix(sp[i][1], sp[i + 1][1], q - i), nrm = add(mul(up, Math.cos(g)), mul(d, Math.sin(g))), s = u * 2 - 1;
      let w = wf(v) * W * (o.edge ? o.edge(v, s) : 1), h = (o.cup ?? .3) * s * s * w + (o.fold ?? 0) * Math.abs(s) * w + (o.ruffle ? Math.sin(v * (o.rf ?? 18)) * o.ruffle * s * s * Math.sign(s) : 0);
      return add(P, add(mul(side, s * w), mul(nrm, h)));
    }), { rough: .45, ...o });
  }
  crystal(at, dir, L, r, o = {}) {
    const d = norm(dir), x = perp(d), z = cross(x, d), S = o.sides ?? 6, p = [], n = [], t = [], ix = [], tw = this.R(TAU), tip = o.tip ?? .3, off = add(mul(x, this.R(-.3, .3) * r), mul(z, this.R(-.3, .3) * r));
    const ring = (h, s) => Array.from({ length: S }, (_, k) => add(at, add(mul(d, h), add(mul(x, Math.cos(k / S * TAU + tw) * r * s * (1 + .12 * Math.sin(k * 2.4))), mul(z, Math.sin(k / S * TAU + tw) * r * s))))), A = ring(-r * .3, .8), B = ring(L * (1 - tip), 1), T = add(add(at, mul(d, L)), off);
    const tri = (...v) => { const N = norm(cross(sub(v[1], v[0]), sub(v[2], v[0]))), b = p.length; v.forEach(q => { p.push(q); n.push(N); t.push(clamp(dot(sub(q, at), d) / L)); }); for (let k = 2; k < v.length; k++) ix.push(b, b + k - 1, b + k); };
    for (let k = 0; k < S; k++) { const j = (k + 1) % S; tri(A[j], A[k], B[k], B[j]); tri(B[j], B[k], T); }
    return this.push({ p, n, t, i: ix }, { rough: .12, metal: .05, det: 0, ...o });
  }
  ring(c, nrm, R0, r, o = {}) { const d = norm(nrm), x = perp(d), z = cross(x, d), S = this.seg(o.segR ?? 40, 12), s = this.seg(o.seg ?? 8, 4), a0 = o.from ?? 0, a1 = o.to ?? TAU; return this.push(this.grid(s, S, (u, v) => { const a = mix(a0, a1, v), b = u * TAU, o1 = add(mul(x, Math.cos(a)), mul(z, Math.sin(a))); return add(c, add(mul(o1, R0 + Math.cos(b) * r * (o.flat ?? 1)), mul(d, -Math.sin(b) * r))); }), o); }
  box(c, s, b, o = {}) { // bevelled box, half extents
    const m = rotM(o.rot ?? [0, 0, 0]), p = [], n = [], t = [], ix = []; b = Math.min(b, ...s.map(x => x * .98));
    for (let ax = 0; ax < 3; ax++) for (const sg of [-1, 1]) {
      const u = (ax + 1) % 3, w = (ax + 2) % 3, g = a => [-s[a], -s[a] + b, s[a] - b, s[a]], base = p.length;
      for (const j of g(w)) for (const i of g(u)) { const q = [0, 0, 0]; q[ax] = sg * s[ax]; q[u] = i; q[w] = j; const inn = q.map((v, k) => clamp(v, -(s[k] - b), s[k] - b)), N = norm(sub(q, inn)); p.push(add(c, rot(m, add(inn, mul(N, b))))); n.push(rot(m, N)); t.push((q[1] / s[1] + 1) / 2); }
      for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) { const k = base + j * 4 + i; sg > 0 ? ix.push(k, k + 1, k + 5, k, k + 5, k + 4) : ix.push(k, k + 5, k + 1, k, k + 4, k + 5); }
    }
    return this.push({ p, n, t, i: ix }, { det: .2, ...o });
  }

  // ---- anatomy helpers (creatures face +Z)
  // two-bone leg. ph is the gait phase
  leg(n, hip, knee, foot, r, o = {}) {
    const par = o.bone ?? 'root', A = n + 'a', B = n + 'b'; this.bone(A, par, hip); this.bone(B, A, knee);
    const c = o.color, k = r[0] * .8;
    if (o.thin ?? r[2] < .0125) { // too fine for the sculpting grid: use exact tubes
      const t = { seg: 9, n: 7, rough: .4, ...o.p, det: .5 }, j = o.color2 ? mix3(C(c), C(o.color2), .35) : c, up = [0, r[0] * .9, 0];
      this.tube([hip, add(mix3(hip, knee, .5), up), knee], [r[0] * .8, r[0], r[1]], { ...t, color: c, color2: j, bone: A }); this.tube([knee, add(mix3(knee, foot, .4), mul(up, .5)), foot], [r[1] * 1.05, r[1] * .95, r[2] * 1.2, r[2] * .6], { ...t, color: j, color2: o.color2 ?? c, bone: B }); this.sphere(knee, r[1] * 1.25, { color: j, bone: B, seg: 10, rough: .4 });
    } else { this.cap(hip, knee, r[0], r[1], { color: c, bone: A, k, ...o.p }); this.cap(knee, foot, r[1], r[2], { color: o.color2 ?? c, bone: B, k: r[1] * .6, ...o.p }); }
    if (o.paw) this.ell(add(foot, [0, 0, r[2] * .5]), [r[2] * o.paw, r[2] * .75, r[2] * o.paw * 1.25], { color: o.pawColor ?? o.color2 ?? c, bone: B, k: r[2] * .6 });
    if (o.claws) for (let i = -1; i <= 1; i++) { const q = add(foot, [i * r[2] * .7, -r[2] * .1, r[2] * (1.2 + (o.paw ?? 1) * .4)]); this.cone(add(q, [0, r[2] * .15, -r[2] * .6]), add(q, [0, -r[2] * .45, r[2] * o.claws]), r[2] * .26, { color: '#e8e0cc', color2: '#554a40', bone: B, bend: [0, r[2] * .25, 0] }); }
    const a = o.swing ?? .55, ph = o.ph ?? 0, ax = o.axis ?? 0; this.anim(A, ax, a, 1, ph, 1); this.anim(B, ax, (o.bend ?? .5) * (o.back ? -1 : 1), 1, ph + 1.3, 1); return this;
  }
  bonesAlong(name, pts, n, parent) { const c = curve(pts, n * 4), out = []; for (let i = 0; i < n; i++) out.push(this.bone(name + i, i ? name + (i - 1) : parent, c[i * 4])); return out; }
  wag(bones, axis, amp, freq, step, mode = 0) { bones.forEach((b, i) => this.anim(b, axis, amp * (1 + i * .12), freq, -i * step, mode)); }
  // first point of the sculpted surface hit when travelling from `p` along `d`
  surf(p, d) { d = norm(d); const o = p; for (let i = 0; i < 90; i++) { const s = this.sdf(p); if (s < .001) return p; p = add(p, mul(d, s * .9)); if (len(sub(p, o)) > 12) break; } return o; }
  sym(f) { f(1, 'L'); f(-1, 'R'); return this; }

  // ---- meshing
  build() {
    const V = [], I = []; this.dispR = this.dispMargin ?? .3;
    if (this.prims.length && !this.proxy) { // proxy: shapes that only shade the analytic parts
      const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
      for (const P of this.prims) if (!P.sub) { const pts = P.t === 1 ? [[P.a, P.ra], [P.b, P.rb]] : [[P.bc, P.br]]; for (const [c, r] of pts) for (let a = 0; a < 3; a++) { const e = P.t === 0 && !P.m ? P.r[a] : P.t === 3 && !P.m && a === 1 ? P.r : r; lo[a] = Math.min(lo[a], c[a] - e); hi[a] = Math.max(hi[a], c[a] + e); } }
      const pad = this.pad ?? .06 * Math.max(...sub(hi, lo)); for (let a = 0; a < 3; a++) { lo[a] -= pad; hi[a] += pad; } if (this.floor !== undefined) lo[1] = Math.max(lo[1], this.floor);
      const T = this.tris * (this.q < 1 ? .16 : 1), h0 = Math.max(...sub(hi, lo)) / 40, probe = this.nets(lo, hi, h0, true), h = Math.max(Math.sqrt(probe * h0 * h0 * 2 / T), Math.max(...sub(hi, lo)) / 230);
      const s = this.nets(lo, hi, h); this.shade(s, h, V); I.push(...s.i);
    }
    for (const P of this.parts) {
      const b = V.length; for (const v of P.v) { v.ao = this.prims.length ? this.ao(v.p, v.n, .5) : this.gAO(v.p, v.n); V.push(v); }
      for (const k of P.i) I.push(k + b);
    }
    return { V, I };
  }
  gAO(p, n) { return this.ground ? clamp(.45 + p[1] * 1.6 + n[1] * .15, .35, 1) : 1; }
  ao(p, n, bias = 0) {
    const S = this.aoS ?? .06; let o = 0, w = 1, tot = 0;
    for (let i = 1; i <= 5; i++) { const h = S * i * i * .28, q = add(p, mul(n, h + bias * .01)); let d = this.sdf(q); if (d < -h && bias) d = 0; if (this.ground) d = Math.min(d, q[1] + .01); o += w * clamp((h - d) / h, 0, 1); tot += w; w *= .8; }
    return clamp(1 - o / tot * 1.05, .18, 1);
  }
  nets(lo, hi, h, countOnly) {
    const n = [0, 1, 2].map(a => Math.ceil((hi[a] - lo[a]) / h) + 2), [nx, ny, nz] = n, F = new Float32Array(nx * ny * nz).fill(1), B = 4, id = (x, y, z) => x + nx * (y + ny * z);
    const at = (x, y, z) => [lo[0] + x * h, lo[1] + y * h, lo[2] + z * h], rad = B * h * .9 + (this.dispF ? this.dispM ?? .05 : 0);
    for (let z = 0; z < nz; z += B) for (let y = 0; y < ny; y += B) for (let x = 0; x < nx; x += B) {
      const d = this.sdf(at(x + (B - 1) / 2, y + (B - 1) / 2, z + (B - 1) / 2)), skip = Math.abs(d) > rad * 1.25;
      for (let k = z; k < Math.min(nz, z + B); k++) for (let j = y; j < Math.min(ny, y + B); j++) for (let i = x; i < Math.min(nx, x + B); i++) F[id(i, j, k)] = skip ? d : this.sdf(at(i, j, k));
    }
    const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], map = new Int32Array(nx * ny * nz).fill(-1), p = [], ix = []; let quads = 0;
    const c = new Float32Array(8);
    for (let z = 0; z < nz - 1; z++) for (let y = 0; y < ny - 1; y++) for (let x = 0; x < nx - 1; x++) {
      let m = 0; for (let k = 0; k < 8; k++) { c[k] = F[id(x + (k & 1), y + (k >> 1 & 1), z + (k >> 2))]; if (c[k] < 0) m |= 1 << k; } if (m === 0 || m === 255) continue;
      let s = [0, 0, 0], e = 0; for (const [a, b] of E) { if ((m >> a & 1) === (m >> b & 1)) continue; const t = c[a] / (c[a] - c[b]); for (let q = 0; q < 3; q++) s[q] += mix(a >> q & 1, b >> q & 1, t); e++; }
      map[id(x, y, z)] = p.length; p.push([lo[0] + (x + s[0] / e) * h, lo[1] + (y + s[1] / e) * h, lo[2] + (z + s[2] / e) * h]);
    }
    const quad = (a, b, c2, d, fl) => { quads++; if (countOnly) return; if (a < 0 || b < 0 || c2 < 0 || d < 0) return; fl ? ix.push(a, b, c2, a, c2, d) : ix.push(a, c2, b, a, d, c2); };
    for (let z = 1; z < nz - 1; z++) for (let y = 1; y < ny - 1; y++) for (let x = 1; x < nx - 1; x++) {
      const v = F[id(x, y, z)] < 0;
      if (v !== F[id(x + 1, y, z)] < 0) quad(map[id(x, y - 1, z - 1)], map[id(x, y, z - 1)], map[id(x, y, z)], map[id(x, y - 1, z)], v);
      if (v !== F[id(x, y + 1, z)] < 0) quad(map[id(x - 1, y, z - 1)], map[id(x - 1, y, z)], map[id(x, y, z)], map[id(x, y, z - 1)], v);
      if (v !== F[id(x, y, z + 1)] < 0) quad(map[id(x - 1, y - 1, z)], map[id(x, y - 1, z)], map[id(x, y, z)], map[id(x - 1, y, z)], v);
    }
    return countOnly ? quads : { p, i: ix };
  }
  shade(s, h, V) {
    const add_ = this.prims.filter(P => !P.sub);
    for (let p of s.p) {
      for (let k = 0; k < 2; k++) { const d = this.sdf(p), g = this.grad(p, h * .3); p = sub(p, mul(g, clamp(d, -h * .6, h * .6))); }
      const n = this.grad(p, Math.max(.0015, h * .35)); let best = 1e9; const ds = [];
      for (const P of add_) { const lb = Math.hypot(p[0] - P.bc[0], p[1] - P.bc[1], p[2] - P.bc[2]) - P.br; if (lb > best + P.s * 8) continue; const d = this.primD(P, p); ds.push([P, d]); if (d < best) best = d; }
      let c = [0, 0, 0], W = 0, glow = 0, rough = 0, metal = 0; const bw = new Map();
      for (const [P, d] of ds) { const w = Math.exp(-(d - best) / P.s); if (w < .002) continue; const q = typeof P.color === 'function' ? P.color(p, n) : P.color; for (let a = 0; a < 3; a++) c[a] += q[a] * w; glow += P.glow * w; rough += P.rough * w; metal += P.metal * w; W += w; const wb = Math.exp(-(d - best) / (P.s * 1.6)); bw.set(P.bone, (bw.get(P.bone) ?? 0) + wb); }
      c = mul(c, 1 / W); const v = { p, n, c, glow: glow / W, rough: rough / W, metal: metal / W, det: this.det, ao: this.ao(p, n) };
      if (this.paintF) Object.assign(v, this.paintF(p, n, c, v) ?? {});
      const l = [...bw].sort((a, b) => b[1] - a[1]).slice(0, 4), t = l.reduce((a, b) => a + b[1], 0); v.w = l.map(([b, w]) => [b, w / t]); V.push(v);
    }
  }
}

// ---- packing
export function pack(models, meta) {
  const bufs = [], head = {}; let off = 0; const put = a => { const b = Buffer.from(a.buffer, a.byteOffset, a.byteLength), pad = (4 - b.length % 4) % 4, o = off; bufs.push(b, Buffer.alloc(pad)); off += b.length + pad; return o; };
  for (const { id, m, lods } of models) {
    const h = head[id] = { lods: [], ...m.meta };
    if (m.bones.length > 1) { h.bones = m.bones.map(b => [b.parent, ...b.pos.map(x => +x.toFixed(4))]); h.chan = m.chan; h.names = m.bones.map(b => b.name); }
    let L = [1e9, 1e9, 1e9], H = [-1e9, -1e9, -1e9]; for (const { V } of lods) for (const v of V) for (let a = 0; a < 3; a++) { L[a] = Math.min(L[a], v.p[a]); H[a] = Math.max(H[a], v.p[a]); }
    h.min = L.map(x => +x.toFixed(4)); h.max = H.map(x => +x.toFixed(4)); const S = Math.max(...sub(H, L)); h.s = S;
    for (const { V, I } of lods) {
      const n = V.length, pos = new Uint16Array(n * 4), nor = new Int8Array(n * 4), col = new Uint8Array(n * 4), mat = new Uint8Array(n * 4), si = new Uint8Array(n * 4), sw = new Uint8Array(n * 4);
      V.forEach((v, k) => {
        for (let a = 0; a < 3; a++) { pos[k * 4 + a] = Math.round((v.p[a] - L[a]) / S * 65535); nor[k * 4 + a] = Math.round(v.n[a] * 127); col[k * 4 + a] = Math.round(Math.sqrt(clamp(v.c[a])) * 255); }
        col[k * 4 + 3] = Math.round(clamp(v.glow) * 255); mat.set([v.rough, v.metal, v.ao, v.det].map(x => Math.round(clamp(x) * 255)), k * 4);
        let sum = 0; v.w.forEach(([b, w], j) => { si[k * 4 + j] = b; sum += sw[k * 4 + j] = Math.round(w * 255); }); sw[k * 4] += 255 - sum;
      });
      const idx = n > 65535 ? new Uint32Array(I) : new Uint16Array(I);
      const e = { n, i: I.length, w: n > 65535 ? 4 : 2, p: put(pos), nr: put(nor), c: put(col), m: put(mat), x: put(idx) }; if (h.bones) { e.si = put(si); e.sw = put(sw); } h.lods.push(e);
    }
  }
  return { json: JSON.stringify({ models: head, ...meta }), bin: Buffer.concat(bufs) };
}
