/* ---------- the Whale Grotto's surfaces (Leon 2026-12-13, the Sun Lagoon art pass, step 2: the cave) ----------
   The Grotto (l8, whale.js) was built from flat-painted pieces: a floor of dark blue triangles under a net of caustics,
   and faceted rocks. Beside the remastered island it read as plastic. Two materials now carry the look, the way the
   sand shader carries the beach:
   - the floor (grotFloorMat): tide-worn rock. Rounded cobbles set close (a cell pattern, 0.4 m), dark wet grit in the
     joints, sand drifted into the hollows, glossy puddles that hold the cave's cyan light, and specks of glowing algae
     in the cracks near the pool. Relief tilts the light; it fades with distance and is left out on Low.
   - the rock (grotRockMat): layered stone with strata, lumps that catch the light, a dark wet foot with a sheen where
     the spray reaches, pale dry tops and a little green on the ledges facing up.
   Both chain MAT's own shader patch first (the world curve and the island's light), like wgBodyMat, and both read the
   island's pigment noise (cinema.js), so they only run on the cinema path; ?art=previous and ?render=classic keep the
   old pieces. */
/* var, not const: the Grotto can be filled before this file has run (a save that already has it), so these must not be in
   the temporal dead zone; grotOn() says no until the cinema pass is ready */
