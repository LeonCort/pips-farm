/* ---------- push blocks (Leon, 2026-11-28: the puzzle island, "a block you push") ----------
   One toy that the puzzle islands share. A board is a little grid of one-metre squares laid on the ground (x0, z0 = its
   north-west corner; rows run south, columns run east). Each square is one letter:
     s  snow: a push moves the block one square          P  a plate on snow: it is pressed while a block rests on it
     .  ice: a pushed block slides until something stops it, and freezes there (it then stops Pip's slides too, ice.js)
     w  open water: the block sinks level with the surface and fills it, and Pip can walk over it from then on
     W  water Pip never sees (out past the coast): a wall      x  a wall (a rock, a bell): no block goes in
     -  outside the board: no block goes in, Pip walks there
   Pip pushes by walking into a block for a moment; it steps away from him. A block that can no longer be pushed anywhere
   sinks into the snow after a while and a new one rises at its start, so nobody is ever stuck. When a block sinks into
   water or freezes into ice, a new one rises at its start too.
   pbBoard({ id, area, x0, z0, rows: ['ssw', ...], blocks: [[c, r]], look: 'ice' | 'snow' | 'stone', lake: area id,
             melt: true (a new block melts the one frozen before it), quiet: true (the plates are hidden and silent), onFill(c, r), onFreeze(c, r), onPlates(n) })
   Saved: state.isle.pb[board id] = { f: ['c,r', ...] filled squares, z: [[c, r]] frozen blocks, b: [[c, r]] where the blocks rest }. */
