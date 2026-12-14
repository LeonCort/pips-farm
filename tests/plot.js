// The home plot (2026-12-13, src/isle/plot.js): six lots in h4. Checks that the lots' rings show only once h4 is Pip's,
// that a berry bed can be built from a lot's ring and has berries at once, that walking up gathers them, that they are
// back after a sleep (tierWake), and that the beehive is only offered once the Meadow is open. Picture: build/plot.png.
//   python3 tools/build.py && node tests/plot.js
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 900, height: 600 } }); const errs = [], bad = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript(() => { window.__farmTest = 1; });
  await p.goto('file://' + path.resolve(path.join(__dirname, '..', 'build', 'test-isle.html')) + '?nolog&new=1');
  await p.waitForFunction(() => window.__farmTest && typeof window.__farmTest.isle === 'function', null, { timeout: 120000 }); await p.waitForTimeout(4000);
  const J = async (s) => JSON.parse(await p.evaluate((src) => window.__farmTest.isle().run(src), 'JSON.stringify(' + s + ')'));
  const run = (s) => p.evaluate((src) => window.__farmTest.isle().run(src), s);
  let r = await J(`({ keys: spotKeys('lot0'), fence: !!PLOT.fence && PLOT.fence.visible })`); if (r.keys.length || r.fence) bad.push('the plot shows before h4: ' + JSON.stringify(r));
  await run(`(() => { delete state.isle.camp; ['h11', 'h4', 'h9'].forEach((id) => { state.isle.areas[id] = 1; areaMark(AREA_BY[id]); }); Object.assign(state.isle.store, { log: 60, berry: 30, stone: 20, honey: 3 }); })()`); await p.waitForTimeout(800);
  r = await J(`({ keys: spotKeys('lot0'), fence: PLOT.fence.visible })`); console.log('h4 owned:', JSON.stringify(r));
  if (!r.fence || r.keys.join() !== 'lot0bed,lot0flowers') bad.push('lot cards with h4 and no Meadow: ' + r.keys.join());
  await run(`bldUp('lot0bed')`); await p.waitForTimeout(600);
  r = await J(`({ plot: state.isle.plot, keys: spotKeys('lot0'), ripe: PLOT.m[0].userData.ripe.visible, berry: storeN('berry') })`); console.log('built:', JSON.stringify(r));
  if (!r.plot[0] || r.plot[0].kind !== 'bed' || r.keys.length || !r.ripe) bad.push('the berry bed');
  const b0 = r.berry; await run(`(() => { pip.position.set(${-15}, 0, ${-14 + 1.4}); target.copy(pip.position); camFocus.copy(pip.position); })()`); await p.waitForTimeout(2500);
  r = await J(`({ ready: state.isle.plot[0].ready, berry: storeN('berry') })`); console.log('gathered:', JSON.stringify(r)); if (r.ready || r.berry !== b0 + 4) bad.push('gathering the bed: ' + JSON.stringify(r));
  await run(`(() => { pip.position.set(-12, 0, -6.5); target.copy(pip.position); tierWake(); })()`); r = await J(`({ ready: state.isle.plot[0].ready })`); if (!r.ready) bad.push('not ready after a sleep');
  await run(`(() => { state.isle.areas.m0 = 1; areaMark(AREA_BY.m0); bldUp('lot1hive'); bldUp('lot2flowers'); })()`); await p.waitForTimeout(800);
  r = await J(`({ plot: state.isle.plot })`); if (!r.plot[1] || !r.plot[2]) bad.push('hive or flowers not built: ' + JSON.stringify(r.plot));
  const url = await run(`(() => { const c = new T.PerspectiveCamera(40, 1.5, 0.1, 200); c.position.set(-12, 7, -3.5); c.lookAt(-12, 0, -12); renderer.render(sc, c); return renderer.domElement.toDataURL('image/png'); })()`);
  fs.writeFileSync(path.join(__dirname, '..', 'build', 'plot.png'), Buffer.from(url.split(',')[1], 'base64'));
  await b.close();
  if (errs.length) bad.push('page errors: ' + errs.join(' | '));
  console.log(bad.length ? 'FAIL ' + bad.join('; ') : 'ok'); process.exit(bad.length ? 1 : 0);
})();
