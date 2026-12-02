// Boat courses (Leon, 2026-12-02: "no boat's path hits any isle or takes an unreasonable course"): every dock boat's lane
// and the cargo boats' lane keep clear of all land (hidden worlds and the lagoon counted as risen), of every bridge and of
// the other docks, for as far as a boat is seen on it. Shots of each course go to build/lane-<dock>.png.
//   python3 tools/build.py && node tests/lanes.js
const { chromium } = require('playwright');
const path = require('path'); const fs = require('fs');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 700, height: 700 } }); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript(() => { window.__farmTest = 1; });
  await p.goto('file://' + path.resolve(path.join(__dirname, '..', 'build', 'test-isle.html')) + '?open=1&new=1');
  await p.waitForFunction(() => window.__farmTest && typeof window.__farmTest.isle === 'function', null, { timeout: 90000 }); await p.waitForTimeout(2000);
  const run = (s) => p.evaluate((src) => window.__farmTest.isle().run(src), s);
  const rep = await run(`(() => {
    const all = (i, j) => gIn(i, j) && AREA_AT[gIdx(i, j)] >= 0 && !AREAS[AREA_AT[gIdx(i, j)]].cave, land = (x, z) => gSdfOf(all, x, z);
    Object.keys(DOCKS).forEach((k) => { mons()[k] = 1; dockMake(k); });
    const segs = []; AREAS.forEach((A) => { if (A.bridge) segs.push(['bridge ' + A.id, A.bridge]); }); SHORTS.forEach((S, i) => segs.push(['bridge ' + i, S.bridge]));
    const segD = (x, z, B) => { const dx = B.x1 - B.x0, dz = B.z1 - B.z0, t = Math.max(0, Math.min(1, ((x - B.x0) * dx + (z - B.z0) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - B.x0 - dx * t, z - B.z0 - dz * t); };
    const L = Object.keys(DK.d).map((k) => ({ id: k, P: DK.d[k].lane, s0: 1.2, s1: Math.max(9, DK.d[k].lane.L) })).concat([{ id: 'cargo', P: laneMake([CARGO.berth].concat(CARGO.lane)), s0: 1.2, s1: 0 }]);
    L.forEach((l) => { if (!l.s1) l.s1 = l.P.L; });
    return L.map((l) => { const bad = new Set(); let min = 9;
      for (let s = l.s0; s <= l.s1 + 1e-6; s += 0.2) { const q = laneAt(l.P, s, {}), g = land(q.x, q.z); min = Math.min(min, g);
        if (g < 1.2) bad.add('land ' + g.toFixed(2) + ' m at (' + q.x.toFixed(1) + ', ' + q.z.toFixed(1) + ')');
        segs.forEach(([n, B]) => { if (segD(q.x, q.z, B) < 1.5) bad.add(n); });
        Object.keys(DK.d).forEach((o) => { if (o !== l.id && Math.hypot(q.x - DK.d[o].mx, q.z - DK.d[o].mz) < 2.2) bad.add('dock ' + o); }); }
      return { id: l.id, min: +min.toFixed(2), bad: [...bad].slice(0, 6) }; });
  })()`);
  const bad = [];
  rep.forEach((r) => { console.log(r.id.padEnd(11), 'nearest land', r.min, 'm', r.bad.length ? r.bad.join('; ') : ''); if (r.bad.length) bad.push(r.id); });
  // a picture of each course from above: red where a boat is seen, yellow past that
  await run(`(() => { const g = new T.Group(); sc.add(g); Object.keys(DK.d).map((k) => [k, DK.d[k].lane]).concat([['cargo', laneMake([CARGO.berth].concat(CARGO.lane))]]).forEach(([k, P]) => { for (let s = 0; s <= Math.max(10, P.L); s += 0.5) { const q = laneAt(P, s, {}), v = s <= 7.5 || k === 'cargo'; const m = new T.Mesh(new T.SphereGeometry(v ? 0.25 : 0.15, 6, 4), new T.MeshBasicMaterial({ color: v ? '#ff2060' : '#ffd000' })); m.position.set(q.x, 0.3, q.z); g.add(m); } }); return 1; })()`);
  for (const r of rep) {
    const url = await run(`(() => { const P = '${r.id}' === 'cargo' ? laneMake([CARGO.berth].concat(CARGO.lane)) : DK.d['${r.id}'].lane, A = laneAt(P, 0, {}), B = laneAt(P, Math.max(10, P.L), {}), cx = (A.x + B.x) / 2, cz = (A.z + B.z) / 2, h = Math.max(Math.abs(A.x - B.x), Math.abs(A.z - B.z)) / 2 + 7;
      const cam = new T.OrthographicCamera(-h, h, h, -h, 0.1, 200); cam.position.set(cx, 80, cz); cam.up.set(0, 0, -1); cam.lookAt(cx, 0, cz); const f = sc.fog; sc.fog = null; renderer.render(sc, cam); sc.fog = f; return renderer.domElement.toDataURL('image/png'); })()`);
    fs.writeFileSync(path.join(__dirname, '..', 'build', 'lane-' + r.id + '.png'), Buffer.from(url.split(',')[1], 'base64'));
  }
  await b.close();
  if (errs.length) bad.push('page errors: ' + errs.join(' | '));
  console.log(bad.length ? 'FAIL ' + bad.join(', ') : 'ok');
  process.exit(bad.length ? 1 : 0);
})();
