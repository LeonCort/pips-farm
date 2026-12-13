/* ---------- friends' orders and the home stars (Leon, 2026-12-13: "1C now, then 1A home plot") ----------
   Leon's daughter finished the island with piles of wood and stone and nothing left to spend them on. So every morning
   up to three friends who live in the settlement ask for something: a sign by each of them with the price in pictures
   and their face over it. Paying it is a thank-you: the friend hops, coins fly to the counter and the friend gives one
   heart. Hearts show under each face on the friends board (village.js boardDraw); every eight hearts in all light one
   of the five home stars over the board. Orders keep coming after the ending, so the piles always have a use.
   Next (plan 1A): a home plot to build on, where coins and materials buy pieces. */
const ORD_N = 3, ORD_HEART_MAX = 5, ORD_STAR = 8; /* orders a day, hearts per friend, hearts per star (8 friends x 5 = 5 stars) */
/* what each friend asks for: their own trade first, then a basic; a find is asked for in small numbers */
const ORD_WANT = { smith: ['stone', 'log'], baker: ['berry', 'log'], mason: ['stone', 'crystal'], knitter: ['berry', 'crystal'], miner: ['crystal', 'stone'],
  fisher: ['log', 'reed'], diver: ['berry', 'pearl'], glass: ['stone', 'ember'] };
