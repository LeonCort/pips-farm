/* ---------- the map (Leon, 2026-11-25: "a map icon, pressing it to show an overhead view") ----------
   A round button under the hammer opens a drawn map of the whole world, seen from straight above. Pictures only:
   - islands in their own colours, with the thing that grows there in the corner; squares Pip does not own yet are pale
     with a padlock, and the ones that can be bought right now have a gold dashed edge;
   - bridges: planks once built; a dashed line with the key it needs while it waits;
   - the camp, every friend's face where they are now (a grey "?" where one still hides), the monuments (pale until built),
     the stairs to the cave, the boat to the farm;
   - a red marker that pulses where Pip stands.
   Tap anywhere to close. The map is a canvas drawn when it opens: it costs nothing while it is shut. */
const MP = { hint: null, hints: [], tags: [], focus: null, trv: null, trvEls: [], btn: null, el: null, cv: null, pip: null, S: 12, x0: -49, z0: -53, w: 110, h: 102 };
const MAP_COL = { mangrove: '#7fb36a', lagoon: '#f3dfa6', pools: '#c9c0a8', home: '#9fd36a', rocks: '#b7c888', berry: '#86cc68', meadow: '#c4e56e', orchard: '#d9df78', stone: '#b9b7ab', clay: '#cfa880', snow: '#f4f8fd', cave: '#8a8074', marsh: '#8fbf6c', coral: '#f3e3b0', ember: '#7a675c', ash: '#85726a' };
const MAP_RES = { mangrove: 'log', lagoon: 'log', pools: 'stone', home: 'log', rocks: 'stone', berry: 'berry', meadow: 'berry', orchard: 'log', stone: 'stone', clay: 'stone', snow: 'crystal', cave: 'crystal', marsh: 'log', coral: 'crystal', ember: 'crystal', ash: 'stone' };
/* where the mine shows on the map: by its stairs in h3 (the mine itself lies far south, off the map) */
const mapMineAt = () => (typeof stairsDown !== 'undefined' && stairsDown ? [stairsDown.x, stairsDown.z] : [AREA_BY.h3.cx - 0.8, AREA_BY.h3.cz + 2.2]);
function mapXY(x, z) { return [(x - MP.x0) * MP.S, (z - MP.z0) * MP.S]; }
/* the button's picture: a folded map with an island and a red pin */
function mapPic(px) {
  const c = document.createElement('canvas'); c.width = c.height = px; const x = c.getContext('2d'); x.translate(px / 2, px / 2); x.scale(px / 64, px / 64); x.lineJoin = 'round'; x.lineCap = 'round'; x.lineWidth = 3; x.strokeStyle = PAL.ink;
  x.beginPath(); x.moveTo(-22, -14); x.lineTo(-8, -19); x.lineTo(8, -14); x.lineTo(22, -19); x.lineTo(22, 14); x.lineTo(8, 19); x.lineTo(-8, 14); x.lineTo(-22, 19); x.closePath(); x.fillStyle = '#8fd0ea'; x.fill(); x.stroke();
  x.beginPath(); x.ellipse(-3, 3, 11, 8, -0.3, 0, 7); x.fillStyle = '#9fd36a'; x.fill(); x.lineWidth = 2; x.stroke();
  x.lineWidth = 1.6; x.strokeStyle = 'rgba(58,36,20,.45)'; x.beginPath(); x.moveTo(-8, -19); x.lineTo(-8, 14); x.moveTo(8, -14); x.lineTo(8, 19); x.stroke();
  x.strokeStyle = PAL.ink; x.lineWidth = 2.4; x.beginPath(); x.moveTo(7, 2); x.quadraticCurveTo(-2, -10, 7, -17); x.quadraticCurveTo(16, -10, 7, 2); x.closePath(); x.fillStyle = '#e2483d'; x.fill(); x.stroke();
  x.beginPath(); x.arc(7, -9, 2.6, 0, 7); x.fillStyle = '#fff6e4'; x.fill();
  return c;
}
/* the land as it really lies (Leon, 2026-11-27: coasts are no longer straight): the coast distance is read on a half-metre
   grid and smoothed up to the map's size, so coves, capes and ponds show just as they are in the world */
