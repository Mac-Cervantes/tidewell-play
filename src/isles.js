// ISLES: the boat, the sea chart and the first island (Mac, Dec 1-2; Islands page of the Design canvas).
// "What if the biomes are different islands we can farm and collect animals from?" "We can say the cargo ship spotted a
// new island and we can build a new boat for sailing the islands."
// - News: the first time the cargo ship comes back once you own the meadow, a card says it spotted an island.
// - Nell's House tab then sells the boat blueprint. Three steps on your shore, right of the dock: 10, 15 and 10 wood.
// - The finished boat ties up at your dock. Sail opens the sea chart: Home and Pasture island.
// - Pasture island: an uneven shore, a jetty, trees and flowers, and the wild cows (ranch.js). Pet one five times and
//   lead her to the boat: she sails home to your pen. "Cows leave" the home lots.
// - Crop types: silver, gold and rainbow crops don't grow at home until you find them here ("Say crop type, not
//   mutation"). Three sparkling wild crops grow on the island each day; the first one you pick unlocks all three at home.
// The island is a real place far out at sea (ISLE.at), so walking, pets, the camera and the animals work as at home.
// The save is S.isles. main.js hooks are marked ISLES.
import { STORE } from './data.js';
import { kit, bake, solidMat } from './cabin.js';

export const ISLE = {
  level: 4, blueprint: 300,
  steps: [{ n: 10, name: 'Keel and ribs' }, { n: 15, name: 'Hull' }, { n: 10, name: 'Mast and sails' }],
  site: { x: 10.4, z: -2.75 },      // where you build it, on the sand right of the dock
  moor: { x: -3.7, z: -7.6 },      // tied up at the dock's left side
  at: { x: 0, z: -160 },           // the island's middle
  name: 'Pasture island',
  crop: 'lettuce', cropsPerDay: 3,
  later: { silver: 0.7, gold: 0.25, rainbow: 0.05 },   // the wild crops after the first day
};
let A = null, THREE = null, ready = false;
let isleG = null, sea2 = null, boat = null, boatSig = '', tag = null, card = null, chart = null, fadeEl = null, cropG = null, cropSig = '', secT = 0, trees = [];
let sailing = null;

STORE.house = STORE.house || { label: 'House', items: {} };

const fresh = () => ({ v: 1, due: false, news: false, bp: false, stage: 0, at: 'home', found: false, crops: null });
export const st = () => { const S = A.S; if (!S.isles || S.isles.v !== 1) S.isles = fresh(); return S.isles; };

// ---------- the island's shape: plain maths, so the ground works before anything is built ----------
const sandR = (a) => 14.2 * (1 + 0.15 * Math.sin(2 * a + 0.6) + 0.10 * Math.sin(3 * a - 1.1) + 0.06 * Math.sin(5 * a + 2.0));
const grassR = (a) => sandR(a) - 2.0 - 0.55 * Math.sin(4 * a + 0.8);
const NORTH = -Math.PI / 2, RN = sandR(NORTH), GN = grassR(NORTH);
const WALK_T = 0.7;                // how far down the sand you can walk (the water starts near 0.8)
const JETTY = { half: 0.75, z0: -(RN - 2.2), z1: -(RN + 3.3), y: 0.24 };   // island coordinates: it runs out to sea from the north shore
const BOAT_AT = { x: 2.6, z: -(RN + 2.2) };
const hAt = (r, a) => { const g = grassR(a), s = sandR(a); if (r <= g) return 0.06; if (r <= s) { const t = (r - g) / (s - g); return 0.06 - 0.52 * t * t; } return Math.max(-1.6, -0.46 - (r - s) * 0.45); };
export const near = (x, z) => z < -100;
const loc = (x, z) => { const lx = x - ISLE.at.x, lz = z - ISLE.at.z; return { lx, lz, r: Math.hypot(lx, lz), a: Math.atan2(lz, lx) }; };
export function height(x, z) { const p = loc(x, z); return p.r > 40 ? -1.6 : hAt(p.r, p.a); }
const jetty = (lx, lz, pad = 0) => Math.abs(lx) < JETTY.half + pad && lz <= JETTY.z0 + pad && lz >= JETTY.z1 - pad;
export function onJetty(x, z) { return near(x, z) && jetty(x - ISLE.at.x, z - ISLE.at.z); }
export function deckY(x, z) { if (!near(x, z)) return null; const lx = x - ISLE.at.x, lz = z - ISLE.at.z; return jetty(lx, lz) && lz < -(GN + 1.2) ? Math.max(JETTY.y, height(x, z)) : null; }
// where you can walk: the grass, the dry sand and the jetty
export function walk(x, z) { const p = loc(x, z); if (jetty(p.lx, p.lz)) return true; const g = grassR(p.a), s = sandR(p.a); return p.r <= g + (s - g) * WALK_T; }
export function grass(x, z, pad = 0) { const p = loc(x, z); return p.r <= grassR(p.a) - pad; }
export function land(x, z) { if (!near(x, z)) return false; const p = loc(x, z); return p.r < sandR(p.a) + 0.4 || jetty(p.lx, p.lz, 0.3); }
export const on = () => !!A && near(A.player.pos.x, A.player.pos.z);
// by the water: the sand and the jetty (for the fishing rod)
export function shore(x, z) { const p = loc(x, z); return jetty(p.lx, p.lz) || p.r > grassR(p.a) + 0.3; }
// ranch.js: the cows keep to the grass; one following you may cross the sand to the jetty
export const cowBox = () => ({ x0: ISLE.at.x - 17, x1: ISLE.at.x + 17, z0: ISLE.at.z - 17, z1: ISLE.at.z + 17, lot: true, isle: true });
export const followBox = () => ({ x0: ISLE.at.x - 30, x1: ISLE.at.x + 30, z0: ISLE.at.z - 30, z1: ISLE.at.z + 30, isle: true });
export const gate = () => ({ out: { x: ISLE.at.x, z: ISLE.at.z + JETTY.z0 - 0.6 } });
export const open = () => !!A && !!A.S && !!A.S.isles && A.S.isles.stage >= 3;   // the boat is built: the island and its cows are there
export const hasTypes = () => !!A && !!A.S && !!A.S.isles && !!A.S.isles.found;
export const wantsWood = () => !!A && !!A.S && !!A.S.isles && A.S.isles.bp && A.S.isles.stage < 3;   // pen.js: driftwood washes up for the boat too
export const modal = () => !!card || !!chart || !!sailing;

