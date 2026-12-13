/* ---------- the mine's surfaces (Leon 2026-12-13, art pass after the Sun Lagoon: "now lets work on the caves") ----------
   Leon's reference: a warm, painted cave. Packed earth with flat stones and pebbles, lumpy layered rock walls, timber
   with grain, iron with a dull shine, lanterns with a flame behind glass, crystals that glow from inside. The mine
   (cave.js mineBuild) was flat-painted triangles. Here:
   - mineFloorMat: the stone sheet under all six rooms keeps its room colours (vertex colours) as a tint, and gets packed
     earth with worn hollows, flat stones lying in it in patches, pebbles, grit, a few crystal chips that glint, and
     relief that fades with distance (off on Low).
   - the wall boulders use the Grotto's layered rock (grotto.js grotRockMat), the timber the island's wood, the rails
     and cart bands the island's metal (surfaces.js).
   - mineCrystal(mat): crystals glow at their rims and sparkle as Pip moves.
   - mineLanternArt: four dark bars and a cap round the glass, a flame inside, a soft halo.
   Only on the cinema path; ?art=previous and ?render=classic keep the old mine. The cart stays empty: Pip rides it. */
var MART = { ready: 1, n: 8, u: { uMineT: { value: 0 }, uMineL: { value: [] }, uMineC: { value: [] }, uMineAir: { value: 0 } } };
for (let k = 0; k < MART.n; k++) { MART.u.uMineL.value.push(new T.Vector4(0, -50, 0, 1)); MART.u.uMineC.value.push(new T.Vector3()); }
/* the mine's own lights for its rock and floor: the eight nearest lanterns, crystals, mushrooms and Pip's torch, each a
   coloured pool that falls off to nothing at its reach (uMineL: xyz + reach, uMineC: colour). Added after the normal is
   known, so lumps and pebbles catch it. The sun does not come down here: mineArtStep dims it. */
const MINE_GLOW_HEAD = 'uniform vec4 uMineL[8]; uniform vec3 uMineC[8]; uniform float uMineAir;\n';
const MINE_GLOW = (rock, flat, gain) => `
      {
        vec3 mWn = inverseTransformDirection(normal, viewMatrix), mGl = vec3(0.), mGf = vec3(0.);
        for (int i = 0; i < 8; i++) { vec3 d = uMineL[i].xyz - vGrotW; float l = length(d), a = clamp(1. - l / uMineL[i].w, 0., 1.); a *= a;
          mGf += uMineC[i] * a; mGl += uMineC[i] * a * (.3 + .7 * max(dot(mWn, d / max(l, .001)), 0.)); }
        totalEmissiveRadiance += diffuseColor.rgb * mGl * ${(gain || 1).toFixed(2)};
        ${flat ? '' : `/* light off the floor: what the lamps throw on the earth comes back up, warm, onto sides and undersides near it */
        float mTop = smoothstep(-.35, .85, mWn.y);
        totalEmissiveRadiance += diffuseColor.rgb * mGf * vec3(.8, .52, .3) * .5 * (1. - .8 * mTop) * (1. - smoothstep(.1, 2.4, vGrotW.y));`}
        ${rock ? `/* the cave's own dim air, from above: tops read lighter than sides, undersides sink away */
        totalEmissiveRadiance += diffuseColor.rgb * vec3(.215, .2, .255) * (.18 + .82 * mTop) * uMineAir;` : ''}
      }`;
