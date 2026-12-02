/* ---------- bouncing in the Meadow (Leon, 2026-12-02: "integrate the mechanic into an island we have", first slice) ----------
   The Meadow gets height: grassy banks (rules.js: mesas with bank: 1, drawn by mesa.js, no ladder) and red caps to bounce on.
     a red cap     walk over it and Pip hops along, up one bank if there is one in front of him. Stop on it and a ring of
                   dots round it fills; then he bounces high in place, and a tap sends him off in a big bounce, up to a
                   higher bank. A bounce only starts if it can land: no landing, no bounce. Down is always free: walk off
                   a bank's edge and Pip hops down.
     hanging things a honeycomb or apples hang from a tree branch over a cap, with a dark spot of shadow on the grass. Bounce
                   high under it and it falls: honey or berries, back the next day.
     puffballs     walk into one and a puff of spores sits on Pip's hat (one at a time). Walk onto a patch of moss with it
                   and a new cap pops up there for good: the way up to the next bank.
     hidden caps   one cap stands in the tall grass, seen once the grass round it is cut.
   No reading, nothing to fail. state.isle.bnc = { spore: 0|1, plant: { moss id: 1 }, puff: { id: day }, hang: { id: day }, seen: { cap id: 1 } } */
const BN = { built: {}, caps: [], puffs: [], moss: [], hangs: [], fly: null, still: 0, charged: null, bt: 0, shook: 0, want: null, after: null, cool: 0, hint: null, hintT: 0, spore: null, mats: null, lastT: [0, 0], seeT: 0, day: -1 };
const bnS = () => state.isle.bnc || (state.isle.bnc = { spore: 0, plant: {}, puff: {}, hang: {}, seen: {} });
const bnDay = () => Math.floor(state.clock / DAY);
/* per square: caps (on: the bank it stands on, hide: in the tall grass), moss patches, puffballs, hanging things (t: the tree trunk) */
const BN_SPOTS = {
  m0: { caps: [{ id: 'c0', dx: -1.8, dz: -1.7 }, { id: 'c1', dx: 3.0, dz: -0.8 }], moss: [{ id: 's0', dx: -1.5, dz: -3.2, on: 'm0a' }], puffs: [{ id: 'p0', dx: 1.2, dz: -3.4 }],
    hangs: [{ id: 'h0', dx: 3.0, dz: -0.8, k: 'comb', t: [4.3, -1.5] }] },
  m1: { caps: [{ id: 'c2', dx: 2.7, dz: -0.675, hide: 1 }], moss: [{ id: 's1', dx: -0.4, dz: 0.8 }], puffs: [{ id: 'p1', dx: -4.4, dz: -2.6 }, { id: 'p2', dx: 0.6, dz: -3.6 }],
    hangs: [{ id: 'h1', dx: 2.7, dz: -0.675, k: 'apple', t: [4.5, -1.3] }] }
};
const BN_HOP = { rise: 1.25, far: 2.0 }, BN_BIG = { rise: 2.4, far: 3.0 }, BN_CAPY = 0.36;
ISLE_KEEPS.push((a, x, z) => { const S = BN_SPOTS[a.id]; if (!S) return false; const near = (L, r) => L.some((p) => Math.hypot(x - a.cx - p.dx, z - a.cz - p.dz) < r);
  return near(S.caps, 1.0) || near(S.moss, 0.9) || near(S.puffs, 0.8) || S.hangs.some((h) => Math.hypot(x - a.cx - h.t[0], z - a.cz - h.t[1]) < 1.4); });

/* ---- pictures ---- */
ISLE_ICON.spore = (x) => { x.fillStyle = '#efe2c2'; x.beginPath(); x.arc(0, 4, 18, 0, 7); x.fill(); x.stroke(); x.fillStyle = '#c9b48a'; [[-7, 0], [5, -4], [2, 10], [-4, 12]].forEach(([a, b]) => { x.beginPath(); x.arc(a, b, 2.6, 0, 7); x.fill(); });
  x.fillStyle = '#fff8e6'; [[-14, -18, 5], [0, -24, 6], [14, -17, 4.5]].forEach(([a, b, r]) => { x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); x.lineWidth = 2; x.stroke(); }); };
