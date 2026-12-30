import * as THREE from 'three';
const V = (...a) => new THREE.Vector3(...a);
// left wrist turned so the watch faces you
const QW = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, -.24, -.97), new THREE.Vector3(0, -.97, .24), new THREE.Vector3(-1, 0, 0)));
// One view of the controls for VR controllers and for mouse + keyboard. Index 0 = left hand, 1 = right.
export class Input {
  constructor(renderer, camera, dom) {
    this.r = renderer; this.cam = camera; this.dom = dom; this.head = V(); this.headQ = new THREE.Quaternion(); this.hands = [V(-.25, -.3, -.3), V(.25, -.3, -.3)]; this.quats = [new THREE.Quaternion(), new THREE.Quaternion()]; this.btn = [{}, {}]; this.prev = [{}, {}]; this.stick = [[0, 0], [0, 0]]; this.pads = [null, null]; this.tracked = [false, false];
    this.yaw = 0; this.pitch = 0; this.keys = new Set(); this.mouse = [false, false]; this.typed = []; this.wheel = 0; this.swing = 0; this.vr = false;
    addEventListener('keydown', e => { if (e.target?.closest?.('input,textarea')) return; if (!e.repeat) this.keys.add(e.code); this.typed.push(e.key); if (this.locked && ['Space', 'Tab'].includes(e.code)) e.preventDefault(); }); addEventListener('keyup', e => this.keys.delete(e.code)); addEventListener('blur', () => { this.keys.clear(); this.mouse = [false, false]; });
    dom.addEventListener('mousedown', e => { if (!this.active) return; if (!this.locked) { this.lock(); if (this.canLock) return; } if (e.button === 0) this.mouse[1] = true; if (e.button === 2) this.mouse[0] = true; }); addEventListener('mouseup', e => { if (e.button === 0) this.mouse[1] = false; if (e.button === 2) this.mouse[0] = false; }); dom.addEventListener('contextmenu', e => e.preventDefault()); this.canLock = true;
    addEventListener('mousemove', e => { if (this.locked || (!this.canLock && e.buttons)) { const k = .0023; this.yaw -= e.movementX * k; this.pitch = Math.max(-1.5, Math.min(1.5, this.pitch - e.movementY * k)); } }); addEventListener('wheel', e => { this.wheel += Math.sign(e.deltaY); }, { passive: true });
    this.touchSetup(dom);
  }
  lock() { try { const p = this.dom.requestPointerLock?.(); p?.catch?.(() => this.canLock = false); if (!this.dom.requestPointerLock) this.canLock = false; } catch { this.canLock = false; } }
  get locked() { return document.pointerLockElement === this.dom; }
  // two-thumb touch: left half moves, right half looks, tap to act
  touchSetup(dom) { this.tm = null; this.tl = null; this.tv = [0, 0]; dom.addEventListener('touchstart', e => { this.isTouch = true; this.canLock = false; for (const t of e.changedTouches) if (t.clientX < innerWidth * .4 && !this.tm) this.tm = { id: t.identifier, x: t.clientX, y: t.clientY }; else if (!this.tl) this.tl = { id: t.identifier, x: t.clientX, y: t.clientY, t: performance.now(), m: 0 }; e.preventDefault(); }, { passive: false }); dom.addEventListener('touchmove', e => { for (const t of e.changedTouches) { if (t.identifier === this.tm?.id) this.tv = [Math.max(-1, Math.min(1, (t.clientX - this.tm.x) / 50)), Math.max(-1, Math.min(1, (t.clientY - this.tm.y) / 50))]; if (t.identifier === this.tl?.id) { const dx = t.clientX - this.tl.x, dy = t.clientY - this.tl.y; this.yaw -= dx * .006; this.pitch = Math.max(-1.5, Math.min(1.5, this.pitch - dy * .006)); this.tl.x = t.clientX; this.tl.y = t.clientY; this.tl.m += Math.abs(dx) + Math.abs(dy); } } e.preventDefault(); }, { passive: false }); const end = e => { for (const t of e.changedTouches) { if (t.identifier === this.tm?.id) { this.tm = null; this.tv = [0, 0]; } if (t.identifier === this.tl?.id) { if (this.tl.m < 12 && performance.now() - this.tl.t < 350) this.tap = 2; this.tl = null; } } }; dom.addEventListener('touchend', end); dom.addEventListener('touchcancel', end); }
  update(dt, frame, ref) {
    this.prev = this.btn; this.btn = [{}, {}]; this.vr = this.r.xr.isPresenting;
    if (this.vr && frame && ref) {
      const vp = frame.getViewerPose(ref); if (vp) { const t = vp.transform; this.head.copy(t.position); this.headQ.copy(t.orientation); }
      this.tracked = [false, false]; for (const s of frame.session.inputSources) { const i = s.handedness === 'left' ? 0 : s.handedness === 'right' ? 1 : -1; if (i < 0 || !s.gripSpace) continue; const g = frame.getPose(s.gripSpace, ref), r = frame.getPose(s.targetRaySpace, ref); if (g) { this.hands[i].copy(g.transform.position); this.tracked[i] = true; } if (r) this.quats[i].copy(r.transform.orientation); const p = s.gamepad; this.pads[i] = p; if (p) { const b = k => p.buttons[k]?.pressed ?? false; this.btn[i] = { trigger: (p.buttons[0]?.value ?? 0) > .45, tv: p.buttons[0]?.value ?? 0, grip: (p.buttons[1]?.value ?? 0) > .5, gv: p.buttons[1]?.value ?? 0, click: b(3), a: b(4), b: b(5) }; this.stick[i] = [p.axes[2] ?? 0, p.axes[3] ?? 0]; } }
    } else {
      const k = c => this.keys.has(c); this.head.set(0, 0, 0); this.headQ.setFromEuler(new THREE.Euler(this.pitch, 0, 0, 'YXZ')); this.swing = Math.max(0, this.swing - dt * 5); const bob = Math.sin(performance.now() * .0018) * .006, sw = Math.sin(this.swing * Math.PI), wl = this.watchUp ? 1 : 0; this.wk = (this.wk ?? 0) + (wl - (this.wk ?? 0)) * Math.min(1, dt * 9);
      const L = V(-.27, -.22 + bob, -.44).lerp(V(-.02, -.03, -.24), this.wk), R = V(.25 - sw * .22, -.2 - bob + sw * .05, -.44 - sw * .22); const lo = (this.low ?? 0) * .3; L.y -= lo * (1 - this.wk); R.y -= lo; this.hands[0].copy(L).applyQuaternion(this.headQ); this.hands[1].copy(R).applyQuaternion(this.headQ); const qL = new THREE.Quaternion().setFromEuler(new THREE.Euler(.05, -.12, -.25, 'YXZ')).slerp(QW, this.wk); this.quats[0].copy(this.headQ).multiply(qL); this.quats[1].copy(this.headQ).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(.03 - sw * .5, .06 + sw * .5, 0)));
      const tap = this.tap > 0; if (tap) this.tap--; const trig = (this.mouse[1] || k('KeyF') || tap || this.touchScan) && (this.active || tap); this.btn[1] = { trigger: trig, tv: trig ? 1 : 0, grip: false, gv: 0, b: k('KeyR') }; this.btn[0] = { trigger: this.mouse[0] || k('KeyG') || this.touchPower, tv: 0, grip: false, gv: 0, a: k('KeyV') };
    }
  }
  // 1, 2 or 3 pressed this frame, else 0
  slot() { let r = 0; for (const n of [1, 2, 3]) { const d = !this.vr && (this.keys.has('Digit' + n) || this.keys.has('Numpad' + n) || this.touchSlot === n); if (d && !this.sl?.[n]) r = n; (this.sl ??= {})[n] = d; } return r; }
  down(i, b) { return !!this.btn[i][b] && !this.prev[i][b]; }
  up(i, b) { return !this.btn[i][b] && !!this.prev[i][b]; }
  haptic(i, a = .3, ms = 25) { try { this.pads[i]?.hapticActuators?.[0]?.pulse(Math.min(1, a), ms); } catch { /* unsupported */ } }
  walk(rigYaw) { const k = c => this.keys.has(c) ? 1 : 0; let x = k('KeyD') + k('ArrowRight') - k('KeyA') - k('ArrowLeft') + this.tv[0], z = k('KeyS') + k('ArrowDown') - k('KeyW') - k('ArrowUp') + this.tv[1]; const l = Math.hypot(x, z); if (l > 1) { x /= l; z /= l; } const c = Math.cos(rigYaw), s = Math.sin(rigYaw); const run = this.keys.has('ShiftLeft') ? 1.35 : 1; return { x: (x * c + z * s) * run, z: (-x * s + z * c) * run, jump: !!k('Space') || this.touchJump }; }
}
