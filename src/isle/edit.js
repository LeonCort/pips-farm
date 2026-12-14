/* ---------- the map editor: isle.html?edit=1 (Leon, 2026-12-13, picked "B: map editor page" on the world-editor canvas
   https://claude.ai/artifact/PYBUNtP2jnxgsDpPZWqNYi) ----------
   The real island, every area open, seen from above. Leon stamps trees, rocks, boulders, bushes and crystals with the
   mouse; the rules in makeNode (isle.js) style each stamp from its seed (turn, size, shape, biome look, tier), so a stamp
   looks the same on every load. Edits are kept as a draft on the device (localStorage 'pips-place-draft', read by
   place.js) and leave as text ("Send to Claude", Copy, Download) that tools/place.py turns into src/isle/place/<area>.js.
   Touching a randomly grown thing turns its area into hand-placed ('hand' mode, all its things become stamps), so what you
   see is always what the file says. Mouse: left = tool, right/middle drag = pan, wheel = zoom. Keys: WASD pan, Tab = map/3D,
   1-5 kinds, M move, E erase, Z undo, R/F turn, +/- size. Prefix pe. Nothing here runs outside ?edit=1. */
const PE = { on: false, view: 'map', x: 0, z: 0, h: 46, h3: 9, tool: 'tree', scatter: false, sel: null, drag: null, pan: null, undo: [], hover: null, ui: null, msg: '', msgT: 0, mx: 0, my: 0, inside: false };
const PE_TOOLS = [['tree', 'Tree', '1'], ['rock', 'Rock', '2'], ['boulder', 'Boulder', '3'], ['bush', 'Bush', '4'], ['crystal', 'Crystal', '5'], ['move', 'Move', 'M'], ['erase', 'Erase', 'E']];
const PE_SEND = 'https://pips-log-leoncorts-projects.vercel.app/api/log';
const peRound = (v) => Math.round(v * 100) / 100;
const peSave = () => { try { localStorage.setItem('pips-place-draft', JSON.stringify(PLACE_DRAFT)); } catch (e) {} };
/* the area's entry in the draft, copied from the file the first time it is touched */
function peEntry(A) { if (!PLACE_DRAFT[A.id]) PLACE_DRAFT[A.id] = PLACE[A.id] ? JSON.parse(JSON.stringify(PLACE[A.id])) : { mode: 'hand+fill', s: [] }; return PLACE_DRAFT[A.id]; }
const peEditable = (A) => A && !A.cave && !A.secret && HAS[A.id];
const peMine = (n) => (n.src === 'fill' || n.src === 'stamp') && PLACE_KINDS.includes(n.kind);
const peArea = (n) => (n.area ? AREA_BY[n.area] : areaAt(n.x, n.z));
function pePush(A) { PE.undo.push({ id: A.id, was: PLACE_DRAFT[A.id] ? JSON.stringify(PLACE_DRAFT[A.id]) : null }); if (PE.undo.length > 80) PE.undo.shift(); }
/* take the area's stamps and random fill away and grow them again from the draft or file (place.js) */
function peRebuild(A) {
  for (let k = nodes.length - 1; k >= 0; k--) { const n = nodes[k]; if (peMine(n) && peArea(n) === A) { sc.remove(n.g); nodes.splice(k, 1); } }
  PE.sel = null;
  const P = placeFill(A, false);
  if (A.start) { if (!P) START_NODES.forEach(([k, x, z], q) => { makeNode(k, x, z, 50 + q).src = 'fill'; }); return; }
  if (!P || P.mode !== 'hand') { for (const _ of areaGridJob(A, false)); for (const _ of basicsFillJob(A, false)); } // eslint-disable-line no-unused-vars
}
/* every random thing in the area becomes a stamp, and the area turns 'hand' (nothing random grows there any more) */
function peFreeze(A) {
  const E = peEntry(A), have = new Set(E.s);
  nodes.forEach((n) => { if (n.src === 'fill' && peArea(n) === A && PLACE_KINDS.includes(n.kind)) E.s.push([n.kind, peRound(n.x - A.cx), peRound(n.z - A.cz), n.seed]); });
  E.mode = 'hand'; return E.s.filter((q) => !have.has(q));
}
/* the stamp behind a node (freezing its area first when it grew at random) */
function peStampOf(n) {
  const A = peArea(n); if (!peEditable(A)) return null;
  if (n.src === 'stamp' && PLACE_DRAFT[A.id] && PLACE_DRAFT[A.id].s.includes(n.stamp)) return [A, n.stamp];
  if (n.src === 'stamp') { const E = peEntry(A), q = E.s.find((s) => s[0] === n.kind && s[3] === n.seed && Math.abs(A.cx + s[1] - n.x) < 0.02 && Math.abs(A.cz + s[2] - n.z) < 0.02); return q ? [A, q] : null; }
  const added = peFreeze(A), q = added.find((s) => s[0] === n.kind && s[3] === n.seed && Math.abs(A.cx + s[1] - n.x) < 0.02 && Math.abs(A.cz + s[2] - n.z) < 0.02);
  peSay('Area ' + A.id + ' is now hand-placed'); return q ? [A, q] : null;
}
/* can a stamp go at (x, z): 'no' (sea, an area not open, a hidden world or the mine), 'warn' (a path, sign or building spot), 'ok' */
function peSpot(x, z) {
  const A = areaAt(x, z); if (!peEditable(A) || landSdf(x, z) > -0.35) return 'no';
  return areaClear(x, z) ? 'ok' : 'warn';
}
function peStampAt(x, z, kind, quiet) {
  if (peSpot(x, z) === 'no') { if (!quiet) peSay('Not here: only on open island land'); return false; }
  const A = areaAt(x, z), E = peEntry(A); if (!quiet) pePush(A);
  E.s.push([kind, peRound(x - A.cx), peRound(z - A.cz), 700000 + Math.floor(Math.random() * 290000)]); return A;
}
function peScatter(x, z, kind) {
  const A = areaAt(x, z); if (!peEditable(A)) return peSay('Not here: only on open island land');
  pePush(A); const pts = [], want = 4 + Math.floor(Math.random() * 4), r = kind === 'boulder' ? 2.2 : 1.7, gap = kind === 'boulder' ? 1.5 : kind === 'tree' ? 1.2 : 0.85;
  for (let t = 0; t < 60 && pts.length < want; t++) { const a = Math.random() * 6.283, d = r * Math.sqrt(Math.random()), px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d;
    if (areaAt(px, pz) !== A || peSpot(px, pz) === 'no' || pts.some((p) => Math.hypot(p[0] - px, p[1] - pz) < gap)) continue; pts.push([px, pz]); }
  pts.forEach((p) => peStampAt(p[0], p[1], kind, true)); peRebuild(A); peSave(); peUi();
}
function peUndo() {
  const u = PE.undo.pop(); if (!u) return peSay('Nothing to undo');
  if (u.was) PLACE_DRAFT[u.id] = JSON.parse(u.was); else delete PLACE_DRAFT[u.id];
  peRebuild(AREA_BY[u.id]); peSave(); peUi(); peSay('Undone');
}
/* turn or size the selected thing */
function pePin(turn, size) {
  const n = PE.sel; if (!n) return peSay('Pick something with Move first');
  const A0 = peArea(n); if (!peEditable(A0)) return; pePush(A0);
  const got = peStampOf(n); if (!got) return; const [A, q] = got, o = q[4] || {};
  if (turn) o.r = peRound(((o.r != null ? o.r : n.g.rotation.y) + turn) % 6.2832);
  if (size) o.s = peRound(Math.min(2.5, Math.max(0.5, (o.s || 1) * size)));
  q[4] = o; const sx = A.cx + q[1], sz = A.cz + q[2]; peRebuild(A); peSave();
  PE.sel = nodes.find((m) => m.src === 'stamp' && m.stamp === q) || null; peUi();
  if (!PE.sel) PE.sel = nodes.find((m) => Math.hypot(m.x - sx, m.z - sz) < 0.05) || null;
}

