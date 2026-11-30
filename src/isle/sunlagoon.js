/* ---------- Sun Lagoon (Leon, 2026-11-30: "my daughter keeps asking for a beach island"; a semi-new mechanic: swimming) ----------
   One calm lagoon right south of home, with islets in it (rules.js: SUN_L is its water, areas l0 and l1 the first islets).
   Leon's rule for this island and all later ones: gathering, exploring and the island's mechanic are woven through every
   square, never "first explore, then the challenge". So the lagoon is swimmable from the first islet on:
     the swim ring  lies in the Landing Beach's chest (gear.js: ring). With it Pip wades into the lagoon and swims: low in
                    the water, a red and white ring round him, paddling, a wake behind him. Without it the water's edge
                    stops him, and a bubble shows the ring he needs.
     bubbles        mark the spots to dive. Small white bubbles: a shell lies below (it comes back the next day). Golden
                    bubbles: a one-time find. Pip dives by stopping on the bubbles: a splash, he ducks under, and comes up
                    holding what he found. A dive costs one energy, like a swing of the axe.
     shells         are the lagoon's own find. They pay the Rock Pools' sign, so the next islet is opened by diving.
   No breath meter and nothing to fail: the water only ever carries Pip. Nothing here reads text.
   state.isle.sl = { day: { spot id: the day its shell was taken }, gold: { spot id: 1 } } */
const SL = { g: null, ring: null, sink: 0, spots: [], wakes: [], wakeT: 0, dive: null, still: 0, hintT: 0, hint: null, swim: 0, mats: null };
const slS = () => state.isle.sl || (state.isle.sl = { day: {}, gold: {} });
SEA.lag.value = 1; /* the lagoon's clear turquoise water (engine/sea.js reads seaLagoon below into the shore map) */
function seaLagoon(x, z) { return clamp(0.5 - slSdf(x, z) / 3, 0, 1); }
EN_COST.dive = 1; XP_FOR.dive = 2;
/* where Pip may dive: x, z; k: shell (comes back daily) or gold (once, with its loot); need: an islet that must be risen */
const SL_SPOTS = [
  { id: 'a', x: 8.0, z: 20.2, k: 'shell' }, { id: 'b', x: -3.0, z: 20.0, k: 'shell' }, /* off the home island's south beach: seen from the bakery */
  { id: 'c', x: 8.0, z: 25.0, k: 'shell' }, { id: 'd', x: 8.2, z: 28.6, k: 'shell' }, /* the channel between the Landing and the Rock Pools */
  { id: 'e', x: -3.6, z: 37.2, k: 'shell' }, { id: 'f', x: 3.0, z: 38.4, k: 'shell' }, { id: 'g', x: -1.2, z: 43.0, k: 'shell' }, { id: 'h', x: 2.8, z: 43.4, k: 'shell' }, /* the open lagoon */
  { id: 'i', x: -9.0, z: 26.0, k: 'shell', until: 'l3' }, { id: 'j', x: -9.4, z: 31.6, k: 'shell', until: 'l3' }, { id: 'k', x: 7.4, z: 36.2, k: 'shell' }, { id: 'l', x: -12.0, z: 40.0, k: 'shell' }, { id: 'm', x: -11.0, z: 23.4, k: 'shell', until: 'l3' }, { id: 'n', x: -15.4, z: 30.6, k: 'shell', until: 'l3' }, /* i, j, m, n: where the Mangroves rise */
  { id: 'r', x: -16.6, z: 45.0, k: 'shell', need: 'l4' }, { id: 's', x: -11.0, z: 41.4, k: 'shell', need: 'l4' },
  { id: 'p', x: 14.1, z: 25.4, k: 'shell', need: 'l1' }, /* in the big rock pool */
  { id: 'G1', x: 0.6, z: 40.6, k: 'gold', loot: { coin: 15, shell: 3 } }, /* golden bubbles out in the middle of the lagoon */
  { id: 'G2', x: 15.9, z: 29.0, k: 'gold', loot: { coin: 12, crystal: 3 }, need: 'l1' }, /* golden bubbles in the small rock pool */
  { id: 'G3', x: 11.2, z: 35.8, k: 'gold', loot: { coin: 10, gear: 'flippers' }, need: 'l2' }, /* the flippers, in Coconut Isle's bay */
  /* dark swirls: deep water, seen from the start, dived once Pip has the dive mask; three shells each, back the next day */
  { id: 'D1', x: -14.2, z: 42.4, k: 'deep', need: 'l4' }, { id: 'D2', x: 4.4, z: 20.0, k: 'deep' }, { id: 'D3', x: -2.5, z: 40.0, k: 'deep' },
  /* the three sunken bells (step 4): each shows once the line of bubbles leading to it has been swum through */
  { id: 'W1', x: 0.0, z: 51.8, k: 'blow', need: 'l6' }, /* the blowhole in the cove under the sea cliff (step 5) */
  { id: 'B1', x: -12.0, z: 28.1, k: 'bell', need: 'l3' }, { id: 'B2', x: -15.6, z: 40.9, k: 'bell', need: 'l4' }, { id: 'B3', x: -12.0, z: 44.0, k: 'bell', need: 'l4' }
];
const slDay = () => Math.floor(state.clock / DAY);
const slBellS = () => { const I = slS(); I.bell = I.bell || {}; I.chain = I.chain || {}; return I; };
const slReady = (S) => ((S.need && !HAS[S.need]) || (S.until && HAS[S.until]) ? false : walkSdf(S.x, S.z) < 0.35 ? false : S.k === 'blow' ? true : S.k === 'gold' ? !slS().gold[S.id] : S.k === 'bell' ? !!slBellS().chain[S.id] && !slBellS().bell[S.id] : slS().day[S.id] !== slDay());
/* the lines of bubbles to the bells: swim through each in turn; the last shows the bell */
const SL_CHAINS = { B1: [[-10.6, 26.6], [-12.4, 26.5], [-13.4, 27.6], [-13.1, 29.2]], B2: [[-11.0, 39.4], [-12.6, 39.8], [-14.2, 40.2]], B3: [[-16.4, 43.0], [-15.6, 44.6], [-13.8, 44.8]] };
const SL_CLAM = [-16.0, 36.0]; /* the giant clam on the Kelp Bank: it opens when all three bells have rung, and holds the dive mask */
const slInWater = (x, z) => slCan() && walkSdf(x, z) > 0.05 && slSdf(x, z) < 0.3;
const slSlow = () => (SL.swim > 0.5 ? (gearHas('flippers') ? 1.08 : 0.78) : 1); /* swimming is a little slower than walking (rules.js: speed) */
function slHintSpots() { const out = []; ['c', 'f', 'i', 'k', 'a'].forEach((id) => { const S = SL_SPOTS.find((q) => q.id === id); if (walkSdf(S.x, S.z) > 0.35 && out.length < 3) out.push({ t: 'shell', x: S.x, z: S.z, need: slCan() ? null : 'ring' }); }); return out; } /* three spread over the lagoon */

