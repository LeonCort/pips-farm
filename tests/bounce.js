// Meadow Hill (v3, 2026-12-04): the Meadow rises in soft levels from the bridge to the windmill (hill.js), roads climb by ramps,
// red caps hop up a level the way Pip walks, spring flowers throw him along a fixed arc through a honeycomb or apples (bounce.js).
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
  const go = (x, z) => run(`(() => { MS.on = null; BN.fly = null; BN.load = null; BN.goal = null; BN.after = null; pip.position.set(${x}, 0, ${z}); target.set(${x}, 0, ${z}); BN.lastT = [${x}, ${z}]; camFocus.set(${x}, 0, ${z}); })()`);
  const T = () => run('JSON.stringify(Object.assign(bnTest(), { ramp: hlTest().ramp }))').then(JSON.parse);
  const wait = (ms) => p.waitForTimeout(ms);
  /* walk toward (x, z) until there, or n checks; the ramps passed on the way */
  const walk = async (x, z, n) => { await run(`target.set(${x}, 0, ${z})`); const R = new Set(); let t; for (let k = 0; k < (n || 20); k++) { await wait(700); t = await T(); if (t.ramp) R.add(t.ramp); if (!t.fly && !t.load && Math.hypot(t.pos[0] - x, t.pos[1] - z) < 0.3) break; } t.ramps = [...R]; return t; };
  await run('try { xpGain = () => {}; } catch (e) {}');
  await run("state.ctrl = 'tap'");
  const lv = await run('JSON.stringify(hlTest().pieces)'); if (lv !== '["m0","m1","m2","m3","m4"]') bad.push('hill pieces: ' + lv);
  let t = await T(); const caps = t.caps.slice().sort().join(); if (caps !== 'c0,c1,c2@hm,c3@hm,c4@hm,c5@hm,c6@hm,c7@hm,c8') bad.push('caps: ' + caps);
  if (await run('MS.list.some((m) => /^m[0-2][ab]$/.test(m.id))')) bad.push('the old square banks are still there');
  /* nothing that grows stands on a bank's edge or a ramp */
  const edge = await run(`JSON.stringify(nodes.filter((n) => !n.dead && n.kind !== 'tall' && !n.gate && hlKeep(n.x, n.z, 0.35)).map((n) => [n.kind, +n.x.toFixed(1), +n.z.toFixed(1)]).concat(chests.filter((c) => hlKeep(c.x, c.z, 0.35)).map((c) => ['chest', c.x, c.z])))`);
  if (edge !== '[]') bad.push('things on a bank edge: ' + edge);
  /* the view from the bridge */
  await go(0.5, -11.5); await wait(2500); await shot('bridge');
  /* the main street climbs its ramp */
  await go(1.3, -12.2); await wait(800); t = await walk(1.0, -18.0); if (t.on !== 'hm' || t.ramps.indexOf('r0') < 0) bad.push('main street ramp: ' + JSON.stringify(t));
  /* a tap on the windmill from the bridge: Pip finds his way up (ramps, caps or springs) */
  await go(0.5, -11.5); await wait(800); t = await walk(1.4, -29.6, 40); if (t.on !== 'hw' || Math.hypot(t.pos[0] - 1.4, t.pos[1] + 29.6) > 0.4) bad.push('bridge to the windmill: ' + JSON.stringify(t));
  await shot('summit');
  /* and back down: hops off the edges */
  t = await walk(0.2, -11.0, 40); if (t.on !== null || t.y !== 0 || Math.hypot(t.pos[0] - 0.2, t.pos[1] + 11.0) > 0.4) bad.push('summit to the bridge: ' + JSON.stringify(t));
  /* up Windmill Hill by its ramp */
  await go(-0.7, -23.0); await wait(1500); t = await walk(-0.2, -28.0); if (t.on !== 'hw' || t.ramps.indexOf('r3') < 0) bad.push('windmill hill ramp: ' + JSON.stringify(t));
  /* the dock: down the back, and up again by the dock ramp */
  t = await walk(0.4, -33.8, 30); if (t.on !== null || Math.hypot(t.pos[0] - 0.4, t.pos[1] + 33.8) > 0.5) bad.push('down to the dock: ' + JSON.stringify(t));
  t = await walk(-4.0, -28.0, 30); if (t.on !== 'hm' || t.ramps.indexOf('r4') < 0) bad.push('up from the dock: ' + JSON.stringify(t));
  /* drag: walk over the red cap by the main street and Pip hops up the bank the way he walks */
  await run("state.ctrl = 'drag'"); await go(-2.2, -12.4); await wait(800); await run('target.set(-2.2, 0, -16.0)'); await wait(900); await shot('hop'); await wait(3000);
  t = await T(); if (t.on !== 'hm') bad.push('no hop up from the shore: ' + JSON.stringify(t));
  /* up Hive Knoll by its cap */
  await run('target.set(-3.6, 0, -15.8)'); await wait(2500); await run('target.set(-3.6, 0, -19.4)'); await wait(4000); t = await T(); if (t.on !== 'hk') bad.push('no hop up Hive Knoll: ' + JSON.stringify(t));
  /* standing on a red cap does nothing */
  await run('MS.on = HIL.by.hm'); await go(-3.6, -16.6); await run('MS.on = HIL.by.hm; pip.position.y = 1.1'); await wait(2500); t = await T(); if (t.fly || t.on !== 'hm') bad.push('standing on a cap threw Pip: ' + JSON.stringify(t));
  /* the shore spring: over the bank through the honeycomb, onto its pad */
  const fresh = () => run('bnS().hang = {}; BN.day = -1'); await fresh(); await wait(300);
  const honey0 = t.honey; await go(4.6, -11.6); await wait(800); await run('target.set(4.6, 0, -12.6)'); await wait(1300); await shot('spring'); await wait(5000);
  t = await T(); if (t.honey < honey0 + 2 || t.on !== 'hm' || Math.hypot(t.pos[0] - 5.2, t.pos[1] + 18.4) > 0.3) bad.push('shore spring: ' + JSON.stringify([honey0, t]));
  /* the arcs only show up close */
  const far = await run('JSON.stringify(BN.caps.filter((c) => c.spring && Math.hypot(c.x - pip.position.x, c.z - pip.position.z) > 4).map((c) => c.dots[0].visible))'); if (far.indexOf('true') >= 0) bad.push('spring arcs show from far away: ' + far);
  /* Windmill Hill's east spring, through its honeycomb */
  await fresh(); await wait(300); const h1 = (await T()).honey; await go(5.6, -24.0); await run('MS.on = HIL.by.hm; pip.position.y = 1.1'); await wait(800); await run('target.set(5.2, 0, -24.9)'); await wait(6000);
  t = await T(); if (t.honey < h1 + 2 || t.on !== 'hw') bad.push('windmill spring: ' + JSON.stringify([h1, t]));
  /* the orchard spring, through the apples onto the terrace */
  await fresh(); await wait(300); const b0 = t.berry; await go(9.4, -21.0); await run('MS.on = HIL.by.hm; pip.position.y = 1.1'); await wait(800); await run('target.set(10.0, 0, -21.4)'); await wait(1300); await shot('orchard'); await wait(5000);
  t = await T(); if (t.berry < b0 + 3 || t.on !== 'ho') bad.push('orchard spring: ' + JSON.stringify([b0, t]));
  /* out of the hollow by the pond's cap */
  await go(-12.4, -25.0); await wait(1000); await run('target.set(-12.4, 0, -21.6)'); await wait(4000); t = await T(); if (t.on !== 'hm') bad.push('no hop out of the hollow: ' + JSON.stringify(t));
  await go(-12.0, -24.5); await wait(2500); await shot('hollow');
  /* a tap on top of the hill lands on the hill's top, not on the ground behind it */
  await run("state.ctrl = 'tap'"); await go(-0.5, -21.5); await run('MS.on = HIL.by.hm; pip.position.y = 1.1'); await wait(2000);
  const scr = JSON.parse(await run('JSON.stringify(window.__curve.scr(1.4, 2.2, -28.4))'));
  await p.mouse.click(scr[0], scr[1]); await wait(300); const aim = JSON.parse(await run('JSON.stringify([BN.goal ? BN.goal[0] : target.x, BN.goal ? BN.goal[1] : target.z])'));
  if (Math.hypot(aim[0] - 1.4, aim[1] + 28.4) > 0.5) bad.push('a tap on the hill top missed it: ' + JSON.stringify([scr, aim]));
  console.log(errs.length ? 'ERRORS ' + errs.join(' | ') : 'no page errors'); console.log(bad.length ? 'FAIL\n' + bad.join('\n') : 'all bounce checks passed');
  await b.close(); process.exit(bad.length || errs.length ? 1 : 0);
})();
