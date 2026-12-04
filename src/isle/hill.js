/* ---------- Meadow Hill (Leon, 2026-12-04: "the environment should be built with both the mechanics and the player's
   capabilities in mind together from the outset") ----------
   The Meadow is no longer a flat field with boxes on it. It is a hill that rises in soft steps from the bridge:
     the low shore   where Pip arrives over the bridge, with the tall grass at the hill's foot
     the meadow      one big level with a rounded, natural outline over most of the island (hm)
     the hollow      a dip in its north-west corner round the pond and the Bee Queen's garden
     knolls          small rounded rises on the meadow: Hive Knoll (hk), Coat Knoll (hc), the orchard terrace (ho)
     Windmill Hill   the summit, with the windmill on top (hw)
   Every road climbs by a gentle grass ramp cut into the slope, so Pip, the pets, the dog courier and the villagers get
   everywhere on foot. A red cap or a spring flower is the quick way up, and the only way to some corners (bounce.js).
   The hill rises away from the camera (north), so no high ground hides lower ground behind it.

   How it works. Each level is a shape: a signed distance (below 0 inside) made from a rounded outline, minus its holes,
   minus the notches its ramps are cut into, and kept a step in from the coast of the land that is owned. A level is
   also a rock table to mesa.js (MS.list, with hill: 1 and sdf), so being on it, its walls from below and its rim from
   above are the tables' rules with a shape instead of a box; walking off the rim is a hop down (bnDrop). On a ramp
   Pip is between two levels: he walks up the notch, and is on the upper level once past its middle.
   Things on the hill stand at its height: nodes and chests when they are made (isle.js), the area's flowers and tufts
   when they are laid, anything else put down at ground height in the Meadow is lifted by a sweep a moment later, and
   the pets, the dog, the smith and the villagers walk on a carrier that follows the hill's height under them.
   A tap on the hill finds the hill's top under the finger, not the ground below it (curveHit). */
const HL_LV = [
  { id: 'hm', h: 1.1, out: [[-19.5, -14.4], [-15, -14.4], [-11.5, -13.6], [-8, -13.6], [-5, -14.0], [-2.5, -14.6], [0.5, -14.6], [3, -14.4], [5.2, -15.0], [7.4, -15.4], [10, -15.6], [13, -15.6], [14.4, -15.8], [16.0, -17.6], [17.6, -18.6], [19.5, -19.5], [19.5, -37], [-19.5, -37]],
    holes: [{ out: [[-19.5, -22.6], [-13.2, -22.8], [-11.2, -23.2], [-10.2, -24.6], [-9.9, -27.4], [-9.6, -29.4], [-9.4, -31.8], [-10.0, -37], [-19.5, -37]] }, /* the hollow: the pond and the Bee Queen's garden */
      { ell: [0.4, -34.4, 2.6, 1.9] }] }, /* the landing by the windmill dock */
  { id: 'hk', par: 'hm', h: 1.0, ell: [-3.6, -18.8, 1.9, 1.5] }, /* Hive Knoll */
  { id: 'hw', par: 'hm', h: 1.1, ell: [1.4, -28.4, 3.6, 2.6] }, /* Windmill Hill */
  { id: 'hc', par: 'hm', h: 1.0, ell: [-13.6, -19.8, 2.0, 1.5] }, /* Coat Knoll */
  { id: 'ho', par: 'hm', h: 1.0, ell: [15.4, -23.4, 2.2, 1.6] } /* the orchard terrace */
];
/* ramps: from the foot a (on the lower level lo, null = the shore) up to b (on hi), w wide; the notch is cut into hi */
const HL_RAMPS = [
  { id: 'r0', lo: null, hi: 'hm', a: [1.3, -13.2], b: [1.6, -15.9], w: 1.8 }, /* the main street, from the bridge */
  { id: 'r1', lo: null, hi: 'hm', a: [-16.7, -13.0], b: [-15.4, -15.6], w: 1.6 }, /* to the Stone shortcut */
  { id: 'r2', lo: null, hi: 'hm', a: [16.4, -16.2], b: [14.0, -17.2], w: 1.6 }, /* to the Winter bridge */
  { id: 'r3', lo: 'hm', hi: 'hw', a: [-0.9, -24.5], b: [-0.4, -27.1], w: 1.7 }, /* up Windmill Hill */
  { id: 'r4', lo: null, hi: 'hm', a: [-1.0, -33.3], b: [-3.4, -32.5], w: 1.4 }, /* down to the windmill dock */
  { id: 'r5', lo: null, hi: 'hm', a: [-10.2, -31.1], b: [-8.2, -29.7], w: 1.5 } /* down to the garden gate */
];
const HL_AREAS = ['m0', 'm1', 'm2', 'm3', 'm4'];
/* chests that came with the hill (Leon's v3 map: one on Hive Knoll, one behind the windmill) */
const HL_CHESTS = [{ id: 'hk:c', x: -4.4, z: -19.0, give: { coin: 8, berry: 4 } }, { id: 'hw:c', x: 3.0, z: -32.2, give: { coin: 12, honey: 2 } }];
const HIL = { lv: [], ramps: [], by: {}, dirty: true, gen: 0, pieces: {}, seen: new WeakSet(), sweepT: 0, carry: [], tops: [], chests: 0,
  box: [-20, -37.5, 20, -8.5], gs: 0.125 };

