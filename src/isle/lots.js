/* ---------- the plot grid (Leon 2026-12-13 evening, step 2 of "your own village and a big farm") ----------
   Home land is cut into plots (LOT.cell, today the map's 4 m squares). A plot is free when it is home land Pip owns (not
   the camp square h0, not the farm quarter), all of it land, off the streets and clear of the things that stand on fixed
   spots. The plots round a home are its yard: no other home may go there. A plot is only free if a path from its door
   can reach a street without crossing another home; that path is laid (a street of its own) once the house is built.
   2026-12-14 (Leon): no more rings on every free plot. Whoever waits for a home stands in the waiting yard, and the
   overhead plan view there (plan.js) shows the grid, the free plots and a preview of the house.
   state.isle.lots[id] = [x, z]: where that friend's house stands; HOUSES[id] is moved there, so everything that reads
   HOUSES (the friend's walk, map pins, orders, signs) follows. Stations (forge, oven) are not on the grid yet. */
const LOTS = { rings: [], key: '', t: 0, who: null };
/* ---- the grid's numbers, in one place (Leon 2026-12-14: "easy to change the plot size for each house and even the size
   of the house: we just change the grid spacing, the number of cells and the target value for that house") ----
   cell: metres per grid cell. It is the map's own square (GS, 4 m), the one unit both grids share: an island area is
   3 x 3 cells (12 m), and on the 8 x 8 islands (biome-island thread) a 4 x 4 quarter is 12 x 12 cells.
   size: how many cells a home takes (w along x, d along z), its garden (garden: cells of it to the [left, top, right,
   bottom] of the house; top is north, -z, the top of the plan view; or yard: n cells all round), how its block lines up
   (snap: blocks start every `snap` cells from the areas' corners; 1 = anywhere) and the house body's half-size in metres
   (paths and other homes keep off it). A home and its garden are one block, its own: no two blocks overlap (Leon
   2026-12-14: "gardens overlap").
   Leon 2026-12-14 13:15: a friend's block is 2 x 2 cells (8 m) with the house in the top-right one, so the garden is the
   other three; two homes can stand close, always one cell (a garden, room for a path) between houses, and the village
   feels like a village. 12 m areas are 3 cells; an 8 x 8 island's 48 m quarter is 12 cells = 6 blocks across.
   A key for one id (home_x, pet_cat, deco) wins over its kind. Placing is in plan.js. */
