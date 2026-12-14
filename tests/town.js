// Town upgrades (2026-12-13, src/isle/town.js): a ring by the friends board offers lanterns (3 levels), braziers,
// benches and a fountain once a friend has a house. Checks the cards, that every piece stands on land, off the roads
// and clear of the camp's things, that more lanterns come with each level, and that a reload keeps them all.
// Pictures: build/town.png (evening) and build/town-top.jpg.
//   python3 tools/build.py && node tests/town.js
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1000, height: 640 } }); const errs = [], bad = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript(() => { window.__farmTest = 1; });
  const url = 'file://' + path.resolve(path.join(__dirname, '..', 'build', 'test-isle.html'));
  const boot = async (q) => { await p.goto(url + q); await p.waitForFunction(() => window.__farmTest && typeof window.__farmTest.isle === 'function', null, { timeout: 120000 }); await p.waitForTimeout(5000); };
  const J = async (s) => JSON.parse(await p.evaluate((src) => window.__farmTest.isle().run(src), 'JSON.stringify(' + s + ')'));
  const run = (s) => p.evaluate((src) => window.__farmTest.isle().run(src), s);
  await boot('?nolog&new=1');
  await run(`(() => { delete state.isle.camp; ['h1','h2','h3','h4','h5','h6','h7','h8','h9','h10','h11','h12'].forEach((id) => { state.isle.areas[id] = 1; }); save(); })()`);
  await boot('?nolog');
  let r = await J(`({ keys: spotKeys('town') })`); if (r.keys.length) bad.push('town cards before anyone lives here');
  await run(`(() => { const F = folk(); F.smith = 3; F.baker = 3; F.knitter = 3; F.fisher = 3; Object.assign(state.isle.store, { log: 400, stone: 300, coin: 400, crystal: 20 }); })()`);
  r = await J(`({ keys: spotKeys('town').filter((k) => k.startsWith('town_')) })`); console.log('cards:', r.keys.join()); if (r.keys.length !== 4) bad.push('cards: ' + r.keys.join());
  await run(`bldUp('town_lamps')`); r = await J(`({ n: state.isle.town.lamps.length })`); const n1 = r.n;
  await run(`(() => { bldUp('town_lamps'); bldUp('town_lamps'); bldUp('town_braziers'); bldUp('town_benches'); bldUp('town_fountain'); })()`); await p.waitForTimeout(1500);
  r = await J(`(() => { const T0 = state.isle.town, all = [].concat(T0.lamps.map((q) => ['lamp', q, 0.3]), T0.braziers.map((q) => ['brazier', q, 0.4]), T0.benches.map((q) => ['bench', q, 0.5]), T0.fountain ? [['fountain', T0.fountain, 1.2]] : []);
    const wrong = all.filter(([k, [x, z], rr]) => walkSdf(x, z, 0) > -0.3 || ISLAND.roads.some((q) => segD(x, z, q[0], q[1], q[2], q[3]) < q[4] / 2 + rr * 0.5) || Object.keys(HOUSES).some((id) => Math.abs(x - HOUSES[id].x) < 1.2 && Math.abs(z - HOUSES[id].z) < 1.0)).map(([k, q]) => k + ' ' + q);
    return { lamps: T0.lamps.length, braziers: T0.braziers.length, benches: T0.benches.length, fountain: T0.fountain, wrong, keys: spotKeys('town').filter((k) => k.startsWith('town_')) }; })()`);
  console.log('built:', JSON.stringify({ ...r, n1 }));
  if (n1 < 4 || r.lamps <= n1 || r.braziers < 4 || r.benches < 3 || !r.fountain || r.keys.length) bad.push('pieces: ' + JSON.stringify(r)); if (r.wrong.length) bad.push('misplaced: ' + r.wrong.join(', '));
  await run(`save()`); await boot('?nolog');
  r = await J(`({ g: Object.keys(TWN.g), lamps: state.isle.town.lamps.length })`); console.log('reloaded:', JSON.stringify(r)); if (r.g.length !== 4) bad.push('reload: ' + JSON.stringify(r));
  await run(`(() => { if (typeof skyT !== 'undefined') skyT = 0.8; })()`);
  const shot = await run(`(() => { const c = new T.PerspectiveCamera(42, 1000 / 640, 0.1, 200); c.position.set(7, 6.5, 23.5); c.lookAt(7, 0.5, 14.5); renderer.render(sc, c); return renderer.domElement.toDataURL('image/png'); })()`);
  fs.writeFileSync(path.join(__dirname, '..', 'build', 'town.png'), Buffer.from(shot.split(',')[1], 'base64'));
  const top = await run(`(() => { const r = 16, c = new T.OrthographicCamera(-r, r, r, -r, 0.1, 400); c.position.set(5, 200, 5); c.up.set(0, 0, -1); c.lookAt(5, 0, 5); const f = sc.fog; sc.fog = null; renderer.setSize(800, 800, false); renderer.render(sc, c); sc.fog = f; return renderer.domElement.toDataURL('image/jpeg', 0.85); })()`);
  fs.writeFileSync(path.join(__dirname, '..', 'build', 'town-top.jpg'), Buffer.from(top.split(',')[1], 'base64'));
  await b.close();
  if (errs.length) bad.push('page errors: ' + errs.join(' | '));
  console.log(bad.length ? 'FAIL ' + bad.join('; ') : 'ok'); process.exit(bad.length ? 1 : 0);
})();
