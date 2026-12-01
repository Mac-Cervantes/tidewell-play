// CABIN: your house, a one-room log cabin you build yourself (Mac, Nov 23-30; Homestead page of the Design canvas).
// "it just seems as the character is sleeping out in the wilderness without a tent, without a house."
// - Nell sells the cabin blueprint. Place it on your home land like the cow pen: a see-through outline in front of you.
// - Four steps: foundation (10 stone), log walls (10 wood), roof (15 wood), windows and door (20 wood), with an hour's
//   wait after each of the first three ("10 10 15 20 plus an hours in between"). Scaffolding stands while you wait and a
//   clock shows when you walk up (timer mockup C).
// - Stone: pebbles on the beach, picked up by hand, and breaking rocks in your lots ("both"). Like driftwood, pebbles start
//   when the blueprint is bought and sparkle until your first pickup (the blueprint rule). Wood is pen.js's.
// - Looks: roof (planks, tiles, thatch) and chimney (stone, brick, cobble, white), "mix and match", any colour once you own
//   the style ("each can be different colors depending on players picks"). Styles are "bought from Nell" (her House tab);
//   you change them at the cabin (picker mockup 1).
// - Lean on the door of the finished cabin to walk in: one room, for show only for now (cabinroom.js).
// The save is S.cabin. main.js hooks are marked CABIN. The cabin is one merged mesh, so it costs one draw.
import { ITEMS, STORE } from './data.js';
import { createRoom } from './cabinroom.js';

export const CABIN = {
  level: 3, blueprint: 200,
  waitHours: 1,
  steps: [{ item: 'stone', n: 10, name: 'Foundation' }, { item: 'wood', n: 10, name: 'Log walls' }, { item: 'wood', n: 15, name: 'Roof' }, { item: 'wood', n: 20, name: 'Windows and door' }],
  pebblesPerDay: 4,
  stone: { small: 1, big: 3 },   // from a small rock (shovel) and a boulder (pickaxe)
  roofs: { planks: { name: 'Plank roof', price: 0, color: '#4f7a5e' }, tiles: { name: 'Tile roof', price: 150, color: '#c8443a' }, thatch: { name: 'Thatch roof', price: 400, color: '#e2c26a' } },
  chims: { stone: { name: 'Stone chimney', price: 0, color: '#9a9aa6' }, brick: { name: 'Brick chimney', price: 150, color: '#b5523c' }, cobble: { name: 'Cobble chimney', price: 300, color: '#b9b2a4' }, white: { name: 'White chimney', price: 400, color: '#f4efe6' } },
  roofColors: ['#4f7a5e', '#c8443a', '#e8a24a', '#e2c26a', '#4f7fbf', '#7a5fb0', '#8a5c34', '#f4efe6', '#55556a'],
  chimColors: ['#9a9aa6', '#b5523c', '#b9b2a4', '#f4efe6', '#55556a', '#c9a26a', '#7fa7c9', '#8a5c34'],
  W: 3.4, D: 3.0, cw: 4, cd: 5,   // the walls, and the squares of ground it takes (4 wide, 5 deep: chimney behind, step in front)
};
const H = 3600e3;
let A = null, THREE = null, ready = false;
let model = null, scaf = null, ghostG = null, pebG = null, tag = null, card = null, look = null, sig = '', pebSig = '', secT = 0, place = null, fade = 1;

ITEMS.stone = { name: 'Stone', kind: 'wood', rarity: 'common', price: 0 };   // 'wood' = building stuff: in the bag, not for selling
STORE.house = STORE.house || { label: 'House', items: {} };

const fresh = () => ({ v: 1, bp: false, at: null, stage: 0, readyAt: 0, roof: 'planks', roofC: null, chim: 'stone', chimC: null, roofs: ['planks'], chims: ['stone'], peb: null, pebSeen: false });
export const st = () => { const S = A.S; if (!S.cabin || S.cabin.v !== 1) S.cabin = fresh(); return S.cabin; };
const has = () => !!A && !!A.S && !!A.S.cabin && !!A.S.cabin.at;
const ctr = () => { const a = A.S.cabin.at; return { x: a[0] + CABIN.cw / 2, z: a[1] + 2.3 }; };
const waitMs = () => (A.settings.debug && A.settings.fastCrops ? 20e3 : CABIN.waitHours * H);
const waiting = () => { const s = st(); return s.stage > 0 && s.stage < 4 && Date.now() < s.readyAt; };
const step = () => CABIN.steps[st().stage] || null;
const roofColor = (s = st()) => s.roofC || CABIN.roofs[s.roof].color;
const chimColor = (s = st()) => s.chimC || CABIN.chims[s.chim].color;

export function init(api) {
  A = api; THREE = api.THREE;
  Object.assign(A.ICON, {
    stone: '<path d="M4 16l3-8 6-3 6 4 1 7-5 4H8z"/><path d="M7 8l5 4 7-3M12 12l-1 8"/>',
    cabin: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  });
}
export function start() {
  if (!A || ready) return;
  addShopItems(); buildUI();
  ready = true; sync(true);
}

// ---------- Nell's House tab ----------
function addShopItems() {
  const items = STORE.house.items, S = () => st(), img = (src) => `<img src="${src}" alt="">`;
  const got = () => S().bp || !!S().at;
  items.cabinbp = { pic: () => img(blueprintPicture()),
    info: () => ({ name: 'Cabin blueprint', price: CABIN.blueprint, level: CABIN.level, own: got(), once: true, blurb: 'Your own log cabin. Build it with stone and wood' }),
    can: () => '', give: () => { S().bp = true; sig = ''; A.toast('Cabin blueprint: find a grassy spot and tap Place cabin. Look for pebbles on the beach!'); } };
  for (const [kind, table, list, word] of [['roof', CABIN.roofs, 'roofs', 'roof'], ['chim', CABIN.chims, 'chims', 'chimney']]) for (const id of Object.keys(table)) {
    const t = table[id];
    items[kind + '_' + id] = { pic: () => img(kind === 'roof' ? roofPicture(id, t.color) : chimPicture(id, t.color)),
      info: () => ({ name: t.name, price: t.price, level: CABIN.level, own: S()[list].includes(id), once: true, blurb: got() ? `Pick its color at your cabin` : 'After the cabin blueprint' }),
      can: () => (got() ? '' : 'Buy the cabin blueprint first'),
      give: () => { const s = S(); s[list] = [...s[list], id]; s[kind] = id; s[kind + 'C'] = null; sig = ''; A.toast(s.stage >= 3 ? `${t.name}: it’s on your cabin` : `${t.name}: it goes on when your cabin has its ${word}`); } };
  }
}

