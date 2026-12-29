import { UPGRADES, POWERS, COSMETICS } from '../shared/config.js';
const KEY = 'cosmic-researcher-v1';
const fresh = () => ({ coins: 0, earned: 0, up: Object.fromEntries(Object.keys(UPGRADES).map(k => [k, 0])), powers: ['water'], power: 'water', weapons: [], weapon: null, cos: COSMETICS.filter(c => !c.cost).map(c => c.id), wear: { head: 'none_head', face: 'none_face', body: 'none_body' }, name: 'Cosmidi' + Math.floor(100 + Math.random() * 900), colors: ['#2a1a6e', '#c43ad0', '#37c8ff'], index: {}, areas: [], runs: 0, planets: 0, set: { turn: 'snap', vignette: true, volume: .8, voice: 1, mic: 'open', quality: 'auto', music: .5 }, seen: {} });
export const save = fresh();
export function load() { try { const d = JSON.parse(localStorage.getItem(KEY)); if (d && typeof d === 'object') { const f = fresh(); for (const k in f) if (d[k] !== undefined && typeof d[k] === typeof f[k]) save[k] = f[k] && typeof f[k] === 'object' && !Array.isArray(f[k]) ? { ...f[k], ...d[k] } : d[k]; if (d.weapon) save.weapon = d.weapon; } } catch { /* storage unavailable */ } return save; }
let t; const write = () => { clearTimeout(t); t = null; try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* storage unavailable */ } };
export function store() { clearTimeout(t); t = setTimeout(write, 250); }
globalThis.addEventListener?.('pagehide', () => t && write()); globalThis.document?.addEventListener('visibilitychange', () => document.hidden && t && write());
export const mods = {}; // sums from the cards held this run
export function setCards(cards) { for (const k in mods) delete mods[k]; for (const c of cards) for (const k in c.mod) mods[k] = (mods[k] ?? 0) + c.mod[k]; }
const u = k => UPGRADES[k].value(save.up[k]), m = k => mods[k] ?? 0;
export const stat = { speed: () => u('speed') + m('speed'), health: () => u('health') + m('health'), range: () => u('range') + m('range'), storage: () => u('storage') + m('storage'), scan: () => 1 / (1 - Math.min(.7, m('scan'))), use: p => POWERS[p].use * (1 + m('use')), recharge: p => u(p) * (1 - Math.min(.7, m('recharge'))), regen: () => u('regen') + m('regen'), dmg: () => 1 + m('dmg'), reload: () => 1 - Math.min(.7, m('reload')), armor: () => 1 - Math.min(.7, m('armor')), coins: () => 1 + m('coins'), float: () => 1 - m('float') };
