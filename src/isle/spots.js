/* ---------- upgrade spots (Leon, 2026-11-25: "place the things you can buy throughout the settlement") ----------
   Everything in the hammer menu also has its own place in the camp, so a child can see what can be made better and where:
   a rope ring by the tent, one by the campfire, one by the kennel, and one for the gear (torch, coat, boots) once Pip has
   met something that needs it. Over each ring floats a bubble with the picture of the next level; when the counters hold
   enough it bounces and shows a small green hammer badge. Standing in the ring opens that card alone. A spot goes away when there
   is nothing left to buy there. (The smith's anvil and the baker's oven already work this way.) */
const SPT = { list: [], t: 0, tex: {} };
function spotNear(x, z, r) { if (Math.hypot(SPOT_AT.gear[0] - 0.75 - x, SPOT_AT.gear[1] - 0.75 - z) < r * 0.6 + 0.5) return true; return Object.keys(SPOT_AT).some((k) => Math.hypot(SPOT_AT[k][0] - x, SPOT_AT[k][1] - z) < r * 0.6); }
function spotKeys(id) { const pk = plotSpotKeys(id) || mkSpotKeys(id) || homeSpotKeys(id) || townSpotKeys(id) || petHomeSpotKeys(id) || fieldSpotKeys(id); if (pk) return pk; const ck = campSpotKeys(id); if (ck) return ck; /* the camp's own rings on a new island (camp.js) */ if (TOOL_FORGE[id]) return forgeKeys().indexOf(id) >= 0 ? [id] : []; if (HAM_KEY[id]) return mons()[HAM_KEY[id]] && HAM.v[HAM_KEY[id]] && bldLv(id) < BLD[id].max ? [id] : []; return id === 'gear' ? Object.keys(GEAR).filter((k) => !gearHas(k) && !GEAR[k].found && state.isle.seen && state.isle.seen[k]) : (bldLv(id) < BLD[id].max ? [id] : []); }
// One cached texture per picture and readiness state. Only the glass is translucent.
function spotTex(pic, can) {
  const key = pic + (can ? '!' : '');
  if (SPT.tex[key]) return SPT.tex[key];
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d');
  x.lineJoin = x.lineCap = 'round';
  x.beginPath();
  x.moveTo(51, 106);
  x.bezierCurveTo(-7, 91, 3, 5, 64, 5);
  x.bezierCurveTo(125, 5, 135, 91, 77, 106);
  x.bezierCurveTo(71, 108, 68, 122, 64, 122);
  x.bezierCurveTo(60, 122, 57, 108, 51, 106);
  x.closePath();
  const glass = x.createRadialGradient(64, 57, 0, 64, 57, 54);
  glass.addColorStop(0, '#bc764347');
  glass.addColorStop(.64, '#df945453');
  glass.addColorStop(.87, '#ffc98699');
  glass.addColorStop(1, '#ffe1afec');
  x.fillStyle = glass;
  x.shadowColor = '#421c0b9c'; x.shadowBlur = 5; x.shadowOffsetY = 2;
  x.fill(); x.shadowColor = 'transparent';
  x.strokeStyle = '#fff2d6'; x.lineWidth = 2.5; x.stroke();
  const glint = x.createRadialGradient(38, 19, 0, 38, 19, 31);
  glint.addColorStop(0, '#fff5cacc'); glint.addColorStop(1, '#fff0bd00');
  x.save(); x.clip(); x.fillStyle = glint; x.fillRect(0, 0, 80, 60); x.restore();
  x.fillStyle = '#fffbe6e8';
  x.beginPath(); x.ellipse(39, 19, 9, 3.3, -.55, 0, 7); x.fill();
  x.beginPath(); x.arc(25, 30, 2.2, 0, 7); x.fill();
  if (pic === 'fire') spotFireIcon(x);
  else isleIcon(x, pic, 64, 57, 1.38);
  if (can) {
    // Preserve the hammer silhouette as a non-colour cue.
    x.beginPath(); x.arc(102, 93, 16, 0, 7);
    x.fillStyle = '#acd379'; x.fill(); x.strokeStyle = '#fff7de'; x.lineWidth = 2.5; x.stroke();
    isleIcon(x, 'hammer', 102, 93, .49);
  }
  return (SPT.tex[key] = new T.CanvasTexture(c));
}

