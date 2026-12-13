/* ---------- the plot grid (Leon 2026-12-13 evening, step 2 of "your own village and a big farm") ----------
   Home land is cut into 4 m plots: the map's own squares (GS). When a friend has moved home (folk 2) and their house is
   not built yet, every free plot glows with a rope ring; standing still on one picks it, and the house sign moves there.
   A plot is free when it is home land Pip owns (not the camp square h0, not the farm quarter), all of it land, off the
   streets and clear of the things that stand on fixed spots. The plots on the four sides of a home are its yard: no
   other home may go there. A plot only glows if a path from its door can reach a street without crossing another home;
   that path is laid (a street of its own) once the house is built. Nobody has to choose: without a pick the house goes
   where it always went, or on the nearest free plot if someone else's home stands there now.
   state.isle.lots[id] = [x, z]: where that friend's house stands; HOUSES[id] is moved there, so everything that reads
   HOUSES (the friend's walk, map pins, orders, signs) follows. Stations (forge, oven) are not on the grid yet. */
const LOTS = { rings: [], key: '', t: 0, who: null };
const lotsS = () => state.isle.lots || (state.isle.lots = {});
const lotHome = (x, z) => { const A = areaAt(x, z); return !!A && A.id[0] === 'h' && !A.cave; };
/* the home streets a path may join: hand-laid streets and the paths of earlier homes (not the islands' trails, not the stairs) */
const lotStreets = () => ISLAND.roads.filter((r) => r[5] === 1 && !r[6] && r[4] < 1 && lotHome(r[0], r[1]) && lotHome(r[2], r[3]));
/* where a house's door path starts (the door is at the house's front left: loop.js loopHouse), and where it meets a street */
function lotPath(x, z) {
  const d = [x - 0.4, z + 1.05]; let best = null;
  lotStreets().forEach((r) => { const dx = r[2] - r[0], dz = r[3] - r[1], L2 = dx * dx + dz * dz || 1, t = clamp(((d[0] - r[0]) * dx + (d[1] - r[1]) * dz) / L2, 0, 1), px = r[0] + dx * t, pz = r[1] + dz * t, l = Math.hypot(px - d[0], pz - d[1]);
    if (!best || l < best[2]) best = [px, pz, l]; });
  return best ? [d, [best[0], best[1]], best[2]] : null;
}
/* a house on a plot sits a little back from the plot's middle, so its sign and door step stay on the plot */
const lotAt = (i, j) => [i * GS + 0.4, j * GS - 0.3];
function lotPut(id, x, z, built) {
  const H = HOUSES[id]; if (!H) return; H.x = x; H.z = z; const A = areaAt(x, z); if (A) H.area = A.id;
  if (id === 'mason') SPOT_AT.tool3 = [x + 1.35, z + 1.3]; if (id === 'diver') SPOT_AT.tool4 = [x + 1.5, z];
  if (built) lotRoad(id);
}
function lotRoad(id) {
  const H = HOUSES[id]; if (H.road) return; const P = lotPath(H.x, H.z); if (!P || P[2] < 0.3) return;
  const [d, p] = P; H.road = [d[0], d[1], p[0], p[1], 0.36, 1]; ISLAND.roads.push(H.road); return H.road;
}
/* a save's picks are read before the ground is first painted, so the paths of built homes are in the first paint */
try { const s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'), I = s && s.isle, L = I && I.lots, F = (I && I.folk) || {};
  if (L && I.map === MAP_V) Object.keys(L).forEach((id) => { if (HOUSES[id] && L[id]) lotPut(id, L[id][0], L[id][1], (F[id] || 0) >= 3); }); } catch (e) {}

