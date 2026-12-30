// Deterministic planet generator. The same seed gives the same planet on the server and on every headset.
import { AREAS, AREA, CAVES } from './areas.js';
import { digCave, RUN } from './caves.js';
import { FLORA, FAUNA, RAR } from './species.js';
import { RARITIES } from './config.js';

export function mulberry(seed) { let h = seed | 0; return () => { h = h + 0x6D2B79F5 | 0; let t = Math.imul(h ^ h >>> 15, 1 | h); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export const smooth = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const hash = (x, y, s) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s, 1274126177); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967295; };
export const noise2 = s => { const v = (x, y) => { const X = Math.floor(x), Y = Math.floor(y); x -= X; y -= Y; const a = x * x * (3 - 2 * x), b = y * y * (3 - 2 * y), p = hash(X, Y, s), q = hash(X + 1, Y, s), r = hash(X, Y + 1, s), t = hash(X + 1, Y + 1, s); return (p + (q - p) * a) * (1 - b) + (r + (t - r) * a) * b; }; return (x, y) => (v(x, y) * .55 + v(x * 2.1 + 9, y * 2.1) * .3 + v(x * 4.3, y * 4.3 + 5) * .15) * 2 - 1; };

export const SIZES = [
  { name: 'Dwarf', r: 52, areas: 3, w: 2 }, { name: 'Small', r: 64, areas: 4, w: 3 }, { name: 'Medium', r: 78, areas: 5, w: 4 }, { name: 'Large', r: 94, areas: 6, w: 3 }, { name: 'Giant', r: 112, areas: 7, w: 1.5 },
];
// zenith, horizon, ground bounce, sun colour, fog density multiplier, label
export const SKIES = [
  { id: 'azure', land: ['#5f8040', '#8fa055', '#75614a'],  top: '#1b4fa8', hor: '#a8d4ee', gnd: '#5a6a58', sun: '#fff1d6', night: 0,  name: 'Blue skies' },
  { id: 'peach', land: ['#a85f40', '#cf8d56', '#6e4440'],  top: '#5a3a86', hor: '#ffb58a', gnd: '#6a4a48', sun: '#ffd0a0', night: .1, name: 'Endless sunset' },
  { id: 'mint', land: ['#3f7f66', '#7db58c', '#4e6154'],   top: '#0f5a66', hor: '#a8f0d0', gnd: '#3f6a58', sun: '#f4ffe0', night: 0,  name: 'Mint haze' },
  { id: 'violet', land: ['#5f4390', '#9068b8', '#43345e'], top: '#170f3c', hor: '#8a5ac8', gnd: '#3a2a58', sun: '#e0c8ff', night: .7, name: 'Violet dusk' },
  { id: 'rust', land: ['#a45a30', '#cf8646', '#6e3c2a'],   top: '#5a2a24', hor: '#e8a868', gnd: '#6a3f2c', sun: '#ffd8a8', night: 0,  name: 'Dust storms' },
  { id: 'night', land: ['#33507c', '#587aa6', '#2e3a5a'],  top: '#04061a', hor: '#1f3f78', gnd: '#1c2a48', sun: '#a8c4ff', night: 1,  name: 'Starlit night' },
  { id: 'rose', land: ['#ad627e', '#d698a4', '#72475c'],   top: '#7a2f5c', hor: '#ffc8d8', gnd: '#7a4a5a', sun: '#fff0e8', night: .1, name: 'Rose clouds' },
  { id: 'toxic', land: ['#667c2c', '#a0ae3e', '#504e2c'],  top: '#26401c', hor: '#c8e07a', gnd: '#4a5a2c', sun: '#f4ffb0', night: .1, name: 'Acid glow' },
];
const PRE = 'Zor Vel Aqu Neb Ory Kha Tir Ulm Xan Pho Mir Qua Sel Dra Eph Lum Cor Yth Bel Ast Ner Gli Ova Thal Rho Jun Ix Vor Cae Wim'.split(' '), MID = 'a i o u ae ia en ar or yn el is um ora ila eno ush ava odi yss'.split(' '), END = 'dor nia thus ra xis mos lune phon ka ris vex tara bos lia gon neth dune mira zar quil'.split(' '), SUF = ['', '', '', '', ' Prime', ' II', ' IV', ' VII', ' Minor', ' Major', '-9', ' b', ' c', "'s Rest", ' Reach', ' Deep'];
export function planetName(R) { const p = a => a[Math.floor(R() * a.length)]; let n = p(PRE) + p(MID) + (R() < .35 ? p(MID).slice(0, 1) : '') + p(END) + p(SUF); if (R() < .08) n = p(PRE) + p(END) + '-' + Math.floor(R() * 900 + 100); return n; }