function mineLightPatch(sh, rock, flat, gain) {
  const em = '#include <emissivemap_fragment>'; if (sh.fragmentShader.indexOf(em) < 0) return;
  sh.uniforms.uMineL = MART.u.uMineL; sh.uniforms.uMineC = MART.u.uMineC; sh.uniforms.uMineAir = MART.u.uMineAir;
  sh.fragmentShader = MINE_GLOW_HEAD + (sh.fragmentShader.indexOf('varying vec3 vGrotW') < 0 ? 'varying vec3 vGrotW;\n' : '') + sh.fragmentShader.replace(em, em + MINE_GLOW(rock, flat, gain));
}
/* any of the island's materials, with the mine's lights added: timber, iron, the odds and ends on the floor */
function mineMatLit(src, key, side) {
  MART.lit = MART.lit || {}; if (MART.lit[key]) return MART.lit[key];
  const m = src.clone(), base = src.onBeforeCompile, ck = src.customProgramCacheKey; if (side) m.side = side;
  m.onBeforeCompile = function (sh, r) { if (typeof base === 'function') base.call(this, sh, r); grotVert(sh); mineLightPatch(sh, 0, 0, 0.45); /* these also take the torch's point light */ };
  m.customProgramCacheKey = () => 'mineLit-' + key + (typeof ck === 'function' ? ck.call(src) : ''); return (MART.lit[key] = m);
}
function mineArtOn() { return !!(MART && MART.ready) && typeof grotOn === 'function' && grotOn(); }
function mineFloorMat() {
  if (!mineArtOn()) return MAT;
  if (MART.floor) return MART.floor;
  return (MART.floor = grotMat({ roughness: 0.9, key: 'mineFloor' }, (sh) => {
    const nm = '#include <normal_fragment_maps>', rm = '#include <roughnessmap_fragment>', em = '#include <emissivemap_fragment>';
    if (sh.fragmentShader.indexOf(nm) < 0 || sh.fragmentShader.indexOf(rm) < 0 || sh.fragmentShader.indexOf(em) < 0) { console.warn('mine: floor shader changed, left plain'); return; }
    sh.fragmentShader = GROT_HEAD + GROT_CELL + sh.fragmentShader
      .replace(rm, rm + `
      vec2 mTilt = vec2(0.);
      {
        vec2 w = vGrotW.xz; float far = length(vViewPosition), rel = uGrotLv > .5 ? 1. - smoothstep(14., 30., far) : 0.;
        vec4 pg = texture2D(uPigment, w * .05), pf = texture2D(uPigment, w * .21), pm = texture2D(uPigment, w * .013);
        vec3 tint = diffuseColor.rgb;                                    /* the room's own colour, darker under the walls */
        /* packed earth: warm, mottled, worn into soft hollows */
        float hol = smoothstep(.35, .7, pg.g * .7 + pm.r * .5);
        vec3 earth = tint * vec3(.98, .94, .87) * (.8 + .35 * pf.b + .12 * pg.r) * (1. - .16 * hol);
        /* flat stones lying in the earth, in patches */
        vec4 c = grotCell(w / 1.05 + (pg.rg - .5) * 1.5 + (pm.rg - .5) * 2.);
        float slabZone = smoothstep(.62, .74, pm.g * .75 + pm.b * .4);
        float slab = slabZone * smoothstep(.1, .2, c.y - c.x) * step(.62, grotHash(c.zw + 4.));
        vec3 stone = tint * mix(vec3(.92, .9, .9), vec3(1.12, 1.06, .98), grotHash(c.zw)) * (.85 + .25 * pf.a);
        float rim = slabZone * (1. - smoothstep(.04, .12, c.y - c.x)) * step(.62, grotHash(c.zw + 4.));
        /* pebbles, more of them where the earth is worn */
        vec4 s2 = grotCell(w / .14 + (pf.gb - .5) * .7);
        float has = step(.95 - .05 * hol, grotHash(s2.zw + 11.)), sr = .14 + .28 * grotHash(s2.zw + 2.);
        float peb = has * (1. - smoothstep(sr - .06, sr, s2.x)), dome = peb * (1. - s2.x / sr);
        vec3 pcol = tint * mix(vec3(.62, .58, .54), vec3(.95, .86, .74), grotHash(s2.zw + 5.)) * (.55 + .8 * dome);
        float ring = .35 * has * smoothstep(sr - .02, sr + .03, s2.x) * (1. - smoothstep(sr + .03, sr + .14, s2.x));
        vec3 col = mix(earth, stone, slab) * (1. - .14 * rim) * (1. - .25 * ring);
        col = mix(col, pcol, peb);
        diffuseColor.rgb = col;
        roughnessFactor = mix(.92, .7, slab) - .25 * dome;
        mTilt = ((pf.rg - .5) * .45 + (pg.ba - .5) * .5) * rel + (pf.ba - .5) * dome * .8 * rel + (pg.rg - .5) * slab * .3 * rel;
      }`)
      .replace(nm, '/* the floor is level: start from straight up, so its big triangles do not show as facets */\nnormal = normalize(mat3(viewMatrix) * vec3(mTilt.x, 1., mTilt.y));\n' + nm);
    mineLightPatch(sh, 0, 1);
  }));
}
/* crystals: brighter at the rims (they catch the light through their faces), a slow breath, and a glint that runs over
   the facets as the camera moves */
