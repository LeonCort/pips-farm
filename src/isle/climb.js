/* ---------- the Stone climbing wing (Leon, 2026-11-29: the next optional puzzle wing, after the Winter ice lab) ----------
   Five areas of 5 x 5 squares west of Stone, over a rope bridge that opens once Stone's star is done. One rule carries
   them all (climbmaps.js has the maps and the rules): Pip hops down one step anywhere, but goes up only where the rock
   has handholds, or onto a boulder that won't roll any further. ka teaches holds and hops, kb mixes in boulders, kc
   tests both with cracked holds that break and three bells, kd is the tower with the grapple on top, ke is the grapple
   run to the peak star. Ringing an area's bells raises the next one; only the bridge is paid.
   Edges that stop and edges that drop look different: a one-step edge has a soft grass lip, a taller one a rim of stones.
   Saved: state.isle.climb = { a: { id: { b: boulders, k: broken holds, g: { cell: 1 } } }, seen: { id: 1 }, grap, top }. */
const CB = { by: {}, list: [], made: {}, q: [], pan: null, panV: new T.Vector3(), init: false, fresh: false, anim: null, moves: [], leanT: 0, onR: false, xp: 0, y: 0, armT: 0 };
const CL_NEXT = { ka: 'kb', kb: 'kc', kc: 'kd' };
const clS = () => state.isle.climb || (state.isle.climb = { a: {}, seen: {}, grap: 0, top: 0 });
const clAS = (id) => { const L = clS(); return L.a[id] || (L.a[id] = { b: null, k: [], g: {} }); };
const clHasGrap = () => !!(state.isle && clS().grap);
const clC = (M, i) => [M.x0 + (i % CL_N) + 0.5, M.z0 + Math.floor(i / CL_N) + 0.5];
const clGY = (M, i) => (M.tile[i] === 'X' ? 0 : M.lv[i]) * CL_LH; /* the ground of a cell (a gorge is the island floor) */
function clAt(x, z) {
  for (const M of CB.list) { const c = Math.floor(x - M.x0), r = Math.floor(z - M.z0); if (c >= 0 && r >= 0 && c < CL_N && r < CL_N) return { M, i: r * CL_N + c, c, r }; }
  return null;
}
const clDir = (ix, iz) => (Math.abs(ix) > Math.abs(iz) ? (ix > 0 ? 1 : 3) : iz > 0 ? 2 : 0);

/* the grapple: an iron hook on a coil of rope */
ISLE_ICON.grapple = (x) => { x.lineWidth = 3; x.strokeStyle = PAL.ink;
  x.beginPath(); x.arc(-8, 10, 13, 0, 7); x.fillStyle = '#c99a5a'; x.fill(); x.stroke(); x.beginPath(); x.arc(-8, 10, 7, 0, 7); x.stroke();
  x.lineWidth = 5; x.strokeStyle = '#5b6b7a'; x.beginPath(); x.moveTo(6, 4); x.lineTo(14, -18); x.stroke();
  [-1, 1].forEach((s) => { x.beginPath(); x.moveTo(14, -18); x.quadraticCurveTo(14 + s * 14, -16, 14 + s * 12, -4); x.stroke(); });
  x.lineWidth = 3; x.strokeStyle = PAL.ink; x.beginPath(); x.arc(14, -20, 3, 0, 7); x.stroke(); };
ISLE_ICON.climbreset = (x) => { x.lineWidth = 5; x.strokeStyle = '#9a5a22'; x.beginPath(); x.arc(0, 0, 14, -2.6, 2.2); x.stroke(); x.fillStyle = '#9a5a22'; x.beginPath(); x.moveTo(-15, -15); x.lineTo(-3, -11); x.lineTo(-14, -1); x.closePath(); x.fill(); };

if (Object.keys(CL_MAPS).some((id) => AREA_BY[id] && AREAS.indexOf(AREA_BY[id]) >= 0)) {
  Object.keys(CL_MAPS).forEach((id) => { const A = AREA_BY[id]; if (!A) return; const M = clParse(id, CL_MAPS[id]); M.A = A; M.x0 = A.cx - CL_N / 2; M.z0 = A.cz - CL_N / 2; CB.by[id] = M; });
  ISLE_KEEPS.push((a) => !!CB.by[a.id]); /* nothing grows by chance in a climbing area: its trees and rocks are on its map */
  ISLE_WALL.push(clWall);
  ISLE_STEPS.push(clStep);
}

/* ---- where Pip may walk: level ground, or one step down (a hop) ---- */
function clPass(P, N) {
  const M = N.M, S = M.S, t = clTile(M, S, N.i), blk = clHasBlock(S, N.i);
  if (!clGround(t)) return false;
  const hb = clHt(M, S, N.i);
  if (!P) return hb === 0 && !blk;
  if (P.M === N.M && P.i === N.i) return true;
  const ha = clHt(P.M, P.M.S, P.i);
  if (blk && M.lv[N.i] === ha) return false; /* a boulder in the way: lean on it to push it */
  const dc = N.M.x0 + N.c - (P.M.x0 + P.c), dr = N.M.z0 + N.r - (P.M.z0 + P.r);
  if (Math.abs(dc) + Math.abs(dr) === 1) return hb === ha || hb === ha - 1;
  return hb === ha;
}
function clWall(x, z) {
  if (!CB.list.length || CB.anim) return -9;
  const Q = clAt(x, z); if (!Q) return -9;
  const pp = pip.position, P = clAt(pp.x, pp.z); let u = 9;
  for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) { const N = clAt(x + dc, z + dr); if (!N || clPass(P, N)) continue;
    const cx = N.M.x0 + N.c + 0.5, cz = N.M.z0 + N.r + 0.5, ox = Math.abs(x - cx) - 0.5, oz = Math.abs(z - cz) - 0.5;
    u = Math.min(u, Math.hypot(Math.max(ox, 0), Math.max(oz, 0)) + Math.min(Math.max(ox, oz), 0)); }
  return Math.max(-1, -u);
}

