// What is left on each island, on the map (2026-12-02): every island Pip has been to has a tag with only what is still
// missing there (land, wonder, friend, golden gift); tapping a tag shows bouncing pictures where those things are; an island
// with nothing left shows a gold star. Shots go to build/maptodo-*.png.
//   python3 tools/build.py && node tests/maptodo.js
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const bad = [], errs = [];
  const open = async (q, vw, vh) => {
    const p = await b.newPage({ viewport: { width: vw, height: vh }, deviceScaleFactor: 2 });
    p.on('pageerror', (e) => errs.push(e.message));
    await p.addInitScript(() => { window.__farmTest = 1; localStorage.setItem('pips-avatar', JSON.stringify({ skin: 1, hs: 6, hc: 1, sh: 0, bs: 0, bc: 0, ss: 0, sc: 0 })); });
    await p.goto('file://' + path.resolve(path.join(__dirname, '..', 'build', 'test-isle.html')) + q);
    await p.waitForFunction(() => window.__farmTest && typeof window.__farmTest.isle === 'function', null, { timeout: 90000 }); await p.waitForTimeout(3000);
    return p;
  };
  const shot = (p, n) => p.screenshot({ path: path.join(__dirname, '..', 'build', 'maptodo-' + n + '.png') });
  // a new game: only home, its tag lights up on its own
  let p = await open('?new=1', 1000, 700);
  let run = (s) => p.evaluate((src) => window.__farmTest.isle().run(src), s);
  await run('mapOpen()'); await p.waitForTimeout(600);
  let r = await run('({ tags: MP.tags.length, focus: MP.focus, kinds: isleTodo("h").map((q) => q.k), marks: MP.hints.length })');
  if (r.tags !== 1 || r.focus !== 'h' || r.marks < 3) bad.push('new game: ' + JSON.stringify(r));
  await shot(p, 'new'); await p.close();
  // the whole island: home lit up; then tap the marsh's tag; then the meadow finished
  p = await open('?open=1&new=1', 1000, 700); run = (s) => p.evaluate((src) => window.__farmTest.isle().run(src), s);
  await run('mapOpen()'); await p.waitForTimeout(600); await shot(p, 'home');
  await p.click('.mapTag[data-isle="r"]'); await p.waitForTimeout(600);
  r = await run('({ focus: MP.focus, marks: MP.hints.length, want: isleTodo("r").filter((q) => q.x != null).length })');
  if (r.focus !== 'r' || r.marks !== r.want) bad.push('tap marsh: ' + JSON.stringify(r));
  await shot(p, 'marsh');
  await run('mapShut(); mons().windmill = 1; folk().baker = 2; golds().comb = 1; AREAS.forEach((A) => { if (A.id[0] === "m" && !A.secret) HAS[A.id] = 1; }); 1');
  await p.waitForTimeout(300); await run('mapOpen()'); await p.waitForTimeout(600);
  r = await run('({ left: isleTodo("m").length, done: document.querySelectorAll(".mapTag.done").length })');
  if (r.left || r.done !== 1) bad.push('finished meadow: ' + JSON.stringify(r));
  await shot(p, 'meadow-done'); await p.close();
  // sailing: the boats' picker is the map, with a button on every dock Pip can sail to
  p = await open('?open=1&new=1', 1000, 700); run = (s) => p.evaluate((src) => window.__farmTest.isle().run(src), s);
  await run('["windmill", "lighthouse", "sluice", "hearth"].forEach((m) => { mons()[m] = 1; }); ["camp", "windmill", "lighthouse", "sluice", "hearth"].forEach((m) => dockMake(m)); DK.at = "camp"; travelOpen("camp")');
  await p.waitForTimeout(600); await shot(p, 'sail');
  r = await run('({ open: !MP.el.hidden, go: MP.trvEls.length, tags: MP.tags.filter((t) => !t.hidden).length })');
  if (!r.open || r.go !== 4 || r.tags) bad.push('sail map: ' + JSON.stringify(r));
  await p.click('.mapGo[data-go="lighthouse"] img', { force: true }); await p.waitForTimeout(300);
  r = await run('({ open: !MP.el.hidden, trip: !!DK.trip, to: DK.trip && DK.trip.b === DK.d.lighthouse })');
  if (r.open || !r.trip || !r.to) bad.push('sail tap: ' + JSON.stringify(r));
  await p.close();
  // a phone on its side

  p = await open('?open=1&new=1', 844, 390); run = (s) => p.evaluate((src) => window.__farmTest.isle().run(src), s);
  await run('mapOpen()'); await p.waitForTimeout(600); await shot(p, 'phone'); await p.close();
  await b.close();
  if (errs.length) bad.push('page errors: ' + errs.join(' | '));
  console.log(bad.length ? 'FAIL\n' + bad.join('\n') : 'ok');
  process.exit(bad.length ? 1 : 0);
})();