// ---------- where it stands ----------
const rel = (x, z) => { const c = ctr(); return { x: x - c.x, z: z - c.z }; };
export function taken(cx, cz) { if (!has()) return false; const a = A.S.cabin.at; return cx >= a[0] && cx < a[0] + CABIN.cw && cz >= a[1] && cz < a[1] + CABIN.cd; }
// the walls (and the scaffolding in front while it's up): for you, pets and animals
export function solid(x, z) {
  if (!has() || A.S.cabin.stage < 1) return false;
  const r = rel(x, z); return Math.abs(r.x) < 2.05 && r.z > -2.3 && r.z < (waiting() ? 2.2 : 1.78);
}
export function block(np, pos) {
  if (!ready || !has()) return;
  if (!solid(np.x, np.z) || solid(pos.x, pos.z)) return;
  { const r = rel(pos.x, pos.z); if (A.S.cabin.stage >= 4 && inState === 'out' && Math.abs(r.x - 0.55) < 0.6 && r.z > 1.7 && np.z < pos.z && !A.busy() && !card && !look) leaning = true; }   // leaning on the door
  if (!solid(np.x, pos.z)) { np.z = pos.z; return; }
  if (!solid(pos.x, np.z)) { np.x = pos.x; return; }
  np.x = pos.x; np.z = pos.z;
}
const dist = () => { const r = rel(A.player.pos.x, A.player.pos.z); return Math.hypot(Math.max(0, Math.abs(r.x) - 2.05), Math.max(0, -2.3 - r.z, r.z - 1.78)); };