/* ---- building an area ---- */
const clRockN = (x, y, z, k) => Math.sin(x * 2.9 + y * 1.9 + k) * 0.5 + Math.sin(z * 2.5 - y * 2.1 + k * 2.3) * 0.35 + Math.sin((x - z) * 5.1 + y * 3.7 + k * 0.9) * 0.15;
const CL_STRATA = ['#a08a70', '#b9a385', '#8c7860', '#ad987b'];
const clHoldMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, metalness: 0 });
const clGorgeMat = new T.MeshBasicMaterial({ color: '#16131a' });
/* the lower neighbour of a raised cell's side, and what kind of edge it makes: 1 a hop (grass lip), 2+ a stop (rim of stones) */
const clNbH = (M, j) => (j < 0 ? 0 : M.tile[j] === 'X' ? 0 : M.lv[j]);
function clFace(M, i, d, x, z, y, B, sd) {
  const j = clNext(i, d), nh = clNbH(M, j) * CL_LH, y0 = (j >= 0 && M.tile[j] === 'X' ? -0.6 : nh) - 0.02, hh = y - y0, ox = CL_D[d][0] * 0.5, oz = CL_D[d][1] * 0.5;
  const q = new T.PlaneGeometry(1.0, hh, 4, Math.max(3, Math.round(hh * 4))); q.rotateY(Math.atan2(CL_D[d][0], CL_D[d][1])); q.translate(x + ox, y0 + hh / 2, z + oz);
  const p = q.attributes.position; for (let v = 0; v < p.count; v++) { const vx = p.getX(v), vy = p.getY(v), vz = p.getZ(v); if (vy > y - 0.03 || vy < y0 + 0.03) continue;
    const n = clRockN(vx, vy, vz, sd * 0.01), out = n * 0.07 - 0.04; /* bumps stay inside the line, so a boulder at the foot never sinks into the rock */ p.setXYZ(v, vx + CL_D[d][0] * out + clRockN(vz, vy, vx, 3) * 0.03, vy + clRockN(vx, vz, vy, 5) * 0.05, vz + CL_D[d][1] * out + clRockN(vz, vy, vx, 7) * 0.03); }
  B.push(fac(q, (cx, cy, cz, k) => { const band = Math.floor((cy + clRockN(cx, 0, cz, 9) * 0.12) / 0.3); const base = CL_STRATA[((band % 4) + 4) % 4];
    return hash(k, sd + i) > 0.92 ? tone('#d8cbb4', k, 0.2) : shadeY(base, cy, y0, y, k, 0.35); }, sd + i * 4 + d));
}
/* the top edge of a side: a soft grass lip where Pip can hop down, a rim of stones where the drop is too far */
function clEdge(M, i, d, x, z, y, B, sd, gap) {
  const j = clNext(i, d), drop = M.lv[i] - clNbH(M, j), ox = CL_D[d][0] * 0.5, oz = CL_D[d][1] * 0.5;
  if (drop === 1 && !(j >= 0 && M.tile[j] === 'X')) {
    const q = new T.BoxGeometry(d % 2 ? 0.26 : 1.04, 0.16, d % 2 ? 1.04 : 0.26, d % 2 ? 1 : 5, 1, d % 2 ? 5 : 1); jit(q, 0.03, sd + i * 4 + d); q.translate(x + ox * 0.94, y - 0.02, z + oz * 0.94);
    B.push(fac(q, (cx, cy, cz, k) => tone(cy > y + 0.02 ? '#8fb85a' : '#6f9a45', k, 0.25), sd + i)); return; }
  /* a stop: three or four stones along the very edge, with a gap where holds come up */
  for (let s = 0; s < 4; s++) { const f = (s + 0.5) / 4 - 0.5; if (gap && Math.abs(f) < 0.3) continue; const r = 0.1 + hash(i * 4 + d + s, sd + 31) * 0.06;
    const q = ico(r, 0, sd + i * 16 + d * 4 + s); q.scale(1.2, 0.8, 1.1); q.translate(x + ox * 0.86 + (d % 2 ? 0 : f), y + r * 0.5, z + oz * 0.86 + (d % 2 ? f : 0));
    B.push(fac(q, (cx, cy, cz, k) => tone('#8e8a84', k, 0.35), sd + i * 4 + s)); }
}
/* the handholds on a face: a wooden ladder leaning on the rock (Leon, 2026-11-29: they must be easy to see), its rails
   standing up over the top edge so it shows from above too, with a worn sandy spot at its foot and on top.
   Cracked holds are an old grey ladder with a rung gone and splits in the wood (their own mesh, so they can crumble). */
const clBeamO = new T.Object3D();
function clBeam(a, b, w, h) { const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), q = new T.BoxGeometry(w, h, L);
  clBeamO.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); clBeamO.lookAt(b[0], b[1], b[2]); clBeamO.updateMatrix(); q.applyMatrix4(clBeamO.matrix); return q; }