/* ---- shapes ---- */
function hlChaikin(P, n) { for (let k = 0; k < n; k++) { const Q = []; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; Q.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]); } P = Q; } return P; }
function hlPolyFn(P0) { const P = hlChaikin(P0, 3), n = P.length;
  return (x, z) => { let d = 1e9, ins = false; for (let i = 0, j = n - 1; i < n; j = i++) { const a = P[i], b = P[j];
    if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) ins = !ins; const s = segD(x, z, a[0], a[1], b[0], b[1]); if (s < d) d = s; }
    return ins ? -d : d; }; }
const hlEllFn = ([cx, cz, rx, rz]) => (x, z) => { const u = (x - cx) / rx, v = (z - cz) / rz; return (Math.hypot(u, v) - 1) * Math.min(rx, rz); };
/* a ramp's notch: a box from a little behind its foot up to its top, and where a point is along it */
function hlRampLocal(R, x, z) { const px = x - R.a[0], pz = z - R.a[1]; return [(px * R.ux + pz * R.uz), (px * -R.uz + pz * R.ux)]; }
function hlRampBox(R, x, z) { const [s, l] = hlRampLocal(R, x, z), dx = Math.abs(s - (R.len - 1.0) / 2) - (R.len + 1.0) / 2, dz = Math.abs(l) - R.w / 2; return Math.min(Math.max(dx, dz), 0) + Math.hypot(Math.max(dx, 0), Math.max(dz, 0)); }
/* the shape of a level, worked out (hlSdf reads it from a fine grid, filled in as it is asked for) */
function hlRaw(L, x, z) {
  let d = L.fn(x, z); for (const h of L.holes) d = Math.max(d, -h(x, z));
  d = Math.max(d, gSdf(x, z) + 0.35); /* a step in from the coast of the owned land: a cliff to the sea */
  for (const R of HIL.ramps) if (R.hi === L) d = Math.max(d, -hlRampBox(R, x, z));
  if (L.par && d < 0.9) d = Math.max(d, hlRaw(L.par, x, z) + 0.8); /* inside its parent (only worked out near it: the parent is the costly one) */
  return d;
}
function hlSdf(L, x, z) {
  const B = HIL.box, g = HIL.gs; if (x <= B[0] || z <= B[1] || x >= B[2] - g || z >= B[3] - g) return hlRaw(L, x, z);
  const fx = (x - B[0]) / g, fz = (z - B[1]) / g, i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, W = L.nw, C = L.cache;
  const at = (a, b) => { const k = b * W + a; let s = C[k]; if (s !== s) { s = C[k] = hlRaw(L, B[0] + a * g, B[1] + b * g); } return s; };
  return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v;
}
function hlGrad(L, x, z) { const e = 0.06, gx = hlSdf(L, x + e, z) - hlSdf(L, x - e, z), gz = hlSdf(L, x, z + e) - hlSdf(L, x, z - e), l = Math.hypot(gx, gz) || 1; return [gx / l, gz / l]; }
const hlTop = (L) => (L ? L.y0 + L.h : 0);