// ---------- the model ----------
// Built as a tree of little boxes and logs like the mockups, then baked into one mesh with a colour per corner.
const hex = (c) => (typeof c === 'string' ? parseInt(c.slice(1), 16) : c);
const shade = (c, f) => { const n = hex(c), k = (v) => Math.max(0, Math.min(255, Math.round(v * f))); return (k(n >> 16 & 255) << 16) | (k(n >> 8 & 255) << 8) | k(n & 255); };
export function kit() {
  const g = new THREE.Group();
  const add = (p, geo, c, x, y, z) => { const m = new THREE.Mesh(geo); m.userData.c = hex(c); m.position.set(x, y, z); p.add(m); return m; };
  const box = (p, w, h, d, c, x, y, z) => add(p, new THREE.BoxGeometry(w, h, d), c, x, y, z);
  const cyl = (p, r, len, c, x, y, z, ax) => { const m = add(p, new THREE.CylinderGeometry(r, r, len, 7), c, x, y, z); if (ax === 'x') m.rotation.z = Math.PI / 2; else m.rotation.x = Math.PI / 2; return m; };
  return { g, add, box, cyl };
}
export function bake(root, mat) {
  root.updateMatrixWorld(true);
  const pos = [], nor = [], col = [], c = new THREE.Color();
  root.traverse(m => {
    if (!m.isMesh) return;
    const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone(); g.applyMatrix4(m.matrixWorld); c.set(m.userData.c);
    const p = g.attributes.position.array, n = g.attributes.normal.array;
    for (let i = 0; i < p.length; i += 3) { pos.push(p[i], p[i + 1], p[i + 2]); nor.push(n[i], n[i + 1], n[i + 2]); col.push(c.r, c.g, c.b); }
    g.dispose(); m.geometry.dispose();
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const mesh = new THREE.Mesh(geo, mat); mesh.castShadow = !mat.transparent || mat.opacity > 0.9; mesh.receiveShadow = mesh.castShadow;
  return mesh;
}
export const solidMat = () => new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
const drop = (o) => { if (!o) return; A.scene.remove(o); o.traverse(m => { if (m.isMesh || m.isSprite) { if (m.isMesh && m.geometry) m.geometry.dispose(); if (m.material && !m.material.userData.keep) m.material.dispose(); } }); };

function roofParts(K, p, half, len, rise, y, c, style) {
  const q = new THREE.Group(), trim = shade(c, 0.78), hw = half + 0.35, sl = Math.hypot(hw, rise), a = Math.atan2(rise, hw), th = style === 'thatch' ? 0.3 : 0.14;
  for (const sx of [1, -1]) {
    K.box(q, sl + 0.08, th, len + 0.7, c, sx * hw / 2, rise / 2, 0).rotation.z = -sx * a;
    if (style === 'planks') for (let k = 1; k < 4; k++) K.box(q, 0.06, 0.03, len + 0.72, trim, sx * hw * k / 4, rise * (1 - k / 4) + 0.09, 0).rotation.z = -sx * a;
    if (style === 'tiles') { const R = 5, Cn = 7, tw = (len + 0.7) / Cn;
      for (let i = 0; i < R; i++) for (let j = 0; j < Cn + (i % 2); j++) {
        const f = (i + 0.5) / R; let zz = -(len + 0.7) / 2 + tw * (j + 0.5) - (i % 2 ? tw / 2 : 0), w2 = tw - 0.04;
        if (i % 2 && (j === 0 || j === Cn)) { w2 = tw / 2 - 0.04; zz += (j === 0 ? tw / 4 : -tw / 4); }
        K.box(q, sl / R + 0.02, 0.06, w2, (i + j) % 2 ? c : trim, sx * hw * f, rise * (1 - f) + 0.1, zz).rotation.z = -sx * a;
      } }
    if (style === 'thatch') for (let k = 0; k < 3; k++) K.box(q, sl * (1 - k * 0.3), 0.1, len + 0.5 - k * 0.1, k % 2 ? trim : c, sx * hw * (0.5 - k * 0.15), rise * (0.5 + k * 0.15) + 0.16 + k * 0.05, 0).rotation.z = -sx * a;
  }
  K.box(q, style === 'thatch' ? 0.4 : 0.2, style === 'thatch' ? 0.22 : 0.12, len + 0.74, trim, 0, rise + (style === 'thatch' ? 0.14 : 0.05), 0);
  for (const sz of [1, -1]) {   // the gable ends
    const sh = new THREE.Shape(); sh.moveTo(-half, 0); sh.lineTo(0, rise * half / hw + 0.02); sh.lineTo(half, 0); sh.closePath();
    K.add(q, new THREE.ExtrudeGeometry(sh, { depth: 0.1, bevelEnabled: false }), 0xb07a48, 0, 0, sz * len / 2 - 0.05);
    for (let k = -2; k <= 2; k++) { const hgt = (rise * half / hw) * (1 - Math.abs(k) * 0.36 / half) - 0.04; if (hgt > 0.1) K.box(q, 0.03, hgt, 0.02, 0x8a5c34, k * 0.36, hgt / 2, sz * (len / 2 + 0.06)); }
  }
  q.position.y = y - 0.06; p.add(q);
}
function chimneyParts(K, g, ch, style, color, capped) {
  const cx = 0.9, bz = -(CABIN.D / 2 + 0.42), c = hex(color);
  const base = style === 'brick' ? 0xe6dccb : c;
  K.box(g, 0.9, ch, 0.62, base, cx, ch / 2, bz);
  if (capped) K.box(g, 1.0, 0.14, 0.72, style === 'white' ? 0xc8443a : shade(c, 0.74), cx, ch + 0.02, bz);
  if (style === 'stone' || style === 'white') { const hi = shade(c, style === 'white' ? 0.93 : 1.17), lo = shade(c, style === 'white' ? 0.93 : 0.86);
    for (let i = 0; 0.3 + i * 0.6 < ch - 0.2; i++) K.box(g, 0.4, 0.3, 0.66, i % 2 ? lo : hi, cx + (i % 2 ? -0.2 : 0.2), 0.3 + i * 0.6, bz); }
  if (style === 'brick') { const b1 = c, b2 = shade(c, 0.88);
    for (let i = 0; i * 0.24 + 0.14 < ch - 0.1; i++) { const y = 0.14 + i * 0.24, off = i % 2 ? 0.24 : 0;
      for (let k = -1; k <= 1; k++) { const bx = cx + k * 0.46 + off - 0.12, lo = Math.max(bx - 0.21, cx - 0.47), hi = Math.min(bx + 0.21, cx + 0.47); if (hi - lo > 0.08) K.box(g, hi - lo, 0.19, 0.66, (i + k) % 3 ? b1 : b2, (lo + hi) / 2, y, bz); }
      for (let k = 0; k < 2; k++) { const zc = bz - 0.16 + k * 0.32 + (i % 2 ? 0.08 : -0.08); K.box(g, 0.94, 0.19, 0.27, (i + k) % 2 ? b1 : b2, cx, y, Math.max(Math.min(zc, bz + 0.17), bz - 0.17)); } } }
  if (style === 'cobble') { let sd = 7; const rn = () => { sd = (sd * 9301 + 49297) % 233280; return sd / 233280; }, tones = [shade(c, 0.83), shade(c, 1.09), shade(c, 0.76), shade(c, 1.17)];
    for (let i = 0; i < 46; i++) { const y = 0.15 + rn() * (ch - 0.3), f = Math.floor(rn() * 4), u = rn() - 0.5, rad = 0.13 + rn() * 0.07, tone = tones[Math.floor(rn() * 4)];
      const m = K.add(g, new THREE.IcosahedronGeometry(rad, 0), tone, f < 2 ? cx + (f ? 0.45 : -0.45) : cx + u * 0.8, y, f < 2 ? bz + u * 0.5 : bz + (f === 2 ? 0.31 : -0.31)); m.scale.z = f < 2 ? 1 : 0.6; m.scale.x = f < 2 ? 0.6 : 1; } }
}
// stage 0 the marked-out site, 1 foundation, 2 log walls, 3 roof, 4 windows and door
function cabinParts(stage, L) {
  const K = kit(), g = K.g, W = CABIN.W, D = CABIN.D, r = 0.14, sp = 2 * r * 0.9, B = 0.3, wallH = r + 8 * sp, fz = D / 2 + r, dx = 0.55, wx = dx - 1.45, F = 0xe2c08a;
  if (stage === 0) {   // stakes and string
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) K.box(g, 0.1, 0.6, 0.1, 0xe9d2a6, sx * (W / 2 + 0.25), 0.3, sz * (D / 2 + 0.25));
    for (const sz of [1, -1]) K.box(g, W + 0.5, 0.03, 0.03, 0xe86a52, 0, 0.5, sz * (D / 2 + 0.25)); for (const sx of [1, -1]) K.box(g, 0.03, 0.03, D + 0.5, 0xe86a52, sx * (W / 2 + 0.25), 0.5, 0);
    K.box(g, W + 0.3, 0.03, D + 0.3, 0xb9a57a, 0, 0.02, 0);
    return g;
  }
  K.box(g, W + 0.5, B, D + 0.5, 0x9a9aa6, 0, B / 2, 0);
  let sd = 3; const rn = () => { sd = (sd * 9301 + 49297) % 233280; return sd / 233280; };
  for (let i = 0; i < 9; i++) { K.box(g, 0.36, B * 0.7, 0.06, rn() > 0.5 ? 0xb4b4be : 0x858592, -W / 2 + 0.1 + i * 0.42, B * 0.45, D / 2 + 0.26); K.box(g, 0.06, B * 0.7, 0.36, rn() > 0.5 ? 0xb4b4be : 0x858592, W / 2 + 0.26, B * 0.45, -D / 2 + 0.2 + i * 0.36); }
  K.box(g, 1.0, 0.03, 0.5, 0xb4b4be, dx, 0.005, D / 2 + 0.5);   // a flat doorstep: you stand on it, so it must not be taller than your soles (v0.1.169)
  chimneyParts(K, g, stage >= 3 ? B + wallH + 1.55 : stage === 2 ? B + wallH * 0.8 : 0.7, stage >= 3 ? L.chim : 'stone', stage >= 3 ? L.chimC : CABIN.chims.stone.color, stage >= 3);
  if (stage === 1) return g;
  const u = new THREE.Group(); u.position.y = B; g.add(u);
  for (let i = 0; i < 8; i++) K.box(u, W / 8 - 0.02, 0.05, D - 0.05, i % 2 ? 0xc99a66 : 0xbd8c58, -W / 2 + W / 16 + i * W / 8, 0.025, 0);
  for (let i = 0; i < 8; i++) { const y = r + i * sp, c = i % 2 ? 0x9a6a3e : 0x8f6036; for (const sz of [1, -1]) K.cyl(u, r, W + 0.55, c, 0, y, sz * D / 2, 'x'); for (const sx of [1, -1]) K.cyl(u, r, D + 0.55, i % 2 ? 0x8f6036 : 0x9a6a3e, sx * W / 2, y + sp / 2 - 0.02, 0, 'z'); }
  if (stage >= 3) roofParts(K, u, W / 2, D, 1.25, wallH, hex(L.roofC), L.roof);
  K.box(u, 1.06, 1.86, 0.08, F, dx, 0.93, fz); K.box(u, 0.86, 0.76, 0.08, F, wx, 1.25, fz);
  if (stage <= 3) { K.box(u, 0.9, 1.74, 0.1, 0x241a2e, dx, 0.87, fz + 0.01); K.box(u, 0.7, 0.6, 0.1, 0x241a2e, wx, 1.25, fz + 0.01); }
  else {
    K.box(u, 0.9, 1.74, 0.1, 0x6b4226, dx, 0.87, fz + 0.01); for (const yy of [0.35, 1.35]) K.box(u, 0.9, 0.07, 0.12, 0x4f2f1a, dx, yy, fz + 0.02); K.box(u, 0.08, 0.08, 0.08, 0xffd84a, dx + 0.3, 0.9, fz + 0.08);
    K.box(u, 0.7, 0.6, 0.1, 0xbfe3f2, wx, 1.25, fz + 0.01); K.box(u, 0.06, 0.6, 0.12, F, wx, 1.25, fz + 0.02); K.box(u, 0.7, 0.06, 0.12, F, wx, 1.25, fz + 0.02); K.box(u, 0.9, 0.07, 0.2, F, wx, 0.88, fz + 0.05);
    for (const sx of [-1, 1]) K.box(u, 0.16, 0.66, 0.05, 0xc8443a, wx + sx * 0.46, 1.25, fz + 0.04);
    K.box(g, 0.9, 0.012, 0.4, 0xc8443a, dx, 0.026, D / 2 + 0.5);
    const bz = -fz, bx = -1.2;   // the window on the back wall, over the bed
    K.box(u, 1.0, 0.9, 0.08, F, bx, 1.45, bz); K.box(u, 0.84, 0.74, 0.1, 0xbfe3f2, bx, 1.45, bz - 0.01); K.box(u, 0.06, 0.74, 0.12, F, bx, 1.45, bz - 0.02); K.box(u, 0.84, 0.06, 0.12, F, bx, 1.45, bz - 0.02);
  }
  return g;
}
function scaffoldParts() {
  const K = kit(), g = K.g, zf = 2.1, zb = 1.78, Hh = 3.9;
  for (const px of [-1.9, -0.7, 0.7, 1.9]) for (const pz of [zf, zb]) K.box(g, 0.09, Hh, 0.09, 0xe2c08a, px, Hh / 2, pz);
  for (const py of [1.55, 2.95]) { K.box(g, 4.1, 0.07, 0.5, 0xc99a66, 0, py, (zf + zb) / 2); K.box(g, 4.0, 0.06, 0.06, 0xe2c08a, 0, py + 0.55, zf); }
  for (const [px, py] of [[-1.3, 0.8], [1.3, 0.8], [-1.3, 2.25], [1.3, 2.25]]) K.box(g, 1.8, 0.06, 0.05, 0xd6b47c, px, py, zf + 0.03).rotation.z = 0.83;
  for (const s of [-1, 1]) K.box(g, 0.07, 1.75, 0.07, 0xb07a48, -1.3 + s * 0.2, 0.82, zf + 0.26).rotation.x = 0.2; for (let i = 0; i < 4; i++) K.box(g, 0.45, 0.05, 0.06, 0xb07a48, -1.3, 0.25 + i * 0.38, zf + 0.4 - i * 0.075);
  for (let i = 0; i < 4; i++) { const l = K.add(g, new THREE.CylinderGeometry(0.1, 0.1, 0.9, 7), i % 2 ? 0xb07a48 : 0x9a6a3e, 1.0 + (i % 2) * 0.1, 3.08 + Math.floor(i / 2) * 0.18, (zf + zb) / 2 - 0.1 + (i % 2) * 0.2); l.rotation.z = Math.PI / 2; }
  return g;
}
function sync(force) {
  const s = st(), k = !s.at ? '' : [s.at, s.stage, s.stage >= 3 ? s.roof + roofColor(s) + s.chim + chimColor(s) : '', waiting() ? 'w' : ''].join('|');
  if (k === sig && !force) return; sig = k;
  drop(model); drop(scaf); model = scaf = null; fade = 1;
  if (!s.at) return;
  const c = ctr(), y = A.groundY(c.x, c.z) + 0.02;
  model = bake(cabinParts(s.stage, { roof: s.roof, roofC: roofColor(s), chim: s.chim, chimC: chimColor(s) }), solidMat()); model.position.set(c.x, y, c.z); A.scene.add(model);
  if (waiting()) { scaf = bake(scaffoldParts(), solidMat()); scaf.position.set(c.x, y, c.z); A.scene.add(scaf); }
}

// ---------- placing the blueprint: an outline in front of you; tap Place cabin ----------
function placeSpot() {
  const P = A.player.pos, f = { x: Math.sin(A.player.yaw), z: Math.cos(A.player.yaw) };
  const cx = Math.round(P.x + f.x * 4 - CABIN.cw / 2), cz = Math.round(P.z + f.z * 4 - CABIN.cd / 2);
  let ok = true;
  for (let i = 0; i < CABIN.cw && ok; i++) for (let j = 0; j < CABIN.cd; j++) if (!A.cellOK(cx + i, cz + j)) { ok = false; break; }
  if (P.x > cx - 0.4 && P.x < cx + CABIN.cw + 0.4 && P.z > cz - 0.4 && P.z < cz + CABIN.cd + 0.4) ok = false;   // not on top of you
  return { cx, cz, ok };
}
let ghostMats = null;
function tickPlace() {
  const s = st(), want = s.bp && !s.at && !A.busy() && A.player.pos.z > -1 && A.player.pos.z < A.fenceZ() - 1;
  if (!want) { if (ghostG) { drop(ghostG); ghostG = null; } place = null; return; }
  const sp = placeSpot(), k = sp.cx + ',' + sp.cz + sp.ok;
  if (place && place.k === k) return;
  if (!ghostMats) { ghostMats = { ok: new THREE.MeshLambertMaterial({ color: 0x7ee08a, transparent: true, opacity: 0.6, flatShading: true }), bad: new THREE.MeshLambertMaterial({ color: 0xe86a52, transparent: true, opacity: 0.6, flatShading: true }) }; ghostMats.ok.userData.keep = ghostMats.bad.userData.keep = true; }
  if (ghostG) drop(ghostG);
  ghostG = bake(cabinParts(4, { roof: 'planks', roofC: '#ffffff', chim: 'stone', chimC: '#ffffff' }), sp.ok ? ghostMats.ok : ghostMats.bad);
  const x = sp.cx + CABIN.cw / 2, z = sp.cz + 2.3; ghostG.position.set(x, A.groundY(x, z) + 0.02, z); A.scene.add(ghostG);
  place = { ...sp, k };
}
function placeCabin() {
  const sp = place; if (!sp) return;
  if (!sp.ok) { A.toast('Find a clear grassy spot, off the path and crops'); return; }
  const s = st(); s.at = [sp.cx, sp.cz]; s.bp = false; s.stage = 0; s.readyAt = 0;
  if (ghostG) { drop(ghostG); ghostG = null; } place = null;
  A.audio.play('buy'); A.commit(); sync(true);
  A.toast(`Your cabin goes here! First the foundation: ${CABIN.steps[0].n} stone`);
}
function moveCabin() { const s = st(); if (s.stage > 0 || !s.at) return; s.at = null; s.bp = true; closeCard(); A.commit(); sync(true); A.toast('Pick a new spot and tap Place cabin'); }

// ---------- building it, step by step ----------
function doStep() {
  const s = st(), need = step(); if (!need || waiting()) return;
  const have = A.invCount(need.item);
  if (have < need.n) { A.toast(`${need.name}: ${need.n} ${need.item}. You have ${have}`); return; }
  A.addItem(need.item, -need.n); s.stage++; s.readyAt = s.stage < 4 ? Date.now() + waitMs() : 0;
  A.audio.play(s.stage === 4 ? 'levelUp' : 'buy'); A.addXP(s.stage === 4 ? 60 : 20); A.renderHotbar(); A.commit(); sync(true);
  if (card) paintCard();
  A.toast(s.stage === 4 ? 'Your cabin is finished! Walk in through the door' : `${need.name} done! Next: ${CABIN.steps[s.stage].name.toLowerCase()}, ${CABIN.steps[s.stage].n} ${CABIN.steps[s.stage].item}`);
}
const span = (ms) => (ms < 90e3 ? Math.max(1, Math.ceil(ms / 1000)) + 's' : Math.ceil(ms / 60e3) + 'm');

// ---------- pebbles on the beach ----------
const pebOn = () => { const s = st(); return s.bp || !!s.at; };
export const wantsWood = () => !!A && !!A.S && !!A.S.cabin && (A.S.cabin.bp || (!!A.S.cabin.at && A.S.cabin.stage < 4));   // pen.js: driftwood washes up for the cabin too
const today = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
function tidePebbles() {
  const s = st(), d = today();
  if (!pebOn() || (s.peb && s.peb.day === d)) return;
  const at = [];
  for (let t = 0; t < 300 && at.length < CABIN.pebblesPerDay; t++) {
    const x = Math.random() < 0.7 ? 5.4 + Math.random() * 7.6 : -4.4 + Math.random() * 1.8, z = -3.25 + Math.random() * 0.9;
    if (!A.walkable(x, z) || A.solid(x, z) || at.some(([ax, az]) => Math.hypot(ax - x, az - z) < 1.6) || (A.driftAt() || []).some(([ax, az]) => Math.hypot(ax - x, az - z) < 1.3)) continue;
    at.push([+x.toFixed(2), +z.toFixed(2), +(Math.random() * 6.2).toFixed(2)]);
  }
  s.peb = { day: d, at }; A.commit();
}
let sparkTex = null, pebMat = null;
function drawPebbles() {
  const s = st(), on = pebOn() && s.peb, k = on ? s.peb.at.map(a => a.join(',')).join(';') + (s.pebSeen ? '' : '*') : '';
  if (k === pebSig) return; pebSig = k;
  drop(pebG); pebG = new THREE.Group();
  if (!pebMat) { pebMat = solidMat(); pebMat.userData.keep = true; }
  if (!sparkTex) { const cv = document.createElement('canvas'); cv.width = cv.height = 96; const k2 = cv.getContext('2d'); k2.fillStyle = '#fff6b0'; k2.strokeStyle = '#2b2140'; k2.lineWidth = 4; k2.lineJoin = 'round';
    const star = (cx, cy, r) => { k2.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, rr = i % 2 ? r * 0.35 : r; k2.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } k2.closePath(); k2.fill(); k2.stroke(); }; star(40, 50, 30); star(76, 22, 14); sparkTex = new THREE.CanvasTexture(cv); }
  for (const [x, z, r] of (on ? s.peb.at : [])) {
    const K = kit();
    for (const [px, pz, rad, c] of [[0, 0, 0.13, 0x9a9aa6], [0.17, 0.06, 0.09, 0xb4b4be], [-0.1, 0.14, 0.08, 0x858592]]) K.add(K.g, new THREE.IcosahedronGeometry(rad, 0), c, px, rad * 0.55, pz).scale.y = 0.7;
    const g = new THREE.Group(); g.add(bake(K.g, pebMat));
    if (!s.pebSeen) { const m = new THREE.SpriteMaterial({ map: sparkTex, transparent: true, depthTest: false }); m.userData.keep = false; const sp = new THREE.Sprite(m); sp.scale.setScalar(0.36); sp.position.y = 0.5; sp.renderOrder = 8; sp.userData.spark = true; g.add(sp); }
    g.position.set(x, A.groundY(x, z), z); g.rotation.y = r; pebG.add(g);
  }
  A.scene.add(pebG);
}
function pickPebble(i) {
  const s = st(); if (!s.peb || !s.peb.at[i]) return;
  s.peb.at.splice(i, 1); s.pebSeen = true; A.addItem('stone', 1); A.audio.play('plant'); A.renderHotbar(); A.commit(); drawPebbles();
  A.toast(`+1 stone (${A.invCount('stone')})`);
}
// stone from breaking rocks on your lots (main.js calls this when something is cleared)
export function cleared(kind) {
  if (!/^rock/.test(kind || '')) return;
  const n = /small/.test(kind) ? CABIN.stone.small : CABIN.stone.big;
  A.addItem('stone', n); A.renderHotbar(); A.commit(); A.toast(`+${n} stone (${A.invCount('stone')})`);
}