function clHoldsMesh(M, i, g, sd) {
  const d = M.up[i], [x, z] = clC(M, i), y0 = clGY(M, i), y1 = M.top[i] * CL_LH, cr = M.tile[i] === 'h', L = [];
  const dx = CL_D[d][0], dz = CL_D[d][1], sx = dz ? 1 : 0, sz = dx ? 1 : 0; /* toward the rock, and along it */
  const rail = cr ? '#8d8478' : '#c4823a', rung = cr ? '#a89c8c' : '#e3ad5e', at = (o, s, y) => [x + dx * o + sx * s, y, z + dz * o + sz * s];
  const fo = 0.12, to = 0.47, top = y1 + 0.42; /* foot out from the rock, top against the edge, rails standing over it */
  const lean = (y) => fo + (to - fo) * clamp((y - y0) / (y1 - y0), 0, 1);
  [-1, 1].forEach((k) => { const q = clBeam(at(fo, k * 0.24, y0), at(to, k * 0.24, y1), 0.07, 0.07); L.push(fac(q, (cx, cy, cz, kk) => tone(rail, kk, 0.2), sd + i + k));
    const p = clBeam(at(to, k * 0.24, y1), at(to + 0.02, k * 0.24, top), 0.07, 0.07); L.push(fac(p, (cx, cy, cz, kk) => tone(rail, kk, 0.2), sd + i + k + 3));
    const cap = ico(0.065, 0, sd + i + k); cap.translate(...at(to + 0.02, k * 0.24, top)); L.push(fac(cap, () => new T.Color(cr ? '#6e665c' : '#9a5a22'), 1)); });
  const n = Math.max(3, Math.round((y1 - y0) / 0.3));
  for (let k = 0; k < n; k++) { const yy = y0 + 0.2 + (k / Math.max(1, n - 1)) * (y1 - y0 - 0.3); if (cr && k === 1) continue; /* the old ladder has lost a rung */
    const o = lean(yy) - 0.02, q = clBeam(at(o, -0.27, yy), at(o, 0.27, yy), 0.06, 0.05); L.push(fac(q, (cx, cy, cz, kk) => tone(rung, kk, 0.2), sd + i + 10 + k)); }
  if (cr) for (let k = 0; k < 2; k++) { const yy = y0 + (k + 0.7) / 2.4 * (y1 - y0), q = clBeam(at(lean(yy) - 0.05, -0.26, yy), at(lean(yy) - 0.05, -0.22, yy + 0.18), 0.02, 0.02); L.push(fac(q, () => new T.Color('#2e2219'), 1)); }
  /* worn sand at the foot and on top, where the climb comes out */
  [[0.0, y0 + 0.025], [0.82, y1 + 0.025]].forEach(([o, yy], k) => { const q = new T.CircleGeometry(0.3, 10); q.rotateX(-Math.PI / 2); q.scale(dz ? 1.1 : 0.8, 1, dz ? 0.8 : 1.1); q.translate(...at(o, 0, yy)); L.push(fac(q, (cx, cy, cz, kk) => tone(cr ? '#b5aa98' : '#dcc99c', kk, 0.15), sd + i + 30 + k)); });
  const m = merged(L.map((p) => (p.index ? p.toNonIndexed() : p)), clHoldMat, g); if (m && m.isMesh) m.castShadow = true; return m;
}
/* a cracked ladder after its one climb: two snapped stumps on the rock and its rungs lying at the foot, so it reads as
   broken rather than gone (Leon, 2026-11-29: "the ladder disappears"); the reset stone mends it */
function clBrokenMesh(M, i, g, sd) {
  const d = M.up[i], [x, z] = clC(M, i), y0 = clGY(M, i), y1 = M.top[i] * CL_LH, L = [];
  const dx = CL_D[d][0], dz = CL_D[d][1], sx = dz ? 1 : 0, sz = dx ? 1 : 0, at = (o, s, y) => [x + dx * o + sx * s, y, z + dz * o + sz * s];
  const fo = 0.12, to = 0.47, ys = y0 + (y1 - y0) * 0.28, os = fo + (to - fo) * 0.28;
  [-1, 1].forEach((k) => { const h = ys + k * 0.06, q = clBeam(at(fo, k * 0.24, y0), at(os, k * 0.24, h), 0.07, 0.07); L.push(fac(q, (cx, cy, cz, kk) => tone('#8d8478', kk, 0.2), sd + i + k));
    const sp = clBeam(at(os, k * 0.24, h), at(os + 0.03, k * 0.24 + k * 0.03, h + 0.1), 0.03, 0.03); L.push(fac(sp, () => new T.Color('#b5aa98'), 1)); });
  for (let k = 0; k < 3; k++) { const a = hash(k, sd + i) * 6.28, ox = -0.05 - k * 0.12, ss = (hash(k, sd + i + 5) - 0.5) * 0.5, y = y0 + 0.04 + k * 0.03;
    const c = at(ox, ss, y), q = clBeam([c[0] - Math.cos(a) * 0.27, y, c[2] - Math.sin(a) * 0.27], [c[0] + Math.cos(a) * 0.27, y, c[2] + Math.sin(a) * 0.27], 0.06, 0.05); L.push(fac(q, (cx, cy, cz, kk) => tone(k === 2 ? '#8d8478' : '#a89c8c', kk, 0.2), sd + i + 40 + k)); }
  const m = merged(L.map((p) => (p.index ? p.toNonIndexed() : p)), clHoldMat, g); if (m && m.isMesh) m.castShadow = true; return m;
}
function clGravel(M, i, x, z, y, B, sd) {
  const q = new T.PlaneGeometry(0.96, 0.96, 3, 3); q.rotateX(-Math.PI / 2); q.translate(x, y + 0.03, z); B.push(fac(q, (cx, cy, cz, k) => tone('#b8ada0', k * 3 + i, 0.5), sd + i));
  for (let k = 0; k < 5; k++) { const r = 0.05 + hash(k, sd + i) * 0.05, p = ico(r, 0, sd + i * 9 + k); p.scale(1.2, 0.6, 1); p.translate(x + (hash(k, i + 1) - 0.5) * 0.78, y + 0.04, z + (hash(k, i + 2) - 0.5) * 0.78); B.push(fac(p, (cx, cy, cz, kk) => tone('#9a9088', kk, 0.4), sd + i + k)); }
}
function clBoulderMesh(k) {
  /* the stone sits in a group at its foot and spins round its own middle, so a rolling boulder stays on top of the ground (Leon, 2026-11-29) */
  const q = ico(0.42, 1, 8800 + k); q.scale(1.0, 0.92, 1.0);
  const ball = new T.Mesh(fac(q, (cx, cy, cz, kk) => (Math.abs(cy) < 0.07 ? tone('#8a5a32', kk, 0.2) : hash(kk, 8810 + k) > 0.88 ? tone('#9db06e', kk, 0.4) : shadeY('#d0a468', cy, -0.41, 0.45, kk, 0.3)), 8800 + k), MAT); ball.castShadow = true; ball.receiveShadow = true; ball.position.y = 0.44; /* its widest reach is 0.42 + bumps: never below the ground, whichever way it has turned */
  const m = new T.Group(); m.add(ball); m.userData.ball = ball; sc.add(m); return m;
}
function clRingMesh(M, i, g) {
  const [x, z] = clC(M, i), y = clGY(M, i), G = new T.Group(); G.position.set(x + 0.3, y, z + 0.3); g.add(G);
  let q = new T.BoxGeometry(0.34, 0.5, 0.34); jit(q, 0.03, 8900 + i); q.translate(0, 0.25, 0); G.add(new T.Mesh(fac(q, (cx, cy, cz, k) => tone('#8a8478', k, 0.3), 8900 + i), MAT));
  const ring = new T.Mesh(new T.TorusGeometry(0.2, 0.045, 8, 18), new T.MeshStandardMaterial({ color: '#5d6670', roughness: 0.4, metalness: 0.7 })); ring.position.y = 0.72; G.add(ring);
  const glint = isleSprite(isleBubbleFree('grapple'), 0.75); glint.position.y = 1.45; glint.visible = false; G.add(glint);
  return { i, G, ring, glint, top: [x + 0.3, y + 0.72, z + 0.3] };
}
function clGorge(M, i, x, z, g) { /* a gorge: a dark drop, with a few stones round its lip */
  const m = new T.Mesh(new T.PlaneGeometry(1.0, 1.0), clGorgeMat); m.rotation.x = -Math.PI / 2; m.position.set(x, M.tile[i] === 'X' && M.lv[i] ? 0.05 : 0.05, z); g.add(m);
}
/* a tree whose crown would hide steps, holds or anything to find just north of it, from the camera in the south (Leon, 2026-11-29) */
function clHides(M, i) { const c = i % CL_N, r = Math.floor(i / CL_N);
  for (let dr = -3; dr <= 0; dr++) for (let dc = -2; dc <= 2; dc++) { const cc = c + dc, rr = r + dr; if (cc < 0 || rr < 0 || cc >= CL_N || rr >= CL_N) continue; const j = rr * CL_N + cc;
    if (M.lv[j] !== M.lv[i] || 'HhGCRJKZ,'.indexOf(M.tile[j]) >= 0) return true; }
  return false; }