var GROT = { ready: 1, u: { uGrotT: { value: 0 }, uGrotLv: { value: 2 } } };
function grotOn() { return !!(GROT && GROT.ready) && islandCinema && new URLSearchParams(location.search).get('art') !== 'previous'; }
/* world position for the fragment shader, taken before the world curve bends it */
function grotVert(sh) {
  sh.vertexShader = 'varying vec3 vGrotW;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvGrotW = (modelMatrix * vec4(transformed, 1.)).xyz;');
}
function grotChain(sh, r) { if (typeof MAT.onBeforeCompile === 'function') MAT.onBeforeCompile.call(MAT, sh, r); sh.uniforms.uPigment = cinema.pigment; Object.assign(sh.uniforms, GROT.u); }
const GROT_HEAD = 'uniform sampler2D uPigment; uniform float uGrotT, uGrotLv; varying vec3 vGrotW;\n';
const GROT_CELL = `
  /* the nearest two cell centres: x = distance to the nearest, y = to the second, zw = the nearest cell's id */
  vec4 grotCell(vec2 p) {
    vec2 ip = floor(p), fp = fract(p); float d1 = 8., d2 = 8.; vec2 id = vec2(0.);
    for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
      vec2 g = vec2(float(i), float(j)), o = fract(sin(vec2(dot(ip + g, vec2(127.1, 311.7)), dot(ip + g, vec2(269.5, 183.3)))) * 43758.5453);
      o = .5 + .38 * (o - .5) * 2.; vec2 r = g + o - fp; float d = dot(r, r);
      if (d < d1) { d2 = d1; d1 = d; id = ip + g; } else if (d < d2) d2 = d;
    }
    return vec4(sqrt(d1), sqrt(d2), id);
  }
  float grotHash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 15731.743); }
`;
function grotMat(base, fn) {
  if (!grotOn()) return MAT;
  const m = islandSpecial(new T.MeshStandardMaterial({ vertexColors: true, roughness: base.roughness, metalness: 0 }),'stone');
  m.onBeforeCompile = function (sh, r) { grotChain(sh, r); grotVert(sh); fn(sh); };
  m.customProgramCacheKey = () => base.key; return m;
}
/* the floor */
function grotFloorMat() {
  if (!grotOn()) return MAT;
  if (GROT.floor) return GROT.floor;
  return (GROT.floor = grotMat({ roughness: 0.82, key: 'grotFloor' }, (sh) => {
    const nm = '#include <normal_fragment_maps>', rm = '#include <roughnessmap_fragment>', em = '#include <emissivemap_fragment>';
    if (sh.fragmentShader.indexOf(nm) < 0 || sh.fragmentShader.indexOf(rm) < 0 || sh.fragmentShader.indexOf(em) < 0) { console.warn('grotto: floor shader changed, left plain'); return; }
    sh.fragmentShader = GROT_HEAD + GROT_CELL + sh.fragmentShader
      .replace(rm, rm + `
      vec2 grotTilt = vec2(0.); float grotWet = 0., grotGlow = 0.;
      {
        vec2 w = vGrotW.xz; float far = length(vViewPosition), rel = uGrotLv > .5 ? 1. - smoothstep(14., 30., far) : 0.;
        vec4 pg = texture2D(uPigment, w * .045), pf = texture2D(uPigment, w * .19);
        /* bedrock shelves: broad slabs (1.4 m) split by thin dark cracks, each slab gently undulating */
        vec4 c = grotCell(w / 1.4 + (pg.rg - .5) * .8);
        float crack = 1. - smoothstep(.015, .05, c.y - c.x);
        float tone = grotHash(c.zw);
        vec3 rock = mix(vec3(.2, .26, .3), vec3(.22, .29, .27), step(.55, tone));
        float und = pg.b * .6 + pf.r * .4;                 /* the slab's swell: higher reads lighter */
        rock *= .7 + .5 * und;
        /* pits and worn hollows */
        float pit = smoothstep(.72, .9, pf.a) * smoothstep(.4, .6, pf.g);
        rock *= 1. - .35 * pit;
        /* loose stones lying on the shelf: a fine cell pattern, only some cells hold a stone */
        vec4 s2 = grotCell(w / .16 + (pf.gb - .5) * .7);   /* pushed about, so the stones come out lumpy, not round */
        float hasS = step(.86, grotHash(s2.zw + 11.)) * (1. - smoothstep(.55, .8, pg.b)), sr = .16 + .26 * grotHash(s2.zw + 2.);
        float st = hasS * (1. - smoothstep(sr - .06, sr, s2.x)), dome = st * (1. - s2.x / sr);
        vec3 pebble = mix(vec3(.22, .27, .3), vec3(.38, .37, .34), grotHash(s2.zw + 5.)) * (.55 + .8 * dome);
        float shade = hasS * smoothstep(sr - .02, sr + .04, s2.x) * (1. - smoothstep(sr + .04, sr + .16, s2.x)); /* a dark ring round each stone */
        float stone = 1. - crack;
        float sandy = smoothstep(.62, .76, pg.b);              /* sand drifted into the low places */
        vec3 sand = vec3(.47, .44, .37) * (.85 + .3 * pf.a);
        vec3 col = mix(rock, vec3(.04, .05, .055), crack);
        col *= 1. - .3 * shade;
        col = mix(col, sand, sandy * (1. - crack));
        col = mix(col, pebble, st);
        /* puddles: flat, dark, glossy, holding the glow */
        float pud = smoothstep(.6, .66, pg.g * .8 + pg.r * .35 - vGrotW.y * 2.);
        grotWet = max(pud, crack * .6);
        col = mix(col, col * .55 + vec3(.0, .05, .07), pud);
        /* the floor near the pool: wetter, darker */
        grotWet = max(grotWet, smoothstep(.03, -.2, vGrotW.y));
        diffuseColor.rgb = mix(diffuseColor.rgb, col, .92);
        roughnessFactor = mix(${islandCoats ? 'roughnessFactor - .02' : '.78'} - .25 * und - .2 * dome, .14, grotWet);
        /* glowing algae: specks in the joints that breathe slowly */
        float sp = step(.93, grotHash(floor(w * 22.))) * max(crack, pit) * smoothstep(.35, .7, pg.r);
        grotGlow = sp * (.55 + .45 * sin(uGrotT * 1.3 + grotHash(floor(w * 22.) + 3.) * 6.28));
        /* relief: the slabs' swell, a fine grain, and the loose stones */
        grotTilt = ((pf.rg - .5) * .5 + (pg.rg - .5) * .6) * rel * (1. - pud) + (pf.ba - .5) * dome * .8 * rel;
      }`)
      .replace(nm, 'normal = normalize(normal + mat3(viewMatrix) * vec3(grotTilt.x, 0., grotTilt.y));\n' + nm)
      .replace(em, em + '\ntotalEmissiveRadiance += vec3(.25, .95, .85) * grotGlow * 1.6 + vec3(.02, .08, .09) * grotWet * .6;');
    stoneDamp(sh, stoneFall);
  }));
}
/* the rock */
function grotRockMat(mine) {
  if (!grotOn()) return MAT;
  const slot = mine ? 'rockMine' : 'rock';
  if (GROT[slot]) return GROT[slot];
  /* the mine's dry rock (mine = 1): dust on the ledges instead of algae, violet veins instead of sea-green */
  const ledge = mine ? 'col * 1.55 + vec3(.03, .03, .05)' : 'vec3(.2, .34, .26)', veinC = mine ? 'vec3(.62, .45, .95)' : 'vec3(.5, .9, .88)', wet = mine ? '.5' : '.35', strata = mine ? '.05' : '.16';
  return (GROT[slot] = grotMat({ roughness: 0.88, key: mine ? 'grotRockMine' : 'grotRock' }, (sh) => {
    const nm = '#include <normal_fragment_maps>', rm = '#include <roughnessmap_fragment>';
    if (sh.fragmentShader.indexOf(nm) < 0 || sh.fragmentShader.indexOf(rm) < 0) { console.warn('grotto: rock shader changed, left plain'); return; }
    sh.fragmentShader = GROT_HEAD + sh.fragmentShader
      .replace(rm, rm + `
      vec3 grotTiltR = vec3(0.);
      {
        vec3 p = vGrotW; float far = length(vViewPosition), rel = uGrotLv > .5 ? 1. - smoothstep(16., 34., far) : 0.;
        vec4 a = texture2D(uPigment, p.xz * .11 + p.y * vec2(.07, -.05)), b = texture2D(uPigment, vec2(p.x + p.z, p.y) * .23);
        /* strata: tilted bands, wavering */
        float band = sin(p.y * 7.5 + (p.x - p.z) * .9 + a.r * 5.);
        float strat = smoothstep(.55, .95, band);
        vec3 wn = inverseTransformDirection(normalize(vNormal), viewMatrix);
        vec3 col = diffuseColor.rgb * (.78 + .38 * a.g + .14 * b.b) * (1. - ${strata} * strat);
        col = mix(col, col * vec3(1.35, 1.3, 1.22), smoothstep(.25, .9, p.y / 3.2) * .45 * (.5 + .5 * a.b)); /* pale, dry above */
        float foot = 1. - smoothstep(.1, .7, p.y);              /* the wet foot */
        col *= 1. - ${wet} * foot;
        float up = smoothstep(.55, .85, wn.y) * smoothstep(.45, .7, a.r);
        col = mix(col, ${ledge} * (.8 + .4 * b.a), up * .55);    /* a little green (mine: dust) on the ledges */
        float vein = smoothstep(.975, .995, 1. - abs(sin((p.x * 1.7 + p.y * 2.3 - p.z) * 3. + b.r * 6.)));
        col = mix(col, ${veinC}, vein * ${mine ? '.12' : '.35'} * smoothstep(.4, .6, a.b));
        ${mine ? 'col = mix(col, vec3(.2, .27, .15) * (.8 + .5 * b.a), smoothstep(.6, .9, wn.y) * smoothstep(.58, .72, a.g) * .6); /* moss on a few tops */' : ''}
        diffuseColor.rgb = col;
        roughnessFactor = mix(${islandCoats ? 'roughnessFactor + .1' : '.9'} - .25 * strat, .28, foot * ${mine ? '.2' : '.85'});
        grotTiltR = (vec3(a.g - .5, (b.r - .5) * .6, a.b - .5) * .55 + vec3(0., cos(p.y * 7.5 + a.r * 5.) * .2 * strat, 0.)) * rel;
      }`)
      .replace(nm, 'normal = normalize(normal + mat3(viewMatrix) * grotTiltR);\n' + nm);
    stoneDamp(sh, mine ? stoneLake : stoneFall);
    if (mine) mineLightPatch(sh, 1); /* lantern and crystal light (mineart.js) */
  }));
}
/* a lumpier rock than wgRock's: more faces and bigger dents, painted plain (the shader does the colour) */
function grotRock(L, x, z, r, h, sd) {
  if (stonePass) {
    const stone = stoneForm(r, sd, true), tint = new T.Color(WG_ROCK[sd % 4]).multiplyScalar(1.12);
    stone.scale(1, h / (1.6*r), 1); stone.translate(x, h*.3, z);
    L.push(fac(stone, () => tint, sd)); return;
  }
  const q = ico(r, 2, sd, r * 0.16); q.scale(1, h / (1.6 * r), 1); q.rotateY(hash(sd, 2) * 6);
  const P = q.attributes.position; /* broad dents, so the outline is not a plain egg */
  for (let i = 0; i < P.count; i++) { const vx = P.getX(i), vy = P.getY(i), vz = P.getZ(i), k = 1 + 0.12 * Math.sin(vx * 4.1 / r + sd) * Math.cos(vz * 3.7 / r + vy * 2.3 / r);
    P.setXYZ(i, vx * k, vy, vz * k); }
  q.computeVertexNormals();
  const base = new T.Color(WG_ROCK[sd % 4]).multiplyScalar(1.12); /* one colour a rock: the shader paints its layers */
  const g = fac(q, () => base, sd); g.translate(x, h * 0.3, z); L.push(g);
}
function grotStep(dt) {
  if (!grotOn()) return;
  GROT.u.uGrotT.value += dt; GROT.u.uGrotLv.value = gfxLow ? 0 : gfxLv;
}
/* the whale's skin: wet and glossy, dappled darker along the back, pale freckles and a few barnacle crusts on the head.
   Read in the whale's own space (it swims, so the pattern must ride with it). */