export function init(api) {
  A = api; THREE = api.THREE;
  Object.assign(A.ICON, {
    boat: '<path d="M12 3v14M12 4l7 11h-7M11 7l-5 8h5M3 18h18l-2 3H5z"/>',
    crop: '<path d="M12 21V11"/><path d="M12 13c-5 0-7-3-7-7 4 0 7 2 7 7z"/><path d="M12 11c0-4 2-7 7-7 0 5-3 7-7 7z"/>',
  });
}
export function start() {
  if (!A || ready) return;
  const s = st();
  STORE.house.items.boatbp = { pic: () => `<img src="${blueprintPicture()}" alt="">`, hidden: () => !st().news,
    info: () => ({ name: 'Boat blueprint', price: ISLE.blueprint, level: ISLE.level, own: st().bp || st().stage > 0, once: true, blurb: 'A boat to sail to the island. Build it with wood' }),
    can: () => '', give: () => { st().bp = true; boatSig = ''; A.toast('Boat blueprint: build it on the beach, right of the dock. Look for driftwood!'); } };
  buildUI();
  if (A.S.cargo && A.S.cargo.payout) s.due = true;   // the ship is back already
  // you always wake up where your boat is
  if (s.stage < 3) s.at = 'home';
  const P = A.player.pos;
  if (s.at === 'isle' && !near(P.x, P.z)) { const p = landing('isle'); P.set(p.x, 0, p.z); }
  if (s.at !== 'isle' && near(P.x, P.z)) { const p = landing('home'); P.set(p.x, 0, p.z); }
  ready = true; sync(true);
}
export function shipBack() { if (A && A.S) { st().due = true; } }
const landing = (where) => (where === 'isle' ? { x: ISLE.at.x, z: ISLE.at.z + JETTY.z0 - 2.2, yaw: 0 } : { x: -0.7, z: ISLE.moor.z, yaw: 0 });