/* ----- the text that leaves: one block per changed area, ready for tools/place.py ----- */
function peFile(id, P) {
  const A = AREA_BY[id], L = P.s.map((q) => '  [\'' + q[0] + '\', ' + q[1] + ', ' + q[2] + ', ' + q[3] + (q[4] && Object.keys(q[4]).length ? ', { ' + Object.keys(q[4]).map((k) => k + ': ' + q[4][k]).join(', ') + ' }' : '') + '],');
  return '/* ' + id + ' (' + (A ? A.biome : '?') + '): Leon\'s stamps from the map editor (isle.html?edit=1, src/isle/edit.js). x, z from the area\'s middle; see place.js. */\n'
    + 'PLACE.' + id + ' = { mode: \'' + P.mode + '\', s: [\n' + L.join('\n') + (L.length ? '\n' : '') + '] };\n';
}
function peExport() {
  const ids = Object.keys(PLACE_DRAFT).sort(); if (!ids.length) return '';
  return ids.map((id) => { const P = PLACE_DRAFT[id]; return P.mode !== 'hand' && !P.s.length ? '//// delete src/isle/place/' + id + '.js\n' : '//// src/isle/place/' + id + '.js\n' + peFile(id, P); }).join('');
}
function peSend() {
  const text = peExport(); if (!text) return peSay('No changes to send');
  let id = ''; try { id = localStorage.getItem('pips-log-id') || ''; } catch (e) {}
  const body = JSON.stringify({ id, page: 'isle-edit', ver: (document.querySelector('meta[name="app-ver"]') || {}).content || 'dev', reason: 'place', host: location.host, dev: navigator.userAgent, text });
  peSay('Sending...');
  fetch(PE_SEND, { method: 'POST', body, headers: { 'Content-Type': 'text/plain' }, mode: 'cors', credentials: 'omit' })
    .then((r) => peSay(r.ok ? 'Sent ' + Object.keys(PLACE_DRAFT).length + ' areas. Tell Claude in the thread.' : 'Send failed (' + r.status + '): use Copy instead'))
    .catch(() => peSay('Send failed: use Copy instead'));
}
function peCopy() { const t = peExport(); if (!t) return peSay('No changes to copy'); (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => peSay('Copied: paste it to Claude'), () => peSay('Copy blocked: use Download')); }
function peDownload() { const t = peExport(); if (!t) return peSay('No changes'); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([t], { type: 'text/plain' })); a.download = 'pips-place.txt'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); }

