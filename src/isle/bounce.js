/* ---------- bouncing in the Meadow (Leon, 2026-12-02: "integrate the mechanic into an island we have", first slice) ----------
   The Meadow gets height: grassy banks (rules.js: mesas with bank: 1, drawn by mesa.js, no ladder) and red caps to bounce on.
   Two things to bounce on, told apart by their look (Leon, 2026-12-02 evening: the first try had one cap that hopped when
   walked over and threw after standing still; the wait felt odd and Pip wasn't in control, and one object doing two things
   is hard to learn):
     a red cap     walk over it and Pip hops along the way he is walking, at once, up one bank if one is in front of him.
                   Standing on it does nothing. A hop only starts if it can land. Down is always free: walk off a bank's
                   edge and Pip hops down.
     a spring flower a big yellow flower on a coiled stem: a fixed jump point. Step on it and it throws Pip along the same arc
                   every time, onto its pad (a ring of pale flowers). The ring and a trail of dots along the arc show when he comes close.
     hanging things a honeycomb or apples hang from a tree branch over a spring's arc, with a dark spot of shadow on the grass.
                   Fly through it and it falls: honey or berries, back the next day.
     puffballs     walk into one and a puff of spores sits on Pip's hat (one at a time). Walk onto a patch of moss with it
                   and a new cap pops up there for good, with its own pad: the way up to the next bank.
     hidden caps   one cap stands in the tall grass, seen once the grass round it is cut.
   No reading, nothing to fail. state.isle.bnc = { spore: 0|1, plant: { moss id: 1 }, puff: { id: day }, hang: { id: day }, seen: { cap id: 1 } } */
const BN = { built: {}, caps: [], puffs: [], moss: [], hangs: [], fly: null, load: null, land: 0, after: null, cool: 0, hint: null, hintT: 0, spore: null, mats: null, lastT: [0, 0], seeT: 0, day: -1, goal: null, wp: [], rk: null };
const bnS = () => state.isle.bnc || (state.isle.bnc = { spore: 0, plant: {}, puff: {}, hang: {}, seen: {} });
const bnDay = () => Math.floor(state.clock / DAY);
/* per square: caps (a red cap; with to: a spring flower that throws Pip to [dx, dz, bank id], hy: how high the arc goes; hide: in
   the tall grass), moss patches (on: the bank it lies on; a red cap grows there), puffballs, hanging things (t: the tree trunk) */
const BN_SPOTS = { /* v3 (2026-12-04): placed on Meadow Hill's levels (hill.js); a cap's level is the one it stands on */
  m0: { caps: [{ id: 'c0', dx: -2.2, dz: 2.7 }, { id: 'c6', dx: -3.6, dz: -0.6 }, { id: 'c1', dx: 4.6, dz: 3.6, to: [5.2, -2.4], hy: 1.8 }], moss: [], puffs: [], /* up from the shore beside the main street; up Hive Knoll; the shore spring over the bank */
    hangs: [{ id: 'h0', dx: 4.9, dz: 0.8, k: 'comb', t: [6.4, -0.4] }] },
  m1: { caps: [{ id: 'c2', dx: -1.4, dz: -1.6 }], moss: [], puffs: [], hangs: [] }, /* up Coat Knoll */
  m2: { caps: [{ id: 'c3', dx: 3.4, dz: -0.8 }, { id: 'c5', dx: -2.0, dz: -1.4, to: [3.2, -3.6], hy: 1.2 }], moss: [], puffs: [], /* up the orchard terrace, or thrown there through the apples */
    hangs: [{ id: 'h2', dx: 0.6, dz: -2.6, k: 'apple', t: [0.2, -4.6] }] },
  m3: { caps: [{ id: 'c7', dx: -3.4, dz: -0.6 }, { id: 'c4', dx: 5.2, dz: 3.2, to: [3.6, 0.2], hy: 1.4 }], moss: [], puffs: [], /* up Windmill Hill from the west, or thrown up its east side through a honeycomb */
    hangs: [{ id: 'h3', dx: 4.5, dz: 1.8, k: 'comb', t: [6.4, 3.0] }] },
  m4: { caps: [{ id: 'c8', dx: -0.4, dz: 4.0 }], moss: [], puffs: [], hangs: [] } /* out of the hollow by the pond */
};
const BN_CAPY = 0.36, BN_DOTS = 9, BN_HOP = { rise: 1.25, far: 2.0 };
ISLE_KEEPS.push((a, x, z) => { const S = BN_SPOTS[a.id]; if (!S) return false; const near = (L, r) => L.some((p) => Math.hypot(x - a.cx - p.dx, z - a.cz - p.dz) < r) || L.some((p) => p.to && Math.hypot(x - a.cx - p.to[0], z - a.cz - p.to[1]) < r);
  if (S.caps.some((p) => Math.abs(x - a.cx - p.dx) < 1.3 && z - a.cz - p.dz > 0 && z - a.cz - p.dz < 3.2)) return true; /* nothing tall just south of a cap, where it would hide it from the camera */
  return near(S.caps, 1.0) || near(S.moss, 0.9) || near(S.puffs, 0.8) || S.hangs.some((h) => Math.hypot(x - a.cx - h.t[0], z - a.cz - h.t[1]) < 1.4); });