function clBuild(M, fresh) {
  const g = new T.Group(); sc.add(g); M.g = g; const B = [], N = CL_N, sd = 12000 + Object.keys(CL_MAPS).indexOf(M.id) * 300;
  M.holdM = {};
  for (let i = 0; i < N * N; i++) { const t = M.tile[i], X = t === 'X', h = X ? 0 : M.lv[i], [x, z] = clC(M, i), y = h * CL_LH;
    if (t !== ' ' || h) lookFoot(x, z, 0.55, 0.55);
    if (X) { clGorge(M, i, x, z, g); continue; }
    if (h) { /* a raised cell: grass on top, layered rock on each side that drops */
      const q = new T.PlaneGeometry(1.0, 1.0, 2, 2); q.rotateX(-Math.PI / 2); q.translate(x, y, z);
      B.push(fac(q, (cx, cy, cz) => tone('#86a957', Math.round(cx * 1.3) * 7.1 + Math.round(cz * 1.3) * 13.7, 0.3), sd));
      for (let d = 0; d < 4; d++) { const j = clNext(i, d); if (clNbH(M, j) >= h && !(j >= 0 && M.tile[j] === 'X')) continue;
        clFace(M, i, d, x, z, y, B, sd); clEdge(M, i, d, x, z, y, B, sd, j >= 0 && clHolds(M.tile[j]) && M.up[j] === (d + 2) % 4); } }
    if (t === ',') clGravel(M, i, x, z, y, B, sd);
    if (t === '#') { const q = ROCK_GEOS[i % 3].clone(); q.scale(0.85, 1.0, 0.85); q.rotateY(hash(i, 3640) * 6.28); q.translate(x, y, z); B.push(q); }
    if (clHolds(t) && M.up[i] >= 0) { M.holdM[i] = clHoldsMesh(M, i, g, sd); if (t === 'h') (M.brokeM || (M.brokeM = {}))[i] = clBrokenMesh(M, i, g, sd); }
  }
  const bm = merged(B.map((p) => (p.index ? p.toNonIndexed() : p)), MAT, g); if (bm && bm.isMesh) { bm.castShadow = true; bm.receiveShadow = true; }
  M.nodes.forEach(([i, k], q) => { if (k === 'tree' && clHides(M, i)) k = 'bush'; const [x, z] = clC(M, i), n = makeNode(k, x, z, sd + 100 + q); n.g.position.y = clGY(M, i); n.lab = 1; if (fresh) { n.pop = 0.001; n.g.scale.setScalar(0.01); } });
  M.bells = M.goals.map((i) => labBell(M, i));
  M.chests.forEach((i, k) => { const idx = 'cl-' + M.id + '-' + k; if (state.isle.chests[idx]) { M.tile[i] = ' '; return; } const [x, z] = clC(M, i), loot = (M.D.loot && M.D.loot[k]) || { coin: 30, iron: 3 }, c = makeChest(x, z, loot, idx); c.g.position.y = clGY(M, i); c.ring.position.y = clGY(M, i + N) + 0.035; c.yAt = clGY(M, i + N); });
  M.reset.forEach((i) => { const [x, z] = clC(M, i), y = clGY(M, i); const q = new T.CylinderGeometry(0.42, 0.46, 0.12, 14); q.translate(x, y + 0.06, z); g.add(new T.Mesh(fac(q, (cx, cy, cz, k) => tone('#c9a878', k, 0.25), sd + 90), MAT)); const sp = isleSprite(isleBubbleFree('climbreset'), 0.8); sp.position.set(x, y + 1.0, z); g.add(sp); });
  M.ringM = M.rings.map((i) => clRingMesh(M, i, g));
  if (M.kit >= 0 && !clHasGrap()) M.kitM = clKit(M);
  if (M.summit >= 0) { M.crampons = -1; M.peak = labSummit(M); if (clS().top) M.peak.glow.material.opacity = 0.9; }
  clHoldsShow(M); clBouldersShow(M); clBoard(M);
  if (fresh) { g.scale.y = 0.01; M.pop = 0.001; }
}
/* the bell board (Leon, 2026-11-29: when an area needs several bells, show how far along you are): a sign by the way in,
   one bell on it for each bell in the area, gold once rung */
