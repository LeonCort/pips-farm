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
var MART = { ready: 1, n: 8, u: { uMineT: { value: 0 }, uMineL: { value: [] }, uMineC: { value: [] } } };
for (let k = 0; k < MART.n; k++) { MART.u.uMineL.value.push(new T.Vector4(0, -50, 0, 1)); MART.u.uMineC.value.push(new T.Vector3()); }
/* the mine's own lights for its rock and floor: the eight nearest lanterns, crystals, mushrooms and Pip's torch, each a
   coloured pool that falls off to nothing at its reach (uMineL: xyz + reach, uMineC: colour). Added after the normal is
   known, so lumps and pebbles catch it. The sun does not come down here: mineArtStep dims it. */
const MINE_GLOW_HEAD = 'uniform vec4 uMineL[8]; uniform vec3 uMineC[8];\n';
const MINE_GLOW = `
      {
        vec3 mWn = inverseTransformDirection(normal, viewMatrix), mGl = vec3(0.);
        for (int i = 0; i < 8; i++) { vec3 d = uMineL[i].xyz - vGrotW; float l = length(d), a = clamp(1. - l / uMineL[i].w, 0., 1.);
          mGl += uMineC[i] * a * a * (.3 + .7 * max(dot(mWn, d / max(l, .001)), 0.)); }
        totalEmissiveRadiance += diffuseColor.rgb * mGl;
      }`;
