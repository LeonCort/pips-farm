/* ---------- hand-placed things on the island: Leon's stamps (Leon, 2026-12-13: "rather than having AI build everything
   for me, a dev tool where I stamp out rocks and crystals, and rules style them") ----------
   Each island area may have a file src/isle/place/<area id>.js, made with the map editor (isle.html?edit=1, edit.js):
     PLACE.m1 = { mode: 'hand+fill', s: [ ['rock', -2.4, 3.1, 700812], ['tree', 4, 1.2, 700815, { s: 1.2, r: 0.5 }] ] };
   One line per stamp: kind, x and z FROM THE AREA'S MIDDLE (so a stamp moves with its island when areas move), a seed (the
   rules pick turn, size, shape and biome look from it, the same on every load) and optional pins: s = size factor, r = turn.
   mode: 'hand' = only the stamps grow in this area (no random fill, no basics top-up),
         'hand+fill' = the stamps first, then the biome's random fill and basics around them (keeping clear of the stamps).
   Areas with no file keep the random fill (isle.js areaFillJob). The start area (h0) uses its stamps instead of START_NODES.
   The map editor keeps unsent edits as a draft in localStorage 'pips-place-draft'; the draft is only read in the editor. */
const PLACE = {};
const PLACE_KINDS = ['tree', 'rock', 'boulder', 'bush', 'crystal']; /* what can be stamped (things Pip gathers) */
const PLACE_DRAFT = (() => { if (!ISLE_EDIT) return {}; try { return JSON.parse(localStorage.getItem('pips-place-draft') || '{}') || {}; } catch (e) { return {}; } })();
/* the area's stamps: the editor's draft first, then the file */
function placeOf(A) { const P = PLACE_DRAFT[A.id] || PLACE[A.id]; return P && P.s && (P.s.length || P.mode === 'hand') ? P : null; }
/* is (x, z) close to one of the area's stamps (the random fill keeps away from them) */
function placeNear(A, x, z, r) { const P = placeOf(A); if (!P) return false; r = r || 1.3; return P.s.some((q) => Math.hypot(A.cx + q[1] - x, A.cz + q[2] - z) < r); }
/* grow one stamp: the same node the random fill makes, with the stamp's pins on top */
function placeNode(A, q, fresh) {
  if (!PLACE_KINDS.includes(q[0])) return null;
  const n = makeNode(q[0], A.cx + q[1], A.cz + q[2], q[3]), o = q[4] || {};
  if (o.r != null) n.g.rotation.y = o.r;
  if (o.s) { n.main.scale.multiplyScalar(o.s); n.full *= o.s; }
  n.src = 'stamp'; n.stamp = q; n.area = A.id;
  if (fresh) { n.pop = 0.001; n.g.scale.setScalar(0.01); }
  return n;
}
/* grow every stamp of an area; returns the area's placing (or null when it has none) */
function placeFill(A, fresh) { const P = placeOf(A); if (!P) return null; P.s.forEach((q) => placeNode(A, q, fresh)); return P; }
