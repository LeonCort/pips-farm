/* ---------- the island's sand (Leon 2026-12-13, the Sun Lagoon art pass; every island's beaches 2026-12-14) ----------
   The lagoon's islets were one flat pale yellow (BIOME_TINT lagoon at 0.9). Now the sand reads at the game's distance:
   warm pale dry sand inland, a muted, more compact ochre band toward the rim, and a narrow darker wet edge where the waves
   reach (the low cliff under every islet counts as wet). The Rock Pools stay cooler and stonier: only damp rims round
   their ponds and shores. Broad wind ripples and fine grains sit on the dry sand; the fine detail fades with distance
   and is skipped on Low.
   2026-12-14 (Leon: "you only did it for the bottom island"): the same sand now lies on every beach in the world. Coral
   Beach is sand all over, like the lagoon. Every other island's sandy rim (the strip and the slope down to the water on
   the home island, the Meadow, the orchard, the Ember island's black sand) gets the same bands, ripples, relief, pebbles
   and shells; the muddy and stony shores (Marsh, Mangroves, Stone, Clay) get the Rock Pools' damp, pebbly look. Snow and
   the caves keep theirs. Only ground whose own colour is sand takes it (not the grass behind a beach, not snow).
   How: the islands' ground is flat (hAt is 0 on all land), so height cannot say how far in from the water a point is.
   A texture over the whole world (SAND.box, the ground's own size) holds, per quarter metre: R metres in from the drawn
   coast (drawSdf), G sand, B stony shore (both blurred over a metre so biomes meet softly; on islands that are not all
   sand they fade out a couple of metres in from the coast). It is painted again a few rows a frame (jobAdd) whenever
   land rises, and the ground shader reads it. Only the island's own ground material is patched (from this game file,
   never the engine), and only on the cinema render path: ?render=classic keeps the old look for comparison, and so does
   ?art=previous. The farm and the zoo do not load this file. */
/* per biome: [sand, stony shore, all over (1) or only near the coast (0)] */
const SAND_KIND = { wood: [1, 0, 0], lagoon: [1, 0, 1], coral: [1, 0, 1], pools: [0, 1, 1], home: [1, 0, 0], rocks: [1, 0, 0], berry: [1, 0, 0], meadow: [1, 0, 0], orchard: [1, 0, 0],
  ember: [1, 0, 0], ash: [1, 0, 0], marsh: [0, 1, 0], mangrove: [0, 1, 0], stone: [0, 1, 0], clay: [0, 1, 0] };
const SAND = { box: [GRX0, GRZ0, GRW, GRH], ppm: 4, tex: null, key: '', job: null, u: { uSandDet: { value: null }, uSand: { value: null }, uSandBox: { value: new T.Vector4() }, uSandLv: { value: 2 } } };
/* the ground's sand takes its numbers from the island finishes: [roughness, gloss when wet, darkening when rained on] */
const SAND_F = (() => { const f = (n, r, g, a) => { const P = islandCoats && islandProfiles[n]; return [P ? P.rough : r, P ? P.gloss : g, P ? P.absorb : a].map((v) => v.toFixed(3)).join(', '); };
  return { sand: f('sand', 0.95, 0.39, 0.26), soil: f('soil', 0.96, 0.37, 0.36) }; })();