const LOT = {
  cell: GS,
  path: 0.55, /* a door path's width (2026-12-14: was 0.36, too thin to see) */
  main: 0.85, /* a main road's width: from each big bridge and the docks into the streets (lotMain) */
  size: {
    friend: { w: 1, d: 1, garden: [1, 0, 0, 1], snap: 1, body: [1.4, 0.95] },
    pet: { w: 1, d: 1, yard: 0, snap: 1, body: [1.4, 0.95] },
    deco: { w: 1, d: 1, yard: 0, snap: 1, body: [1.4, 0.95] }
  }
};
const lotKind = (id) => (id === 'deco' || /^deco_/.test(id) ? 'deco' : id.slice(0, 4) === 'pet_' ? 'pet' : 'friend');
const lotSize = (id) => LOT.size[id] || LOT.size[lotKind(id)];
/* the cell a placed home starts at (its low corner), from where the house stands */
const lotCell = (x, z, S) => [Math.round((x - 0.4) / LOT.cell - (S.w - 1) / 2), Math.round((z + 0.3) / LOT.cell - (S.d - 1) / 2)];
/* a size's garden as cells [left, top, right, bottom] of the house */
const lotG = (S) => S.garden || [S.yard | 0, S.yard | 0, S.yard | 0, S.yard | 0];
/* a home's whole block, garden included, as cells [i0, j0, i1, j1] (inclusive); a and b are [i, j, w, d, garden] */
const lotBlock = (a) => { const g = a[4] || [0, 0, 0, 0]; return [a[0] - g[0], a[1] - g[1], a[0] + a[2] - 1 + g[2], a[1] + a[3] - 1 + g[3]]; };
/* two homes too close: their blocks (home + garden) overlap */
function lotClash(a, b) { const A = lotBlock(a), B = lotBlock(b); return A[0] <= B[2] && B[0] <= A[2] && A[1] <= B[3] && B[1] <= A[3]; }
/* blocks line up with the areas when S.snap > 1 (the camp square's first cell is the grid's origin) */
const lotSnapOk = (i, j, S) => { const n = S.snap | 0; if (n <= 1) return true; const o = Math.round((AREA_BY.h0.i * GS - GS / 2) / LOT.cell + 0.5), md = (v) => ((v % n) + n) % n; const g = lotG(S); return md(i - g[0] - o) === 0 && md(j - g[1] - Math.round((AREA_BY.h0.j * GS - GS / 2) / LOT.cell + 0.5)) === 0; };
const lotsS = () => state.isle.lots || (state.isle.lots = {});
const lotHome = (x, z) => { const A = areaAt(x, z); return !!A && A.id[0] === 'h' && !A.cave; };
/* the home streets a path may join: hand-laid streets and the paths of earlier homes (not the islands' trails, not the stairs) */
const lotStreets = () => ISLAND.roads.filter((r) => (r[5] === 1 || r[5] === 2) && !r[6] && r[4] < 1 && lotHome(r[0], r[1]) && lotHome(r[2], r[3]));
/* a house on a plot sits a little back from the plot's middle, so its sign and door step stay on the plot */
const lotAt = (i, j, S) => { S = S || LOT.size.friend; return [(i + (S.w - 1) / 2) * LOT.cell + 0.4, (j + (S.d - 1) / 2) * LOT.cell - 0.3]; };
function lotPut(id, x, z, pts) {
  const H = HOUSES[id] || (id.slice(0, 4) === 'pet_' ? (HOUSES[id] = { x, z }) : null); if (!H) return; /* a pet's home exists once it has a plot (pethomes.js) */ H.x = x; H.z = z; const A = areaAt(x, z); if (A) H.area = A.id;
  if (id === 'mason') SPOT_AT.tool3 = [x + 1.35, z + 1.3]; if (id === 'diver') SPOT_AT.tool4 = [x + 1.5, z];
  if (typeof homeSpotMove === 'function') homeSpotMove(id); if (SPOT_AT[id] && id.slice(0, 4) === 'pet_') SPOT_AT[id] = [x + 0.8, z + 1.4];
  if (pts) lotRoad(id, pts);
}
function lotRoad(id, pts) {
  const H = HOUSES[id]; if (H.roads) return H.roads; if (!pts) { const R = lotRoute(H.x, H.z, lotTaken(id), lotStreets(), 30, lotSize(id).body) || lotRoute(H.x, H.z, lotTaken(id), lotStreets(), 60, lotSize(id).body); if (!R) return null; pts = R.pts.map((p) => [+p[0].toFixed(2), +p[1].toFixed(2)]); if (lotsS()[id]) lotsS()[id][2] = pts; }
  const R = { pts }; H.roads = []; for (let k = 1; k < R.pts.length; k++) { const a = R.pts[k - 1], b = R.pts[k]; H.roads.push([a[0], a[1], b[0], b[1], LOT.path, 1]); }
  H.roads.forEach((r) => ISLAND.roads.push(r)); return H.roads;
}
/* ---------- paths that find their own way (step 3) ----------
   A door path is routed on a 0.5 m grid round homes (and their roofs' overhang), the camp's things and the water, to
   the nearest street. Running along an older path is cheap, so homes in a row share one lane. The route is then pulled
   tight (straight wherever it can be) and its corners rounded once, and laid as a chain of short streets. */
