// Market day (2026-12-13, src/isle/market.js): a stall on the village green (h3) that opens every seventh morning and
// swaps spare logs, stones, berries and honey for coins, again and again. Checks: hidden before h3, shut with the
// seven-dot sign on other days, open on day 7 with cards in its ring, a trade pays coins. Picture: build/market.png.
//   python3 tools/build.py && node tests/market.js
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 900, height: 600 } }); const errs = [], bad = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript(() => { window.__farmTest = 1; });
  await p.goto('file://' + path.resolve(path.join(__dirname, '..', 'build', 'test-isle.html')) + '?nolog&new=1');
  await p.waitForFunction(() => window.__farmTest && typeof window.__farmTest.isle === 'function', null, { timeout: 120000 }); await p.waitForTimeout(4000);
  const J = async (s) => JSON.parse(await p.evaluate((src) => window.__farmTest.isle().run(src), 'JSON.stringify(' + s + ')'));
  const run = (s) => p.evaluate((src) => window.__farmTest.isle().run(src), s);
  let r = await J(`({ vis: MARKET.g.visible, keys: spotKeys('market') })`); if (r.vis || r.keys.length) bad.push('market before h3');
  await run(`(() => { delete state.isle.camp; ['h1', 'h2', 'h3'].forEach((id) => { state.isle.areas[id] = 1; areaMark(AREA_BY[id]); }); Object.assign(state.isle.store, { log: 40, stone: 30, berry: 30 }); state.clock = 2 * DAY + 0.3 * DAY; })()`); await p.waitForTimeout(1200);
  r = await J(`({ vis: MARKET.g.visible, open: MARKET.open.visible, keys: spotKeys('market'), sign: MARKET.key })`); console.log('day 3:', JSON.stringify(r));
  if (!r.vis || r.open || r.keys.length || r.sign !== 'left4') bad.push('shut stall on day 3: ' + JSON.stringify(r));
  await run(`(() => { state.clock = 6 * DAY + 0.3 * DAY; })()`); await p.waitForTimeout(1200);
  r = await J(`({ open: MARKET.open.visible, keys: spotKeys('market'), coin: storeN('coin') })`); console.log('day 7:', JSON.stringify(r));
  if (!r.open || r.keys.join() !== 'mklog,mkstone,mkberry') bad.push('open stall on day 7: ' + JSON.stringify(r));
  const c0 = r.coin; await run(`(() => { bldUp('mklog'); })()`); await p.waitForTimeout(600); await run(`(() => { bldUp('mklog'); })()`); await p.waitForTimeout(2500);
  r = await J(`({ coin: storeN('coin'), log: storeN('log') })`); console.log('sold:', JSON.stringify(r)); if (r.log !== 16 || r.coin !== c0 + 6) bad.push('two log trades: ' + JSON.stringify(r));
  const url = await run(`(() => { const c = new T.PerspectiveCamera(40, 1.5, 0.1, 200); c.position.set(6.8, 3.2, 16.5); c.lookAt(6.8, 0.8, 10.6); renderer.render(sc, c); return renderer.domElement.toDataURL('image/png'); })()`);
  fs.writeFileSync(path.join(__dirname, '..', 'build', 'market.png'), Buffer.from(url.split(',')[1], 'base64'));
  await b.close();
  if (errs.length) bad.push('page errors: ' + errs.join(' | '));
  console.log(bad.length ? 'FAIL ' + bad.join('; ') : 'ok'); process.exit(bad.length ? 1 : 0);
})();
