/* ---------- the home plot (plan 1A, Leon 2026-12-13: "an endless base loop that is rewarding in itself") ----------
   The north-west corner of home (h4) is a fenced plot of six lots. Standing in an empty lot's rope ring opens a card
   for each thing that can go there: a berry bed (berries), a flower bed (flowers sell for coins) and, once the Meadow
   is Pip's, a beehive (honey). Every morning each one has something ready: berries on the bushes, flowers in bloom,
   a honey pot, with a picture bubble over it. Walking up to it gathers it; the pieces fly to the counters. So the
   piles always grow a little each day, and the friends' orders and every price can be paid from home.
   More "ways" come with more islands (Leon's list: Mine lanterns, Stone walls, Marsh fish pond, Coral shell decor,
   Winter ice house, Ember kiln, Lagoon beach hut); each is one more entry in PLOT_KIND. */
const PLOT_KIND = {
  bed: { cost: { log: 6, berry: 4 }, pic: 'berry', give: [['berry', 4]], ok: () => true },
  flowers: { cost: { log: 4, berry: 2, stone: 2 }, pic: 'flowers', give: [['coin', 2]], ok: () => true },
  hive: { cost: { log: 8, stone: 4, honey: 1 }, pic: 'honey', give: [['honey', 1]], ok: () => !!HAS.m0 } /* bees come home from the Meadow */
};
const PLOT = { m: {}, sp: {}, fence: null, t: 0 };
PLOT_LOTS.forEach((p, n) => Object.keys(PLOT_KIND).forEach((kind) => { const K = PLOT_KIND[kind]; BLD['lot' + n + kind] = { max: 1, cost: [null, K.cost], pic: [null, K.pic], zero: true, plot: { n, kind } }; }));
const plotS = () => state.isle.plot || (state.isle.plot = {});
/* the cards in an empty lot's ring (spots.js); null = not a lot */
function plotSpotKeys(id) {
  if (!/^lot\d$/.test(id)) return null; const n = +id[3];
  if (!HAS.h4 || plotS()[n]) return [];
  return Object.keys(PLOT_KIND).filter((k) => PLOT_KIND[k].ok()).map((k) => 'lot' + n + k);
}
/* a lot was built (build.js bldUp) */
function plotBuilt(k) {
  const P = BLD[k].plot; plotS()[P.n] = { kind: P.kind, ready: 1 }; save();
  plotMesh(P.n); const g = PLOT.m[P.n]; if (g) { bldPop = { g, t: 0 }; burst(g.position.x, 0.6, g.position.z, 14); }
}
/* what it gives, in pictures: the thing and how many, with a sun (every morning) */
function plotEff(x, k) { const K = PLOT_KIND[BLD[k].plot.kind]; isleIcon(x, 'sun', 24, 30, 0.6); K.give.forEach(([t, c]) => { isleIcon(x, t, 48, 56, 0.9); x.font = 'bold 26px sans-serif'; x.fillStyle = PAL.ink; x.fillText('x' + c, 60, 88); }); }
/* every morning (tiers.js tierWake) */
function plotWake() { const S = plotS(); Object.keys(S).forEach((n) => { S[n].ready = 1; }); }

ISLE_ICON.flowers = (x) => {
  const f = (c) => { x.fillStyle = c; x.fill(); x.stroke(); };
  [[-12, -4, '#f29ab8'], [12, -6, '#f6d24a'], [0, -14, '#e9684a']].forEach(([a, b, c]) => { x.beginPath(); x.moveTo(a, b + 6); x.lineTo(a * 0.5, 20); x.strokeStyle = '#4f7d34'; x.stroke(); x.strokeStyle = '#3a2414';
    for (let q = 0; q < 5; q++) { const an = q / 5 * 6.283; x.beginPath(); x.arc(a + Math.cos(an) * 6, b + Math.sin(an) * 6, 4.5, 0, 7); f(c); } x.beginPath(); x.arc(a, b, 3.5, 0, 7); f('#fff6e4'); });
  x.beginPath(); x.rect(-18, 16, 36, 7); f('#8a5f3c');
};