const LR = { key: '', g: null };
function lotGrid(taken, streets) {
  const key = taken.join(';') + '|' + streets.length + '|' + AREAS.filter((A) => A.id[0] === 'h' && HAS[A.id]).length + '|' + Object.keys(HOUSES).map((id) => HOUSES[id].x + ',' + HOUSES[id].z).join(';') + '|' + JSON.stringify((state.isle && state.isle.camp) || 0); if (LR.key === key) return LR.g;
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; AREAS.forEach((A) => { if (A.id[0] !== 'h' || A.cave) return; x0 = Math.min(x0, A.cx - 7); x1 = Math.max(x1, A.cx + 7); z0 = Math.min(z0, A.cz - 7); z1 = Math.max(z1, A.cz + 7); });
  const S = 0.5, nx = Math.ceil((x1 - x0) / S) + 1, nz = Math.ceil((z1 - z0) / S) + 1, block = new Uint8Array(nx * nz), cost = new Float32Array(nx * nz), goal = new Uint8Array(nx * nz);
  const homes = Object.keys(HOUSES).map((id) => [HOUSES[id], lotSize(id).body]), tb = taken.map((t) => { const [x, z] = lotAt(t[0], t[1], { w: t[2], d: t[3] }); return [x, z, t[5] || LOT.size.friend.body]; });
  for (let b = 0; b < nz; b++) for (let a = 0; a < nx; a++) { const x = x0 + a * S, z = z0 + b * S, k = b * nx + a;
    if (walkSdf(x, z, 0) > -0.3 || campNear(x, z, 0.9, true) || homes.some(([H, b]) => Math.abs(x - H.x) < b[0] && z - H.z > -b[1] - 0.15 && z - H.z < b[1] - 0.1)
      || tb.some(([hx, hz, b]) => Math.abs(x - hx) < b[0] && z - hz > -b[1] - 0.15 && z - hz < b[1] - 0.1)) { block[k] = 1; continue; }
    let on = 0, near = 0; for (const r of streets) { const d = segD(x, z, r[0], r[1], r[2], r[3]); if (d < Math.max(r[4] / 2, 0.3) + 0.06) on = 1; else if (d < 0.7) near = 1; }
    goal[k] = on; cost[k] = near ? 0.6 : 1; }
  const G = { x0, z0, S, nx, nz, block, cost, goal }; G.field = lotSearch(G, null, null); LR.key = key; LR.g = G; return G;
}
const lotLineOk = (G, a, b) => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.2);
  for (let k = 0; k <= n; k++) { const x = a[0] + (b[0] - a[0]) * k / n, z = a[1] + (b[1] - a[1]) * k / n, i = Math.round((x - G.x0) / G.S), j = Math.round((z - G.z0) / G.S);
    if (i < 0 || j < 0 || i >= G.nx || j >= G.nz || G.block[j * G.nx + i]) return false; } return true; };
/* a search over the grid. With no start: from every street cell outwards, once per grid, so each plot only looks up how
   far its door is from a street and walks down the field. With a start (and a house to keep off): door to street. */
