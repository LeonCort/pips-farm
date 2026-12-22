/* ---------- Frost Peaks, the first restore loop (grey-box, Leon 2026-12-14) ----------
   Only in the big island test (rules.js BIG). The neighbour island east of the big island is "the island that froze when
   the great hearth went out", and its four quarters are closed off from each other by ridges of snow and rock (plain
   grey boxes for now). Pip lands by a camp spot overgrown with brush (wildland): clearing it gives sticks, and a
   campfire and then a tent are built there from what Pip gathered; only then can the drift be dug. The camp quarter (south-west, where the bridge comes in) is open. The way north is choked by a
   snowdrift: wildland, cleared once, never grows back, and it drops frost crystals. Behind it stands the herder's ruined
   barn with the herder beside it. A sign there asks, in pictures, for what rebuilding the barn takes; paying it puts the
   barn back up, and the herder gives Pip the ice pick ("found it"). The ice pick opens the ice wall east, to the frozen
   lake. The slope and lake quarters are as far as this test goes: the peak stays walled off.
   Saved in state.isle.frost: drift (mounds cleared, by index), barn, pick, ice (blocks cleared, by index). */
const FR = { built: 0, walls: [], gaps: {}, drift: [], ice: [], barn: null, herder: null, t: 0 };
const FR_Q = { x: 106, z: -6, x0: 56, x1: 156, z0: -56, z1: 44 }; /* the quarter lines (west | east at x 106, north | south at z -6) and the island's box */
const FR_DRIFT = { x0: 74.6, x1: 79.4, at: [[75.6, -4.7], [77.0, -4.4], [78.4, -4.7]] }; /* the pass north out of camp */
const FR_ICE = { z0: 14.6, z1: 19.4, at: [[104.7, 15.6], [104.4, 17.0], [104.7, 18.4]] }; /* the pass east to the frozen lake */
const FR_BARN = { x: 77.0, z: -15.5, sign: [79.9, -12.6], herder: [74.7, -12.6], cost: { log: 16, stone: 10, frost: 4 } };
const FR_CAMP = { x: 70.5, z: 7.0, brush: [[69.0, 5.6], [72.0, 5.4], [72.6, 7.8], [70.4, 9.0], [68.4, 7.9]], fire: { log: 4, stone: 3 }, tent: { log: 8, stone: 2 } }; /* the first base camp: a spot by the landing, overgrown */
const frS = () => state.isle.frost || (state.isle.frost = { drift: {}, ice: {} });
const frCampClear = () => FR_CAMP.brush.every((p, k) => (frS().brush || {})[k]);
const frDriftOpen = () => FR_DRIFT.at.every((p, k) => frS().drift[k]);
const frIceOpen = () => FR_ICE.at.every((p, k) => frS().ice[k]);
/* the ridges: boxes along the quarter lines, with a gap at each pass (the gap is a wall of its own until it is cleared) */
function frWallBoxes() {
  const B = [], th = 1.6, x = FR_Q.x, z = FR_Q.z, seg = (a, b, horiz, k) => B.push(horiz ? { x: (a + b) / 2, z, w: b - a, d: th, k } : { x, z: (a + b) / 2, w: th, d: b - a, k });
  seg(FR_Q.x0, FR_DRIFT.x0, 1, 'ridge'); seg(FR_DRIFT.x1, x - th / 2, 1, 'ridge'); /* camp | pine slope, the drift pass between */
  seg(x + th / 2, FR_Q.x1, 1, 'rock'); /* frozen lake | peak: a rockfall (closed in this test) */
  seg(FR_Q.z0, z - th / 2, 0, 'rock'); /* pine slope | peak */
  seg(z + th / 2, FR_ICE.z0, 0, 'ridge'); seg(FR_ICE.z1, FR_Q.z1, 0, 'ridge'); /* camp | frozen lake, the ice pass between */
  return B;
}
ISLE_KEEPS.push((a, x, z) => !!BIG && a.id[0] === 'f' && (Math.abs(z - FR_Q.z) < 2.6 && x > FR_Q.x0 || Math.abs(x - FR_Q.x) < 2.6 && z < FR_Q.z1
  || Math.hypot(x - FR_CAMP.x, z - FR_CAMP.z) < 4.8 || Math.hypot(x - (FR_DRIFT.x0 + FR_DRIFT.x1) / 2, z - FR_Q.z) < 5.5 || Math.hypot(x - FR_Q.x, z - (FR_ICE.z0 + FR_ICE.z1) / 2) < 5.5 /* the passes stay clear on both sides */
  || Math.abs(x - FR_BARN.x) < 4.6 && Math.abs(z - FR_BARN.z) < 4.2 || Math.hypot(x - FR_BARN.sign[0], z - FR_BARN.sign[1]) < 1.6));