// ---------- the boat (one merged mesh; the same shapes as the mockups) ----------
function hullGeo(k, h) {
  const s = new THREE.Shape(); s.moveTo(-1.6 * k, -0.5 * k); s.quadraticCurveTo(0.3 * k, -0.8 * k, 1.75 * k, 0); s.quadraticCurveTo(0.3 * k, 0.8 * k, -1.6 * k, 0.5 * k); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 8 }); g.rotateX(-Math.PI / 2); return g;
}
// the sails are their own unlit mesh: thin cloth lit like wood turns grey in its own shadow
function sailMesh() {
  const P = [[0.1, 1.0, 0.02], [0.1, 3.1, 0.02], [-1.45, 1.0, 0.02], [0.22, 0.95, -0.02], [0.22, 2.8, -0.02], [1.6, 0.62, -0.02]], C = [0xfffaf0, 0xfffaf0, 0xf3ecdc, 0xf6dc98, 0xf6dc98, 0xe9cc82], c = new THREE.Color(), pos = [], col = [];
  P.forEach((p, i) => { pos.push(...p); c.set(C[i]); col.push(c.r, c.g, c.b); });
  const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); ge.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const m = new THREE.Mesh(ge, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })); m.castShadow = true; return m;
}
function boatParts(stage, slip) {
  const K = kit(), g = K.g, u = new THREE.Group(); g.add(u);
  const slab = (k, h, c, y) => K.add(u, hullGeo(k, h), c, 0, y, 0);
  if (slip) {
    for (const x of [-1, 0, 1]) K.cyl(g, 0.1, 1.7, 0x8a5c34, x, 0.1, 0);
    for (const [x, sd] of [[-0.9, 1], [0.7, 1], [-0.9, -1], [0.7, -1]]) { const p = K.box(g, 0.07, 0.95, 0.07, 0xb07a48, x, 0.42, sd * 0.95); p.rotation.x = -sd * 0.5; }
    u.position.y = 0.2;
  }
  if (stage < 1) return g;
  if (stage === 1) {
    K.box(u, 3.3, 0.1, 0.12, 0x8a5c34, 0.05, 0.06, 0);
    for (let x = -1.3; x <= 1.31; x += 0.43) { const w = 0.62 * (1 - Math.pow((x - 0.1) / 2.0, 2) * 1.6) + 0.05; if (w < 0.15) continue;
      K.box(u, 0.07, 0.06, 2 * w, 0xc99a66, x, 0.13, 0);
      for (const sd of [-1, 1]) { const r = K.box(u, 0.07, 0.55, 0.07, 0xc99a66, x, 0.38, sd * (w + 0.08)); r.rotation.x = sd * 0.3; } }
    const sm = K.box(u, 0.1, 0.7, 0.1, 0x8a5c34, 1.6, 0.36, 0); sm.rotation.z = -0.6; K.box(u, 0.1, 0.55, 0.1, 0x8a5c34, -1.6, 0.3, 0);
    return g;
  }
  slab(1, 0.5, 0x9a6a3e, 0); slab(1.04, 0.07, 0xc99a66, 0.5); slab(0.84, 0.03, 0x6b4226, 0.56);
  for (const x of [-0.9, 0.75]) K.box(u, 0.16, 0.05, x < 0 ? 0.86 : 0.7, 0xc99a66, x, 0.6, 0);
  if (stage >= 3) {
    K.add(u, new THREE.CylinderGeometry(0.05, 0.05, 2.7, 7), 0x8a5c34, 0.15, 1.9, 0);
    K.cyl(u, 0.035, 1.7, 0x8a5c34, -0.65, 0.95, 0, 'x');
    K.box(u, 0.34, 0.2, 0.02, 0xe86a52, 0.34, 3.12, 0);
  }
  return g;
}
const drop = (o) => { if (!o) return; if (o.parent) o.parent.remove(o); o.traverse(m => { if (m.isMesh || m.isSprite) { if (m.geometry) m.geometry.dispose(); if (m.material) m.material.dispose(); } }); };
function sync(force) {
  const s = st(), k = [s.bp, s.stage, s.at].join('|');
  if (k === boatSig && !force) return; boatSig = k;
  drop(boat); boat = null;
  if (!s.bp && s.stage === 0) return;
  if (s.stage < 3) { boat = bake(boatParts(s.stage, true), solidMat()); boat.position.set(ISLE.site.x, A.groundY(ISLE.site.x, ISLE.site.z) + 0.02, ISLE.site.z); }
  else {
    boat = bake(boatParts(3, false), solidMat()); boat.add(sailMesh());
    if (s.at === 'isle') { boat.position.set(ISLE.at.x + BOAT_AT.x, -0.52, ISLE.at.z + BOAT_AT.z); boat.rotation.y = 0.06; }
    else { boat.position.set(ISLE.moor.x, -0.5, ISLE.moor.z); boat.rotation.y = Math.PI; }
  }
  boat.userData.baseY = boat.position.y; A.scene.add(boat);
}
// the build site is solid once the keel is down, until the boat is launched
export function solid(x, z) { const s = A && A.S && A.S.isles; if (!s || s.stage >= 3 || (!s.bp && !s.stage)) return false; return Math.abs(x - ISLE.site.x) < 1.95 && Math.abs(z - ISLE.site.z) < 1.05; }
export function block(np, pos) {
  if (!ready) return;
  if (near(np.x, np.z)) { for (const t of trees) { const dx = np.x - t.x, dz = np.z - t.z, d = Math.hypot(dx, dz); if (d < t.r && d > 1e-4 && Math.hypot(pos.x - t.x, pos.z - t.z) >= t.r - 0.02) { np.x = t.x + dx / d * t.r; np.z = t.z + dz / d * t.r; } } return; }
  if (!solid(np.x, np.z) || solid(pos.x, pos.z)) return;
  if (!solid(np.x, pos.z)) { np.z = pos.z; return; }
  if (!solid(pos.x, np.z)) { np.x = pos.x; return; }
  np.x = pos.x; np.z = pos.z;
}
function doStep() {
  const s = st(), need = ISLE.steps[s.stage]; if (!need || !s.bp) return;
  const have = A.invCount('wood');
  if (have < need.n) { A.toast(`${need.name}: ${need.n} wood. You have ${have}`); return; }
  A.addItem('wood', -need.n); s.stage++;
  // never leave you standing inside it
  const P = A.player.pos; if (s.stage < 3 && solid(P.x, P.z)) P.z = ISLE.site.z + 1.4;
  A.audio.play(s.stage === 3 ? 'levelUp' : 'buy'); A.addXP(s.stage === 3 ? 60 : 20); A.renderHotbar(); A.commit(); sync(true);
  A.toast(s.stage === 3 ? 'Your boat is ready! It’s tied up at the dock' : `${need.name} done! Next: ${ISLE.steps[s.stage].name.toLowerCase()}, ${ISLE.steps[s.stage].n} wood`);
}

