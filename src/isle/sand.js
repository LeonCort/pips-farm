/* ---------- Sun Lagoon's sand (Leon 2026-12-13, the Sun Lagoon art pass) ----------
   The lagoon's islets were one flat pale yellow (BIOME_TINT lagoon at 0.9). Now the sand reads at the game's distance:
   warm pale dry sand inland, a muted, more compact ochre band toward the rim, and a narrow darker wet edge where the waves
   reach (the low cliff under every islet counts as wet). The Rock Pools stay cooler and stonier: only damp rims round
   their ponds and shores. Broad wind ripples and fine grains sit on the dry sand; the fine detail fades with distance
   and is skipped on Low.
   How: the islets' ground is flat (hAt is 0 on all land), so height cannot say how far in from the water a point is.
   A small texture over the lagoon (SAND.box) holds, per 1/6 m: R metres in from the drawn coast (drawSdf), G lagoon sand,
   B rock pools (both blurred over a metre so biomes meet softly). It is painted again a few rows a frame (jobAdd)
   whenever an area rises, and the ground shader reads it. Only the island's own ground material is patched (from this
   game file, never the engine), and only on the cinema render path: ?render=classic keeps the old look for comparison,
   and so does ?art=previous. Nothing outside the box (Coral Beach, the Mangroves' green, the farm, the zoo) changes. */
