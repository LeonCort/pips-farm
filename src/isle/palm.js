/* ---------- Sun Lagoon's palms, rebuilt (Leon 2026-12-13, the Sun Lagoon art pass) ----------
   The first palm (2026-11-30) was seven stacked cylinders and eight broad ribbon fronds: next to Codex's folded berry
   bushes and the woodland it read as cut paper. This one keeps what the game relies on (the seeded lean and its curve,
   the tier heights 1.6 / 1.9, the pivot and footprint at the origin, one wood mesh and one crown mesh per tree, so felling,
   regrowth, sway and the 1.55x big palm on Coconut Isle work as before) and builds:
   - a trunk as one tapered tube along the same curve, with a flared foot, old leaf scars as uneven rings, and a few
     dry leaf bases (the "boot") under the crown; coconuts tucked in under the fronds;
   - a crown of three ages: young fronds standing up, broad arching middle ones, and a few old ones drooping. Each frond
     is a rachis with a folded central ridge and leaflets in groups along it (uneven splits, gaps of sky between them),
     tapering to the tip. Tops are sunlit green with restrained yellow-green tips, undersides a shaded blue-green.
   Everything is built once per palm from its seed (no per-frame geometry). On Low the fronds get fewer, wider leaflets. */
const palmPrev = new URLSearchParams(location.search).get('art') === 'previous'; /* ?art=previous keeps the first palm for comparison */
function palmBuild(s, tier, W, C, SH) {
  const h = tier >= 2 ? 1.9 : 1.6, lean = 0.28 + hash(s, 3) * 0.2, ph = hash(s, 4) * 6.283, cx = Math.cos(ph), cz = Math.sin(ph);
  const at = (b) => [cx * lean * b * b, h * b, cz * lean * b * b], tan = (b) => { const v = [2 * cx * lean * b, h, 2 * cz * lean * b], l = Math.hypot(v[0], v[1], v[2]); return [v[0] / l, v[1] / l, v[2] / l]; };
  const low = typeof gfxLow !== 'undefined' && gfxLow;
  /* the trunk: rings along the curve, each a little off round, with scar grooves every ~11 cm */
  const K = low ? 12 : 20, S = 8, pos = [], col = [], idx = [];
  const bark = new T.Color('#a2825e'), barkTop = new T.Color('#9a8f7c'), scar = new T.Color('#6a4b32'), foot = new T.Color('#8a6a48'), tmp = new T.Color();
  for (let k = 0; k <= K; k++) {
    const b = k / K, P = at(b), Tn = tan(b), sc = (b * h) / 0.11 + hash(s, 9) * 3, f = sc - Math.floor(sc), groove = f < 0.22 ? 1 - f / 0.22 : 0;
    let Bx = Tn[1] * 0 - Tn[2] * 0, By = Tn[2] * 1 - Tn[0] * 0, Bz = Tn[0] * 0 - Tn[1] * 1; /* cross(T, x) */
    { const l = Math.hypot(Bx, By, Bz) || 1; Bx /= l; By /= l; Bz /= l; }
    const Nx = By * Tn[2] - Bz * Tn[1], Ny = Bz * Tn[0] - Bx * Tn[2], Nz = Bx * Tn[1] - By * Tn[0];
    const r0 = 0.062 + 0.03 * (1 - b) + 0.075 * Math.pow(1 - b, 7);
    for (let j = 0; j < S; j++) {
      const th = j / S * 6.283, ca = Math.cos(th), sa = Math.sin(th);
      const r = r0 * (1 - 0.09 * groove + 0.04 * Math.sin(th * 2 + b * 7 + s) + 0.05 * Math.pow(1 - b, 7) * Math.cos(th * 4 + ph));
      pos.push(P[0] + (Nx * ca + Bx * sa) * r, P[1] + (Ny * ca + By * sa) * r - (k === 0 ? 0.04 : 0), P[2] + (Nz * ca + Bz * sa) * r);
      tmp.copy(bark).lerp(barkTop, b * 0.8).lerp(foot, Math.pow(1 - b, 5) * 0.8).lerp(scar, groove * (0.55 + 0.3 * hash(k, j + s)));
      tmp.multiplyScalar(0.92 + 0.14 * hash(k * 13 + j, s)); col.push(tmp.r, tmp.g, tmp.b);
    }
  }
  for (let k = 0; k < K; k++) for (let j = 0; j < S; j++) { const a = k * S + j, b = k * S + (j + 1) % S, c = a + S, d = b + S; idx.push(a, c, b, b, c, d); }
  let g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); g = g.toNonIndexed(); W.push(g);
  const top = at(1), Tt = tan(1);
  /* the boot: dry old leaf bases round the top of the trunk */
  for (let k = 0; k < 7; k++) { const a = k / 7 * 6.283 + hash(s, k + 90) * 0.5, b = 0.86 + hash(s, k + 91) * 0.1, P = at(b), q = new T.ConeGeometry(0.04, 0.15, 4, 1, true);
    q.translate(0, -0.1, 0); q.rotateX(-0.5 - hash(s, k + 92) * 0.3); q.rotateY(-a + Math.PI / 2); q.translate(P[0] + Math.cos(a) * 0.07, P[1] + 0.07, P[2] + Math.sin(a) * 0.07);
    W.push(fac(q, (x, y, z, i) => tone(i % 2 ? '#6e5a44' : '#86705a', k + i, 0.3), s + 95 + k)); }
  /* coconuts, tucked under the crown on the side away from the lean */
  const nN = 2 + Math.floor(hash(s, 41) * 3);
  for (let k = 0; k < nN; k++) { const a = ph + Math.PI + (k - (nN - 1) / 2) * 0.9 + hash(s, k + 42) * 0.3, q = ico(0.07 + hash(s, k + 43) * 0.012, 1, s + 40 + k, 0.006); q.scale(1, 1.12, 1);
    q.translate(top[0] + Math.cos(a) * 0.1, top[1] - 0.11 - hash(s, k + 44) * 0.05, top[2] + Math.sin(a) * 0.1); W.push(fac(q, (x, y, z, i) => tone(k % 3 === 1 ? '#7d8a3a' : '#6a4a2a', i, 0.25), s + 40 + k)); }
  /* the crown */
  const P = [], CL = [], green = new T.Color('#4f9a3c'), tipC = new T.Color('#b8cf5a'), under = new T.Color('#2f6650'), oldC = new T.Color('#7f9a40'), oldTip = new T.Color('#b9a650'), youngC = new T.Color('#7fbe48'), c1 = new T.Color(), c2 = new T.Color();
  const tri = (a, b, c, cTop, cBot) => { P.push(...a, ...b, ...c); CL.push(cTop); P.push(...a, ...c, ...b); CL.push(cBot); }; /* both faces: the underside its own colour */
  const nF = 13 + Math.floor(hash(s, 50) * 3);
  for (let f = 0; f < nF; f++) {
    const age = f < 3 ? 0 : f < nF - 2 ? 1 : 2; /* 0 young, 1 middle, 2 old */
    const a = (age === 0 ? f * 2.1 : f * 2.39996) + hash(s, f + 51) * 0.5 + ph, ux = Math.cos(a), uz = Math.sin(a);
    const L = (age === 0 ? 0.62 : age === 1 ? 1.14 : 0.95) * (0.88 + hash(s, f + 52) * 0.26), e0 = age === 0 ? 1.05 : age === 1 ? 0.62 + hash(s, f + 53) * 0.3 : 0.05 + hash(s, f + 53) * 0.15;
    const droop = age === 0 ? 0.25 : age === 1 ? 1.15 : 1.28, twist = (hash(s, f + 54) - 0.5) * 0.5;
    const rach = (t) => { const r = L * t * Math.cos(e0), y = L * (Math.sin(e0) * t - droop * t * t * 0.62); return [top[0] + ux * r, top[1] + 0.02 + y, top[2] + uz * r]; };
    const nL = low ? 6 : 12, wid = (age === 0 ? 0.18 : 0.32) * L;
    const baseCol = age === 0 ? youngC : age === 2 ? oldC : green, tipCol = age === 2 ? oldTip : tipC;
    for (let k = 0; k < nL; k++) {
      const t0 = 0.14 + 0.86 * k / nL, t1 = 0.14 + 0.86 * (k + 0.92) / nL, tm = (t0 + t1) / 2;
      const A = rach(t0), B = rach(t1), M = rach(Math.min(1, tm + 0.11));
      const env = Math.sin(Math.PI * Math.min(1, (tm - 0.06) / 0.98)) * (0.75 + 0.25 * (1 - tm)); /* leaflets longest in the middle, short at the tip */
      for (const side of [-1, 1]) {
        if (hash(s * 7 + f, k * 2 + side) < (age === 2 ? 0.16 : 0.07)) continue; /* an uneven split: a missing leaflet */
        const len = wid * env * (0.75 + 0.5 * hash(f + s, k + side * 31)), sx = -uz * side, sz = ux * side;
        const fold = (age === 0 ? 0.55 : 0.4) * len, sag = (0.35 + 0.3 * tm) * len;
        /* the tip of the leaflet: out to the side, forward along the frond, down past the fold (the ridge stays up) */
        const fw = 0.5 * len * Math.cos(twist), Tp = [M[0] + sx * len + ux * fw, M[1] - sag, M[2] + sz * len + uz * fw];
        // A broad shoulder and a tapered tip. Match winding on both sides of the stem.
        const Md = [B[0]+(Tp[0]-A[0])*.58, B[1]+(Tp[1]-A[1])*.58+fold*.36, B[2]+(Tp[2]-A[2])*.58];
        const q = clamp(tm * 1.1 + (hash(f, k + 7) - 0.5) * 0.2, 0, 1);
        c1.copy(baseCol).lerp(tipCol, q * q * (age === 0 ? 0.45 : 0.62)); c1.multiplyScalar(0.9 + 0.18 * hash(s + f, k + side)); const top1 = c1.clone();
        c2.copy(under).lerp(baseCol, 0.18 + 0.2 * q); const bot = c2.clone();
        const ridge = top1.clone().multiplyScalar(.87);
        if (side > 0) { tri(A, Tp, Md, top1, bot); tri(A, Md, B, ridge, bot); }
        else { tri(A, Md, Tp, top1, bot); tri(A, B, Md, ridge, bot); }
      }
      /* the rachis itself: a thin folded ridge */
      const Rw = 0.012 * (1 - tm * 0.7); tri([A[0] - uz * Rw, A[1], A[2] + ux * Rw], [B[0], B[1] + 0.008, B[2]], [A[0] + uz * Rw, A[1], A[2] - ux * Rw], c1.copy(baseCol).multiplyScalar(0.85).clone(), under.clone());
    }
    /* the shadow's stand-in: one smooth solid ribbon per frond, as wide as the leaflets reach, so the shadow keeps the frond's
       shape without the thin leaflets that alias and shimmer in the shadow map (Leon 2026-12-13) */
    if (SH) { const nR = 7; let pA = null, pL = null, pR = null;
      for (let k = 0; k <= nR; k++) { const t = 0.14 + 0.86 * k / nR, A = rach(t), env = Math.sin(Math.PI * Math.min(1, (t - 0.06) / 0.98)) * (0.75 + 0.25 * (1 - t));
        const w = wid * env * 0.55, sg = (0.35 + 0.3 * t) * w * 1.4, fw = 0.25 * w, Lp = [A[0] + uz * w + ux * fw, A[1] - sg, A[2] - ux * w + uz * fw], Rp = [A[0] - uz * w + ux * fw, A[1] - sg, A[2] + ux * w + uz * fw];
        if (pA) SH.push(...pL, ...pA, ...A, ...pL, ...A, ...Lp, ...pA, ...pR, ...Rp, ...pA, ...Rp, ...A);
        pA = A; pL = Lp; pR = Rp; } }
  }
  const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(P, 3));
  C.push(fac(q, (x, y, z, i) => CL[i], s + 80));
  return { y0: h - 0.7, y1: h + 0.4 };
}
/* the material of the shadow stand-in: it writes nothing on screen (no colour, no depth), so only the shadow map sees it.
   (three r128 tests shadow casters against the VIEW camera's layers, so a layer trick cannot hide it; one cheap draw per palm on screen) */
const PALM_SHADOW = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false, depthTest: false, side: T.DoubleSide });
function palmShadow(SH, g) {
  const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(SH, 3)); q.computeBoundingSphere();
  const m = new T.Mesh(q, PALM_SHADOW); m.castShadow = true; m.receiveShadow = false; g.add(m); return m;
}
