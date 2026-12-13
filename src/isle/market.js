/* ---------- market day (Leon 2026-12-13: piles of wood and stone with nothing to spend them on; a 5-6 hour game) ----------
   A stall on the village green (h3). Every seventh morning it opens: a striped awning, baskets, and a trader's cards
   in its rope ring that swap a heap of spare things for coins (logs, stones, berries, honey, flowers' coins come from
   the home plot). The other six days the stall is shut under a cloth, and a sign of seven dots over it shows how many
   mornings are left, so even a child who can't read knows when it opens. Each card can be paid again and again. */
const MARKET = { at: [MARKET_AT.x, MARKET_AT.z], g: null, open: null, shut: null, sp: null, t: 0, key: '' };
const MK_TRADE = { mklog: { give: { log: 12 }, coin: 3 }, mkstone: { give: { stone: 12 }, coin: 3 }, mkberry: { give: { berry: 10 }, coin: 4 }, mkhoney: { give: { honey: 1 }, coin: 4 } };
Object.keys(MK_TRADE).forEach((k) => { const M = MK_TRADE[k], t = Object.keys(M.give)[0]; BLD[k] = { max: 999, cost: [null].concat(Array(999).fill(M.give)), pic: Array(1000).fill(t), zero: true, market: M }; });
SPOT_AT.market = [MARKET.at[0], MARKET.at[1] + 1.4];
const mkDay = () => Math.floor(state.clock / DAY);
const mkOpen = () => !!HAS.h3 && mkDay() % 7 === 6; /* the seventh morning, the 14th, ... */
const mkLeft = () => 6 - (mkDay() % 7); /* mornings until it opens */
/* the trader's cards in the stall's ring (spots.js); null = not the market's ring */
function mkSpotKeys(id) { if (id !== 'market') return null; if (!mkOpen()) return []; return Object.keys(MK_TRADE).filter((k) => k !== 'mkhoney' || haveN('honey') > 0); }
/* a trade was paid (build.js bldUp): the coins fly to the counter */
function mkSold(k) {
  const M = BLD[k].market, [x, z] = MARKET.at; for (let q = 0; q < M.coin; q++) setTimeout(() => invFly('coin', new T.Vector3(x + (q - M.coin / 2) * 0.3, 1.2, z)), q * 110);
  burst(x, 1.4, z, 10); Snd.play('ding', { gain: 0.45 });
}
function mkEff(x, k) { const M = BLD[k].market; isleIcon(x, 'coin', 46, 46, 1.2); x.font = 'bold 26px sans-serif'; x.fillStyle = PAL.ink; x.fillText('x' + M.coin, 58, 86); }

function mkMesh() {
  const [x, z] = MARKET.at, g = new T.Group(); g.position.set(x, 0, z); sc.add(g); MARKET.g = g; let q; const L = [], O = [], S = [];
  q = new T.BoxGeometry(1.8, 0.1, 0.8); q.translate(0, 0.75, 0); L.push(fac(q, (cx, cy, cz, i) => tone('#c99f6c', i, 0.3), 3700)); /* the counter */
  q = new T.BoxGeometry(1.7, 0.7, 0.05); q.translate(0, 0.35, 0.36); L.push(fac(q, '#a8774f', 3701));
  [-0.85, 0.85].forEach((px) => [-0.35, 0.35].forEach((pz) => { q = new T.CylinderGeometry(0.04, 0.05, 1.9, 6); q.translate(px, 0.95, pz); L.push(fac(q, '#7a5230', 3702)); }));
  for (let s = 0; s < 6; s++) { q = new T.BoxGeometry(0.32, 0.04, 1.0); q.rotateX(-0.3); q.translate(-0.8 + s * 0.32, 1.95, 0.05); O.push(fac(q, s % 2 ? '#fff6e4' : '#e9684a', 3710 + s)); } /* the striped awning */
  [['log', -0.55], ['berry', 0], ['stone', 0.55]].forEach(([t, px], k) => { q = new T.CylinderGeometry(0.2, 0.15, 0.16, 10); q.translate(px, 0.88, 0); O.push(fac(q, '#b98a52', 3720 + k));
    for (let b = 0; b < 4; b++) { q = ico(0.07, 1, 3730 + b); q.translate(px + (b % 2 - 0.5) * 0.12, 0.98, (b > 1 ? 0.06 : -0.06)); O.push(fac(q, { log: '#9b6d41', berry: '#d6406a', stone: '#9aa3a8' }[t], 3730 + b)); } });
  q = new T.BoxGeometry(1.9, 0.5, 0.9); q.translate(0, 1.05, 0); S.push(fac(q, (cx, cy, cz, i) => tone('#b8a27a', i, 0.25), 3740)); /* the cloth when it is shut */
  merged(L.map((p) => (p.index ? p.toNonIndexed() : p)), MAT, g);
  MARKET.open = new T.Group(); g.add(MARKET.open); merged(O.map((p) => (p.index ? p.toNonIndexed() : p)), MAT, MARKET.open);
  MARKET.shut = new T.Group(); g.add(MARKET.shut); merged(S.map((p) => (p.index ? p.toNonIndexed() : p)), MAT, MARKET.shut);
  MARKET.sp = isleSprite(null, 1.0); MARKET.sp.scale.set(1.4, 0.5, 1); MARKET.sp.position.set(x, 2.5, z); sc.add(MARKET.sp);
  lookFoot(x, z, 1.1, 0.6); LOOK.solid.push([x - 0.5, z, 0.5, 'market'], [x + 0.5, z, 0.5, 'market']); LOOK.market = g;
}
/* the sign over the shut stall: seven dots, the ones still to wait for filled; an open stall shows a coin */
function mkSign() {
  const open = mkOpen(), key = open ? 'open' : 'left' + mkLeft(); if (key === MARKET.key) return; MARKET.key = key;
  const c = document.createElement('canvas'); c.width = 280; c.height = 100; const x = c.getContext('2d');
  x.fillStyle = '#fff6e4'; x.strokeStyle = PAL.ink; x.lineWidth = 6; x.beginPath(); x.roundRect(6, 6, 268, 88, 30); x.fill(); x.stroke();
  if (open) { isleIcon(x, 'coin', 140, 50, 1.3); [70, 210].forEach((px) => isleIcon(x, 'sun', px, 50, 0.8)); }
  else for (let q = 0; q < 7; q++) { x.beginPath(); x.arc(32 + q * 36, 50, 13, 0, 7); x.fillStyle = q === 6 ? '#f2c14a' : q < mkDay() % 7 ? '#7cc85a' : '#e0d6c0'; /* green: mornings gone by this week; gold: market day */ x.fill(); x.lineWidth = 3.5; x.stroke(); }
  const tex = new T.CanvasTexture(c); if (MARKET.sp.material.map) MARKET.sp.material.map.dispose(); MARKET.sp.material.map = tex; MARKET.sp.material.needsUpdate = true;
}
function mkStep(dt) {
  if (!state.isle) return; if (!MARKET.g) mkMesh();
  MARKET.t -= dt; if (MARKET.t > 0) return; MARKET.t = 0.5;
  const on = !!HAS.h3, open = mkOpen(); MARKET.g.visible = MARKET.sp.visible = on; MARKET.open.visible = open; MARKET.shut.visible = !open;
  if (on) mkSign();
}
ISLE_STEPS.push(mkStep);