/* ----- what the mouse points at ----- */
const peRay = new T.Raycaster(), peV2 = new T.Vector2(), pePlane = new T.Plane(new T.Vector3(0, 1, 0), 0), peHit = new T.Vector3();
function peGround(cx, cy) { const r = canvas.getBoundingClientRect(); peV2.set((cx - r.left) / r.width * 2 - 1, -((cy - r.top) / r.height) * 2 + 1); peRay.setFromCamera(peV2, cam); return peRay.ray.intersectPlane(pePlane, peHit) ? [peHit.x, peHit.z] : null; }
function peNodeAt(x, z) { let best = null, bd = 1e9; nodes.forEach((n) => { if (!peMine(n) || !n.g.visible) return; const d = Math.hypot(n.x - x, n.z - z), r = (NODE_R[n.kind] || 0.5) + 0.35; if (d < r && d < bd) { bd = d; best = n; } }); return best; }
const peRingGeo = new T.RingGeometry(0.82, 1, 40); peRingGeo.rotateX(-Math.PI / 2);
const peRing = new T.Mesh(peRingGeo, new T.MeshBasicMaterial({ color: '#6fe08a', transparent: true, opacity: 0.9, depthTest: false })); peRing.renderOrder = 999; peRing.visible = false; sc.add(peRing);
const peSelRing = new T.Mesh(peRingGeo, new T.MeshBasicMaterial({ color: '#ffd23e', transparent: true, opacity: 0.95, depthTest: false })); peSelRing.renderOrder = 999; peSelRing.visible = false; sc.add(peSelRing);
const peBox = (() => { const g = new T.BufferGeometry().setFromPoints([[-6, -6], [6, -6], [6, 6], [-6, 6], [-6, -6]].map((p) => new T.Vector3(p[0], 0.06, p[1]))); const l = new T.Line(g, new T.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.7, depthTest: false })); l.renderOrder = 998; l.visible = false; sc.add(l); return l; })();