// ---------- every frame ----------
const _v = { p: null };
export function frame(dt, el) {
  if (!ready) return;
  secT -= dt;
  if (secT <= 0) { secT = 0.5; tidePebbles(); drawPebbles(); sync(); if (card) paintCard(); }
  tickPlace();
  if (ghostG) ghostG.material.opacity = 0.6 + Math.sin(el * 3) * 0.12;
  if (pebG) pebG.children.forEach((g, i) => { const sp = g.children.find(o => o.userData.spark); if (sp) { sp.position.y = 0.45 + Math.sin(el * 2.2 + i) * 0.06; sp.material.opacity = 0.65 + Math.sin(el * 3.1 + i * 2) * 0.35; } });
  const s = st(); let show = false;
  if (s.at && model) {
    const c = ctr(), P = A.player.pos, dx = Math.abs(c.x - P.x), dz = c.z - P.z;
    // you walked behind it: let it go see-through, like the trees and the store
    const want = s.stage >= 2 && dx < 2.6 && dz > -0.4 && dz < 7 ? 0.3 : 1;
    if (Math.abs(want - fade) > 0.005) { fade += (want - fade) * Math.min(1, dt * 8); for (const o of [model, scaf]) if (o) { o.material.transparent = fade < 0.97; o.material.opacity = fade; o.material.depthWrite = fade > 0.95; o.material.needsUpdate = true; } }
    const d = dist(), w = waiting(), need = step();
    show = !A.busy() && !card && !look && s.stage < 4 && (w ? d < 3.6 : d < 10);
    if (show) {
      const html = w ? `${A.svg('clock', '#2b2140', 18, 2.4)} ${span(s.readyAt - Date.now())}` : `${A.svg(need.item, '#2b2140', 18, 2.4)} ${Math.min(A.invCount(need.item), need.n)}/${need.n}`;
      if (tag._h !== html) { tag._h = html; tag.innerHTML = html; }
      if (!_v.p) _v.p = new THREE.Vector3();
      _v.p.set(c.x, s.stage === 0 ? 1.3 : s.stage === 1 ? 1.5 : w ? 4.5 : 3.6, c.z).project(A.camera);
      tag.style.left = ((_v.p.x * 0.5 + 0.5) * innerWidth) + 'px'; tag.style.top = ((-_v.p.y * 0.5 + 0.5) * innerHeight) + 'px'; tag.style.visibility = _v.p.z < 1 ? 'visible' : 'hidden';
    }
  }
  tag.hidden = !show;
  if ((card || look) && s.at && dist() > 6) { closeCard(); closeLook(); }
}

