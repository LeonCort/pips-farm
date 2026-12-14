// Pet homes (2026-12-13, src/isle/pethomes.js): once the cat (or wolf, or bear) is found, the free plots glow with a paw;
// standing on one claims it, a ring there builds the pet's home, its path is laid, and a reload keeps it all.
// Picture of all three homes: build/pethomes.png.
//   python3 tools/build.py && node tests/pethomes.js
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
  await run(`(() => { const C = state.isle.camp; Object.assign(state.isle.bld, { tent: 1, fire: 1, crate: 1, kennel: 1, stump: 1 }); C.dog = 1; C.pets = {};
    ['h1','h2','h3','h4','h5','h6','h7','h8','h9','h10','h11','h12'].forEach((id) => { state.isle.areas[id] = 1; }); const F = folk(); F.smith = 3; F.baker = 3;
    Object.assign(state.isle.store, { log: 200, stone: 100, berry: 50, coin: 100, honey: 5 }); save(); })()`);
  await boot('?nolog');
  await p.waitForTimeout(1500);
  let r = await J(`({ who: lotWho(), n: (lotWho() ? lotFreeAll(lotWho()).length : 0) })`); console.log('no pets found:', JSON.stringify(r)); if (r.who || r.n) bad.push('rings before any pet is found');
  await run(`(() => { state.isle.camp.pets = { cat: 1, wolf: 1, bear: 1 };  })()`); await p.waitForTimeout(1800);
  r = await J(`({ who: lotWho(), n: (lotWho() ? lotFreeAll(lotWho()).length : 0) })`); console.log('cat found:', JSON.stringify(r)); if (r.who !== 'pet_cat' || r.n < 6) bad.push('paw rings: ' + JSON.stringify(r));
  const targets = [['pet_cat', -6, -10], ['pet_wolf', 6, -14], ['pet_bear', -12, 4]];
  for (const [id, tx, tz] of targets) {
    await run(`(() => { const F = lotFreeAll('${id}'); F.sort((a, b) => Math.hypot(a[0] * 4 - ${tx}, a[1] * 4 - ${tz}) - Math.hypot(b[0] * 4 - ${tx}, b[1] * 4 - ${tz})); lotPick('${id}', F[0][0], F[0][1]); })()`);
    await p.waitForTimeout(1300);
    r = await J(`({ keys: spotKeys('${id}'), at: SPOT_AT['${id}'], H: HOUSES['${id}'] && [HOUSES['${id}'].x, HOUSES['${id}'].z] })`);
    if (r.keys.join() !== id || !r.H || Math.abs(r.at[0] - (r.H[0] + 0.8)) > 0.01) bad.push(id + ' ring: ' + JSON.stringify(r));
    await run(`bldUp('${id}')`); await p.waitForTimeout(900);
    r = await J(`({ mesh: !!PH.m['${id}'], roads: (HOUSES['${id}'].roads || []).length, keys: spotKeys('${id}') })`); console.log(id, JSON.stringify(r));
    if (!r.mesh || !r.roads || r.keys.length) bad.push(id + ' built: ' + JSON.stringify(r)); }
  r = await J(`({ who: lotWho(), n: (lotWho() ? lotFreeAll(lotWho()).length : 0) })`); if (r.who || r.n) bad.push('rings left: ' + JSON.stringify(r));
  await run(`save()`); await boot('?nolog');
  r = await J(`({ m: Object.keys(PH.m), roads: ['pet_cat', 'pet_wolf', 'pet_bear'].map((id) => HOUSES[id] && (HOUSES[id].roads || []).length) })`); console.log('reloaded:', JSON.stringify(r));
  if (r.m.length !== 3 || r.roads.some((n) => !n)) bad.push('reload: ' + JSON.stringify(r));
  /* picture: the three side by side, just for the picture */
  await run(`(() => { ['pet_cat', 'pet_wolf', 'pet_bear'].forEach((id, k) => { PH.m[id].position.set(7 + k * 3.4, 0, -24); }); for (let k = nodes.length - 1; k >= 0; k--) { const n = nodes[k]; if (n.x > 4 && n.x < 18 && n.z > -27 && n.z < -18) { sc.remove(n.g); nodes.splice(k, 1); } } })()`);
  const shot = await run(`(() => { const c = new T.PerspectiveCamera(32, 1000 / 640, 0.1, 200); c.position.set(10.4, 4.2, -16); c.lookAt(10.4, 0.5, -24); renderer.render(sc, c); return renderer.domElement.toDataURL('image/png'); })()`);
  fs.writeFileSync(path.join(__dirname, '..', 'build', 'pethomes.png'), Buffer.from(shot.split(',')[1], 'base64'));
  await b.close();
  if (errs.length) bad.push('page errors: ' + errs.join(' | '));
  console.log(bad.length ? 'FAIL ' + bad.join('; ') : 'ok'); process.exit(bad.length ? 1 : 0);
})();
