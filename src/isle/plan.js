/* ---------- the waiting yard and the plan view (Leon 2026-12-14) ----------
   "Every waiting villager, pet or whatever should be in the same position, so we know they are waiting for a home" and
   "a special view: the camera from overhead, showing the main island with a grid overlaid, the one we have selected,
   and a preview of the house; select with mouse or touch, then place."
   - The waiting yard (WAIT_AT, on the camp square h0): a signpost with a house on it. Every friend who has moved home
     (folk 2) without a plot, every found pet without a home, stand there in a little half ring (planSlot).
   - The rope ring in front of the post opens the plan view: the camera rises straight over the home island, the fog
     lifts, the plot grid (lots.js LOT) lies over the land, free plots green. The faces of all who wait sit at the top;
     the chosen one is lit. Tapping a free plot shows their house there (a see-through house, their face over it, the
     dotted path from its door to the street). The tick places it; the cross closes the view. Drag moves the view,
     the wheel or two fingers zoom. Bought decor (deco.js) opens the view at once, with the piece chosen.
   The sizes come from LOT (lots.js), so a bigger house or plot is one number there; the preview follows. */
const WAIT_AT = { x: 4.4, z: 3.2 };
const PL = { on: false, sel: null, cell: null, free: [], ui: null, faces: {}, g: null, ghost: null, cam: null, fog: null, ring: null, post: null, drag: null, ptr: {}, pinch: 0, t: 0, key: '' };
const planNear = (x, z, r) => Math.hypot(x - WAIT_AT.x, z - WAIT_AT.z) < r;
/* who waits: friends first, then pets, then a bought piece of decor */
function planWho() {
  if (!state.isle) return []; const F = folk(), L = lotsS(), out = [];
  Object.keys(LOOP_FOLK).forEach((id) => { if ((F[id] || 0) === 2 && LP.folk[id] && !L[id] && !LP.folk[id].house) out.push(id); });
  if (typeof PET_HOME !== 'undefined') Object.keys(PET_HOME).forEach((k) => { if (petFound(k) && !L['pet_' + k] && !(typeof CAMP !== 'undefined' && CAMP.home[k] != null)) out.push('pet_' + k); });
  if (state.isle.decoPlacing) out.push('deco');
  return out;
}
/* where each one stands in the yard: a half ring in front of the post, facing the way the camera looks from */
function planSlot(id) {
  const W = planWho().filter((q) => q !== 'deco'), k = Math.max(0, W.indexOf(id)), row = Math.floor(k / 5), n = Math.min(5, W.length - row * 5), c = k % 5;
  return [WAIT_AT.x + 0.1 + (c - (n - 1) / 2) * 1.05 + row * 0.5, WAIT_AT.z + 0.55 + row * 0.95]; /* in a row in front of the post (five to a row) */
}
/* the face of who waits: the friend's face, the pet, or the decor piece */
function planFace(id) {
  if (PL.faces[id]) return PL.faces[id];
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  if ((LOOP_FOLK[id] || (typeof VILLAGERS !== 'undefined' && VILLAGERS.some((v) => v.id === id))) && typeof ordFace === 'function') x.drawImage(ordFace(id).image, 0, 0, 128, 128);
  else { x.beginPath(); x.arc(64, 64, 58, 0, 7); x.fillStyle = '#fff6e4'; x.fill(); x.lineWidth = 6; x.strokeStyle = '#6e4426'; x.stroke();
    if (id === 'deco' || id.slice(0, 5) === 'deco:') isleIcon(x, (DECO_KIND[id === 'deco' ? state.isle.decoPlacing : id.slice(5)] || {}).pic || 'flower', 64, 66, 1.7); else planPetFace(x, id.slice(4)); }
  return (PL.faces[id] = c);
}
/* a pet's face, drawn round: the cat orange with pointed ears, the wolf grey with long ones, the bear brown and round */
function planPetFace(x, k) {
  const C = { cat: ['#f0a04b', '#fff1dc'], wolf: ['#9aa3ad', '#eef1f4'], bear: ['#9a6a42', '#e8cfae'] }[k] || ['#c9a77e', '#fff6e4'];
  x.save(); x.translate(64, 70); x.lineWidth = 5; x.strokeStyle = '#3a2414'; x.lineJoin = 'round';
  const blob = (f) => { x.fillStyle = f; x.fill(); x.stroke(); };
  if (k === 'bear') [-1, 1].forEach((s) => { x.beginPath(); x.arc(s * 24, -26, 12, 0, 7); blob(C[0]); });
  else [-1, 1].forEach((s) => { x.beginPath(); x.moveTo(s * 10, -26); x.lineTo(s * (k === 'wolf' ? 26 : 30), k === 'wolf' ? -52 : -46); x.lineTo(s * 32, -12); x.closePath(); blob(C[0]); });
  x.beginPath(); x.ellipse(0, 0, 34, 30, 0, 0, 7); blob(C[0]);
  x.beginPath(); x.ellipse(0, 12, k === 'cat' ? 14 : 18, k === 'cat' ? 10 : 13, 0, 0, 7); x.fillStyle = C[1]; x.fill();
  x.fillStyle = '#3a2414'; [-1, 1].forEach((s) => { x.beginPath(); x.arc(s * 13, -4, 4.5, 0, 7); x.fill(); });
  x.beginPath(); x.ellipse(0, 7, 5, 3.6, 0, 0, 7); x.fill();
  if (k === 'cat') { x.lineWidth = 2; [-1, 1].forEach((s) => { [0, 6].forEach((dy) => { x.beginPath(); x.moveTo(s * 16, 8 + dy); x.lineTo(s * 36, 4 + dy * 1.6); x.stroke(); }); }); }
  x.restore();
}
/* the yard's post: two posts, a board with a house and a question mark on it */
function planPostTex() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 160; const x = c.getContext('2d');
  x.fillStyle = '#e8c9a0'; x.fillRect(0, 0, 256, 160); x.strokeStyle = '#6e4426'; x.lineWidth = 10; x.strokeRect(5, 5, 246, 150);
  x.lineJoin = 'round'; x.lineWidth = 7; x.beginPath(); x.moveTo(70, 80); x.lineTo(128, 32); x.lineTo(186, 80); x.lineTo(186, 132); x.lineTo(70, 132); x.closePath(); x.fillStyle = '#fff6e4'; x.fill(); x.stroke();
  x.beginPath(); x.moveTo(60, 86); x.lineTo(128, 26); x.lineTo(196, 86); x.strokeStyle = '#c9612f'; x.lineWidth = 12; x.stroke();
  x.fillStyle = '#6e4426'; x.font = 'bold 64px system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('?', 128, 98);
  return new T.CanvasTexture(c);
}
function planPost() {
  const g = new T.Group(), L = []; let q; g.position.set(WAIT_AT.x, 0, WAIT_AT.z - 0.4);
  [-0.75, 0.75].forEach((px, k) => { q = new T.CylinderGeometry(0.07, 0.08, 1.7, 7); q.translate(px, 0.85, 0); L.push(fac(q, (cx, cy, cz, i) => tone('#7a5232', i + k, 0.3), 7600 + k)); });
  q = new T.BoxGeometry(1.75, 0.12, 0.12); q.translate(0, 1.66, 0); L.push(fac(q, (cx, cy, cz, i) => tone('#8a5f3c', i, 0.3), 7602));
  merged(L.map((p) => (p.index ? p.toNonIndexed() : p)), MAT, g);
  const b = new T.Mesh(new T.PlaneGeometry(1.3, 0.8), new T.MeshLambertMaterial({ map: planPostTex() })); b.position.set(0, 1.12, 0.05); g.add(b);
  const lb = new T.Mesh(new T.PlaneGeometry(1.3, 0.8), new T.MeshLambertMaterial({ color: '#c9a77e' })); lb.rotation.y = Math.PI; lb.position.set(0, 1.12, 0.04); g.add(lb);
  sc.add(g); lookFoot(WAIT_AT.x, WAIT_AT.z + 0.4, 1.9, 1.2); return g;
}
/* the yard is kept clear: nothing grows back there */
ISLE_KEEPS.push((a, x, z) => a.id === 'h0' && planNear(x, z, 3.6));
function planStep(dt) {
  if (!state.isle || inCave) { if (PL.ring) PL.ring.ring.visible = false; return; }
  const W = planWho();
  if (W.length && !PL.post) { PL.post = planPost(); for (let k = nodes.length - 1; k >= 0; k--) { const n = nodes[k]; if (planNear(n.x, n.z, 3.6)) { sc.remove(n.g); nodes.splice(k, 1); } } }
  if (PL.post && !PL.ring) PL.ring = ringMake({ x: WAIT_AT.x - 2.0, z: WAIT_AT.z + 1.9, icon: 'hut', ok: () => planWho().length > 0 && !PL.on, go: () => planOpen() });
  if (PL.ring && !PL.ringPic) { PL.ringPic = 1; PL.ring.sp.material.map = new T.CanvasTexture(planRingPic()); PL.ring.sp.material.needsUpdate = true; }
  /* the friends who wait shuffle to their place when the half ring changes */
  W.forEach((id) => { const P = LP.folk[id]; if (!P || P.move || !P.g.visible) return; const [sx, sz] = planSlot(id); walkTo(P.g, sx, sz, dt, 1.4); });
  /* the pets who wait walk to their place in the yard and sit there; once their plot is chosen they stroll again */
  if (typeof PET_HOME !== 'undefined') Object.keys(PET_HOME).forEach((k) => { const d = PETS[k]; if (!d || d === dog) return; const id = 'pet_' + k, w = WANDER.find((q) => q.d === d);
    if (W.includes(id)) { if (w && w.on) wanderStop(d); d.g.visible = true; const [sx, sz] = planSlot(id), sp = 1.6 * (PET_SPEED[k] || 1), mv = !walkTo(d.g, sx, sz, dt, sp);
      petAnim(d, mv, sp, dt, mv ? null : pip.position); d.planWait = 1; }
    else if (d.planWait) { d.planWait = 0; wanderStart(d); } });
  if (PL.on) planFrame(dt);
}
ISLE_STEPS.push(planStep);
/* the ring's picture: a house on a grid */
function planRingPic() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  x.beginPath(); x.arc(64, 60, 50, 0, 7); x.fillStyle = '#fff6e4'; x.fill(); x.lineWidth = 5; x.strokeStyle = '#6e4426'; x.stroke();
  x.save(); x.beginPath(); x.arc(64, 60, 44, 0, 7); x.clip(); x.strokeStyle = 'rgba(95,143,60,.8)'; x.lineWidth = 3; for (let k = -2; k <= 2; k++) { x.beginPath(); x.moveTo(64 + k * 20, 10); x.lineTo(64 + k * 20, 110); x.stroke(); x.beginPath(); x.moveTo(14, 60 + k * 20); x.lineTo(114, 60 + k * 20); x.stroke(); } x.restore();
  x.lineJoin = 'round'; x.lineWidth = 5; x.strokeStyle = '#6e4426'; x.beginPath(); x.moveTo(44, 62); x.lineTo(64, 42); x.lineTo(84, 62); x.lineTo(84, 82); x.lineTo(44, 82); x.closePath(); x.fillStyle = '#e9684a'; x.fill(); x.stroke();
  return c;
}

