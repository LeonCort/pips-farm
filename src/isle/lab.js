/* ---------- the Winter ice lab (Leon, 2026-11-28: the start-page pick "Pusselön", isle.html?quest=1) ----------
   A small world of Home and five Winter areas of 5 x 5 squares, built on one moving mechanic that grows area by area
   (labmaps.js has the maps and the rules): wa teaches the slide and the lanes, wb mixes in blocks, wc tests everything
   with three bells, wd is the frozen falls whose top holds the ice pick, and we is the climb to the summit star: slide to the foot of a fall, then climb it.
   No sign sells a lab square: ringing an area's bell raises the next one. Bonus chests sit where a harder route ends.
   Saved: state.isle.lab = { a: { id: { b: blocks, f: filled holes, g: { cell: 1 } } }, seen: { id: 1 }, cramp, top }. */
const LB = { by: {}, list: [], made: {}, q: [], pan: null, panV: new T.Vector3(), init: false, s: null, rest: null, prev: null, last: [0, 0], pushT: 0, bumpT: 0, moves: [], onR: false, star: null };
const LAB_NEXT = { wa: 'wb', wb: 'wc', wc: 'wd' };
const labS = () => state.isle.lab || (state.isle.lab = { a: {}, seen: {}, cramp: 0, top: 0 });
const labAS = (id) => { const L = labS(); return L.a[id] || (L.a[id] = { b: null, f: [], g: {} }); };
const labCramp = () => !!(state.isle && labS().cramp);
const labC = (M, i) => [M.x0 + (i % LAB_N) + 0.5, M.z0 + Math.floor(i / LAB_N) + 0.5];
const labY = (M, i) => M.lv[i] * LAB_LH;
function labAt(x, z) {
  for (const M of LB.list) { const c = Math.floor(x - M.x0), r = Math.floor(z - M.z0); if (c >= 0 && r >= 0 && c < LAB_N && r < LAB_N) return { M, i: r * LAB_N + c, c, r }; }
  return null;
}

/* the ice pick (Leon, 2026-11-29): it climbs frozen falls and nothing else; on flat ice Pip still slides (state name stays 'cramp') */
ISLE_ICON.crampons = (x) => { x.lineWidth = 3; x.strokeStyle = PAL.ink; x.save(); x.rotate(-0.35);
  x.beginPath(); x.moveTo(-3, -16); x.quadraticCurveTo(-7, 4, -2, 24); x.lineTo(4, 24); x.quadraticCurveTo(0, 4, 4, -16); x.closePath(); x.fillStyle = '#a8774f'; x.fill(); x.stroke();
  x.beginPath(); x.moveTo(-6, 14); x.lineTo(6, 14); x.lineTo(6, 22); x.lineTo(-6, 22); x.closePath(); x.fillStyle = '#e4664a'; x.fill(); x.stroke();
  x.beginPath(); x.moveTo(-24, -10); x.quadraticCurveTo(-8, -24, 10, -20); x.lineTo(16, -22); x.lineTo(14, -14); x.lineTo(6, -13); x.quadraticCurveTo(-8, -16, -20, -6); x.closePath(); x.fillStyle = '#9fd8ef'; x.fill(); x.stroke();
  x.fillStyle = '#9fd8ef'; [-18, -12].forEach((px) => { x.beginPath(); x.moveTo(px, -8 - (px + 18) * 0.4); x.lineTo(px + 1, -1 - (px + 18) * 0.3); x.lineTo(px + 4, -10 - (px + 18) * 0.4); x.closePath(); x.fill(); x.stroke(); });
  x.restore(); };
ISLE_ICON.labreset = (x) => { x.lineWidth = 5; x.strokeStyle = '#2f78a8'; x.beginPath(); x.arc(0, 0, 14, -2.6, 2.2); x.stroke(); x.fillStyle = '#2f78a8'; x.beginPath(); x.moveTo(-15, -15); x.lineTo(-3, -11); x.lineTo(-14, -1); x.closePath(); x.fill(); };

if (ISLE_QUEST || (AREA_BY.wa && AREA_BY.wa.wing)) { /* Pusselön, or the wing north of Winter in the real game */
  Object.keys(LAB_MAPS).forEach((id) => { const A = AREA_BY[id]; if (!A) return; const M = labParse(id, LAB_MAPS[id]); M.A = A; M.x0 = A.cx - LAB_N / 2; M.z0 = A.cz - LAB_N / 2; LB.by[id] = M; });
  /* nothing grows by chance in a lab area: its trees and rocks are drawn on its map */
  ISLE_KEEPS.push((a) => !!LB.by[a.id]);
  ISLE_WALL.push(labWall);
  ISLE_STEPS.push(labStep);
}

/* ---- where Pip may walk ---- */
function labPass(P, Q, cr) {
  const M = Q.M, S = M.S, t = labTile(M, S, Q.i);
  if (labHasBlock(S, Q.i) || (!labWalk(t) && !labIce(t))) return false;
  if (P && P.M === Q.M && P.i === Q.i) return true;
  const lp = P ? labLevels(P.M, P.i, cr) : [0];
  const dx = P ? Q.M.x0 + Q.c - (P.M.x0 + P.c) : 0, dz = P ? Q.M.z0 + Q.r - (P.M.z0 + P.r) : 0, orth = Math.abs(dx) + Math.abs(dz) === 1;
  const d = orth ? (dz < 0 ? 0 : dx > 0 ? 1 : dz > 0 ? 2 : 3) : -1;
  if (labIce(t)) { if (!P) return M.lv[Q.i] === 0; if (Math.abs(dx) > 1 || Math.abs(dz) > 1) return lp.indexOf(M.lv[Q.i]) >= 0; return orth && labLaneOk(t, d) && lp.indexOf(M.lv[Q.i]) >= 0; }
  if (!labMeet(lp, labLevels(M, Q.i, cr))) return false;
  if (P && orth && P.M === Q.M) return labStairOk(M, P.i, Q.i, d, cr);
  return true;
}
function labWall(x, z) {
  if (!LB.list.length || LB.s || LB.rest) return -9;
  const Q = labAt(x, z); if (!Q) return -9;
  const pp = pip.position, P = labAt(pp.x, pp.z), cr = labCramp(); let u = 9;
  for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) { const N = labAt(x + dc, z + dr); if (!N || labPass(P, N, cr)) continue;
    const cx = N.M.x0 + N.c + 0.5, cz = N.M.z0 + N.r + 0.5, ox = Math.abs(x - cx) - 0.5, oz = Math.abs(z - cz) - 0.5;
    u = Math.min(u, Math.hypot(Math.max(ox, 0), Math.max(oz, 0)) + Math.min(Math.max(ox, oz), 0)); }
  return Math.max(-1, -u);
}

