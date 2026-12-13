/* ---------- a new island's camp, one piece at a time (Leon, 2026-12-13) ----------
   "The starting island is too crammed ... the animals, the doghouse, the storage could be introduced one by one, even the
   first campsite being a wooden tent picked up from foraging." A new island starts on an empty beach with a sleeping dog
   (the first find, Leon: "the dog is the first thing you find"). Pip wakes it, then builds the camp from what the beach
   gives, each piece at its own rope ring: a lean-to of sticks and leaves (sleep), the campfire (with the paving and the
   lantern strings), the storage yard (after it the first land signs show), then the kennel. The friends board goes up
   when the first friend moves in. The farm boat's dock waits on the west shore (h7) until that land is bought.
   The cat, the wolf and the bear no longer stroll round home from the start: each sleeps somewhere out in the world
   (Meadow, Winter, Marsh) and comes home once Pip finds it.
   Saves from before this (no state.isle.camp) keep everything they have: every piece counts as built. */
const CAMP = { t: 0, kennel: null, art: [], nap: [3.3, 3.9], wild: { cat: 'm0', wolf: 'w0', bear: 'r0' }, spot: {}, home: {} };
const campOn = () => typeof state !== 'undefined' && !!state && !SHOW && !ISLE_OPEN && !!(state.isle && state.isle.camp);
const campShow = (k) => !campOn() || bldLv(k) >= 1; /* is this camp piece there? */
const campLit = () => campShow('fire'); /* the lantern strings and their glow hang with the campfire (cinema.js, foundation.js) */
const campHold = () => campOn() && bldLv('crate') < 1; /* no land signs before the storage yard */
const campDog = () => !campOn() || !!state.isle.camp.dog;
function campNap() { return campOn() && !state.isle.camp.dog && state.pet !== 'none' ? CAMP.nap : null; } /* the dog sleeps here until Pip finds it (engine/dog.js) */
const campBoard = () => !!HAS.h3 && (!campOn() || !!state.isle.ord || VILLAGERS.some((v) => housed(v.id))); /* on the village green (h3), once a friend is home */

/* the first prices: sticks (logs) from the beach trees, the dog's treats (berries) for the yard and the kennel */
function campPrep() {
  if (campOn()) { BLD.tent.cost[1] = { log: 4 }; BLD.tent.pic[1] = 'leanto'; BLD.fire.cost[1] = { log: 5 }; }
}
/* the hammer menu's camp cards, in the order they come */
function campKeys() {
  if (!campOn()) return ['tent', 'fire', 'dog'];
  const L = ['tent'];
  if (bldLv('tent') >= 1) L.push('fire');
  if (bldLv('fire') >= 1 && bldLv('crate') < 1) L.push('crate');
  if (bldLv('crate') >= 1 && campDog() && HAS.h5) L.push(bldLv('kennel') >= 1 ? 'dog' : 'kennel');
  return L;
}
/* the rope rings in the camp (spots.js): null = not a camp ring, the usual rule */
function campSpotKeys(id) {
  if (id === 'gear' && !HAS.h1) return []; /* the gear bench stands by the smithy (h1) */
  if (id === 'dog' && !HAS.h5) return []; /* the kennel is in the north wood (h5) */
  if (!campOn()) return null;
  const lv = bldLv;
  if (id === 'tent') return lv('tent') < BLD.tent.max ? ['tent'] : [];
  if (id === 'fire') return lv('tent') >= 1 && lv('fire') < BLD.fire.max ? ['fire'] : [];
  if (id === 'crate') return lv('fire') >= 1 && lv('crate') < 1 ? ['crate'] : [];
  if (id === 'dog') return lv('crate') < 1 || !campDog() ? [] : lv('kennel') < 1 ? ['kennel'] : lv('dog') < BLD.dog.max ? ['dog'] : [];
  if (id === 'gear' && lv('crate') < 1) return [];
  return null;
}
/* the guide arrow on a new island: the sleeping dog, then the next camp piece the counters can pay for */
function campGoal() {
  if (!campOn()) return null;
  if (campNap()) return [CAMP.nap[0], CAMP.nap[1] + 0.9];
  if (bldLv('tent') < 1 && enLow()) return SPOT_AT.tent; /* tired with nowhere to sleep yet: the lean-to's ring */
  for (const k of ['tent', 'fire', 'crate', 'kennel']) if (bldLv(k) < 1 && campKeys().indexOf(k) >= 0 && bldCan(k)) return SPOT_AT[k === 'kennel' ? 'dog' : k];
  return null;
}
/* a camp piece was just built (build.js bldUp) */
function campBuilt(k) {
  if (!campOn()) return;
  campSync();
  if (k === 'crate') { bldPop = { g: storeG.g, t: 0 }; burst(STORE.x, 0.8, STORE.z, 14); isleSigns(); } /* the yard pops up and the first land signs with it */
  if (k === 'kennel' && CAMP.kennel) { bldPop = { g: CAMP.kennel, t: 0 }; burst(KENNEL.x, 0.8, KENNEL.z, 12); dog.hop = 1; bark(0.7); }
  if (k === 'fire' && bldLv('fire') === 1) { CAMP.art.forEach((m) => { m.visible = true; }); burst(FIRE.x, 0.4, FIRE.z, 16); }
}
/* show the pieces that are built, hide the rest */
function campSync() {
  const fire = campShow('fire'), tent = campShow('tent');
  campFlame.g.visible = fire; CAMP.art.forEach((m) => { m.visible = fire; });
  [TENT_RING.pad, TENT_RING.glow].forEach((m) => { m.visible = tent; });
  storeG.g.visible = campShow('crate');
  if (CAMP.kennel) CAMP.kennel.visible = campShow('kennel') && !!HAS.h5;
  if (SPT.bench) SPT.bench.visible = campShow('crate') && !!HAS.h1;
  if (LOOK.barrow) LOOK.barrow.visible = !!HAS.h2;
  LOOK.camp.visible = campShow('crate'); /* the chopping block, the barrels and the wheelbarrow of flowers */
  boardG.visible = campBoard();
}

