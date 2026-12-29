import * as THREE from 'three';
import { tileNoise, heightToNormal, U } from './materials.js';
import { Collider } from './physics.js';
let J, bin; export async function loadStation(base = 'assets/') { const [j, b] = await Promise.all([fetch(base + 'station.json').then(r => r.json()), fetch(base + 'station.bin').then(r => r.arrayBuffer())]); J = j; bin = b; }
export const anchors = id => J[id].anchors;
const N = 512, sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
function tex(d, srgb) { const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; }
// one tile = 2 m. returns albedo+occlusion, normal, roughness
function surface(kind) {
  const h = new Float32Array(N * N), a = new Uint8Array(N * N * 4), n1 = tileNoise(N, 8, 5, 11), n2 = tileNoise(N, 64, 2, 5), line = (d, w) => sm(w, w * .35, d), edge = (v, s) => { const f = ((v % s) + s) % s; return Math.min(f, s - f); };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = x / N, v = y / N, i = y * N + x; let H = 0, al = 1, ro = .5; const sc = n1[i], fi = n2[i];
    if (kind === 'floor') { const l = Math.max(line(edge(u, .5), .006), line(edge(v, .5), .006)); const gu = edge(u + .0, .0625), gv = edge(v, .0625), cu = Math.floor(u / .0625), cv = Math.floor(v / .0625), inn = (Math.floor(u * 2) + Math.floor(v * 2)) % 2 === 0 && edge(u, .5) > .05 && edge(v, .5) > .05; const d = (cu + cv) % 2 ? Math.hypot(gu * .5, gv * 1.6) : Math.hypot(gu * 1.6, gv * .5); const nub = inn ? sm(.035, .02, Math.hypot(((u / .0625) % 1 - .5) * ((cu + cv) % 2 ? .35 : 1), ((v / .0625) % 1 - .5) * ((cu + cv) % 2 ? 1 : .35)) * .16) : 0; H = nub * .5 - l; al = .82 + sc * .22 - l * .55 + nub * .08; ro = .42 + (sc - .5) * .5 + l * .3; }
    else if (kind === 'hull') { const row = Math.floor(v * 4), off = [0, .25, .125, .375][row], l = Math.max(line(edge(v, .25), .004), line(edge(u + off, .5), .004)); const bx = edge(u + off, .5), by = edge(v, .25), bolt = sm(.007, .004, Math.hypot(bx - .02, by - .02)); H = bolt * .7 - l; al = .93 + (sc - .5) * .12 - l * .45 - bolt * .12; ro = .38 + (sc - .5) * .35 + l * .3; }
    else if (kind === 'dark') { const r = edge(v, .0625), l = line(edge(u, .5), .006); H = sm(.004, .016, r) - l; al = .7 + sm(.002, .014, r) * .3 - l * .4 + (sc - .5) * .15; ro = .5 + (fi - .5) * .2; }
    else { const w = (Math.sin(u * N * .7854) * Math.cos(v * N * .7854)) * .5 + .5; H = w * .35 + fi * .4; al = .86 + w * .1 + (sc - .5) * .15; ro = .92; }
    h[i] = H * .5 + .5 + fi * .03; const q = Math.max(0, Math.min(1, al)); a[i * 4] = a[i * 4 + 1] = a[i * 4 + 2] = Math.pow(q, 1 / 2.2) * 255; a[i * 4 + 3] = Math.max(0, Math.min(1, ro)) * 255;
  }
  return { map: tex(a, true), normalMap: tex(heightToNormal(h, N, kind === 'soft' ? 2 : 2.6)) };
}
const mats = {}; export const lightK = { value: 1 };
function mat(kind) {
  if (mats[kind]) return mats[kind]; if (kind === 'glow') { const m = new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(1.7, 1.7, 1.7) }); m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <color_vertex>', 'vColor = vec4(color.rgb * color.rgb, 1.);').replace('varying vec3 vColor', 'varying vec4 vColor'); }; m.vertexAlphas = true; return mats[kind] = m; }
  if (kind === 'glass') return mats[kind] = new THREE.MeshStandardMaterial({ color: '#9ac0ff', transparent: true, opacity: .09, roughness: .05, metalness: .2, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: .9 });
  const s = surface({ trim: 'soft' }[kind] ?? kind), o = { floor: { metalness: .35 }, hull: { metalness: .12 }, dark: { metalness: .4 }, trim: { metalness: .45, roughness: .36 }, soft: { metalness: 0, roughness: .95 } }[kind], m = new THREE.MeshStandardMaterial({ vertexColors: true, map: kind === 'trim' ? null : s.map, normalMap: kind === 'trim' ? null : s.normalMap, roughness: 1, ...o, envMapIntensity: 1 });
  m.onBeforeCompile = q => { q.uniforms.uLK = lightK; q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aL; varying vec3 vL;').replace('#include <color_vertex>', 'vColor = color; vColor.rgb *= vColor.rgb; vL = aL.rgb * aL.rgb * 4.;');
    q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vL; uniform float uLK;').replace('#include <roughnessmap_fragment>', kind === 'trim' ? 'float roughnessFactor = roughness;' : 'float roughnessFactor = clamp(texture2D(map, vMapUv).a * roughness, .05, 1.);').replace('#include <map_fragment>', '#ifdef USE_MAP\n diffuseColor.rgb *= texture2D(map, vMapUv).rgb;\n#endif').replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\n iblIrradiance = vec3(0.); irradiance = vL * PI * uLK; radiance *= clamp(dot(vL, vec3(.33)) * 1.3 + .05, 0., 1.4);').replace('#include <aomap_fragment>', 'reflectedLight.directDiffuse *= .0; reflectedLight.directSpecular *= .0;'); };
  m.vertexAlphas = true; m.customProgramCacheKey = () => 'st' + (kind === 'trim'); return mats[kind] = m;
}
export function buildStation(id) {
  const g = new THREE.Group(); for (const [k, m] of Object.entries(J[id].mats)) { const b = new THREE.BufferGeometry(), at = (n, T, o, c, s) => b.setAttribute(n, new THREE.BufferAttribute(new T(bin, o, m.n * s), s, c)); at('position', Float32Array, m.p, false, 3); at('normal', Int8Array, m.nr, true, 4); at('color', Uint8Array, m.c, true, 4); at('aL', Uint8Array, m.l, true, 4); at('uv', Float32Array, m.u, false, 2); b.setIndex(new THREE.BufferAttribute(m.w === 2 ? new Uint16Array(bin, m.x, m.i) : new Uint32Array(bin, m.x, m.i), 1)); const o = new THREE.Mesh(b, mat(k)); o.matrixAutoUpdate = false; if (k === 'glass') o.renderOrder = 3; g.add(o); } return g;
}
let colG = {}; export function stationCollider(id, m) { colG[id] ??= (() => { const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.BufferAttribute(new Float32Array(bin, J[id].col.p, J[id].col.n * 3), 3)); return new Collider(b); })(); return m ? colG[id].share(m) : colG[id]; }