function lotSearch(G, s0, own) {
  const N = G.nx * G.nz, dist = new Float64Array(N).fill(1e9), from = new Int32Array(N).fill(-1), hk = [], hv = [];
  const push = (v, k) => { hv.push(v); hk.push(k); let c = hv.length - 1; while (c > 0) { const p = (c - 1) >> 1; if (hv[p] <= hv[c]) break; [hv[p], hv[c]] = [hv[c], hv[p]]; [hk[p], hk[c]] = [hk[c], hk[p]]; c = p; } };
  const pop = () => { const v = hv[0], k = hk[0], lv = hv.pop(), lk = hk.pop(); if (hv.length) { hv[0] = lv; hk[0] = lk; let c = 0; for (;;) { const l = c * 2 + 1, r = l + 1; let m = c;
      if (l < hv.length && hv[l] < hv[m]) m = l; if (r < hv.length && hv[r] < hv[m]) m = r; if (m === c) break; [hv[m], hv[c]] = [hv[c], hv[m]]; [hk[m], hk[c]] = [hk[c], hk[m]]; c = m; } } return [v, k]; };
  const bad = (q) => G.block[q] || (own && own(q));
  if (s0 == null) { for (let k = 0; k < N; k++) if (G.goal[k] && !G.block[k]) { dist[k] = 0; push(0, k); } } else { dist[s0] = 0; push(0, s0); }
  let end = -1;
  while (hv.length) { const [g, k] = pop(); if (g > dist[k]) continue; if (s0 != null && G.goal[k]) { end = k; break; } if (g > 80) break;
    const a = k % G.nx, b = (k / G.nx) | 0;
    for (let db = -1; db <= 1; db++) for (let da = -1; da <= 1; da++) { if (!da && !db) continue; const A = a + da, B = b + db; if (A < 0 || B < 0 || A >= G.nx || B >= G.nz) continue;
      const q = B * G.nx + A; if (bad(q) || (da && db && (bad(b * G.nx + A) || bad(B * G.nx + a)))) continue;
      const ng = g + (da && db ? 1.414 : 1) * G.cost[s0 == null ? k : q]; if (ng < dist[q]) { dist[q] = ng; from[q] = k; push(ng, q); } } }
  return { dist, from, end };
}
function lotRoute(hx, hz, taken, streets, maxLen, body) {
  const G = lotGrid(taken, streets), d = [hx - 0.4, hz + (body || LOT.size.friend.body)[1] + 0.3], si = Math.round((d[0] - G.x0) / G.S); let sj = Math.round((d[1] - G.z0) / G.S);
  if (si < 0 || sj < 0 || si >= G.nx || sj >= G.nz) return null; if (G.block[sj * G.nx + si] && sj + 1 < G.nz) sj++; const s0 = sj * G.nx + si; if (G.block[s0]) return null;
  const lim = (maxLen || 18) / G.S, F = G.field; if (F.dist[s0] > lim) return null;
  const b = body || LOT.size.friend.body, mine = (k) => { const x = G.x0 + (k % G.nx) * G.S, z = G.z0 + ((k / G.nx) | 0) * G.S; return Math.abs(x - hx) < b[0] && z - hz > -b[1] - 0.15 && z - hz < b[1] - 0.1; };
  let P = []; for (let k = s0; k >= 0; k = F.from[k]) { if (mine(k)) { P = null; break; } P.push(k); if (G.goal[k]) break; }
  if (!P) { const L = lotSearch(G, s0, mine); if (L.end < 0 || L.dist[L.end] > lim) return null; P = []; for (let k = L.end; k >= 0; k = L.from[k]) P.push(k); P.reverse(); }
  P = P.map((k) => [G.x0 + (k % G.nx) * G.S, G.z0 + ((k / G.nx) | 0) * G.S]); P[0] = d;
  return lotPull(G, P);
}
/* a grid path pulled tight (straight wherever it can be) and its corners rounded once */
function lotPull(G, P) {
  const T2 = [P[0]]; let i = 0; while (i < P.length - 1) { let j = P.length - 1; while (j > i + 1 && !lotLineOk(G, P[i], P[j])) j--; T2.push(P[j]); i = j; }
  let pts = T2; if (pts.length > 2) { const C = [pts[0]]; for (let k = 0; k < pts.length - 1; k++) { const a = pts[k], b = pts[k + 1];
      if (k > 0) C.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25]); if (k < pts.length - 2) C.push([a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]); }
    C.push(pts[pts.length - 1]); if (C.every((p, k) => !k || lotLineOk(G, C[k - 1], p))) pts = C; }
  let len = 0; for (let k = 1; k < pts.length; k++) len += Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]);
  return { pts, len };
}
/* a save's picks are read before the ground is first painted, so the paths of built homes are in the first paint */
try { const s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'), I = s && s.isle, L = I && I.lots, F = (I && I.folk) || {};
  if (L && I.map === MAP_V) Object.keys(L).forEach((id) => { if ((HOUSES[id] || id.slice(0, 4) === 'pet_') && L[id]) lotPut(id, L[id][0], L[id][1], ((F[id] || 0) >= 3 || ((I.bld || {})[id] || 0) >= 1) && L[id][2]); }); } catch (e) {}

