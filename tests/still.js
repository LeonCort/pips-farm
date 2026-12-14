// Gather only when Pip stands still (2026-12-14, isleStep in src/isle/isle.js): walking past a tree must not start a swing,
// whether Pip is steered by keys, a pushed joystick or a tapped target; stopping by it starts one after STILL_T; setting off
// mid-swing calls the swing off and gives its energy back.
//   python3 tools/build.py && node tests/still.js
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 900, height: 600 } }); const errs = [], bad = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript(() => { window.__farmTest = 1; });
  await p.goto('file://' + path.resolve(path.join(__dirname, '..', 'build', 'test-isle.html')) + '?nolog&open=1');
  await p.waitForFunction(() => window.__farmTest && typeof window.__farmTest.isle === 'function', null, { timeout: 120000 }); await p.waitForTimeout(4000);
  const J = async (s) => JSON.parse(await p.evaluate((src) => window.__farmTest.isle().run(src), 'JSON.stringify(' + s + ')'));
  const run = (s) => p.evaluate((src) => window.__farmTest.isle().run(src), s);
  /* a ready tree with open ground on both sides along x */
  const t = await J(`(() => { const ok = (x, z) => walkSdf(x, z) < -0.4 && !nodes.some((o) => o.st !== 'gone' && Math.hypot(o.x - x, o.z - z) < 1.6 && Math.hypot(o.x - n0.x, o.z - n0.z) > 1e-6); let n0; const n = nodes.find((n) => (n0 = n) && n.kind === 'tree' && n.st === 'ready' && !n.gate && HAS[(areaAt(n.x, n.z) || {}).id] && mesaLevel(n) && !gated(n) && [-3, -2, -1, 1, 2, 3].every((d) => ok(n.x + d, n.z + 0.9))); return n ? { x: n.x, z: n.z } : null; })()`);
  if (!t) { console.log('FAIL no tree'); process.exit(1); }
  const reset = (x) => run(`(() => { work = null; hitT = 0; stillT = 0; state.isle.en = enMax(); keys = {}; joy = null; holding = false; pip.position.set(${t.x + x}, 0, ${t.z + 0.9}); target.copy(pip.position); camFocus.copy(pip.position); })()`);
  /* watch every frame for a swing while Pip crosses */
  const watch = () => run(`(() => { window.__sw = 0; const f = () => { if (work) window.__sw++; window.__swr = requestAnimationFrame(f); }; f(); })()`);
  const seen = () => J(`(() => { cancelAnimationFrame(window.__swr); return window.__sw; })()`);
  // 1 keyboard: hold D and walk past
  await reset(-3); await watch(); await p.keyboard.down('d'); await p.waitForTimeout(2600); await p.keyboard.up('d');
  let r = await seen(), x = (await J(`pip.position.x`)) - t.x; console.log('keys: swings', r, 'past by', x.toFixed(2)); if (r) bad.push('keyboard walk-by swung'); if (x < 1) bad.push('keyboard did not pass the tree');
  // 2 joystick: a pushed stick
  await reset(-3); await watch(); await run(`(() => { holding = true; joy = { x0: 100, y0: 100, dx: 60, dy: 0 }; })()`); await p.waitForTimeout(2600); await run(`(() => { joy = null; holding = false; })()`);
  r = await seen(); x = (await J(`pip.position.x`)) - t.x; console.log('joystick: swings', r, 'past by', x.toFixed(2)); if (r) bad.push('joystick walk-by swung'); if (x < 1) bad.push('joystick did not pass the tree');
  // 3 tap-to-move: a target beyond the tree
  await reset(-3); await watch(); await run(`target.set(${t.x + 3}, 0, ${t.z + 0.9})`); await p.waitForTimeout(2600);
  r = await seen(); x = (await J(`pip.position.x`)) - t.x; console.log('tap: swings', r, 'past by', x.toFixed(2)); if (r) bad.push('tap walk-by swung'); if (x < 1) bad.push('tap did not pass the tree');
  // 4 setting off mid-swing gives the energy back
  await reset(0); await p.waitForTimeout(420); r = await J(`({ work: !!work, hit: work && work.hit, en: state.isle.en })`); console.log('mid-swing:', JSON.stringify(r));
  await p.keyboard.down('a'); await p.waitForTimeout(250); await p.keyboard.up('a');
  const r2 = await J(`({ work: !!work, en: state.isle.en, max: enMax() })`); console.log('after setting off:', JSON.stringify(r2));
  if (r.work && !r.hit && (r2.work || r2.en < r2.max)) bad.push('a swing cut short kept its energy or kept going');
  // 5 tap next to the tree and stop: a swing starts
  await reset(-2); await run(`target.set(${t.x}, 0, ${t.z + 0.9})`); await p.waitForTimeout(2500);
  r = await J(`({ work: !!work, hp: nodes.find((n) => Math.abs(n.x - ${t.x}) < 1e-6 && Math.abs(n.z - ${t.z}) < 1e-6).hp, en: state.isle.en, max: enMax() })`); console.log('stopped by it:', JSON.stringify(r));
  if (r.en >= r.max) bad.push('no swing after stopping by the tree');
  await b.close();
  if (errs.length) bad.push('page errors: ' + errs.join(' | '));
  console.log(bad.length ? 'FAIL ' + bad.join('; ') : 'ok'); process.exit(bad.length ? 1 : 0);
})();