const ordS = () => state.isle.ord || (state.isle.ord = { day: 0, list: [], hearts: {}, asked: {}, done: 0 });
const ordHearts = (id) => ordS().hearts[id] || 0;
const ordTotal = () => Object.keys(ordS().hearts).reduce((n, k) => n + Math.min(ORD_HEART_MAX, ordS().hearts[k]), 0);
const ordStars = () => Math.min(5, Math.floor(ordTotal() / ORD_STAR));
const ORD = { faces: {}, sp: [], spots: {}, starSp: null, starKey: '', t: 0 };
/* the price, by how far the settlement has come: a basic grows with the number of friends at home */
function ordCost(id) {
  const W = ORD_WANT[id], s = 1 + 0.5 * villageLv(), c = {};
  W.forEach((t, k) => { if (FINDS.indexOf(t) >= 0) c[t] = t === 'reed' ? 2 : 1; else if (t === 'crystal') c[t] = Math.round(2 + s); else c[t] = Math.round((k ? 4 : 6) * s); });
  return c;
}
/* where the friend stands now (people.js, bakery.js, loop.js) */
function ordFriendAt(id) {
  const g = id === 'smith' ? SM.g : id === 'baker' ? BK.g : LP.folk[id] && LP.folk[id].g;
  return g && g.visible ? [g.position.x, g.position.z] : null;
}
/* a free, walkable place for the sign a little in front of the friend: off their ring, the house and other signs */
function ordSpot(id) {
  if (ORD.spots[id]) return ORD.spots[id];
  const at = ordFriendAt(id); if (!at) return null;
  const rings = [ANVIL_RING, OVEN_RING].concat(Object.keys(SPOT_AT).map((k) => ({ x: SPOT_AT[k][0], z: SPOT_AT[k][1] })));
  for (const r of [1.3, 1.7, 2.2]) for (const a of [0.6, -0.6, 0, 1.2, -1.2, 1.9, -1.9, Math.PI]) {
    const x = at[0] + Math.sin(a) * r, z = at[1] + Math.cos(a) * r;
    if (!walkFree(x, z, 0.3) || campNear(x, z, 0.9) || rings.some((o) => Math.hypot(o.x - x, o.z - z) < 1.3)) continue;
    if (signs.some((s) => Math.hypot(s.x - x, s.z - z) < 1.6) || nodes.some((n) => Math.hypot(n.x - x, n.z - z) < 0.9)) continue;
    if (Object.keys(ORD.spots).some((k) => Math.hypot(ORD.spots[k][0] - x, ORD.spots[k][1] - z) < 1.6)) continue;
    if (!reachOk(x, z)) continue;
    return (ORD.spots[id] = [x, z]);
  }
  return null;
}
/* a new day: the three friends who were asked longest ago post an order (an unpaid one from yesterday is replaced) */
function ordWake() {
  const O = ordS(); O.day++;
  O.list.forEach((o) => { delete state.isle.paid['q:ord-' + o.id + '-' + o.day]; });
  const home = VILLAGERS.map((v) => v.id).filter((id) => housed(id) && ORD_WANT[id]);
  home.sort((a, b) => (O.asked[a] || 0) - (O.asked[b] || 0) || home.indexOf(a) - home.indexOf(b));
  O.list = home.slice(0, ORD_N).map((id) => { O.asked[id] = O.day; return { id, day: O.day, cost: ordCost(id), done: 0 }; });
  ORD.spots = {}; isleSigns();
}
/* three sign slots for isleSigns: each one is an order while it is open (the id holds the day, so a new day makes a new sign) */
for (let k = 0; k < ORD_N; k++) {
  const o = () => { const L = state.isle && state.isle.ord ? state.isle.ord.list : []; return L[k] && !L[k].done ? L[k] : null; };
  ISLE_KEYS.push({
    get id() { const q = o(); return q ? 'ord-' + q.id + '-' + q.day : 'ord-none' + k; },
    ok: () => { const q = o(); return !!(q && housed(q.id) && ordSpot(q.id)); },
    get x() { const q = o(); return q ? ordSpot(q.id)[0] : 0; },
    get z() { const q = o(); return q ? ordSpot(q.id)[1] : 0; },
    get cost() { const q = o(); return q ? q.cost : {}; },
    open: () => { const q = o(); if (q) ordThanks(q); }
  });
}
/* paid: the friend hops, coins fly to the counter, one more heart (and maybe a new home star) */
function ordThanks(q) {
  const O = ordS(); q.done = 1; O.done++;
  const before = ordStars(); O.hearts[q.id] = Math.min(ORD_HEART_MAX, ordHearts(q.id) + 1);
  if (q.id === 'smith') SM.hop = 1; else if (q.id === 'baker') BK.hop = 1; else if (LP.folk[q.id]) LP.folk[q.id].hop = 1;
  const at = ordFriendAt(q.id) || [pip.position.x, pip.position.z], tot = Object.keys(q.cost).reduce((n, t) => n + q.cost[t], 0), coins = Math.max(3, Math.round(tot * 0.5));
  for (let k = 0; k < coins; k++) setTimeout(() => invFly('coin', tmpV.set(at[0], 1.2, at[1]).clone()), k * 70);
  burst(at[0], 1.5, at[1], 10); Snd.play('success', { gain: 0.5, f: 'E6' }); Snd.play('sparkle', { gain: 0.35 }, 0.2);
  if (typeof xpGain === 'function') xpGain(6);
  boardDraw(); ordStarDraw();
  if (ordStars() > before) { burst(BOARD.x, 2.6, BOARD.z, 18); Snd.play('success', { gain: 0.55, f: 'G6' }, 0.5); Snd.play('sparkle', { gain: 0.45 }, 0.7); ORD.pop = 1; }
  save();
}
/* the friend's face over their sign, so a child knows who is asking */
function ordFace(id) {
  if (ORD.faces[id]) return ORD.faces[id];
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), v = VILLAGERS.find((q) => q.id === id);
  x.beginPath(); x.arc(64, 64, 58, 0, 7); x.fillStyle = '#fff6e4'; x.fill(); x.lineWidth = 6; x.strokeStyle = '#6e4426'; x.stroke();
  boardFace(x, v, 64, 72, 0.95, 3);
  return (ORD.faces[id] = new T.CanvasTexture(c));
}
/* hearts under a face on the friends board (called from boardDraw) */
function ordBoardHearts(x, id, cx, cy) {
  const n = state.isle && state.isle.ord ? ordHearts(id) : 0; if (!n && !(state.isle && state.isle.ord)) return;
  for (let k = 0; k < ORD_HEART_MAX; k++) { const hx = cx - 42 + k * 21, hy = cy + 34; x.save(); x.translate(hx, hy); x.scale(0.46, 0.46);
    x.beginPath(); x.moveTo(0, 20); x.bezierCurveTo(-34, -4, -16, -30, 0, -10); x.bezierCurveTo(16, -30, 34, -4, 0, 20); x.closePath();
    x.fillStyle = k < n ? '#e8506a' : 'rgba(110,68,38,0.25)'; x.fill(); if (k < n) { x.lineWidth = 5; x.strokeStyle = '#fff6e4'; x.stroke(); } x.restore(); }
}
/* the five home stars over the friends board: grey until lit */
const ordStarCv = document.createElement('canvas'); ordStarCv.width = 320; ordStarCv.height = 72; const ordStarTex = new T.CanvasTexture(ordStarCv);
function ordStarDraw() {
  const n = ordStars(), key = n + ':' + (state.isle.ord ? 1 : 0); if (key === ORD.starKey) return; ORD.starKey = key;
  const x = ordStarCv.getContext('2d'); x.clearRect(0, 0, 320, 72);
  x.beginPath(); x.roundRect(4, 4, 312, 64, 32); x.fillStyle = '#fff6e4'; x.fill(); x.lineWidth = 5; x.strokeStyle = '#6e4426'; x.stroke();
  for (let k = 0; k < 5; k++) { x.save(); x.translate(40 + k * 60, 37); x.beginPath(); for (let q = 0; q < 10; q++) { const r = q % 2 ? 10 : 24, a = q * Math.PI / 5 - Math.PI / 2; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.closePath();
    x.fillStyle = k < n ? '#f6c84a' : '#d8cdb8'; x.fill(); x.lineWidth = 4; x.strokeStyle = k < n ? '#b07a1a' : '#a89a80'; x.stroke(); x.restore(); }
  ordStarTex.needsUpdate = true;
}
/* every frame: the faces follow the order signs; the stars show once the first friend has asked for something */
ISLE_STEPS.push((dt) => {
  if (!state.isle) return;
  if (!state.isle.ord && VILLAGERS.some((v) => housed(v.id))) { ordWake(); boardDraw(); } /* the first friend home: no need to wait for a night */
  if (!ORD.starSp) { ORD.starSp = isleSprite(ordStarTex, 1); ORD.starSp.scale.set(1.5, 0.34, 1); ORD.starSp.position.set(BOARD.x, 2.55, BOARD.z); sc.add(ORD.starSp); }
  ORD.starSp.visible = !!state.isle.ord && boardG.visible; if (ORD.starSp.visible) ordStarDraw();
  ORD.pop = Math.max(0, (ORD.pop || 0) - dt * 1.2); const sp = 1 + 0.35 * Math.sin(ORD.pop * Math.PI); ORD.starSp.scale.set(1.5 * sp, 0.34 * sp, 1);
  ORD.t -= dt; if (ORD.t <= 0) { ORD.t = 2; const O = state.isle.ord; if (O && O.list.some((q, k) => !q.done && housed(q.id) && !signs.some((s) => s.key === 'q:ord-' + q.id + '-' + q.day) && ordSpot(q.id))) isleSigns(); } /* a friend who was still walking home gets their sign once they stand still */
  const live = signs.filter((s) => s.kind === 'key' && /^ord-/.test(s.K.id));
  while (ORD.sp.length < live.length) { const f = isleSprite(null, 0.62); sc.add(f); ORD.sp.push(f); }
  ORD.sp.forEach((f, k) => { const s = live[k]; f.visible = !!s; if (!s) return; const id = s.K.id.split('-')[1]; if (f.material.map !== ordFace(id)) { f.material.map = ordFace(id); f.material.needsUpdate = true; }
    f.position.set(s.x, 2.85 + s.open * 0.9 + (reduced ? 0 : Math.sin(time * 2 + k) * 0.04), s.z); });
});