/* ---- the lean-to: two forked posts, a ridge pole, sticks leaning on it from the back, leaves on top, a bedroll inside ---- */
function campLeanTo(t) {
  const L = [], a = Math.atan2(0.9, 0.98); let q;
  [-0.72, 0.72].forEach((x, k) => { q = new T.CylinderGeometry(0.045, 0.06, 1.1, 6); q.translate(x, 0.55, -0.05); L.push(fac(q, (cx, cy, cz, i) => shadeY('#7a5230', cy, 0, 1.1, i, 0.35), 3400 + k));
    q = new T.CylinderGeometry(0.025, 0.03, 0.26, 5); q.rotateZ(k ? -0.5 : 0.5); q.translate(x + (k ? 0.05 : -0.05), 1.12, -0.05); L.push(fac(q, '#7a5230', 3402 + k)); }); /* the fork */
  q = new T.CylinderGeometry(0.04, 0.04, 1.7, 6); q.rotateZ(Math.PI / 2); q.translate(0, 1.03, -0.05); L.push(fac(q, '#8a5f3c', 3404)); /* the ridge pole */
  for (let k = 0; k < 8; k++) { const x = -0.66 + k * 0.19 + (hash(k, 3405) - 0.5) * 0.04; q = new T.CylinderGeometry(0.03, 0.04, 1.4, 5); q.rotateX(a); q.translate(x, 0.52, -0.5); L.push(fac(q, (cx, cy, cz, i) => tone(k % 2 ? '#8a6038' : '#9b6d41', k, 0.3), 3406 + k)); }
  for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { const k = r * 4 + c, u = (r + 0.5) / 4; q = new T.BoxGeometry(0.46, 0.035, 0.42); q.rotateY((hash(k, 3420) - 0.5) * 0.35); q.rotateX(a); q.translate(-0.57 + c * 0.38 + (r % 2) * 0.08, 0.06 + u * 0.98 + 0.05, -0.92 + u * 0.9 - 0.04);
    L.push(fac(q, (cx, cy, cz, i) => tone(['#5d8a3a', '#6f9a42', '#4f7d34', '#7da64a'][(k + r) % 4], i, 0.3), 3422 + k)); } /* the leaf thatch, in overlapping rows like shingles */
  q = new T.BoxGeometry(1.2, 0.03, 0.7); q.translate(0, 0.015, -0.42); L.push(fac(q, (cx, cy, cz, i) => tone('#8fb35a', i, 0.3), 3440)); /* a bed of leaves */
  q = new T.CylinderGeometry(0.09, 0.09, 0.46, 10); q.rotateZ(Math.PI / 2); q.translate(-0.25, 0.11, -0.45); L.push(fac(q, (cx, cy, cz, i) => shadeY(Math.floor((cx + 1) / 0.07) % 2 ? '#5b88b8' : '#f4f8fb', cy, 0, 0.2, i, 0.3), 3441)); /* the bedroll */
  merged(L.map((p) => (p.index ? p.toNonIndexed() : p)), MAT, t);
}