/* ----- mouse and keys (taken before the game's own walking controls see them) ----- */
function peDown(e) {
  if (!PE.on || e.target !== canvas && e.target !== wrap) return;
  e.stopPropagation(); e.preventDefault();
  if (e.button === 1 || e.button === 2) { PE.pan = { x: e.clientX, y: e.clientY, cx: PE.x, cz: PE.z }; return; }
  const g = peGround(e.clientX, e.clientY); if (!g) return;
  const t = PE.tool;
  if (t === 'move' || t === 'erase') {
    const n = peNodeAt(g[0], g[1]); if (!n) { PE.sel = null; peUi(); return; }
    if (!peEditable(peArea(n))) return peSay('That area is not editable');
    if (t === 'erase') { const A0 = peArea(n); pePush(A0); const got = peStampOf(n); if (!got) return; const [A, q] = got, E = peEntry(A); E.s.splice(E.s.indexOf(q), 1); peRebuild(A); peSave(); peUi(); return; }
    PE.sel = n; PE.drag = { n, x0: n.x, z0: n.z, gx: g[0], gz: g[1], moved: false }; peUi(); return;
  }
  if (PE.scatter) return peScatter(g[0], g[1], t);
  const A = peStampAt(g[0], g[1], t); if (A) { peRebuild(A); peSave(); peUi(); Snd.play('pop', { gain: 0.25, f: 520 }); }
}
function peMove(e) {
  if (!PE.on) return; PE.mx = e.clientX; PE.my = e.clientY;
  if (PE.pan) { const k = (PE.view === 'map' ? PE.h : PE.h3 * 1.6) / Math.max(300, canvas.clientHeight) * 1.15; PE.x = PE.pan.cx - (e.clientX - PE.pan.x) * k; PE.z = PE.pan.cz - (e.clientY - PE.pan.y) * k; return; }
  if (PE.drag) { const g = peGround(e.clientX, e.clientY); if (!g) return; const d = PE.drag; d.moved = true; d.n.g.position.x = d.x0 + g[0] - d.gx; d.n.g.position.z = d.z0 + g[1] - d.gz; }
}
function peUp(e) {
  if (!PE.on) return; PE.pan = null; const d = PE.drag; PE.drag = null; if (!d || !d.moved) return;
  const nx = d.n.g.position.x, nz = d.n.g.position.z, A0 = peArea(d.n), A1 = areaAt(nx, nz);
  if (A1 !== A0 || peSpot(nx, nz) === 'no') { d.n.g.position.set(d.x0, 0, d.z0); return peSay('Move it within its own area (stamp a new one in the other area)'); }
  pePush(A0); const got = peStampOf(d.n); if (!got) return; const [A, q] = got; q[1] = peRound(nx - A.cx); q[2] = peRound(nz - A.cz);
  peRebuild(A); peSave(); PE.sel = nodes.find((m) => m.src === 'stamp' && m.stamp === q) || null; peUi();
}
function peWheel(e) {
  if (!PE.on || e.target !== canvas && e.target !== wrap) return; e.preventDefault();
  const f = Math.exp(e.deltaY * 0.0012); if (PE.view === 'map') PE.h = Math.min(120, Math.max(10, PE.h * f)); else PE.h3 = Math.min(30, Math.max(3.5, PE.h3 * f));
}
const PE_KEYS = {};
function peKey(e, down) {
  if (!PE.on || /INPUT|SELECT|TEXTAREA/.test((e.target && e.target.tagName) || '')) return;
  const k = e.key.toLowerCase(); e.stopPropagation(); PE_KEYS[k] = down; if (!down) return;
  if (k === 'tab') { e.preventDefault(); peView(PE.view === 'map' ? '3d' : 'map'); }
  const tk = PE_TOOLS.find((t) => t[2].toLowerCase() === k); if (tk) { PE.tool = tk[0]; peUi(); }
  if (k === 'z') peUndo();
  if (k === 'r') pePin(0.5236, 0); if (k === 'f') pePin(-0.5236, 0);
  if (k === '+' || k === '=') pePin(0, 1.12); if (k === '-') pePin(0, 1 / 1.12);
  if (k === 'x') { PE.scatter = !PE.scatter; peUi(); }
  if ((k === 'delete' || k === 'backspace') && PE.sel) { const n = PE.sel, A0 = peArea(n); pePush(A0); const got = peStampOf(n); if (got) { const E = peEntry(got[0]); E.s.splice(E.s.indexOf(got[1]), 1); peRebuild(got[0]); peSave(); peUi(); } }
}