const FR_MAT = {};
function frMats() {
  if (FR_MAT.snow) return; FR_MAT.snow = new T.MeshStandardMaterial({ color: '#eef3f8', roughness: 0.95 });
  FR_MAT.ridge = new T.MeshStandardMaterial({ color: '#c9d3de', roughness: 0.9 }); FR_MAT.rock = new T.MeshStandardMaterial({ color: '#8d8f94', roughness: 0.95 });
  FR_MAT.ice = new T.MeshStandardMaterial({ color: '#9fd4f2', roughness: 0.15, transparent: true, opacity: 0.78 });
  FR_MAT.wood = new T.MeshStandardMaterial({ color: '#9a6b45', roughness: 0.9 }); FR_MAT.old = new T.MeshStandardMaterial({ color: '#6d6258', roughness: 1 });
  FR_MAT.roof = new T.MeshStandardMaterial({ color: '#b5533c', roughness: 0.8 }); FR_MAT.goat = new T.MeshStandardMaterial({ color: '#f4efe6', roughness: 1 });
  FR_MAT.brush = new T.MeshStandardMaterial({ color: '#7d8a6a', roughness: 1 }); FR_MAT.tent = new T.MeshStandardMaterial({ color: '#d98a3d', roughness: 0.9, side: T.DoubleSide });
  FR_MAT.flame = new T.MeshStandardMaterial({ color: '#ffb347', emissive: '#ff8a1f', emissiveIntensity: 1.2 });
}
function frBox(w, h, d, mat, x, y, z, ry) { const m = new T.Mesh(new T.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); if (ry) m.rotation.y = ry; m.castShadow = true; m.receiveShadow = true; sc.add(m); return m; }
function frBuild() {
  FR.built = 1; frMats(); const S = frS();
  FR.walls = frWallBoxes(); FR.walls.forEach((b) => { const h = b.k === 'rock' ? 2.6 : 2.0; b.m = frBox(b.w, h, b.d, b.k === 'rock' ? FR_MAT.rock : FR_MAT.ridge, b.x, h / 2 - 0.05, b.z); });
  /* the two passes: solid until cleared */
  FR.gaps.drift = { x: (FR_DRIFT.x0 + FR_DRIFT.x1) / 2, z: FR_Q.z, w: FR_DRIFT.x1 - FR_DRIFT.x0, d: 1.6 };
  FR.gaps.ice = { x: FR_Q.x, z: (FR_ICE.z0 + FR_ICE.z1) / 2, w: 1.6, d: FR_ICE.z1 - FR_ICE.z0 };
  if (!frDriftOpen()) FR.gaps.drift.m = frBox(FR.gaps.drift.w, 1.3, 1.6, FR_MAT.snow, FR.gaps.drift.x, 0.6, FR_Q.z);
  if (!frIceOpen()) FR.gaps.ice.m = frBox(1.6, 2.0, FR.gaps.ice.d, FR_MAT.ice, FR_Q.x, 1.0, FR.gaps.ice.z);
  S.brush = S.brush || {}; FR_CAMP.brush.forEach(([x, z], k) => { if (!S.brush[k]) frBrushNode(k, x, z); }); frCampModel();
  if (S.tent) frDriftNodes();
  if (S.pick) frIceNodes();
  else { FR.iceTag = isleSprite(isleBubble('icepick'), 0.95); FR.iceTag.position.set(FR_Q.x - 0.6, 2.9, FR.gaps.ice.z); sc.add(FR.iceTag); }
  frBarnModel(!!S.barn);
  const h = FR.herder = guestModel2('bunny'); h.scale.setScalar(1.3); h.position.set(FR_BARN.herder[0], 0, FR_BARN.herder[1]); h.rotation.y = 0.6; sc.add(h);
  FR.goats = [[73.7, -16.8], [72.9, -15.2]].map(([x, z], k) => { const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = k * 1.7; sc.add(g);
    const b = new T.Mesh(new T.BoxGeometry(0.7, 0.4, 0.38), FR_MAT.goat); b.position.y = 0.45; g.add(b); const hd = new T.Mesh(new T.BoxGeometry(0.26, 0.28, 0.26), FR_MAT.goat); hd.position.set(0.42, 0.68, 0); g.add(hd);
    [[-0.25, -0.12], [-0.25, 0.12], [0.25, -0.12], [0.25, 0.12]].forEach(([lx, lz]) => { const l = new T.Mesh(new T.BoxGeometry(0.08, 0.3, 0.08), FR_MAT.old); l.position.set(lx, 0.15, lz); g.add(l); }); g.visible = !!S.barn; return g; });
}
function frDriftNodes() { const S = frS(); FR_DRIFT.at.forEach(([x, z], k) => { if (!S.drift[k] && !FR.drift.some((n) => n.fk === k)) frDriftNode(k, x, z); }); }
/* brush over the camp spot: wildland, cleared once, gives sticks (logs) */
function frBrushNode(k, x, z) {
  const n = makeNode('tree', x, z, 7300 + k); n.gate = 'frost_brush'; n.fk = k; n.g.remove(n.main);
  n.main = new T.Mesh(new T.IcosahedronGeometry(0.75, 0), FR_MAT.brush); n.main.scale.set(1.2, 0.7, 1.1); n.main.position.y = 0.35; n.full = 1; n.main.castShadow = true; n.g.add(n.main);
  const cap = new T.Mesh(new T.SphereGeometry(0.62, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), FR_MAT.snow); cap.position.y = 0.48; n.main.add(cap); n.hp = 4; n.hpMax = 4;
}
/* the camp: a ring of stones once cleared, then the fire, then the tent */
function frCampModel() {
  const S = frS(); if (FR.camp) sc.remove(FR.camp); const g = FR.camp = new T.Group(); g.position.set(FR_CAMP.x, 0, FR_CAMP.z); sc.add(g); if (!frCampClear()) return;
  const fx = -0.6, fz = 0.6;
  for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283, m = new T.Mesh(new T.IcosahedronGeometry(0.16, 0), FR_MAT.rock); m.position.set(fx + Math.cos(a) * 0.55, 0.08, fz + Math.sin(a) * 0.55); g.add(m); }
  if (S.fire) { [0, 1.57].forEach((r) => { const l = new T.Mesh(new T.CylinderGeometry(0.08, 0.08, 0.8, 6), FR_MAT.wood); l.rotation.z = 1.4; l.rotation.y = r; l.position.set(fx, 0.12, fz); g.add(l); });
    FR.flame = new T.Mesh(new T.ConeGeometry(0.26, 0.7, 7), FR_MAT.flame); FR.flame.position.set(fx, 0.45, fz); g.add(FR.flame);
    if (!FR.light) { FR.light = new T.PointLight('#ffae5c', 1.2, 7, 1.6); sc.add(FR.light); } FR.light.position.set(FR_CAMP.x + fx, 1.1, FR_CAMP.z + fz); }
  if (S.tent) { const tg = new T.Group(); tg.position.set(1.0, 0, -0.9); g.add(tg); const sh = new T.Shape(); sh.moveTo(-1.1, 0); sh.lineTo(1.1, 0); sh.lineTo(0, 1.4); sh.lineTo(-1.1, 0); /* a ridge tent: a triangle drawn out into a prism */
    const q = new T.ExtrudeGeometry(sh, { depth: 2.2, bevelEnabled: false }); q.translate(0, 0, -1.1); const tent = new T.Mesh(q, FR_MAT.tent); tent.castShadow = true; tg.add(tent);
    const door = new T.Mesh(new T.PlaneGeometry(0.7, 0.9), FR_MAT.old); door.position.set(0, 0.45, 1.11); tg.add(door); }
}
function frDriftNode(k, x, z) {
  const n = makeNode('boulder', x, z, 7100 + k); n.gate = 'frost_drift'; n.fk = k; n.tier = 1;
  n.g.remove(n.main); n.main = new T.Mesh(new T.SphereGeometry(0.95, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), FR_MAT.snow); n.main.scale.set(1.25, 1.1, 1.0); n.full = 1; n.main.castShadow = true; n.main.receiveShadow = true; n.g.add(n.main);
  n.hp = 8; n.hpMax = 8; FR.drift.push(n);
}
function frIceNodes() {
  const S = frS(); if (FR.iceTag) { sc.remove(FR.iceTag); FR.iceTag = null; }
  FR_ICE.at.forEach(([x, z], k) => { if (S.ice[k]) return; const n = makeNode('boulder', x, z, 7200 + k); n.gate = 'frost_ice'; n.fk = k; n.tier = 1;
    n.g.remove(n.main); n.main = new T.Mesh(new T.BoxGeometry(1.1, 1.5, 1.2), FR_MAT.ice); n.main.position.y = 0.75; n.full = 1; n.g.add(n.main); n.hp = 10; n.hpMax = 10; FR.ice.push(n); });
}
/* the barn: a ruin (low broken walls, a fallen beam) or rebuilt (walls, a red roof, a door, goats) */
function frBarnModel(built) {
  if (FR.barn) sc.remove(FR.barn); const g = FR.barn = new T.Group(); g.position.set(FR_BARN.x, 0, FR_BARN.z); sc.add(g);
  const add = (w, h, d, mat, x, y, z, ry) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); if (ry) m.rotation.y = ry; m.castShadow = true; m.receiveShadow = true; g.add(m); return m; };
  if (!built) {
    add(4.4, 0.7, 0.3, FR_MAT.old, 0, 0.35, -1.6); add(0.3, 1.1, 3.2, FR_MAT.old, -2.1, 0.55, 0); add(0.3, 0.45, 1.4, FR_MAT.old, 2.1, 0.22, -0.9); add(1.6, 0.5, 0.3, FR_MAT.old, -1.2, 0.25, 1.6);
    add(3.6, 0.22, 0.26, FR_MAT.wood, 0.4, 0.14, 0.4, 0.5); add(2.2, 0.18, 0.22, FR_MAT.wood, 0.9, 0.1, -0.5, -0.9); add(0.8, 0.5, 0.8, FR_MAT.snow, 1.4, 0.2, 0.9);
  } else {
    add(4.4, 2.0, 3.2, FR_MAT.wood, 0, 1.0, 0); const r = new T.Mesh(new T.CylinderGeometry(0.01, 2.9, 1.5, 4, 1), FR_MAT.roof); r.rotation.y = Math.PI / 4; r.scale.set(1.15, 1, 0.85); r.position.y = 2.75; r.castShadow = true; g.add(r);
    add(1.1, 1.4, 0.06, FR_MAT.roof, 0, 0.7, 1.62); add(0.5, 0.5, 0.06, new T.MeshStandardMaterial({ color: '#ffd77a', emissive: '#ffb84a', emissiveIntensity: 0.6 }), -1.4, 1.3, 1.62);
  }
}
const frSolid = (b) => !!b && !b.open;
function frStep(dt) {
  if (!BIG) return; if (!FR.built) { if (!state || !state.isle) return; frBuild(); }
  if (inCave) return; const pp = pip.position; FR.t += dt;
  if (pp.x < FR_Q.x0 - 2 || pp.x > FR_Q.x1 + 2) return; /* only on Frost Peaks */
  const B = FR.walls.concat(FR.gaps.drift.m ? [FR.gaps.drift] : [], FR.gaps.ice.m ? [FR.gaps.ice] : []), inB = (x, z) => B.some((b) => Math.abs(x - b.x) < b.w / 2 + 0.3 && Math.abs(z - b.z) < b.d / 2 + 0.3);
  /* a long frame (a hitch while something new is drawn) can carry Pip right through a thin wall: walk the step in small bits and stop at the last free one */
  const L = FR.last; if (L && Math.hypot(pp.x - L[0], pp.z - L[1]) < 12) { const n = Math.ceil(Math.hypot(pp.x - L[0], pp.z - L[1]) / 0.25); let fx = L[0], fz = L[1];
    for (let k = 1; k <= n; k++) { const x = L[0] + (pp.x - L[0]) * k / n, z = L[1] + (pp.z - L[1]) * k / n; if (inB(x, z)) { if (!inB(fx, fz)) { pp.x = fx; pp.z = fz; target.set(fx, 0, fz); } break; } fx = x; fz = z; } }
  B.forEach((b) => mesaOut(b, pp, 0.3)); FR.last = [pp.x, pp.z];
  if (FR.flame) FR.flame.scale.set(1, 0.85 + Math.sin(FR.t * 13) * 0.12 + Math.sin(FR.t * 7.3) * 0.08, 1);
  if (FR.herder) FR.herder.position.y = frS().barn ? Math.abs(Math.sin(FR.t * 3)) * 0.08 : 0; /* a happy hop once the barn is back */
}
ISLE_STEPS.push(frStep);
function frDrop(t, x, z, c) { /* a find goes to the store with a floating "+c" picture (finds.js findGot): finds have no counter on the HUD to fly to */
  state.isle.store[t] = (state.isle.store[t] || 0) + c; const sp = new T.Sprite(new T.SpriteMaterial({ map: hamGiftTex(t, c), transparent: true, depthWrite: false })); sp.scale.set(1.5, 0.75, 1); sp.position.set(x, 1.5, z); sc.add(sp); FD.floats.push({ sp, t: 0, y: 0 });
  const F1 = state.isle.first || (state.isle.first = {}); if (!F1[t]) { F1[t] = 1; foundIt(t); } invDirty = true; Snd.play('sparkle', { gain: 0.45 }); burst(x, 1.0, z, 6); bldBadge(); }
