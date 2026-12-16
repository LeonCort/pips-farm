// Loads a built test page headless and fails on any page error.
//   python3 tools/build.py && node tests/smoke.js [bondgard.html] [low|full|ultra]
// The graphics level (2nd argument) is picked as if by hand; Low leaves out effects, so test it too.
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const page = process.argv[2] || 'bondgard.html', gfx = process.argv[3] || '';
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1000, height: 700 } });
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript((g) => { window.__farmTest = 1; if (g) { localStorage.setItem('pips-gfx', g); localStorage.setItem('pips-gfx-by', 'hand'); } }, gfx);
  await p.goto('file://' + path.resolve(process.env.PAGE || path.join(__dirname, '..', 'build', 'test-' + page)));
  await p.waitForTimeout(6000);
  const ok = await p.evaluate(() => !!window.__pip);
  /* errors thrown inside a frame are caught by the game loop (it keeps going, the screen stays black): read them from the game log */
  const frameErr = await p.evaluate(() => { const m = window.PipsLog ? /in a frame: [^\n]*/.exec(window.PipsLog.text() || '') : null; return m ? m[0].slice(0, 300) : ''; });
  if (frameErr) errs.push(frameErr);
  await p.screenshot({ path: path.join(__dirname, '..', 'build', 'smoke-' + page.replace('.html', '.png')) });
  await b.close();
  console.log(page, gfx || 'default', ok ? 'Pip is on the island' : 'NO PIP', errs.length ? errs : 'no page errors');
  process.exit(ok && !errs.length ? 0 : 1);
})();