/* ---- pictures ---- */
ISLE_ICON.spore = (x) => { x.fillStyle = '#efe2c2'; x.beginPath(); x.arc(0, 4, 18, 0, 7); x.fill(); x.stroke(); x.fillStyle = '#c9b48a'; [[-7, 0], [5, -4], [2, 10], [-4, 12]].forEach(([a, b]) => { x.beginPath(); x.arc(a, b, 2.6, 0, 7); x.fill(); });
  x.fillStyle = '#fff8e6'; [[-14, -18, 5], [0, -24, 6], [14, -17, 4.5]].forEach(([a, b, r]) => { x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); x.lineWidth = 2; x.stroke(); }); };
ISLE_ICON.redcap = (x) => { x.fillStyle = '#f6ecd6'; x.beginPath(); x.roundRect(-7, 0, 14, 18, 5); x.fill(); x.stroke(); x.fillStyle = '#e0473a'; x.beginPath(); x.ellipse(0, 2, 22, 16, 0, Math.PI, 0); x.closePath(); x.fill(); x.stroke();
  x.fillStyle = '#ffffff'; [[-10, -4], [2, -10], [11, -3]].forEach(([a, b]) => { x.beginPath(); x.arc(a, b, 3.4, 0, 7); x.fill(); }); };

/* ---- the models ---- */
function bnMats() {
  if (BN.mats) return BN.mats;
  BN.mats = { dot: new T.MeshBasicMaterial({ color: '#fff6dc', transparent: true, opacity: 0.7, depthWrite: false }), pad: new T.MeshBasicMaterial({ color: '#fff1b8', transparent: true, opacity: 0.75, depthWrite: false }),
    shade: new T.MeshBasicMaterial({ color: '#1e2a14', transparent: true, opacity: 0.28, depthWrite: false }) };
  return BN.mats;
}
function bnCapModel(seed) {
  const g = new T.Group(), L = []; let q;
  q = new T.CylinderGeometry(0.12, 0.16, 0.26, 8); q.translate(0, 0.13, 0); L.push(fac(q, (cx, cy, cz, i) => tone('#f4ead2', i, 0.2), seed));
  const stem = new T.Mesh(merged0(L), MAT); stem.castShadow = true; g.add(stem);
  const C = []; q = new T.SphereGeometry(0.44, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2); q.scale(1, 0.55, 1); C.push(fac(q, (cx, cy, cz, i) => tone('#e0473a', i, 0.25), seed + 1));
  for (let k = 0; k < 7; k++) { const a = k * 2.4 + seed, r = k ? 0.27 : 0, y = Math.sqrt(Math.max(0, 1 - (r / 0.44) ** 2)) * 0.44 * 0.55; q = new T.SphereGeometry(k ? 0.055 : 0.07, 6, 4); q.scale(1, 0.4, 1); q.translate(Math.cos(a) * r, y, Math.sin(a) * r); C.push(fac(q, (cx, cy, cz, i) => tone('#ffffff', i, 0.05), seed + 2 + k)); }
  const cap = new T.Group(); cap.position.y = 0.2; g.add(cap); const cm = new T.Mesh(merged0(C), MAT); cm.castShadow = true; cap.add(cm);
  return { g, cap };
}
/* glue a few geometries (all non-indexed) into one */
function merged0(L) { L = L.map((p) => (p.index ? p.toNonIndexed() : p)); if (L.length === 1) return L[0];
  const out = new T.BufferGeometry(); ['position', 'normal', 'color'].forEach((k) => { if (!L[0].attributes[k]) return; const n = L.reduce((s, p) => s + p.attributes[k].array.length, 0), a = new Float32Array(n); let o = 0; L.forEach((p) => { a.set(p.attributes[k].array, o); o += p.attributes[k].array.length; }); out.setAttribute(k, new T.BufferAttribute(a, L[0].attributes[k].itemSize)); }); return out; }
