// Test states (2026-12-14, src/isle/trial.js): isle.html?try=<state> sets up the island and reloads once; checks who
// waits for a plot in each state and that the picker shows.
//   python3 tools/build.py && node tests/trial.js
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1000, height: 640 } }); const errs = [], bad = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript(() => { window.__farmTest = 1; });
  const url = 'file://' + path.resolve(path.join(__dirname, '..', 'build', 'test-isle.html'));
  const want = { mason: 'mason', friends: 'mason', cat: 'pet_cat', wolf: 'pet_wolf', bear: 'pet_bear', pets: 'pet_cat', mixed: 'knitter', homes: null, start: null };
  for (const [st, who] of Object.entries(want)) {
    await p.goto(url + '?nolog&try=' + st);
    await p.waitForFunction((s) => { try { return window.__farmTest.isle().run('state.isle.tryAs') === s && /try=/.test(location.search); } catch (e) { return false; } }, st, { timeout: 180000, polling: 1000 });
    await p.waitForTimeout(4000);
    const r = JSON.parse(await p.evaluate(() => window.__farmTest.isle().run('JSON.stringify({ who: lotWho(), rings: (lotWho() ? lotFreeAll(lotWho()).length : 0), ui: !!TRY.ui, areas: Object.keys(state.isle.areas).length })')));
    console.log(st, JSON.stringify(r)); if (r.who !== who || !r.ui || (who && !r.rings)) bad.push(st + ': ' + JSON.stringify(r));
  }
  await b.close();
  if (errs.length) bad.push('page errors: ' + errs.join(' | '));
  console.log(bad.length ? 'FAIL ' + bad.join('; ') : 'ok'); process.exit(bad.length ? 1 : 0);
})();