/* ---- building an area ---- */
const labRockMat = MAT;
const labGlass = new T.MeshStandardMaterial({ color: '#bfe8ff', roughness: 0.1, metalness: 0.05, transparent: true, opacity: 0.72, emissive: '#3a86b0', emissiveIntensity: 0.25 }); labGlass.userData = { noSnow: 1 };
/* a snow cell a block could reach: within two cells of a block's start or of ice */
function labGrid(M, i) { const c = i % LAB_N, r = Math.floor(i / LAB_N);
  for (let dr = -2; dr <= 2; dr++) for (let dc = -2; dc <= 2; dc++) { const cc = c + dc, rr = r + dr; if (cc < 0 || rr < 0 || cc >= LAB_N || rr >= LAB_N) continue; const j = rr * LAB_N + cc; if (M.start.indexOf(j) >= 0) return true; }
  return false; }
/* the level a snow wall must top: its own, or the highest open ground round it */
function labWallTop(M, i) { const c = i % LAB_N, r = Math.floor(i / LAB_N); let t = M.lv[i];
  for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) { const cc = c + dc, rr = r + dr; if (cc < 0 || rr < 0 || cc >= LAB_N || rr >= LAB_N) continue; const j = rr * LAB_N + cc; if (M.tile[j] !== 'w' && M.tile[j] !== '#') t = Math.max(t, M.tile[j] === 'S' && M.top[j] != null ? M.top[j] : M.lv[j]); }
  return t; }
/* a raised cell (Leon, 2026-11-29: less like solid boxes): an even snow top, and on each side that drops a cliff of
   layered rock bent by a noise of the world position (so neighbouring faces meet without gaps), a rounded snow lip along
   its top, icicles under the lip where the top is ice, a few stones at its foot */