/* ---- pictures: the swim ring and a dive ---- */
function slIcon(x, t) {
  if (t === 'ring') { x.lineWidth = 3; x.strokeStyle = PAL.ink; x.beginPath(); x.arc(0, 0, 22, 0, 7); x.fillStyle = '#ffffff'; x.fill(); x.stroke();
    for (let k = 0; k < 4; k++) { x.beginPath(); x.arc(0, 0, 22, k * Math.PI / 2 + 0.25, k * Math.PI / 2 + 1.3); x.arc(0, 0, 10, k * Math.PI / 2 + 1.3, k * Math.PI / 2 + 0.25, true); x.closePath(); x.fillStyle = '#ef5a4a'; x.fill(); }
    x.beginPath(); x.arc(0, 0, 10, 0, 7); x.fillStyle = '#7fd8dc'; x.fill(); x.stroke(); x.beginPath(); x.arc(0, 0, 22, 0, 7); x.stroke(); }
  else if (t === 'flippers') { [[-11, -1], [11, 1]].forEach(([a, r]) => { x.save(); x.translate(a, 0); x.rotate(r * 0.25); x.beginPath(); x.moveTo(-5, -20); x.lineTo(5, -20); x.lineTo(12, 18); x.quadraticCurveTo(0, 26, -12, 18); x.closePath(); x.fillStyle = '#3ba3be'; x.fill(); x.lineWidth = 3; x.strokeStyle = PAL.ink; x.stroke();
      x.lineWidth = 2; x.strokeStyle = '#2a7a90'; [-4, 0, 4].forEach((q) => { x.beginPath(); x.moveTo(q * 0.5, -12); x.lineTo(q * 1.6, 16); x.stroke(); }); x.beginPath(); x.ellipse(0, -14, 6, 4, 0, 0, 7); x.fillStyle = '#ffd54a'; x.fill(); x.lineWidth = 2.5; x.strokeStyle = PAL.ink; x.stroke(); x.restore(); }); }
  else if (t === 'coconut') { x.beginPath(); x.arc(0, 2, 20, 0, 7); x.fillStyle = '#8a5a34'; x.fill(); x.lineWidth = 3; x.strokeStyle = PAL.ink; x.stroke(); x.fillStyle = '#5a3a20'; [[-6, -4], [3, -8], [5, 2]].forEach(([a, b]) => { x.beginPath(); x.arc(a, b, 3, 0, 7); x.fill(); });
    x.beginPath(); x.moveTo(-4, -16); x.quadraticCurveTo(-2, -30, 14, -30); x.quadraticCurveTo(6, -20, -4, -16); x.fillStyle = '#5aaa4c'; x.fill(); x.stroke(); }
  else if (t === 'mask') { x.beginPath(); x.roundRect(-24, -12, 48, 24, 11); x.fillStyle = '#f2c14a'; x.fill(); x.lineWidth = 3; x.strokeStyle = PAL.ink; x.stroke();
    [-11, 11].forEach((a) => { x.beginPath(); x.ellipse(a, 0, 9, 8, 0, 0, 7); x.fillStyle = '#9fe0ee'; x.fill(); x.stroke(); }); x.beginPath(); x.moveTo(20, -8); x.lineTo(26, -26); x.lineWidth = 6; x.stroke(); x.lineWidth = 3.5; x.strokeStyle = '#ef5a4a'; x.stroke(); }
  else if (t === 'bell2') { x.beginPath(); x.moveTo(-16, 12); x.quadraticCurveTo(-14, -20, 0, -20); x.quadraticCurveTo(14, -20, 16, 12); x.lineTo(20, 16); x.lineTo(-20, 16); x.closePath(); x.fillStyle = '#f2c14a'; x.fill(); x.lineWidth = 3; x.strokeStyle = PAL.ink; x.stroke();
    x.beginPath(); x.arc(0, 20, 5, 0, 7); x.fillStyle = '#d9a22a'; x.fill(); x.stroke(); x.beginPath(); x.arc(0, -23, 4, 0, 7); x.stroke(); }
  else { /* a dive: a splash with bubbles over it */ x.fillStyle = '#7fd8dc'; x.beginPath(); x.ellipse(0, 12, 24, 9, 0, 0, 7); x.fill(); x.lineWidth = 3; x.strokeStyle = PAL.ink; x.stroke();
    [[-8, -6, 6], [6, -14, 4.5], [0, -24, 3.5]].forEach(([a, b, r]) => { x.beginPath(); x.arc(a, b, r, 0, 7); x.fillStyle = '#ffffff'; x.fill(); x.stroke(); }); }
}

/* ---- the scenery: built the first time it is needed ---- */
function slBuild() {
  SL.g = new T.Group(); sc.add(SL.g);
  /* the swim ring round Pip: red and white quarters */
  const q = new T.TorusGeometry(0.4, 0.12, 8, 24); q.rotateX(Math.PI / 2);
  SL.ring = new T.Mesh(fac(q, (cx, cy, cz, i) => tone(Math.floor((Math.atan2(cz, cx) + Math.PI) / (Math.PI / 3)) % 2 ? '#ef4a3a' : '#fffaf2', i, 0.05), 7100), MAT); SL.ring.visible = false; SL.ring.castShadow = true; sc.add(SL.ring);
  SL.mats = { foam: new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.55, depthWrite: false }), bub: new T.MeshBasicMaterial({ color: '#f4ffff', transparent: true, opacity: 0.85 }),
    gold: new T.MeshBasicMaterial({ color: '#ffd54a', transparent: true, opacity: 0.95 }), gfoam: new T.MeshBasicMaterial({ color: '#ffe680', transparent: true, opacity: 0.6, depthWrite: false }),
    wake: new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.5, depthWrite: false }) };
  const ringG = new T.RingGeometry(0.32, 0.46, 24); ringG.rotateX(-Math.PI / 2); const bubG = new T.SphereGeometry(1, 8, 6);
  SL.mats.deep = new T.MeshBasicMaterial({ color: '#16466e', transparent: true, opacity: 0.55, depthWrite: false });
  const swirlG = new T.RingGeometry(0.15, 0.85, 40, 1, 0, Math.PI * 1.4); swirlG.rotateX(-Math.PI / 2);
  SL.spots = SL_SPOTS.map((S) => { const g = new T.Group(), gold = S.k === 'gold' || S.k === 'bell', deep = S.k === 'deep'; g.position.set(S.x, -0.3, S.z); SL.g.add(g);
    const foam = new T.Mesh(deep ? swirlG : ringG, deep ? SL.mats.deep : gold ? SL.mats.gfoam : SL.mats.foam); foam.renderOrder = 2; g.add(foam);
    const bubs = []; for (let k = 0; k < (deep ? 0 : gold ? 7 : 5); k++) { const b = new T.Mesh(bubG, gold ? SL.mats.gold : SL.mats.bub); b.userData = { ph: k / (gold ? 7 : 5), a: k * 2.4, r: 0.08 + (k % 3) * 0.06 }; g.add(b); bubs.push(b); }
    if (S.k === 'bell') { const sp = isleSprite(isleBubble('bell2'), 0.7); sp.position.y = 1.0; g.add(sp); }
    let spout = null; if (S.k === 'blow') { const q = new T.CylinderGeometry(0.12, 0.42, 1, 12, 1, true); q.translate(0, 0.5, 0); spout = new T.Mesh(q, new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.7, depthWrite: false, side: T.DoubleSide })); spout.renderOrder = 3; g.add(spout); }
    return { S, g, foam, bubs, deep, spout }; });
  /* the chains of bubbles, and a bell on a float over each bell that has rung */
  SL.chains = {}; Object.keys(SL_CHAINS).forEach((id) => { SL.chains[id] = SL_CHAINS[id].map(([x, z], k) => { const b = new T.Mesh(bubG, SL.mats.bub); b.position.set(x, -0.2, z); b.scale.setScalar(0.16); SL.g.add(b); return b; }); SL.chains[id].next = 0; });
  SL.buoys = {}; SL_SPOTS.filter((S) => S.k === 'bell').forEach((S) => { const g = new T.Group(); g.position.set(S.x, -0.35, S.z); const f = new T.CylinderGeometry(0.3, 0.36, 0.2, 12); f.translate(0, 0.08, 0); part(fac(f, '#ef5a4a', 7500), g);
    const bl = new T.CylinderGeometry(0.08, 0.2, 0.3, 12); bl.translate(0, 0.38, 0); part(fac(bl, '#f2c14a', 7501), g); const kn = ico(0.06, 1, 7502); kn.translate(0, 0.56, 0); part(fac(kn, '#d9a22a', 7502), g); g.visible = false; SL.g.add(g); SL.buoys[S.id] = g; });
  /* kelp: long ribbons of leaves lying on the water over the kelp forest */
  { const Lk = []; for (let k = 0; k < 110; k++) { const x = -17.6 + hash(k, 901) * 7.4, z = 38.6 + hash(k, 902) * 7.0; if (walkSdf(x, z) < 0.6 && HAS.l4) continue;
      const q = new T.PlaneGeometry(0.13, 0.55 + hash(k, 903) * 0.45, 1, 6), qp = q.attributes.position; for (let v = 0; v < qp.count; v++) qp.setX(v, qp.getX(v) + Math.sin(qp.getY(v) * 7 + k) * 0.07); q.rotateX(-Math.PI / 2); q.rotateY(hash(k, 904) * 6.28); q.translate(x, -0.36 + hash(k, 905) * 0.03, z); Lk.push(fac(q, (cx, cy, cz, i) => tone(k % 3 ? '#5f9a3a' : '#8ab84a', i, 0.3), 7600 + k)); }
    SL.kelp = merged(Lk, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: T.DoubleSide, transparent: true, opacity: 0.8 }), SL.g); SL.kelp.visible = false; }
  /* the lagoon's edge out at sea: a line of red and white floats on a rope, so the swimming water is plain to see */
  const L = [], L2 = []; const edge = (x0, z0, x1, z1) => { const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 1.7); for (let k = 0; k <= n; k++) { const x = x0 + (x1 - x0) * k / n, z = z0 + (z1 - z0) * k / n; if (walkSdf(x, z) < 1.2 || drawSdf(x, z) < 1.2) continue;
    const b = new T.SphereGeometry(0.17, 8, 6); b.scale(1, 0.8, 1); b.translate(x, -0.36, z); L.push(fac(b, k % 2 ? '#ef5a4a' : '#ffffff', 7200 + k));
    if (k < n && walkSdf(x + (x1 - x0) / n, z + (z1 - z0) / n) > 1.2) { const r = new T.CylinderGeometry(0.02, 0.02, Math.hypot(x1 - x0, z1 - z0) / n, 4); r.rotateZ(Math.PI / 2); r.rotateY(-Math.atan2(z1 - z0, x1 - x0)); r.translate(x + (x1 - x0) / n / 2, -0.38, z + (z1 - z0) / n / 2); L2.push(fac(r, '#f2e6c8', 7300 + k)); } } };
  const U = SUN_L; edge(U.x0 + 0.3, U.z0 + 0.6, U.x0 + 0.3, U.z1 - 0.3); edge(U.x0 + 0.3, U.z1 - 0.3, U.x1 - 0.3, U.z1 - 0.3); edge(U.x1 - 0.3, U.z1 - 0.3, U.x1 - 0.3, U.z0 + 0.6);
  if (L.length) SL.floats = merged(L.concat(L2), MAT, SL.g);
  for (let k = 0; k < 8; k++) { const w = new T.Mesh(ringG, SL.mats.wake.clone()); w.visible = false; w.renderOrder = 2; sc.add(w); SL.wakes.push({ m: w, t: 1 }); }
  SL.hint = isleSprite(isleBubble('ring'), 0.85); SL.hint.visible = false; sc.add(SL.hint);
}