// ---------- the island itself: built the first time it's needed ----------
function buildIsle() {
  if (isleG) return;
  const g = isleG = new THREE.Group(); g.name = 'isle';
  // the ground: rings of points from the middle out past the shore, coloured grass, sand and wet sand
  const SEG = 96, pos = [], col = [], idx = [], c = new THREE.Color();
  const rings = (a) => { const gr = grassR(a), s = sandR(a), d = s - gr; return [0, gr * 0.3, gr * 0.6, gr * 0.85, gr - 0.05, gr + 0.14, gr + d * 0.4, gr + d * 0.62, gr + d * 0.8, s, s + 1.6, s + 5]; };
  const NR = rings(0).length;
  let sd = 7; const rn = () => { sd = (sd * 9301 + 49297) % 233280; return sd / 233280; };
  for (let i = 0; i <= SEG; i++) { const a = i / SEG * Math.PI * 2, R = rings(a);
    for (let j = 0; j < NR; j++) { const r = R[j], x = Math.cos(a) * r, z = Math.sin(a) * r;
      pos.push(x, hAt(r, a), z);
      if (j <= 4) c.set('#7cc957'); else if (j <= 7) c.set('#f2dc9b'); else c.set('#d9bf7c');
      col.push(c.r, c.g, c.b); } }
  for (let i = 0; i < SEG; i++) for (let j = 0; j < NR - 1; j++) { const p = i * NR + j, q = (i + 1) * NR + j; idx.push(p, q, p + 1, q, q + 1, p + 1); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setIndex(idx); geo.computeVertexNormals();
  const ground = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true })); ground.receiveShadow = true; ground.position.set(ISLE.at.x, 0, ISLE.at.z); g.add(ground);
  // foam where the water meets the sand
  { const fp = [], fi = []; for (let i = 0; i <= SEG; i++) { const a = i / SEG * Math.PI * 2, gr = grassR(a), s = sandR(a), r = gr + (s - gr) * 0.81; fp.push(Math.cos(a) * (r - 0.18), -0.25, Math.sin(a) * (r - 0.18), Math.cos(a) * (r + 0.3), -0.25, Math.sin(a) * (r + 0.3)); if (i < SEG) fi.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 2, i * 2 + 3, i * 2 + 1); }
    const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(fp, 3)); fg.setIndex(fi);
    const foam = new THREE.Mesh(fg, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide })); foam.position.set(ISLE.at.x, 0, ISLE.at.z); g.add(foam); }
  // the jetty, a worn path up from it, grass patches and flowers: one merged mesh
  const K = kit(), b = K.g;
  for (let i = 0; i < 11; i++) K.box(b, 1.5, 0.08, 0.5, i % 2 ? 0xb07a48 : 0xa87444, 0, JETTY.y - 0.04, JETTY.z0 - 0.25 - i * 0.5);
  for (const dz of [0.4, 2.6, 5.2]) for (const x of [-0.75, 0.75]) K.add(b, new THREE.CylinderGeometry(0.09, 0.09, 1.7, 7), 0x6b4226, x, -0.4, JETTY.z0 - dz);
  K.box(b, 1.4, 0.02, 3.6, 0xe2c48c, 0, 0.065, -(GN - 1.6));
  for (let i = 0; i < 10; i++) { const a = rn() * 6.28, r = rn() * 0.78 * grassR(a), p = K.add(b, new THREE.CylinderGeometry(1.2 + rn() * 1.4, 1.2 + rn() * 1.4, 0.012, 12), i % 2 ? 0x86d152 : 0x8fd85c, Math.cos(a) * r, 0.066, Math.sin(a) * r); p.scale.z = 0.7; }
  for (let i = 0; i < 40; i++) { const a = rn() * 6.28, r = 1.5 + rn() * 0.8 * (grassR(a) - 2), x = Math.cos(a) * r, z = Math.sin(a) * r;
    K.box(b, 0.03, 0.22, 0.03, 0x4f9a3a, x, 0.17, z); K.add(b, new THREE.IcosahedronGeometry(0.09, 0), [0xff7aa8, 0xffd84a, 0xffffff, 0xc39bff][i % 4], x, 0.31, z); }
  const bits = bake(b, solidMat()); bits.position.set(ISLE.at.x, 0, ISLE.at.z); bits.castShadow = false; g.add(bits);
  // trees, palms, bushes, rocks and long grass from the game's own packs
  const put = (kitName, name, lx, lz, s, edge, solidR) => {
    const a = Math.atan2(lz, lx), r = edge ? grassR(a) + 0.8 : Math.min(Math.hypot(lx, lz), grassR(a) - 1.7), x = ISLE.at.x + Math.cos(a) * r, z = ISLE.at.z + Math.sin(a) * r;
    const o = A.place(kitName, name, x, z, { s, r: lx * 2 }); g.add(o); if (solidR) { trees.push({ x, z, r: solidR }); A.occluder(o); } return o; };
  for (const [x, z, n] of [[-9.6, -4.6, 'straight'], [10.2, -6.4, 'bend'], [-7.6, 8.6, 'bend'], [5.4, 10.4, 'straight']]) put('pirate', 'palm-detailed-' + n, x, z, 1, true, 0.4);
  for (const [x, z] of [[-6.2, -6.8], [-4.4, -9.2], [7.6, -3.4], [-8.8, 2.2], [2.2, 8.8]]) put('nature', 'tree_default', x, z, 1.15, false, 0.55);
  for (let i = 0; i < 22; i++) { const a = rn() * 6.28, r = 2 + rn() * 0.74 * grassR(a); put('nature', 'grass_large', Math.cos(a) * r, Math.sin(a) * r, 1.3); }
  for (const [x, z] of [[-2.4, 5.6], [6.4, 6.2], [-5.8, -1.2], [4.6, -7.6]]) put('nature', 'plant_bush', x, z, 1.1);
  for (const [x, z] of [[9.4, 5.6], [-10.2, -0.6]]) put('nature', 'rock_largeA', x, z, 0.9, true, 0.8);
  A.scene.add(g);
  // the sea under it: the game's own sea, a second time
  const sea = A.sea(); if (sea) { sea2 = new THREE.Mesh(sea.geometry, sea.material); sea2.receiveShadow = true; sea2.scale.set(1.4, 1, 1.4); sea2.position.set(ISLE.at.x, 0, ISLE.at.z + 38 * 1.4); A.scene.add(sea2); }
}
// where the wild crops and the cows may not stand: the path and the trees
const clearSpot = (x, z) => grass(x, z, 1.6) && trees.every(t => Math.hypot(t.x - x, t.z - z) > t.r + 0.7) && !(Math.abs(x - ISLE.at.x) < 1.3 && z < ISLE.at.z - GN + 4.2);
export function free(x, z) { return grass(x, z, 0.5) && trees.every(t => Math.hypot(t.x - x, t.z - z) > t.r + 0.25) && !cropAt(x, z, 0.7); }