/* ----- the camera and the per-frame look ----- */
function peView(v) { PE.view = v; peUi(); }
function peStep(dt) {
  if (!PE.on) return;
  hitT = Math.max(hitT, 0.5); /* the hidden Pip in the middle of the view must not chop what Leon is placing */
  const sp = (PE.view === 'map' ? PE.h : PE.h3 * 2) * 0.9 * dt;
  if (PE_KEYS.w || PE_KEYS.arrowup) PE.z -= sp; if (PE_KEYS.s || PE_KEYS.arrowdown) PE.z += sp; if (PE_KEYS.a || PE_KEYS.arrowleft) PE.x -= sp; if (PE_KEYS.d || PE_KEYS.arrowright) PE.x += sp;
  window.__camTop = PE.view === 'map' ? [PE.x, PE.z, PE.h, PE.h * 0.12] : [PE.x, PE.z, PE.h3, PE.h3 * 1.3];
  /* Pip waits, hidden, in the middle of the view, so the things that follow Pip (detail, ground repaint) follow the view */
  pip.visible = false; if (owned(gCell(PE.x), gCell(PE.z))) { pip.position.set(PE.x, 0, PE.z); target.copy(pip.position); }
  const g = PE.inside && !PE.pan ? peGround(PE.mx, PE.my) : null, s = PE.view === 'map' ? Math.max(0.55, PE.h / 46) : 0.55;
  if (g && !PE.drag) {
    const A = areaAt(g[0], g[1]); PE.hover = A;
    peBox.visible = !!A; if (A) peBox.position.set(A.cx, 0, A.cz);
    const over = PE.tool === 'move' || PE.tool === 'erase' ? peNodeAt(g[0], g[1]) : null;
    if (over) { peRing.position.set(over.x, 0.08, over.z); peRing.scale.setScalar((NODE_R[over.kind] || 0.5) + 0.3); peRing.material.color.set(PE.tool === 'erase' ? '#ff5a4a' : '#ffd23e'); }
    else { const st = PE.tool === 'move' || PE.tool === 'erase' ? 'none' : peSpot(g[0], g[1]); peRing.position.set(g[0], 0.08, g[1]); peRing.scale.setScalar(PE.scatter ? (PE.tool === 'boulder' ? 2.2 : 1.7) : 0.45 * s + 0.2); peRing.material.color.set(st === 'ok' ? '#6fe08a' : st === 'warn' ? '#ffaa3a' : st === 'no' ? '#ff5a4a' : '#ffffff'); }
    peRing.visible = true;
  } else if (!PE.drag) { peRing.visible = false; }
  if (PE.sel && nodes.includes(PE.sel)) { peSelRing.visible = true; peSelRing.position.set(PE.sel.g.position.x, 0.09, PE.sel.g.position.z); peSelRing.scale.setScalar((NODE_R[PE.sel.kind] || 0.5) + 0.45); } else peSelRing.visible = false;
  PE.msgT -= dt; if (PE.msgT <= 0 && PE.msgEl && PE.msgEl.textContent) PE.msgEl.textContent = '';
  PE.areaT = (PE.areaT || 0) - dt; if (PE.areaT <= 0) { PE.areaT = 0.25; peAreaInfo(); }
}
ISLE_STEPS.push(peStep);
/* the weather and the island's light set the fog every frame for a camera at Pip's height; from above, push it back just
   before the picture is drawn so the whole map can be seen (the curve's cull and horizon haze too, engine/curve.js) */
function peFog() { if (!PE.on || !sc.fog) return; CURVE.u.strength.value = 0; CURVE.u.horD.value = 1e6; arrow.visible = chevG.visible = goalRing.visible = false; /* flat world from above: no bend, no horizon haze, nothing culled at the fog's end */ const h = PE.view === 'map' ? PE.h : PE.h3; sc.fog.near = Math.max(sc.fog.near, h * 1.6 + 10); sc.fog.far = Math.max(sc.fog.far, h * 4 + 40); }

