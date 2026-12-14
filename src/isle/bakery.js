/* ---------- the second person: the baker (Leon, 2026-11-24: "continue with the next villager and upgrade") ----------
   A duck in a chef's hat hides in the old cottage on the orchard island. Open the door and she wants berries; bring them
   and she moves to the camp, next to a dashed plot east of the campfire. Paying the plot builds her clay oven.
   The oven bakes on its own, and takes its time: each pie uses 4 berries from the counters and needs 45 seconds
   (a bubble over the oven fills up like a clock). Pies wait on the oven (up to five; no counter of their own). When Pip runs low on energy, Pip eats a pie
   on the spot (+60) instead of having to walk to the tent. Oven upgrades at her card: faster baking, then two pies at once
   (paid with coins and crystals).
   state.isle.folk.baker: 0 in the cottage, 1 found (wants berries), 2 at the camp (oven plot), 3 oven built. state.isle.bake: progress. */
/* (position: see rules.js) */ /* the bakery is in h2, south of the camp */ // /* the south-east corner of the settlement */
const BAKER_WANT = { berry: 10 }, OVEN_COST = { stone: 12, log: 10 };
/* Leon, 2026-11-28: pies were endless (+60 each, baked all day), so Pip never ran out of energy. Now how MANY and how
   STRONG are two separate things, each its own upgrade at the baker's card:
     the oven (how many): the oven bakes this many pies a day, then rests until Pip has slept: 2, 3, 4, 5;
     the sweet pie (how strong): energy from one pie: 30, 45, 60, 80. */
const PIE_NEED = { berry: 4 }, OVEN_IN = new T.Vector3(OVEN.x, 0.6, OVEN.z + 0.3);
const PIE_DAY = [0, 2, 3, 4, 5], PIE_ENS = [0, 30, 45, 60, 80];
const pieDay = () => PIE_DAY[bldLv('oven')], PIE_EN_OF = () => PIE_ENS[bldLv('sweet')];
const bakeTime = () => [0, 45, 35, 28, 24][bldLv('oven')], bakeBatch = () => 1;
BLD.oven = { max: 4, cost: [null, null, { stone: 12, log: 12, coin: 8 }, { crystal: 6, log: 15, coin: 15 }, { crystal: 10, honey: 3, coin: 25 }], pic: [null, 'oven', 'oven', 'oven', 'oven'] };
BLD.sweet = { max: 4, cost: [null, null, { berry: 20, honey: 2, coin: 10 }, { berry: 30, honey: 4, coin: 18 }, { berry: 40, honey: 6, coin: 30 }], pic: [null, 'pie', 'pie', 'pie', 'pie'] };
const baked = () => bake().day || 0; /* pies baked since Pip last slept */
function bakeWake() { bake().day = 0; }
const ovenUp = () => !!(state.isle && state.isle.folk && state.isle.folk.baker >= 3);
const BK = { g: null, pop: 0, hop: 0, move: null, arr: 0, wait: 0 };
const bake = () => state.isle.bake || (state.isle.bake = { t: 0, on: 0, pies: 0 });
const pies = () => bake().pies || 0;

function bakeryIcon(x, t) {
  const blob = (f) => { x.fillStyle = f; x.fill(); x.stroke(); };
  if (t === 'pie') { x.beginPath(); x.moveTo(-21, 2); x.lineTo(21, 2); x.lineTo(16, 14); x.lineTo(-16, 14); x.closePath(); blob('#c9874a');
    x.beginPath(); x.ellipse(0, 2, 21, 9, 0, Math.PI, 0); x.closePath(); blob('#f0c070');
    x.lineWidth = 2.2; x.strokeStyle = '#b5562f'; x.beginPath(); [-10, 0, 10].forEach((q) => { x.moveTo(q - 3, -5); x.lineTo(q + 3, 1); }); x.stroke();
    x.fillStyle = '#d6406a'; [[-5, -3], [6, -4]].forEach(([a, b]) => { x.beginPath(); x.arc(a, b, 2.4, 0, 7); x.fill(); }); }
  else if (t === 'oven') { x.beginPath(); x.rect(-20, 6, 40, 12); blob('#bdb3a0'); x.beginPath(); x.moveTo(-18, 6); x.quadraticCurveTo(-18, -20, 0, -20); x.quadraticCurveTo(18, -20, 18, 6); x.closePath(); blob('#d08a5a');
    x.beginPath(); x.moveTo(-7, 6); x.quadraticCurveTo(-7, -6, 0, -6); x.quadraticCurveTo(7, -6, 7, 6); x.closePath(); blob('#3a2418');
    x.fillStyle = '#ff9a3a'; x.beginPath(); x.ellipse(0, 4, 5, 2.4, 0, 0, 7); x.fill(); x.beginPath(); x.rect(8, -26, 6, 10); blob('#8a806e'); }
}
const PIE_GEO = (() => { const L = []; let q = new T.CylinderGeometry(0.17, 0.14, 0.07, 14); q.translate(0, 0.035, 0); L.push(fac(q, '#c9874a', 2960));
  q = new T.SphereGeometry(0.165, 14, 5, 0, Math.PI * 2, 0, Math.PI / 2); q.scale(1, 0.32, 1); q.translate(0, 0.07, 0); L.push(fac(q, (cx, cy, cz, i) => new T.Color(i % 7 === 0 ? '#d6406a' : '#f0c070'), 2961));
  return merged(L.map((g) => (g.index ? g.toNonIndexed() : g)), MAT, new T.Group()).geometry; })();

