// Serves the game and runs the multiplayer rooms.   PORT, HOST, HTTPS=1, ICE_SERVERS (json) can be set in the environment.
import http from 'node:http'; import https from 'node:https'; import { readFile, stat, mkdir, writeFile, rename } from 'node:fs/promises'; import { existsSync, readFileSync } from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib'; import { promisify } from 'node:util'; import { fileURLToPath } from 'node:url'; import { networkInterfaces } from 'node:os'; import { execFileSync } from 'node:child_process'; import { createHash } from 'node:crypto';
import { WebSocketServer } from 'ws';
import { Room } from '../public/shared/room.js';
import { Worlds, cleanPlanet } from '../public/shared/maker.js';

const ROOT = fileURLToPath(new URL('../public/', import.meta.url)), gzip = promisify(zlib.gzip);
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.bin': 'application/octet-stream', '.woff2': 'font/woff2', '.webp': 'image/webp', '.png': 'image/png', '.css': 'text/css', '.svg': 'image/svg+xml' };
const ZIP = new Set(['.html', '.js', '.json', '.bin', '.css', '.svg']);

const cache = new Map(); // path -> { mtime, raw, gz, etag }
async function file(p) {
  const st = await stat(p); if (!st.isFile()) throw Error('not a file'); const c = cache.get(p); if (c && c.mtime === st.mtimeMs) return c;
  const raw = await readFile(p), e = { mtime: st.mtimeMs, raw, etag: `"${createHash('sha1').update(raw).digest('base64url')}"`, gz: null, br: null }; // a content etag survives redeploys, so returning players download nothing
  e.br = await stat(p + '.br').then(b => b.mtimeMs >= st.mtimeMs ? readFile(p + '.br') : null, () => null); cache.set(p, e); return e; // made by tools/compress.mjs
}
export function createGame({ iceServers, times, data } = {}) {
  // planets made by players, shared by all rooms. the id shown to others is a fingerprint of the owner's secret key
  const worlds = new Worlds(k => createHash('sha256').update('planet:' + k).digest('base64url').slice(0, 12)); const store = data && path.join(data, 'planets.json'); if (store && existsSync(store)) try { for (const w of JSON.parse(readFileSync(store, 'utf8'))) { const d = cleanPlanet(w.d); if (d && typeof w.id === 'string') worlds.set(w.id, d, String(w.by ?? '').slice(0, 14), +w.at || 0); } worlds.dirty = false; } catch (e) { console.error('planets', e.message); }
  let saving = false; const keep = async () => { if (!store || !worlds.dirty || saving) return; saving = true; worlds.dirty = false; try { await mkdir(data, { recursive: true }); await writeFile(store + '.new', JSON.stringify([...worlds.map.values()])); await rename(store + '.new', store); } catch (e) { console.error('planets', e.message); } saving = false; }, saver = setInterval(keep, 15000);
  const rooms = new Map(), clients = new Map(); let nid = 1;
  const handler = async (q, r) => {
    try {
      if (q.method !== 'GET' && q.method !== 'HEAD') { r.writeHead(405).end(); return; }
      let u = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (u.endsWith('/')) u += 'index.html';
      if (u === '/health') { r.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify({ ok: true, rooms: rooms.size, players: clients.size })); return; }
      if (u === '/server.json') { r.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' }).end(JSON.stringify({ multiplayer: true, iceServers })); return; }
      const p = path.join(ROOT, u); if (!p.startsWith(ROOT) || u.includes('\0')) { r.writeHead(403).end(); return; }
      const f = await file(p), ext = path.extname(p), ae = q.headers['accept-encoding'] ?? '', enc = f.br && /\bbr\b/.test(ae) ? 'br' : ZIP.has(ext) && /\bgzip\b/.test(ae) ? 'gzip' : null;
      const h = { 'content-type': MIME[ext] ?? 'application/octet-stream', etag: f.etag, 'cache-control': 'no-cache', 'x-content-type-options': 'nosniff', 'x-raw-length': f.raw.length, vary: 'accept-encoding' };
      if (q.headers['if-none-match'] === f.etag) { r.writeHead(304, h).end(); return; } if (enc === 'gzip') f.gz ??= await gzip(f.raw, { level: 6 }); const body = enc === 'br' ? f.br : enc ? f.gz : f.raw; if (enc) h['content-encoding'] = enc; h['content-length'] = body.length; r.writeHead(200, h); r.end(q.method === 'HEAD' ? undefined : body);
    } catch { r.writeHead(404, { 'content-type': 'text/plain' }).end('Not found'); }
  };
  const LET = 'ABCDEFGHJKMNPQRSTUVWXYZ', newCode = () => { let c; do c = Array.from({ length: 4 }, () => LET[Math.floor(Math.random() * LET.length)]).join(''); while (rooms.has(c)); return c; };
  const makeRoom = isPublic => { const code = newCode(), room = new Room({ code, isPublic, times, worlds, send: (id, m) => { const c = clients.get(id); if (c?.ws.readyState === 1 && (m.t !== 'snap' || c.ws.bufferedAmount < 65536)) c.ws.send(JSON.stringify(m)); } }); rooms.set(code, room); return room; };
  const wss = new WebSocketServer({ noServer: true, maxPayload: 32 * 1024, perMessageDeflate: { threshold: 200, serverMaxWindowBits: 13, zlibDeflateOptions: { level: 1, memLevel: 6 }, concurrencyLimit: 4 } });
  wss.on('connection', ws => {
    const id = 'p' + (nid++).toString(36) + Math.floor(Math.random() * 1296).toString(36), c = { ws, room: null, tokens: 160, at: Date.now(), alive: true }; const fail = msg => { ws.send(JSON.stringify({ t: 'error', msg })); ws.close(); }; const hello = setTimeout(() => ws.close(), 8000);
    ws.on('pong', () => c.alive = true); ws.on('error', () => ws.terminate());
    ws.on('message', d => {
      const now = Date.now(); c.tokens = Math.min(240, c.tokens + (now - c.at) * .12); c.at = now; if (--c.tokens < 0) { if (c.tokens < -400) ws.terminate(); return; } // about 120 messages a second
      let m; try { m = JSON.parse(d); } catch { return; } if (!m || typeof m !== 'object') return;
      if (c.room) { try { c.room.onMessage(id, m); } catch (e) { console.error('room', c.room.code, e); } return; }
      if (m.t !== 'hello') return; clearTimeout(hello); let room;
      if (m.code) { room = rooms.get(String(m.code).toUpperCase()); if (!room) return fail('No room with that code'); if (room.full) return fail('That room is full'); }
      else if (m.create) { if (rooms.size > 500) return fail('The server is full'); room = makeRoom(false); }
      else room = [...rooms.values()].filter(r => r.isPublic && !r.full).sort((a, b) => b.players.size - a.players.size)[0] ?? makeRoom(true);
      c.room = room; clients.set(id, c); room.empty = 0; room.join(id, m);
    });
    ws.on('close', () => { clearTimeout(hello); clients.delete(id); c.room?.leave(id); });
    c.beat = setInterval(() => { if (!c.alive) return ws.terminate(); c.alive = false; ws.ping(); }, 15000); ws.on('close', () => clearInterval(c.beat));
  });
  let last = Date.now(); const tick = setInterval(() => { const n = Date.now(), dt = Math.min(.25, (n - last) / 1000); last = n; for (const [code, r] of rooms) { try { r.tick(dt); } catch (e) { console.error('tick', code, e); } if (!r.players.size) { r.empty = (r.empty ?? 0) + dt; if (r.empty > 60) rooms.delete(code); } } }, 50);
  const upgrade = (q, s, h) => { if (new URL(q.url, 'http://x').pathname !== '/ws') return s.destroy(); wss.handleUpgrade(q, s, h, ws => wss.emit('connection', ws, q)); };
  return { handler, upgrade, rooms, clients, worlds, keep, close: () => { clearInterval(tick); clearInterval(saver); for (const w of wss.clients) w.terminate(); wss.close(); } };
}
async function selfSigned() { // a headset on the same Wi-Fi needs https for WebXR
  const d = fileURLToPath(new URL('../.certs/', import.meta.url)), k = d + 'key.pem', c = d + 'cert.pem'; if (!existsSync(k)) { await mkdir(d, { recursive: true }); const ips = Object.values(networkInterfaces()).flat().filter(i => i.family === 'IPv4').map(i => 'IP:' + i.address); execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-keyout', k, '-out', c, '-days', '825', '-subj', '/CN=cosmic-researcher', '-addext', 'subjectAltName=DNS:localhost,' + ips.join(',')], { stdio: 'ignore' }); } return { key: readFileSync(k), cert: readFileSync(c) };
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  let ice; try { ice = process.env.ICE_SERVERS ? JSON.parse(process.env.ICE_SERVERS) : undefined; } catch { console.error('ICE_SERVERS is not valid JSON, ignoring it'); }
  const port = +(process.env.PORT ?? 8080), host = process.env.HOST ?? '0.0.0.0', secure = process.env.HTTPS === '1', game = createGame({ iceServers: ice, data: process.env.DATA_DIR || fileURLToPath(new URL('../.data', import.meta.url)) }), srv = secure ? https.createServer(await selfSigned(), game.handler) : http.createServer(game.handler); srv.on('upgrade', game.upgrade);
  srv.listen(port, host, () => { const s = secure ? 'https' : 'http'; console.log(`Cosmic Researcher is running\n  this computer:  ${s}://localhost:${port}`); for (const i of Object.values(networkInterfaces()).flat()) if (i.family === 'IPv4' && !i.internal) console.log(`  same network:   ${s}://${i.address}:${port}`); if (!secure) console.log('  A headset needs https. Run with HTTPS=1, or use a tunnel (see README).'); });
  for (const s of ['SIGINT', 'SIGTERM']) process.on(s, async () => { await game.keep(); game.close(); srv.close(); process.exit(0); });
}
