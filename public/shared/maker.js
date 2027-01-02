// Planets made by players. A planet is a small recipe (name, size, sky, what was put in which hole), and both the server and every headset grow the same world from it.
import { AREA } from './areas.js';
import { digCave, RUN } from './caves.js';
import { SPECIES } from './species.js';
import { SIZES, SKIES, mulberry, smooth, noise2, planetName } from './planet.js';

export const LIMIT = { flora: 10, fauna: 5 }; // in each area
export const HOLES = [4, 6, 8, 10, 12], MAX_MOONS = 6, NAME_MAX = 20, REACH = 34; // holes on the surface for each size. caves add two more each
export const SKY_COLORS = ['#e85a5a', '#f08a3c', '#e8c040', '#9ccc3c', '#4cc06a', '#34c4a4', '#3cb4e4', '#3c78e0', '#6a5ae0', '#a050dc', '#e054b8', '#a0a8bc', '#a83232', '#a85c20', '#94801c', '#5c8424', '#2c7c44', '#1c7c74', '#1c6c9c', '#1c449c', '#3c2c9c', '#68289c', '#982c78', '#545c74'];
const HALL = 9.4, D = (x, z) => Math.hypot(x, z);
// an empty place. it is not in the index, and it is never scanned
AREA.hole = { id: 'hole', name: 'Empty hole', hole: true, ground: ['#6b5848', '#806a55', '#4b3e35'], cover: ['pebble', '#8d7b69', '#5d4f43', .3], props: [], H: HALL, lamp: '#ffd9a0', fog: '#1c140e',
  h: (x, z, r, n) => { const d = D(x, z) / r; return -1.7 * (1 - smooth(.48, .74, d)) + .32 * smooth(.6, .78, d) * (1 - smooth(.82, 1, d)) + n(x * .2, z * .2) * .12; } };

