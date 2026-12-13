/* The sea's look (Leon, 2026-11-27: "too plain; foam, the illusion of movement, and on better graphics even waves").
   The sea is still one sheet, and the shader on it now does four things:
   1. Swell: the sheet rises and falls in the vertex shader (it used to be moved by hand ten times a second). The light
      level keeps the old gentle swell on the old coarse sheet; full and ultra get a finer sheet, a higher swell and a
      short chop on top of it.
   2. Shallows: toward a shore the water turns pale turquoise.
   3. Foam: a white, wobbling line where the water meets the land, and broken lines of foam that roll in toward it.
   4. Ripples: thin bright lines that drift over the open water, in patches.
   2 and 3 need to know how far each point is from a shore: seaShore() paints that into a small texture from isleD (so it
   follows whatever coast the game has), and paints it again when the land changes (seaShoreDirty, the island's squares). */
const SEA = { t: { value: 0 }, amp: { value: 1 }, chop: { value: 0 }, shore: { value: null }, foam: { value: 1 }, hole: { value: new T.Vector4(1e6, 1e6, 0, 0) }, lag: { value: 0 }, /* lag: 1 where a game paints a calm lagoon into the shore map's green (Pips Island's Sun Lagoon: seaLagoon) */ /* hole: x, z, half width, half depth of a box where the sea is not drawn (a pit cut into the land: the sea lies under all land) */ N: SEAW > 160 ? 512 : 384, far: 8, lo: wg, hi: null, low: null, dirty: 1, wait: 0 };
function seaShoreDirty() { try { SEA.dirty = 1; } catch (e) {} } /* may be called while the page is still loading: the first paint comes anyway */
/* rows: paint this many rows now and go on next time (the land rising: the whole map took ~40 ms in one frame); none = all */
function seaShore(rows) {
  const N = SEA.N, K = 6, /* the island game's coast: isleD is 1 + metres / 6; an oval coast is measured by its slope */ c = SEA.cv || (SEA.cv = document.createElement('canvas'));
  if (!SEA.job) { if (c.width !== N) { c.width = c.height = N; } SEA.job = { j: 0, im: c.getContext('2d').createImageData(N, N) }; }
  const J = SEA.job, D = J.im.data, end = rows ? Math.min(N, J.j + rows) : N;
  for (; J.j < end; J.j++) { const j = J.j; for (let i = 0; i < N; i++) { const wx = ((i + 0.5) / N - 0.5) * SEAW, wz = ((j + 0.5) / N - 0.5) * SEAW, d0 = isleD(wx, wz), m = ISL.d ? (d0 - 1.0375) * K : (d0 - 1.0375) / Math.max(0.02, Math.hypot(isleD(wx + 0.5, wz) - d0, isleD(wx, wz + 0.5) - d0) * 2), o = (j * N + i) * 4; /* metres out from the water's edge */
    D[o] = D[o + 2] = Math.round(clamp(m / SEA.far, 0, 1) * 255); D[o + 1] = typeof seaLagoon === 'function' ? Math.round(seaLagoon(wx, wz) * 255) : D[o]; D[o + 3] = 255; } }
  if (J.j < N) return; SEA.job = null;
  c.getContext('2d').putImageData(J.im, 0, 0);
  if (SEA.shore.value) SEA.shore.value.needsUpdate = true; else { const t = new T.CanvasTexture(c); t.flipY = false; t.minFilter = t.magFilter = T.LinearFilter; t.generateMipmaps = false; SEA.shore.value = t; }
}
if (typeof water !== 'undefined' && water.material && water.material.isMeshStandardMaterial) {
  const prev = water.material.onBeforeCompile;
  water.material.onBeforeCompile = (sh, r) => { if (prev) prev(sh, r);
    sh.uniforms.uSeaT = SEA.t; sh.uniforms.uSeaAmp = SEA.amp; sh.uniforms.uSeaChop = SEA.chop; sh.uniforms.uShore = SEA.shore; sh.uniforms.uSeaFoam = SEA.foam; sh.uniforms.uSeaHole = SEA.hole; sh.uniforms.uSeaLag = SEA.lag;
    // Preserve the original +/-0.3 finite differences exactly via
    // sin(p-d) - sin(p+d) = -2*cos(p)*sin(d). The offsets are constants.
    const normal = '#include <beginnormal_vertex>', begin = '#include <begin_vertex>';
    if (!sh.vertexShader.includes(normal) || !sh.vertexShader.includes(begin)) throw Error('Sea: wave shader anchors changed');
    sh.vertexShader = `uniform float uSeaT; uniform float uSeaAmp; uniform float uSeaChop; varying vec2 vSeaW;
      ` + sh.vertexShader.replace(normal, `#include <beginnormal_vertex>
      vec2 sp = position.xz;
      vec4 seaPhase = vec4(sp.x*.5+uSeaT*.9, sp.y*.42-uSeaT*.7,
        sp.x*1.25+sp.y*.8+uSeaT*1.6, sp.y*1.6-sp.x*.55-uSeaT*1.3);
      vec4 seaAmp = vec4(.06*uSeaAmp, .06*uSeaAmp, .03*uSeaChop, .024*uSeaChop);
      vec4 seaDelta = -2.0 * cos(seaPhase) * seaAmp;
      objectNormal = normalize(vec3(dot(seaDelta, sin(vec4(.5,0.,1.25,-.55)*.3)), .6,
        dot(seaDelta, sin(vec4(0.,.42,.8,1.6)*.3))));`)
      .replace(begin, '#include <begin_vertex>\n\ttransformed.y += dot(sin(seaPhase),seaAmp); vSeaW = position.xz;');
    sh.fragmentShader = `uniform float uSeaT; uniform float uSeaChop; uniform sampler2D uShore; uniform float uSeaFoam; uniform vec4 uSeaHole; uniform float uSeaLag; varying vec2 vSeaW;
      ` + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      { vec2 p = vSeaW; if (abs(p.x - uSeaHole.x) < uSeaHole.z && abs(p.y - uSeaHole.y) < uSeaHole.w) discard; vec4 sht = texture2D(uShore, p / ${SEAW.toFixed(1)} + 0.5); float d = sht.r * ${SEA.far.toFixed(1)}, lag = sht.g * uSeaLag;
        float w1 = sin(p.x * 1.9 + uSeaT * 0.8 + sin(p.y * 1.3 - uSeaT * 0.5)), w2 = sin(p.y * 2.3 - uSeaT * 0.7 + sin(p.x * 1.1 + uSeaT * 0.4) * 1.3);
        /* shallows */
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.43, 0.94, 0.81), (1.0 - smoothstep(0.0, 2.8, d)) * 0.80);
        /* a calm lagoon: clear turquoise over pale sand, with the sun's net of light drifting on its floor */
        if (lag > 0.0) { float cn = abs(sin(p.x * 2.1 + sin(p.y * 1.7 + uSeaT * 0.6) * 1.4 + uSeaT * 0.5) * sin(p.y * 2.4 - sin(p.x * 1.3 - uSeaT * 0.5) * 1.3 - uSeaT * 0.4));
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.36, 0.84, 0.84) + vec3(0.30, 0.22, 0.10) * smoothstep(2.6, 0.2, d) * 0.6, lag * 0.62) + vec3(0.16, 0.2, 0.18) * smoothstep(0.82, 1.0, 1.0 - cn) * lag * 0.5; }
        /* ripples: thin bright lines where two slow wave fields cross, in drifting patches */
        float ptc = smoothstep(0.1, 0.9, sin(p.x * 0.21 + uSeaT * 0.11) * sin(p.y * 0.17 - uSeaT * 0.09) * 0.5 + 0.5);
        float q1 = sin(p.x * 1.15 + uSeaT * 0.55 + sin(p.y * 0.8 + uSeaT * 0.3) * 1.5), q2 = sin(p.y * 1.4 - uSeaT * 0.45 + sin(p.x * 0.9 - uSeaT * 0.25) * 1.6);
        float line = (1.0 - smoothstep(0.0, 0.12, abs(q2 + 0.24 * q1))) * smoothstep(0.53, 0.95, q1) * ptc * smoothstep(0.6, 2.2, d);
        diffuseColor.rgb += vec3(0.20, 0.26, 0.24) * line * 1.15;
        // Tiny glints where short waves cross. Reuse the wave terms, no texture samples.
        if (uSeaChop > 0.0) {
          float glint = smoothstep(0.925, 1.0, w1 * w2) * (1.0 - smoothstep(0.0, 0.19, abs(q2)));
          diffuseColor.rgb += vec3(0.9,0.98,1.0) * glint * uSeaChop;
        }
        /* foam: the line at the water's edge, and lines rolling in */
        float wob = w1 * w2 * 0.19, edge = smoothstep(0.4 + wob, 0.2 + wob, d);
        float roll = sin(d * 2.4 + uSeaT * 1.1 + w1 * 0.9), brk = smoothstep(-0.2, 0.5, w2 + sin(p.x * 0.6 + p.y * 0.5) * 0.6);
        float band = smoothstep(0.84, 0.97, roll) * brk * smoothstep(3.0, 1.2, d) * smoothstep(0.35, 0.8, d);
        float foam = clamp(max(edge, band * 0.74), 0.0, 1.0) * uSeaFoam * step(0.001, d + 1.0);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.97, 0.99, 0.96), foam * 0.9); }`); };
  water.material.customProgramCacheKey = () => 'pipsSeaLook6'; water.material.needsUpdate = true;
}
function seaStep(dt) {
  if (!reduced) SEA.t.value += dt;
  if (SEA.job) seaShore(SEA.N >> 3); /* a repaint under way: an eighth a frame */
  else if (SEA.dirty) { SEA.wait -= dt; if (SEA.wait <= 0) { SEA.dirty = 0; SEA.wait = 1.2; seaShore(SEA.shore.value ? SEA.N >> 3 : 0); } } /* at most one repaint in a while: the land rises over a second or two; the first one all at once */
  if (SEA.low !== gfxLow || SEA.lv !== gfxLv) { SEA.low = gfxLow; SEA.lv = gfxLv;
    if (!gfxLow && !SEA.hi) { let g = new T.PlaneGeometry(SEAW, SEAW, Math.round(SEAW * 0.8), Math.round(SEAW * 0.8)); g.rotateX(-Math.PI / 2);
      SEA.hi = fac(g, (cx, cy, cz, i) => { const d = ISL.d ? 16 * clamp((ISL.d(cx, cz) - 1) / 1.3, 0, 2) : Math.hypot(cx / 1.6, cz) * 0.8; return tone(d < 16 ? PAL.seaShallow : d < 28 ? PAL.sea : PAL.seaDeep, i, 0.9); }); }
    water.geometry = gfxLow ? SEA.lo : SEA.hi; SEA.amp.value = gfxLow ? 1 : gfxLv === 2 ? 1.7 : 1.4; SEA.chop.value = gfxLow ? 0 : gfxLv === 2 ? 1 : 0.7; }
}
