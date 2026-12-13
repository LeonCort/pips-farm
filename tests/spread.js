// The bigger home (2026-12-13, map areas-3): home is 3 x 3 areas with the camp (h0) in the middle; the Meadow and Winter
// moved 12 m north, the Stone isle and the Marsh 12 m west. Checks that an areas-2 save is moved over (kept, and given the
// five new home squares, so its Meadow and Marsh bridges still start on owned land), that a new game starts on h0 with
// signs to its four neighbours, and that the Meadow and Marsh bridges can be walked. A picture of the home from above goes
// to build/home-top.png.
//   python3 tools/build.py && node tests/spread.js
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 900, height: 600 } }); const errs = [], bad = []; p.on('pageerror', (e) => errs.push(e.message));
  const page = 'file://' + path.resolve(path.join(__dirname, '..', 'build', 'test-isle.html'));
  await p.addInitScript(() => { window.__farmTest = 1; if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1');
    localStorage.setItem('pip-isle-v2', JSON.stringify({ v: 1, coins: 5, total: 5, lv: { speed: 0, bag: 0 }, sound: false, moved: true, wx: { rain: 0, next: 150 },
      isle: { map: 'areas-2', areas: { h0: 1, h1: 1, h2: 1, h3: 1, m0: 1, r0: 1 }, paid: {}, tools: { pick: 1, bag: 1 }, chests: {}, ruins: {}, folk: { smith: 3 }, store: { log: 40, stone: 30, berry: 20 } } })); } });
  const load = async (q) => { await p.goto(page + q); await p.waitForFunction(() => window.__farmTest && typeof window.__farmTest.isle === 'function', null, { timeout: 120000 }); await p.waitForTimeout(5000); };
  const run = (s) => p.evaluate((src) => window.__farmTest.isle().run(src), s);
  await load('?nolog');
  const m = JSON.parse(await run(`JSON.stringify({ map: state.isle.map, areas: Object.keys(state.isle.areas).sort(), log: state.isle.store.log, smith: state.isle.folk.smith,
    walk: [[0, -20], [-20, 16.6]].map(([x, z]) => walkSdf(x, z, 0) < 0) })`));
  console.log('old save:', JSON.stringify(m));
  if (m.map !== 'areas-3') bad.push('map version ' + m.map);
  ['h0', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'h7', 'h8', 'm0', 'r0'].forEach((k) => { if (!m.areas.includes(k)) bad.push('old save lost or lacks ' + k); });
  if (m.log !== 40 || m.smith !== 3) bad.push('old save lost its store or friends');
  if (!m.walk.every(Boolean)) bad.push('a bridge to the Meadow or the Marsh cannot be walked');
  const url = await run(`(() => { const c = new T.OrthographicCamera(-30, 30, 30, -30, 0.1, 300); c.position.set(-6, 120, -6); c.up.set(0, 0, -1); c.lookAt(-6, 0, -6); const f = sc.fog; sc.fog = null; renderer.render(sc, c); sc.fog = f; return renderer.domElement.toDataURL('image/png'); })()`);
  fs.writeFileSync(path.join(__dirname, '..', 'build', 'home-top.png'), Buffer.from(url.split(',')[1], 'base64'));
  await load('?nolog&new=1');
  await run(`(() => { state.isle.bld.crate = 1; isleSigns(); })()`); /* a new island shows its land signs once the storage yard is built (camp.js) */
  const f = JSON.parse(await run(`JSON.stringify({ areas: Object.keys(state.isle.areas), signs: signs.filter((s) => s.kind === 'area').map((s) => s.key).sort() })`));
  console.log('new game:', JSON.stringify(f));
  if (f.areas.join() !== 'h0') bad.push('a new game owns ' + f.areas.join());
  if (f.signs.join() !== 'a:h1,a:h2,a:h5,a:h7') bad.push('new game signs ' + f.signs.join());
  await b.close();
  if (errs.length) bad.push('page errors: ' + errs.join(' | '));
  console.log(bad.length ? 'FAIL ' + bad.join('; ') : 'ok'); process.exit(bad.length ? 1 : 0);
})();