const labRockN = (x, y, z, k) => Math.sin(x * 3.1 + y * 1.7 + k) * 0.5 + Math.sin(z * 2.7 - y * 2.3 + k * 2.1) * 0.35 + Math.sin((x + z) * 5.3 + y * 4.1 + k * 0.7) * 0.15;
function labCliff(M, i, x, z, y, B, I, sd) {
  const t = M.tile[i], h = M.lv[i]; let q = new T.PlaneGeometry(1.0, 1.0, 2, 2); q.rotateX(-Math.PI / 2); q.translate(x, y, z);
  B.push(fac(q, (cx, cy, cz) => tone('#f3f7fb', Math.round(cx * 1.3) * 7.1 + Math.round(cz * 1.3) * 13.7, 0.12), sd));
  for (let d = 0; d < 4; d++) { const j = labNext(i, d), nh = j < 0 ? 0 : M.lv[j]; if (nh >= h && j >= 0) continue; const y0 = (j < 0 ? 0 : nh) * LAB_LH - 0.02, hh = y - y0, ox = LAB_D[d][0] * 0.5, oz = LAB_D[d][1] * 0.5;
    q = new T.PlaneGeometry(1.0, hh, 4, Math.max(3, Math.round(hh * 4))); q.rotateY(Math.atan2(LAB_D[d][0], LAB_D[d][1])); q.translate(x + ox, y0 + hh / 2, z + oz);
    const p = q.attributes.position; for (let v = 0; v < p.count; v++) { const vx = p.getX(v), vy = p.getY(v), vz = p.getZ(v); if (vy > y - 0.03 || vy < y0 + 0.03) continue;
      const n = labRockN(vx, vy, vz, sd * 0.01), out = 0.09 + n * 0.12; p.setXYZ(v, vx + LAB_D[d][0] * out + labRockN(vz, vy, vx, 3) * 0.03, vy + labRockN(vx, vz, vy, 5) * 0.05, vz + LAB_D[d][1] * out + labRockN(vz, vy, vx, 7) * 0.03); }
    B.push(fac(q, (cx, cy, cz, k) => { const band = Math.floor((cy + labRockN(cx, 0, cz, 9) * 0.12) / 0.27); const base = ['#7d8ea2', '#9aaabb', '#6c7d92', '#8a9bb0'][((band % 4) + 4) % 4];
      return hash(k, sd + i) > 0.9 ? tone('#dfe8f0', k, 0.2) : shadeY(base, cy, y0, y, k, 0.35); }, sd + i * 4 + d));
    /* the snow lip along the top edge */
    q = new T.BoxGeometry(d % 2 ? 0.22 : 1.06, 0.16, d % 2 ? 1.06 : 0.22, d % 2 ? 1 : 5, 1, d % 2 ? 5 : 1); jit(q, 0.035, sd + i * 4 + d); q.translate(x + ox * 0.96, y - 0.03, z + oz * 0.96);
    B.push(fac(q, (cx, cy, cz, k) => tone(cy > y - 0.02 ? '#fbfdff' : '#e6eef5', k, 0.12), sd + i));
    if (labIce(t) || t === 'F') { const nI = 1 + Math.floor(hash(i * 4 + d, sd + 11) * 3); for (let k = 0; k < nI; k++) { const s = hash(i * 4 + d + k, sd + 12) - 0.5, ln = 0.14 + hash(i + k, sd + 13) * Math.min(0.42, hh * 0.4);
      q = new T.ConeGeometry(0.035 + hash(k, i) * 0.025, ln, 5); q.rotateX(Math.PI); q.translate(x + ox * 1.08 + (d % 2 ? 0 : s * 0.85), y - 0.1 - ln / 2, z + oz * 1.08 + (d % 2 ? s * 0.85 : 0)); I.push(q); } }
    if (j >= 0 && M.tile[j] === ' ' && hash(i * 4 + d, sd + 21) > 0.6) { q = ico(0.09 + hash(i, sd + 22) * 0.08, 0, sd + i * 4 + d); q.scale(1.3, 0.7, 1.1); q.translate(x + ox * 1.25 + (hash(i, sd + 23) - 0.5) * 0.6 * (d % 2 ? 0 : 1), y0 + 0.05, z + oz * 1.25 + (hash(i, sd + 24) - 0.5) * 0.6 * (d % 2 ? 1 : 0)); B.push(fac(q, (cx, cy, cz, k) => tone(cy > y0 + 0.08 ? '#f2f6fa' : '#8796a8', k, 0.3), sd + i)); } }
}
/* a rock or chest standing out in the ice: the ice runs on under it, so it does not sit on a square of snow */
function labOnIce(M, i) { const t = M.tile[i]; if (t !== '#' && t !== 'C') return false; let n = 0; for (let d = 0; d < 4; d++) { const j = labNext(i, d); if (j >= 0 && labIce(M.tile[j]) && M.lv[j] === M.lv[i]) n++; } return n >= 2; }
function labIceTex(M, L) {
  const P = 48, c = document.createElement('canvas'); c.width = c.height = LAB_N * P; const x = c.getContext('2d'), S = M.S;
  for (let i = 0; i < LAB_N * LAB_N; i++) { const t = M.tile[i]; if (M.lv[i] !== L) continue; const px = (i % LAB_N) * P, pz = Math.floor(i / LAB_N) * P;
    if (!labIce(t) && !labOnIce(M, i)) continue;
    x.fillStyle = labIce(t) && t !== '.' ? '#a8d8ee' : '#bfe5f5'; x.fillRect(px, pz, P, P); }
  /* one sheet of ice, not tiles: soft light and dark patches, long hairline cracks, frost where it meets snow (painted only over the ice) */
  x.globalCompositeOperation = 'source-atop';
  for (let k = 0; k < 90; k++) { const cx = hash(k, 3710 + L) * c.width, cz = hash(k, 3711 + L) * c.height, r = 30 + hash(k, 3712) * 110, lt = hash(k, 3713) > 0.45;
    const g = x.createRadialGradient(cx, cz, 0, cx, cz, r); g.addColorStop(0, lt ? 'rgba(240,252,255,.45)' : 'rgba(90,160,200,.22)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(cx - r, cz - r, 2 * r, 2 * r); }
  x.lineCap = 'round';
  for (let k = 0; k < 46; k++) { let cx = hash(k, 3720 + L) * c.width, cz = hash(k, 3721 + L) * c.height, a = hash(k, 3722) * 6.28; x.strokeStyle = k % 3 ? 'rgba(255,255,255,.75)' : 'rgba(70,140,180,.35)'; x.lineWidth = k % 3 ? 1.4 : 1.1; x.beginPath(); x.moveTo(cx, cz);
    for (let s = 0; s < 6; s++) { a += (hash(k * 7 + s, 3723) - 0.5) * 1.1; cx += Math.cos(a) * (10 + hash(k + s, 3724) * 22); cz += Math.sin(a) * (10 + hash(k + s, 3725) * 22); x.lineTo(cx, cz);
      if (hash(k + s, 3726) > 0.7) { const b = a + (hash(k + s, 3727) > 0.5 ? 0.9 : -0.9); x.moveTo(cx, cz); x.lineTo(cx + Math.cos(b) * 12, cz + Math.sin(b) * 12); x.moveTo(cx, cz); } }
    x.stroke(); }
  for (let i = 0; i < LAB_N * LAB_N; i++) { const t = M.tile[i]; if (M.lv[i] !== L || !labIce(t)) continue; const px = (i % LAB_N) * P, pz = Math.floor(i / LAB_N) * P;
    [0, 1, 2, 3].forEach((d) => { const j = labNext(i, d); if (j >= 0 && (labIce(M.tile[j]) || labOnIce(M, j)) && M.lv[j] === L) return;
      const fx = d === 1 ? px + P : px, fz = d === 2 ? pz + P : pz, gx = d === 1 ? -1 : d === 3 ? 1 : 0, gz = d === 2 ? -1 : d === 0 ? 1 : 0, w = 13;
      const g = x.createLinearGradient(fx + (d === 1 ? 0 : 0), fz, fx + gx * w, fz + gz * w); if (d % 2) { const g2 = x.createLinearGradient(fx, 0, fx + gx * w, 0); g2.addColorStop(0, 'rgba(250,253,255,.95)'); g2.addColorStop(1, 'rgba(250,253,255,0)'); x.fillStyle = g2; x.fillRect(Math.min(fx, fx + gx * w), pz, w, P); }
      else { const g2 = x.createLinearGradient(0, fz, 0, fz + gz * w); g2.addColorStop(0, 'rgba(250,253,255,.95)'); g2.addColorStop(1, 'rgba(250,253,255,0)'); x.fillStyle = g2; x.fillRect(px, Math.min(fz, fz + gz * w), P, w); } }); }
  x.globalCompositeOperation = 'source-over';
  for (let i = 0; i < LAB_N * LAB_N; i++) { const t = M.tile[i]; if (M.lv[i] !== L) continue; const px = (i % LAB_N) * P, pz = Math.floor(i / LAB_N) * P;
    if (!labIce(t)) { /* where blocks are pushed about, faint squares on the snow show the rows and columns they move along */
      if (M.start.length && (t === ' ' || t === 'b' || t === 'R') && labGrid(M, i)) { x.strokeStyle = 'rgba(60,100,140,.55)'; x.lineWidth = 3; x.setLineDash([10, 6]); x.strokeRect(px + 3, pz + 3, P - 6, P - 6); x.setLineDash([]); } continue; }
    /* lanes: two deep grooves along the way they go */
    x.strokeStyle = 'rgba(40,110,150,.55)'; x.lineWidth = 4;
    if (t === '-' || t === '+') [0.32, 0.68].forEach((f) => { x.beginPath(); x.moveTo(px, pz + P * f); x.lineTo(px + P, pz + P * f); x.stroke(); });
    if (t === '|' || t === '+') [0.32, 0.68].forEach((f) => { x.beginPath(); x.moveTo(px + P * f, pz); x.lineTo(px + P * f, pz + P); x.stroke(); });
    const a = labArrow(t); if (a !== undefined) { x.save(); x.translate(px + P / 2, pz + P / 2); x.rotate(a * Math.PI / 2); x.fillStyle = 'rgba(255,255,255,.92)'; x.strokeStyle = 'rgba(40,110,150,.8)'; x.lineWidth = 3;
      [-9, 7].forEach((oy) => { x.beginPath(); x.moveTo(-14, oy + 10); x.lineTo(0, oy - 4); x.lineTo(14, oy + 10); x.lineTo(14, oy + 16); x.lineTo(0, oy + 3); x.lineTo(-14, oy + 16); x.closePath(); x.fill(); x.stroke(); }); x.restore(); } }
  const m = new T.MeshStandardMaterial({ map: new T.CanvasTexture(c), transparent: true, alphaTest: 0.05, roughness: 0.12, metalness: 0.12, emissive: '#2f6f8c', emissiveIntensity: 0.22 }); m.userData = { noSnow: 1 };
  const q = new T.PlaneGeometry(LAB_N, LAB_N, LAB_N * 2, LAB_N * 2); q.rotateX(-Math.PI / 2); const sheet = new T.Mesh(q, m); sheet.position.set(M.x0 + LAB_N / 2, L * LAB_LH + (L ? 0.025 : 0.08), M.z0 + LAB_N / 2); sheet.receiveShadow = true; return sheet;
}
function labBlockMesh(M, k) { const g = pbMesh('ice', k + 7); sc.add(g); return g; }
function labBuild(M, fresh) {
  const g = new T.Group(); sc.add(g); M.g = g; const B = [], I = [], N = LAB_N, sd = 7000 + Object.keys(LAB_MAPS).indexOf(M.id) * 300;
  for (let i = 0; i < N * N; i++) { const t = M.tile[i], h = M.lv[i], [x, z] = labC(M, i), y = h * LAB_LH; let q;
    if (t !== ' ' || h || (M.start.length && labGrid(M, i))) lookFoot(x, z, 0.55, 0.55);
    /* a raised cell: a block of snow-capped rock */
    if (h) labCliff(M, i, x, z, y, B, I, sd);
    if (t === 'S') { const d = M.up[i]; for (let s = 0; s < 3; s++) { const hh = (s + 1) / 3 * LAB_LH; q = new T.BoxGeometry(d % 2 ? 1 / 3 : 0.98, hh, d % 2 ? 0.98 : 1 / 3); const o = -0.5 + (s + 0.5) / 3, ox = d === 1 ? o : d === 3 ? -o : 0, oz = d === 2 ? o : d === 0 ? -o : 0; q.translate(x + ox, y + hh / 2, z + oz);
      B.push(fac(q, (cx, cy, cz, k) => (cy > y + hh - 0.02 ? tone('#f0f5fa', k, 0.15) : tone('#c3d0dc', k, 0.3)), sd + i * 3 + s)); } }
    if (t === 'F') { const d = M.up[i], ex = d === 1 ? 0.42 : d === 3 ? -0.42 : 0, ez = d === 2 ? 0.42 : d === 0 ? -0.42 : 0; const fh = (M.top[i] - h) * LAB_LH; q = new T.BoxGeometry(d % 2 ? 0.2 : 0.96, fh + 0.06, d % 2 ? 0.96 : 0.2, 1, M.top[i] - h, 1); q.translate(x + ex, y + fh / 2, z + ez); I.push(q);
      for (let k = 0; k < 4; k++) { q = new T.ConeGeometry(0.06, 0.32 + hash(k, i) * 0.2, 5); q.rotateX(Math.PI); const s = (k + 0.5) / 4 - 0.5; q.translate(x + ex * 0.8 + (d % 2 ? 0 : s * 0.8), y + fh - 0.2, z + ez * 0.8 + (d % 2 ? s * 0.8 : 0)); I.push(q); } }
    if (t === 'w') { /* a wall of packed snow: joined to its neighbours, with a soft rounded top */
      /* it stands up above any higher ground next to it, so from up there it still reads as a wall that stops you, not a drop */
      /* one long drift, not a row of boxes: joined cells share edges, the top rolls with a noise of the world position, open sides are rounded off */
      const wt = labWallTop(M, i), nb = (d) => { const j = labNext(i, d); return j >= 0 && M.tile[j] === 'w' && labWallTop(M, j) === wt; }, x0 = nb(3) ? -0.5 : -0.44, x1 = nb(1) ? 0.5 : 0.44, z0 = nb(0) ? -0.5 : -0.44, z1 = nb(2) ? 0.5 : 0.44, wh = (wt - h) * LAB_LH + 0.52;
      q = new T.BoxGeometry(x1 - x0, wh, z1 - z0, 4, 3, 4); q.translate(x + (x0 + x1) / 2, y + wh / 2, z + (z0 + z1) / 2);
      const p = q.attributes.position, top = y + wh;
      for (let v = 0; v < p.count; v++) { let vx = p.getX(v), vy = p.getY(v), vz = p.getZ(v); const ex = (vx < x + x0 + 0.01 && !nb(3)) || (vx > x + x1 - 0.01 && !nb(1)), ez = (vz < z + z0 + 0.01 && !nb(0)) || (vz > z + z1 - 0.01 && !nb(2));
        if (vy > top - 0.01) { vy += labRockN(vx * 1.3, 0, vz * 1.3, 11) * 0.09 + 0.04; if (ex || ez) { vy -= 0.16; vx += ex ? (vx < x ? 0.07 : -0.07) : 0; vz += ez ? (vz < z ? 0.07 : -0.07) : 0; } }
        else if (vy > y + 0.01 && (ex || ez)) { const o = labRockN(vx, vy * 2, vz, 13) * 0.05; vx += ex ? (vx < x ? -o : o) : 0; vz += ez ? (vz < z ? -o : o) : 0; }
        p.setXYZ(v, vx, vy, vz); }
      B.push(fac(q, (cx, cy, cz, k) => (cy > top - 0.2 ? tone('#fbfdff', Math.round(cx * 3) + Math.round(cz * 3) * 7, 0.1) : shadeY('#e3ecf5', cy, y, top, k, 0.2)), sd + i));
      if (hash(i, sd + 4) > 0.72) { q = ico(0.22, 1, sd + i * 2); q.scale(1.4, 0.45, 1.2); q.translate(x + (hash(i, sd + 5) - 0.5) * 0.4, top + 0.02, z + (hash(i, sd + 6) - 0.5) * 0.4); B.push(fac(q, (cx, cy, cz, k) => tone('#ffffff', k, 0.12), sd + i * 2)); } }
    if (t === '#') { q = ROCK_GEOS[i % 3].clone(); q.scale(0.82, 0.95, 0.82); q.rotateY(hash(i, 3640) * 6.28); q.translate(x, y, z); B.push(q); q = ico(0.24, 1, 3650 + i); q.scale(1.1, 0.35, 1.0); q.translate(x, y + 0.66, z); B.push(fac(q, (cx, cy, cz, k) => tone('#ffffff', k, 0.2), 3650 + i)); }
    /* a lane keeps to its way: low ridges of packed snow along both sides */
    if (t === '-' || t === '|') for (const s of [-1, 1]) { const ox = t === '|' ? s * 0.47 : 0, oz = t === '-' ? s * 0.47 : 0; q = new T.BoxGeometry(t === '-' ? 1.0 : 0.14, 0.17, t === '-' ? 0.14 : 1.0, 3, 1, 3); jit(q, 0.02, sd + i); q.translate(x + ox, y + 0.1, z + oz); B.push(fac(q, (cx, cy, cz, k) => tone('#ffffff', k, 0.15), sd + i)); }
    if (t === '+') for (const [ox, oz] of [[-0.43, -0.43], [0.43, -0.43], [0.43, 0.43], [-0.43, 0.43]]) { q = new T.CylinderGeometry(0.08, 0.1, 0.24, 6); q.translate(x + ox, y + 0.12, z + oz); B.push(fac(q, (cx, cy, cz, k) => tone('#ffffff', k, 0.15), sd + i)); }
  }
  const bm = merged(B.map((p) => (p.index ? p.toNonIndexed() : p)), MAT, g); if (bm && bm.isMesh) { bm.castShadow = true; bm.receiveShadow = true; }
  if (I.length) { const im = merged(I.map((p) => (p.index ? p.toNonIndexed() : p)), labGlass, g); if (im && im.isMesh) im.renderOrder = 2; }
  /* the ice, one sheet for each level that has some */
  [0, 1, 2, 3].forEach((L) => { if (M.tile.some((t, i) => (labIce(t) || M.start.length) && M.lv[i] === L)) g.add(labIceTex(M, L)); });
  /* open water in the ice, and the patch that freezes over it */
  M.water = {}; M.holes.forEach((i) => { const [x, z] = labC(M, i), w = new T.Mesh(new T.BoxGeometry(0.96, 0.05, 0.96), pbWaterMat); w.position.set(x, labY(M, i) + 0.02, z); g.add(w); const p = new T.Mesh(new T.BoxGeometry(0.98, 0.06, 0.98), pbIceMat); p.position.set(x, labY(M, i) + 0.05, z); p.visible = false; g.add(p); M.water[i] = { w, p }; });
  labHolesShow(M);
  /* the things on the map */
  M.nodes.forEach(([i, k], q) => { const [x, z] = labC(M, i), n = makeNode(k, x, z, sd + 100 + q); n.g.position.y = labY(M, i); n.lab = 1; if (fresh) { n.pop = 0.001; n.g.scale.setScalar(0.01); } });
  M.bells = M.goals.map((i) => labBell(M, i));
  M.chests.forEach((i, k) => { const idx = 'lab-' + M.id + '-' + k; if (state.isle.chests[idx]) { M.tile[i] = ' '; return; } const [x, z] = labC(M, i), loot = (M.D.loot && M.D.loot[k]) || { coin: 30, crystal: 4 }, c = makeChest(x, z, loot, idx); c.g.position.y = labY(M, i); c.ring.position.y = labY(M, i + LAB_N) + 0.035; });
  M.reset.forEach((i) => { const [x, z] = labC(M, i), y = labY(M, i); const q = new T.CylinderGeometry(0.42, 0.46, 0.12, 14); q.translate(x, y + 0.06, z); const m = new T.Mesh(fac(q, (cx, cy, cz, k) => tone('#9fb7cc', k, 0.25), sd + 90), MAT); g.add(m); const sp = isleSprite(isleBubbleFree('labreset'), 0.8); sp.position.set(x, y + 1.0, z); g.add(sp); });
  if (M.crampons >= 0 && !labCramp()) M.kit = labCrampKit(M);
  if (M.summit >= 0) M.peak = labSummit(M);
  labBlocksShow(M);
  if (fresh) { g.scale.y = 0.01; M.pop = 0.001; }
}
function labHolesShow(M) { Object.keys(M.water).forEach((k) => { const W = M.water[k], f = M.S.filled.indexOf(+k) >= 0; W.w.visible = !f; W.p.visible = f; }); }
function labBlocksShow(M) { (M.bm || []).forEach((m) => sc.remove(m)); M.bm = M.S.blocks.map((i, k) => { const m = labBlockMesh(M, k); const [x, z] = labC(M, i); m.position.set(x, labY(M, i), z); m.userData.cell = i; return m; }); }
function labBell(M, i) {
  const [x, z] = labC(M, i), g = new T.Group(); g.position.set(x, labY(M, i), z); sc.add(g); const L = [];
  [-0.42, 0.42].forEach((dx, k) => { const q = new T.CylinderGeometry(0.07, 0.09, 1.7, 6); q.translate(dx, 0.85, 0); L.push(fac(q, (cx, cy, cz, kk) => tone('#7a5638', kk, 0.3), 9200 + k)); });
  { const q = new T.BoxGeometry(1.1, 0.12, 0.14); q.translate(0, 1.7, 0); L.push(fac(q, (cx, cy, cz, kk) => tone('#6a4a30', kk, 0.3), 9203)); }
  { const q = ico(0.3, 1, 9204); q.scale(2.0, 0.5, 1.2); q.translate(0, 1.8, 0); L.push(fac(q, (cx, cy, cz, kk) => tone('#f6faff', kk, 0.3), 9204)); }
  merged(L.map((p) => (p.index ? p.toNonIndexed() : p)), MAT, g);
  const bell = new T.Group(); bell.position.y = 1.64; g.add(bell);
  const pts = [[0.04, 0], [0.16, -0.05], [0.2, -0.22], [0.24, -0.42], [0.31, -0.52], [0.3, -0.56], [0, -0.56]].map(([a, b]) => new T.Vector2(a, b));
  const bmesh = new T.Mesh(new T.LatheGeometry(pts, 14), new T.MeshStandardMaterial({ color: '#c9933a', roughness: 0.35, metalness: 0.6, side: T.DoubleSide })); bmesh.castShadow = true; bell.add(bmesh);
  const cl = new T.Mesh(new T.SphereGeometry(0.06, 8, 6), new T.MeshStandardMaterial({ color: '#5a4a3a' })); cl.position.y = -0.5; bell.add(cl);
  return { i, g, bell, swing: 0, t: 0 };
}
function labCrampKit(M) {
  const i = M.crampons, [x, z] = labC(M, i), g = new T.Group(); g.position.set(x, labY(M, i), z); sc.add(g);
  const q = new T.CylinderGeometry(0.34, 0.42, 0.7, 8); q.translate(0, 0.35, 0); g.add(new T.Mesh(fac(q, (cx, cy, cz, k) => tone('#b9c7d4', k, 0.3), 9400), MAT));
  const sp = isleSprite(isleBubbleFree('crampons'), 1.0); sp.position.y = 1.45; g.add(sp);
  const glow = hollowGlow(hollowGlowTex('#bfe8ff', 'rgba(120,200,255,.25)'), 2.2, 0.6); glow.position.y = 1.2; g.add(glow);
  return { g, sp };
}
function labSummit(M) {
  const i = M.summit, [x, z] = labC(M, i), g = new T.Group(); g.position.set(x, labY(M, i), z); sc.add(g);
  const q = new T.CylinderGeometry(0.5, 0.62, 0.5, 10); q.translate(0, 0.25, 0); g.add(new T.Mesh(fac(q, (cx, cy, cz, k) => tone('#d9e3ec', k, 0.25), 9500), MAT));
  const st = isleSprite(isleBubbleFree('star'), 1.4); st.position.y = 1.7; g.add(st);
  const glow = hollowGlow(hollowGlowTex('#fff1a8', 'rgba(255,220,120,.3)'), 3.2, labS().top ? 0.9 : 0.4); glow.position.y = 1.6; g.add(glow);
  return { g, st, glow };
}

/* ---- moving ---- */
function labRaise(id) { if (id && AREA_BY[id] && !HAS[id] && !LB.q.includes(id)) LB.q.push(id); }
function labSaveArea(M) { const A = labAS(M.id); A.b = M.S.blocks.slice(); A.f = M.S.filled.slice(); save(); }
function labPts(M, path) { return path.map((i) => [...labC(M, i), labY(M, i)]); }
function labGo(M, R, d) { /* Pip sets off along a slide */
  LB.s = { M, pts: labPts(M, R.path), k: 1, d, end: R.end, bump: R.bump, y0: pip.position.y }; LB.rest = null; work = null;
  Snd.play('whoosh', { gain: 0.3, f: 520 });
}
function labPush(M, b, R) {
  const k = M.bm.findIndex((m) => m.userData.cell === b), m = M.bm[k]; labApplyPush(M.S, b, R); labSaveArea(M);
  if (m) { m.userData.cell = R.fill >= 0 ? -1 : R.end; LB.moves.push({ M, m, pts: labPts(M, R.path), k: 1, fill: R.fill, bump: R.bump }); }
  Snd.play('scrape', { gain: 0.35 }); Snd.play('whoosh', { gain: 0.22, f: 380 });
}
function labReset(M) {
  const st = labState(M); if (st.blocks.join() === M.S.blocks.slice().sort((a, b) => a - b).join() && !M.S.filled.length) return;
  M.S.blocks.forEach((i) => { const [x, z] = labC(M, i); smokePuff(x, labY(M, i) + 0.5, z, '#eef6ff'); });
  M.S.blocks = st.blocks; M.S.filled = []; labHolesShow(M); labBlocksShow(M); labSaveArea(M); Snd.play('pop', { gain: 0.4, f: 420 });
  M.S.blocks.forEach((i) => { const [x, z] = labC(M, i); smokePuff(x, labY(M, i) + 0.5, z, '#eef6ff'); });
}
const labDir = (ix, iz) => (Math.abs(ix) > Math.abs(iz) ? (ix > 0 ? 1 : 3) : iz > 0 ? 2 : 0);
function labRing(M, B) {
  B.t = 2.4; B.swing = 1; Snd.play('bell', { gain: 0.6, f: 'G4' }); const [x, z] = labC(M, B.i); burst(x, labY(M, B.i) + 1.9, z, 6);
  const G = labAS(M.id).g; if (G[B.i]) return; G[B.i] = 1; LB.xp = (LB.xp || 0) + 15; save(); /* the star comes after the look at the new area */
  if (M.goals.every((i) => G[i])) { Snd.play('secret', { gain: 0.6 }, 0.5); labRaise(LAB_NEXT[M.id]); }
  else { Snd.play('sparkle', { gain: 0.45 }); xpGain(LB.xp); LB.xp = 0; }
}
function labStep(dt) {
  if (!state.isle || inCave) return; const pp = pip.position, L = labS();
  if (!LB.init) { LB.init = true; Object.keys(LAB_NEXT).forEach((id) => { const M = LB.by[id]; if (M && HAS[id] && M.goals.every((i) => labAS(id).g[i])) labRaise(LAB_NEXT[id]); }); if (L.cramp) labRaise('we'); }
  /* an area that has risen gets its map laid on it */
  for (const id in LB.by) { const M = LB.by[id]; if (HAS[id] && !LB.made[id] && !rising) { LB.made[id] = 1; const A = labAS(id);
    M.S = { blocks: A.b ? A.b.slice() : M.start.slice(), filled: A.f ? A.f.slice() : [] }; labBuild(M, !!LB.fresh); LB.list.push(M); } }
  LB.fresh = true;
  LB.list.forEach((M) => { if (M.pop) { M.pop = Math.min(1, M.pop + dt * 1.5); M.g.scale.y = M.pop; if (M.pop >= 1) M.pop = 0; } });
  /* the rise queue (Leon 2026-11-29: show where the new area rises): the camera pulls back, flies to the area, comes in close,
     the area rises in view, then the camera goes back the same way. Pip waits meanwhile. */
  if (LB.q.length && !rising && !building && !LB.pan) { const id = LB.q.shift(), A = AREA_BY[id]; if (A && !HAS[id]) { LB.pan = { id, A, t: 0, ph: 0, x0: pp.x, z0: pp.z, hold: 0 }; Snd.play('whoosh', { gain: 0.35, f: 300 }); } }
  if (LB.pan) { const P = LB.pan, A = P.A, sm = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); }; P.t += dt; let f = 0, zm = 1;
    if (P.ph === 0) { /* out, across, in */ const t = P.t; zm = 1 + 0.9 * sm(t / 1.0) - 0.5 * sm((t - 2.4) / 0.9); f = sm((t - 0.9) / 1.5);
      if (t >= 3.3) { P.ph = 1; P.t = 0; Snd.play('secret', { gain: 0.6 }); areaRise(A); } }
    else if (P.ph === 1) { /* watch it rise and fill */ f = 1; zm = 1.4; if (!rising && LB.made[P.id]) { P.hold += dt; if (P.hold > 1.4) { P.ph = 2; P.t = 0; } } }
    else { /* and back to Pip */ const t = P.t; zm = 1.4 + 0.5 * sm(t / 0.8) - 0.9 * sm((t - 2.0) / 0.9); f = 1 - sm((t - 0.6) / 1.4); if (t >= 2.9) { LB.pan = null; } }
    if (!LB.pan && LB.xp) { xpGain(LB.xp); LB.xp = 0; }
    LB.panV.set(P.x0 + (A.cx - P.x0) * f, 0, P.z0 + (A.cz - P.z0) * f); LB.panV.zoom = zm;
    if (LB.pan) { target.set(pp.x, 0, pp.z); return; } }
  /* blocks on the move */
  for (let q = LB.moves.length - 1; q >= 0; q--) { const V = LB.moves[q], m = V.m, to = V.pts[V.k], dx = to[0] - m.position.x, dz = to[1] - m.position.z, d = Math.hypot(dx, dz), st = 7 * dt;
    m.position.y += (to[2] - m.position.y) * Math.min(1, dt * 14);
    if (d <= st) { m.position.x = to[0]; m.position.z = to[1]; V.k++; if (V.k >= V.pts.length) { m.position.y = to[2]; LB.moves.splice(q, 1);
      if (V.fill >= 0) { V.sink = 1; Snd.play('splash', { gain: 0.5 }); splash(to[0], to[2] + 0.2, to[1], 10); sc.remove(m); const M = V.M; M.bm = M.bm.filter((x) => x !== m); labHolesShow(M); burst(to[0], to[2] + 0.4, to[1], 8); }
      else { Snd.play('tock', { gain: 0.35, f: 260 }); splash(to[0], to[2] + 0.2, to[1], 4); } } }
    else { m.position.x += dx / d * st; m.position.z += dz / d * st; } }
  /* the bells: Pip can't walk into one; touching it rings it */
  LB.list.forEach((M) => (M.bells || []).forEach((B) => { const [x, z] = labC(M, B.i); if (Math.abs(pp.y - labY(M, B.i)) < 0.4) { hollowPush(pp, x, z, 0.42); if (Math.hypot(pp.x - x, pp.z - z) < 1.15 && B.t <= 0) labRing(M, B); }
    B.t -= dt; B.swing = Math.max(0, B.swing - dt * 0.5); B.bell.rotation.x = Math.sin(time * 9) * 0.45 * B.swing; }));
  /* the crampons and the summit */
  LB.list.forEach((M) => {
    if (M.kit) { M.kit.sp.position.y = 1.45 + (reduced ? 0 : Math.sin(time * 2) * 0.08); const [x, z] = labC(M, M.crampons);
      if (Math.hypot(pp.x - x, pp.z - z) < 0.9 && Math.abs(pp.y - labY(M, M.crampons)) < 0.5) { L.cramp = 1; save(); sc.remove(M.kit.g); M.kit = null; foundIt('crampons'); xpGain(40); labRaise('we'); } }
    if (M.peak) { const [x, z] = labC(M, M.summit); M.peak.st.position.y = 1.7 + (reduced ? 0 : Math.sin(time * 1.6) * 0.1); hollowPush(pp, x, z, 0.5);
      if (!L.top && Math.hypot(pp.x - x, pp.z - z) < 1.0 && Math.abs(pp.y - labY(M, M.summit)) < 0.5) { L.top = 1; M.peak.glow.material.opacity = 0.9; Snd.play('fanfare', { gain: 0.7 }); burst(x, labY(M, M.summit) + 2, z, 26);
        state.isle.store.coin = (state.isle.store.coin || 0) + 100; xpGain(60); invDirty = true; const sp = new T.Sprite(new T.SpriteMaterial({ map: hamGiftTex('coin', 100), transparent: true, depthWrite: false })); sp.scale.set(1.5, 0.75, 1); sp.position.set(x, labY(M, M.summit) + 2.4, z); sc.add(sp); FD.floats.push({ sp, t: 0, y: 0 }); save(); } }
  });
  /* an opened chest leaves plain snow where it stood (Leon 2026-11-29: it was an invisible wall) */
  LB.list.forEach((M) => M.chests.forEach((i, k) => { if (M.tile[i] === 'C' && state.isle.chests['lab-' + M.id + '-' + k]) M.tile[i] = ' '; }));
  /* the map lifts its cloud once Pip has set foot on an area */
  if (LB.list.length) { const H = labAt(pp.x, pp.z); if (H && !L.seen[H.M.id]) { L.seen[H.M.id] = 1; save(); } }
  LB.bumpT -= dt;
  if (LB.s) { labSlideStep(dt); return; }
  if (LB.moves.length) { target.set(pp.x, 0, pp.z); return; } /* Pip waits while a block slides */
  const P = labAt(pp.x, pp.z), cr = labCramp();
  if (!P) { LB.rest = null; LB.prev = null; if (pp.y && !MS.list.length) pp.y = Math.max(0, pp.y - dt * 4); LB.last = [pp.x, pp.z]; return; }
  const M = P.M, S = M.S, t = labTile(M, S, P.i); let ix = target.x - pp.x, iz = target.z - pp.z;
  /* the way the stick (or a tap) leans, not the target: that is kept off a block's cell, so leaning on a block would read as standing still */
  if (PAIM.on) { ix = PAIM.x; iz = PAIM.z; } else if (PAIM.tap && Math.hypot(PAIM.tx - target.x, PAIM.tz - target.z) > 0.1 && Math.hypot(PAIM.tx - pp.x, PAIM.tz - pp.z) < 2.2) { ix = PAIM.tx - pp.x; iz = PAIM.tz - pp.z; }
  const push = Math.hypot(ix, iz) > 0.15 && !enSleep;
  if (LB.rest && (LB.rest.M !== M || LB.rest.i !== P.i)) LB.rest = null; /* carried off (sleep, a travel mat) */
  if (labIce(t)) {
    if (!LB.rest) { /* just stepped on: the slide goes on the way Pip came */
      let d; const Pv = LB.prev;
      if (Pv && Pv.M === M && Math.abs(Pv.c - P.c) + Math.abs(Pv.r - P.r) === 1) d = Pv.r > P.r ? 0 : Pv.c < P.c ? 1 : Pv.r < P.r ? 2 : 3;
      else d = labDir(pp.x - LB.last[0], pp.z - LB.last[1]);
      if (!labLaneOk(t, d)) { if (Pv) { const [bx, bz] = labC(Pv.M, Pv.i); pp.x = bx; pp.z = bz; target.set(bx, 0, bz); } return; }
      const a = labArrow(t), R = labRun(M, S, P.i, a === undefined ? d : a, false);
      if (R.end === P.i) { const [cx, cz] = labC(M, P.i); pp.x = cx; pp.z = cz; pp.y = labY(M, P.i); LB.rest = { M, i: P.i }; target.set(cx, 0, cz); if (R.bump >= 0) Snd.play('tock', { gain: 0.35, f: 320 }); return; }
      labGo(M, R, R.d); labSlideStep(dt); return;
    }
    const [cx, cz] = labC(M, P.i); pp.x = cx; pp.z = cz; pp.y = labY(M, P.i);
    if (!push) { target.set(cx, 0, cz); return; }
    const d = labDir(ix, iz), R = labMove(M, S, P.i, d, cr); target.set(cx, 0, cz); pip.rotation.y = Math.atan2(LAB_D[d][0], LAB_D[d][1]);
    if (!R) { if (LB.bumpT <= 0) { LB.bumpT = 0.5; Snd.play('tock', { gain: 0.25, f: 220 }); } return; }
    if (R.push !== undefined) { labPush(M, R.push, R.R); return; }
    labGo(M, { path: R.path, end: R.to, bump: R.bump }, d); return;
  }
  LB.rest = null;
  /* on snow: the height of the ground (a stair climbs across its cell) */
  let ty = labY(M, P.i); if ((t === 'S' || (t === 'F' && cr)) && M.up[P.i] >= 0) { const d = M.up[P.i], fx = pp.x - (M.x0 + P.c), fz = pp.z - (M.z0 + P.r), f = d === 0 ? 1 - fz : d === 1 ? fx : d === 2 ? fz : 1 - fx; ty += clamp(f, 0, 1) * (M.top[P.i] - M.lv[P.i]) * LAB_LH; }
  pp.y += (ty - pp.y) * Math.min(1, dt * 14); if (Math.abs(ty - pp.y) < 0.01) pp.y = ty;
  /* pushing a block: lean on it a moment */
  if (push) { const d = labDir(ix, iz), n = labNext(P.i, d);
    if (n >= 0 && labHasBlock(S, n)) { const [bx, bz] = labC(M, n), along = Math.abs((bx - pp.x) * LAB_D[d][0] + (bz - pp.z) * LAB_D[d][1]), side = Math.abs((bx - pp.x) * LAB_D[d][1] - (bz - pp.z) * LAB_D[d][0]);
      if (along < 1.2 && side < 0.8) { /* lined up enough: draw Pip onto the block's row (or column) so a joystick held a little off does not slip round it */
        const k = Math.min(1, dt * 10); if (LAB_D[d][0]) { pp.z += (bz - pp.z) * k; target.z = bz; } else { pp.x += (bx - pp.x) * k; target.x = bx; } }
      if (along < 1.2 && side < 0.8) { LB.pushT += dt; if (LB.pushT > 0.22) { LB.pushT = -0.25; const R = labMove(M, S, P.i, d, cr); if (R && R.push !== undefined) { PAIM.tap = 0; labPush(M, R.push, R.R); } else Snd.play('tock', { gain: 0.25, f: 220 }); } } else LB.pushT = 0; }
    else LB.pushT = 0; } else LB.pushT = 0;
  /* the reset stone */
  const onR = t === 'R'; if (onR && !LB.onR) labReset(M); LB.onR = onR;
  LB.prev = P; LB.last = [pp.x, pp.z];
}
function labSlideStep(dt) {
  const S = LB.s, pp = pip.position, M = S.M, to = S.pts[S.k], fr = S.pts[S.k - 1], dx = to[0] - pp.x, dz = to[1] - pp.z, d = Math.hypot(dx, dz), st = 7 * dt;
  if (to[2] < fr[2]) { const f = 1 - clamp(d, 0, 1); pp.y = fr[2] + (to[2] - fr[2]) * f * f + Math.sin(f * Math.PI) * 0.35; } else pp.y = to[2];
  if (d <= st) { pp.x = to[0]; pp.z = to[1]; pp.y = to[2]; if (to[2] < fr[2]) { Snd.play('pop', { gain: 0.35, f: 300 }); splash(pp.x, pp.y + 0.2, pp.z, 5); } S.k++;
    if (S.k >= S.pts.length) { LB.s = null; const t = labTile(M, M.S, S.end); LB.rest = labIce(t) ? { M, i: S.end } : null; LB.prev = { M, i: S.end, c: S.end % LAB_N, r: Math.floor(S.end / LAB_N) };
      if (S.bump >= 0) { Snd.play('tock', { gain: 0.4, f: 320 }); splash(pp.x + LAB_D[S.d][0] * 0.4, pp.y + 0.3, pp.z + LAB_D[S.d][1] * 0.4, 4); } } }
  else { pp.x += dx / d * st; pp.z += dz / d * st; pip.rotation.y = Math.atan2(dx, dz); }
  target.set(pp.x, 0, pp.z); LB.last = [pp.x, pp.z];
}