/* the homes that stand or are placed, as cells [i, j, w, d, yard, body] (one may be left out: the one who is choosing) */
function lotTaken(except) {
  const F = folk(), L = lotsS(), out = [];
  Object.keys(HOUSES).forEach((id) => { if (id === except) return; if ((F[id] || 0) >= 3 || L[id]) { const S = lotSize(id), c = lotCell(HOUSES[id].x, HOUSES[id].z, S); out.push([c[0], c[1], S.w, S.d, lotG(S), S.body]); } });
  const D = LOT.size.deco; (state.isle.deco || []).forEach(([k, i, j]) => out.push([i, j, D.w, D.d, lotG(D), D.body])); /* decor (deco.js) */
  return out;
}
/* can a home of size S start at cell i, j? (S: lotSize of who is choosing) */
function lotFree(i, j, taken, S) {
  S = S || LOT.size.friend; const C = LOT.cell, me = [i, j, S.w, S.d, lotG(S)];
  if (!lotSnapOk(i, j, S)) return false;
  if (taken.some((t) => lotClash(me, t))) return false; /* another home's block (home + garden) */
  const homeLand = (cx, cz) => { const A = areaAt(cx, cz); return !!A && A.id[0] === 'h' && A.id !== 'h0' && !A.cave && HAS[A.id] && !FARM_AREAS.includes(A.id); };
  for (let a = 0; a < S.w; a++) for (let b = 0; b < S.d; b++) { const cx = (i + a) * C, cz = (j + b) * C; if (!homeLand(cx, cz)) return false;
    const e = C / 2 - 0.3; for (const [dx, dz] of [[0, 0], [-e, -e], [e, -e], [-e, e], [e, e]]) if (walkSdf(cx + dx, cz + dz, 0) > -0.25) return false; } /* all of it land */
  const B = lotBlock(me); for (let a = B[0]; a <= B[2]; a++) for (let b = B[1]; b <= B[3]; b++) { const cx = a * C, cz = b * C; if (!homeLand(cx, cz) || walkSdf(cx, cz, 0) > -0.25) return false; } /* the garden too: Pip's own home land, not the camp square or the farm */
  const [x, z] = lotAt(i, j, S), r = Math.max(S.w, S.d) * C / 2, door = S.body[1] + 0.25;
  if (!areaClear(x, z) || !areaClear(x - 0.4, z + door) || campNear(x, z, r + 0.6)) return false;
  if (typeof planNear === 'function' && planNear(x, z, r + 1.5)) return false; /* the waiting yard (plan.js) */
  if (lotStreets().some((q) => segD(x, z, q[0], q[1], q[2], q[3]) < r + q[4])) return false; /* a street runs over it */
  if (Object.keys(LOOP_SITES).some((k) => Math.hypot(LOOP_SITES[k].x - x, LOOP_SITES[k].z - z) < r + 1.4) || Object.keys(DOCKS).some((k) => Math.hypot(DOCKS[k].x - x, DOCKS[k].z - z) < r + 1.4)) return false;
  if (Math.hypot(ENTR.pit.x - x, (ENTR.pit.z0 + ENTR.pit.z1) / 2 - z) < r + 1.6) return false;
  if (!lotRoute(x, z, taken, lotStreets(), 18, S.body)) return false; /* the door must find a way to a street, round other homes */
  return true;
}
/* every cell a home for who could start at: [i, j] */
function lotFreeAll(who) {
  const taken = lotTaken(who), S = lotSize(who), C = LOT.cell, out = [], seen = {};
  AREAS.forEach((A) => { if (A.id[0] !== 'h' || A.cave || !HAS[A.id]) return; const i0 = Math.floor((A.i * GS - GS / 2) / C + 0.5), j0 = Math.floor((A.j * GS - GS / 2) / C + 0.5), n = Math.round(3 * GS / C);
    for (let i = i0; i < i0 + n; i++) for (let j = j0; j < j0 + n; j++) { const k = i + ',' + j; if (seen[k]) continue; seen[k] = 1; if (lotFree(i, j, taken, S)) out.push([i, j]); } });
  return out;
}
/* trees and stones on a picked plot (and on its door path) make way */
function lotClear(x, z, id) {
  const S = lotSize(id), R = lotRoute(x, z, lotTaken(id), lotStreets(), 30, S.body), P = R ? R.pts : [], h = Math.max(S.w, S.d) * LOT.cell / 2 + 0.1;
  const onPath = (px, pz) => P.some((p, k) => k && segD(px, pz, P[k - 1][0], P[k - 1][1], p[0], p[1]) < 1.0);
  for (let k = nodes.length - 1; k >= 0; k--) { const n = nodes[k];
    if ((Math.abs(n.x - x) < h && Math.abs(n.z - z) < h) || onPath(n.x, n.z)) { burst(n.x, 0.6, n.z, 6); sc.remove(n.g); nodes.splice(k, 1); } }
}
/* what grows back stays off homes, yards' middles and door paths */
ISLE_KEEPS.push((a, x, z) => { if (a.id[0] !== 'h' || !state.isle || !state.isle.lots) return false; const L = state.isle.lots;
  return Object.keys(L).some((id) => { const H = HOUSES[id]; if (!H || Math.abs(x - H.x) > 3 || Math.abs(z - H.z) > 3) return !!(H && H.roads && H.roads.some((r) => segD(x, z, r[0], r[1], r[2], r[3]) < 0.9)); return true; }); });