// ---------- the wild crops: three a day, sparkling; the first pick finds the crop types ----------
const today = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
function growCrops() {
  const s = st(), day = today(); if (s.crops && s.crops.day === day) return;
  let sd = 0; for (const ch of day) sd = (sd * 31 + ch.charCodeAt(0)) % 233280; const rn = () => { sd = (sd * 9301 + 49297) % 233280; return sd / 233280; };
  const at = [];
  for (let i = 0; i < ISLE.cropsPerDay; i++) {
    let v = ['silver', 'gold', 'rainbow'][i];
    if (s.found) { const r = rn(); v = r < ISLE.later.silver ? 'silver' : r < ISLE.later.silver + ISLE.later.gold ? 'gold' : 'rainbow'; }
    for (let t = 0; t < 60; t++) { const a = rn() * 6.283, r = 2.5 + rn() * 7, x = Math.round((ISLE.at.x + Math.cos(a) * r) * 10) / 10, z = Math.round((ISLE.at.z + Math.sin(a) * r) * 10) / 10;
      if (clearSpot(x, z) && at.every(o => Math.hypot(o[0] - x, o[1] - z) > 3)) { at.push([x, z, v]); break; } }
  }
  s.crops = { day, at }; A.commit();
}
const cropAt = (x, z, r) => { const c = A.S.isles && A.S.isles.crops; return !!c && c.at.some(o => Math.hypot(o[0] - x, o[1] - z) < r); };
let sparkTex = null;
function drawCrops() {
  const s = st(), k = s.crops ? s.crops.day + s.crops.at.map(o => o.join(',')).join(';') : '';
  if (k === cropSig) return;
  const g = new THREE.Group(); let all = true;
  if (!sparkTex) { const cv = document.createElement('canvas'); cv.width = cv.height = 96; const k2 = cv.getContext('2d'); k2.fillStyle = '#fff6b0'; k2.strokeStyle = '#2b2140'; k2.lineWidth = 4; k2.lineJoin = 'round';
    const star = (cx, cy, r) => { k2.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, rr = i % 2 ? r * 0.35 : r; k2.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } k2.closePath(); k2.stroke(); k2.fill(); };
    star(40, 52, 30); star(74, 26, 15); sparkTex = new THREE.CanvasTexture(cv); sparkTex.colorSpace = THREE.SRGBColorSpace; }
  for (const [x, z, v] of (s.crops ? s.crops.at : [])) {
    const m = A.wildCrop(ISLE.crop, v); if (!m) { all = false; continue; }
    const o = new THREE.Group(); o.position.set(x, A.groundY(x, z) + 0.02, z); m.scale.multiplyScalar(1.25); o.add(m);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: sparkTex, transparent: true, depthTest: false })); sp.scale.setScalar(0.4); sp.position.y = 0.95; sp.renderOrder = 8; sp.userData.spark = true; o.add(sp);
    g.add(o);
  }
  if (cropG) { A.scene.remove(cropG); cropG.traverse(m => { if (m.isSprite) m.material.dispose(); }); }
  cropG = g; A.scene.add(g); if (all) cropSig = k;
}
function pickCrop(i) {
  const s = st(), c = s.crops && s.crops.at[i]; if (!c) return;
  const item = A.cropItem(ISLE.crop) + '_' + c[2];
  s.crops.at.splice(i, 1); A.addItem(item, 1); A.addXP(10); A.audio.play('harvest'); A.renderHotbar();
  const first = !s.found; s.found = true; A.commit(); drawCrops();
  if (first) openCard('types'); else A.toast(`+1 ${c[2]} ${ISLE.crop}`);
}

// ---------- sailing: the screen washes sea-blue, and you step off at the other end ----------
function sail(dest) {
  if (sailing) return; closeChart();
  sailing = { dest, t: 0, moved: false }; A.dlg.open = true; A.setUse(null); fadeEl.classList.add('on'); A.audio.shipBell();
}
function tickSail(dt) {
  const q = sailing; if (!q) return; q.t += dt;
  if (!q.moved && q.t > 0.55) {
    q.moved = true; const s = st(), p = landing(q.dest);
    s.at = q.dest; if (q.dest === 'isle') { buildIsle(); growCrops(); }
    A.player.pos.set(p.x, 0, p.z); A.player.yaw = p.yaw; A.player.faceYaw = null; A.player.walkTo = null; A.snapCamera(); A.commit(); sync(true); show();
  }
  if (q.t > 1.15) { fadeEl.classList.remove('on'); sailing = null; A.dlg.open = false; A.toast(q.dest === 'isle' ? ISLE.name : 'Home again'); }
}
function show() {
  const here = on(); if (here) buildIsle();
  if (isleG) isleG.visible = here; if (sea2) sea2.visible = here; if (cropG) cropG.visible = here;
}