const frGone = (n) => { n.x = n.z = -9999; }; /* a cleared mound leaves nothing to bump into (a gone node still has a small stump) */
ISLE_GATE.frost_brush = (n) => {
  const S = frS(); (S.brush = S.brush || {})[n.fk] = 1; n.dead = 1; n.st = 'gone'; n.main.visible = false; n.stump.visible = false; if (work && work.n === n) work = null; Snd.play('swish', { gain: 0.5 }); frGone(n);
  if (frCampClear()) { frCampModel(); Snd.play('secret', { gain: 0.5 }); } save();
};
ISLE_GATE.frost_drift = (n) => {
  frS().drift[n.fk] = 1; n.dead = 1; n.st = 'gone'; n.main.visible = false; if (work && work.n === n) work = null; frDrop('frost', n.x, n.z, 2); Snd.play('swish', { gain: 0.5 }); frGone(n);
  if (frDriftOpen() && FR.gaps.drift.m) { sc.remove(FR.gaps.drift.m); FR.gaps.drift.m = null; Snd.play('secret', { gain: 0.55 }); } save();
};
ISLE_GATE.frost_ice = (n) => {
  frS().ice[n.fk] = 1; n.dead = 1; n.st = 'gone'; n.main.visible = false; if (work && work.n === n) work = null; frDrop('frost', n.x, n.z, 1); Snd.play('impact', { gain: 0.5 }); frGone(n);
  if (frIceOpen() && FR.gaps.ice.m) { sc.remove(FR.gaps.ice.m); FR.gaps.ice.m = null; Snd.play('secret', { gain: 0.55 }); } save();
};
/* rebuild the barn: a sign by the ruin once the drift is cleared; paying it puts the barn back and the herder gives the ice pick */
ISLE_KEYS.push({ id: 'frost_barn', ok: () => !!BIG && FR.built && frDriftOpen() && !frS().barn, x: FR_BARN.sign[0], z: FR_BARN.sign[1], cost: FR_BARN.cost,
  open: () => { const S = frS(); S.barn = 1; frBarnModel(true); (FR.goats || []).forEach((g) => { g.visible = true; }); Snd.play('secret', { gain: 0.6 });
    S.pick = 1; foundIt('icepick'); frIceNodes(); save(); } });