/* ---- pictures: the lean-to, the storage yard, the kennel ---- */
ISLE_ICON.leanto = (x) => {
  const f = (c) => { x.fillStyle = c; x.fill(); x.stroke(); };
  x.beginPath(); x.moveTo(-20, 18); x.lineTo(14, -14); x.lineTo(20, 18); x.closePath(); f('#6f9a42');
  x.beginPath(); x.moveTo(-14, 12); x.lineTo(8, -8); x.moveTo(-6, 16); x.lineTo(12, 0); x.strokeStyle = '#4f7d34'; x.stroke(); x.strokeStyle = '#3a2414';
  x.beginPath(); x.moveTo(14, -14); x.lineTo(14, 18); x.lineWidth = 4; x.strokeStyle = '#7a5230'; x.stroke(); x.lineWidth = 3; x.strokeStyle = '#3a2414';
  x.beginPath(); x.moveTo(8, -20); x.lineTo(14, -14); x.lineTo(20, -20); x.stroke();
  x.beginPath(); x.moveTo(-22, 18); x.lineTo(22, 18); x.stroke();
};
ISLE_ICON.crate = (x) => {
  const f = (c) => { x.fillStyle = c; x.fill(); x.stroke(); };
  x.beginPath(); x.rect(-20, 4, 40, 10); f('#c99f6c'); /* the deck */
  [[-12, -4], [-4, -4], [4, -4], [-8, -12], [0, -12]].forEach(([a, b]) => { x.beginPath(); x.arc(a, b, 5, 0, 7); f('#b07a46'); x.beginPath(); x.arc(a, b, 2, 0, 7); x.fillStyle = '#e3c08a'; x.fill(); }); /* logs */
  x.beginPath(); x.arc(14, -2, 5, 0, 7); f('#9aa3a8'); x.beginPath(); x.arc(15, -9, 4, 0, 7); f('#e9684a'); /* a stone and a berry */
  [-16, 16].forEach((a) => { x.beginPath(); x.moveTo(a, 14); x.lineTo(a, 20); x.stroke(); });
};
ISLE_ICON.kennel = (x) => {
  const f = (c) => { x.fillStyle = c; x.fill(); x.stroke(); };
  x.beginPath(); x.rect(-16, -4, 32, 22); f('#c99f6c');
  x.beginPath(); x.moveTo(-21, -2); x.lineTo(0, -20); x.lineTo(21, -2); x.closePath(); f('#2f7f8f');
  x.beginPath(); x.moveTo(-7, 18); x.lineTo(-7, 6); x.arc(0, 6, 7, Math.PI, 0); x.lineTo(7, 18); x.closePath(); f('#3a2414');
};
/* what the yard and the kennel do, in pictures (build.js bldEff) */
function campEff(x, k) {
  if (k === 'crate') { isleIcon(x, 'crate', 30, 48, 0.9); x.lineWidth = 5; x.strokeStyle = PAL.ink; x.beginPath(); x.moveTo(54, 48); x.lineTo(70, 48); x.moveTo(64, 40); x.lineTo(72, 48); x.lineTo(64, 56); x.stroke(); isleIcon(x, 'map', 80, 48, 0.55); }
  else { isleIcon(x, 'kennel', 30, 50, 0.9); isleIcon(x, 'dog', 72, 52, 0.75); }
}