const sandOn = islandCinema && new URLSearchParams(location.search).get('art') !== 'previous';
function sandPaintJob() {
  const [x0, z0, w, h] = SAND.box, W = Math.round(w * SAND.ppm), H = Math.round(h * SAND.ppm), D = SAND.tex.image.data;
  const G = new Float32Array(W * H), B = new Float32Array(W * H), F = new Float32Array(W * H);
  return (function* () {
    for (let j = 0; j < H; j++) {
      for (let i = 0; i < W; i++) {
        const x = x0 + (i + 0.5) / SAND.ppm, z = z0 + (j + 0.5) / SAND.ppm, o = j * W + i, d = drawSdf(x, z);
        D[o * 4] = Math.round(clamp(0.25 - d / 4, 0, 1) * 255); /* coast at 0.25, 3 m in at 1, 1 m out at 0 */
        if (d > 1.5) { G[o] = B[o] = F[o] = 0; continue; } /* open sea */
        let a = areaAt(x, z); for (let k = 0; !a && k < 4; k++) a = areaAt(x + [1.2, -1.2, 0, 0][k], z + [0, 0, 1.2, -1.2][k]); /* a cape reaches past its square (as ISLAND.tint) */
        const K = a && !a.cave && SAND_KIND[a.biome]; if (!K) { G[o] = B[o] = F[o] = 0; continue; }
        const f = K[2] ? 1 : clamp((d + 2.4) / 1.4, 0, 1); /* not a sand island: the sand fades out between 1 and 2.4 m in from the coast */
        G[o] = K[0] * f; B[o] = K[1] * f; F[o] = K[2];
      }
      if (j % 24 === 23) yield;
    }
    /* soften the biome edges over about a metre: a box blur along rows, then along columns */
    const r = SAND.ppm >> 1, tmp = new Float32Array(W * H);
    for (const C of [G, B, F]) {
      for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { let s = 0, n = 0; for (let k = -r; k <= r; k++) { const q = i + k; if (q >= 0 && q < W) { s += C[j * W + q]; n++; } } tmp[j * W + i] = s / n; }
      yield;
      for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { let s = 0, n = 0; for (let k = -r; k <= r; k++) { const q = j + k; if (q >= 0 && q < H) { s += tmp[q * W + i]; n++; } } C[j * W + i] = s / n; }
      yield;
    }
    for (let o = 0; o < W * H; o++) { D[o * 4 + 1] = Math.round(G[o] * 255); D[o * 4 + 2] = Math.round(B[o] * 255); D[o * 4 + 3] = Math.round(F[o] * 255); }
    SAND.tex.needsUpdate = true; SAND.job = null;
  })();
}
/* the sand's own surface, drawn once at load: a 256 px tile that covers 1.2 m (about 5 mm a pixel). Leon (2026-12-13) found the
   sand flat beside the grass island: this gives it relief that catches the low sun. R,G the surface's tilt (from a height
   field), B the shade (grains, the dark of small dents) or, on a pebble or shell bit, its tone; A covers pebbles and shells.
   Height: soft lumps + grains, shallow dents (old footprints, rain pits), small pebbles and shell bits set into the sand. */
