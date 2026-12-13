/* ---------- remaster.js: the island's newer look (Codex, PRs #86-#88), made reusable for any game ----------
   Leon, 2026-12-13: "extend the work that was done by Codex, but also for the Farm game".
   The island keeps its own copy (src/isle/cinema.js, foundation.js, woodland.js); this file holds the same ideas with
   no island names in it, so another game can opt in. Nothing happens at load: a game calls rmInstall(cfg) from one of
   its own files (before batch.js and warm.js compile the materials) and rmStep() once a frame after skyStep.

   What it adds (names prefixed rm / RM):
   - ground: one small generated pigment texture replaces three noise calls per pixel, plus painted grass brush strokes,
     growth tint, a warm worn verge along paths and moving wind crests. All levels (cheaper than before on Low).
   - shelter: a texture under the whole ground with soil, root shade, canopy shade and building contact shade, painted
     from the game's own lists (cfg.crowns = trees, cfg.solids), so nothing is written into shaders.
   - light: warm key, cool fill, green/warm ground bounce on every standard material (all levels); sky reflection and
     open shade under overhangs on Full and Ultra only; a soft highlight shoulder; a gentle grade in the composite pass.
   - grass blades (Full/Ultra 3D grass): tapered and bent blades, the same pigment patches as the ground, staggered ends.
   - plants (Full/Ultra): ferns, moss, clover and flowers round the trees near Pip, on the real ground height (hAt).

   Patches T.ShaderChunk (lights_pars_begin, aomap_fragment, tonemapping_fragment) and T.Material.prototype.onBuild for
   the whole page. Every text patch goes through rmSub, which warns in the game log when its target text is missing. */

const RM = {
  on: false, cfg: null,
  u: { uRM: { value: new T.Vector4() }, uRMKey: { value: new T.Vector3() }, uRMHor: { value: new T.Color() }, uRMZen: { value: new T.Color() },
    uRMYard: { value: new T.Vector3(0, 0, 4) }, uRMWind: { value: new T.Vector4() }, uRMPig: { value: null }, uRMTurf: { value: null }, uRMShelter: { value: null } },
  air: new T.Color('#83bcff'), bounce: new T.Color('#ffbb78'), haze: new T.Color('#9fd2e2'), warm: new T.Color('#ffcd8b'), blue: new T.Color('#8aaff4'),
};
/* a text patch that says so when it no longer matches (AGENTS.md: shader text patches must fail loudly) */
function rmSub(src, find, rep, tag) {
  const hit = typeof find === 'string' ? src.indexOf(find) >= 0 : find.test(src);
  if (!hit) { console.warn('remaster: patch target missing (' + tag + ')'); return src; }
  return src.replace(find, rep);
}