/* ---- a dive: Pip stops on the bubbles, ducks under and comes up with what lay there ---- */
function slDiveStart(P) {
  SL.dive = { P, t: 0, got: 0 }; enUse('dive'); Snd.play('swish', { gain: 0.5, f: 180 }); splash(pip.position.x, -0.3, pip.position.z, 10);
}
function slDiveStep(dt) {
  const D = SL.dive, pp = pip.position; D.t += dt; target.copy(pp);
  const t = D.t, T0 = 0.35, T1 = 0.95, T2 = 1.35, dn = t < T0 ? t / T0 : t < T1 ? 1 : Math.max(0, 1 - (t - T1) / (T2 - T1));
  pb.position.y = -1.02 - dn * 1.7; pb.rotation.x = Math.sin(Math.min(1, t / T1) * Math.PI) * 0.9;
  if (!reduced && t > T0 && t < T1 && Math.random() < dt * 14) splash(pp.x + (Math.random() - 0.5) * 0.4, -0.35, pp.z + (Math.random() - 0.5) * 0.4, 1);
  if (!D.got && t >= T1) { D.got = 1; slGive(D.P); }
  if (t >= T2) { SL.dive = null; pb.rotation.x = 0; SL.still = 0; }
}
function slGive(P) {
  const S = P.S, I = slS(), pp = pip.position; splash(pp.x, -0.2, pp.z, 12);
  if (S.k === 'bell') { slBellRing(S); return; }
  let loot = S.k === 'gold' ? S.loot : S.k === 'deep' ? { shell: 3 } : { shell: 1 + (hash(slDay(), S.id.charCodeAt(0)) > 0.7 ? 1 : 0) };
  if (S.k === 'gold') I.gold[S.id] = 1; else I.day[S.id] = slDay();
  if (loot.gear) { gearFind(loot.gear); loot = Object.assign({}, loot); delete loot.gear; }
  Object.keys(loot).forEach((t, k) => { state.isle.store[t] = (state.isle.store[t] || 0) + loot[t];
    const sp = new T.Sprite(new T.SpriteMaterial({ map: hamGiftTex(t, loot[t]), transparent: true, depthWrite: false })); sp.scale.set(1.5, 0.75, 1); sp.position.set(pp.x, 1.3 + k * 0.8, pp.z); sc.add(sp); FD.floats.push({ sp, t: 0, y: k * 0.8 - 0.2 }); });
  invDirty = true; xpGain(S.k === 'gold' ? 8 : XP_FOR.dive); if (typeof bldBadge === 'function') bldBadge();
  if (S.k === 'gold') { burst(pp.x, 0.8, pp.z, 16); Snd.play('fanfare', { gain: 0.5 }); } else Snd.play('sparkle', { gain: 0.4 });
  save();
}