function sandDetailTex() {
  const N = 256, Hf = new Float32Array(N * N), Bf = new Float32Array(N * N).fill(0.5), Af = new Float32Array(N * N);
  const w = (i) => ((i % N) + N) % N, rnd = (a, b) => hash(a, b);
  /* tileable value noise: a lattice of P cells wrapped over the tile, smoothly blended */
  const noise = (P, sd) => { const out = new Float32Array(N * N), c = N / P;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const fx = x / c, fy = y / c, ix = Math.floor(fx), iy = Math.floor(fy), tx = fx - ix, ty = fy - iy;
      const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty), v = (i, j) => rnd(sd + (i % P) * 131, (j % P) * 71);
      out[y * N + x] = (v(ix, iy) * (1 - sx) + v(ix + 1, iy) * sx) * (1 - sy) + (v(ix, iy + 1) * (1 - sx) + v(ix + 1, iy + 1) * sx) * sy; }
    return out; };
  const n1 = noise(4, 7), n2 = noise(16, 19), n3 = noise(64, 31);
  for (let o = 0; o < N * N; o++) { const g = rnd(o, 91); Hf[o] = (n1[o] - 0.5) * 2.2 + (n2[o] - 0.5) * 0.9 + (n3[o] - 0.5) * 0.45 + (g - 0.5) * 0.35; Bf[o] = 0.5 + (g - 0.5) * 0.28 + (n3[o] - 0.5) * 0.16; }
  const stamp = (cx, cy, r, f) => { for (let y = Math.floor(cy - r - 1); y <= cy + r + 1; y++) for (let x = Math.floor(cx - r - 1); x <= cx + r + 1; x++) { const o = w(y) * N + w(x); f(o, x - cx, y - cy); } };
  /* dents: a soft hollow with a faint raised lip */
  for (let k = 0; k < 6; k++) { const cx = rnd(k, 301) * N, cy = rnd(k, 302) * N, r = 9 + rnd(k, 303) * 11, sq = 0.7 + rnd(k, 304) * 0.5;
    stamp(cx, cy, r * 1.3, (o, dx, dy) => { const q = Math.hypot(dx, dy / sq) / r; if (q < 1.25) { Hf[o] += q < 1 ? -0.9 * (1 - q * q) * (1 - q * q) : 0.22 * Math.sin((q - 1) * 12.5); } }); }
  /* pebbles: rounded, a little flattened, tilted ovals; tone 0-0.65 grey to warm brown */
  for (let k = 0; k < 22; k++) { const cx = rnd(k, 401) * N, cy = rnd(k, 402) * N, r = 2.2 + Math.pow(rnd(k, 403), 2) * 6.5, el = 0.55 + rnd(k, 404) * 0.45, an = rnd(k, 405) * 6.283, ca = Math.cos(an), sa = Math.sin(an), tone = rnd(k, 406) * 0.65;
    stamp(cx, cy, r + 1.5, (o, dx, dy) => { const u = (dx * ca + dy * sa) / r, v = (-dx * sa + dy * ca) / (r * el), q = Math.hypot(u, v);
      if (q < 1.35) { const cov = clamp((1.05 - q) / 0.14, 0, 1); Hf[o] = Hf[o] * (1 - cov) + cov * (0.9 + 2.6 * Math.sqrt(Math.max(0, 1 - q * q)) * Math.min(1, r / 4)); if (q > 0.95 && q < 1.35) Hf[o] -= 0.5 * (1 - Math.abs(q - 1.12) / 0.23); /* the sand tucked round it */
        if (cov > Af[o]) { Af[o] = cov; Bf[o] = tone + (u * 0.12 - v * 0.08) * 0.4; } } }); }
  /* shell bits: little ribbed fans, pale (tone 0.8-1) */
  for (let k = 0; k < 9; k++) { const cx = rnd(k, 501) * N, cy = rnd(k, 502) * N, r = 3.5 + rnd(k, 503) * 4.5, an = rnd(k, 504) * 6.283, br = rnd(k, 505) > 0.5;
    stamp(cx, cy, r + 1, (o, dx, dy) => { const a = Math.atan2(dy, dx) - an, q = Math.hypot(dx, dy) / r, aw = ((a % 6.283) + 9.425) % 6.283 - 3.1416;
      if (q < 1 && Math.abs(aw) < (br ? 0.9 : 1.3)) { const cov = clamp((1 - q) / 0.2, 0, 1) * clamp((1.3 - Math.abs(aw)) / 0.25, 0, 1); Hf[o] += cov * (0.7 + 0.5 * Math.cos(aw * 9)) * (1 - q * 0.5);
        if (cov > Af[o]) { Af[o] = cov; Bf[o] = 0.8 + 0.2 * rnd(k, 506) - 0.06 * (0.5 + 0.5 * Math.cos(aw * 9)); } } }); }
  const D = new Uint8Array(N * N * 4), S = 0.55;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const o = y * N + x, dx = (Hf[y * N + w(x - 1)] - Hf[y * N + w(x + 1)]) * S, dy = (Hf[w(y - 1) * N + x] - Hf[w(y + 1) * N + x]) * S;
    D[o * 4] = Math.round(clamp(0.5 + 0.5 * dx, 0, 1) * 255); D[o * 4 + 1] = Math.round(clamp(0.5 + 0.5 * dy, 0, 1) * 255);
    D[o * 4 + 2] = Math.round(clamp(Bf[o], 0, 1) * 255); D[o * 4 + 3] = Math.round(clamp(Af[o], 0, 1) * 255); }
  const t = new T.DataTexture(D, N, N, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter;
  t.generateMipmaps = true; t.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy()); t.needsUpdate = true; return t;
}
// The map supplies the beach mask and height relative to sea level.
// Keep the grain, shells, wet edge and normal response identical.
function sandSurface(){
  return `
        if (sw > .004) {
          float inl = (sm.r - .25) * 4.;                    /* metres in from the water's edge; below 0 on the cliff */
          vec4 broad = texture2D(uPigment, vGw * .031);      /* r: 8 m swathes, g: 2 m, b: half a metre */
          float edgeW = .3 + .45 * broad.g;                 /* the wet edge is wider in some coves than others */
          float bandW = .7 + 1.1 * broad.r;
          /* a sand island (the lagoon, Coral Beach) is low: its wet edge and compact band follow the coast. Elsewhere the beach is
             a strip on top of a bank: it stays dry and pale up there and only the foot of the bank, at the waterline, is wet */
          float full = sm.a;
          float wet = mix(smoothstep(-.17, -.42, vSandY), max(1. - smoothstep(edgeW * .45, edgeW, inl), smoothstep(-.03, -.32, vSandY)), full);
          float compact = (1. - smoothstep(edgeW, edgeW + bandW, inl)) * mix(.3 + .25 * smoothstep(-.05, -.25, vSandY), 1., full);
          /* steep banks: the painted relief and pebbles would stretch down them, so they fade out there */
          float flatG = smoothstep(.55, .9, (vec4(normalize(vNormal), 0.) * viewMatrix).y);
          vec3 base = diffuseColor.rgb;
          /* dry: pale and warm, broad soft swathes */
          vec3 dry = base * mix(vec3(.965, .955, .93), vec3(1.035, 1.02, .975), broad.b * .6 + broad.r * .4);
          /* wind ripples: low, broad ridges that turn slowly over the islet */
          float ang = .55 + 1.3 * (broad.r - .5);
          vec2 dir = vec2(cos(ang), sin(ang));
          float rp = sin(dot(vGw, dir) * 8.2 + broad.g * 7.);
          float rip = smoothstep(.15, 1., rp) - .5 * smoothstep(-.4, -1., rp);
          float rp2 = sin(dot(vGw, vec2(-dir.y, dir.x) * .55 + dir * .8) * 5.1 + broad.r * 9.);
          rip = mix(rip, smoothstep(.3, 1., rp2), .35) * smoothstep(.18, .62, broad.g + .25 * broad.b); /* ripples come and go in patches, crossed by a second set */
          dry *= 1. + (.04 * rip - .01) * (1. - compact) * (.5 + .5 * broad.b);
          vec3 c = mix(dry, base * vec3(.87, .76, .6), compact * (.6 + .25 * broad.b));
          c = mix(c, base * vec3(.55, .5, .44), wet * .94);
          /* fine grains up close (full and ultra) */
          float near = uSandLv > .5 ? 1. - smoothstep(6., 15., length(vViewPosition)) : 0.;
          vec4 fine = texture2D(uPigment, vGw * .081);
          c *= 1. + (fine.a - .5) * near * (.085 - .035 * wet) + (fine.b - .5) * near * .05;
          /* the sand's surface up close: lumps, dents, grains, pebbles and shell bits set into it (two scales, turned, so the
             tile does not repeat), fading out by 30 m. Wet sand is smoother; pebbles gather toward the waterline and patchily inland */
          float rel = (uSandLv > .5 ? 1. - smoothstep(16., 32., length(vViewPosition)) : 0.) * mix(.25, 1., flatG);
          vec4 d1 = texture2D(uSandDet, vGw / 1.2), d2 = texture2D(uSandDet, mat2(.8, -.6, .6, .8) * vGw / 2.7 + .37);
          vec2 dn = (d1.rg - .5) * 2. + (d2.rg - .5) * 1.4;
          c *= 1. + ((d1.b - .5) * (1. - d1.a) * .5 + (d2.b - .5) * (1. - d2.a) * .3) * rel;
          vec4 clu = texture2D(uPigment, vGw * .11); /* pebbles come in drifts, a metre or two across */
          float pk1 = d1.a * smoothstep(.55, .85, clu.g * .8 + broad.b * .3 + .35 * compact + .3 * wet + .4 * poolS), pk2 = d2.a * smoothstep(.62, .9, clu.r * .7 + broad.g * .3 + .3 * wet + .3 * poolS);
          vec3 tn1 = d1.b > .72 ? base * vec3(1.06, .98, 1.) + .04 : base * mix(vec3(.5, .52, .56), vec3(.78, .62, .48), smoothstep(.15, .6, d1.b));
          vec3 tn2 = d2.b > .72 ? base * vec3(1.06, .98, 1.) + .04 : base * mix(vec3(.46, .48, .52), vec3(.74, .6, .47), smoothstep(.15, .6, d2.b));
          c = mix(c, tn1 * mix(1., .72, wet), pk1 * rel * flatG); c = mix(c, tn2 * mix(1., .72, wet), pk2 * rel * flatG);
          dn *= mix(1., .45, wet * (1. - max(pk1, pk2)));
          /* the Rock Pools: cooler grey-green ground kept, damp dark rims, a few lighter salt-dry stones */
          vec3 pc = base * mix(vec3(.93, .96, .98), vec3(1.), broad.g) * (1. + (fine.b - .5) * .16 * (uSandLv > .5 ? 1. : 0.));
          pc = mix(pc, pc * vec3(.6, .62, .62), wet * .85);
          c = mix(c, pc, poolS / max(sw, .001));
          diffuseColor.rgb = mix(base, c, sw);
          /* the island finishes (foundation.js): sand on the beaches, soil on the stony and muddy shores; waves wet the edge
             (wet), and rain (uSandFilm, the finishes' shared wetness) glosses and darkens it all as it does every other surface */
          vec3 sF = mix(vec3(${SAND_F.sand}), vec3(${SAND_F.soil}), poolS / max(sw, .001)); /* rough, rain gloss, rain darkening */
          diffuseColor.rgb *= 1. - sw * uSandFilm.x * sF.z * (1. - wet);
          roughnessFactor = mix(roughnessFactor, max(.14, mix(sF.x, sF.x - sF.y, max(wet, uSandFilm.x))), sw);
          /* the ripples catch the low sun a little (normal tilt, not on Low) */
          if (uSandLv > .5) sandTilt = vec2(dir.x, dir.y) * cos(dot(vGw, dir) * 8.2 + broad.g * 7.) * (1. - compact) * lagS * sw * .1 + dn * rel * sw * .5;
        }
`;
}
if (sandOn) {
  const [x0, z0, w, h] = SAND.box, W = Math.round(w * SAND.ppm), H = Math.round(h * SAND.ppm);
  SAND.tex = new T.DataTexture(new Uint8Array(W * H * 4), W, H, T.RGBAFormat);
  SAND.tex.magFilter = SAND.tex.minFilter = T.LinearFilter; SAND.tex.generateMipmaps = false; SAND.tex.flipY = false;
  SAND.u.uSand.value = SAND.tex; SAND.u.uSandDet.value = sandDetailTex(); SAND.u.uSandBox.value.set(x0, z0, w, h);
  const gm = ground.material, prev = gm.onBeforeCompile;
  gm.onBeforeCompile = (sh, r) => {
    prev(sh, r); Object.assign(sh.uniforms, SAND.u); sh.uniforms.uSandFilm = islandCoats ? islandFilm : { value: new T.Vector2(0, 0) };
    const at = '#include <roughnessmap_fragment>';
    if (sh.fragmentShader.indexOf(at) < 0 || sh.fragmentShader.indexOf('uniform sampler2D uPigment') < 0 || sh.fragmentShader.indexOf('varying vec2 vGw') < 0) { console.warn('sand: ground shader changed, lagoon sand left as it was'); return; }
    sh.vertexShader = 'varying float vSandY;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvSandY = position.y;');
    const nm = '#include <normal_fragment_maps>';
    if (sh.fragmentShader.indexOf(nm) < 0) { console.warn('sand: ground shader changed (normals)'); return; }
    sh.fragmentShader = 'uniform sampler2D uSand, uSandDet; uniform vec4 uSandBox; uniform float uSandLv; uniform vec2 uSandFilm; varying float vSandY;\n' + sh.fragmentShader.replace(nm, 'normal = normalize(normal + mat3(viewMatrix) * vec3(sandTilt.x, 0., sandTilt.y));\n' + nm).replace(at, at + `
      vec2 sandTilt = vec2(0.);
      {
        vec2 suv = (vGw - uSandBox.xy) / uSandBox.zw;
        vec4 sm = texture2D(uSand, clamp(suv, 0., 1.)) * step(0., suv.x) * step(suv.x, 1.) * step(0., suv.y) * step(suv.y, 1.);
        /* only ground whose own colour is sand or shore: not grass (green over red), not snow (bright and grey) */
        float sGrass = smoothstep(.025, .16, vColor.g - vColor.r), sSnow = smoothstep(.72, .85, dot(vColor, vec3(.3, .55, .15))) * (1. - smoothstep(.06, .14, vColor.r - vColor.b));
        float lagS = sm.g, poolS = sm.b, sw = max(lagS, poolS) * smoothstep(-.8, -.5, vSandY) * (1. - sGrass) * (1. - sSnow);
        ${sandSurface()}
      }`);
  };
  gm.needsUpdate = true;
  jobRun(sandPaintJob()); SAND.key = sandKey();
}
function sandKey() { let n = 0, h = 0; for (let k = 0; k < AREAS.length; k++) if (HAS[AREAS[k].id]) { n++; h = (h * 31 + k) % 1000003; } return n + ':' + h; } /* which land has risen */
/* every frame: the detail level, and a fresh paint (spread over frames) when an islet has risen */
function sandStep() {
  if (!sandOn) return;
  sandNearStep();
  SAND.u.uSandLv.value = gfxLow ? 0 : gfxLv;
  const k = sandKey(); if (k !== SAND.key && !SAND.job) { SAND.key = k; SAND.job = sandPaintJob(); jobAdd(SAND.job); }
}
/* ---------- small 3D things on the sand round Pip (Full and Ultra) ----------
   The relief above is painted; up close the beach also needs a few real shapes that stand up and cast a speck of shadow:
   pebbles in drifts, shell bits toward the waterline, and tufts of dune grass on the dry sand inland. Only the ground
   round Pip gets them (9 m on Ultra, 6 m on Full), placed again when Pip moves a metre, from fixed hashes so a spot always
   holds the same things. Five instanced meshes: five draws. Nothing here can be touched or collected. */