/* ----- textures, made once ----- */
function rmPigment() { /* three octaves of value noise in rgb, fine grain in alpha; tiles */
  const N = 256, data = new Uint8Array(N * N * 4);
  const layer = (x, z, n) => { const a = Math.floor(x), b = Math.floor(z), u = smoothstep(0, 1, x - a), v = smoothstep(0, 1, z - b), h = (i, j) => hash(i % n + 19, j % n + 41);
    return (h(a, b) * (1 - u) + h(a + 1, b) * u) * (1 - v) + (h(a, b + 1) * (1 - u) + h(a + 1, b + 1) * u) * v; };
  for (let i = 0; i < N * N; i++) { const x = (i % N) / N, z = Math.floor(i / N) / N;
    for (let k = 0; k < 3; k++) { const f = 4 << (k * 2); data[4 * i + k] = 255 * (0.67 * layer(x * f, z * f, f) + 0.33 * layer(x * f * 2, z * f * 2, f * 2)); }
    data[4 * i + 3] = 255 * hash(i, 337); }
  const t = new T.DataTexture(data, N, N, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.generateMipmaps = true;
  t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.needsUpdate = true; return t;
}
function rmTurf() { /* grey grass brush strokes on a mid grey tile: brighter = lit blade, darker = the gap between tufts */
  const n = 512, cv = document.createElement('canvas'); cv.width = cv.height = n; const c = cv.getContext('2d');
  c.fillStyle = '#808080'; c.fillRect(0, 0, n, n);
  for (let i = 0; i < 980; i++) {
    const x = n * hash(i, 311), y = n * hash(i, 312), size = 5 + 10 * hash(i, 313), lean = 5 * Math.sin(y * Math.PI * 4 / n) + 6 * hash(i, 314) - 3;
    const dx = x < 24 ? n : x > n - 24 ? -n : 0, dy = y < 24 ? n : y > n - 24 ? -n : 0;
    for (const a of dx ? [0, dx] : [0]) for (const b of dy ? [0, dy] : [0]) {
      c.save(); c.translate(x + a, y + b); c.fillStyle = 'rgba(12,12,12,.42)'; c.beginPath(); c.ellipse(0, 0, size * 0.55, size * 0.21, 0, 0, Math.PI * 2); c.fill();
      for (let j = -1; j <= 1; j++) { const h = size * (1 - 0.33 * Math.abs(j)), tip = lean + j * size * 0.48;
        c.fillStyle = j === 0 ? '#dcdcdc' : j < 0 ? '#606060' : '#acacac'; c.beginPath(); c.moveTo(j * 3 - 2, 0);
        c.quadraticCurveTo(j * 4 - 2, -h * 0.5, tip, -h); c.quadraticCurveTo(j * 4 + 3, -h * 0.48, j * 3 + 2, 0); c.fill(); }
      c.restore(); }
  }
  const t = new T.CanvasTexture(cv); t.wrapS = t.wrapT = T.RepeatWrapping; return t;
}

/* ----- shared GLSL: pigment patches and wind crests, the same on the ground and on the 3D grass ----- */
const RM_WAVE = `
  uniform vec4 uRMWind;
  float rmCrest(vec2 p) { vec2 d = uRMWind.xy; float ph = dot(p, d) * 1.32 - uRMWind.z * 2.15, rip = dot(p, vec2(-d.y, d.x)) * 0.12;
    return uRMWind.w * smoothstep(0.15, 0.98, sin(ph + 0.85 * rip)); }`;
const RM_PAINT = `
  uniform sampler2D uRMPig;
  float rmGrowth(vec3 paint) { return smoothstep(0.29, 0.72, dot(paint, vec3(0.39, 0.48, 0.13))); }
  vec3 rmTint(float growth, float k) { return mix(vec3(1.0), mix(vec3(1.07, 0.96, 0.74), vec3(0.62, 0.86, 0.9), growth), k); }
  float rmTrail(vec2 mask) { return smoothstep(0.025, 0.73, max(mask.x, mask.y)); }`;

/* ----- ground: pigment, brush strokes, verges, shelter ----- */
function rmGround(cfg) {
  const gm = ground.material, prev = gm.onBeforeCompile, tint = (cfg.tint == null ? 0.75 : cfg.tint).toFixed(2);
  gm.onBeforeCompile = (sh, r) => {
    prev.call(gm, sh, r);
    sh.uniforms.uRMPig = RM.u.uRMPig; sh.uniforms.uRMTurf = RM.u.uRMTurf; sh.uniforms.uRMWind = RM.u.uRMWind; sh.uniforms.uRMShelter = RM.u.uRMShelter;
    sh.vertexShader = RM_WAVE + '\nvarying float vRMCrest;\n' + rmSub(sh.vertexShader, '#include <begin_vertex>', '#include <begin_vertex>\nvRMCrest = rmCrest(position.xz);', 'ground crest');
    let f = RM_PAINT + '\nvarying float vRMCrest; uniform sampler2D uRMTurf, uRMShelter;\n' + sh.fragmentShader;
    f = rmSub(f, 'vec4 gmk = texture2D(gMask, vGuv);', 'vec4 rmPaint = texture2D(uRMPig, vGw * 0.076);\nvec4 gmk = texture2D(gMask, vGuv + (rmPaint.gb - 0.5) * vec2(' + (0.31 / GRW).toFixed(5) + ', ' + (0.31 / GRH).toFixed(5) + '));', 'ground mask');
    /* the ground-variety block in rays.js: texture reads instead of per-pixel noise */
    f = rmSub(f, 'gvF(vGw * 0.32)', 'rmPaint.r', 'variety n1'); f = rmSub(f, 'gvF(vGw * 1.15 + 11.0)', 'rmPaint.g', 'variety n2'); f = rmSub(f, 'gvN(vGw * 7.0)', 'rmPaint.b', 'variety n3');
    f = rmSub(f, '#include <roughnessmap_fragment>', `
      vec4 rmSh = texture2D(uRMShelter, vGuv);
      float rmGrass = smoothstep(0.025, 0.16, vColor.g - vColor.r);
      float rmGrow = rmGrowth(rmPaint.rgb), rmWorn = rmTrail(gmk.rg), rmTurfK = rmGrass * (1.0 - rmWorn);
      float rmTuft = texture2D(uRMTurf, vGw * 0.16 + 0.027 * (rmPaint.rg - 0.5)).r - 0.502;
      vec3 rmT = rmTint(rmGrow, ${tint});
      rmT *= 1.0 + rmTuft * vec3(0.7, 0.55, 0.3) * (1.05 - 0.4 * rmGrow);
      rmT *= 1.0 + vRMCrest * vec3(0.32, 0.19, 0.055) * (0.45 + rmPaint.g);
      rmT *= 1.0 - 0.04 * rmGrow;
      diffuseColor.rgb *= mix(vec3(1.0), rmT, rmTurfK);
      float rmVerge = 4.0 * rmWorn * (1.0 - rmWorn) * rmGrass;
      diffuseColor.rgb *= mix(vec3(1.0), vec3(1.08, 0.82, 0.58), rmVerge * (0.55 + 0.35 * rmPaint.b));
      /* shelter: bare soil round trunks and posts, cool root shade, canopy shade by day, contact shade under buildings */
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.43, 0.3, 0.17) * gdt, rmSh.g * (0.32 + 0.45 * rmPaint.b) * (1.0 - gmk.g));
      diffuseColor.rgb *= mix(vec3(1.0), vec3(0.5, 0.63, 0.75), rmSh.r * (0.62 + 0.3 * rmPaint.g));
      diffuseColor.rgb *= mix(vec3(1.0), vec3(0.58, 0.73, 0.92), rmSh.b * (0.6 + 0.3 * smoothstep(0.22, 0.73, rmPaint.b)) * uRM.x);
      diffuseColor.rgb *= mix(vec3(1.0), vec3(0.5, 0.53, 0.62), rmSh.a);
      #include <roughnessmap_fragment>`, 'ground turf');
    sh.fragmentShader = f;
  };
  gm.customProgramCacheKey = () => 'rmGround'; gm.needsUpdate = true;
}

/* shelter texture over the whole ground: r root shade, g soil, b canopy, a building contact. 4 texels a metre. */
const RM_SH = { k: 4, W: 0, H: 0, data: null, tex: null, key: '', tick: 0 };
function rmShelterInit() {
  RM_SH.W = Math.ceil(GRW * RM_SH.k); RM_SH.H = Math.ceil(GRH * RM_SH.k); RM_SH.data = new Uint8Array(RM_SH.W * RM_SH.H * 4);
  const t = new T.DataTexture(RM_SH.data, RM_SH.W, RM_SH.H, T.RGBAFormat); t.minFilter = t.magFilter = T.LinearFilter; RM_SH.tex = t; RM.u.uRMShelter.value = t;
}
function rmStamp(x, z, rx, rz, root, soil, crown, base) {
  const { k, W, H, data } = RM_SH, ix = (x - GRX0) * k, iz = (z - GRZ0) * k;
  for (let j = Math.max(1, Math.floor(iz - rz * k)); j < Math.min(H - 1, iz + rz * k); j++)
    for (let i = Math.max(1, Math.floor(ix - rx * k)); i < Math.min(W - 1, ix + rx * k); i++) {
      const r = ((i + 0.5 - ix) / (k * rx)) ** 2 + ((j + 0.5 - iz) / (k * rz)) ** 2; if (r >= 1) continue; const o = 4 * (i + W * j);
      data[o] = Math.max(data[o], 255 * root * (1 - r) ** 2); data[o + 1] = Math.max(data[o + 1], 255 * soil * (1 - smoothstep(0.04, 0.66, r)));
      data[o + 2] = Math.max(data[o + 2], 255 * crown * (1 - smoothstep(0.04, 1, r))); data[o + 3] = Math.max(data[o + 3], 255 * base * (1 - smoothstep(0.16, 1, r)));
    }
}
function rmShelter() { /* repaint only when the lists change (a tree bought, a building placed) */
  const crowns = RM.cfg.crowns ? RM.cfg.crowns() : [], solids = RM.cfg.solids ? RM.cfg.solids() : [];
  const key = crowns.map((t) => t.x.toFixed(1) + t.z.toFixed(1)).join() + '|' + solids.map((s) => s.x.toFixed(1) + s.z.toFixed(1) + s.r.toFixed(1)).join();
  if (key === RM_SH.key) return; RM_SH.key = key; RM_SH.data.fill(0);
  crowns.forEach((t) => { const r = t.r || 1; rmStamp(t.x, t.z, 1.5 * r, 1.4 * r, 0.75, 0); rmStamp(t.x, t.z, 0.6 * r, 0.56 * r, 1, 0.9); rmStamp(t.x, t.z, 2.3 * r, 2.1 * r, 0, 0, 0.85); });
  solids.forEach((s) => { rmStamp(s.x, s.z, s.r * 1.45 + 0.15, s.r * 1.35 + 0.15, 0, 0, 0, 0.7); });
  RM_SH.tex.needsUpdate = true;
}

/* ----- light, in every standard material ----- */
const RM_LIGHT = `
  #ifdef STANDARD
  if (uRM.w > 0.0) {
    vec3 wp = cameraPosition - (vec4(vViewPosition, 0.0) * viewMatrix).xyz;
    vec3 wn = (vec4(normal, 0.0) * viewMatrix).xyz;
    float low = 1.0 - smoothstep(0.0, 1.8, wp.y);
    float yard = 1.0 - smoothstep(uRMYard.z * 0.55, uRMYard.z, length(wp.xz - uRMYard.xy));
    vec3 bounce = mix(vec3(0.32, 0.54, 0.27), vec3(0.98, 0.62, 0.32), yard);
    reflectedLight.indirectDiffuse += diffuseColor.rgb * bounce * (0.05 + 0.17 * low) * (1.0 - max(0.0, wn.y)) * uRM.x;
    if (uRM.y > 0.5) { /* Full and Ultra: sky in polished things, cool open shade where the sun does not reach */
      vec3 eye = normalize(cameraPosition - wp), ray = reflect(-eye, wn);
      float polish = 1.0 - clamp(roughnessFactor, 0.0, 1.0), rim = 1.0 - clamp(dot(eye, wn), 0.0, 1.0);
      vec3 skyFill = mix(uRMHor, uRMZen, smoothstep(0.0, 0.82, ray.y)), env = mix(bounce * 0.43, skyFill, smoothstep(-0.32, 0.19, ray.y));
      float glint = max(0.0, dot(ray, uRMKey)); glint *= glint; glint *= glint; glint *= glint;
      reflectedLight.indirectSpecular += mix(vec3(1.0), diffuseColor.rgb, metalnessFactor) * polish * (0.26 + 0.74 * uRM.x)
        * (env * (0.11 + 0.45 * metalnessFactor + 0.2 * rim * rim) + glint * glint * polish * 0.4);
      float shade = 1.0 - smoothstep(-0.3, 0.65, dot(wn, uRMKey));
      reflectedLight.indirectDiffuse += diffuseColor.rgb * uRM.x * shade * mix(bounce * 0.12, vec3(0.04, 0.085, 0.15), smoothstep(0.0, 1.6, wp.y));
    }
  }
  #endif
`;
function rmLight() {
  const ch = T.ShaderChunk, onBuild0 = T.Material.prototype.onBuild;
  T.Material.prototype.onBuild = function (p, r) { onBuild0.call(this, p, r); if (p && p.uniforms) Object.assign(p.uniforms, RM.u); };
  ch.lights_pars_begin += '\nuniform vec4 uRM; uniform vec3 uRMKey, uRMHor, uRMZen, uRMYard;\n';
  ch.aomap_fragment += RM_LIGHT;
  ch.tonemapping_fragment += `
    #ifdef STANDARD
    if (uRM.w > 0.0) { vec3 hi = max(gl_FragColor.rgb - 0.72, vec3(0.0)); gl_FragColor.rgb += hi / (1.0 + hi * 2.85) - hi; }
    #endif`;
}
/* a gentle grade inside the existing composite pass (High and Ultra only; the HUD keeps its colours) */
function rmGrade() {
  fxComp.fragmentShader = rmSub(fxComp.fragmentShader, 'if (uDbg > 0.5)', `
    if (uGrade > 0.0 && uRM.w > 0.5) {
      float y = clamp(lum(c), 0.0, 1.0), mid = 4.0 * y * (1.0 - y);
      c = mix(vec3(y), c, 0.96) + mid * (vec3(-0.018, 0.008, 0.036) * (1.0 - smoothstep(0.1, 0.56, y)) + vec3(0.04, 0.013, -0.024) * smoothstep(0.31, 0.85, y));
      c += mid * (y - 0.42) * 0.11 * (1.0 - uRM.z);
      c = mix(c, vec3(1.0), smoothstep(0.82, 1.0, y) * 0.045);
    }
    if (uDbg > 0.5)`, 'grade');
  fxComp.fragmentShader = 'uniform vec4 uRM;\n' + fxComp.fragmentShader; fxComp.uniforms.uRM = RM.u.uRM; fxComp.needsUpdate = true;
}

/* ----- 3D grass (Full/Ultra): tapered blades, the ground's pigment patches, staggered ends ----- */
function rmGrass() {
  if (typeof grBuild !== 'function') return;
  const grOrig = grBuild;
  grBuild = function (dens) {
    grOrig(dens); if (!GR.mesh) return;
    const mat = GR.mesh.material, compile = mat.onBeforeCompile, pos = GR.mesh.geometry.attributes.position;
    if (pos && pos.count === 15) for (let b = 0; b < 3; b++) { const s = b * 5, tip = s + 4; /* narrow the upper blade towards its tip */
      for (let j = s; j < tip; j++) { const w = j < s + 2 ? 1.02 : 0.68; pos.setX(j, pos.getX(tip) + (pos.getX(j) - pos.getX(tip)) * w); pos.setZ(j, pos.getZ(tip) + (pos.getZ(j) - pos.getZ(tip)) * w); } }
    mat.onBeforeCompile = (sh, r) => {
      compile.call(mat, sh, r); sh.uniforms.uRMWind = RM.u.uRMWind; sh.uniforms.uRMPig = RM.u.uRMPig;
      let v = RM_WAVE + '\n' + RM_PAINT + '\n' + sh.vertexShader;
      v = rmSub(v, 'vec4 gmk = texture2D(gMask, guv);', 'vec3 rmP = texture2D(uRMPig, groot * 0.076).rgb; float rmG = rmGrowth(rmP);\nvec4 gmk = texture2D(gMask, guv + (rmP.gb - 0.5) * vec2(' + (0.31 / GRW).toFixed(5) + ', ' + (0.31 / GRH).toFixed(5) + '));', 'grass mask');
      v = rmSub(v, 'float gh = uGH', 'float rmEnd = min(uGFade.y, 5.8 + 12.8 * fract(aI.z * 17.0));\n        float gh = uGH', 'grass ends');
      v = rmSub(v, 'smoothstep(uGFade.x, uGFade.y, length(groot - gc))', 'smoothstep(min(uGFade.x, rmEnd - 2.2), rmEnd, length(groot - gc))', 'grass fade');
      v = rmSub(v, 'vColor.rgb *= gtx.rgb', 'gh *= mix(0.86, 1.24, rmG) * (0.86 + 0.3 * fract(aI.z * 7.0)); vColor.rgb *= rmTint(rmG, 0.7);\n        vColor.rgb *= gtx.rgb', 'grass growth');
      v = rmSub(v, 'float gt = position.y;', 'float gt = position.y; gp += gr * vec2(0.074, -0.056) * gt * gt * min(1.0, gh * 5.0); vColor.rgb *= mix(vec3(0.97, 0.98, 0.93), vec3(1.22, 1.12, 0.94), gt);', 'grass bend');
      v = rmSub(v, '0.45 + 0.55 * sin(dot(groot, gw) * 0.75 - uGT * 2.3 + aI.z * 1.5)', '0.24 + 1.08 * rmCrest(groot)', 'grass wind');
      sh.vertexShader = v;
    };
    mat.customProgramCacheKey = () => 'rmTurf'; mat.needsUpdate = true;
  };
}

/* ----- plants round crowns (Full/Ultra): instanced, re-scattered near Pip, on the real ground ----- */
function rmCrown(r, seed) {
  const g = new T.SphereGeometry(r, 7, 4), p = g.attributes.position, ph = hash(seed, 57) * 6.283;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) / r, y = p.getY(i) / r, z = p.getZ(i) / r, a = Math.atan2(z, x), lobe = Math.sin(4 * a + ph + 1.4 * y) * (1 - y * y), k = 1 + 0.088 * lobe + 0.055 * Math.cos(x * 3 + z * 2 + ph);
    p.setXYZ(i, r * (x * k + 0.11 * y * Math.cos(ph)), r * (y * 0.68 + 0.07 * lobe), r * (z * k + 0.09 * y * Math.sin(ph))); }
  return g;
}
function rmPlant(type) {
  const L = [];
  const leaf = (x, y, z, len, w, a, tilt, col) => { const g = new T.BufferGeometry(); /* folded down the midrib */
    g.setAttribute('position', new T.Float32BufferAttribute([0, 0, 0, -w, 0, len * 0.4, 0, w * 0.46, len * 0.55, 0, 0, 0, 0, w * 0.46, len * 0.55, w, 0, len * 0.4,
      0, w * 0.46, len * 0.55, -w, 0, len * 0.4, 0, 0, len, w, 0, len * 0.4, 0, w * 0.46, len * 0.55, 0, 0, len], 3));
    g.rotateX(-tilt); g.rotateY(a); g.translate(x, y, z); L.push(fac(g, (u, v) => new T.Color(col).multiplyScalar(0.78 + 0.85 * v))); };
  if (type === 'fern') { for (let i = 0; i < 5; i++) { const a = i * 1.257, l = 0.31 + 0.15 * hash(i, 8), h = 0.18 + 0.24 * hash(i, 5);
    leaf(0, 0, 0, Math.hypot(l, h), 0.015, a, Math.atan2(h, l), '#638d3b');
    for (let j = 1; j <= 4; j++) for (const s of [-1, 1]) { const t = j * 0.19; leaf(l * t * Math.sin(a), h * t, l * t * Math.cos(a), 0.175 - 0.09 * t, 0.038 - 0.015 * t, a + s * (1.12 - 0.43 * t), 0.41 - 0.34 * t, j % 2 ? '#8fbd50' : '#67a745'); } } }
  else if (type === 'moss') { for (let j = 0; j < 5; j++) { const a = j * 2.4; L.push(fac(rmCrown(0.09 + 0.06 * hash(j, 8), j).scale(1, 0.51, 1).translate(0.13 * Math.sin(a), 0.01, 0.12 * Math.cos(a)), j % 2 ? '#819d49' : '#689448', j)); } }
  else { for (let j = 0; j < 3; j++) { const x = 0.135 * Math.cos(2.1 * j), z = 0.135 * Math.sin(2.1 * j), h = 0.08 + 0.07 * hash(j, 89);
    for (let k = 0; k < 3; k++) { const q = new T.SphereGeometry(0.062, 6, 4).scale(0.84, 0.24, 1.08).rotateX(-0.32); q.translate(0, h, 0.05).rotateY(k * 2.094 + j).translate(x, 0, z); L.push(fac(q, j % 2 ? '#61aa52' : '#76b950', j)); }
    const top = type === 'flower' ? h + 0.11 : h; L.push(fac(new T.CylinderGeometry(0.009, 0.012, top, 4).translate(x, top / 2, z), '#548438', j));
    if (type === 'flower') { for (let k = 0; k < 5; k++) leaf(x, top, z, 0.068, 0.03, k * 1.257, 0.32, j === 1 ? '#b4a1f2' : '#fff4d6'); L.push(fac(new T.SphereGeometry(0.024, 6, 4).translate(x, top + 0.015, z), '#fbb23a', j)); } } }
  return rmJoin(L);
}
function rmJoin(list) { /* painted pieces into one geometry, keeping normals and colours (mergeGeos keeps positions only) */
  let n = 0; list.forEach((g) => { n += g.attributes.position.count; });
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3); let o = 0;
  list.forEach((g) => { P.set(g.attributes.position.array, o * 3); N.set(g.attributes.normal.array, o * 3); C.set(g.attributes.color.array, o * 3); o += g.attributes.position.count; });
  const q = new T.BufferGeometry(); q.setAttribute('position', new T.BufferAttribute(P, 3)); q.setAttribute('normal', new T.BufferAttribute(N, 3)); q.setAttribute('color', new T.BufferAttribute(C, 3)); q.computeBoundingSphere(); return q;
}
const RM_PL = { patches: null, pose: new T.Object3D(), x: 1e9, z: 0, lv: -1, tick: 0, key: '' };
function rmPlantsInit() {
  const mat = MAT.clone(); mat.side = T.DoubleSide; RM_PL.patches = {};
  ['fern', 'moss', 'clover', 'flower'].forEach((k) => { const m = new T.InstancedMesh(rmPlant(k), mat, 120); m.name = 'rm ' + k; m.count = 0; m.frustumCulled = false; m.receiveShadow = true; m.userData.noBatch = 1;
    m.instanceMatrix.setUsage(T.DynamicDrawUsage); sc.add(m); RM_PL.patches[k] = m; });
}
function rmScatter(px, pz) {
  const patches = RM_PL.patches, reach = gfxLv === 2 ? 12 : 8, pose = RM_PL.pose, crowns = RM.cfg.crowns ? RM.cfg.crowns() : [];
  Object.values(patches).forEach((m) => { m.count = 0; });
  const road = (x, z) => GMASK && GMASK.K[Math.floor(GZ(z, GMASK.H)) * GMASK.W + Math.floor(GX(x, GMASK.W))];
  const clear = (x, z) => !DECO.some((q) => Math.abs(q.x - x) < q.r && Math.hypot(q.x - x, q.z - z) < q.r) && (!RM.cfg.keepClear || !RM.cfg.keepClear(x, z));
  crowns.forEach((t, ti) => {
    if (Math.abs(t.x - px) > reach || Math.abs(t.z - pz) > reach) return;
    const seed = Math.round(t.x * 13.7 + t.z * 7.3) + ti;
    for (let j = 0; j < 5; j++) { const a = hash(seed, j + 20) * 6.283, r = (t.r || 1) * (0.42 + hash(seed, j + 40) * 0.5), x = t.x + r * Math.sin(a), z = t.z + r * Math.cos(a);
      if (road(x, z) || !clear(x, z)) continue;
      const kind = j === 0 || j === 3 ? 'moss' : j === 1 ? 'fern' : hash(seed, j) > 0.6 ? 'flower' : 'clover', m = patches[kind]; if (m.count >= m.instanceMatrix.count) continue;
      pose.position.set(x, hAt(x, z), z); pose.rotation.set(0, a, 0); pose.scale.setScalar(0.76 + 0.55 * hash(seed, j + 6)); pose.updateMatrix(); m.setMatrixAt(m.count++, pose.matrix); }
  });
  Object.values(patches).forEach((m) => { m.instanceMatrix.needsUpdate = true; });
}

