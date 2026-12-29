import * as THREE from 'three';
// Touch screens. Content is drawn to a canvas in an immediate style; buttons register their own hit boxes.
export const C = { bg: '#120d2b', card: '#1f1845', hi: '#32286a', line: '#4a3f8a', text: '#f2eeff', dim: '#b3a9dc', mint: '#7dffcf', amber: '#ffc45a', red: '#ff7a86', dark: '#0c0820' };
export const FONT = "'Fredoka', 'Trebuchet MS', sans-serif";
const panels = new Set(); export const allPanels = panels; export const thumbs = { img: null, map: {} };
const _m = new THREE.Matrix4(), _o = new THREE.Vector3(), _d = new THREE.Vector3();

export class Panel {
  constructor(w, h, ppm, draw, o = {}) {
    this.w = w; this.h = h; this.W = Math.round(w * ppm); this.H = Math.round(h * ppm); this.draw = draw; this.o = o; this.cv = document.createElement('canvas'); this.cv.width = this.W; this.cv.height = this.H; this.g = this.cv.getContext('2d'); this.tex = new THREE.CanvasTexture(this.cv); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 8;
    this.mesh = new THREE.Mesh(o.round ? new THREE.CircleGeometry(w / 2, 48) : new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: this.tex, transparent: !!o.transparent, toneMapped: false, depthWrite: !o.transparent, depthTest: !o.overlay, fog: false })); if (o.overlay) this.mesh.renderOrder = 20; this.hits = []; this.dirty = true; this.ptr = [null, null]; this.armed = [true, true]; this.hover = null; this.pressed = null; this.pressT = 0; this.every = o.every ?? 0; this.t = 0; this.scroll = {}; if (!o.passive) panels.add(this);
  }
  at(a, parent) { this.mesh.position.fromArray(a.p); this.mesh.quaternion.fromArray(a.q); parent.add(this.mesh); return this; }
  visible() { for (let o = this.mesh; o; o = o.parent) { if (!o.visible) return false; if (!o.parent) return !!o.isScene; } return false; }
  update(dt) { this.t += dt; if (this.pressT > 0) { this.pressT -= dt; if (this.pressT <= 0) { this.pressed = null; this.dirty = true; } } if (this.every && this.t > this.every) { this.t = 0; this.dirty = true; } if (this.dirty) { this.dirty = false; this.redraw(); } }
  redraw() { const g = this.g; this.hits = []; g.setTransform(1, 0, 0, 1, 0, 0); if (this.o.transparent) g.clearRect(0, 0, this.W, this.H); else { const k = g.createLinearGradient(0, 0, 0, this.H); k.addColorStop(0, '#1a1340'); k.addColorStop(1, C.bg); g.fillStyle = k; g.fillRect(0, 0, this.W, this.H); } g.textBaseline = 'middle'; this.draw(this); this.tex.needsUpdate = true; }
  // --- drawing
  rect(x, y, w, h, r, fill, stroke, lw = 3) { const g = this.g; g.beginPath(); g.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2)); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.stroke(); } }
  text(s, x, y, size, color = C.text, o = {}) {
    const g = this.g; s = String(s); g.font = `${o.w ?? 500} ${size}px ${FONT}`; g.fillStyle = color; g.textAlign = o.align ?? 'left'; if (!o.wrap) { if (o.max) { let z = size; while (z > size * .6 && g.measureText(s).width > o.max) g.font = `${o.w ?? 500} ${--z}px ${FONT}`; if (g.measureText(s).width > o.max) { while (s.length > 1 && g.measureText(s + '…').width > o.max) s = s.slice(0, -1); s += '…'; } } g.fillText(s, x, y); return size; }
    let l = '', n = 0; const lh = size * (o.lh ?? 1.28), out = []; for (const w of s.split(' ')) { const t = l ? l + ' ' + w : w; if (g.measureText(t).width > o.wrap && l) { out.push(l); l = w; } else l = t; } out.push(l); for (const t of out.slice(0, o.lines ?? 99)) g.fillText(t, x, y + n++ * lh); return n * lh;
  }
  bar(x, y, w, h, v, color, back = '#0c0820') { this.rect(x, y, w, h, h / 2, back); if (v > .001) this.rect(x, y, Math.max(h, w * Math.min(1, v)), h, h / 2, color); }
  image(id, x, y, w, h = w, a = 1) { const q = thumbs.map[id]; if (!q || !thumbs.img) return; this.g.globalAlpha = a; this.g.drawImage(thumbs.img, ...q, x, y, w, h); this.g.globalAlpha = 1; }
  chip(s, x, y, size, color, o = {}) { const g = this.g; g.font = `600 ${size}px ${FONT}`; const w = g.measureText(s).width + size * 1.1; this.rect(o.right ? x - w : o.center ? x - w / 2 : x, y - size * .78, w, size * 1.56, size, color); this.text(s, (o.right ? x - w : o.center ? x - w / 2 : x) + w / 2, y + size * .06, size, o.ink ?? '#160f34', { align: 'center', w: 600 }); return w; }
  zone(id, x, y, w, h, fn) { this.hits.push({ id, x, y, w, h, fn }); return { hot: this.hover === id, down: this.pressed === id }; }
  button(id, x, y, w, h, label, fn, o = {}) {
    const s = o.off ? { hot: false, down: false } : this.zone(id, x, y, w, h, fn), on = o.on, base = o.off ? '#1a1438' : s.down ? '#ffffff' : on ? (o.color ?? C.mint) : s.hot ? C.hi : (o.fill ?? C.card); const p = s.down ? 3 : 0; this.rect(x + p, y + p, w - 2 * p, h - 2 * p, o.r ?? 18, base, o.off ? '#2a2354' : on || s.down ? null : s.hot ? C.mint : (o.stroke ?? C.line), 3);
    if (label) this.text(label, o.left ? x + h * .35 : x + w / 2, y + h / 2 + 2, o.size ?? Math.min(34, h * .42), o.off ? '#8077b0' : on || s.down ? '#160f34' : (o.ink ?? C.text), { align: o.left ? 'left' : 'center', w: 600, max: w - 22 }); return s;
  }
  // --- input. i = hand, p = local point in metres, or null
  pick(px, py) { for (let i = this.hits.length - 1; i >= 0; i--) { const h = this.hits[i]; if (px >= h.x && px <= h.x + h.w && py >= h.y && py <= h.y + h.h) return h; } return null; }
  px(l) { return [(l.x / this.w + .5) * this.W, (.5 - l.y / this.h) * this.H]; }
  press(h, i) { this.pressed = h.id; this.pressT = .16; this.dirty = true; Panel.onPress?.(this, i, h); h.fn?.(); this.dirty = true; }
  setHover(h) { const id = h?.id ?? null; if (id !== this.hover) { this.hover = id; this.dirty = true; } }
  local(p) { return this.mesh.worldToLocal(p.clone()); }
  // fingertip poke. returns true while the finger is near the glass
  poke(i, tip) { const l = this.local(tip); if (Math.abs(l.x) > this.w / 2 + .03 || Math.abs(l.y) > this.h / 2 + .03 || l.z > .14 || l.z < -.16) { this.armed[i] = l.z > 0; return false; } const h = this.pick(...this.px(l)); if (l.z > .035) this.armed[i] = true; if (l.z < .008 && this.armed[i]) { this.armed[i] = false; if (h) this.press(h, i); } this.near = h; return true; }
  ray(o, d, max) { this.mesh.updateWorldMatrix(true, false); _m.copy(this.mesh.matrixWorld).invert(); _o.copy(o).applyMatrix4(_m); _d.copy(d).transformDirection(_m); if (_d.z > -.05 || _o.z < 0) return null; const t = -_o.z / _d.z; if (t > max) return null; const x = _o.x + _d.x * t, y = _o.y + _d.y * t; if (Math.abs(x) > this.w / 2 || Math.abs(y) > this.h / 2) return null; return { t, x, y, hit: this.pick(...this.px({ x, y })) }; }
  dispose() { panels.delete(this); this.tex.dispose(); this.mesh.geometry.dispose(); this.mesh.material.dispose(); this.mesh.removeFromParent(); }
}
// Routes both hands to every live panel. Returns, per hand, the panel being pointed at.
export function updatePanels(dt, { tips, rays, trig, vr, max = 3.2 }) {
  const out = [null, null]; const live = []; for (const p of panels) { const v = p.visible(); if (v) { live.push(p); p.update(dt); } }
  const hov = new Map(); for (const i of [0, 1]) { if (vr && tips[i]) for (const p of live) if (p.poke(i, tips[i])) { hov.set(p, p.near); out[i] = { panel: p, near: true, dist: 0 }; } if (out[i]?.near || !rays[i]) continue; let best = null; for (const p of live) { if (p.o.pokeOnly) continue; const r = p.ray(rays[i].o, rays[i].d, max); if (r && (!best || r.t < best.r.t)) best = { p, r }; } if (best) { out[i] = { panel: best.p, dist: best.r.t, hit: best.r.hit, near: false }; if (!hov.get(best.p)) hov.set(best.p, best.r.hit); if (trig[i] && best.r.hit) best.p.press(best.r.hit, i); } }
  for (const p of live) p.setHover(hov.get(p)); return out;
}
export function icon(g, id, x, y, s, color) { // power glyphs
  g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = color; g.strokeStyle = color; g.lineCap = g.lineJoin = 'round'; g.beginPath();
  if (id === 'water') { g.moveTo(0, -.95); g.bezierCurveTo(.25, -.45, .66, -.05, .66, .36); g.bezierCurveTo(.66, .74, .36, .98, 0, .98); g.bezierCurveTo(-.36, .98, -.66, .74, -.66, .36); g.bezierCurveTo(-.66, -.05, -.25, -.45, 0, -.95); g.fill(); g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = .13; g.beginPath(); g.arc(0, .36, .4, 1.8, 2.9); g.stroke(); }
  else if (id === 'fire') { g.moveTo(.08, -1); g.bezierCurveTo(.2, -.5, .78, -.2, .7, .38); g.bezierCurveTo(.64, .8, .34, 1, 0, 1); g.bezierCurveTo(-.4, 1, -.72, .74, -.7, .32); g.bezierCurveTo(-.68, .02, -.5, -.1, -.42, -.42); g.bezierCurveTo(-.22, -.28, -.18, -.1, -.16, 0); g.bezierCurveTo(.06, -.24, .16, -.6, .08, -1); g.fill(); g.fillStyle = '#ffe08a'; g.beginPath(); g.moveTo(.04, .1); g.bezierCurveTo(.3, .3, .36, .5, .28, .68); g.bezierCurveTo(.2, .88, -.2, .88, -.28, .66); g.bezierCurveTo(-.34, .44, 0, .4, .04, .1); g.fill(); }
  else if (id === 'regen') { g.moveTo(0, .9); g.bezierCurveTo(-1.3, 0, -.95, -.85, -.45, -.85); g.bezierCurveTo(-.2, -.85, -.05, -.7, 0, -.5); g.bezierCurveTo(.05, -.7, .2, -.85, .45, -.85); g.bezierCurveTo(.95, -.85, 1.3, 0, 0, .9); g.fill(); g.strokeStyle = '#16301f'; g.lineWidth = .16; g.beginPath(); g.moveTo(-.55, 0); g.lineTo(-.2, 0); g.lineTo(-.06, -.32); g.lineTo(.14, .3); g.lineTo(.26, 0); g.lineTo(.55, 0); g.stroke(); }
  else if (id === 'coin') { g.arc(0, 0, .9, 0, 7); g.fill(); g.strokeStyle = 'rgba(90,50,0,.55)'; g.lineWidth = .12; g.beginPath(); g.arc(0, 0, .66, 0, 7); g.stroke(); g.fillStyle = 'rgba(90,50,0,.75)'; g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 - Math.PI / 2, r = i % 2 ? .16 : .5; g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } g.fill(); }
  g.restore();
}
