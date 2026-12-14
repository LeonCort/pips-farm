// A new island's camp, one piece at a time (2026-12-13, src/isle/camp.js). Plays the opening of a new game: an empty
// beach with a sleeping dog; Pip wakes it, then builds the lean-to, the campfire, the storage yard (the first land signs
// show) and the kennel. Checks that the friends board waits for the first friend, the farm boat's dock waits for the west
// shore (h7), that the cat sleeps out in the Meadow until Pip finds it, and that an old save (no camp) keeps its camp.
// Pictures go to build/camp-*.png.
//   python3 tools/build.py && node tests/camp.js
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 900, height: 600 } }); const errs = [], bad = []; p.on('pageerror', (e) => errs.push(e.message));
  const page = 'file://' + path.resolve(path.join(__dirname, '..', 'build', 'test-isle.html'));
  await p.addInitScript(() => { window.__farmTest = 1; });
  const load = async (q) => { await p.goto(page + q); await p.waitForFunction(() => window.__farmTest && typeof window.__farmTest.isle === 'function', null, { timeout: 120000 }); await p.waitForTimeout(4000); };
  const run = (s) => p.evaluate((src) => window.__farmTest.isle().run(src), s);
  const J = async (s) => JSON.parse(await run('JSON.stringify(' + s + ')'));
  const shot = async (name, cx, cz, half) => { const url = await run(`(() => { const c = new T.OrthographicCamera(-${half}, ${half}, ${half * 2 / 3}, -${half * 2 / 3}, 0.1, 300); c.position.set(${cx}, 60, ${cz} + 34); c.lookAt(${cx}, 0, ${cz}); const f = sc.fog; sc.fog = null; renderer.render(sc, c); sc.fog = f; return renderer.domElement.toDataURL('image/png'); })()`);
    fs.writeFileSync(path.join(__dirname, '..', 'build', 'camp-' + name + '.png'), Buffer.from(url.split(',')[1], 'base64')); };
  const state = () => J(`({ bld: state.isle.bld, camp: state.isle.camp, fire: campFlame.g.visible, art: CAMP.art.length && CAMP.art.every((m) => m.visible), mat: TENT_RING.pad.visible, yard: storeG.g.visible,
    kennel: !!CAMP.kennel && CAMP.kennel.visible, board: boardG.visible, bench: !!SPT.bench && SPT.bench.visible, ferry: ferryBoat.visible, signs: signs.filter((s) => s.kind === 'area').length,
    keys: bldKeys().slice(0, 5), dogNap: !!campNap(), dogAsleep: !!dog.asleep, cat: PETS.cat.g.visible, goal: isleGoal() })`);
  const give = (o) => run(`(() => { const o = ${JSON.stringify(o)}; Object.keys(o).forEach((t) => { state.isle.store[t] = (state.isle.store[t] || 0) + o[t]; }); })()`);
  const tp = (x, z) => run(`(() => { pip.position.set(${x}, 0, ${z}); target.set(${x}, 0, ${z}); camFocus.set(${x}, 0, ${z}); })()`);

  await load('?nolog&new=1');
  let s = await state(); console.log('start:', JSON.stringify(s));
  if (!s.camp || s.bld.tent !== 0 || s.bld.fire !== 0) bad.push('a new game should start with no tent or fire');
  if (s.fire || s.art || s.mat || s.yard || s.kennel || s.board || s.bench || s.ferry) bad.push('a camp piece shows before it is built');
  if (s.signs) bad.push('land signs before the yard');
  if (!s.dogNap || !s.dogAsleep) bad.push('the dog is not asleep at its spot');
  if (s.cat) bad.push('the cat is at home from the start');
  if (!s.goal || Math.hypot(s.goal[0] - 3.3, s.goal[1] - 4.8) > 0.5) bad.push('the guide does not point at the dog: ' + JSON.stringify(s.goal));
  await shot('0-beach', 0, 0, 9);
  await tp(3.3, 4.7); await p.waitForTimeout(1500);
  s = await state(); if (s.dogNap || !s.camp.dog) bad.push('the dog did not wake'); if (s.keys.join() !== 'tent') bad.push('cards after the dog: ' + s.keys.join());
  // no axe yet: a tree is shaken, three sticks a day, and stays
  const sh = await J(`(() => { const n = nodes.find((q) => q.kind === 'tree' && q.st === 'ready' && HAS[(areaAt(q.x, q.z) || {}).id]); const before = drops.filter((d) => d.t === 'log').length; for (let k = 0; k < 5; k++) nodeHit(n); return { st: n.st, logs: drops.filter((d) => d.t === 'log').length - before, hand: byHand('tree'), hint: hintSp.visible }; })()`);
  console.log('shake:', JSON.stringify(sh)); if (sh.st !== 'ready' || sh.logs !== 3 || !sh.hand || !sh.hint) bad.push('shaking a tree without the axe: ' + JSON.stringify(sh));
  await tp(0, 0.4); await give({ log: 4 }); await p.waitForTimeout(600);
  s = await state(); if (!s.goal || Math.hypot(s.goal[0] + 4.5, s.goal[1] + 1.5) > 0.3) bad.push('the guide does not point at the lean-to ring: ' + JSON.stringify(s.goal));
  await run(`bldUp('tent')`); await p.waitForTimeout(300);
  s = await state(); if (s.keys.join() !== 'tent,stump') bad.push('cards after the lean-to: ' + s.keys.join());
  await give({ log: 4 }); await run(`bldUp('stump')`); await p.waitForTimeout(300);
  const ax = await J(`({ hand: byHand('tree'), axe: CAMP.axe.visible })`); if (ax.hand || !ax.axe) bad.push('the stump bench did not make the axe');
  await give({ log: 5 }); await run(`bldUp('fire')`); await p.waitForTimeout(300);
  s = await state(); console.log('lean-to + fire:', JSON.stringify(s));
  if (s.bld.tent !== 1 || !s.mat) bad.push('the lean-to and its mat'); if (s.bld.fire !== 1 || !s.fire || !s.art) bad.push('the campfire and its paving');
  if (s.yard || s.signs) bad.push('the yard or signs came with the fire');
  await shot('1-leanto', -1.5, -1.5, 6);
  await give({ log: 8, berry: 3 }); await run(`bldUp('crate')`); await p.waitForTimeout(1500);
  s = await state(); if (!s.yard || s.bench) bad.push('the yard (and no gear bench before the smithy land)'); if (s.signs !== 4) bad.push('signs after the yard: ' + s.signs);
  if (s.keys.indexOf('kennel') >= 0) bad.push('a kennel card before the north wood (h5) is bought');
  await run(`(() => { ['h9', 'h3'].forEach((id) => { state.isle.areas[id] = 1; areaMark(AREA_BY[id]); }); })()`); await p.waitForTimeout(800);
  s = await state(); if (s.keys.indexOf('kennel') < 0) bad.push('no kennel card: ' + s.keys.join());
  await give({ log: 6, berry: 3 }); await run(`bldUp('kennel')`); await p.waitForTimeout(600);
  s = await state(); console.log('yard + kennel:', JSON.stringify(s));
  if (!s.kennel || s.keys.indexOf('dog') < 0) bad.push('the kennel'); if (s.board) bad.push('the board before a friend');
  await shot('2-camp', 0, -1, 9); await shot('3-north', -1, -9, 7);
  await run(`(() => { state.isle.folk = state.isle.folk || {}; state.isle.folk.smith = 3; })()`); await p.waitForTimeout(800);
  if (!(await state()).board) bad.push('no board once the smith is home');
  await run(`(() => { ['h11', 'h7', 'h1', 'h2', 'h9', 'h5', 'm0'].forEach((id) => { state.isle.areas[id] = 1; areaMark(AREA_BY[id]); }); })()`); await p.waitForTimeout(800);
  const c = await J(`({ bench: SPT.bench.visible, barrow: LOOK.barrow.visible, ferry: ferryBoat.visible, cat: PETS.cat.g.visible, at: CAMP.spot.cat, asleep: PETS.cat.asleep })`); console.log('west shore + meadow:', JSON.stringify(c));
  if (!c.ferry) bad.push('no ferry once h7 is owned'); if (!c.bench || !c.barrow) bad.push('no gear bench in h1 or wheelbarrow in h2'); if (!c.cat || !c.asleep || !c.at) bad.push('the cat is not asleep in the Meadow');
  if (c.at) { await tp(c.at[0] + 1, c.at[1]); await p.waitForTimeout(2600); const f = await J(`({ found: !!(state.isle.camp.pets || {}).cat, home: WANDER.some((w) => w.d === PETS.cat && w.on) || !!PETS.cat.planWait })`); if (!f.found || !f.home) bad.push('the cat was not found or did not go home: ' + JSON.stringify(f)); }
  // an old save: no camp flag, everything there
  await run(`(() => { delete state.isle.camp; state.isle.bld = { tent: 1, fire: 1 }; save(); })()`); await load('?nolog');
  s = await state(); console.log('old save:', JSON.stringify(s));
  if (!s.fire || !s.mat || !s.yard || !s.kennel || !s.board) bad.push('an old save lost a camp piece');
  await b.close();
  if (errs.length) bad.push('page errors: ' + errs.join(' | '));
  console.log(bad.length ? 'FAIL ' + bad.join('; ') : 'ok'); process.exit(bad.length ? 1 : 0);
})();
