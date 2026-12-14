/* Wake-up island mode, first prototype (Leon, 2026-12-14). isle.html?wake=1, own save 'pip-wake-1'.
   Its own world on the new terrain pieces (terrainField, finishes, props), not the flat area grid, and it
   leaves the original game and Codex's terrain lab untouched.
   The Landing is the tutorial: pick up twigs and pebbles by walking over them, bump trees to shake twigs
   down, build a fire, a lean-to, a stick axe and a hammer stone, then chop logs and crack stone for the
   first bridge. The bridge joins the Landing to the rest of the island and the hand materials retire. */
const WAKE_KEY = 'pip-wake-1';
const WAKE_RES = ['twig', 'pebble', 'log', 'stone'];
const WAKE_SITES = [
  { id: 'fire', pic: 'fire', at: [-25.2, 24.8], cost: { twig: 4, pebble: 3 } },
  { id: 'leanto', pic: 'leanto', at: [-28.6, 21.9], cost: { twig: 6 } },
  { id: 'axe', pic: 'axe', at: [-23.4, 22.4], cost: { twig: 3, pebble: 2 } },
  { id: 'hammer', pic: 'hammer', at: [-27.6, 26.9], cost: { pebble: 3 } },
  { id: 'bridge', pic: 'bridge', at: null, cost: { log: 10, stone: 6 } }
];
if (!ISLE_ICON.twig) ISLE_ICON.twig = (x) => {
  x.lineWidth = 6; x.strokeStyle = '#3a2414'; x.beginPath(); x.moveTo(-18, 14); x.lineTo(16, -12); x.moveTo(0, 1); x.lineTo(4, -16); x.moveTo(-9, 7); x.lineTo(-17, -2); x.stroke();
  x.lineWidth = 3; x.strokeStyle = '#b07a46'; x.stroke(); x.beginPath(); x.moveTo(-18, 14); x.lineTo(16, -12); x.stroke();
  x.beginPath(); x.ellipse(6, -17, 5, 3, -0.6, 0, 7); x.fillStyle = '#7cc04f'; x.fill(); x.lineWidth = 2; x.strokeStyle = '#3a2414'; x.stroke();
};
if (!ISLE_ICON.pebble) ISLE_ICON.pebble = (x) => {
  const f = (c) => { x.fillStyle = c; x.fill(); x.stroke(); };
  x.beginPath(); x.ellipse(-6, 5, 13, 9, -0.2, 0, 7); f('#a9b0b3');
  x.beginPath(); x.ellipse(10, -6, 8, 6, 0.4, 0, 7); f('#cfd3cf');
  x.beginPath(); x.ellipse(-9, 2, 4, 2, -0.3, 0, 7); x.fillStyle = '#e8ece6'; x.fill();
};
if (!ISLE_ICON.hand) ISLE_ICON.hand = (x) => {
  const f = (c) => { x.fillStyle = c; x.fill(); x.stroke(); };
  x.beginPath(); x.moveTo(-14, 20); x.lineTo(-16, 0); x.quadraticCurveTo(-17, -8, -11, -8); x.lineTo(-10, -18); x.quadraticCurveTo(-9, -23, -5, -22); x.lineTo(-3, -12); x.lineTo(-2, -24); x.quadraticCurveTo(2, -28, 5, -23); x.lineTo(5, -12); x.lineTo(8, -21); x.quadraticCurveTo(12, -24, 13, -18); x.lineTo(12, -8); x.lineTo(19, -12); x.quadraticCurveTo(24, -11, 21, -5); x.lineTo(12, 8); x.lineTo(10, 20); x.closePath(); f('#ffd2a8');
};
if (!ISLE_ICON.shake) ISLE_ICON.shake = (x) => {
  const f = (c) => { x.fillStyle = c; x.fill(); x.stroke(); };
  x.beginPath(); x.rect(-3, 4, 6, 18); f('#9b6a3f');
  x.beginPath(); x.arc(0, -6, 15, 0, 7); f('#6fbf55');
  x.lineWidth = 3; x.beginPath(); x.moveTo(-24, -14); x.lineTo(-20, -4); x.moveTo(24, -14); x.lineTo(20, -4); x.moveTo(-25, 4); x.lineTo(-21, 12); x.moveTo(25, 4); x.lineTo(21, 12); x.stroke();
  x.save(); x.translate(10, 18); x.rotate(0.5); x.beginPath(); x.moveTo(-7, 0); x.lineTo(7, 0); x.lineWidth = 4; x.strokeStyle = '#b07a46'; x.stroke(); x.restore();
};
if (!ISLE_ICON.bridge) ISLE_ICON.bridge = (x) => {
  const f = (c) => { x.fillStyle = c; x.fill(); x.stroke(); };
  x.beginPath(); x.moveTo(-24, 20); x.quadraticCurveTo(-12, 12, -10, 20); x.moveTo(24, 20); x.quadraticCurveTo(12, 12, 10, 20); x.strokeStyle = '#3f8fb0'; x.lineWidth = 4; x.stroke();
  x.lineWidth = 3; x.strokeStyle = '#3a2414';
  x.beginPath(); x.moveTo(-24, 6); x.quadraticCurveTo(0, -12, 24, 6); x.lineTo(24, 12); x.quadraticCurveTo(0, -6, -24, 12); x.closePath(); f('#c98d52');
  [-18, -6, 6, 18].forEach((a) => { x.beginPath(); x.moveTo(a, -3 + Math.abs(a) * 0.5); x.lineTo(a, -16 + Math.abs(a) * 0.5); x.stroke(); });
  x.beginPath(); x.moveTo(-20, -11); x.quadraticCurveTo(0, -27, 20, -11); x.stroke();
};