function mineCrystal(m) {
  if (!mineArtOn() || !m || m.userData.mineArt) return m;
  m.userData.mineArt = 1; m.roughness = 0.12; m.metalness = 0.05;
  const prev = m.onBeforeCompile;
  m.onBeforeCompile = function (sh, r) {
    if (prev) prev.call(this, sh, r);
    sh.uniforms.uMineT = MART.u.uMineT;
    const em = '#include <emissivemap_fragment>';
    if (sh.fragmentShader.indexOf(em) < 0 || sh.fragmentShader.indexOf('#include <normal_fragment_begin>') < 0) return;
    sh.fragmentShader = 'uniform float uMineT;\n' + sh.fragmentShader.replace(em, em + `
      {
        vec3 vd = normalize(vViewPosition), fn = normalize(vNormal);
        float fres = pow(1. - abs(dot(fn, vd)), 2.2);
        float glint = pow(max(0., sin(dot(fn, vec3(7.1, 5.3, 9.7)) * 3. + uMineT * .7)), 24.);
        vec3 deep = pow(diffuseColor.rgb, vec3(1.8)) * vec3(1.5, 1.25, 2.1);          /* the colour deep inside, richer than the face */
        totalEmissiveRadiance += deep * (.6 + .12 * sin(uMineT * 1.1)) + diffuseColor.rgb * fres * 1.6 + vec3(1.) * glint * .9;
      }`);
  };
  m.customProgramCacheKey = () => 'mineCrystal' + (m.emissive ? m.emissive.getHexString() : ''); m.needsUpdate = true; return m;
}
/* a lantern's glass, made into a lantern: dark bars at the corners, a peaked cap with a ring, a flame, and a halo */
function mineLanternArt(L, GL, x, y, z, sd) {
  const W = CV.iron || L; let q;
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b], k) => { q = new T.BoxGeometry(0.022, 0.29, 0.022); q.translate(x + a * 0.085, y, z + b * 0.085); W.push(fac(q, '#2c2620', sd + 20 + k)); });
  q = new T.ConeGeometry(0.15, 0.12, 4); q.rotateY(Math.PI / 4); q.translate(x, y + 0.25, z); W.push(fac(cvQ(q), '#2c2620', sd + 25));
  q = new T.TorusGeometry(0.035, 0.008, 4, 8); q.translate(x, y + 0.34, z); W.push(fac(cvQ(q), '#2c2620', sd + 26));
  q = new T.ConeGeometry(0.035, 0.11, 6); q.translate(x, y + 0.01, z); GL.push(cvPaint(q, (cx, cy) => new T.Color(cy > y + 0.02 ? '#fff6d0' : '#ff9d3a')));
  if (CV.g) { const h = new T.Sprite(new T.SpriteMaterial({ map: mineHalo(), color: '#ffb35c', transparent: true, opacity: 0.55, depthWrite: false, blending: T.AdditiveBlending })); h.position.set(x, y, z); h.scale.setScalar(1.9); CV.g.add(h); (MART.halos = MART.halos || []).push({ h, sd }); }
}
function mineHalo() { if (MART.halo) return MART.halo; const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 1, 32, 32, 31); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); return (MART.halo = new T.CanvasTexture(c)); }
/* a wall boulder: few, large faces left flat (no smoothing), so it reads as cut planes with lit tops, like the reference */
function mineBoulder(r, sd) {
  const q = ico(r, 1, sd, r * 0.13), P = q.attributes.position;
  for (let i = 0; i < P.count; i++) { const vx = P.getX(i), vy = P.getY(i), vz = P.getZ(i), k = 1 + 0.1 * Math.sin(vx * 3.7 / r + sd) * Math.cos(vz * 3.1 / r + vy * 2.1 / r); P.setXYZ(i, vx * k, vy, vz * k); }
  return q;
}
function mineFlat(src, c0, vary, form) {
  const g = src.index ? src.toNonIndexed() : src, P = g.attributes.position, n = P.count, col = new Float32Array(n * 3); g.computeVertexNormals(); const N = g.attributes.normal;
  let y0 = 1e9, y1 = -1e9; if (form) for (let i = 0; i < n; i++) { const y = P.getY(i); if (y < y0) y0 = y; if (y > y1) y1 = y; }
  for (let i = 0; i < n; i += 3) { let k = 1 + (vary || 0) * (hash(i, 77) - 0.5);
    if (form) { const t = clamp(((P.getY(i) + P.getY(i + 1) + P.getY(i + 2)) / 3 - y0) / Math.max(0.2, y1 - y0), 0, 1), up = N.getY(i); k *= (0.5 + 0.62 * Math.pow(t, 0.8)) * (0.82 + 0.3 * clamp(up + 0.2, 0, 1)); }
    for (let j = 0; j < 3; j++) { col[(i + j) * 3] = c0.r * k; col[(i + j) * 3 + 1] = c0.g * k; col[(i + j) * 3 + 2] = c0.b * k; } }
  g.setAttribute('color', new T.BufferAttribute(col, 3)); return form ? smoothGeo(g) : g; /* soft planes: only sharp corners stay crisp */
}
/* a wall boulder's colour: the room's own, pulled toward a dark violet slate */
function mineWallCol(col, k) { return new T.Color(col).lerp(new T.Color('#49454f'), 0.62).multiplyScalar(0.92 + 0.3 * hash(k, 21)); }
/* over the far walls the rock closes in: a dark row of tall boulders behind the first, a lip of rock hanging over them,
   and stalactites from it. Only where no floor lies north of the spot, so nothing stands between the camera and Pip */
