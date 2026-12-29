// Squeezes the game files once at build time (file.br beside each file), so a small server never has to do it while people play.
import { readdir, readFile, stat, writeFile } from 'node:fs/promises'; import path from 'node:path'; import zlib from 'node:zlib'; import { promisify } from 'node:util'; import { fileURLToPath } from 'node:url';
const br = promisify(zlib.brotliCompress), K = zlib.constants, root = fileURLToPath(new URL('../public/', import.meta.url)); let a = 0, b = 0;
await Promise.all((await readdir(root, { recursive: true })).filter(f => /\.(html|js|json|bin|css|svg)$/.test(f)).map(async f => {
  const p = path.join(root, f); if (!(await stat(p)).isFile()) return; const raw = await readFile(p), big = raw.length > 4e6;
  const out = await br(raw, { params: { [K.BROTLI_PARAM_QUALITY]: big ? 9 : 11, [K.BROTLI_PARAM_LGWIN]: 24, [K.BROTLI_PARAM_SIZE_HINT]: raw.length } }); await writeFile(p + '.br', out); a += raw.length; b += out.length;
})); console.log(`compressed ${(a / 1e6).toFixed(1)} MB to ${(b / 1e6).toFixed(1)} MB`);