// ---------- going inside: lean on the door, the screen fades to cream, and you're in the room (like Nell's store) ----------
let room = null, inState = 'out', inT = 0, push = 0, leaning = false, fadeEl = null;
export const inside = () => inState === 'in' || inState === 'leaving';
// called first thing every frame; true while you're inside (the room draws the frame itself)
export function indoor(dt) {
  if (!ready) return false;
  if (inState === 'in') { if (room.frame(dt) === 'leave') { inState = 'leaving'; inT = 0; fadeEl.classList.add('on'); A.setUse(null); } return true; }
  if (inState === 'leaving') {
    inT += dt; room.frame(dt, true);
    if (inT > 0.28) {
      room.exit(); document.body.classList.remove('in-store');
      const c = ctr(); A.player.pos.set(c.x + 0.55, 0, c.z + 2.4); A.player.yaw = 0; A.player.faceYaw = null; A.snapCamera();   // one step in front of the door, facing the camera
      inState = 'out'; push = 0; fadeEl.classList.remove('on');
      return false;
    }
    return true;
  }
  if (inState === 'out') {
    push = leaning ? push + dt : 0; leaning = false;
    if (push > 0.1 && has() && st().stage >= 4) { inState = 'entering'; inT = 0; push = 0; A.dlg.open = true; A.audio.play('popOpen'); if (!room) room = createRoom(A); fadeEl = fadeEl || document.getElementById('storeFade'); }
    return false;
  }
  inT += dt; if (inT > 0.14) fadeEl.classList.add('on');
  if (inT > 0.42) { A.dlg.open = false; A.setUse(null); closeCard(); closeLook(); tag.hidden = true; document.body.classList.add('in-store'); room.enter(); inState = 'in'; fadeEl.classList.remove('on'); return true; }
  return false;
}

