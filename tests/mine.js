// The mine: after it moved far south (2026-11-30), checks that everything set by hand in it still stands inside its
// rooms, walks Pip into it by the stairs, rides through the rooms and takes shots from inside.
//   python3 tools/build.py && node tests/mine.js
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1000, height: 700 } });
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript(() => { window.__farmTest = 1; localStorage.setItem('pips-avatar', JSON.stringify({ skin: 1, hs: 6, hc: 1, sh: 0, bs: 0, bc: 0, ss: 0, sc: 0 })); });
  await p.goto('file://' + path.resolve(path.join(__dirname, '..', 'build', 'test-isle.html')) + '?open=1&new=1');
  await p.waitForTimeout(7000);
  const run = (src) => p.evaluate((s) => window.__farmTest.isle().run(s), src);
  // everything placed by hand must stand on the mine's floor (with every door open)
  const chkd = await run(`(() => { const out = [], chk = (what, x, z, r) => { const d = mineSdf(x, z, true); if (d > (r || 0.2)) out.push(what + ' ' + x.toFixed(1) + ',' + z.toFixed(1) + ' d=' + d.toFixed(2)); };
    nodes.filter((n) => { const A = areaAt(n.x, n.z); return A && A.cave; }).forEach((n) => chk('node ' + n.kind, n.x, n.z));
    MINE_GATES.forEach((G) => chk('gate ' + G.id, G.x, G.z, 1)); chk('lift', LIFT.low.x, LIFT.low.z); chk('liftOut', LIFT.lowOut.x, LIFT.lowOut.z);
    chk('cartA', MINE_CART.a[0], MINE_CART.a[1]); chk('cartB', MINE_CART.b[0], MINE_CART.b[1]); MINE_RAIL.forEach((q, k) => chk('rail' + k, q[0], q[1]));
    chk('lake', MINE_LAKE.x, MINE_LAKE.z, 3); chk('lakeMat', MINE_LAKE.mat[0], MINE_LAKE.mat[1]); chk('cathIn', CATH.in.x, CATH.in.z); chk('cathOut', CATH.out.x, CATH.out.z); chk('cath', CATH.x, CATH.z);
    chk('caveIn', CAVE_IN.x, CAVE_IN.z); chk('friend', CAVE_FRIEND.x, CAVE_FRIEND.z, 0.6);
    CV.lights.forEach((q, k) => chk('light' + k, q.x, q.z, 1.2)); CV.solid.forEach((q, k) => chk('solid' + k, q[0], q[1], 1.2));
    return { out, counts: [nodes.filter((n) => { const A = areaAt(n.x, n.z); return A && A.cave; }).length, CV.lights.length, CV.solid.length] }; })()`).catch((e) => ({ out: ['eval: ' + e.message], counts: [] }));
  const bad = chkd.out;
  // in by the stairs (as the stair cut does), then round the rooms
  await run('enGo(CAVE_IN)');
  await p.waitForTimeout(2500);
  const shots = [['hall', 'AREA_BY.cave'], ['ore', 'AREA_BY.cave2'], ['deep', 'AREA_BY.cave3'], ['lake', 'AREA_BY.cave5'], ['cathedral', 'AREA_BY.cave7']];
  const where = [];
  for (const [name, A] of shots) {
    await run(`(() => { const A = ${A}; pip.position.set(A.cx, MINE_Y, A.cz); target.set(A.cx, 0, A.cz); camFocus.set(A.cx, 0, A.cz); })()`);
    await p.waitForTimeout(1500);
    where.push(name + ' ' + (await run('inCave')));
    await p.screenshot({ path: path.join(__dirname, '..', 'build', 'mine-' + name + '.png') });
  }
  await b.close();
  console.log('checked: mine nodes, lights, solids =', chkd.counts);
  console.log('in the mine:', where.join(', '));
  console.log(bad.length ? 'OUTSIDE THE MINE:\n  ' + bad.join('\n  ') : 'everything stands in the mine');
  console.log(errs.length ? errs : 'no page errors');
  process.exit(!bad.length && !errs.length ? 0 : 1);
})();
