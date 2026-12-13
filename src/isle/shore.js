/* ---------- Sun Lagoon's beach dressing (Leon 2026-12-13, the Sun Lagoon art pass) ----------
   The lagoon's islets shared the Coral Beach's dressing (coral.js coralDecor): bright cone starfish and flat shells
   sprinkled evenly over all the sand, and coral sticks on the dry shore. Here they get their own, in place of that
   (coralDecor still dresses the Coral Beach exactly as before, and still puts coral in the lagoon's shallow water):
   - small groups of ridged cockle shells and smooth, salt-worn pebbles, mostly in the compact band near the water;
   - a little dark wrack along the wet edge, where the waves leave it;
   - a few low coastal plants with folded leaves on the dry sand (round the palms' feet, as the woodland does);
   - two or three muted starfish per islet, in the wet band;
   - on the Rock Pools: damp slabs and low rock lips round the ponds and shores, instead of loose sticks.
   Colours stay muted, so the things Pip can take (shell drops, washed-up coconuts, chests, signs) keep the strong colour.
   Everything sits on the ground (hAt), half buried, turned to the slope, and is merged into the islet's one dressing mesh
   (isle.js areaFillJob), so it adds no draw calls. Spots near chests, bridges, signs and the camp stay clear. */
function shoreOk(A, x, z, d) {
  if (d == null) d = drawSdf(x, z);
  if (d > -0.12) return false;
  for (const a of AREAS) { if (a.chest) { const c = chestAt(a); if (Math.hypot(x - c[0], z - c[1] - 0.4) < 1.4) return false; }
    if (a.bridge) { const b = a.bridge; if (segD(x, z, b.x0, b.z0, b.x1, b.z1) < 1.6) return false; } }
  for (const S of SHORTS) { const b = S.bridge; if (segD(x, z, b.x0, b.z0, b.x1, b.z1) < 1.6) return false; }
  if (signs.some((s) => Math.hypot(s.x - x, s.z - z) < 1.3)) return false;
  if (nodes.some((q) => Math.abs(q.x - x) < 0.5 && Math.abs(q.z - z) < 0.5)) return false;
  if (ISLE_KEEPS.some((f) => f(A, x, z)) || mesaKeep(A, x, z) || findKeep(A, x, z)) return false;
  return true;
}
/* the slope's tilt at a spot: lean a small thing so its foot follows the ground */
function shoreLay(q, x, z, r, sink) {
  const e = 0.12, gx = hAt(x + e, z) - hAt(x - e, z), gz = hAt(x, z + e) - hAt(x, z - e);
  q.rotateX(Math.atan2(gz, 2 * e) * 0.9); q.rotateZ(-Math.atan2(gx, 2 * e) * 0.9);
  q.translate(x, hAt(x, z) - r * (sink == null ? 0.35 : sink), z); return q;
}
/* a cockle: a low dome with ribs running out from the hinge */
function shoreCockle(r, seed) {
  const q = new T.SphereGeometry(r, 12, 5, 0, 6.283, 0, Math.PI / 2), p = q.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), th = Math.atan2(z, x), k = 1 + 0.08 * Math.max(0, Math.cos(th * 9)) * (1 - y / r);
    p.setXYZ(i, x * k, y * 0.55, z * k * (0.9 + 0.12 * Math.sign(z))); }
  q.rotateY(hash(seed, 3) * 6.283); return q;
}
/* a folded leaf, like the woodland's: four triangles down a ridge */
function shoreLeaf(L, x, y, z, len, w, a, tilt, col, seed) { /* y: the ground under it */
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute([0, 0, 0, -w, 0, len * 0.4, 0, w * 0.46, len * 0.55, 0, 0, 0, 0, w * 0.46, len * 0.55, w, 0, len * 0.4,
    0, w * 0.46, len * 0.55, -w, 0, len * 0.4, 0, 0, len, w, 0, len * 0.4, 0, w * 0.46, len * 0.55, 0, 0, len], 3));
  g.rotateX(-tilt); g.rotateY(a); g.translate(x, y, z);
  L.push(fac(g, (cx, cy) => new T.Color(col).multiplyScalar(0.72 + 2.2 * clamp(cy - y, 0, 0.15)), seed));
}
function shoreDecor(A, L, base) {
  const R = (k, n) => hash(k, n + base), pools = A.biome === 'pools', w = 11.6;
  const pick = (k, n, lo, hi) => { for (let t = 0; t < 6; t++) { const x = A.cx + (R(k * 7 + t, n) - 0.5) * w, z = A.cz + (R(k * 7 + t, n + 1) - 0.5) * w, d = drawSdf(x, z); if (d > lo && d < hi && shoreOk(A, x, z, d)) return [x, z, d]; } return null; };
  const SHELL = ['#f6ecdc', '#f0d6c4', '#f7e3cf', '#e6d5c0', '#f1e0da'], STONE = ['#b4b0a6', '#c6bfb1', '#9c9c9c', '#d0c8b9'];
  /* shell and pebble groups, in the compact band near the water and now and then further in */
  const nG = pools ? 10 : 34;
  for (let k = 0; k < nG; k++) { const p = pick(k, 501, k % 2 === 0 ? -4.5 : -1.9, k % 2 === 0 ? -1.2 : -0.25); if (!p) continue;
    const n = 3 + Math.floor(R(k, 503) * 4);
    for (let j = 0; j < n; j++) { const a = R(k, j + 504) * 6.283, rr = 0.06 + R(k, j + 505) * 0.3, x = p[0] + Math.cos(a) * rr, z = p[1] + Math.sin(a) * rr; if (drawSdf(x, z) > -0.15) continue;
      if ((j + k) % 3 === 0 && !pools) { const r = 0.045 + R(k, j + 506) * 0.03; L.push(fac(shoreLay(shoreCockle(r, base + k * 9 + j), x, z, r, 0.1), (cx, cy, cz, i) => tone(SHELL[(k + j) % 5], i, 0.25).multiplyScalar(0.86 + 0.14 * Math.min(1, (cy - hAt(x, z) + r * 0.2) / (r * 0.6))), 7000 + k * 7 + j)); }
      else { const r = 0.035 + R(k, j + 507) * 0.06, q = ico(r, 1, 7100 + k * 7 + j, r * 0.06); q.scale(1.25, 0.55, 1); q.rotateY(R(k, j + 508) * 6);
        L.push(fac(shoreLay(q, x, z, r, 0.3), (cx, cy, cz, i) => shadeY(STONE[(k + j) % 4], cy - hAt(x, z), -r * 0.4, r * 0.5, i, 0.25), 7100 + k * 7 + j)); } } }
  /* wrack along the wet edge: a few dark olive strands, curled */
  if (!pools) for (let k = 0; k < 6; k++) { const p = pick(k, 521, -0.55, -0.16); if (!p) continue;
    const a0 = R(k, 522) * 6.283, n = 5 + Math.floor(R(k, 523) * 4); let x = p[0], z = p[1], a = a0;
    for (let j = 0; j < n; j++) { const len = 0.07 + R(k, j + 524) * 0.05, nx = x + Math.cos(a) * len, nz = z + Math.sin(a) * len, ww = 0.012 + 0.008 * Math.sin(j * 1.3), q = new T.BufferGeometry();
      q.setAttribute('position', new T.Float32BufferAttribute([x - Math.sin(a) * ww, 0.006, z + Math.cos(a) * ww, nx - Math.sin(a) * ww, 0.006, nz + Math.cos(a) * ww, nx + Math.sin(a) * ww, 0.012, nz - Math.cos(a) * ww,
        x - Math.sin(a) * ww, 0.006, z + Math.cos(a) * ww, nx + Math.sin(a) * ww, 0.012, nz - Math.cos(a) * ww, x + Math.sin(a) * ww, 0.012, z - Math.cos(a) * ww], 3));
      q.translate(0, hAt(x, z), 0); L.push(fac(q, (cx, cy, cz, i) => tone(j % 3 ? '#4c4a2a' : '#5f5a30', i + k, 0.4), 7200 + k));
      x = nx; z = nz; a += (R(k, j + 530) - 0.5) * 1.3; } }
  /* coastal plants on the dry sand: low rosettes of folded leaves, near a palm's foot when there is one */
  if (!pools) { const palms = nodes.filter((n) => n.kind === 'tree' && areaAt(n.x, n.z) === A);
    for (let k = 0; k < 12; k++) { let p = null; const t = palms[k % Math.max(1, palms.length)];
      if (t && k < palms.length * 2) { const a = R(k, 541) * 6.283, r = 0.55 + R(k, 542) * 0.4, x = t.x + Math.cos(a) * r, z = t.z + Math.sin(a) * r, d = drawSdf(x, z); if (d < -1.0 && shoreOk(A, x, z, d)) p = [x, z]; }
      if (!p) p = pick(k, 543, -4.5, -1.4); if (!p) continue;
      const n = 5 + Math.floor(R(k, 544) * 3), s = 0.7 + R(k, 545) * 0.5, y = hAt(p[0], p[1]);
      for (let j = 0; j < n; j++) shoreLeaf(L, p[0], y, p[1], (0.26 + 0.1 * R(k, j + 546)) * s, 0.075 * s, j / n * 6.283 + R(k, 547), 0.35 + 0.25 * R(k, j + 548), j % 2 ? '#6d9a3f' : '#80a94a', 7300 + k);
      if (k % 3 === 0) for (let j = 0; j < 3; j++) shoreLeaf(L, p[0], y + 0.03, p[1], 0.16 * s, 0.05 * s, j * 2.1 + 0.5, 0.9, '#7fae4c', 7350 + k); } }
  /* a few muted starfish, in the wet band */
  if (!pools) for (let k = 0; k < 3; k++) { const p = pick(k, 561, -0.9, -0.2); if (!p) continue; const col = ['#c98a6c', '#b98374', '#cf9f78'][k], a0 = R(k, 562) * 6.283;
    for (let j = 0; j < 5; j++) { const q = new T.ConeGeometry(0.034, 0.13, 4); q.rotateX(Math.PI / 2); q.translate(0, 0, 0.062); q.rotateY(j / 5 * 6.283 + a0 + (R(k, j + 563) - 0.5) * 0.3); q.scale(1, 0.38, 1); q.translate(p[0], hAt(p[0], p[1]) + 0.012, p[1]); L.push(fac(q, (cx, cy, cz, i) => tone(col, i, 0.3), 7400 + k)); } }
  /* the Rock Pools: damp slabs and low rock lips at the edges of the ponds and the shore */
  if (pools) for (let k = 0; k < 26; k++) { const p = pick(k, 581, -0.7, -0.14); if (!p) continue;
    const r = 0.12 + R(k, 582) * 0.2, q = prChisel(r, 7500 + k, 1.3, 0.42, 1, 6, 1); q.rotateY(R(k, 583) * 6.283);
    L.push(prFacet(fac(shoreLay(q, p[0], p[1], r, 0.2), (cx, cy, cz, i) => { const c = tone(STONE[k % 4], i, 0.3), up = cy - hAt(p[0], p[1]); return c.multiplyScalar(0.62 + 0.4 * clamp(up / (r * 0.4), 0, 1)).lerp(new T.Color('#5d6f63'), 0.12); }, 7500 + k), null, 0, 7500 + k)); }
}