function bakerModel() {
  const g = new T.Group(), body = guestModel2('duck'); body.scale.setScalar(1.3); g.add(body);
  const L = [];
  let q = new T.CylinderGeometry(0.2, 0.25, 0.4, 12, 1, true, -1.1, 2.2); q.translate(0, 0.37, 0.03); L.push(fac(q, (cx, cy, cz, i) => shadeY('#fbf3e4', cy, 0.15, 0.6, i, 0.25), 2950)); /* a white apron */
  q = new T.CylinderGeometry(0.13, 0.12, 0.16, 12); q.translate(0, 1.11, -0.01); L.push(fac(q, '#fbf8f0', 2951)); /* the chef's hat */
  q = new T.SphereGeometry(0.17, 12, 8); q.scale(1, 0.62, 1); q.translate(0, 1.23, -0.01); L.push(fac(q, (cx, cy, cz, i) => tone('#ffffff', i, 0.2), 2952));
  const ap = new T.Group(); ap.scale.setScalar(1.3); merged(L.map((g) => (g.index ? g.toNonIndexed() : g)), islandScatterFinish('cloth'), ap); g.add(ap);
  const pie = new T.Mesh(PIE_GEO, islandScatterFinish('clay')); pie.position.set(0.0, 0.72, 0.42); g.add(pie); BK.pie = pie; /* she holds out a pie */
  sc.add(g); return g;
}
function bakerSpot() {
  if (folk().baker === 1) { const R = ruins.find((r) => r.A.id === 'm2'); if (R) { const c = Math.cos(R.rot), s = Math.sin(R.rot), P = [1, -1].map((k) => [R.x + s * 1.75 + c * 0.95 * k, R.z + c * 1.75 - s * 0.95 * k]);
    const busy = ([x, z]) => nodes.filter((n) => n.kind !== 'planks' && (Math.hypot(n.x - x, n.z - z) < 1.3 || (Math.abs(n.x - x) < 1.2 && n.z > z && n.z - z < 3))).length; return busy(P[0]) <= busy(P[1]) ? P[0] : P[1]; } }
  if (!HAS.h2) { BK.away = 1; return [1.0, 1.6]; } /* waits by the fire until her corner of the island is bought */
  BK.away = 0; return [BAKER_AT.x, BAKER_AT.z];
}
function bakerPlace() { const [x, z] = bakerSpot(); BK.g.position.set(x, 0, z); BK.g.rotation.y = 0; }

