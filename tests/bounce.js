// Bouncing in the Meadow, first slice (2026-12-02): grassy banks on m0 and m1, red caps (walk over = hop up a bank, stand
// still = big bounce), a honeycomb shaken down, puffballs, spores planted on moss, a cap hidden in the tall grass.
// Shots go to build/bounce-*.png.   python3 tools/build.py && node tests/bounce.js
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1000, height: 700 } });
  const errs = [], bad = [];
  p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript(() => { window.__farmTest = 1; localStorage.setItem('pips-avatar', JSON.stringify({ skin: 1, hs: 6, hc: 1, sh: 0, bs: 0, bc: 0, ss: 0, sc: 0 })); });
  await p.goto('file://' + path.resolve(path.join(__dirname, '..', 'build', 'test-isle.html')) + '?open=1&new=1');
  await p.waitForTimeout(7000);
  const run = (src) => p.evaluate((s) => window.__farmTest.isle().run(s), src);
  const shot = (n) => p.screenshot({ path: path.join(__dirname, '..', 'build', 'bounce-' + n + '.png') });
  const go = (x, z, on) => run(`(() => { MS.on = ${on ? "MS.list.find((m) => m.id === '" + on + "')" : 'null'}; BN.fly = null; BN.charged = null; BN.want = null; pip.position.set(${x}, MS.on ? mesaTop(MS.on) : 0, ${z}); target.set(${x}, 0, ${z}); camFocus.set(${x}, 0, ${z}); })()`);
  const T = () => run('bnTest()');
  const wait = (ms) => p.waitForTimeout(ms);
  await run('try { xpGain = () => {}; } catch (e) {}');
  await run("state.ctrl = 'tap'");
  const banks = await run("MS.list.filter((m) => m.bank).map((m) => m.id)");
  if (banks.join() !== 'm0a,m0b,m1a,m2a,m2b') bad.push('banks: ' + banks);
  let t = await T(); if (t.caps.join() !== 'c0,c1,c2?,c3,c4@m2a,c5') bad.push('caps: ' + t.caps);
  // the view of the first Meadow square from the bridge
  await go(0.5, -11.5); await wait(2500); await shot('m0');
  // walk over the red cap: a hop up onto the low bank
  await go(-1.8, -14.6); await run('target.set(-1.8, 0, -20.4)'); await wait(1600); await shot('hop');
  await wait(3500); t = await T(); if (t.on !== 'm0a') bad.push('no hop up onto the bank: ' + JSON.stringify(t));
  // walk off the edge: a hop down
  await run('target.set(-1.6, 0, -14.5)'); await wait(4000); t = await T(); if (t.on !== null || t.y !== 0) bad.push('no hop down: ' + JSON.stringify(t));
  // the spring flower: a fixed arc through the honeycomb, onto its pad
  const honey0 = t.honey; await go(3.0, -14.2); await run('target.set(3.0, 0, -15.4)'); await wait(1400); await shot('spring'); await wait(9000);
  t = await T(); if (t.honey < honey0 + 2 || !('h0' in t.hang)) bad.push('no honey from the spring arc: ' + JSON.stringify([honey0, t]));
  if (Math.hypot(t.pos[0] - 3.0, t.pos[1] + 18.2) > 0.3) bad.push('the spring did not land on its pad: ' + JSON.stringify(t));
  // a puffball: a spore on Pip's hat
  await go(1.2, -18.6); await run('target.set(1.2, 0, -19.4)'); await wait(2500); t = await T(); if (!t.spore) bad.push('no spore from the puffball: ' + JSON.stringify(t));
  await shot('spore');
  // the moss on the low bank: a new red cap; walk over it toward the high bank
  await go(-1.0, -20.5, 'm0a'); await run('target.set(-1.9, 0, -20.5)'); await wait(2500); t = await T(); if (!t.plant.s0 || t.spore) bad.push('no cap planted: ' + JSON.stringify(t));
  await run('target.set(-0.9, 0, -20.5)'); await wait(2000); await shot('planted');
  await run('target.set(-3.7, 0, -20.5)'); await wait(4500); t = await T(); if (t.on !== 'm0b') bad.push('no hop up to the high bank: ' + JSON.stringify(t));
  await shot('high');
  // standing on a red cap does nothing
  await go(-1.8, -17.7); await wait(2500); t = await T(); if (t.fly || t.on) bad.push('standing on a cap threw Pip: ' + JSON.stringify(t));
  // a tap on the low bank from the ground: Pip goes by the cap
  await go(0.5, -13.0); await run('target.set(-1.2, 0, -20.0)'); await wait(12000); t = await T(); if (t.on !== 'm0a') bad.push('the tap did not go by the cap: ' + JSON.stringify(t));
  // the spring in the tall grass is seen once the grass round it is cut, and its arc goes through the apples
  await run("nodes.filter((n) => n.kind === 'tall' && !n.dead && Math.hypot(n.x + 9.3, n.z + 16.675) < 0.6).forEach((n) => tallCut(n))"); await wait(1500);
  t = await T(); if (t.caps.indexOf('c2') < 0) bad.push('the hidden spring did not show: ' + t.caps);
  const berry0 = t.berry; await go(-8.5, -16.675); await run('target.set(-9.3, 0, -16.675)'); await wait(10000); t = await T(); if (t.berry < berry0 + 3) bad.push('no apples from the spring arc: ' + JSON.stringify([berry0, t]));
  await go(-10.5, -13.8); await wait(2000); await shot('m1');
  // m1: spore, plant on the moss east of the bank, walk over it west onto the bank
  await go(-11.4, -18.9); await run('target.set(-11.4, 0, -19.6)'); await wait(2500);
  await run('target.set(-12.4, 0, -15.2)'); await wait(6000); t = await T(); if (!t.plant.s1) bad.push('no cap on the m1 moss: ' + JSON.stringify(t));
  await run('target.set(-11.4, 0, -15.2)'); await wait(2000); await run('target.set(-15.0, 0, -15.2)'); await wait(5000); t = await T(); if (t.on !== 'm1a') bad.push('no hop onto the m1 bank: ' + JSON.stringify(t));
  // the orchard (m2): a red cap up to the low terrace, another up to the high one; the spring throws to the top through the apples
  await go(14.7, -19.0); await run('target.set(14.7, 0, -23.6)'); await wait(7000); t = await T(); if (t.on !== 'm2a') bad.push('no hop onto the low terrace: ' + JSON.stringify(t));
  await run('target.set(14.0, 0, -24.3)'); await wait(3000); await run('target.set(16.2, 0, -24.3)'); await wait(6000); t = await T(); if (t.on !== 'm2b') bad.push('no hop onto the high terrace: ' + JSON.stringify(t));
  const far = await run('BN.caps.filter((c) => c.spring).map((c) => c.dots[0].visible)'); if (far.some((v) => v)) bad.push('spring arcs show from far away: ' + far);
  const b2 = (await T()).berry; await go(11.9, -21.2); await run('target.set(11.9, 0, -22.4)'); await wait(1500); await shot('orchard'); await wait(9000);
  t = await T(); if (t.on !== 'm2b' || t.berry < b2 + 3) bad.push('the orchard spring did not reach the top through the apples: ' + JSON.stringify([b2, t]));
  // old save: reload keeps the planted caps
  const kept = await run('save(); JSON.stringify(JSON.parse(localStorage.getItem(SAVE_KEY)).isle.bnc)'); await wait(1000); await p.goto('file://' + path.resolve(path.join(__dirname, '..', 'build', 'test-isle.html')) + '?open=1'); await wait(7000); t = await T(); if (t.caps.indexOf('s0@m0a') < 0 || t.caps.indexOf('s1') < 0) bad.push('planted caps lost on reload: ' + t.caps + ' saved ' + kept + ' now ' + JSON.stringify(await run('state.isle.bnc')));
  console.log(errs.length ? 'ERRORS ' + errs.join(' | ') : 'no page errors'); console.log(bad.length ? 'FAIL\n' + bad.join('\n') : 'all bounce checks passed');
  await b.close(); process.exit(bad.length || errs.length ? 1 : 0);
})();
