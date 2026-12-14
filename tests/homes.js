// Home upgrades (2026-12-13, src/isle/homes.js): once a friend's house stands, a ring by it offers four levels
// (cottage, two floors, their island's touch). Checks the ring shows only for built houses, that each level rebuilds the
// house and gives the friend a heart, that the ring goes at the top level, and that it follows a house moved to a plot.
// Picture of all four levels side by side: build/homes.png.
//   python3 tools/build.py && node tests/homes.js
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
  await run(`(() => { delete state.isle.camp; ['h1','h2','h3','h4','h5','h6','h7','h8','h9','h10','h11','h12'].forEach((id) => { state.isle.areas[id] = 1; });
    const F = folk(); F.smith = 3; F.baker = 3; F.knitter = 3; F.miner = 3; F.fisher = 3; F.diver = 3; F.mason = 2;
    Object.assign(state.isle.store, { log: 400, stone: 300, berry: 50, coin: 400, crystal: 20, reed: 20, pearl: 10, honey: 10 }); save(); })()`);
  await boot('?nolog');
  let r = await J(`({ knit: spotKeys('home_knitter'), mason: spotKeys('home_mason'), lv: homeLv('knitter') })`); console.log('rings:', JSON.stringify(r));
  if (r.knit.join() !== 'home_knitter' || r.mason.length || r.lv !== 1) bad.push('rings: ' + JSON.stringify(r));
  /* knitter to the top, miner to 3, fisher to 2 */
  await run(`(() => { for (let k = 0; k < 3; k++) bldUp('home_knitter'); bldUp('home_miner'); bldUp('home_miner'); bldUp('home_fisher'); bldUp('home_diver'); bldUp('home_diver'); bldUp('home_diver'); })()`); await p.waitForTimeout(1500);
  r = await J(`({ lv: ['knitter', 'miner', 'fisher', 'diver'].map(homeLv), hearts: ['knitter', 'miner', 'fisher'].map(ordHearts), house: !!LP.folk.knitter.house, keys: spotKeys('home_knitter'), store: state.isle.store.log })`);
  console.log('upgraded:', JSON.stringify(r));
  if (r.lv.join() !== '4,3,2,4' || r.hearts.join() !== '3,2,1' || !r.house || r.keys.length) bad.push('levels: ' + JSON.stringify(r));
  /* the mason picks a plot: the ring goes with the house */
  await run(`(() => { const F = lotFreeAll('mason'); lotPick('mason', F[0][0], F[0][1]); })()`); await p.waitForTimeout(1200);
  r = await J(`(() => { const S = SPT.list.find((q) => q.id === 'home_mason'), H = HOUSES.mason; return { ring: [S.x, S.z, S.ring.position.x], want: [H.x - 1.6, H.z + 1.45] }; })()`);
  console.log('mason ring:', JSON.stringify(r)); if (Math.abs(r.ring[0] - r.want[0]) > 0.01 || Math.abs(r.ring[1] - r.want[1]) > 0.01 || Math.abs(r.ring[2] - r.want[0]) > 0.01) bad.push('the ring did not follow the house');
  /* a reload keeps the levels */
  await run(`save()`); await boot('?nolog');
  r = await J(`({ lv: ['knitter', 'miner', 'fisher'].map(homeLv), house: !!LP.folk.knitter.house })`); if (r.lv.join() !== '4,3,2' || !r.house) bad.push('reload: ' + JSON.stringify(r));
  /* picture: the four levels side by side (the houses are only moved for the picture) */
  await run(`(() => { const ids = ['knitter', 'miner', 'fisher', 'diver']; state.isle.bld.home_diver = 1; ids.forEach((id, k) => { const P = LP.folk[id]; sc.remove(P.house); P.house = null; HOUSES[id].x = 5.6 + k * 3.8; HOUSES[id].z = -24; loopHouse(id, false); });
    for (let k = nodes.length - 1; k >= 0; k--) { const n = nodes[k]; if (n.x > 2 && n.x < 20 && n.z > -27 && n.z < -16) { sc.remove(n.g); nodes.splice(k, 1); } } })()`);
  await p.waitForTimeout(800);
  const shot = await run(`(() => { const c = new T.PerspectiveCamera(32, 1000 / 640, 0.1, 200); c.position.set(11.3, 5.2, -11.5); c.lookAt(11.3, 0.8, -24); renderer.render(sc, c); return renderer.domElement.toDataURL('image/png'); })()`);
  fs.writeFileSync(path.join(__dirname, '..', 'build', 'homes.png'), Buffer.from(shot.split(',')[1], 'base64'));
  await b.close();
  if (errs.length) bad.push('page errors: ' + errs.join(' | '));
  console.log(bad.length ? 'FAIL ' + bad.join('; ') : 'ok'); process.exit(bad.length ? 1 : 0);
})();
