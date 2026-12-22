// 첫 화면의 3D 수련실. 연못가 한옥에서 다섯 사람이 고른 수업의 동작을 천천히 이어 간다.
// 고친 뒤에는 src 폴더에서 npm install, npm run build 를 실행한다. 결과는 www/scene.js 이다.
import { Color, Fog, HemisphereLight, DirectionalLight, PointLight, Mesh, PlaneGeometry, SphereGeometry, BufferGeometry, Float32BufferAttribute, CylinderGeometry, ConeGeometry, RingGeometry, CircleGeometry, TorusGeometry, ShaderMaterial, MeshBasicMaterial, MeshStandardMaterial, InstancedMesh, Object3D, DoubleSide, ShapeGeometry, Shape } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { kit, V } from './kit.src.js';

// 때마다 바뀌는 빛. sky 는 위, 가운데, 아래 색
const HOURS = {
  dawn: { sky: [0x9fc0d8, 0xf6cfc4, 0xfbe6d6], fog: 0xf1d9d2, near: 26, far: 112, sun: 0xffc4a0, power: 2.5, at: [13, 8, 6], hemi: 1.45, ground: 0x9c8b80, mist: 1, lamp: 0.75, water: 0xa9c0c6, disc: [-41, 8.5, 0xffd9b8, 0.95], exposure: 1.08 },
  noon: { sky: [0x6fb3df, 0xb9dcee, 0xe9f4f4], fog: 0xdcecef, near: 40, far: 170, sun: 0xfff3dc, power: 3.3, at: [7, 15, 8], hemi: 1.7, ground: 0xa8a48c, mist: 0.28, lamp: 0.45, water: 0x7fb4c2, disc: [-41, 14, 0xffffff, 0], exposure: 1.06 },
  dusk: { sky: [0x8f88b8, 0xf0a893, 0xf8d3b0], fog: 0xe2b4a8, near: 28, far: 120, sun: 0xff9d6b, power: 2.3, at: [-12, 5.5, 9], hemi: 1.2, ground: 0x8a7480, mist: 0.55, lamp: 1.5, water: 0xc09aa8, disc: [-41, 5.2, 0xff9a6a, 1], exposure: 1.06 },
};
const X90 = Math.PI / 2;
// 동작. 엉덩이(p), 목 아래(n), 손(h), 발(f)의 자리를 적는다. l 만 적으면 오른쪽은 거울처럼 따라간다.
const LOTUS = { p: [0, 0.13, 0], n: [0, 0.63, 0.01], fl: [-0.13, 0.07, 0.3], fr: [0.13, 0.09, 0.22], kl: [1, 0.05, 0.6], kr: [-1, 0.05, 0.6], tl: [-1, 0, 0.35], tr: [1, 0, 0.35] };
const POSES = {
  sit: { ...LOTUS, hl: [0.36, 0.22, 0.3], el: [0.7, -0.2, -0.6] },
  sitUp: { ...LOTUS, hl: [0.05, 1.1, 0.03], el: [1, 0, 0] },
  sitSide: { ...LOTUS, n: [0.17, 0.59, 0.01], b: [-0.03, 0, 0], h: [0.35, 0.9, 0], hl: [0.5, 0.06, 0.02], hr: [0.44, 0.98, 0.03], el: [0.4, 0.2, -1], er: [-0.8, 0.8, 0] },
  sitFold: { p: [0, 0.12, -0.25], n: [0, 0.36, 0.17], b: [0, 0.05, 0], h: [0, 0.1, 1], look: [0, -1, 0.1], fl: [0.09, 0.08, 0.58], kl: [0.05, 1, 0], tl: [0, 1, 0.1], hl: [0.09, 0.16, 0.6], el: [1, -0.4, 0] },
  child: { p: [0, 0.27, -0.32], n: [0, 0.23, 0.16], b: [0, 0.09, 0], h: [0, -0.18, 1], look: [0, -1, -0.2], fl: [0.1, 0.05, -0.36], kl: [0.3, 0.1, 1], tl: [0, -0.1, -1], hl: [0.17, 0.04, 0.66], el: [1, 0.1, 0] },
  cat: { p: [0, 0.5, -0.24], n: [0, 0.53, 0.22], b: [0, 0.12, 0], h: [0, -0.75, 0.7], look: [0, -0.7, -0.7], fl: [0.1, 0.05, -0.62], kl: [0, -1, 0.6], tl: [0, -0.1, -1], hl: [0.17, 0.04, 0.24], el: [0.5, 0, -1] },
  cow: { p: [0, 0.52, -0.24], n: [0, 0.55, 0.22], b: [0, -0.06, 0], h: [0, 0.75, 0.6], look: [0, 0.3, 1], fl: [0.1, 0.05, -0.62], kl: [0, -1, 0.6], tl: [0, -0.1, -1], hl: [0.17, 0.04, 0.24], el: [0.5, 0, -1] },
  cobra: { p: [0, 0.13, -0.18], n: [0, 0.42, 0.2], b: [0, -0.05, 0.02], h: [0, 1, 0.15], look: [0, 0.15, 1], fl: [0.09, 0.05, -0.98], kl: [0, -1, 0], tl: [0, 0, -1], hl: [0.22, 0.04, 0.34], el: [0.4, 0.3, -1] },
  lie: { p: [0, 0.12, 0.05], n: [0, 0.1, -0.44], f: [0, 1, 0], h: [0, 0.02, -1], look: [0, 1, -0.05], fl: [0.17, 0.07, 0.88], kl: [0, 1, 0], tl: [0.4, 1, 0.1], hl: [0.4, 0.05, -0.02], el: [1, 0, 0] },
  bridge: { p: [0, 0.36, 0.06], n: [0, 0.12, -0.34], f: [0, 1, 0.6], c: [0, 1, 0.5], h: [0, -0.05, -1], look: [0, 1, 0.1], fl: [0.11, 0.09, 0.36], kl: [0, 1, 0.5], tl: [0, 0, 1], hl: [0.2, 0.05, 0.12], el: [1, 0, 0] },
  mount: { hl: [0.34, 0.98, 0.08] },
  reach: { hl: [0.06, 2.02, 0.03], n: [0, 1.44, -0.02], el: [1, 0, 0.1], h: [0, 1, -0.02], look: [0, 0.35, 1] },
  warrior: { p: [0.06, 0.62, 0], n: [0.06, 1.12, 0], fl: [0.52, 0.09, 0], fr: [-0.68, 0.07, 0], kl: [1, 0.3, 0.12], kr: [0, 0.2, 1], tl: [1, 0, 0], tr: [-0.3, 0, 1], hl: [0.75, 1.1, 0], hr: [-0.62, 1.1, 0], el: [0, 0, -1], er: [0, 0, -1], look: [1, 0, 0.05] },
  dog: { p: [0, 0.78, -0.02], n: [0, 0.42, 0.33], h: [0, -0.8, 0.45], look: [0, -0.5, -1], fl: [0.12, 0.09, -0.44], kl: [0, 0.2, 1], tl: [0, -0.15, 1], hl: [0.18, 0.04, 0.66], el: [1, 0.2, 0] },
  tree: { p: [0.03, 0.94, 0], n: [0.03, 1.44, 0], fl: [0.08, 0.09, 0], fr: [0.03, 0.6, 0.04], kr: [-1, 0.1, 0.25], tr: [0.1, -1, 0.1], hl: [0.09, 1.95, 0.02], hr: [-0.03, 1.95, 0.02], el: [1, 0, 0], er: [-1, 0, 0] },
};
const FLOW = { loose: ['sitUp', 'sitSide', 'child', 'sit'], back: ['cat', 'cow', 'child', 'bridge'], rest: ['sit', 'sitFold', 'lie', 'child'], move: ['reach', 'warrior', 'dog', 'tree'] };