function mineLightPatch(sh) {
  const em = '#include <emissivemap_fragment>'; if (sh.fragmentShader.indexOf(em) < 0) return;
  sh.uniforms.uMineL = MART.u.uMineL; sh.uniforms.uMineC = MART.u.uMineC;
  sh.fragmentShader = MINE_GLOW_HEAD + sh.fragmentShader.replace(em, em + MINE_GLOW);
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
        vec4 c = grotCell(w / 1.05 + (pg.rg - .5) * .8);
        float slabZone = smoothstep(.62, .74, pm.g * .75 + pm.b * .4);
        float slab = slabZone * smoothstep(.1, .2, c.y - c.x) * step(.5, grotHash(c.zw + 4.));
        vec3 stone = tint * mix(vec3(.92, .9, .9), vec3(1.12, 1.06, .98), grotHash(c.zw)) * (.85 + .25 * pf.a);
        float rim = slabZone * (1. - smoothstep(.04, .12, c.y - c.x)) * step(.5, grotHash(c.zw + 4.));
        /* pebbles, more of them where the earth is worn */
        vec4 s2 = grotCell(w / .14 + (pf.gb - .5) * .7);
        float has = step(.95 - .05 * hol, grotHash(s2.zw + 11.)), sr = .14 + .28 * grotHash(s2.zw + 2.);
        float peb = has * (1. - smoothstep(sr - .06, sr, s2.x)), dome = peb * (1. - s2.x / sr);
        vec3 pcol = tint * mix(vec3(.62, .58, .54), vec3(.95, .86, .74), grotHash(s2.zw + 5.)) * (.55 + .8 * dome);
        float ring = .35 * has * smoothstep(sr - .02, sr + .03, s2.x) * (1. - smoothstep(sr + .03, sr + .14, s2.x));
        vec3 col = mix(earth, stone, slab) * (1. - .2 * rim) * (1. - .25 * ring);
        col = mix(col, pcol, peb);
        diffuseColor.rgb = col;
        roughnessFactor = mix(.92, .7, slab) - .25 * dome;
        mTilt = ((pf.rg - .5) * .45 + (pg.ba - .5) * .5) * rel + (pf.ba - .5) * dome * .8 * rel + (pg.rg - .5) * slab * .3 * rel;
      }`)
      .replace(nm, '/* the floor is level: start from straight up, so its big triangles do not show as facets */\nnormal = normalize(mat3(viewMatrix) * vec3(mTilt.x, 1., mTilt.y));\n' + nm);
    mineLightPatch(sh);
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
  if (CV.g) { const h = new T.Sprite(new T.SpriteMaterial({ map: mineHalo(), color: '#ffb35c', transparent: true, opacity: 0.55, depthWrite: false, blending: T.AdditiveBlending })); h.position.set(x, y, z); h.scale.setScalar(1.25); CV.g.add(h); (MART.halos = MART.halos || []).push({ h, sd }); }
}
function mineHalo() { if (MART.halo) return MART.halo; const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 1, 32, 32, 31); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); return (MART.halo = new T.CanvasTexture(c)); }
/* a lumpier wall boulder (detail 2, broad dents), painted in its room's colour; the rock material layers it */
function mineBoulder(r, sd) {
  const q = ico(r, 2, sd, r * 0.1), P = q.attributes.position;
  for (let i = 0; i < P.count; i++) { const vx = P.getX(i), vy = P.getY(i), vz = P.getZ(i), k = 1 + 0.1 * Math.sin(vx * 3.7 / r + sd) * Math.cos(vz * 3.1 / r + vy * 2.1 / r); P.setXYZ(i, vx * k, vy, vz * k); }
  return q;
}
/* a wall boulder's colour: the room's own, pulled toward a dark violet slate */
function mineWallCol(col, k) { return new T.Color(col).lerp(new T.Color('#463f58'), 0.6).multiplyScalar(0.92 + 0.3 * hash(k, 21)); }
/* over the far walls the rock closes in: a dark row of tall boulders behind the first, a lip of rock hanging over them,
   and stalactites from it. Only where no floor lies north of the spot, so nothing stands between the camera and Pip */
function mineRoof(x, z, s, k, c0) {
  let q; const dark = c0.clone().multiplyScalar(0.62);
  if (s > 0.9 && hash(k, 31) > 0.35) { const r = 1.15 + hash(k, 32) * 0.5, h = 3.4 + hash(k, 33) * 1.3; q = mineBoulder(r, 5200 + k); q.scale(1, h / r * 0.6, 1); q.translate(x, h * 0.45, z - 0.5); CV.rockA.push(fac(q, () => dark, 5200 + k)); }
  if (s > 0.55 && s < 1.5 && hash(k, 34) > 0.55) { const y = 3.5 + hash(k, 35) * 0.7, r = 1.0 + hash(k, 36) * 0.5;
    q = mineBoulder(r, 5300 + k); q.scale(1.25, 0.42, 1); q.translate(x, y + r * 0.3, z + 0.25); CV.rockA.push(fac(q, () => dark, 5300 + k));
    const n = 1 + Math.floor(hash(k, 37) * 3); for (let j = 0; j < n; j++) { const h = 0.5 + hash(k, 40 + j) * 1.0, rr = 0.11 + h * 0.13; q = new T.ConeGeometry(rr, h, 6, 2); jit(q, rr * 0.12, 5400 + k + j); q.rotateX(Math.PI);
      q.translate(x + (hash(k, 44 + j) - 0.5) * 1.3, y + 0.12 - h / 2, z + 0.25 + (hash(k, 48 + j) - 0.5) * 0.6); CV.rockA.push(fac(cvQ(q), () => (j % 2 ? dark : c0), 5400 + k + j)); } }
}
/* loose stones lying at the foot of the walls, thinning toward the middle of the room */
function mineScree(x, z, s, k, col) {
  if (hash(k, 51) > 0.3 + 0.35 * (1.5 + s)) return; const n = 1 + Math.floor(hash(k, 52) * 3), c0 = mineWallCol(col, k + 7).multiplyScalar(1.15);
  for (let j = 0; j < n; j++) { const r = 0.07 + hash(k, 53 + j) * 0.15, q = ico(r, 1, 5600 + k * 3 + j, r * 0.18); q.scale(1, 0.7, 1); q.translate(x + (hash(k, 56 + j) - 0.5) * 0.7, MINE_Y + r * 0.3, z + (hash(k, 59 + j) - 0.5) * 0.7); CV.rockA.push(fac(q, () => c0, 5600 + k * 3 + j)); }
}
/* a geode in the wall: a split boulder, a dark hollow lined with small crystals, turned ry toward the room */
function mineGeode(C, x, z, ry, sd) {
  const M = (q) => { q.rotateX(-0.3); q.rotateY(ry); q.translate(x, 1.25, z); return q; }; let q;
  q = mineBoulder(1.0, sd); q.scale(0.9, 1.25, 0.75); q.translate(0, -0.1, -0.62); CV.rockA.push(fac(M(q), () => mineWallCol('#8a7d6f', sd), sd));
  q = new T.TorusGeometry(0.5, 0.11, 5, 11); q.scale(0.85, 1.1, 1); jit(q, 0.03, sd + 1); CV.rockA.push(fac(cvQ(M(q)), () => new T.Color('#8f869c'), sd + 1));
  q = new T.CircleGeometry(0.5, 11); q.scale(0.85, 1.1, 1); q.translate(0, 0, -0.06); C.push(cvPaint(M(q), () => new T.Color('#24103c')));
  for (let j = 0; j < 16; j++) { const a = j * 2.4 + hash(sd, j) * 0.8, r = 0.1 + 0.3 * Math.sqrt((j + 0.5) / 16), h = 0.14 + hash(sd, j + 20) * 0.16;
    q = new T.ConeGeometry(0.045 + h * 0.12, h, 5); q.rotateX(Math.PI / 2); q.rotateY((hash(sd, j + 40) - 0.5) * 0.9); q.translate(Math.cos(a) * r * 0.85, Math.sin(a) * r * 1.1, h / 2 - 0.05);
    C.push(cvPaint(M(q), (cx, cy, cz, i) => tone(['#b78cff', '#8a5ce0', '#e0c8ff'][(i + j) % 3], i + j, 0.5))); }
  CV.lights.push({ x: x - 0.5, y: 1.2, z: z + 0.3, r: 2.4, c: '#9a5cff' });
}
/* the roof over a cart tunnel's mouth: a deck of planks on two bearers, bound with iron */
function mineDeck(L, x, z, sd) {
  let q = new T.BoxGeometry(2.5, 0.3, 2.1); q.translate(x, 1.78, z); L.push(fac(q, (cx, cy, cz, i) => tone('#2a2420', i, 0.4), sd));
  for (let j = 0; j < 7; j++) { q = new T.BoxGeometry(2.86 + (hash(sd, j) - 0.5) * 0.16, 0.1, 0.31); q.rotateY((hash(sd, j + 9) - 0.5) * 0.03); q.translate(x, 2.0 + hash(sd, j + 4) * 0.02, z - 1.02 + j * 0.34); CV.wood.push(fac(q, (cx, cy, cz, i) => tone(j % 2 ? '#8a5f3c' : '#7a5230', i + j, 0.4), sd + j)); }
  [-1, 1].forEach((sgn, j) => { q = new T.BoxGeometry(0.16, 0.2, 2.5); q.translate(x + sgn * 1.2, 1.86, z); CV.wood.push(fac(q, '#6e4a2c', sd + 20 + j)); q = new T.BoxGeometry(0.1, 0.03, 2.42); q.translate(x + sgn * 0.95, 2.07, z); CV.iron.push(fac(q, '#3a3d44', sd + 30 + j)); });
}
/* the stuff gathered while building, into its own meshes */
function mineArtMerge(g) {
  if (CV.wood && CV.wood.length) { const m = merged(CV.wood.map((p) => islandUV(cvQ(p), 0.9)), islandMaterial('wood'), g); m.castShadow = m.receiveShadow = true; }
  if (CV.iron && CV.iron.length) { const m = merged(CV.iron.map((p) => islandUV(cvQ(p), 0.6)), islandMaterial('metal'), g); m.castShadow = true; m.receiveShadow = true; }
  if (CV.rockA && CV.rockA.length) { const m = merged(CV.rockA.map(cvQ), grotRockMat(1), g); m.castShadow = m.receiveShadow = true; }
  CV.wood = CV.iron = CV.rockA = null;
}
const MINE_C = { lamp: [1.1, 0.66, 0.3], crystal: [0.85, 0.45, 1.5], torch: [0.9, 0.66, 0.42], soft: [0.3, 0.3, 0.38] };
function mineArtStep(dt) {
  if (!MART.floor && !MART.halos) return;
  MART.u.uMineT.value += dt; const tm = MART.u.uMineT.value;
  if (MART.halos) for (const o of MART.halos) o.h.material.opacity = 0.48 + 0.07 * Math.sin(tm * 7 + o.sd) * Math.sin(tm * 3.1 + o.sd * 2);
  const da = CV.da || 0; if (da < 0.02 || !CV.g) { if (MART.torch) MART.torch.intensity = 0; return; }
  /* under the hill there is no sky: the sun all but goes, what is left of the air is dim and violet */
  if (!MART.air) { MART.air = new T.Color('#5a4c7c'); MART.gnd = new T.Color('#33262a'); MART.cc = new T.Color(); }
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
