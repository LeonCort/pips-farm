/* ---------- the farm fields (Leon 2026-12-13 evening, step 5 of "your own village and a big farm": "a lot bigger
   piece of the island for farming, more akin to stardew") ----------
   Each farm field (hf1, hf2, hf3: 12 x 12 m, bought by their signs) is ploughed into four long rows of soil the moment
   it is Pip's. A rope ring at the east end of each row offers seeds, one picture card per crop:
     carrots (ready after one sleep), berry bushes (two), sunflowers (two, once the Meadow is open) and pumpkins (three,
     once the Marsh is open).
   The plants grow a stage every sleep (tierWake -> fieldWake): sprout, leafy, ripe. A ripe row wears a picture bubble;
   Pip picks it plant by plant just by walking along the row, and what it gives flies to the counters. Then the row is
   empty again and its ring offers seeds. Saved as state.isle.fields[n] = { kind, age, got } (got: plants picked, bits). */
const FIELD_IDS = ['hf1', 'hf2', 'hf3'], FIELD_ROWS = 4, FIELD_N = 8, FIELD_GAP = 1.25;
const CROP = {
  carrot: { days: 1, cost: { berry: 3 }, give: ['coin', 1], ok: () => true },
  bush: { days: 2, cost: { berry: 4, log: 2 }, give: ['berry', 2], ok: () => true },
  sunflower: { days: 2, cost: { coin: 4, berry: 2 }, give: ['coin', 2], ok: () => !!HAS.m0 },
  pumpkin: { days: 3, cost: { coin: 6, berry: 4 }, give: ['coin', 3], ok: () => !!HAS.r0 }
};
/* the rows: n = field index * 4 + row; each row runs west to east, its ring at the east end */
const FROWS = [];
FIELD_IDS.forEach((fid, f) => { const A = AREA_BY[fid]; for (let r = 0; r < FIELD_ROWS; r++) { const z = A.cz - 4.5 + r * 3, x0 = A.cx - 4.4, x1 = x0 + (FIELD_N - 1) * FIELD_GAP, n = f * FIELD_ROWS + r;
  FROWS.push({ n, fid, z, x0, x1 }); SPOT_AT['row' + n] = [x1 + 1.35, z];
  Object.keys(CROP).forEach((k) => { BLD['row' + n + k] = { max: 1, cost: [null, CROP[k].cost], pic: [null, k], zero: true, field: { n, kind: k } }; }); } });
