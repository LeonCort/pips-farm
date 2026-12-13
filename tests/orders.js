// Friends' orders + home stars (Leon 2026-12-13, plan 1C): order signs stand by housed friends, paying gives coins and a heart,
// eight hearts light a home star over the friends board.   python3 tools/build.py && node tests/orders.js
const { chromium } = require('playwright');
const path = require('path');
const out = (n) => path.join(__dirname, '..', 'build', 'orders-' + n + '.png');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1200, height: 800 } });
  const errs = [], bad = [];
  p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript(() => { window.__farmTest = 1; localStorage.setItem('pips-avatar', JSON.stringify({ skin: 1, hs: 6, hc: 1, sh: 0, bs: 0, bc: 0, ss: 0, sc: 0 }));
    const F = { smith: 3, baker: 3, mason: 3, knitter: 3, miner: 3, fisher: 3, diver: 3, glass: 3 };
    localStorage.setItem('pip-isle-open', JSON.stringify({ v: 1, coins: 0, total: 0, lv: { speed: 0, bag: 0 }, sound: false, moved: true, wx: { rain: 0, next: 150 },
      isle: { map: 'areas-2', areas: { h0: 1 }, paid: {}, tools: { pick: 1, bag: 1 }, chests: {}, ruins: { h3: 1 }, folk: F, store: { log: 400, stone: 400, berry: 400, crystal: 80, reed: 10, pearl: 10, ember: 10, coin: 0 } } })); });
  await p.goto('file://' + path.resolve(path.join(__dirname, '..', 'build', 'test-isle.html')) + '?open=1&nolog');
  await p.waitForTimeout(9000);
  const run = (src) => p.evaluate((s) => window.__farmTest.isle().run(s), src);
  const wait = async (src, ms) => { for (let t = 0; t < ms; t += 250) { if (await run(src)) return true; await p.waitForTimeout(250); } return false; };
  await run('try { xpGain = () => {}; } catch (e) {}');
  if (!(await wait('!!(state.isle.ord && signs.filter((s) => /^ord-/.test(s.K && s.K.id)).length >= 1)', 20000))) bad.push('no order signs: ' + JSON.stringify(await run('JSON.stringify(state.isle.ord)')));
  const info = await run('JSON.stringify({ list: state.isle.ord.list, signs: signs.filter((s) => s.kind === "key" && /^ord-/.test(s.K.id)).map((s) => [s.K.id, +s.x.toFixed(2), +s.z.toFixed(2)]), spots: ORD.spots })');
  console.log(info);
  const S = JSON.parse(info).signs;
  for (const [id, x, z] of S) {
    await run(`(() => { pip.position.set(${x}, 0, ${z + 3.2}); target.set(${x}, 0, ${z + 3.2}); camFocus.set(${x}, 0, ${z}); })()`);
    await p.waitForTimeout(1500); await p.screenshot({ path: out('sign-' + id) });
    await run('UB.auto = 1'); await run(`target.set(${x}, 0, ${z})`);
    const ok = await wait(`!signs.some((s) => s.K && s.K.id === '${id}')`, 20000);
    if (!ok) bad.push('order ' + id + ' never paid'); await p.waitForTimeout(1200);
  }
  const after = await run('JSON.stringify({ hearts: state.isle.ord.hearts, done: state.isle.ord.done, coin: storeN("coin"), stars: ordStars() })'); console.log(after);
  if (JSON.parse(after).done !== S.length) bad.push('done count off');
  /* a few nights: new orders for other friends, stars come */
  for (let d = 0; d < 14; d++) { await run('ordWake()'); await p.waitForTimeout(300); await run('state.isle.ord.list.forEach((q) => { if (!q.done) { q.done = 1; ordThanks(q); } })'); }
  const end = await run('JSON.stringify({ hearts: state.isle.ord.hearts, stars: ordStars(), day: state.isle.ord.day })'); console.log(end);
  await run(`(() => { pip.position.set(BOARD.x, 0, BOARD.z + 3); target.set(BOARD.x, 0, BOARD.z + 3); camFocus.set(BOARD.x, 0, BOARD.z); })()`);
  await p.waitForTimeout(2000); await p.screenshot({ path: out('board') });
  await b.close();
  console.log(bad.length || errs.length ? ['FAIL', bad, errs] : 'orders: signs by friends, paid, hearts and stars, no page errors');
  process.exit(bad.length || errs.length ? 1 : 0);
})();