/* the homes that stand or are placed, as plots [i, j] (one may be left out: the friend who is choosing) */
function lotTaken(except) {
  const F = folk(), L = lotsS(), out = [];
  Object.keys(HOUSES).forEach((id) => { if (id === except) return; if ((F[id] || 0) >= 3 || L[id]) out.push([Math.round(HOUSES[id].x / GS), Math.round(HOUSES[id].z / GS)]); });
  return out;
}
function lotFree(i, j, taken) {
  if (taken.some(([a, b]) => Math.abs(a - i) + Math.abs(b - j) <= 1)) return false; /* a home, or its yard */
  const [x, z] = lotAt(i, j), A = areaAt(i * GS, j * GS);
  if (!A || A.id[0] !== 'h' || A.id === 'h0' || A.cave || !HAS[A.id] || FARM_AREAS.includes(A.id)) return false;
  for (const [dx, dz] of [[0, 0], [-1.7, -1.7], [1.7, -1.7], [-1.7, 1.7], [1.7, 1.7]]) if (walkSdf(i * GS + dx, j * GS + dz, 0) > -0.25) return false; /* all of it land */
  if (!areaClear(x, z) || !areaClear(x - 0.4, z + 1.2) || campNear(x, z, 2.6)) return false;
  if (lotStreets().some((r) => segD(x, z, r[0], r[1], r[2], r[3]) < 2.0 + r[4])) return false; /* a street runs over it */
  if (Object.keys(LOOP_SITES).some((k) => Math.hypot(LOOP_SITES[k].x - x, LOOP_SITES[k].z - z) < 3.4) || Object.keys(DOCKS).some((k) => Math.hypot(DOCKS[k].x - x, DOCKS[k].z - z) < 3.4)) return false;
  if (Math.hypot(ENTR.pit.x - x, (ENTR.pit.z0 + ENTR.pit.z1) / 2 - z) < 3.6) return false;
  const P = lotPath(x, z); if (!P || P[2] > 14) return false; /* the door must reach a street... */
  const [d, p] = P, n = Math.ceil(P[2] / 0.5);
  for (let k = 0; k <= n; k++) { const px = d[0] + (p[0] - d[0]) * k / n, pz = d[1] + (p[1] - d[1]) * k / n;
    if (walkSdf(px, pz, 0) > -0.2 || taken.some(([a, b]) => Math.abs(px - a * GS) < 2.0 && Math.abs(pz - b * GS) < 2.0)) return false; } /* ...over land, not through another home */
  return true;
}
function lotFreeAll(who) {
  const taken = lotTaken(who), out = [];
  AREAS.forEach((A) => { if (A.id[0] !== 'h' || A.cave || !HAS[A.id]) return; for (let i = A.i; i < A.i + 3; i++) for (let j = A.j; j < A.j + 3; j++) if (lotFree(i, j, taken)) out.push([i, j]); });
  return out;
}
/* trees and stones on a picked plot (and on its door path) make way */
function lotClear(x, z) {
  const P = lotPath(x, z);
  for (let k = nodes.length - 1; k >= 0; k--) { const n = nodes[k];
    if ((Math.abs(n.x - x) < 2.1 && Math.abs(n.z - z) < 2.1) || (P && segD(n.x, n.z, P[0][0], P[0][1], P[1][0], P[1][1]) < 1.0)) { burst(n.x, 0.6, n.z, 6); sc.remove(n.g); nodes.splice(k, 1); } }
}
/* what grows back stays off homes, yards' middles and door paths */
ISLE_KEEPS.push((a, x, z) => { if (a.id[0] !== 'h' || !state.isle || !state.isle.lots) return false; const L = state.isle.lots;
  return Object.keys(L).some((id) => { const H = HOUSES[id]; if (!H || Math.abs(x - H.x) > 3 || Math.abs(z - H.z) > 3) return !!(H && H.road && segD(x, z, H.road[0], H.road[1], H.road[2], H.road[3]) < 0.9); return true; }); });
function lotPick(id, i, j) {
  const [x, z] = lotAt(i, j); lotsS()[id] = [x, z]; lotPut(id, x, z, false); lotClear(x, z);
  const k = signs.findIndex((s) => s.key === 'f:' + id); if (k >= 0) { const s = signs[k]; [s.g, s.ring, s.ghost, s.pic].forEach((m) => m && sc.remove(m)); signs.splice(k, 1); }
  const P = LP.folk[id]; if (P && P.g.visible) { P.move = null; loopPlace(id); P.hop = 1; }
  Snd.play('pop', { gain: 0.45, f: 620 }); burst(x, 0.8, z, 12); isleSigns(); save(); LOTS.key = '';
}
/* the friend who is choosing: moved home (2), no house yet. If their old spot is now someone else's home or yard, the
   nearest free plot is picked for them, so the house sign never lands under another house. */
function lotWho() { const F = folk(); return Object.keys(LOOP_FOLK).find((id) => (F[id] || 0) === 2 && LP.folk[id] && !LP.folk[id].house) || null; }
function lotsDrop() { LOTS.rings.forEach(ringDrop); LOTS.rings = []; }
function lotsStep(dt) {
  if (!state.isle || inCave) return; LOTS.t -= dt; if (LOTS.t > 0) return; LOTS.t = 0.6;
  const who = lotWho(); if (!who) { if (LOTS.rings.length) lotsDrop(); LOTS.key = ''; return; }
  const taken = lotTaken(who), H = HOUSES[who], own = [Math.round(H.x / GS), Math.round(H.z / GS)];
  /* only a picked home pushes a friend off their old spot (the old lane's houses stand 3 m apart and always did) */
  if (Object.keys(lotsS()).some((o) => o !== who && HOUSES[o] && Math.abs(Math.round(HOUSES[o].x / GS) - own[0]) + Math.abs(Math.round(HOUSES[o].z / GS) - own[1]) <= 1)) { const free = lotFreeAll(who); if (free.length) { free.sort((p, q) => Math.hypot(p[0] - own[0], p[1] - own[1]) - Math.hypot(q[0] - own[0], q[1] - own[1])); lotPick(who, free[0][0], free[0][1]); return; } }
  const key = who + '|' + taken.join(';') + '|' + AREAS.filter((A) => A.id[0] === 'h' && HAS[A.id]).length + '|' + own; if (key === LOTS.key) return; LOTS.key = key;
  lotsDrop(); lotFreeAll(who).forEach(([i, j]) => { if (i === own[0] && j === own[1]) return; const [x, z] = lotAt(i, j);
    const r = ringMake({ x: x - 0.4, z: z + 1.6, icon: LOOP_FOLK[who].badge || 'hut', go: () => lotPick(who, i, j) }); sc.remove(r.sp); LOTS.rings.push(r); });
}
ISLE_STEPS.push(lotsStep);
/* once the house is built, its door path is laid and the ground painted again round it */
function lotsBuilt(id) {
  if (!lotsS()[id]) return; const R = lotRoad(id); if (!R) return;
  const x0 = Math.min(R[0], R[2]) - 2, x1 = Math.max(R[0], R[2]) + 2, z0 = Math.min(R[1], R[3]) - 2, z1 = Math.max(R[1], R[3]) + 2;
  jobAdd(lookRepaintJob([x0, z0, x1, z1]));
}
