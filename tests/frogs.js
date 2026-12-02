// Heron Isle frog choir (2026-12-02, Leon: "it should reset if they hit the wrong one, we just need to ensure players have
// a good chance of hitting the correct one and no trouble from lack of space or bad pathing").
//  1. Walking from any frog's pad to any other frog (tapping the frog) never counts a third frog on the way.
//  2. Stepping off and back onto the frog that just sang does not reset; a wrong frog does; the right order sings.
//   python3 tools/build.py && node tests/frogs.js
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
  const wait = async (src, ms) => { for (let t = 0; t < ms; t += 200) { if (await run(src)) return true; await p.waitForTimeout(200); } return false; };
  const shot = (n) => p.screenshot({ path: path.join(__dirname, '..', 'build', 'frogs-' + n + '.png') });
  await run('try { xpGain = () => {}; } catch (e) {}');
  await run('heronS().open = 1');
  if (!(await wait('!!(HAS.r5 && HR.g && HR.frogs.length === 5)', 40000))) { console.log('Heron Isle did not rise', errs); await b.close(); process.exit(1); }
  await wait('false', 3000);
  /* the pads must not touch each other */
  const gaps = await run('(() => { const o = []; for (let i = 0; i < 5; i++) for (let j = i + 1; j < 10; j++) { const a = HERON.pads[i], c = HERON.pads[j]; o.push(Math.hypot(a[0] - c[0], a[1] - c[1]) - a[2] - c[2]); } return Math.min(...o); })()');
  if (gaps < 0.15) bad.push('frog pads touch: gap ' + gaps.toFixed(2));
  /* where Pip stands on pad k: its middle, a little toward the bank */
  const stand = (k) => run(`(() => { const q = HERON.pads[${k}], f = HR.frogs[${k}], dx = q[0] - f.x, dz = q[1] - f.z, l = Math.hypot(dx, dz); return [q[0] + dx / l * 0.15, q[1] + dz / l * 0.15]; })()`);
  const put = (x, z) => run(`(() => { pip.position.set(${x}, -0.33, ${z}); target.set(${x}, 0, ${z}); camFocus.set(${x}, 0, ${z}); })()`);
  await run('window.__croaks = []; const oc = heronCroak; heronCroak = (k, soft) => { if (!soft) window.__croaks.push(k); oc(k, soft); }');
  /* 1. every walk from frog to frog, as a child taps the frog they want */
  await run('heronS().choir = 1');
  const routes = [];
  for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) { if (i === j) continue;
    const s0 = await stand(i); await put(s0[0], s0[1]); await wait('false', 700); await run('window.__croaks = []');
    await run(`target.set(HR.frogs[${j}].x, 0, HR.frogs[${j}].z)`);
    const got = await wait(`HR.on === ${j}`, 12000); await wait('false', 300);
    const heard = await run('window.__croaks.slice()'); routes.push(i + '->' + j + ' ' + JSON.stringify(heard));
    if (!got) bad.push(`walking from frog ${i} to frog ${j} never reached it (heard ${heard})`);
    else if (heard.some((k) => k !== j)) bad.push(`walking from frog ${i} to frog ${j} passed frog ${heard.filter((k) => k !== j)}`); }
  await run('heronS().choir = 0; HR.prog = 0; HR.last = -1; HR.lilyO = -1; heronLilySet(0)');
  /* 2. the tune */
  const bank = [-28, 35.4];
  const step = async (k) => { const s0 = await stand(k); await put(s0[0], s0[1]); await wait('false', 800); return run('[HR.on, HR.prog, !!HR.sing]'); };
  const off = async () => { await put(...bank); await wait('false', 700); };
  await off(); await shot('bay');
  const order = await run('HERON_ORDER.slice()'), log = [];
  let r = await step(order[0]); log.push(r); if (r[1] !== 1) bad.push('first frog did not count: ' + r);
  r = await step(order[1]); log.push(r); if (r[1] !== 2) bad.push('second frog did not count: ' + r);
  await off(); r = await step(order[1]); log.push(r); if (r[1] !== 2) bad.push('back on the frog that just sang reset the tune: ' + r);
  const wrong = [0, 1, 2, 3, 4].find((k) => k !== order[2] && k !== order[1]);
  await off(); r = await step(wrong); log.push(r); if (r[1] !== 0) bad.push('a wrong frog did not reset: ' + r);
  await off(); await wait('false', 1500);
  for (const k of order) { r = await step(k); log.push(r); }
  if (!(await wait('heronS().choir === 1', 30000))) bad.push('the choir never sang: ' + JSON.stringify(log));
  await shot('sung');
  await b.close();
  console.log(routes.join('\n')); console.log('tune', JSON.stringify(log));
  console.log(bad.length || errs.length ? ['FAIL', bad, errs] : 'frog choir: clear paths, fair reset, no page errors');
  process.exit(bad.length || errs.length ? 1 : 0);
})();
