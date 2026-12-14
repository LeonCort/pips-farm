// The farm fields (2026-12-13, src/isle/fields.js): an owned field is ploughed into four rows; a row's ring sows a crop;
// it grows a stage per sleep; walking along a ripe row picks it plant by plant, and the row can be sown again.
// Picture: build/fields.png.
//   python3 tools/build.py && node tests/fields.js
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
  let r = await J(`({ keys: spotKeys('row0') })`); if (r.keys.length) bad.push('row cards before the field is owned');
  await run(`(() => { delete state.isle.camp; ['h1','h2','h3','h4','h9','h11','h12','hf1','hf2','hf3'].forEach((id) => { state.isle.areas[id] = 1; }); Object.assign(state.isle.store, { log: 100, stone: 50, berry: 80, coin: 60 }); save(); })()`);
  await boot('?nolog'); await p.waitForTimeout(1200);
  r = await J(`({ soil: Object.keys(FLD.soil), keys: spotKeys('row0'), ring: SPOT_AT.row0, land: FROWS.every((R) => [R.x0, (R.x0 + R.x1) / 2, R.x1, R.x1 + 1.35].every((x) => walkSdf(x, R.z, 0) < 0)) })`);
  console.log('owned:', JSON.stringify(r)); if (r.soil.length !== 3 || r.keys.join() !== 'row0carrot,row0bush' || !r.land) bad.push('fields: ' + JSON.stringify(r));
  await run(`(() => { bldUp('row0carrot'); bldUp('row1bush'); bldUp('row4carrot'); })()`);
  r = await J(`({ f: state.isle.fields, keys: spotKeys('row0') })`); if (!r.f[0] || r.f[0].kind !== 'carrot' || r.keys.length) bad.push('sowing: ' + JSON.stringify(r));
  await run(`tierWake()`); r = await J(`({ ripe: [0, 1].map((n) => fieldRipe(state.isle.fields[n])) })`); console.log('after a sleep:', JSON.stringify(r)); if (r.ripe.join() !== 'true,false') bad.push('growth: ' + JSON.stringify(r));
  const c0 = (await J(`({ c: storeN('coin') })`)).c;
  const R0 = await J(`FROWS[0]`);
  for (let x = R0.x0 - 0.5; x <= R0.x1 + 0.5; x += 0.4) { await run(`(() => { pip.position.set(${x}, 0, ${R0.z}); target.copy(pip.position); })()`); await p.waitForTimeout(90); }
  await p.waitForTimeout(1500);
  r = await J(`({ f0: state.isle.fields[0] || null, coin: storeN('coin'), keys: spotKeys('row0') })`); console.log('picked:', JSON.stringify(r), 'coins before', c0);
  if (r.f0 || r.coin !== c0 + 8 || r.keys.join() !== 'row0carrot,row0bush') bad.push('picking: ' + JSON.stringify(r));
  /* picture: one row of each crop at each stage */
  await run(`(() => { state.isle.areas.m0 = 1; HAS.m0 = 1; state.isle.areas.r0 = 1; HAS.r0 = 1; const S = fieldS(); ['carrot', 'bush', 'sunflower', 'pumpkin'].forEach((k, r) => { S[r] = { kind: k, age: CROP[k].days, got: 0 }; S[4 + r] = { kind: k, age: 0, got: 0 }; S[8 + r] = { kind: k, age: Math.ceil(CROP[k].days / 2), got: 0 }; }); for (let n = 0; n < 12; n++) fieldRow(n); pip.position.set(-12, 0, -5); target.copy(pip.position); })()`);
  await p.waitForTimeout(800);
  const shot = await run(`(() => { const c = new T.PerspectiveCamera(40, 1000 / 640, 0.1, 200); c.position.set(-15, 9, -3); c.lookAt(-21, 0, -13); renderer.render(sc, c); return renderer.domElement.toDataURL('image/png'); })()`);
  fs.writeFileSync(path.join(__dirname, '..', 'build', 'fields.png'), Buffer.from(shot.split(',')[1], 'base64'));
  await b.close();
  if (errs.length) bad.push('page errors: ' + errs.join(' | '));
  console.log(bad.length ? 'FAIL ' + bad.join('; ') : 'ok'); process.exit(bad.length ? 1 : 0);
})();
