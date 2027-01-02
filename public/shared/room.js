// The authoritative game: launch pads, runs, votes, timers, creature AI and research payouts.
// Knows nothing about sockets. `send(pid, msg)` is supplied by the server, or by the browser in solo play.
import { TIMES, SHIP_CAPACITY, ROOM_CAPACITY, WEAPONS, SLOTS, HEAL_REACH } from './config.js';
import { SPECIES } from './species.js';
import { generatePlanet, planetInfo } from './planet.js';
import { Worlds, cleanPlanet, makerPlanet, applyOp, whyNot } from './maker.js';

const r2 = x => Math.round(x * 100) / 100, clean = (s, n) => String(s ?? '').replace(/[^\p{L}\p{N} _\-'.!]/gu, '').trim().slice(0, n);
const hex = c => /^#[0-9a-f]{6}$/i.test(c) ? c : '#8a5aff';
export const SAFE = 6.4; // creatures never come closer to the ship than this
export const inShip = (x, y, z) => Math.abs(x) < 1.95 && z > -3.6 && z < 3.35 && y > -.4 && y < 3.2;

export class Room {
  constructor({ code = 'SOLO', send, isPublic = false, times = {}, random = Math.random, worlds = new Worlds() }) {
    this.worlds = worlds; this.code = code; this.send = send; this.isPublic = isPublic; this.T = { ...TIMES, ...times }; this.rnd = random; this.players = new Map(); this.runs = new Map(); this.pads = [0, 1, 2].map(() => ({ in: new Set(), t: null, away: 0 })); this.nid = 1; this.snapT = 0; this.now = 0;
  }
  get full() { return this.players.size >= ROOM_CAPACITY; }
  all(m, zone, except) { for (const p of this.players.values()) if ((!zone || p.zone === zone) && p.id !== except) this.send(p.id, m); }
  pub(p) { return { id: p.id, name: p.name, look: p.look, zone: p.zone, alive: p.alive }; }
  look(l = {}) { return { colors: [0, 1, 2].map(i => hex(l.colors?.[i])), head: clean(l.head, 16), face: clean(l.face, 16), body: clean(l.body, 16), gear: SLOTS.map((s, i) => WEAPONS[l.gear?.[i]]?.slot === s.id ? l.gear[i] : null) }; }
  join(id, d = {}) {
    const p = { id, name: clean(d.name, 14) || 'Cosmidi', look: this.look(d.look), zone: 'hub', pose: null, pad: -1, alive: true, ship: true, cap: 6, research: [], done: new Set(), healed: {}, regen: 0, regenCap: 2, x: 0, y: 1, z: 0 }; this.players.set(id, p);
    this.send(id, { t: 'welcome', id, code: this.code, public: this.isPublic, players: [...this.players.values()].map(q => this.pub(q)), pads: this.padState() }); this.all({ t: 'join', p: this.pub(p) }, null, id);
  }
  leave(id) { const p = this.players.get(id); if (!p) return; this.exitRun(p); this.pads.forEach(d => d.in.delete(id)); this.players.delete(id); this.all({ t: 'left', id }); }
  padState() { return this.pads.map(d => ({ n: d.in.size, t: d.t === null ? null : Math.ceil(d.t), away: d.away > 0 })); }
  runOf(p) { return this.runs.get(p.zone); }
  setZone(p, zone, extra = {}) { p.zone = zone; p.pose = null; p.pad = -1; this.all({ t: 'zone', id: p.id, zone, ...extra }); }

  onMessage(id, m) {
    const p = this.players.get(id); if (!p || !m || typeof m !== 'object') return; const run = this.runOf(p), W = run?.world;
    switch (m.t) {
      case 'pose': if (!Array.isArray(m.d) || m.d.length > 40 || !m.d.every(Number.isFinite)) return; p.pose = m.d; p.x = m.d[0]; p.y = m.d[1]; p.z = m.d[2]; if (run) { p.ship = inShip(p.x, p.y, p.z); p.cave = run.planet && run.world ? run.planet.under(p.x, p.y, p.z)?.cave.i : undefined; } break;
      case 'look': p.look = this.look(m.look); p.name = clean(m.name, 14) || p.name; this.all({ t: 'look', id, name: p.name, look: p.look }); break;
      case 'loadout': p.cap = Math.min(99, Math.max(1, m.cap | 0)); p.regenCap = Math.min(12, Math.max(0, m.regen | 0)); break;
      case 'pad': { if (p.zone !== 'hub') return; const i = Number.isInteger(m.i) && m.i >= 0 && m.i < 3 ? m.i : -1; if (i === p.pad) return; this.pads[p.pad]?.in.delete(id); p.pad = -1; const d = this.pads[i]; if (d && d.away <= 0) { if (d.in.size >= SHIP_CAPACITY) { this.send(id, { t: 'full', i }); return; } d.in.add(id); p.pad = i; if (d.t === null) d.t = this.T.liftoff; } this.all({ t: 'pads', pads: this.padState() }, 'hub'); break; }
      // ---- planets made by players
      case 'mine': { // a player's own planet, kept in their browser and shown to everyone while this server knows it
        if (typeof m.key !== 'string' || m.key.length < 16 || m.key.length > 64) return; const wid = p.wid = this.worlds.idOf(m.key), d = cleanPlanet(m.d), was = this.worlds.get(wid)?.d; if (d) this.worlds.set(wid, d, p.name); else this.worlds.delete(wid); this.send(id, { t: 'mine', id: wid }); const r = this.runs.get('w:' + wid); if (r && this.worlds.get(wid)?.d !== was) for (const q of [...r.players]) { const v = this.players.get(q); d && (d.open || v === p) ? this.visit(v, wid) : this.toHub(v, 'gone'); } break;
      }
      case 'worlds': this.send(id, { t: 'worlds', l: this.worlds.list(p.wid).map(w => ({ ...w, here: this.runs.get('w:' + w.id)?.players.size ?? 0 })) }); break;
      case 'world': if (typeof m.id === 'string' && (!run || run.kind === 'maker')) { const w = this.worlds.get(m.id); if (w && (w.d.open || m.id === p.wid)) this.visit(p, m.id); else this.send(id, { t: 'noworld' }); } break;
      case 'build': { // only the owner builds
        if (run?.kind !== 'maker' || run.wid !== p.wid || !m.op || typeof m.op !== 'object') return; const P = run.planet, op = m.op; if ((op.k === 'area' || op.k === 'ent') && !P.slots.has(op.s)) return;
        if (op.k === 'ent') { const a = P.slots.get(op.s), k = Object.hasOwn(SPECIES, op.sp) ? SPECIES[op.sp].kind : null; if (!k || whyNot(P, k, a, a.x + op.u * a.r, a.z + op.v * a.r)) return; } const r = applyOp(run.d, op); if (!r) return; this.worlds.get(run.wid).at = Date.now(); this.worlds.dirty = true;
        if (r.k === 'area') P.fill(r.s, r.a); if (r.k === 'clear') { P.fill(r.s, 'hole'); run.fauna = run.fauna.filter(e => e.home !== r.s); } if (r.k === 'del') run.fauna = run.fauna.filter(e => e.id !== r.id); if (r.k === 'ent') { const e = P.entity(r.e); if (SPECIES[e.sp].kind === 'fauna') run.fauna.push(this.creature(P, e)); } this.runAll(run, { t: 'built', r }); break;
      }
      case 'vote': if (run?.phase === 'vote' && m.i >= 0 && m.i <= 3 && Number.isInteger(m.i)) { run.votes.set(id, m.i); if (run.players.size === 1) run.t = Math.min(run.t, 3); this.runAll(run, { t: 'votes', v: [...run.votes] }); } break;
      case 'card': if (run?.phase === 'cards') { run.picked.add(id); if (run.picked.size >= run.players.size) run.t = Math.min(run.t, 1.5); } break;
      case 'scan': {
        if (run?.phase !== 'survey' || !p.alive) return; const e = W.get(m.id); if (!e || p.done.has(m.id)) return; if (p.research.length >= p.cap) { this.send(id, { t: 'storage' }); return; }
        if ((e.kind === 'flora' && e.st !== 'ok') || (e.kind === 'fauna' && e.st === 'dead') || Math.hypot(e.x - p.x, e.z - p.z) > 60) return; p.done.add(m.id); p.research.push(e.sp); this.send(id, { t: 'scanned', id: m.id, sp: e.sp, n: p.research.length }); break;
      }
      case 'power': {
        if (run?.phase !== 'survey' || !p.alive) return; if (m.p === 'regen') {
          if (p.regen >= p.regenCap) return; const q = this.players.get(m.id); if (q && q.zone === p.zone && !q.alive) { q.alive = true; p.regen++; this.runAll(run, { t: 'revive', id: q.id, by: id }); this.send(id, { t: 'regen', used: p.regen }); return; }
          const e = W.get(m.id); if (!e || (e.st !== 'dead' && e.st !== 'dry')) return; p.regen++; e.st = 'ok'; e.hp = e.max; this.runAll(run, { t: 'ent', id: e.id, st: 'ok', fx: 'regen' }); this.send(id, { t: 'regen', used: p.regen }); return;
        }
        const e = W.get(m.id); if (!e) return; if (m.p === 'water' && e.kind === 'flora' && e.st === 'dry') { e.st = 'ok'; e.hp = e.max; this.runAll(run, { t: 'ent', id: e.id, st: 'ok', fx: 'water' }); } if (m.p === 'fire' && e.kind === 'barrier' && !e.burnt) { e.burnt = true; this.runAll(run, { t: 'ent', id: e.id, st: 'burnt', fx: 'fire' }); } break;
      }
      case 'hit': { // weapons only ever affect hostile flora and fauna
        if (run?.phase !== 'survey' || !p.alive) return; const e = W.get(m.id), s = e && SPECIES[e.sp]; if (!s?.hostile || e.st !== 'ok') return; const d = Math.min(WEAPONS.rifle.dmg * 2.5, Math.max(0, +m.d || 0)); e.hp -= d; e.mad = id; e.asleep = false; const B = WEAPONS.bat; if (m.k === 'bat' && e.hp > 0 && this.now - (p.batAt ?? -99) >= B.cooldown - .25) { p.batAt = this.now; e.stun = B.stun; e.wind = 0; e.act = 0; e.v = 0; this.runAll(run, { t: 'stun', id: e.id, s: B.stun }); } if (e.hp <= 0) { e.st = e.kind === 'flora' ? 'dry' : 'dead'; this.runAll(run, { t: 'ent', id: e.id, st: e.st, fx: 'kill' }); } else this.runAll(run, { t: 'hp', id: e.id, h: r2(e.hp / e.max) }); break;
      }
      case 'heal': { // bandages and medkits: on yourself or on a teammate within reach
        const w = Object.hasOwn(WEAPONS, m.k) ? WEAPONS[m.k] : null, q = this.players.get(m.id); if (!w?.heal || run?.phase !== 'survey' || !p.alive || !q?.alive || q.zone !== p.zone || (p.healed[m.k] ?? 0) >= w.uses || Math.hypot(q.x - p.x, q.y - p.y, q.z - p.z) > HEAL_REACH + 1.5) return;
        p.healed[m.k] = (p.healed[m.k] ?? 0) + 1; this.runAll(run, { t: 'heal', id: q.id, by: id, k: m.k, hp: w.heal, used: p.healed[m.k] }); break;
      }
      case 'dead': if (run?.phase === 'survey' && p.alive) this.kill(run, p, m.why); break;
      case 'home': if (run) { this.exitRun(p); this.setZone(p, 'hub', { why: 'home' }); p.alive = true; } break;
      case 'fx': if (JSON.stringify(m).length < 300) this.all({ ...m, id }, p.zone, id); break;
      case 'rtc': if (this.players.has(m.to) && JSON.stringify(m.d ?? null).length < 20000) this.send(m.to, { t: 'rtc', from: id, d: m.d }); break;
    }
  }
  creature(P, f, asleep = false) { const h = P.slots?.get(f.home) ?? [...P.areas, ...P.halls].find(a => a.id === f.home); return { ...f, kind: 'fauna', hx: h.x, hz: h.z, hr: h.r, tx: f.x, tz: f.z, wait: this.rnd() * 4, cd: 1, v: 0, act: 0, asleep }; }
  toHub(p, why) { this.exitRun(p); this.setZone(p, 'hub', { why }); p.alive = true; }
  // step into a made planet. nothing is hostile there, nothing is researched, and there is no clock
  visit(p, wid) {
    const w = this.worlds.get(wid), zone = 'w:' + wid; let run = this.runs.get(zone); const again = run && run.d !== w.d ? [...run.players].filter(i => i !== p.id) : []; if (this.runOf(p) !== run || !run) this.exitRun(p); this.pads.forEach(d => d.in.delete(p.id)); if (again.length || (run && run.d !== w.d)) { this.runs.delete(zone); run = null; }
    if (!run) { const P = makerPlanet(w.d); run = { id: zone, kind: 'maker', phase: 'maker', wid, d: w.d, planet: P, players: new Set(), votes: new Map(), picked: new Set(), biters: [], world: new Map(), fauna: P.fauna.map(f => this.creature(P, f)) }; this.runs.set(zone, run); }
    for (const q of [p, ...again.map(i => this.players.get(i))]) { run.players.add(q.id); Object.assign(q, { zone, pose: null, pad: -1, alive: true, ship: false, research: [] }); this.all({ t: 'zone', id: q.id, zone }, null, q.id); this.send(q.id, { t: 'zone', id: q.id, zone, world: { id: wid, by: w.by, mine: q.wid === wid, d: w.d } }); }
  }
  kill(run, p, why) { p.alive = false; p.research = []; this.runAll(run, { t: 'died', id: p.id, why }); }
  exitRun(p) { const run = this.runOf(p); if (!run) return; run.players.delete(p.id); run.votes.delete(p.id); run.picked.delete(p.id); p.research = []; if (!run.players.size) this.runs.delete(run.id); }
  runAll(run, m) { for (const id of run.players) this.send(id, m); }

  // ---- runs
  startRun(ids, pad) {
    const run = { id: 'run' + this.nid++, players: new Set(ids), depth: 0, votes: new Map(), picked: new Set() }; this.runs.set(run.id, run); this.all({ t: 'launch', pad }, 'hub');
    for (const id of ids) { const p = this.players.get(id); p.alive = true; p.ship = true; p.research = []; p.done.clear(); this.setZone(p, run.id, { pad }); } this.toVote(run);
  }
  phase(run, ph, t, x = {}) { run.phase = ph; run.t = t; run.len = t; this.runAll(run, { t: 'phase', ph, s: t, depth: run.depth, ...x }); }
  toVote(run) { run.votes.clear(); run.options = [0, 1, 2].map(() => planetInfo(Math.floor(this.rnd() * 2 ** 31), run.depth)); this.phase(run, 'vote', this.T.vote, { options: run.options.map(o => ({ seed: o.seed })) }); }
  endVote(run) {
    const c = [0, 0, 0, 0]; for (const v of run.votes.values()) c[v]++; const top = Math.max(...c); let w = top === 0 ? [0, 1, 2] : [0, 1, 2, 3].filter(i => c[i] === top); const i = w[Math.floor(this.rnd() * w.length)];
    if (i === 3) { for (const id of [...run.players]) { const p = this.players.get(id); this.exitRun(p); this.setZone(p, 'hub', { why: 'return' }); } return; }
    run.planet = generatePlanet(run.options[i].seed, run.depth); this.phase(run, 'travel', this.T.travel, { seed: run.options[i].seed, pick: i, tie: w.length > 1 && top > 0, random: top === 0 });
  }
  land(run) {
    const P = run.planet, W = run.world = new Map(); [...P.areas, ...P.halls].forEach(a => W.set(a.id, { ...a, kind: 'area', sp: a.type, st: 'ok' })); P.flora.forEach(f => W.set(f.id, { ...f, kind: 'flora', cd: 1 })); P.barriers.forEach(b => W.set(b.id, { ...b, kind: 'barrier' }));
    P.fauna.forEach(f => W.set(f.id, this.creature(P, f, !!SPECIES[f.sp].ambush)));
    run.fauna = [...W.values()].filter(e => e.kind === 'fauna'); run.biters = [...W.values()].filter(e => e.kind === 'flora' && SPECIES[e.sp].hostile); run.warned = new Set(); for (const id of run.players) { const p = this.players.get(id); p.done.clear(); p.research = []; p.regen = 0; p.healed = {}; p.batAt = -99; p.cave = undefined; } this.phase(run, 'survey', this.T.survey);
  }
  depart(run) {
    run.world = null; for (const id of [...run.players]) { const p = this.players.get(id); if (p.alive && !p.ship) this.kill(run, p, 'left'); if (p.alive) { this.send(id, { t: 'payout', items: p.research, planet: run.planet.name }); p.research = []; } else { this.exitRun(p); this.setZone(p, 'hub', { why: 'died' }); p.alive = true; } }
    if (!run.players.size) return; run.depth++; this.phase(run, 'depart', this.T.depart);
  }
  tick(dt) {
    this.now += dt; let dirty = false;
    this.pads.forEach((d, i) => { if (d.away > 0) { d.away -= dt; if (d.away <= 0) dirty = true; return; } if (!d.in.size) { if (d.t !== null) { d.t = null; dirty = true; } return; } const a = Math.ceil(d.t); d.t -= dt; if (Math.ceil(d.t) !== a) dirty = true; if (d.t <= 0) { const ids = [...d.in]; d.in.clear(); d.t = null; d.away = 5; dirty = true; this.startRun(ids, i); } });
    if (dirty) this.all({ t: 'pads', pads: this.padState() }, 'hub');
    for (const run of [...this.runs.values()]) this.tickRun(run, dt);
    this.snapT += dt; if (this.snapT >= .066) { this.snapT = 0; this.beat = (this.beat ?? 0) + 1; const z = {}; for (const p of this.players.values()) if (p.pose) (z[p.zone] ??= []).push([p.id, ...p.pose]); for (const p of this.players.values()) { const run = this.runOf(p), m = { t: 'snap', p: (z[p.zone] ?? []).filter(a => a[0] !== p.id) }; if (run?.world) m.f = (run.kind === 'maker' ? run.fauna.filter((e, i) => (i + this.beat) % 25 === 0 || ((e.v > .01 || e.was > .01) && Math.hypot(e.x - p.x, e.z - p.z) < 60)) : run.fauna).map(e => [e.id, r2(e.x), r2(e.y), r2(e.z), r2(e.yaw), e.act, r2(e.v)]); if (m.p.length || m.f?.length) this.send(p.id, m); } for (const r of this.runs.values()) if (r.kind === 'maker') for (const e of r.fauna) e.was = e.v; }
  }
  tickRun(run, dt) {
    if (run.kind === 'maker') return this.tickWorld(run, dt, []);
    const a = Math.ceil(run.t); run.t -= dt; const ps = [...run.players].map(i => this.players.get(i)); if (Math.ceil(run.t) !== a) this.runAll(run, { t: 'clock', s: Math.max(0, Math.ceil(run.t)), in: ps.filter(p => p.alive && p.ship).length, of: ps.filter(p => p.alive).length });
    if (run.phase === 'survey') {
      const el = run.len - run.t, live = ps.filter(p => p.alive); this.tickWorld(run, dt, live); if (!this.runs.has(run.id)) return;
      if (!live.length) { run.wipe = (run.wipe ?? 7) - dt; if (run.wipe <= 0) { for (const p of ps) { this.exitRun(p); this.setZone(p, 'hub', { why: 'wipe' }); p.alive = true; } return; } } else run.wipe = undefined;
      if (el >= this.T.earlyLeave && live.length && live.every(p => p.ship)) return this.depart(run);
      if (el >= this.T.warning) for (const p of live) if (!p.ship && !run.warned.has(p.id)) { run.warned.add(p.id); this.send(p.id, { t: 'warn', s: Math.ceil(run.t) }); } // each player once, even if they step out after 4:30
    }
    if (run.t > 0) return;
    if (run.phase === 'vote') this.endVote(run); else if (run.phase === 'travel') this.land(run); else if (run.phase === 'survey') this.depart(run); else if (run.phase === 'depart') { run.picked.clear(); this.phase(run, 'cards', this.T.cards); } else if (run.phase === 'cards') this.toVote(run);
  }
  tickWorld(run, dt, live) {
    const P = run.planet, targets = live.filter(p => !p.ship && p.pose), near = (x, z, r, cave) => { let b = null, bd = r; for (const p of targets) { if (p.cave !== cave) continue; const d = Math.hypot(p.x - x, p.z - z); if (d < bd) { bd = d; b = p; } } return [b, bd]; };
    const strike = (e, s, reach) => { e.cd -= dt; if (e.wind > 0) { e.wind -= dt; if (e.wind <= 0) { const p = this.players.get(e.aim); if (p?.alive && !p.ship && p.zone === run.id && p.cave === e.cave && Math.hypot(p.x - e.x, p.z - e.z) < reach * 1.25 && Math.abs(p.y - e.y - (e.lift ?? 0) - .5) < reach + 1.2) this.send(p.id, { t: 'hurt', d: s.dmg, x: r2(e.x), z: r2(e.z), sp: e.sp }); e.act = 0; e.cd = s.ranged ? 2.4 : 1.35; } return true; } return false; };
    for (const e of run.biters) { if (e.st !== 'ok') continue; if (e.stun > 0) { e.stun -= dt; continue; } const s = SPECIES[e.sp]; if (strike(e, s, s.reach) || e.cd > 0) continue; const [p] = near(e.x, e.z, s.reach, e.cave); if (p) { e.wind = s.ranged ? .9 : .45; e.aim = p.id; this.runAll(run, { t: 'bite', id: e.id, at: p.id, r: s.ranged ? 1 : 0 }); } }
    for (const e of run.fauna) {
      if (e.st !== 'ok') { e.v = 0; e.act = 0; e.stun = 0; continue; } if (e.stun > 0) { e.stun -= dt; e.v = 0; e.act = 0; continue; } const s = SPECIES[e.sp], den = e.cave === undefined ? null : P.caves[e.cave], size = Math.sqrt(e.max) * .045; let goal = null, sp = s.spd * .38; const reach = (typeof s.ranged === 'number' ? s.ranged : 1.05 + size);
      if (s.hostile) { const [p, d] = near(e.x, e.z, e.asleep ? 3.2 : e.mad ? 26 : 10.5, e.cave); if (p) { e.asleep = false; if (strike(e, s, reach)) { e.v = 0; e.yaw = Math.atan2(p.x - e.x, p.z - e.z); this.settle(run, e, s, dt); continue; } if (d < reach) { if (e.cd <= 0) { e.wind = s.ranged ? .8 : .4; e.aim = p.id; e.act = 1; } goal = d < reach * .6 ? null : [p.x, p.z]; sp = s.spd * .3; e.yaw = Math.atan2(p.x - e.x, p.z - e.z); } else if (Math.hypot(e.x - e.hx, e.z - e.hz) < e.hr + 16) { goal = [p.x, p.z]; sp = s.spd; } } else { e.wind = 0; e.act = 0; if (e.asleep) { e.v = 0; continue; } } }
      if (!goal) { if (e.wait > 0) { e.wait -= dt; e.v *= .8; this.settle(run, e, s, dt); continue; } goal = [e.tx, e.tz]; if (Math.hypot(e.tx - e.x, e.tz - e.z) < .6 || (e.stuck ?? 0) > 1.5) { const a = this.rnd() * 6.283, d = this.rnd() * e.hr * .85; e.tx = e.hx + Math.cos(a) * d; e.tz = e.hz + Math.sin(a) * d; e.wait = 1 + this.rnd() * 5; e.stuck = 0; continue; } }
      const dx = goal[0] - e.x, dz = goal[1] - e.z, want = Math.atan2(dx, dz); let dy = want - e.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); e.yaw += Math.max(-1, Math.min(1, dy)) * Math.min(1, dt * 5); const k = sp * dt * Math.max(.15, Math.cos(dy)); let x = e.x + Math.sin(e.yaw) * k, z = e.z + Math.cos(e.yaw) * k;
      const sh = Math.hypot(x, z); if (!den && sh < SAFE + .5) { x *= (SAFE + .5) / (sh || 1); z *= (SAFE + .5) / (sh || 1); } if (!s.hover) for (const o of den ? den.solid : P.solid) { if (o.door) continue; if (Math.abs(o.x - x) > 6 || Math.abs(o.z - z) > 6) continue; const d = Math.hypot(x - o.x, z - o.z), m = o.r * .8 + .3 + size * .3; if (d < m && d > .001) { x = o.x + (x - o.x) / d * m; z = o.z + (z - o.z) / d * m; } }
      if (den && den.col(x, z).d < .9 + size * .5) { x = e.x; z = e.z; } const moved = Math.hypot(x - e.x, z - e.z); e.stuck = moved < k * .3 ? (e.stuck ?? 0) + dt : 0; e.x = x; e.z = z; e.v = Math.min(1, sp / s.spd * 1.0) * (moved > 1e-4 ? 1 : 0); this.settle(run, e, s, dt);
    }
  }
  settle(run, e, s, dt) { const g = run.planet.ground(e), hop = s.hop && e.v > .05 ? Math.abs(Math.sin(this.now * 7 + e.x)) * .22 : 0; e.lift = s.hover ?? 0; const y = g + (s.hover ?? 0) + hop; e.y += (y - e.y) * Math.min(1, dt * (s.hover ? 2.5 : 14)); }
}