function bnPuffModel(seed) {
  const L = []; let q = new T.SphereGeometry(0.3, 12, 8); q.scale(1, 0.82, 1); q.translate(0, 0.24, 0); L.push(fac(q, (cx, cy, cz, i) => tone(hash(i, seed) > 0.85 ? '#d8c69c' : '#efe2c2', i, 0.2), seed));
  [[0.36, 0.1, 0.12], [-0.3, 0.14, 0.2], [0.05, 0.1, -0.36]].forEach(([x, r, z], k) => { q = new T.SphereGeometry(r, 8, 6); q.translate(x, r * 0.8, z); L.push(fac(q, (cx, cy, cz, i) => tone('#e8d9b4', i, 0.2), seed + 3 + k)); });
  const m = new T.Mesh(merged0(L), MAT); m.castShadow = true; return m;
}
function bnMossModel(seed) {
  const L = []; let q = new T.CylinderGeometry(0.55, 0.6, 0.05, 12); q.translate(0, 0.025, 0); L.push(fac(q, (cx, cy, cz, i) => tone('#5f8f3a', i, 0.4), seed));
  for (let k = 0; k < 8; k++) { const a = hash(k, seed) * 6.28, r = 0.12 + hash(k, seed + 1) * 0.36; q = ico(0.1 + hash(k, seed + 2) * 0.06, 0, seed + 3 + k); q.scale(1, 0.55, 1); q.translate(Math.cos(a) * r, 0.06, Math.sin(a) * r); L.push(fac(q, (cx, cy, cz, i) => tone(k % 3 ? '#6fa046' : '#88b85a', i, 0.3), seed + 3 + k)); }
  const m = new T.Mesh(merged0(L), MAT); m.receiveShadow = true; return m;
}
function bnTreeModel(H, A, seed, iy) {
  /* a broad meadow tree whose branch reaches out over a spring's arc; the thing hangs from the branch's end, where Pip flies */
  const tx = A.cx + H.t[0], tz = A.cz + H.t[1], hx = A.cx + H.dx, hz = A.cz + H.dz, base = hlY(tx, tz), by = Math.max(2.2, iy + 0.75 - base), g = new T.Group(), L = []; g.position.set(tx, base, tz); sc.add(g);
  let q = new T.CylinderGeometry(0.16, 0.26, by + 0.2, 8); q.translate(0, (by + 0.2) / 2, 0); L.push(fac(q, (cx, cy, cz, i) => tone(PAL.trunk, i, 0.3), seed));
  const bx = hx - tx, bz = hz - tz, bl = Math.hypot(bx, bz); q = new T.CylinderGeometry(0.06, 0.11, bl + 0.2, 6); q.rotateZ(Math.PI / 2); q.rotateY(-Math.atan2(bz, bx)); q.translate(bx / 2, by, bz / 2); L.push(fac(q, (cx, cy, cz, i) => tone(PAL.trunk, i, 0.3), seed + 1));
  [[0, 0.75, 0, 1.25], [bx * 0.55, 0.5, bz * 0.55, 1.05], [-0.6, 0.45, 0.4, 0.9], [0.5, 1.15, -0.3, 0.85], [bx * 0.9, 0.4, bz * 0.9, 0.7]].forEach(([x, y, z, r], k) => { q = ico(r, 1, seed + 2 + k); q.scale(1, 0.78, 1); q.translate(x, by + y, z); L.push(fac(q, (cx, cy, cz, i) => tone(k % 2 ? '#6aa64a' : '#7cb555', i, 0.4), seed + 2 + k)); });
  const m = new T.Mesh(merged0(L), MAT); m.castShadow = true; m.receiveShadow = true; g.add(m);
  /* the thing hanging: a honeycomb, or a bunch of apples */
  const it = new T.Group(); it.position.set(hx, iy, hz); sc.add(it); const I = [];
  q = new T.CylinderGeometry(0.015, 0.015, 0.6, 4); q.translate(0, 0.45, 0); I.push(fac(q, (cx, cy, cz, i) => tone('#5a4030', i, 0.1), seed + 9));
  if (H.k === 'comb') { q = new T.CylinderGeometry(0.26, 0.2, 0.46, 6); q.translate(0, -0.05, 0); I.push(fac(q, (cx, cy, cz, i) => tone(Math.floor((cy + 0.3) * 9) % 2 ? '#f2b53a' : '#e09a22', i, 0.2), seed + 10)); }
  else [[0, 0, 0], [0.16, 0.05, 0.08], [-0.12, 0.04, 0.12], [0.04, 0.1, -0.15]].forEach(([x, y, z], k) => { q = new T.SphereGeometry(0.13, 8, 6); q.translate(x, y, z); I.push(fac(q, (cx, cy, cz, i) => tone(k % 2 ? '#d8402e' : '#e85a3a', i, 0.2), seed + 11 + k)); });
  const im = new T.Mesh(merged0(I), MAT); im.castShadow = true; it.add(im);
  const gy = hlY(hx, hz), sh = new T.Mesh(new T.CircleGeometry(0.5, 18), bnMats().shade); sh.rotation.x = -Math.PI / 2; sh.position.set(hx, gy + 0.03, hz); sh.renderOrder = 1; sc.add(sh);
  return { g, it, sh, iy, gy };
}


