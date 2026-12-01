// CABIN: the inside of your log cabin. One room, for show only for now (Mac: "no real purpose for it just yet").
// Its own scene with a fixed camera, like Nell's store (decision 48). Bed under the back window, stone fireplace, cooking
// stove on the right wall with the storage chest below it, table, stool, rug, and a blue mat as the way out.
// "have sunlight in during the day and moonlight in during the night": a sunbeam on the floor by day; by night the moon
// in the window, a cooler patch on the floor and the fire doing most of the lighting.
import { kit, bake, solidMat } from './cabin.js';

export function createRoom(A) {
  const THREE = A.THREE, W = 4.4, D = 4.0;
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x241b33);
  const cam = new THREE.PerspectiveCamera(42, 1, 0.1, 80);
  const hemi = new THREE.HemisphereLight(0xfff4e0, 0xd0a880, 1.3), sun = new THREE.DirectionalLight(0xfff0d8, 1.3), fire = new THREE.PointLight(0xffb45a, 2.2, 9, 1.4);
  sun.position.set(3.5, 9, 6); fire.position.set(0.9, 0.9, -D / 2 + 1.2); scene.add(hemi, sun, sun.target, fire);
  const me = { x: 0.1, z: D / 2 - 0.45, yaw: Math.PI };
  let body = null, t = 0, night = false;

  // ---- everything that doesn't glow, baked into one mesh ----
  { const K = kit(), g = K.g, box = (...a) => K.box(g, ...a), cyl = (...a) => K.cyl(g, ...a);
    for (let i = 0; i < 8; i++) box(W / 8 - 0.02, 0.06, D + 0.6, i % 2 ? 0xc99a66 : 0xbd8c58, -W / 2 + W / 16 + i * W / 8, 0.03, 0.3);
    const r = 0.15; for (let i = 0; i < 8; i++) { const y = r + i * 0.29; cyl(r, W + 0.3, i % 2 ? 0xa87444 : 0x9a6a3e, 0, y, -D / 2, 'x'); for (const sx of [-1, 1]) cyl(r, D, i % 2 ? 0x9a6a3e : 0xa87444, sx * W / 2, y, 0, 'z'); }
    box(1.95, 0.3, 0.3, 0x6b4226, -1.525, 0.15, D / 2); box(1.75, 0.3, 0.3, 0x6b4226, 1.625, 0.15, D / 2);   // the front sill, open at the door
    // the window on the back wall, with its shutters
    box(1.0, 0.9, 0.1, 0xe9d2a6, -1.2, 1.45, -D / 2 + 0.17); for (const sx of [-1, 1]) box(0.22, 0.95, 0.06, 0xe86a52, -1.2 + sx * 0.55, 1.45, -D / 2 + 0.24);
    box(0.06, 0.74, 0.04, 0xe9d2a6, -1.2, 1.45, -D / 2 + 0.25); box(0.84, 0.06, 0.04, 0xe9d2a6, -1.2, 1.45, -D / 2 + 0.25);
    // the bed under the window
    box(1.15, 0.3, 2.0, 0x8a5c34, -1.45, 0.2, -0.75); box(1.05, 0.2, 1.9, 0xfffaf0, -1.45, 0.44, -0.75); box(1.07, 0.22, 1.25, 0x4f8fbf, -1.45, 0.46, -0.42); box(1.07, 0.06, 0.2, 0xbfe3f2, -1.45, 0.58, -1.0);
    box(0.7, 0.16, 0.4, 0xffffff, -1.45, 0.62, -1.45); box(1.2, 0.75, 0.12, 0x6b4226, -1.45, 0.5, -1.78);
    // the fireplace on the back wall
    box(1.5, 1.5, 0.5, 0x9a9aa6, 0.9, 0.75, -D / 2 + 0.36); box(1.7, 0.14, 0.62, 0x6b4226, 0.9, 1.56, -D / 2 + 0.4); box(0.9, 0.7, 0.4, 0x858592, 0.9, 1.95, -D / 2 + 0.32);
    box(0.86, 0.85, 0.2, 0x2b2140, 0.9, 0.44, -D / 2 + 0.55); for (const rr of [0.5, -0.5]) cyl(0.07, 0.55, 0x6b4226, 0.9, 0.12, -D / 2 + 0.66, 'x').rotation.y = rr;
    for (const [bx, c] of [[0.3, 0xe86a52], [0.48, 0x4f8fbf], [1.4, 0xffd84a]]) box(0.14, 0.26, 0.16, c, bx, 1.76, -D / 2 + 0.45);
    // the storage chest, lower on the right wall
    { const cz = 1.2; box(0.95, 0.5, 0.6, 0xb07a48, 1.55, 0.25, cz); box(0.99, 0.2, 0.64, 0x8a5c34, 1.55, 0.6, cz); box(0.14, 0.2, 0.05, 0xffd84a, 1.55, 0.48, cz + 0.33); for (const sx of [-0.4, 0.4]) box(0.07, 0.72, 0.66, 0x6b4226, 1.55 + sx, 0.36, cz); }
    // the cooking stove on the right wall (lighter than the mockup's, which came out nearly black)
    { const sx = 1.62, sz = -0.25, iron = 0x5c5c6e, dark = 0x45455a;
      box(0.8, 0.7, 0.75, iron, sx, 0.45, sz); box(0.88, 0.07, 0.83, dark, sx, 0.83, sz); for (const [lx, lz] of [[-0.3, -0.28], [0.3, -0.28], [-0.3, 0.28], [0.3, 0.28]]) box(0.09, 0.12, 0.09, dark, sx + lx, 0.06, sz + lz);
      box(0.04, 0.34, 0.4, dark, sx - 0.41, 0.42, sz);
      for (const bz of [-0.18, 0.18]) K.add(g, new THREE.CylinderGeometry(0.14, 0.14, 0.02, 10), 0x7a7a8c, sx - 0.08, 0.875, sz + bz);
      K.add(g, new THREE.CylinderGeometry(0.15, 0.13, 0.18, 10), 0xc4c4ce, sx - 0.08, 0.97, sz + 0.18); box(0.36, 0.03, 0.04, 0x9a9aa6, sx - 0.08, 1.03, sz + 0.18);
      K.add(g, new THREE.CylinderGeometry(0.08, 0.08, 1.5, 8), dark, sx + 0.22, 1.6, sz - 0.2); }
    // rug, table with a flower, stool, and the mat at the way out
    K.add(g, new THREE.CylinderGeometry(1.0, 1.0, 0.03, 16), 0xe86a52, 0.1, 0.075, 0.5); K.add(g, new THREE.CylinderGeometry(0.72, 0.72, 0.035, 16), 0xfff4d6, 0.1, 0.08, 0.5);
    box(0.8, 0.08, 0.6, 0xb07a48, -1.5, 0.72, 1.25); for (const [lx, lz] of [[-0.33, -0.23], [0.33, -0.23], [-0.33, 0.23], [0.33, 0.23]]) box(0.08, 0.7, 0.08, 0x8a5c34, -1.5 + lx, 0.35, 1.25 + lz);
    box(0.16, 0.2, 0.16, 0xfff4d6, -1.6, 0.86, 1.2); K.add(g, new THREE.IcosahedronGeometry(0.1, 0), 0xff7aa8, -1.6, 1.06, 1.2);
    K.add(g, new THREE.CylinderGeometry(0.2, 0.2, 0.4, 8), 0x9a6a3e, -0.75, 0.2, 1.3);
    box(1.1, 0.02, 0.5, 0x4f8fbf, 0.1, 0.07, D / 2 - 0.2);
    const m = bake(g, solidMat()); m.castShadow = false; scene.add(m); }

  // ---- the things that glow: fire, stove door, window glass, the moon, the light through the window ----
  const basic = (c, o) => new THREE.MeshBasicMaterial(Object.assign({ color: c }, o || {}));
  const flame1 = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.5, 5), basic(0xff9a3c)); flame1.position.set(0.9, 0.42, -D / 2 + 0.66);
  const flame2 = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.3, 5), basic(0xffe27a)); flame2.position.set(0.9, 0.34, -D / 2 + 0.68);
  const glow = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.2, 0.26), basic(0xff9a3c)); glow.position.set(1.62 - 0.435, 0.42, -0.25);
  const glass = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.74, 0.02), basic(0xfffbe0)); glass.position.set(-1.2, 1.45, -D / 2 + 0.235);
  const moon = new THREE.Mesh(new THREE.CircleGeometry(0.13, 14), basic(0xfdfbe8)); moon.position.set(-1.02, 1.62, -D / 2 + 0.262);
  scene.add(flame1, flame2, glow, glass, moon);
  const beamMat = basic(0xfff0b0, { transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide }), shaftMat = basic(0xfff0b0, { transparent: true, opacity: 0.09, depthWrite: false, side: THREE.DoubleSide });
  { const wz = -D / 2 + 0.26, w = [[-1.62, 1.82], [-0.78, 1.82], [-0.78, 1.08], [-1.62, 1.08]], sh = [0.95, 2.35], yF = 0.105;
    const fl = w.map(([wx, wy]) => [wx + sh[0] * (wy / 1.82) + 0.25, yF, wz + 0.55 + sh[1] * (wy / 1.82)]);
    const quad = (a, b, c, d, mat) => { const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.BufferAttribute(new Float32Array([...a, ...b, ...c, ...a, ...c, ...d]), 3)); const m = new THREE.Mesh(ge, mat); m.renderOrder = 5; scene.add(m); };
    const lerp = (p, q, f) => p.map((v, k) => v + (q[k] - v) * f);
    for (const [u0, u1] of [[0, 0.46], [0.54, 1]]) for (const [v0, v1] of [[0, 0.46], [0.54, 1]]) { const P = (u, v) => lerp(lerp(fl[0], fl[1], u), lerp(fl[3], fl[2], u), v); quad(P(u0, v0), P(u1, v0), P(u1, v1), P(u0, v1), beamMat); }
    const W3 = w.map(([wx, wy]) => [wx, wy, wz]); for (let k = 0; k < 4; k++) quad(W3[k], W3[(k + 1) % 4], fl[(k + 1) % 4], fl[k], shaftMat); }

  function light() {
    night = A.currentTOD() === 'night';
    hemi.color.set(night ? 0xa9bcf0 : 0xfff4e0); hemi.groundColor.set(night ? 0x6f6a8e : 0xd0a880); hemi.intensity = night ? 1.0 : 1.3;
    sun.color.set(night ? 0xaec8ff : 0xfff0d8); sun.intensity = night ? 0.45 : 1.3;
    glass.material.color.set(night ? 0x5f7fd0 : 0xfffbe0); moon.visible = night;
    beamMat.color.set(night ? 0xaec8ff : 0xfff0b0); beamMat.opacity = night ? 0.42 : 0.6; shaftMat.color.copy(beamMat.color); shaftMat.opacity = night ? 0.06 : 0.09;
  }
  function placeCam() {
    const cv = A.renderer.domElement, asp = cv.clientWidth / Math.max(1, cv.clientHeight);
    if (cam.aspect !== asp) { cam.aspect = asp; cam.updateProjectionMatrix(); }
    const th = Math.tan(cam.fov * Math.PI / 360);
    const d = Math.max((W + 0.9) / (2 * th * asp), (D + 3.2) / (2 * th) * 0.8), a = 39 * Math.PI / 180;   // the same view as Nell's store
    cam.position.set(0, 0.4 + d * Math.sin(a), 0.3 + d * Math.cos(a)); cam.lookAt(0, 0.4, 0.3);
  }
  // where you can stand: inside the log walls, round the furniture, and out over the mat
  const BOXES = [[-2.2, -0.85, -2, 0.3], [0.1, 1.7, -2, -1.2], [1.15, 2.2, -0.72, 0.2], [1.0, 2.2, 0.82, 1.58], [-1.98, -1.05, 0.88, 1.62]];
  function free(x, z) {
    const m = 0.2;
    if (Math.abs(x) > W / 2 - 0.3 - m || z < -D / 2 + 0.25 + m) return false;
    if (z > D / 2 - 0.3 && Math.abs(x - 0.1) > 0.5) return false;
    for (const [x0, x1, z0, z1] of BOXES) if (x > x0 - m && x < x1 + m && z > z0 - m && z < z1 + m) return false;
    if (Math.hypot(x + 0.75, z - 1.3) < 0.2 + m) return false;
    return true;
  }
  function enter() {
    body = A.body; me.x = 0.1; me.z = D / 2 - 0.45; me.yaw = Math.PI;
    scene.add(body.root); light(); placeCam();
  }
  function exit() {
    A.setUse(null); A.scene.add(body.root); A.renderer.toneMappingExposure = A.exposure(); body = null;
  }
  // one frame inside. Returns 'leave' when you walk out over the mat. `frozen` = the fade out is running.
  function frame(dt, frozen) {
    t += dt;
    const busy = frozen || A.dlg.open;
    let dx = busy ? 0 : A.joy.dx, dz = busy ? 0 : A.joy.dy, mag = Math.min(1, Math.hypot(dx, dz)), v = 0;
    if (mag > 0.12) {
      const l = Math.hypot(dx, dz); dx /= l; dz /= l;
      const sp = mag < 0.55 ? 1.6 + mag * 1.4 : 3.2 + (mag - 0.55) / 0.45 * 1.2;
      let nx = me.x + dx * sp * dt, nz = me.z + dz * sp * dt;
      if (!free(nx, nz)) { if (free(nx, me.z)) nz = me.z; else if (free(me.x, nz)) nx = me.x; else { nx = me.x; nz = me.z; } }
      v = Math.hypot(nx - me.x, nz - me.z) / Math.max(dt, 1e-4); me.x = nx; me.z = nz;
      const yaw = Math.atan2(dx, dz); let d = yaw - me.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); me.yaw += d * Math.min(1, dt * 12);
    }
    A.locomote(Math.min(v, 5), dt);
    body.root.position.set(me.x, 0, me.z); body.root.rotation.set(0, me.yaw, 0);
    body.mixer.update(dt); A.anim.pose(body); body.root.updateMatrixWorld(true); A.syncPuppet(body);
    A.audio.frame(A.player.pos.x, A.player.pos.z, v > 0.2, false, A.currentTOD());
    const fl = 1 + Math.sin(t * 9) * 0.08 + Math.sin(t * 23) * 0.05;
    flame1.scale.set(1, fl, 1); flame2.scale.set(1, 2 - fl, 1); fire.intensity = (night ? 3.4 : 1.8) * fl; glow.material.color.set(0xff9a3c).multiplyScalar(0.85 + (fl - 1) * 1.5);
    placeCam();
    A.renderer.toneMappingExposure = 1.05;
    A.renderer.render(scene, cam);
    return !frozen && me.z > D / 2 + 0.3 ? 'leave' : null;
  }
  return { enter, exit, frame, me, free, light, isNight: () => night };
}
