import * as THREE from 'three';

export const U = { time: { value: 0 }, wind: { value: 1 }, glow: { value: 1.15 }, rim: { value: new THREE.Color(.25, .3, .45) }, under: { value: 0 } }; // under: 1 while you are in a cave
export const quality = { high: true };

// deterministic random for textures
const rnd = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
// tileable fractal value noise, n*n floats in 0..1
export function tileNoise(n, cells, oct, seed = 1) {
  const out = new Float32Array(n * n); let amp = 1, tot = 0;
  for (let o = 0; o < oct; o++) {
    const c = cells << o, r = rnd(seed + o * 77), g = Float32Array.from({ length: c * c }, r);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const fx = x / n * c, fy = y / n * c, X = Math.floor(fx), Y = Math.floor(fy), u = fx - X, v = fy - Y, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), G = (i, j) => g[(j % c) * c + (i % c)];
      out[y * n + x] += amp * ((G(X, Y) * (1 - a) + G(X + 1, Y) * a) * (1 - b) + (G(X, Y + 1) * (1 - a) + G(X + 1, Y + 1) * a) * b);
    }
    tot += amp; amp *= .55;
  }
  for (let i = 0; i < out.length; i++) out[i] /= tot; return out;
}
export function heightToNormal(h, n, k) { // rgb = tangent normal, a = height
  const d = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const dx = (h[y * n + (x + 1) % n] - h[y * n + (x + n - 1) % n]) * k, dy = (h[((y + 1) % n) * n + x] - h[((y + n - 1) % n) * n + x]) * k, l = Math.hypot(dx, dy, 1), i = (y * n + x) * 4;
    d[i] = (-dx / l * .5 + .5) * 255; d[i + 1] = (-dy / l * .5 + .5) * 255; d[i + 2] = (1 / l * .5 + .5) * 255; d[i + 3] = h[y * n + x] * 255;
  }
  return d;
}
function dataTex(d, n) { const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; }
let _detail; export const detailTex = () => _detail ??= dataTex(heightToNormal(tileNoise(256, 8, 5, 3), 256, 9), 256);

// Material for everything that comes out of the baker. Reads the packed vertex attributes.
export function organic(o = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, side: o.side ?? THREE.DoubleSide, transparent: !!o.transparent, opacity: o.opacity ?? 1, envMapIntensity: o.env ?? .9 });
  m.userData.tint = { value: new THREE.Color(1, 1, 1) }; m.userData.fade = { value: 0 };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uUnder: U.under, uTime: U.time, uWind: U.wind, uGlow: U.glow, uRim: U.rim, uDetail: { value: detailTex() }, uTint: m.userData.tint, uFade: m.userData.fade });
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      ${o.baked ? 'attribute vec3 aLit; varying vec3 vLit, vON;' : ''} attribute vec4 aMat; varying vec4 vMat; varying vec3 vOP; uniform float uTime, uWind;`)
      .replace('#include <color_vertex>', `vColor = vec4(color.rgb * color.rgb, color.a); vMat = aMat; vOP = position; ${o.baked ? 'vLit = aLit * aLit; vON = normal;' : ''}
      #ifdef USE_INSTANCING_COLOR
        vColor.rgb *= instanceColor.rgb; vColor.a *= instanceColor.g;
      #endif`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      ${o.sway ? `{ float ph = uTime * 1.3; 
        #ifdef USE_INSTANCING
          ph += instanceMatrix[3].x * .7 + instanceMatrix[3].z * .5;
        #endif
        float k = ${o.sway.toFixed(3)} * uWind * transformed.y * min(transformed.y, 1.5);
        transformed.x += (sin(ph) + .4 * sin(ph * 2.7 + position.y * 3.)) * k; transformed.z += cos(ph * .8) * k * .6; }` : ''}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      ${o.baked ? 'varying vec3 vLit, vON; uniform float uUnder;' : ''} varying vec4 vMat; varying vec3 vOP; uniform sampler2D uDetail; uniform float uGlow, uFade; uniform vec3 uRim, uTint;`)
      .replace('#include <color_fragment>', `${o.baked ? 'vec3 tw = pow(abs(vON), vec3(4.)); tw /= tw.x + tw.y + tw.z; vec4 dt = texture2D(uDetail, vOP.zy * .45) * tw.x + texture2D(uDetail, vOP.xz * .45) * tw.y + texture2D(uDetail, vOP.xy * .45) * tw.z;' : ''} vec4 ${o.baked ? 'dtx' : 'dt'} = texture2D(uDetail, vOP.xz * ${(o.scale ?? 3.1).toFixed(2)} + vOP.y * vec2(${((o.scale ?? 3.1) * .73).toFixed(2)}, ${((o.scale ?? 3.1) * .41).toFixed(2)}));
        diffuseColor.rgb *= vColor.rgb * uTint * (1. + (dt.a - .5) * .7 * vMat.w);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(vMat.x + (dt.a - .5) * .25 * vMat.w, .04, 1.);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vMat.y;')
      .replace('#include <normal_fragment_maps>', `normal = normalize(normal + (dt.xyz - vec3(.5, .5, 1.)) * vMat.w * 1.1);`)
      .replace('#include <emissivemap_fragment>', `vec3 gc = vColor.rgb * uTint; totalEmissiveRadiance += mix(gc, gc * gc, .6) * vColor.a * uGlow; diffuseColor.rgb *= 1. - .55 * vColor.a;
        float rimv = pow(1. - clamp(dot(normal, normalize(vViewPosition)), 0., 1.), 3.); totalEmissiveRadiance += uRim * rimv * ${o.baked ? '.04' : '.4'} * vMat.z;`)
      .replace('#include <aomap_fragment>', `reflectedLight.indirectDiffuse *= vMat.z; reflectedLight.indirectSpecular *= vMat.z * vMat.z; reflectedLight.directDiffuse *= mix(.55, 1., vMat.z);${o.baked ? 'float ud = .4 * uUnder; reflectedLight.directDiffuse *= ud; reflectedLight.directSpecular *= ud; reflectedLight.indirectDiffuse *= ud * .6; reflectedLight.indirectSpecular *= ud * .6; totalEmissiveRadiance += diffuseColor.rgb * vLit * (.75 + (dt.y + dt.x - 1.) * 1.1 * vMat.w) * 1.55;' : ''}`);
    if (o.baked) s.fragmentShader = s.fragmentShader.replace('#include <fog_fragment>', '{ float ff = 1. - exp(-fogDensity * fogDensity * vFogDepth * vFogDepth * mix(6., 1., uUnder)); gl_FragColor.rgb = mix(gl_FragColor.rgb, mix(vec3(.004, .003, .006), fogColor, uUnder), ff); }');
  };
  m.customProgramCacheKey = () => 'org' + (o.sway ?? 0) + '_' + (o.scale ?? 3.1) + (o.baked ? 'b' : '');
  return m;
}