/* ---- building a square's spots, the first time it is owned ---- */
const bnLv = (id) => (id ? MS.list.find((m) => m.id === id) || null : null);
function bnBuild(A) {
  const S = BN_SPOTS[A.id], I = bnS(), sd = AREAS.indexOf(A) * 997 + 7700; BN.built[A.id] = 1;
  S.caps.forEach((D, k) => bnAddCap(D, A, null, sd + k * 7, !!D.hide && !I.seen[D.id], false));
  S.moss.forEach((D, k) => { const L = bnLv(D.on), g = bnMossModel(sd + 40 + k * 7); g.position.set(A.cx + D.dx, L ? mesaTop(L) : 0, A.cz + D.dz); sc.add(g);
    const M = { id: D.id, D, A, x: A.cx + D.dx, z: A.cz + D.dz, L, g }; BN.moss.push(M); if (I.plant[D.id]) bnAddCap(D, A, L, sd + 60 + k * 7, false, false); });
  S.puffs.forEach((D, k) => { const g = bnPuffModel(sd + 80 + k * 7); g.position.set(A.cx + D.dx, 0, A.cz + D.dz); sc.add(g); BN.puffs.push({ id: D.id, x: A.cx + D.dx, z: A.cz + D.dz, L: null, g, sq: 1 }); });
  S.hangs.forEach((D, k) => { const hx = A.cx + D.dx, hz = A.cz + D.dz; let iy = 3.0, bd = 1e9; /* at the height of the arc that passes under the branch */
    BN.caps.forEach((c) => { if (!c.spring) return; for (let u = 0.05; u < 1; u += 0.025) { const P = bnArc(c, u), d = Math.hypot(P[0] - hx, P[2] - hz); if (d < bd) { bd = d; iy = P[1] + 0.35; } } });
    const M = bnTreeModel(D, A, sd + 100 + k * 13, iy); BN.hangs.push(Object.assign(M, { id: D.id, k: D.k, x: hx, z: hz, fall: 0 })); });
}
/* a spring flower: a broad yellow flower face up on a coiled green stem */
function bnSpringModel(seed) {
  const g = new T.Group(), S = []; let q;
  for (let k = 0; k < 3; k++) { q = new T.TorusGeometry(0.17, 0.035, 5, 14); q.rotateX(Math.PI / 2); q.translate(0, 0.05 + k * 0.08, 0); S.push(fac(q, (cx, cy, cz, i) => tone('#4f8f34', i, 0.2), seed + k)); }
  q = new T.CylinderGeometry(0.5, 0.42, 0.05, 10); q.translate(0, 0.0, 0); S.push(fac(q, (cx, cy, cz, i) => tone('#5f9a3c', i, 0.3), seed + 5));
  const st = new T.Mesh(merged0(S), MAT); st.castShadow = true; g.add(st);
  const C = []; for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2; q = new T.SphereGeometry(0.17, 7, 5); q.scale(1.3, 0.22, 0.6); q.translate(0.3, 0, 0); q.rotateY(a); C.push(fac(q, (cx, cy, cz, i) => tone(k % 2 ? '#ffd23a' : '#ffc21a', i, 0.15), seed + 10 + k)); }
  q = new T.CylinderGeometry(0.2, 0.22, 0.09, 12); C.push(fac(q, (cx, cy, cz, i) => tone(hash(i, seed) > 0.5 ? '#a0602a' : '#8a4e20', i, 0.2), seed + 21));
  const cap = new T.Group(); cap.position.y = 0.3; g.add(cap); const cm = new T.Mesh(merged0(C), MAT); cm.castShadow = true; cap.add(cm);
  return { g, cap };
}
/* a cap or spring: its model; a spring also its pad (where it lands Pip) and the dotted arc between */
function bnAddCap(D, A, L, seed, hidden, fresh) {
  const x = A.cx + D.dx, z = A.cz + D.dz; L = L || bnLv(D.on) || hlLvAt(x, z, 0);
  if (!D.to) { const M = bnCapModel(seed); M.g.position.set(x, L ? mesaTop(L) : 0, z); sc.add(M.g);
    const c = Object.assign(M, { id: D.id, x, z, L, y0: (L ? mesaTop(L) : 0) + BN_CAPY, spring: false, dots: [], pad: null, hidden, armed: !fresh, sq: 0, sqv: 0, pop: fresh ? 0.001 : 0 });
    if (hidden) M.g.visible = false; if (fresh) M.g.scale.setScalar(0.01); BN.caps.push(c); return c; }
  const M = bnSpringModel(seed); M.g.position.set(x, L ? mesaTop(L) : 0, z); sc.add(M.g);
  const TL = bnLv(D.to[2]) || hlLvAt(A.cx + D.to[0], A.cz + D.to[1], 0), to = { x: A.cx + D.to[0], z: A.cz + D.to[1], L: TL }, y0 = (L ? mesaTop(L) : 0) + BN_CAPY, y1 = bnTop(TL), hy = (D.hy || 1.0) + Math.max(0, y1 - y0) * 0.6;
  const pad = new T.Group(); pad.position.set(to.x, y1 + 0.03, to.z); sc.add(pad); { const r = new T.Mesh(new T.RingGeometry(0.34, 0.44, 28), bnMats().pad); r.rotation.x = -Math.PI / 2; r.renderOrder = 1; pad.add(r); }
  for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2, q = ico(0.07, 0, seed + 30 + k); q.translate(Math.cos(a) * 0.46, 0.04, Math.sin(a) * 0.46); const f = new T.Mesh(fac(q, (cx, cy, cz, i) => tone(k % 2 ? '#fff4c0' : '#ffffff', i, 0.1), seed + 30 + k), MAT); pad.add(f); }
  const dots = []; for (let k = 0; k < BN_DOTS; k++) { const d = new T.Mesh(new T.SphereGeometry(0.07, 6, 4), bnMats().dot); sc.add(d); dots.push(d); }
  const c = Object.assign(M, { id: D.id, x, z, L, y0, to, hy, pad, dots, spring: true, hidden, armed: !fresh, sq: 0, sqv: 0, pop: fresh ? 0.001 : 0 });
  if (hidden) { M.g.visible = pad.visible = false; dots.forEach((d) => { d.visible = false; }); } if (fresh) M.g.scale.setScalar(0.01); BN.caps.push(c); return c;
}
const bnArc = (c, u) => [c.x + (c.to.x - c.x) * u, c.y0 + (bnTop(c.to.L) - c.y0) * u + Math.sin(u * Math.PI) * c.hy, c.z + (c.to.z - c.z) * u];