/* ---- set up once: the levels become rock tables (mesa.js), the ramps get their frames ---- */
function hlInit() {
  if (HIL.lv.length) return;
  HL_LV.forEach((D) => { const L = { id: D.id, D, h: D.h, fn: D.ell ? hlEllFn(D.ell) : hlPolyFn(D.out), holes: (D.holes || []).map((H) => (H.ell ? hlEllFn(H.ell) : hlPolyFn(H.out))) };
    L.par = D.par ? HIL.by[D.par] : null; L.y0 = L.par ? hlTop(L.par) : 0; HIL.lv.push(L); HIL.by[D.id] = L; });
  HL_RAMPS.forEach((D) => { const dx = D.b[0] - D.a[0], dz = D.b[1] - D.a[1], len = Math.hypot(dx, dz);
    HIL.ramps.push({ id: D.id, a: D.a, b: D.b, w: D.w, len, ux: dx / len, uz: dz / len, lo: D.lo ? HIL.by[D.lo] : null, hi: HIL.by[D.hi] }); });
  const nw = Math.ceil((HIL.box[2] - HIL.box[0]) / HIL.gs) + 2, nh = Math.ceil((HIL.box[3] - HIL.box[1]) / HIL.gs) + 2;
  HIL.lv.forEach((L) => { L.nw = nw; L.cache = new Float32Array(nw * nh).fill(NaN);
    /* as a rock table: mesa.js asks it mesaIn / mesaOut / the rim through sdf, and the bounce code sees a bank */
    const E = L.D.ell, P = L.D.out || [];
    const bx = E ? [E[0] - E[2], E[1] - E[3], E[0] + E[2], E[1] + E[3]] : [Math.min(...P.map((p) => p[0])), Math.min(...P.map((p) => p[1])), Math.max(...P.map((p) => p[0])), Math.max(...P.map((p) => p[1]))];
    Object.assign(L, { hill: 1, bank: 1, x: (bx[0] + bx[2]) / 2, z: (bx[1] + bx[3]) / 2, w: bx[2] - bx[0], d: bx[3] - bx[1], lx: 0, pop: 0, A: AREA_BY[L.id === 'hm' ? 'm0' : 'm3'], sdf: (x, z) => hlSdf(L, x, z) });
    MS.list.push(L); });
  HIL.lv.forEach((L) => { L.par = L.par || null; });
  HIL.tops = [...new Set(HIL.lv.map(hlTop))].sort((a, b) => b - a);
}
/* the hill is there once the game has its state (it is asked for while the first areas fill) */
function hlOn() { if (!HIL.lv.length) { if (typeof state === 'undefined' || !state.isle) return false; hlInit(); } hlFresh(); return true; }
/* owned land changed (a square rose): the shapes near the coast change with it */
function hlFresh() { if (!HIL.dirty) return; HIL.gen++; HIL.dirty = false; HIL.lv.forEach((L) => L.cache.fill(NaN)); }
{ const mark = areaMark; areaMark = function (a) { mark(a); HIL.dirty = true; }; }