function lotPick(id, i, j) {
  const [x, z] = lotAt(i, j, lotSize(id)); lotsS()[id] = [x, z]; lotPut(id, x, z, null); lotClear(x, z, id);
  const k = signs.findIndex((s) => s.key === 'f:' + id); if (k >= 0) { const s = signs[k]; [s.g, s.ring, s.ghost, s.pic].forEach((m) => m && sc.remove(m)); signs.splice(k, 1); }
  const P = LP.folk[id]; if (P && P.g.visible) { P.move = { t: 1.0 }; P.hop = 1; } /* off from the waiting yard to the new plot on foot (loop.js) */
  Snd.play('pop', { gain: 0.45, f: 620 }); burst(x, 0.8, z, 12); isleSigns(); save(); LOTS.key = '';
}
/* the first one waiting for a home (plan.js has the whole list: friends first, then pets, then a piece of decor) */
function lotWho() { const W = typeof planWho === 'function' ? planWho() : []; return W[0] || null; }
/* once the house is built, its door path is laid and the ground painted again round it */
function lotsBuilt(id) {
  if (!lotsS()[id]) return; const R = lotRoad(id); if (!R || !R.length) return;
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; R.forEach((r) => { x0 = Math.min(x0, r[0], r[2]); x1 = Math.max(x1, r[0], r[2]); z0 = Math.min(z0, r[1], r[3]); z1 = Math.max(z1, r[1], r[3]); });
  jobAdd(lookRepaintJob([x0 - 2, z0 - 2, x1 + 2, z1 + 2]));
}

/* ---------- main roads (Leon 2026-12-14: "a main path for the major bridges, and have the home paths connect to those
   and expand upon them, so it makes a larger community") ----------
   Every bridge that starts on home land (and the farm boat's dock) gets a cobbled road from its foot to the nearest
   street, once that piece of home land is Pip's. It is routed like a door path (round homes, water and the camp), and
   home paths then join it, so the village grows along it. Saved as state.isle.mainRoads[key] = points. */
