// Every buy sign for a new square must stand where Pip can walk up to it (Leon, 2026-11-27 rule 21; 2026-11-28: the
// Coral square east of the islet had its sign in the Sea Garden). For each square that is bought by a sign, owns every
// other area that can still be reached without it (hidden worlds and mine rooms too: the most places a sign could go;
// a hidden world counts once the area it opens from is owned), reloads, and floods the walkable
// ground from the camp and the far ends of the island crossings (low tide, raft jetties, cooled lava). A sign passes when
// a reachable spot lies within reach of its ring.
//   python3 tools/build.py && node tests/signs.js [c4,m1 ...]
const { chromium } = require('playwright');
const path = require('path');
const ALL = 'h1 h2 h3 h4 h5 h6 h7 h8 h9 h10 h11 h12 hf1 hf2 hf3 m0 m1 m2 m3 m4 s0 s1 s2 s3 s4 w0 w1 w2 w3 w4 r0 r1 r2 r3 r4 c0 c1 c2 c3 c4 e0 e1 e2 e3 e4 cave cave2 cave3 m5 s5 w5 r5 c5 e5 cave4 cave5 cave6 cave7 l0 l1 l2 l3 l4 l5 l6 l7'.split(' ');
const PLAIN = 'h1 h2 h3 h4 h5 h6 h7 h8 h9 h10 h11 h12 hf1 hf2 hf3 m1 m2 m3 m4 s1 s2 s3 s4 w1 w2 w3 w4 r1 r2 r3 r4 c2 c3 c4 e1 e2 e3 e4 l1 l2 l3 l4 l6 l7'.split(' ');
/* what each hidden world or mine room opens from */
const GATE = { cave: 'h3', cave2: 'cave', cave3: 'cave2', cave4: 'cave', cave5: 'cave2', cave6: 'cave3', cave7: 'cave5', m5: 'm4', s5: 's4', w5: 'w3', r5: 'r2', c5: 'c3', e5: 'e4' };
const FLOOD = `(() => {
  TIDE.low = true; EMBER.cross.forEach((c) => { EMBER.cool[c.id] = 1; }); EMBER.river.cool = 1;
  SHORTS.forEach((S) => { if (S.need.every((id) => HAS[id])) S.on = 1; });
  /* with the swim ring (in the Landing's chest) Pip also swims the Sun Lagoon */
  const swim = HAS.l0 && typeof slSdf === 'function', free = (x, z) => walkFree(x, z, 0) || (swim && slSdf(x, z) < -0.5 && !MS.list.some((m) => !m.par && mesaIn(m, x, z, 0.35)));
  const st = 0.4, seen = new Set(), Q = [];
  const seed = (x, z) => { const i = Math.round(x / st), j = Math.round(z / st), k = i + ',' + j; if (!seen.has(k)) { seen.add(k); Q.push([i, j]); } };
  seed(0, 0.4); seed(RAFT.e[0], RAFT.e[1]); seed(RAFT.w[0], RAFT.w[1]);
  if (HAS.s0) { const s0 = AREAS.find((a) => a.id === 's0'); seed(s0.cx + s0.lift[0] - 1.6, s0.cz + s0.lift[1]); } /* the lift up from the mine */
  for (let k = 0; k < Q.length; k++) { const [i, j] = Q[k]; for (const [a, b] of DIRS) { const key = (i + a) + ',' + (j + b); if (seen.has(key)) continue; seen.add(key); if (free((i + a) * st, (j + b) * st)) Q.push([i + a, j + b]); } }
  const ok = new Set(Q.map((q) => q[0] + ',' + q[1]));
  return signs.filter((s) => s.kind === 'area').map((s) => { const i = Math.round(s.x / st), j = Math.round(s.z / st); let r = false;
    for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) if (Math.hypot(a, b) * st <= 0.8 && ok.has((i + a) + ',' + (j + b))) r = true;
    const H = areaAt(s.x, s.z); return { key: s.key, x: +s.x.toFixed(1), z: +s.z.toFixed(1), on: H ? H.id : '?', ok: r && !!H && !H.secret && !H.cave }; });
})()`;
(async () => {
  const want = process.argv[2] ? process.argv[2].split(',') : PLAIN;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  let bad = 0;
  for (const A of want) {
    const ctx = await b.newContext({ viewport: { width: 600, height: 400 } }); const p = await ctx.newPage(); const errs = [];
    p.on('pageerror', (e) => errs.push(e.message));
    await p.addInitScript(() => { window.__farmTest = 1; });
    await p.goto('file://' + path.resolve(path.join(__dirname, '..', 'build', 'test-isle.html'))); await p.waitForTimeout(5000);
    await p.evaluate((src) => window.__farmTest.isle().run(src), `(() => { const GATE = ${JSON.stringify(GATE)}, has = new Set(['h0']), A = ${JSON.stringify(A)};
      const touch = (P, Q) => (Math.abs(P.i - Q.i) === 3 && Math.abs(P.j - Q.j) < 3) || (Math.abs(P.j - Q.j) === 3 && Math.abs(P.i - Q.i) < 3);
      for (let go = 1; go;) { go = 0; for (const X of AREAS) { if (has.has(X.id) || X.id === A || !${JSON.stringify(ALL)}.includes(X.id)) continue;
        const ok = GATE[X.id] ? has.has(GATE[X.id]) : X.bridge ? has.has(X.bridge.from) : X.lift ? has.has('cave3') : [...has].some((id) => { const Q = AREAS.find((a) => a.id === id); return !Q.secret && !Q.cave && touch(X, Q); });
        if (ok) { has.add(X.id); go = 1; } } }
      has.delete('h0'); [...has].forEach((id) => { state.isle.areas[id] = 1; }); delete state.isle.camp; save(); })()`); /* a whole camp, as in a save from before the one-by-one camp (camp.js) */
    await p.reload(); await p.waitForTimeout(6000);
    const r = await p.evaluate((F) => window.__farmTest.isle().run(F), FLOOD);
    const s = r.find((q) => q.key === 'a:' + A);
    if (!s || !s.ok || errs.length) bad++;
    console.log(A.padEnd(3), s ? `sign at ${s.x}, ${s.z} on ${s.on}: ${s.ok ? 'ok' : 'CANNOT BE REACHED'}` : 'NO SIGN', errs.length ? errs : '');
    await ctx.close();
  }
  await b.close();
  console.log(bad ? bad + ' bad' : 'every sign can be walked to'); process.exit(bad ? 1 : 0);
})();
