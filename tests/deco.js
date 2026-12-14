// Decor on the plot grid (2026-12-13, src/isle/deco.js): the town ring offers decor again and again; buying one makes
// the free plots glow; standing on one places it; it takes its plot (no home or decor right beside it); a reload keeps
// it; after the ending decor is free. Picture of all five: build/deco.png.
//   python3 tools/build.py && node tests/deco.js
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
  await run(`(() => { Object.assign(state.isle.bld, { tent: 1, fire: 1, crate: 1, kennel: 1, stump: 1 }); state.isle.camp.dog = 1; state.isle.camp.pets = {};
    ['h1','h2','h3','h4','h5','h6','h7','h8','h9','h10','h11','h12'].forEach((id) => { state.isle.areas[id] = 1; }); const F = folk(); F.smith = 3; F.baker = 3;
    Object.assign(state.isle.store, { log: 200, stone: 200, berry: 80, coin: 200, crystal: 10 }); save(); })()`);
  await boot('?nolog'); await p.waitForTimeout(1200);
  let r = await J(`({ keys: spotKeys('town'), who: lotWho() })`); console.log('cards:', r.keys.join()); if (!['deco_flowers', 'deco_pond', 'deco_grove', 'deco_picnic', 'deco_statue'].every((k) => r.keys.includes(k)) || r.who) bad.push('cards: ' + JSON.stringify(r));
  const placed = [];
  for (const [kind, tx, tz] of [['pond', -14, 6], ['flowers', 6, -14], ['grove', -10, -2], ['picnic', 14, -10], ['statue', -4, 10]]) {
    await run(`bldUp('deco_${kind}')`); await p.waitForTimeout(1300);
    r = await J(`({ who: lotWho(), rings: (lotWho() ? lotFreeAll(lotWho()).length : 0), keys: spotKeys('town').filter((k) => k.startsWith('deco')) })`); if (r.who !== 'deco' || !r.rings || r.keys.length) bad.push(kind + ' placing: ' + JSON.stringify(r));
    r = await J(`(() => { const F = lotFreeAll('deco'); F.sort((a, b) => Math.hypot(a[0] * 4 - ${tx}, a[1] * 4 - ${tz}) - Math.hypot(b[0] * 4 - ${tx}, b[1] * 4 - ${tz})); decoPlace(state.isle.decoPlacing, F[0][0], F[0][1]); return F[0]; })()`); placed.push(r);
    await p.waitForTimeout(700); }
  r = await J(`({ deco: state.isle.deco, who: lotWho(), placing: state.isle.decoPlacing || null, m: DCR.m.filter(Boolean).length, free: lotFreeAll('mason').filter(([i, j]) => state.isle.deco.some(([k, a, c]) => lotClash([i, j, 1, 1, lotG(lotSize('mason'))], [a, c, 1, 1, lotG(LOT.size.deco)]))).length })`);
  console.log('placed:', JSON.stringify(r));
  if (r.deco.length !== 5 || r.who || r.placing || r.m !== 5 || r.free) bad.push('placed: ' + JSON.stringify(r));
  await run(`save()`); await boot('?nolog');
  r = await J(`({ m: DCR.m.filter(Boolean).length })`); if (r.m !== 5) bad.push('reload: ' + JSON.stringify(r));
  await run(`(() => { const F = folk(); Object.keys(LOOP_FOLK).concat(['smith', 'baker']).forEach((id) => { F[id] = 3; }); Object.keys(LOOP_MON).forEach((m) => { mons()[m] = 1; }); })()`);
  r = await J(`({ done: loopAllDone(), keys: decoKeys().length, cost: BLD.deco_statue.cost[1] })`); console.log('after the ending:', JSON.stringify(r)); if (!r.done || Object.keys(r.cost).length) bad.push('free after the ending: ' + JSON.stringify(r));
  /* picture: the five in a row, just for the picture */
  await run(`(() => { DCR.m.forEach((g, k) => g.position.set(4 + k * 4, 0, -24)); for (let k = nodes.length - 1; k >= 0; k--) { const n = nodes[k]; if (n.x > 1 && n.x < 23 && n.z > -28 && n.z < -19) { sc.remove(n.g); nodes.splice(k, 1); } } })()`);
  const shot = await run(`(() => { const c = new T.PerspectiveCamera(44, 1000 / 640, 0.1, 200); c.position.set(12, 10.5, -11.5); c.lookAt(12, 0.4, -24); renderer.render(sc, c); return renderer.domElement.toDataURL('image/png'); })()`);
  fs.writeFileSync(path.join(__dirname, '..', 'build', 'deco.png'), Buffer.from(shot.split(',')[1], 'base64'));
  await b.close();
  if (errs.length) bad.push('page errors: ' + errs.join(' | '));
  console.log(bad.length ? 'FAIL ' + bad.join('; ') : 'ok'); process.exit(bad.length ? 1 : 0);
})();
