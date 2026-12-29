// Copies the browser libraries out of node_modules so the game runs with only `ws` installed.
import { copyFileSync, mkdirSync } from 'node:fs';
mkdirSync('public/vendor', { recursive: true });
for (const [a, b] of [
  ['three/build/three.module.min.js', 'three.module.min.js'],
  ['three/build/three.core.min.js', 'three.core.min.js'],
  ['three-mesh-bvh/build/index.module.js', 'three-mesh-bvh.js'],
]) copyFileSync('node_modules/' + a, 'public/vendor/' + b);
console.log('vendored');