/* ---- the plan view ---- */
function planBox() { /* the home island's owned land, to frame */
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; AREAS.forEach((A) => { if (A.id[0] !== 'h' || A.cave || !HAS[A.id]) return; x0 = Math.min(x0, A.i * GS - GS / 2); x1 = Math.max(x1, A.i * GS + GS * 2.5); z0 = Math.min(z0, A.j * GS - GS / 2); z1 = Math.max(z1, A.j * GS + GS * 2.5); });
  return [x0, z0, x1, z1];
}
function planOpen(sel) {
  if (PL.on || inCave) return; const W = planWho(); if (!W.length) return;
  PL.on = true; PL.sel = sel && W.includes(sel) ? sel : W[0]; PL.cell = null;
  const [x0, z0, x1, z1] = planBox(), asp = innerWidth / innerHeight, th = Math.tan(cam.fov * Math.PI / 360);
  PL.cam = { x: (x0 + x1) / 2, z: (z0 + z1) / 2, h: Math.max((z1 - z0) / 2, (x1 - x0) / 2 / asp) / th * 1.06 + 2, k: 0, box: [x0, z0, x1, z1] }; PL.cam.h0 = PL.cam.h;
  PL.cam.fx = camFocus.x; PL.cam.fz = camFocus.z;
  if (sc.fog) { PL.fog = [sc.fog.near, sc.fog.far]; }
  target.copy(pip.position);
  PL.hid = []; const cv = renderer.domElement, keep = (e) => e === PL.ui || (typeof TRY !== 'undefined' && e === TRY.ui) || e.tagName === 'SCRIPT' || e.tagName === 'STYLE';
  const walk = (el) => [...el.children].forEach((e) => { if (e === cv || keep(e)) return; if (e.contains(cv)) walk(e); else PL.hid.push(e); }); walk(document.body);
  PL.hid.forEach((e) => { e.dataset.planVis = e.style.opacity + '|' + e.style.pointerEvents; e.style.opacity = '0'; e.style.pointerEvents = 'none'; }); /* the game's buttons step aside */
  planUi(); planGrid(); Snd.play('whoosh', { gain: 0.35 });
}
function planClose() {
  if (!PL.on) return; PL.on = false; if (PL.ui) { PL.ui.remove(); PL.ui = null; } planDrop();
  (PL.hid || []).forEach((e) => { const v = (e.dataset.planVis || '|').split('|'); e.style.opacity = v[0]; e.style.pointerEvents = v[1]; delete e.dataset.planVis; }); PL.hid = null;
  if (sc.fog && PL.fog) { sc.fog.near = PL.fog[0]; sc.fog.far = PL.fog[1]; } PL.cam = null; Snd.play('pop', { gain: 0.3, f: 520 });
  if (PL.ring) { PL.ring.armed = false; PL.ring.w = 0; } /* step off the ring before it opens again */
}
/* the camera: the engine asks every frame (world.js buyCam) */
function planCam(dt) {
  const C = PL.cam; if (!C) return false; C.k = Math.min(1, C.k + dt * 2.2); const e = C.k * C.k * (3 - 2 * C.k);
  const x = C.fx + (C.x - C.fx) * e, z = C.fz + (C.z - C.fz) * e, h = 11 + (C.h - 11) * e;
  cam.position.set(x, h, z + 9.5 * (1 - e) + 0.01); cam.lookAt(x, 0, z); cam.far = Math.max(300, h * 3); cam.updateProjectionMatrix();
  if (sc.fog && PL.fog) { sc.fog.near = PL.fog[0] + (h * 4) * e; sc.fog.far = PL.fog[1] + (h * 6) * e; }
  if (typeof CURVE !== 'undefined' && CURVE.u) { CURVE.u.strength.value = e > 0.98 ? 0 : CURVE.u.strength.value * (1 - e); CURVE.u.origin.value.set(x, 0, z); if (CURVE.u.horD) CURVE.u.horD.value += h * 6 * e; } /* a flat world and no horizon haze from up here (curve.js) */
  return true;
}
function planFrame(dt) {
  PL.t += dt; if (PL.ghost) { PL.ghost.children.forEach((m) => { if (m.isSprite) m.position.y = PL.ghostY + Math.sin(PL.t * 3) * 0.12; }); }
  if (PL.selMesh) PL.selMesh.material.opacity = 0.55 + Math.sin(PL.t * 5) * 0.2;
  const W = planWho(); if (!W.length) { planClose(); return; } if (!W.includes(PL.sel)) { PL.sel = W[0]; PL.cell = null; planGrid(); planUi(); }
}
function planDrop() { [PL.g, PL.ghost].forEach((g) => { if (!g) return; sc.remove(g); g.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material && o.material.map && o.material.map !== PL.faceTex) o.material.dispose(); }); }); PL.g = PL.ghost = PL.selMesh = PL.selYard = null; }
const PLAN_MAT = { free: new T.MeshBasicMaterial({ color: '#fff3b0', transparent: true, opacity: 0.32, depthTest: false, depthWrite: false }),
  dim: new T.MeshBasicMaterial({ color: '#1e2a20', transparent: true, opacity: 0.42, depthTest: false, depthWrite: false, fog: false }),
  line: new T.LineBasicMaterial({ color: '#fff6e4', transparent: true, opacity: 0.55, depthTest: false }),
  line2: new T.LineBasicMaterial({ color: '#fff6e4', transparent: true, opacity: 1, depthTest: false }), /* the area squares (12 m): a friend's whole block */
  sel: new T.MeshBasicMaterial({ color: '#ffd23c', transparent: true, opacity: 0.6, depthTest: false, depthWrite: false }),
  dot: new T.MeshBasicMaterial({ color: '#fff0c8', transparent: true, opacity: 0.95, depthTest: false, depthWrite: false }) };