function grotSkin(m) {
  if (!grotOn()) return m;
  m.roughness = 0.34; m.emissiveIntensity = 0.22; /* less self-glow by day, so the skin's dapples show; the night glow spots stay */
  m.onBeforeCompile = function (sh, r) {
    if (typeof MAT.onBeforeCompile === 'function') MAT.onBeforeCompile.call(MAT, sh, r); sh.uniforms.uPigment = cinema.pigment;
    const rm = '#include <roughnessmap_fragment>';
    if (sh.fragmentShader.indexOf(rm) < 0) { console.warn('grotto: whale skin shader changed, left plain'); return; }
    sh.vertexShader = 'varying vec3 vGrotO;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvGrotO = position;');
    sh.fragmentShader = 'uniform sampler2D uPigment; varying vec3 vGrotO;\n' + GROT_CELL + sh.fragmentShader.replace(rm, rm + `
      {
        vec3 p = vGrotO; vec4 a = texture2D(uPigment, p.zx * vec2(.16, .3) + p.y * .07), b = texture2D(uPigment, p.zy * .45 + p.x * .11);
        float lum = dot(diffuseColor.rgb, vec3(.33));
        float back = smoothstep(-.1, .5, p.y) * (1. - step(.7, lum));      /* the blue back, not the pale belly */
        float dap = smoothstep(.45, .7, a.g * .7 + b.r * .4);
        diffuseColor.rgb *= 1. - .3 * dap * back;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.85, .9, .95), smoothstep(.93, .97, b.a) * back * .6);   /* pale freckles */
        vec4 c = grotCell(p.xz * 9.);
        float crust = step(.82, fract(sin(dot(c.zw, vec2(12.9, 78.2))) * 437.5)) * (1. - smoothstep(.18, .3, c.x)) * smoothstep(1.4, 2.1, p.z) * smoothstep(.1, .4, p.y);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.78, .76, .7) * (.8 + .4 * a.b), crust * .85);           /* barnacles on the head */
        roughnessFactor = mix(.3 + .2 * a.r, .8, crust);
      }`);
  };
  m.customProgramCacheKey = () => 'grotSkin'; return m;
}
