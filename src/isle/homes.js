/* ---------- home upgrades (Leon 2026-12-13 evening, step 4 of "your own village and a big farm") ----------
   "the homes of each saved can also be upgraded". Once a friend's house stands, a rope ring by its front corner offers
   the next look, a level at a time:
     1 the little house it is built as;
     2 a cottage: a porch roof over the door, a chimney, a lantern post;
     3 two floors: the walls go up a storey, with a second window;
     4 their island's touch: something from the island they were found on (reeds, yarn, crystals, shells, glass, stone).
   Each level also gives that friend a heart (orders.js), so a friendly home counts toward the home stars.
   The level is BLD['home_<id>'] (state.isle.bld), so saves need nothing new. loopHouse (loop.js) reads homeLv. */
const HOME_FIND = { mason: ['iron', 3], knitter: ['honey', 3], miner: ['crystal', 6], fisher: ['reed', 6], diver: ['pearl', 3], glass: ['ember', 2] };
Object.keys(LOOP_FOLK).forEach((id) => {
  const [f, n] = HOME_FIND[id];
  BLD['home_' + id] = { max: 4, cost: [null, null, { log: 20, stone: 10, coin: 8 }, { log: 30, stone: 24, coin: 20 }, { [f]: n, log: 20, coin: 30 }], pic: [null, 'home1', 'home2', 'home3', 'home4'], home: id };
  SPOT_AT['home_' + id] = [HOUSES[id].x - 1.6, HOUSES[id].z + 1.45];
});
const homeLv = (id) => (BLD['home_' + id] ? bldLv('home_' + id) : 1);
/* the ring by a house (spots.js): only once the house stands, until the top level */
function homeSpotKeys(sid) {
  if(cottageStreet && sid==='home_mason') return []; // Keep the A/B lot at level one.
  if (sid.slice(0, 5) !== 'home_') return null; const id = sid.slice(5);
  return (folk()[id] || 0) >= 3 && homeLv(id) < 4 ? [sid] : [];
}
/* a house moved to a plot (lots.js lotPut): its ring goes with it */
function homeSpotMove(id) { const H = HOUSES[id]; if (SPOT_AT['home_' + id]) SPOT_AT['home_' + id] = [H.x - 1.6, H.z + 1.45]; }
/* a level was bought (build.js bldUp): the house is built again at the new level, and the friend is glad */
function homeUp(k) {
  const id = BLD[k].home, P = LP.folk[id]; if (!P) return;
  if (P.house) { sc.remove(P.house); P.house = null; } loopHouse(id, true); P.hop = 1;
  if (typeof ordS === 'function') { const O = ordS(), before = ordStars(); O.hearts[id] = Math.min(ORD_HEART_MAX, ordHearts(id) + 1); boardDraw(); ordStarDraw();
    if (ordStars() > before) { burst(BOARD.x, 2.6, BOARD.z, 18); ORD.pop = 1; } }
  const H = HOUSES[id]; burst(H.x, 1.6, H.z, 16);
}
/* what a level gives, in pictures: a heart for the friend */
function homeEff(x, k) {
  x.save(); x.translate(48, 52); x.scale(1.1, 1.1); x.beginPath(); x.moveTo(0, 20); x.bezierCurveTo(-34, -4, -16, -30, 0, -10); x.bezierCurveTo(16, -30, 34, -4, 0, 20); x.closePath();
  x.fillStyle = '#e8506a'; x.fill(); x.lineWidth = 4; x.strokeStyle = PAL.ink; x.stroke(); x.restore();
  x.font = 'bold 26px sans-serif'; x.fillStyle = PAL.ink; x.fillText('+1', 58, 88);
}
/* the extra pieces of a level (called from loopHouse with its piece list): h is the wall height, y0 the floor */
function homeParts(id, lv, L, W, Dp, h, y0, seed) {
  const zf = Dp / 2; let q;
  if (lv >= 2) {
    /* a porch roof on two posts over the door, a chimney, a lantern post on the path side */
    [-0.72, -0.08].forEach((x, k) => { q = new T.CylinderGeometry(0.035, 0.04, 0.78, 6); q.translate(x, y0 + 0.39, zf + 0.42); L.push(fac(q, () => new T.Color('#7a5232'), seed + 300 + k)); });
    q = new T.BoxGeometry(0.86, 0.05, 0.56); q.rotateX(0.32); q.translate(-0.4, y0 + 0.86, zf + 0.24); L.push(fac(q, (cx, cy, cz, i) => tone(LOOP_FOLK[id].roof[i % 4], i, 0.25), seed + 302));
    q = new T.BoxGeometry(0.95, 0.06, 0.5); q.translate(-0.4, 0.05, zf + 0.3); L.push(fac(q, (cx, cy, cz, i) => tone('#a99f8c', i, 0.3), seed + 303));
    q = new T.BoxGeometry(0.24, 0.62, 0.24); q.translate(0.5, y0 + h + 0.52, -0.22); L.push(fac(q, (cx, cy) => shadeY('#a3998a', cy, y0 + h, y0 + h + 0.8, seed, 0.35), seed + 304));
    q = new T.BoxGeometry(0.3, 0.06, 0.3); q.translate(0.5, y0 + h + 0.85, -0.22); L.push(fac(q, () => new T.Color('#7d7568'), seed + 305));
    q = new T.CylinderGeometry(0.03, 0.035, 1.1, 6); q.translate(-1.25, 0.55, zf + 0.75); L.push(fac(q, () => new T.Color('#4a3a2c'), seed + 306));
    q = new T.BoxGeometry(0.16, 0.2, 0.16); q.translate(-1.25, 1.18, zf + 0.75); L.push(fac(q, () => new T.Color('#ffd47a'), seed + 307));
    q = new T.ConeGeometry(0.14, 0.1, 4); q.rotateY(Math.PI / 4); q.translate(-1.25, 1.33, zf + 0.75); L.push(fac(q, () => new T.Color('#3e3a34'), seed + 308));
  }
  if (lv >= 3) {
    /* the upper floor's window and its flower box (the walls themselves are taller: loopHouse) */
    [[0.45, 0.32, 0.4], [-0.4, 0.32, 0.4]].forEach(([x, w, hh], k) => { q = new T.BoxGeometry(w + 0.08, hh + 0.08, 0.04); q.translate(x, y0 + 1.25, zf + 0.04); L.push(fac(q, () => new T.Color('#f4ecd8'), seed + 320 + k));
      q = new T.BoxGeometry(w - 0.04, hh - 0.04, 0.04); q.translate(x, y0 + 1.25, zf + 0.06); L.push(fac(q, () => new T.Color('#ffe07a'), seed + 326 + k)); });
    q = new T.BoxGeometry(1.5, 0.07, 0.1); q.translate(0, y0 + 0.98, zf + 0.06); L.push(fac(q, () => new T.Color('#6e4426'), seed + 324)); /* the beam between the floors */
  }
  if (lv >= 4) {
    const S = seed + 340;
    if (id === 'fisher') { /* a reed fence and a rack of drying fish */ for (let k = 0; k < 9; k++) { q = new T.CylinderGeometry(0.02, 0.025, 0.6 + (k % 3) * 0.08, 5); q.translate(1.15 + k * 0.07, 0.3, -0.4 + (k % 2) * 0.03); L.push(fac(q, () => tone('#c9b26a', k, 0.3), S + k)); }
      q = new T.BoxGeometry(0.9, 0.04, 0.04); q.translate(1.45, 0.75, 0.5); L.push(fac(q, () => new T.Color('#7a5232'), S + 10)); [1.15, 1.75].forEach((x, k) => { q = new T.CylinderGeometry(0.03, 0.03, 0.8, 5); q.translate(x, 0.4, 0.5); L.push(fac(q, () => new T.Color('#7a5232'), S + 11 + k)); });
      for (let k = 0; k < 3; k++) { q = ico(0.08, 0, S + 14 + k); q.scale(0.6, 1.6, 0.5); q.translate(1.3 + k * 0.15, 0.6, 0.5); L.push(fac(q, () => new T.Color('#9fb3c2'), S + 14 + k)); } }
    if (id === 'knitter') { /* a washing line of jumpers */ [1.05, 2.05].forEach((x, k) => { q = new T.CylinderGeometry(0.03, 0.03, 1.1, 5); q.translate(x, 0.55, 0.3); L.push(fac(q, () => new T.Color('#7a5232'), S + k)); });
      q = new T.BoxGeometry(1.0, 0.015, 0.015); q.translate(1.55, 1.05, 0.3); L.push(fac(q, () => new T.Color('#f4ecd8'), S + 3));
      ['#e9849e', '#7fbfe0', '#f6d24a'].forEach((c, k) => { q = new T.BoxGeometry(0.22, 0.26, 0.03); q.translate(1.25 + k * 0.3, 0.9, 0.3); L.push(fac(q, (cx, cy, cz, i) => tone(c, i, 0.2), S + 4 + k)); }); }
    if (id === 'miner') { /* glowing crystal lamps at the front corners */ [[-0.95, zf + 0.15], [0.95, zf + 0.15]].forEach(([x, z], k) => { q = new T.CylinderGeometry(0.05, 0.06, 0.5, 6); q.translate(x, 0.25, z); L.push(fac(q, () => new T.Color('#5a4a3a'), S + k));
      q = new T.OctahedronGeometry(0.11, 0); q.scale(1, 1.7, 1); q.translate(x, 0.66, z); L.push(fac(q, () => new T.Color(k ? '#9f7ff0' : '#7fd3ef'), S + 2 + k)); }); }
    if (id === 'diver') { /* a shell wreath on the door and an anchor by the wall */ for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283; q = ico(0.04, 0, S + k); q.translate(-0.4 + Math.cos(a) * 0.12, y0 + 0.62 + Math.sin(a) * 0.12, zf + 0.08); L.push(fac(q, () => new T.Color(k % 2 ? '#f6e1d0' : '#f2b5a0'), S + k)); }
      q = new T.TorusGeometry(0.18, 0.035, 5, 10, Math.PI); q.rotateZ(Math.PI); q.translate(1.2, 0.2, 0.5); L.push(fac(q, () => new T.Color('#5d6670'), S + 10)); q = new T.BoxGeometry(0.05, 0.5, 0.05); q.translate(1.2, 0.32, 0.5); L.push(fac(q, () => new T.Color('#5d6670'), S + 11)); }
    if (id === 'glass') { /* glass floats on posts that catch the light */ [[-1.0, 0.55], [1.05, 0.55], [1.15, -0.3]].forEach(([x, z], k) => { q = new T.CylinderGeometry(0.025, 0.03, 0.7, 5); q.translate(x, 0.35, z); L.push(fac(q, () => new T.Color('#4a3a2c'), S + k));
      q = new T.SphereGeometry(0.12, 10, 8); q.translate(x, 0.8, z); L.push(fac(q, () => new T.Color(['#e5823a', '#f2c23c', '#e8506a'][k]), S + 3 + k)); }); }
    if (id === 'mason') { /* dry-stone walls round the yard's front corners */ [[-1.1, 0.3, 0.5], [1.1, 0.3, 0.5]].forEach(([x, z, w], k) => { for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) { q = new T.BoxGeometry(0.2, 0.14, 0.16); q.translate(x + (k ? 1 : -1) * c * 0.21, 0.07 + r * 0.14, z + 0.2 + (r % 2) * 0.04); L.push(fac(q, (cx, cy, cz, i) => tone('#b7ae9c', i + c + r, 0.35), S + k * 10 + r * 3 + c)); } }); }
  }
}
/* the pictures on the cards and over the ring: the house at each level */
function homeIcon(x, lv) {
  const f = (c) => { x.fillStyle = c; x.fill(); x.stroke(); }, tall = lv >= 3 ? 10 : 0;
  x.beginPath(); x.rect(-16, -2 - tall, 32, 20 + tall); f('#c9a06a');
  x.beginPath(); x.moveTo(-20, -2 - tall); x.lineTo(0, -18 - tall); x.lineTo(20, -2 - tall); x.closePath(); f('#c9708a');
  x.beginPath(); x.rect(-11, 4, 8, 14); f('#8a4a32'); x.beginPath(); x.rect(3, 4, 9, 8); f('#ffe07a');
  if (lv >= 3) { x.beginPath(); x.rect(-4, -9, 8, 6); f('#ffe07a'); }
  if (lv >= 2) { x.beginPath(); x.rect(8, -16 - tall, 5, 9); f('#a3998a'); x.beginPath(); x.moveTo(-14, 2); x.lineTo(0, -3); x.lineTo(1, 1); x.lineTo(-13, 6); x.closePath(); f('#b5562f'); }
  if (lv >= 4) { x.fillStyle = '#f6d24a'; [[18, -18], [-20, -14], [22, 6]].forEach(([a, b]) => { x.beginPath(); for (let k = 0; k < 8; k++) { const r = k % 2 ? 2 : 6, an = k / 8 * 6.283; x.lineTo(a + Math.cos(an) * r, b + Math.sin(an) * r); } x.closePath(); x.fill(); x.stroke(); }); }
}
[1, 2, 3, 4].forEach((lv) => { ISLE_ICON['home' + lv] = (x) => homeIcon(x, lv); });