// ---------- every frame ----------
const _v = { p: null };
export function frame(dt, el) {
  if (!ready) return;
  const s = st(), P = A.player.pos, here = on();
  tickSail(dt);
  secT -= dt;
  if (secT <= 0) { secT = 0.5; sync(); show(); if (here) { growCrops(); drawCrops(); } if (!s.news && s.due && !here && A.lotOwned('back1') && !A.busy() && !A.cardBusy() && !card) openCard('news'); }
  if (boat && s.stage >= 3) { boat.position.y = boat.userData.baseY + Math.sin(el * 1.3) * 0.04; boat.rotation.z = Math.sin(el * 0.9) * 0.025; }
  if (cropG && here) cropG.children.forEach((g, i) => { const sp = g.children.find(o => o.userData.spark); if (sp) { sp.position.y = 0.95 + Math.sin(el * 2.2 + i) * 0.06; sp.material.opacity = 0.65 + Math.sin(el * 3.1 + i * 2) * 0.35; } });
  // the wood count over the build site
  let showTag = false;
  if (s.bp && s.stage < 3 && !here && !A.busy() && !modal()) {
    const d = Math.hypot(P.x - ISLE.site.x, P.z - ISLE.site.z);
    if (d < 10) { showTag = true; const need = ISLE.steps[s.stage], html = `${A.svg('wood', '#2b2140', 18, 2.4)} ${Math.min(A.invCount('wood'), need.n)}/${need.n}`;
      if (tag._h !== html) { tag._h = html; tag.innerHTML = html; }
      if (!_v.p) _v.p = new THREE.Vector3();
      _v.p.set(ISLE.site.x, s.stage === 0 ? 1.3 : 1.7, ISLE.site.z).project(A.camera);
      tag.style.left = ((_v.p.x * 0.5 + 0.5) * innerWidth) + 'px'; tag.style.top = ((-_v.p.y * 0.5 + 0.5) * innerHeight) + 'px'; tag.style.visibility = _v.p.z < 1 ? 'visible' : 'hidden'; }
  }
  tag.hidden = !showTag;
}

// ---------- the action button ----------
export function pickUse() {
  if (!ready || A.busy() || modal()) return null;
  const s = st(), P = A.player.pos;
  if (on()) {
    if (s.crops) for (let i = 0; i < s.crops.at.length; i++) { const [x, z] = s.crops.at[i]; if (Math.hypot(P.x - x, P.z - z) < 1.3) return { kind: 'collect', key: 'islecrop' + i, icon: 'crop', label: 'Pick', go: () => pickCrop(i) }; }
    if (s.stage >= 3 && jetty(P.x - ISLE.at.x, P.z - ISLE.at.z, 0.2) && P.z < ISLE.at.z + JETTY.z0 - 1.2) return { kind: 'collect', key: 'sailhome', icon: 'boat', label: 'Sail', go: openChart };
    return null;
  }
  if (s.stage >= 3) { if (s.at === 'home' && A.onDock(P.x, P.z) && Math.abs(P.z - ISLE.moor.z) < 2.2) return { kind: 'collect', key: 'sail', icon: 'boat', label: 'Sail', go: openChart }; return null; }
  if (!s.bp) return null;
  const dx = Math.max(0, Math.abs(P.x - ISLE.site.x) - 1.95), dz = Math.max(0, Math.abs(P.z - ISLE.site.z) - 1.05);
  if (Math.hypot(dx, dz) > 1.5) return null;
  return { kind: 'collect', key: 'boatbuild' + s.stage, icon: A.invCount('wood') >= ISLE.steps[s.stage].n ? 'wood' : 'boat', label: A.invCount('wood') >= ISLE.steps[s.stage].n ? 'Build' : 'Boat', go: doStep };
}
let ray = null;
export function tap(x, y) {
  if (!ready || !boat || A.busy() || modal()) return false;
  const s = st(), P = A.player.pos; if (Math.hypot(P.x - boat.position.x, P.z - boat.position.z) > 7) return false;
  if (!ray) ray = { r: new THREE.Raycaster(), n: new THREE.Vector2() };
  ray.n.set(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1); ray.r.setFromCamera(ray.n, A.camera);
  if (!ray.r.intersectObject(boat, false)[0]) return false;
  if (s.stage >= 3) openChart(); else doStep();
  return true;
}

// ---------- the cards: news from the ship, and the crop types you found ----------
function shut(ev) { for (const e of ['pointerdown', 'pointerup', 'pointermove', 'touchstart']) ev.addEventListener(e, x => x.stopPropagation()); }
function openCard(kind) {
  if (card) return;
  const el = document.createElement('div'); el.id = 'isleCard'; document.body.appendChild(el); shut(el); card = { el, kind }; A.dlg.open = true; A.setUse(null);
  const ic = A.cropIcon[A.cropItem(ISLE.crop)] || '';
  el.innerHTML = kind === 'news'
    ? `<div class="cd" role="dialog" aria-labelledby="isleH"><span class="tg">News from the ship</span><div class="pic"><img src="./assets/ui/isle-pasture.jpg" alt=""></div><h2 id="isleH">The ship spotted an island!</h2><p>Build a boat to sail there</p><button class="go" data-ok>Nice!</button></div>`
    : `<div class="cd" role="dialog" aria-labelledby="isleH"><span class="tg">${ISLE.name}</span><div class="trio"><div class="m s"><img src="${ic}" alt=""></div><div class="m g"><img src="${ic}" alt=""></div><div class="m r"><span style="-webkit-mask-image:url(${ic});mask-image:url(${ic})"></span><img src="${ic}" alt=""></div></div><h2 id="isleH">New crop types found!</h2><p>Silver, gold and rainbow crops can now grow at home</p><button class="go" data-ok>Nice!</button></div>`;
  el.addEventListener('click', (e) => { if (e.target.closest('[data-ok]')) closeCard(); });
  A.audio.play('levelUp');
}
function closeCard() {
  if (!card) return; const kind = card.kind; card.el.remove(); card = null; A.dlg.open = false; A.audio.play('popClose');
  if (kind === 'news') { const s = st(); s.news = true; A.commit(); A.toast('Nell sells the boat blueprint'); }
}