const pick = (R, list, w) => { const t = list.reduce((a, x) => a + w(x), 0); let r = R() * t; for (const x of list) if ((r -= w(x)) <= 0) return x; return list[list.length - 1]; };
// deeper into a run, rarer things become a little more likely
export const rarityWeight = (rar, depth = 0, boost = 0) => { const q = RAR[rar]; return q.weight * Math.pow(1 + .16 * Math.min(6, depth) + boost, q.rank); };

// The cheap part, shown on the vote screen.
export function planetInfo(seed, depth = 0) {
  const R = mulberry(seed), size = pick(R, SIZES, s => s.w), sky = SKIES[Math.floor(R() * SKIES.length)], name = planetName(R), gravity = 7 + R() * 3.4, types = [];
  while (types.length < size.areas) { const a = pick(R, AREAS.filter(a => !types.includes(a.id)), a => rarityWeight(a.rarity, depth)); types.push(a.id); }
  const best = types.map(t => AREA[t]).sort((a, b) => RAR[b.rarity].rank - RAR[a.rarity].rank)[0], host = types.reduce((n, t) => n + FAUNA.filter(f => f.hostile && f.areas.includes(t)).length + FLORA.filter(f => f.hostile && f.areas.includes(t)).length, 0) / types.length;
  return { seed, depth, name, size: size.name, radius: size.r, gravity: +gravity.toFixed(1), sky: sky.id, skyName: sky.name, types, best: best.rarity, hint: best.id, danger: host < 3.4 ? 'Low' : host < 4.4 ? 'Medium' : 'High', colors: types.slice(0, 3).map(t => AREA[t].ground[0]).concat(sky.hor) };
}