function mineRoof(x, z, s, k, c0) {
  let q; const dark = c0.clone().multiplyScalar(0.62);
  if (s > 0.9 && hash(k, 31) > 0.35) { const r = 1.15 + hash(k, 32) * 0.5, h = 3.4 + hash(k, 33) * 1.3; q = mineBoulder(r, 5200 + k); q.scale(1, h / r * 0.6, 1); q.translate(x, h * 0.45, z - 0.5); CV.rockA.push(mineFlat(q, dark, 0.12, 1)); }
  if (s > 0.55 && s < 1.5 && hash(k, 34) > 0.55) { const y = 3.5 + hash(k, 35) * 0.7, r = 1.0 + hash(k, 36) * 0.5;
    q = mineBoulder(r, 5300 + k); q.scale(1.25, 0.42, 1); q.translate(x, y + r * 0.3, z + 0.25); CV.rockA.push(mineFlat(q, dark, 0.12, 1));
    const n = 1 + Math.floor(hash(k, 37) * 3); for (let j = 0; j < n; j++) { const h = 0.5 + hash(k, 40 + j) * 1.0, rr = 0.11 + h * 0.13; q = new T.ConeGeometry(rr, h, 6, 2); jit(q, rr * 0.12, 5400 + k + j); q.rotateX(Math.PI);
      q.translate(x + (hash(k, 44 + j) - 0.5) * 1.3, y + 0.12 - h / 2, z + 0.25 + (hash(k, 48 + j) - 0.5) * 0.6); CV.rockA.push(fac(cvQ(q), () => (j % 2 ? dark : c0), 5400 + k + j)); } }
}
/* loose stones lying at the foot of the walls, thinning toward the middle of the room */
function mineScree(x, z, s, k, col) {
  if (s > -0.75 && hash(k, 71) > 0.86) mineFern(x, z, 0.75 + hash(k, 72) * 0.5, 5800 + k);
  if (hash(k, 51) > 0.3 + 0.35 * (1.5 + s)) return; const n = 1 + Math.floor(hash(k, 52) * 3), c0 = mineWallCol(col, k + 7).multiplyScalar(1.15);
  for (let j = 0; j < n; j++) { const r = 0.07 + hash(k, 53 + j) * 0.15, q = ico(r, 1, 5600 + k * 3 + j, r * 0.18); q.scale(1, 0.7, 1); q.translate(x + (hash(k, 56 + j) - 0.5) * 0.7, MINE_Y + r * 0.3, z + (hash(k, 59 + j) - 0.5) * 0.7); CV.rockA.push(fac(q, () => c0, 5600 + k * 3 + j)); }
}
/* a geode in the wall: a split boulder, a dark hollow lined with small crystals, turned ry toward the room */
function mineGeode(C, x, z, ry, sd) {
  const M = (q) => { q.rotateX(-0.3); q.rotateY(ry); q.translate(x, 1.25, z); return q; }; let q;
  q = mineBoulder(1.0, sd); q.scale(0.9, 1.25, 0.75); q.translate(0, -0.1, -0.62); CV.rockA.push(mineFlat(M(q), mineWallCol('#8a7d6f', sd), 0.12));
  q = new T.TorusGeometry(0.5, 0.11, 5, 11); q.scale(0.85, 1.1, 1); jit(q, 0.03, sd + 1); CV.rockA.push(fac(cvQ(M(q)), () => new T.Color('#8f869c'), sd + 1));
  q = new T.CircleGeometry(0.5, 11); q.scale(0.85, 1.1, 1); q.translate(0, 0, -0.06); C.push(cvPaint(M(q), () => new T.Color('#12061f')));
  for (let j = 0; j < 16; j++) { const a = j * 2.4 + hash(sd, j) * 0.8, r = 0.1 + 0.3 * Math.sqrt((j + 0.5) / 16), h = 0.14 + hash(sd, j + 20) * 0.16;
    q = new T.ConeGeometry(0.045 + h * 0.12, h, 5); q.rotateX(Math.PI / 2); q.rotateY((hash(sd, j + 40) - 0.5) * 0.9); q.translate(Math.cos(a) * r * 0.85, Math.sin(a) * r * 1.1, h / 2 - 0.05);
    C.push(cvPaint(M(q), (cx, cy, cz, i) => tone(['#8a5ce0', '#5a34a8', '#b78cff'][(i + j) % 3], i + j, 0.5))); }
  CV.lights.push({ x: x - 0.5, y: 1.2, z: z + 0.3, r: 2.4, c: '#9a5cff' });
}
/* the roof over a cart tunnel's mouth: a deck of planks on two bearers, bound with iron */
function mineDeck(L, x, z, sd) {
  let q = new T.BoxGeometry(2.5, 0.3, 2.1); q.translate(x, 1.78, z); L.push(fac(q, (cx, cy, cz, i) => tone('#2a2420', i, 0.4), sd));
  for (let j = 0; j < 7; j++) { q = new T.BoxGeometry(2.86 + (hash(sd, j) - 0.5) * 0.16, 0.1, 0.31); q.rotateY((hash(sd, j + 9) - 0.5) * 0.03); q.translate(x, 2.0 + hash(sd, j + 4) * 0.02, z - 1.02 + j * 0.34); CV.wood.push(fac(q, (cx, cy, cz, i) => tone(j % 2 ? '#8a5f3c' : '#7a5230', i + j, 0.4), sd + j)); }
  [-1, 1].forEach((sgn, j) => { q = new T.BoxGeometry(0.16, 0.2, 2.5); q.translate(x + sgn * 1.2, 1.86, z); CV.wood.push(fac(q, '#6e4a2c', sd + 20 + j)); q = new T.BoxGeometry(0.1, 0.03, 2.42); q.translate(x + sgn * 0.95, 2.07, z); CV.iron.push(fac(q, '#3a3d44', sd + 30 + j)); });
}
/* a squared timber with eased edges, len long: 'x', 'y' or 'z' says which way it lies */
function mineBeam(w, d, len, axis) {
  const b = Math.min(w, d) * 0.16, sh = new T.Shape(), a = w / 2 - b, c = d / 2 - b; sh.moveTo(-a, -c); sh.lineTo(a, -c); sh.lineTo(a, c); sh.lineTo(-a, c); sh.closePath();
  const g = new T.ExtrudeGeometry(sh, { depth: len - 2 * b, bevelSegments: 1, bevelSize: b, bevelThickness: b }); g.translate(0, 0, b - len / 2);
  if (axis === 'y') g.rotateX(-Math.PI / 2); else if (axis === 'x') g.rotateY(Math.PI / 2); return g;
}
/* rope wound round a joint: n turns of cord at (x, y, z), r wide */
function mineLash(x, y, z, r, n, sd) {
  if (!CV.rope) return; for (let j = 0; j < n; j++) { const q = new T.TorusGeometry(r, 0.022, 5, 10); q.rotateX(Math.PI / 2 + (hash(sd, j) - 0.5) * 0.25); q.translate(x, y + j * 0.04, z); CV.rope.push(fac(cvQ(q), (cx, cy, cz, i) => tone(i % 2 ? '#c9b383' : '#b39a68', i + j, 0.3), sd + j)); }
}
/* a fern at the foot of a wall: arching fronds, each a ribbon of leaflets narrowing to its tip */
function mineFern(x, z, sc2, sd) {
  if (!CV.fern) return; const n = 6 + Math.floor(hash(sd, 1) * 3);
  for (let f = 0; f < n; f++) { const a = f / n * 6.283 + hash(sd, f + 2) * 0.6, len = (0.34 + hash(sd, f + 12) * 0.2) * sc2, up = 0.3 + hash(sd, f + 22) * 0.2, P = [], C = [], S = 6;
    const at = (t, side) => { const r = len * t, y = up * sc2 * Math.sin(t * 2.2) * (1 - 0.35 * t), w = 0.085 * sc2 * Math.sin(Math.min(1, t * 1.15 + 0.08) * Math.PI) * (side % 2 ? 1 : 0.55) + 0.006; return [x + Math.cos(a) * r - Math.sin(a) * w * (side < 2 ? 1 : -1), MINE_Y + 0.02 + y, z + Math.sin(a) * r + Math.cos(a) * w * (side < 2 ? 1 : -1)]; };
    for (let k = 0; k < S; k++) { const t0 = k / S, t1 = (k + 1) / S, c0 = new T.Color(k % 2 ? '#62a348' : '#4c8a3e').multiplyScalar(0.75 + 0.5 * t0);
      [[at(t0, 0), at(t1, 1), [x + Math.cos(a) * len * t1, MINE_Y + 0.02 + up * sc2 * Math.sin(t1 * 2.2) * (1 - 0.35 * t1), z + Math.sin(a) * len * t1]], [at(t0, 2), [x + Math.cos(a) * len * t1, MINE_Y + 0.02 + up * sc2 * Math.sin(t1 * 2.2) * (1 - 0.35 * t1), z + Math.sin(a) * len * t1], at(t1, 3)],
       [at(t0, 0), [x + Math.cos(a) * len * t1, MINE_Y + 0.02 + up * sc2 * Math.sin(t1 * 2.2) * (1 - 0.35 * t1), z + Math.sin(a) * len * t1], at(t0, 2)]].forEach((tri) => { tri.forEach((v) => { P.push(v[0], v[1], v[2]); C.push(c0.r, c0.g, c0.b); }); }); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('color', new T.BufferAttribute(new Float32Array(C), 3)); g.computeVertexNormals();
    const N = g.attributes.normal; for (let i = 0; i < N.count; i++) if (N.getY(i) < 0) N.setXYZ(i, -N.getX(i), -N.getY(i), -N.getZ(i)); CV.fern.push(g); }
}
/* soft dark under what stands on the floor, so posts, crates and boulders sit on it and do not float */
function mineContact(x, z, r) { if (MART.blobs) MART.blobs.push([x, z, r]); }
function mineContacts(g) {
  const B = MART.blobs; if (!B || !B.length) return; const P = [], U = [], I = [];
  B.forEach(([x, z, r], k) => { const o = k * 4; [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => { P.push(x + a * r, MINE_Y + 0.012, z + b * r); U.push(a * 0.5 + 0.5, b * 0.5 + 0.5); }); I.push(o, o + 2, o + 1, o, o + 3, o + 2); });
  const q = new T.BufferGeometry(); q.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); q.setAttribute('uv', new T.BufferAttribute(new Float32Array(U), 2)); q.setIndex(I);
  const m = new T.Mesh(q, new T.MeshBasicMaterial({ map: mineHalo(), color: '#07040c', transparent: true, opacity: 0.62, depthWrite: false, fog: false })); m.renderOrder = 1; g.add(m); MART.blobs = null;
}
/* the stuff gathered while building, into its own meshes */
function mineArtMerge(g) {
  if (CV.wood && CV.wood.length) { const m = merged(CV.wood.map(cvQ), mineMatLit(islandMaterial('wood'), 'wood'), g); islandUV(m.geometry, 0.9); m.castShadow = m.receiveShadow = true; }
  if (CV.iron && CV.iron.length) { const m = merged(CV.iron.map(cvQ), mineMatLit(islandMaterial('metal'), 'metal'), g); islandUV(m.geometry, 0.6); m.castShadow = true; m.receiveShadow = true; }
  if (CV.rope && CV.rope.length) { const m = merged(CV.rope.map(cvQ), mineMatLit(islandMaterial('cloth'), 'cloth'), g); islandUV(m.geometry, 2.2); m.castShadow = false; m.receiveShadow = true; }
  if (CV.fern && CV.fern.length) { const m = merged(CV.fern, mineMatLit(MAT, 'fern', T.DoubleSide), g); m.castShadow = false; m.receiveShadow = true; }
  if (CV.rockA && CV.rockA.length) { const m = merged(CV.rockA.map(cvQ), grotRockMat(1), g); m.castShadow = m.receiveShadow = true; }
  /* nothing of the sea or the island shows past the walls: black rock under and around everything */
  { const q = new T.PlaneGeometry(76, 60, 38, 30); q.rotateX(-Math.PI / 2); q.translate(0, 0.02, 112); const m = new T.Mesh(q, new T.MeshBasicMaterial({ color: '#0a0810', fog: false })); g.add(m); }
  CV.solid.forEach((q) => { if (!q[3]) mineContact(q[0], q[1], q[2] * 1.7 + 0.15); }); mineContacts(g);
  CV.wood = CV.iron = CV.rockA = CV.rope = CV.fern = null;
}
const MINE_C = { lamp: [1.1, 0.66, 0.3], crystal: [0.85, 0.45, 1.5], torch: [0.9, 0.66, 0.42], soft: [0.3, 0.3, 0.38] };
function mineArtStep(dt) {
  if (!MART.floor && !MART.halos) return;
  MART.u.uMineT.value += dt; const tm = MART.u.uMineT.value;
  if (MART.halos) for (const o of MART.halos) o.h.material.opacity = 0.48 + 0.07 * Math.sin(tm * 7 + o.sd) * Math.sin(tm * 3.1 + o.sd * 2);
  const da = CV.da || 0; if (da < 0.02 || !CV.g) { if (MART.torch) MART.torch.intensity = 0; return; }
  /* under the hill there is no sky: the sun all but goes, what is left of the air is dim and violet */
  if (!MART.air) { MART.air = new T.Color('#5c5470'); MART.gnd = new T.Color('#33262a'); MART.cc = new T.Color(); }
  MART.u.uMineAir.value = da; cinema.light.value.x *= 1 - da; /* no sky to bounce off wood and iron down here */
  if (typeof islandStudio !== 'undefined') { islandStudio.uHorizon.value.lerp(MART.gnd, da); islandStudio.uZenith.value.lerp(MART.gnd, da); }
  sun.intensity *= 1 - 0.66 * da; hemi.intensity *= 1 - 0.12 * da; hemi.color.lerp(MART.air, 0.75 * da); hemi.groundColor.lerp(MART.gnd, 0.7 * da);
  /* the eight lights nearest the middle of the picture */
  const pp = pip.position, fx = camFocus.x, fz = camFocus.z, cath = pp.z > 122.4, Q = MART.q || (MART.q = []); let n = 0;
  const put = (x, y, z, r, c, k) => { const d = Math.hypot(x - fx, z - fz) - r; if (d > 11) return; const o = Q[n] || (Q[n] = {}); n++; o.x = x; o.y = y; o.z = z; o.r = r; o.c = c; o.k = k * Math.min(1, (11 - d) / 3); o.d = d; };
  const fl = reduced ? 1 : 1 + 0.05 * Math.sin(tm * 9) + 0.04 * Math.sin(tm * 5.3);
  put(pp.x + 0.25, 0.95, pp.z + 0.1, (typeof MINE_R === 'function' ? MINE_R() : 4.4) * 0.8, MINE_C.torch, 0.6 * fl);
  CV.lights.forEach((q) => { if ((q.on && !q.on()) || (q.z > 122.4) !== cath) return;
    if (q.fl) put(q.x, q.y, q.z, q.r * 1.35, MINE_C.lamp, reduced ? 1 : 1 + 0.06 * Math.sin(tm * 7 + q.fl)); else if (q.c) put(q.x, q.y, q.z, q.r * 1.3, q.c, 1); else put(q.x, q.y, q.z, q.r, MINE_C.soft, 1); });
  nodes.forEach((o) => { if (!o.mine || o.st !== 'ready' || o.gate || (o.z > 122.4) !== cath) return; if (o.kind === 'crystal') put(o.x, 0.45, o.z, 3.3, MINE_C.crystal, 0.9 + (reduced ? 0 : 0.1 * Math.sin(tm * 1.3 + o.seed))); else if (o.kind === 'glow') put(o.x, 0.45, o.z, 2.6, [1.0, 0.7, 0.2], 0.8); });
  if (MART.great && !cath) put(MART.great[0], 1.3, MART.great[1] + 0.5, CV.lit ? 7 : 4.6, CV.lit ? [1.1, 0.85, 0.5] : MINE_C.crystal, CV.lit ? 1 : 0.75);
  Q.length = n; Q.sort((a, b) => a.d - b.d);
  for (let k = 0; k < MART.n; k++) { const o = Q[k], L = MART.u.uMineL.value[k], C = MART.u.uMineC.value[k];
    if (!o) { C.set(0, 0, 0); continue; } L.set(o.x, o.y, o.z, o.r); let c = o.c; if (typeof c === 'string') { MART.cc.set(c); c = [MART.cc.r, MART.cc.g, MART.cc.b]; } C.set(c[0] * o.k * da, c[1] * o.k * da, c[2] * o.k * da); }
  /* the rocks Pip mines down here: the island's pale stone would glare in the dark, so they get a darker slate of their own */
  if (!MART.dimT || tm > MART.dimT) { MART.dimT = tm + 1; const M = MART.dim || (MART.dim = new Map());
    nodes.forEach((o) => { if (!o.mine || !o.main || !o.main.isMesh || (o.kind !== 'rock' && o.kind !== 'boulder')) return; const m = o.main.material; if (!m || !m.color || m.userData.mineDim) return;
      let c = M.get(m); if (!c) { c = m.clone(); c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = m.customProgramCacheKey; c.userData = Object.assign({}, m.userData, { mineDim: 1 }); c.color.multiply(new T.Color('#8f86a6')); M.set(m, c); } o.main.material = c; }); }
  /* Pip's torch, for Pip and everything not made of the mine's own rock */
  if (MART.torch) { MART.torch.position.set(pp.x + 0.3, 1.25, pp.z + 0.35); MART.torch.intensity = 1.15 * da * fl; }
}