// ---------- the action button, and a tap on the cabin ----------
export function pebbleUse() {
  if (!ready || A.busy()) return null;
  const P = A.player.pos, s = st();
  if (s.peb && pebOn()) for (let i = 0; i < s.peb.at.length; i++) { const [x, z] = s.peb.at[i]; if (Math.hypot(P.x - x, P.z - z) < 1.1) return { kind: 'collect', key: 'peb' + i, icon: 'stone', label: 'Pick up', go: () => pickPebble(i) }; }
  return null;
}
export function pickUse() {
  if (!ready || A.busy() || card || look) return null;
  const s = st();
  if (place) return { kind: 'collect', key: 'placecabin', icon: 'cabin', label: 'Place cabin', go: placeCabin };
  if (!s.at || dist() > 1.5) return null;
  if (s.stage >= 4) return { kind: 'collect', key: 'cabinlook', icon: 'cabin', label: 'Cabin', go: openLook };
  const need = step();
  if (!waiting() && A.invCount(need.item) >= need.n) return { kind: 'collect', key: 'cabinbuild' + s.stage, icon: need.item, label: 'Build', go: doStep };
  return { kind: 'collect', key: 'cabincard', icon: 'cabin', label: 'Cabin', go: openCard };
}
let ray = null;
export function tap(x, y) {
  if (!ready || !model || A.busy() || card || look || dist() > 7) return false;
  if (!ray) ray = { r: new THREE.Raycaster(), n: new THREE.Vector2() };
  ray.n.set(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1); ray.r.setFromCamera(ray.n, A.camera);
  if (!ray.r.intersectObject(model, false)[0]) return false;
  if (st().stage >= 4) openLook(); else openCard();
  return true;
}
export const open = () => !!card || !!look;

// ---------- the build card ----------
const hints = { stone: 'Pebbles on the beach. Rocks in your lots', wood: 'Driftwood on the beach. Trees in your lots' };
function openCard() {
  closeCard(); closeLook();
  const el = document.createElement('div'); el.id = 'cabCard'; document.body.appendChild(el); card = { el, html: '' };
  for (const ev of ['pointerdown', 'pointerup', 'pointermove', 'touchstart']) el.addEventListener(ev, e => e.stopPropagation());
  el.addEventListener('click', (e) => {
    if (e.target === el || e.target.closest('[data-x]')) { closeCard(); return; }
    if (e.target.closest('[data-go]')) { doStep(); return; }
    if (e.target.closest('[data-mv]')) moveCabin();
  });
  A.audio.play('popOpen'); paintCard();
}
function closeCard() { if (card) { card.el.remove(); card = null; A.audio.play('popClose'); } }
function paintCard() {
  const s = st(); if (!s.at) { closeCard(); return; }
  if (s.stage >= 4) { closeCard(); return; }
  const need = step(), w = waiting(), have = A.invCount(need.item), ok = !w && have >= need.n;
  const dots = CABIN.steps.map((p, i) => `<span class="dot${i < s.stage ? ' done' : i === s.stage ? ' now' : ''}">${i < s.stage ? A.svg('check', '#2f7d32', 16, 3.4) : i + 1}</span>`).join('<i></i>');
  const html = `<div class="cd"><button class="x" data-x aria-label="Close">✕</button><div class="hd"><h2>Your cabin</h2></div><div class="dots">${dots}</div>
    <div class="rw"><span class="nm">${need.name}</span></div>
    ${w ? `<div class="rw"><span class="ic">${A.svg('clock', '#2b2140', 26, 2.4)}</span><span class="big">${span(s.readyAt - Date.now())}</span><span class="tx">The builders are at work</span></div>`
        : `<div class="rw"><span class="ic">${A.svg(need.item, '#2b2140', 26, 2.4)}</span><span class="big${ok ? ' ok' : ''}">${Math.min(have, need.n)}/${need.n}</span><span class="tx">${ok ? 'Ready to build' : hints[need.item]}</span></div>`}
    <div class="bt">${s.stage === 0 ? '<button class="mv" data-mv>Move it</button>' : ''}<button class="go${ok ? '' : ' off'}" data-go>Build</button></div></div>`;
  if (card.html !== html) { card.html = html; card.el.innerHTML = html; }
}

// ---------- the look picker (mockup 1): roof and chimney, what you own, any colour ----------
let lookTab = 'roof';
function openLook() {
  closeCard(); closeLook();
  const el = document.createElement('div'); el.id = 'cabLook'; document.body.appendChild(el); look = { el, html: '' };
  for (const ev of ['pointerdown', 'pointerup', 'pointermove', 'touchstart']) el.addEventListener(ev, e => e.stopPropagation());
  el.addEventListener('click', (e) => {
    const s = st();
    if (e.target.closest('[data-x]')) { closeLook(); return; }
    const tb = e.target.closest('[data-tab]'); if (tb) { lookTab = tb.dataset.tab; paintLook(); return; }
    const ch = e.target.closest('[data-style]');
    if (ch) { const id = ch.dataset.style, list = lookTab === 'roof' ? s.roofs : s.chims, t = (lookTab === 'roof' ? CABIN.roofs : CABIN.chims)[id];
      if (!list.includes(id)) { A.toast(`${t.name}: Nell sells it for ${t.price} coins`); return; }
      if (s[lookTab] !== id) { s[lookTab] = id; s[lookTab + 'C'] = null; A.commit(); sync(); }
      paintLook(); return; }
    const sw = e.target.closest('[data-c]'); if (sw) { s[lookTab + 'C'] = sw.dataset.c; A.commit(); sync(); paintLook(); }
  });
  A.audio.play('popOpen'); paintLook();
}
function closeLook() { if (look) { look.el.remove(); look = null; A.audio.play('popClose'); } }
function paintLook() {
  const s = st(), roof = lookTab === 'roof', table = roof ? CABIN.roofs : CABIN.chims, own = roof ? s.roofs : s.chims, cur = s[lookTab], col = (roof ? roofColor(s) : chimColor(s)).toLowerCase();
  const pal = [...new Set([table[cur].color, ...(roof ? CABIN.roofColors : CABIN.chimColors)])];
  const chips = Object.keys(table).map(id => { const t = table[id], mine = own.includes(id), c = id === cur ? col : t.color;
    return `<button class="chip${id === cur ? ' on' : ''}${mine ? '' : ' lock'}" data-style="${id}" aria-label="${t.name}${mine ? '' : ', ' + t.price + ' coins at Nell’s'}"><img src="${roof ? roofPicture(id, c) : chimPicture(id, c)}" alt="">${mine ? '' : `<span class="lk">${A.svg('lock', '#fff', 13, 3)}</span><span class="pr"><span class="coin"></span>${t.price}</span>`}</button>`; }).join('');
  const html = `<div class="cd"><div class="hd"><h2>Your cabin</h2><button class="done" data-x>Done</button></div>
    <div class="tabs"><button data-tab="roof"${roof ? ' class="on"' : ''}>Roof</button><button data-tab="chim"${roof ? '' : ' class="on"'}>Chimney</button></div>
    <div class="chips">${chips}</div><div class="lab">Color</div>
    <div class="sws">${pal.map(c => `<button class="sw${c.toLowerCase() === col ? ' on' : ''}" data-c="${c}" style="background:${c}" aria-label="Color"></button>`).join('')}</div></div>`;
  if (look.html !== html) { look.html = html; look.el.innerHTML = html; }
}