/* ---- the fence round the plot, with a gate to the east ---- */
function plotFence() {
  if (PLOT.fence) return; const [x0, z0, x1, z1] = PLOT_BOX, L = []; let q, k = 0;
  const post = (x, z) => { q = new T.CylinderGeometry(0.06, 0.07, 0.8, 6); q.translate(x, 0.4, z); L.push(fac(q, (cx, cy, cz, i) => shadeY('#8a5f3c', cy, 0, 0.8, i, 0.4), 3500 + (k++ % 40))); };
  const rail = (ax, az, bx, bz) => { const len = Math.hypot(bx - ax, bz - az); [0.35, 0.62].forEach((y) => { q = new T.BoxGeometry(len, 0.06, 0.05); q.rotateY(-Math.atan2(bz - az, bx - ax)); q.translate((ax + bx) / 2, y, (az + bz) / 2); L.push(fac(q, '#a8774f', 3560)); }); };
  const run = (ax, az, bx, bz) => { const n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / 1.2)); for (let s = 0; s <= n; s++) post(ax + (bx - ax) * s / n, az + (bz - az) * s / n); rail(ax, az, bx, bz); };
  run(x0, z0, x1, z0); run(x0, z0, x0, z1); run(x0, z1, x1, z1); run(x1, z0, x1, -11.6); run(x1, -10.0, x1, z1); /* the gate gap faces the north wood */
  const g = new T.Group(); sc.add(g); islandMix(L,'wood', g); PLOT.fence = g;
}
/* ---- the pieces ---- */
function plotMesh(n) {
  const S = plotS()[n]; if (!S || PLOT.m[n]) return; const [x, z] = PLOT_LOTS[n], g = new T.Group(); g.position.set(x, 0, z); sc.add(g); PLOT.m[n] = g; const L = [], R = []; let q;
  const soil = () => { q = new T.BoxGeometry(2.0, 0.16, 1.5); q.translate(0, 0.08, 0); L.push(fac(q, (cx, cy, cz, i) => tone('#6b4a3c', i, 0.3), 3600 + n)); islandTag(L,L.length-1,'soil');
    [-1, 1].forEach((s) => { q = new T.BoxGeometry(2.1, 0.2, 0.08); q.translate(0, 0.1, s * 0.78); L.push(fac(q, '#a8774f', 3610)); q = new T.BoxGeometry(0.08, 0.2, 1.6); q.translate(s * 1.03, 0.1, 0); L.push(fac(q, '#a8774f', 3611)); }); islandTag(L,1,'wood'); };
  if (S.kind === 'bed') { soil(); for (let k = 0; k < 3; k++) { const bx = -0.6 + k * 0.6; q = ico(0.26, 1, 3620 + k, 0.03); q.scale(1, 0.8, 1); q.translate(bx, 0.36, 0); L.push(fac(q, (cx, cy, cz, i) => tone('#5d8a3a', i, 0.35), 3620 + k));
      for (let b = 0; b < 5; b++) { const a = b / 5 * 6.283 + k; q = ico(0.06, 1, 3630 + b); q.translate(bx + Math.cos(a) * 0.2, 0.42 + Math.sin(b * 2.1) * 0.08, Math.sin(a) * 0.2); R.push(fac(q, '#d6406a', 3630 + b)); } } }
  else if (S.kind === 'flowers') { soil(); for (let k = 0; k < 12; k++) { const fx = -0.8 + (k % 4) * 0.53, fz = -0.45 + Math.floor(k / 4) * 0.45; q = new T.CylinderGeometry(0.012, 0.015, 0.4, 4); q.translate(fx, 0.36, fz); L.push(fac(q, '#4f7d34', 3640));
      q = ico(0.09, 1, 3641 + k); q.scale(1, 0.55, 1); q.translate(fx, 0.58, fz); R.push(fac(q, ['#f29ab8', '#f6d24a', '#e9684a', '#fffbf4', '#b48ad8'][k % 5], 3641 + k)); } }
  else { /* a beehive: two boxes on legs, a little roof, a honey pot when there is honey */
    [-0.35, 0.35].forEach((px) => [-0.3, 0.3].forEach((pz) => { q = new T.BoxGeometry(0.07, 0.35, 0.07); q.translate(px, 0.17, pz); L.push(fac(q, '#7a5230', 3650)); }));
    [0.5, 0.85].forEach((y, k) => { q = new T.BoxGeometry(0.9, 0.33, 0.8); q.translate(0, y, 0); L.push(fac(q, (cx, cy, cz, i) => tone(k ? '#f2c14a' : '#e8b33c', i, 0.25), 3651 + k)); });
    q = new T.ConeGeometry(0.75, 0.32, 4); q.rotateY(Math.PI / 4); q.translate(0, 1.18, 0); L.push(fac(q, '#b5562f', 3653));
    q = new T.BoxGeometry(0.2, 0.05, 0.05); q.translate(0, 0.42, 0.41); L.push(fac(q, '#3a2414', 3654));
    q = new T.CylinderGeometry(0.14, 0.12, 0.2, 10); q.translate(0.62, 0.1, 0.45); R.push(fac(q, '#f2a13c', 3655)); q = new T.CylinderGeometry(0.15, 0.15, 0.04, 10); q.translate(0.62, 0.21, 0.45); R.push(fac(q, '#fff6e4', 3656)); }
  islandMix(L,S.kind==='bed'||S.kind==='flowers'?'leaf':'boards', g);
  const r = new T.Group(); g.add(r); if (R.length) islandMix(R,S.kind==='flowers'?'petal':S.kind==='bed'?'fruit':'ceramic', r); g.userData.ripe = r;
  const sp = isleSprite(isleBubble(PLOT_KIND[S.kind].give[0][0]), 0.75); sp.position.set(x, 1.7, z + 0.3); sc.add(sp); PLOT.sp[n] = sp;
  lookFoot(x, z, 1.1, 0.85); LOOK.solid.push([x - 0.5, z, 0.55, 'plot'], [x + 0.5, z, 0.55, 'plot']);
}
function plotInit() {
  plotFence(); Object.keys(plotS()).forEach((n) => plotMesh(+n)); LOOK.plot = PLOT.fence;
}
function plotStep(dt) {
  if (!state.isle) return; if (!PLOT.fence) plotInit();
  const on = !!HAS.h4; PLOT.fence.visible = on; const S = plotS(), pp = pip.position;
  Object.keys(PLOT.m).forEach((n) => { const g = PLOT.m[n], L = S[n], sp = PLOT.sp[n]; g.visible = on; const ready = on && L && L.ready;
    g.userData.ripe.visible = !!ready; sp.visible = !!ready; if (ready) sp.position.y = 1.7 + (reduced ? 0 : Math.abs(Math.sin(time * 3 + +n)) * 0.15);
    if (!ready || enSleep) return; const [x, z] = PLOT_LOTS[n];
    if (Math.abs(pp.x - x) < 1.3 && pp.z > z - 1.2 && pp.z < z + 1.9) { /* walked up to it: gather */
      L.ready = 0; save(); PLOT_KIND[L.kind].give.forEach(([t, c]) => { if (FINDS.indexOf(t) >= 0) { state.isle.store[t] = storeN(t) + c; invDirty = true; invWig(t); return; } /* a find goes straight to its counter */
        for (let k = 0; k < c; k++) setTimeout(() => invFly(t, new T.Vector3(x + (k - c / 2) * 0.3, 0.8, z)), k * 90); });
      burst(x, 0.8, z, 8); Snd.play('pop', { gain: 0.45, f: 600 }); Snd.play('sparkle', { gain: 0.35 }, 0.1); } });
}
ISLE_STEPS.push(plotStep);