/* the first base camp: once the spot is cleared, a campfire, then a tent; the tent is where Pip settles, and the drift north can then be dug */
ISLE_KEYS.push({ id: 'frost_fire', ok: () => !!BIG && FR.built && frCampClear() && !frS().fire, x: FR_CAMP.x - 0.6, z: FR_CAMP.z + 2.0, cost: FR_CAMP.fire,
  open: () => { frS().fire = 1; frCampModel(); Snd.play('secret', { gain: 0.5 }); save(); } });
ISLE_KEYS.push({ id: 'frost_tent', ok: () => !!BIG && FR.built && !!frS().fire && !frS().tent, x: FR_CAMP.x + 1.0, z: FR_CAMP.z + 1.0, cost: FR_CAMP.tent,
  open: () => { frS().tent = 1; frCampModel(); foundIt('leanto'); frDriftNodes(); save(); } });
/* finding the way (Leon 2026-12-14: "I'm having trouble finding the campsites"): on Frost Peaks the guide arrow points at the
   next step, a tall flag stands over the overgrown camp spot, and the dog runs ahead to it the first time Pip arrives */
function frostGoal() {
  if (!BIG || !FR.built || inCave) return null; const pp = pip.position, S = frS(); if (pp.x < FR_Q.x0 - 6 || pp.x > FR_Q.x1 + 2) return null;
  const near = (L) => { let b = null, bd = 1e9; L.forEach((n) => { if (n.st !== 'ready') return; const d = Math.hypot(pp.x - n.x, pp.z - n.z); if (d < bd) { bd = d; b = n; } }); return b; };
  if (!frCampClear()) { const n = near(nodes.filter((q) => q.gate === 'frost_brush')); return n ? [n.x, n.z + 0.9] : null; }
  if (!S.fire) return [FR_CAMP.x - 0.6, FR_CAMP.z + 2.0]; if (!S.tent) return [FR_CAMP.x + 1.0, FR_CAMP.z + 1.0];
  if (!frDriftOpen()) { const n = near(FR.drift); return n ? [n.x, n.z + 1.0] : null; }
  if (!S.barn) return FR_BARN.sign;
  if (!frIceOpen()) { const n = near(FR.ice); return n ? [n.x - 1.0, n.z] : null; }
  return null;
}
function frFlag() { /* a tall pole with an orange flag, seen from the landing and over the trees */
  const g = FR.flag = new T.Group(); g.position.set(FR_CAMP.x + 1.6, 0, FR_CAMP.z - 1.4); sc.add(g);
  const pole = new T.Mesh(new T.CylinderGeometry(0.06, 0.07, 4.2, 6), FR_MAT.wood); pole.position.y = 2.1; g.add(pole);
  const sh = new T.Shape(); sh.moveTo(0, 0); sh.lineTo(1.3, -0.35); sh.lineTo(0, -0.75); const f = FR.flagCloth = new T.Mesh(new T.ShapeGeometry(sh), new T.MeshBasicMaterial({ color: '#ff7a2e', side: T.DoubleSide })); f.position.set(0.04, 4.15, 0); g.add(f);
}
ISLE_STEPS.push((dt) => {
  if (!BIG || !FR.built || inCave) return; const pp = pip.position, S = frS();
  if (!FR.flag && !S.tent) frFlag(); if (FR.flag) { FR.flag.visible = !S.tent; if (FR.flagCloth) FR.flagCloth.rotation.y = Math.sin(FR.t * 2.2) * 0.35; }
  if (!S.led && pp.x > FR_Q.x0 && !frCampClear() && typeof DG !== 'undefined' && !DG.mode && typeof leadBy === 'function') {
    S.led = 1; const L = leadBy(FR_CAMP.x, FR_CAMP.z + 2.6, 0.5, 'leanto'); L.t = 'log'; L.T = 0; L.w = 0; DG.lead = L; DG.mode = 'lead'; if (typeof bark === 'function') bark(0.55); save(); }
});
/* the build bubbles (Leon 2026-12-14: "I can see the outline of the campfire but not where to go to build it"): the same
   floating glass drop as the home camp's rings (spots.js spotTex), over the spot where the next thing will stand, with the
   green hammer badge and a bounce once the counters hold enough. Its sign stands just in front. The signs are also put up
   the moment a step opens: isleSigns() only ran on other events, so the fire and tent signs never appeared on their own. */
