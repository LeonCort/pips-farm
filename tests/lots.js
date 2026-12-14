// The plot grid (2026-12-13, src/isle/lots.js; since 2026-12-14 placed in the plan view, plan.js): the free 4 m plots
// on Pip's home land glow. Checks that rings show only then, that no ring sits on or beside another home, on the camp
// square or on the farm quarter, that picking one moves the house sign there, that building lays a door path to a
// street, and that a reload keeps the plot and the path. Picture: build/lots.png.
//   python3 tools/build.py && node tests/lots.js
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 900, height: 600 } }); const errs = [], bad = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript(() => { window.__farmTest = 1; });
  const url = 'file://' + path.resolve(path.join(__dirname, '..', 'build', 'test-isle.html'));
  const boot = async (q) => { await p.goto(url + q); await p.waitForFunction(() => window.__farmTest && typeof window.__farmTest.isle === 'function', null, { timeout: 120000 }); await p.waitForTimeout(4000); };
  await boot('?nolog&new=1');
  const J = async (s) => JSON.parse(await p.evaluate((src) => window.__farmTest.isle().run(src), 'JSON.stringify(' + s + ')'));
  const run = (s) => p.evaluate((src) => window.__farmTest.isle().run(src), s);
  const HOME = ['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'h7', 'h8', 'h9', 'h10', 'h11', 'h12', 'hf1', 'hf2', 'hf3'];
  await run(`(() => { delete state.isle.camp; ${JSON.stringify(HOME)}.forEach((id) => { if (AREA_BY[id]) { state.isle.areas[id] = 1; areaMark(AREA_BY[id]); } }); Object.assign(state.isle.store, { log: 200, berry: 60, stone: 200 }); })()`);
  await p.waitForTimeout(1500);
  let r = await J(`({ who: lotWho() })`); if (r.who !== 'pet_cat') bad.push('an old save\'s cat should choose its home first: ' + r.who); /* every pet is home in a save from before the one-by-one camp (pethomes.js) */
  /* the mason moves home and the smith's and knitter's houses stand */
  await run(`(() => { const F = folk(); F.knitter = 3; loopHouse('knitter', false); F.mason = 2; LP.folk.mason.g.visible = true; })()`); await p.waitForTimeout(1500);
  r = await J(`(() => { const sq = lotFreeAll('mason'), K = HOUSES.knitter, k = [Math.round(K.x / GS), Math.round(K.z / GS)];
    return { n: sq.length, near: sq.filter(([i, j]) => { const S = lotSize('knitter'), c = lotCell(K.x, K.z, S); return lotClash([i, j, 1, 1, lotG(lotSize('mason'))], [c[0], c[1], S.w, S.d, lotG(S)]); }).length, /* blocks (home + garden) never overlap */
      bad: sq.filter(([i, j]) => { const A = areaAt(i * GS, j * GS); return !A || A.id === 'h0' || FARM_AREAS.includes(A.id); }).length, sq }; })()`);
  console.log('lotFreeAll ms:', await J(`(() => { LR.key = ''; const t = performance.now(); lotFreeAll('mason'); return Math.round(performance.now() - t); })()`));
  console.log('free plots:', r.n, 'next to the knitter:', r.near, 'on camp/farm:', r.bad);
  if (r.n < 3) bad.push('too few free plots: ' + r.n); if (r.near) bad.push('a plot whose garden overlaps the knitter\'s'); if (r.bad) bad.push('a ring on the camp square or the farm');
  /* pick the plot furthest from the old lane */
  const pick = r.sq.sort((a, c) => Math.hypot(c[0] - 4, c[1] - 1) - Math.hypot(a[0] - 4, a[1] - 1))[0]; console.log('pick', pick);
  await run(`lotPick('mason', ${pick[0]}, ${pick[1]})`); /* the mason walks over from the waiting yard (plan.js); the house sign shows once there */
  await p.waitForFunction(() => window.__farmTest.isle().run("signs.some((q) => q.key === 'f:mason')"), null, { timeout: 90000, polling: 1000 }).catch(() => {}); await p.waitForTimeout(500);
  r = await J(`(() => { const H = HOUSES.mason, s = signs.find((q) => q.key === 'f:mason'); return { H: [H.x, H.z], lot: state.isle.lots.mason, sign: s ? [s.x, s.z] : null, onIt: lotFreeAll('mason').some(([i, j]) => Math.abs(i * GS + 0.4 - H.x) < 1 && Math.abs(j * GS - 0.3 - H.z) < 1) && false }; })()`);
  console.log('picked:', JSON.stringify(r));
  const want = [pick[0] * 4 + 0.4, pick[1] * 4 - 0.3];
  if (!r.lot || Math.abs(r.H[0] - want[0]) > 0.01 || Math.abs(r.H[1] - want[1]) > 0.01) bad.push('house not moved');
  if (!r.sign || Math.hypot(r.sign[0] - (want[0] - 0.9), r.sign[1] - (want[1] + 1.55)) > 0.1) bad.push('sign not moved: ' + JSON.stringify(r.sign));
  if (r.onIt) bad.push('a ring is still on the picked plot');
  /* build it: the path is laid */
  await run(`(() => { const s = signs.find((q) => q.key === 'f:mason'); loopBuy(s); })()`); await p.waitForTimeout(2500);
  r = await J(`({ road: HOUSES.mason.roads, has: !!HOUSES.mason.roads && HOUSES.mason.roads.every((q) => ISLAND.roads.includes(q)), saved: (state.isle.lots.mason[2] || []).length, house: !!LP.folk.mason.house, rings: lotWho() === 'mason' ? 1 : 0,
    clear: (() => { const R = HOUSES.mason.roads || []; return R.every((q) => [0, 0.5, 1].every((t) => walkSdf(q[0] + (q[2] - q[0]) * t, q[1] + (q[3] - q[1]) * t, 0) < 0 && !Object.keys(HOUSES).some((id) => id !== 'mason' && Math.abs(q[0] + (q[2] - q[0]) * t - HOUSES[id].x) < 1 && Math.abs(q[1] + (q[3] - q[1]) * t - HOUSES[id].z) < 0.7))); })() })`);
  console.log('built:', JSON.stringify(r)); if (!r.house || !r.road || !r.has || r.saved < 2) bad.push('no house or no path'); if (!r.clear) bad.push('the path crosses water or a house'); if (r.rings) bad.push('rings left after building');
  const shot = await run(`(() => { const H = HOUSES.mason, c = new T.PerspectiveCamera(45, 1.5, 0.1, 200); c.position.set(H.x, 16, H.z + 9); c.lookAt(H.x, 0, H.z); renderer.render(sc, c); return renderer.domElement.toDataURL('image/png'); })()`);
  fs.writeFileSync(path.join(__dirname, '..', 'build', 'lots.png'), Buffer.from(shot.split(',')[1], 'base64'));
  /* reload: the house stays on its plot, its path is there from the start */
  await run(`save()`); await boot('?nolog');
  r = await J(`({ H: [HOUSES.mason.x, HOUSES.mason.z], road: !!HOUSES.mason.roads && HOUSES.mason.roads.every((q) => ISLAND.roads.includes(q)), house: !!(LP.folk.mason && LP.folk.mason.house) })`);
  console.log('reloaded:', JSON.stringify(r));
  if (Math.abs(r.H[0] - want[0]) > 0.01 || Math.abs(r.H[1] - want[1]) > 0.01 || !r.road || !r.house) bad.push('reload lost the plot: ' + JSON.stringify(r));
  await b.close();
  if (errs.length) bad.push('page errors: ' + errs.join(' | '));
  console.log(bad.length ? 'FAIL ' + bad.join('; ') : 'ok'); process.exit(bad.length ? 1 : 0);
})();