function mapLand() {
  const S = MP.S, W = MP.w * S, H = MP.h * S, gw = MP.w * 2 + 1, gh = MP.h * 2 + 1, D = new Float32Array(gw * gh), K = new Int16Array(gw * gh);
  for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) { const wx = MP.x0 + i * 0.5, wz = MP.z0 + j * 0.5, A = areaAt(wx, wz), k = A && !A.cave && HAS[A.id] ? AREAS.indexOf(A) : -1; K[j * gw + i] = k; D[j * gw + i] = k < 0 ? Math.max(0.3, gSdf(wx, wz)) : gSdf(wx, wz); }
  const rgb = (h) => { const c = new T.Color(h); return [c.r * 255, c.g * 255, c.b * 255]; }, G = AREAS.map((A) => rgb(MAP_COL[A.biome] || '#9fd36a')), B = AREAS.map((A) => rgb(BIOME_BEACH[A.biome] || '#f0dfae'));
  const c = MP.land || (MP.land = document.createElement('canvas')); c.width = W; c.height = H; const cx = c.getContext('2d'), im = cx.createImageData(W, H), px = im.data, q = 2 / S;
  for (let y = 0; y < H; y++) { const fy = y * q, j = Math.min(gh - 2, fy | 0), v = fy - j, r0 = j * gw, r1 = r0 + gw;
    for (let xx = 0; xx < W; xx++) { const fx = xx * q, i = Math.min(gw - 2, fx | 0), u = fx - i;
      const d = (D[r0 + i] * (1 - u) + D[r0 + i + 1] * u) * (1 - v) + (D[r1 + i] * (1 - u) + D[r1 + i + 1] * u) * v;
      if (d > 0.05) { const lg = seaLagoon(MP.x0 + fx * 0.5, MP.z0 + fy * 0.5); if (lg > 0.02) { const o = (y * W + xx) * 4; px[o] = 150; px[o + 1] = 232; px[o + 2] = 226; px[o + 3] = lg * 200; } continue; } /* Sun Lagoon's calm water, pale turquoise (sunlagoon.js) */
      let k = K[(v < 0.5 ? r0 : r1) + (u < 0.5 ? i : i + 1)]; if (k < 0) { k = Math.max(K[r0 + i], K[r0 + i + 1], K[r1 + i], K[r1 + i + 1]); if (k < 0) continue; }
      const g = G[k], b = B[k], t = clamp((-0.62 - d) * S * 0.5 + 0.5, 0, 1), e = clamp((d + 0.2) * S * 0.6, 0, 1) * 0.5, o = (y * W + xx) * 4;
      px[o] = (b[0] + (g[0] - b[0]) * t) * (1 - e) + 58 * e; px[o + 1] = (b[1] + (g[1] - b[1]) * t) * (1 - e) + 36 * e; px[o + 2] = (b[2] + (g[2] - b[2]) * t) * (1 - e) + 20 * e; px[o + 3] = clamp(0.5 - d * S, 0, 1) * 255; } }
  cx.putImageData(im, 0, 0); return c;
}
/* ---------- a finished star for each island (Leon, 2026-11-27: "a finished star per island") ----------
   An island is finished when all its land is bought, its wonders stand, its friend has a house and its golden gift is
   found. The map shows a star by each island Pip has set foot on: grey with four small dots (land, wonder, friend,
   gift) that fill one by one, gold once all four are done. The moment it turns gold Pip holds the star up. */
const STAR_HIDE = { smith: 'h', baker: 'm', mason: 's', knitter: 'w', fisher: 'r', diver: 'c', glass: 'e' }, STAR_ISLES = ['h', 'm', 's', 'w', 'r', 'c', 'e'], STARS = { t: 6 };
function starParts(L) {
  const land = AREAS.every((A) => A.cave || A.secret || A.wing || A.id[0] !== L || HAS[A.id]);
  const wonder = Object.keys(LOOP_SITES).every((id) => { const A = areaAt(LOOP_SITES[id].x, LOOP_SITES[id].z); return !A || A.cave || A.id[0] !== L || !!mons()[id]; });
  const friend = VILLAGERS.every((v) => (STAR_HIDE[v.id] || 'h') !== L || (folk()[v.id] || 0) >= (LOOP_FOLK[v.id] ? 3 : 2));
  const gift = GOLD.every((G) => (G.isle === 'cave' ? 'h' : G.isle) !== L || !!golds()[G.id]);
  return [land, wonder, friend, gift];
}
function starStep(dt) {
  STARS.t -= dt; if (STARS.t > 0 || rising || building || inCave || enSleep) return; STARS.t = 1.5;
  const I = state.isle; I.stars = I.stars || {};
  for (const L of STAR_ISLES) if (!I.stars[L] && starParts(L).every(Boolean)) { I.stars[L] = 1; save(); foundIt('star'); return; }
}
ISLE_STEPS.push(starStep);
/* ---------- what is left on each island (Leon, 2026-12-02: "my daughter can't tell what she has left to do on each island") ----------
   The four little dots by each star are now pictures: a small wooden tag by every island Pip has set foot on shows the star
   and, beside it, only what is still missing there: a padlock (land to buy, with how many), the wonder still to build, the
   face of the friend still to find or house, and the golden gift as a dark shape (as in the backpack). Done things drop off
   the tag; when nothing is left the tag is just a big gold star. Tapping a tag lights that island up: big bouncing pictures
   stand on the map right where each missing thing is, with what it still needs beside it (a key, a hammer for a house).
   The map opens with the island Pip stands on already lit up, so a glance shows what is left right here. */
