/* ---------- the Winter puzzle island (Leon, 2026-11-28: "let's try winter", a start-page pick of its own, isle.html?quest=1) ----------
   On this island no sign sells a square. Each square rises when Pip solves a puzzle on the one before it:
     w0  three braziers on the frozen lake, lit by sliding into them (ice.js ICE_BUMP)            -> w1 rises
     w1  an ice block pushed into the crack lets Pip walk out to the bell                         -> w2 rises
     w2  a snow block pushed onto the second lake freezes there: a new stop on the way to the beacon -> w3 rises
     w3  two blocks on the two snowflake plates break the ice gate                                -> w4 rises, with the star lens
   The star tower on w1 stays shut (an empty lens over its plot) until Pip brings the lens home. Two quiet secrets: a stone
   circle with one stone missing (w4) and three snow hares to herd into their burrows (w2, once a day).
   The squares cost nothing; their price moved onto the tower and the knitter's house. The map keeps clouds over every
   Winter square Pip has not set foot on yet.
   Saved: state.isle.fq = { lit: { A, B, C }, bell, beacon, gate, lens (1 carried, 2 in the tower), ring, seen: { w0.. }, hare: { day, home: [], wins } }. */
const FQ = { made: {}, q: [], pan: null, init: false, lensT: 0 };
const fq = () => state.isle.fq || (state.isle.fq = { lit: {}, seen: {}, hare: { day: -1, home: [0, 0, 0], wins: 0 } });

ISLE_ICON.lens = (x) => { x.beginPath(); x.arc(0, 0, 17, 0, 7); const g = x.createRadialGradient(-6, -6, 2, 0, 0, 17); g.addColorStop(0, '#ffffff'); g.addColorStop(0.5, '#bfe6ff'); g.addColorStop(1, '#6fb3d9'); x.fillStyle = g; x.fill(); x.lineWidth = 6; x.strokeStyle = '#c9a227'; x.stroke(); x.lineWidth = 3; x.strokeStyle = '#3a2414'; x.beginPath(); x.arc(0, 0, 20, 0, 7); x.stroke();
  x.beginPath(); x.moveTo(-7, -9); x.quadraticCurveTo(-2, -12, 3, -10); x.lineWidth = 3; x.strokeStyle = '#ffffff'; x.stroke(); };
ISLE_ICON.lensgap = (x) => { x.setLineDash([5, 5]); x.beginPath(); x.arc(0, 0, 18, 0, 7); x.fillStyle = 'rgba(255,255,255,.55)'; x.fill(); x.lineWidth = 4; x.strokeStyle = '#7d8794'; x.stroke(); x.setLineDash([]); };

