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
var MART = { ready: 1, u: { uMineT: { value: 0 } } };
function mineArtOn() { return !!(MART && MART.ready) && typeof grotOn === 'function' && grotOn(); }
function mineFloorMat() {
  if (!mineArtOn()) return MAT;
  if (MART.floor) return MART.floor;
  return (MART.floor = grotMat({ roughness: 0.9, key: 'mineFloor' }, (sh) => {
    const nm = '#include <normal_fragment_maps>', rm = '#include <roughnessmap_fragment>', em = '#include <emissivemap_fragment>';
    if (sh.fragmentShader.indexOf(nm) < 0 || sh.fragmentShader.indexOf(rm) < 0 || sh.fragmentShader.indexOf(em) < 0) { console.warn('mine: floor shader changed, left plain'); return; }
    sh.uniforms.uMineT = MART.u.uMineT;
    sh.fragmentShader = GROT_HEAD + 'uniform float uMineT;\n' + GROT_CELL + sh.fragmentShader
      .replace(rm, rm + `
      vec2 mTilt = vec2(0.); float mGlint = 0.;
      {
        vec2 w = vGrotW.xz; float far = length(vViewPosition), rel = uGrotLv > .5 ? 1. - smoothstep(14., 30., far) : 0.;
        vec4 pg = texture2D(uPigment, w * .05), pf = texture2D(uPigment, w * .21), pm = texture2D(uPigment, w * .013);
        vec3 tint = diffuseColor.rgb;                                    /* the room's own colour, darker under the walls */
        /* packed earth: warm, mottled, worn into soft hollows */
        float hol = smoothstep(.35, .7, pg.g * .7 + pm.r * .5);
        vec3 earth = tint * vec3(1.02, .93, .82) * (.8 + .35 * pf.b + .12 * pg.r) * (1. - .16 * hol);
        /* flat stones lying in the earth, in patches */
        vec4 c = grotCell(w / .62 + (pg.rg - .5) * 1.1);
        float slabZone = smoothstep(.8, .9, pm.g * .7 + pg.b * .45);
        float slab = slabZone * smoothstep(.06, .14, c.y - c.x) * step(.45, grotHash(c.zw + 4.));
        vec3 stone = tint * mix(vec3(.92, .9, .9), vec3(1.12, 1.06, .98), grotHash(c.zw)) * (.85 + .25 * pf.a);
        float rim = slabZone * (1. - smoothstep(.02, .06, c.y - c.x)) * step(.45, grotHash(c.zw + 4.));
        /* pebbles, more of them where the earth is worn */
        vec4 s2 = grotCell(w / .14 + (pf.gb - .5) * .7);
        float has = step(.93 - .06 * hol, grotHash(s2.zw + 11.)), sr = .14 + .28 * grotHash(s2.zw + 2.);
        float peb = has * (1. - smoothstep(sr - .06, sr, s2.x)), dome = peb * (1. - s2.x / sr);
        vec3 pcol = tint * mix(vec3(.62, .58, .54), vec3(.95, .86, .74), grotHash(s2.zw + 5.)) * (.55 + .8 * dome);
        float ring = .6 * has * smoothstep(sr - .02, sr + .03, s2.x) * (1. - smoothstep(sr + .03, sr + .14, s2.x));
        vec3 col = mix(earth, stone, slab) * (1. - .3 * rim) * (1. - .25 * ring);
        col = mix(col, pcol, peb);
        /* crystal chips: a rare violet glint in the grit */
        float chip = step(.985, grotHash(floor(w * 9.))) * (1. - slab) * (1. - peb);
        col = mix(col, vec3(.55, .4, .85), chip * .8);
        mGlint = chip * (.5 + .5 * sin(uMineT * 2. + grotHash(floor(w * 9.) + 1.) * 6.28));
        diffuseColor.rgb = col;
        roughnessFactor = mix(.92, .7, slab) - .25 * dome;
        mTilt = ((pf.rg - .5) * .45 + (pg.ba - .5) * .5) * rel + (pf.ba - .5) * dome * .8 * rel + (pg.rg - .5) * slab * .3 * rel;
      }`)
      .replace(nm, '/* the floor is level: start from straight up, so its big triangles do not show as facets */\nnormal = normalize(mat3(viewMatrix) * vec3(mTilt.x, 1., mTilt.y));\n' + nm)
      .replace(em, em + '\ntotalEmissiveRadiance += vec3(.6, .4, 1.) * mGlint * .9;');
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
        vec3 deep = diffuseColor.rgb * diffuseColor.rgb * 1.6;          /* the colour deep inside, richer than the face */
        totalEmissiveRadiance += deep * (.42 + .1 * sin(uMineT * 1.1)) + diffuseColor.rgb * fres * 1.8 + vec3(1.) * glint * .9;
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
/* the stuff gathered while building, into its own meshes */
function mineArtMerge(g) {
  if (CV.wood && CV.wood.length) { const m = merged(CV.wood.map((p) => islandUV(cvQ(p), 0.9)), islandMaterial('wood'), g); m.castShadow = m.receiveShadow = true; }
  if (CV.iron && CV.iron.length) { const m = merged(CV.iron.map((p) => islandUV(cvQ(p), 0.6)), islandMaterial('metal'), g); m.castShadow = true; m.receiveShadow = true; }
  if (CV.rockA && CV.rockA.length) { const m = merged(CV.rockA.map(cvQ), grotRockMat(1), g); m.castShadow = m.receiveShadow = true; }
  CV.wood = CV.iron = CV.rockA = null;
}
function mineArtStep(dt) {
  if (!MART.floor && !MART.halos) return;
  MART.u.uMineT.value += dt;
  if (MART.halos) for (const o of MART.halos) o.h.material.opacity = 0.48 + 0.07 * Math.sin(MART.u.uMineT.value * 7 + o.sd) * Math.sin(MART.u.uMineT.value * 3.1 + o.sd * 2);
}