function wakeMode() {
  const M = wakeMap(), f = M.field, at = f.at, params = new URLSearchParams(location.search);
  const lv = GFX_NAMES.indexOf(params.get('quality'));
  gfxLv = lv >= 0 ? lv : 2; gfxLow = gfxLv === 0; fpsCap = 60; p2LineMat.visible = !gfxLow;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, gfxLow ? 1 : 1.5));
  renderer.shadowMap.enabled = !gfxLow; resize();
  islandSharedFinishes();
  /* ---------- save ---------- */
  let S = null;
  try { S = JSON.parse(localStorage.getItem(WAKE_KEY)); } catch (e) {}
  if (params.has('fresh') || !S || S.v !== 1) S = { v: 1, inv: {}, seen: {}, paid: {}, built: {}, taken: {}, pos: null, t: 0 };
  const inv = S.inv, built = S.built, paid = S.paid, taken = S.taken;
  WAKE_RES.forEach((k) => { inv[k] = inv[k] || 0; });
  let dirty = 0;
  const save = () => { S.pos = [+p.x.toFixed(2), +p.z.toFixed(2)]; try { localStorage.setItem(WAKE_KEY, JSON.stringify(S)); } catch (e) {} dirty = 0; };
  /* ---------- scene ---------- */
  const scene = new T.Scene();
  scene.background = new T.Color('#bfe9ef'); scene.fog = new T.Fog('#d4efeb', 26, 62);
  const light = new T.DirectionalLight('#fff0d6', 1.22); light.castShadow = !gfxLow;
  light.shadow.mapSize.setScalar(gfxLv === 2 ? 2048 : 1024);
  Object.assign(light.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, near: 0.5, far: 70 });
  light.shadow.camera.updateProjectionMatrix(); light.shadow.normalBias = 0.025; light.shadow.bias = -0.00035;
  const fill = new T.HemisphereLight('#fffaff', '#c5b790', 0.87);
  scene.add(light, light.target, fill);
  // Ground: one height mesh, painted by finish (grass, soil, sand, stone) like the terrain lab.
  {
    const geo = new T.PlaneGeometry(1, 1, f.nx, f.nz), pos = geo.attributes.position, col = new T.BufferAttribute(new Float32Array(pos.count * 3), 3);
    const layer = new Uint8Array(pos.count), bins = [[], [], [], []], c = new T.Color();
    const dirt = new T.Color('#dfad68'), sand = new T.Color('#fae3aa'), green = new T.Color('#72b957'), lime = new T.Color('#bedc64'), moss = new T.Color('#4f9a4a'), wet = new T.Color('#52796b'), rock = new T.Color('#b08a68');
    for (let i = 0; i < pos.count; i++) {
      const x = f.x0 + (i % (f.nx + 1)) * f.step, z = f.z0 + Math.floor(i / (f.nx + 1)) * f.step, y = f.values[i];
      pos.setXYZ(i, x, y, z);
      const e = M.edge(x, z), n = hash(i, 57), q = M.quarter(x, z);
      const pathT = 1 - smooth(0.0, 0.55, M.path(x, z) + 0.25 * n), shore = smooth(-5.2, -3.2, e);
      c.copy(green).lerp(lime, 0.45 + 0.25 * Math.sin(x * 0.31 + z * 0.24) + 0.18 * Math.cos(z * 0.5 - x * 0.23));
      if (q === 'falls' && y > 2.4) c.lerp(moss, 0.35);
      c.lerp(dirt, pathT).lerp(sand, shore).multiplyScalar(0.91 + 0.12 * n);
      const r = M.near(x, z), wl = M.level(x, z), river = r.d < M.half(r.cx, r.cz) + 1.3;
      if (river) { c.lerp(sand, 0.7); if (y < wl + 0.05) c.copy(wet).multiplyScalar(0.66 + 0.48 * n); }
      const steep = !f.walkable(x, z, 0.9);
      if (steep && !river) c.copy(rock).multiplyScalar(0.86 + 0.13 * Math.sin(y * 5) + 0.12 * n);
      col.setXYZ(i, c.r, c.g, c.b);
      layer[i] = steep && !river ? 3 : river || shore > 0.5 ? 2 : pathT > 0.5 ? 1 : 0;
    }
    geo.setAttribute('color', col); geo.computeVertexNormals();
    const ix = geo.index.array;
    for (let i = 0; i < ix.length; i += 3) bins[layer[ix[i]]].push(ix[i], ix[i + 1], ix[i + 2]);
    let start = 0;
    bins.forEach((b, i) => { geo.addGroup(start, b.length, i); ix.set(b, start); start += b.length; });
    const ground = new T.Mesh(geo, ['grass', 'soil', 'sand', 'stone'].map((k) => k === 'grass' ? terrainMeadowFinish(false) : islandScatterFinish(k)));
    ground.receiveShadow = true; ground.name = 'WakeGround'; scene.add(ground);
    M.ground = ground;
  }
  const sea = new T.Mesh(new T.PlaneGeometry(320, 320, 160, 160).rotateX(-Math.PI / 2), islandTint('water', { color: '#45bfd1' }));
  sea.position.y = -0.3; scene.add(sea);
  // River water: one surface that follows the level along the centre line, so the falls chute tilts.
  {
    const n = 192, s = 0.5, o = -48, g = new T.PlaneGeometry(1, 1, n, n), pp = g.attributes.position, colors = [], ix = [];
    const deep = new T.Color('#115a78'), shallow = new T.Color('#8ddcd0'), cc = new T.Color();
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
      const x = o + i * s, z = o + j * s, k = j * (n + 1) + i, r = M.near(x, z), w = M.half(r.cx, r.cz);
      pp.setXYZ(k, x, M.level(x, z), z);
      cc.copy(deep).lerp(shallow, 0.1 + 0.4 * smooth(-1.6, 0.2, r.d - w)); colors.push(cc.r, cc.g, cc.b);
      if (i < n && j < n && r.d < w + 1.6 && M.edge(x + s / 2, z + s / 2) < -0.6) ix.push(k, k + n + 1, k + 1, k + n + 1, k + n + 2, k + 1);
    }
    g.setIndex(ix); g.setAttribute('color', new T.Float32BufferAttribute(colors, 3)); g.computeVertexNormals();
    const water = new T.Mesh(g, islandTint('water', { vertexColors: true, transparent: true, opacity: 0.74, side: T.DoubleSide }));
    water.renderOrder = 1; water.receiveShadow = !gfxLow; scene.add(water);
  }
  const parts = [];
  function piece(q, color, coat) { const i = parts.length; parts.push(fac(q, color, 75 + i)); islandTag(parts, i, coat); }
  const obstacles = [], trees = [];
  function place(g, x, z, r) { g.position.set(x, at(x, z), z); scene.add(g); if (r) obstacles.push([x, z, r]); return g; }
  const free = (x, z, gap) => obstacles.every(([a, b, r]) => Math.hypot(a - x, b - z) > r + gap);
  const dry = (x, z, m) => { const r = M.near(x, z); return r.d > M.half(r.cx, r.cz) + m; };
  const nearSite = (x, z, m) => WAKE_SITES.some((s) => s.at && Math.hypot(s.at[0] - x, s.at[1] - z) < m) || Math.hypot(x - M.CAMP[0], z - M.CAMP[1]) < m + 1.2;
  // Trees: thick groves on every quarter, the Landing ones can be shaken and later chopped.
  function addTree(kind, x, z, s, seed, live) {
    const g = propTree(kind, seed, 1); g.scale.setScalar(s); g.rotation.y = hash(seed, 9) * 6.28; place(g, x, z, 0.5 * s);
    const box = new T.Box3().setFromObject(g);
    const t = { g, x, z, s, top: box.max.y, radius: Math.min(1.5, (box.max.x - box.min.x) * 0.42), alpha: 1, parts: null, live, shake: 0, cool: 0, cut: 0, hp: 3, ob: obstacles[obstacles.length - 1] };
    trees.push(t); return t;
  }
  const groves = [[-38, 18, 9], [-14, 30, 8], [-30, 10, 7], [-8, 16, 7], [-18, 40, 6], [-40, 30, 5],
    [-34, -20, 9], [-12, -12, 8], [-36, -36, 7], [-20, -38, 6], [-6, -24, 6],
    [22, -28, 9], [34, -20, 8], [16, -40, 6], [38, -38, 5],
    [18, 16, 8], [36, 12, 7], [14, 34, 6], [26, 42, 5]];
  let seed = 600;
  for (let i = 0; i < 2600 && trees.length < (gfxLow ? 140 : 230); i++) {
    const g = groves[i % groves.length], a = hash(i, 31) * 6.28, d = g[2] * Math.sqrt(hash(i, 47));
    const x = g[0] + Math.cos(a) * d, z = g[1] + Math.sin(a) * d;
    if (M.edge(x, z) > -3.2 || !dry(x, z, 1.4) || M.path(x, z) < 0.9 || nearSite(x, z, 4.2) || !f.walkable(x, z, 0.8) || !free(x, z, 1.25)) continue;
    if (M.bridge.on(x, z) || Math.abs(x - M.bridge.x) < 3 && z > M.bridge.z0 - 4 && z < M.bridge.z1 + 4) continue;
    const q = M.quarter(x, z), y = at(x, z);
    const kind = M.edge(x, z) > -6.5 ? 'palm' : q === 'falls' || (q === 'orchard' && z < -30) || hash(i, 3) < 0.22 ? 'pine' : 'tree';
    addTree(kind, x, z, 0.85 + 0.5 * hash(i, 24), seed++, q === 'landing' && y > 0.2);
  }
  // Rocks: boulders that can be cracked on the Landing, loose stone everywhere else.
  const boulders = [];
  for (let i = 0; i < 900 && boulders.length < 26; i++) {
    const x = -44 + 46 * hash(i, 81), z = 4 + 42 * hash(i, 82);
    if (M.quarter(x, z) !== 'landing' || M.edge(x, z) > -3.5 || !dry(x, z, 1.6) || M.path(x, z) < 0.8 || nearSite(x, z, 3.4) || !free(x, z, 1.1)) continue;
    const r = 0.38 + 0.3 * hash(i, 83), g = new T.Group(), L = [];
    L.push(fac(stoneForm(r, 700 + i, false).scale(1.15, 0.78, 1), i % 2 ? '#978e7a' : '#ab9e86', 700 + i)); islandTag(L, 0, 'stone');
    islandMix(L, 'stone', g); place(g, x, z, r + 0.22);
    boulders.push({ g, x, z, r, hp: 3, cool: 0, cut: 0, ob: obstacles[obstacles.length - 1] });
  }
  for (let i = 0; i < 260; i++) {
    const x = -46 + 92 * hash(i, 42), z = -46 + 92 * hash(i, 19);
    if (M.edge(x, z) > -1 || !dry(x, z, 0.4) || M.path(x, z) < 0.4 || nearSite(x, z, 2.5) || M.quarter(x, z) === 'landing' && hash(i, 7) < 0.6) continue;
    const r = 0.12 + hash(i, 22) * 0.4;
    piece(stoneForm(r, 333 + i, true).scale(1, 0.8, 1).translate(x, at(x, z), z), '#978572', 'stone');
    if (r > 0.34) obstacles.push([x, z, r + 0.1]);
  }
  // Falls lip rocks and the cliff band, so the plateau reads as a wall from below.
  for (let i = 0; i < 70; i++) {
    const t = i / 70, x = t < 0.5 ? 10 + 1.3 + hash(i, 5) * 0.8 : 10 + (t - 0.5) * 2 * 36, z = t < 0.5 ? -12 - t * 2 * 34 : -12 - 1.3 - hash(i, 6) * 0.8;
    if (!dry(x, z, 0.6) || Math.abs(z + 37.5) < 3.4) continue;
    const r = 0.3 + 0.35 * hash(i, 8);
    piece(stoneForm(r, 900 + i, false).scale(1.1, 1.3, 1.1).translate(x, at(x, z) - 0.2, z), i % 3 ? '#ae8863' : '#d2ad81', 'stone');
  }
  // Landmarks across the water: they say "there is more" before the bridge exists.
  // Orchard: the farmer's fallen house.
  {
    const hx = -26, hz = -24, y = at(hx, hz);
    for (const [dx, dz, w, d, h] of [[-2.2, 0, 0.35, 4.2, 1.1], [2.2, 0.4, 0.35, 3.0, 0.7], [0, -2.1, 4.6, 0.35, 1.3], [-0.9, 2.1, 2.2, 0.35, 0.6]])
      piece(new T.BoxGeometry(w, h, d).translate(hx + dx, y + h / 2 - 0.05, hz + dz), '#c9b79a', 'stone');
    for (let k = 0; k < 3; k++) piece(new T.BoxGeometry(0.18, 0.18, 3.4).rotateX(0.35 + k * 0.1).rotateY(0.4 + k * 0.3).translate(hx + k * 0.6 - 0.4, y + 0.5, hz + 0.3), '#7a5230', 'wood');
    obstacles.push([hx, hz, 2.6]);
  }
  // Harbour: the bell tower on its hill, a broken pier.
  {
    const bx = 31, bz = 31, y = at(bx, bz);
    piece(new T.CylinderGeometry(1.0, 1.25, 3.2, 8).translate(bx, y + 1.6, bz), '#d8c7a8', 'stone');
    piece(new T.ConeGeometry(1.4, 1.3, 8).translate(bx, y + 3.85, bz), '#a65a3e', 'wood');
    piece(new T.SphereGeometry(0.34, 10, 8, 0, 6.3, 0, 1.6).rotateX(Math.PI).translate(bx, y + 2.9, bz + 1.02), '#e0b04a', 'metal');
    obstacles.push([bx, bz, 1.5]);
    for (let k = 0; k < 6; k++) { const x = 26 + k * 1.3, z = 40.5; piece(new T.CylinderGeometry(0.12, 0.14, 1.8, 7).translate(x, -0.2, z), '#6e4b2e', 'wood'); }
  }
  // Falls: a dark cave mouth beside the waterfall foot (the smith's forge, later).
  {
    const cx = 9.2, cz = -17.5, y = at(cx, cz);
    piece(new T.CylinderGeometry(1.25, 1.25, 0.6, 14, 1, false, 0, Math.PI).rotateX(Math.PI / 2).rotateY(Math.PI / 2).scale(1, 1.5, 1).translate(cx + 0.6, y + 0.2, cz), '#262230', 'stone');
  }
  // Foam at the foot of the falls.
  const foam = [];
  if (M.foot) for (let k = 0; k < 14; k++) {
    const a = k * 2.4, r = 0.4 + 1.6 * hash(k, 5), x = M.foot[0] + Math.cos(a) * r, z = M.foot[1] + Math.sin(a) * r;
    const m = new T.Mesh(new T.SphereGeometry(0.35 + 0.3 * hash(k, 6), 8, 5), new T.MeshBasicMaterial({ color: '#f4fdff', transparent: true, opacity: 0.55, depthWrite: false }));
    m.scale.y = 0.35; m.position.set(x, M.level(x, z) + 0.05, z); m.userData.k = k; scene.add(m); foam.push(m);
  }
  // Camp ring: stones round the fire spot and a stump to sit on.
  for (let k = 0; k < 9; k++) {
    const a = k / 9 * 6.28, x = M.CAMP[0] + Math.cos(a) * 3.4, z = M.CAMP[1] + Math.sin(a) * 3.4;
    if (k === 2 || k === 7) continue;
    piece(stoneForm(0.2 + 0.08 * hash(k, 3), 50 + k, true).scale(1, 0.7, 1).translate(x, at(x, z), z), '#b4a58c', 'stone');
  }
  islandMix(parts, 'stone', scene);
  // Grass blades and woodland plants.
  {
    const verts = [], colors = [], indices = [];
    const count = gfxLow ? 3000 : gfxLv === 2 ? 26000 : 14000;
    for (let i = 0; i < count; i++) {
      const land = i % 5 < 3, x = land ? -46 + 49 * hash(i, 11) : -48 + 96 * hash(i, 11), z = land ? 3 + 44 * hash(i, 13) : -48 + 96 * hash(i, 13);
      if (M.edge(x, z) > -4.5 || !dry(x, z, 0.4) || M.path(x, z) < 0.15 || !f.walkable(x, z, 0.85)) continue;
      if (Math.sin(x * 0.7 + z * 0.33) + 0.6 * Math.cos(z * 0.9 - x * 0.4) < -0.7) continue;
      const y = at(x, z), h = 0.09 + 0.19 * hash(i, 121), size = h * (0.84 + 0.32 * Math.sin(x * 1.6 + Math.sin(z * 1.2)) + 0.17 * Math.cos(z * 2.7));
      for (let k = 0; k < 3; k++) {
        const a = i + k * 2.1, dx = Math.sin(a) * 0.033, dz = Math.cos(a) * 0.033, u = x + dz, v = z - dx, t = size * (1 - k * 0.13), j = verts.length / 3;
        verts.push(u - dx, y - 0.025, v - dz, u + dx, y - 0.025, v + dz, u - dx * 0.65 + dz, y + t * 0.58, v - dz * 0.65 - dx, u + dx * 0.65 + dz, y + t * 0.58, v + dz * 0.65 - dx, u + dz * 3, y + t, v - dx * 3);
        indices.push(j, j + 1, j + 2, j + 2, j + 1, j + 3, j + 2, j + 3, j + 4);
        colors.push(0.15, 0.32, 0.045, 0.15, 0.32, 0.045, 0.31, 0.57, 0.11, 0.31, 0.57, 0.11, 0.67, 0.87, 0.31);
      }
    }
    const blades = new T.BufferGeometry(); blades.setIndex(indices);
    blades.setAttribute('position', new T.Float32BufferAttribute(verts, 3)); blades.setAttribute('color', new T.Float32BufferAttribute(colors, 3)); blades.computeVertexNormals();
    const grass = new T.Mesh(blades, terrainMeadowFinish(true)); grass.receiveShadow = true; scene.add(grass);
    if (!gfxLow) {
      const pose = new T.Object3D();
      for (const [name, finish, nM] of [['flower', 'petal', 420], ['fern', 'leaf', 260], ['clover', 'leaf', 260], ['moss', 'moss', 160]]) {
        const mesh = new T.InstancedMesh(woodlandPlant(name), islandScatterFinish(finish, T.DoubleSide), nM);
        mesh.count = 0; mesh.receiveShadow = true; mesh.frustumCulled = false;
        const sd = name.charCodeAt(1) + name.length;
        for (let i = 0; i < nM * 4 && mesh.count < nM; i++) {
          const land = i % 2, x = land ? -46 + 49 * hash(i, sd) : -48 + 96 * hash(i, sd), z = land ? 3 + 44 * hash(i, sd + 9) : -48 + 96 * hash(i, sd + 9);
          if (M.edge(x, z) > -4.5 || !dry(x, z, 0.6) || M.path(x, z) < 0.4 || !free(x, z, 0.1) || !f.walkable(x, z, 0.8)) continue;
          woodlandPlace(mesh, pose, x, at(x, z), z, hash(i, 54) * 6.28, 0.68 + 0.69 * hash(i, 89));
        }
        scene.add(mesh);
      }
    }
  }
  /* ---------- the twigs and pebbles on the ground ---------- */
  const loose = [];
  const twigGeo = (() => { const a = new T.CylinderGeometry(0.03, 0.04, 0.62, 5).rotateZ(Math.PI / 2), b = new T.CylinderGeometry(0.02, 0.025, 0.24, 4).rotateZ(0.9).translate(0.06, 0.06, 0); return [a, b]; })();
  function looseMesh(kind, sd) {
    const g = new T.Group(), L = [];
    if (kind === 'twig') { L.push(fac(twigGeo[0].clone(), '#9b6a3f', sd)); L.push(fac(twigGeo[1].clone(), '#8a5d36', sd + 1)); islandTag(L, 0, 'wood'); islandTag(L, 1, 'wood'); islandMix(L, 'bark', g); g.rotation.y = hash(sd, 4) * 6.28; g.position.y = 0.04; }
    else if (kind === 'pebble') { L.push(fac(stoneForm(0.11 + 0.04 * hash(sd, 2), sd, true).scale(1.2, 0.7, 1), '#b9bdb8', sd)); islandTag(L, 0, 'stone'); islandMix(L, 'stone', g); }
    else if (kind === 'log') { L.push(fac(new T.CylinderGeometry(0.13, 0.13, 0.7, 9).rotateZ(Math.PI / 2), '#a8743f', sd)); islandTag(L, 0, 'wood'); islandMix(L, 'bark', g); g.rotation.y = hash(sd, 4) * 6.28; g.position.y = 0.13; }
    else { L.push(fac(stoneForm(0.18, sd, false).scale(1, 0.8, 1), '#9fa3a0', sd)); islandTag(L, 0, 'stone'); islandMix(L, 'stone', g); g.position.y = 0.08; }
    const w = new T.Group(); w.add(g); return w;
  }
  function drop(kind, x, z, id, fromY) {
    const g = looseMesh(kind, 40 + loose.length * 7);
    g.position.set(x, at(x, z), z); scene.add(g);
    const it = { kind, g, x, z, id, t: 0, fly: -1, hop: fromY ? fromY - at(x, z) : 0 };
    loose.push(it); return it;
  }
  // The authored scatter: a first handful by the beach where Pip wakes, the rest along the Landing.
  if (!built.bridge) {
    const lay = [];
    for (const [x, z, k] of [[-32.2, 33.1, 'twig'], [-31, 31.6, 'pebble'], [-30.2, 30.6, 'twig'], [-29.1, 29.2, 'twig'], [-28.6, 28.1, 'pebble'], [-31.8, 30, 'pebble'], [-27.4, 29.6, 'twig']]) lay.push([x, z, k]);
    for (let i = 0; lay.length < 64 && i < 3000; i++) {
      const x = -44 + 46 * hash(i, 91), z = 5 + 41 * hash(i, 92);
      if (M.quarter(x, z) !== 'landing' || M.edge(x, z) > -3 || !dry(x, z, 1.2) || !free(x, z, 0.35) || !f.walkable(x, z, 0.9) || nearSite(x, z, 1.4)) continue;
      if (lay.some(([a, b]) => Math.hypot(a - x, b - z) < 2.2)) continue;
      lay.push([x, z, hash(i, 93) < 0.55 ? 'twig' : 'pebble']);
    }
    lay.forEach(([x, z, k], i) => { if (!taken['g' + i]) drop(k, x, z, 'g' + i); });
  }
  /* ---------- camp pieces and build sites ---------- */
  WAKE_SITES[4].at = [M.bridge.x + 1.9, M.bridge.z1 + 1.2];
  const made = {};
  function makeBuilt(id, anim) {
    const s = WAKE_SITES.find((q) => q.id === id), [x, z] = s.at, g = new T.Group();
    if (id === 'fire') { propFire(g); place(g, x, z, 0.55); }
    else if (id === 'leanto') { const t = new T.Group(); propTent(t, 1.05, 0.8, 1.6, false); g.add(t); place(g, x, z, 1.15); g.rotation.y = 0.7; }
    else if (id === 'axe' || id === 'hammer') {
      // A stump bench by the fire: the crude tool lies on it once made.
      const L = []; L.push(fac(new T.CylinderGeometry(0.32, 0.38, 0.42, 10).translate(0, 0.21, 0), '#8a5d36', 1)); islandTag(L, 0, 'wood');
      if (id === 'axe') { L.push(fac(new T.CylinderGeometry(0.025, 0.03, 0.55, 5).rotateZ(Math.PI / 2).translate(0, 0.45, 0), '#b07a46', 2)); L.push(fac(new T.BoxGeometry(0.14, 0.1, 0.05).translate(0.24, 0.47, 0), '#8e959a', 3)); islandTag(L, 1, 'wood'); islandTag(L, 2, 'stone'); }
      else { L.push(fac(stoneForm(0.14, 77, false).scale(1.2, 0.8, 1).translate(0, 0.5, 0), '#a2a7a5', 4)); islandTag(L, 1, 'stone'); }
      islandMix(L, 'bark', g); place(g, x, z, 0.45);
    } else if (id === 'bridge') { g.add(bridgeMesh()); scene.add(g); }
    made[id] = g;
    if (anim) { g.scale.setScalar(0.01); g.userData.grow = 0; }
    return g;
  }
  function bridgeMesh() {
    const B = M.bridge, L = [], g = new T.Group(), n = Math.ceil((B.z1 - B.z0) / 0.36);
    for (let i = 0; i < n; i++) {
      const z = B.z0 + (i + 0.5) * (B.z1 - B.z0) / n, y = B.y(z), y2 = B.y(z + 0.05), tilt = Math.atan2(y2 - y, 0.05);
      L.push(fac(new T.BoxGeometry(B.w * 2 + 0.25, 0.1, 0.32).rotateX(-tilt).translate(B.x, y - 0.05, z), i % 2 ? '#c99a62' : '#b8854f', i)); islandTag(L, L.length - 1, 'wood');
    }
    for (const side of [-1, 1]) {
      for (let i = 0; i <= 6; i++) { const z = B.z0 + (B.z1 - B.z0) * i / 6, y = B.y(z); L.push(fac(new T.CylinderGeometry(0.06, 0.07, 0.75, 6).translate(B.x + side * (B.w + 0.08), y + 0.3, z), '#7a5230', 20 + i)); islandTag(L, L.length - 1, 'wood'); }
      for (let i = 0; i < 12; i++) { const za = B.z0 + (B.z1 - B.z0) * i / 12, zb = B.z0 + (B.z1 - B.z0) * (i + 1) / 12, ya = B.y(za) + 0.66, yb = B.y(zb) + 0.66, len = Math.hypot(zb - za, yb - ya);
        L.push(fac(new T.CylinderGeometry(0.035, 0.035, len, 5).rotateX(Math.PI / 2 - Math.atan2(yb - ya, zb - za)).translate(B.x + side * (B.w + 0.08), (ya + yb) / 2, (za + zb) / 2), '#9b6a3f', 40 + i)); islandTag(L, L.length - 1, 'wood'); }
    }
    islandMix(L, 'bark', g); return g;
  }
  // Before the bridge: two red-topped posts on each bank say "a crossing goes here".
  const markers = new T.Group();
  {
    const B = M.bridge, L = [];
    for (const z of [B.z0 + 0.2, B.z1 - 0.2]) for (const side of [-1, 1]) {
      const x = B.x + side * (B.w + 0.08), y = at(x, z);
      L.push(fac(new T.CylinderGeometry(0.085, 0.12, 1.1, 8).translate(x, y + 0.5, z), '#885434', 1)); islandTag(L, L.length - 1, 'wood');
      L.push(fac(new T.CylinderGeometry(0.13, 0.13, 0.16, 8).translate(x, y + 1.1, z), '#dc432b', 2)); islandTag(L, L.length - 1, 'cloth');
    }
    islandMix(L, 'bark', markers); scene.add(markers);
  }
  WAKE_SITES.forEach((s) => { if (built[s.id]) makeBuilt(s.id, false); });
  markers.visible = !built.bridge;
  // Build bubbles: the picture and what is still needed, one row of icons and numbers.
  const bub = {};
  function bubbleTex(s) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 300; const x = c.getContext('2d');
    const need = WAKE_RES.filter((k) => s.cost[k]).map((k) => [k, s.cost[k] - (paid[s.id] && paid[s.id][k] || 0)]).filter(([, v]) => v > 0);
    const can = need.every(([k, v]) => inv[k] >= v);
    x.beginPath(); x.moveTo(104, 250); x.bezierCurveTo(-14, 222, 6, 10, 128, 10); x.bezierCurveTo(250, 10, 270, 222, 152, 250); x.bezierCurveTo(140, 254, 134, 286, 128, 286); x.bezierCurveTo(122, 286, 116, 254, 104, 250); x.closePath();
    const glass = x.createRadialGradient(128, 120, 0, 128, 120, 118);
    glass.addColorStop(0, can ? '#d7f5c4dd' : '#fff4dcdd'); glass.addColorStop(0.85, can ? '#b8eba0ee' : '#ffe1afee'); glass.addColorStop(1, '#fff6e3');
    x.fillStyle = glass; x.shadowColor = '#421c0b9c'; x.shadowBlur = 8; x.shadowOffsetY = 3; x.fill(); x.shadowColor = 'transparent';
    x.strokeStyle = '#fff2d6'; x.lineWidth = 5; x.stroke();
    if (s.pic === 'fire') { x.save(); x.translate(64, 22); spotFireIcon(x); x.restore(); } else isleIcon(x, s.pic, 128, 88, 2.1);
    const w = 70, y = 182, x0 = 128 - need.length * w / 2;
    need.forEach(([k, v], i) => {
      const cx = x0 + i * w + w / 2;
      x.beginPath(); x.roundRect(cx - 32, y - 26, 64, 52, 18); x.fillStyle = inv[k] >= v ? '#e6f7d6' : '#fff'; x.fill(); x.lineWidth = 3; x.strokeStyle = '#3a2414'; x.stroke();
      isleIcon(x, k, cx - 12, y, 0.62);
      x.font = 'bold 28px Fredoka, system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 5; x.strokeStyle = '#fff'; x.strokeText(v, cx + 14, y + 2); x.fillStyle = '#3a2414'; x.fillText(v, cx + 14, y + 2);
    });
    const tex = new T.CanvasTexture(c); tex.encoding = T.sRGBEncoding; return { tex, can, sig: need.map((q) => q.join(':')).join(',') + (can ? '!' : '') + need.map(([k]) => inv[k]).join(',') };
  }
  function nextSite() { return WAKE_SITES.find((s) => !built[s.id]); }
  function refreshBubble(s) {
    let b = bub[s.id];
    if (!b) {
      const sp = new T.Sprite(new T.SpriteMaterial({ transparent: true, depthWrite: false, depthTest: false, fog: false })); sp.renderOrder = 5; scene.add(sp);
      const ring = new T.Mesh(new T.TorusGeometry(1.25, 0.07, 6, 36).rotateX(Math.PI / 2), new T.MeshBasicMaterial({ color: '#fff3c4', transparent: true, opacity: 0.85 }));
      scene.add(ring); b = bub[s.id] = { sp, ring, sig: '' };
    }
    const t = bubbleTex(s);
    if (t.sig !== b.sig) { if (b.sp.material.map) b.sp.material.map.dispose(); b.sp.material.map = t.tex; b.sp.material.needsUpdate = true; b.sig = t.sig; b.can = t.can; } else t.tex.dispose();
    const [x, z] = s.at; b.sp.position.set(x, at(x, z) + 2.4, z); b.ring.position.set(x, at(x, z) + 0.06, z);
  }
  /* ---------- HUD ---------- */
  document.body.classList.add('wakeMode');
  const css = document.createElement('style');
  css.textContent = 'body.wakeMode > :not(#scene):not(#boot):not(.wk) {display:none!important}'
    + '.wk {position:fixed;z-index:20;pointer-events:none;font-family:Fredoka,system-ui,sans-serif}'
    + '#wakeHud {left:calc(12px + env(safe-area-inset-left));top:calc(12px + env(safe-area-inset-top));display:flex;flex-wrap:wrap;gap:8px;max-width:70vw}'
    + '#wakeHud .pill {display:flex;align-items:center;gap:4px;padding:4px 12px 4px 4px;border-radius:24px;background:#fffaf0e8;border:3px solid #fff3d6;box-shadow:0 3px 0 #0002;font-size:24px;font-weight:700;color:#3a2414;transition:transform .15s}'
    + '#wakeHud .pill.bump {transform:scale(1.18)} #wakeHud .pill.tool {padding:4px;background:#e6f7d6}'
    + '#wakeHud canvas {width:40px;height:40px}'
    + '#wakeArrow {left:0;top:0;width:58px;height:58px;margin:-29px 0 0 -29px;display:none}'
    + '#wakeTools {left:calc(14px + env(safe-area-inset-left));bottom:calc(14px + env(safe-area-inset-bottom));display:flex;gap:10px}'
    + '#wakeTools .tool, #wakeAct {pointer-events:auto;border-radius:50%;border:4px solid #fff3d6;background:#fffaf0;box-shadow:0 4px 0 #0003;padding:0;touch-action:none;cursor:pointer}'
    + '#wakeTools .tool {position:relative;width:64px;height:64px} #wakeTools .tool canvas {width:52px;height:52px;display:block;margin:auto}'
    + '#wakeTools .tool.on {background:#ffd66b;border-color:#fff;transform:translateY(-6px) scale(1.08)}'
    + '.wk .cap {position:absolute;right:-4px;bottom:-6px;font:700 13px Fredoka,system-ui,sans-serif;color:#5a3b22;background:#fff3d6;border-radius:8px;padding:1px 6px;box-shadow:0 2px 0 #0002}'
    + '#wakeAct {position:fixed;right:calc(16px + env(safe-area-inset-right));bottom:calc(16px + env(safe-area-inset-bottom));width:104px;height:104px;transition:transform .12s,opacity .2s}'
    + '#wakeAct canvas {width:84px;height:84px;display:block;margin:auto} #wakeAct:active {transform:scale(.92)}'
    + '#wakeAct.idle {opacity:.45} #wakeAct.swap {background:#ffe9b0} #wakeAct.build {background:#d7f5c4}'
    + '@media (hover:none) {.wk .cap {display:none}}'
    + '#wakeCard {left:50%;top:38%;transform:translate(-50%,-50%) scale(.6);opacity:0;transition:all .35s;background:#fffaf0f2;border:5px solid #fff3d6;border-radius:36px;padding:18px;box-shadow:0 6px 0 #0003}'
    + '#wakeCard.on {opacity:1;transform:translate(-50%,-50%) scale(1)} #wakeCard canvas {width:150px;height:150px;display:block}';
  document.head.appendChild(css);
  const hud = document.createElement('div'); hud.id = 'wakeHud'; hud.className = 'wk'; document.body.appendChild(hud);
  function iconCanvas(k, px) { const c = document.createElement('canvas'); c.width = c.height = px; const x = c.getContext('2d'); if (k === 'fire') { x.save(); x.scale(px / 128, px / 128); spotFireIcon(x); x.restore(); } else isleIcon(x, k, px / 2, px / 2, px / 56); return c; }
  const pills = {};
  function hudDraw() {
    const show = WAKE_RES.filter((k) => S.seen[k] && !((k === 'twig' || k === 'pebble') && built.bridge));
    const tools = [];
    const sig = show.map((k) => k + inv[k]).join() + '|' + tools.join();
    if (hud.dataset.sig === sig) return; hud.dataset.sig = sig;
    for (const k of show) {
      let p = pills[k];
      if (!p) { p = pills[k] = document.createElement('div'); p.className = 'pill'; p.appendChild(iconCanvas(k, 80)); p.appendChild(document.createElement('span')); }
      if (p.parentNode !== hud) hud.appendChild(p);
      const sp = p.lastChild; if (sp.textContent !== String(inv[k])) { sp.textContent = inv[k]; p.classList.add('bump'); setTimeout(() => p.classList.remove('bump'), 160); }
    }
    for (const k of Object.keys(pills)) if (!show.includes(k) && pills[k].parentNode) pills[k].remove();
    for (const k of tools) { const id = 'tool_' + k; if (!pills[id]) { const p = pills[id] = document.createElement('div'); p.className = 'pill tool'; p.appendChild(iconCanvas(k, 80)); } hud.appendChild(pills[id]); }
  }
  const arrow = document.createElement('div'); arrow.id = 'wakeArrow'; arrow.className = 'wk';
  arrow.innerHTML = '<svg viewBox="0 0 58 58" width="58" height="58"><circle cx="29" cy="29" r="26" fill="#fffaf0" stroke="#3a2414" stroke-width="3"/><path d="M17 29H39M30 19L40 29L30 39" fill="none" stroke="#e8743b" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  document.body.appendChild(arrow);
  const card = document.createElement('div'); card.id = 'wakeCard'; card.className = 'wk'; document.body.appendChild(card);
  let cardT = 0;
  function showCard(pic) { card.innerHTML = ''; card.appendChild(iconCanvas(pic, 300)); card.classList.add('on'); cardT = 2.2; }
  /* ---------- actors ---------- */
  const p = pip.position, q = dog.g.position;
  scene.add(pip, dog.g); pip.visible = dog.g.visible = true;
  const shadows = [pip, dog.g].map((o, i) => { const m = new T.Mesh(blobGeo, blobMat); m.scale.setScalar(i ? 0.73 : 0.97); scene.add(m); return m; });
  const st = S.pos || M.START.slice();
  while (!S.pos && at(st[0], st[1]) < 0.12 && st[0] < -10) { st[0] += 0.4; st[1] -= 0.4; }
  p.set(st[0], at(st[0], st[1]), st[1]); pip.rotation.y = 2.5;
  q.set(p.x + 0.8, at(p.x + 0.8, p.z - 0.6), p.z - 0.6);
  const goal = p.clone(), focus = p.clone();
  /* ---------- ground rules: sea, river, cliffs, the bridge ---------- */
  function wet(x, z) { const r = M.near(x, z); return r.d < M.half(r.cx, r.cz) + 1.6 && at(x, z) < M.level(x, z) - 0.08; }
  function support(from, x, z) {
    if (M.edge(x, z) > -0.8) return NaN;
    if (built.bridge && M.bridge.on(x, z)) { const was = M.bridge.on(from.x, from.z); if (was || Math.abs(from.x - M.bridge.x) <= M.bridge.w) return M.bridge.y(z); }
    if (built.bridge && M.bridge.on(from.x, from.z) && !M.bridge.on(x, z)) { if (Math.abs(x - M.bridge.x) > M.bridge.w) return NaN; }
    if (wet(x, z)) return NaN;
    const y = at(x, z);
    if (!f.walkable(x, z, 1.05) && y > from.y + 0.02) return NaN;
    return y;
  }
  /* ---------- input ---------- */
  const held = new Set(); let pointer = null;
  function onKey(e) {
    const k = e.key.toLowerCase();
    if (!['a', 'd', 'w', 's', 'arrowleft', 'arrowright', 'arrowup', 'arrowdown'].includes(k)) return;
    e.stopImmediatePropagation(); e.preventDefault();
    if (e.type === 'keydown') { held.add(k); goal.copy(p); } else held.delete(k);
  }
  window.addEventListener('keydown', onKey, true); window.addEventListener('keyup', onKey, true);
  window.addEventListener('blur', () => { pointer = null; held.clear(); goal.copy(p); });
  function touch(e) {
    e.stopImmediatePropagation();
    if (e.type === 'pointerdown' && !pointer) { pointer = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dz: 0 }; try { wrap.setPointerCapture(e.pointerId); } catch (er) {} goal.copy(p); }
    if (!pointer || e.pointerId !== pointer.id) return;
    if (e.type === 'pointermove') { pointer.dx = e.clientX - pointer.x; pointer.dz = e.clientY - pointer.y; }
    if (e.type === 'pointerup' || e.type === 'pointercancel' || e.type === 'lostpointercapture') {
      if (e.type === 'pointerup' && Math.hypot(pointer.dx, pointer.dz) < 9) {
        const r = canvas.getBoundingClientRect();
        ndc.set(2 * (e.clientX - r.left) / r.width - 1, 1 - 2 * (e.clientY - r.top) / r.height); ray.setFromCamera(ndc, cam);
        tapAt(ray);
      }
      pointer = null;
    }
  }
  for (const n of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'lostpointercapture']) wrap.addEventListener(n, touch, true);
  /* ---------- movement ---------- */
  let bumped = null;
  function move(dt) {
    bumped = null;
    const down = (a, b) => Number(held.has(a) || held.has(b));
    let dx = down('d', 'arrowright') - down('a', 'arrowleft'), dz = down('s', 'arrowdown') - down('w', 'arrowup');
    if (pointer && Math.hypot(pointer.dx, pointer.dz) > 8) { dx = pointer.dx; dz = pointer.dz; }
    if (dx || dz) goal.copy(p); else { dx = goal.x - p.x; dz = goal.z - p.z; }
    const l = Math.hypot(dx, dz); if (l < 0.02) return false;
    const dist = Math.min(dt * 3.4, l);
    let u = p.x + dx / l * dist, v = p.z + dz / l * dist;
    for (const o of obstacles) {
      const [ox, oz, r] = o, d = Math.hypot(u - ox, v - oz);
      if (d < r && d > 0) { u = ox + (u - ox) * r / d; v = oz + (v - oz) * r / d; bumped = o; }
    }
    let y = support(p, u, v);
    if (!Number.isFinite(y)) {
      y = support(p, u, p.z);
      if (Number.isFinite(y) && Math.abs(u - p.x) > 1e-4) v = p.z;
      else { u = p.x; y = support(p, u, v); }
      if (!Number.isFinite(y)) { goal.copy(p); return false; }
    }
    if (Math.hypot(u - p.x, v - p.z) < 1e-4) { if (!(pointer || held.size)) goal.copy(p); return false; }
    pip.rotation.y = Math.atan2(u - p.x, v - p.z);
    p.set(u, y, v);
    if (pointer || held.size) goal.copy(p);
    return true;
  }
  /* ---------- gathering ---------- */
  function gain(kind, n) { inv[kind] += n; S.seen[kind] = 1; dirty = 1; }
  /* ---------- tools and one action button (Leon, 2026-12-14 20:22) ----------
     Nothing is automatic any more. Hands pick up what lies on the ground and shake trees (or pry a
     pebble off a boulder); the stick axe chops, the hammer stone cracks. One press = one grab or one
     knock. Space and the round button are the same contextual action; at a build site holding it pays.
     A tree needs HITS knocks, so a later upgrade can mean fewer inputs rather than a faster swing. */
  const HITS = { tree: 3, rock: 3 };
  let tool = S.tool && (S.tool === 'hand' || built[S.tool]) ? S.tool : 'hand';
  let swingT = -1, swingAt = null, swingKind = '', actHeld = false, ctx = null;
  const owned = () => ['hand', 'axe', 'hammer'].filter((k) => k === 'hand' || built[k]);
  function setTool(k) { if (!owned().includes(k) || tool === k) return; tool = k; S.tool = k; dirty = 1; holdDraw(); }
  const nearTree = () => trees.find((r) => r.live && !r.cut && Math.hypot(r.x - p.x, r.z - p.z) < r.ob[2] + 0.9);
  const nearRock = () => boulders.find((r) => !r.cut && Math.hypot(r.x - p.x, r.z - p.z) < r.r + 1.0);
  function findFor(k) {
    if (k === 'hand') {
      let best = null, bd = 1.35;
      for (const it of loose) { if (it.fly >= 0 || it.t < 0.5 || it.hop > 0) continue; const d = Math.hypot(it.x - p.x, it.z - p.z); if (d < bd) { bd = d; best = it; } }
      if (best) return { act: 'grab', it: best };
      if (built.bridge) return null;
      const t = nearTree(); if (t) return { act: 'shake', it: t, wait: t.cool > 0 };
      const b = !built.hammer && nearRock(); if (b) return { act: 'pry', it: b, wait: b.cool > 0 };
      return null;
    }
    if (k === 'axe') { const t = nearTree(); return t ? { act: 'chop', it: t } : null; }
    const b = nearRock(); return b ? { act: 'crack', it: b } : null;
  }
  function context() {
    const s = nextSite();
    if (s && Math.hypot(p.x - s.at[0], p.z - s.at[1]) < 1.8 && WAKE_RES.some((r) => s.cost[r] && ((paid[s.id] || {})[r] || 0) < s.cost[r] && inv[r] > 0)) return { act: 'build', site: s };
    const c = findFor(tool); if (c && !c.wait) return c;
    for (const k of owned()) if (k !== tool) { const o = findFor(k); if (o && !o.wait) return { act: 'swap', want: k }; }
    return c;
  }
  function face(o) { pip.rotation.y = Math.atan2(o.x - p.x, o.z - p.z); }
  function act() {
    const c = ctx; if (!c || swingT >= 0) return;
    if (c.act === 'swap') { setTool(c.want); return; }
    if (c.act === 'build') return;
    if (c.wait) { c.it.shake = 0.25; return; }
    face(c.it); swingT = 0; swingAt = c; swingKind = c.act;
  }
  function hit(c) {
    const o = c.it;
    if (c.act === 'grab') { o.fly = 0; if (o.id) taken[o.id] = 1; return; }
    if (c.act === 'shake') { o.shake = 0.7; o.cool = 12; for (let k = 0; k < 2; k++) { const a = hash(o.x, k + S.t) * 6.28; drop('twig', o.x + Math.cos(a) * (o.ob[2] + 0.7), o.z + Math.sin(a) * (o.ob[2] + 0.7), null, at(o.x, o.z) + 2); } S.t++; return; }
    if (c.act === 'pry') { o.shake = 0.3; o.cool = 14; const a = Math.atan2(p.z - o.z, p.x - o.x) + 0.6; drop('pebble', o.x + Math.cos(a) * (o.r + 0.6), o.z + Math.sin(a) * (o.r + 0.6), null, at(o.x, o.z) + 0.6); return; }
    o.shake = 0.35; o.hits = (o.hits || 0) + 1;
    const isTree = c.act === 'chop';
    if (o.hits < (isTree ? HITS.tree : HITS.rock)) return;
    o.cut = 1; o.hits = 0; o.ob[2] = 0.001; o.fall = 0; o.regrow = isTree ? 75 : 90;
    // What the work gives goes straight into the bag: the knocking was the effort.
    for (let k = 0; k < 2; k++) { const it = drop(isTree ? 'log' : 'stone', o.x + (k - 0.5) * 0.6, o.z, null, 0); it.fly = 0; it.t = 1; }
  }
  const arm = limbs.find((l) => l.arm && l.s === 1) || limbs.find((l) => l.arm);
  const inHand = new T.Group(); if (arm) arm.g.add(inHand);
  inHand.position.set(0, -0.46, 0.06);
  function holdDraw() {
    while (inHand.children.length) inHand.remove(inHand.children[0]);
    const L = [];
    if (tool === 'axe') { L.push(fac(new T.CylinderGeometry(0.022, 0.026, 0.5, 5).rotateX(Math.PI / 2).translate(0, 0, 0.18), '#b07a46', 1)); L.push(fac(new T.BoxGeometry(0.05, 0.14, 0.1).translate(0, 0.06, 0.4), '#8e959a', 2)); islandTag(L, 0, 'wood'); islandTag(L, 1, 'stone'); }
    else if (tool === 'hammer') { L.push(fac(stoneForm(0.09, 77, false).scale(1.2, 0.9, 1).translate(0, 0, 0.06), '#a2a7a5', 3)); islandTag(L, 0, 'stone'); }
    if (L.length) islandMix(L, "bark", inHand);
    toolsDraw();
  }
  function tickWork(dt) {
    ctx = context();
    tickTap();
    if (actHeld && ctx && ctx.act === 'grab' && swingT < 0) act(); // holding keeps picking up, one thing at a time
    if (swingT >= 0) {
      const dur = swingKind === 'grab' ? 0.32 : 0.42, k = Math.min(1, swingT / dur);
      swingT += dt;
      if (arm) arm.g.rotation.x = swingKind === 'grab' ? -0.9 * Math.sin(k * Math.PI) : -2.4 * Math.sin(k * Math.PI);
      pb.rotation.x = swingKind === 'grab' ? 0.35 * Math.sin(k * Math.PI) : 0.12 * Math.sin(k * Math.PI);
      if (swingAt && swingT >= dur * 0.6) { hit(swingAt); swingAt = null; }
      if (swingT >= dur) { swingT = -1; pb.rotation.x = 0; }
    } else pb.rotation.x *= 0.8;
    actDraw();
  }
  function tickGather(dt) {
    for (let i = loose.length - 1; i >= 0; i--) {
      const it = loose[i];
      if (it.fly >= 0) {
        it.fly += dt / 0.28; const t = Math.min(1, it.fly);
        it.g.position.set(it.x + (p.x - it.x) * t, at(it.x, it.z) + (p.y + 0.9 - at(it.x, it.z)) * t + Math.sin(t * Math.PI) * 0.8, it.z + (p.z - it.z) * t);
        it.g.scale.setScalar(1 - 0.6 * t);
        if (t >= 1) { scene.remove(it.g); loose.splice(i, 1); gain(it.kind, 1); }
        continue;
      }
      if (it.hop > 0 || it.t < 0.5) { it.t += dt; const k = Math.min(1, it.t / 0.5); it.g.position.y = at(it.x, it.z) + (it.hop || 0) * (1 - k) + Math.sin(k * Math.PI) * 0.35; if (k >= 1) it.hop = 0; continue; }
      // The thing the hands would pick up next bobs a little.
      it.g.children[0].position.y = (ctx && ctx.it === it ? 0.07 + 0.06 * Math.abs(Math.sin(performance.now() / 200)) : 0) + (it.kind === 'log' ? 0.13 : it.kind === 'stone' ? 0.08 : it.kind === 'twig' ? 0.04 : 0);
    }
    for (const t of trees) {
      if (t.cool > 0) t.cool -= dt;
      if (t.shake > 0) { t.shake -= dt; t.g.rotation.z = Math.sin(t.shake * 40) * 0.05 * t.shake; if (t.shake <= 0) t.g.rotation.z = 0; }
      if (t.cut) {
        if (t.fall < 1) { t.fall = Math.min(1, t.fall + dt * 2.5); t.g.scale.setScalar(t.s * (1 - t.fall)); if (t.fall >= 1) t.g.visible = false; }
        else if ((t.regrow -= dt) <= 0 && Math.hypot(t.x - p.x, t.z - p.z) > 2.5) { t.cut = 0; t.g.visible = true; t.g.scale.setScalar(t.s); t.ob[2] = 0.5 * t.s; }
      }
    }
    for (const b of boulders) {
      if (b.cool > 0) b.cool -= dt;
      if (b.shake > 0) { b.shake -= dt; b.g.position.x = b.x + Math.sin(b.shake * 60) * 0.03; }
      if (b.cut) {
        if (b.fall < 1) { b.fall = Math.min(1, b.fall + dt * 3); b.g.scale.setScalar(1 - b.fall); if (b.fall >= 1) b.g.visible = false; }
        else if ((b.regrow -= dt) <= 0 && Math.hypot(b.x - p.x, b.z - p.z) > 2.5) { b.cut = 0; b.g.visible = true; b.g.scale.setScalar(1); b.ob[2] = b.r + 0.22; }
      }
    }
  }
  /* ---------- touch a thing to use it (Leon, 2026-12-14 20:35) ----------
     A tap on a tree, boulder, loose twig/pebble or the next build spot walks Pip next to it and does
     the action there, picking the tool that fits (axe for a tree once Pip has one, else hands). One tap
     = one action, like one press of the button. A tap on bare ground just walks. */
  let pending = null, tapPay = false;
  function tapPick(r) {
    const objs = [], who = new Map();
    const add = (g, v) => { objs.push(g); who.set(g, v); };
    for (const t of trees) if (t.live && !t.cut && t.g.visible) add(t.g, { kind: 'tree', o: t });
    for (const b of boulders) if (!b.cut) add(b.g, { kind: 'rock', o: b });
    for (const it of loose) if (it.fly < 0) add(it.g, { kind: 'loose', o: it });
    const s = nextSite(); if (s && bub[s.id]) { add(bub[s.id].ring, { kind: 'site', o: s }); add(bub[s.id].sp, { kind: 'site', o: s }); }
    const hits = r.intersectObjects(objs, true);
    for (const h of hits) { let g = h.object; while (g && !who.has(g)) g = g.parent; if (g) return who.get(g); }
    // Small things are hard to hit exactly: take the closest one near where the finger landed.
    const gh = r.intersectObject(M.ground)[0]; if (!gh) return null;
    const x = gh.point.x, z = gh.point.z; let best = null, bd = 0.9;
    for (const it of loose) if (it.fly < 0) { const d = Math.hypot(it.x - x, it.z - z); if (d < bd) { bd = d; best = { kind: 'loose', o: it }; } }
    if (!best && s && Math.hypot(s.at[0] - x, s.at[1] - z) < 1.6) best = { kind: 'site', o: s };
    return best || { kind: 'ground', x, z };
  }
  function reachOf(t) { return t.kind === 'tree' ? t.o.ob[2] + 0.55 : t.kind === 'rock' ? t.o.r + 0.6 : t.kind === 'site' ? 0.9 : 0.6; }
  function tapAt(r) {
    const t = tapPick(r); pending = null; tapPay = false;
    if (!t) return;
    if (t.kind === 'ground') { goal.set(t.x, 0, t.z); return; }
    const o = t.o, ox = t.kind === 'site' ? o.at[0] : o.x, oz = t.kind === 'site' ? o.at[1] : o.z, d = Math.hypot(p.x - ox, p.z - oz) || 1, rr = reachOf(t);
    pending = { t, ox, oz };
    if (d > rr) goal.set(ox + (p.x - ox) / d * rr, 0, oz + (p.z - oz) / d * rr); else goal.copy(p);
  }
  function tickTap() {
    if (!pending) return;
    if (held.size || (pointer && Math.hypot(pointer.dx, pointer.dz) > 8)) { pending = null; tapPay = false; return; }
    const { t, ox, oz } = pending, d = Math.hypot(p.x - ox, p.z - oz);
    if (d > reachOf(t) + 0.45) { if (Math.hypot(goal.x - p.x, goal.z - p.z) < 0.05) pending = null; return; }
    if (swingT >= 0) return;
    pending = null; goal.copy(p);
    const o = t.o;
    if (t.kind === 'site') { tapPay = true; return; }
    if (t.kind === 'loose') { if (o.fly >= 0) return; setTool('hand'); ctx = { act: 'grab', it: o }; }
    else if (t.kind === 'tree') { if (o.cut) return; if (built.axe) { setTool('axe'); ctx = { act: 'chop', it: o }; } else if (!built.bridge) { setTool('hand'); ctx = { act: 'shake', it: o, wait: o.cool > 0 }; } else return; }
    else if (t.kind === 'rock') { if (o.cut) return; if (built.hammer) { setTool('hammer'); ctx = { act: 'crack', it: o }; } else if (!built.bridge) { setTool('hand'); ctx = { act: 'pry', it: o, wait: o.cool > 0 }; } else return; }
    act();
  }
  /* the tool bar (bottom left) and the action button (bottom right, also Space) */
  const tbar = document.createElement('div'); tbar.id = 'wakeTools'; tbar.className = 'wk'; document.body.appendChild(tbar);
  const actB = document.createElement('button'); actB.id = 'wakeAct'; actB.className = 'wk'; actB.type = 'button'; actB.setAttribute('aria-label', 'Gör');
  const actC = document.createElement('canvas'); actC.width = actC.height = 160; actB.appendChild(actC);
  const keycap = document.createElement('span'); keycap.className = 'cap'; keycap.textContent = 'space'; actB.appendChild(keycap);
  document.body.appendChild(actB);
  function toolsDraw() {
    const sig = owned().join() + '|' + tool;
    if (tbar.dataset.sig === sig) return; tbar.dataset.sig = sig; tbar.innerHTML = '';
    owned().forEach((k, i) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'tool' + (k === tool ? ' on' : ''); b.setAttribute('aria-label', k);
      b.appendChild(iconCanvas(k, 96)); const n = document.createElement('span'); n.className = 'cap'; n.textContent = i + 1; b.appendChild(n);
      b.addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); setTool(k); });
      tbar.appendChild(b);
    });
  }
  let actSig = '';
  function actDraw() {
    const c = ctx, pic = !c ? '' : c.act === 'swap' ? c.want : c.act === 'build' ? c.site.pic : c.act === 'grab' || c.act === 'pry' ? 'hand' : c.act === 'shake' ? 'shake' : c.act === 'chop' ? 'axe' : 'hammer';
    const sig = pic + (c && c.wait ? 'w' : '') + (c && c.act === 'swap' ? 's' : '') + (c && c.act === 'build' ? 'b' : '');
    actB.classList.toggle('idle', !c || !!c.wait);
    actB.classList.toggle('swap', !!c && c.act === 'swap');
    actB.classList.toggle('build', !!c && c.act === 'build');
    if (sig === actSig) return; actSig = sig;
    const x = actC.getContext('2d'); x.clearRect(0, 0, 160, 160);
    if (!pic) return;
    if (pic === 'fire') { x.save(); x.translate(16, 12); spotFireIcon(x); x.restore(); } else isleIcon(x, pic, 80, 80, 2.4);
    if (c.act === 'build') { x.save(); x.translate(124, 124); x.scale(0.9, 0.9); isleIcon(x, 'hammer', 0, 0, 0.9); x.restore(); }
  }
  const down = (e) => { e.stopPropagation(); e.preventDefault(); actHeld = true; act(); };
  const up = (e) => { e.stopPropagation(); actHeld = false; };
  actB.addEventListener('pointerdown', down); actB.addEventListener('pointerup', up); actB.addEventListener('pointerleave', up); actB.addEventListener('pointercancel', up);
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space') { e.preventDefault(); e.stopImmediatePropagation(); actHeld = true; if (!e.repeat) act(); return; }
    const n = { Digit1: 0, Digit2: 1, Digit3: 2 }[e.code];
    if (n !== undefined && owned()[n]) { setTool(owned()[n]); e.stopImmediatePropagation(); }
    if (e.code === 'KeyQ' || e.code === 'Tab') { e.preventDefault(); const o = owned(); setTool(o[(o.indexOf(tool) + 1) % o.length]); e.stopImmediatePropagation(); }
  }, true);
  window.addEventListener('keyup', (e) => { if (e.code === 'Space') { actHeld = false; e.stopImmediatePropagation(); } }, true);
  window.addEventListener('blur', () => { actHeld = false; });
  holdDraw();
  /* ---------- building ---------- */
  let payT = 0;
  const flying = [];
  function tickBuild(dt) {
    const s = nextSite();
    for (const t of WAKE_SITES) {
      const b = bub[t.id], show = t === s;
      if (show && !b) refreshBubble(t);
      if (bub[t.id]) { bub[t.id].sp.visible = bub[t.id].ring.visible = show; }
    }
    for (const id in made) { const g = made[id]; if (g.userData.grow !== undefined) { g.userData.grow = Math.min(1, g.userData.grow + dt * 1.6); const k = g.userData.grow; g.scale.setScalar(Math.max(0.01, k < 1 ? 1 + 0.18 * Math.sin(k * Math.PI) * (1 - k) + (k - 1) * 0 : 1) * (id === 'bridge' ? 1 : smooth(0, 0.7, k) || 0.01)); if (k >= 1) delete g.userData.grow; } }
    for (let i = flying.length - 1; i >= 0; i--) {
      const fl = flying[i]; fl.t += dt / 0.3; const t = Math.min(1, fl.t);
      fl.g.position.set(fl.a.x + (fl.b.x - fl.a.x) * t, fl.a.y + (fl.b.y - fl.a.y) * t + Math.sin(t * Math.PI) * 0.9, fl.a.z + (fl.b.z - fl.a.z) * t);
      if (t >= 1) { scene.remove(fl.g); flying.splice(i, 1); }
    }
    if (!s) return;
    refreshBubble(s);
    const b = bub[s.id], [x, z] = s.at, d = Math.hypot(p.x - x, p.z - z);
    b.sp.scale.setScalar(1.55 + (b.can ? 0.12 * Math.abs(Math.sin(performance.now() / 260)) : 0));
    b.ring.material.color.set(b.can ? '#9ff07a' : '#fff3c4');
    if (d > 1.6) tapPay = false;
    if (d > 1.6 || !(actHeld || api.hold || tapPay)) { payT = 0; return; }
    payT -= dt; if (payT > 0) return;
    const pd = paid[s.id] = paid[s.id] || {};
    const k = WAKE_RES.find((r) => s.cost[r] && (pd[r] || 0) < s.cost[r] && inv[r] > 0);
    if (!k) tapPay = false;
    if (k) {
      inv[k]--; pd[k] = (pd[k] || 0) + 1; dirty = 1; payT = 0.12;
      const g = looseMesh(k, 9 + flying.length); scene.add(g);
      flying.push({ g, t: 0, a: new T.Vector3(p.x, p.y + 1, p.z), b: new T.Vector3(x, at(x, z) + 0.4, z) });
    }
    if (WAKE_RES.every((r) => !s.cost[r] || (pd[r] || 0) >= s.cost[r])) {
      built[s.id] = 1; dirty = 1; makeBuilt(s.id, true); showCard(s.pic);
      if (s.id === 'bridge') { markers.visible = false; for (let i = loose.length - 1; i >= 0; i--) if (loose[i].kind === 'twig' || loose[i].kind === 'pebble') { scene.remove(loose[i].g); loose.splice(i, 1); } }
      save();
    }
  }
  /* ---------- guide arrow to the next site ---------- */
  const v3 = new T.Vector3();
  function tickArrow() {
    const s = nextSite();
    if (!s) { arrow.style.display = 'none'; return; }
    v3.set(s.at[0], at(s.at[0], s.at[1]) + 1.2, s.at[1]).project(cam);
    const W = innerWidth, H = innerHeight, on = v3.z < 1 && Math.abs(v3.x) < 0.86 && Math.abs(v3.y) < 0.8;
    if (on) { arrow.style.display = 'none'; return; }
    let ax = v3.x, ay = v3.y; if (v3.z > 1) { ax = -ax; ay = -ay; }
    const m = Math.max(Math.abs(ax) / 0.86, Math.abs(ay) / 0.8), sx = ax / m, sy = ay / m;
    arrow.style.display = 'block';
    arrow.style.transform = 'translate(' + ((sx + 1) / 2 * W) + 'px,' + ((1 - sy) / 2 * H) + 'px) rotate(' + Math.atan2(-sy * H, sx * W) + 'rad)';
  }
  /* ---------- camera, dog, frame ---------- */
  let elapsed = 0, last = 0, lift = 0, saveT = 0, cullT = 0;
  function tick(dt) {
    elapsed += dt;
    meadowWind.value.set(0.82, 0.57, elapsed, reduced || gfxLow ? 0 : 0.66);
    for (const m of foam) { const k = m.userData.k, t = (elapsed * 0.6 + k * 0.13) % 1; m.scale.set(0.7 + t, 0.35, 0.7 + t); m.material.opacity = 0.6 * (1 - t); }
    const moving = move(dt);
    tickGather(dt);
    tickWork(dt);
    tickBuild(dt);
    pipWalk = moving ? pipWalk + dt : 0;
    const swing = reduced ? 0 : Math.sin(pipWalk * 11);
    for (const l of limbs) if (!(l === arm && swingT >= 0)) l.g.rotation.x = swing * (l.arm ? 0.45 : 0.6) * l.s;
    pb.position.y = 0.045 * Math.abs(swing); strideStep(dt, moving);
    const gap = Math.hypot(p.x - q.x, p.z - q.z);
    if (gap > 1.3) { const ox = q.x, oz = q.z; walkTo(dog.g, p.x, p.z, dt, Math.min(5.2, (gap - 1) * 6)); if (!(built.bridge && M.bridge.on(q.x, q.z)) && (wet(q.x, q.z) || M.edge(q.x, q.z) > -0.8)) { q.x = ox; q.z = oz; } }
    if (gap > 9) q.set(p.x - Math.sin(pip.rotation.y) * 1.2, 0, p.z - Math.cos(pip.rotation.y) * 1.2);
    q.y = built.bridge && M.bridge.on(q.x, q.z) ? M.bridge.y(q.z) : at(q.x, q.z);
    dog.legs.forEach((leg, i) => leg.rotation.x = gap > 1.3 && !reduced ? Math.sin(elapsed * 15 + i % 2 * Math.PI) * 0.45 : 0);
    for (let i = 0; i < 2; i++) { const o = i ? q : p, m = shadows[i]; m.position.set(o.x, o.y + 0.022, o.z); }
    // Camera: the game's follow camera, lifted a little when a rise behind Pip would block the view.
    focus.lerp(p, 1 - Math.exp(-dt * 8));
    const alt = CURVE_ALT, rad = alt.pitch * Math.PI / 180, d = alt.dist * (aspect < 1 ? 1.2 : 1) * (params.has('wide') ? 3.2 : 1);
    let slope = 0;
    for (let dz = 0.5; dz <= d * Math.cos(rad); dz += 0.5) slope = Math.max(slope, (at(focus.x, focus.z + dz) - focus.y) / dz);
    const need = Math.max(0, Math.atan(slope + 0.1) - rad);
    lift = Math.max(need, lift + (need - lift) * (1 - Math.exp(-dt * 3)));
    const a = rad + lift;
    cam.position.set(focus.x, focus.y + d * Math.sin(a), focus.z + d * Math.cos(a));
    cam.lookAt(focus.x, focus.y + 0.6, focus.z - alt.ahead);
    if (cam.fov !== 44) { cam.fov = 44; cam.updateProjectionMatrix(); }
    CURVE.u.origin.value.set(p.x, 0, p.z); CURVE.u.strength.value = params.has('wide') ? 0 : CURVE_ALT.strength; CURVE.u.side.value = CURVE_ALT.side;
    light.position.set(p.x - 14, p.y + 22, p.z + 7); light.target.position.set(p.x, p.y, p.z);
    if (api.top) { cam.position.set(0, 105, 52); cam.lookAt(0, 0, 4); scene.fog.near = 300; scene.fog.far = 500; CURVE.u.strength.value = 0; light.position.set(-30, 60, 15); light.target.position.set(0, 0, 0); for (const t of trees) t.g.visible = !t.cut; }
    else { scene.fog.near = 26; scene.fog.far = 62; }
    terrainTreeView(trees, p, cam.position, !!api.top, dt);
    if (!api.top && (cullT -= dt) <= 0) { cullT = 0.4; for (const t of trees) if (!t.cut) t.g.visible = Math.hypot(t.x - p.x, t.z - p.z) < 58; }
    tickArrow();
    hudDraw();
    if (cardT > 0 && (cardT -= dt) <= 0) card.classList.remove('on');
    if (dirty && (saveT -= dt) <= 0) { saveT = 2; save(); }
    if (!api.norender) renderer.render(scene, cam);
    api.frames++;
  }
  const api = { norender: false, frames: 0, info: () => [renderer.info.render.calls, renderer.info.render.triangles] };
  islandWeather(0, !gfxLow);
  islandStudio.uKeyDir.value.copy(new T.Vector3(-14, 22, 7)).normalize(); islandStudio.uKeyTint.value.copy(light.color);
  islandStudio.uZenith.value.copy(fill.color); islandStudio.uHorizon.value.copy(scene.fog.color);
  cinema.light.value.set(1, 0, 0, +!gfxLow);
  window.addEventListener('pagehide', save);
  document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
  function frameWake(now) {
    if (now - last >= 1000 / fpsCap - 0.6) { tick(Math.min(0.05, (now - last) / 1000)); last = now; if (window.PipsBoot) window.PipsBoot.frame(); }
    requestAnimationFrame(frameWake);
  }
  if (window.__farmTest) window.__farmTest.wake = Object.assign(api, { M, S, inv, built, paid, trees, boulders, loose, obstacles, tick, goal, scene, save, get p() { return p; }, sites: WAKE_SITES, act: () => act(), cx: () => ctx, tapWorld: (x, y, z) => { cam.updateMatrixWorld(); v3.set(x, y, z).project(cam); ndc.set(v3.x, v3.y); ray.setFromCamera(ndc, cam); tapAt(ray); }, pend: () => pending, setTool: (k) => setTool(k), tl: () => tool, give: (k, n) => gain(k, n), tp: (x, z) => { p.set(x, at(x, z), z); goal.copy(p); focus.copy(p); } });
  last = performance.now(); requestAnimationFrame(frameWake);
}