const BOARDS = .98; // how far in front of a cave mouth its planks are nailed
const BIG = new Set(['helixtree', 'starwillow', 'leviathanorchid', 'heartfruit', 'corkscrewpalm', 'ribbonkelp', 'gravitygourd', 'rememberer', 'singularity']);
export function generatePlanet(seed, depth = 0) {
  const info = planetInfo(seed, depth), R = mulberry(seed ^ 0x5bd1e995), n = noise2(seed & 0xffff), rad = info.radius, sky = SKIES.find(s => s.id === info.sky);
  const areas = [], caves = [], props = [], flora = [], fauna = [], barriers = [], cover = [];
  info.types.forEach((type, i) => { // spread the areas around the landing site
    let best = null, bs = -1; const r = 15 + R() * 6;
    for (let k = 0; k < 60; k++) { const a = R() * 6.283, d = 13 + r + R() * (rad * .9 - r * 1.4 - 13), x = Math.cos(a) * d, z = Math.sin(a) * d; let g = Math.min(...areas.map(o => Math.hypot(o.x - x, o.z - z) - o.r - r), 14); g -= d * .02; if (g > bs || !best) { bs = g; best = { x, z }; } }
    areas.push({ id: 'a' + i, type, ...best, r, rot: R() * 6.283, y: 0 });
  });
  const base = (x, z) => { const d = Math.hypot(x, z), k = smooth(9, 22, d); return n(x * .022, z * .022) * 4.2 * k + n(x * .07 + 40, z * .07) * .7 * k + Math.pow(Math.max(0, d - rad * .95), 1.15) * .26; };
  areas.forEach(a => a.y = base(a.x, a.z) * .55);
  const surf = (x, z) => {
    let h = base(x, z), W = 0, H = 0;
    for (const a of areas) { const dx = x - a.x, dz = z - a.z, d = Math.hypot(dx, dz); if (d > a.r * 1.12) continue; const w = 1 - smooth(.66, 1.12, d / a.r); if (w <= 0) continue; W += w; H += w * (a.y + AREA[a.type].h(dx, dz, a.r, n)); }
    if (W > 0) { const w = Math.min(1, W); h = h * (1 - w) + H / W * w; }
    const d0 = Math.hypot(x, z); if (d0 < 14) h *= smooth(6.8, 14, d0);
    return h;
  }, height = (x, z) => { let h = surf(x, z); for (const c of caves) h = c.shape(x, z, h); return h; };
  const areaAt = (x, z) => { let b = null, bd = 1; for (const a of areas) { const d = Math.hypot(x - a.x, z - a.z) / a.r; if (d < bd) { bd = d; b = a; } } return b; };
  // circles that block props, plants and walking creatures
  const solid = [{ x: 0, z: 0, r: 8 }], free = (x, z, r) => Math.hypot(x, z) < rad * .93 && solid.every(s => Math.hypot(s.x - x, s.z - z) > s.r + r);
  const spot = (cx, cz, r0, r1, r, tries = 24) => { for (let k = 0; k < tries; k++) { const a = R() * 6.283, d = r0 + (r1 - r0) * Math.sqrt(R()), x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d; if (free(x, z, r)) return [x, z]; } return null; };
  areas.forEach(a => solid.push({ x: a.x, z: a.z, r: 4.6 }));
  // caves: always at least one, down through the crust, with one or two halls. every mouth is boarded up, and a second hall is sealed with logs
  const used = [], kind = not => { const t = pick(R, CAVES.filter(c => !used.includes(c.id) && c.id !== not), c => rarityWeight(c.rarity, depth, .12)).id; return t; };
  for (let i = 0, m = rad > 90 ? 2 : 1; i < m; i++) { const c = digCave(i, R, rad, surf, areas, caves, n, kind, R() < (rad < 60 ? .35 : .75)); if (!c) continue; caves.push(c); used.push(...c.halls.map(h => h.type)); for (const u of [-RUN - 2, -6, -2, 2, 6, 10]) solid.push({ x: c.mouth.x + c.mouth.dx * u, z: c.mouth.z + c.mouth.dz * u, r: u < -8 ? 2 : 5.2 }); props.push({ m: 'prop_cavemouth', x: c.mouth.x, z: c.mouth.z, y: c.mouth.y - .1, ry: c.mouth.a, s: 1 }); barriers.push({ id: 'd' + i, m: 'prop_planks', cave: i, x: c.mouth.x - c.mouth.dx * BOARDS, z: c.mouth.z - c.mouth.dz * BOARDS, y: c.mouth.y - .1, ry: c.mouth.a, s: 1, burnt: false }); const T = c.tunnels[1]; if (T) { const p = T[7], q = T[8]; barriers.push({ id: 'b' + i, cave: i, x: p.x, z: p.z, y: p.y - .1, ry: Math.atan2(p.x - q.x, p.z - q.z), s: 1.22, burnt: false }); } }
  const halls = caves.flatMap(c => c.halls);
  let fi = 0, ai = 0; const placeFlora = (sp, x, z, o = {}) => { const s = .85 + R() * .4; flora.push({ id: 'f' + fi++, sp: sp.id, x, z, ry: R() * 6.283, s, st: R() < .24 ? 'dry' : 'ok', hp: sp.hp ?? 40, max: sp.hp ?? 40, ...o }); };
  areas.forEach(a => {
    const A = AREA[a.type]; for (const [m, cnt, s0, s1, r0, r1] of A.props) for (let k = 0; k < cnt; k++) { const s = s0 + R() * (s1 - s0), p = spot(a.x, a.z, a.r * r0, a.r * r1, m === 'prop_fence' ? .6 : 1.0 * s); if (!p) continue; const float = m === 'prop_floatrock'; props.push({ m, x: p[0], z: p[1], y: height(p[0], p[1]) - (float ? 0 : .12 * s), ry: m === 'prop_fence' || m === 'prop_monolith' ? Math.atan2(a.x - p[0], a.z - p[1]) : R() * 6.283, s }); if (!float) solid.push({ x: p[0], z: p[1], r: (m === 'prop_fence' ? .5 : m === 'prop_arch' ? 2.2 : .75) * s }); }
    const fl = FLORA.filter(f => f.areas.includes(a.type)); for (let k = 0; k < 6; k++) { const sp = pick(R, fl, f => rarityWeight(f.rarity, depth)), p = spot(a.x, a.z, 4.5, a.r * .92, .7); if (!p) continue; placeFlora(sp, ...p); solid.push({ x: p[0], z: p[1], r: .5 }); const rank = RAR[sp.rarity].rank; if (!sp.hostile && rank < 2) for (let j = 0, m = Math.floor(R() * 3); j < m; j++) { const q = spot(...p, .7, 2.2, .35, 6); if (q) { placeFlora(sp, ...q); solid.push({ x: q[0], z: q[1], r: .4 }); } } }
    const fa = FAUNA.filter(f => f.areas.includes(a.type)); for (let k = 0, m = 2 + Math.floor(R() * 2.6); k < m; k++) { const sp = pick(R, fa, f => rarityWeight(f.rarity, depth)), p = spot(a.x, a.z, 5, a.r * .9, .8); if (!p) continue; const group = !sp.hostile && RAR[sp.rarity].rank < 1 && R() < .4 ? 2 : 1; for (let g = 0; g < group; g++) fauna.push({ id: 'c' + ai++, sp: sp.id, x: p[0] + g * .9, z: p[1] + g * .6, home: a.id, st: R() < .17 ? 'dead' : 'ok', hp: sp.hp, max: sp.hp, yaw: R() * 6.283 }); }
  });
  // loose scenery between areas
  const near = AREA[info.types[0]].props.map(p => p[0]).filter(m => !/fence|monolith|floatrock|fruit/.test(m)); for (let i = 0, m = Math.round(rad * .32); i < m; i++) { const p = spot(0, 0, 15, rad * .97, 1.6, 10); if (!p || areaAt(...p)) continue; const s = .6 + R() * 1.1, id = R() < .55 || !near.length ? (R() < .5 ? 'prop_rock_a' : 'prop_rock_b') : near[Math.floor(R() * near.length)]; props.push({ m: id, x: p[0], z: p[1], y: height(...p) - .15 * s, ry: R() * 6.283, s }); solid.push({ x: p[0], z: p[1], r: .85 * s }); }
  flora.forEach(f => f.y = height(f.x, f.z) - .02); fauna.forEach(f => f.y = height(f.x, f.z));
  // everything underground
  for (const c of caves) {
    const roomy = (x, z, r) => c.col(x, z).d > r + .5 && c.solid.every(o => Math.hypot(o.x - x, o.z - z) > o.r + r), inside = (h, r0, r1, r) => { for (let k = 0; k < 26; k++) { const a = R() * 6.283, d = h.r * (r0 + (r1 - r0) * Math.sqrt(R())), x = h.x + Math.cos(a) * d, z = h.z + Math.sin(a) * d; if (roomy(x, z, r)) return [x, z]; } return null; };
    c.lamps = []; for (const T of c.tunnels) { let at = 5; for (const p of T) if (p.s > at && p.s < T[T.length - 1].s - 2) { at = p.s + 6.5; const q = T[T.indexOf(p) - 1], L = Math.hypot(p.x - q.x, p.z - q.z), k = R() < .5 ? 1 : -1, w = p.w * .8 * k, x = p.x - (p.z - q.z) / L * w, z = p.z + (p.x - q.x) / L * w; if (p.w < 1.7) continue; props.push({ m: 'cv_lamp', cave: c.i, x, z, y: c.floor(x, z) - .05, ry: R() * 6.283, s: .7 + R() * .4 }); c.lamps.push([x, c.floor(x, z) + .5, z, 4.2]); } } // little lights mark the way down
    const wet = h => AREA[h.type].water !== undefined; for (const h of c.halls) {
      c.solid.push({ x: h.x, z: h.z, r: 3.6 }); for (const T of c.tunnels) for (const e of [T[T.length - 1], T[0]]) if (Math.hypot(e.x - h.x, e.z - h.z) < h.r) c.solid.push({ x: e.x, z: e.z, r: 1.9, door: true });
      const A = AREA[h.type]; for (const [m, cnt, s0, s1, r0, r1] of A.props) for (let k = 0; k < cnt; k++) { const hang = /tite|worms|roots/.test(m); let s = s0 + R() * (s1 - s0), p; if (hang) { const a = R() * 6.283, d = h.r * (r0 + (r1 - r0) * Math.sqrt(R())); p = [h.x + Math.cos(a) * d, h.z + Math.sin(a) * d]; const y = c.ceil(...p), f = c.floor(...p); if (y - f < 3.2) continue; s = Math.min(s, (y - f - 1.9) / 2.6); props.push({ m, cave: c.i, x: p[0], z: p[1], y: y + .25, ry: R() * 6.283, s }); if (m === 'cv_worms') c.lamps.push([p[0], y - 1, p[1], 3.4]); continue; }
        const w = { cv_column: 1.1, cv_beam: 1.1, cv_gear: 1.2, cv_boxes: 1.1 }[m] ?? .95; p = inside(h, r0, r1, w * s); if (!p) continue; const f = c.floor(...p); if (m === 'cv_column') s = Math.max(.6, (c.ceil(...p) - f + .7) / 7.2); props.push({ m, cave: c.i, x: p[0], z: p[1], y: f - .12 * s, ry: m === 'cv_boxes' ? Math.atan2(h.x - p[0], h.z - p[1]) : R() * 6.283, s }); c.solid.push({ x: p[0], z: p[1], r: w * s * .9 }); if (/crystal|shroom|gear/.test(m)) c.lamps.push([p[0], f + 1.2 * s, p[1], 4]); }
      const fl = FLORA.filter(f => f.areas.includes(h.type)), fa = FAUNA.filter(f => f.areas.includes(h.type)), got = new Set();
      for (let k = 0; k < 8; k++) { const fresh = fl.filter(f => !got.has(f.id)), sp = pick(R, k < 5 && fresh.length ? fresh : fl, f => rarityWeight(f.rarity, depth, .1)), p = inside(h, .3, .9, .7); if (!p) continue; got.add(sp.id); placeFlora(sp, ...p, { cave: c.i, y: c.floor(...p) - .02 }); c.solid.push({ x: p[0], z: p[1], r: .5 }); }
      for (let k = 0, m = 3 + Math.floor(R() * 2); k < m; k++) { const sp = pick(R, fa, f => rarityWeight(f.rarity, depth, .1)), p = inside(h, .32, .85, .9); if (!p) continue; fauna.push({ id: 'c' + ai++, sp: sp.id, x: p[0], z: p[1], y: c.floor(...p), cave: c.i, home: h.id, st: R() < .17 ? 'dead' : 'ok', hp: sp.hp, max: sp.hp, yaw: R() * 6.283 }); }
      c.lamps.push([h.x, h.y + 2.6, h.z, 9]);
    }
  }
  const under = (x, y, z) => { let g; for (const c of caves) { if (c.halls.every(h => Math.hypot(h.x - x, h.z - z) > 75)) continue; const q = c.holds(x, y, z, g ??= height(x, z)); if (q) return { cave: c, ...q }; } return null; };
  const ground = (e, x = e.x, z = e.z) => e.cave !== undefined ? caves[e.cave].floor(x, z) : height(x, z);
  // deep in solid ground, where nobody can be on purpose
  const buried = (x, y, z) => y < height(x, z) - 1.6 && !under(x, y, z) && !caves.some(c => c.open(x, y, z));
  const sunA = R() * 6.283, sunE = sky.id === 'peach' ? .22 : .5 + R() * .5;
  return { ...info, sky, areas, caves, halls, under, buried, ground, props, flora, fauna, barriers, solid, height, areaAt, noise: n, sun: [Math.cos(sunA) * Math.cos(sunE), Math.sin(sunE), Math.sin(sunA) * Math.cos(sunE)], moons: Array.from({ length: 1 + Math.floor(R() * 3) }, () => [R() * 6.283, .15 + R() * .7, .05 + R() * .13, R()]) };
}
