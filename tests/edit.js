// The island map editor (isle.html?edit=1, src/isle/edit.js; Leon 2026-12-13): stamp with the mouse, scatter, erase a randomly
// grown thing (its area turns hand-placed), move, undo, the draft survives a reload, and the exported text is valid place
// files. Shots go to build/edit-*.png; the exported text to build/edit-place.txt (try: python3 tools/place.py build/edit-place.txt).
//   python3 tools/build.py && node tests/edit.js
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const bad = [], errs = [];
  /* one browser context for every page, so localStorage is shared the way it is between tabs (b.newPage makes a fresh
     context each time, with empty storage) */
  const ctx = await b.newContext({ viewport: { width: 1200, height: 800 } });
  let p = null;
  const page = async () => { p = await ctx.newPage(); p.on('pageerror', (e) => errs.push(e.message));
    await p.addInitScript(() => { window.__farmTest = 1; localStorage.setItem('pips-avatar', JSON.stringify({ skin: 1, hs: 6, hc: 1, sh: 0, bs: 0, bc: 0, ss: 0, sc: 0 })); }); };
  await page();
  /* served from a small local web server, not file://: headless Chromium does not keep localStorage between file pages
     reliably, and the draft must survive a new tab (2026-12-14) */
  const root = path.resolve(__dirname, '..');
  const srv = require('http').createServer((q, res) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0]));
    if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
    const ty = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg' }[path.extname(f)] || 'application/octet-stream';
    res.writeHead(200, { 'content-type': ty }); fs.createReadStream(f).pipe(res); });
  await new Promise((ok) => srv.listen(0, 'localhost', ok));
  const url = 'http://localhost:' + srv.address().port + '/build/test-isle.html';
  const open = async (q) => { await p.goto(url + q); await p.waitForFunction(() => window.__farmTest && typeof window.__farmTest.isle === 'function', null, { timeout: 90000 }); await p.waitForTimeout(2500); };
  const run = (s) => p.evaluate((src) => window.__farmTest.isle().run(src), s);
  const shot = (n) => p.screenshot({ path: path.join(__dirname, '..', 'build', 'edit-' + n + '.png') });
  const mid = async () => { const r = await p.evaluate(() => { const c = document.getElementById('gl').getBoundingClientRect(); return [c.left + c.width / 2, c.top + c.height / 2]; }); return r; };
  await p.evaluate(() => localStorage.removeItem('pips-place-draft')).catch(() => {});
  await open('?edit=1&new=1');
  await p.evaluate(() => localStorage.removeItem('pips-place-draft')); await open('?edit=1&new=1');
  let r = await run('({ on: PE.on, ui: !!document.getElementById("pe"), cam: !!window.__camTop, areas: AREAS.filter((a) => HAS[a.id]).length })');
  if (!r.on || !r.ui || !r.cam) bad.push('editor not on: ' + JSON.stringify(r));
  await shot('map');
  // stamp a rock with the mouse, in the middle of the meadow area m1 (keyboard 2 = rock)
  await run('PE.x = AREA_BY.m1.cx + 1.3; PE.z = AREA_BY.m1.cz + 0.7; PE.h = 24'); await p.waitForTimeout(500);
  const [mx, my] = await mid(); await p.mouse.move(mx, my); await p.keyboard.press('2'); await p.waitForTimeout(200);
  const before = await run('nodes.filter((n) => n.src === "stamp").length');
  await p.mouse.click(mx, my); await p.waitForTimeout(300);
  r = await run('({ st: nodes.filter((n) => n.src === "stamp").length, d: PLACE_DRAFT.m1 && PLACE_DRAFT.m1.s.length, kind: PLACE_DRAFT.m1 && PLACE_DRAFT.m1.s[0][0], mode: PLACE_DRAFT.m1 && PLACE_DRAFT.m1.mode })');
  if (r.st !== before + 1 || r.d !== 1 || r.kind !== 'rock' || r.mode !== 'hand+fill') bad.push('stamp: ' + JSON.stringify(r));
  // scatter crystals next to it
  r = await run('peScatter(AREA_BY.m1.cx - 2.5, AREA_BY.m1.cz - 2, "crystal"); PLACE_DRAFT.m1.s.filter((q) => q[0] === "crystal").length');
  if (r < 3) bad.push('scatter made ' + r);
  await shot('stamped');
  // erase a randomly grown thing in another area with the mouse: its area becomes hand-placed and the thing is gone
  const fill = await run('(() => { const n = nodes.find((n) => n.src === "fill" && peArea(n) && peArea(n).id === "m0"); return n ? [n.x, n.z, n.kind, nodes.filter((m) => peArea(m) === AREA_BY.m0 && peMine(m)).length] : null; })()');
  if (!fill) bad.push('no random thing in m0'); else {
    await run('PE.x = ' + fill[0] + '; PE.z = ' + fill[1]); await p.waitForTimeout(400); await p.keyboard.press('e'); await p.mouse.click(mx, my); await p.waitForTimeout(300);
    r = await run('({ mode: PLACE_DRAFT.m0 && PLACE_DRAFT.m0.mode, n: PLACE_DRAFT.m0 && PLACE_DRAFT.m0.s.length, live: nodes.filter((m) => peArea(m) === AREA_BY.m0 && peMine(m)).length, gone: !nodes.some((m) => Math.abs(m.x - ' + fill[0] + ') < 0.01 && Math.abs(m.z - ' + fill[1] + ') < 0.01) })');
    if (r.mode !== 'hand' || r.n !== fill[3] - 1 || r.live !== fill[3] - 1 || !r.gone) bad.push('erase: ' + JSON.stringify(r) + ' had ' + fill[3]);
    // undo brings it back and drops the area from the draft
    await p.keyboard.press('z'); await p.waitForTimeout(200);
    r = await run('({ d: !!PLACE_DRAFT.m0, live: nodes.filter((m) => peArea(m) === AREA_BY.m0 && peMine(m)).length })');
    if (r.d || r.live !== fill[3]) bad.push('undo: ' + JSON.stringify(r));
  }
  // move the stamped rock 1 m east with a drag
  await run('PE.x = AREA_BY.m1.cx + 1.3; PE.z = AREA_BY.m1.cz + 0.7'); await p.waitForTimeout(400);
  await p.keyboard.press('m'); await p.mouse.move(mx, my); await p.mouse.down(); const k = await run('(() => { const a = peGround(' + mx + ', ' + my + '), c = peGround(' + (mx + 60) + ', ' + my + '); return c[0] - a[0]; })()');
  await p.mouse.move(mx + 30, my, { steps: 3 }); await p.mouse.move(mx + 60, my, { steps: 3 }); await p.mouse.up(); await p.waitForTimeout(300);
  r = await run('PLACE_DRAFT.m1.s[0][1]'); if (Math.abs(r - (1.3 + k)) > 0.15) bad.push('move: x ' + r + ', wanted ' + (1.3 + k).toFixed(2));
  // turn and grow it
  await p.keyboard.press('r'); await p.keyboard.press('='); await p.waitForTimeout(200);
  r = await run('PLACE_DRAFT.m1.s[0][4]'); if (!r || r.r == null || !(r.s > 1)) bad.push('pins: ' + JSON.stringify(r));
  await p.keyboard.press('Tab'); await p.waitForTimeout(800); await shot('3d');
  // the exported text: one block per changed area, valid JavaScript that fills PLACE the same way
  const text = await run('peExport()'); fs.writeFileSync(path.join(__dirname, '..', 'build', 'edit-place.txt'), text);
  r = await run('(() => { const P = {}; new Function("PLACE", peExport().replace(/^\\/\\/\\/\\/.*$/mg, ""))(P); return JSON.stringify(P) === JSON.stringify(PLACE_DRAFT); })()');
  if (!r) bad.push('export does not round-trip: ' + text.slice(0, 300));
  const pre = await run("localStorage.getItem(\"pips-place-draft\")");
  /* a new tab in the same browser, as after closing the editor and opening it again */
  await p.close(); await page();
  await open('?edit=1');
  /* the areas fill over several frames (jobs.js): give the stamps time to grow on a slow software renderer */
  for (let t = 0; t < 20; t++) { r = await run('({ d: PLACE_DRAFT.m1 && PLACE_DRAFT.m1.s.length, st: nodes.filter((n) => n.src === "stamp" && n.area === "m1").length })'); if (r.d && r.st === r.d) break; await p.waitForTimeout(1000); }
  if (!r.d || r.st !== r.d) bad.push("reload: " + JSON.stringify(r) + " before reload " + String(pre).slice(0, 120) + " after " + String(await run('localStorage.getItem("pips-place-draft") + " | " + JSON.stringify(PLACE_DRAFT) + " | " + location.search')).slice(0, 200));
  // the real game never reads the draft
  await open('?open=1');
  r = await run('({ st: nodes.filter((n) => n.src === "stamp").length, ui: !!document.getElementById("pe") })');
  if (r.st || r.ui) bad.push('draft leaked into the game: ' + JSON.stringify(r));
  await b.close(); srv.close();
  console.log(bad.length ? 'FAIL\n' + bad.join('\n') : 'editor ok', errs.length ? errs : 'no page errors');
  process.exit(bad.length || errs.length ? 1 : 0);
})();
