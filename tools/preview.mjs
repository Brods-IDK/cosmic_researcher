// Builds dist/: a static, solo copy of the game with the big model file split up, for hosts with a per-file size limit.
import { cp, readFile, rm, writeFile } from 'node:fs/promises';
const root = new URL('../', import.meta.url), out = new URL('dist/', root); await rm(out, { recursive: true, force: true }); await cp(new URL('public/', root), out, { recursive: true, filter: f => !f.endsWith('.br') });
const b = await readFile(new URL('assets/models.bin', out)), j = JSON.parse(await readFile(new URL('assets/models.json', out))), N = 3, step = Math.ceil(b.length / N); j.bytes = b.length; j.parts = [];
for (let i = 0; i < N; i++) { const f = `models.${i}.bin`; j.parts.push(f); await writeFile(new URL('assets/' + f, out), b.subarray(i * step, (i + 1) * step)); }
await rm(new URL('assets/models.bin', out)); await writeFile(new URL('assets/models.json', out), JSON.stringify(j)); console.log('dist ready');