function clBoardDraw(x, n, got) { const w = x.canvas.width, h = x.canvas.height; x.clearRect(0, 0, w, h);
  x.fillStyle = '#8a5a32'; x.strokeStyle = PAL.ink; x.lineWidth = 6; x.beginPath(); x.roundRect(4, 4, w - 8, h - 8, 18); x.fill(); x.stroke();
  x.fillStyle = 'rgba(255,255,255,.12)'; x.fillRect(14, 14, w - 28, 8);
  for (let k = 0; k < n; k++) { const cx = 52 + k * 80, cy = h / 2 + 4, on = k < got;
    x.beginPath(); x.moveTo(cx - 24, cy + 20); x.quadraticCurveTo(cx - 22, cy - 26, cx, cy - 26); x.quadraticCurveTo(cx + 22, cy - 26, cx + 24, cy + 20); x.closePath();
    x.fillStyle = on ? '#f2c14e' : '#5e4129'; x.fill(); x.lineWidth = 5; x.strokeStyle = on ? PAL.ink : '#3b2818'; x.stroke();
    x.beginPath(); x.arc(cx, cy + 24, 6, 0, 7); x.fillStyle = on ? '#c48a22' : '#3b2818'; x.fill();
    if (on) { x.strokeStyle = '#fff6c8'; x.lineWidth = 4; x.beginPath(); x.moveTo(cx - 12, cy - 12); x.quadraticCurveTo(cx - 14, cy, cx - 13, cy + 10); x.stroke(); } } }
function clBoard(M) {
  const n = M.goals.length; if (n < 2) return; const G = clAS(M.id).g, got = M.goals.filter((i) => G[i]).length;
  if (!M.board) { const e = M.D.entry, ei = e[1] * CL_N + e[0]; let d = 0; for (let k = 0; k < 4; k++) { const j = clNext(ei, k); if (j >= 0 && clNext(j, k) >= 0 && clNext(ei, (k + 2) % 4) < 0) d = k; }
    const j = clNext(ei, d), [x, z] = clC(M, j), sx = CL_D[d][1] ? 1 : 0, sz = CL_D[d][0] ? 1 : 0, gx = x + sx * 0.62, gz = z + sz * 0.62, gy = clGY(M, j), g = new T.Group(); g.position.set(gx, gy, gz); M.g.add(g);
    let hm = 0; for (let dr = -3; dr <= 3; dr++) for (let dc = -3; dc <= 3; dc++) { const c = (j % CL_N) + dc, r = Math.floor(j / CL_N) + dr; if (c >= 0 && r >= 0 && c < CL_N && r < CL_N) hm = Math.max(hm, clGY(M, r * CL_N + c)); }
    const by = Math.max(1.75, hm - gy + 1.6); /* tall enough to stand clear of the rock behind it */
    const q = new T.CylinderGeometry(0.07, 0.09, by - 0.2, 6); q.translate(0, (by - 0.2) / 2, 0); g.add(new T.Mesh(fac(q, (cx, cy, cz, kk) => tone('#7a5638', kk, 0.3), 9230), MAT));
    const c = document.createElement('canvas'); c.width = 40 + n * 80 - 16 + 40; c.height = 112; const tex = new T.CanvasTexture(c);
    const sp = new T.Sprite(new T.SpriteMaterial({ map: tex, transparent: true, depthWrite: false })); const hgt = 0.75; sp.scale.set(hgt * c.width / c.height, hgt, 1); sp.position.y = by; g.add(sp);
    M.board = { c, x: c.getContext('2d'), tex, got: -1 }; }
  if (M.board.got === got) return; M.board.got = got; clBoardDraw(M.board.x, n, got); M.board.tex.needsUpdate = true;
}
function clKit(M) {
  const i = M.kit, [x, z] = clC(M, i), g = new T.Group(); g.position.set(x, clGY(M, i), z); sc.add(g);
  const q = new T.CylinderGeometry(0.34, 0.42, 0.7, 8); q.translate(0, 0.35, 0); g.add(new T.Mesh(fac(q, (cx, cy, cz, k) => tone('#b8a68c', k, 0.3), 9410), MAT));
  const sp = isleSprite(isleBubbleFree('grapple'), 1.0); sp.position.y = 1.45; g.add(sp);
  const glow = hollowGlow(hollowGlowTex('#ffe2a8', 'rgba(255,200,120,.25)'), 2.2, 0.6); glow.position.y = 1.2; g.add(glow);
  return { g, sp };
}
function clHoldsShow(M) { Object.keys(M.holdM).forEach((k) => { const m = M.holdM[k], b = M.brokeM && M.brokeM[k], gone = M.S.broken.indexOf(+k) >= 0; if (m) m.visible = !gone; if (b) b.visible = gone; }); }
function clBouldersShow(M) { (M.bm || []).forEach((m) => sc.remove(m)); M.bm = M.S.blocks.map((i, k) => { const m = clBoulderMesh(k); const [x, z] = clC(M, i); m.position.set(x, clGY(M, i), z); m.userData.cell = i; return m; }); }