/* ---- where things are ---- */
/* the deepest level a point is inside (by more than inset), null for the shore */
function hlLvAt(x, z, inset) { if (!hlOn()) return null; let L = null; inset = inset || 0;
  for (let k = 0; k < 4; k++) { const n = HIL.lv.find((q) => q.par === L && hlSdf(q, x, z) < -inset); if (!n) break; L = n; } return L; }
/* the ramp a point is on: s along it (0 at the foot), l to the side */
function hlRampAt(x, z, pad) { for (const R of HIL.ramps) { const [s, l] = hlRampLocal(R, x, z); if (s > -0.1 && s < R.len + 0.1 && Math.abs(l) < R.w / 2 + (pad || 0) && hlSdf(R.hi, x, z) > -0.05) return { R, s, l, t: clamp(s / R.len, 0, 1) }; } return null; }
const hlRampY = (R, t) => { const e = t * t * (3 - 2 * t); return hlTop(R.lo) + (hlTop(R.hi) - hlTop(R.lo)) * e; };
/* the hill's height at a point (0 off the hill) */
function hlY(x, z) { if (!hlOn() || x < HIL.box[0] || x > HIL.box[2] || z < HIL.box[1] || z > HIL.box[3]) return 0; const r = hlRampAt(x, z); if (r) return hlRampY(r.R, r.t); return hlTop(hlLvAt(x, z, 0)); }
/* the edge of a level or a ramp: nothing grows or stands there */
function hlKeep(x, z, pad) { if (!hlOn() || x < HIL.box[0] || x > HIL.box[2] || z < HIL.box[1] || z > HIL.box[3]) return false; pad = pad == null ? 1.0 : pad;
  if (HIL.lv.some((L) => Math.abs(hlSdf(L, x, z)) < pad)) return true;
  return HIL.ramps.some((R) => { const [s, l] = hlRampLocal(R, x, z); return s > -1.4 && s < R.len + 0.9 && Math.abs(l) < R.w / 2 + 0.6; }); }

/* a bank is a wall to walk along (the ramps are the ways through): for floods over the walkable ground (isle.js walkFree) */
function hlWall(x, z, pad) { if (!hlOn() || x < HIL.box[0] || x > HIL.box[2] || z < HIL.box[1] || z > HIL.box[3]) return false;
  if (HIL.ramps.some((R) => { const [s, l] = hlRampLocal(R, x, z); return s > -0.4 && s < R.len + 0.6 && Math.abs(l) < R.w / 2 - 0.1; })) return false;
  return HIL.lv.some((L) => Math.abs(hlSdf(L, x, z)) < pad); }