function spotFireIcon(x) {
  x.save();
  x.strokeStyle = '#603318'; x.lineWidth = 3;
  for (const turn of [-.36, .36]) {
    x.save(); x.translate(64, 78); x.rotate(turn);
    x.beginPath(); x.roundRect(-29, -5, 58, 10, 5);
    x.fillStyle = '#9b5731'; x.fill(); x.stroke();
    for (const end of [-24, 24]) {
      x.beginPath(); x.arc(end, 0, 5, 0, 7);
      x.fillStyle = '#ffd394'; x.fill(); x.stroke();
    }
    x.restore();
  }
  const fire = x.createLinearGradient(64, 22, 64, 75);
  fire.addColorStop(0, '#ffbe49'); fire.addColorStop(1, '#f48020');
  x.fillStyle = fire; x.beginPath(); x.moveTo(60, 22);
  x.bezierCurveTo(71, 27, 73, 36, 74, 42);
  x.lineTo(78, 36); x.bezierCurveTo(98, 75, 63, 84, 49, 68);
  x.quadraticCurveTo(39, 57, 51, 38); x.lineTo(54, 44);
  x.quadraticCurveTo(63, 32, 60, 22); x.closePath(); x.fill(); x.stroke();
  x.fillStyle = '#ffe374'; x.beginPath(); x.moveTo(64, 47);
  x.quadraticCurveTo(68, 52, 69, 58); x.lineTo(72, 54);
  x.bezierCurveTo(81, 80, 48, 77, 57, 56);
  x.lineTo(59, 59); x.closePath(); x.fill(); x.restore();
}
/* the gear bench: a little workbench with a peg board, so the place is there to be seen before there is anything to make */
function spotBench(x, z) {
  const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = 0.5; sc.add(g); SPT.bench = g; const L = []; let q;
  q = new T.BoxGeometry(1.1, 0.08, 0.5); q.translate(0, 0.52, 0); L.push(fac(q, (cx, cy, cz, i) => tone('#c0935f', i, 0.3), 3300));
  [[-0.48, -0.19], [0.48, -0.19], [-0.48, 0.19], [0.48, 0.19]].forEach(([px, pz], k) => { q = new T.BoxGeometry(0.08, 0.5, 0.08); q.translate(px, 0.25, pz); L.push(fac(q, () => new T.Color('#8a5f3c'), 3301 + k)); });
  [-0.5, 0.5].forEach((px, k) => { q = new T.BoxGeometry(0.08, 1.35, 0.08); q.translate(px, 0.68, -0.26); L.push(fac(q, () => new T.Color('#7a5230'), 3306 + k)); });
  q = new T.BoxGeometry(1.12, 0.6, 0.05); q.translate(0, 1.02, -0.26); L.push(fac(q, (cx, cy, cz, i) => tone('#d9b98a', i, 0.25), 3309));
  q = new T.BoxGeometry(1.3, 0.07, 0.3); q.rotateX(0.5); q.translate(0, 1.4, -0.18); L.push(fac(q, (cx, cy, cz, i) => tone('#b5562f', i, 0.3), 3310)); /* a little roof */
  [-0.34, 0, 0.34].forEach((px, k) => { q = new T.CylinderGeometry(0.025, 0.025, 0.12, 5); q.rotateX(Math.PI / 2); q.translate(px, 1.16, -0.2); L.push(fac(q, () => new T.Color('#4a4f57'), 3311 + k)); });
  q = new T.BoxGeometry(0.26, 0.34, 0.06); q.translate(-0.34, 0.96, -0.2); L.push(fac(q, () => new T.Color('#f5c22e'), 3315)); /* a yellow coat on its peg */
  q = new T.TorusGeometry(0.1, 0.03, 5, 10); q.translate(0.34, 1.03, -0.2); L.push(fac(q, () => new T.Color('#e0bf86'), 3316)); /* a coil of rope */
  q = new T.BoxGeometry(0.22, 0.14, 0.22); q.translate(0.25, 0.63, 0.02); L.push(fac(q, () => new T.Color('#8a5f3c'), 3317));
  q = new T.CylinderGeometry(0.03, 0.03, 0.34, 6); q.rotateZ(1.2); q.translate(-0.2, 0.6, 0.06); L.push(fac(q, () => new T.Color('#a8774f'), 3318)); /* a hammer handle */
  merged(L.map((p) => (p.index ? p.toNonIndexed() : p)), islandScatterFinish('boards'), g); lookFoot(x, z, 0.9, 0.6);
}
function spotInit() {
  if (SPT.list.length || SHOW) return;
  Object.keys(SPOT_AT).forEach((id) => { const [x, z] = SPOT_AT[id], ring = ropeRing(0.42, 0.56); ring.rotation.x = -Math.PI / 2; ring.position.set(x, 0.035, z); sc.add(ring);
    const sp = isleSprite(null, 0.9); sp.position.set(x, 1.5, z); sc.add(sp); lookFoot(x, z, 0.7, 0.7);
    SPT.list.push({ id, x, z, ring, sp, keys: [], k: null, can: false, in: false, still: 0 }); });
  spotBench(SPOT_AT.gear[0] - 0.75, SPOT_AT.gear[1] - 0.75);
  spotSync();
}
function spotSync() {
  SPT.list.forEach((S) => { const at = SPOT_AT[S.id]; if (at && (at[0] !== S.x || at[1] !== S.z)) { S.x = at[0]; S.z = at[1]; S.ring.position.set(S.x, 0.035, S.z); S.sp.position.x = S.x; S.sp.position.z = S.z; } /* a house moved to a plot (lots.js) */
    S.keys = spotKeys(S.id); const on = S.keys.length > 0; S.ring.visible = S.sp.visible = on; if (!on) return;
    S.k = S.keys.find(bldCan) || S.keys[0]; S.can = bldCan(S.k); const tex = spotTex(BLD[S.k].pic[bldLv(S.k) + 1], S.can); if (S.sp.material.map !== tex) { S.sp.material.map = tex; S.sp.material.needsUpdate = true; } });
}
function spotStep(dt) {
  if (!SPT.list.length) return; SPT.t -= dt; if (SPT.t <= 0) { SPT.t = 0.5; spotSync(); }
  const pp = pip.position, still = Math.hypot(target.x - pp.x, target.z - pp.z) < 0.2;
  SPT.list.forEach((S, i) => { if (!S.sp.visible) { S.in = false; return; }
    // Keep the original close-range size, eligibility cue and interaction radius.
    const distance = Math.hypot(pp.x - S.x, pp.z - S.z);
    const focus = 1 - smoothstep(1.25, 5.5, distance);
    S.sp.material.opacity = .78 + .22 * focus;
    const hop = S.can && !reduced ? Math.abs(Math.sin(time * 3.2 + i)) * 0.16 : (reduced ? 0 : Math.sin(time * 2 + i) * 0.04); S.sp.position.y = 1.5 + hop * (.35 + .65 * focus); S.sp.scale.setScalar((S.can ? 1.0 : .82) * (.82 + .18 * focus));
    const inR = distance < 0.5; if (!inR) { S.in = false; S.still = 0; return; }
    S.still = still ? S.still + dt : 0; if (S.in || S.still < 0.25 || enSleep || rising || !BM.menu || !BM.menu.hidden) return;
    const xu = document.querySelector('.xpUp'); if (xu && !xu.hidden) return; /* a new star's card first */
    bldOpen(S.keys.slice(), [S.x, S.z]); S.in = true; });
}