// ---------- the sea chart ----------
function openChart() {
  if (chart || sailing) return;
  const s = st(), dest = s.at === 'isle' ? 'home' : 'isle';
  const el = document.createElement('div'); el.id = 'isleChart'; document.body.appendChild(el); shut(el); chart = { el }; A.dlg.open = true; A.setUse(null);
  el.innerHTML = `<div class="ch" role="dialog" aria-labelledby="chartH"><div class="hd"><h2 id="chartH">Sea chart</h2><button class="x" data-x aria-label="Close">✕</button></div>
    <div class="sea"><svg viewBox="0 0 366 392" preserveAspectRatio="none" aria-hidden="true"><path d="M104 290 C150 240 190 190 232 150" fill="none" stroke="#fffdf5" stroke-width="4" stroke-dasharray="3 10" stroke-linecap="round"/></svg>
    <button class="is home${dest === 'home' ? ' on' : ''}" data-to="home"><span class="p"><img src="./assets/ui/isle-home.jpg" alt=""></span><span class="lb">Home</span></button>
    <button class="is isle${dest === 'isle' ? ' on' : ''}" data-to="isle"><span class="p"><img src="./assets/ui/isle-pasture-top.jpg" alt=""></span><span class="lb">${ISLE.name}</span></button>
    <span class="me ${s.at === 'isle' ? 'isle' : 'home'}">${A.svg('boat', '#2b2140', 22, 2.2)}</span></div>
    <button class="go" data-to="${dest}">Sail ${dest === 'home' ? 'home' : 'to ' + ISLE.name}</button></div>`;
  el.addEventListener('click', (e) => {
    if (e.target === el || e.target.closest('[data-x]')) { closeChart(); return; }
    const b = e.target.closest('[data-to]'); if (b && b.dataset.to === dest) sail(dest);
  });
  A.audio.play('popOpen');
}
function closeChart() { if (!chart) return; chart.el.remove(); chart = null; A.dlg.open = false; A.audio.play('popClose'); }

// ---------- pictures and styles ----------
let bpPic = null;
function blueprintPicture() {
  if (bpPic) return bpPic;
  const c = document.createElement('canvas'); c.width = c.height = 128; const k = c.getContext('2d'); k.lineJoin = 'round'; k.lineCap = 'round';
  k.strokeStyle = '#2b2140'; k.lineWidth = 6; k.fillStyle = '#4a8fd6'; k.beginPath(); k.roundRect(14, 20, 100, 88, 10); k.fill(); k.stroke();
  k.strokeStyle = '#ffffff'; k.lineWidth = 4; k.beginPath(); k.moveTo(64, 32); k.lineTo(64, 78); k.moveTo(64, 36); k.lineTo(92, 74); k.lineTo(64, 74); k.moveTo(58, 46); k.lineTo(40, 74); k.lineTo(58, 74); k.closePath(); k.stroke();
  k.beginPath(); k.moveTo(28, 82); k.lineTo(100, 82); k.lineTo(90, 96); k.lineTo(38, 96); k.closePath(); k.stroke();
  return (bpPic = c.toDataURL());
}
function buildUI() {
  const el = document.createElement('style');
  el.textContent = `
#isleFade { position: fixed; inset: 0; z-index: 30; background: #8fd0ee; opacity: 0; pointer-events: none; transition: opacity .4s ease; } #isleFade.on { opacity: 1; pointer-events: auto; }
#isleCard, #isleChart { position: fixed; inset: 0; z-index: 21; background: rgba(43,33,64,.35); display: flex; align-items: center; justify-content: center; padding: 12px; box-sizing: border-box; font-family: Fredoka, system-ui, sans-serif; color: #2b2140; }
#isleChart { align-items: flex-end; padding-bottom: calc(14px + env(safe-area-inset-bottom)); }
#isleCard .cd { width: 100%; max-width: 342px; background: #fffdf5; border: 3px solid #2b2140; border-radius: 24px; box-shadow: 0 6px 0 rgba(43,33,64,.25); padding: 18px 16px 16px; box-sizing: border-box; text-align: center; }
#isleCard h2 { margin: 10px 0 4px; font-size: 24px; line-height: 1.15; } #isleCard p { margin: 0 0 14px; font-size: 16px; font-weight: 500; color: #54496b; }
#isleCard .tg { display: inline-block; background: #ffe08a; border: 2px solid #2b2140; border-radius: 999px; padding: 2px 12px; font-weight: 700; font-size: 14px; }
#isleCard .pic { width: 150px; height: 150px; border-radius: 50%; border: 3px solid #2b2140; overflow: hidden; margin: 12px auto 0; background: #bfe3f5; } #isleCard .pic img { width: 100%; height: 100%; display: block; }
#isleCard .go, #isleChart .go { height: 52px; border-radius: 14px; border: 2px solid #2b2140; font: 700 20px Fredoka, system-ui, sans-serif; color: #2b2140; background: #7cc957; width: 100%; box-shadow: 0 3px 0 rgba(43,33,64,.3); }
#isleCard .trio { display: flex; gap: 8px; justify-content: center; margin-top: 12px; }
#isleCard .m { width: 92px; height: 92px; border-radius: 18px; border: 3px solid #2b2140; display: flex; align-items: center; justify-content: center; position: relative; overflow: hidden; box-sizing: border-box; } #isleCard .m img { width: 74px; height: 74px; position: relative; }
#isleCard .m.s { background: #eef3f8; } #isleCard .m.s img { filter: grayscale(1) brightness(1.25); }
#isleCard .m.g { background: #fff3c4; } #isleCard .m.g img { filter: sepia(1) saturate(5) hue-rotate(-12deg) brightness(1.12); }
#isleCard .m.r { background: #f3ecff; } #isleCard .m.r span { position: absolute; left: 6px; top: 6px; width: 74px; height: 74px; background: linear-gradient(135deg, #ff5a5a, #ffb03a, #ffe84a, #5fd16a, #4aa8ff, #a56bff); -webkit-mask-size: contain; mask-size: contain; -webkit-mask-repeat: no-repeat; mask-repeat: no-repeat; } #isleCard .m.r img { filter: grayscale(1) brightness(1.3); mix-blend-mode: multiply; }
#isleChart .ch { width: 100%; max-width: 420px; background: #f6e7c4; border: 3px solid #2b2140; border-radius: 22px; box-shadow: 0 6px 0 rgba(43,33,64,.25); padding: 12px; box-sizing: border-box; }
#isleChart .hd { display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; } #isleChart h2 { margin: 0; font-size: 21px; }
#isleChart .x { width: 44px; height: 44px; border-radius: 50%; border: 2px solid #2b2140; background: #fff; font-size: 18px; font-weight: 700; color: #2b2140; padding: 0; }
#isleChart .sea { position: relative; height: min(392px, 48vh); border-radius: 14px; border: 2px solid #2b2140; background: #8fd0ee; overflow: hidden; margin-bottom: 10px; } #isleChart .sea svg { position: absolute; inset: 0; width: 100%; height: 100%; }
#isleChart .is { position: absolute; background: none; border: 0; padding: 0; text-align: center; font: 700 14px Fredoka, system-ui, sans-serif; color: #2b2140; transform: translate(-50%, -50%); }
#isleChart .is .p { display: block; border-radius: 50%; border: 3px solid #2b2140; overflow: hidden; margin: 0 auto 3px; background: #f2dfa6; } #isleChart .is .p img { width: 100%; height: 100%; display: block; }
#isleChart .is.home { left: 25%; top: 76%; } #isleChart .is.home .p { width: 104px; height: 104px; } #isleChart .is.isle { left: 67%; top: 32%; } #isleChart .is.isle .p { width: 132px; height: 132px; }
#isleChart .is.on .p { border-color: #2f7d32; box-shadow: 0 0 0 4px #7cc957; }
#isleChart .lb { display: inline-block; background: #fffdf5; border: 2px solid #2b2140; border-radius: 999px; padding: 0 9px; }
#isleChart .me { position: absolute; width: 38px; height: 38px; border-radius: 50%; background: #ffe08a; border: 2px solid #2b2140; display: flex; align-items: center; justify-content: center; transform: translate(-50%, -50%); box-shadow: 0 2px 0 rgba(43,33,64,.3); } #isleChart .me.home { left: 44%; top: 62%; } #isleChart .me.isle { left: 49%; top: 44%; }`;
  document.head.appendChild(el);
  tag = document.createElement('div'); tag.className = 'cabTag'; tag.hidden = true; tag.setAttribute('aria-hidden', 'true'); document.body.appendChild(tag);
  fadeEl = document.createElement('div'); fadeEl.id = 'isleFade'; fadeEl.setAttribute('aria-hidden', 'true'); document.body.appendChild(fadeEl);
}