/* ---- homes that stand or are placed, with their yards (Leon 2026-12-14: "show previously placed locations, and while the
   building may only be 1 by 1, its yard and its expansion should also be shown") ---- */
const PLAN_COL = { cat: '#f0a04b', wolf: '#9aa3ad', bear: '#9a6a42', deco: '#8fbf5a' };
function planCol(id) { if (LOOP_FOLK[id]) return LOOP_FOLK[id].roof[0]; if (id.slice(0, 4) === 'pet_') return PLAN_COL[id.slice(4)] || '#c9a77e'; if (id.slice(0, 5) === 'deco:') return PLAN_COL.deco; return '#c98a5a'; }
function planHomes(except) {
  const F = folk(), L = lotsS(), out = [];
  Object.keys(HOUSES).forEach((id) => { if (id === except) return; if ((F[id] || 0) >= 3 || L[id]) { const S = lotSize(id), c = lotCell(HOUSES[id].x, HOUSES[id].z, S); out.push({ id, r: [c[0], c[1], S.w, S.d, lotG(S)] }); } });
  const D = LOT.size.deco; (state.isle.deco || []).forEach(([k, i, j]) => out.push({ id: 'deco:' + k, r: [i, j, D.w, D.d, lotG(D)] }));
  return out;
}
/* the cells round a home that are its garden: the whole ring of `yard` cells round it, corners too (lotBlock in lots.js) */
function planYardCells(r) {
  const out = [], [i, j, w, d] = r, B = lotBlock(r); for (let a = B[0]; a <= B[2]; a++) for (let b = B[1]; b <= B[3]; b++) if (!(a >= i && a < i + w && b >= j && b < j + d)) out.push([a, b]);
  return out;
}
const PLAN_CM = {};
const planCM = (col, op) => PLAN_CM[col + op] || (PLAN_CM[col + op] = new T.MeshBasicMaterial({ color: col, transparent: true, opacity: op, depthTest: false, depthWrite: false, fog: false }));
const planLM = (col) => PLAN_CM['l' + col] || (PLAN_CM['l' + col] = new T.LineBasicMaterial({ color: col, transparent: true, opacity: 0.95, depthTest: false, fog: false }));
/* one home on the grid: its cells filled in its colour, its yard paler with a border round each yard cell, a face on top */
function planMark(g, r, col, face, y, ord) {
  const C = LOT.cell, fq = new T.PlaneGeometry(r[2] * C - 0.25, r[3] * C - 0.25); fq.rotateX(-Math.PI / 2);
  const m = new T.Mesh(fq, planCM(col, 0.62)); m.position.set((r[0] + (r[2] - 1) / 2) * C, y + 0.02, (r[1] + (r[3] - 1) / 2) * C); m.renderOrder = ord + 1; g.add(m);
  const yq = new T.PlaneGeometry(C - 0.25, C - 0.25), h = C / 2 - 0.35, pts = []; yq.rotateX(-Math.PI / 2);
  planYardCells(r).forEach(([a, b]) => { const ym = new T.Mesh(yq, planCM(col, 0.24)); ym.position.set(a * C, y + 0.01, b * C); ym.renderOrder = ord; g.add(ym);
    const cx = a * C, cz = b * C, sq = [[-h, -h], [h, -h], [h, h], [-h, h]]; for (let k = 0; k < 4; k++) { const p0 = sq[k], p1 = sq[(k + 1) % 4]; for (let u = 0; u < 1; u += 0.25) pts.push(cx + p0[0] + (p1[0] - p0[0]) * u, y + 0.03, cz + p0[1] + (p1[1] - p0[1]) * u, cx + p0[0] + (p1[0] - p0[0]) * (u + 0.14), y + 0.03, cz + p0[1] + (p1[1] - p0[1]) * (u + 0.14)); } });
  if (pts.length) { const lg = new T.BufferGeometry(); lg.setAttribute('position', new T.Float32BufferAttribute(pts, 3)); const ln = new T.LineSegments(lg, planLM(col)); ln.renderOrder = ord + 2; g.add(ln); } /* a dashed edge on each yard cell */
  if (face) { const sp = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(planFace(face)), depthTest: false, transparent: true, fog: false, toneMapped: false })); const s = Math.min(r[2], r[3]) * C * 0.55; sp.scale.set(s, s, 1); sp.position.set(m.position.x, y + 1.0, m.position.z); sp.renderOrder = ord + 3; g.add(sp); }
}
/* the grid over the home land, the free plots for who is chosen, and the chosen plot with its house */
function planGrid() {
  planDrop(); const g = PL.g = new T.Group(); g.renderOrder = 50; sc.add(g);
  const C = LOT.cell, S = lotSize(PL.sel), y = 0.3, pts = [];
  AREAS.forEach((A) => { if (A.id[0] !== 'h' || A.cave || !HAS[A.id]) return; const ax = A.i * GS - GS / 2, az = A.j * GS - GS / 2, n = Math.round(3 * GS / C);
    for (let k = 0; k <= n; k++) { pts.push(ax + k * C, y, az, ax + k * C, y, az + 3 * GS); pts.push(ax, y, az + k * C, ax + 3 * GS, y, az + k * C); } });
  const lg = new T.BufferGeometry(); lg.setAttribute('position', new T.Float32BufferAttribute(pts, 3)); const ln = new T.LineSegments(lg, PLAN_MAT.line); ln.renderOrder = 51; g.add(ln);
  const p2 = []; AREAS.forEach((A) => { if (A.id[0] !== 'h' || A.cave || !HAS[A.id]) return; const ax = A.i * GS - GS / 2, az = A.j * GS - GS / 2, L = 3 * GS; for (const d of [-0.06, 0.06]) p2.push(ax + d, y, az, ax + d, y, az + L, ax + L + d, y, az, ax + L + d, y, az + L, ax, y, az + d, ax + L, y, az + d, ax, y, az + L + d, ax + L, y, az + L + d); });
  const lg2 = new T.BufferGeometry(); lg2.setAttribute('position', new T.Float32BufferAttribute(p2, 3)); const ln2 = new T.LineSegments(lg2, PLAN_MAT.line2); ln2.renderOrder = 51; g.add(ln2); /* the area squares drawn bolder */
  PL.free = PL.sel === 'deco' ? lotFreeAll('deco') : lotFreeAll(PL.sel);
  /* a free plot is shown as its whole block (home + garden: what the friend will own) when blocks line up with the areas;
     otherwise as the home's own cells (blocks that may start on any cell would overlap on screen) */
  const blk = (S.snap | 0) > 1, G = lotG(S), bw = blk ? S.w + G[0] + G[2] : S.w, bdp = blk ? S.d + G[1] + G[3] : S.d, q = new T.PlaneGeometry(bw * C - 0.5, bdp * C - 0.5); q.rotateX(-Math.PI / 2);
  /* every owned home cell that is not part of a free plot is dimmed, so the free plots stand out */
  const cov = {}; PL.free.forEach(([i, j]) => { const o = blk ? G : [0, 0, 0, 0]; for (let a = -o[0]; a < S.w + o[2]; a++) for (let b = -o[1]; b < S.d + o[3]; b++) cov[(i + a) + ',' + (j + b)] = 1; });
  const dq = new T.PlaneGeometry(C, C); dq.rotateX(-Math.PI / 2);
  AREAS.forEach((A) => { if (A.id[0] !== 'h' || A.cave || !HAS[A.id]) return; const i0 = Math.floor((A.i * GS - GS / 2) / C + 0.5), j0 = Math.floor((A.j * GS - GS / 2) / C + 0.5), n = Math.round(3 * GS / C);
    for (let i = i0; i < i0 + n; i++) for (let j = j0; j < j0 + n; j++) if (!cov[i + ',' + j]) { const m = new T.Mesh(dq, PLAN_MAT.dim); m.position.set(i * C, y - 0.01, j * C); m.renderOrder = 49; g.add(m); } });
  PL.free.forEach(([i, j]) => { const m = new T.Mesh(q, PLAN_MAT.free); m.position.set((i + (S.w - 1) / 2 + (blk ? (G[2] - G[0]) / 2 : 0)) * C, y, (j + (S.d - 1) / 2 + (blk ? (G[3] - G[1]) / 2 : 0)) * C); m.renderOrder = 50; g.add(m); });
  planHomes(PL.sel).forEach((H) => planMark(g, H.r, planCol(H.id), H.id, y + 0.02, 52)); /* who already lives here, and their yards */
  if (PL.cell) planGhost();
  planUiSync();
}
/* the see-through house on the chosen plot, the face of who moves in, and the dotted path from the door */
function planGhost() {
  if (PL.ghost) { sc.remove(PL.ghost); PL.ghost = null; } if (PL.selMesh) { PL.g.remove(PL.selMesh); PL.selMesh = null; }
  const [i, j] = PL.cell, S = lotSize(PL.sel), C = LOT.cell, [x, z] = lotAt(i, j, S), cx = (i + (S.w - 1) / 2) * C, cz = (j + (S.d - 1) / 2) * C;
  if (PL.selYard) { PL.g.remove(PL.selYard); PL.selYard = null; } PL.selYard = new T.Group(); PL.selYard.renderOrder = 56; PL.g.add(PL.selYard); planMark(PL.selYard, [i, j, S.w, S.d, lotG(S)], '#ffd23c', null, 0.36, 56); /* the yard it will keep free */
  const q = new T.PlaneGeometry(S.w * C - 0.3, S.d * C - 0.3); q.rotateX(-Math.PI / 2); PL.selMesh = new T.Mesh(q, PLAN_MAT.sel.clone()); PL.selMesh.position.set(cx, 0.42, cz); PL.selMesh.renderOrder = 59; PL.g.add(PL.selMesh);
  const g = PL.ghost = new T.Group(); g.renderOrder = 60; g.position.set(x, 0, z); sc.add(g); /* drawn after the grid group (renderOrder 50) */
  const D = LOOP_FOLK[PL.sel], col = D ? D.roof[0] : PL.sel === 'deco' ? '#8fbf5a' : '#c9a77e', bw = S.body[0] * 1.6, bd = S.body[1] * 1.7, bh = PL.sel === 'deco' ? 0.5 : lotKind(PL.sel) === 'pet' ? 0.7 : 1.0;
  const wm = new T.MeshBasicMaterial({ color: '#fff6e4', transparent: true, opacity: 0.85, depthTest: false, depthWrite: false, fog: false }), rm = new T.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.92, depthTest: false, depthWrite: false, fog: false });
  const body = new T.Mesh(new T.BoxGeometry(bw, bh, bd), wm); body.position.y = bh / 2; body.renderOrder = 53; g.add(body);
  if (PL.sel !== 'deco') { const R0 = bd * 0.62, rf = new T.CylinderGeometry(R0, R0, bw * 1.08, 3, 1); rf.rotateZ(Math.PI / 2); rf.rotateX(-Math.PI / 2); const r = new T.Mesh(rf, rm); r.position.y = bh + R0 / 2; r.renderOrder = 54; g.add(r);
    const dr = new T.Mesh(new T.PlaneGeometry(0.34, 0.55), new T.MeshBasicMaterial({ color: '#7a5232', depthTest: false })); dr.position.set(-0.4, 0.28, bd / 2 + 0.01); dr.renderOrder = 55; g.add(dr); }
  const fc = new T.CanvasTexture(planFace(PL.sel)); PL.faceTex = fc; const sp = new T.Sprite(new T.SpriteMaterial({ map: fc, depthTest: false, transparent: true, fog: false, toneMapped: false })); PL.ghostY = bh + 2.6; sp.position.set(0, PL.ghostY, -1.2); const s = Math.max(1.6, PL.cam ? PL.cam.h * 0.035 : 1.8); sp.scale.set(s, s, 1); sp.renderOrder = 56; g.add(sp);
  const R = PL.sel === 'deco' ? null : lotRoute(x, z, lotTaken(PL.sel), lotStreets(), 30, S.body);
  if (R) { const P = R.pts, dg = new T.CircleGeometry(0.16, 10); dg.rotateX(-Math.PI / 2);
    for (let k = 1; k < P.length; k++) { const a = P[k - 1], b = P[k], L = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let u = 0; u < L; u += 0.55) { const m = new T.Mesh(dg, PLAN_MAT.dot); m.position.set(a[0] + (b[0] - a[0]) * u / L - x, 0.33, a[1] + (b[1] - a[1]) * u / L - z); m.renderOrder = 55; g.add(m); } } }
}
/* a tap on the land: the plot under it, if free, is chosen */
function planTap(px, py) {
  cam.updateMatrixWorld(); const v = new T.Vector2(px / innerWidth * 2 - 1, -(py / innerHeight) * 2 + 1), rc = new T.Raycaster(); rc.setFromCamera(v, cam);
  const o = rc.ray.origin, d = rc.ray.direction; if (Math.abs(d.y) < 1e-4) return; const t = (0.3 - o.y) / d.y, x = o.x + d.x * t, z = o.z + d.z * t;
  const S = lotSize(PL.sel), C = LOT.cell, G = (S.snap | 0) > 1 ? lotG(S) : [0, 0, 0, 0]; let best = null, bd = 1e9; /* blocks that line up: a tap anywhere on one; otherwise on the house's own cell */
  PL.free.forEach(([i, j]) => { const cx = (i + (S.w - 1) / 2) * C, cz = (j + (S.d - 1) / 2) * C; if (x - cx >= -(S.w / 2 + G[0]) * C && x - cx <= (S.w / 2 + G[2]) * C && z - cz >= -(S.d / 2 + G[1]) * C && z - cz <= (S.d / 2 + G[3]) * C) { const e = Math.hypot(x - cx, z - cz); if (e < bd) { bd = e; best = [i, j]; } } });
  if (!best) { Snd.play('pop', { gain: 0.2, f: 220 }); return; }
  PL.cell = best; planGhost(); planUiSync(); Snd.play('pop', { gain: 0.4, f: 720 });
}
/* the tick: the one chosen gets the plot (friends and pets walk over from the yard; decor appears) */
function planPlace() {
  if (!PL.cell) return; const [i, j] = PL.cell, id = PL.sel;
  if (id === 'deco') decoPlace(state.isle.decoPlacing, i, j); else lotPick(id, i, j);
  Snd.play('success', { gain: 0.45, f: 'C6' }); PL.cell = null;
  const W = planWho(); if (!W.length) { setTimeout(planClose, 350); planDrop(); planUiSync(); return; }
  PL.sel = W[0]; planGrid(); planUi();
}
function planPick(id) { if (!planWho().includes(id)) return; PL.sel = id; PL.cell = null; planGrid(); planUi(); Snd.play('pop', { gain: 0.35, f: 600 }); }
/* ---- the buttons: faces along the top, the tick and the cross at the bottom (pictures only) ---- */
function planBtn(css, draw, go) {
  const b = document.createElement('button'); b.style.cssText = 'border:0;padding:0;cursor:pointer;background:none;touch-action:none;' + css; const c = document.createElement('canvas'); c.width = c.height = 128; c.style.cssText = 'width:100%;height:100%;display:block';
  draw(c.getContext('2d')); b.appendChild(c); b.addEventListener('pointerdown', (e) => { e.stopPropagation(); }); b.addEventListener('click', (e) => { e.stopPropagation(); go(); }); return b;
}
function planRound(x, fill, f) { x.beginPath(); x.arc(64, 64, 56, 0, 7); x.fillStyle = fill; x.fill(); x.lineWidth = 7; x.strokeStyle = '#6e4426'; x.stroke(); x.lineCap = 'round'; x.lineJoin = 'round'; x.strokeStyle = '#fff6e4'; x.lineWidth = 14; f(x); }
function planUi() {
  if (PL.ui) PL.ui.remove(); const u = PL.ui = document.createElement('div');
  u.style.cssText = 'position:fixed;inset:0;z-index:950;visibility:visible;touch-action:none;user-select:none;-webkit-user-select:none';
  const top = document.createElement('div'); top.style.cssText = 'position:absolute;top:calc(10px + env(safe-area-inset-top));left:50%;transform:translateX(-50%);display:flex;gap:10px;padding:8px 12px;border-radius:22px;background:rgba(110,68,38,.55)';
  planWho().forEach((id) => { const b = planBtn('width:64px;height:64px;border-radius:50%;transition:transform .15s', (x) => x.drawImage(planFace(id), 0, 0), () => planPick(id)); b.dataset.who = id; top.appendChild(b); });
  u.appendChild(top);
  const ok = PL.okBtn = planBtn('position:absolute;right:calc(18px + env(safe-area-inset-right));bottom:calc(18px + env(safe-area-inset-bottom));width:92px;height:92px;transition:opacity .2s,transform .2s', (x) => planRound(x, '#2fa37a', (x) => { x.beginPath(); x.moveTo(36, 66); x.lineTo(56, 86); x.lineTo(94, 44); x.stroke(); }), planPlace);
  const no = planBtn('position:absolute;left:calc(18px + env(safe-area-inset-left));bottom:calc(18px + env(safe-area-inset-bottom));width:72px;height:72px', (x) => planRound(x, '#c9612f', (x) => { x.beginPath(); x.moveTo(44, 44); x.lineTo(84, 84); x.moveTo(84, 44); x.lineTo(44, 84); x.stroke(); }), planClose);
  u.append(ok, no);
  /* drag to move the view, a tap to choose, wheel or two fingers to zoom */
  u.addEventListener('pointerdown', (e) => { PL.ptr[e.pointerId] = [e.clientX, e.clientY]; PL.drag = { x: e.clientX, y: e.clientY, moved: 0 }; PL.pinch = 0; try { u.setPointerCapture(e.pointerId); } catch (er) {} });
  u.addEventListener('pointermove', (e) => { const P = PL.ptr[e.pointerId]; if (!P || !PL.cam) return; const ids = Object.keys(PL.ptr);
    if (ids.length >= 2) { const [a, b] = ids.map((k) => PL.ptr[k]); const d0 = Math.hypot(a[0] - b[0], a[1] - b[1]); PL.ptr[e.pointerId] = [e.clientX, e.clientY]; const [a2, b2] = ids.map((k) => PL.ptr[k]); const d1 = Math.hypot(a2[0] - b2[0], a2[1] - b2[1]); if (d0 > 0) planZoom(d0 / d1); if (PL.drag) PL.drag.moved = 99; return; }
    const m = 2 * PL.cam.h * Math.tan(cam.fov * Math.PI / 360) / innerHeight; PL.cam.x -= (e.clientX - P[0]) * m; PL.cam.z -= (e.clientY - P[1]) * m; planClamp(); PL.ptr[e.pointerId] = [e.clientX, e.clientY];
    if (PL.drag && Math.hypot(e.clientX - PL.drag.x, e.clientY - PL.drag.y) > 8) PL.drag.moved = 99; });
  const up = (e) => { const was = PL.ptr[e.pointerId]; delete PL.ptr[e.pointerId]; if (was && PL.drag && PL.drag.moved < 8 && !Object.keys(PL.ptr).length) planTap(e.clientX, e.clientY); if (!Object.keys(PL.ptr).length) PL.drag = null; };
  u.addEventListener('pointerup', up); u.addEventListener('pointercancel', (e) => { delete PL.ptr[e.pointerId]; PL.drag = null; });
  u.addEventListener('wheel', (e) => { e.preventDefault(); planZoom(e.deltaY > 0 ? 1.12 : 1 / 1.12); }, { passive: false });
  document.body.appendChild(u); planUiSync();
}
function planZoom(f) { if (!PL.cam) return; PL.cam.h = Math.min(PL.cam.h0 * 1.3, Math.max(12, PL.cam.h * f)); }
function planClamp() { const C = PL.cam, B = C.box; C.x = Math.min(B[2], Math.max(B[0], C.x)); C.z = Math.min(B[3], Math.max(B[1], C.z)); }
function planUiSync() {
  if (!PL.ui) return; PL.ui.querySelectorAll('button[data-who]').forEach((b) => { const on = b.dataset.who === PL.sel; b.style.transform = on ? 'scale(1.18)' : 'scale(.9)'; b.style.opacity = on ? '1' : '.7'; b.style.filter = on ? 'drop-shadow(0 0 6px #ffd23c)' : 'none'; });
  if (PL.okBtn) { PL.okBtn.style.opacity = PL.cell ? '1' : '.35'; PL.okBtn.style.transform = PL.cell ? 'scale(1)' : 'scale(.85)'; }
}
addEventListener('keydown', (e) => { if (!PL.on) return; if (e.key === 'Escape') { planClose(); e.stopPropagation(); } else if (e.key === 'Enter' || e.key === ' ') { planPlace(); e.preventDefault(); e.stopPropagation(); } }, true);
