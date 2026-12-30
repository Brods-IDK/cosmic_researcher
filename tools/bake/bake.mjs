// node tools/bake/bake.mjs [id-prefix ...]   bakes models to public/assets. Runs on all cores.
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { writeFileSync, mkdirSync, readFileSync, existsSync } from 'node:fs';
import { cpus } from 'node:os';
import { fileURLToPath } from 'node:url';
import { Model, pack } from './lib.mjs';
const mods = ['fauna', 'cave_fauna', 'flora', 'cave_flora', 'props', 'cave_props', 'gear'];
const load = async () => { const all = {}; for (const f of mods) if (existsSync(new URL(f + '.mjs', import.meta.url))) for (const [k, fn] of Object.entries((await import(`./${f}.mjs`)).default)) all[k] = { fn, kind: f.replace('cave_', '') }; return all; };
const out = fileURLToPath(new URL('../../public/assets/', import.meta.url)), cache = fileURLToPath(new URL('../../node_modules/.bake/', import.meta.url));
if (isMainThread) {
  const all = await load(), pats = process.argv.slice(2), ids = Object.keys(all), todo = ids.filter(i => !pats.length || pats.some(p => i.startsWith(p) || all[i].kind === p) || !existsSync(cache + i + '.json'));
  mkdirSync(cache, { recursive: true }); mkdirSync(out, { recursive: true }); let k = 0, fail = 0;
  await Promise.all(cpus().map(() => new Promise(res => {
    const w = new Worker(fileURLToPath(import.meta.url), { workerData: 1 }); const next = () => k < todo.length ? w.postMessage(todo[k++]) : (w.terminate(), res());
    w.on('message', m => { if (m !== 'ready') { if (m.err) { fail++; console.error(m.id, m.err); } else console.log(m.id, m.info); } next(); });
  })));
  const M = {}, bins = []; let off = 0;
  for (const i of ids) if (existsSync(cache + i + '.json')) { const j = JSON.parse(readFileSync(cache + i + '.json')), b = readFileSync(cache + i + '.bin'), m = j.models[i]; for (const l of m.lods) for (const f of ['p', 'nr', 'c', 'm', 'x', 'si', 'sw']) if (l[f] !== undefined) l[f] += off; M[i] = m; bins.push(b); off += b.length; }
  writeFileSync(out + 'models.json', JSON.stringify({ models: M })); writeFileSync(out + 'models.bin', Buffer.concat(bins));
  console.log(Object.keys(M).length, 'models', (off / 1e6).toFixed(1), 'MB', fail ? fail + ' FAILED' : 'ok'); process.exit(fail ? 1 : 0);
} else {
  const all = await load();
  parentPort.on('message', id => {
    try {
      const t = Date.now(), { fn, kind } = all[id], lods = []; let m0;
      for (const q of [1, .4]) { const m = new Model(id, q); m.kind = kind; if (kind === 'flora' || kind === 'props') m.ground = true; fn(m); if (q === 1) m0 = m; lods.push(m.build()); }
      const { json, bin } = pack([{ id, m: m0, lods }]); writeFileSync(cache + id + '.json', json); writeFileSync(cache + id + '.bin', bin);
      parentPort.postMessage({ id, info: lods.map(l => l.I.length / 3 | 0).join('/') + ' tris ' + (Date.now() - t) + 'ms' });
    } catch (e) { parentPort.postMessage({ id, err: e.stack }); }
  });
  parentPort.postMessage('ready');
}