/* ---- the level a point is on, for hops down ---- */
/* the level a point is on: the highest bank (or table) it is well inside, null for the ground */
function bnLevel(x, z) { let L = null; for (let k = 0; k < 4; k++) { const n = MS.list.find((m) => m.par === L && !m.locked && mesaIn(m, x, z, -0.35)); if (!n) break; L = n; } return L; }
const bnTop = (L) => (L ? mesaTop(L) : 0);
function bnOk(x, z, L) {
  if (MS.list.some((m) => m.par === L && mesaIn(m, x, z, 0.3))) return false; /* not into the side of a bank */
  if (walkSdf(x, z) > -0.3 || hlRampAt(x, z, 0.3)) return false; /* not into the sea, not onto a ramp (hill.js) */
  return !nodes.some((n) => !n.dead && n.st !== 'gone' && (n.mesa || null) === L && (n.box ? Math.abs(x - n.x) < n.box[0] + 0.2 && Math.abs(z - n.z) < n.box[1] + 0.2 : Math.hypot(x - n.x, z - n.z) < (NODE_R[n.kind] || 0.45) + 0.1));
}
/* from (x, z) at height y0 toward (tx, tz): the farthest good landing, scanning back from as far as the bounce goes */

/* ---- flying: off a cap along its arc, or a hop down off a bank's edge ---- */
function bnLaunch(a, b, L, hy, d, after) {
  BN.fly = { a, b, L, hy, d, t: 0 }; BN.after = after; MS.on = null; MS.cool = 1; work = null; pip.position.y = a[1];
}
/* off the edge of a bank, toward where Pip is heading: a hop down, always (mesa.js calls this) */
function bnDrop(on) {
  if (BN.fly || BN.load) return true; const pp = pip.position, dx = target.x - pp.x, dz = target.z - pp.z, l = Math.hypot(dx, dz) || 1, ux = dx / l, uz = dz / l;
  const ex = on.sdf ? hlExit(on, pp.x, pp.z, ux, uz) : Math.min(ux ? ((ux > 0 ? on.x + on.w / 2 - pp.x : pp.x - on.x + on.w / 2) / Math.abs(ux)) : 99, uz ? ((uz > 0 ? on.z + on.d / 2 - pp.z : pp.z - on.z + on.d / 2) / Math.abs(uz)) : 99);
  for (const add of [0.75, 1.1, 1.5]) { const px = pp.x + ux * (ex + add), pz = pp.z + uz * (ex + add), L = bnLevel(px, pz); if (bnTop(L) >= mesaTop(on) - 0.3 || !bnOk(px, pz, L)) continue;
    const far = Math.hypot(target.x - pp.x, target.z - pp.z) > ex + add + 0.3;
    bnLaunch([pp.x, mesaTop(on), pp.z], [px, bnTop(L), pz], L, 0.5, 0.5, far ? [target.x, target.z] : null); Snd.play('jump', { gain: 0.25, f: 480 }); return true; }
  return false;
}
/* a red cap's hop: from (x, z) toward (tx, tz), the farthest good landing up to BN_HOP.far, at most BN_HOP.rise higher */
function bnLand(x, z, y0, tx, tz) {
  const dx = tx - x, dz = tz - z, l = Math.hypot(dx, dz); if (l < 0.05) return null; const ux = dx / l, uz = dz / l, far = Math.min(BN_HOP.far, Math.max(0.9, l));
  for (let d = far; d >= 0.9 - 1e-6; d -= 0.1) { const px = x + ux * d, pz = z + uz * d, L = bnLevel(px, pz); if (bnTop(L) - y0 > BN_HOP.rise + 1e-3) continue; if (bnOk(px, pz, L)) return { x: px, z: pz, L }; }
  return null;
}
function bnFlyStep(dt) {
  const F = BN.fly, pp = pip.position, I = bnS(); F.t = Math.min(1, F.t + dt / F.d); const u = F.t;
  pp.set(F.a[0] + (F.b[0] - F.a[0]) * u, F.a[1] + (F.b[1] - F.a[1]) * u + Math.sin(u * Math.PI) * F.hy, F.a[2] + (F.b[2] - F.a[2]) * u); target.set(pp.x, 0, pp.z);
  if (Math.hypot(F.b[0] - F.a[0], F.b[2] - F.a[2]) > 0.05) pip.rotation.y = Math.atan2(F.b[0] - F.a[0], F.b[2] - F.a[2]); pb.position.y = 0; MS.cool = 1;
  if (!reduced) limbs.forEach((l) => { l.g.rotation.x = l.arm ? -2.5 + Math.sin(u * Math.PI) * 0.4 : (u < 0.5 ? -0.6 : 0.35) * l.s; });
  /* through a hanging thing: down it comes */
  BN.hangs.forEach((H) => { if (H.it.visible && !H.fall && Math.abs(pp.y + 0.5 - H.iy) < 0.9 && Math.hypot(H.x - pp.x, H.z - pp.z) < 0.7) { H.fall = 0.001; I.hang[H.id] = bnDay(); Snd.play('swish', { gain: 0.45 }); } });
  if (u >= 1) { BN.fly = null; MS.on = F.L; MS.cool = 0.3; pp.y = bnTop(F.L); BN.cool = 0.4; BN.land = 0.001; BN.caps.forEach((q) => { if (Math.hypot(q.x - pp.x, q.z - pp.z) < 0.7) q.armed = false; }); Snd.play('thud', { gain: 0.35, f: 170 }); smokePuff(pp.x, pp.y + 0.1, pp.z, '#e8f0d0');
    if (BN.after) { target.set(BN.after[0], 0, BN.after[1]); BN.after = null; } }
}

