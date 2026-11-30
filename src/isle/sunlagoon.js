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
  { id: 'e', x: -3.6, z: 37.2, k: 'shell' }, { id: 'f', x: 3.0, z: 38.4, k: 'shell' }, { id: 'g', x: -1.2, z: 43.0, k: 'shell' }, { id: 'h', x: 5.4, z: 44.2, k: 'shell' }, /* the open lagoon */
  { id: 'i', x: -9.0, z: 26.0, k: 'shell' }, { id: 'j', x: -9.4, z: 31.6, k: 'shell' }, { id: 'k', x: 12.4, z: 37.6, k: 'shell' }, { id: 'l', x: 16.2, z: 42.0, k: 'shell' },
  { id: 'p', x: 14.1, z: 25.4, k: 'shell', need: 'l1' }, /* in the big rock pool */
  { id: 'G1', x: 0.6, z: 40.6, k: 'gold', loot: { coin: 15, shell: 3 } }, /* golden bubbles out in the middle of the lagoon */
  { id: 'G2', x: 15.9, z: 29.0, k: 'gold', loot: { coin: 12, crystal: 3 }, need: 'l1' } /* golden bubbles in the small rock pool */
];
const slDay = () => Math.floor(state.clock / DAY);
const slReady = (S) => (S.need && !HAS[S.need] ? false : walkSdf(S.x, S.z) < 0.35 ? false : S.k === 'gold' ? !slS().gold[S.id] : slS().day[S.id] !== slDay());
const slInWater = (x, z) => slCan() && walkSdf(x, z) > 0.05 && slSdf(x, z) < 0.3;
const slSlow = () => (SL.swim > 0.5 ? 0.78 : 1); /* swimming is a little slower than walking (rules.js: speed) */
function slHintSpots() { const out = []; ['c', 'f', 'i', 'k', 'a'].forEach((id) => { const S = SL_SPOTS.find((q) => q.id === id); if (walkSdf(S.x, S.z) > 0.35 && out.length < 3) out.push({ t: 'shell', x: S.x, z: S.z, need: slCan() ? null : 'ring' }); }); return out; } /* three spread over the lagoon */

/* ---- pictures: the swim ring and a dive ---- */
function slIcon(x, t) {
  if (t === 'ring') { x.lineWidth = 3; x.strokeStyle = PAL.ink; x.beginPath(); x.arc(0, 0, 22, 0, 7); x.fillStyle = '#ffffff'; x.fill(); x.stroke();
    for (let k = 0; k < 4; k++) { x.beginPath(); x.arc(0, 0, 22, k * Math.PI / 2 + 0.25, k * Math.PI / 2 + 1.3); x.arc(0, 0, 10, k * Math.PI / 2 + 1.3, k * Math.PI / 2 + 0.25, true); x.closePath(); x.fillStyle = '#ef5a4a'; x.fill(); }
    x.beginPath(); x.arc(0, 0, 10, 0, 7); x.fillStyle = '#7fd8dc'; x.fill(); x.stroke(); x.beginPath(); x.arc(0, 0, 22, 0, 7); x.stroke(); }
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
  SL.spots = SL_SPOTS.map((S) => { const g = new T.Group(), gold = S.k === 'gold'; g.position.set(S.x, -0.3, S.z); SL.g.add(g);
    const foam = new T.Mesh(ringG, gold ? SL.mats.gfoam : SL.mats.foam); foam.renderOrder = 2; g.add(foam);
    const bubs = []; for (let k = 0; k < (gold ? 7 : 5); k++) { const b = new T.Mesh(bubG, gold ? SL.mats.gold : SL.mats.bub); b.userData = { ph: k / (gold ? 7 : 5), a: k * 2.4, r: 0.08 + (k % 3) * 0.06 }; g.add(b); bubs.push(b); }
    return { S, g, foam, bubs }; });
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
  const loot = S.k === 'gold' ? S.loot : { shell: 1 + (hash(slDay(), S.id.charCodeAt(0)) > 0.7 ? 1 : 0) };
  if (S.k === 'gold') I.gold[S.id] = 1; else I.day[S.id] = slDay();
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
  const pp = pip.position, far = inCave || Math.hypot(pp.x - 2, pp.z - 32) > 46; SL.g.visible = !far;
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
    if (best) { SL.still += dt; if (SL.still > 0.35) { if (enHas('dive') && !enSleep) slDiveStart(best); else { enTired(); SL.still = -2.5; } } } /* too tired: the tent bubble, and a while before it shows again */
    else if (SL.still > 0) SL.still = 0; else SL.still = Math.min(0, SL.still + dt);
  } else SL.still = 0;
  SL.ring.visible = sw || !!SL.dive; if (SL.ring.visible) { SL.ring.position.set(pp.x, -0.28 + (reduced ? 0 : Math.sin(time * 2.6) * 0.03), pp.z); SL.ring.rotation.y = pip.rotation.y; SL.ring.rotation.z = SL.dive ? 0.1 : 0; }
  SL.wakes.forEach((w) => { if (w.t >= 1) return; w.t = Math.min(1, w.t + dt * 1.1); w.m.scale.setScalar(1 + w.t * 2.2); w.m.material.opacity = 0.45 * (1 - w.t); if (w.t >= 1) w.m.visible = false; });
  /* the bubbles: rising, wobbling, popping at the top */
  if (!far) SL.spots.forEach((P) => { const on = slReady(P.S); P.g.visible = on; if (!on) return; const gold = P.S.k === 'gold';
    P.foam.scale.setScalar(1 + Math.sin(time * 2 + P.S.x) * 0.12); P.foam.material.opacity = gold ? 0.6 : 0.5;
    P.bubs.forEach((b) => { const u = b.userData, f = reduced ? u.ph : (time * (gold ? 0.7 : 0.55) + u.ph) % 1; b.position.set(Math.cos(u.a + f * 3) * 0.18, -0.15 + f * 0.32, Math.sin(u.a + f * 3) * 0.18); b.scale.setScalar(u.r * (f < 0.85 ? 0.6 + f * 0.6 : (1 - f) * 6)); }); });
  /* no ring yet: walking into the lagoon stops at the edge, and a bubble shows the ring */
  SL.hintT -= dt;
  if (!slCan() && !inCave && SL.hintT <= 0 && slSdf(target.x, target.z) < 0 && walkSdf(target.x, target.z) > 0.3 && walkSdf(pp.x, pp.z) > -0.6 && Math.hypot(target.x - pp.x, target.z - pp.z) > 0.3) { SL.hintT = 3; SL.hint.visible = true; SL.hint.t = 1.8; Snd.play('blip', { gain: 0.2, f: 420 }); }
  if (SL.hint.visible) { SL.hint.t -= dt; SL.hint.position.set(pp.x, 2.5, pp.z); SL.hint.material.opacity = Math.min(1, SL.hint.t * 2); if (SL.hint.t <= 0) SL.hint.visible = false; }
}
const slTest = () => ({ swim: +SL.swim.toFixed(2), can: slCan(), diving: !!SL.dive, shell: state.isle.store.shell || 0, ready: SL_SPOTS.filter((S) => slReady(S)).map((S) => S.id), ring: SL.ring ? SL.ring.visible : false });