const FLD = { soil: {}, rows: {}, sp: {}, t: 0 };
const fieldS = () => state.isle.fields || (state.isle.fields = {});
/* nothing grows back on the rows (isle.js areaClear asks ISLE_KEEPS) */
const fieldIn = (fid, x, z) => { const A = AREA_BY[fid]; return Math.abs(x - A.cx) < 5.8 && Math.abs(z - A.cz) < 5.8; }; /* the whole field is kept clear: rows and the walks between them */
ISLE_KEEPS.push((a, x, z) => FIELD_IDS.indexOf(a.id) >= 0 && fieldIn(a.id, x, z));
/* the cards in a row's ring (spots.js); null = not a row */
function fieldSpotKeys(id) {
  if (!/^row\d+$/.test(id)) return null; const R = FROWS[+id.slice(3)]; if (!R || !HAS[R.fid] || fieldS()[R.n]) return [];
  return Object.keys(CROP).filter((k) => CROP[k].ok()).map((k) => 'row' + R.n + k);
}
/* seeds were bought (build.js bldUp): the row is sown */
function fieldSown(k) {
  const F = BLD[k].field; fieldS()[F.n] = { kind: F.kind, age: 0, got: 0 }; save(); fieldRow(F.n); const R = FROWS[F.n];
  for (let i = 0; i < FIELD_N; i++) setTimeout(() => burst(R.x0 + i * FIELD_GAP, 0.3, R.z, 3), i * 60); Snd.play('pop', { gain: 0.4, f: 520 });
}
/* a sleep: everything grows a stage */
function fieldWake() { const S = fieldS(); Object.keys(S).forEach((n) => { S[n].age = Math.min(CROP[S[n].kind].days, S[n].age + 1); }); Object.keys(FLD.rows).forEach((n) => fieldRow(+n)); }
const fieldRipe = (S) => !!S && S.age >= CROP[S.kind].days;
/* ---- the meshes: ploughed soil for an owned field, and each row's plants at their stage ---- */
function fieldSoil(fid) {
  if (FLD.soil[fid]) return; const L = []; let q;
  FROWS.filter((R) => R.fid === fid).forEach((R) => { const len = R.x1 - R.x0 + 1.2, cx = (R.x0 + R.x1) / 2;
    q = new T.BoxGeometry(len, 0.08, 1.0, Math.round(len * 2), 1, 2); q.translate(cx, 0.04, R.z); L.push(fac(q, (x, y, z, i) => tone(i % 5 ? '#6b4a3c' : '#5d3f33', i, 0.3), 3900 + R.n));
    for (let s = -1; s <= 1; s += 2) { q = new T.BoxGeometry(len, 0.05, 0.12); q.translate(cx, 0.09, R.z + s * 0.32); L.push(fac(q, (x, y, z, i) => tone('#7a5644', i, 0.3), 3920 + R.n)); } /* furrow ridges */
    lookFoot(cx, R.z, len / 2 + 0.2, 0.7); });
  const g = new T.Group(); sc.add(g); merged(L.map((p) => (p.index ? p.toNonIndexed() : p)), MAT, g); FLD.soil[fid] = g;
  for (let k = nodes.length - 1; k >= 0; k--) { const n = nodes[k]; if (fieldIn(fid, n.x, n.z)) { sc.remove(n.g); nodes.splice(k, 1); } }
}
function fieldPlant(L, kind, st, x, z, seed) {
  let q; const leaf = (r, y, c) => { q = ico(r, 1, seed, 0.04); q.scale(1, 0.7, 1); q.translate(x, y, z); L.push(fac(q, (cx, cy, cz, i) => tone(c, i, 0.35), seed)); };
  if (st === 0) { for (let k = 0; k < 3; k++) { q = new T.ConeGeometry(0.04, 0.2, 4); q.rotateZ((k - 1) * 0.4); q.translate(x + (k - 1) * 0.05, 0.16, z); L.push(fac(q, '#6fae4a', seed + k)); } return; }
  if (kind === 'carrot') { for (let k = 0; k < 5; k++) { q = new T.ConeGeometry(0.05, 0.42, 4); q.rotateZ((k - 2) * 0.3); q.translate(x + (k - 2) * 0.05, 0.28, z); L.push(fac(q, '#5d9a3a', seed + k)); }
    if (st >= 2) { q = new T.ConeGeometry(0.09, 0.3, 7); q.rotateX(Math.PI); q.translate(x, 0.1, z); L.push(fac(q, '#ee8a2c', seed + 9)); } }
  if (kind === 'bush') { leaf(st >= 2 ? 0.32 : 0.22, st >= 2 ? 0.3 : 0.2, '#4f8a3a');
    if (st >= 2) for (let b = 0; b < 6; b++) { const a = b / 6 * 6.283; q = ico(0.06, 1, seed + b); q.translate(x + Math.cos(a) * 0.24, 0.34 + Math.sin(b * 2.1) * 0.1, z + Math.sin(a) * 0.24); L.push(fac(q, '#d6406a', seed + b)); } }
  if (kind === 'sunflower') { const h = st >= 2 ? 1.25 : 0.6; q = new T.CylinderGeometry(0.03, 0.04, h, 5); q.translate(x, h / 2, z); L.push(fac(q, '#4f7d34', seed));
    [0.3, 0.55].forEach((y, k) => { q = ico(0.1, 0, seed + k); q.scale(1.6, 0.3, 0.8); q.translate(x + (k ? 0.1 : -0.1), y * h, z); L.push(fac(q, '#5d9a3a', seed + 2 + k)); });
    if (st >= 2) { q = new T.CylinderGeometry(0.22, 0.22, 0.05, 12); q.rotateX(Math.PI / 2 - 0.4); q.translate(x, h, z + 0.05); L.push(fac(q, '#f6c42a', seed + 5)); q = new T.CylinderGeometry(0.11, 0.11, 0.06, 10); q.rotateX(Math.PI / 2 - 0.4); q.translate(x, h, z + 0.08); L.push(fac(q, '#6e4426', seed + 6)); } }
  if (kind === 'pumpkin') { for (let k = 0; k < 3; k++) { q = ico(0.14, 0, seed + k); q.scale(1.3, 0.35, 1.3); q.translate(x + (k - 1) * 0.22, 0.1, z + (k % 2 ? 0.15 : -0.12)); L.push(fac(q, '#4f8a3a', seed + k)); }
    if (st >= 2) { q = new T.SphereGeometry(0.26, 10, 7); q.scale(1.15, 0.8, 1.15); q.translate(x, 0.21, z); L.push(fac(q, (cx, cy, cz, i) => tone('#ee8a2c', i, 0.25), seed + 7)); q = new T.CylinderGeometry(0.03, 0.04, 0.12, 5); q.translate(x, 0.46, z); L.push(fac(q, '#6e4426', seed + 8)); } }
}
/* a row's plants: stage 0 sprouts, 1 leafy, 2 ripe; a picked plant is gone */
function fieldRow(n) {
  if (FLD.rows[n]) { sc.remove(FLD.rows[n]); delete FLD.rows[n]; } const S = fieldS()[n], R = FROWS[n]; if (!S || !HAS[R.fid]) return;
  const C = CROP[S.kind], st = fieldRipe(S) ? 2 : S.age >= Math.ceil(C.days / 2) && S.age > 0 ? 1 : 0, L = [];
  for (let i = 0; i < FIELD_N; i++) if (!(S.got & (1 << i))) fieldPlant(L, S.kind, st, R.x0 + i * FIELD_GAP, R.z, 3950 + n * 10 + i);
  const g = new T.Group(); sc.add(g); if (L.length) merged(L.map((p) => (p.index ? p.toNonIndexed() : p)), MAT, g); FLD.rows[n] = g;
}
function fieldStep(dt) {
  if (!state.isle) return; const S = fieldS(), pp = pip.position;
  FLD.t -= dt; if (FLD.t <= 0) { FLD.t = 0.5; FIELD_IDS.forEach((fid) => { if (HAS[fid] && !FLD.soil[fid]) { fieldSoil(fid); FROWS.forEach((R) => { if (R.fid === fid) fieldRow(R.n); }); } }); }
  FROWS.forEach((R) => { const s = S[R.n], ripe = fieldRipe(s) && HAS[R.fid];
    let sp = FLD.sp[R.n]; if (ripe && !sp) { sp = FLD.sp[R.n] = isleSprite(isleBubble(CROP[s.kind].give[0]), 0.75); sp.position.set(R.x1 + 1.35, 1.7, R.z); sc.add(sp); }
    if (sp) { sp.visible = ripe; if (ripe) sp.position.y = 1.7 + (reduced ? 0 : Math.abs(Math.sin(time * 3 + R.n)) * 0.15); }
    if (!ripe || enSleep || Math.abs(pp.z - R.z) > 0.8 || pp.x < R.x0 - 0.6 || pp.x > R.x1 + 0.6) return;
    const i = Math.round((pp.x - R.x0) / FIELD_GAP); if (i < 0 || i >= FIELD_N || (s.got & (1 << i)) || Math.abs(pp.x - (R.x0 + i * FIELD_GAP)) > 0.55) return;
    s.got |= 1 << i; const [t, c] = CROP[s.kind].give, x = R.x0 + i * FIELD_GAP; /* picked: it flies to its counter */
    if (FINDS.indexOf(t) >= 0) { state.isle.store[t] = storeN(t) + c; invDirty = true; invWig(t); } else for (let k = 0; k < c; k++) setTimeout(() => invFly(t, new T.Vector3(x, 0.6, R.z)), k * 90);
    burst(x, 0.5, R.z, 6); Snd.play('pop', { gain: 0.4, f: 560 + i * 40 });
    if (s.got === (1 << FIELD_N) - 1) { delete S[R.n]; Object.keys(CROP).forEach((k) => { if (state.isle.bld) delete state.isle.bld['row' + R.n + k]; }); Snd.play('sparkle', { gain: 0.4 }); if (typeof xpGain === 'function') xpGain(4); }
    save(); fieldRow(R.n); });
}
ISLE_STEPS.push(fieldStep);
/* what a crop gives, in pictures: a moon per sleep it needs, then what each of the eight plants gives */
function fieldEff(x, k) { const C = CROP[BLD[k].field.kind]; for (let d = 0; d < C.days; d++) isleIcon(x, 'moon', 18 + d * 20, 22, 0.42); isleIcon(x, C.give[0], 42, 62, 0.8); x.font = 'bold 24px sans-serif'; x.fillStyle = PAL.ink; x.fillText('x' + C.give[1] * FIELD_N, 56, 90); }
ISLE_ICON.carrot = (x) => { const f = (c) => { x.fillStyle = c; x.fill(); x.stroke(); }; x.beginPath(); x.moveTo(-8, -6); x.lineTo(8, -6); x.lineTo(0, 22); x.closePath(); f('#ee8a2c'); [-6, 0, 6].forEach((a) => { x.beginPath(); x.moveTo(a * 0.5, -6); x.lineTo(a, -22); x.lineTo(a + 3, -8); x.closePath(); f('#5d9a3a'); }); };
ISLE_ICON.bush = (x) => { const f = (c) => { x.fillStyle = c; x.fill(); x.stroke(); }; x.beginPath(); x.arc(0, 4, 16, 0, 7); f('#4f8a3a'); [[-7, 0], [6, -4], [2, 9], [-4, 10], [9, 6]].forEach(([a, b]) => { x.beginPath(); x.arc(a, b, 3.5, 0, 7); f('#d6406a'); }); };
ISLE_ICON.sunflower = (x) => { const f = (c) => { x.fillStyle = c; x.fill(); x.stroke(); }; x.beginPath(); x.rect(-2, 2, 4, 20); f('#4f7d34'); for (let k = 0; k < 10; k++) { const a = k / 10 * 6.283; x.beginPath(); x.ellipse(Math.cos(a) * 11, -6 + Math.sin(a) * 11, 6, 3, a, 0, 7); f('#f6c42a'); } x.beginPath(); x.arc(0, -6, 7, 0, 7); f('#6e4426'); };
ISLE_ICON.pumpkin = (x) => { const f = (c) => { x.fillStyle = c; x.fill(); x.stroke(); }; x.beginPath(); x.ellipse(0, 6, 19, 14, 0, 0, 7); f('#ee8a2c'); x.beginPath(); x.ellipse(0, 6, 7, 14, 0, 0, 7); x.stroke(); x.beginPath(); x.rect(-2, -14, 5, 8); f('#6e4426'); };
if (!ISLE_ICON.moon) ISLE_ICON.moon = (x) => { x.beginPath(); x.arc(0, 0, 18, 0.6, 5.7); x.arc(8, -2, 14, 5.3, 1.0, true); x.closePath(); x.fillStyle = '#f6e7a8'; x.fill(); x.stroke(); };