/* ---- every frame ---- */
function slStep(dt) {
  if (!state.isle || !HAS.h2) return;
  if (!SL.g) slBuild();
  const pp = pip.position, far = inCave || Math.hypot(pp.x - 0, pp.z - 46) > 56; SL.g.visible = !far;
  if (SL.fly) { slFlyStep(dt); return; } /* thrown up the cliff by the blowhole, or jumping off it */
  /* swimming: how deep Pip is in (0 on the beach, 1 out in the water), eased so he wades in */
  const want = slInWater(pp.x, pp.z) ? clamp(walkSdf(pp.x, pp.z) / 0.9, 0, 1) : 0;
  SL.swim += (want - SL.swim) * Math.min(1, dt * 7);
  const sw = SL.swim > 0.02;
  if (SL.dive) slDiveStep(dt);
  else if (sw) { const moving = Math.hypot(target.x - pp.x, target.z - pp.z) > 0.08;
    pb.position.y += -1.02 * SL.swim + (reduced ? 0 : Math.sin(time * 2.6) * 0.03); pb.rotation.z = 0;
    if (SL.swim > 0.5) limbs.forEach((l, k) => { l.g.rotation.x = reduced ? (l.arm ? -0.6 : 0) : l.arm ? -0.9 + Math.sin(time * (moving ? 7 : 3) + k * Math.PI) * (moving ? 0.9 : 0.35) : Math.sin(time * 8 + k * Math.PI) * 0.5; });
    /* a wake behind him while he swims */
    SL.wakeT -= dt; if (moving && SL.swim > 0.6 && SL.wakeT <= 0 && !reduced) { SL.wakeT = 0.28; const w = SL.wakes.find((q) => q.t >= 1); if (w) { w.t = 0; w.m.position.set(pp.x, -0.3, pp.z); w.m.visible = true; } }
    /* stopping on bubbles: a dive */
    let best = null, bd = 0.75; if (SL.swim > 0.7 && !moving) SL.spots.forEach((P) => { if (!P.g.visible) return; const d = Math.hypot(P.S.x - pp.x, P.S.z - pp.z); if (d < bd) { bd = d; best = P; } });
    if (best && best.S.k === 'blow') { SL.still += dt; if (SL.still > 0.3) { SL.still = -1.5; slLaunch(best.S); } }
    else if (best && best.S.k === 'deep' && !gearHas('mask')) { SL.still += dt; if (SL.still > 0.35) { SL.still = -2.5; slHintShow('mask'); } } /* too deep without the mask: Pip bobs, and a bubble shows the mask */
    else if (best) { SL.still += dt; if (SL.still > 0.35) { if (enHas('dive') && !enSleep) slDiveStart(best); else { enTired(); SL.still = -2.5; } } } /* too tired: the tent bubble, and a while before it shows again */
    else if (SL.still > 0) SL.still = 0; else SL.still = Math.min(0, SL.still + dt);
  } else SL.still = 0;
  SL.ring.visible = sw || !!SL.dive; if (SL.ring.visible) { SL.ring.position.set(pp.x, -0.28 + (reduced ? 0 : Math.sin(time * 2.6) * 0.03), pp.z); SL.ring.rotation.y = pip.rotation.y; SL.ring.rotation.z = SL.dive ? 0.1 : 0; }
  SL.wakes.forEach((w) => { if (w.t >= 1) return; w.t = Math.min(1, w.t + dt * 1.1); w.m.scale.setScalar(1 + w.t * 2.2); w.m.material.opacity = 0.45 * (1 - w.t); if (w.t >= 1) w.m.visible = false; });
  /* the bubbles: rising, wobbling, popping at the top */
  if (!far) SL.spots.forEach((P) => { const on = slReady(P.S); P.g.visible = on; if (!on) return; const gold = P.S.k === 'gold';
    if (P.deep) { P.foam.rotation.y = reduced ? 0 : -time * 1.4 + P.S.x; return; }
    if (P.spout) { const f = reduced ? 0.5 : (time / 2.6) % 1, h = f < 0.35 ? Math.sin(f / 0.35 * Math.PI) : 0; P.spout.scale.set(1 + h * 0.3, 0.05 + h * 2.2, 1 + h * 0.3); P.spout.material.opacity = 0.75 * Math.min(1, h * 3); P.foam.scale.setScalar(1.3 + Math.sin(time * 9) * 0.08); }
    P.foam.scale.setScalar(1 + Math.sin(time * 2 + P.S.x) * 0.12); P.foam.material.opacity = gold ? 0.6 : 0.5;
    P.bubs.forEach((b) => { const u = b.userData, f = reduced ? u.ph : (time * (gold ? 0.7 : 0.55) + u.ph) % 1; b.position.set(Math.cos(u.a + f * 3) * 0.18, -0.15 + f * 0.32, Math.sin(u.a + f * 3) * 0.18); b.scale.setScalar(u.r * (f < 0.85 ? 0.6 + f * 0.6 : (1 - f) * 6)); }); });
  /* no ring yet: walking into the lagoon stops at the edge, and a bubble shows the ring */
  SL.hintT -= dt;
  if (!slCan() && !inCave && SL.hintT <= 0 && slSdf(target.x, target.z) < 0 && walkSdf(target.x, target.z) > 0.3 && walkSdf(pp.x, pp.z) > -0.6 && Math.hypot(target.x - pp.x, target.z - pp.z) > 0.3) { SL.hintT = 3; slHintShow('ring'); }
  slFlowStep(dt); if (!far) { slBellStep(dt); slSealStep(dt); slLookStep(dt); } slWhaleStep(dt);
  /* pets that followed Pip into the lagoon paddle with only their heads out */
  Object.values(PETS).forEach((d) => { if (!d || !d.g || !d.g.visible) return; const w = !inCave && walkSdf(d.g.position.x, d.g.position.z) > 0.1 ? clamp(walkSdf(d.g.position.x, d.g.position.z) / 0.8, 0, 1) : 0; if (w > 0) d.body.position.y = -0.6 * w + (reduced ? 0 : Math.sin(time * 3 + 1) * 0.02); });
  if (SL.hint.visible) { SL.hint.t -= dt; SL.hint.position.set(pp.x, 2.5, pp.z); SL.hint.material.opacity = Math.min(1, SL.hint.t * 2); if (SL.hint.t <= 0) SL.hint.visible = false; }
}

/* ---------- the current, coconuts and floating logs (step 3, Coconut Isle) ----------
   A current: a lane of moving water, marked by foam arrows that slide along it. It carries anything floating in it, Pip
   too: swim into it and it sweeps him round like a water slide; tap somewhere off it to swim out. With the flippers Pip
   swims against it. It runs from off Coconut Isle's south shore, west round the open lagoon, to the Landing's south beach.
   Coconuts: once Coconut Isle has risen, its big palm drops a coconut into the current every little while. It bobs round
   the lagoon and washes up on the Landing's beach. Walking over one, Pip eats it: energy back (no reading needed: the
   energy bar fills). So the current is learnt by watching it before riding it.
   Floating logs: a palm felled at the water's edge drops a log into the lagoon. Pip pushes it by swimming into it; a
   current carries it. Once it bumps a beach it washes up as three logs, straight to the store. */
const SL_FLOW = { pts: [[13.0, 47.0], [6.0, 47.1], [0.5, 46.6], [-4.6, 44.6], [-7.6, 40.6], [-7.2, 36.4], [-4.2, 35.6], [-2.0, 35.2]], w: 1.05, v: 2.3 };
const SL_PALM = [12.8, 45.2]; /* Coconut Isle's big palm, on its south shore */
ISLE_KEEPS.push((a, x, z) => a.id === 'l2' && Math.hypot(x - SL_PALM[0], z - SL_PALM[1]) < 1.6);
const SLF = { palm: null, arrows: [], len: 0, cum: [], nuts: [], logs: [], nutT: 3, laid: [], tex: null };
(() => { let L = 0; SLF.cum = [0]; for (let k = 1; k < SL_FLOW.pts.length; k++) { const a = SL_FLOW.pts[k - 1], b = SL_FLOW.pts[k]; L += Math.hypot(b[0] - a[0], b[1] - a[1]); SLF.cum.push(L); } SLF.len = L; })();
/* a point along the current, s metres from its start: [x, z, direction x, direction z] */
function slFlowAt(s) { const P = SL_FLOW.pts, C = SLF.cum; let k = 1; while (k < C.length - 1 && C[k] < s) k++; const a = P[k - 1], b = P[k], l = C[k] - C[k - 1], u = clamp((s - C[k - 1]) / l, 0, 1);
  return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, (b[0] - a[0]) / l, (b[1] - a[1]) / l]; }