/* ---- the animals out in the world: asleep at a quiet spot in their home area until Pip comes by ---- */
function campWildSpot(k) {
  if (CAMP.spot[k]) return CAMP.spot[k];
  const A = AREA_BY[CAMP.wild[k]]; if (!A) return null;
  for (let r = 1.5; r < 5.5; r += 0.5) for (let q = 0; q < 12; q++) { const a = q / 12 * 6.283 + r, x = A.cx + Math.cos(a) * r, z = A.cz + Math.sin(a) * r;
    if (walkFree(x, z, 0) && walkFree(x + 0.6, z, 0) && walkFree(x - 0.6, z, 0) && !nodes.some((n) => Math.hypot(n.x - x, n.z - z) < 1.2) && !signs.some((s) => Math.hypot(s.x - x, s.z - z) < 1.6)) return (CAMP.spot[k] = [x, z]); }
  return (CAMP.spot[k] = [A.cx, A.cz]);
}
function campWildFound(k, d) {
  const C = state.isle.camp; C.pets = C.pets || {}; C.pets[k] = 1; save();
  const p = d.g.position; d.hop = 1; petVoice(k, 0.8); burst(p.x, d.h + 0.2, p.z, 14); Snd.play('sparkle', { gain: 0.45 }, 0.1); Snd.play('success', { gain: 0.4, f: 'E6' }, 0.25);
  foundIt(k); CAMP.home[k] = 1.4; /* held up like every find; it hops about, then runs home ahead of Pip */
}

function campInit() {
  CAMP.kennel = sc.children.find((o) => o.isGroup && Math.abs(o.position.x - KENNEL.x) < 1e-3 && Math.abs(o.position.z - KENNEL.z) < 1e-3) || null;
  CAMP.art = ['Compass paving', 'Camp compass'].map((n) => sc.getObjectByName(n)).filter(Boolean);
  if (!campOn()) { campSync(); return; }
  const C = state.isle.camp; C.pets = C.pets || {};
  if (!C.dog && state.pet !== 'none') { dog.g.position.set(CAMP.nap[0], 0, CAMP.nap[1]); dog.g.rotation.y = -2.2; }
  PET_KINDS.forEach((k) => { const d = PETS[k]; if (d === dog || !CAMP.wild[k] || C.pets[k]) return; wanderStop(d); d.g.visible = false; });
  campSync();
}
function campStep(dt) {
  if (!state.isle) return;
  CAMP.t -= dt; if (CAMP.t <= 0) { CAMP.t = 0.5; campSync(); } /* every save: the pieces out in h1, h2, h3, h5 show once that land is Pip's */
  if (!campOn()) return;
  const C = state.isle.camp, pp = pip.position;
  /* the dog: wakes when Pip comes up to it */
  if (campNap()) { dog.barkT = 30; if (!enSleep && !rising && Math.hypot(pp.x - CAMP.nap[0], pp.z - CAMP.nap[1]) < 1.6) {
    C.dog = 1; save(); dog.hop = 1; bark(0.8); burst(CAMP.nap[0], 0.7, CAMP.nap[1], 14); foundIt('dog'); Snd.play('sparkle', { gain: 0.45 }, 0.15); } }
  /* the others: asleep out in the world */
  PET_KINDS.forEach((k) => { const d = PETS[k]; if (d === dog || !CAMP.wild[k]) return;
    if (CAMP.home[k] != null) { CAMP.home[k] -= dt; petAnim(d, false, 0, dt, pp); zzz(d, false, dt);
      if (CAMP.home[k] <= 0) { delete CAMP.home[k]; const a = 0.7 + PET_KINDS.indexOf(k) * 1.57; wanderStart(d, Math.cos(a) * RING.rx, Math.sin(a) * RING.rz); } return; }
    if (C.pets[k]) return;
    const A = AREA_BY[CAMP.wild[k]]; if (!A || !HAS[A.id]) { d.g.visible = false; return; }
    const at = campWildSpot(k); if (!at) return;
    d.g.visible = true; d.g.position.set(at[0], 0, at[1]); if (ISL.petLand) ISL.petLand(d.g.position); d.asleep = true; d.g.rotation.y = 0.8;
    petAnim(d, false, 0, dt, null); zzz(d, true, dt);
    if (!enSleep && Math.hypot(pp.x - at[0], pp.z - at[1]) < 1.6) { d.asleep = false; zzz(d, false, dt); campWildFound(k, d); } });
}
ISLE_STEPS.push(campStep);