const SAND = { box: [-20, 15, 40, 62], ppm: 6, tex: null, key: '', job: null, u: { uSand: { value: null }, uSandBox: { value: new T.Vector4() }, uSandLv: { value: 2 } } };
const sandOn = islandCinema && new URLSearchParams(location.search).get('art') !== 'previous';
function sandPaintJob() {
  const [x0, z0, w, h] = SAND.box, W = Math.round(w * SAND.ppm), H = Math.round(h * SAND.ppm), D = SAND.tex.image.data;
  const G = new Float32Array(W * H), B = new Float32Array(W * H);
  return (function* () {
    for (let j = 0; j < H; j++) {
      for (let i = 0; i < W; i++) {
        const x = x0 + (i + 0.5) / SAND.ppm, z = z0 + (j + 0.5) / SAND.ppm, o = j * W + i, d = drawSdf(x, z);
        D[o * 4] = Math.round(clamp(0.25 - d / 4, 0, 1) * 255); /* coast at 0.25, 3 m in at 1, 1 m out at 0 */
        let a = areaAt(x, z); for (let k = 0; !a && k < 4; k++) a = areaAt(x + [1.2, -1.2, 0, 0][k], z + [0, 0, 1.2, -1.2][k]); /* a cape reaches past its square (as ISLAND.tint) */
        G[o] = a && a.biome === 'lagoon' ? 1 : 0; B[o] = a && a.biome === 'pools' ? 1 : 0;
      }
      if (j % 24 === 23) yield;
    }
    /* soften the biome edges over about a metre: a box blur along rows, then along columns */
    const r = SAND.ppm >> 1, tmp = new Float32Array(W * H);
    for (const C of [G, B]) {
      for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { let s = 0, n = 0; for (let k = -r; k <= r; k++) { const q = i + k; if (q >= 0 && q < W) { s += C[j * W + q]; n++; } } tmp[j * W + i] = s / n; }
      yield;
      for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { let s = 0, n = 0; for (let k = -r; k <= r; k++) { const q = j + k; if (q >= 0 && q < H) { s += tmp[q * W + i]; n++; } } C[j * W + i] = s / n; }
      yield;
    }
    for (let o = 0; o < W * H; o++) { D[o * 4 + 1] = Math.round(G[o] * 255); D[o * 4 + 2] = Math.round(B[o] * 255); D[o * 4 + 3] = 255; }
    SAND.tex.needsUpdate = true; SAND.job = null;
  })();
}
if (sandOn) {
  const [x0, z0, w, h] = SAND.box, W = Math.round(w * SAND.ppm), H = Math.round(h * SAND.ppm);
  SAND.tex = new T.DataTexture(new Uint8Array(W * H * 4), W, H, T.RGBAFormat);
  SAND.tex.magFilter = SAND.tex.minFilter = T.LinearFilter; SAND.tex.generateMipmaps = false; SAND.tex.flipY = false;
  SAND.u.uSand.value = SAND.tex; SAND.u.uSandBox.value.set(x0, z0, w, h);
  const gm = ground.material, prev = gm.onBeforeCompile;
  gm.onBeforeCompile = (sh, r) => {
    prev(sh, r); Object.assign(sh.uniforms, SAND.u);
    const at = '#include <roughnessmap_fragment>';
    if (sh.fragmentShader.indexOf(at) < 0 || sh.fragmentShader.indexOf('uniform sampler2D uPigment') < 0 || sh.fragmentShader.indexOf('varying vec2 vGw') < 0) { console.warn('sand: ground shader changed, lagoon sand left as it was'); return; }
    sh.vertexShader = 'varying float vSandY;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvSandY = position.y;');
    const nm = '#include <normal_fragment_maps>';
    if (sh.fragmentShader.indexOf(nm) < 0) { console.warn('sand: ground shader changed (normals)'); return; }
    sh.fragmentShader = 'uniform sampler2D uSand; uniform vec4 uSandBox; uniform float uSandLv; varying float vSandY;\n' + sh.fragmentShader.replace(nm, 'normal = normalize(normal + mat3(viewMatrix) * vec3(sandTilt.x, 0., sandTilt.y));\n' + nm).replace(at, at + `
      vec2 sandTilt = vec2(0.);
      {
        vec2 suv = (vGw - uSandBox.xy) / uSandBox.zw;
        vec4 sm = texture2D(uSand, clamp(suv, 0., 1.)) * step(0., suv.x) * step(suv.x, 1.) * step(0., suv.y) * step(suv.y, 1.);
        float lagS = sm.g, poolS = sm.b, sw = max(lagS, poolS) * smoothstep(-.8, -.5, vSandY);
        if (sw > .004) {
          float inl = (sm.r - .25) * 4.;                    /* metres in from the water's edge; below 0 on the cliff */
          vec4 broad = texture2D(uPigment, vGw * .031);      /* r: 8 m swathes, g: 2 m, b: half a metre */
          float edgeW = .3 + .45 * broad.g;                 /* the wet edge is wider in some coves than others */
          float bandW = .7 + 1.1 * broad.r;
          float wet = max(1. - smoothstep(edgeW * .45, edgeW, inl), smoothstep(-.03, -.32, vSandY));
          float compact = 1. - smoothstep(edgeW, edgeW + bandW, inl);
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
          /* the Rock Pools: cooler grey-green ground kept, damp dark rims, a few lighter salt-dry stones */
          vec3 pc = base * mix(vec3(.93, .96, .98), vec3(1.), broad.g) * (1. + (fine.b - .5) * .16 * (uSandLv > .5 ? 1. : 0.));
          pc = mix(pc, pc * vec3(.6, .62, .62), wet * .85);
          c = mix(c, pc, poolS / max(sw, .001));
          diffuseColor.rgb = mix(base, c, sw);
          roughnessFactor = mix(roughnessFactor, mix(.95, .56, wet), sw);
          /* the ripples catch the low sun a little (normal tilt, not on Low) */
          if (uSandLv > .5) sandTilt = vec2(dir.x, dir.y) * cos(dot(vGw, dir) * 8.2 + broad.g * 7.) * (1. - compact) * lagS * sw * .1;
        }
      }`);
  };
  gm.needsUpdate = true;
  jobRun(sandPaintJob()); SAND.key = sandKey();
}
function sandKey() { return AREAS.filter((a) => a.id[0] === 'l' && HAS[a.id]).map((a) => a.id).join() + (HAS.h2 ? 'h' : ''); }
/* every frame: the detail level, and a fresh paint (spread over frames) when an islet has risen */
function sandStep() {
  if (!sandOn) return;
  SAND.u.uSandLv.value = gfxLow ? 0 : gfxLv;
  const k = sandKey(); if (k !== SAND.key && !SAND.job) { SAND.key = k; SAND.job = sandPaintJob(); jobAdd(SAND.job); }
}