/* ----- the panel ----- */
function peSay(t) { PE.msg = t; PE.msgT = 4; if (PE.msgEl) PE.msgEl.textContent = t; }
function peBtn(label, fn, title) { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; if (title) b.title = title; b.addEventListener('click', (e) => { e.stopPropagation(); fn(); }); return b; }
function peAreaInfo() {
  if (!PE.areaEl) return; const A = PE.hover;
  if (!A) { PE.areaEl.textContent = 'Point at an area'; PE.modeEl.disabled = true; return; }
  const cnt = {}; nodes.forEach((n) => { if (peMine(n) && peArea(n) === A) cnt[n.kind] = (cnt[n.kind] || 0) + 1; });
  const P = placeOf(A), mode = P ? P.mode : 'fill', ed = peEditable(A), key = A.id + mode + JSON.stringify(cnt) + ed + (PLACE_DRAFT[A.id] ? 1 : 0);
  if (key === PE.areaKey) return; PE.areaKey = key;
  PE.areaEl.textContent = A.id + ' · ' + A.biome + (ed ? '' : ' · not editable') + (PLACE_DRAFT[A.id] ? ' · changed' : '') + '\n' + (PLACE_KINDS.map((k) => (cnt[k] ? cnt[k] + ' ' + k : '')).filter(Boolean).join(', ') || 'nothing yet') + (P ? ' · ' + P.s.length + ' stamps' : '');
  PE.modeEl.disabled = !ed || A.start; PE.modeEl.value = A.start ? 'hand' : mode;
}
function peUi() {
  if (!PE.ui) return;
  PE.toolBtns.forEach(([b, k]) => b.classList.toggle('on', PE.tool === k));
  PE.scBtn.classList.toggle('on', PE.scatter); PE.viewBtn.textContent = PE.view === 'map' ? '3D view (Tab)' : 'Map view (Tab)';
  const n = Object.keys(PLACE_DRAFT).length; PE.draftEl.textContent = n ? n + ' area' + (n > 1 ? 's' : '') + ' changed' : 'No changes yet';
  PE.selEl.hidden = !PE.sel; PE.areaKey = '';
}
function peBuildUi() {
  const css = document.createElement('style');
  css.textContent = '#pe{position:fixed;left:10px;top:10px;z-index:60;width:212px;font:13px/1.35 system-ui,sans-serif;color:#1d2420;display:flex;flex-direction:column;gap:8px}'
    + '#pe section{background:rgba(255,253,247,.94);border-radius:12px;padding:9px;box-shadow:0 2px 10px rgba(0,0,0,.25);display:flex;flex-direction:column;gap:6px}'
    + '#pe h3{margin:0;font-size:13px;letter-spacing:.04em;text-transform:uppercase;color:#4a5550}'
    + '#pe .row{display:flex;flex-wrap:wrap;gap:5px}#pe button{font:inherit;border:1px solid #c9c2b2;background:#fff;border-radius:8px;padding:5px 8px;cursor:pointer;min-height:30px}'
    + '#pe button.on{background:#1f4d36;color:#fff;border-color:#1f4d36}#pe button:hover{border-color:#1f4d36}#pe select{font:inherit;padding:4px;border-radius:8px}'
    + '#pe .info{white-space:pre-line;font-size:12px;color:#3a443f}#pe .msg{font-size:12px;color:#8a3b12;min-height:16px}'
    + 'body.pe-on>:not(#scene):not(#pe):not(#peBack):not(#boot),body.pe-on #scene>:not(#gl){visibility:hidden!important}';
  document.head.appendChild(css);
  const ui = document.createElement('div'); ui.id = 'pe'; PE.ui = ui;
  const s1 = document.createElement('section'), h1 = document.createElement('h3'); h1.textContent = 'Stamp';
  const r1 = document.createElement('div'); r1.className = 'row';
  PE.toolBtns = PE_TOOLS.map(([k, label, key]) => { const b = peBtn(label, () => { PE.tool = k; peUi(); }, label + ' (' + key + ')'); r1.appendChild(b); return [b, k]; });
  PE.scBtn = peBtn('Scatter (X)', () => { PE.scatter = !PE.scatter; peUi(); }, 'Click sprays 4-7 of the kind'); r1.appendChild(PE.scBtn);
  PE.selEl = document.createElement('div'); PE.selEl.className = 'row';
  PE.selEl.append(peBtn('Turn ⟲', () => pePin(0.5236, 0), 'R'), peBtn('Turn ⟳', () => pePin(-0.5236, 0), 'F'), peBtn('Bigger', () => pePin(0, 1.12), '+'), peBtn('Smaller', () => pePin(0, 1 / 1.12), '-'));
  s1.append(h1, r1, PE.selEl);
  const s2 = document.createElement('section'), h2 = document.createElement('h3'); h2.textContent = 'Area';
  PE.areaEl = document.createElement('div'); PE.areaEl.className = 'info';
  PE.modeEl = document.createElement('select'); PE.modeEl.setAttribute('aria-label', 'Area mode');
  [['fill', 'Random fill only'], ['hand+fill', 'My stamps + random fill'], ['hand', 'Only my stamps']].forEach(([v, t]) => { const o = document.createElement('option'); o.value = v; o.textContent = t; PE.modeEl.appendChild(o); });
  PE.modeEl.addEventListener('change', () => { const A = PE.hover; if (!peEditable(A)) return; pePush(A); const v = PE.modeEl.value;
    if (v === 'hand' && (!placeOf(A) || placeOf(A).mode !== 'hand')) peFreeze(A); else { const E = peEntry(A); if (v === 'fill') E.s = []; E.mode = v === 'fill' ? 'hand+fill' : v; }
    peRebuild(A); peSave(); peUi(); });
  const r2 = document.createElement('div'); r2.className = 'row';
  r2.append(peBtn('Undo (Z)', peUndo), peBtn('Back to file', () => { const A = PE.hover; if (!A || !PLACE_DRAFT[A.id]) return peSay('No changes in this area'); pePush(A); delete PLACE_DRAFT[A.id]; peRebuild(A); peSave(); peUi(); }, 'Forget this area\'s changes'));
  s2.append(h2, PE.areaEl, PE.modeEl, r2);
  const s3 = document.createElement('section'), h3 = document.createElement('h3'); h3.textContent = 'View and send';
  const r3 = document.createElement('div'); r3.className = 'row';
  PE.viewBtn = peBtn('3D view (Tab)', () => peView(PE.view === 'map' ? '3d' : 'map'));
  r3.append(PE.viewBtn, peBtn('Play here', () => peSet(false), 'Walk as Pip from the middle of the view'));
  PE.draftEl = document.createElement('div'); PE.draftEl.className = 'info';
  const r4 = document.createElement('div'); r4.className = 'row';
  r4.append(peBtn('Send to Claude', peSend), peBtn('Copy', peCopy), peBtn('Download', peDownload));
  PE.msgEl = document.createElement('div'); PE.msgEl.className = 'msg'; PE.msgEl.setAttribute('role', 'status');
  s3.append(h3, r3, PE.draftEl, r4, PE.msgEl);
  ui.append(s1, s2, s3);
  ['pointerdown', 'pointerup', 'touchstart', 'wheel', 'click'].forEach((ev) => ui.addEventListener(ev, (e) => e.stopPropagation()));
  document.body.appendChild(ui);
  PE.back = peBtn('Back to editor', () => peSet(true)); PE.back.id = 'peBack'; PE.back.style.cssText = 'position:fixed;left:10px;bottom:10px;z-index:60;font:13px system-ui;padding:8px 12px;border-radius:10px;border:0;background:#1f4d36;color:#fff;cursor:pointer'; PE.back.hidden = true; document.body.appendChild(PE.back);
  peUi();
}
/* editing on or off ("Play here" walks Pip from the middle of the view) */
function peSet(on) {
  PE.on = on; document.body.classList.toggle('pe-on', on); PE.ui.hidden = !on; PE.back.hidden = on;
  peRing.visible = peSelRing.visible = peBox.visible = false;
  if (on) { PE.x = pip.position.x; PE.z = pip.position.z; return; }
  window.__camTop = null; pip.visible = true;
  if (!owned(gCell(PE.x), gCell(PE.z))) peSay('');
}
if (ISLE_EDIT) {
  avNew = false; /* no first-time wardrobe in the editor */
  /* a draft that matches the file (after Leon's PR is merged) is done: drop it */
  let dropped = 0; Object.keys(PLACE_DRAFT).forEach((id) => { if (PLACE[id] && JSON.stringify(PLACE_DRAFT[id]) === JSON.stringify(PLACE[id])) { delete PLACE_DRAFT[id]; dropped++; } });
  if (dropped) peSave(); /* write only when something changed: a blind write here could wipe a draft another tab just saved (seen in tests/edit.js) */
  window.addEventListener('pointerdown', peDown, true); window.addEventListener('pointermove', peMove, true); window.addEventListener('pointerup', peUp, true);
  window.addEventListener('wheel', peWheel, { capture: true, passive: false });
  window.addEventListener('keydown', (e) => peKey(e, true), true); window.addEventListener('keyup', (e) => peKey(e, false), true);
  canvas.addEventListener('pointerenter', () => { PE.inside = true; }); canvas.addEventListener('pointerleave', () => { PE.inside = false; });
  wrap.addEventListener('contextmenu', (e) => e.preventDefault());
  { const f = sc.onBeforeRender; sc.onBeforeRender = function () { peFog(); return f.apply(this, arguments); }; }
  peBuildUi(); setTimeout(() => { peSet(true); PE.x = 0; PE.z = 0; timeHold = true; if (state && state.clock != null) state.clock = Math.floor(state.clock / DAY) * DAY + 0.25 * DAY; }, 0);
}