/* ---- moving ---- */
function clRaise(id) { if (id && AREA_BY[id] && !HAS[id] && !CB.q.includes(id)) CB.q.push(id); }
function clSaveArea(M) { const A = clAS(M.id); A.b = M.S.blocks.slice(); A.k = M.S.broken.slice(); save(); }
function clPush(M, b, R) {
  const m = M.bm.find((x) => x.userData.cell === b); clApplyPush(M.S, b, R); clSaveArea(M);
  if (m) { const [x0, z0] = clC(M, b); m.userData.cell = R.lost ? -1 : R.to;
    const to = R.lost ? [x0 + CL_D[CB.pd][0], z0 + CL_D[CB.pd][1], -1.4] : [...clC(M, R.to), clGY(M, R.to)];
    CB.moves.push({ M, m, x0, z0, y0: m.position.y, to, t: 0, fall: R.fall, lost: R.lost, d: CB.pd }); }
  Snd.play('scrape', { gain: 0.4 });
}
function clReset(M) {
  const st = clState(M); if (st.blocks.slice().sort((a, b) => a - b).join() === M.S.blocks.slice().sort((a, b) => a - b).join() && !M.S.broken.length) return;
  M.S.blocks.forEach((i) => { const [x, z] = clC(M, i); smokePuff(x, clGY(M, i) + 0.5, z, '#e8dcc8'); });
  M.S.blocks = st.blocks; M.S.broken = []; clHoldsShow(M); clBouldersShow(M); clSaveArea(M); Snd.play('pop', { gain: 0.4, f: 420 });
  M.S.blocks.forEach((i) => { const [x, z] = clC(M, i); smokePuff(x, clGY(M, i) + 0.5, z, '#e8dcc8'); });
}
function clRing(M, B) {
  B.t = 2.4; B.swing = 1; Snd.play('bell', { gain: 0.6, f: 'C5' }); const [x, z] = clC(M, B.i); burst(x, clGY(M, B.i) + 1.9, z, 6);
  const G = clAS(M.id).g; if (G[B.i]) return; G[B.i] = 1; CB.xp += 15; save();
  clBoard(M); if (M.goals.every((i) => G[i])) clRaise(CL_NEXT[M.id]); /* the discovery sound plays once, when the next area rises */
  else { Snd.play('sparkle', { gain: 0.45 }); xpGain(CB.xp); CB.xp = 0; }
}
/* start a move that Pip makes on his own for a moment: a climb, onto a boulder, or the grapple */
function clAct(M, P, d, R) {
  const pp = pip.position, [ax, az] = clC(M, P.i), [bx, bz] = clC(M, R.to), ya = clHt(M, M.S, P.i) * CL_LH;
  const yb = clHt(M, M.S, R.to) * CL_LH; /* onto a boulder too (a mount, or a climb that comes out on one) */ work = null; PAIM.tap = 0;
  if (R.kind === 'grapple') { const rg = M.ringM.find((g) => g.i === R.to);
    CB.anim = { kind: 'grapple', M, t: 0, a: [pp.x, ya, pp.z], b: [bx, yb, bz], d, ring: rg, len: Math.hypot(bx - pp.x, bz - pp.z) };
    if (!CB.rope) { CB.rope = new T.Mesh(new T.CylinderGeometry(0.025, 0.025, 1, 5), new T.MeshStandardMaterial({ color: '#c99a5a', roughness: 0.9 })); sc.add(CB.rope); }
    Snd.play('whoosh', { gain: 0.4, f: 700 }); return; }
  const up = yb > ya, ex = (ax + bx) / 2, ez = (az + bz) / 2; /* the edge between the two cells */
  CB.anim = { kind: R.kind, M, t: 0, a: [pp.x, ya, pp.z], b: [bx, yb, bz], e: [ex, ez], up, d, crumble: R.crumble, dur: R.kind === 'mount' ? 0.6 : 0.5 + Math.abs(yb - ya) * 0.45 };
  Snd.play('tock', { gain: 0.3, f: 360 });
}
function clArms(on, t) { limbs.forEach((l) => { if (!l.arm) return; if (on) { l.g.rotation.x = -2.5 + Math.sin(t * 11 + (l.s > 0 ? 0 : Math.PI)) * 0.45; l.g.rotation.z = (l.s > 0 ? -1 : 1) * 0.25; } else { l.g.rotation.x = 0; l.g.rotation.z = l.s > 0 ? -0.1 : 0.1; } }); }
function clAnimStep(dt) {
  const A = CB.anim, pp = pip.position, sm = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
  if (A.kind === 'grapple') { A.t += dt; const shoot = 0.32, pull = 0.25 + A.len * 0.11, r = A.ring;
    const f = A.t < shoot ? 0 : sm((A.t - shoot) / pull); pp.x = A.a[0] + (A.b[0] - A.a[0]) * f; pp.z = A.a[2] + (A.b[2] - A.a[2]) * f; pp.y = A.a[1] + (A.b[1] - A.a[1]) * f + Math.sin(f * Math.PI) * 0.6;
    pip.rotation.y = Math.atan2(CL_D[A.d][0], CL_D[A.d][1]);
    const hx = pp.x, hy = pp.y + 0.9, hz = pp.z, k = A.t < shoot ? A.t / shoot : 1, tx = hx + (r.top[0] - hx) * k, ty = hy + (r.top[1] - hy) * k, tz = hz + (r.top[2] - hz) * k, L = Math.hypot(tx - hx, ty - hy, tz - hz);
    CB.rope.visible = L > 0.05; CB.rope.scale.set(1, Math.max(0.01, L), 1); CB.rope.position.set((hx + tx) / 2, (hy + ty) / 2, (hz + tz) / 2); CB.rope.lookAt(tx, ty, tz); CB.rope.rotateX(Math.PI / 2);
    clArms(true, A.t * 0.4); if (A.t >= shoot && !A.clang) { A.clang = 1; Snd.play('tock', { gain: 0.5, f: 900 }); }
    if (A.t >= shoot + pull) { pp.set(A.b[0], A.b[1], A.b[2]); CB.rope.visible = false; CB.anim = null; clArms(false); Snd.play('pop', { gain: 0.4, f: 360 }); splash(pp.x, pp.y + 0.1, pp.z, 4); }
    target.set(pp.x, 0, pp.z); CB.y = pp.y; return; }
  A.t += dt; const u = Math.min(1, A.t / A.dur), lo = A.up ? A.a : A.b, hi = A.up ? A.b : A.a, w = A.up ? u : 1 - u; /* w runs 0 (low cell) to 1 (high cell) */
  const ox = A.e[0] - CL_D[A.up ? A.d : (A.d + 2) % 4][0] * 0.28, oz = A.e[1] - CL_D[A.up ? A.d : (A.d + 2) % 4][1] * 0.28; /* where Pip hangs on the face */
  if (w < 0.18) { const f = sm(w / 0.18); pp.x = lo[0] + (ox - lo[0]) * f; pp.z = lo[2] + (oz - lo[2]) * f; pp.y = lo[1]; }
  else if (w < 0.82) { const f = (w - 0.18) / 0.64; pp.x = ox; pp.z = oz; pp.y = lo[1] + (hi[1] - lo[1] + 0.05) * f; }
  else { const f = sm((w - 0.82) / 0.18); pp.x = ox + (hi[0] - ox) * f; pp.z = oz + (hi[2] - oz) * f; pp.y = hi[1] + 0.05 * (1 - f); }
  pip.rotation.y = Math.atan2(CL_D[A.up ? A.d : (A.d + 2) % 4][0], CL_D[A.up ? A.d : (A.d + 2) % 4][1]); /* facing the rock */
  clArms(w > 0.12 && w < 0.88, A.t);
  const step = Math.floor(A.t * 5); if (step !== A.k) { A.k = step; if (w > 0.15 && w < 0.85) Snd.play('tock', { gain: 0.2, f: 380 + step * 25 }); }
  if (u >= 1) { pp.set(A.b[0], A.b[1], A.b[2]); CB.anim = null; clArms(false);
    if (A.crumble >= 0) { const M = A.M; M.S.broken.push(A.crumble); clHoldsShow(M); clSaveArea(M); const [x, z] = clC(M, A.crumble); for (let k = 0; k < 3; k++) smokePuff(x, clGY(M, A.crumble) + 0.4 + k * 0.4, z, '#b9a385'); Snd.play('scrape', { gain: 0.5 }); Snd.play('tock', { gain: 0.4, f: 180 }); } }
  target.set(pp.x, 0, pp.z); CB.y = pp.y;
}
function clStep(dt) {
  if (!state.isle || inCave) return; const pp = pip.position, L = clS();
  if (!CB.init) { CB.init = true; Object.keys(CL_NEXT).forEach((id) => { const M = CB.by[id]; if (M && HAS[id] && M.goals.every((i) => clAS(id).g[i])) clRaise(CL_NEXT[id]); }); if (L.grap) clRaise('ke'); }
  for (const id in CB.by) { const M = CB.by[id]; if (HAS[id] && !CB.made[id] && !rising) { CB.made[id] = 1; const A = clAS(id);
    M.S = { blocks: A.b ? A.b.slice() : M.start.slice(), broken: (A.k || []).slice() }; clBuild(M, !!CB.fresh); CB.list.push(M); } }
  CB.fresh = true;
  CB.list.forEach((M) => { if (M.pop) { M.pop = Math.min(1, M.pop + dt * 1.5); M.g.scale.y = M.pop; if (M.pop >= 1) M.pop = 0; } });
  /* a new area rising: the camera goes out to it, watches it rise, and comes back (as in the ice lab) */
  if (CB.q.length && !rising && !building && !CB.pan) { const id = CB.q.shift(), A = AREA_BY[id]; if (A && !HAS[id]) { CB.pan = { id, A, t: 0, ph: 0, x0: pp.x, z0: pp.z, hold: 0 }; Snd.play('whoosh', { gain: 0.35, f: 300 }); } }
  if (CB.pan) { const P = CB.pan, A = P.A, sm = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); }; P.t += dt; let f = 0, zm = 1;
    if (P.ph === 0) { const t = P.t; zm = 1 + 0.9 * sm(t / 1.0) - 0.5 * sm((t - 2.4) / 0.9); f = sm((t - 0.9) / 1.5); if (t >= 3.3) { P.ph = 1; P.t = 0; Snd.play('secret', { gain: 0.6 }); areaRise(A); } }
    else if (P.ph === 1) { f = 1; zm = 1.4; if (!rising && CB.made[P.id]) { P.hold += dt; if (P.hold > 1.4) { P.ph = 2; P.t = 0; } } }
    else { const t = P.t; zm = 1.4 + 0.5 * sm(t / 0.8) - 0.9 * sm((t - 2.0) / 0.9); f = 1 - sm((t - 0.6) / 1.4); if (t >= 2.9) CB.pan = null; }
    if (!CB.pan && CB.xp) { xpGain(CB.xp); CB.xp = 0; }
    CB.panV.set(P.x0 + (A.cx - P.x0) * f, 0, P.z0 + (A.cz - P.z0) * f); CB.panV.zoom = zm;
    if (CB.pan) { target.set(pp.x, 0, pp.z); pp.y = CB.y; return; } }
  /* boulders on the move: a roll, a fall off an edge, or down into a gorge */
  for (let q = CB.moves.length - 1; q >= 0; q--) { const V = CB.moves[q], m = V.m; V.t += dt; const dur = V.fall ? 0.6 : 0.35, f = Math.min(1, V.t / dur), e = f * f * (3 - 2 * f);
    if (V.fall) { /* it rolls right out over the edge at its own height, then drops straight down (never through the ledge) */
      const h = Math.min(1, f / 0.45), eh = h * (2 - h), dz = Math.max(0, (f - 0.45) / 0.55);
      m.position.x = V.x0 + (V.to[0] - V.x0) * eh; m.position.z = V.z0 + (V.to[1] - V.z0) * eh; m.position.y = V.y0 + (V.to[2] - V.y0) * dz * dz; }
    else { m.position.x = V.x0 + (V.to[0] - V.x0) * e; m.position.z = V.z0 + (V.to[1] - V.z0) * e; m.position.y = V.y0; }
    m.userData.ball.rotation[V.d % 2 ? 'z' : 'x'] += (V.d === 1 || V.d === 2 ? 1 : -1) * (V.d % 2 ? -1 : 1) * dt * 6;
    if (f >= 1) { CB.moves.splice(q, 1);
      if (V.lost) { sc.remove(m); V.M.bm = V.M.bm.filter((x) => x !== m); Snd.play('tock', { gain: 0.5, f: 90 }); smokePuff(V.to[0], 0.3, V.to[1], '#5a5048'); }
      else { Snd.play('tock', { gain: V.fall ? 0.55 : 0.35, f: V.fall ? 140 : 240 }); if (V.fall) { smokePuff(V.to[0], V.to[2] + 0.2, V.to[1], '#d8cbb4'); if (typeof camShake === 'function') camShake(0.15); } } } }
  /* the bells: touching one rings it */
  CB.list.forEach((M) => (M.bells || []).forEach((B) => { const [x, z] = clC(M, B.i); if (Math.abs(pp.y - clGY(M, B.i)) < 0.4) { hollowPush(pp, x, z, 0.42); if (Math.hypot(pp.x - x, pp.z - z) < 1.15 && B.t <= 0) clRing(M, B); }
    B.t -= dt; B.swing = Math.max(0, B.swing - dt * 0.5); B.bell.rotation.x = Math.sin(time * 9) * 0.45 * B.swing; }));
  /* the grapple, and the peak star */
  CB.list.forEach((M) => {
    if (M.kitM) { M.kitM.sp.position.y = 1.45 + (reduced ? 0 : Math.sin(time * 2) * 0.08); const [x, z] = clC(M, M.kit);
      if (Math.hypot(pp.x - x, pp.z - z) < 0.9 && Math.abs(pp.y - clGY(M, M.kit)) < 0.5) { L.grap = 1; save(); sc.remove(M.kitM.g); M.kitM = null; foundIt('grapple'); xpGain(40); clRaise('ke'); } }
    if (M.peak) { const [x, z] = clC(M, M.summit); M.peak.st.position.y = 1.7 + (reduced ? 0 : Math.sin(time * 1.6) * 0.1); if (Math.abs(pp.y - clGY(M, M.summit)) < 0.5) hollowPush(pp, x, z, 0.5);
      if (!L.top && Math.hypot(pp.x - x, pp.z - z) < 1.0 && Math.abs(pp.y - clGY(M, M.summit)) < 0.5) { L.top = 1; M.peak.glow.material.opacity = 0.9; Snd.play('fanfare', { gain: 0.7 }); burst(x, clGY(M, M.summit) + 2, z, 26);
        state.isle.store.coin = (state.isle.store.coin || 0) + 100; xpGain(60); invDirty = true; const sp = new T.Sprite(new T.SpriteMaterial({ map: hamGiftTex('coin', 100), transparent: true, depthWrite: false })); sp.scale.set(1.5, 0.75, 1); sp.position.set(x, clGY(M, M.summit) + 2.4, z); sc.add(sp); FD.floats.push({ sp, t: 0, y: 0 }); save(); } }
    M.chests.forEach((i, k) => { if (M.tile[i] === 'C' && state.isle.chests['cl-' + M.id + '-' + k]) M.tile[i] = ' '; });
  });
  if (CB.anim) { clAnimStep(dt); return; }
  if (CB.moves.length) { target.set(pp.x, 0, pp.z); pp.y = CB.y; return; } /* Pip waits while a boulder rolls */
  const P = clAt(pp.x, pp.z);
  CB.list.forEach((M) => M.ringM.forEach((r) => { r.glint.visible = false; }));
  if (!P) { CB.y = pp.y; return; }
  const M = P.M, S = M.S; if (!L.seen[M.id]) { L.seen[M.id] = 1; save(); }
  /* the height of the ground; a hop down is a little jump */
  const ty = clHt(M, S, P.i) * CL_LH; if (ty < CB.y - 0.01) { CB.vy = (CB.vy || 0) + dt * 22; CB.y = Math.max(ty, CB.y - CB.vy * dt); if (CB.y === ty) { CB.vy = 0; Snd.play('pop', { gain: 0.25, f: 300 }); } } else { CB.vy = 0; CB.y = ty; }
  pp.y = CB.y;
  /* rings in reach light up */
  const grap = clHasGrap(); if (grap) for (let d = 0; d < 4; d++) { const j = clGrapple(M, S, P.i, d); if (j >= 0) { const r = M.ringM.find((g) => g.i === j); if (r) { r.glint.visible = true; r.glint.position.y = 1.45 + (reduced ? 0 : Math.sin(time * 3) * 0.08); } } }
  let ix = target.x - pp.x, iz = target.z - pp.z;
  if (PAIM.on) { ix = PAIM.x; iz = PAIM.z; } else if (PAIM.tap && Math.hypot(PAIM.tx - target.x, PAIM.tz - target.z) > 0.1 && Math.hypot(PAIM.tx - pp.x, PAIM.tz - pp.z) < 9) { ix = PAIM.tx - pp.x; iz = PAIM.tz - pp.z; }
  const lean = Math.hypot(ix, iz) > 0.15 && !enSleep && Math.abs(CB.y - ty) < 0.02;
  if (lean) { const d = clDir(ix, iz), R = clMove(M, S, P.i, d, grap);
    if (R && (R.push !== undefined || R.kind === 'climb' || R.kind === 'mount' || R.kind === 'grapple')) {
      const [cx, cz] = clC(M, P.i), edge = (cx + CL_D[d][0] * 0.5 - pp.x) * CL_D[d][0] + (cz + CL_D[d][1] * 0.5 - pp.z) * CL_D[d][1], side = Math.abs((cx - pp.x) * CL_D[d][1] - (cz - pp.z) * CL_D[d][0]);
      if (edge < 0.5 && side < 0.45) { /* lined up enough: draw Pip onto the middle of the cell's row (or column) */
        const k = Math.min(1, dt * 10); if (CL_D[d][0]) { pp.z += (cz - pp.z) * k; target.z = cz; } else { pp.x += (cx - pp.x) * k; target.x = cx; }
        pip.rotation.y = Math.atan2(CL_D[d][0], CL_D[d][1]);
        CB.leanT += dt; if (CB.leanT > (R.kind === 'grapple' ? 0.3 : 0.2)) { CB.leanT = -0.2;
          if (R.push !== undefined) { CB.pd = d; clPush(M, R.push, R.R); PAIM.tap = 0; } else clAct(M, P, d, R); } }
      else CB.leanT = 0; }
    else CB.leanT = 0; }
  else CB.leanT = 0;
  const onR = clTile(M, S, P.i) === 'R'; if (onR && !CB.onR) clReset(M); CB.onR = onR;
}