/* ---- a tap somewhere Pip can't walk straight to: up a ramp, or by a cap or a spring ----
   BN.goal is the tap; BN.wp the stops on the way. The way is worked out again each time Pip's level changes. */
function bnRoute() { BN.goal = [target.x, target.z]; BN.rk = null; BN.wp = []; bnWay(); }
function bnSetT(p) { target.set(p[0], 0, p[1]); BN.lastT = [target.x, target.z]; }
function bnWay() {
  const G = BN.goal; if (!G) return; const pp = pip.position, CL = MS.on, key = CL ? CL.id : '-';
  if (key === BN.rk) { if (BN.wp.length && Math.hypot(pp.x - BN.wp[0][0], pp.z - BN.wp[0][1]) < 0.35) { BN.wp.shift(); bnSetT(BN.wp[0] || G); } return; }
  BN.rk = key; BN.wp = []; BN.after = null;
  const TL = bnLevel(G[0], G[1]), chain = []; let N = TL; while (N && N !== CL) { chain.unshift(N); N = N.par || null; }
  /* on a ramp: off it first, at the end Pip is nearer to */
  const r = hlRampAt(pp.x, pp.z), R = r && (CL === r.R.hi || CL === r.R.lo) ? r.R : null, topOut = R ? [R.b[0] + R.ux * 0.7, R.b[1] + R.uz * 0.7] : null, footOut = R ? [R.a[0] - R.ux * 0.4, R.a[1] - R.uz * 0.4] : null;
  let out = R ? [CL === R.hi ? topOut : footOut] : [];
  if (N === CL && chain.length) {
    const up = chain[0]; let best = hlWayUp(CL, up, G);
    if (best && R && R.lo === CL && R.hi === up) { best.wp = [topOut]; out = []; } /* already on the way up this one */
    BN.caps.forEach((c) => { if (!c.g.visible || c.pop || c.L !== CL) return; let land;
      if (c.spring) { if (!chain.includes(c.to.L)) return; land = [c.to.x, c.to.z]; } else { const h = bnLand(c.x, c.z, bnTop(CL), G[0], G[1]); if (!h || !chain.includes(h.L)) return; land = [h.x, h.z]; }
      const cost = Math.hypot(c.x - pp.x, c.z - pp.z) + Math.hypot(land[0] - G[0], land[1] - G[1]) + 0.5; if (!best || cost < best.c) best = { c: cost, wp: [[c.x, c.z]], cap: c }; });
    if (best) { BN.wp = out.concat(best.wp); if (best.cap) BN.after = G; } else BN.wp = out;
  } else BN.wp = out; /* the goal is on this level or below: straight there (off an edge is a hop down) */
  bnSetT(BN.wp[0] || G);
}

function bnHint(t) {
  if (!BN.hint) { BN.hint = isleSprite(null, 0.85); BN.hint.visible = false; sc.add(BN.hint); }
  BN.hint.material.map = isleBubble(t); BN.hint.material.needsUpdate = true; BN.hint.visible = true; BN.hint.t = 2.2; Snd.play('blip', { gain: 0.2, f: 340 });
}
function bnGive(t, n, x, y, z) { state.isle.store[t] = (state.isle.store[t] || 0) + n; invDirty = true;
  const sp = new T.Sprite(new T.SpriteMaterial({ map: hamGiftTex(t, n), transparent: true, depthWrite: false })); sp.scale.set(1.5, 0.75, 1); sp.position.set(x, y + 1.2, z); sc.add(sp); FD.floats.push({ sp, t: 0, y }); }