// ---------------- the recipe
export const cleanName = s => String(s ?? '').replace(/[^\p{L}\p{N} _\-'.!]/gu, '').replace(/\s+/g, ' ').trim().slice(0, NAME_MAX);
const int = (v, a, b) => Math.min(b, Math.max(a, Math.round(+v || 0))), SLOT = /^(s\d|k[01][01])$/, kindOf = id => typeof id === 'string' && Object.hasOwn(SPECIES, id) ? SPECIES[id].kind : null, r3 = v => Math.round(v * 1000) / 1000;
export const freshPlanet = (rnd = Math.random) => ({ name: cleanName(planetName(rnd)), size: 2, sky: '#3cb4e4', night: false, open: true, moons: 1, seed: Math.floor(rnd() * 2 ** 31), n: 0, slots: {}, ents: [] });
// whatever arrives, a valid planet comes out, or null
export function cleanPlanet(d) {
  if (!d || typeof d !== 'object') return null; const o = { name: cleanName(d.name) || 'Nameless', size: int(d.size, 0, SIZES.length - 1), sky: /^#[0-9a-f]{6}$/i.test(d.sky) ? d.sky.toLowerCase() : '#3cb4e4', night: !!d.night, open: d.open !== false, moons: int(d.moons, 0, MAX_MOONS), seed: int(d.seed, 0, 2 ** 31), n: 0, slots: {}, ents: [] };
  if (d.slots && typeof d.slots === 'object') for (const [s, a] of Object.entries(d.slots).slice(0, 20)) if (SLOT.test(s) && kindOf(a) === 'area') o.slots[s] = a;
  if (Array.isArray(d.ents)) for (const e of d.ents.slice(0, 300)) if (Array.isArray(e)) add(o, e[2], e[1], e[3], e[4], e[5]); return o;
}
export const count = (d, slot, kind) => d.ents.reduce((n, e) => n + (e[2] === slot && SPECIES[e[1]].kind === kind), 0);
function add(d, s, sp, u, v, r) { const k = kindOf(sp); if (!Object.hasOwn(LIMIT, k ?? '') || typeof s !== 'string' || !Object.hasOwn(d.slots, s) || count(d, s, k) >= LIMIT[k] || ![u, v, r].every(Number.isFinite) || D(u, v) > 1) return null; const e = ['e' + d.n++, sp, s, r3(u), r3(v), r3(r % 6.2832)]; d.ents.push(e); return e; }
// one building step. changes the recipe and returns what happened, or null when it is not allowed
export function applyOp(d, op) {
  if (op.k === 'area') { if (typeof op.s !== 'string' || !SLOT.test(op.s) || Object.hasOwn(d.slots, op.s) || kindOf(op.a) !== 'area') return null; d.slots[op.s] = op.a; return { k: 'area', s: op.s, a: op.a }; }
  if (op.k === 'ent') { const e = add(d, op.s, op.sp, op.u, op.v, op.r); return e && { k: 'ent', e }; }
  if (op.k === 'del') { const i = d.ents.findIndex(e => e[0] === op.id); return i < 0 ? null : { k: 'del', id: d.ents.splice(i, 1)[0][0] }; }
  if (op.k === 'clear') { if (typeof op.s !== 'string' || !Object.hasOwn(d.slots, op.s)) return null; delete d.slots[op.s]; d.ents = d.ents.filter(e => e[2] !== op.s); return { k: 'clear', s: op.s }; }
  return null;
}
// repeats on a copy of the recipe what the server reported
export function replay(d, r) { if (r.k === 'area') d.slots[r.s] = r.a; if (r.k === 'ent') { d.ents.push(r.e); d.n = Math.max(d.n ?? 0, +r.e[0].slice(1) + 1); } if (r.k === 'del') d.ents = d.ents.filter(e => e[0] !== r.id); if (r.k === 'clear') { delete d.slots[r.s]; d.ents = d.ents.filter(e => e[2] !== r.s); } }

// Every planet that can be visited.
export class Worlds {
  constructor(idOf = () => 'mine', max = 400) { this.idOf = idOf; this.max = max; this.map = new Map(); this.dirty = false; }
  get(id) { return this.map.get(id); }
  set(id, d, by, at = Date.now()) { const w = this.map.get(id); if (w && JSON.stringify(w.d) === JSON.stringify(d)) { w.by = by; return w; } const q = { id, d, by, at }; this.map.set(id, q); this.dirty = true; if (this.map.size > this.max) { const old = [...this.map.values()].filter(x => x !== q).sort((a, b) => a.at - b.at)[0]; this.map.delete(old.id); } return q; }
  delete(id) { if (this.map.delete(id)) this.dirty = true; }
  list(not, n = 60) { return [...this.map.values()].filter(w => w.id !== not && w.d.open).sort((a, b) => b.at - a.at).slice(0, n).map(({ id, d, by }) => ({ id, by, name: d.name, size: d.size, sky: d.sky, night: d.night, moons: d.moons, areas: Object.keys(d.slots).length, life: d.ents.length })); }
}

// ---------------- colours
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
export const toHsl = h => { const [r, g, b] = rgb(h), a = Math.max(r, g, b), i = Math.min(r, g, b), d = a - i, l = (a + i) / 2; return [d ? ((a === r ? (g - b) / d : a === g ? (b - r) / d + 2 : (r - g) / d + 4) / 6 + 1) % 1 : 0, d ? d / (1 - Math.abs(2 * l - 1)) : 0, l]; };
export const hsl = (h, s, l) => { const f = n => { const k = (n + h * 12) % 12; return Math.round((l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1))) * 255).toString(16).padStart(2, '0'); }; return '#' + f(0) + f(8) + f(4); };
export function makerSky(c, night) {
  const [h, s, l] = toHsl(c), far = k => { const q = Math.abs(toHsl(k.land[0])[0] - h); return s < .25 ? k.id === 'azure' ? 0 : 1 : Math.abs(Math.min(q, 1 - q) - .34); }, near = SKIES.reduce((b, k) => far(k) < far(b) ? k : b) /* ground that stands out against the sky */, land = near.land.map(x => { const [a, b, g] = toHsl(x); return hsl(a, b, night ? g * .8 : g); });
  return night ? { id: 'made', land, top: hsl(h, Math.min(.9, s), .05), hor: hsl(h, s * .75, .16 + l * .2), gnd: hsl(h, s * .4, .17), sun: hsl(h, .55 * s + .2, .86), night: 1, name: 'Night' } : { id: 'made', land, top: hsl(h, Math.min(.85, s), .14 + l * .42), hor: hsl(h, s * .9, .66 + l * .22), gnd: hsl(h, s * .25, .36), sun: hsl((h + .5) % 1, s * .35, .93), night: 0, name: 'Day' };
}

// ---------------- the world itself
const TALL = { prop_spire: 3.8, prop_oak: 4.9, prop_pine: 4.2, prop_bigshroom: 3.6, prop_bigshroom_b: 2.6, prop_arch: 3.6, prop_mangrove: 3.6, prop_fruit: 3.1, prop_rib: 3.6, prop_floatrock: 3.2, prop_monolith: 4, prop_cubes: 3.1, prop_pillar: 2.6, cv_beam: 4.2, cv_gear: 2.6, cv_pipe: 2.7, cv_mite: 2.1 };
const WILD = ['prop_oak', 'prop_pine', 'prop_crystal', 'prop_bigshroom', 'prop_ice', 'prop_basalt', 'prop_mangrove', 'prop_spire'];
const digHole = (x, z, r) => -3 * (1 - smooth(.66, 1.12, D(x, z) / r)); // caves stay below the lowest thing that can ever be put in a hole
export function makerPlanet(d) {
  const size = SIZES[d.size], rad = size.r, sky = makerSky(d.sky, d.night), n = noise2(d.seed & 0xffff), base = (x, z) => { const q = D(x, z), k = smooth(7, 20, q); return n(x * .022, z * .022) * 3.8 * k + n(x * .07 + 40, z * .07) * .7 * k + Math.pow(Math.max(0, q - rad * .95), 1.15) * .26; };
  let areas, caves, R; for (let go = 0; go < 40; go++) { // a layout where every hole has its own ground and every cave fits
    R = mulberry(d.seed ^ Math.imul(d.size + 1, 0x5bd1e995) ^ go * 7919); areas = []; caves = []; let tight = false; for (let i = 0; i < HOLES[d.size]; i++) { let best = null, bs = -1e9; const r = 14 + R() * 2.5; for (let k = 0; k < 200; k++) { const a = R() * 6.283, q = 9 + r + R() * Math.max(0, rad * .94 - r * 1.1 - 9 - r), x = Math.cos(a) * q, z = Math.sin(a) * q, g = Math.min(...areas.map(o => D(o.x - x, o.z - z) - o.r - r), 9) - q * .01; if (g > bs) { bs = g; best = { x, z }; } } if (bs < .5 - rad * .01) tight = true; areas.push({ id: 's' + i, type: 'hole', ...best, r, rot: R() * 6.283, y: base(best.x, best.z) * .55 }); } if (tight && go < 30) continue;
    const deep = (x, z) => { let h = base(x, z); for (const a of areas) { const dx = x - a.x, dz = z - a.z; if (D(dx, dz) < a.r * 1.12) { const w = 1 - smooth(.66, 1.12, D(dx, dz) / a.r); h = h * (1 - w) + (a.y + digHole(dx, dz, a.r)) * w; } } return h; };
    for (let i = 0, m = rad > 90 ? 2 : 1; i < m; i++) { const c = digCave(i, R, rad, deep, areas, caves, n, () => 'hole', true, go < 20 ? 1.5 : 0); if (c) caves.push(c); } if (caves.length === (rad > 90 ? 2 : 1) && (go > 14 || caves.every(c => c.halls.length > 1))) break;
  }
  const halls = caves.flatMap(c => c.halls), slots = new Map([...areas, ...halls].map(a => [a.id, a])), surf = (x, z) => { let h = base(x, z), W = 0, H = 0; for (const a of areas) { const dx = x - a.x, dz = z - a.z, q = D(dx, dz); if (q > a.r * 1.12) continue; const w = 1 - smooth(.66, 1.12, q / a.r); W += w; H += w * (a.y + AREA[a.type].h(dx, dz, a.r, n)); } if (W > 0) { const w = Math.min(1, W); h = h * (1 - w) + H / W * w; } const d0 = D(x, z); return d0 < 12 ? h * smooth(5, 12, d0) : h; };
  const height = (x, z) => { let h = surf(x, z); for (const c of caves) h = c.shape(x, z, h); return h; }, areaAt = (x, z) => { let b = null, bd = 1; for (const a of areas) { const q = D(x - a.x, z - a.z) / a.r; if (q < bd) { bd = q; b = a; } } return b; };
  const ground = (e, x = e.x, z = e.z) => e.cave !== undefined ? caves[e.cave].floor(x, z) : height(x, z), under = (x, y, z) => { let g; for (const c of caves) { if (c.halls.every(h => D(h.x - x, h.z - z) > 75)) continue; const q = c.holds(x, y, z, g ??= height(x, z)); if (q) return { cave: c, ...q }; } return null; }, buried = (x, y, z) => y < height(x, z) - 1.6 && !under(x, y, z) && !caves.some(c => c.open(x, y, z));
  // what never changes: the gate home, the cave mouths, little lights on the way down, loose rocks
  const fixed = { props: [{ m: 'mk_gate', x: 0, z: 0, y: height(0, 0), ry: 0, s: 1 }], solid: [{ x: 0, z: 0, r: 3 }] };
  for (const c of caves) { const m = c.mouth; for (const u of [-RUN - 2, -6, -2, 2, 6, 10]) fixed.solid.push({ x: m.x + m.dx * u, z: m.z + m.dz * u, r: u < -8 ? 2 : 5.2 }); fixed.props.push({ m: 'prop_cavemouth', x: m.x, z: m.z, y: m.y - .1, ry: m.a, s: 1 }); c.solid0 = []; c.lamps0 = []; for (const T of c.tunnels) { let at = 5; for (const p of T) if (p.s > at && p.s < T[T.length - 1].s - 2 && p.w >= 1.7) { at = p.s + 6.5; const q = T[T.indexOf(p) - 1], L = D(p.x - q.x, p.z - q.z), w = p.w * .8 * (R() < .5 ? 1 : -1), x = p.x - (p.z - q.z) / L * w, z = p.z + (p.x - q.x) / L * w, y = c.floor(x, z); fixed.props.push({ m: 'cv_lamp', cave: c.i, x, z, y: y - .05, ry: R() * 6.283, s: .7 + R() * .4 }); c.lamps0.push([x, y + .5, z, 4.2]); } for (const h of c.halls) for (const e of [T[T.length - 1], T[0]]) if (D(e.x - h.x, e.z - h.z) < h.r) c.solid0.push({ x: e.x, z: e.z, r: 1.9, door: true }); } }
  const wild = WILD[Math.floor(R() * WILD.length)]; for (let i = 0, m = Math.round(rad * .34); i < m; i++) for (let k = 0; k < 10; k++) { const a = R() * 6.283, q = 11 + Math.sqrt(R()) * (rad * .97 - 11), x = Math.cos(a) * q, z = Math.sin(a) * q; if (areaAt(x, z) || fixed.solid.some(s => D(s.x - x, s.z - z) < s.r + 1.6)) continue; const s = .6 + R() * 1.1; fixed.props.push({ m: R() < .5 ? wild : R() < .5 ? 'prop_rock_a' : 'prop_rock_b', x, z, y: height(x, z) - .15 * s, ry: R() * 6.283, s }); fixed.solid.push({ x, z, r: .85 * s }); break; }
  // the scenery that comes with an area. the same area in the same hole always looks the same
  const dressing = (a, type) => {
    const was = a.type, A = AREA[type], c = a.cave === undefined ? null : caves[a.cave], o = { props: [], solid: [], lamps: [] }; if (A.hole) return { ...o, lamps: c ? [[a.x, a.y + 2.6, a.z, 9]] : [] }; a.type = type; const Q = mulberry(d.seed ^ Math.imul([...a.id + type].reduce((h, ch) => Math.imul(h, 31) + ch.charCodeAt(0) | 0, 7), 40503)); o.solid.push({ x: a.x, z: a.z, r: c ? 3.6 : 4.4 });
    const clear = (x, z, r) => [...(c ? c.solid0 : fixed.solid), ...o.solid].every(s => D(s.x - x, s.z - z) > s.r + r) && (c ? c.col(x, z).d > r + .5 : D(x, z) < rad * .96), spot = (r0, r1, r) => { for (let k = 0; k < 24; k++) { const g = Q() * 6.283, q = a.r * (r0 + (r1 - r0) * Math.sqrt(Q())), x = a.x + Math.cos(g) * q, z = a.z + Math.sin(g) * q; if (clear(x, z, r)) return [x, z]; } return null; };
    for (const [m, cnt, s0, s1, r0, r1] of A.props) for (let k = 0; k < cnt; k++) {
      let s = s0 + Q() * (s1 - s0); if (/tite|worms|roots/.test(m)) { if (!c) continue; const g = Q() * 6.283, q = a.r * (r0 + (r1 - r0) * Math.sqrt(Q())), x = a.x + Math.cos(g) * q, z = a.z + Math.sin(g) * q, y = c.ceil(x, z), f = c.floor(x, z); if (y - f < 3.2) continue; s = Math.min(s, (y - f - 1.9) / 2.6); o.props.push({ m, cave: a.cave, x, z, y: y + .25, ry: Q() * 6.283, s }); if (m === 'cv_worms') o.lamps.push([x, y - 1, z, 3.4]); continue; }
      const w = { cv_column: 1.1, cv_beam: 1.1, cv_gear: 1.2, cv_boxes: 1.1, prop_fence: .6 }[m] ?? .95, p = spot(r0, r1, w * s); if (!p) continue; const f = ground(a, ...p), room = c ? c.ceil(...p) - f : 99; if (m === 'cv_column') s = c ? Math.max(.6, (room + .7) / 7.2) : s * .75; else if (c && TALL[m]) s = Math.max(.35, Math.min(s, (room - .5) / TALL[m])); const float = m === 'prop_floatrock';
      o.props.push({ m, cave: a.cave, x: p[0], z: p[1], y: f - (float ? 0 : .12 * s), ry: /fence|monolith|boxes/.test(m) ? Math.atan2(a.x - p[0], a.z - p[1]) : Q() * 6.283, s }); if (!float) o.solid.push({ x: p[0], z: p[1], r: (m === 'prop_fence' ? .5 : m === 'prop_arch' ? 2.2 : c ? w * .9 : .75) * s }); if (c && /crystal|shroom|gear/.test(m)) o.lamps.push([p[0], f + 1.2 * s, p[1], 4]);
    }
    if (c) o.lamps.push([a.x, a.y + 2.6, a.z, 9]); for (const p of o.props) p.slot = a.id; a.type = was; return o;
  };
  const dress = new Map(), P = { maker: true, d, seed: d.seed, name: d.name, size: size.name, radius: rad, gravity: 9, sky, tint: sky.land, areas, caves, halls, slots, under, buried, ground, height, areaAt, noise: n, barriers: [], props: [], solid: [], flora: [], fauna: [], dressing, sun: [], moons: [] };
  const gather = () => { P.props.length = P.solid.length = 0; P.props.push(...fixed.props); P.solid.push(...fixed.solid); for (const c of caves) { c.solid = [...c.solid0]; c.lamps = [...c.lamps0]; } for (const [id, o] of dress) { const a = slots.get(id); P.props.push(...o.props); (a.cave === undefined ? P.solid : caves[a.cave].solid).push(...o.solid); if (a.cave !== undefined) caves[a.cave].lamps.push(...o.lamps); } };
  // put an area in a hole, or empty it again with 'hole'
  P.fill = (id, type) => { const a = slots.get(id); if (!a) return null; dress.set(id, dressing(a, type)); a.type = type; gather(); return a; };
  P.entity = ([id, sp, slot, u, v, r]) => { const a = slots.get(slot); if (!a) return null; const s = SPECIES[sp], e = { id, sp, slot, x: a.x + u * a.r, z: a.z + v * a.r, cave: a.cave, st: 'ok' }; e.y = ground(e); return s.kind === 'flora' ? { ...e, y: e.y - .02, ry: r, s: 1, hp: 40, max: 40 } : { ...e, home: slot, yaw: r, hp: s.hp, max: s.hp }; };
  for (const a of slots.values()) { a.type = 'hole'; dress.set(a.id, dressing(a, 'hole')); } for (const a of slots.values()) { const t = Object.hasOwn(d.slots, a.id) ? d.slots[a.id] : 'hole'; dress.set(a.id, dressing(a, t)); a.type = t; } gather();
  for (const q of d.ents) { const e = P.entity(q); if (e) (SPECIES[e.sp].kind === 'flora' ? P.flora : P.fauna).push(e); }
  const M = mulberry(d.seed ^ 0x2f6e2b1), sa = M() * 6.283, se = .6 + M() * .35; P.sun = [Math.cos(sa) * Math.cos(se), Math.sin(se), Math.sin(sa) * Math.cos(se)]; for (let i = 0; i < d.moons; i++) P.moons.push([sa + .9 + (i + .5 + (M() - .5) * .5) * (4.5 / d.moons), .24 + (i % 2) * .34 + M() * .16, [.15, .07, .11, .05, .085, .06][i], M()]); return P;
}
// may something be put here? returns a reason when it may not
export function whyNot(P, kind, a, x, z) {
  if (kind === 'area') return !a ? 'Point at an empty hole' : a.type !== 'hole' ? 'Something is already here. Delete it first' : null;
  if (!a) return 'Point at a place you have filled'; if (a.type === 'hole') return 'Put a Planet or Cave Area here first'; const n = count(P.d, a.id, kind); if (n >= LIMIT[kind]) return `This area is full: ${n} ${kind === 'flora' ? 'Flora' : 'Fauna'}`;
  if (D(x - a.x, z - a.z) > a.r * .93) return 'Too close to the edge'; const c = a.cave === undefined ? null : P.caves[a.cave], r = kind === 'flora' ? .15 : .35; if (c && c.col(x, z).d < .6) return 'Too close to the wall'; if ((c ? c.solid : P.solid).some(s => !s.door && D(s.x - x, s.z - z) < (s.r > 3.5 ? 2.6 : s.r * .8) + r)) return 'Something is in the way'; return P.d.ents.some(e => e[2] === a.id && D(a.x + e[3] * a.r - x, a.z + e[4] * a.r - z) < .45) ? 'Too close to another one' : null;
}