/* ----- install and per frame ----- */
function rmInstall(cfg) {
  if (RM.on || !ground || !ground.material) return;
  RM.on = true; RM.cfg = cfg || {};
  if (RM.cfg.yard) RM.u.uRMYard.value.set(RM.cfg.yard[0], RM.cfg.yard[1], RM.cfg.yard[2]);
  RM.u.uRMPig.value = rmPigment(); RM.u.uRMTurf.value = rmTurf(); rmShelterInit();
  rmLight(); rmGround(RM.cfg); rmGrass(); if (typeof fxComp !== 'undefined') rmGrade();
  rmShelter();
}
function rmStep() {
  if (!RM.on) return;
  const out = !RM.cfg.outside || RM.cfg.outside(), t = reduced ? 0 : time;
  const day = (1 - nightAmt) * (1 - 0.68 * rainAmt - 0.5 * snowAmt);
  RM.u.uRM.value.set(out ? day : 0, gfxLv, nightAmt, out ? 1 : 0);
  RM.u.uRMKey.value.copy(SUN_OFF).normalize(); RM.u.uRMHor.value.copy(sky.material.uniforms.hor.value); RM.u.uRMZen.value.copy(sky.material.uniforms.top.value);
  RM.u.uRMWind.value.set(WIND.x, WIND.z, t, reduced || !out || season === 'winter' ? 0 : 0.3 + 0.7 * WIND.g);
  if (out) { /* warm key, cool fill and a soft haze: sky.js sets these fresh each frame, so this nudges, it does not pile up */
    const k = RM.cfg.light == null ? 1 : RM.cfg.light;
    sun.color.lerp(RM.warm, 0.16 * day * k); sun.intensity *= 1 + 0.14 * day * k;
    hemi.color.lerp(RM.air, 0.45 * day * k); hemi.groundColor.lerp(RM.bounce, 0.4 * day * k); hemi.intensity *= 1 - 0.07 * day * k;
    sc.fog.color.lerp(RM.haze, 0.25 * day * k);
  }
  if (++RM_SH.tick > 90) { RM_SH.tick = 0; rmShelter(); }
  const want = out && gfxLv > 0;
  if (!RM_PL.patches) { if (!want) return; rmPlantsInit(); }
  Object.values(RM_PL.patches).forEach((m) => { m.visible = want && (season !== 'winter' || m.name === 'rm moss'); });
  if (!want) return;
  const x = Math.round(pip.position.x), z = Math.round(pip.position.z);
  if (x !== RM_PL.x || z !== RM_PL.z || RM_PL.lv !== gfxLv || ++RM_PL.tick > 240) { RM_PL.x = x; RM_PL.z = z; RM_PL.lv = gfxLv; RM_PL.tick = 0; rmScatter(x, z); }
}
