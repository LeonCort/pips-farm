/* ---------- pet homes (Leon 2026-12-13 evening, step 4 of "your own village and a big farm") ----------
   "each player can place homes ... for each of the villagers and pets they save". Once the cat, the wolf or the bear has
   been found and come home, the free plots glow for it just as they do for a friend (lots.js lotWho, with a paw).
   Standing on one claims the plot; a ring there then offers the pet's home: a cat house up on legs with a round door, a
   den of logs for the wolf, a big hay-lined shelter for the bear. Once it stands, its path is laid like any home's,
   and the pet comes back to its door now and then. The dog keeps its kennel (camp.js).
   Saved as state.isle.lots['pet_<kind>'] (the plot) and state.isle.bld['pet_<kind>'] (built). */
const PET_HOME = {
  cat: { cost: { log: 10, berry: 4, coin: 6 } },
  wolf: { cost: { log: 18, stone: 8, coin: 10 } },
  bear: { cost: { log: 26, stone: 10, honey: 2, coin: 14 } }
};
Object.keys(PET_HOME).forEach((k) => { BLD['pet_' + k] = { max: 1, cost: [null, PET_HOME[k].cost], pic: [null, 'paw'], zero: true, pethome: k }; SPOT_AT['pet_' + k] = HOUSES['pet_' + k] ? [HOUSES['pet_' + k].x + 0.8, HOUSES['pet_' + k].z + 1.4] : [-400, -400]; });
const PH = { m: {}, loaded: 0, t: 0 };
/* has this pet been found (camp.js); saves from before the one-by-one camp have every pet at home already */
const petFound = (k) => (typeof campOn === 'function' && campOn() ? !!((state.isle.camp.pets || {})[k]) : !ISLE_OPEN && !SHOW);
/* the pet whose plot is still to be chosen (lots.js lotWho asks after the friends) */
function petHomeWho() { const L = lotsS(); const k = Object.keys(PET_HOME).find((q) => petFound(q) && !L['pet_' + q] && !(typeof CAMP !== 'undefined' && CAMP.home[q] != null)); return k ? 'pet_' + k : null; }
/* the ring on a claimed plot (spots.js): until the home is built */
function petHomeSpotKeys(id) { if (id.slice(0, 4) !== 'pet_' || !PET_HOME[id.slice(4)]) return null; return lotsS()[id] && bldLv(id) < 1 ? [id] : []; }
/* built (build.js bldUp): the home, its path, and the pet comes to see it */
function petHomeUp(k) {
  petHomeMesh(k, true); lotsBuilt(k);
  const d = PETS[BLD[k].pethome], H = HOUSES[k]; if (d && H && !d.asleep) { wanderStart(d, H.x - 0.4, H.z + 1.6); d.hop = 1; petVoice(d.kind, 0.7); }
}
function petHomeMesh(id, anim) {
  const H = HOUSES[id], kind = id.slice(4); if (!H || PH.m[id]) return; const g = new T.Group(), L = []; let q; g.position.set(H.x, 0, H.z); sc.add(g); PH.m[id] = g;
  const S = 7000 + Object.keys(PET_HOME).indexOf(kind) * 100;
  if (kind === 'cat') { /* a little house on legs: a plank box, a pointed roof, a round door, a cushion and a ball of yarn */
    [[-0.45, -0.3], [0.45, -0.3], [-0.45, 0.3], [0.45, 0.3]].forEach(([x, z], k) => { q = new T.CylinderGeometry(0.04, 0.045, 0.4, 6); q.translate(x, 0.2, z); L.push(fac(q, () => new T.Color('#7a5232'), S + k)); });
    kitPlanks(L, 1.1, 0.7, 0.8, 0.4, S + 10, { cols: ['#e8c9a0', '#dcbc92', '#f0d4ae', '#d2b286'] });
    kitRoof(L, 1.35, 1.1, 1.05, 0.5, S + 20, { cols: ['#d9703a', '#c9612f', '#e58248', '#b85426'] });
    q = new T.CircleGeometry(0.2, 16); q.translate(-0.15, 0.68, 0.41); L.push(fac(q, () => new T.Color('#3a2414'), S + 30));
    q = new T.BoxGeometry(0.5, 0.04, 0.5); q.rotateX(-0.5); q.translate(-0.15, 0.2, 0.6); L.push(fac(q, () => new T.Color('#8a5f3c'), S + 31)); /* a little ramp */
    q = new T.CylinderGeometry(0.28, 0.3, 0.1, 14); q.translate(0.75, 0.05, 0.55); L.push(fac(q, (cx, cy, cz, i) => tone('#c9708a', i, 0.25), S + 32));
    q = ico(0.1, 1, S + 33); q.translate(0.85, 0.12, 0.25); L.push(fac(q, () => new T.Color('#7fbfe0'), S + 33)); }
  if (kind === 'wolf') { /* a den of logs leaning together, with a pelt of moss on top and a bone */
    for (let k = 0; k < 7; k++) [-1, 1].forEach((sd) => { q = new T.CylinderGeometry(0.08, 0.1, 1.45, 7); q.rotateZ(sd * 0.66); q.translate(sd * 0.4, 0.55, -0.48 + k * 0.155); L.push(fac(q, (cx, cy, cz, i) => tone((k + (sd > 0)) % 3 ? '#7a5232' : '#8a5f3c', i + k, 0.35), S + k * 2 + (sd > 0))); });
    q = new T.CylinderGeometry(0.11, 0.11, 1.3, 8); q.rotateX(Math.PI / 2); q.translate(0, 1.1, -0.02); L.push(fac(q, (cx, cy, cz, i) => tone('#6e4426', i, 0.3), S + 20)); /* the ridge log */
    q = ico(0.4, 1, S + 10, 0.08); q.scale(0.75, 0.32, 1.35); q.translate(0, 1.16, -0.15); L.push(fac(q, (cx, cy, cz, i) => tone('#5f8f3c', i, 0.35), S + 10)); /* moss over the ridge */
    q = new T.CircleGeometry(0.5, 14); q.rotateX(-Math.PI / 2); q.translate(0, 0.02, 0.1); L.push(fac(q, () => new T.Color('#c9b26a'), S + 11));
    q = new T.CylinderGeometry(0.035, 0.035, 0.32, 5); q.rotateZ(Math.PI / 2); q.translate(0.75, 0.05, 0.7); L.push(fac(q, () => new T.Color('#f4ecd8'), S + 12));
    [0.6, 0.9].forEach((x, k) => { q = ico(0.05, 0, S + 13 + k); q.translate(x, 0.05, 0.7); L.push(fac(q, () => new T.Color('#f4ecd8'), S + 13 + k)); }); }
  if (kind === 'bear') { /* a big shelter: stone footing, log walls on three sides, a shingle roof, a hay bed and a honey pot */
    kitStone(L, 1.9, 0.18, 1.5, 0, 0, 0, S, { ch: 0.12, bl: 0.3 });
    for (let k = 0; k < 4; k++) { [[-0.85, 0, 0.12, 1.3], [0.85, 0, 0.12, 1.3]].forEach(([x, z, w, d], n) => { q = new T.CylinderGeometry(0.1, 0.1, d, 7); q.rotateX(Math.PI / 2); q.translate(x, 0.3 + k * 0.2, z); L.push(fac(q, (cx, cy, cz, i) => tone('#7a5232', i + k, 0.35), S + 10 + k * 2 + n)); });
      q = new T.CylinderGeometry(0.1, 0.1, 1.8, 7); q.rotateZ(Math.PI / 2); q.translate(0, 0.3 + k * 0.2, -0.62); L.push(fac(q, (cx, cy, cz, i) => tone('#8a5f3c', i + k, 0.35), S + 20 + k)); }
    kitRoof(L, 2.2, 1.8, 1.08, 0.6, S + 30, { cols: ['#8a6a4a', '#7a5c3e', '#9a7856', '#6e5236'] });
    q = ico(0.5, 1, S + 40, 0.06); q.scale(1.3, 0.3, 0.9); q.translate(0, 0.25, 0.05); L.push(fac(q, (cx, cy, cz, i) => tone('#e0c060', i, 0.3), S + 40));
    q = new T.CylinderGeometry(0.13, 0.11, 0.22, 10); q.translate(0.95, 0.11, 0.85); L.push(fac(q, () => new T.Color('#c98a3c'), S + 41));
    q = new T.CylinderGeometry(0.14, 0.14, 0.04, 10); q.translate(0.95, 0.24, 0.85); L.push(fac(q, () => new T.Color('#f2c23c'), S + 42)); }
  merged(L.map((p) => (p.index ? p.toNonIndexed() : p)), MAT, g); lookFoot(H.x, H.z, 0.9, 0.7);
  if (anim) { g.scale.setScalar(0.01); PH.pop = { g, t: 0 }; burst(H.x, 1.0, H.z, 14); Snd.play('success', { gain: 0.45, f: 'E6' }); }
}
function petHomesStep(dt) {
  if (!state.isle) return; if (!PH.loaded) { PH.loaded = 1; Object.keys(PET_HOME).forEach((k) => { if (bldLv('pet_' + k) >= 1 && HOUSES['pet_' + k]) petHomeMesh('pet_' + k, false); }); }
  if (PH.pop) { PH.pop.t += dt; const u = Math.min(1, PH.pop.t / 0.5); PH.pop.g.scale.setScalar(Math.max(0.01, u < 1 ? u * 1.12 : 1)); if (u >= 1) PH.pop = null; }
  /* Pip walks round the homes */
  const pp = pip.position; Object.keys(PH.m).forEach((id) => { const H = HOUSES[id], bx = pp.x - H.x, bz = pp.z - H.z, hx = id === 'pet_bear' ? 1.05 : 0.7, hz = id === 'pet_bear' ? 0.8 : 0.5;
    if (Math.abs(bx) < hx && Math.abs(bz) < hz) { if (hx - Math.abs(bx) < hz - Math.abs(bz)) pp.x = H.x + Math.sign(bx || 1) * hx; else pp.z = H.z + Math.sign(bz || 1) * hz; } });
  /* now and then a pet goes home to its door for a while */
  PH.t -= dt; if (PH.t > 0) return; PH.t = 20 + Math.random() * 20;
  const ks = Object.keys(PET_HOME).filter((k) => PH.m['pet_' + k] && PETS[k] && !PETS[k].asleep && PETS[k] !== dog); if (!ks.length) return;
  const k = ks[(Math.random() * ks.length) | 0], H = HOUSES['pet_' + k], w = WANDER.find((q) => q.d === PETS[k]); if (w && w.on && !isNight) { const p = PETS[k].g.position; w.path = (roadPath(p.x, p.z, H.x - 0.4, H.z + 1.5) || []).concat([[H.x - 0.4, H.z + 1.5]]); w.i = 0; }
}
ISLE_STEPS.push(petHomesStep);