/* ---- the clouds on the map: every climbing area Pip has not set foot on ---- */
function climbClouds(x) {
  if (!state.isle || !CB.list.length) return; const S = clS().seen;
  AREAS.forEach((A) => { if (!CB.by[A.id] || !HAS[A.id] || S[A.id]) return;
    const [px, pz] = mapXY(A.cx, A.cz), r = areaHalf(A) * MP.S;
    x.save(); x.fillStyle = '#efe9df'; x.beginPath(); x.roundRect(px - r + 4, pz - r + 4, 2 * r - 8, 2 * r - 8, 18); x.fill();
    x.fillStyle = 'rgba(120,100,80,.22)'; for (let k = 0; k < 11; k++) { const cx = px + (hash(k, 9900 + A.i) - 0.5) * r * 1.5, cz = pz + (hash(k, 9901 + A.j) - 0.5) * r * 1.5 + 6; x.beginPath(); x.arc(cx, cz, r * 0.45, 0, 7); x.fill(); }
    x.fillStyle = '#f6f2ea'; for (let k = 0; k < 11; k++) { const cx = px + (hash(k, 9900 + A.i) - 0.5) * r * 1.5, cz = pz + (hash(k, 9901 + A.j) - 0.5) * r * 1.5; x.beginPath(); x.arc(cx, cz, r * 0.45, 0, 7); x.fill(); }
    x.restore(); });
}
