/* Wake-up island, first prototype of the new mode (Leon, 2026-12-14).
   Our own map, not Codex's northwest test map (that one is for engine work).
   Scale: 8x8 areas of 12 m = 96 m, four 48 m quarters (4x4 areas each). North is -z.
     SW Landing   tutorial, wrapped by the two river arms and the sea
     NW Orchard   rolling hills, the farmer's fallen house
     NE Falls     a high plateau, the river drops off it in a waterfall
     SE Harbour   low shore, old pier, the bell hill in its far corner
   The river comes off the falls, runs to the middle and splits: one arm west, one
   arm south. Progress is a crossing that joins whole regions (docs/ISLAND-TERRAIN.md),
   never a tile mask. The first crossing is bridge A, north from the Landing. */
function wakeMap() {
  const R = 44, STEP = 0.5, N = 224, X0 = -56;
  // The coast: a soft square with a wobble. Negative inside.
  function edge(x, z) {
    return Math.pow(Math.pow(Math.abs(x), 4) + Math.pow(Math.abs(z), 4), 0.25) - R
      + 1.4 * Math.sin(x * 0.19 + z * 0.07) + 1.1 * Math.sin(z * 0.23 - x * 0.11 + 1.7);
  }
  const mound = (x, z, cx, cz, r) => Math.exp(-((x - cx) * (x - cx) + (z - cz) * (z - cz)) / (r * r));
  // The river, as three smooth centre lines that share the fork in the middle.
  const curve = (pts) => new T.CatmullRomCurve3(pts.map(([x, z]) => new T.Vector3(x, 0, z))).getPoints(pts.length * 9);
  const FORK = [3, 1];
  const lines = [
    curve([[31, -35], [26, -28], [19, -20], [13, -13], [8, -6], FORK]),
    curve([FORK, [-6, 3.5], [-15, 1], [-24, 1.8], [-33, 4], [-42, 2.5], [-54, 3]]),
    curve([FORK, [5.5, 10], [2.5, 19], [5, 28], [3, 38], [4.5, 56]])
  ];
  const segs = [];
  for (const L of lines) for (let i = 1; i < L.length; i++) segs.push([L[i - 1].x, L[i - 1].z, L[i].x, L[i].z]);
  const half = (x, z) => 2.55 + 0.45 * Math.sin(x * 0.27 + z * 0.19) + 0.25 * Math.cos(z * 0.41);
  // Distance to the nearest centre line, and the point on it.
  function near(x, z) {
    let best = 1e9, cx = 0, cz = 0;
    for (const [ax, az, bx, bz] of segs) {
      if (Math.min(ax, bx) - best > x || Math.max(ax, bx) + best < x || Math.min(az, bz) - best > z || Math.max(az, bz) + best < z) continue;
      const dx = bx - ax, dz = bz - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1);
      const px = ax + dx * t, pz = az + dz * t, d = Math.hypot(x - px, z - pz);
      if (d < best) { best = d; cx = px; cz = pz; }
    }
    return { d: best, cx, cz };
  }
  // The falls plateau: a cliff band along x 10 / z -12, a ramp up from the Orchard at z -38.
  function plateau(x, z) {
    const d = Math.min(x - 10, -z - 12), cliff = 3 * smooth(0, 2.6, d);
    const lane = 1 - smooth(2.2, 3.6, Math.abs(z + 37.5));
    const ramp = 3 * smooth(-12, 1.5, x - 10) * lane * smooth(-2, 0, -z - 30);
    return Math.max(cliff, ramp);
  }
  // Land before the river cuts it. Gentle rolls on the Landing, hills in the Orchard,
  // the bell hill in the Harbour corner, sand down to the sea.
  function base(x, z) {
    let y = 0.95 + 0.32 * Math.sin(x * 0.21 + 1) * Math.cos(z * 0.17) + 0.22 * Math.sin(x * 0.43 + z * 0.31) + 0.12 * Math.cos(x * 0.9 - z * 0.7);
    y += 1.25 * mound(x, z, -25, -24, 9) + 0.9 * mound(x, z, -36, -8, 6) + 0.8 * mound(x, z, -10, -30, 7);
    y += 2.1 * mound(x, z, 31, 31, 7.5);
    y -= 0.35 * mound(x, z, -26, 24, 6); // the camp clearing sits in a soft dip
    y += plateau(x, z);
    const s = smooth(-6.5, 0.5, edge(x, z));
    return y * (1 - s) - 0.9 * s;
  }
  // Water steps at the cliff instead of sliding down it: that step is the waterfall.
  const still = (cx, cz) => { const h = plateau(cx, cz); return Math.max(-0.22, base(cx, cz) - h + (h > 1.5 ? 3 : 0) - 0.58); };
  const level = (x, z) => { const n = near(x, z); return still(n.cx, n.cz); };
  function height(x, z) {
    const y = base(x, z), n = near(x, z), w = half(n.cx, n.cz);
    if (n.d > w + 2.4) return y;
    const wl = still(n.cx, n.cz), bed = wl - 0.95;
    const t = smooth(w - 0.9, w + 2.2, n.d);
    return Math.min(y, bed + (Math.max(y, wl + 0.35) - bed) * t);
  }
  const field = terrainField(X0, X0, N, N, STEP, height);
  // Paths join landmarks; wider for the more important ones (Leon, 2026-12-14).
  const CAMP = [-26, 24], START = [-33.5, 34.5];
  const paths = [
    { w: 1.25, pts: [START, [-30, 29], CAMP, [-24.5, 17], [-22.5, 10]] },
    { w: 1.0, pts: [[-22, -4.5], [-22, -12], [-25, -19]] },
    { w: 0.8, pts: [[-22, -12], [-12, -22], [-2, -34], [8, -37.5], [18, -37.5]] }
  ];
  function path(x, z) {
    let d = 9;
    for (const p of paths) for (let i = 1; i < p.pts.length; i++) {
      const a = p.pts[i - 1], b = p.pts[i];
      d = Math.min(d, segD(x, z, a[0], a[1], b[0], b[1]) - p.w);
    }
    return d;
  }
  // Bridge A spans the west arm at x -22; find its banks from the water itself.
  const BX = -22;
  let z0 = 99, z1 = -99;
  for (let z = -9; z <= 11; z += 0.1) { const n = near(BX, z); if (n.d < half(n.cx, n.cz) + 1.2) { z0 = Math.min(z0, z); z1 = Math.max(z1, z); } }
  z0 -= 0.6; z1 += 0.6;
  const bridge = { x: BX, z0, z1, w: 1.05, y0: field.at(BX, z0), y1: field.at(BX, z1) };
  bridge.y = (z) => { const t = clamp((z - z0) / (z1 - z0), 0, 1); return bridge.y0 + (bridge.y1 - bridge.y0) * t + 0.55 * Math.sin(Math.PI * t) + 0.08; };
  bridge.on = (x, z) => Math.abs(x - BX) <= bridge.w && z >= z0 && z <= z1;
  // The foot of the falls: the first point on the upper river below the cliff.
  let foot = null;
  for (const pt of lines[0]) if (!foot && plateau(pt.x, pt.z) < 1.5) foot = [pt.x, pt.z];
  const quarter = (x, z) => (x < FORK[0] ? (z < 2 ? 'orchard' : 'landing') : (z < 2 ? 'falls' : 'harbour'));
  return { R, X0, N, STEP, edge, near, half, base, level, height, field, path, paths, plateau, bridge, foot, CAMP, START, FORK, quarter, lines };
}