let ovenG = null, ovenFire = null, ovenGlow = null, ovenRing = null; const ovenPies = [];
const pieSp = isleSprite(null, 0.85); pieSp.visible = false; sc.add(pieSp);
const pieCv = document.createElement('canvas'); pieCv.width = pieCv.height = 128; const pieTex = new T.CanvasTexture(pieCv); pieSp.material.map = pieTex;
function pieDraw(f, ok, rest) { /* a pie in a bubble, with a ring that fills while it bakes; faded when the counters lack berries or hay */
  const x = pieCv.getContext('2d'); x.clearRect(0, 0, 128, 128);
  x.beginPath(); x.arc(64, 60, 50, 0, 7); x.fillStyle = '#fff6e4'; x.fill(); x.lineWidth = 5; x.strokeStyle = '#6e4426'; x.stroke();
  if (f > 0) { x.beginPath(); x.arc(64, 60, 50, -Math.PI / 2, -Math.PI / 2 + f * Math.PI * 2); x.lineWidth = 9; x.strokeStyle = '#74a857'; x.stroke(); }
  x.globalAlpha = ok ? 1 : 0.4; isleIcon(x, 'pie', 64, 62, 1.6); x.globalAlpha = 1;
  if (rest) { x.beginPath(); x.arc(98, 32, 17, 0, 7); x.fillStyle = '#3b3348'; x.fill(); x.beginPath(); x.arc(101, 30, 10, 0.6, 5.7); x.arc(95, 28, 8, 5.2, 1.1, true); x.closePath(); x.fillStyle = '#ffe9a0'; x.fill(); } /* a moon: more after a sleep */
  if (!ok) isleIcon(x, 'berry', 64, 100, 0.6);
  pieTex.needsUpdate = true;
}
function ovenBuild(anim) {
  if (ovenG) return;
  const g = new T.Group(); g.position.set(OVEN.x, 0, OVEN.z); sc.add(g); const L = [];
  let q;
  kitStone(L, 1.3, 0.5, 1.3, 0, 0, 0, 2970, { hole: [-0.3, 0.3, 0, 0.3], th: 0.15, ch: 0.167 }); /* stone base with a wood store */
  q = new T.BoxGeometry(1.42, 0.07, 1.42); q.translate(0, 0.535, 0); L.push(fac(q, (cx, cy, cz, i) => tone('#958b78', i, 0.4), 3600));
  for (let k = 0; k < 5; k++) { const lx = -0.2 + (k % 3) * 0.2 - (k > 2 ? -0.1 : 0), ly = 0.08 + (k > 2 ? 0.15 : 0); q = new T.CylinderGeometry(0.08, 0.08, 0.3, 8); q.rotateX(Math.PI / 2); q.translate(lx, ly, 0.42); L.push(fac(q, () => tone('#96683f', k, 0.6), 3610 + k));
    q = new T.CylinderGeometry(0.06, 0.06, 0.012, 8); q.rotateX(Math.PI / 2); q.translate(lx, ly, 0.575); L.push(fac(q, () => tone('#e7c48f', k, 0.4), 3620 + k)); }
  /* the dome: real bricks in rings over a clay core, an arch of bricks round the mouth */
  const DR = 0.56, dy = 0.57, dz = -0.15, BR = ['#c9764a', '#b8653c', '#d48a5a', '#a85a36'];
  q = new T.SphereGeometry(DR - 0.045, 18, 9, 0, Math.PI * 2, 0, Math.PI / 2); q.translate(0, dy, dz); L.push(fac(q, () => new T.Color('#7a4c32'), 3630));
  for (let r = 0; r < 6; r++) { const ph = 0.11 + r * 0.25, rr = DR * Math.cos(ph), n = Math.max(5, Math.round(6.283 * rr / 0.2));
    for (let k = 0; k < n; k++) { const an = (k + (r % 2) * 0.5) / n * 6.283, w0 = Math.atan2(Math.sin(an), Math.cos(an)); if (r < 2 && Math.abs(w0) < 0.5) continue;
      const sd = 3640 + r * 40 + k, col = tone(BR[Math.floor(hash(sd, 5) * 4)], sd, 0.7).multiplyScalar(r < 3 && Math.abs(w0) < 0.9 ? 0.72 : 1); /* sooty round the mouth */
      const b = new T.BoxGeometry(6.283 * rr / n - 0.022, 0.118, 0.085); b.rotateX(-ph); b.translate(0, DR * Math.sin(ph) - 0.04, DR * Math.cos(ph) - 0.04); b.rotateY(an); b.translate(0, dy, dz); L.push(fac(b, () => col, sd)); } }
  q = ico(0.13, 1, 3890); q.scale(1, 0.5, 1); q.translate(0, dy + DR - 0.07, dz); L.push(fac(q, () => new T.Color('#b8653c'), 3890));
  for (let k = 0; k < 7; k++) { const an = (k + 0.5) / 7 * Math.PI, b = new T.BoxGeometry(0.105, 0.085, 0.16); b.rotateZ(an - Math.PI / 2); b.translate(Math.cos(an) * 0.27, dy + Math.sin(an) * 0.27, 0.37); L.push(fac(b, () => tone(BR[k % 4], k, 0.6).multiplyScalar(0.9), 3900 + k)); }
  kitStone(L, 0.27, 0.5, 0.27, 0.2, 0.98, -0.45, 3910, { ch: 0.085, bl: 0.135, th: 0.07, cols: BR, core: '#5a3a28' }); /* brick chimney */
  q = new T.BoxGeometry(0.34, 0.05, 0.34); q.translate(0.2, 1.5, -0.45); L.push(fac(q, () => new T.Color('#8a806e'), 3960));
  /* a side table under a striped awning, the peel leaning on it, flour sacks and firewood */
  const tableStart=L.length;
  [0, 1, 2].forEach((k) => { q = new T.BoxGeometry(0.56, 0.05, 0.125); q.translate(-0.97, 0.6, 0.02 + k * 0.13); L.push(fac(q, () => tone(k % 2 ? '#b9824c' : '#a8774f', k, 0.5), 2973 + k)); });
  [[-1.2, -0.02], [-0.74, -0.02], [-1.2, 0.3], [-0.74, 0.3]].forEach(([x, z], k) => { const l = new T.BoxGeometry(0.055, 0.58, 0.055); l.translate(x, 0.29, z); L.push(fac(l, () => new T.Color('#8a6a4e'), 2976 + k)); });
  [[-1.45, -0.25, 1.18], [-1.45, 0.6, 1.18], [-0.7, -0.25, 1.5], [-0.7, 0.6, 1.5]].forEach(([x, z, h], k) => { q = new T.CylinderGeometry(0.028, 0.034, h, 6); q.translate(x, h / 2, z); L.push(fac(q, (cx, cy) => shadeY('#8a5f3c', cy, 0, 1.6, k, 0.4), 3970 + k)); });
  islandTag(L,tableStart,'wood'); const awning=L.length;
  for (let k = 0; k < 7; k++) { q = new T.BoxGeometry(0.92, 0.022, 0.134); q.rotateZ(0.4); q.translate(-1.075, 1.36, -0.3 + k * 0.137 + 0.067); L.push(fac(q, () => tone(k % 2 ? '#f6ead0' : '#d9573f', k, 0.4), 3980 + k));
    const fr = new T.BoxGeometry(0.022, 0.1, 0.134); fr.translate(-1.5, 1.14, -0.3 + k * 0.137 + 0.067); L.push(fac(fr, () => tone(k % 2 ? '#f6ead0' : '#d9573f', k, 0.4), 3990 + k)); }
  islandTag(L,awning,'cloth');
  q = new T.CylinderGeometry(0.02, 0.02, 0.9, 5); q.rotateZ(0.35); q.translate(-0.55, 0.45, 0.48); L.push(fac(q, () => new T.Color('#c99158'), 2978));
  q = new T.BoxGeometry(0.22, 0.02, 0.22); q.rotateZ(0.35); q.translate(-0.72, 0.03, 0.48); L.push(fac(q, () => new T.Color('#c99158'), 2979)); islandTag(L,L.length-2,'wood');
  [[-1.05, 0.72, 0.17], [-1.27, 0.66, 0.14]].forEach(([x, z, r], k) => { q = ico(r, 1, 4000 + k, 0.01); q.scale(1, 1.15, 0.85); q.translate(x, r * 1.0, z); L.push(fac(q, (cx, cy, cz, i) => shadeY('#e8dcc0', cy, 0, 0.4, i, 0.3), 4000 + k)); });
  islandTag(L,L.length-2,'cloth'); const logs=L.length;
  for (let k = 0; k < 5; k++) { const row = k < 3 ? 0 : 1; q = new T.CylinderGeometry(0.075, 0.075, 0.42, 8); q.rotateZ(Math.PI / 2); q.translate(0.98, 0.075 + row * 0.13, -0.5 + (k - row * 3) * 0.155 + row * 0.08); L.push(fac(q, () => tone(k % 2 ? '#a8774f' : '#96683f', k + 3, 0.6), 4010 + k)); }
  islandTag(L,logs,'bark');
  islandMix(L,'clay', g);
  /* the mouth: dark, with fire */
  const mouth = new T.Mesh(new T.CircleGeometry(0.225, 16, 0, Math.PI), new T.MeshBasicMaterial({ color: '#1f1410' })); mouth.position.set(0, dy, 0.385); g.add(mouth);
  ovenFire = new T.Mesh(new T.CircleGeometry(0.15, 12, 0, Math.PI), new T.MeshBasicMaterial({ color: '#ff8a3a' })); ovenFire.position.set(0, dy, 0.39); g.add(ovenFire);
  kitFlame(g, -0.05, dy, 0.4, 0.55); kitFlame(g, 0.07, dy, 0.4, 0.4);
  lookFoot(OVEN.x, OVEN.z, 0.85); lookFoot(OVEN.x - 1.05, OVEN.z + 0.2, 0.55);
  ovenGlow = new T.Sprite(new T.SpriteMaterial({ map: softTex(32, 32), color: '#ffb060', transparent: true, opacity: 0.4, depthWrite: false })); ovenGlow.position.set(0, 0.6, 0.6); ovenGlow.scale.set(1.1, 0.9, 1); g.add(ovenGlow);
  /* finished pies wait on the front of the base and on the shelf (up to five shown) */
  [[-0.4, 0.58, 0.5], [0.4, 0.58, 0.5], [-1.1, 0.635, 0.15], [-0.84, 0.635, 0.15], [0.0, 0.58, 0.58]].forEach(([x, y, z]) => { const m = new T.Mesh(PIE_GEO, islandScatterFinish('clay')); m.position.set(x, y, z); m.visible = false; g.add(m); ovenPies.push(m); });
  ovenG = g;
  ovenRing = ropeRing(0.45, 0.6); ovenRing.rotation.x = -Math.PI / 2; ovenRing.position.set(OVEN_RING.x, 0.035, OVEN_RING.z); sc.add(ovenRing);
  if (anim) { g.scale.setScalar(0.01); bldPop = { g, t: 0 }; burst(OVEN.x, 1.2, OVEN.z, 12); }
}