let sandNearW = null;
function sandNearInit() {
  /* no instance colours (three r128 keeps one program per material and crashes when instanced meshes on it differ in
     that); the pebbles come in three baked tones instead */
  /* own material clones, each with its island finish (pebbles stone, shells shell, tufts grass), and listed with the
     scatter materials so rain glosses and darkens them like the rest (islandWeather); their own names keep
     islandScatterFinish from handing them to other meshes */
  const fin = (n) => { const m = islandSpecial(MAT.clone(), n); if (islandCoats) islandScatterMats.push({ m, p: islandProfiles[n], name: 'sand-' + n }); return m; };
  const mat = fin('stone'), mat2 = fin('grass'), shellMat = islandCoats ? fin('shell') : mat; mat2.side = T.DoubleSide;
  const mk = (geo, n, cap) => { const m = new T.InstancedMesh(geo, n === 'grass' ? mat2 : n === 'shell' ? shellMat : mat, cap); m.name = 'Sand ' + n; m.count = 0; m.frustumCulled = false; m.receiveShadow = true; m.castShadow = n !== 'grass';
    m.instanceMatrix.setUsage(T.DynamicDrawUsage); sc.add(m); return m; };
  const peb = ico(1, 1, 7301, 0.1); peb.scale(1.2, 0.55, 1); peb.translate(0, 0.12, 0);
  const pebG = (c) => fac(peb.clone(), (x, y, z, i) => new T.Color(c).multiplyScalar(0.78 + 0.22 * clamp(y * 1.6 + 0.2, 0, 1) + (hash(i, 7302) - 0.5) * 0.06), 7301);
  const shG = fac(shoreCockle(1, 7311), (x, y, z, i) => new T.Color('#f4e6d6').multiplyScalar(0.84 + 0.16 * clamp(y * 1.8, 0, 1) + (hash(i, 7312) - 0.5) * 0.08), 7311);
  /* a tuft: sixteen narrow blades bowing out, straw at the tips */
  const P = [], CL = [], b0 = new T.Color('#86a24c'), b1 = new T.Color('#e0d494');
  for (let k = 0; k < 16; k++) { const a = k * 2.4 + hash(k, 7321) * 0.6, ux = Math.cos(a), uz = Math.sin(a), h = 0.5 + hash(k, 7322) * 0.5, lean = 0.12 + hash(k, 7323) * 0.38, w = 0.04;
    const pt = (t) => [ux * (0.03 + lean * t * t), h * (t - 0.18 * t * t), uz * (0.03 + lean * t * t)];
    for (let s = 0; s < 3; s++) { const t0 = s / 3, t1 = (s + 1) / 3, A = pt(t0), B = pt(t1), w0 = w * (1 - t0 * 0.85), w1 = w * (1 - t1 * 0.85), sx = -uz, sz = ux;
      const a0 = [A[0] + sx * w0, A[1], A[2] + sz * w0], a1 = [A[0] - sx * w0, A[1], A[2] - sz * w0], c0 = [B[0] + sx * w1, B[1], B[2] + sz * w1], c1 = [B[0] - sx * w1, B[1], B[2] - sz * w1];
      P.push(...a0, ...a1, ...c0, ...a1, ...c1, ...c0); CL.push(b0.clone().lerp(b1, t0 * 0.9), b0.clone().lerp(b1, t1 * 0.9)); } }
  const tq = new T.BufferGeometry(); tq.setAttribute('position', new T.Float32BufferAttribute(P, 3));
  const grG = fac(tq, (x, y, z, i) => CL[i], 7320);
  return { pebs: [mk(pebG('#b4b0a6'), 'peb', 300), mk(pebG('#a89a86'), 'peb', 300), mk(pebG('#cfc7b8'), 'peb', 300)], shell: mk(shG, 'shell', 160), grass: mk(grG, 'grass', 220), pose: new T.Object3D(), x: 1e9, z: 1e9, lv: -1, key: '' };
}
function sandNearPut(m, w, x, y, z, a, sx, sy, sz, tilt) {
  if (m.count >= m.instanceMatrix.count) return;
  w.pose.position.set(x, y, z); w.pose.rotation.set(tilt || 0, a, (tilt || 0) * 0.6); w.pose.scale.set(sx, sy, sz); w.pose.updateMatrix(); m.setMatrixAt(m.count++, w.pose.matrix);
}
function sandNearScatter(w, px, pz) {
  const R = gfxLv === 2 ? 9 : 6, C = 0.55, ms = [...w.pebs, w.shell, w.grass]; for (const m of ms) m.count = 0;
  for (let i = Math.floor((px - R) / C); i <= Math.ceil((px + R) / C); i++) for (let j = Math.floor((pz - R) / C); j <= Math.ceil((pz + R) / C); j++) {
    const h0 = hash(i * 37 + 11, j * 53 + 7); if (h0 > 0.42) continue;
    const x = (i + hash(i, j + 7331)) * C, z = (j + hash(i + 7332, j)) * C; if (Math.hypot(x - px, z - pz) > R) continue;
    const A = areaAt(x, z), K = A && SAND_KIND[A.biome]; if (!K || A.secret || A.blow || A.cave || !HAS[A.id]) continue;
    const d = drawSdf(x, z); if (d > -0.15 || (!K[2] && d < -0.5)) continue; /* islands that are not all sand: only their beach strip */
    /* drifts: a 3 m patch noise decides what lives here */
    const ci = Math.floor(x / 3), cj = Math.floor(z / 3), patch = hash(ci * 13 + 5, cj * 17 + 3), pools = !!K[1];
    if (d < -1.6 && K[2] && !pools && patch > 0.55 && h0 < 0.2) { if (!shoreOk(A, x, z, d)) continue;
      for (let k = 0; k < 3; k++) { const u = x + (hash(i + k, j + 7330) - 0.5) * 0.5, v = z + (hash(i, j + k + 7329) - 0.5) * 0.5, s = (0.34 + hash(i + k, j + 7334) * 0.26) * (k ? 0.75 : 1);
        sandNearPut(w.grass, w, u, hAt(u, v), v, hash(i + k, j + 7335) * 6.283, s, s * (0.8 + hash(i + k, j + 7336) * 0.5), s); } continue; }
    const shore = d > -1.4, dense = shore || pools || patch > 0.6; if (!dense && h0 > 0.12) continue;
    if (!shoreOk(A, x, z, d)) continue;
    const n = 1 + Math.floor(hash(i, j + 7337) * (dense ? 4 : 2));
    for (let k = 0; k < n; k++) { const a = hash(i * 3 + k, j + 7338) * 6.283, rr = hash(i + k, j + 7339) * 0.22, u = x + Math.cos(a) * rr, v = z + Math.sin(a) * rr; if (drawSdf(u, v) > -0.12) continue;
      const y = hAt(u, v);
      if (shore && !pools && hash(i + k, j + 7340) < 0.3) { const r = 0.028 + hash(i + k, j + 7341) * 0.022; sandNearPut(w.shell, w, u, y - r * 0.08, v, a * 3, r, r, r, (hash(i + k, j + 7342) - 0.5) * 0.5); continue; }
      const r = (0.024 + Math.pow(hash(i + k, j + 7343), 2) * (pools ? 0.08 : 0.06)) * (k === 0 ? 1.35 : 1);
      sandNearPut(w.pebs[Math.floor(hash(i + k, j + 7347) * 3)], w, u, y - r * 0.12, v, a * 5, r * (0.9 + hash(i + k, j + 7344) * 0.4), r, r * (0.8 + hash(i + k, j + 7345) * 0.3), (hash(i + k, j + 7346) - 0.5) * 0.3); }
  }
  for (const m of ms) m.instanceMatrix.needsUpdate = true;
}
function sandNearStep() {
  const px = pip.position.x, pz = pip.position.z;
  const on = sandOn && gfxLv > 0 && !inHouse && !inBarn && !inStore && !inCave;
  if (!on) { if (sandNearW) for (const m of sandNearW.all) m.visible = false; return; }
  if (!sandNearW) { sandNearW = sandNearInit(); sandNearW.all = [...sandNearW.pebs, sandNearW.shell, sandNearW.grass]; }
  const w = sandNearW; for (const m of w.all) m.visible = true;
  const x = Math.round(px), z = Math.round(pz);
  if (x !== w.x || z !== w.z || gfxLv !== w.lv || SAND.key !== w.key) { sandNearScatter(w, x, z); Object.assign(w, { x, z, lv: gfxLv, key: SAND.key }); }
}