ISLE_ICON.redcap = (x) => { x.fillStyle = '#f6ecd6'; x.beginPath(); x.roundRect(-7, 0, 14, 18, 5); x.fill(); x.stroke(); x.fillStyle = '#e0473a'; x.beginPath(); x.ellipse(0, 2, 22, 16, 0, Math.PI, 0); x.closePath(); x.fill(); x.stroke();
  x.fillStyle = '#ffffff'; [[-10, -4], [2, -10], [11, -3]].forEach(([a, b]) => { x.beginPath(); x.arc(a, b, 3.4, 0, 7); x.fill(); }); };

/* ---- the models ---- */
function bnMats() {
  if (BN.mats) return BN.mats;
  BN.mats = { dot: new T.MeshBasicMaterial({ color: '#fff6dc', transparent: true, opacity: 0.55, depthWrite: false }), dotOn: new T.MeshBasicMaterial({ color: '#ffd23a' }),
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
  const dots = []; for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2, d = new T.Mesh(new T.CircleGeometry(0.06, 8), bnMats().dot); d.rotation.x = -Math.PI / 2; d.position.set(Math.cos(a) * 0.66, 0.04, Math.sin(a) * 0.66); g.add(d); dots.push(d); }
  return { g, cap, dots };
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
function bnTreeModel(H, A, seed) {
  /* a broad meadow tree whose branch reaches out over the cap; the thing hangs from the branch's end */
  const g = new T.Group(), tx = A.cx + H.t[0], tz = A.cz + H.t[1], hx = A.cx + H.dx, hz = A.cz + H.dz, L = []; g.position.set(tx, 0, tz); sc.add(g);
  let q = new T.CylinderGeometry(0.16, 0.26, 3.9, 8); q.translate(0, 1.95, 0); L.push(fac(q, (cx, cy, cz, i) => tone(PAL.trunk, i, 0.3), seed));
  const bx = hx - tx, bz = hz - tz, bl = Math.hypot(bx, bz); q = new T.CylinderGeometry(0.06, 0.11, bl + 0.2, 6); q.rotateZ(Math.PI / 2); q.rotateY(-Math.atan2(bz, bx)); q.translate(bx / 2, 3.75, bz / 2); L.push(fac(q, (cx, cy, cz, i) => tone(PAL.trunk, i, 0.3), seed + 1));
  [[0, 4.5, 0, 1.25], [bx * 0.55, 4.25, bz * 0.55, 1.05], [-0.6, 4.2, 0.4, 0.9], [0.5, 4.9, -0.3, 0.85], [bx * 0.9, 4.15, bz * 0.9, 0.7]].forEach(([x, y, z, r], k) => { q = ico(r, 1, seed + 2 + k); q.scale(1, 0.78, 1); q.translate(x, y, z); L.push(fac(q, (cx, cy, cz, i) => tone(k % 2 ? '#6aa64a' : '#7cb555', i, 0.4), seed + 2 + k)); });
  const m = new T.Mesh(merged0(L), MAT); m.castShadow = true; m.receiveShadow = true; g.add(m);
  /* the thing hanging: a honeycomb, or a bunch of apples */
  const it = new T.Group(); it.position.set(hx, 3.0, hz); sc.add(it); const I = [];
  q = new T.CylinderGeometry(0.015, 0.015, 0.6, 4); q.translate(0, 0.45, 0); I.push(fac(q, (cx, cy, cz, i) => tone('#5a4030', i, 0.1), seed + 9));
  if (H.k === 'comb') { q = new T.CylinderGeometry(0.26, 0.2, 0.46, 6); q.translate(0, -0.05, 0); I.push(fac(q, (cx, cy, cz, i) => tone(Math.floor((cy + 0.3) * 9) % 2 ? '#f2b53a' : '#e09a22', i, 0.2), seed + 10)); }
  else [[0, 0, 0], [0.16, 0.05, 0.08], [-0.12, 0.04, 0.12], [0.04, 0.1, -0.15]].forEach(([x, y, z], k) => { q = new T.SphereGeometry(0.13, 8, 6); q.translate(x, y, z); I.push(fac(q, (cx, cy, cz, i) => tone(k % 2 ? '#d8402e' : '#e85a3a', i, 0.2), seed + 11 + k)); });
  const im = new T.Mesh(merged0(I), MAT); im.castShadow = true; it.add(im);
  const sh = new T.Mesh(new T.CircleGeometry(0.5, 18), bnMats().shade); sh.rotation.x = -Math.PI / 2; sh.position.set(hx, 0.03, hz); sh.renderOrder = 1; sc.add(sh);
  return { g, it, sh };
}

/* ---- building a square's spots, the first time it is owned ---- */
function bnBuild(A) {
  const S = BN_SPOTS[A.id], I = bnS(), sd = AREAS.indexOf(A) * 997 + 7700; BN.built[A.id] = 1;
  const lv = (id) => (id ? MS.list.find((m) => m.id === id) || null : null);
  S.caps.forEach((D, k) => bnAddCap(D.id, A.cx + D.dx, A.cz + D.dz, lv(D.on), sd + k * 7, !!D.hide && !I.seen[D.id], false));
  S.moss.forEach((D, k) => { const L = lv(D.on), g = bnMossModel(sd + 40 + k * 7); g.position.set(A.cx + D.dx, L ? mesaTop(L) : 0, A.cz + D.dz); sc.add(g);
    const M = { id: D.id, x: A.cx + D.dx, z: A.cz + D.dz, L, g }; BN.moss.push(M); if (I.plant[D.id]) bnAddCap(D.id, M.x, M.z, L, sd + 60 + k * 7, false, false); });
  S.puffs.forEach((D, k) => { const g = bnPuffModel(sd + 80 + k * 7); g.position.set(A.cx + D.dx, 0, A.cz + D.dz); sc.add(g); BN.puffs.push({ id: D.id, x: A.cx + D.dx, z: A.cz + D.dz, L: null, g, sq: 1 }); });
  S.hangs.forEach((D, k) => { const M = bnTreeModel(D, A, sd + 100 + k * 13); BN.hangs.push(Object.assign(M, { id: D.id, k: D.k, x: A.cx + D.dx, z: A.cz + D.dz, fall: 0 })); });
}
function bnAddCap(id, x, z, L, seed, hidden, fresh) {
  const M = bnCapModel(seed); M.g.position.set(x, L ? mesaTop(L) : 0, z); sc.add(M.g);
  const c = Object.assign(M, { id, x, z, L, hidden, sq: 0, sqv: 0, pop: fresh ? 0.001 : 0 }); if (hidden) M.g.visible = false; if (fresh) M.g.scale.setScalar(0.01); BN.caps.push(c); return c;
}

/* ---- where a bounce can land ---- */
/* the level a point is on: the highest bank (or table) it is well inside, null for the ground */
function bnLevel(x, z) { let L = null; for (let k = 0; k < 4; k++) { const n = MS.list.find((m) => m.par === L && !m.locked && mesaIn(m, x, z, -0.35)); if (!n) break; L = n; } return L; }
const bnTop = (L) => (L ? mesaTop(L) : 0);
function bnOk(x, z, L) {
  if (MS.list.some((m) => m.par === L && mesaIn(m, x, z, 0.3))) return false; /* not into the side of a bank */
  if (!L && (walkSdf(x, z) > -0.3)) return false;
  return !nodes.some((n) => !n.dead && n.st !== 'gone' && (n.mesa || null) === L && (n.box ? Math.abs(x - n.x) < n.box[0] + 0.2 && Math.abs(z - n.z) < n.box[1] + 0.2 : Math.hypot(x - n.x, z - n.z) < (NODE_R[n.kind] || 0.45) + 0.1));
}
/* from (x, z) at height y0 toward (tx, tz): the farthest good landing, scanning back from as far as the bounce goes */
function bnLand(x, z, y0, tx, tz, P) {
  const dx = tx - x, dz = tz - z, l = Math.hypot(dx, dz); if (l < 0.05) return null; const ux = dx / l, uz = dz / l, far = Math.min(P.far, Math.max(0.9, l));
  for (let d = far; d >= 0.9 - 1e-6; d -= 0.1) { const px = x + ux * d, pz = z + uz * d, L = bnLevel(px, pz); if (bnTop(L) - y0 > P.rise + 1e-3) continue; if (bnOk(px, pz, L)) return { x: px, z: pz, L }; }
  return null;
}
function bnLaunch(from, to, y0, big, after) {
  const pp = pip.position, y1 = bnTop(to.L), rise = y1 - y0, l = Math.hypot(to.x - from[0], to.z - from[1]);
  BN.fly = { a: [from[0], y0, from[1]], b: [to.x, y1, to.z], L: to.L, t: 0, d: (big ? 0.62 : 0.42) + l * 0.07, hy: big ? Math.max(1.5, rise + 1.1) : Math.max(0.7, rise + 0.55), big };
  BN.after = after; BN.charged = null; BN.still = 0; MS.on = null; MS.cool = 1; work = null; pp.y = y0;
  Snd.play(big ? 'whoosh' : 'jump', { gain: big ? 0.5 : 0.35, f: big ? undefined : 520 });
}
/* off the edge of a bank, toward where Pip is heading: a hop down, always (mesa.js calls this) */
function bnDrop(on) {
  if (BN.fly) return true; const pp = pip.position, dx = target.x - pp.x, dz = target.z - pp.z, l = Math.hypot(dx, dz) || 1, ux = dx / l, uz = dz / l;
  const ex = Math.min(ux ? ((ux > 0 ? on.x + on.w / 2 - pp.x : pp.x - on.x + on.w / 2) / Math.abs(ux)) : 99, uz ? ((uz > 0 ? on.z + on.d / 2 - pp.z : pp.z - on.z + on.d / 2) / Math.abs(uz)) : 99);
  for (const add of [0.75, 1.1, 1.5]) { const px = pp.x + ux * (ex + add), pz = pp.z + uz * (ex + add), L = bnLevel(px, pz); if (bnTop(L) >= mesaTop(on) - 0.3 || !bnOk(px, pz, L)) continue;
    const far = Math.hypot(target.x - pp.x, target.z - pp.z) > ex + add + 0.3;
    bnLaunch([pp.x, pp.z], { x: px, z: pz, L }, mesaTop(on), false, far ? [target.x, target.z] : null); BN.fly.hy = 0.5; BN.fly.d = 0.5; return true; }
  return false;
}
function bnFlyStep(dt) {
  const F = BN.fly, pp = pip.position; F.t = Math.min(1, F.t + dt / F.d); const u = F.t;
  pp.set(F.a[0] + (F.b[0] - F.a[0]) * u, F.a[1] + (F.b[1] - F.a[1]) * u + Math.sin(u * Math.PI) * F.hy, F.a[2] + (F.b[2] - F.a[2]) * u); target.set(pp.x, 0, pp.z);
  if (Math.hypot(F.b[0] - F.a[0], F.b[2] - F.a[2]) > 0.05) pip.rotation.y = Math.atan2(F.b[0] - F.a[0], F.b[2] - F.a[2]); pb.position.y = 0; MS.cool = 1;
  if (!reduced) limbs.forEach((l) => { l.g.rotation.x = l.arm ? -2.4 + Math.sin(u * Math.PI) * 0.5 : (u < 0.5 ? -0.5 : 0.3) * l.s; });
  if (u >= 1) { BN.fly = null; MS.on = F.L; MS.cool = 0.3; pp.y = bnTop(F.L); BN.cool = 0.35; Snd.play('thud', { gain: 0.3, f: 160 });
    smokePuff(pp.x, pp.y + 0.1, pp.z, '#e8f0d0'); if (F.big) burst(pp.x, pp.y + 0.6, pp.z, 6);
    const c = BN.caps.find((q) => q.g.visible && q.L === F.L && Math.hypot(q.x - pp.x, q.z - pp.z) < 0.5); if (c) { c.sqv = -4; }
    if (BN.after) { target.set(BN.after[0], 0, BN.after[1]); BN.after = null; } }
}

/* ---- a tap on a bank Pip can't walk onto: to the cap that gets him there ---- */
function bnRoute() {
  const pp = pip.position, L = bnLevel(target.x, target.z); if (!L || !L.bank || bnTop(L) <= bnTop(MS.on) + 0.1) return;
  let best = null, bd = 1e9; BN.caps.forEach((c) => { if (!c.g.visible || c.pop || c.L !== MS.on) return; const y0 = bnTop(c.L);
    const to = bnLand(c.x, c.z, y0, target.x, target.z, BN_BIG); if (!to || to.L !== L) return; const d = Math.hypot(c.x - pp.x, c.z - pp.z); if (d < bd) { bd = d; best = c; } });
  if (best) { BN.want = [target.x, target.z]; target.set(best.x, 0, best.z); }
}

function bnHint(t) {
  if (!BN.hint) { BN.hint = isleSprite(null, 0.85); BN.hint.visible = false; sc.add(BN.hint); }
  BN.hint.material.map = isleBubble(t); BN.hint.material.needsUpdate = true; BN.hint.visible = true; BN.hint.t = 2.2; Snd.play('blip', { gain: 0.2, f: 340 });
}
function bnGive(t, n, x, y, z) { state.isle.store[t] = (state.isle.store[t] || 0) + n; invDirty = true;
  const sp = new T.Sprite(new T.SpriteMaterial({ map: hamGiftTex(t, n), transparent: true, depthWrite: false })); sp.scale.set(1.5, 0.75, 1); sp.position.set(x, y + 1.2, z); sc.add(sp); FD.floats.push({ sp, t: 0, y }); }

/* ---- every frame ---- */
function bnStep(dt) {
  if (!state.isle) return; const I = bnS(), pp = pip.position;
  for (const id in BN_SPOTS) if (!BN.built[id] && HAS[id] && MS.list.length) { const A = AREAS.find((a) => a.id === id); if (A) bnBuild(A); }
  if (!BN.caps.length) return;
  const day = bnDay(); if (day !== BN.day) { BN.day = day; BN.hangs.forEach((H) => { const on = I.hang[H.id] !== day; H.it.visible = H.sh.visible = on; H.it.position.y = 3.0; H.fall = 0; }); }
  /* the spore on Pip's hat */
  if (!BN.spore) { BN.spore = bnPuffModel(9100); BN.spore.scale.setScalar(0.8); BN.spore.position.set(0, 1.92, -0.05); pb.add(BN.spore); }
  BN.spore.visible = !!I.spore; if (I.spore && !reduced) BN.spore.rotation.y = time * 0.8;
  /* caps: popping up, squashing back, hidden ones seen once the grass round them is cut */
  BN.seeT -= dt; if (BN.seeT <= 0) { BN.seeT = 0.4; BN.caps.forEach((c) => { if (!c.hidden) return; if (mons().windmill || !nodes.some((n) => n.kind === 'tall' && !n.dead && Math.hypot(n.x - c.x, n.z - c.z) < 0.6)) {
    c.hidden = false; c.g.visible = true; c.pop = 0.001; c.g.scale.setScalar(0.01); I.seen[c.id] = 1; save(); Snd.play('sparkle', { gain: 0.35 }); } }); }
  BN.caps.forEach((c) => { if (c.pop) { c.pop = Math.min(1, c.pop + dt * 2.2); const s = c.pop < 0.7 ? c.pop / 0.7 * 1.2 : 1.2 - (c.pop - 0.7) / 0.3 * 0.2; c.g.scale.setScalar(s); if (c.pop >= 1) { c.pop = 0; c.g.scale.setScalar(1); } }
    c.sqv += (-c.sq * 90 - c.sqv * 9) * dt; c.sq += c.sqv * dt; c.cap.scale.set(1 - c.sq * 0.5, 1 + c.sq, 1 - c.sq * 0.5); });
  /* hanging things falling */
  BN.hangs.forEach((H) => { if (H.fall > 0) { H.fall += dt; const u = Math.min(1, H.fall / 0.5); H.it.position.y = 3.0 - 3.0 * u * u; H.it.rotation.z = u * 1.2;
    if (u >= 1) { H.fall = 0; H.it.visible = H.sh.visible = false; bnGive(H.k === 'comb' ? 'honey' : 'berry', H.k === 'comb' ? 2 : 3, H.x, 0.4, H.z); burst(H.x, 0.5, H.z, 10); Snd.play('sparkle', { gain: 0.45 }); xpGain(3); save(); } } });
  if (BN.hint && BN.hint.visible) { BN.hint.t -= dt; BN.hint.position.set(pp.x, pp.y + 2.6, pp.z); BN.hint.material.opacity = Math.min(1, BN.hint.t * 2); if (BN.hint.t <= 0) BN.hint.visible = false; }
  if (inCave) return;
  if (BN.fly) { bnFlyStep(dt); return; }
  BN.cool = Math.max(0, BN.cool - dt); BN.hintT -= dt;
  if (MS.climb || enSleep || rising) { BN.still = 0; BN.charged = null; return; }
  /* a new tap: on a bank above, go by a cap */
  if (state.ctrl === 'tap' && (Math.abs(target.x - BN.lastT[0]) > 0.01 || Math.abs(target.z - BN.lastT[1]) > 0.01)) { BN.want = null; bnRoute(); }
  BN.lastT = [target.x, target.z];
  const going = Math.hypot(target.x - pp.x, target.z - pp.z) > 0.12, lvl = MS.on;
  /* puffballs: a puff of spores onto Pip's hat */
  BN.puffs.forEach((P) => { const ready = I.puff[P.id] !== day; P.sq += ((ready ? 1 : 0.3) - P.sq) * Math.min(1, dt * 6); P.g.scale.set(1 + (1 - P.sq) * 0.4, P.sq, 1 + (1 - P.sq) * 0.4);
    if (ready && lvl === P.L && !I.spore && Math.hypot(pp.x - P.x, pp.z - P.z) < 0.55) { I.spore = 1; I.puff[P.id] = day; P.sq = 0.2; for (let k = 0; k < 4; k++) smokePuff(P.x + (Math.random() - 0.5) * 0.4, 0.4 + k * 0.15, P.z + (Math.random() - 0.5) * 0.4, '#efe2c2'); Snd.play('pop', { gain: 0.45, f: 300 }); save(); } });
  /* moss: a spore planted there grows a cap for good */
  BN.moss.forEach((M) => { if (I.plant[M.id] || lvl !== M.L || Math.hypot(pp.x - M.x, pp.z - M.z) > 0.5) return;
    if (I.spore) { I.spore = 0; I.plant[M.id] = 1; const c = bnAddCap(M.id, M.x, M.z, M.L, 9200 + BN.caps.length * 7, false, true); burst(M.x, bnTop(M.L) + 0.6, M.z, 10); Snd.play('powerup', { gain: 0.45 }); xpGain(5); save(); BN.cool = 0.8; }
    else if (!going && BN.hintT <= 0) { BN.hintT = 3.5; bnHint('spore'); } });
  /* the cap Pip is on */
  const c = BN.caps.find((q) => q.g.visible && !q.pop && q.L === lvl && Math.hypot(q.x - pp.x, q.z - pp.z) < 0.42);
  if (!c) { BN.still = 0; BN.charged = null; BN.dotsOff && BN.dotsOff(); return; }
  const y0 = bnTop(c.L);
  /* walking over it: a hop along, up a bank if one is there */
  const aim = (x, z) => { if (state.ctrl === 'tap') return [x, z]; const dx = x - pp.x, dz = z - pp.z, l = Math.hypot(dx, dz) || 1; return [c.x + dx / l * 6, c.z + dz / l * 6]; }; /* the stick: as far as the bounce goes */
  if (going && !BN.charged && !BN.cool && !BN.want) { const tl = Math.hypot(target.x - pp.x, target.z - pp.z), A = aim(target.x, target.z);
    if (tl > 0.5) { const to = bnLand(c.x, c.z, y0, A[0], A[1], BN_HOP); if (to) { c.sqv = -5; bnLaunch([pp.x, pp.z], to, y0, false, tl > Math.hypot(to.x - pp.x, to.z - pp.z) + 0.3 ? [target.x, target.z] : null); return; } } }
  /* standing on it: the ring of dots fills, then Pip bounces high in place */
  if (!BN.charged) { if (!going || BN.want) BN.still += dt; else BN.still = 0; const f = clamp(BN.still / 0.6, 0, 1);
    c.dots.forEach((d, k) => { d.material = k < f * 10 ? bnMats().dotOn : bnMats().dot; });
    pb.position.y += BN_CAPY - c.sq * 0.15;
    if (BN.still >= 0.6) { BN.charged = c; BN.bt = 0; BN.lastB = -1; Snd.play('ding', { gain: 0.3, f: 880 }); }
    if (going && !BN.want) return; pip.position.x += (c.x - pp.x) * Math.min(1, dt * 6); pip.position.z += (c.z - pp.z) * Math.min(1, dt * 6); if (!BN.want) target.set(pp.x, 0, pp.z); return; }
  /* charged: bouncing; a tap (or the stick) sends him off in a big bounce */
  BN.bt += dt; const per = 0.82, u = (BN.bt % per) / per, h = Math.sin(u * Math.PI) * 1.6;
  if (Math.floor(BN.bt / per) !== BN.lastB) { BN.lastB = Math.floor(BN.bt / per); c.sqv = -6; Snd.play('jump', { gain: 0.25, f: 440 + (BN.lastB % 3) * 60 }); }
  pb.position.y = BN_CAPY + h; if (!reduced) limbs.forEach((l) => { l.g.rotation.x = l.arm ? -2.2 - Math.sin(u * Math.PI) * 0.6 : Math.sin(u * Math.PI) * 0.4 * l.s; });
  c.dots.forEach((d) => { d.material = bnMats().dotOn; });
  if (u > 0.4 && u < 0.6) BN.hangs.forEach((H) => { if (H.it.visible && !H.fall && Math.hypot(H.x - c.x, H.z - c.z) < 1.0) { H.fall = 0.001; I.hang[H.id] = day; Snd.play('swish', { gain: 0.4 }); } });
  const dest = BN.want || (going ? aim(target.x, target.z) : null);
  if (dest && Math.hypot(dest[0] - c.x, dest[1] - c.z) > 0.6) { const to = bnLand(c.x, c.z, y0, dest[0], dest[1], BN_BIG); BN.want = null;
    if (to) { c.sqv = -7; bnLaunch([c.x, c.z], to, y0 + h * 0.5, true, Math.hypot(dest[0] - to.x, dest[1] - to.z) > 0.6 ? dest : null); return; }
    target.set(pp.x, 0, pp.z); Snd.play('blip', { gain: 0.2, f: 220 }); } /* nowhere to land that way: he keeps bouncing */
  else target.set(c.x, 0, c.z);
}
BN.dotsOff = () => BN.caps.forEach((c) => { if (c.dots[0].material !== bnMats().dot) c.dots.forEach((d) => { d.material = bnMats().dot; }); });
ISLE_STEPS.push(bnStep);
const bnTest = () => ({ caps: BN.caps.map((c) => c.id + (c.hidden ? '?' : '') + (c.L ? '@' + c.L.id : '')), on: MS.on ? MS.on.id : null, fly: !!BN.fly, charged: !!BN.charged, still: +BN.still.toFixed(2), spore: bnS().spore, plant: Object.assign({}, bnS().plant), hang: Object.assign({}, bnS().hang),
  hangVis: BN.hangs.map((H) => H.it.visible), y: +pip.position.y.toFixed(2), pos: [+pip.position.x.toFixed(2), +pip.position.z.toFixed(2)], honey: state.isle.store.honey || 0, berry: state.isle.store.berry || 0 });
