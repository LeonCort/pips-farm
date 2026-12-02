// Heron Isle frog choir (2026-12-02): the tune must be forgiving. Crossing a wrong frog on the way (the pads touch),
// stepping back onto a frog that already sang, or standing still for a while must never lose the tune so far.
//   python3 tools/build.py && node tests/frogs.js
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1000, height: 700 } });
  const errs = [], bad = [];
  p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript(() => { window.__farmTest = 1; });
  await p.goto('file://' + path.resolve(path.join(__dirname, '..', 'build', 'test-isle.html')) + '?open=1&new=1');
  await p.waitForTimeout(7000);
  const run = (src) => p.evaluate((s) => window.__farmTest.isle().run(s), src);
  const wait = async (src, ms) => { for (let t = 0; t < ms; t += 250) { if (await run(src)) return true; await p.waitForTimeout(250); } return false; };
  await run('try { xpGain = () => {}; } catch (e) {}');
  await run('heronS().open = 1');
  if (!(await wait('!!(HAS.r5 && HR.g && HR.frogs.length === 5)', 40000))) { console.log('Heron Isle did not rise', errs); await b.close(); process.exit(1); }
  const go = (x, z) => run(`(() => { pip.position.set(${x}, -0.33, ${z}); target.set(${x}, 0, ${z}); camFocus.set(${x}, 0, ${z}); })()`);
  const pad = (k) => run(`HERON.pads[${k}]`);
  const bank = [-28, 36.3]; /* the willow's bank, off every pad */
  const step = async (k, ms) => { const q = await pad(k); await go(q[0], q[1]); await p.waitForTimeout(ms || 900); return run('[HR.on, HR.prog, !!HR.sing]'); };
  await go(...bank); await p.waitForTimeout(800);
  const log = [];
  log.push(['0', await step(0)]);
  log.push(['1 wrong, on the way', await step(1)]);
  if (log[1][1][1] !== 1) bad.push('a wrong frog lost the tune: ' + JSON.stringify(log[1]));
  log.push(['2', await step(2)]);
  log.push(['off 2 and back on 2', (await go(...bank), await p.waitForTimeout(700), await step(2))]);
  if (log[3][1][1] !== 2) bad.push('stepping back on the same frog lost the tune: ' + JSON.stringify(log[3]));
  log.push(['0 again (already sang)', await step(0)]);
  log.push(['1', await step(1)]);
  await p.waitForTimeout(7000); /* standing still a long while */
  const still = await run('HR.prog'); log.push(['after standing still', still]);
  if (still !== 3) bad.push('standing still lost the tune: prog ' + still);
  log.push(['3', await step(3)]);
  log.push(['4', await step(4, 400)]);
  if (!(await wait('heronS().choir === 1', 30000))) bad.push('the choir never sang');
  await p.screenshot({ path: path.join(__dirname, '..', 'build', 'frogs-sung.png') });
  await b.close();
  console.log(log.map((l) => l[0] + ': ' + JSON.stringify(l[1])).join('\n'));
  console.log(bad.length || errs.length ? ['FAIL', bad, errs] : 'frog choir is forgiving, no page errors');
  process.exit(bad.length || errs.length ? 1 : 0);
})();
