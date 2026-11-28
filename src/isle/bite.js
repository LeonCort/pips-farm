/* ---- where Pip stands to chop or saw a tree, so the blade meets the trunk (Leon 2026-11-28: "hit target for the saw and
   trees is off": Pip stood inside the pine and the saw cut the air beside it).
   Every axe and saw is held in one hand, off to Pip's side, and reaches well ahead of Pip, so Pip cannot just walk up to the
   trunk and face its middle. BITE is where the blade meets the wood at the moment of the hit, in Pip's own frame:
   [to the side, ahead] in metres (measured from the swings in isle.js toolMove, tool scale and Pip's 0.8 body included).
   Pip stands that far from the trunk, turned a little so the blade, not Pip's nose, lines up with it, and on the side of
   the tree the camera sees, so a tree never hides Pip. ---- */
const BITE = { axe1: [-0.36, 0.97], axe2: [-0.36, 0.97], axe3: [-0.34, 0.82], axe4: [0, 1.13] };
const biteTree = (n) => n && n.kind === 'tree';
/* how thick the trunk is where the blade bites: pines are slim, the big oaks (tier 2+) stout */
function trunkR(n) { const pine = n.main.children.some((c) => c.userData && c.userData.pine); return (pine ? 0.07 : n.tier >= 2 ? 0.15 : 0.09) * n.full; }
function biteOf(n) { const b = BITE[toolAnimFor(n.kind)] || BITE.axe1, ahead = b[1] + trunkR(n); return { d: Math.hypot(b[0], ahead), off: Math.atan2(b[0], ahead) }; }
/* how far from a tree's middle Pip starts working it */
const biteReach = (n) => biteOf(n).d + 0.3;
/* which way Pip faces while working n: at the trunk, minus the turn that brings the blade onto it */
function workFace(n) { const f = Math.atan2(n.x - pip.position.x, n.z - pip.position.z); return biteTree(n) ? f - biteOf(n).off : f; }
/* the spot to work a tree from: the side Pip came from, swung round toward the camera if the tree stands between them */
function workSpot(n) {
  const B = biteOf(n), wrap = (v) => Math.atan2(Math.sin(v), Math.cos(v));
  /* beside the tree as the camera sees it, so the blade shows in profile: not behind it (the tree hides Pip) and not
     right in front (Pip's back hides the blade) */
  let a = Math.atan2(pip.position.x - n.x, pip.position.z - n.z); const ac = Math.atan2(cam.position.x - n.x, cam.position.z - n.z), d = wrap(a - ac), sd = d < 0 ? -1 : 1;
  a = ac + sd * Math.min(1.6, Math.max(1.1, Math.abs(d)));
  /* the spot must be ground Pip can stand on (a tree by the shore, a cliff, a house): try round the tree, nearest first */
  const v = new T.Vector3(), at = (a) => [n.x + Math.sin(a) * B.d, n.z + Math.cos(a) * B.d],
    ok = (a) => { const [x, z] = at(a); v.set(x, 0, z); wClamp(v); return Math.hypot(v.x - x, v.z - z) < 0.03 && !nodes.some((o) => o !== n && o.st === 'ready' && Math.hypot(o.x - x, o.z - z) < (NODE_R[o.kind] || 0.4) + 0.15); };
  for (let k = 0; k <= 12; k++) for (const s of k ? [1, -1] : [1]) { const b = a + s * k * 0.26; if (ok(b)) return at(b); }
  return at(a);
}
/* each frame of work on a tree: step to the spot, unless the child is steering Pip somewhere else */
function biteStep(w, dt) {
  const n = w.n; if (!biteTree(n)) return;
  if (!w.spot) w.spot = workSpot(n);
  if (Math.hypot(target.x - n.x, target.z - n.z) > biteReach(n) + 0.1) return; /* heading away: let Pip go */
  const [sx, sz] = w.spot, dx = sx - pip.position.x, dz = sz - pip.position.z, d = Math.hypot(dx, dz);
  target.set(sx, 0, sz);
  if (joy && d > 0.02) { const st = Math.min(d, dt * 2.5); pip.position.x += dx / d * st; pip.position.z += dz / d * st; } /* the stick resets the target each frame */
}