const MAINR = { t: 0, fail: {} };
function lotHeads() {
  const out = [], push = (key, a, o) => { const L = Math.hypot(a[0] - o[0], a[1] - o[1]) || 1, x = a[0] + (a[0] - o[0]) / L * 1.6, z = a[1] + (a[1] - o[1]) / L * 1.6, A = areaAt(x, z);
    if (A && A.id[0] === 'h' && !A.cave) out.push({ key, x, z, area: A.id }); };
  AREAS.concat(SHORTS).forEach((A) => { const B = A.bridge; if (!B) return; const e0 = [B.x0, B.z0], e1 = [B.x1, B.z1]; push('b:' + A.id, e0, e1); push('b2:' + A.id, e1, e0); });
  Object.keys(DOCKS).forEach((k) => { const D = DOCKS[k]; if (!D.out) return; push('d:' + k, [D.x, D.z], [D.x + D.out[0], D.z + D.out[1]]); });
  return out.filter((h) => !(h.key[0] === 'b' && h.key[1] === '2' && out.some((q) => q.key === 'b:' + h.key.slice(3))));
}
function lotPathFrom(px, pz, maxLen) {
  const G = lotGrid(lotTaken(), lotStreets()); let si = Math.round((px - G.x0) / G.S), sj = Math.round((pz - G.z0) / G.S); if (si < 0 || sj < 0 || si >= G.nx || sj >= G.nz) return null;
  let s0 = sj * G.nx + si; if (G.block[s0]) { let best = -1, bd = 1e9; for (let b = -4; b <= 4; b++) for (let a = -4; a <= 4; a++) { const A = si + a, B = sj + b; if (A < 0 || B < 0 || A >= G.nx || B >= G.nz) continue; const k = B * G.nx + A; if (!G.block[k] && a * a + b * b < bd) { bd = a * a + b * b; best = k; } } if (best < 0) return null; s0 = best; }
  const F = G.field; if (G.goal[s0] || F.dist[s0] > maxLen / G.S || F.dist[s0] < 3) return null; /* already on a street (or next to one) */
  let P = []; for (let k = s0; k >= 0; k = F.from[k]) { P.push(k); if (G.goal[k]) break; }
  P = P.map((k) => [G.x0 + (k % G.nx) * G.S, G.z0 + ((k / G.nx) | 0) * G.S]); return lotPull(G, P);
}
function lotMainLay(pts) { const R = []; for (let k = 1; k < pts.length; k++) { const a = pts[k - 1], b = pts[k]; R.push([a[0], a[1], b[0], b[1], LOT.main, 2]); } R.forEach((r) => ISLAND.roads.push(r)); return R; }
try { const s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'), I = s && s.isle; if (I && I.map === MAP_V && I.mainRoads) Object.keys(I.mainRoads).forEach((k) => lotMainLay(I.mainRoads[k])); } catch (e) {} /* before the first paint */
function lotMainStep(dt) {
  if (!state.isle || inCave || rising) return; MAINR.t -= dt; if (MAINR.t > 0) return; MAINR.t = 1.2;
  const M = state.isle.mainRoads || (state.isle.mainRoads = {}), ak = Object.keys(HAS).length;
  for (const h of lotHeads()) { if (M[h.key] || !HAS[h.area] || MAINR.fail[h.key] === ak) continue;
    const R = lotPathFrom(h.x, h.z, 45); if (!R) { MAINR.fail[h.key] = ak; continue; }
    const pts = R.pts.map((p) => [+p[0].toFixed(2), +p[1].toFixed(2)]); M[h.key] = pts; const L = lotMainLay(pts); save();
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; L.forEach((r) => { x0 = Math.min(x0, r[0], r[2]); x1 = Math.max(x1, r[0], r[2]); z0 = Math.min(z0, r[1], r[3]); z1 = Math.max(z1, r[1], r[3]); });
    for (let k = nodes.length - 1; k >= 0; k--) { const n = nodes[k]; if (L.some((r) => segD(n.x, n.z, r[0], r[1], r[2], r[3]) < 1.0)) { sc.remove(n.g); nodes.splice(k, 1); } } /* trees and stones make way */
    jobAdd(lookRepaintJob([x0 - 2, z0 - 2, x1 + 2, z1 + 2])); return; } /* one road a tick */
}
ISLE_STEPS.push(lotMainStep);
/* nothing grows back on a main road */
ISLE_KEEPS.push((a, x, z) => { const M = state.isle && state.isle.mainRoads; if (!M || a.id[0] !== 'h') return false; return Object.keys(M).some((k) => M[k].some((p, i) => i && segD(x, z, M[k][i - 1][0], M[k][i - 1][1], p[0], p[1]) < 1.0)); });
