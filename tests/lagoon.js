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
  await run('try { xpGain = () => {}; } catch (e) {}');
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
  // the other two bells, played like a player: through their bubble lines, then a dive on each
  for (const [id, line, at] of [['B2', [[-11.0, 39.4], [-12.6, 39.8], [-14.2, 40.2]], [-15.6, 40.9]], ['B3', [[-16.4, 43.0], [-15.6, 44.6], [-13.8, 44.8]], [-12.0, 44.0]]]) {
    for (const q of line) { await go(q[0], q[1]); await p.waitForTimeout(1200); }
    await run('state.isle.en = 30'); await go(at[0], at[1]); await p.waitForTimeout(4500); if (!(await run('slTest().bells.' + id))) bad.push('bell ' + id + ' did not ring: ' + JSON.stringify(await run('slTest().chains'))); }
  await go(-16.0, 36.85); await p.waitForTimeout(3000); if (!(await run('gearHas("mask")'))) bad.push('the giant clam gave no mask');
  await go(-2.5, 40.0); await run('state.isle.en = 30; delete slS().day.D3'); await p.waitForTimeout(4500); if ((await run('slS().day.D3')) == null) bad.push('no dive on a dark swirl with the mask');
  await go(-13, 41); await p.waitForTimeout(2000); await shot('kelp');
  // the blowhole throws Pip up the sea cliff; tapping the water jumps him back down
  await go(0.0, 51.8); await p.waitForTimeout(4000); const up = await run('slTest().on'); if (up !== 'l6a') bad.push('the blowhole did not throw Pip up the cliff: ' + up);
  await shot('cliff');
  await run('target.set(0.2, 0, 52.0)'); await p.waitForTimeout(3500); const dn = await run('[slTest().on, +pip.position.y.toFixed(2), +pip.position.z.toFixed(2)]'); if (dn[0]) bad.push('could not jump off the cliff: ' + JSON.stringify(dn));
  // Sela gives two shells once a day
  const sh0 = await run('state.isle.store.shell || 0'); await go(14.2, 58.3); await p.waitForTimeout(2500); const sh1 = await run('state.isle.store.shell || 0'); if (sh1 < sh0 + 2) bad.push('Sela gave no shells: ' + JSON.stringify([sh0, sh1]));
  await shot('seal');
  // Lookout Rock: on top, golden beams rise over the finds still waiting
  await run('(() => { const m = MS.list.find((q) => q.id === "l7a"); MS.on = m; pip.position.set(m.x, mesaTop(m), m.z); target.set(m.x, 0, m.z); camFocus.set(m.x, 0, m.z); })()'); await p.waitForTimeout(2500);
  const bm = await run('SL.beams ? SL.beams.filter((b) => b.visible).length : -1'); if (!(bm > 0)) bad.push('no beams from the Lookout: ' + bm);
  await shot('lookout'); await run('MS.on = null');
  // the Whale Grotto (whale.js): the Tide Stone shows what is missing; the Coral tide bell gives the little tide bell; hung on
  // the stone it brings the great low tide and the Grotto rises; Glim plays the lullaby, Pip plays it back, the whale wakes
  // and drops the golden conch; then the whale carries Pip to the Landing
  await go(4.4, 60.0); await p.waitForTimeout(3000);
  if (await run('HAS.l8')) bad.push('the Grotto rose without the Coral tide bell');
  if (!((await run('wgTest().need')) > 0.5)) bad.push('the Tide Stone did not show the missing tide bell');
  await run('mons().bell = 1'); await p.waitForTimeout(3000); if (!(await run('wgTest().tb'))) bad.push('no tide bell after the Coral bell was built');
  await p.waitForTimeout(3000); await go(4.3, 58.6); await p.waitForTimeout(22000); if (!(await run('slTest().grotto'))) bad.push('hanging the tide bell did not raise the Grotto: ' + JSON.stringify(await run('wgTest()')));
  else { await go(1.4, 63.6); await p.waitForTimeout(9000); const sh = await run('WG.organ.map((o) => [o.x, o.z])'), tune = await run('WG.tune'); await run('WG.demo = null');
    for (const k of tune) { await go(sh[k][0], sh[k][1]); await p.waitForTimeout(900); await go(2.4, 65.9); await p.waitForTimeout(500); }
    await p.waitForTimeout(9000); if (!(await run('slTest().whale'))) bad.push('the lullaby did not wake the whale: ' + JSON.stringify(await run('wgTest()')));
    await shot('grotto'); await go(0.9, 65.1); await p.waitForTimeout(3000); if (!(await run('wgTest().conch'))) bad.push('no golden conch');
    await p.waitForTimeout(5000); await go(2.8, 71.1); await p.waitForTimeout(3000); if (!(await run('wgTest().riding'))) bad.push('the whale ride did not start');
    await p.waitForTimeout(40000); const at = await run('[+pip.position.x.toFixed(1), +pip.position.z.toFixed(1), wgTest().riding]'); if (at[2] || Math.hypot(at[0] - 0.5, at[1] - 32.4) > 1) bad.push('the whale did not bring Pip to the Landing: ' + JSON.stringify(at));
    /* and back again: the conch's ring on the Landing's beach calls it */
    await p.waitForTimeout(4000); await go(2.3, 31.9); await p.waitForTimeout(45000); const bk = await run('[+pip.position.x.toFixed(1), +pip.position.z.toFixed(1), wgTest().riding]'); if (bk[2] || Math.hypot(bk[0] - 3.2, bk[1] - 70) > 1) bad.push('the whale did not bring Pip back to the Grotto: ' + JSON.stringify(bk)); }
  // the Rock Pools
  await go(13.5, 31.5); await p.waitForTimeout(2000); await shot('pools');
  await go(0, 27); await p.waitForTimeout(2000); await shot('landing');
  await b.close();
  console.log('swim:', JSON.stringify(sw), 'shells', before, '->', after.shell, 'gold', JSON.stringify(gold));
  console.log(bad.length ? 'PROBLEMS:\n  ' + bad.join('\n  ') : 'the lagoon works');
  console.log(errs.length ? errs : 'no page errors');
  process.exit(!bad.length && !errs.length ? 0 : 1);
})();