/* ---- pictures: the top of a level and its grassy banks, area by area ---- */
const HL_G = 0.3;
function hlPieceLevel(L, A, P, W) {
  const n = Math.round(12 / HL_G), x0 = A.cx - 6, z0 = A.cz - 6, S = new Float32Array((n + 1) * (n + 1)); let any = false;
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const s = hlRaw(L, x0 + i * HL_G, z0 + j * HL_G); S[j * (n + 1) + i] = s; if (s < 0) any = true; }
  if (!any) return;
  const top = hlTop(L), lip = (x, z, s) => top - 0.13 * Math.pow(1 - clamp(-s / 0.55, 0, 1), 2) + 0.025 * hash(Math.round(x * 16) + 3, Math.round(z * 16) - 7);
  const vtx = (x, z, s) => [x, lip(x, z, s), z];
  const segs = [];
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const C = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([a, b]) => [x0 + a * HL_G, z0 + b * HL_G, S[b * (n + 1) + a]]), poly = [], cut = [];
    for (let k = 0; k < 4; k++) { const p = C[k], q = C[(k + 1) % 4]; if (p[2] < 0) poly.push(vtx(p[0], p[1], p[2]));
      if ((p[2] < 0) !== (q[2] < 0)) { const t = p[2] / (p[2] - q[2]), x = p[0] + (q[0] - p[0]) * t, z = p[1] + (q[1] - p[1]) * t; poly.push(vtx(x, z, 0)); cut.push([x, z]); } }
    for (let k = 1; k + 1 < poly.length; k++) P.push(poly[0], poly[k + 1], poly[k]);
    if (cut.length === 2) segs.push(cut); else if (cut.length === 4) { segs.push([cut[0], cut[1]], [cut[2], cut[3]]); }
  }
  /* the banks: from the lip down to what is below (the shore, the level under it, a ramp's floor, or the beach) */
  const low = (x, z) => { const [gx, gz] = hlGrad(L, x, z), ox = x + gx * 0.45, oz = z + gz * 0.45; if (gSdf(ox, oz) > -0.2) return -0.7; const r = hlRampAt(ox, oz); if (r && r.R.hi === L) return hlRampY(r.R, r.t); return hlTop(L.par); };
  const ROWS = [0, 0.12, 0.4, 0.72, 1];
  const pt = (p, f) => { const [gx, gz] = hlGrad(L, p[0], p[1]), b = low(p[0], p[1]), drop = top - 0.13 - b, k = hash(Math.round(p[0] * 9) + 11, Math.round(p[1] * 9) - 5), out = (0.1 + 0.26 * f) * Math.min(1.2, drop) + Math.sin(f * Math.PI) * (0.04 + 0.08 * k) - (f === 0 ? 0.02 : 0);
    return [p[0] + gx * out, top - 0.13 - drop * f - (f === 1 ? 0.06 : 0), p[1] + gz * out]; };
  for (const [p, q] of segs) {
    /* face outward: p to q runs so the outside is on the right */
    const [gx, gz] = hlGrad(L, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2), cr = (q[0] - p[0]) * gz - (q[1] - p[1]) * gx; const a = cr < 0 ? p : q, b = cr < 0 ? q : p;
    for (let r = 0; r + 1 < ROWS.length; r++) { const A0 = pt(a, ROWS[r]), B0 = pt(b, ROWS[r]), A1 = pt(a, ROWS[r + 1]), B1 = pt(b, ROWS[r + 1]); W.push(A0, B0, B1, A0, B1, A1); }
  }
}
function hlBankCol(cx, cy, cz, i, L) { const top = hlTop(L), f = (top - 0.13 - cy) / Math.max(0.3, L.h), k = hash(Math.round(cx * 3) + 7, Math.round(cz * 3) + 9);
  if (f < 0.16 || (f < 0.5 && k > 0.55)) return tone(k > 0.8 ? '#7aae4e' : '#6e9e44', i, 0.35); /* the grassy lip, and grass reaching down */
  if (f > 0.85 && k > 0.4) return tone('#5f8f3a', i, 0.3); /* the green foot */
  return shadeY(Math.floor(cy / 0.26 + hash(i, 3) * 0.5) % 2 ? '#a5815a' : '#b8946a', cy, top - L.h - 0.2, top, i, 0.35); }
