// The waiting yard and the plan view (2026-12-14, src/isle/plan.js): everyone without a home waits in one yard; the
// overhead view shows the grid and free plots, a tap chooses one (house preview + path), the tick places it.
// Pictures: build/plan-yard.png (the yard), build/plan-view.png (the overhead view with a house chosen).
//   python3 tools/build.py && node tests/plan.js
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1000, height: 700 } }); const errs = [], bad = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript(() => { window.__farmTest = 1; });
  const url = 'file://' + path.resolve(path.join(__dirname, '..', 'build', 'test-isle.html'));
  const J = async (s) => JSON.parse(await p.evaluate((src) => window.__farmTest.isle().run(src), 'JSON.stringify(' + s + ')'));
  const run = (s) => p.evaluate((src) => window.__farmTest.isle().run(src), s);
  await p.goto(url + '?nolog&try=mixed');
  await p.waitForFunction(() => { try { return window.__farmTest.isle().run('state.isle.tryAs') === 'mixed'; } catch (e) { return false; } }, null, { timeout: 180000, polling: 1000 });
  await p.waitForTimeout(9000); await p.evaluate(() => { if (window.__ed) window.__ed.close(); }); await p.waitForTimeout(500);
  let r = await J(`({ who: planWho(), at: planWho().map((id) => { const g = LOOP_FOLK[id] ? LP.folk[id].g : PETS[id.slice(4)].g; return Math.round(Math.hypot(g.position.x - WAIT_AT.x, g.position.z - WAIT_AT.z) * 10) / 10; }), sign: signs.some((s) => s.key === 'f:knitter'), post: !!PL.post, ring: !!PL.ring })`);
  console.log('waiting:', JSON.stringify(r)); if (r.who.join() !== 'knitter,pet_cat,pet_bear' || r.at.some((d) => d > 3.2) || r.sign || !r.post || !r.ring) bad.push('yard: ' + JSON.stringify(r));
  const yard = await run(`(() => { const c = new T.PerspectiveCamera(36, 1000 / 700, 0.1, 200); c.position.set(WAIT_AT.x, 5.5, WAIT_AT.z + 8); c.lookAt(WAIT_AT.x, 0.6, WAIT_AT.z + 0.5); renderer.render(sc, c); return renderer.domElement.toDataURL('image/png'); })()`);
  fs.writeFileSync(path.join(__dirname, '..', 'build', 'plan-yard.png'), Buffer.from(yard.split(',')[1], 'base64'));
  await run(`(() => { pip.position.set(WAIT_AT.x - 2.0, 0, WAIT_AT.z + 1.9); target.copy(pip.position); })()`);
  await p.waitForFunction(() => window.__farmTest.isle().run('PL.on'), null, { timeout: 15000, polling: 300 }).catch(() => {}); await p.waitForTimeout(1500);
  r = await J(`({ on: PL.on, sel: PL.sel, free: PL.free.length, ui: !!PL.ui })`); console.log('ring opened the view:', JSON.stringify(r)); if (!r.on || r.sel !== 'knitter' || r.free < 3 || !r.ui) bad.push('open: ' + JSON.stringify(r));
  await p.waitForTimeout(1200);
  /* tap the free plot nearest (14, -10) on screen */
  const sp = await J(`(() => { const F = PL.free.slice().sort((a, b) => Math.hypot(a[0] * 4 - 14, a[1] * 4 + 10) - Math.hypot(b[0] * 4 - 14, b[1] * 4 + 10))[0], v = (cam.updateMatrixWorld(), new T.Vector3(F[0] * 4, 0.3, F[1] * 4).project(cam)); return { F, x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight }; })()`);
  await p.mouse.click(sp.x, sp.y); await p.waitForTimeout(600);
  r = await J(`({ cell: PL.cell, ghost: !!PL.ghost, dots: PL.ghost ? PL.ghost.children.length : 0 })`); console.log('tapped:', JSON.stringify(sp.F), JSON.stringify(r)); if (!r.cell || r.cell.join() !== sp.F.join() || !r.ghost || r.dots < 6) bad.push('tap: ' + JSON.stringify(r));
  await p.screenshot({ path: path.join(__dirname, '..', 'build', 'plan-view.png') });
  await run(`planPlace()`); await p.waitForTimeout(900);
  r = await J(`({ lot: state.isle.lots.knitter, walking: !!LP.folk.knitter.move, sel: PL.sel, on: PL.on })`); console.log('placed:', JSON.stringify(r)); if (!r.lot || !r.walking || r.sel !== 'pet_cat' || !r.on) bad.push('place: ' + JSON.stringify(r));
  await run(`planClose()`); await p.waitForFunction(() => window.__farmTest.isle().run("signs.some((s) => s.key === 'f:knitter')"), null, { timeout: 60000, polling: 1000 }).catch(() => {}); await p.waitForTimeout(500);
  r = await J(`({ sign: signs.some((s) => s.key === 'f:knitter'), who: planWho(), cam: cam.position.y < 30 })`); console.log('after:', JSON.stringify(r)); if (!r.sign || r.who.join() !== 'pet_cat,pet_bear' || !r.cam) bad.push('after: ' + JSON.stringify(r));
  await b.close();
  if (errs.length) bad.push('page errors: ' + errs.join(' | '));
  console.log(bad.length ? 'FAIL ' + bad.join('; ') : 'ok'); process.exit(bad.length ? 1 : 0);
})();