function bakerInit() {
  const F = folk(); F.baker = F.baker || 0; bake();
  if (!F.baker && state.isle.ruins.m2) F.baker = 1;
  if (!BK.g) BK.g = bakerModel();
  BK.g.visible = F.baker >= 1 && (F.baker > 1 || HAS.m2); if (BK.g.visible) bakerPlace();
  if (F.baker >= 3) ovenBuild(false);
  pieDraw(0, true);
}
function bakerRuinOpen(R) { if (R.A.id === 'm2' && !folk().baker) { folk().baker = 1; BK.wait = 2.2; } }
function bakerWants(want) {
  const F = state.isle.folk; if (!F || !BK.g) return;
  if (F.baker === 1 && BK.g.visible && !BK.wait && !BK.move) want.set('p:baker', { kind: 'person', who: 'baker' });
  if (F.baker === 2 && !BK.move && HAS.h2) want.set('f:oven', { kind: 'plot', who: 'oven' });
}
const ovenGhostGeo = (() => { const g = new T.PlaneGeometry(2.6, 1.8, 6, 4); g.rotateX(-Math.PI / 2); return g; })();
function bakerSignMake(w, key) {
  if (w.who === 'baker') { const [x, z] = bakerSpot(), s = signMake({ key, kind: 'person', who: 'baker', A: null, cost: BAKER_WANT, x, z, ghostGeo: tinyGeo, ghostTex, gx: x, gz: z, gy: -5 });
    s.g.children.forEach((m) => { if (m.isMesh) m.visible = false; }); s.ghost.visible = false; s.ring.scale.setScalar(1.35); return true; }
  if (w.who === 'oven') { signMake({ key, kind: 'plot', who: 'oven', A: null, cost: OVEN_COST, x: OVEN_RING.x, z: OVEN_RING.z + 0.1, ghostGeo: ovenGhostGeo, ghostTex, gx: OVEN.x + 0.0, gz: OVEN.z + 0.1, gy: 0.04 }); return true; }
  return false;
}
function bakerBuy(s) {
  if (s.who === 'baker') { folk().baker = 2; BK.move = { t: 0 }; Snd.play('success', { gain: 0.5, f: 'E6' }); burst(BK.g.position.x, 1.5, BK.g.position.z, 10); xpGain(10); return true; }
  if (s.who === 'oven') { folk().baker = 3; ovenBuild(true); ovenIn = true; /* step off and back on to open her card */ Snd.play('success', { gain: 0.5, f: 'C6' }); Snd.play('sparkle', { gain: 0.4 }, 0.15); xpGain(15); bldBadge(); BK.hop = 1; keyGive('map', OVEN.x, OVEN.z + 1.0); /* the map for the stone island bridge */ return true; }
  return false;
}
function ovenLevelUp() { BK.hop = 1; burst(OVEN.x, 1.3, OVEN.z, 10); bldPop = { g: ovenG, t: 0 }; }
function ovenOpen() { if (!ovenUp() || !BM.menu) return; const xu = document.querySelector('.xpUp'); if (xu && !xu.hidden) return; bldOpen(['oven', 'sweet'], [OVEN_RING.x, OVEN_RING.z]); }
function bakerGoal() {
  const F = state.isle.folk; if (!F || !BK.g) return null; const pp = pip.position;
  if (F.baker === 2 && BK.arr > 0 && !BK.away && Math.hypot(pp.x - BAKER_AT.x, pp.z - BAKER_AT.z) > 4) return [OVEN_RING.x, OVEN_RING.z];
  if (F.baker === 3 && ((bldLv('oven') < BLD.oven.max && bldCan('oven')) || (bldLv('sweet') < BLD.sweet.max && bldCan('sweet'))) && Math.hypot(pp.x, pp.z) < 14 && carry.count() < cap()) return [OVEN_RING.x, OVEN_RING.z];
  return null;
}
/* Pip eats a pie when the energy runs low (and is not asleep) */
const eatSp = isleSprite(isleBubble('pie'), 0.85); eatSp.visible = false; sc.add(eatSp);
function pieEat() {
  const I = state.isle; if (!pies() || enSleep || I.en >= enMax() * 0.12) return false;
  bake().pies--; I.en = Math.min(enMax(), I.en + PIE_EN_OF()); enShow = -1;
  eatSp.visible = true; eatSp.t = 1.6; Snd.play('success', { gain: 0.4, f: 'A5' }); burst(pip.position.x, 1.6, pip.position.z, 5); return true;
}