ISLE_ICON.barn = (x) => {
  const f = (c) => { x.fillStyle = c; x.fill(); x.stroke(); };
  x.beginPath(); x.moveTo(-19, 18); x.lineTo(-19, -4); x.lineTo(0, -20); x.lineTo(19, -4); x.lineTo(19, 18); x.closePath(); f('#c0533a');
  x.beginPath(); x.rect(-7, 2, 14, 16); f('#f3e2c0'); x.beginPath(); x.moveTo(-7, 2); x.lineTo(7, 18); x.moveTo(7, 2); x.lineTo(-7, 18); x.stroke();
};
const FR_BUB = [{ id: 'frost_fire', pic: 'fire', x: FR_CAMP.x - 0.6, z: FR_CAMP.z + 0.6 }, { id: 'frost_tent', pic: 'leanto', x: FR_CAMP.x + 1.0, z: FR_CAMP.z - 0.9 },
  { id: 'frost_barn', pic: 'barn', x: FR_BARN.x, z: FR_BARN.z }];
ISLE_STEPS.push((dt) => {
  if (!BIG || !FR.built) return;
  const on = ISLE_KEYS.filter((K) => /^frost_/.test(K.id) && K.ok()).map((K) => K.id).join(); if (on !== FR.keysOn) { FR.keysOn = on; isleSigns(); }
  const pp = pip.position;
  FR_BUB.forEach((B, i) => { const K = ISLE_KEYS.find((q) => q.id === B.id), show = !inCave && K.ok();
    if (!B.sp) { if (!show) return; B.sp = isleSprite(null, 1.2); B.sp.position.set(B.x, 2.2, B.z); sc.add(B.sp); }
    B.sp.visible = show; if (!show) return;
    const s = signs.find((q) => q.key === 'q:' + B.id), can = Object.keys(K.cost).every((t) => haveN(t) + (s ? paidN(s, t) : 0) >= K.cost[t]);
    const tex = spotTex(B.pic, can); if (B.sp.material.map !== tex) { B.sp.material.map = tex; B.sp.material.needsUpdate = true; }
    const focus = 1 - smoothstep(1.5, 7, Math.hypot(pp.x - B.x, pp.z - B.z)), hop = reduced ? 0 : can ? Math.abs(Math.sin(FR.t * 3.2 + i)) * 0.25 : Math.sin(FR.t * 2 + i) * 0.06;
    B.sp.position.y = 2.2 + hop; B.sp.scale.setScalar((can ? 1.35 : 1.15) * (0.85 + 0.15 * focus)); });
});