// ---------- debug (Settings, debug mode) and tests ----------
export function debugDo(k) {
  const s = st();
  if (k === 'news') { s.news = false; s.due = true; A.toast('Islands: the news card comes up when you’re free'); }
  if (k === 'kit') { s.news = true; s.due = true; if (s.stage < 3) s.bp = true; A.addItem('wood', 40); A.toast('Boat test: blueprint and 40 wood. Build it right of the dock'); }
  if (k === 'boat') { s.news = true; s.bp = true; s.stage = 3; s.at = on() ? 'isle' : 'home'; A.toast('Islands: your boat is at the dock'); }
  if (k === 'go') { s.news = true; s.bp = true; s.stage = 3; boatSig = ''; sync(true); sail(s.at === 'isle' ? 'home' : 'isle'); }
  if (k === 'crops') { s.crops = null; cropSig = ''; if (on()) { growCrops(); drawCrops(); } A.toast('Islands: new wild crops'); }
  if (k === 'types') { s.found = !s.found; A.toast(s.found ? 'Crop types: silver, gold and rainbow grow at home' : 'Crop types: not found yet'); }
  if (k === 'reset') { if (card) closeCard(); closeChart(); const here = on(); A.S.isles = fresh(); cropSig = ''; if (here) { const p = landing('home'); A.player.pos.set(p.x, 0, p.z); A.snapCamera(); } A.toast('Islands: started over'); }
  boatSig = ''; A.renderHotbar(); A.commit(); sync(true); show();
}
export const debug = () => ({ ready, on: on(), busy: A.busy(), cardBusy: A.cardBusy(), meadow: A.lotOwned('back1'), ...st(), card: card ? card.kind : null, chart: !!chart, sailing: !!sailing, built: !!isleG, trees: trees.length, jetty: { x: ISLE.at.x, z0: ISLE.at.z + JETTY.z0, z1: ISLE.at.z + JETTY.z1 }, boatAt: boat ? [+boat.position.x.toFixed(2), +boat.position.z.toFixed(2)] : null, wood: A.invCount('wood'), tris: boat ? boat.geometry.attributes.position.count / 3 : 0 });
export { doStep, openChart, closeChart, openCard, closeCard, sail, pickCrop, sandR, grassR };