/* how far a point is from the current's middle line, and where along it: [distance, s] */
function slFlowNear(x, z) { const P = SL_FLOW.pts, C = SLF.cum; let bd = 1e9, bs = 0; for (let k = 1; k < P.length; k++) { const a = P[k - 1], b = P[k], dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz, u = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / l2, 0, 1), d = Math.hypot(x - a[0] - dx * u, z - a[1] - dz * u); if (d < bd) { bd = d; bs = C[k - 1] + u * Math.sqrt(l2); } } return [bd, bs]; }
function slFlowBuild() {
  const c = document.createElement('canvas'); c.width = 64; c.height = 64; const x = c.getContext('2d'); x.lineCap = 'round'; x.lineJoin = 'round'; x.strokeStyle = '#ffffff'; x.lineWidth = 9;
  x.beginPath(); x.moveTo(14, 46); x.lineTo(32, 20); x.lineTo(50, 46); x.stroke(); SLF.tex = new T.CanvasTexture(c);
  const g = new T.PlaneGeometry(0.75, 0.75); g.rotateX(-Math.PI / 2); const m = new T.MeshBasicMaterial({ map: SLF.tex, transparent: true, opacity: 0.75, depthWrite: false });
  for (let k = 0; k < Math.floor(SLF.len / 1.25); k++) { const a = new T.Mesh(g, m.clone()); a.renderOrder = 3; a.userData = { s: k * 1.25, side: (k % 3 - 1) * 0.35 }; SL.g.add(a); SLF.arrows.push(a); }
  const ng = new T.IcosahedronGeometry(0.17, 1); ng.scale(1, 0.92, 1); SLF.nutGeo = fac(ng, (cx, cy, cz, i) => tone(cy > 0.1 && Math.abs(cx) < 0.06 ? '#5a3a20' : '#8a5a34', i, 0.25), 7400);
  const lg = new T.CylinderGeometry(0.16, 0.16, 1.5, 9); lg.rotateZ(Math.PI / 2); SLF.logGeo = fac(lg, (cx, cy, cz, i) => tone(Math.abs(cx) > 0.7 ? '#e0c08a' : '#9a7048', i, 0.2), 7410);
}
const slNut = (x, z) => { const m = new T.Mesh(SLF.nutGeo, MAT); m.castShadow = true; m.position.set(x, -0.3, z); sc.add(m); return m; };
function slTreeFell(n) {
  const A = areaAt(n.x, n.z); if (!A || (A.biome !== 'lagoon' && A.biome !== 'pools')) return;
  /* the water nearest the palm: it falls away from Pip, toward the lagoon */
  let best = null, bd = 9; for (let k = 0; k < 16; k++) { const a = k / 16 * 6.283, x = n.x + Math.cos(a) * 2.0, z = n.z + Math.sin(a) * 2.0; if (slSdf(x, z) > -0.4 || walkSdf(x, z) < 0.45) continue; const d = Math.hypot(x - pip.position.x, z - pip.position.z); if (!best || d > bd) { best = [x, z, a]; bd = d; } }
  if (!best || SLF.logs.length >= 4) return;
  const m = new T.Mesh(SLF.logGeo || (slFlowBuild(), SLF.logGeo), MAT); m.castShadow = true; m.position.set(best[0], -0.32, best[1]); m.rotation.y = -best[2]; sc.add(m);
  SLF.logs.push({ m, vx: Math.cos(best[2]) * 0.6, vz: Math.sin(best[2]) * 0.6, t: 0 }); splash(best[0], -0.2, best[1], 10); Snd.play('swish', { gain: 0.4, f: 160 });
}
function slFlowStep(dt) {
  if (!SLF.tex) slFlowBuild();
  const pp = pip.position, near = !SL.g.visible ? 0 : 1, ph = reduced ? 0 : time;
  SLF.arrows.forEach((a) => { a.visible = !!near; if (!near) return; const s = (a.userData.s + ph * SL_FLOW.v * 0.6) % SLF.len, f = slFlowAt(s); a.position.set(f[0] - f[3] * a.userData.side, -0.29, f[1] + f[2] * a.userData.side); a.rotation.y = Math.atan2(f[2], f[3]) + Math.PI; a.material.opacity = 0.7 * Math.min(1, s / 2, (SLF.len - s) / 2); });
  /* Pip in the current: it carries him, and the point he swims for too while that lies in it */
  if (SL.swim > 0.6 && !SL.dive) { const [d, s] = slFlowNear(pp.x, pp.z); if (d < SL_FLOW.w && s < SLF.len - 0.6) { const f = slFlowAt(s), v = SL_FLOW.v * (gearHas('flippers') ? 0.45 : 1) * dt * clamp((SL_FLOW.w - d) / 0.4, 0, 1);
    pp.x += f[2] * v; pp.z += f[3] * v; const [td] = slFlowNear(target.x, target.z); if (td < SL_FLOW.w + 0.3 && !gearHas('flippers')) { target.x += f[2] * v; target.z += f[3] * v; } SL.inFlow = 1; } else SL.inFlow = 0; } else SL.inFlow = 0;
  /* coconuts from the big palm, once Coconut Isle has risen */
  if (HAS.l2 && !SLF.palm) { SLF.palm = propTree('palm', 77, 3); SLF.palm.scale.setScalar(1.55); SLF.palm.position.set(SL_PALM[0], 0, SL_PALM[1]); SLF.palm.rotation.y = 2.2; sc.add(SLF.palm); }
  if (HAS.l2 && near) { SLF.nutT -= dt; if (SLF.nutT <= 0 && SLF.nuts.length < 4 && SLF.laid.length < 4) { SLF.nutT = 9; const m = slNut(SL_PALM[0], SL_PALM[1]); m.position.y = 2.6; SLF.nuts.push({ m, s: 0, fall: 1 }); } }
  for (let k = SLF.nuts.length - 1; k >= 0; k--) { const N = SLF.nuts[k];
    if (N.fall) { N.m.position.y -= dt * 3.2; const u = clamp(1 - (N.m.position.y + 0.3) / 2.9, 0, 1), e = SL_FLOW.pts[0]; N.m.position.x = SL_PALM[0] + (e[0] - SL_PALM[0]) * u; N.m.position.z = SL_PALM[1] + (e[1] - SL_PALM[1]) * u;
      if (N.m.position.y <= -0.3) { N.fall = 0; splash(N.m.position.x, -0.2, N.m.position.z, 6); Snd.play('swish', { gain: 0.25, f: 220 }); } continue; } /* it drops off the palm and rolls into the current */
    N.s += dt * SL_FLOW.v * 0.8; const f = slFlowAt(N.s); N.m.position.set(f[0], -0.3 + (reduced ? 0 : Math.sin(time * 3 + k) * 0.04), f[1]); N.m.rotation.y += dt;
    if (N.s >= SLF.len) { sc.remove(N.m); SLF.nuts.splice(k, 1); slNutLand(); } }
  SLF.laid.forEach((L, k) => { if (L.eaten) return; if (Math.hypot(pp.x - L.x, pp.z - L.z) < 0.6) { L.eaten = 1; sc.remove(L.m); state.isle.en = Math.min(enMax(), state.isle.en + 8);
      const sp = isleSprite(isleBubble('coconut'), 0.8); sp.position.set(L.x, 1.6, L.z); sc.add(sp); FD.floats.push({ sp, t: 0, y: 0.1 }); Snd.play('pop', { gain: 0.45 }); burst(L.x, 0.6, L.z, 6); } });
  SLF.laid = SLF.laid.filter((L) => !L.eaten);
  /* floating logs: Pip pushes them, the current carries them, a beach takes them in */
  for (let k = SLF.logs.length - 1; k >= 0; k--) { const L = SLF.logs[k], m = L.m; L.t += dt;
    const dx = m.position.x - pp.x, dz = m.position.z - pp.z, d = Math.hypot(dx, dz); if (d < 1.1 && SL.swim > 0.4) { L.vx += dx / d * 3 * dt; L.vz += dz / d * 3 * dt; } /* a push */
    const [fd, fs] = slFlowNear(m.position.x, m.position.z); if (fd < SL_FLOW.w) { const f = slFlowAt(fs); L.vx += (f[2] * SL_FLOW.v * 0.8 - L.vx) * dt * 1.5; L.vz += (f[3] * SL_FLOW.v * 0.8 - L.vz) * dt * 1.5; }
    else { L.vx *= Math.max(0, 1 - dt * 0.8); L.vz *= Math.max(0, 1 - dt * 0.8); }
    const nx = m.position.x + L.vx * dt, nz = m.position.z + L.vz * dt;
    if (L.t > 1.2 && walkSdf(nx, nz) < 0.25 && Math.hypot(L.vx, L.vz) > 0.25) { slLogLand(L); SLF.logs.splice(k, 1); continue; } /* it bumps a beach */
    if (slSdf(nx, nz) < -0.2 && walkSdf(nx, nz) >= 0.25) { m.position.x = nx; m.position.z = nz; } else { L.vx *= -0.3; L.vz *= -0.3; }
    m.position.y = -0.32 + (reduced ? 0 : Math.sin(time * 2.4 + k) * 0.03); }
}
/* a coconut washes up on the Landing's beach: a few steps up the sand from the current's end */
function slNutLand() { if (!HAS.l0) return; const e = SL_FLOW.pts[SL_FLOW.pts.length - 1]; let x = e[0], z = e[1]; for (let k = 0; k < 30 && walkSdf(x, z) > -0.5; k++) z -= 0.15; x += (SLF.laid.length - 1.5) * 0.55;
  if (walkSdf(x, z) > -0.3) return; const m = slNut(x, z); m.position.y = 0.12; SLF.laid.push({ x, z, m }); splash(x, 0.1, z, 4); }