// ---------- pictures ----------
const pics = {};
function draw(size, fn) { const c = document.createElement('canvas'); c.width = c.height = size; const k = c.getContext('2d'); k.strokeStyle = '#2b2140'; k.lineJoin = 'round'; k.lineCap = 'round'; fn(k); return c.toDataURL(); }
const css = (n) => '#' + n.toString(16).padStart(6, '0');
function blueprintPicture() { return pics.bp || (pics.bp = draw(128, k => {
  k.lineWidth = 6; k.fillStyle = '#4a8fd6'; k.beginPath(); k.roundRect(14, 20, 100, 88, 10); k.fill(); k.stroke();
  k.strokeStyle = '#ffffff'; k.lineWidth = 4; k.beginPath(); k.moveTo(30, 62); k.lineTo(64, 36); k.lineTo(98, 62); k.stroke(); k.strokeRect(38, 62, 52, 32); k.strokeRect(57, 74, 14, 20); k.strokeRect(78, 40, 9, 12);
})); }
function roofPicture(style, color) { const key = 'r' + style + color; return pics[key] || (pics[key] = draw(128, k => {
  const c = hex(color), dark = css(shade(c, 0.78));
  k.fillStyle = '#eaf6ff'; k.fillRect(0, 0, 128, 128);
  k.lineWidth = 5; k.fillStyle = '#9a6a3e'; k.fillRect(26, 78, 76, 50); k.strokeRect(26, 78, 76, 50); k.strokeStyle = '#6b4226'; k.lineWidth = 3; for (const y of [92, 106, 120]) { k.beginPath(); k.moveTo(28, y); k.lineTo(100, y); k.stroke(); }
  k.strokeStyle = '#2b2140'; k.lineWidth = 5; k.fillStyle = css(c);
  k.beginPath(); k.moveTo(8, 84); k.lineTo(64, 22); k.lineTo(120, 84); k.lineTo(106, 92); k.lineTo(64, 46); k.lineTo(22, 92); k.closePath(); k.fill();
  k.save(); k.clip(); k.strokeStyle = dark; k.fillStyle = dark; k.lineWidth = 4;
  if (style === 'planks') for (const t of [0.3, 0.55, 0.8]) for (const sx of [-1, 1]) { k.beginPath(); k.moveTo(64 + sx * 56 * t - sx * 8, 22 + 62 * t + 8); k.lineTo(64 + sx * 56 * t + sx * 10, 22 + 62 * t - 8); k.stroke(); }
  if (style === 'tiles') for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) if ((i + j) % 2) k.fillRect(i * 15 - 2, 18 + j * 9, 15, 9);
  if (style === 'thatch') { k.lineWidth = 3; for (let x = 6; x < 124; x += 7) { k.beginPath(); k.moveTo(x, 20); k.lineTo(x + (x < 64 ? -10 : 10), 96); k.stroke(); } }
  k.restore(); k.beginPath(); k.moveTo(8, 84); k.lineTo(64, 22); k.lineTo(120, 84); k.lineTo(106, 92); k.lineTo(64, 46); k.lineTo(22, 92); k.closePath(); k.stroke();
})); }
function chimPicture(style, color) { const key = 'c' + style + color; return pics[key] || (pics[key] = draw(128, k => {
  const c = hex(color), hi = css(shade(c, 1.15)), lo = css(shade(c, 0.84));
  k.fillStyle = '#eaf6ff'; k.fillRect(0, 0, 128, 128);
  k.lineWidth = 5; k.fillStyle = style === 'brick' ? '#e6dccb' : css(c); k.fillRect(38, 30, 52, 98);
  k.save(); k.beginPath(); k.rect(38, 30, 52, 98); k.clip();
  if (style === 'stone') { k.fillStyle = hi; k.fillRect(38, 48, 26, 18); k.fillRect(64, 92, 26, 18); k.fillStyle = lo; k.fillRect(64, 66, 26, 20); k.fillRect(38, 108, 26, 20); }
  if (style === 'white') { k.fillStyle = css(shade(c, 0.92)); k.fillRect(38, 50, 26, 16); k.fillRect(64, 78, 26, 16); k.fillRect(38, 106, 26, 16); }
  if (style === 'brick') for (let i = 0; i < 9; i++) for (let j = -1; j < 3; j++) { k.fillStyle = (i + j) % 3 ? css(c) : lo; k.fillRect(38 + j * 26 + (i % 2 ? 13 : 0) + 1, 32 + i * 11, 24, 9); }
  if (style === 'cobble') { let sd = 5; const rn = () => { sd = (sd * 9301 + 49297) % 233280; return sd / 233280; }; for (let i = 0; i < 26; i++) { k.fillStyle = [hi, lo, css(shade(c, 0.74)), css(shade(c, 1.08))][i % 4]; k.beginPath(); k.arc(40 + rn() * 48, 36 + rn() * 92, 6 + rn() * 4, 0, 6.3); k.fill(); } }
  k.restore(); k.strokeRect(38, 30, 52, 98);
  k.fillStyle = style === 'white' ? '#c8443a' : css(shade(c, 0.74)); k.fillRect(30, 20, 68, 14); k.strokeRect(30, 20, 68, 14);
})); }