/* ---- the clouds on the map: every lab area Pip has not set foot on ---- */
function questClouds(x) {
  if (!LB.list.length && !Object.keys(LB.by).length || !state.isle) return; const S = labS().seen;
  AREAS.forEach((A) => { if (!LB.by[A.id] || S[A.id]) return;
    const [px, pz] = mapXY(A.cx, A.cz), r = areaHalf(A) * MP.S;
    x.save(); x.beginPath(); x.rect(px - r - 6, pz - r - 6, 2 * r + 12, 2 * r + 12); x.clip();
    x.fillStyle = '#eef3f9'; x.beginPath(); x.roundRect(px - r + 4, pz - r + 4, 2 * r - 8, 2 * r - 8, 18); x.fill();
    x.fillStyle = 'rgba(80,100,130,.25)'; for (let k = 0; k < 11; k++) { const cx = px + (hash(k, 9800 + A.i) - 0.5) * r * 1.5, cz = pz + (hash(k, 9801 + A.j) - 0.5) * r * 1.5 + 6; x.beginPath(); x.arc(cx, cz, r * 0.45, 0, 7); x.fill(); }
    x.fillStyle = '#f4f7fb'; for (let k = 0; k < 11; k++) { const cx = px + (hash(k, 9800 + A.i) - 0.5) * r * 1.5, cz = pz + (hash(k, 9801 + A.j) - 0.5) * r * 1.5; x.beginPath(); x.arc(cx, cz, r * 0.45, 0, 7); x.fill(); }
    x.restore(); });
}