function slLogLand(L) { const m = L.m, x = m.position.x, z = m.position.z; sc.remove(m); splash(x, 0, z, 8); state.isle.store.log = (state.isle.store.log || 0) + 3; invDirty = true;
  const sp = new T.Sprite(new T.SpriteMaterial({ map: hamGiftTex('log', 3), transparent: true, depthWrite: false })); sp.scale.set(1.5, 0.75, 1); sp.position.set(x, 1.4, z); sc.add(sp); FD.floats.push({ sp, t: 0, y: 0 }); Snd.play('thud', { gain: 0.45 }); xpGain(3); save(); }

/* ---------- the sunken bells (step 4: the Mangroves and the Kelp Bank) ----------
   Three bells lie on the floor of the Mangroves' pool and the kelp forest. A line of bubbles leads to each: swim through
   them one after another (each pops with a higher note), and at the end the bell's golden bubbles show. Dive there and the
   bell rings out and comes up on a float. With all three rung, the giant clam on the Kelp Bank opens: the dive mask. With
   the mask Pip dives the dark swirls, deep water he has been seeing all along. */
function slHintShow(t) { SL.hint.material.map = isleBubble(t); SL.hint.visible = true; SL.hint.t = 1.8; Snd.play('blip', { gain: 0.2, f: 420 }); }
function slBellStep(dt) {
  const I = slBellS(), pp = pip.position;
  if (SL.kelp) SL.kelp.visible = !!HAS.l4 || !!HAS.l3;
  Object.keys(SL_CHAINS).forEach((id) => { const S = SL_SPOTS.find((q) => q.id === id), C = SL.chains[id], show = HAS[S.need] && !I.chain[id];
    C.forEach((b, k) => { b.visible = show && k >= C.next; if (!b.visible) return; const on = k === C.next; b.position.y = -0.22 + (reduced ? 0 : Math.sin(time * 3 + k) * 0.05); b.scale.setScalar(on ? 0.2 + (reduced ? 0 : Math.sin(time * 6) * 0.04) : 0.13); });
    if (show && SL.swim > 0.5) { const q = SL_CHAINS[id][C.next]; if (Math.hypot(pp.x - q[0], pp.z - q[1]) < 0.75) { splash(q[0], -0.2, q[1], 5); Snd.play('blip', { gain: 0.3, f: 520 + C.next * 130 }); C.next++;
      if (C.next >= C.length) { I.chain[id] = 1; Snd.play('sparkle', { gain: 0.45 }); burst(S.x, 0.4, S.z, 8); save(); } } }
    else if (!show) C.next = 0; });
  Object.keys(SL.buoys).forEach((id) => { const g = SL.buoys[id]; g.visible = !!I.bell[id]; if (g.visible && !reduced) { g.position.y = -0.38 + Math.sin(time * 2 + g.position.x) * 0.04; g.rotation.z = Math.sin(time * 1.6 + g.position.z) * 0.08; } });
  if (['B1', 'B2', 'B3'].every((id) => I.bell[id]) && !state.isle.chests.slMask && !SL.clam) { SL.clam = makeChest(SL_CLAM[0], SL_CLAM[1], { coin: 20, gear: 'mask' }, 'slMask'); }
}
function slBellRing(S) { const I = slBellS(); I.bell[S.id] = 1; const pp = pip.position; Snd.play('bell', { gain: 0.6 }); Snd.play('secret', { gain: 0.4 }); burst(pp.x, 1.0, pp.z, 14); xpGain(10);
  const n = ['B1', 'B2', 'B3'].filter((id) => I.bell[id]).length, sp = isleSprite(isleBubble('bell2'), 1.0); sp.position.set(pp.x, 1.6, pp.z); sc.add(sp); FD.floats.push({ sp, t: 0, y: 0.2 }); save(); return n; }

/* ---------- the Blowhole Cliffs, Seal Cove and Sela (step 5) ----------
   A sea cliff with no ladder: in the cove below it a blowhole boils and every little while shoots a spout of water up.
   Stop on it and the next spout throws Pip up in an arc onto the cliff top, where a chest waits. To come down, tap the
   water: Pip jumps off the edge and lands with a big splash in the lagoon. (Leon's rule: the way up is the mechanic.)
   Seal Cove: Sela the seal and her three pups sun themselves on the beach. Walk up to Sela once a day and she claps her
   flippers, flips her ball and gives two shells. */
function slLaunch(S) { const m = MS.list.find((q) => q.blow && Math.hypot(q.x - S.x, q.z - S.z) < 9); if (!m) return;
  SL.fly = { a: [S.x, -0.4, S.z], b: [m.x, mesaTop(m), m.z - m.d / 2 + 1.0], t: 0, d: 1.1, m, up: 1 }; Snd.play('whoosh', { gain: 0.6 }); splash(S.x, 0, S.z, 16); }
function slCliffJump(m) { const pp = pip.position, dx = target.x - m.x, dz = target.z - m.z, l = Math.hypot(dx, dz) || 1, ux = dx / l, uz = dz / l;
  /* to the edge on that side, and on a little way past it */
  const ex = Math.min((m.w / 2) / Math.max(Math.abs(ux), 1e-3), (m.d / 2) / Math.max(Math.abs(uz), 1e-3)) + 1.4; let bx = m.x + ux * ex, bz = m.z + uz * ex;
  const can = (x, z) => walkSdf(x, z) < -0.2 || (slCan() && slSdf(x, z) < -0.2); if (!can(bx, bz)) { bx = m.x; bz = m.z - m.d / 2 - 1.4; }
  MS.on = null; SL.fly = { a: [pp.x, mesaTop(m), pp.z], b: [bx, 0, bz], t: 0, d: 0.75, m, up: 0 }; Snd.play('whoosh', { gain: 0.4 }); }
function slFlyStep(dt) { const F = SL.fly, pp = pip.position; F.t = Math.min(1, F.t + dt / F.d); const u = F.t, hy = F.up ? 2.0 : 0.9;
  pp.set(F.a[0] + (F.b[0] - F.a[0]) * u, F.a[1] + (F.b[1] - F.a[1]) * u + Math.sin(u * Math.PI) * hy, F.a[2] + (F.b[2] - F.a[2]) * u); target.set(pp.x, 0, pp.z);
  pip.rotation.y = Math.atan2(F.b[0] - F.a[0], F.b[2] - F.a[2]); pb.position.y = 0; pb.rotation.x = F.up ? 0 : Math.sin(u * Math.PI) * -0.5; SL.ring.visible = false;
  if (u >= 1) { SL.fly = null; pb.rotation.x = 0; if (F.up) { MS.on = F.m; MS.cool = 0.6; pp.y = mesaTop(F.m); burst(pp.x, pp.y + 0.6, pp.z, 10); Snd.play('pop', { gain: 0.4 }); }
    else { pp.y = 0; MS.cool = 0.6; if (walkSdf(pp.x, pp.z) > 0) { splash(pp.x, 0, pp.z, 22); Snd.play('swish', { gain: 0.6, f: 140 }); } } } }
