import { Room } from '../shared/room.js';
// Same message protocol either way: a real server, or the room simulated in this tab.
export class Net {
  constructor(onMsg) { this.on = onMsg; this.ws = null; this.room = null; this.q = []; }
  get solo() { return !!this.room; }
  startSolo(hello, times) { this.close(); this.id = 'me'; const room = new Room({ code: 'SOLO', times, send: (_, m) => this.q.push(JSON.stringify(m)) }); this.room = room; room.join('me', hello); }
  connect(hello, want) { // want: {code} | {create:true} | {public:true}
    return new Promise((ok, no) => { let ws; const url = (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/ws'; try { ws = new WebSocket(url); } catch (e) { return no(e); } const t = setTimeout(() => { ws.close(); no(Error('No answer from the server')); }, 6000); ws.onopen = () => ws.send(JSON.stringify({ t: 'hello', ...hello, ...want })); ws.onerror = () => { clearTimeout(t); no(Error('No game server here')); };
      ws.onmessage = e => { const m = JSON.parse(e.data); if (m.t === 'error') { clearTimeout(t); ws.onclose = null; ws.close(); return no(Error(m.msg)); } if (m.t === 'welcome') { clearTimeout(t); this.close(); this.ws = ws; this.id = m.id; ws.onmessage = e => this.q.push(e.data); ws.onclose = () => { if (this.ws === ws) { this.ws = null; this.on({ t: 'lost' }); } }; this.on(m); ok(m); } }; });
  }
  close() { const w = this.ws; this.ws = null; if (w) { w.onclose = null; w.close(); } this.room = null; this.q.length = 0; }
  send(m) { if (this.room) this.room.onMessage('me', JSON.parse(JSON.stringify(m))); else if (this.ws?.readyState === 1) this.ws.send(JSON.stringify(m)); }
  update(dt) { this.room?.tick(Math.min(dt, .1)); const q = this.q; this.q = []; for (const s of q) this.on(JSON.parse(s)); }
}
