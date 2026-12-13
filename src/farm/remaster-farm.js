/* ---------- the farm opts in to the remastered look (src/engine/remaster.js) ----------
   Leon, 2026-12-13: "extend the work that was done by Codex, but also for the Farm game". The island got a new ground,
   light and plants from Codex (PRs #86-#88); this gives the farm the same, fed from the farm's own lists.
   bondgard.html?render=classic keeps the earlier farm look for comparing (nothing saved changes). */
const FRM_CLASSIC = new URLSearchParams(location.search).get('render') === 'classic';
/* the trees that stand in the world now: every leafy crown in `leafs`, by its top group (bought trees only) */
function frmTrees() {
  const seen = new Set(), out = [], v = new T.Vector3();
  leafs.forEach((m) => {
    let o = m, shown = true; while (o.parent && o.parent !== sc) { if (!o.visible) shown = false; o = o.parent; }
    if (!shown || !o.visible || !o.parent || seen.has(o)) return; seen.add(o);
    o.getWorldPosition(v); if (frmOnGround(v.x, v.z) === false) return;
    out.push({ x: v.x, z: v.z, r: clamp(o.scale.x, 0.7, 1.4) * (m.userData.pine ? 0.8 : 1) });
  });
  return out;
}
function frmOnGround(x, z) { return Math.abs(x - GRX) < GRW / 2 - 1 && Math.abs(z - GRZ) < GRH / 2 - 1; }
if (!FRM_CLASSIC) rmInstall({
  yard: [0, 0, 4.6], /* the cobbled plaza round the fountain: warm light bounces off it */
  tint: 0.45, light: 0.85,
  crowns: frmTrees,
  outside: () => !inHouse && !inBarn && !inStore && !(typeof ED !== 'undefined' && ED.on),
});