if (ISLE_QUEST) {
  /* the price of the squares moved onto what is left to buy (Build board) */
  LOOP_MON.tower.cost = { crystal: 30, stone: 80, log: 90 };
  LOOP_FOLK.knitter.house = { log: 50, stone: 36 };
  const need0 = LOOP_MON.tower.need; LOOP_MON.tower.need = () => need0() && fq().lens === 2;
  DOCKS.tower.x = 31.4; /* clear of the crack */

  /* ---- the boards (pushblock.js) ---- */
  pbBoard({ id: 'crack', area: 'w1', x0: QUEST_AT.crack.x0, z0: QUEST_AT.crack.z0, look: 'ice', blocks: [[1, 3]],
    rows: ['WWWWWWW', 'sssw-xw', 'ssswwww', 'ssswwww', 'ssswwww'] });
  const BEACON_IN = ['#....#.', '....#K#', '#......', '..#....', '.....#.', '.......'];
  pbBoard({ id: 'beacon', area: 'w2', lake: 'w2', melt: true, look: 'snow', x0: 35.5, z0: -25.5, blocks: [[5, 7]],
    rows: ['sssssssss'].concat(BEACON_IN.map((r) => 's' + r.replace(/[#K]/g, 'x') + 's'), ['sssssssss']) });
  pbBoard({ id: 'plates', area: 'w3', x0: QUEST_AT.yard.x0, z0: QUEST_AT.yard.z0, look: 'ice', blocks: [[1, 3], [4, 3]],
    rows: ['xxxxxx', 'sPsPss', 'ssssss', 'ssssss', 'ssssss'], onPlates: (n) => fqPlates(n) });
  pbBoard({ id: 'ring', area: 'w4', x0: 36.0, z0: -44.4, look: 'stone', quiet: true, blocks: [[1, 3]],
    rows: ['xPx', 'sss', 'sss', 'sss', 'sss'], onPlates: (n) => { if (n && !fq().ring) fqRing(); } });

  /* nothing grows over the puzzle pieces */
  const KEEP = [['w0', QUEST_AT.totem[0], QUEST_AT.totem[1], 1.4], ['w1', 27.7, -36.9, 1.2], ['w4', QUEST_AT.lens[0], QUEST_AT.lens[1], 2.4], ['w4', QUEST_AT.ring.x, QUEST_AT.ring.z, 2.4],
    ['w2', 38.2, -15.6, 1.8], ['w2', 41.6, -15.4, 1.8], ['w2', 44.6, -20.5, 1.8], ['w2', 36.4, -17.6, 1.0], ['w2', 40.4, -17.4, 1.0], ['w2', 44.6, -17.0, 1.0], ['w1', 30.6, -34, 2.8]];
  ISLE_KEEPS.push((a, x, z) => KEEP.some(([id, kx, kz, r]) => a.id === id && Math.hypot(x - kx, z - kz) < r));
  /* the ice gate stands across the plate yard's north side until both plates are pressed */
  ISLE_WALL.push((x, z) => (HAS.w3 && !fq().gate ? -Math.max(Math.abs(x - 37.6) - 2.0, Math.abs(z + 37.1) - 0.45) : -9));
  ISLE_STEPS.push(fqStep);
}

/* ---- little builders ---- */
const fqStoneMat = MAT;
function fqLump(r, sx, sy, sz, x, y, z, col, seed) { const q = ico(r, 1, seed); q.scale(sx, sy, sz); q.translate(x, y, z); return fac(q, (cx, cy, cz, i) => tone(col, i, 0.3), seed); }
function fqGlow(col, s, op) { return hollowGlow(hollowGlowTex(col, 'rgba(255,160,60,.25)'), s, op); }
/* a brazier: a stone post with an iron bowl, snow in the bowl until it is lit */
function fqBrazier(x, z, s, seed) {
  const g = new T.Group(); g.position.set(x, 0, z); sc.add(g); const L = [];
  let q = new T.CylinderGeometry(0.22 * s, 0.3 * s, 0.7 * s, 7); q.translate(0, 0.35 * s, 0); L.push(fac(q, (cx, cy, cz, i) => shadeY('#8f9aa6', cy, 0, 0.7 * s, i, 0.4), seed));
  q = new T.CylinderGeometry(0.42 * s, 0.26 * s, 0.26 * s, 10, 1, true); q.translate(0, 0.82 * s, 0); L.push(fac(q.toNonIndexed(), (cx, cy, cz, i) => tone('#4a4038', i, 0.3), seed + 1));
  q = new T.CylinderGeometry(0.27 * s, 0.27 * s, 0.04, 10); q.translate(0, 0.72 * s, 0); L.push(fac(q, '#2b2420', seed + 2));
  merged(L.map((p) => (p.index ? p.toNonIndexed() : p)), MAT, g);
  const snow = new T.Mesh(fqLump(0.3 * s, 1.25, 0.45, 1.25, 0, 0.92 * s, 0, '#f6faff', seed + 3), MAT); g.add(snow);
  const fl = kitFlame(g, 0, 0.8 * s, 0, 2.6 * s); fl.visible = false;
  const glow = fqGlow('rgba(255,210,120,.9)', 2.2 * s, 0.0); glow.position.y = 1.15 * s; g.add(glow);
  return { g, snow, fl, glow, on: false, t: 0 };
}
function fqLight(b, quiet) {
  if (b.on) return; b.on = true; b.snow.visible = false; b.fl.visible = true; b.t = quiet ? 1 : 0;
  if (!quiet) { Snd.play('whoosh', { gain: 0.4, f: 220 }); Snd.play('ding', { gain: 0.4, f: 520 }); const p = b.g.position; for (let k = 0; k < 6; k++) smokePuff(p.x + (Math.random() - 0.5) * 0.6, 1.1, p.z + (Math.random() - 0.5) * 0.6, '#ffffff'); burst(p.x, 1.3, p.z, 6); }
}
/* queue a square to rise, one at a time, with the camera looking at it */
function fqRaise(id) { if (!HAS[id] && !FQ.q.includes(id)) FQ.q.push(id); }

/* ---- puzzle 1: the braziers on the first lake ---- */
function fqMakeW0() {
  const L = iceLakeOf('w0'); if (!L) return; FQ.br = {};
  (L.A.ice.fire || []).forEach(([c, r, id], k) => { const [x, z] = iceAt(L, c, r); FQ.br[id] = fqBrazier(x, z, 1, 9100 + k * 7); if (fq().lit[id]) fqLight(FQ.br[id], true); });
  /* the snowman by the shore holds three little bowls: one lights for each brazier, so the count reads without words */
  const [tx, tz] = QUEST_AT.totem, g = new T.Group(); g.position.set(tx, 0, tz); g.rotation.y = 0.5; sc.add(g); const P = [];
  P.push(fqLump(0.5, 1, 0.9, 1, 0, 0.45, 0, '#f6faff', 9140), fqLump(0.36, 1, 0.95, 1, 0, 1.12, 0, '#f6faff', 9141), fqLump(0.26, 1, 1, 1, 0, 1.6, 0, '#f6faff', 9142));
  [[-0.09, 1.66], [0.09, 1.66]].forEach(([ex, ey], k) => P.push(fqLump(0.035, 1, 1, 1, ex, ey, 0.23, '#2b2420', 9143 + k)));
  { const q = new T.ConeGeometry(0.05, 0.22, 6); q.rotateX(Math.PI / 2); q.translate(0, 1.58, 0.33); P.push(fac(q, '#ef7d2e', 9146)); }
  { const q = new T.BoxGeometry(1.5, 0.08, 0.16); q.translate(0, 1.1, 0.34); P.push(fac(q, (cx, cy, cz, i) => tone('#8a6a4a', i, 0.3), 9147)); } /* the stick it holds out */
  merged(P.map((p) => (p.index ? p.toNonIndexed() : p)), MAT, g);
  FQ.cups = ['A', 'B', 'C'].map((id, k) => { const c = fqBrazier(0, 0, 0.32, 9150 + k * 5); sc.remove(c.g); c.g.position.set(-0.55 + k * 0.55, 1.14, 0.34); g.add(c.g); if (fq().lit[id]) fqLight(c, true); return c; });
  lookFoot(tx, tz, 0.6, 0.6, 0.3);
}
ICE_BUMP.push((L, c, r) => {
  if (!ISLE_QUEST) return; const id = L.A.id, F = (L.A.ice.fire || []).find((f) => f[0] === c && f[1] === r); if (!F) return;
  if (id === 'w0' && FQ.br && !fq().lit[F[2]]) { fq().lit[F[2]] = 1; fqLight(FQ.br[F[2]]); const n = Object.keys(fq().lit).length; fqLight(FQ.cups[['A', 'B', 'C'].indexOf(F[2])]); save();
    if (n >= 3) { Snd.play('success', { gain: 0.5 }, 0.5); fqRaise('w1'); } }
  if (id === 'w2' && F[2] === 'K' && FQ.beacon && !fq().beacon) { fq().beacon = 1; fqLight(FQ.beacon); FQ.beam.visible = true; FQ.beamT = 0; Snd.play('bell', { gain: 0.5, f: 'C5' }, 0.3); save(); fqRaise('w3'); }
});

/* ---- puzzle 2: the bell beyond the crack ---- */
function fqMakeW1() {
  const g = new T.Group(); g.position.set(27.7, 0, -36.9); sc.add(g); const L = [];
  [-0.42, 0.42].forEach((dx, k) => { const q = new T.CylinderGeometry(0.07, 0.09, 1.7, 6); q.translate(dx, 0.85, 0); L.push(fac(q, (cx, cy, cz, i) => tone('#7a5638', i, 0.3), 9200 + k)); });
  { const q = new T.BoxGeometry(1.1, 0.12, 0.14); q.translate(0, 1.7, 0); L.push(fac(q, (cx, cy, cz, i) => tone('#6a4a30', i, 0.3), 9203)); }
  { const q = fqLump(0.3, 2.0, 0.5, 1.2, 0, 1.8, 0, '#f6faff', 9204); L.push(q); } /* snow on the beam */
  merged(L.map((p) => (p.index ? p.toNonIndexed() : p)), MAT, g);
  const bell = new T.Group(); bell.position.y = 1.64; g.add(bell);
  const pts = [[0.04, 0], [0.16, -0.05], [0.2, -0.22], [0.24, -0.42], [0.31, -0.52], [0.3, -0.56], [0, -0.56]].map(([a, b]) => new T.Vector2(a, b));
  const bm = new T.Mesh(new T.LatheGeometry(pts, 14), new T.MeshStandardMaterial({ color: '#c9933a', roughness: 0.35, metalness: 0.6, side: T.DoubleSide })); bm.castShadow = true; bell.add(bm);
  const cl = new T.Mesh(new T.SphereGeometry(0.06, 8, 6), new T.MeshStandardMaterial({ color: '#5a4a3a' })); cl.position.y = -0.5; bell.add(cl);
  FQ.bell = { g, bell, swing: fq().bell ? 0 : 0, t: 0 }; lookFoot(27.7, -36.9, 0.6, 0.4, 0.3);
}
/* ---- puzzle 3: the beacon on the second lake ---- */
function fqMakeW2() {
  const L = iceLakeOf('w2'); if (!L) return; const [x, z] = iceAt(L, 5, 1);
  const b = fqBrazier(x, z, 1.35, 9300); FQ.beacon = b;
  const q = new T.CylinderGeometry(0.35, 0.6, 14, 12, 1, true); q.translate(0, 7.5, 0);
  FQ.beam = new T.Mesh(q, new T.MeshBasicMaterial({ color: '#ffd98a', transparent: true, opacity: 0.22, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide })); b.g.add(FQ.beam); FQ.beam.visible = false;
  if (fq().beacon) { fqLight(b, true); FQ.beam.visible = true; }
  fqHares();
}
/* ---- puzzle 4: the plate yard and its ice gate ---- */
function fqMakeW3() {
  const g = new T.Group(); g.position.set(37.6, 0, -37.1); sc.add(g); const L = [];
  for (let k = 0; k < 7; k++) { const q = new T.OctahedronGeometry(0.42 + hash(k, 9400) * 0.18, 0); q.scale(0.75, 2.2 + hash(k, 9401) * 0.9, 0.6); q.translate(-1.8 + k * 0.6, 0.9, (hash(k, 9402) - 0.5) * 0.2); L.push(fac(q.toNonIndexed(), () => new T.Color(k % 2 ? '#bfe6ff' : '#9fd6f5'), 9403 + k)); }
  merged(L, crystalMat, g);
  /* two lights over the gate: one for each plate */
  FQ.gl = [-0.6, 0.6].map((dx) => { const m = new T.Mesh(new T.SphereGeometry(0.16, 12, 8), new T.MeshBasicMaterial({ color: '#7d8794' })); m.position.set(dx, 2.6, 0.2); g.add(m); return m; });
  FQ.gate = { g, t: fq().gate ? 9 : 0 }; if (fq().gate) g.visible = false;
}
function fqPlates(n) {
  if (FQ.gl) FQ.gl.forEach((m, k) => m.material.color.set(k < n ? '#5fd0ff' : '#7d8794'));
  if (n >= 2 && !fq().gate) { fq().gate = 1; save(); FQ.gate.t = 0.001; Snd.play('impact', { gain: 0.5 }); Snd.play('sparkle', { gain: 0.5 }); fqRaise('w4'); }
}
/* ---- w4: the star lens on its ice pedestal, and the stone circle ---- */
function fqLensMesh() {
  const g = new T.Group();
  const rim = new T.Mesh(new T.TorusGeometry(0.34, 0.06, 8, 24), new T.MeshStandardMaterial({ color: '#d9ac2a', roughness: 0.3, metalness: 0.7 })); g.add(rim);
  const gl = new T.Mesh(new T.CircleGeometry(0.33, 24), new T.MeshStandardMaterial({ color: '#cdeeff', roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.75, emissive: '#5fb3e0', emissiveIntensity: 0.35, side: T.DoubleSide })); g.add(gl);
  return g;
}
function fqMakeW4() {
  const [lx, lz] = QUEST_AT.lens, g = new T.Group(); g.position.set(lx, 0, lz); sc.add(g);
  const q = new T.CylinderGeometry(0.32, 0.45, 1.0, 6); q.translate(0, 0.5, 0); const ped = new T.Mesh(q, pbIceMat); ped.renderOrder = 2; ped.castShadow = true; g.add(ped);
  FQ.lensG = fqLensMesh(); FQ.lensG.position.y = 1.45; g.add(FQ.lensG);
  FQ.lensGlow = fqGlow('rgba(200,240,255,.9)', 2.0, 0.6); FQ.lensGlow.position.y = 1.45; g.add(FQ.lensGlow);
  FQ.ped = g; lookFoot(lx, lz, 0.6, 0.6, 0.3);
  if (fq().lens) { FQ.lensG.visible = false; FQ.lensGlow.visible = false; }
  /* six frosted stones in a ring with a gap to the south; the seventh is the push block lying three steps off */
  const R = QUEST_AT.ring, P = [];
  for (let k = 0; k < 7; k++) { if (k === 0) continue; const a = Math.PI / 2 + k / 7 * Math.PI * 2, x = R.x + Math.cos(a) * 1.6, z = R.z + Math.sin(a) * 1.6;
    const s = ico(0.4, 1, 9500 + k); s.scale(0.85, 1.6, 0.75); s.rotateY(a); s.translate(x, 0.55, z); P.push(fac(s, (cx, cy, cz, i) => (cy > 0.95 ? tone('#f4f9ff', i, 0.2) : shadeY('#9a9690', cy, 0, 1.1, i, 0.4)), 9500 + k)); lookFoot(x, z, 0.4, 0.4, 0.3); }
  FQ.ring = merged(P.map((p) => (p.index ? p.toNonIndexed() : p)), MAT, sc);
  if (fq().ring && !state.isle.chests['fq-ring']) fqRingChest(true);
}
function fqRing() {
  fq().ring = 1; save(); Snd.play('secret', { gain: 0.6 }); const R = QUEST_AT.ring;
  for (let k = 0; k < 10; k++) smokePuff(R.x + Math.cos(k) * 0.9, 0.3 + k * 0.08, R.z + Math.sin(k) * 0.9, '#ffffff'); FQ.hum = 1.2;
  setTimeout(() => fqRingChest(false), 900);
}
function fqRingChest(quiet) { const R = QUEST_AT.ring, c = makeChest(R.x, R.z - 0.4, { coin: 40, crystal: 10 }, 'fq-ring'); if (quiet) { c.pop = 1; c.g.scale.setScalar(1); } else Snd.play('riser', { gain: 0.4 }); }

/* ---- the star tower waits for the lens ---- */
function fqTowerShut() {
  const S = LOOP_SITES.tower, g = new T.Group(); g.position.set(S.x, 0, S.z); sc.add(g); const L = [];
  for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283, q = ico(0.3, 1, 9600 + k); q.scale(1.1, 0.6, 0.9); q.translate(Math.cos(a) * 1.15, 0.15, Math.sin(a) * 1.15); L.push(fac(q, (cx, cy, cz, i) => shadeY('#9aa3ac', cy, 0, 0.4, i, 0.4), 9600 + k)); }
  [-0.5, 0.5].forEach((dx, k) => { const q = new T.BoxGeometry(0.16, 1.9, 0.16); q.translate(dx, 0.95, 0); L.push(fac(q, (cx, cy, cz, i) => tone('#7a5638', i, 0.3), 9610 + k)); });
  { const q = new T.BoxGeometry(1.16, 0.16, 0.16); q.translate(0, 1.95, 0); L.push(fac(q, (cx, cy, cz, i) => tone('#6a4a30', i, 0.3), 9612)); }
  merged(L.map((p) => (p.index ? p.toNonIndexed() : p)), MAT, g);
  const frame = new T.Mesh(new T.TorusGeometry(0.36, 0.05, 6, 22), new T.MeshStandardMaterial({ color: '#8b939c', roughness: 0.6 })); frame.position.y = 1.45; g.add(frame);
  const pic = isleSprite(isleBubble('lensgap'), 1.1); pic.position.y = 2.7; g.add(pic);
  FQ.tower = { g, pic, frame };
}
function fqTowerOpen() { if (!FQ.tower) return; sc.remove(FQ.tower.g); FQ.tower = null; }

/* ---- the snow hares (a secret on w2): each hops away from Pip; herd all three into their burrows ---- */
const FQ_BURROW = [[38.2, -15.6], [41.6, -15.4], [44.6, -20.5]], FQ_HARE0 = [[36.4, -17.6], [40.4, -17.4], [44.6, -17.0]];
function fqHareMesh(k) {
  const g = new T.Group(), P = [];
  P.push(fqLump(0.22, 1.2, 0.9, 1.45, 0, 0.22, 0, '#ffffff', 9700 + k), fqLump(0.15, 1, 1, 1.05, 0, 0.38, 0.24, '#ffffff', 9702 + k));
  [-0.06, 0.06].forEach((dx, j) => { const q = new T.CylinderGeometry(0.03, 0.04, 0.28, 6); q.rotateX(-0.35); q.rotateZ(dx * 4); q.translate(dx, 0.6, 0.18); P.push(fac(q.index ? q.toNonIndexed() : q, (cx, cy, cz, i) => tone(cy > 0.66 ? '#e9dde4' : '#ffffff', i, 0.15), 9704 + j)); });
  P.push(fqLump(0.025, 1, 1, 1, 0, 0.39, 0.39, '#e58aa6', 9707), fqLump(0.07, 1, 1, 1, 0, 0.24, -0.3, '#ffffff', 9708));
  [-0.06, 0.06].forEach((dx, j) => P.push(fqLump(0.02, 1, 1, 1, dx, 0.44, 0.36, '#2b2420', 9709 + j)));
  merged(P.map((p) => (p.index ? p.toNonIndexed() : p)), MAT, g); g.children.forEach((m) => { m.castShadow = true; }); return g;
}
function fqHares() {
  FQ.burrow = FQ_BURROW.map(([x, z], k) => { const g = new T.Group(); g.position.set(x, 0, z); sc.add(g);
    const hole = new T.Mesh(new T.CircleGeometry(0.3, 16), new T.MeshBasicMaterial({ color: '#2a3440' })); hole.rotation.x = -Math.PI / 2; hole.position.y = 0.05; g.add(hole);
    const L = []; for (let j = 0; j < 7; j++) { const a = j / 7 * 6.283; L.push(fqLump(0.16, 1.3, 0.5, 1.0, Math.cos(a) * 0.38, 0.04, Math.sin(a) * 0.38, '#f1f7fd', 9720 + k * 9 + j)); } merged(L.map((p) => (p.index ? p.toNonIndexed() : p)), MAT, g);
    return g; });
  FQ.hares = FQ_HARE0.map((p, k) => { const m = fqHareMesh(k); m.position.set(p[0], 0, p[1]); sc.add(m); return { k, m, x: p[0], z: p[1], hop: 0, fx: 0, fz: 0, tx: 0, tz: 0, home: 0, look: hash(k, 9750) * 6 }; });
  fqHareDay(true);
}
function fqHareDay(first) {
  const H = fq().hare, day = Math.floor(state.clock / DAY);
  if (H.day !== day) { H.day = day; H.home = [0, 0, 0]; }
  FQ.hares.forEach((h, k) => { h.home = H.home[k]; h.hop = 0; h.m.visible = !h.home; h.m.scale.setScalar(1); if (!h.home) { h.x = FQ_HARE0[k][0]; h.z = FQ_HARE0[k][1]; h.m.position.set(h.x, 0, h.z); } });
}
const fqHareOk = (x, z, me) => x > 34.7 && x < 45.3 && z > -25.3 && z < -14.7 && walkSdf(x, z) < -0.35 && !iceHere(x, z) && !iceHere(x + 0.4, z) && !iceHere(x - 0.4, z) && !iceHere(x, z + 0.4) && !iceHere(x, z - 0.4) && FQ.hares.every((o) => o === me || o.home || Math.hypot(o.x - x, o.z - z) > 0.7);
function fqHareStep(dt) {
  const pp = pip.position, H = fq().hare; if (Math.floor(state.clock / DAY) !== H.day) fqHareDay();
  FQ.hares.forEach((h) => {
    if (h.home && !h.hop) return;
    if (h.hop) { h.hop += dt / 0.42; const u = Math.min(1, h.hop); h.m.position.set(h.fx + (h.tx - h.fx) * u, Math.sin(u * Math.PI) * 0.45, h.fz + (h.tz - h.fz) * u);
      if (u >= 1) { h.hop = 0; h.x = h.tx; h.z = h.tz; if (h.dive) { h.dive = 0; h.m.visible = false; smokePuff(h.x, 0.3, h.z, '#ffffff'); smokePuff(h.x, 0.4, h.z, '#ffffff'); Snd.play('pop', { gain: 0.4, f: 520 }); H.home[h.k] = 1; save();
        if (H.home.every(Boolean)) fqHareWin(); } }
      return; }
    h.look -= dt; if (h.look < 0) { h.look = 1.5 + Math.random() * 2; h.m.rotation.y += (Math.random() - 0.5) * 1.4; }
    const dx = h.x - pp.x, dz = h.z - pp.z, d = Math.hypot(dx, dz); if (d > 2.2 || d < 1e-3) return;
    const a0 = Math.atan2(dx, dz); let go = null;
    for (const da of [0, 0.45, -0.45, 0.9, -0.9]) { const a = a0 + da, x = h.x + Math.sin(a) * 1.8, z = h.z + Math.cos(a) * 1.8; if (fqHareOk(x, z, h)) { go = [x, z, a]; break; } }
    if (!go) return;
    const b = FQ_BURROW.findIndex((q, k) => !FQ.hares.some((o) => o.home && o.k === k) && Math.hypot(q[0] - go[0], q[1] - go[1]) < 1.25 && !FQ.hares.some((o) => o !== h && o.dive && o.bk === k));
    h.fx = h.x; h.fz = h.z; h.tx = go[0]; h.tz = go[1]; h.m.rotation.y = go[2]; h.hop = 0.001; Snd.play('jump', { gain: 0.2, f: 900 });
    if (b >= 0 && !H.home[b]) { h.tx = FQ_BURROW[b][0]; h.tz = FQ_BURROW[b][1]; h.dive = 1; h.bk = b; h.home = 1; }
  });
}
function fqHareWin() {
  const H = fq().hare, [x, z] = FQ_BURROW[1], n = H.wins ? 15 : 40; H.wins = (H.wins || 0) + 1;
  state.isle.store.coin = (state.isle.store.coin || 0) + n; xpGain(H.wins === 1 ? 20 : 5); invDirty = true; if (typeof bldBadge === 'function') bldBadge();
  const st = isleSprite(isleBubbleFree('star'), 1.3); st.position.set(x, 0.5, z); sc.add(st); FQ.star = { st, t: 0 };
  const sp = new T.Sprite(new T.SpriteMaterial({ map: hamGiftTex('coin', n), transparent: true, depthWrite: false })); sp.scale.set(1.5, 0.75, 1); sp.position.set(x, 1.6, z); sc.add(sp); FD.floats.push({ sp, t: 0, y: 0 });
  Snd.play('treasure', { gain: 0.6 }); burst(x, 1.0, z, 14); save();
}

/* ---- the clouds on the map ---- */
function questClouds(x) {
  if (!ISLE_QUEST) return; const S = fq().seen;
  AREAS.forEach((A) => { if (A.id[0] !== 'w' || A.secret || A.cave || S[A.id]) return;
    const [px, pz] = mapXY(A.cx, A.cz), r = GS * 1.5 * MP.S;
    x.save(); x.beginPath(); x.rect(px - r - 6, pz - r - 6, 2 * r + 12, 2 * r + 12); x.clip();
    x.fillStyle = '#eef3f9'; x.beginPath(); x.roundRect(px - r + 4, pz - r + 4, 2 * r - 8, 2 * r - 8, 18); x.fill(); /* nothing of the square shows through */
    x.fillStyle = 'rgba(80,100,130,.25)'; for (let k = 0; k < 9; k++) { const cx = px + (hash(k, 9800 + A.i) - 0.5) * r * 1.5, cz = pz + (hash(k, 9801 + A.j) - 0.5) * r * 1.5 + 6; x.beginPath(); x.arc(cx, cz, r * 0.5, 0, 7); x.fill(); }
    x.fillStyle = '#f4f7fb'; for (let k = 0; k < 9; k++) { const cx = px + (hash(k, 9800 + A.i) - 0.5) * r * 1.5, cz = pz + (hash(k, 9801 + A.j) - 0.5) * r * 1.5; x.beginPath(); x.arc(cx, cz, r * 0.5, 0, 7); x.fill(); }
    x.restore(); });
}

/* ---- every frame ---- */
function fqStep(dt) {
  if (!state.isle || inCave) return; const F = fq(), pp = pip.position;
  if (!FQ.init) { FQ.init = true; /* a solved puzzle whose square is missing (an older save): raise it again */
    if (Object.keys(F.lit).length >= 3) fqRaise('w1'); if (F.bell) fqRaise('w2'); if (F.beacon) fqRaise('w3'); if (F.gate) fqRaise('w4'); }
  [['w0', fqMakeW0], ['w1', fqMakeW1], ['w2', fqMakeW2], ['w3', fqMakeW3], ['w4', fqMakeW4]].forEach(([id, f]) => { if (HAS[id] && !FQ.made[id] && (!rising || rising.area !== id)) { FQ.made[id] = 1; f(); } }); /* once the square has risen and its lake is laid */
  /* Pip sets foot on a square: its cloud lifts */
  AREAS.forEach((A) => { if (A.id[0] === 'w' && HAS[A.id] && !F.seen[A.id] && Math.abs(pp.x - A.cx) < GS * 1.5 && Math.abs(pp.z - A.cz) < GS * 1.5) { F.seen[A.id] = 1; save(); } });
  /* the rise queue */
  if (FQ.q.length && !rising && !building) { const id = FQ.q.shift(), A = AREA_BY[id]; if (A && !HAS[id]) { Snd.play('secret', { gain: 0.6 }); areaRise(A); FQ.pan = { x: A.cx, z: A.cz, t: 0, at: [target.x, target.z] }; } }
  if (FQ.pan) { const P = FQ.pan; P.t += dt; const k = clamp(P.t / 1.0, 0, 1) * clamp((3.6 - P.t) / 1.0, 0, 1), e = k * k * (3 - 2 * k), fx = pp.x + (P.x - pp.x) * e * 0.8, fz = pp.z + (P.z - pp.z) * e * 0.8;
    camFocus.set(fx, pp.y, fz); if (P.t > 3.6 || Math.hypot(target.x - P.at[0], target.z - P.at[1]) > 0.3) { FQ.pan = null; camFocus.copy(pp); } }
  /* braziers and cups flicker their glow */
  const glowAll = [].concat(FQ.br ? Object.values(FQ.br) : [], FQ.cups || [], FQ.beacon ? [FQ.beacon] : []);
  glowAll.forEach((b) => { if (!b.on) return; b.t = Math.min(1, b.t + dt * 2); b.glow.material.opacity = b.t * (0.55 + (reduced ? 0 : Math.sin(time * 9 + b.g.position.x) * 0.08)); });
  if (FQ.beam && FQ.beam.visible) FQ.beam.material.opacity = 0.16 + (reduced ? 0 : Math.sin(time * 2) * 0.05);
  /* the bell: Pip can't walk into it; touching it rings it */
  if (FQ.bell) { const B = FQ.bell, bx = 27.7, bz = -36.9; hollowPush(pp, bx, bz, 0.42);
    if (Math.hypot(pp.x - bx, pp.z - bz) < 0.9 && B.t <= 0) { B.t = 2.4; B.swing = 1; Snd.play('bell', { gain: 0.6, f: 'G4' }); burst(bx, 1.9, bz, 6); if (!F.bell) { F.bell = 1; save(); fqRaise('w2'); } }
    B.t -= dt; B.swing = Math.max(0, B.swing - dt * 0.5); B.bell.rotation.x = Math.sin(time * 9) * 0.45 * B.swing; }
  if (FQ.beacon) hollowPush(pp, FQ.beacon.g.position.x, FQ.beacon.g.position.z, 0.5);
  if (FQ.br) Object.values(FQ.br).forEach((b) => hollowPush(pp, b.g.position.x, b.g.position.z, 0.4));
  /* the ice gate shatters */
  if (FQ.gate && FQ.gate.t > 0 && FQ.gate.t < 9) { const G = FQ.gate; G.t += dt; G.g.scale.y = Math.max(0.01, 1 - G.t * 1.4); G.g.position.y = -G.t * 0.6; if (G.t < dt * 1.5) for (let k = 0; k < 10; k++) smokePuff(36 + k * 0.35, 0.8, -37.1, '#dff3ff'); if (G.t > 0.8) { G.g.visible = false; G.t = 9; } }
  /* the lens: picked up, carried on Pip's back, and set into the tower */
  if (FQ.ped && !F.lens) { FQ.lensG.rotation.y = reduced ? 0 : Math.sin(time * 0.9) * 0.6; FQ.lensG.position.y = 1.45 + (reduced ? 0 : Math.sin(time * 2) * 0.06);
    if (Math.hypot(pp.x - QUEST_AT.lens[0], pp.z - QUEST_AT.lens[1]) < 1.0) { F.lens = 1; save(); FQ.lensG.visible = false; FQ.lensGlow.visible = false; foundIt('lens'); } }
  if (FQ.ped) hollowPush(pp, QUEST_AT.lens[0], QUEST_AT.lens[1], 0.5);
  if (F.lens === 1 && !FQ.back) { FQ.back = fqLensMesh(); FQ.back.scale.setScalar(0.85); FQ.back.position.set(0, 1.0, -0.42); pip.add(FQ.back); }
  if (HAS.w1 && !mons().tower && F.lens !== 2 && !FQ.tower) fqTowerShut();
  if (FQ.tower) { const S = LOOP_SITES.tower, T0 = FQ.tower; T0.pic.position.y = 2.7 + (reduced ? 0 : Math.sin(time * 2.2) * 0.06);
    if (F.lens === 1 && FQ.back && !FQ.fly && Math.hypot(pp.x - S.x, pp.z - S.z) < 2.6) { const w = new T.Vector3(); FQ.back.getWorldPosition(w); pip.remove(FQ.back); FQ.back.position.copy(w); FQ.back.rotation.set(0, 0, 0); sc.add(FQ.back); FQ.fly = { t: 0, from: w.clone() }; Snd.play('whoosh', { gain: 0.4 }); }
    if (FQ.fly) { const Fl = FQ.fly; Fl.t += dt / 0.9; const u = Math.min(1, Fl.t), e = u * u * (3 - 2 * u); FQ.back.position.set(Fl.from.x + (S.x - Fl.from.x) * e, Fl.from.y + (1.45 - Fl.from.y) * e + Math.sin(u * Math.PI) * 1.2, Fl.from.z + (S.z - Fl.from.z) * e); FQ.back.scale.setScalar(0.85 + 0.15 * e);
      if (u >= 1) { sc.remove(FQ.back); FQ.back = null; FQ.fly = null; F.lens = 2; save(); Snd.play('bell', { gain: 0.55, f: 'E5' }); Snd.play('sparkle', { gain: 0.5 }); burst(S.x, 1.6, S.z, 14); fqTowerOpen(); isleSigns(); } } }
  if (F.lens === 2 && FQ.back && !FQ.fly) { pip.remove(FQ.back); FQ.back = null; }
  if (FQ.hum) { FQ.hum -= dt; const R = QUEST_AT.ring; if (Math.random() < dt * 14) smokePuff(R.x + (Math.random() - 0.5) * 1.6, 0.2 + Math.random() * 0.8, R.z + (Math.random() - 0.5) * 1.6, '#ffffff'); }
  if (FQ.hares) fqHareStep(dt);
  if (FQ.star) { const S = FQ.star; S.t += dt; S.st.position.y = 0.5 + Math.min(1, S.t / 1.2) * 2.2; S.st.material.opacity = Math.max(0, 1 - Math.max(0, S.t - 2.4)); if (S.t > 3.5) { sc.remove(S.st); FQ.star = null; } }
}