/* a square's spots are built once its banks stand (they come up in the area's fill job) */
const bnReady = (id) => hlOn() && !!HIL.pieces[id]; /* once Meadow Hill stands on the square (hill.js) */
/* ---- every frame ---- */
function bnStep(dt) {
  if (!state.isle) return; const I = bnS(), pp = pip.position;
  for (const id in BN_SPOTS) if (!BN.built[id] && HAS[id] && bnReady(id)) { const A = AREAS.find((a) => a.id === id); if (A) bnBuild(A); }
  if (!BN.caps.length) return;
  const day = bnDay(); if (day !== BN.day) { BN.day = day; BN.hangs.forEach((H) => { const on = I.hang[H.id] !== day; H.it.visible = H.sh.visible = on; H.it.position.y = H.iy; H.it.rotation.z = 0; H.fall = 0; }); }
  /* the spore on Pip's hat */
  if (!BN.spore) { BN.spore = bnPuffModel(9100); BN.spore.scale.setScalar(0.8); BN.spore.position.set(0, 1.92, -0.05); pb.add(BN.spore); }
  BN.spore.visible = !!I.spore; if (I.spore && !reduced) BN.spore.rotation.y = time * 0.8;
  /* caps: popping up, squashing back, the dots along their arcs; hidden ones seen once the grass round them is cut */
  BN.seeT -= dt; if (BN.seeT <= 0) { BN.seeT = 0.4; BN.caps.forEach((c) => { if (!c.hidden) return; if (mons().windmill || !nodes.some((n) => n.kind === 'tall' && !n.dead && Math.hypot(n.x - c.x, n.z - c.z) < 0.6)) {
    c.hidden = false; c.g.visible = true; if (c.pad) c.pad.visible = true; c.pop = 0.001; c.g.scale.setScalar(0.01); I.seen[c.id] = 1; save(); Snd.play('sparkle', { gain: 0.35 }); } }); }
  const near = Math.hypot(pp.x - 0, pp.z + 16) < 30 && !inCave;
  BN.caps.forEach((c) => { if (c.pop) { c.pop = Math.min(1, c.pop + dt * 2.2); const s = c.pop < 0.7 ? c.pop / 0.7 * 1.2 : 1.2 - (c.pop - 0.7) / 0.3 * 0.2; c.g.scale.setScalar(s); if (c.pop >= 1) { c.pop = 0; c.g.scale.setScalar(1); } }
    c.sqv += (-c.sq * 110 - c.sqv * 8) * dt; c.sq += c.sqv * dt; c.cap.scale.set(1 + c.sq * 0.5, Math.max(0.3, 1 - c.sq), 1 + c.sq * 0.5);
    const close = near && c.g.visible && !c.pop && c.L === MS.on && Math.hypot(pp.x - c.x, pp.z - c.z) < 2.2; c.see = clamp((c.see || 0) + (close ? dt * 3 : -dt * 3), 0, 1); /* the arc shows only when Pip comes close (Leon: always on took too much attention) */
    const show = c.see > 0.01; if (c.pad) { c.pad.visible = show; c.pad.scale.setScalar(0.4 + c.see * 0.6); } /* the landing ring comes with the arc (Leon: on its own it drew the eye too much) */
    c.dots.forEach((d, k) => { d.visible = show; if (!show) return; const u = ((k + (reduced ? 0.5 : (time * 1.1) % 1)) / BN_DOTS) * 0.92 + 0.04, P = bnArc(c, u); d.position.set(P[0], P[1] + 0.15, P[2]); d.scale.setScalar((0.7 + Math.sin(u * Math.PI) * 0.5) * c.see); });
    if (!c.armed && Math.hypot(pp.x - c.x, pp.z - c.z) > 0.7) c.armed = true; });
  /* hanging things falling */
  BN.hangs.forEach((H) => { if (H.fall > 0) { H.fall += dt; const u = Math.min(1, H.fall / 0.5); H.it.position.y = H.iy - (H.iy - H.gy - 0.1) * u * u; H.it.rotation.z = u * 1.2;
    if (u >= 1) { H.fall = 0; H.it.visible = H.sh.visible = false; bnGive(H.k === 'comb' ? 'honey' : 'berry', H.k === 'comb' ? 2 : 3, H.x, H.gy + 0.4, H.z); burst(H.x, H.gy + 0.5, H.z, 10); Snd.play('sparkle', { gain: 0.45 }); xpGain(3); save(); } } });
  if (BN.hint && BN.hint.visible) { BN.hint.t -= dt; BN.hint.position.set(pp.x, pp.y + 2.6, pp.z); BN.hint.material.opacity = Math.min(1, BN.hint.t * 2); if (BN.hint.t <= 0) BN.hint.visible = false; }
  /* landing: Pip squashes and springs back up */
  if (BN.land) { BN.land += dt; const k = Math.sin(Math.min(1, BN.land / 0.28) * Math.PI); pb.scale.set(1 + k * 0.18, 1 - k * 0.22, 1 + k * 0.18); if (BN.land >= 0.28) { BN.land = 0; pb.scale.set(1, 1, 1); } }
  if (inCave) return;
  if (BN.fly) { bnFlyStep(dt); return; }
  /* stepping on: the cap squashes under Pip for a blink, then throws him */
  if (BN.load) { const L = BN.load, c = L.c; L.t += dt; const k = Math.min(1, L.t / L.d); if (!L.hop) { pp.x += (c.x - pp.x) * Math.min(1, dt * 14); pp.z += (c.z - pp.z) * Math.min(1, dt * 14); } target.set(pp.x, 0, pp.z);
    c.sq = 0.45 * k; c.sqv = 0; pb.position.y += BN_CAPY - 0.22 * k; pb.scale.set(1 + k * 0.15, 1 - k * 0.2, 1 + k * 0.15);
    if (L.t >= L.d) { BN.load = null; pb.scale.set(1, 1, 1); c.sqv = 9; c.armed = false;
      if (L.hop) { const H = L.hop, y1 = bnTop(H.L), l = Math.hypot(H.x - pp.x, H.z - pp.z); bnLaunch([pp.x, c.y0, pp.z], [H.x, y1, H.z], H.L, Math.max(0.75, y1 - c.y0 + 0.65), 0.4 + l * 0.08, L.after); Snd.play('jump', { gain: 0.35, f: 620 }); }
      else { const y1 = bnTop(c.to.L), l = Math.hypot(c.to.x - c.x, c.to.z - c.z); bnLaunch([c.x, c.y0, c.z], [c.to.x, y1, c.to.z], c.to.L, c.hy, 0.5 + l * 0.06 + c.hy * 0.05, L.after); Snd.play('jump', { gain: 0.4, f: 520 }); Snd.play('whoosh', { gain: 0.3 }); } }
    return; }
  BN.cool = Math.max(0, BN.cool - dt); BN.hintT -= dt;
  if (MS.climb || enSleep || rising) return;
  /* a new tap: on a bank above, go by a cap */
  if (state.ctrl === 'tap' && (Math.abs(target.x - BN.lastT[0]) > 0.01 || Math.abs(target.z - BN.lastT[1]) > 0.01)) { BN.after = null; bnRoute(); }
  else if (state.ctrl === 'tap') bnWay(); else BN.goal = null;
  BN.lastT = [target.x, target.z];
  const going = Math.hypot(target.x - pp.x, target.z - pp.z) > 0.12, lvl = MS.on;
  /* puffballs: a puff of spores onto Pip's hat */
  BN.puffs.forEach((P) => { const ready = I.puff[P.id] !== day; P.sq += ((ready ? 1 : 0.3) - P.sq) * Math.min(1, dt * 6); P.g.scale.set(1 + (1 - P.sq) * 0.4, P.sq, 1 + (1 - P.sq) * 0.4);
    if (ready && lvl === P.L && !I.spore && Math.hypot(pp.x - P.x, pp.z - P.z) < 0.55) { I.spore = 1; I.puff[P.id] = day; P.sq = 0.2; for (let k = 0; k < 4; k++) smokePuff(P.x + (Math.random() - 0.5) * 0.4, 0.4 + k * 0.15, P.z + (Math.random() - 0.5) * 0.4, '#efe2c2'); Snd.play('pop', { gain: 0.45, f: 300 }); save(); } });
  /* moss: a spore planted there grows a cap for good (it throws once Pip has stepped off it and on again) */
  BN.moss.forEach((M) => { if (I.plant[M.id] || lvl !== M.L || Math.hypot(pp.x - M.x, pp.z - M.z) > 0.5) return;
    if (I.spore) { I.spore = 0; I.plant[M.id] = 1; bnAddCap(M.D, M.A, M.L, 9200 + BN.caps.length * 7, false, true); burst(M.x, bnTop(M.L) + 0.6, M.z, 10); Snd.play('powerup', { gain: 0.45 }); xpGain(5); save(); }
    else if (!going && BN.hintT <= 0) { BN.hintT = 3.5; bnHint('spore'); } });
  /* a cap under Pip's feet */
  if (BN.cool) return;
  const c = BN.caps.find((q) => q.armed && q.g.visible && !q.pop && q.L === lvl && Math.hypot(q.x - pp.x, q.z - pp.z) < 0.45);
  if (!c) return;
  if (c.spring) { BN.load = { c, t: 0, d: 0.13, after: BN.after && Math.hypot(BN.after[0] - c.to.x, BN.after[1] - c.to.z) > 0.6 ? BN.after : null }; return; }
  /* a red cap: walked over, a hop the way Pip is going; stood on, nothing */
  pb.position.y += BN_CAPY; const G = BN.after || [target.x, target.z]; if (!going && !BN.after) return; const tl = Math.hypot(G[0] - pp.x, G[1] - pp.z); if (tl < 0.45) return;
  let ax = G[0], az = G[1]; if (state.ctrl !== 'tap') { ax = pp.x + (G[0] - pp.x) / tl * 6; az = pp.z + (G[1] - pp.z) / tl * 6; } /* the stick: as far as the hop goes */
  const to = bnLand(pp.x, pp.z, bnTop(c.L), ax, az); if (!to) return;
  BN.load = { c, t: 0, d: 0.07, hop: to, after: state.ctrl === 'tap' && Math.hypot(G[0] - to.x, G[1] - to.z) > 0.6 ? G : null };
}
ISLE_STEPS.push(bnStep);
const bnTest = () => ({ caps: BN.caps.map((c) => c.id + (c.hidden ? '?' : '') + (c.L ? '@' + c.L.id : '')), on: MS.on ? MS.on.id : null, fly: !!BN.fly, load: !!BN.load, spore: bnS().spore, plant: Object.assign({}, bnS().plant), hang: Object.assign({}, bnS().hang),
  hangVis: BN.hangs.map((H) => H.it.visible), y: +pip.position.y.toFixed(2), pos: [+pip.position.x.toFixed(2), +pip.position.z.toFixed(2)], honey: state.isle.store.honey || 0, berry: state.isle.store.berry || 0 });