const PB = { boards: [] };
const pbS = () => state.isle.pb || (state.isle.pb = {});
const pbAt = (B, c, r) => [B.x0 + c + 0.5, B.z0 + r + 0.5];
const pbCh = (B, c, r) => (c < 0 || r < 0 || c >= B.nx || r >= B.nz ? '-' : B.rows[r][c]);
const pbWaterMat = new T.MeshStandardMaterial({ color: '#2f78a8', roughness: 0.18, metalness: 0.1, emissive: '#123c5a', emissiveIntensity: 0.25 }); pbWaterMat.userData = { noSnow: 1 };
const pbIceMat = new T.MeshStandardMaterial({ color: '#cfeeff', roughness: 0.12, metalness: 0.05, transparent: true, opacity: 0.78, emissive: '#2f6f8c', emissiveIntensity: 0.18 }); pbIceMat.userData = { noSnow: 1 };
const pbPlateTex = {};
function pbPlate(on) {
  if (pbPlateTex[on]) return pbPlateTex[on]; const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.translate(64, 64);
  x.beginPath(); x.arc(0, 0, 60, 0, 7); x.fillStyle = on ? '#bfe9ff' : '#d8dee6'; x.fill(); x.lineWidth = 6; x.strokeStyle = on ? '#2f8fd0' : '#8b939c'; x.stroke();
  x.strokeStyle = on ? '#1f6fb0' : '#7d8794'; x.lineWidth = 7; x.lineCap = 'round';
  for (let k = 0; k < 6; k++) { x.save(); x.rotate(k * Math.PI / 3); x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -40); x.moveTo(0, -24); x.lineTo(-11, -34); x.moveTo(0, -24); x.lineTo(11, -34); x.stroke(); x.restore(); }
  return (pbPlateTex[on] = new T.CanvasTexture(c));
}
function pbMesh(look, seed) {
  const g = new T.Group(); let q;
  if (look === 'stone') { q = ico(0.46, 1, 8600 + seed); q.scale(1, 1.15, 0.95); q.translate(0, 0.46, 0); const m = new T.Mesh(fac(q, (cx, cy, cz, i) => shadeY(i % 5 ? '#9a9690' : '#8a857e', cy, 0, 1, i, 0.4), 8600 + seed), MAT); m.castShadow = true; m.receiveShadow = true; g.add(m);
    q = ico(0.3, 1, 8620 + seed); q.scale(1.1, 0.35, 1.0); q.translate(0.04, 0.98, 0); g.add(new T.Mesh(fac(q, (cx, cy, cz, i) => tone('#f4f9ff', i, 0.2), 8620 + seed), MAT)); return g; }
  if (look === 'snow') { q = new T.BoxGeometry(0.9, 0.86, 0.9, 3, 2, 3); jit(q, 0.035, 8640 + seed); q.translate(0, 0.43, 0); const m = new T.Mesh(fac(q, (cx, cy, cz, i) => tone(i % 6 ? '#f6faff' : '#e2ecf6', i, 0.25), 8640 + seed), MAT); m.castShadow = true; m.receiveShadow = true; g.add(m); return g; }
  q = new T.BoxGeometry(0.9, 0.9, 0.9); q.translate(0, 0.45, 0); const m = new T.Mesh(q, pbIceMat); m.castShadow = true; m.renderOrder = 2; g.add(m);
  q = ico(0.34, 1, 8660 + seed); q.scale(1.25, 0.32, 1.25); q.translate(0, 0.92, 0); g.add(new T.Mesh(fac(q, (cx, cy, cz, i) => tone('#ffffff', i, 0.2), 8660 + seed), MAT));
  const L = []; for (let k = 0; k < 3; k++) { q = new T.OctahedronGeometry(0.12 + hash(k, 8670 + seed) * 0.05, 0); q.scale(0.7, 1.6, 0.7); q.translate((hash(k, 8671) - 0.5) * 0.4, 0.4, (hash(k, 8672) - 0.5) * 0.4); L.push(fac(q, () => new T.Color('#8fd8ff'), 8673 + k)); }
  merged(L, crystalMat, g); return g;
}
function pbBoard(o) {
  const B = Object.assign({ look: 'ice', blocks: [], filled: {}, plates: [], pressed: -1, made: false, nz: o.rows.length, nx: o.rows[0].length, seed: PB.boards.length * 40 }, o);
  B.start = o.blocks.map((b) => b.slice()); B.blocks = []; PB.boards.push(B); return B;
}
function pbMake(B) {
  B.made = true; const S = pbS()[B.id] || (pbS()[B.id] = { f: [], z: [], b: null }), g = B.g = new T.Group(); sc.add(g);
  S.f.forEach((k) => { B.filled[k] = 1; });
  for (let r = 0; r < B.nz; r++) for (let c = 0; c < B.nx; c++) { const ch = pbCh(B, c, r), [x, z] = pbAt(B, c, r);
    if (ch === 'w') { const q = new T.PlaneGeometry(1.0, 1.0); q.rotateX(-Math.PI / 2); const m = new T.Mesh(q, pbWaterMat); m.position.set(x, 0.04, z); m.receiveShadow = true; g.add(m); lookFoot(x, z, 0.55, 0.55, 0);
      /* a crust of ice where the water meets the snow */
      const L = []; DIRS.forEach(([a, b], k) => { const n = pbCh(B, c + a, r + b); if (n === 'w' || n === 'W') return; for (let j = 0; j < 3; j++) { const u = (j - 1) * 0.33, e = ico(0.12 + hash(c * 7 + r, 8700 + k * 3 + j) * 0.06, 0, 8700 + c * 31 + r * 7 + k * 3 + j); e.scale(1.3, 0.5, 1.3); e.translate(x + a * 0.5 + (b ? u : 0), 0.04, z + b * 0.5 + (a ? u : 0)); L.push(fac(e, (cx, cy, cz, i) => tone(i % 3 ? '#f1faff' : '#a9dcf2', i, 0.2), 8700 + k)); } });
      if (L.length) merged(L.map((p) => (p.index ? p.toNonIndexed() : p)), MAT, g); }
    if (ch === 'P') { const q = new T.CircleGeometry(0.4, 22); q.rotateX(-Math.PI / 2); const m = new T.Mesh(q, new T.MeshBasicMaterial({ map: pbPlate(false), transparent: true })); m.position.set(x, 0.045, z); if (B.quiet) m.visible = false; g.add(m); B.plates.push({ c, r, m, on: false }); lookFoot(x, z, 0.5, 0.5, 0); } }
  /* blocks already frozen into the ice, or sunk into water, stay where they were */
  S.f.forEach((k) => { const [c, r] = k.split(',').map(Number), [x, z] = pbAt(B, c, r), m = pbMesh(B.look, B.seed + c * 3 + r); m.position.set(x, -0.8, z); g.add(m); });
  S.z.forEach(([c, r]) => { const b = pbNew(B, c, r); b.st = 'frozen'; if (B.lake) iceFreeze(iceLakeOf(B.lake), c - 1, r - 1, true); });
  (S.b || B.start).forEach(([c, r], k) => pbNew(B, c, r, k));
}
function pbNew(B, c, r, k) {
  const m = pbMesh(B.look, B.seed + (k || 0) + B.blocks.length), [x, z] = pbAt(B, c, r); m.position.set(x, 0, z); B.g.add(m);
  const b = { B, c, r, home: (B.start[k == null ? 0 : k] || B.start[0]).slice(), k: k || 0, m, st: 'idle', t: 0, push: 0, stuck: 0, wob: 0 }; B.blocks.push(b); return b;
}
function pbSave(B) { const S = pbS()[B.id]; S.f = Object.keys(B.filled); S.z = B.blocks.filter((b) => b.st === 'frozen').map((b) => [b.c, b.r]); S.b = B.blocks.filter((b) => b.st !== 'frozen' && b.st !== 'gone').map((b) => [b.c, b.r]); if (!S.b.length) S.b = null; save(); }
/* who sits on a square: a block resting or moving there */
const pbTaken = (B, c, r, not) => B.blocks.some((b) => b !== not && b.st !== 'gone' && ((b.c === c && b.r === r) || (b.to && b.to[0] === c && b.to[1] === r)));
function pbCanEnter(B, c, r, not) { const ch = pbCh(B, c, r); if (ch === '-' || ch === 'x' || ch === 'W' || pbTaken(B, c, r, not)) return false; return true; }
/* could Pip push block b anywhere at all? (from a square he can stand on, into a square it can enter) */
function pbCanMove(b) {
  const B = b.B; return DIRS.some(([a, d]) => { if (!pbCanEnter(B, b.c + a, b.r + d, b)) return false; const sc2 = pbCh(B, b.c - a, b.r - d), [sx, sz] = pbAt(B, b.c - a, b.r - d);
    if (sc2 === 'x' || sc2 === 'W' || (sc2 === 'w' && !B.filled[(b.c - a) + ',' + (b.r - d)]) || sc2 === '.' || pbTaken(B, b.c - a, b.r - d, b)) return false; return walkSdf(sx, sz) < -0.3; });
}
function pbGo(b, a, d) {
  const B = b.B; let c = b.c + a, r = b.r + d;
  if (!pbCanEnter(B, c, r, b)) { b.wob = 1; Snd.play('thud', { gain: 0.25, f: 180 }); return; }
  const ch = pbCh(B, c, r);
  if (ch === '.') { while (pbCh(B, c + a, r + d) === '.' && !pbTaken(B, c + a, r + d, b)) { c += a; r += d; } b.st = 'slide'; b.end = 'frozen'; Snd.play('whoosh', { gain: 0.35, f: 380 }); }
  else { b.st = 'move'; b.end = ch === 'w' && !B.filled[c + ',' + r] ? 'sink' : 'idle'; Snd.play('swish', { gain: 0.3, f: 160 }); }
  b.from = pbAt(B, b.c, b.r); b.to = [c, r]; b.len = Math.hypot(c - b.c, r - b.r); b.t = 0; b.stuck = 0;
  if (b.c === b.home[0] && b.r === b.home[1] && B.melt) B.blocks.forEach((q) => { if (q.st === 'frozen') { q.st = 'melt'; q.t = 0; } }); /* a new block is on its way: the old one melts */
}
function pbStep(dt) {
  if (!state.isle || inCave) return; const pp = pip.position;
  for (const B of PB.boards) {
    if (!HAS[B.area]) continue; if (!B.made) pbMake(B);
    if (Math.abs(pp.x - B.x0 - B.nx / 2) > B.nx / 2 + 14 || Math.abs(pp.z - B.z0 - B.nz / 2) > B.nz / 2 + 14) continue;
    let dirty = false;
    for (const b of B.blocks.slice()) {
      const [bx, bz] = pbAt(B, b.c, b.r);
      if (b.st === 'move' || b.st === 'slide') { b.t += dt; const T0 = b.st === 'slide' ? Math.max(0.2, b.len / 5.5) : 0.26, u = Math.min(1, b.t / T0), e = b.st === 'slide' ? u : u * u * (3 - 2 * u), [tx, tz] = pbAt(B, b.to[0], b.to[1]);
        b.m.position.set(b.from[0] + (tx - b.from[0]) * e, 0, b.from[1] + (tz - b.from[1]) * e);
        if (u >= 1) { b.c = b.to[0]; b.r = b.to[1]; b.to = null; dirty = true;
          if (b.end === 'sink') { b.st = 'sink'; b.t = 0; splash(tx, 0.2, tz, 10); Snd.play('pop', { gain: 0.45, f: 260 }); }
          else if (b.end === 'frozen') { b.st = 'frozen'; Snd.play('thud', { gain: 0.35, f: 240 }); Snd.play('sparkle', { gain: 0.2 }); for (let k = 0; k < 4; k++) smokePuff(tx + (Math.random() - 0.5) * 0.8, 0.5, tz + (Math.random() - 0.5) * 0.8, '#ffffff');
            if (B.lake) iceFreeze(iceLakeOf(B.lake), b.c - 1, b.r - 1, true); if (B.onFreeze) B.onFreeze(b.c, b.r); Object.assign(pbNew(B, b.home[0], b.home[1], b.k), { st: 'rise', t: 0 }); }
          else { b.st = 'idle'; Snd.play('tock', { gain: 0.2, f: 300 }); } }
        continue; }
      if (b.st === 'sink' || b.st === 'drop') { b.t += dt; const u = Math.min(1, b.t / 0.7); b.m.position.y = (b.st === "sink" ? -0.8 : -0.9) * u * u;
        if (u >= 1) { if (b.st === 'sink') { B.filled[b.c + ',' + b.r] = 1; if (B.onFill) B.onFill(b.c, b.r); } else b.m.parent.remove(b.m); /* sunk into the snow: gone */
          b.st = 'gone'; B.blocks.splice(B.blocks.indexOf(b), 1); Object.assign(pbNew(B, b.home[0], b.home[1], b.k), { st: 'rise', t: 0 }); dirty = true; }
        continue; }
      if (b.st === 'rise') { b.t += dt; const u = Math.min(1, b.t / 0.9); b.m.position.y = -0.9 * (1 - u * u * (3 - 2 * u)); if (b.t < dt * 1.5) { Snd.play('riser', { gain: 0.25 }); for (let k = 0; k < 3; k++) smokePuff(bx + (Math.random() - 0.5) * 0.7, 0.2, bz + (Math.random() - 0.5) * 0.7, '#ffffff'); } if (u >= 1) b.st = 'idle'; continue; }
      if (b.st === 'melt') { b.t += dt; const u = Math.min(1, b.t / 1.2); b.m.scale.set(1 - u * 0.6, Math.max(0.02, 1 - u), 1 - u * 0.6); if (u >= 1) { b.m.parent.remove(b.m); if (B.lake) iceFreeze(iceLakeOf(B.lake), b.c - 1, b.r - 1, false); B.blocks.splice(B.blocks.indexOf(b), 1); dirty = true; } continue; }
      if (b.st !== 'idle') continue;
      b.wob = Math.max(0, b.wob - dt * 3); b.m.rotation.z = Math.sin(b.wob * 25) * 0.05 * b.wob;
      /* Pip can't walk through a block; walking into it for a moment pushes it */
      const dx = pp.x - bx, dz = pp.z - bz, ax = Math.abs(dx), az = Math.abs(dz);
      if (ax < 0.8 && az < 0.8 && Math.abs(pp.y) < 0.3) { if (ax > az) pp.x = bx + Math.sign(dx || 1) * 0.8; else pp.z = bz + Math.sign(dz || 1) * 0.8; }
      const along = ax > az, a = along ? -Math.sign(dx) : 0, d = along ? 0 : -Math.sign(dz), side = along ? az : ax, near = Math.max(ax, az) < 0.86 && side < 0.5;
      const want = (target.x - pp.x) * a + (target.z - pp.z) * d;
      if (near && want > 0.12 && !enSleep && !rising) { b.push += dt; if (b.push > 0.28) { b.push = -0.15; pbGo(b, a, d); } } else b.push = Math.max(0, b.push - dt * 2);
      /* stuck where no push can free it: it sinks into the snow and a new one rises at the start */
      if (b.c !== b.home[0] || b.r !== b.home[1]) { if (!pbCanMove(b)) { b.stuck += dt; if (b.stuck > 2.5) { b.st = 'drop'; b.t = 0; Snd.play('swish', { gain: 0.3, f: 120 }); } } else b.stuck = 0; }
    }
    /* the plates */
    if (B.plates.length) { let n = 0; B.plates.forEach((P) => { const on = B.blocks.some((b) => b.st === 'idle' && b.c === P.c && b.r === P.r); if (on !== P.on) { P.on = on; P.m.material.map = pbPlate(on); if (!B.quiet) Snd.play(on ? 'ding' : 'tick', { gain: 0.35, f: on ? 660 : 300 }); } if (on) n++; });
      if (n !== B.pressed) { B.pressed = n; if (B.onPlates) B.onPlates(n); } }
    if (dirty) pbSave(B);
  }
}
ISLE_STEPS.push(pbStep);
/* open water on a board is no ground to walk on (until a block fills it) */
ISLE_WALL.push((x, z) => {
  let v = -9; for (const B of PB.boards) { if (!HAS[B.area] || x < B.x0 - 1 || z < B.z0 - 1 || x > B.x0 + B.nx + 1 || z > B.z0 + B.nz + 1) continue;
    const c0 = Math.floor(x - B.x0), r0 = Math.floor(z - B.z0);
    for (let r = r0 - 1; r <= r0 + 1; r++) for (let c = c0 - 1; c <= c0 + 1; c++) { const ch = pbCh(B, c, r); if ((ch !== 'w' && ch !== 'W') || B.filled[c + ',' + r]) continue; const [cx, cz] = pbAt(B, c, r); v = Math.max(v, 0.55 - Math.max(Math.abs(x - cx), Math.abs(z - cz))); } }
  return v;
});
/* nothing random grows on a board */
ISLE_KEEPS.push((a, x, z) => PB.boards.some((B) => a.id === B.area && x > B.x0 - 0.8 && z > B.z0 - 0.8 && x < B.x0 + B.nx + 0.8 && z < B.z0 + B.nz + 0.8));