let ovenIn = false, pieT = 0;
function bakerStep(dt) {
  if (!BK.g) return;
  const F = folk(), g = BK.g, pp = pip.position;
  if (BK.wait) { BK.wait -= dt; if (BK.wait <= 0) { BK.wait = 0; bakerPlace(); g.visible = true; BK.pop = 0.001; g.scale.setScalar(0.01); Snd.play('success', { gain: 0.45, f: 'A5' }); burst(g.position.x, 1.4, g.position.z, 8); isleSigns(); } }
  if (BK.pop) { BK.pop = Math.min(1, BK.pop + dt * 2); g.scale.setScalar(BK.pop < 0.7 ? BK.pop / 0.7 * 1.1 : 1.1 - (BK.pop - 0.7) / 0.3 * 0.1); if (BK.pop >= 1) { BK.pop = 0; g.scale.setScalar(1); } }
  if (BK.move) { const M = BK.move; M.t += dt;
    if (M.t < 1.0) g.position.y = Math.abs(Math.sin(M.t * Math.PI * 2)) * 0.35;
    else if (M.w === undefined) { const [x, z] = bakerSpot(); M.w = walkStart(g, x, z); M.t = 1.0; } /* two happy hops, then off home on foot (walkhome.js) */
    else if (M.w) { if (walkStep(M.w, g, dt)) { BK.move = null; walkEnd(g); bakerPlace(); g.rotation.y = Math.atan2(pp.x - g.position.x, pp.z - g.position.z); BK.hop = 1; BK.arr = 25; Snd.play('pop', { gain: 0.35, f: 640 }); isleSigns(); save(); } }
    else if (M.t < 1.35) { g.scale.setScalar(Math.max(0.01, 1 - (M.t - 1.0) / 0.35)); if (!M.puff) { M.puff = 1; Snd.play('whoosh', { gain: 0.4 }); burst(g.position.x, 0.8, g.position.z, 6); } }
    else { BK.move = null; g.position.y = 0; bakerPlace(); BK.pop = 0.001; g.scale.setScalar(0.01); BK.arr = 25; Snd.play('pop', { gain: 0.4, f: 640 }); burst(g.position.x, 1.2, g.position.z, 8); isleSigns(); save(); } }
  if (BK.away && HAS.h2 && F.baker >= 2 && !BK.move && !rising) { BK.away = 0; BK.move = { t: 1.0 }; } /* her corner is bought: off from the fire on foot */
  BK.arr = Math.max(0, BK.arr - dt);
  if (eatSp.visible) { eatSp.t -= dt; eatSp.position.set(pp.x, 2.2 + (1.6 - eatSp.t) * 0.3, pp.z); eatSp.material.opacity = Math.min(1, eatSp.t * 2); if (eatSp.t <= 0) eatSp.visible = false; }
  pieT -= dt; if (pieT <= 0) { pieT = 0.5; pieEat(); }
  if (!g.visible) return;
  if (!BK.move) {
    BK.hop = Math.max(0, BK.hop - dt * 1.6); g.position.y = BK.hop > 0 ? Math.abs(Math.sin(BK.hop * Math.PI * 3)) * 0.3 : 0;
    const d = Math.hypot(pp.x - g.position.x, pp.z - g.position.z), face = d < 4 ? Math.atan2(pp.x - g.position.x, pp.z - g.position.z) : (F.baker >= 3 ? -0.9 : 0);
    let df = face - g.rotation.y; df = Math.atan2(Math.sin(df), Math.cos(df)); g.rotation.y += df * Math.min(1, dt * 5);
    g.children[0].scale.y = 1.3 * (1 + (reduced ? 0 : Math.sin(time * 2.4 + 1) * 0.02));
    BK.pie.visible = F.baker === 1 || (F.baker >= 3 && pies() > 0);
    if (d < 0.5 && d > 1e-4) { pp.x = g.position.x + (pp.x - g.position.x) / d * 0.5; pp.z = g.position.z + (pp.z - g.position.z) / d * 0.5; }
  }
  if (F.baker >= 3 && ovenG) {
    const B = bake(), I = state.isle;
    /* start a pie when the counters hold its berries and hay: they fly from the crate into the oven */
    if (!B.on && pies() < pieDay() && baked() < pieDay() && Object.keys(PIE_NEED).every((t) => haveN(t) >= PIE_NEED[t])) {
      Object.keys(PIE_NEED).forEach((t) => { spendN(t, PIE_NEED[t]).forEach((m) => sc.remove(m)); invWig(t); if (Math.hypot(pp.x - OVEN.x, pp.z - OVEN.z) < 9) for (let k = 0; k < PIE_NEED[t]; k++) { const m = itemModel(t); m.position.set(STORE.x, 0.7, STORE.z); sc.add(m); fly(m, () => OVEN_IN, () => sc.remove(m), 0.5 + k * 0.1); } });
      B.on = 1; B.t = 0; save();
    }
    if (B.on) { B.t += dt; if (B.t >= bakeTime()) { B.on = 0; B.t = 0; B.pies = Math.min(pieDay(), pies() + bakeBatch()); B.day = baked() + 1; BK.hop = 0.6; if (Math.hypot(pp.x - OVEN.x, pp.z - OVEN.z) < 9) { Snd.play('success', { gain: 0.35, f: 'G5' }); burst(OVEN.x, 1.0, OVEN.z + 0.4, 5); } save(); } }
    const rest = !B.on && baked() >= pieDay() && pies() < pieDay(); /* done for today: the bubble shows a sleeping moon */
    const f = B.on ? B.t / bakeTime() : pies() >= pieDay() ? 1 : 0, ok = !rest && (B.on || pies() >= pieDay() || Object.keys(PIE_NEED).every((t) => haveN(t) >= PIE_NEED[t])), key = Math.round(f * 24) + (ok ? 'y' : 'n') + (rest ? 'r' : '');
    pieSp.rest = rest;
    if (key !== pieSp.key) { pieSp.key = key; pieDraw(f, ok, rest); }
    pieSp.visible = true; pieSp.position.set(OVEN.x, 1.75 + (reduced ? 0 : Math.sin(time * 2 + 1) * 0.05), OVEN.z - 0.1);
    ovenPies.forEach((m, k) => { m.visible = k < pies(); });
    const fl = reduced ? 1 : 0.8 + Math.sin(time * 8) * 0.12 + Math.sin(time * 19) * 0.06, hot = B.on ? 1 : 0.45; ovenFire.material.color.setRGB(1, 0.55 * fl * hot + 0.2, 0.2 * fl); ovenGlow.material.opacity = (isNight ? 0.7 : 0.35) * fl * hot;
    /* Pip walks round the oven */
    const ox = OVEN.x - 0.35, bx = pp.x - ox, bz = pp.z - OVEN.z; if (Math.abs(bx) < 1.2 && Math.abs(bz) < 0.85) { if (1.2 - Math.abs(bx) < 0.85 - Math.abs(bz)) pp.x = ox + Math.sign(bx || 1) * 1.2; else pp.z = OVEN.z + Math.sign(bz || 1) * 0.85; }
    const inR = Math.hypot(pp.x - OVEN_RING.x, pp.z - OVEN_RING.z) < 0.55; if (!inR) ovenIn = false; else if (!ovenIn && BM.menu && BM.menu.hidden) { ovenOpen(); ovenIn = !BM.menu.hidden; }
  }
}
/* the two pie cards, in pictures: the oven shows how many pies a day (pies by a moon), the sweet pie how much energy one gives */
function pieRow(x, n, cx, cy, s) { const w = 40 * s; for (let k = 0; k < n; k++) isleIcon(x, 'pie', cx + (k - (n - 1) / 2) * w, cy, 0.95 * s); }
function pieMoon(x, cx, cy, r) { x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fillStyle = '#3b3348'; x.fill(); x.beginPath(); x.arc(cx + r * 0.18, cy - r * 0.1, r * 0.62, 0.6, 5.7); x.arc(cx - r * 0.18, cy - r * 0.22, r * 0.5, 5.2, 1.1, true); x.closePath(); x.fillStyle = '#ffe9a0'; x.fill(); }
function pieBar(x, x0, y, w, full, h) { h = h || 26; x.lineJoin = 'round'; x.beginPath(); x.roundRect(x0, y, w, h, 9); x.fillStyle = '#7cc85a'; x.fill(); x.lineWidth = 4; x.strokeStyle = PAL.ink; x.stroke(); if (full < w) { x.beginPath(); x.roundRect(x0 + full, y + 2.5, w - full, h - 5, 7); x.fillStyle = '#b9ee96'; x.fill(); } }
function pieNum(x, n, cx, cy, sz) { x.font = '700 ' + sz + 'px Fredoka, sans-serif'; x.textAlign = 'center'; x.lineJoin = 'round'; x.lineWidth = sz * 0.2; x.strokeStyle = PAL.ink; x.fillStyle = '#fff6e4'; x.strokeText('\u00d7' + n, cx, cy); x.fillText('\u00d7' + n, cx, cy); x.textAlign = 'start'; }
function pieEff(x, k, lv) {
  if (k === 'oven') { pieMoon(x, 78, 20, 16); isleIcon(x, 'pie', 34, 50, 1.35); pieNum(x, PIE_DAY[lv], 62, 82, 30); }
  else { isleIcon(x, 'pie', 34, 36, 1.2); isleIcon(x, 'bolt', 80, 36, 1.0); const w = 84 * PIE_ENS[lv] / 80; pieBar(x, 6, 66, w, w, 24); }
}
function pieHow(k, lv, next) {
  const c = document.createElement('canvas'); c.width = 400; c.height = 128; const x = c.getContext('2d'); x.lineJoin = x.lineCap = 'round';
  x.beginPath(); x.moveTo(178, 64); x.lineTo(214, 64); x.moveTo(202, 50); x.lineTo(218, 64); x.lineTo(202, 78); x.lineWidth = 9; x.strokeStyle = '#6e4426'; x.stroke();
  if (k === 'oven') { [[70, PIE_DAY[lv]], [290, PIE_DAY[next]]].forEach(([cx, n]) => { isleIcon(x, 'pie', cx, 66, 2.1); pieNum(x, n, cx + 72, 92, 44); pieMoon(x, cx + 76, 28, 21); }); }
  else { [[12, PIE_ENS[lv]], [232, PIE_ENS[next]]].forEach(([x0, e]) => { isleIcon(x, 'pie', x0 + 34, 38, 1.5); isleIcon(x, 'bolt', x0 + 104, 38, 1.3); const w = 156 * e / 80; pieBar(x, x0, 78, w, w, 32); }); }
  return c;
}
