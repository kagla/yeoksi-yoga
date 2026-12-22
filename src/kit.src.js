// 장면을 만드는 데 함께 쓰는 도구. 모양은 모두 코드로 만들고 바깥 모델 파일은 쓰지 않는다.
import {
  WebGLRenderer, Scene, PerspectiveCamera, Color, Group, Mesh, InstancedMesh, Object3D, Vector3, Matrix4, CanvasTexture, SRGBColorSpace, ACESFilmicToneMapping, PCFShadowMap,
  MeshStandardMaterial, MeshBasicMaterial, SpriteMaterial, Sprite, AdditiveBlending, BoxGeometry, PlaneGeometry, CylinderGeometry, SphereGeometry, LatheGeometry, Vector2, TubeGeometry, CatmullRomCurve3,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const V = (x, y, z) => new Vector3(x, y, z);

export function kit(canvas, { still = false, onLost, exposure = 1.1 } = {}) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'low-power' });
  renderer.toneMapping = ACESFilmicToneMapping; renderer.toneMappingExposure = exposure; renderer.shadowMap.enabled = true; renderer.shadowMap.type = PCFShadowMap;
  const scene = new Scene(), camera = new PerspectiveCamera(27, 1, 0.3, 420), mats = new Map();
  const mat = (color, roughness = 0.85, extra) => { const key = color + '/' + roughness + JSON.stringify(extra || 0); if (!mats.has(key)) mats.set(key, new MeshStandardMaterial({ color, roughness, ...extra })); return mats.get(key); };
  const M = (m) => (typeof m === 'number' ? mat(m) : m);
  const add = (geometry, material, x = 0, y = 0, z = 0, parent = scene, cast = true) => { const m = new Mesh(geometry, M(material)); m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m; };
  const box = (w, h, d, m, x, y, z, parent, cast) => add(new BoxGeometry(w, h, d), m, x, y, z, parent, cast);
  const soft = (w, h, d, m, x, y, z, parent, r = 0.04, cast) => add(new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01)), m, x, y, z, parent, cast);
  const cyl = (a, b, h, m, x, y, z, parent, n = 16, cast) => add(new CylinderGeometry(a, b, h, n), m, x, y, z, parent, cast);
  const ball = (r, m, x, y, z, parent, n = 16, cast) => add(new SphereGeometry(r, n, Math.max(6, Math.round(n * 0.7))), m, x, y, z, parent, cast);
  const group = (x = 0, y = 0, z = 0, turn = 0, parent = scene) => { const g = new Group(); g.position.set(x, y, z); g.rotation.y = turn; parent.add(g); return g; };
  const tube = (points, r, m, parent, n = 24, cast) => add(new TubeGeometry(new CatmullRomCurve3(points.map((p) => V(...p))), n, r, 8), m, 0, 0, 0, parent, cast);
  // 두 점을 잇는 막대
  const rod = (a, b, r, m, parent, cast, r2 = r) => { const p = V(...a), q = V(...b), o = cyl(r2, r, p.distanceTo(q), m, 0, 0, 0, parent, 10, cast); o.position.copy(p).add(q).multiplyScalar(0.5); o.quaternion.setFromUnitVectors(V(0, 1, 0), q.sub(p).normalize()); return o; };
  const paint = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 4; return t; };
  const glow = paint(128, 128, (g) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.35, 'rgba(255,255,255,.42)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
  const halo = (x, y, z, size, color, parent = scene, opacity = 0) => { const s = new Sprite(new SpriteMaterial({ map: glow, color, blending: AdditiveBlending, depthWrite: false, transparent: true, opacity, fog: false })); s.position.set(x, y, z); s.scale.setScalar(size); parent.add(s); return s.material; };
  const puff = (x, y, z, size, color, parent = scene, opacity = 0) => { const s = new Sprite(new SpriteMaterial({ map: glow, color, depthWrite: false, transparent: true, opacity, fog: false })); s.position.set(x, y, z); s.scale.setScalar(size); parent.add(s); return s; };
  const shine = (color, extra) => new MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0, roughness: 0.6, ...extra });
  const flat = (map, extra) => new MeshBasicMaterial({ map, ...extra });
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  // 같은 모양을 많이 놓을 때. list: {p:[x,y,z], r:[x,y,z], s:크기 또는 [x,y,z], c:색}
  const many = (geometry, material, list, parent = scene, cast = true) => {
    const m = new InstancedMesh(geometry, M(material), list.length), o = new Object3D(), tint = new Color(); m.castShadow = cast; m.receiveShadow = true;
    list.forEach((it, i) => { o.position.set(...it.p); o.rotation.set(...(it.r || [0, 0, 0])); if (Array.isArray(it.s)) o.scale.set(...it.s); else o.scale.setScalar(it.s || 1); o.updateMatrix(); m.setMatrixAt(i, o.matrix); if (it.c !== undefined) m.setColorAt(i, tint.set(it.c)); });
    m.frustumCulled = false; parent.add(m); return m;
  };

  /* 사람: 손, 발, 엉덩이의 자리만 정하면 팔꿈치와 무릎은 길이에 맞춰 저절로 굽는다. 얼굴은 +z 를 본다 */
  const U = V(0, 1, 0), limb = (a, b, len) => mergeGeometries([new CylinderGeometry(b, a, len, 14, 1, true).translate(0, len / 2, 0), new SphereGeometry(a, 14, 10), new SphereGeometry(b, 14, 10).translate(0, len, 0)].map((g) => g.toNonIndexed()));
  const lathe = (list) => new LatheGeometry(list.map(([r, y]) => new Vector2(r, y)), 24);
  const LEN = { thigh: 0.43, shin: 0.41, upper: 0.27, fore: 0.25, spine: 0.5 };
  const STAND = { p: [0, 0.94, 0], n: [0, 1.44, 0], f: [0, 0, 1], look: [0, 0, 1], h: [0, 1, 0], hl: [0.25, 0.9, 0.05], hr: [-0.25, 0.9, 0.05], fl: [0.1, 0.09, 0], fr: [-0.1, 0.09, 0], el: [0.6, 0, -1], er: [-0.6, 0, -1], kl: [0.1, 0, 1], kr: [-0.1, 0, 1], tl: [0, 0, 1], tr: [0, 0, 1], b: [0, 0, 0] };
  const person = ({ top = 0xffffff, legs = 0x333333, hair = 0x2a1c18, skin = 0xe8b896, bun = 0, sleeve = 1, shoe = skin, long = 0, skirt = 0 }, parent = scene, scale = 1) => {
    const root = new Group(); root.scale.setScalar(scale); root.userData.live = true; parent.add(root);
    const T = mat(top, 0.9), L = mat(legs, 0.9), S = mat(skin, 0.75), H = mat(hair, 0.8), part = (g, m) => { const o = new Mesh(g, m); o.castShadow = true; o.receiveShadow = true; root.add(o); return o; };
    const hips = part(lathe([[0.001, -0.1], [0.08, -0.09], [0.135, -0.04], [0.142, 0.02], [0.128, 0.09], [0.11, 0.17], [0.09, 0.2], [0.001, 0.21]]), L), belly = part(lathe([[0.001, -0.02], [0.112, 0], [0.126, 0.05], [0.119, 0.13], [0.114, 0.2], [0.1, 0.26], [0.001, 0.29]]), T);
    const chest = part(lathe([[0.001, -0.13], [0.09, -0.125], [0.119, -0.08], [0.132, 0], [0.147, 0.08], [0.157, 0.14], [0.156, 0.2], [0.12, 0.245], [0.055, 0.275], [0.001, 0.28]]), T);
    const neck = part(new CylinderGeometry(0.045, 0.052, 0.14, 12), S), head = new Group(); root.add(head);
    const put = (g, m, x, y, z, sx = 1, sy = 1, sz = 1) => { const o = new Mesh(g, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.castShadow = true; head.add(o); return o; };
    put(new SphereGeometry(0.1, 20, 16), S, 0, 0, 0, 0.92, 1.16, 0.98); put(new SphereGeometry(0.108, 20, 14, 0, 6.3, 0, 1.75), H, 0, 0.018, -0.014, 0.97, 1.1, 1.02).rotation.x = -0.58;
    if (bun) put(new SphereGeometry(0.05, 14, 10), H, 0, 0.11, -0.085); if (long) { put(new SphereGeometry(0.1, 16, 12), H, 0, -0.06, -0.05, 1.02, 1.35, 0.62); }
    for (const s of [-1, 1]) { put(new SphereGeometry(0.018, 8, 6), S, s * 0.091, 0, 0, 0.6, 1.2, 1); put(new SphereGeometry(0.009, 8, 6), mat(0x2a1c18, 0.5), s * 0.034, 0.008, 0.094); } put(new SphereGeometry(0.013, 8, 6), S, 0, -0.018, 0.1);
    const arm = sleeve ? T : S, A = {}; for (const s of ['l', 'r']) { A['u' + s] = part(limb(0.047, 0.037, LEN.upper), T); A['a' + s] = part(limb(0.037, 0.027, LEN.fore), arm); A['h' + s] = part(new SphereGeometry(0.04, 10, 8), S); A['t' + s] = part(limb(0.076, 0.054, LEN.thigh), L); A['s' + s] = part(limb(0.054, 0.035, LEN.shin), L); A['f' + s] = part(new RoundedBoxGeometry(0.075, 0.06, 0.2, 2, 0.028), M(shoe)); }
    if (skirt) { A.sk = 1; }
    const a = V(), b = V(), c = V(), d = V(), side = V(), m4 = new Matrix4();
    const frame = (o, at, up, fwd) => { c.copy(up).normalize(); side.crossVectors(c, fwd).normalize(); if (side.lengthSq() < 0.5) side.set(1, 0, 0); d.crossVectors(side, c); m4.makeBasis(side, c, d); o.quaternion.setFromRotationMatrix(m4); o.position.copy(at); };
    const bar = (o, from, to) => { o.position.copy(from); o.quaternion.setFromUnitVectors(U, a.copy(to).sub(from).normalize()); };
    const bend = (from, to, l1, l2, pole, out) => { a.copy(to).sub(from); let len = a.length(); const max = (l1 + l2) * 0.998; if (len > max) { to.copy(from).addScaledVector(a, max / len); len = max; } a.normalize(); const x = (l1 * l1 - l2 * l2 + len * len) / (2 * len), y = Math.sqrt(Math.max(0, l1 * l1 - x * x)); b.copy(pole).addScaledVector(a, -pole.dot(a)); if (b.lengthSq() < 1e-6) b.set(0, 0, 1).addScaledVector(a, -a.z); b.normalize(); return out.copy(from).addScaledVector(a, x).addScaledVector(b, y); };
    const now = {}, k = {}; for (const key of [...Object.keys(STAND), 'c']) { now[key] = V(...(STAND[key] || STAND.f)); k[key] = V(); }
    const mid = V(), hip = V(), joint = V(), sh = V(), up1 = V(), up2 = V();
    const apply = () => {
      const { p, n, f } = now, cf = now.c; up1.copy(n).sub(p); if (up1.length() > LEN.spine) n.copy(p).addScaledVector(up1, LEN.spine / up1.length());
      mid.copy(p).lerp(n, 0.45).add(now.b); up1.copy(mid).sub(p); up2.copy(n).sub(mid);
      frame(hips, p, up1, f); hips.scale.set(1.08, 1, 0.84); const s1 = V().crossVectors(up1, f).normalize();
      joint.copy(p).addScaledVector(up1.clone().normalize(), 0.1); frame(belly, joint, up1.clone().add(up2), f.clone().add(cf)); belly.scale.set(1.02, 1, 0.8); joint.copy(n).addScaledVector(up2.clone().normalize(), -0.22); frame(chest, joint, up2, cf); chest.scale.set(1.12, 1, 0.76); const s2 = V().crossVectors(up2, cf).normalize();
      joint.copy(now.h).normalize(); neck.position.copy(n).addScaledVector(joint, 0.05); neck.quaternion.setFromUnitVectors(U, joint); frame(head, hip.copy(n).addScaledVector(joint, 0.195), joint, now.look);
      for (const [s, sg] of [['l', 1], ['r', -1]]) {
        sh.copy(n).addScaledVector(s2, sg * 0.165).addScaledVector(up2.clone().normalize(), -0.045); const hand = now['h' + s].clone(), e = bend(sh, hand, LEN.upper, LEN.fore, now['e' + s], V()); bar(A['u' + s], sh, e); bar(A['a' + s], e, hand); A['h' + s].position.copy(hand).addScaledVector(a.copy(hand).sub(e).normalize(), 0.035);
        hip.copy(p).addScaledVector(s1, sg * 0.085); const foot = now['f' + s].clone(), kn = bend(hip, foot, LEN.thigh, LEN.shin, now['k' + s], V()); bar(A['t' + s], hip, kn); bar(A['s' + s], kn, foot); const toe = now['t' + s].clone().normalize(); frame(A['f' + s], foot.clone().addScaledVector(toe, 0.055).addScaledVector(U, Math.abs(toe.y) < 0.4 ? -0.05 : 0), Math.abs(toe.y) > 0.9 ? V(0, 0, 1) : U, toe);
      }
    };
    // 동작 하나. 적지 않은 부분은 서 있는 자세를 따른다. 좌우가 같은 부분은 l 만 적으면 반대쪽은 거울처럼 옮긴다
    const full = (pose) => { const o = {}; for (const key of Object.keys(k)) { let v = pose[key]; if (!v && /r$/.test(key) && key.length === 2 && pose[key[0] + 'l']) { const m = pose[key[0] + 'l']; v = [-m[0], m[1], m[2]]; } if (!v && key === 'c') v = pose.f; o[key] = v || STAND[key] || STAND.f; } return o; };
    let goal = full(STAND);
    const me = {
      root, parts: A, set(pose, snap) { goal = full(pose); if (snap) { for (const key in now) now[key].set(...goal[key]); apply(); } },
      // speed: 1초에 다가가는 정도, sway: 숨 쉬는 만큼 오르내리는 값
      step(dt, speed = 1.4, sway = 0) { const r = 1 - Math.exp(-dt * speed); for (const key in now) { const g = goal[key]; k[key].set(g[0], g[1], g[2]); if (sway && (key === 'n' || key === 'hl' || key === 'hr')) k[key].y += sway; now[key].lerp(k[key], r); } apply(); },
      now,
    };
    me.set(STAND, true); return me;
  };

  /* 움직이지 않는 부품은 재질별로 한 덩어리로 합쳐 휴대폰의 부담을 줄인다. userData.live 가 있으면 건너뛴다 */
  const merge = () => {
    scene.updateMatrixWorld(true); const groups = new Map();
    const collect = (node) => { if (node.userData.live) return; if (node.isMesh && !node.isInstancedMesh && !node.material.transparent) { const key = node.material.uuid + node.castShadow; if (!groups.has(key)) groups.set(key, []); groups.get(key).push(node); } node.children.forEach(collect); }; collect(scene);
    for (const list of groups.values()) { if (list.length < 2) continue; const parts = list.map((m) => { const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone(); for (const key of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(key)) g.deleteAttribute(key); g.clearGroups(); return g.applyMatrix4(m.matrixWorld); }); const whole = new Mesh(mergeGeometries(parts), list[0].material); whole.castShadow = list[0].castShadow; whole.receiveShadow = true; scene.add(whole); list.forEach((m) => { m.removeFromParent(); m.geometry.dispose(); }); parts.forEach((g) => g.dispose()); }
    renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = true;
  };

  /* 카메라, 손동작, 화면 갱신 */
  const run = ({ step, view, limit = [-0.45, 0.45], lift = [-0.06, 0.25], frame: fit, live = 2, slow = 1.8 }) => {
    const goal = { ...view }, cur = { ...view }, at = V(); let yaw = 0, pitch = 0, wantYaw = 0, wantPitch = 0, hoverX = 0, hoverY = 0, intro = still ? 1 : 0, wide = true, zoom = 1, time = 0, last = 0, frame = 0, tick = 0, visible = true, dead = false;
    const place = () => { const ease = 1 - Math.pow(1 - intro, 3), y = cur.yaw + yaw - (1 - ease) * 0.3, p = Math.max(0.01, cur.pitch + pitch + (1 - ease) * 0.08), r = cur.r * zoom * (1 + (1 - ease) * 0.16); at.set(cur.x, cur.y, cur.z); camera.position.set(at.x + Math.sin(y) * Math.cos(p) * r, at.y + Math.sin(p) * r, at.z + Math.cos(y) * Math.cos(p) * r); camera.lookAt(at); };
    const tickStep = (dt) => { time += dt; intro = Math.min(1, intro + dt / 2.6); const q = 1 - Math.exp(-dt * 6), s = still ? 1 : 1 - Math.exp(-dt * slow); yaw += (wantYaw + hoverX * 0.05 - yaw) * q; pitch += (wantPitch + hoverY * 0.02 - pitch) * q; for (const key in cur) cur[key] += (goal[key] - cur[key]) * s; step(dt, time); if (++tick % live === 0) renderer.shadowMap.needsUpdate = true; };
    const draw = () => { place(); renderer.render(scene, camera); };
    const resize = () => { const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; wide = w / h > 1.05; renderer.setPixelRatio(Math.min(devicePixelRatio || 1, wide ? 1.75 : 2)); renderer.setSize(w, h, false); camera.aspect = w / h; const o = fit(w, h, wide); zoom = o.zoom || 1; camera.fov = o.fov || 27; camera.setViewOffset(w, h, w * (o.x || 0), h * (o.y || 0), w, h); camera.updateProjectionMatrix(); draw(); };
    const loop = (now) => { frame = 0; const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now; tickStep(dt); draw(); wake(); };
    const wake = () => { if (!still && visible && !dead && !document.hidden && !frame) frame = requestAnimationFrame(loop); };
    const jump = (s) => { for (let i = 0; i < s * 20; i++) tickStep(0.05); renderer.shadowMap.needsUpdate = true; draw(); };
    const settle = () => { if (still) jump(6); else wake(); };
    let drag = null;
    canvas.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, yaw: wantYaw, pitch: wantPitch, id: e.pointerId }; if (e.pointerType === 'mouse') canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointermove', (e) => { const r = canvas.getBoundingClientRect(); if (drag && drag.id === e.pointerId) { wantYaw = Math.max(limit[0], Math.min(limit[1], drag.yaw - (e.clientX - drag.x) / r.width * 1.6)); if (e.pointerType === 'mouse') wantPitch = Math.max(lift[0], Math.min(lift[1], drag.pitch + (e.clientY - drag.y) / r.height * 0.6)); if (still) settle(); } else if (e.pointerType === 'mouse' && !still) { hoverX = -((e.clientX - r.left) / r.width - 0.5) * 2; hoverY = ((e.clientY - r.top) / r.height - 0.5) * 2; } });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(type, () => { drag = null; });
    canvas.addEventListener('webglcontextlost', () => { dead = true; if (onLost) onLost(); });
    document.addEventListener('visibilitychange', () => { last = performance.now(); wake(); }); new IntersectionObserver(([e]) => { visible = e.isIntersecting; last = performance.now(); wake(); }).observe(canvas); new ResizeObserver(resize).observe(canvas); resize();
    return { settle, jump, look(v) { Object.assign(goal, v); wantYaw = 0; wantPitch = 0; }, get info() { return renderer.info.render; }, get time() { return time; } };
  };
  return { renderer, scene, camera, mat, add, box, soft, cyl, ball, group, tube, rod, paint, glow, halo, puff, shine, flat, rnd, many, person, merge, run };
}