export function start(canvas, { still = false, onLost, onBreath } = {}) {
  const K = kit(canvas, { still, onLost }), { renderer, scene, mat, add, box, soft, cyl, ball, group, tube, rod, paint, halo, puff, shine, flat, rnd, many, person } = K;
  const WOOD = mat(0x8a5c3c, 0.8), DARK = mat(0x5b3a28, 0.85), PALE = mat(0xc89a6a, 0.6), STONE = mat(0xb2aca2, 0.95), ROCK = mat(0x8d8b86, 0.95), TILE = mat(0x4d5359, 0.8), WHITE = mat(0xf4ede2, 0.95);
  scene.fog = new Fog(0xf1d9d2, 24, 78);
  const uni = { a: { value: new Color() }, b: { value: new Color() }, c: { value: new Color() } };
  const sky = new Mesh(new SphereGeometry(140, 24, 16), new ShaderMaterial({ uniforms: uni, side: 1, depthWrite: false, fog: false, vertexShader: 'varying float y;void main(){y=normalize(position).y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 a,b,c;varying float y;void main(){vec3 k=mix(c,b,smoothstep(-.01,.09,y));k=mix(k,a,smoothstep(.07,.34,y));gl_FragColor=vec4(k,1.);\n#include <colorspace_fragment>\n}' })); sky.userData.live = true; scene.add(sky);
  const hemi = new HemisphereLight(0xe6eef6, 0x9c8b80, 1.4), sun = new DirectionalLight(0xffc4a0, 2.5); scene.add(hemi, sun); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 4; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03; Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 10, bottom: -9, far: 45 });
  const disc = puff(-41, 7, -66, 15, 0xffe0c0), core = new Mesh(new CircleGeometry(2.1, 40), new MeshBasicMaterial({ color: 0xfff0dc, transparent: true, fog: false })); core.position.set(-41, 7, -65); scene.add(core);

  /* 산: 겹겹이 멀어질수록 옅다 */
  const ridge = (z, base, high, color, bumps, shift) => { const s = new Shape(); s.moveTo(-170, -6); for (let i = 0; i <= 200; i++) { const x = -170 + i * 1.7, t = x * bumps + shift; s.lineTo(x, base + high * (0.5 + 0.32 * Math.sin(t) + 0.2 * Math.sin(t * 2.3 + 1) + 0.07 * Math.sin(t * 6.1))); } s.lineTo(170, -6); const m = add(new ShapeGeometry(s), mat(color, 1), 0, 0, z, scene, false); m.receiveShadow = false; return m; };
  ridge(-58, 1, 10, 0x8fa9b2, 0.09, 1.1); ridge(-46, 0.4, 7.4, 0x6f938f, 0.12, 3.6); ridge(-34, -0.2, 5, 0x537d6c, 0.17, 0.4);

  /* 마당, 연못 */
  const pond = (k, dx = 0) => { const s = new Shape(); for (let i = 0; i <= 60; i++) { const t = i / 60 * Math.PI * 2, r = k * (1 + 0.09 * Math.sin(t * 3 + 1) + 0.05 * Math.sin(t * 5)); s[i ? 'lineTo' : 'moveTo'](dx + Math.cos(t) * 6.6 * r, Math.sin(t) * 2.7 * r); } return s; };
  add(new PlaneGeometry(160, 120), mat(0x8fa468, 1), 0, -0.02, -10, scene, false).rotation.x = -X90;
  add(new ShapeGeometry(pond(1.09)), mat(0xa49b84, 1), 0.2, 0, 6.6, scene, false).rotation.x = -X90;
  const water = new MeshStandardMaterial({ color: 0xa9c0c6, roughness: 0.2, metalness: 0.15, transparent: true, opacity: 0.94, map: paint(512, 256, (g, w, h) => { const r = g.createLinearGradient(0, 0, 0, h); r.addColorStop(0, '#8a7c74'); r.addColorStop(0.3, '#c4bab4'); r.addColorStop(0.6, '#f4f2f0'); r.addColorStop(1, '#ffffff'); g.fillStyle = r; g.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(255,255,255,${0.05 + rnd() * 0.16})`; g.beginPath(); g.ellipse(rnd() * w, rnd() * h, 14 + rnd() * 60, 0.8 + rnd() * 1.4, 0, 0, 7); g.fill(); } }) }), poolG = new ShapeGeometry(pond(1)), pool = add(poolG, water, 0.2, 0.03, 6.6, scene, false); pool.rotation.x = -X90; for (let i = 0, u = poolG.attributes.uv; i < u.count; i++) u.setXY(i, u.getX(i) / 15 + 0.5, u.getY(i) / 6.4 + 0.5);
  const edge = []; for (let i = 0; i < 74; i++) { const t = i / 74 * Math.PI * 2, r = 1.045 * (1 + 0.09 * Math.sin(t * 3 + 1) + 0.05 * Math.sin(t * 5)); edge.push({ p: [0.2 + Math.cos(t) * 6.6 * r, 0.06, 6.6 - Math.sin(t) * 2.7 * r], r: [rnd(), rnd() * 6, rnd()], s: [0.24 + rnd() * 0.2, 0.14 + rnd() * 0.14, 0.2 + rnd() * 0.16], c: [0xa39e95, 0x8c8a84, 0xb7b0a3][i % 3] }); } many(new SphereGeometry(1, 9, 7), mat(0xffffff, 0.95), edge);
  // 디딤돌
  [[2.7, 3.5], [3.3, 4.6], [2.9, 5.7], [3.7, 6.7], [3.3, 7.8], [4.1, 8.9], [3.9, 10.1]].forEach(([x, z], i) => { const s = cyl(0.42, 0.46, 0.18, STONE, x, 0.06, z, scene, 9); s.scale.set(1.15, 1, 0.82); s.rotation.y = i * 1.7; });
  // 연잎, 연꽃
  const pads = []; for (let i = 0; i < 26; i++) { const a = rnd() * 6.28, left = i % 2 ? [-3.4, 7] : [5.4, 5.9], r = rnd() * 1.05; pads.push({ p: [left[0] + Math.cos(a) * r * 1.5, 0.05 + i * 0.0006, left[1] + Math.sin(a) * r * 0.8], r: [-X90, 0, a], s: 0.17 + rnd() * 0.17, c: [0x5f9159, 0x4b7f52, 0x7aa565][i % 3] }); } many(new CircleGeometry(1, 20, 0.25, 5.8), mat(0xffffff, 0.8, { side: DoubleSide }), pads, scene, false);
  const lotus = (x, z, s) => { const g = group(x, 0.08, z); g.scale.setScalar(s); for (let r = 0; r < 2; r++) for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28 + r * 0.4, m = ball(0.1, r ? 0xf7b8c4 : 0xfde3e6, Math.cos(a) * (0.13 - r * 0.05), 0.08 + r * 0.05, Math.sin(a) * (0.13 - r * 0.05), g, 8); m.scale.set(0.5, 1.25, 0.28); m.rotation.set(0, -a + X90, 0); m.rotateX(0.7 - r * 0.45); } ball(0.045, 0xf3c95b, 0, 0.09, 0, g, 8); }; lotus(-3.2, 6.9, 1.2); lotus(-4.3, 7.5, 0.9); lotus(5.2, 5.8, 1.1);
  // 물고기와 오리
  const fish = Array.from({ length: 6 }, (_, i) => { const g = group(); g.userData.live = true; const c = [0xf0703a, 0xfbf3e6, 0xe2452b][i % 3], b = ball(0.1, c, 0, 0, 0, g, 10, false); b.scale.set(0.6, 0.35, 1.9); const t = add(new ConeGeometry(0.07, 0.16, 6), c, 0, 0, -0.24, g, false); t.rotation.x = X90; t.scale.x = 1.4; g.userData.k = [1.2 + rnd() * 1.3, 0.5 + rnd() * 0.5, rnd() * 6, 0.16 + rnd() * 0.1]; return g; });
  const duck = (s, c) => { const g = group(); g.userData.live = true; g.scale.setScalar(s); ball(0.2, c, 0, 0.12, 0, g, 14).scale.set(0.8, 0.62, 1.25); const n = ball(0.1, c, 0, 0.32, 0.2, g, 12); n.scale.set(0.9, 0.95, 1); cyl(0.055, 0.07, 0.16, c, 0, 0.22, 0.17, g, 10); const b = add(new ConeGeometry(0.04, 0.12, 8), 0xf0a03c, 0, 0.31, 0.33, g); b.rotation.x = X90; b.scale.z = 0.5; for (const e of [-1, 1]) ball(0.012, 0x221a18, e * 0.062, 0.345, 0.265, g, 6); return g; }; const ducks = [duck(1, 0xffffff), duck(0.5, 0xf6d66e), duck(0.5, 0xf6d66e)];
  const rings = Array.from({ length: 3 }, () => { const m = new Mesh(new RingGeometry(0.94, 1, 64), new MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false })); m.rotation.x = -X90; m.position.set(-0.6, 0.06, 6.7); scene.add(m); return m; });

  /* 한옥 */
  const FL = 0.72, W = 4.1, back = -3.1, front = 1.9, EH = 3.05, house = group(0, FL, 0);
  soft(9.8, 0.3, 6.6, 0xb7b0a4, 0, -0.6, -0.6, house, 0.05); for (let i = 0; i < 13; i++) for (const z of [2.72]) soft(0.72, 0.2, 0.12, i % 2 ? 0xa8a196 : 0xc1bab0, -4.5 + i * 0.75, -0.58, z, house, 0.03);
  soft(8.5, 0.12, 5.2, WOOD, 0, -0.06, -0.6, house, 0.02);
  for (let i = 0; i < 30; i++) box(0.268, 0.016, 5.1, [0xc79867, 0xbd8d5c, 0xcfa274][i % 3], -4.06 + i * 0.28, 0.006, -0.6, house, false);
  soft(8.7, 0.2, 0.14, DARK, 0, -0.1, front + 0.12, house); soft(0.14, 0.2, 5.2, DARK, W + 0.2, -0.1, -0.6, house);
  for (const x of [-W, -W / 3, W / 3, W]) { for (const z of [front, back]) { if (z === front && Math.abs(x) < W) continue;   // 사람이 가리지 않게 앞쪽은 가운데 기둥을 뺀 통칸으로 한다
    cyl(0.115, 0.125, EH, WOOD, x, EH / 2, z, house, 18); soft(0.44, 0.22, 0.44, STONE, x, -0.44, z, house, 0.05); cyl(0.1, 0.12, 0.3, WOOD, x, -0.2, z, house); } } cyl(0.115, 0.125, EH, WOOD, W, EH / 2, -0.6, house, 18); cyl(0.115, 0.125, EH, WOOD, -W, EH / 2, -0.6, house, 18);
  for (const z of [front, back]) { soft(8.6, 0.24, 0.17, WOOD, 0, EH - 0.12, z, house); soft(8.6, 0.12, 0.13, DARK, 0, EH - 0.42, z, house); } for (const x of [-W, -W / 3, W / 3, W]) soft(0.17, 0.26, 5.2, WOOD, x, EH - 0.1, -0.6, house);
  // 뒤쪽 창호문. 가운데 한 칸은 열려서 뒷마당 대숲이 보인다
  const paper = shine(0xfff3dc); paper.emissive.set(0xffdca8); const lattice = (w, h, parent) => { box(w, h, 0.02, paper, 0, h / 2, 0, parent, false); for (const s of [-1, 1]) box(0.06, h, 0.06, WOOD, s * w / 2, h / 2, 0, parent); for (const y of [0.03, h * 0.28, h - 0.03]) box(w, 0.06, 0.06, WOOD, 0, y, 0, parent); for (let i = 1; i < 6; i++) box(0.018, h, 0.035, WOOD, -w / 2 + i * w / 6, h / 2, 0.012, parent, false); for (let i = 0; i < 7; i++) box(w, 0.018, 0.035, WOOD, 0, h * 0.36 + i * h * 0.088, 0.012, parent, false); };
  for (const s of [-1, 1]) for (const d of [-1, 1]) lattice(1.24, 2.5, group(s * W * 0.667 + d * 0.63, 0, back + 0.05, 0, house)); for (const s of [-1, 1]) lattice(1.24, 2.5, group(s * 1.3 - s * 0.05, 0, back + 0.6, -s * 1.35, house)); soft(8.3, 0.42, 0.08, WHITE, 0, EH - 0.68 + 0.02, back, house, 0.01);
  // 왼쪽 벽
  box(0.08, 2.5, 2.35, WHITE, -W, 1.35, -1.85, house); box(0.1, 0.12, 2.4, DARK, -W, 0.9, -1.85, house);
  // 족자, 선반, 항아리, 방석, 매트 통
  add(new PlaneGeometry(0.86, 1.5), new MeshStandardMaterial({ roughness: 1, map: paint(344, 600, (g, w, h) => { g.fillStyle = '#fbf6ea'; g.fillRect(0, 0, w, h); g.fillStyle = '#8b3a4e'; g.fillRect(0, 0, w, 30); g.fillRect(0, h - 30, w, 30); g.strokeStyle = '#2f2629'; g.lineCap = 'round'; g.lineWidth = 34; g.beginPath(); g.arc(w / 2, 270, 92, -1.2, 4.6); g.stroke(); g.fillStyle = '#2f2629'; g.textAlign = 'center'; g.font = '400 74px "Gowun Dodum",sans-serif'; g.fillText('숨', w / 2, 480); g.fillStyle = '#b5344a'; g.fillRect(w / 2 + 80, 500, 34, 34); }) }), -W + 0.06, 1.75, -1.8, house, false).rotation.y = X90;
  soft(0.42, 0.42, 1.7, DARK, -W + 0.32, 0.22, -1.85, house); cyl(0.13, 0.09, 0.3, 0xe9e4da, -W + 0.32, 0.58, -2.3, house, 18); ball(0.13, 0xe9e4da, -W + 0.32, 0.63, -1.5, house, 18).scale.y = 0.9;
  for (let i = 0; i < 5; i++) { const s = [[0.02, 0.5, 0.05], [-0.05, 0.42, 0.06], [0.05, 0.36, -0.03]][i % 3]; rod([-W + 0.32, 0.7, -2.3], [-W + 0.32 + s[2] + (i - 2) * 0.05, 0.72 + s[1], -2.3 + (i - 2) * 0.11], 0.007, DARK, house, false); ball(0.03, 0xf2a9b5, -W + 0.32 + s[2] + (i - 2) * 0.05, 0.72 + s[1], -2.3 + (i - 2) * 0.11, house, 8); }
  for (let i = 0; i < 4; i++) { const m = cyl(0.075, 0.075, 0.62, [0xd58b93, 0x8fa9b2, 0xb7a3c7, 0x9db38a][i], 3.55 + (i % 2) * 0.16, 0.31, -2.72 + Math.floor(i / 2) * 0.17, house, 14); m.rotation.z = 0.05; }
  for (let i = 0; i < 4; i++) { const c = cyl(0.3, 0.3, 0.09, [0xf0d5cc, 0xd9e2dc][i % 2], 2.85, 0.05 + i * 0.095, -2.65, house, 24); c.scale.set(1, 1, 0.95); }
  // 매단 등
  const lampM = shine(0xfff0d2); const lamps = [[-2.6, -1.3], [0, -1.5], [2.6, -1.3]].map(([x, z]) => { box(0.012, 0.55, 0.012, DARK, x, EH - 0.45, z, house, false); const b = ball(0.25, lampM, x, EH - 0.92, z, house, 22, false); b.scale.y = 0.86; for (const s of [-1, 1]) cyl(0.09, 0.09, 0.03, DARK, x, EH - 0.92 + s * 0.215, z, house, 16, false); return halo(x, EH - 0.92, z, 1.7, 0xffb877, house); });
  const room = new PointLight(0xffc48a, 0, 9, 1.4); room.position.set(0, FL + 1.9, -0.9); scene.add(room);
  // 처마: 양끝이 살짝 들린 기와지붕
  const RW = 5.35, RD = 3.95, RY = EH + 0.12, top = 2.05, cz = -0.6, at = (x, t, s) => { const u = Math.abs(x) / RW, lift = 0.5 * u * u * u; return [x, RY + top * (1 - t) - 0.55 * Math.sin(t * Math.PI) * 0.62 + lift * (0.35 + 0.65 * t), cz + s * t * RD * (1 + 0.05 * u * u)]; };
  for (const s of [1, -1]) {
    const pos = [], idx = [], nx = 24, nt = 10; for (let i = 0; i <= nx; i++) for (let j = 0; j <= nt; j++) pos.push(...at(-RW + 2 * RW * i / nx, j / nt, s)); for (let i = 0; i < nx; i++) for (let j = 0; j < nt; j++) { const a = i * (nt + 1) + j, b = a + nt + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
    const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.setIndex(idx); g.computeVertexNormals(); add(g, mat(0x3f454b, 0.9, { side: DoubleSide }), 0, 0.02, 0, house); add(g.clone(), mat(0x9a7350, 0.9, { side: DoubleSide }), 0, -0.1, 0, house, false);
    for (let i = 0; i <= 36; i++) { const x = -RW + 0.05 + i * (2 * RW - 0.1) / 36, pts = [0, 0.2, 0.4, 0.6, 0.8, 1].map((t) => { const p = at(x, t, s); p[1] += 0.05; return p; }); tube(pts, 0.062, TILE, house, 12); const e = at(x, 1, s); const c = cyl(0.075, 0.075, 0.05, 0x6a7076, e[0], e[1] + 0.05, e[2] + s * 0.02, house, 14, false); c.rotation.x = X90; }
    for (let i = 0; i <= 26; i++) { const x = -RW + 0.2 + i * (2 * RW - 0.4) / 26, a = at(x, 0.98, s), b = at(x, 0.5, s); a[1] -= 0.17; b[1] -= 0.15; rod(b, a, 0.058, mat(0xb98a5e, 0.8), house, false); }
  }
  { const pts = [-1, -0.8, -0.4, 0, 0.4, 0.8, 1].map((u) => { const p = at(u * RW, 0, 1); p[1] += 0.17 + Math.pow(Math.abs(u), 3) * 0.12; return p; }); tube(pts, 0.17, TILE, house, 30); tube(pts.map((p) => [p[0], p[1] + 0.17, p[2]]), 0.1, 0x3f454b, house, 30); for (const u of [-1, 1]) { const p = at(u * RW, 0, 1); soft(0.16, 0.6, 0.34, TILE, p[0], p[1] + 0.42, p[2], house, 0.05); const s = new Shape(); s.moveTo(-RD * 0.72, 0).lineTo(RD * 0.72, 0).lineTo(0, 1.55).closePath(); add(new ShapeGeometry(s), mat(0xe8dcc8, 1, { side: DoubleSide }), u * (W + 0.25), RY + 0.15, cz, house).rotation.y = X90; } }
  // 풍경: 처마 끝에 달린 종
  const chime = group(RW - 0.45, RY + 0.18, cz + RD * 0.93, 0, house); chime.userData.live = true; box(0.01, 0.3, 0.01, DARK, 0, -0.15, 0, chime, false); const bell = cyl(0.05, 0.1, 0.17, mat(0x7d8f7c, 0.4, { metalness: 0.6 }), 0, -0.38, 0, chime, 14); bell.castShadow = false; box(0.01, 0.18, 0.01, DARK, 0, -0.54, 0, chime, false); const plate = ball(0.1, mat(0x9aa88a, 0.4, { metalness: 0.5 }), 0, -0.68, 0, chime, 10, false); plate.scale.set(1.5, 0.55, 0.1);
  // 댓돌과 벗어 놓은 신발
  soft(1.7, 0.22, 0.62, STONE, 0, -0.52, front + 0.86, house, 0.05); soft(2.3, 0.18, 0.5, STONE, 0, -0.68, front + 1.38, house, 0.05); for (let i = 0; i < 5; i++) for (const d of [-0.05, 0.05]) { const s = ball(0.055, [0xffffff, 0xd58b93, 0x4a4a52, 0xe9d9b8, 0x7f97a8][i], -0.6 + i * 0.3 + d, -0.37, front + 0.86, house, 10); s.scale.set(0.8, 0.7, 2); }
  // 굴뚝 대신 놓은 석등과 물확
  const tower = group(-4.9, 0, 4.1); cyl(0.36, 0.42, 0.2, STONE, 0, 0.1, 0, tower, 8); cyl(0.12, 0.15, 0.8, STONE, 0, 0.58, 0, tower, 8); cyl(0.32, 0.22, 0.16, STONE, 0, 1.03, 0, tower, 8); const fire = shine(0xffe0ac); cyl(0.17, 0.17, 0.36, fire, 0, 1.28, 0, tower, 8, false); for (let i = 0; i < 4; i++) box(0.07, 0.38, 0.07, STONE, Math.cos(i * X90 + 0.78) * 0.2, 1.28, Math.sin(i * X90 + 0.78) * 0.2, tower); const cap = cyl(0.14, 0.46, 0.24, STONE, 0, 1.57, 0, tower, 8); cap.rotation.y = 0.39; ball(0.09, STONE, 0, 1.74, 0, tower, 10); const fireHalo = halo(0, 1.28, 0, 1.6, 0xffae66, tower);

  /* 매화나무 */
  const TREE = [[6.1, 0, 3.1], [6.3, 1.2, 3], [5.95, 2.4, 2.9], [6.3, 3.6, 2.6]], bark = mat(0x4d3a36, 1); tube(TREE, 0.17, bark, scene, 20); const twigs = [[[5.95, 2.3, 2.9], [5, 3.3, 3.4], [3.9, 3.6, 3.9], [3, 3.35, 4.2]], [[6.2, 3.2, 2.7], [5.4, 4.5, 2.7], [4.3, 5.2, 3.1], [3.5, 5.2, 3.6]], [[6.3, 3.5, 2.6], [7.1, 4.7, 2.3], [7.6, 5.7, 2.5]], [[6.1, 1.9, 2.9], [7.2, 2.8, 3.5], [8.1, 3.1, 3.7]], [[6.25, 3.4, 2.6], [6.2, 4.9, 3.1], [5.7, 5.9, 3.4]], [[5, 3.3, 3.4], [4.7, 4.1, 4], [4.1, 4.5, 4.4]], [[7.1, 4.7, 2.3], [8, 5, 2.9], [8.7, 4.9, 3]]];
  twigs.forEach((t, i) => tube(t, i < 4 ? 0.075 : 0.05, bark, scene, 14)); const bloom = []; twigs.forEach((t) => { for (let i = 0; i < 120; i++) { const k = 0.15 + rnd() * 0.85, f = k * (t.length - 1), j = Math.min(t.length - 2, Math.floor(f)), u = f - j, sp = 0.32; bloom.push({ p: [0, 1, 2].map((a) => t[j][a] + (t[j + 1][a] - t[j][a]) * u + (rnd() - 0.5) * sp * 1.6), r: [rnd() * 3, rnd() * 3, 0], s: 0.07 + rnd() * 0.07, c: [0xffffff, 0xfbd3da, 0xf59fb2, 0xfdeaec][Math.floor(rnd() * 4)] }); } }); many(mergeGeometries(Array.from({ length: 5 }, (_, i) => new CircleGeometry(0.56, 7).translate(0, 0.52, 0).rotateX(0.35).rotateZ(i * 1.2566))), mat(0xffffff, 0.9, { side: DoubleSide }), bloom);

  /* 대숲, 소나무, 이끼 */
  const canes = [], leaves = []; for (let i = 0; i < 46; i++) { const x = -5 + rnd() * 10, z = -6 - rnd() * 3.4, h = 4.4 + rnd() * 2.2; canes.push({ p: [x, h / 2, z], r: [(rnd() - 0.5) * 0.08, 0, (rnd() - 0.5) * 0.08], s: [1, h, 1], c: [0x7ea05c, 0x93ad66, 0x688f55][i % 3] }); for (let j = 0; j < 7; j++) leaves.push({ p: [x + (rnd() - 0.5) * 1.1, h * (0.4 + rnd() * 0.65), z + (rnd() - 0.5)], r: [rnd() * 3, rnd() * 3, rnd() * 3], s: [0.05, 0.3 + rnd() * 0.2, 0.02], c: [0x6f9a4f, 0x87ad5e, 0x577f49][j % 3] }); } many(new CylinderGeometry(0.045, 0.055, 1, 7), mat(0xffffff, 0.7), canes); many(new SphereGeometry(1, 6, 5), mat(0xffffff, 0.9), leaves);
  const pine = (x, z, s) => { const g = group(x, 0, z, x); g.scale.setScalar(s); tube([[0, 0, 0], [0.25, 1.3, 0], [-0.1, 2.6, 0.1], [0.3, 3.8, 0]], 0.13, 0x7a5140, g, 12); [[0.3, 3.9, 0, 1.15], [-0.7, 2.9, 0.2, 0.85], [0.95, 2.6, 0.1, 0.8], [-0.2, 4.5, -0.1, 0.75], [0.2, 2.2, 0.75, 0.6]].forEach(([a, b, c, r]) => { for (let i = 0; i < 6; i++) { const t = i * 1.05; ball(r * 0.52, i % 2 ? 0x44694c : 0x517a54, a + Math.cos(t) * r * 0.55, b + (i % 3) * 0.06, c + Math.sin(t) * r * 0.55, g, 10).scale.y = 0.42; } }); }; pine(-7.4, -2.6, 1.25); pine(9.3, -3.4, 1.35); pine(-9.6, 1.4, 1); pine(12.5, 0.5, 1.1); pine(-12.5, -7, 1.5); pine(14, -9, 1.6);
  const bush = []; for (let i = 0; i < 90; i++) { const a = rnd() * 6.28, r = 1.13 + rnd() * 0.32, side = i % 3; const p = side ? [0.2 + Math.cos(a) * 6.6 * r, 0.1, 6.6 + Math.sin(a) * 2.7 * r + (Math.sin(a) < 0 ? 0.1 : 0.4)] : [(rnd() < 0.5 ? -1 : 1) * (5.4 + rnd() * 5), 0.14, -4 + rnd() * 8]; if (Math.abs(p[0]) < 5 && p[2] < 4.4 && p[2] > -4.5) continue; if (Math.abs(p[0] - 3.5) < 0.9 && p[2] > 3) continue; bush.push({ p, s: [0.22 + rnd() * 0.32, 0.16 + rnd() * 0.24, 0.22 + rnd() * 0.3], c: [0x6f9358, 0x5a8150, 0x87a565, 0xd9a1ac][Math.floor(rnd() * 3.35)] }); } many(new SphereGeometry(1, 9, 7), mat(0xffffff, 1), bush);
  const grass = []; for (let i = 0; i < 900; i++) { const x = -14 + rnd() * 28, z = 2.8 + rnd() * 9; const q = Math.hypot((x - 0.2) / 7.3, (z - 6.6) / 3.1); if (q < 1.05) continue; grass.push({ p: [x, 0.08, z], r: [(rnd() - 0.5) * 0.5, rnd() * 3, (rnd() - 0.5) * 0.5], s: [1, 0.35 + rnd() * 0.45, 1], c: [0x86a05e, 0x9bb06c, 0x7b9656][i % 3] }); } many(new ConeGeometry(0.025, 0.26, 4), mat(0xffffff, 1), grass, scene, false);
  // 지붕 위 까치
  const bird = group(-2.6, FL + RY + top + 0.42, cz, 0.9); bird.userData.live = true; ball(0.13, 0x23262c, 0, 0.12, 0, bird, 12).scale.set(0.8, 0.85, 1.4); ball(0.09, 0xf5f2ec, 0, 0.09, 0.04, bird, 10).scale.set(1, 0.8, 1.2); const birdHead = group(0, 0.24, 0.16, 0, bird); ball(0.075, 0x23262c, 0, 0, 0, birdHead, 12); const beak = add(new ConeGeometry(0.02, 0.09, 6), 0x23262c, 0, 0, 0.1, birdHead); beak.rotation.x = X90; const tail = box(0.05, 0.02, 0.36, 0x23262c, 0, 0.13, -0.33, bird); tail.rotation.x = 0.25;

  /* 사람들: 매트 다섯 장. 맨 앞이 선생님 */
  const FACE = -0.42, PEOPLE = [[0.2, 0.8, 0xf6f1e8, 0xb5344a, 1, 0x2a1c18], [-2.95, 0.45, 0xd58b93, 0x4a3a52, 1, 0x3a2620], [3.1, 0.45, 0x8fa9b2, 0x39424f, 0, 0x231a18], [-2.3, -1.55, 0xe9d9b8, 0x5c4450, 0, 0x2a1c18], [0.85, -1.55, 0xb7a3c7, 0x43384a, 1, 0x4a2f24]];
  const folk = PEOPLE.map(([x, z, topC, legC, bun, hair], i) => { const m = soft(0.84, 0.024, 2.4, [0xb5344a, 0x9db38a, 0xe6b8a2, 0x8fa9b2, 0xd58b93][i], x, 0.03, z, house, 0.01); m.rotation.y = FACE; const p = person({ top: topC, legs: legC, bun, hair }, house, 1.34); p.root.position.set(x, 0.04, z); p.root.rotation.y = FACE; p.lag = i * 0.35; return p; });
  for (const [i, x] of [[1, 0.62], [2, -0.6], [3, 0.6]]) { const [a, b] = PEOPLE[i]; cyl(0.04, 0.045, 0.2, [0xe6eef0, 0xf0d5cc, 0xd9e2dc][i - 1], a + x, 0.11, b + 0.35, house, 12); }

  /* 안개와 꽃잎 */
  const mist = Array.from({ length: 22 }, (_, i) => { const far = i < 15, s = puff(-34 + (i % 15) * 4.2 + rnd() * 2, far ? 0.6 + rnd() * 1.5 : 0.6, far ? -9 - rnd() * 14 : 4.6 + rnd() * 4.6, 1, 0xffffff); s.scale.set(far ? 15 : 7, far ? 5.4 : 1.7, 1); s.userData = { x: s.position.x, o: far ? 0.7 : 0.36, v: 0.2 + rnd() * 0.25 }; return s; });
  const N = 60, petal = new InstancedMesh(new CircleGeometry(0.045, 6), mat(0xffdbe1, 0.8, { side: DoubleSide }), N), o3 = new Object3D(), drift = Array.from({ length: N }, () => [2 + rnd() * 7, rnd() * 6, 1.5 + rnd() * 5, rnd() * 6.28, 0.28 + rnd() * 0.25]); petal.frustumCulled = false; scene.add(petal);
  K.merge();

  /* 움직임 */
  let hour = 'dawn', flow = FLOW.loose, index = 0, held = 0, breath = false, phase = 0, lastBreath = '', first = true; const cur = { mist: 1, lamp: 0.75, power: 2.5, hemi: 1.45, near: 26, far: 112, disc: 0.95, dy: 8.5, ex: 1.08 }, tint = new Color(), pos = V(13, 8, 6), aim = V();
  const HOLD = 6.4, CYCLE = 9;   // 한 동작에 머무는 시간, 숨 한 번(4초 들이쉬고 5초 내쉰다)
  const light = (r) => {
    const h = HOURS[hour]; ['a', 'b', 'c'].forEach((k, i) => uni[k].value.lerp(tint.set(h.sky[i]), r)); scene.fog.color.lerp(tint.set(h.fog), r); sun.color.lerp(tint.set(h.sun), r); hemi.groundColor.lerp(tint.set(h.ground), r); water.color.lerp(tint.set(h.water), r); core.material.color.lerp(tint.set(h.disc[2]), r); disc.material.color.copy(core.material.color);
    const g = { mist: h.mist, lamp: h.lamp, power: h.power, hemi: h.hemi, near: h.near, far: h.far, disc: h.disc[3], dy: h.disc[1], ex: h.exposure }; for (const k in cur) cur[k] += (g[k] - cur[k]) * r; pos.lerp(aim.set(...h.at), r); sun.position.copy(pos); sun.intensity = cur.power; hemi.intensity = cur.hemi; scene.fog.near = cur.near; scene.fog.far = cur.far; renderer.toneMappingExposure = cur.ex;
    core.position.y = disc.position.y = cur.dy; core.material.opacity = cur.disc; disc.material.opacity = cur.disc * 0.75; lampM.emissiveIntensity = 0.25 + cur.lamp * 0.9; paper.emissiveIntensity = 0.1 + cur.lamp * 0.22; lamps.forEach((m) => { m.opacity = cur.lamp * 0.42; }); room.intensity = cur.lamp * 11; fire.emissiveIntensity = cur.lamp * 1.8; fireHalo.opacity = cur.lamp * 0.45;
  };
  const step = (dt, time) => {
    light(first || still ? 1 : 1 - Math.exp(-dt * 1.7)); first = false; phase = (phase + dt / CYCLE) % 1; const inhale = phase < 4 / 9, lung = inhale ? (1 - Math.cos(phase * 9 / 4 * Math.PI)) / 2 : (1 + Math.cos((phase - 4 / 9) * 9 / 5 * Math.PI)) / 2;
    if (!still && !breath) { held += dt; if (held > HOLD) { held = 0; index = (index + 1) % flow.length; } }
    folk.forEach((p) => { p.wait = (p.wait || 0) - dt; const want = breath ? 'sit' : flow[index]; if (p.want !== want) { p.want = want; p.wait = still ? 0 : p.lag; } if (p.wait <= 0 && p.on !== want) { p.on = want; p.set(POSES[want], still); } p.step(dt, 1.5, breath ? (lung - 0.5) * 0.05 : Math.sin(time * 1.4 + p.lag * 4) * 0.008); });
    rings.forEach((m, i) => { if (breath) { m.scale.setScalar(0.5 + lung * 1.75 - i * 0.16 * lung); m.scale.y *= 0.72; m.material.opacity += (0.75 - i * 0.2 - m.material.opacity) * 0.06; } else { const t = (time * 0.13 + i / 3) % 1; m.scale.set(0.2 + t * 1.5, (0.2 + t * 1.5) * 0.7, 1); m.material.opacity = (1 - t) * 0.3; } });
    if (breath && onBreath) { const w = inhale ? '들이쉬고' : '내쉬고'; if (w !== lastBreath) { lastBreath = w; onBreath(w); } }
    mist.forEach((s) => { s.position.x = s.userData.x + Math.sin(time * 0.07 * s.userData.v * 4 + s.userData.x) * 2.4; s.material.opacity = s.userData.o * cur.mist; });
    fish.forEach((f) => { const [a, b, c, v] = f.userData.k, t = time * v + c; f.position.set(-0.8 + Math.cos(t) * a * 1.7, 0.05, 6.7 + Math.sin(t) * b * 1.4); f.rotation.y = Math.atan2(-Math.sin(t) * a * 1.7, Math.cos(t) * b * 1.4) + Math.sin(time * 5 + c) * 0.12; });
    ducks.forEach((d, i) => { const t = time * 0.11 - i * 0.16 + 2.6; d.position.set(0.4 + Math.cos(t) * 3.2, 0.03 + Math.sin(time * 2 + i) * 0.008, 6.9 + Math.sin(t) * 1.25); d.rotation.y = Math.atan2(-Math.sin(t) * 3.2, Math.cos(t) * 1.25); });
    chime.rotation.z = Math.sin(time * 1.3) * 0.09; chime.rotation.x = Math.sin(time * 0.9) * 0.06; birdHead.rotation.y = Math.sin(time * 0.6) * 0.8 + Math.sin(time * 2.1) * 0.25; bird.rotation.x = Math.max(0, Math.sin(time * 0.8 - 1)) * 0.12;
    drift.forEach((d, i) => { d[1] -= dt * d[4]; d[0] -= dt * 0.22; if (d[1] < 0.06) { d[1] = 5.6; d[0] = 3 + (i * 0.7) % 6; } o3.position.set(d[0] + Math.sin(time * 0.8 + d[3]) * 0.4, d[1], d[2] + Math.cos(time * 0.6 + d[3]) * 0.3); o3.rotation.set(time * 1.1 + d[3], time * 0.8, d[3]); o3.updateMatrix(); petal.setMatrixAt(i, o3.matrix); }); petal.instanceMatrix.needsUpdate = true;
  };
  const R = K.run({ step, view: { x: 0.3, y: 2.45, z: 0.6, yaw: 0.42, pitch: 0.075, r: 20.8 }, limit: [-0.75, 0.4], lift: [-0.03, 0.22], frame: (w, h, wide) => (wide ? { x: -0.19, y: 0.02, zoom: Math.max(1, 1.62 / (w / h)) } : { zoom: Math.max(0.95, 0.86 / (w / h)), y: -0.05 }) }); R.settle();
  return {
    // which: loose(풀기), back(허리), rest(쉬기), move(움직이기). when: dawn, noon, dusk
    set(which, when) { flow = FLOW[which]; hour = when; index = 0; held = 0; R.settle(); },
    breathe(yes) { breath = yes; phase = 0; lastBreath = ''; held = 0; R.settle(); },
    pose(name) { flow = [name]; index = 0; R.settle(); }, jump: R.jump, look: R.look, get info() { return R.info; },
  };
}