const MAP_GIFT = { comb: 'm5', hammer: 's5', lily: 'r5', sun: 'w5', shipbell: 'c5', glass: 'e5' };
/* where a friend is on the map now: at home once moved in, else where they hide */
function mapFriendAt(v) {
  const F = folk()[v.id] || 0, homeAt = { smith: SMITH_AT, baker: BAKER_AT }, hide = { smith: 'h3', baker: 'm2', mason: 's1', knitter: 'w1', fisher: 'r1', diver: 'c1', glass: 'e0' };
  if (F >= 2) { const q = homeAt[v.id] || HOUSES[v.id]; return [q.x, q.z + (homeAt[v.id] ? 0 : 1.2)]; }
  if (v.id === 'miner') return [CAVE_FRIEND.x, CAVE_FRIEND.z];
  const A = AREA_BY[hide[v.id]]; return [A.cx + A.ruin[0], A.cz + A.ruin[1]];
}
/* the sealed place that leads to a golden gift: the hidden world itself once it has risen, else the door, sign or ring that opens it */
function mapGiftAt(id) {
  if (id === 'starheart') return mapMineAt();
  const a = MAP_GIFT[id], A = AREA_BY[a]; if (A && HAS[a]) return [A.cx, A.cz];
  try { if (id === 'comb') return [GARDEN.door, GARDEN.z0 + 0.6]; if (id === 'hammer' && SKG.T) return [SKG.T[0], SKG.T[2]]; if (id === 'lily') return HERON.ring0; if (id === 'sun') return HW.sign; if (id === 'shipbell') return SG_AT.sign; if (id === 'glass') return GLASS.sign; } catch (e) {}
  return null;
}
/* everything still missing on island L, each with where it is: { k: land|wonder|friend|gift, t: picture, x, z, need } */
function isleTodo(L) {
  const out = [], K = lkeys();
  AREAS.forEach((A) => { if (A.cave || A.secret || A.wing || A.id[0] !== L || HAS[A.id]) return; const k = LOOP_KEY[A.id]; out.push({ k: 'land', t: 'lock', x: A.cx, z: A.cz, need: k && !K[k] ? k : null }); });
  Object.keys(LOOP_SITES).forEach((id) => { const st = LOOP_SITES[id], A = areaAt(st.x, st.z); if (!A || A.cave || A.id[0] !== L || mons()[id]) return; out.push({ k: 'wonder', t: id, x: st.x, z: st.z, need: null }); });
  VILLAGERS.forEach((v) => { if ((STAR_HIDE[v.id] || 'h') !== L) return; const F = folk()[v.id] || 0; if (F >= (LOOP_FOLK[v.id] ? 3 : 2)) return;
    const at = v.id === 'miner' && F <= 1 ? mapMineAt() : mapFriendAt(v); out.push({ k: 'friend', t: 'face_' + (F ? v.id : 'x'), x: at[0], z: at[1], need: F === 2 && LOOP_FOLK[v.id] ? 'hammer' : null }); });
  GOLD.forEach((G) => { if ((G.isle === 'cave' ? 'h' : G.isle) !== L || golds()[G.id]) return; const at = mapGiftAt(G.id); out.push({ k: 'gift', t: 'gold_' + G.id, dark: 1, x: at ? at[0] : null, z: at ? at[1] : null, need: null }); });
  return out;
}
/* a picture for the tags and the bouncing marks, as an image url: map icons, friends' faces, dark shapes */
const mapImgs = {};
function mapImg(t, dark) {
  const key = t + (dark ? '-d' : ''); if (mapImgs[key]) return mapImgs[key];
  const c = document.createElement('canvas'); c.width = c.height = 96; const x = c.getContext('2d');
  if (t.startsWith('face_')) { const v = VILLAGERS.find((q) => q.id === t.slice(5)); boardFace(x, v || VILLAGERS[0], 48, 52, 1.05, v ? 3 : 0); }
  else isleIcon(x, t, 48, 50, 1.7);
  if (dark) { x.globalCompositeOperation = 'source-in'; x.fillStyle = '#5b4636'; x.fillRect(0, 0, 96, 96); }
  return (mapImgs[key] = c.toDataURL());
}
/* the island's tag: where the old star stood, the top left of its northernmost row */
function mapTagAt(L) {
  const As = AREAS.filter((A) => !A.cave && !A.secret && !A.wing && A.id[0] === L && HAS[A.id]); if (!As.length) return null;
  const top = Math.min(...As.map((A) => A.cz)), row = As.filter((A) => A.cz === top), A0 = row.reduce((a, b) => (b.cx < a.cx ? b : a)), q0 = mapXY(A0.cx - 6.2, top - 6.2);
  return [Math.max(24, q0[0]), Math.max(16, q0[1])];
}
function mapTags() {
  const S = MP.S, W = MP.w * S, H = MP.h * S, wrap = MP.cv.parentNode;
  MP.tags.forEach((el) => el.remove()); MP.tags = [];
  STAR_ISLES.forEach((L) => { const at = mapTagAt(L); if (!at) return; const todo = isleTodo(L), done = !todo.length;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'mapTag' + (done ? ' done' : '') + (MP.focus === L ? ' on' : '') + (MP.focus && MP.focus !== L ? ' off' : '');
    b.dataset.isle = L; b.setAttribute('aria-label', done ? 'Klar' : 'Kvar att göra'); b.style.left = 'max(3px, calc(' + (at[0] / W * 100) + '% - 18px))'; b.style.top = (at[1] / H * 100) + '%';
    const st = document.createElement('img'); st.alt = ''; st.className = 'star'; st.src = mapImg('star', false); b.appendChild(st);
    const seen = {}; todo.forEach((q) => { const key = q.k === 'wonder' || q.k === 'friend' ? q.t : q.k; if (seen[key]) { seen[key].n++; return; }
      const s = document.createElement('span'); s.className = 'it ' + q.k; const im = document.createElement('img'); im.alt = ''; im.src = mapImg(q.t, q.dark); s.appendChild(im); b.appendChild(s); seen[key] = { n: 1, s }; });
    Object.keys(seen).forEach((k) => { if (seen[k].n > 1) { const n = document.createElement('b'); n.textContent = seen[k].n; seen[k].s.appendChild(n); } });
    b.addEventListener('click', (e) => { e.stopPropagation(); MP.focus = MP.focus === L || done ? null : L; Snd.play(done ? 'sparkle' : 'pop', { gain: 0.3, f: done ? 700 : 600 }); mapDraw(); });
    wrap.appendChild(b); MP.tags.push(b); });
}
function mapBadge(x, px, pz, r, fill) { x.beginPath(); x.arc(px, pz, r, 0, 7); x.fillStyle = fill || '#fff6e4'; x.fill(); x.lineWidth = 3; x.strokeStyle = '#6e4426'; x.stroke(); }
function mapDraw() {
  const S = MP.S, W = MP.w * S, H = MP.h * S, x = MP.cv.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, W, H); x.lineJoin = 'round'; x.lineCap = 'round';
  /* the sea */
  const sea = x.createLinearGradient(0, 0, 0, H); sea.addColorStop(0, '#7fcbe8'); sea.addColorStop(1, '#5fb4dc'); x.fillStyle = sea; x.fillRect(0, 0, W, H);
  x.strokeStyle = 'rgba(255,255,255,.4)'; x.lineWidth = 3; for (let k = 0; k < 46; k++) { const wx = hash(k, 301) * W, wz = hash(k, 302) * H; x.beginPath(); x.moveTo(wx - 14, wz); x.quadraticCurveTo(wx - 7, wz - 7, wx, wz); x.quadraticCurveTo(wx + 7, wz + 7, wx + 14, wz); x.stroke(); }
  const buy = {}; signs.forEach((s) => { if (s.A) buy[s.A.id] = 1; });
  const sq = (A, grow, r) => { const h = areaHalf(A); const [px, pz] = mapXY(A.cx - h - grow, A.cz - h - grow); x.beginPath(); x.roundRect(px, pz, (2 * h + grow * 2) * S, (2 * h + grow * 2) * S, r * S); };
  /* owned land with its real, wandering coast: a dark edge, a sand rim, then the island's own colour; ponds stay sea */
  x.drawImage(mapLand(), 0, 0);
  /* land Pip does not own yet */
  AREAS.forEach((A) => { if (A.cave || A.secret || HAS[A.id]) return; sq(A, -0.35, 1.6); x.fillStyle = buy[A.id] ? 'rgba(255,246,228,.5)' : 'rgba(255,255,255,.22)'; x.fill();
    x.setLineDash([14, 12]); x.lineWidth = buy[A.id] ? 6 : 3; x.strokeStyle = buy[A.id] ? '#f4b23a' : 'rgba(255,255,255,.75)'; x.stroke(); x.setLineDash([]);
    const [px, pz] = mapXY(A.cx, A.cz); x.globalAlpha = buy[A.id] ? 1 : 0.6; isleIcon(x, 'lock', px, pz, 1.25); x.globalAlpha = 1; });
  /* what grows there */
  AREAS.forEach((A) => { if (A.cave || A.secret) return; const [px, pz] = mapXY(A.cx - 4.1, A.cz - 4.2); x.globalAlpha = HAS[A.id] ? 1 : 0.55; isleIcon(x, MAP_RES[A.biome], px, pz, 0.8); x.globalAlpha = 1; });
  /* the mine (2026-11-30: it moved far south, off the map; it is drawn as a small rocky mound by its stairs in h3) */
  { const [px, pz] = mapXY(...mapMineAt()); x.beginPath(); x.ellipse(px, pz + 0.6 * S, 2.6 * S, 1.9 * S, 0, 0, 7); x.fillStyle = '#8a8074'; x.fill(); x.lineWidth = 3; x.strokeStyle = 'rgba(58,36,20,.5)'; x.stroke();
    x.beginPath(); x.ellipse(px - 0.7 * S, pz - 0.1 * S, 1.3 * S, 1.0 * S, 0, 0, 7); x.fillStyle = '#9c9184'; x.fill(); isleIcon(x, 'crystal', px + 0.9 * S, pz - 1.2 * S, 0.55); }
  /* bridges */
  AREAS.forEach((A) => { const B = A.bridge; if (!B) return; const [ax, az] = mapXY(B.x0, B.z0), [bx, bz] = mapXY(B.x1, B.z1);
    if (HAS[A.id]) { x.lineCap = 'butt'; x.lineWidth = 26; x.strokeStyle = '#6e4426'; x.beginPath(); x.moveTo(ax, az); x.lineTo(bx, bz); x.stroke(); x.lineWidth = 19; x.strokeStyle = '#c99f6c'; x.setLineDash([9, 3]); x.stroke(); x.setLineDash([]); x.lineCap = 'round'; }
    else if (HAS[B.from]) { x.lineWidth = 8; x.strokeStyle = '#f4b23a'; x.setLineDash([12, 12]); x.beginPath(); x.moveTo(ax, az); x.lineTo(bx, bz); x.stroke(); x.setLineDash([]);
      const k = LOOP_KEY[A.id], mx = (ax + bx) / 2, mz = (az + bz) / 2; if (k) { mapBadge(x, mx, mz, 30); isleIcon(x, k, mx, mz, 1.0); if (!lkeys()[k]) isleIcon(x, 'lock', mx + 22, mz + 20, 0.6); } } });
  SHORTS.forEach((S) => { if (!S.on) return; const B = S.bridge, [ax, az] = mapXY(B.x0, B.z0), [bx, bz] = mapXY(B.x1, B.z1); x.lineCap = 'butt'; x.lineWidth = 26; x.strokeStyle = '#6e4426'; x.beginPath(); x.moveTo(ax, az); x.lineTo(bx, bz); x.stroke(); x.lineWidth = 19; x.strokeStyle = '#c99f6c'; x.setLineDash([9, 3]); x.stroke(); x.setLineDash([]); x.lineCap = 'round'; });
  /* the special finds: a small picture where each one is found */
  AREAS.forEach((A) => { const seen = {}; (A.finds || []).forEach((f) => { const t = FIND_NODE[f[0]].t; if (seen[t]) return; seen[t] = 1; const [px, pz] = A.cave ? mapXY(A.cx, A.cz + 2.2) : mapXY(A.cx + 4.0, A.cz - 4.2);
    x.globalAlpha = A.cave || HAS[A.id] ? 1 : 0.6; mapBadge(x, px, pz, 19); isleIcon(x, t, px, pz, 0.62); x.globalAlpha = 1; }); });
  /* the stairs down, the boat to the farm, the camp */
  if (HAS.h3 && stairsDown) { const [px, pz] = mapXY(stairsDown.x, stairsDown.z); mapBadge(x, px, pz, 24, '#3b3348'); isleIcon(x, 'stairsDown', px, pz + 2, 0.75); }
  { const [px, pz] = mapXY(FERRY.x - 2.6, FERRY.z); isleIcon(x, 'travel', px, pz, 0.9); }
  Object.keys(DK.d).forEach((k) => { const d = DK.d[k], [px, pz] = mapXY(d.mx, d.mz); mapBadge(x, px, pz, 17, '#e8f4fb'); isleIcon(x, 'travel', px, pz, 0.55); }); /* the docks the island boat sails between */
  { const [px, pz] = mapXY(FIRE.x, FIRE.z - 0.6); mapBadge(x, px, pz, 34); isleIcon(x, 'camp', px - 2, pz, 1.15); }
  /* the monuments: pale until built */
  Object.keys(LOOP_SITES).forEach((id) => { const st = LOOP_SITES[id], [px, pz] = mapXY(st.x, st.z), up = !!mons()[id]; x.globalAlpha = up ? 1 : 0.4; mapBadge(x, px, pz, 34, up ? '#fff6e4' : '#e9e2d2'); isleIcon(x, id, px, pz, 1.2); x.globalAlpha = 1;
    if (up) isleIcon(x, 'star', px + 26, pz - 26, 0.6); });
  /* the friends: a face where each one is now, a "?" where one still hides */
  VILLAGERS.forEach((v) => { const F = folk()[v.id] || 0, [wx, wz] = mapFriendAt(v);
    const [px, pz] = mapXY(wx, wz); if (F) mapBadge(x, px, pz, 27); boardFace(x, v, px, pz + (F ? 3 : 0), F ? 0.5 : 0.62, F ? 3 : 0); if (F === 2 && LOOP_FOLK[v.id]) { mapBadge(x, px + 24, pz - 22, 15, '#f4b23a'); isleIcon(x, 'hammer', px + 24, pz - 22, 0.5); } /* a house to build here */ });
  /* something to pay for here */
  signs.forEach((s) => { if (s.A || s.x == null) return; const [px, pz] = mapXY(s.x, s.z); x.beginPath(); x.arc(px, pz, 11, 0, 7); x.fillStyle = '#f4b23a'; x.fill(); x.lineWidth = 3; x.strokeStyle = '#6e4426'; x.stroke(); x.beginPath(); x.arc(px, pz, 4, 0, 7); x.fillStyle = '#fff6e4'; x.fill(); });
  mapTags();
  if (typeof climbClouds === 'function') climbClouds(x); /* the climbing wing: clouds over its areas until Pip sets foot on them (climb.js) */
  if (typeof questClouds === 'function') questClouds(x); /* the puzzle island: clouds over the squares Pip has not set foot on (lab.js) */
  /* where Pip is */
  const P = inCave ? mapMineAt() : [pip.position.x, pip.position.z], [qx, qz] = mapXY(P[0], P[1]);
  MP.pip.style.left = (qx / W * 100) + '%'; MP.pip.style.top = (qz / H * 100) + '%';
  /* sailing (Leon, 2026-12-02: "select it from a map instead"): every dock Pip can sail to is a big bouncing button with its wonder on it */
  MP.trvEls.forEach((el) => el.remove()); MP.trvEls = [];
  if (MP.trv) { MP.tags.forEach((el) => { el.hidden = true; });
    MP.trv.list.forEach((d, k) => { const D = DK.d[d.id]; if (!D) return; const [px, pz] = mapXY(D.mx, D.mz), el = document.createElement('button'); el.type = 'button'; el.className = 'mapGo'; el.dataset.go = d.id;
      el.style.left = (px / W * 100) + '%'; el.style.top = (pz / H * 100) + '%'; el.style.animationDelay = (k * 0.18) + 's'; el.setAttribute('aria-label', 'Segla');
      const im = document.createElement('img'); im.alt = ''; im.src = mapImg(d.pic, false); el.appendChild(im); const s = document.createElement('i'); s.appendChild(bldIco('travel')); el.appendChild(s);
      el.addEventListener('click', (e) => { e.stopPropagation(); MP.trv = null; MP.el.hidden = true; Snd.play('pop', { gain: 0.3, f: 640 }); travelGo(d.id); });
      MP.cv.parentNode.appendChild(el); MP.trvEls.push(el); }); }
  /* the hint: big bouncing pictures where the missing thing is found, with the gear it takes beside it */
  MP.hints.forEach((el) => el.remove()); MP.hints = [];
  const spots = MP.trv ? [] : MP.hint ? mapHintSpots(MP.hint) : MP.focus ? isleTodo(MP.focus).filter((q) => q.x != null) : [];
  /* marks that would sit on each other are pushed apart a little, so each picture can be seen (they are 68 px whatever the map's size) */
  const small = innerHeight <= 520 || innerWidth <= 700, hs = small ? 46 : 68, sc = Math.min(innerHeight - 40, (innerWidth - 120) * 0.927) / H, gap = (hs + 6) / Math.max(0.1, sc), Q = spots.map((q) => mapXY(q.x, q.z));
  const fix = []; if (MP.focus && !MP.hint) { const at = mapTagAt(MP.focus), n = new Set(spots.map((q) => (q.k === 'land' || q.k === 'gift' ? q.k : q.t))).size, st = (small ? 18 : 34) / Math.max(0.1, sc); if (at) for (let k = 0; k <= n; k++) fix.push([at[0] + (k + 0.5) * st, at[1] + st * 0.4]); } /* the lit tag stays in sight */
  for (let it = 0; it < 24; it++) { Q.forEach((q) => fix.forEach((f) => { let dx = q[0] - f[0], dz = q[1] - f[1], d = Math.hypot(dx, dz); const g = gap * 0.72; if (d >= g) return; if (d < 1) { dx = 0; dz = 1; d = 1; } q[0] += dx / d * (g - d); q[1] += dz / d * (g - d); }));
    for (let a = 0; a < Q.length; a++) for (let c = a + 1; c < Q.length; c++) { let dx = Q[c][0] - Q[a][0], dz = Q[c][1] - Q[a][1], d = Math.hypot(dx, dz); if (d >= gap) continue; if (d < 1) { dx = 1; dz = 0.3; d = 1.04; } const m = (gap - d) / 2 / d; Q[a][0] -= dx * m; Q[a][1] -= dz * m; Q[c][0] += dx * m; Q[c][1] += dz * m; } }
  const edge = (hs / 2 + 8) / Math.max(0.1, sc); Q.forEach((q) => { q[0] = clamp(q[0], edge, W - edge); q[1] = clamp(q[1], edge + 14 / Math.max(0.1, sc), H - edge); }); /* never cut off by the map's frame */
  spots.forEach((q, k) => { const [px, pz] = Q[k], el = document.createElement('div'); el.className = 'mapHint' + (q.k ? ' todo ' + q.k : ''); el.style.left = (px / W * 100) + '%'; el.style.top = (pz / H * 100) + '%'; el.style.animationDelay = (k * 0.15) + 's';
    const b = document.createElement('span'); if (q.k) { const im = document.createElement('img'); im.alt = ''; im.src = mapImg(q.t, q.dark); b.appendChild(im); } else b.appendChild(bldIco(q.t)); el.appendChild(b);
    if (q.need) { const n = document.createElement('span'); n.className = 'need'; n.appendChild(bldIco(q.need)); el.appendChild(n); }
    MP.cv.parentNode.appendChild(el); MP.hints.push(el); });
}
/* where a thing is found: the areas with that find (and the gear Pip still lacks to get it), or the owned land that grows it */
function mapHintSpots(t) {
  const out = [];
  if (t === 'shell') return slHintSpots(); /* shells: the bubbles in Sun Lagoon (sunlagoon.js) */
  if (FINDS.indexOf(t) >= 0) { AREAS.forEach((A) => { const f = (A.finds || []).find((q) => FIND_NODE[q[0]].t === t); if (!f) return; const F = FIND_NODE[f[0]];
      const need = A.cave && !gearHas('torch') ? 'torch' : !F.hand && toolTier('pick') < F.tier ? 'pick' + F.tier : null; if (A.cave) { if (!out.some((q) => q.mine)) { const [mx, mz] = mapMineAt(); out.push({ t, x: mx, z: mz, need, mine: 1 }); if (!inCave && HAS.h3 && stairsDown) out.push({ t: 'stairsDown', x: stairsDown.x + 2.2, z: stairsDown.z - 1.6, need: null }); } return; }
      out.push({ t, x: A.cx, z: A.cz, need }); }); }
  else if (KINDS.indexOf(t) >= 0) AREAS.forEach((A) => { if (!A.cave && HAS[A.id] && MAP_RES[A.biome] === t) out.push({ t, x: A.cx, z: A.cz, need: null }); });
  return out;
}
/* the map grows north once the ice lab wing is on offer (Winter's tower stands), so the far north is not empty paper before */
function mapFit() { if (MP.big || ISLE_QUEST || !AREA_BY.wa || !AREA_BY.wa.wing || !(HAS.wa || labWinterDone())) return; MP.big = 1; MP.z0 = -96; MP.h = 145; MP.w = 124; MP.cv.width = MP.w * MP.S; MP.cv.height = MP.h * MP.S; MP.cv.style.aspectRatio = MP.w + " / " + MP.h; }
/* the island Pip stands on, lit up when the map opens (only while something is left there) */
function mapHere() { const A = inCave ? AREA_BY.h3 : areaAt(pip.position.x, pip.position.z), L = A && !A.cave ? A.id[0] : inCave ? 'h' : null; return L && STAR_ISLES.indexOf(L) >= 0 && isleTodo(L).length ? L : null; }
/* the boats' picker is the map: opened from a dock's ring with the docks Pip can sail to (loop.js travelOpen) */
function mapTravel(fromId, list) {
  if (!MP.el || !MP.el.hidden || enSleep || rising) return false; if (BM.menu && !BM.menu.hidden) BM.menu.hidden = true;
  mapFit(); MP.hint = null; MP.focus = null; MP.trv = { from: fromId, list }; mapDraw(); MP.el.hidden = false; Snd.play('pop', { gain: 0.3, f: 560 }); return true;
}
function mapOpen(hint) { if (!MP.el || !MP.el.hidden) return; mapFit(); MP.trv = null; MP.hint = typeof hint === 'string' ? hint : null; if (enSleep || rising || dockBusy()) return; MP.focus = MP.hint ? null : mapHere(); if (BM.menu && !BM.menu.hidden) BM.menu.hidden = true; mapDraw(); MP.el.hidden = false; work = null; target.copy(pip.position); Snd.play('pop', { gain: 0.3, f: 520 }); }
function mapShut() { if (MP.el.hidden) return; MP.el.hidden = true; MP.trv = null; Snd.play('pop', { gain: 0.25, f: 380 }); }
function mapInit() {
  if (MP.btn || SHOW) return;
  const st = document.createElement('style');
  st.textContent = '.bldBtn.mapBtn{top:calc(max(10px,env(safe-area-inset-top,0px)) + 168px);animation:none}'
    + '.mapMenu{position:fixed;inset:0;display:flex;align-items:center;justify-content:center;gap:14px;background:rgba(58,36,20,.5);z-index:22;padding:12px}.mapMenu[hidden]{display:none}'
    + '.mapPaper{position:relative;border:7px solid #8a5a32;border-radius:26px;overflow:hidden;box-shadow:0 8px 0 rgba(70,40,18,.4);line-height:0;background:#6cc0e0}'
    + '.mapPaper canvas{display:block;height:min(calc(100vh - 40px),calc((100vw - 120px) * 0.927));width:auto;aspect-ratio:110/102}'
    + '.mapPip{position:absolute;width:0;height:0;pointer-events:none;z-index:4}.mapPip::before{content:"";position:absolute;left:-13px;top:-13px;width:26px;height:26px;border-radius:50%;background:#e2483d;border:4px solid #fff6e4;box-sizing:border-box;box-shadow:0 0 0 3px #3a2414}'
    + '.mapPip::after{content:"";position:absolute;left:-13px;top:-13px;width:26px;height:26px;border-radius:50%;border:4px solid #e2483d;box-sizing:border-box;animation:mapPulse 1.3s ease-out infinite}'
    + '@keyframes mapPulse{from{transform:scale(1);opacity:.9}to{transform:scale(3.4);opacity:0}}@media (prefers-reduced-motion: reduce){.mapPip::after{animation:none;transform:scale(1.8);opacity:.5}}'
    + '.mapHint{position:absolute;width:0;height:0;pointer-events:none;z-index:3;animation:mapHop .9s ease-in-out infinite}.mapHint span{position:absolute;left:-34px;top:-34px;width:68px;height:68px;border-radius:50%;background:#fff6e4;border:5px solid #f4b23a;box-sizing:border-box;box-shadow:0 0 0 3px #6e4426,0 0 0 12px rgba(244,178,58,.4);display:flex;align-items:center;justify-content:center}'
    + '.mapHint span img{width:50px;height:50px}.mapHint span.need{left:22px;top:-50px;width:44px;height:44px;border-color:#e2483d;box-shadow:0 0 0 3px #6e4426}.mapHint span.need img{width:32px;height:32px}@keyframes mapHop{50%{transform:translateY(-9px)}}@media (prefers-reduced-motion: reduce){.mapHint{animation:none}}'
    + '.mapTag{position:absolute;display:flex;align-items:center;gap:3px;padding:3px 7px 3px 3px;border-radius:999px;border:3px solid #6e4426;background:#f6e7c8;box-shadow:0 3px 0 rgba(70,40,18,.4);transform:translateY(-6px);cursor:pointer;line-height:0;--s:clamp(22px,4.2vmin,34px);transition:opacity .2s}'
    + '.mapTag img{width:var(--s);height:var(--s);display:block;pointer-events:none}.mapTag img.star{filter:grayscale(1);opacity:.55;width:calc(var(--s) * 1.15);height:calc(var(--s) * 1.15)}'
    + '.mapTag .it{position:relative;display:block;border-radius:50%;background:#fff6e4;box-shadow:0 0 0 2px #c9a878}.mapTag .it.gift{background:rgba(255,246,228,.5);box-shadow:0 0 0 2px #c9a878 inset}'
    + '.mapTag .it b{position:absolute;right:-6px;bottom:-5px;min-width:17px;height:17px;padding:0 3px;box-sizing:border-box;border-radius:9px;background:#6e4426;color:#fff6e4;font:800 12px/17px Fredoka,sans-serif;text-align:center}'
    + '.mapTag.on{background:#fff1b8;border-color:#e2483d;box-shadow:0 0 0 4px rgba(244,178,58,.7),0 3px 0 rgba(70,40,18,.4);z-index:2}.mapTag.off{opacity:.8}'
    + '.mapTag.done{padding:4px;background:#fff1b8;border-color:#f4b23a;box-shadow:0 0 0 3px #6e4426,0 0 14px 4px rgba(244,178,58,.8)}.mapTag.done img.star{filter:none;opacity:1;width:calc(var(--s) * 1.4);height:calc(var(--s) * 1.4)}'
    + '.mapHint.todo span:first-child{border-color:#e2483d}.mapHint.todo.gift span:first-child{background:#f3e6c8}.mapHint.todo span:first-child img{width:54px;height:54px}'
    + '@media (max-height:520px),(max-width:700px){.mapTag{--s:16px;padding:2px 5px 2px 2px;border-width:2px;gap:2px}.mapTag .it b{min-width:13px;height:13px;font-size:9px;line-height:13px;right:-5px;bottom:-4px}.mapHint span{left:-23px;top:-23px;width:46px;height:46px;border-width:4px}.mapHint span img,.mapHint.todo span:first-child img{width:34px;height:34px}.mapHint span.need{left:14px;top:-36px;width:32px;height:32px}.mapHint span.need img{width:24px;height:24px}}'
    + '.mapGo{position:absolute;width:0;height:0;padding:0;border:0;background:none;z-index:5;animation:mapHop 1s ease-in-out infinite;cursor:pointer}'
    + '.mapGo img{position:absolute;left:-40px;top:-40px;width:80px;height:80px;box-sizing:border-box;padding:6px;border-radius:50%;background:#fff6e4;border:5px solid #2e8f9c;box-shadow:0 0 0 3px #6e4426,0 0 0 13px rgba(127,203,232,.55),0 6px 0 8px rgba(70,40,18,.25)}'
    + '.mapGo i{position:absolute;left:18px;top:-50px;width:40px;height:40px;border-radius:50%;background:#e8f4fb;border:3px solid #6e4426;box-sizing:border-box;display:flex;align-items:center;justify-content:center}.mapGo i img{position:static;width:30px;height:30px;padding:0;border:0;box-shadow:none;background:none}'
    + '.mapGo:active img{transform:scale(.92)}@media (prefers-reduced-motion: reduce){.mapGo{animation:none}}'
    + '@media (max-height:520px),(max-width:700px){.mapGo img{left:-27px;top:-27px;width:54px;height:54px;border-width:4px;padding:4px}.mapGo i{left:12px;top:-36px;width:30px;height:30px}.mapGo i img{width:22px;height:22px}}'
    + '.mapMenu .x{flex:none;width:64px;height:64px;border-radius:50%;border:3px solid var(--ink);background:var(--paper);font:700 34px Fredoka,sans-serif;align-self:flex-start}';
  document.head.appendChild(st);
  const b = document.createElement('button'); b.type = 'button'; b.className = 'bldBtn mapBtn'; b.setAttribute('aria-label', 'Karta'); b.appendChild(mapPic(96)); document.body.appendChild(b); MP.btn = b;
  const m = document.createElement('div'); m.className = 'mapMenu'; m.hidden = true; m.setAttribute('role', 'dialog'); m.setAttribute('aria-label', 'Karta');
  const paper = document.createElement('div'); paper.className = 'mapPaper'; const cv = document.createElement('canvas'); cv.width = MP.w * MP.S; cv.height = MP.h * MP.S; paper.appendChild(cv);
  const dot = document.createElement('div'); dot.className = 'mapPip'; paper.appendChild(dot); m.appendChild(paper);
  const x = document.createElement('button'); x.type = 'button'; x.className = 'x'; x.setAttribute('aria-label', 'Stäng'); x.textContent = '✕'; m.appendChild(x);
  document.body.appendChild(m); MP.el = m; MP.cv = cv; MP.pip = dot;
  b.addEventListener('click', (e) => { e.stopPropagation(); mapOpen(); });
  m.addEventListener('click', (e) => { e.stopPropagation(); mapShut(); });
  ['pointerdown', 'pointerup', 'touchstart'].forEach((ev) => m.addEventListener(ev, (e) => e.stopPropagation()));
}
