// Sun Lagoon, first slice (2026-11-30): the Landing Beach and the Rock Pools stand, every bubble spot lies in water, Pip
// swims with the ring (and not without it), and stopping on bubbles dives for a shell. Shots go to build/lagoon-*.png.
//   python3 tools/build.py && node tests/lagoon.js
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
  const shot = (n) => p.screenshot({ path: path.join(__dirname, '..', 'build', 'lagoon-' + n + '.png') });
  const go = (x, z) => run(`(() => { pip.position.set(${x}, 0, ${z}); target.set(${x}, 0, ${z}); camFocus.set(${x}, 0, ${z}); })()`);
  const own = await run('[!!HAS.l0, !!HAS.l1]');
  if (!own[0] || !own[1]) bad.push('islets not risen: ' + own);
  const dry = await run('SL_SPOTS.filter((S) => (!S.need || HAS[S.need]) && !(S.until && HAS[S.until]) && walkSdf(S.x, S.z) < 0.6).map((S) => S.id + " " + walkSdf(S.x, S.z).toFixed(2))');
  if (dry.length) bad.push('bubbles too near land: ' + dry.join(', '));
  // the view from the bakery's beach, over the bridge
  await go(1.2, 15); await p.waitForTimeout(2000); await shot('bridge');
  // no ring: the water's edge stops Pip
  await go(-2, 32); await run('target.set(-2, 0, 39)'); await p.waitForTimeout(2500);
  const dryZ = await run('pip.position.z'); if (dryZ > 34.6) bad.push('walked into the lagoon without the ring: z=' + dryZ.toFixed(2));
  // with the ring he swims out
  await run('state.isle.bld.ring = 2'); await run('target.set(-2, 0, 39)'); await p.waitForTimeout(3000);
  const sw = await run('slTest()'); if (sw.swim < 0.8 || !sw.ring) bad.push('not swimming: ' + JSON.stringify(sw));
  await shot('swim');
  // stop on the bubbles: a dive and a shell
  const before = (await run('slTest()')).shell;
  await run('target.set(-3.6, 0, 37.2)'); await p.waitForTimeout(3500);
  await run('state.isle.en = 20');
  const midDive = await run('slTest()'); await p.waitForTimeout(500); await shot('dive');
  await p.waitForTimeout(2500);
  const after = await run('slTest()'); if (after.shell <= before) bad.push('no shell from a dive: ' + JSON.stringify([before, midDive, after]));
  if (after.ready.indexOf('e') >= 0) bad.push('the dived spot still shows bubbles');
  // the golden bubbles in the middle of the lagoon
  await run('target.set(0.6, 0, 40.6)'); await p.waitForTimeout(14000); /* swiftshader runs few frames a second, and each frame's step is capped */
  const gold = await run('[!!slS().gold.G1, state.isle.store.coin || 0, +pip.position.x.toFixed(2), +pip.position.z.toFixed(2), state.isle.en, SL.still, +target.x.toFixed(2), +target.z.toFixed(2), walkSdf(0.6, 40.6), slSdf(0.6, 40.6)]'); if (!gold[0]) bad.push('golden bubbles gave nothing');
  // the current: it carries Pip along (step 3)
  await go(-1.5, 46.4); await run('target.set(-1.5, 0, 46.4)'); await p.waitForTimeout(1500);
  const f0 = await run('[pip.position.x, pip.position.z, slTest().flow]'); await p.waitForTimeout(3000);
  const f1 = await run('[pip.position.x, pip.position.z, slTest().flow]');
  if (Math.hypot(f1[0] - f0[0], f1[1] - f0[1]) < 1) bad.push('the current did not carry Pip: ' + JSON.stringify([f0, f1]));
  await shot('current');
  // coconuts: dropped into the current, washed up on the Landing, eaten for energy
  await run('SLF.nutT = 0'); await p.waitForTimeout(1500); const nut = await run('slTest().nuts'); if (!nut) bad.push('no coconut fell');
  await run('SLF.nuts.forEach((N) => { N.fall = 0; N.s = SLF.len - 0.2; })'); await p.waitForTimeout(1500);
  const laid = await run('SLF.laid.map((L) => [L.x, L.z])'); if (!laid.length) bad.push('no coconut washed up');
  else { await run('state.isle.en = 10'); await go(laid[0][0], laid[0][1]); await p.waitForTimeout(1500); const en = await run('state.isle.en'); if (en < 15) bad.push('eating a coconut gave no energy: ' + en); }
  // a palm felled at the water's edge drops a log; pushed to a beach it gives three logs
  const fell = await run(`(() => { const n = nodes.find((q) => q.kind === 'tree' && q.st === 'ready' && areaAt(q.x, q.z) && areaAt(q.x, q.z).biome === 'lagoon' && [0, 1, 2, 3, 4, 5, 6, 7].some((k) => { const a = k * 0.785, x = q.x + Math.cos(a) * 2, z = q.z + Math.sin(a) * 2; return slSdf(x, z) < -0.4 && walkSdf(x, z) > 0.45; })); if (!n) return null; slTreeFell(n); return [n.x, n.z, SLF.logs.length]; })()`);
  if (!fell || !fell[2]) bad.push('no palm at the water dropped a log: ' + JSON.stringify(fell));
  else { const logs0 = await run('state.isle.store.log || 0'); await run('const L = SLF.logs[0]; L.t = 2; L.vx = (L.m.position.x - ' + fell[0] + ') * 1.5; L.vz = (L.m.position.z - ' + fell[1] + ') * 1.5;');
    await run('const L = SLF.logs[0]; L.vx = -L.vx; L.vz = -L.vz;'); await p.waitForTimeout(3000); const logs1 = await run('state.isle.store.log || 0'); if (logs1 < logs0 + 3) bad.push('the log did not wash up: ' + JSON.stringify([logs0, logs1, await run('slTest()')])); }
  // the flippers, in the golden bubbles in Coconut Isle's bay
  await go(11.2, 35.8); await run('state.isle.en = 20'); await p.waitForTimeout(4500); const fl = await run('gearHas("flippers")'); if (!fl) bad.push('no flippers from the golden bubbles');
  await go(12, 42); await p.waitForTimeout(2000); await shot('coconut');
  // a dark swirl: no dive without the mask
  await go(-2.5, 40.0); await run('state.isle.en = 30'); await p.waitForTimeout(3000); if ((await run('slS().day.D3')) != null) bad.push('dived a dark swirl without the mask');
  // the bells: swim through the line of bubbles in the Mangroves' pool, then dive on the bell
  for (const q of [[-10.6, 26.6], [-12.4, 26.5], [-13.4, 27.6], [-13.1, 29.2]]) { await go(q[0], q[1]); await p.waitForTimeout(1200); }
  const ch = await run('slTest().chains'); if (!ch.B1) bad.push('the bubble line did not show the bell: ' + JSON.stringify(ch));
  await go(-12.0, 28.1); await p.waitForTimeout(4500); const bl = await run('slTest().bells'); if (!bl.B1) bad.push('the bell did not ring');
  await shot('bell');
  await run('slBellS().bell.B2 = 1; slBellS().bell.B3 = 1'); await p.waitForTimeout(800);
  await go(-16.0, 36.85); await p.waitForTimeout(3000); if (!(await run('gearHas("mask")'))) bad.push('the giant clam gave no mask');
  await go(-2.5, 40.0); await run('state.isle.en = 30; delete slS().day.D3'); await p.waitForTimeout(4500); if ((await run('slS().day.D3')) == null) bad.push('no dive on a dark swirl with the mask');
  await go(-13, 41); await p.waitForTimeout(2000); await shot('kelp');
  // the Rock Pools
  await go(13.5, 31.5); await p.waitForTimeout(2000); await shot('pools');
  await go(0, 27); await p.waitForTimeout(2000); await shot('landing');
  await b.close();
  console.log('swim:', JSON.stringify(sw), 'shells', before, '->', after.shell, 'gold', JSON.stringify(gold));
  console.log(bad.length ? 'PROBLEMS:\n  ' + bad.join('\n  ') : 'the lagoon works');
  console.log(errs.length ? errs : 'no page errors');
  process.exit(!bad.length && !errs.length ? 0 : 1);
})();