/* Sela and her pups */
const SL_SEAL = { x: 14.6, z: 59.2, pups: [[12.6, 60.4], [16.2, 57.6], [13.2, 58.0]] };
ISLE_KEEPS.push((a, x, z) => a.id === 'l5' && Math.hypot(x - SL_SEAL.x, z - SL_SEAL.z) < 2.6);
function slSealModel(s) { const g = new T.Group(), L = [];
  let q = ico(0.42, 2, 7700, 0.01); q.scale(0.85, 0.62, 1.5); q.translate(0, 0.3, 0); L.push(fac(q, (cx, cy, cz, i) => shadeY(cy < 0.18 ? '#c9ccd2' : '#8f99a6', cy, 0, 0.6, i, 0.3), 7700));
  q = ico(0.27, 2, 7701, 0.008); q.scale(1, 0.92, 1.05); q.translate(0, 0.66, 0.5); L.push(fac(q, (cx, cy, cz, i) => tone('#98a2ae', i, 0.2), 7701));
  q = ico(0.11, 1, 7702); q.scale(1.2, 0.8, 1); q.translate(0, 0.6, 0.74); L.push(fac(q, '#c9ccd2', 7702));
  [-1, 1].forEach((sd, k) => { const f = ico(0.15, 1, 7703 + k); f.scale(0.5, 0.25, 1.3); f.rotateY(sd * 0.6); f.translate(sd * 0.36, 0.12, 0.3); L.push(fac(f, '#7f8996', 7703 + k)); const t = ico(0.14, 1, 7705 + k); t.scale(0.6, 0.25, 1.1); t.rotateY(sd * 0.5); t.translate(sd * 0.14, 0.08, -0.72); L.push(fac(t, '#7f8996', 7705 + k)); });
  merged(L, MAT, g); [-1, 1].forEach((sd) => { const e = new T.Mesh(new T.SphereGeometry(0.045, 8, 6), ink); e.position.set(sd * 0.11, 0.74, 0.72); g.add(e); });
  const n = new T.Mesh(new T.SphereGeometry(0.04, 8, 6), ink); n.position.set(0, 0.64, 0.84); g.add(n); g.scale.setScalar(s); return g; }
function slSealStep(dt) {
  if (!HAS.l5) return; const I = slS();
  if (!SL.seal) { SL.seal = slSealModel(1); SL.seal.position.set(SL_SEAL.x, 0, SL_SEAL.z); SL.seal.rotation.y = -2.4; sc.add(SL.seal); SL.pups = SL_SEAL.pups.map(([x, z], k) => { const p = slSealModel(0.55); p.position.set(x, 0, z); p.rotation.y = k * 2.1; sc.add(p); return p; });
    const b = new T.Mesh(fac(ico(0.16, 2, 7710), (cx, cy, cz, i) => tone(Math.floor((Math.atan2(cz, cx) + 3.2) / 1.05) % 2 ? '#ef5a4a' : '#ffd54a', i, 0.1), 7710), MAT); sc.add(b); SL.ball = b; SL.clap = 0; }
  const pp = pip.position, s = SL.seal, near = Math.hypot(pp.x - SL_SEAL.x, pp.z - SL_SEAL.z) < 1.6;
  s.rotation.y += (Math.atan2(pp.x - s.position.x, pp.z - s.position.z) * (near ? 1 : 0) + (near ? 0 : -2.4) - s.rotation.y) * Math.min(1, dt * 2);
  s.children[0].position.y = reduced ? 0 : Math.sin(time * 1.6) * 0.03; SL.pups.forEach((p, k) => { p.position.y = reduced ? 0 : Math.abs(Math.sin(time * 2.2 + k)) * 0.05; p.rotation.y += reduced ? 0 : Math.sin(time * 0.7 + k) * dt * 0.4; });
  if (near && I.seal !== slDay() && !SL.clap) { I.seal = slDay(); SL.clap = 0.001; state.isle.store.shell = (state.isle.store.shell || 0) + 2; invDirty = true; Snd.play('success', { gain: 0.45 }); burst(SL_SEAL.x, 1.2, SL_SEAL.z, 10);
    const sp = new T.Sprite(new T.SpriteMaterial({ map: hamGiftTex('shell', 2), transparent: true, depthWrite: false })); sp.scale.set(1.5, 0.75, 1); sp.position.set(SL_SEAL.x, 1.8, SL_SEAL.z); sc.add(sp); FD.floats.push({ sp, t: 0, y: 0.3 }); xpGain(4); save(); }
  if (SL.clap) { SL.clap = Math.min(1, SL.clap + dt / 1.6); const u = SL.clap; SL.ball.position.set(s.position.x + Math.sin(s.rotation.y) * 0.75, 0.9 + Math.sin(u * Math.PI * 2) * 0.6 + Math.sin(u * Math.PI) * 0.6, s.position.z + Math.cos(s.rotation.y) * 0.75); SL.ball.rotation.x += dt * 9; s.rotation.x = Math.sin(u * Math.PI * 4) * 0.12; if (u >= 1) { SL.clap = 0; s.rotation.x = 0; } }
  else SL.ball.position.set(s.position.x + Math.sin(s.rotation.y) * 0.75, 0.86 + (reduced ? 0 : Math.sin(time * 2) * 0.03), s.position.z + Math.cos(s.rotation.y) * 0.75);
}

/* ---------- Lookout Rock and the Whale Grotto (step 5) ----------
   Lookout Rock: a tall rock with a ladder, and a spyglass on top. Standing up there, beams of golden light rise from every
   find still waiting in the lagoon (golden bubbles, bells, dark swirls), and far to the south a whale's spout shows where
   the Whale Grotto sleeps under the sea.
   The Whale Grotto rises once the Coral tide bell (the coral island's monument) and the three sunken bells have all rung.
   A great whale sleeps in its pool. Five giant shells lie on its beach: each sings a note when Pip steps on it. Play them
   from left to right and the whale wakes, sings back, sends up a spout, and the treasure of the lagoon rises. */
const SL_GROTTO = { whale: [0.0, 66.2], shells: [[-4.4, 71.6], [-2.2, 72.4], [0, 72.7], [2.2, 72.4], [4.4, 71.6]], chest: [-3.4, 64.6] };
const SL_NOTES = [392, 440, 494, 587, 659];
ISLE_KEEPS.push((a, x, z) => a.id === 'l8' && (z > 70 || Math.hypot(x + 3.4, z - 64.6) < 1.4));
function slLookStep(dt) {
  const m = MS.list.find((q) => q.id === 'l7a'); if (!m) return; const on = MS.on === m;
  if (!SL.scope && HAS.l7) { const g = new T.Group(); const L = []; let q = new T.CylinderGeometry(0.03, 0.03, 0.9, 6); q.translate(0, 0.45, 0); L.push(fac(q, '#6b4a2c', 7800)); q = new T.CylinderGeometry(0.07, 0.1, 0.6, 10); q.rotateZ(Math.PI / 2 - 0.3); q.translate(0, 0.95, 0); L.push(fac(q, '#d9a22a', 7801));
    merged(L, MAT, g); g.position.set(m.x - 0.9, mesaTop(m), m.z - 0.6); g.rotation.y = 2.6; sc.add(g); SL.scope = g; SL.beams = []; }
  if (!SL.beams) return; const want = on ? SL.spots.filter((P) => P.g.visible && P.S.k !== 'shell' && P.S.k !== 'blow').map((P) => [P.S.x, P.S.z]).concat(HAS.l8 ? [] : [SL_GROTTO.whale]) : [];
  while (SL.beams.length < want.length) { const b = new T.Mesh(new T.CylinderGeometry(0.32, 0.32, 12, 10, 1, true), new T.MeshBasicMaterial({ color: '#ffe680', transparent: true, opacity: 0, depthWrite: false, side: T.DoubleSide })); b.position.y = 5.5; b.renderOrder = 4; sc.add(b); SL.beams.push(b); }
  SL.beams.forEach((b, k) => { const w = want[k]; if (w) b.position.set(w[0], 5.5, w[1]); b.material.opacity += ((w ? 0.55 : 0) - b.material.opacity) * Math.min(1, dt * 3); b.visible = b.material.opacity > 0.01; });
  SL.lookK = clamp((SL.lookK || 0) + (on && !inCave ? dt / 1.2 : -dt / 0.8), 0, 1);
  if (on && !SL.lookT) { SL.lookT = 1; Snd.play('sparkle', { gain: 0.4 }); } if (!on) SL.lookT = 0;
}
function slWhaleModel() { const g = new T.Group(), L = [];
  let q = ico(1.0, 2, 7900, 0.02); q.scale(1.5, 0.9, 3.2); q.translate(0, -0.1, 0); L.push(fac(q, (cx, cy, cz, i) => shadeY(cy < -0.25 ? '#dfe8ee' : '#4f6f9a', cy, -0.9, 0.8, i, 0.25), 7900));
  [-1, 1].forEach((sd, k) => { const f = ico(0.5, 1, 7901 + k); f.scale(1.4, 0.18, 0.6); f.rotateY(sd * 0.5); f.translate(sd * 1.6, -0.3, 0.8); L.push(fac(f, '#456590', 7901 + k)); const t = ico(0.6, 1, 7903 + k); t.scale(1.3, 0.15, 0.6); t.rotateY(sd * 0.4); t.translate(sd * 0.7, 0.1, -3.4); L.push(fac(t, '#456590', 7903 + k)); });
  merged(L, MAT, g); [-1, 1].forEach((sd) => { const e = new T.Mesh(new T.SphereGeometry(0.1, 8, 6), ink); e.position.set(sd * 1.15, 0.05, 1.7); g.add(e); }); return g; }