function hlRampGeo(R, P) {
  const nx = 3, nz = Math.max(4, Math.round(R.len / 0.3)), y = (t) => hlRampY(R, t) + 0.012, pts = [];
  for (let k = 0; k <= nz; k++) { const t = k / nz, s = -0.05 + t * (R.len + 0.05), tt = clamp(s / R.len, 0, 1), row = [];
    for (let m = 0; m <= nx; m++) { const l = (m / nx - 0.5) * (R.w + 0.1); row.push([R.a[0] + R.ux * s - R.uz * l, y(tt) + (k && k < nz ? 0.02 * hash(k * 7 + m, 41) : 0), R.a[1] + R.uz * s + R.ux * l]); } pts.push(row); }
  for (let k = 0; k < nz; k++) for (let m = 0; m < nx; m++) { const a = pts[k][m], b = pts[k][m + 1], c = pts[k + 1][m + 1], d = pts[k + 1][m]; P.push(a, b, c, a, c, d); }
}
function hlGeo(V) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(V.flat()), 3)); return g; }
/* lay the hill on area A (and on its owned neighbours again: the coast between them is gone now) */
function hlBuild(A, fresh) {
  hlInit(); hlFresh(); if (HIL.pieces[A.id]) { sc.remove(HIL.pieces[A.id]); HIL.pieces[A.id] = null; }
  if (!HAS[A.id]) return;
  const g = new T.Group(); g.userData.hlNo = 1; g.userData.gen = HIL.gen; sc.add(g); HIL.pieces[A.id] = g; HIL.seen.add(g);
  const P = [], WL = [];
  HIL.lv.forEach((L) => { const W = []; hlPieceLevel(L, A, P, W); if (W.length) WL.push([L, W]); });
  HIL.ramps.forEach((R) => { if (Math.abs(R.a[0] - A.cx) <= 6 && Math.abs(R.a[1] - A.cz) <= 6) hlRampGeo(R, P); });
  if (P.length) { const q = hlGeo(P); q.computeVertexNormals(); const col = new Float32Array(P.length * 3); for (let i = 0; i < P.length; i++) { const c = groundCol(P[i][0], 0, P[i][2], vkey(P[i][0], 0, P[i][2])); col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
    q.setAttribute('color', new T.BufferAttribute(col, 3)); const top = new T.Mesh(smoothGeo(q), ground.material); top.receiveShadow = true; g.add(top); }
  WL.forEach(([L, W]) => { const m = new T.Mesh(fac(hlGeo(W), (cx, cy, cz, i) => hlBankCol(cx, cy, cz, i, L), 7300 + HIL.lv.indexOf(L)), MAT); m.castShadow = true; m.receiveShadow = true; g.add(m); });
  hlLips(A, g);
  if (fresh) { g.scale.y = 0.01; g.userData.pop = 0.001; }
}
/* tufts and little stones along the top of the banks, so the edge reads as a soft grassy shoulder */
function hlLips(A, g) {
  const L0 = [], sd = AREAS.indexOf(A) * 71 + 7400; let k = 0;
  for (let t = 0; t < 4000 && k < 120; t++) { const x = A.cx + (hash(t, sd) - 0.5) * 12, z = A.cz + (hash(t, sd + 1) - 0.5) * 12, L = HIL.lv.find((q) => Math.abs(hlSdf(q, x, z) + 0.12) < 0.1); if (!L || hlRampAt(x, z, 0.4) || roadKind(x, z)) continue;
    const y = hlTop(L) - 0.1; k++;
    if (hash(t, sd + 2) < 0.75) { for (let j = 0; j < 3; j++) { const h = 0.16 + hash(t, j + 20) * 0.14, q = new T.ConeGeometry(0.04, h, 3); q.translate(0, h / 2, 0); q.rotateZ((hash(t, j + 30) - 0.5) * 0.9); q.rotateY(j * 2.1); q.translate(x + (j - 1) * 0.05, y, z); L0.push(fac(q, (cx, cy, cz, i) => shadeY('#8cc24e', cy, y, y + 0.3, i, 0.3), sd + t)); } }
    else { const q = ico(0.1 + hash(t, sd + 3) * 0.08, 0, sd + t); q.scale(1.2, 0.6, 1); q.translate(x, y - 0.02, z); L0.push(fac(q, (cx, cy, cz, i) => tone(hash(t, 5) > 0.5 ? '#f4e9b0' : '#b9b2a2', i, 0.3), sd + t)); } }
  if (L0.length) { const m = new T.Mesh(merged0(L0), MAT); m.receiveShadow = true; g.add(m); }
}
/* the fill job of a Meadow area calls this (isle.js areaFillJob) */
function hillFill(A, fresh) {
  if (!HL_AREAS.includes(A.id)) return; hlInit(); hlFresh(); hlBuild(A, fresh);
  AREAS.forEach((B) => { if (B !== A && HL_AREAS.includes(B.id) && HAS[B.id] && Math.abs(B.cx - A.cx) <= 12 && Math.abs(B.cz - A.cz) <= 12 && HIL.pieces[B.id] && HIL.pieces[B.id].userData.gen !== HIL.gen) hlBuild(B, false); /* only if the owned land changed since it was laid */ });
  HL_CHESTS.forEach((C) => { if (state.isle.chests[C.id] || chests.some((c) => c.idx === C.id) || areaAt(C.x, C.z) !== A) return; makeChest(C.x, C.z, C.give, C.id); });
}

/* ---- every frame ---- */
/* a walker (pet, dog, villager) rides on a carrier that follows the hill under it, so it keeps setting its own height */
function hlCarry(g) {
  if (!g || !g.parent) return; let c = g.userData.hlCar; if (c && g.parent === c) return;
  if (!c) { c = g.userData.hlCar = new T.Group(); c.userData.hlNo = 1; HIL.seen.add(c); HIL.carry.push(g); }
  const par = g.parent; par.remove(g); c.add(g); if (c.parent !== par) par.add(c);
}
function hlCarryStep(dt) {
  HIL.carry.forEach((g) => { const c = g.userData.hlCar; if (!c) return; if (!g.parent || g.parent !== c) return; const y = hlY(g.position.x, g.position.z);
    c.position.y += (y - c.position.y) * Math.min(1, dt * (y > c.position.y ? 9 : 7)); if (Math.abs(y - c.position.y) < 0.01) c.position.y = y; });
}
/* anything put down at ground height in the Meadow stands on the hill instead (a house, a sign, a ring, the windmill) */
function hlSweep() {
  const B = HIL.box, ch = sc.children;
  for (let i = 0; i < ch.length; i++) { const o = ch[i]; if (HIL.seen.has(o)) continue; HIL.seen.add(o);
    if (o === pip || o === ground || o.userData.hlNo || o.isLight || o.isCamera) continue; const p = o.position;
    if (p.x < B[0] || p.x > B[2] || p.z < B[1] || p.z > B[3] || p.y < -0.06 || p.y > 0.14) continue; const y = hlY(p.x, p.z); if (y > 0.02) p.y += y; }
}
function hlStep(dt) {
  if (!state.isle || !HIL.lv.length) return; hlFresh();
  for (const id in HIL.pieces) { const g = HIL.pieces[id]; if (g && g.userData.pop) { const u = g.userData.pop = Math.min(1, g.userData.pop + dt * 1.4); g.scale.y = Math.max(0.01, u * u * (3 - 2 * u)); if (u >= 1) { g.userData.pop = 0; g.scale.y = 1; } } }
  HIL.sweepT -= dt; if (HIL.sweepT <= 0) { HIL.sweepT = 0.4;
    Object.values(typeof PETS !== 'undefined' ? PETS : {}).forEach((d) => hlCarry(d && d.g)); if (typeof dog !== 'undefined' && dog) hlCarry(dog.g); if (typeof SM !== 'undefined' && SM.g) hlCarry(SM.g);
    if (typeof HAM !== 'undefined') for (const id in HAM.v) HAM.v[id].folk.forEach((F) => hlCarry(F.g));
    if (typeof LP !== 'undefined' && LP.folk) for (const id in LP.folk) hlCarry(LP.folk[id] && LP.folk[id].g);
    hlSweep(); }
  hlCarryStep(dt);
}
ISLE_STEPS.push(hlStep);

/* ---- Pip on the hill (mesa.js calls these) ---- */
/* after a carry (a travel mat, sleep, a test), Pip is on the level he is standing in */
function hlSnap() {
  if (!HIL.lv.length || MS.climb) return; const pp = pip.position, on = MS.on; if (on && !on.hill) return; if (hlRampAt(pp.x, pp.z)) return;
  const deep = hlLvAt(pp.x, pp.z, 0.8); let L = on;
  if (on && hlSdf(on, pp.x, pp.z) > 1.0) L = hlLvAt(pp.x, pp.z, 0);
  else { let q = deep; while (q && q !== on) q = q.par; if (q === on && deep !== on) L = deep; }
  if (L !== on) { MS.on = L; pp.y = hlTop(L); }
}
/* on a ramp: walk up or down its notch, on the upper level once past its middle; false when Pip is not on one */
function hlRampStep() {
  const pp = pip.position, on = MS.on, r = hlRampAt(pp.x, pp.z); if (!r || (on !== r.R.lo && on !== r.R.hi)) return false;
  const R = r.R; MS.on = r.t > 0.5 ? R.hi : R.lo; const lim = R.w / 2 - 0.3;
  if (r.t > 0.02 && r.t < 0.98 && Math.abs(r.l) > lim) { const l = Math.sign(r.l) * lim, s = r.s; pp.x = R.a[0] + R.ux * s - R.uz * l; pp.z = R.a[1] + R.uz * s + R.ux * l; }
  pp.y = hlRampY(R, r.t); return true;
}
/* how far along (ux, uz) from Pip until he is off the level's top */
function hlExit(L, x, z, ux, uz) { for (let d = 0; d < 30; d += 0.05) if (hlSdf(L, x + ux * d, z + uz * d) > 0) return d; return 30; }
/* a tap somewhere higher up: the way there, by a ramp or by a cap or a spring (bounce.js asks this) */
function hlWayUp(CL, up, goal) {
  const pp = pip.position; let best = null;
  HIL.ramps.forEach((R) => { if (R.lo !== CL || R.hi !== up) return; const top = [R.b[0] + R.ux * 0.7, R.b[1] + R.uz * 0.7], c = Math.hypot(R.a[0] - pp.x, R.a[1] - pp.z) + R.len + Math.hypot(goal[0] - top[0], goal[1] - top[1]);
    if (!best || c < best.c) best = { c, wp: [[R.a[0] - R.ux * 0.3, R.a[1] - R.uz * 0.3], top] }; });
  return best;
}

/* ---- a tap finds the top of the hill under the finger ---- */
function hlHit(r, out, h) {
  const s = CURVE.u.strength.value, o = r.origin, d = r.direction;
  if (!s) { if (Math.abs(d.y) < 1e-6) return null; const t = (h - o.y) / d.y; return t > 0 ? out.copy(d).multiplyScalar(t).add(o) : null; }
  const c0 = CURVE.u.origin.value, k = CURVE.u.side.value, ox = o.x - c0.x, oz = o.z - c0.z;
  const A = s * (k * d.x * d.x + d.z * d.z), B = d.y + 2 * s * (k * ox * d.x + oz * d.z), C = o.y - h + s * (k * ox * ox + oz * oz);
  let t; if (A < 1e-9) t = -C / B; else { const D = B * B - 4 * A * C; if (D < 0) return null; t = (-B - Math.sqrt(D)) / (2 * A); if (t < 0) t = (-B + Math.sqrt(D)) / (2 * A); }
  return t > 0 ? out.copy(d).multiplyScalar(t).add(o) : null;
}
{ const base = curveHit; const v = new T.Vector3();
  curveHit = function (r, out) { if (HIL.lv.length && !inHouse && !inCave) for (const h of HIL.tops) { if (!hlHit(r, v, h)) continue; if (Math.abs(hlY(v.x, v.z) - h) < 0.06) { out.copy(v); out.y = 0; return out; } } return base(r, out); }; }

const hlTest = () => ({ on: MS.on ? MS.on.id : null, y: +pip.position.y.toFixed(2), ramp: (hlRampAt(pip.position.x, pip.position.z) || { R: {} }).R.id || null, pieces: Object.keys(HIL.pieces).filter((k) => HIL.pieces[k]) });