function buildUI() {
  const el = document.createElement('style');
  el.textContent = `
.cabTag { position: fixed; z-index: 6; transform: translate(-50%, -100%); pointer-events: none; display: flex; align-items: center; gap: 5px; background: #fffdf5; border: 2px solid #2b2140; border-radius: 12px; padding: 4px 9px 4px 6px; box-shadow: 0 3px 0 rgba(43,33,64,.3); font: 700 16px/1 Fredoka, system-ui, sans-serif; color: #2b2140; white-space: nowrap; }
.cabTag[hidden] { display: none; } body.in-store .cabTag { display: none !important; }
#cabCard, #cabLook { position: fixed; inset: 0; z-index: 20; display: flex; align-items: flex-end; justify-content: center; padding: 0 10px calc(12px + env(safe-area-inset-bottom)); box-sizing: border-box; font-family: Fredoka, system-ui, sans-serif; color: #2b2140; }
#cabLook { pointer-events: none; } #cabLook .cd { pointer-events: auto; }
#cabCard .cd, #cabLook .cd { position: relative; width: 100%; max-width: 420px; background: #fffdf5; border: 3px solid #2b2140; border-radius: 22px; box-shadow: 0 6px 0 rgba(43,33,64,.25); padding: 12px 14px 14px; box-sizing: border-box; display: flex; flex-direction: column; gap: 10px; }
#cabCard .x { position: absolute; right: 10px; top: 10px; width: 44px; height: 44px; border-radius: 50%; border: 2px solid #2b2140; background: #fff; font-size: 18px; font-weight: 700; color: #2b2140; padding: 0; }
#cabCard h2, #cabLook h2 { margin: 0; font-size: 20px; font-weight: 700; line-height: 1.1; } #cabCard .hd { min-height: 44px; display: flex; align-items: center; }
#cabCard .dots { display: flex; align-items: center; gap: 4px; } #cabCard .dots i { flex: 1; height: 4px; border-radius: 2px; background: #e6dfd2; }
#cabCard .dot { width: 34px; height: 34px; border-radius: 50%; border: 2px solid #2b2140; background: #fff; display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 17px; flex: none; color: #9a90a8; }
#cabCard .dot.done { background: #dff3d2; } #cabCard .dot.now { background: #ffe08a; color: #2b2140; }
#cabCard .rw { display: flex; align-items: center; gap: 8px; min-height: 34px; } #cabCard .nm { font-size: 18px; font-weight: 700; }
#cabCard .ic { width: 30px; flex: none; display: flex; justify-content: center; } #cabCard .big { font-size: 28px; font-weight: 700; min-width: 70px; } #cabCard .big.ok { color: #2f7d32; }
#cabCard .tx { font-size: 15px; font-weight: 600; color: #54496b; flex: 1; }
#cabCard .bt { display: flex; gap: 8px; } #cabCard .bt button { height: 50px; border-radius: 14px; border: 2px solid #2b2140; font: 700 19px Fredoka, system-ui, sans-serif; color: #2b2140; }
#cabCard .go { flex: 1; background: #7cc957; box-shadow: 0 3px 0 rgba(43,33,64,.3); } #cabCard .go.off { background: #e6dfd2; color: #9a90a8; box-shadow: none; } #cabCard .mv { background: #fff; padding: 0 16px; }
#cabLook .hd { display: flex; align-items: center; justify-content: space-between; } #cabLook .done { font: 700 16px Fredoka, system-ui, sans-serif; background: #7cc957; color: #2b2140; border: 2px solid #2b2140; border-radius: 12px; padding: 0 20px; height: 44px; box-shadow: 0 2px 0 rgba(43,33,64,.4); }
#cabLook .tabs { display: flex; gap: 6px; } #cabLook .tabs button { font: 700 16px Fredoka, system-ui, sans-serif; height: 44px; padding: 0 18px; border-radius: 12px; border: 2px solid #2b2140; background: #fff; color: #2b2140; } #cabLook .tabs button.on { background: #ffe08a; }
#cabLook .chips { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; }
#cabLook .chip { position: relative; aspect-ratio: 1; border-radius: 14px; border: 2px solid #2b2140; background: #eaf6ff; overflow: hidden; padding: 0; } #cabLook .chip img { width: 100%; height: 100%; display: block; }
#cabLook .chip.on { border: 3px solid #7cc957; box-shadow: 0 0 0 2px #7cc95755; } #cabLook .chip.lock img { filter: grayscale(.5) brightness(.82); }
#cabLook .lk { position: absolute; right: 4px; top: 4px; width: 24px; height: 24px; border-radius: 50%; background: #2b2140; display: flex; align-items: center; justify-content: center; }
#cabLook .pr { position: absolute; left: 50%; bottom: 4px; transform: translateX(-50%); background: #fffcf4; border: 2px solid #2b2140; border-radius: 999px; padding: 0 7px; font-weight: 700; font-size: 15px; display: inline-flex; align-items: center; gap: 3px; white-space: nowrap; color: #2b2140; }
#cabLook .coin { display: inline-block; width: 1em; height: 1em; border-radius: 50%; background: #f4c542; border: .14em solid #b8860b; box-sizing: border-box; }
#cabLook .lab { font-size: 13px; font-weight: 700; color: #6a5f7c; margin-bottom: -4px; } #cabLook .sws { display: flex; flex-wrap: wrap; gap: 8px; }
#cabLook .sw { width: 38px; height: 38px; border-radius: 50%; border: 2px solid #2b2140; padding: 0; } #cabLook .sw.on { box-shadow: 0 0 0 3px #fffdf5, 0 0 0 5px #2b2140; }`;
  document.head.appendChild(el);
  tag = document.createElement('div'); tag.className = 'cabTag'; tag.hidden = true; tag.setAttribute('aria-hidden', 'true'); document.body.appendChild(tag);
}

// ---------- debug (Settings, debug mode) and tests ----------
export function debugDo(k) {
  const s = st();
  if (k === 'kit') { if (!s.at) s.bp = true; A.addItem('stone', 12); A.addItem('wood', 50); s.peb = null; A.toast(s.at ? 'Cabin test: +12 stone, +50 wood' : 'Cabin test: blueprint, 12 stone, 50 wood. Tap Place cabin on the grass'); }
  if (k === 'wait') { s.readyAt = 0; A.toast('Cabin: the wait is over'); }
  if (k === 'looks') { s.roofs = Object.keys(CABIN.roofs); s.chims = Object.keys(CABIN.chims); A.toast('Cabin: every roof and chimney is yours'); }
  if (k === 'done') { if (!s.at) { A.toast('Cabin: place it first (Cabin test, then Place cabin)'); return; } s.stage = 4; s.readyAt = 0; A.toast('Cabin: finished. Walk into the door'); }
  if (k === 'reset') { closeCard(); closeLook(); A.S.cabin = fresh(); pebSig = ''; A.toast('Cabin: started over'); }
  sig = ''; A.renderHotbar(); A.commit(); sync(true); drawPebbles();
}
export const roomDebug = () => room;
export const debug = () => ({ ready, inState, inRoom: room ? { x: +room.me.x.toFixed(2), z: +room.me.z.toFixed(2), night: room.isNight() } : null, items: STORE.house.items, solid, taken, pickUse, pebbleUse, ...st(), waiting: waiting(), placing: place, card: !!card, look: !!look, lookTab, stone: A.invCount('stone'), wood: A.invCount('wood'), tris: model ? model.geometry.attributes.position.count / 3 : 0 });
export { placeCabin, doStep, openCard, openLook, closeLook, closeCard, pickPebble };
