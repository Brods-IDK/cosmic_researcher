// Deterministic planet generator. The same seed gives the same planet on the server and on every headset.
import { AREAS, AREA } from './areas.js';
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
  const inCave = (x, z) => { for (const c of caves) { const d = Math.hypot(x - c.x, z - c.z); if (d < 7) return [c, 1 - smooth(3.6, 7, d)]; } return null; };
  const height = (x, z) => {
    let h = base(x, z), W = 0, H = 0;
    for (const a of areas) { const dx = x - a.x, dz = z - a.z, d = Math.hypot(dx, dz); if (d > a.r * 1.12) continue; const w = 1 - smooth(.66, 1.12, d / a.r); if (w <= 0) continue; W += w; H += w * (a.y + AREA[a.type].h(dx, dz, a.r, n)); }
    if (W > 0) { const w = Math.min(1, W); h = h * (1 - w) + H / W * w; }
    const d0 = Math.hypot(x, z); if (d0 < 14) h *= smooth(6.8, 14, d0);
    const c = inCave(x, z); if (c) h = h * (1 - c[1]) + c[0].y * c[1]; return h;
  };
  const areaAt = (x, z) => { let b = null, bd = 1; for (const a of areas) { const d = Math.hypot(x - a.x, z - a.z) / a.r; if (d < bd) { bd = d; b = a; } } return b; };
  // circles that block props, plants and walking creatures
  const solid = [{ x: 0, z: 0, r: 8 }], free = (x, z, r) => Math.hypot(x, z) < rad * .93 && solid.every(s => Math.hypot(s.x - x, s.z - z) > s.r + r);
  const spot = (cx, cz, r0, r1, r, tries = 24) => { for (let k = 0; k < tries; k++) { const a = R() * 6.283, d = r0 + (r1 - r0) * Math.sqrt(R()), x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d; if (free(x, z, r)) return [x, z]; } return null; };
  areas.forEach(a => solid.push({ x: a.x, z: a.z, r: 4.6 }));
  // caves sealed with wood. they always hold something Irregular or better
  const nc = 1 + (R() < .6) + (R() < .3); for (let i = 0; i < nc; i++) { const p = spot(0, 0, 18, rad * .8, 5.5, 60); if (!p) continue; const c = { x: p[0], z: p[1], y: 0, ry: Math.atan2(-p[0], -p[1]) + (R() - .5) }; c.y = height(c.x, c.z); caves.push(c); solid.push({ x: c.x, z: c.z, r: 4.4 }); props.push({ m: 'prop_cave', x: c.x, z: c.z, y: c.y - .1, ry: c.ry, s: 1 }); barriers.push({ id: 'b' + i, x: c.x + Math.sin(c.ry) * 1.95, z: c.z + Math.cos(c.ry) * 1.95, y: c.y - .1, ry: c.ry, burnt: false }); }
  let fi = 0, ai = 0; const placeFlora = (sp, x, z, o = {}) => { const s = .85 + R() * .4; flora.push({ id: 'f' + fi++, sp: sp.id, x, z, ry: R() * 6.283, s, st: !o.cave && R() < .24 ? 'dry' : 'ok', hp: sp.hp ?? 40, max: sp.hp ?? 40, ...o }); };
  caves.forEach(c => { const pool = FLORA.filter(f => RAR[f.rarity].rank >= 2 && !f.hostile && !BIG.has(f.id)), sp = pick(R, pool, f => rarityWeight(f.rarity, depth, .35)); placeFlora(sp, c.x - Math.sin(c.ry) * .7, c.z - Math.cos(c.ry) * .7, { cave: true }); });
  areas.forEach(a => {
    const A = AREA[a.type]; for (const [m, cnt, s0, s1, r0, r1] of A.props) for (let k = 0; k < cnt; k++) { const s = s0 + R() * (s1 - s0), p = spot(a.x, a.z, a.r * r0, a.r * r1, m === 'prop_fence' ? .6 : 1.0 * s); if (!p) continue; const float = m === 'prop_floatrock'; props.push({ m, x: p[0], z: p[1], y: height(p[0], p[1]) - (float ? 0 : .12 * s), ry: m === 'prop_fence' || m === 'prop_monolith' ? Math.atan2(a.x - p[0], a.z - p[1]) : R() * 6.283, s }); if (!float) solid.push({ x: p[0], z: p[1], r: (m === 'prop_fence' ? .5 : m === 'prop_arch' ? 2.2 : .75) * s }); }
    const fl = FLORA.filter(f => f.areas.includes(a.type)); for (let k = 0; k < 6; k++) { const sp = pick(R, fl, f => rarityWeight(f.rarity, depth)), p = spot(a.x, a.z, 4.5, a.r * .92, .7); if (!p) continue; placeFlora(sp, ...p); solid.push({ x: p[0], z: p[1], r: .5 }); const rank = RAR[sp.rarity].rank; if (!sp.hostile && rank < 2) for (let j = 0, m = Math.floor(R() * 3); j < m; j++) { const q = spot(...p, .7, 2.2, .35, 6); if (q) { placeFlora(sp, ...q); solid.push({ x: q[0], z: q[1], r: .4 }); } } }
    const fa = FAUNA.filter(f => f.areas.includes(a.type)); for (let k = 0, m = 2 + Math.floor(R() * 2.6); k < m; k++) { const sp = pick(R, fa, f => rarityWeight(f.rarity, depth)), p = spot(a.x, a.z, 5, a.r * .9, .8); if (!p) continue; const group = !sp.hostile && RAR[sp.rarity].rank < 1 && R() < .4 ? 2 : 1; for (let g = 0; g < group; g++) fauna.push({ id: 'c' + ai++, sp: sp.id, x: p[0] + g * .9, z: p[1] + g * .6, home: a.id, st: R() < .17 ? 'dead' : 'ok', hp: sp.hp, max: sp.hp, yaw: R() * 6.283 }); }
  });
  // loose scenery between areas
  const near = AREA[info.types[0]].props.map(p => p[0]).filter(m => !/fence|monolith|floatrock|fruit/.test(m)); for (let i = 0, m = Math.round(rad * .32); i < m; i++) { const p = spot(0, 0, 15, rad * .97, 1.6, 10); if (!p || areaAt(...p)) continue; const s = .6 + R() * 1.1, id = R() < .55 || !near.length ? (R() < .5 ? 'prop_rock_a' : 'prop_rock_b') : near[Math.floor(R() * near.length)]; props.push({ m: id, x: p[0], z: p[1], y: height(...p) - .15 * s, ry: R() * 6.283, s }); solid.push({ x: p[0], z: p[1], r: .85 * s }); }
  flora.forEach(f => f.y = height(f.x, f.z) - .02); fauna.forEach(f => f.y = height(f.x, f.z));
  const sunA = R() * 6.283, sunE = sky.id === 'peach' ? .22 : .5 + R() * .5;
  return { ...info, sky, areas, caves, props, flora, fauna, barriers, solid, height, areaAt, noise: n, sun: [Math.cos(sunA) * Math.cos(sunE), Math.sin(sunE), Math.sin(sunA) * Math.cos(sunE)], moons: Array.from({ length: 1 + Math.floor(R() * 3) }, () => [R() * 6.283, .15 + R() * .7, .05 + R() * .13, R()]) };
}
