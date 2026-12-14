/* ---------- town upgrades (Leon 2026-12-13 evening: "we can have town upgrades, from braziers to lights") ----------
   A rope ring beside the friends board (village green, h3) offers the town's own upgrades, one card each:
     lanterns (three levels: more of the streets get lantern posts each time, nearest the fire first),
     braziers (fire bowls round the campfire plaza and on the green), benches (by the plaza and the green),
     a fountain (on the green; needs crystals from the mine).
   Where things go is worked out from the streets themselves (the home streets and every home's path), so it fits
   whatever village the player has laid out; the spots are saved (state.isle.town) so they never move afterwards.
   Lanterns and braziers glow at night (village.js night pass + nightLamp). */
const TOWN_KEYS = ['town_lamps', 'town_braziers', 'town_benches', 'town_fountain'];
BLD.town_lamps = { max: 3, cost: [null, { log: 10, stone: 6, coin: 10 }, { log: 18, stone: 12, coin: 20 }, { log: 26, stone: 20, crystal: 2, coin: 30 }], pic: [null, 'lantern', 'lantern', 'lantern'], zero: true, town: 1 };
BLD.town_braziers = { max: 1, cost: [null, { stone: 24, log: 12, coin: 20 }], pic: [null, 'brazier'], zero: true, town: 1 };
BLD.town_benches = { max: 1, cost: [null, { log: 18, coin: 12 }], pic: [null, 'bench'], zero: true, town: 1 };
BLD.town_fountain = { max: 1, cost: [null, { stone: 40, crystal: 4, coin: 40 }], pic: [null, 'fountain'], zero: true, town: 1 };
SPOT_AT.town = [BOARD.x + 1.9, BOARD.z + 0.9];
const TWN = { g: {}, glow: [], fount: null, t: 0 };
const townS = () => state.isle.town || (state.isle.town = {});
/* the ring's cards: once the first friend has a house (the town is a town once someone lives in it) */
function townSpotKeys(id) {
  if (id !== 'town') return null; if (!HAS.h3 || !Object.keys(folk()).some((k) => folk()[k] >= 3)) return [];
  return TOWN_KEYS.filter((k) => bldLv(k) < BLD[k].max).concat(decoKeys()); /* and decor, as often as you like (deco.js) */
}
/* is a spot free for a town piece: on land, off every road, clear of the camp's things, houses, trees and other pieces */
function townFree(x, z, r, mine, lampGap) {
  if (walkSdf(x, z, 0) > -0.5 || !lotHome(x, z) || campNear(x, z, r + 0.2)) return false;
  if (Math.hypot(ENTR.pit.x - x, (ENTR.pit.z0 + ENTR.pit.z1) / 2 - z) < r + 2.8) return false; /* the mine's stair */
  if (AREAS.some((A) => A.ruin && A.id[0] === 'h' && Math.hypot(A.cx + A.ruin[0] - x, A.cz + A.ruin[1] - z) < r + 2.6)) return false; /* a friend's old ruin */
  if (Object.keys(LOOP_SITES).some((k) => Math.hypot(LOOP_SITES[k].x - x, LOOP_SITES[k].z - z) < r + 2.2)) return false; /* the wonders, the bell tower */
  if (ISLAND.roads.some((q) => segD(x, z, q[0], q[1], q[2], q[3]) < q[4] / 2 + r * 0.6)) return false;
  if (nodes.some((n) => Math.hypot(n.x - x, n.z - z) < r + 0.35)) return false;
  const T0 = townS(); for (const k of ['lamps', 'braziers', 'benches']) if ((T0[k] || []).some((p) => Math.hypot(p[0] - x, p[1] - z) < r + (k === 'lamps' && lampGap ? lampGap : 0.9))) return false;
  if ((mine || []).some((p) => Math.hypot(p[0] - x, p[1] - z) < r + (lampGap || 0.9))) return false;
  if (T0.fountain && Math.hypot(T0.fountain[0] - x, T0.fountain[1] - z) < r + 1.6) return false;
  return true;
}
/* lantern spots along the home streets: every 5 m, 0.85 m to one side (sides take turns), nearest the fire first */
function townLampSpots() {
  const out = [];
  lotStreets().forEach((q, n) => { const dx = q[2] - q[0], dz = q[3] - q[1], L = Math.hypot(dx, dz); if (L < 2) return; const ux = dx / L, uz = dz / L;
    for (let t = 2, s = n % 2 ? 1 : -1; t < L - 1; t += 4, s = -s) { const off = q[4] / 2 + 0.6;
      for (const [dt, ss] of [[0, s], [0, -s], [0.8, s], [0.8, -s], [-0.8, s], [-0.8, -s]]) { const x = q[0] + ux * (t + dt) - uz * off * ss, z = q[1] + uz * (t + dt) + ux * off * ss;
        if (townFree(x, z, 0.3, out, 3.0)) { out.push([+x.toFixed(2), +z.toFixed(2)]); break; } } } });
  return out.sort((a, b) => Math.hypot(a[0], a[1]) - Math.hypot(b[0], b[1]));
}
/* a ring of spots round a point (the plaza, the green), the free ones */
function townRound(cx, cz, rad, n, r, a0) { const out = []; for (let k = 0; k < n; k++) { const a = (a0 || 0) + k / n * 6.283, x = cx + Math.cos(a) * rad, z = cz + Math.sin(a) * rad; if (townFree(x, z, r, out)) out.push([+x.toFixed(2), +z.toFixed(2), +(-a + Math.PI / 2).toFixed(2)]); } return out; }
/* a level was bought (build.js bldUp): pick the spots (once) and build */
function townUp(k) {
  const T0 = townS();
  if (k === 'town_lamps') { const want = [0, 8, 18, 40][bldLv(k)], have = T0.lamps || [], more = townLampSpots().filter((p) => !have.some((h) => Math.hypot(h[0] - p[0], h[1] - p[1]) < 3.5)); T0.lamps = have.concat(more.slice(0, Math.max(0, want - have.length))); }
  if (k === 'town_braziers') T0.braziers = townRound(FIRE.x, FIRE.z, 3.3, 8, 0.4, Math.PI / 8).slice(0, 4).concat(townRound(WELL.x, WELL.z, 2.6, 6, 0.4, 0.3).slice(0, 2));
  if (k === 'town_benches') { const B = townRound(FIRE.x, FIRE.z, 4.4, 10, 0.6, 0.2); if (B.length < 3) B.push(...townRound(FIRE.x, FIRE.z, 5.2, 12, 0.6, 0.5).filter((p) => !B.some((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 1.6))); T0.benches = B.slice(0, 3);
    T0.benches = T0.benches.concat(townRound(WELL.x, WELL.z, 2.4, 8, 0.6, 1.0).slice(0, 2)); }
  if (k === 'town_fountain') { let best = null, bd = 1e9; const A = AREA_BY.h3; /* the free spot on the green nearest its middle */
    for (let x = A.cx - 5; x <= A.cx + 5; x += 0.5) for (let z = A.cz - 5; z <= A.cz + 5; z += 0.5) { const d = Math.hypot(x - A.cx, z - A.cz + 1); if (d < bd && townFree(x, z, 1.3)) { bd = d; best = [x, z]; } } T0.fountain = best; }
  save(); townBuild(k.slice(5), true);
}
/* the meshes of one kind, from the saved spots */
function townBuild(kind, anim) {
  const T0 = townS(); if (TWN.g[kind]) { sc.remove(TWN.g[kind]); TWN.glow = TWN.glow.filter((g) => g.kind !== kind); }
  const g = new T.Group(), L = []; let q; sc.add(g); TWN.g[kind] = g;
  const glow = (x, y, z, col, s) => { const sp = new T.Sprite(new T.SpriteMaterial({ map: softTex(32, 32), color: col, transparent: true, opacity: 0, depthWrite: false })); sp.position.set(x, y, z); sp.scale.set(s, s, 1); g.add(sp); TWN.glow.push({ sp, kind, fire: kind === 'braziers' }); nightLamp(x, z, 3.4); };
  if (kind === 'lamps') (T0.lamps || []).forEach(([x, z], n) => {
    q = new T.CylinderGeometry(0.04, 0.055, 1.35, 6); q.translate(x, 0.675, z); L.push(fac(q, () => new T.Color('#4a3a2c'), 6100 + n));
    q = new T.BoxGeometry(0.2, 0.24, 0.2); q.translate(x, 1.48, z); L.push(fac(q, () => new T.Color('#ffe6a8'), 6200 + n));
    q = new T.ConeGeometry(0.19, 0.14, 4); q.rotateY(Math.PI / 4); q.translate(x, 1.67, z); L.push(fac(q, () => new T.Color('#3e454d'), 6300 + n));
    q = new T.BoxGeometry(0.24, 0.04, 0.24); q.translate(x, 1.35, z); L.push(fac(q, () => new T.Color('#3e454d'), 6400 + n)); glow(x, 1.48, z, '#ffd27a', 1.4); lookFoot(x, z, 0.4, 0.4); });
  if (kind === 'braziers') (T0.braziers || []).forEach(([x, z], n) => {
    q = new T.CylinderGeometry(0.1, 0.16, 0.7, 7); q.translate(x, 0.35, z); L.push(fac(q, (cx, cy, cz, i) => tone('#8f877a', i, 0.35), 6500 + n));
    q = new T.CylinderGeometry(0.34, 0.2, 0.22, 10, 1, true); q.translate(x, 0.8, z); L.push(fac(q, (cx, cy, cz, i) => tone('#5d5650', i, 0.3), 6520 + n));
    for (let k = 0; k < 3; k++) { q = new T.ConeGeometry(0.13 - k * 0.02, 0.36 - k * 0.06, 6); q.translate(x + Math.cos(k * 2.1) * 0.08, 1.05 + k * 0.03, z + Math.sin(k * 2.1) * 0.08); L.push(fac(q, () => new T.Color(['#ff9a3c', '#ffc84a', '#ff6a2c'][k]), 6540 + n * 3 + k)); }
    glow(x, 1.05, z, '#ff9a4a', 1.8); lookFoot(x, z, 0.5, 0.5); });
  if (kind === 'benches') (T0.benches || []).forEach(([x, z, r], n) => { benchMake(x, z, r, L, 6600 + n * 10); lookFoot(x, z, 0.7, 0.5); });
  if (kind === 'fountain' && T0.fountain) { const [x, z] = T0.fountain;
    q = new T.CylinderGeometry(1.2, 1.3, 0.28, 20, 1); q.translate(x, 0.14, z); L.push(fac(q, (cx, cy, cz, i) => shadeY(i % 3 ? '#c9c0ae' : '#b7ae9c', cy, 0, 0.3, i, 0.3), 6700));
    q = new T.TorusGeometry(1.16, 0.13, 6, 24); q.rotateX(Math.PI / 2); q.translate(x, 0.36, z); L.push(fac(q, (cx, cy, cz, i) => tone(i % 4 ? '#d3cab8' : '#bdb3a0', i, 0.35), 6705));
    q = new T.CircleGeometry(1.08, 24); q.rotateX(-Math.PI / 2); q.translate(x, 0.33, z); L.push(fac(q, (cx, cy, cz, i) => tone('#5fb8cf', i, 0.2), 6701));
    q = new T.CylinderGeometry(0.16, 0.24, 0.95, 8); q.translate(x, 0.8, z); L.push(fac(q, (cx, cy, cz, i) => tone('#c9c0ae', i, 0.3), 6702));
    q = new T.CylinderGeometry(0.52, 0.28, 0.18, 14); q.translate(x, 1.25, z); L.push(fac(q, (cx, cy, cz, i) => tone('#bdb3a0', i, 0.3), 6703));
    q = new T.CircleGeometry(0.44, 14); q.rotateX(-Math.PI / 2); q.translate(x, 1.345, z); L.push(fac(q, () => new T.Color('#7fd0e0'), 6704));
    for (let k = 0; k < 4; k++) { const a = k / 4 * 6.283 + 0.4; q = new T.CylinderGeometry(0.035, 0.035, 0.75, 5); q.rotateZ(0.9); q.rotateY(-a); q.translate(x + Math.cos(a) * 0.72, 0.95, z + Math.sin(a) * 0.72); L.push(fac(q, () => new T.Color('#d6f4ff'), 6710 + k)); } /* water falling from the top bowl */
    const jet = new T.Mesh(new T.ConeGeometry(0.09, 0.55, 8, 1, true), new T.MeshBasicMaterial({ color: '#d6f4ff', transparent: true, opacity: 0.75, depthWrite: false })); jet.position.set(x, 1.62, z); g.add(jet); TWN.fount = jet;
    lookFoot(x, z, 1.5, 1.5); }
  if (L.length) merged(L.map((p) => (p.index ? p.toNonIndexed() : p)), MAT, g);
  if (anim) { const at = kind === 'fountain' ? T0.fountain : (T0[kind] || [])[0]; if (at) { burst(at[0], 1.0, at[1], 14); } }
}
function townLoad() { ['lamps', 'braziers', 'benches', 'fountain'].forEach((k) => { if (bldLv('town_' + k) > 0) townBuild(k, false); }); }
function townStep(dt) {
  if (!state.isle) return; if (!TWN.loaded) { TWN.loaded = 1; townLoad(); }
  const nt = typeof nightAmt === 'number' ? nightAmt : isNight ? 1 : 0;
  TWN.glow.forEach((l, k) => { l.sp.material.opacity = l.fire ? 0.25 + nt * 0.6 + (reduced ? 0 : Math.sin(time * 9 + k * 2.3) * 0.08) : nt * (reduced ? 0.8 : 0.72 + Math.sin(time * 3 + k) * 0.08); });
  if (TWN.fount && !reduced) TWN.fount.scale.y = 1 + Math.sin(time * 6) * 0.08;
  const F = state.isle.town && state.isle.town.fountain; if (F && TWN.g.fountain) { const dx = pip.position.x - F[0], dz = pip.position.z - F[1], d = Math.hypot(dx, dz); if (d < 1.4 && d > 1e-4) { pip.position.x = F[0] + dx / d * 1.4; pip.position.z = F[1] + dz / d * 1.4; } }
}
ISLE_STEPS.push(townStep);
/* what a town piece does, in pictures: it lights up / warms / seats the village (a star for the home) */
function townEff(x, k) { isleIcon(x, BLD[k].pic[1], 48, 50, 1.0); }
ISLE_ICON.lantern = (x) => { const f = (c) => { x.fillStyle = c; x.fill(); x.stroke(); }; x.beginPath(); x.rect(-2, -6, 4, 28); f('#4a3a2c'); x.beginPath(); x.rect(-8, -16, 16, 13); f('#ffe07a'); x.beginPath(); x.moveTo(-11, -16); x.lineTo(0, -24); x.lineTo(11, -16); x.closePath(); f('#3e454d'); };
ISLE_ICON.brazier = (x) => { const f = (c) => { x.fillStyle = c; x.fill(); x.stroke(); }; x.beginPath(); x.rect(-4, 2, 8, 18); f('#8f877a'); x.beginPath(); x.moveTo(-16, -4); x.lineTo(16, -4); x.lineTo(10, 4); x.lineTo(-10, 4); x.closePath(); f('#5d5650');
  x.beginPath(); x.moveTo(-9, -4); x.quadraticCurveTo(-8, -16, 0, -24); x.quadraticCurveTo(8, -16, 9, -4); x.closePath(); f('#ff9a3c'); x.beginPath(); x.moveTo(-4, -4); x.quadraticCurveTo(-3, -11, 0, -15); x.quadraticCurveTo(3, -11, 4, -4); x.closePath(); x.fillStyle = '#ffd84a'; x.fill(); };
ISLE_ICON.bench = (x) => { const f = (c) => { x.fillStyle = c; x.fill(); x.stroke(); }; x.beginPath(); x.rect(-18, -10, 36, 8); f('#b9824c'); x.beginPath(); x.rect(-18, 2, 36, 6); f('#a8774f'); [-14, 10].forEach((a) => { x.beginPath(); x.rect(a, 8, 4, 12); f('#8a5f3c'); }); };
ISLE_ICON.fountain = (x) => { const f = (c) => { x.fillStyle = c; x.fill(); x.stroke(); }; x.beginPath(); x.ellipse(0, 12, 20, 7, 0, 0, 7); f('#c9c0ae'); x.beginPath(); x.ellipse(0, 9, 16, 4, 0, 0, 7); f('#6fc3d6');
  x.beginPath(); x.rect(-3, -8, 6, 16); f('#c9c0ae'); x.beginPath(); x.ellipse(0, -8, 10, 3, 0, 0, 7); f('#bdb3a0'); x.beginPath(); x.moveTo(0, -10); x.quadraticCurveTo(-10, -26, -14, -6); x.moveTo(0, -10); x.quadraticCurveTo(10, -26, 14, -6); x.strokeStyle = '#7fd0e0'; x.lineWidth = 3; x.stroke(); };