SECRET_FILL.l8 = (A, fresh) => {
  SL.whale = slWhaleModel(); SL.whale.position.set(SL_GROTTO.whale[0], -0.2, SL_GROTTO.whale[1]); sc.add(SL.whale); SL.organ = [];
  SL_GROTTO.shells.forEach(([x, z], k) => { const g = new T.Group(); const q = new T.SphereGeometry(0.62, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2); q.scale(1, 0.55, 1); const m = new T.Mesh(fac(q, (cx, cy, cz, i) => tone(['#ffb48f', '#f9d3dd', '#ffe08a', '#bfe6ee', '#d7c4f2'][k], Math.floor((Math.atan2(cz, cx) + 3.2) * 2), 0.25), 7950 + k), MAT); m.castShadow = true; g.add(m); g.position.set(x, 0, z); sc.add(g); SL.organ.push({ g, x, z, k, t: 0 }); });
  SL.tune = 0; if (slS().whale && !state.isle.chests.slWhale) SL.wchest = makeChest(SL_GROTTO.chest[0], SL_GROTTO.chest[1], { coin: 60, pearl: 4, shell: 10 }, 'slWhale');
};
function slWhaleStep(dt) {
  const I = slS(), pp = pip.position;
  /* Leon 2026-11-30: the last part could not be opened. It also waited for the Coral tide bell, a monument on another
     island with nothing in the lagoon pointing to it; now the three sunken bells alone raise the Grotto */
  if (!HAS.l8 && ['B1', 'B2', 'B3'].every((id) => slBellS().bell[id])) secretOpen('l8');
  /* before it rises, a whale's spout puffs now and then out at sea where the Grotto sleeps, so there is something to see */
  if (!HAS.l8 && !SL.preSpout && SL.g) { SL.preSpout = slSpoutMesh(SL_GROTTO.whale[0], 0.1, SL_GROTTO.whale[1]); SL.preT = 0; }
  if (SL.preSpout) { if (HAS.l8) { sc.remove(SL.preSpout); SL.preSpout = null; } else { SL.preT += dt; const u = SL.preT / 2.0, h = u < 1 ? Math.sin(u * Math.PI) : 0; SL.preSpout.scale.set(1 + h * 0.4, 0.05 + h * 2.6, 1 + h * 0.4); SL.preSpout.material.opacity = 0.75 * h; SL.preSpout.visible = h > 0.01; if (SL.preT > 6) SL.preT = 0; } }
  if (!SL.whale) return; const awake = !!I.whale;
  SL.whale.position.y = -0.25 + (reduced ? 0 : Math.sin(time * (awake ? 1.4 : 0.6)) * (awake ? 0.12 : 0.05)); SL.whale.rotation.z = reduced ? 0 : Math.sin(time * 0.5) * 0.03;
  SL.organ.forEach((o) => { const on = Math.hypot(pp.x - o.x, pp.z - o.z) < 0.7; if (on && !o.on) { o.t = 1; Snd.play('ding', { gain: 0.45, f: SL_NOTES[o.k] });
      if (!awake) { SL.tune = o.k === SL.tune ? SL.tune + 1 : o.k === 0 ? 1 : 0; if (SL.tune >= 5) slWhaleWake(); } }
    o.on = on; o.t = Math.max(0, o.t - dt * 2); o.g.scale.set(1 + o.t * 0.15, 1 - o.t * 0.25, 1 + o.t * 0.15); });
  if (SL.spout) { SL.spout.t += dt; const u = SL.spout.t / 2.2, h = Math.sin(Math.min(1, u) * Math.PI); SL.spout.m.scale.set(1 + h * 0.4, 0.05 + h * 3.2, 1 + h * 0.4); SL.spout.m.material.opacity = 0.8 * h; if (u >= 1) SL.spout.t = awake ? -2.5 : 0; }
}
function slSpoutMesh(x, y, z) { const q = new T.CylinderGeometry(0.15, 0.55, 1, 12, 1, true); q.translate(0, 0.5, 0); const m = new T.Mesh(q, new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.8, depthWrite: false, side: T.DoubleSide })); m.position.set(x, y, z); sc.add(m); return m; }
/* on Lookout Rock the camera rises and looks out over the lagoon, so the beams can be seen (Leon, 2026-11-30: the spot was
   hard to notice from the usual view); gold.js camCut asks for it */
const SL_LOOK_AT = [-3, 44];
function slLookCut() { const k = SL.lookK || 0; if (k <= 0.001) return null; const e = k * k * (3 - 2 * k), p = pip.position; SL.lookV = SL.lookV || new T.Vector3();
  SL.lookV.set(p.x + (SL_LOOK_AT[0] - p.x) * 0.3 * e, 0, p.z + (SL_LOOK_AT[1] - p.z) * 0.3 * e); SL.lookV.zoom = 1 + 0.75 * e; return SL.lookV; }
function slWhaleWake() { slS().whale = 1; const w = SL.whale; Snd.play('fanfare', { gain: 0.6 }); [0, 1, 2, 3, 4].forEach((k) => Snd.play('ding', { gain: 0.35, f: SL_NOTES[4 - k] / 2 }, k * 0.18)); burst(w.position.x, 1.5, w.position.z + 1.5, 24);
  SL.spout = { m: slSpoutMesh(w.position.x, 0.3, w.position.z + 0.6), t: 0 };
  if (!state.isle.chests.slWhale) SL.wchest = makeChest(SL_GROTTO.chest[0], SL_GROTTO.chest[1], { coin: 60, pearl: 4, shell: 10 }, 'slWhale'); xpGain(30); save(); }
const slTest = () => ({ whale: !!slS().whale, grotto: !!HAS.l8, fly: !!SL.fly, on: MS.on ? MS.on.id : null, seal: slS().seal, bells: Object.assign({}, slBellS().bell), chains: Object.assign({}, slBellS().chain), mask: gearHas('mask'), flow: SL.inFlow || 0, nuts: SLF.nuts.length, laid: SLF.laid.length, logs: SLF.logs.length, swim: +SL.swim.toFixed(2), can: slCan(), diving: !!SL.dive, shell: state.isle.store.shell || 0, ready: SL_SPOTS.filter((S) => slReady(S)).map((S) => S.id), ring: SL.ring ? SL.ring.visible : false });
