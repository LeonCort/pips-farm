/* ---------- the Whale Grotto (Sun Lagoon's hidden world, area l8) ----------
   Leon, 2026-11-30, after the first try: "a bit lackluster compared to the cloud experience or the mine. We can still
   require the coral tide, but we should show that to the player when they don't have it, and they can bring it to a point
   that triggers this." So it follows the hidden-world bar (secret.js, sky.js):
   - glimpse: far out at sea south of the cliffs a whale's spout puffs now and then, and Lookout Rock's beams show the Tide Stone.
   - the key from another island: the Tide Stone stands on the cliffs' south shore. It has three little hooks for the sunken
     bells (they hang there, shining, once rung) and one big hook for the tide bell. While anything is missing, walking up to
     it shows the four bells, the missing ones as dark shapes, the big one being the Coral island's tide bell. Building
     the Coral tide bell gives Pip a little tide bell to carry ("found it!"); he brings it to the stone and hangs it there.
   - the moment: the four bells ring, the camera flies out over the sea, a great low tide pulls the water away in rings
     of foam, the whale spouts, and the Grotto rises out of the sea.
   - own ground: a sea cave with a sea gate arch to the west, glowing crystals, glowing jellyfish and a sleeping whale.
   - the toy: five giant singing shells. Glim, a little glowing jellyfish, floats over them and plays the whale's lullaby;
     Pip plays it back by stepping on them. A wrong note makes the whale snort in its sleep and Glim plays it again.
   - the wake: the whale opens its eyes, sings, lifts its tail and slaps the water, and sends up a great spout with a
     rainbow; out of it a golden conch drops onto the beach ("found it!").
   - the ride: a rope ring by the whale's head. Pip sits on its back and it swims out under the sea gate, round the
     cliffs on the open sea and into the lagoon to the Landing's beach. With the conch, a ring there calls it back.
   - lasting change: on nights after the whale has woken, the whole lagoon twinkles with glowing sea sparkles.
   state.isle.sl.wg = { tb: carrying the tide bell, hung, awake, conch }. */
const WG = { g: null, whale: null, organ: [], jelly: null, cut: null, cutV: new T.Vector3(), solid: [], crys: [], jel: [], drops: [], foam: [], seq: 0, tune: [0, 2, 1, 3, 4], demo: null, wrong: 0, wake: 0, f0: 1, v: new T.Vector3() };
const WG_NOTE = ['G4', 'B4', 'D5', 'E5', 'G5'], WG_COL = ['#ffb48f', '#f9d3dd', '#ffe08a', '#bfe6ee', '#d7c4f2'];
const WG_REST = [-2.2, 68.0], WG_SEAT = 0.95; /* where the whale lies in its pool (head to the east, tail out under the sea gate) */
const WG_STONE = { at: [3.4, 60.7], ring: [4.9, 60.25] }; /* the Tide Stone, on the cliffs' south shore (l6) */
const WG_LAND = [0.5, 32.4]; /* the Landing's beach, where the ride ends */
/* the ride: from the ring by the whale's head, onto its back, west under the sea gate, north on the open sea outside the
   cliffs (the row of islets is one long wall), into the lagoon, and up to the Landing's beach */
const WG_PATH = [[-12, 68.5], [-17.5, 66.5], [-21, 61], [-21.5, 54], [-20, 49], [-14, 47.8], [-6, 47.6], [-1, 44.5], [0.5, 39.5], [0.5, 35.6]];
const wgS = () => { const I = slS(); return I.wg || (I.wg = {}); };
const wgL = (x, z) => [AREA_BY.l8.cx + x, AREA_BY.l8.cz + z];
const wgGlowMat = (c, k) => new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0, emissive: new T.Color(c), emissiveIntensity: k == null ? 0.9 : k, transparent: false });
const wgBells = () => ['B1', 'B2', 'B3'].map((id) => !!slBellS().bell[id]);
const wgReady = () => wgBells().every((b) => b) && !!wgS().tb;

/* ---- pictures: the little tide bell, the whale, the conch ---- */
ISLE_ICON.tidebell = (x) => {
  x.beginPath(); x.moveTo(-15, 10); x.quadraticCurveTo(-12, -16, 0, -17); x.quadraticCurveTo(12, -16, 15, 10); x.lineTo(19, 14); x.lineTo(-19, 14); x.closePath(); x.fillStyle = '#ffd24a'; x.fill(); x.stroke();
  x.beginPath(); x.arc(0, 18, 4, 0, 7); x.fillStyle = '#8a5f3c'; x.fill(); x.stroke();
  x.beginPath(); x.moveTo(-6, -17); x.quadraticCurveTo(0, -27, 6, -17); x.lineWidth = 4; x.strokeStyle = '#ff7f9e'; x.stroke(); x.lineWidth = 3; x.strokeStyle = '#3a2414';
  x.beginPath(); x.moveTo(-9, -4); x.quadraticCurveTo(-6, 2, -1, 1); x.lineWidth = 2.5; x.strokeStyle = '#fff3c4'; x.stroke(); x.lineWidth = 3; x.strokeStyle = '#3a2414';
  [[-12, 2], [11, -1], [4, 7]].forEach(([a, b]) => { x.beginPath(); x.arc(a, b, 2.2, 0, 7); x.fillStyle = '#ff7f9e'; x.fill(); });
};
ISLE_ICON.whale = (x) => {
  x.beginPath(); x.moveTo(-20, 2); x.quadraticCurveTo(-20, -14, -2, -14); x.quadraticCurveTo(16, -14, 18, 2); x.quadraticCurveTo(18, 12, 2, 12); x.lineTo(-10, 12); x.quadraticCurveTo(-20, 12, -20, 2); x.closePath(); x.fillStyle = '#5b82b8'; x.fill(); x.stroke();
  x.beginPath(); x.moveTo(-20, 4); x.quadraticCurveTo(-8, 13, 12, 8); x.quadraticCurveTo(4, 14, -8, 12); x.quadraticCurveTo(-18, 11, -20, 4); x.fillStyle = '#f1ead8'; x.fill();
  x.beginPath(); x.moveTo(16, -2); x.lineTo(24, -12); x.lineTo(23, -2); x.lineTo(27, 4); x.lineTo(17, 3); x.closePath(); x.fillStyle = '#5b82b8'; x.fill(); x.stroke();
  x.beginPath(); x.arc(-10, -2, 2.6, 0, 7); x.fillStyle = '#3a2414'; x.fill();
  x.beginPath(); x.moveTo(-4, -14); x.quadraticCurveTo(-7, -24, -12, -22); x.moveTo(-4, -14); x.quadraticCurveTo(-1, -24, 4, -23); x.lineWidth = 2.5; x.strokeStyle = '#7fd8f0'; x.stroke(); x.lineWidth = 3; x.strokeStyle = '#3a2414';
};
ISLE_ICON.conch = (x) => {
  x.beginPath(); x.moveTo(-18, 10); x.quadraticCurveTo(-14, -14, 6, -18); x.quadraticCurveTo(20, -12, 16, 2); x.quadraticCurveTo(10, 14, -6, 16); x.quadraticCurveTo(-16, 16, -18, 10); x.closePath(); x.fillStyle = '#f6c63c'; x.fill(); x.stroke();
  x.beginPath(); x.moveTo(-10, 6); x.quadraticCurveTo(-2, -10, 10, -10); x.moveTo(-4, 10); x.quadraticCurveTo(4, 0, 14, -2); x.lineWidth = 2; x.stroke(); x.lineWidth = 3;
  x.beginPath(); x.ellipse(-12, 12, 7, 4, -0.5, 0, 7); x.fillStyle = '#ffd9b8'; x.fill(); x.stroke();
};
/* the whale: blue back speckled with glowing spots, cream belly with grooves, a pink smile, flippers, a tail that moves */
function wgWhaleModel() {
  const g = new T.Group(), body = new T.Group(), L = []; g.add(body);
  let q = new T.SphereGeometry(1, 30, 18); const P = q.attributes.position;
  for (let i = 0; i < P.count; i++) { let x = P.getX(i), y = P.getY(i), z = P.getZ(i); /* z is along the body; the head (z > 0) stays round, the back tapers into the tail */
    const s = z < 0 ? 1 - 0.62 * Math.pow(-z, 1.6) : 1 - 0.08 * z * z; x *= s; y *= s * (y < 0 ? 0.92 : 1); if (z > 0.55 && y < 0) y *= 0.85; P.setXYZ(i, x * 1.12, y * 0.86, z * 2.75); }
  q.computeVertexNormals();
  L.push(fac(q, (cx, cy, cz, i) => { const belly = cy < -0.2 - Math.max(0, -cz) * 0.05; if (belly) return tone(Math.floor((cx + 2) * 7) % 2 && cz > -1.2 ? '#e3dac6' : '#f3ecdb', i, 0.15);
    return shadeY(hash(i, 7931) > 0.93 ? '#86afe0' : '#5b86bd', cy, -0.4, 0.9, i, 0.25); }, 7930));
  /* flippers */
  [-1, 1].forEach((sd, k) => { const f = ico(0.5, 2, 7932 + k, 0.01); f.scale(1.6, 0.16, 0.7); f.rotateY(sd * 0.55); f.rotateZ(sd * -0.45); f.translate(sd * 1.25, -0.42, 0.9); L.push(fac(f, (cx, cy, cz, i) => tone(cy > -0.45 ? '#4a72a6' : '#dcd2bd', i, 0.2), 7932 + k)); });
  /* a little dorsal bump and the blowhole ridge */
  q = ico(0.3, 1, 7934, 0.01); q.scale(0.6, 0.5, 1.3); q.translate(0, 0.72, -1.2); L.push(fac(q, '#466d9f', 7934));
  q = new T.TorusGeometry(0.1, 0.04, 6, 12); q.rotateX(Math.PI / 2); q.translate(0, 0.86, 1.05); L.push(fac(q, '#3c5f8c', 7935));
  /* barnacles on the head */
  for (let k = 0; k < 7; k++) { const a = -0.9 + hash(k, 7936) * 1.8, zz = 1.4 + hash(k, 7937) * 0.9; q = new T.CylinderGeometry(0.05, 0.07, 0.05, 6); q.translate(Math.sin(a) * 0.62, 0.62 + Math.cos(a) * 0.1, zz); L.push(fac(q, '#efe7d6', 7940 + k)); }
  merged(L, MAT, body);
  /* glowing spots along the back: they shine softly at night */
  const SP = []; for (let k = 0; k < 14; k++) { const zz = -1.8 + k * 0.28, side = k % 2 ? 1 : -1; const s = new T.SphereGeometry(0.06 + hash(k, 7950) * 0.03, 8, 6); s.translate(side * (0.38 + hash(k, 7951) * 0.12) * (1 - Math.max(0, -zz) * 0.18), 0.76 - Math.max(0, -zz) * 0.12, zz); SP.push(fac(s, '#bff4ff', 7952 + k)); }
  const spots = merged(SP, wgGlowMat('#7fe3ff', 0.9), body); spots.castShadow = false;
  /* the tail: a stock and two flukes, on a pivot so it can lift and slap */
  const tail = new T.Group(); tail.position.set(0, 0.05, -2.45); body.add(tail); const TL = [];
  q = new T.CylinderGeometry(0.22, 0.4, 1.1, 10); q.rotateX(Math.PI / 2); q.translate(0, 0, -0.5); TL.push(fac(q, (cx, cy, cz, i) => tone(cy < -0.1 ? '#e8dfcc' : '#4a72a6', i, 0.2), 7960));
  [-1, 1].forEach((sd, k) => { const f = ico(0.5, 2, 7961 + k, 0.01); f.scale(1.45, 0.14, 0.62); f.rotateY(sd * -0.45); f.translate(sd * 0.68, 0, -1.25); TL.push(fac(f, (cx, cy, cz, i) => tone(cy < 0 ? '#5a83b8' : '#4a72a6', i, 0.2), 7961 + k)); });
  merged(TL, MAT, tail);
  /* face: sleeping eyes (soft arcs), open eyes (white, dark, a shine), a pink smile and rosy cheeks */
  const eyeC = new T.Group(), eyeO = new T.Group(); body.add(eyeC); body.add(eyeO);
  [-1, 1].forEach((sd) => {
    const c = new T.Mesh(new T.TorusGeometry(0.13, 0.028, 6, 12, Math.PI), ink); c.position.set(sd * 0.93, 0.05, 1.62); c.rotation.set(0, sd * 1.05, Math.PI); eyeC.add(c);
    const w = new T.Mesh(new T.SphereGeometry(0.15, 12, 10), new T.MeshStandardMaterial({ color: '#ffffff', roughness: 0.4 })); w.position.set(sd * 0.92, 0.07, 1.62); w.scale.set(0.55, 1, 1); eyeO.add(w);
    const p = new T.Mesh(new T.SphereGeometry(0.09, 10, 8), ink); p.position.set(sd * 1.0, 0.07, 1.66); p.scale.set(0.5, 1, 1); eyeO.add(p);
    const h = new T.Mesh(new T.SphereGeometry(0.03, 6, 5), new T.MeshBasicMaterial({ color: '#ffffff' })); h.position.set(sd * 1.04, 0.12, 1.7); eyeO.add(h);
    const ck = new T.Mesh(new T.CircleGeometry(0.16, 14), new T.MeshBasicMaterial({ color: '#ff9fb4', transparent: true, opacity: 0.55, depthWrite: false })); ck.position.set(sd * 0.96, -0.2, 1.9); ck.rotation.y = sd * 0.85; body.add(ck); });
  const smile = new T.Mesh(new T.TorusGeometry(0.55, 0.035, 6, 20, 1.5), new T.MeshBasicMaterial({ color: '#8a3e52' })); smile.rotation.set(Math.PI / 2 + 0.25, 0, Math.PI + 0.8); smile.position.set(0, -0.28, 2.15); body.add(smile);
  eyeO.visible = false; g.userData = { body, tail, eyeC, eyeO, spots }; g.traverse((m) => { if (m.isMesh && m !== spots) m.castShadow = true; }); return g;
}
function wgConchGeo() { const q = new T.ConeGeometry(0.22, 0.62, 14, 6); const P = q.attributes.position; for (let i = 0; i < P.count; i++) { const y = P.getY(i), a = (y + 0.31) * 9; P.setX(i, P.getX(i) + Math.sin(a) * 0.02); P.setZ(i, P.getZ(i) + Math.cos(a) * 0.02); } q.rotateZ(1.2); q.computeVertexNormals(); return q; }

/* ---- the Tide Stone: built as soon as the cliffs (l6) are owned ---- */
function wgStoneMake() {
  const g = WG.stone = new T.Group(), [x, z] = WG_STONE.at; g.position.set(x, 0, z); sc.add(g); const L = []; let q;
  q = ico(0.75, 2, 7970, 0.05); q.scale(0.95, 2.1, 0.62); q.translate(0, 1.3, 0); L.push(fac(q, (cx, cy, cz, i) => shadeY(hash(i, 7971) > 0.82 ? '#8fae9a' : '#a9b6bb', cy, 0, 2.6, i, 0.4), 7970));
  q = ico(0.9, 1, 7972, 0.08); q.scale(1.2, 0.35, 0.9); q.translate(0, 0.12, 0); L.push(fac(q, (cx, cy, cz, i) => tone('#98a3a8', i, 0.4), 7972));
  /* a whale carved on the sea side (south: the side the camera sees) */
  q = ico(0.3, 1, 7973, 0.01); q.scale(1.3, 0.55, 0.25); q.translate(0, 1.35, 0.5); L.push(fac(q, '#6f8fa6', 7973));
  q = new T.ConeGeometry(0.18, 0.3, 4); q.rotateZ(-Math.PI / 2); q.scale(1, 1, 0.3); q.translate(0.48, 1.42, 0.5); L.push(fac(q, '#6f8fa6', 7974));
  merged(L, MAT, g).castShadow = true;
  /* the hooks: three small (the sunken bells) round a big one (the tide bell) at the top */
  WG.hooks = [[-0.55, 1.05], [0.55, 1.05], [0, 0.72], [0, 2.05]].map(([hx, hy], k) => { const big = k === 3, h = new T.Group(); h.position.set(hx, hy, 0.55); g.add(h);
    const hk = new T.Mesh(new T.TorusGeometry(0.06, 0.015, 5, 10), ink); hk.position.y = 0.05; h.add(hk);
    const b = new T.Group(), bq = new T.CylinderGeometry(big ? 0.1 : 0.06, big ? 0.24 : 0.14, big ? 0.32 : 0.2, 12, 1, true); const bm = new T.Mesh(bq, new T.MeshStandardMaterial({ color: '#f6c63c', roughness: 0.3, metalness: 0.5, emissive: new T.Color('#a8741a'), emissiveIntensity: 0.4, side: T.DoubleSide })); bm.position.y = big ? -0.18 : -0.11; b.add(bm);
    const cl = new T.Mesh(new T.SphereGeometry(big ? 0.05 : 0.035, 6, 5), ink); cl.position.y = big ? -0.36 : -0.22; b.add(cl); h.add(b); b.visible = false; return { h, b, t: 0, big }; });
  WG.stoneRing = ringMake({ x: WG_STONE.ring[0], z: WG_STONE.ring[1], icon: 'tidebell', ok: () => !HAS.l8 && wgReady() && !WG.cut, go: () => wgTideStart() });
  WG.solid.push([x, z, 0.9]);
}
/* the four bells as pictures over the stone, the missing ones dark: what this place still waits for */
function wgNeedTex(have) {
  const key = have.join(''); if (WG.needKey === key) return WG.needTex; WG.needKey = key;
  const c = WG.needCv || (WG.needCv = document.createElement('canvas')); c.width = 400; c.height = 128; const x = c.getContext('2d'); x.clearRect(0, 0, 400, 128);
  x.beginPath(); x.roundRect(6, 10, 388, 108, 52); x.fillStyle = '#fff6e4'; x.fill(); x.lineWidth = 5; x.strokeStyle = '#6e4426'; x.stroke();
  ['bell2', 'bell2', 'bell2', 'bell'].forEach((t, k) => { const s = document.createElement('canvas'); s.width = s.height = 96; const y = s.getContext('2d'); isleIcon(y, t, 48, 50, k === 3 ? 1.75 : 1.35);
    if (!have[k]) { y.globalCompositeOperation = 'source-in'; y.fillStyle = '#6c5a4c'; y.fillRect(0, 0, 96, 96); }
    x.drawImage(s, 18 + k * 90 + (k === 3 ? 4 : 0), 16); });
  if (WG.needTex) WG.needTex.needsUpdate = true; else WG.needTex = new T.CanvasTexture(WG.needCv); return WG.needTex;
}
function wgStoneStep(dt) {
  if (!WG.stone) { if (HAS.l6 && !inCave) wgStoneMake(); else return; }
  const I = wgS(), pp = pip.position, b = wgBells(), have = b.concat([!!I.tb]);
  WG.stone.visible = !inCave;
  WG.hooks.forEach((H, k) => { const on = k < 3 ? b[k] : !!(I.hung || HAS.l8); if (on && !H.b.visible) { H.b.visible = true; H.t = 1; } H.t = Math.max(0, H.t - dt * 0.8);
    H.b.rotation.z = reduced ? 0 : Math.sin(time * 2.2 + k) * 0.06 + Math.sin(H.t * 18) * H.t * 0.5; });
  /* the bells still missing, over the stone while Pip is near and the Grotto still sleeps */
  const near = !HAS.l8 && !WG.cut && Math.hypot(pp.x - WG_STONE.at[0], pp.z - WG_STONE.at[1]) < 3.2 && !have.every((h) => h);
  if (!WG.need) { WG.need = new T.Sprite(new T.SpriteMaterial({ map: wgNeedTex(have), transparent: true, depthWrite: false, opacity: 0 })); WG.need.scale.set(2.6, 0.83, 1); WG.need.position.set(WG_STONE.at[0], 3.4, WG_STONE.at[1]); WG.need.renderOrder = 6; sc.add(WG.need); }
  if (near) WG.need.material.map = wgNeedTex(have); const o = WG.need.material.opacity += ((near ? 1 : 0) - WG.need.material.opacity) * Math.min(1, dt * 5); WG.need.visible = o > 0.02 && !inCave;
  if (near && !WG.nearT) { WG.nearT = 1; Snd.play('blip', { gain: 0.25, f: 'C6' }); } if (!near) WG.nearT = 0;
  WG.need.position.y = 3.4 + (reduced ? 0 : Math.sin(time * 2) * 0.05);
}

/* ---- the great low tide: the bells ring, the camera flies out, the sea draws back in rings, the Grotto rises ---- */
function wgTideStart() {
  if (WG.cut || HAS.l8) return; wgS().hung = 1; save(); const pp = pip.position;
  WG.cut = { t: 0, from: new T.Vector3(pp.x, 0, pp.z), rose: 0 }; pip.rotation.y = Math.atan2(WG_STONE.at[0] - pp.x, WG_STONE.at[1] - pp.z);
  Snd.play('pop', { gain: 0.35, f: 700 }); /* the little bell goes onto its hook */
}
function wgCut() { const C = WG.cut; if (C) return WG.cutV; if (WG.rideCam > 0.001) { const e = WG.rideCam * WG.rideCam * (3 - 2 * WG.rideCam); WG.cutV.set(pip.position.x, 0, pip.position.z); WG.cutV.zoom = 1 + 0.6 * e; return WG.cutV; } if (WG.wakeCam > 0.001) { const e = WG.wakeCam * WG.wakeCam * (3 - 2 * WG.wakeCam), p = pip.position, [wx, wz] = WG_REST; WG.cutV.set(p.x + (wx - p.x) * 0.5 * e, 0, p.z + (wz + 1 - p.z) * 0.5 * e); WG.cutV.zoom = 1 + 0.45 * e; return WG.cutV; } return null; }
function wgTideStep(dt) {
  const C = WG.cut; if (!C) return; const pp = pip.position; C.t += dt; target.copy(pp); target.y = 0; work = null; const t = C.t;
  /* the bells: the three little ones one by one, then the big one three times */
  [0.3, 0.75, 1.2].forEach((at, k) => { if (t >= at && t - dt < at) { Snd.play('bell', { gain: 0.4, f: ['E6', 'G6', 'B6'][k] }); WG.hooks[k].t = 1; } });
  [1.8, 2.6, 3.4].forEach((at, k) => { if (t >= at && t - dt < at) { Snd.play('bell', { gain: 0.55, f: 'C5' }); Snd.play('bell', { gain: 0.3, f: 'C4' }); WG.hooks[3].t = 1; if (!k) burst(WG_STONE.at[0], 2.2, WG_STONE.at[1] + 0.5, 10); } });
  /* the camera: from Pip out over the sea to where the whale sleeps, wider */
  const fly = clamp((t - 2.2) / 1.8, 0, 1), e = fly * fly * (3 - 2 * fly), [wx, wz] = WG_REST;
  WG.cutV.set(C.from.x + (wx + 2 - C.from.x) * e, 0, C.from.z + (wz - 1 - C.from.z) * e); WG.cutV.zoom = 1 + 0.5 * e;
  if (t >= 3.6 && t - dt < 3.6) { Snd.play('riser', { gain: 0.4, dur: 2.2 }); Snd.play('whale', { gain: 0.6, f: 110, up: 1.6, dur: 3 }); }
  /* the sea draws back: rings of foam run out from the whale's spot, and a great spout */
  if (t > 3.8 && t < 6.6) { C.ft = (C.ft || 0) - dt; if (C.ft <= 0) { C.ft = 0.55; wgFoamRing(wx, wz, 1.5); } }
  if (t >= 4.4 && t - dt < 4.4) { wgSpout(wx + 0.8, wz, 3.6); Snd.play('whoosh', { gain: 0.5, dur: 1.6, top: 1200 }); }
  if (t >= 5.6 && !C.rose) { C.rose = 1; secretOpen('l8'); }
  if (C.rose && !rising && t > 7) { C.done = (C.done || 0) + dt; if (C.done > 2.4) { const k = clamp(1 - (C.done - 2.4) / 1.2, 0, 1); WG.cutV.set(pp.x + (WG.cutV.x - pp.x) * k, 0, pp.z + (WG.cutV.z - pp.z) * k); WG.cutV.zoom = 1 + (WG.cutV.zoom - 1) * k; if (k <= 0) WG.cut = null; } }
}
/* a ring of foam that runs out over the water and fades */
function wgFoamRing(x, z, r) {
  const q = new T.RingGeometry(0.85, 1, 48); q.rotateX(-Math.PI / 2); const m = new T.Mesh(q, new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.8, depthWrite: false })); m.position.set(x, 0.08, z); m.scale.setScalar(r); m.renderOrder = 3; sc.add(m); WG.foam.push({ m, t: 0, r });
}
/* a spout of water with drops that fall back, sometimes with a little rainbow */
function wgSpout(x, z, h, rainbow) {
  const q = new T.CylinderGeometry(0.12, 0.5, 1, 14, 1, true); q.translate(0, 0.5, 0); const m = new T.Mesh(q, new T.MeshBasicMaterial({ color: '#f4fdff', transparent: true, opacity: 0.85, depthWrite: false, side: T.DoubleSide })); m.position.set(x, 0.2, z); m.renderOrder = 4; sc.add(m);
  const S = { m, t: 0, h, x, z, rb: null }; WG.sp = WG.sp || []; WG.sp.push(S);
  for (let k = 0; k < (reduced ? 6 : 26); k++) { const d = new T.Mesh(WG.dropGeo || (WG.dropGeo = new T.SphereGeometry(0.07, 6, 5)), WG.dropMat || (WG.dropMat = new T.MeshBasicMaterial({ color: '#dff7ff', transparent: true, opacity: 0.9 }))); const a = Math.random() * 6.283, s = 0.6 + Math.random() * 1.4;
    d.position.set(x, 0.3 + h * (0.6 + Math.random() * 0.4), z); d.userData = { vx: Math.cos(a) * s, vz: Math.sin(a) * s, vy: 1 + Math.random() * 2.5, w: 0.25 + Math.random() * 0.5 }; sc.add(d); WG.drops.push(d); }
  if (rainbow) { const rq = new T.TorusGeometry(1.6, 0.16, 6, 40, Math.PI), cols = ['#ff6b6b', '#ffb84a', '#ffe95c', '#7de07a', '#64b8f2', '#a98cf0'], C = [];
    const P = rq.attributes.position; for (let i = 0; i < P.count; i++) { const r = Math.hypot(P.getX(i), P.getY(i)); const c = new T.Color(cols[clamp(Math.floor((r - 1.44) / 0.32 * 6), 0, 5)]); C.push(c.r, c.g, c.b); }
    rq.setAttribute('color', new T.Float32BufferAttribute(C, 3)); const rb = new T.Mesh(rq, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, depthWrite: false, side: T.DoubleSide })); rb.position.set(x, 0.4, z + 0.3); rb.renderOrder = 5; sc.add(rb); S.rb = rb; }
}
function wgFxStep(dt) {
  WG.foam = WG.foam.filter((F) => { F.t += dt; const u = F.t / 2.4; F.m.scale.setScalar(F.r + u * 9); F.m.material.opacity = 0.8 * (1 - u); if (u >= 1) { sc.remove(F.m); return false; } return true; });
  if (WG.sp) WG.sp = WG.sp.filter((S) => { S.t += dt; const u = S.t / 2.4, hh = Math.sin(Math.min(1, u * 1.6) * Math.PI / 2) * (u < 0.6 ? 1 : Math.max(0, 1 - (u - 0.6) / 0.4)); S.m.scale.set(1 + hh * 0.5, Math.max(0.02, hh * S.h), 1 + hh * 0.5); S.m.material.opacity = 0.85 * Math.min(1, hh * 1.5);
    if (S.rb) { S.rb.material.opacity = 0.55 * Math.sin(clamp((u - 0.2) / 0.8, 0, 1) * Math.PI); S.rb.position.y = 0.4 + S.h * 0.25; }
    if (u >= 1) { sc.remove(S.m); if (S.rb) sc.remove(S.rb); return false; } return true; });
  WG.drops = WG.drops.filter((d) => { const v = d.userData; v.vy -= 9 * dt; d.position.x += v.vx * dt; d.position.y += v.vy * dt; d.position.z += v.vz * dt; if (d.position.y < 0) { sc.remove(d); return false; } return true; });
  /* before the Grotto rises, a spout now and then out at sea where it sleeps: something to see from the cliffs */
  if (!HAS.l8 && HAS.l6 && !inCave && !WG.cut) { WG.preT = (WG.preT || 3) - dt; if (WG.preT <= 0) { WG.preT = 6 + Math.random() * 3; wgSpout(WG_REST[0] + 0.8, WG_REST[1], 2.2); if (Math.hypot(pip.position.x - WG_REST[0], pip.position.z - WG_REST[1]) < 16) Snd.play('whoosh', { gain: 0.2, dur: 1.2, top: 900 }); } }
}

/* ---- the Grotto ---- */
SECRET_FILL.l8 = (A, fresh) => {
  if (WG.g) sc.remove(WG.g); const g = WG.g = new T.Group(); g.position.set(A.cx, 0, A.cz); sc.add(g); WG.solid = WG.solid.filter((s) => s.stone); WG.crys = []; WG.jel = []; WG.organ = [];
  const L = [], GL = [], rock = (base, sd, moss) => (cx, cy, cz, i) => (moss && hash(i, sd) > moss ? tone(hash(i, sd + 2) > 0.5 ? '#79b08f' : '#64a07e', i, 0.4) : shadeY(hash(i, sd + 1) > 0.5 ? base : '#a7aeb4', cy, -0.5, 2.2, i, 0.45));
  let q;
  const pile = (x, z, h, r, sd, solid) => { for (let k = 0; k < 3; k++) { const rr = r * (1 - k * 0.22), hh = Math.min(h * (0.55 + k * 0.25), rr * 1.9); q = ico(rr, 2, sd + k, rr * 0.1); q.scale(1, hh / rr * 0.75, 0.9); q.translate(x + (hash(k, sd) - 0.5) * r * 0.8, hh * 0.45, z + (hash(k, sd + 5) - 0.5) * r * 0.8); L.push(fac(q, rock('#97a2ab', sd + k, 0.78), sd + k)); }
    if (solid) WG.solid.push([A.cx + x, A.cz + z, r * 0.95]); };
  /* the sea gate: an arch of rock over the pool's mouth in the west, hung with glowing moss */
  [-1, 1].forEach((sd, k) => pile(-5.3, sd * 2.6, 1.9, 0.95, 8000 + k * 10, true));
  for (let k = 0; k < 10; k++) { const sd = k % 2 ? 1 : -1, yy = 0.5 + hash(k, 8031) * 1.4; q = new T.ConeGeometry(0.05 + hash(k, 8030) * 0.04, 0.35 + hash(k, 8032) * 0.5, 5); q.rotateX(Math.PI); q.translate(-5.3 + (hash(k, 8033) - 0.5) * 0.9, yy, sd * (2.6 - 0.75) + (hash(k, 8034) - 0.5) * 0.3); GL.push(fac(q, '#9ff0c8', 8035 + k)); }
  /* back walls: tall rock along the east, low rocks on the south rim (the camera looks over them) */
  [[5.7, -4.9, 1.9, 0.85], [5.6, -1.3, 1.5, 0.8], [5.5, 2.0, 1.6, 0.85], [5.0, 5.1, 1.1, 0.75]].forEach(([x, z, h, r], k) => pile(x, z, h, r, 8100 + k * 10, true));
  [[-5.4, -5.5, 1.2, 0.7], [-1.0, -5.8, 0.5, 0.4], [2.9, -5.8, 0.6, 0.45]].forEach(([x, z, h, r], k) => pile(x, z, h, r, 8200 + k * 10, true));
  [[-3.6, 5.3, 0.35, 0.4], [2.2, 5.4, 0.4, 0.45]].forEach(([x, z, h, r], k) => pile(x, z, h, r, 8300 + k * 10, true));
  /* crystals: clusters of glowing points on the walls */
  [[5.2, -3.0, 0], [5.0, 0.4, 1], [4.6, 3.3, 2], [-5.2, -4.5, 1], [-4.8, 3.3, 0], [3.6, -5.4, 2]].forEach(([x, z, c], k) => { const C = []; for (let n = 0; n < 5; n++) { const h = 0.35 + hash(n, 8400 + k) * 0.6; q = new T.ConeGeometry(0.09 + hash(n, 8410 + k) * 0.06, h, 5); q.translate(0, h / 2, 0); q.rotateZ((hash(n, 8420 + k) - 0.5) * 1.1); q.rotateX((hash(n, 8430 + k) - 0.5) * 0.8); q.translate(x + (hash(n, 8440 + k) - 0.5) * 0.5, 0, z + (hash(n, 8450 + k) - 0.5) * 0.5); C.push(fac(q, ['#a8f3ff', '#e6c8ff', '#b5ffd9'][c], 8460 + k * 7 + n)); }
    const mat = wgGlowMat(['#45d6ff', '#c28cff', '#5cffb0'][c], 0.8); const m = merged(C, mat, g); m.castShadow = false; WG.crys.push({ mat, k }); });
  /* tide pools on the south beach with glowing anemones, starfish and pebbles */
  for (let k = 0; k < 26; k++) { const x = -5 + hash(k, 8500) * 10, z = 2.8 + hash(k, 8501) * 2.4; if (Math.hypot(x - 4.6, z - 3.4) < 1.2) continue; if (k % 3) { q = ico(0.06 + hash(k, 8502) * 0.08, 1, 8503 + k); q.scale(1.2, 0.6, 1); q.translate(x, 0.03, z); L.push(fac(q, '#c7cdd3', 8503 + k)); }
    else { for (let a = 0; a < 6; a++) { q = new T.CylinderGeometry(0.015, 0.03, 0.22, 4); q.translate(0, 0.11, 0); q.rotateZ(0.5); q.rotateY(a / 6 * 6.283); q.translate(x, 0.03, z); GL.push(fac(q, k % 2 ? '#ffb3e6' : '#9ff0c8', 8530 + k * 6 + a)); } } }
  for (let k = 0; k < 7; k++) { const x = -5 + hash(k, 8600) * 10, z = -5 + hash(k, 8601) * 2.6; const sh = new T.Shape(); for (let a = 0; a < 10; a++) { const r = a % 2 ? 0.06 : 0.15, an = a / 10 * 6.283; if (!a) sh.moveTo(Math.cos(an) * r, Math.sin(an) * r); else sh.lineTo(Math.cos(an) * r, Math.sin(an) * r); }
    q = new T.ShapeGeometry(sh); q.rotateX(-Math.PI / 2); q.rotateY(hash(k, 8602) * 6); q.translate(x, 0.04, z); L.push(fac(q, ['#ff8a6b', '#ffcf5c', '#ff9fc0'][k % 3], 8603 + k)); }
  merged(L, MAT, g).receiveShadow = true; const glow = merged(GL, wgGlowMat('#7fffd0', 0.7), g); glow.castShadow = false; WG.glowMat = glow.material;
  /* the singing shells on the north beach, left to right */
  [[-4.2, -3.7], [-2.1, -4.05], [0, -4.2], [2.1, -4.05], [4.2, -3.7]].forEach(([x, z], k) => { const sg = new T.Group(); sg.position.set(x, 0, z); g.add(sg);
    const sq = new T.SphereGeometry(0.62, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2); sq.scale(1, 0.5, 1); const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, emissive: new T.Color(WG_COL[k]), emissiveIntensity: 0.15 });
    const m = new T.Mesh(fac(sq, (cx, cy, cz, i) => tone(WG_COL[k], Math.floor((Math.atan2(cz, cx) + 3.2) * 2.5), 0.3), 8700 + k), mat); m.castShadow = true; sg.add(m);
    const hq = new T.CylinderGeometry(0.16, 0.2, 0.12, 10); hq.translate(0, 0.02, -0.55); sg.add(new T.Mesh(fac(hq, WG_COL[k], 8710 + k), mat));
    WG.organ.push({ g: sg, m, mat, x: A.cx + x, z: A.cz + z, k, t: 0, on: false }); lookFoot(A.cx + x, A.cz + z, 0.7, 0.7); });
  /* the whale and its little friend */
  WG.whale = wgWhaleModel(); WG.whale.position.set(WG_REST[0], -0.3, WG_REST[1]); WG.whale.rotation.y = Math.PI / 2; sc.add(WG.whale);
  WG.jelly = wgJellyMake(); sc.add(WG.jelly); WG.jelly.position.set(A.cx, 1.6, A.cz - 3);
  for (let k = 0; k < 6; k++) { const j = wgJellyMake(k % 2 ? '#ffb3e6' : '#9ff0ff', 0.6 + hash(k, 8800) * 0.4); j.userData.home = [A.cx - 4 + hash(k, 8801) * 5, 1.0 + hash(k, 8802) * 1.4, A.cz - 1.6 + hash(k, 8803) * 3.2]; j.userData.ph = k * 1.3; sc.add(j); WG.jel.push(j); }
  /* sparkles drifting up in the cave */
  { const n = 70, P = new Float32Array(n * 3); for (let k = 0; k < n; k++) { P[k * 3] = A.cx + (hash(k, 8900) - 0.5) * 11; P[k * 3 + 1] = hash(k, 8901) * 3.5; P[k * 3 + 2] = A.cz + (hash(k, 8902) - 0.5) * 11; }
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(P, 3)); WG.motes = new T.Points(geo, new T.PointsMaterial({ color: '#aef6ff', size: 0.09, transparent: true, opacity: 0.8, depthWrite: false, blending: T.AdditiveBlending })); sc.add(WG.motes); }
  const I = wgS(); if (I.awake) wgAwakeNow();
  WG.rideRing = ringMake({ x: A.cx + 3.1, z: A.cz + 0.4, icon: 'whale', ok: () => !!wgS().awake && !WG.riding && !WG.away, go: () => wgRide(true) });
  if (fresh) { WG.pop = 0.001; g.position.y = -2; }
  WG.tune = [0, 2, 1, 3, 4]; WG.seq = 0; WG.demo = I.awake ? null : { i: -1, t: -1.5 };
};
function wgJellyMake(col, s) {
  col = col || '#8ff3ff'; const g = new T.Group(), q = new T.SphereGeometry(0.22, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2); q.scale(1, 0.8, 1);
  const mat = new T.MeshStandardMaterial({ color: col, roughness: 0.3, emissive: new T.Color(col), emissiveIntensity: 0.9, transparent: true, opacity: 0.85 }); const d = new T.Mesh(q, mat); g.add(d);
  const tm = new T.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.6 }); g.userData.ten = [];
  for (let k = 0; k < 5; k++) { const t = new T.Mesh(new T.CylinderGeometry(0.012, 0.006, 0.42, 4), tm); const a = k / 5 * 6.283; t.position.set(Math.cos(a) * 0.12, -0.2, Math.sin(a) * 0.12); g.add(t); g.userData.ten.push(t); }
  const halo = new T.Sprite(new T.SpriteMaterial({ map: wgHaloTex(), color: col, transparent: true, opacity: 0.55, depthWrite: false, blending: T.AdditiveBlending })); halo.scale.setScalar(1.1); g.add(halo);
  g.userData.mat = mat; g.userData.halo = halo; g.scale.setScalar(s || 1); return g;
}
function wgHaloTex() { if (WG.haloTex) return WG.haloTex; const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 2, 32, 32, 31); gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); return (WG.haloTex = new T.CanvasTexture(c)); }

/* ---- the lullaby: Glim plays it, Pip plays it back ---- */
function wgNote(k, gain) { Snd.play('ding', { gain, f: WG_NOTE[k] }); Snd.play('ding', { gain: gain * 0.4, f: WG_NOTE[k], minor: 1 }, 0.02); const o = WG.organ[k]; if (o) o.t = 1; }
function wgShellHit(o) {
  const I = wgS(); wgNote(o.k, 0.5); if (I.awake || WG.wake || WG.demo && WG.demo.i >= 0) return;
  if (o.k === WG.tune[WG.seq]) { WG.seq++; Snd.play('sparkle', { gain: 0.15 + WG.seq * 0.04 }); if (WG.seq >= WG.tune.length) { WG.seq = 0; wgWakeStart(); } }
  else { WG.seq = o.k === WG.tune[0] ? 1 : 0; if (!WG.seq) { WG.wrong = 0.001; Snd.play('thud', { gain: 0.35, f: 70 }); Snd.play('whoosh', { gain: 0.25, dur: 0.9, top: 500 }, 0.15); WG.demo = { i: -1, t: -1.6 }; } }
}
function wgGlimStep(dt) {
  const J = WG.jelly; if (!J) return; const A = AREA_BY.l8, D = WG.demo, pp = pip.position; let tx, ty, tz;
  if (D) { D.t += dt; if (D.t >= 0) { if (D.i < 0 || D.t > 0.85) { D.i++; D.t = 0; if (D.i >= WG.tune.length) { WG.demo = null; } else { const o = WG.organ[WG.tune[D.i]]; wgNote(o.k, 0.38); } } }
    const o = WG.demo && D.i >= 0 ? WG.organ[WG.tune[D.i]] : null; if (o) { tx = o.x; ty = 0.9 + Math.sin(Math.min(1, D.t / 0.25) * Math.PI) * 0.4; tz = o.z; } else { tx = A.cx; ty = 1.6; tz = A.cz - 3.2; } }
  else if (wgS().awake) { tx = pp.x + Math.sin(time * 0.8) * 1.2; ty = 1.5 + Math.sin(time * 1.3) * 0.2; tz = pp.z - 0.8 + Math.cos(time * 0.8) * 0.6; } /* awake: Glim follows Pip about */
  else { tx = A.cx + Math.sin(time * 0.6) * 1.4; ty = 1.5 + Math.sin(time * 1.1) * 0.15; tz = A.cz - 3.0; }
  /* the demo starts when Pip comes into the Grotto */
  if (!wgS().awake && !WG.demo && !WG.wake && WG.inside && !WG.inside0) WG.demo = { i: -1, t: -0.8 }; WG.inside0 = WG.inside;
  J.position.x += (tx - J.position.x) * Math.min(1, dt * 4); J.position.y += (ty - J.position.y) * Math.min(1, dt * 4); J.position.z += (tz - J.position.z) * Math.min(1, dt * 4);
  wgJellyPulse(J, time * 3); J.userData.mat.emissiveIntensity = 0.9 + (D && D.t < 0.3 ? 0.8 : 0);
}
function wgJellyPulse(J, ph) { const p = reduced ? 0 : Math.sin(ph); J.children[0].scale.set(1 + p * 0.08, 1 - p * 0.12, 1 + p * 0.08); J.userData.ten.forEach((t, k) => { t.rotation.x = reduced ? 0 : Math.sin(ph - 1 + k) * 0.25; }); J.userData.halo.material.opacity = 0.45 + p * 0.1; }

/* ---- the wake ---- */
function wgWakeStart() { WG.wake = 0.001; WG.demo = null; Snd.play('secret', { gain: 0.55 }); }
function wgWakeStep(dt) {
  if (!WG.wake) { WG.wakeCam = Math.max(0, (WG.wakeCam || 0) - dt / 1.2); return; }
  const t0 = WG.wake, t = WG.wake += dt, W = WG.whale, U = W.userData, [wx, wz] = WG_REST, at = (s) => t >= s && t0 < s;
  WG.wakeCam = Math.min(1, (WG.wakeCam || 0) + dt / 1.2);
  if (at(0.6)) { U.eyeC.visible = false; U.eyeO.visible = true; Snd.play('pop', { gain: 0.3, f: 300 }); }
  if (at(1.0)) { Snd.play('whale', { gain: 0.7, f: 196, up: 1.5, dur: 2.4 }); }
  if (at(2.9)) { Snd.play('whale', { gain: 0.6, f: 262, up: 1.25, dur: 1.8 }); }
  if (at(3.4)) { Snd.play('impact', { gain: 0.35 }); wgFoamRing(wx - 2.6, wz, 0.8); wgSplash(wx - 3.0, wz, 18); }
  if (at(4.6)) { wgSpout(wx + 1.3, wz, 4.6, true); Snd.play('whoosh', { gain: 0.55, dur: 1.8, top: 1600 }); Snd.play('fanfare', { gain: 0.35 }, 0.4); WG.organ.forEach((o, k) => { o.t = 1.4; wgNote(k, 0.18); }); }
  if (at(5.4)) { wgS().awake = 1; save(); WG.conch = new T.Mesh(wgConchGeo(), goldMat); WG.conch.position.set(wx + 1.3, 4.5, wz); WG.conch.castShadow = true; sc.add(WG.conch); WG.conchV = 0; Snd.play('sparkle', { gain: 0.5 }); xpGain(30); }
  if (WG.conch && !WG.conch.userData.down) { WG.conchV -= 6 * dt; const A = AREA_BY.l8, gx = A.cx + 1.4, gz = A.cz - 2.9, u = clamp((t - 5.4) / 1.4, 0, 1); WG.conch.position.set(wx + 1.3 + (gx - wx - 1.3) * u, 4.5 - (4.5 - 0.35) * u * u, wz + (gz - wz) * u); WG.conch.rotation.y += dt * 4;
    if (u >= 1) { WG.conch.userData.down = 1; Snd.play('pop', { gain: 0.4, f: 500 }); burst(gx, 0.5, gz, 8); } }
  if (t > 7.5) { WG.wake = 0; wgAwakeNow(); }
}
function wgSplash(x, z, n) { for (let k = 0; k < (reduced ? 5 : n); k++) { const d = new T.Mesh(WG.dropGeo || (WG.dropGeo = new T.SphereGeometry(0.07, 6, 5)), WG.dropMat || (WG.dropMat = new T.MeshBasicMaterial({ color: '#dff7ff', transparent: true, opacity: 0.9 }))); const a = Math.random() * 6.283, s = 0.8 + Math.random() * 1.6; d.position.set(x, 0.2, z); d.userData = { vx: Math.cos(a) * s, vz: Math.sin(a) * s, vy: 2.5 + Math.random() * 2.5 }; sc.add(d); WG.drops.push(d); } }
function wgAwakeNow() { const U = WG.whale && WG.whale.userData; if (U) { U.eyeC.visible = false; U.eyeO.visible = true; }
  if (!state.isle.chests.slWhale && !WG.chest) WG.chest = makeChest(AREA_BY.l8.cx + 4.4, AREA_BY.l8.cz + 3.4, { coin: 60, pearl: 4, shell: 10 }, 'slWhale');
  if (!wgS().conch && !WG.conch) { const A = AREA_BY.l8; WG.conch = new T.Mesh(wgConchGeo(), goldMat); WG.conch.position.set(A.cx + 1.4, 0.35, A.cz - 2.9); WG.conch.userData.down = 1; WG.conch.castShadow = true; sc.add(WG.conch); } }
function wgConchStep(dt) {
  const C = WG.conch; if (!C || !C.userData.down) return; const pp = pip.position; C.position.y = 0.35 + (reduced ? 0 : Math.sin(time * 2) * 0.05); C.rotation.y += dt * 1.2;
  if (!wgS().conch && !GO.hold && !riding2() && Math.hypot(pp.x - C.position.x, pp.z - C.position.z) < 0.8) { wgS().conch = 1; sc.remove(C); WG.conch = null; holdUp(new T.Mesh(wgConchGeo(), goldMat), { len: 3.2, s: 1.3, snd: 'fanfare', gain: 0.7, n: 22 }); save(); }
}

/* ---- the ride on the whale's back ---- */
function wgRide(out) {
  if (riding2() || WG.riding || !WG.whale) return; const pp = pip.position, W = WG.whale, back = (x, z, a) => [x + Math.sin(a) * 1.1, WG_SEAT, z + Math.cos(a) * 1.1];
  let P; if (out) { const [wx, wz] = WG_REST; P = [[pp.x, 0, pp.z], back(wx, wz, Math.PI / 2), [wx - 1.5, WG_SEAT, wz]].concat(WG_PATH.map(([x, z]) => [x, WG_SEAT, z])).concat([[WG_LAND[0], 0, WG_LAND[1]]]); }
  else { const r = WG_PATH.slice().reverse(); W.position.set(r[0][0], -1.6, r[0][1] + 0.2); W.rotation.y = Math.PI; P = [[pp.x, 0, pp.z], [r[0][0], WG_SEAT, r[0][1]]].concat(r.slice(1).map(([x, z]) => [x, WG_SEAT, z])).concat([[WG_REST[0] - 1.5, WG_SEAT, WG_REST[1]], [WG_REST[0] + 1.0, WG_SEAT, WG_REST[1]], [AREA_BY.l8.cx + 3.1, 0, AREA_BY.l8.cz + 0.4]]); }
  WG.riding = { out, n: P.length, t: 0 }; WG.away = 0; Snd.play('whale', { gain: 0.45, f: 233, up: 1.3, dur: 1.4 }); Snd.play('jump', { gain: 0.3 });
  rideGo({ pts: P, speed: 4.2, seat: 0, each: (R) => wgRideEach(R), onEnd: () => { const was = WG.riding; WG.riding = null; Snd.play('pop', { gain: 0.4, f: 520 }); Snd.play('sparkle', { gain: 0.3 });
    if (was.out) { WG.away = 1; WG.dive = 0.001; } else { WG.away = 0; WG.whale.position.set(WG_REST[0], -0.3, WG_REST[1]); WG.whale.rotation.y = Math.PI / 2; } if (typeof dog !== 'undefined' && dog && dog.g) dog.g.position.set(pip.position.x + 0.9, 0, pip.position.z + 0.5); } });
}
function wgRideEach(R) {
  const W = WG.whale, pp = pip.position, k = R.L.findIndex((l) => l >= R.d), seg = k < 0 ? R.L.length - 1 : k; WG.riding.t += 0.016;
  const hop = seg <= 1, last = seg >= R.L.length - 1; if (hop || last) { pip.position.y += Math.sin(clamp((R.d - (hop ? 0 : R.L[R.L.length - 2])) / Math.max(0.01, (hop ? R.L[1] : R.L[R.L.length - 1] - R.L[R.L.length - 2])), 0, 1) * Math.PI) * 0.8; }
  if (!hop && !last) { const a = pip.rotation.y; W.position.x += (pp.x - Math.sin(a) * 1.1 - W.position.x) * 0.35; W.position.z += (pp.z - Math.cos(a) * 1.1 - W.position.z) * 0.35; W.position.y += (-0.3 + Math.sin(time * 2.4) * 0.08 - W.position.y) * 0.2; let d = a - W.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); W.rotation.y += d * 0.12; pp.y = WG_SEAT + Math.sin(time * 2.4) * 0.08; target.copy(pp);
    WG.trailT = (WG.trailT || 0) - 0.016; if (WG.trailT <= 0) { WG.trailT = 0.22; wgFoamRing(W.position.x - Math.sin(W.rotation.y) * 2.6, W.position.z - Math.cos(W.rotation.y) * 2.6, 0.35); } }
  else if (hop && !WG.riding.out) W.position.y += (-0.3 - W.position.y) * 0.08; /* coming to fetch Pip: it rises from below */
}
function wgRideStep(dt) {
  WG.rideCam = clamp((WG.rideCam || 0) + (WG.riding ? dt / 1.0 : -dt / 1.0), 0, 1);
  if (WG.dive && WG.whale) { WG.dive += dt; const W = WG.whale; W.position.y = -0.3 - WG.dive * 1.2; if (WG.dive > 0.2 && WG.dive - dt <= 0.2) { wgSpout(W.position.x, W.position.z, 2.2); Snd.play('whale', { gain: 0.35, f: 262, up: 1.2, dur: 1.2 }); } if (WG.dive > 2.2) { WG.dive = 0; W.position.set(WG_REST[0], -1.8, WG_REST[1]); W.rotation.y = Math.PI / 2; WG.surface = 0.001; } }
  if (WG.surface && WG.whale && !WG.riding) { WG.surface += dt; WG.whale.position.y = Math.min(-0.3, -1.8 + WG.surface * 0.8); if (WG.whale.position.y >= -0.3) WG.surface = 0; }
  /* back from the Landing: with the conch, a ring on its beach calls the whale */
  if (!WG.callRing && wgS().conch && HAS.l0) WG.callRing = ringMake({ x: WG_LAND[0] + 1.8, z: WG_LAND[1] - 0.5, icon: 'whale', ok: () => !!wgS().conch && !WG.riding && !!WG.whale, go: () => { WG.away = 1; WG.dive = 0; WG.surface = 0; wgRide(false); } });
}

/* ---- every frame ---- */
function wgStep(dt) {
  if (SHOW) return; const I = wgS(), pp = pip.position;
  /* the little tide bell: given when the Coral tide bell is built (or at once on a save that already has it) */
  if (!I.tb && mons().bell) { I.tb = 1; save(); if (!WG.f0) foundIt('tidebell'); }
  WG.f0 = 0;
  wgStoneStep(dt); wgTideStep(dt); wgFxStep(dt); wgRideStep(dt);
  if (!WG.g || inCave) { if (WG.g) WG.g.visible = false; return; } const A = AREA_BY.l8, W = WG.whale, U = W.userData; WG.g.visible = true;
  if (WG.pop) { WG.pop = Math.min(1, WG.pop + dt / 1.4); const e = WG.pop * WG.pop * (3 - 2 * WG.pop); WG.g.position.y = -2 * (1 - e); if (WG.pop >= 1) { WG.pop = 0; WG.g.position.y = 0; Snd.play('sparkle', { gain: 0.4 }); } }
  WG.inside = Math.abs(pp.x - A.cx) < 6 && Math.abs(pp.z - A.cz) < 6 && !riding2();
  /* walls and rocks are solid */
  if (!riding2() && !enSleep) WG.solid.forEach(([x, z, r]) => { const dx = pp.x - x, dz = pp.z - z, d = Math.hypot(dx, dz); if (d < r + 0.25 && d > 1e-4) { pp.x += dx / d * (r + 0.25 - d); pp.z += dz / d * (r + 0.25 - d); } });
  /* the whale: asleep it breathes slowly and blows bubbles; a wrong note makes it snort */
  const awake = !!I.awake || WG.wake > 0.6, br = Math.sin(time * (awake ? 1.6 : 0.7));
  if (!WG.riding && !WG.dive && !WG.surface && !WG.away) { W.position.y = -0.3 + (reduced ? 0 : br * (awake ? 0.08 : 0.04)) + (WG.wake > 2 && WG.wake < 4.6 ? Math.sin((WG.wake - 2) / 2.6 * Math.PI) * 0.45 : 0); W.rotation.z = reduced ? 0 : Math.sin(time * 0.45) * 0.03; }
  U.body.scale.set(1, 1 + (reduced ? 0 : br * 0.025), 1);
  U.tail.rotation.x = WG.wake > 2.4 && WG.wake < 3.6 ? -Math.sin((WG.wake - 2.4) / 1.2 * Math.PI) * 0.9 : WG.riding ? Math.sin(time * 4) * 0.25 : (reduced ? 0 : Math.sin(time * (awake ? 1.4 : 0.6)) * (awake ? 0.12 : 0.05));
  if (awake && !WG.wake) { U.eyeO.visible = (time % 3.7) > 0.14; U.eyeC.visible = !U.eyeO.visible; }
  U.spots.material.emissiveIntensity = 0.5 + 0.7 * (typeof nightAmt === 'number' ? nightAmt : 0) + (reduced ? 0 : Math.sin(time * 1.3) * 0.15);
  if (WG.wrong) { WG.wrong += dt; if (WG.wrong < 0.1) { wgSpout(W.position.x + 1.3, W.position.z, 1.3); } if (WG.wrong > 1.2) WG.wrong = 0; }
  if (!awake && !reduced) { WG.zT = (WG.zT || 0) - dt; if (WG.zT <= 0) { WG.zT = 1.4; wgBubble(W.position.x + 1.3, W.position.z); if (WG.inside && br > 0.5) Snd.play('whoosh', { gain: 0.08, dur: 1.6, top: 420 }); } }
  /* the shells sing when stepped on */
  WG.organ.forEach((o) => { const on = Math.hypot(pp.x - o.x, pp.z - o.z) < 0.62 && !riding2(); if (on && !o.on) wgShellHit(o); o.on = on;
    o.t = Math.max(0, o.t - dt * 1.6); o.g.scale.set(1 + o.t * 0.12, 1 - Math.min(1, o.t) * 0.25, 1 + o.t * 0.12); o.mat.emissiveIntensity = 0.12 + Math.min(0.55, o.t * 0.6) + (awake ? 0.12 + (reduced ? 0 : Math.sin(time * 2 + o.k) * 0.06) : 0); /* glows in its own colour, never washed out to white */ });
  /* the cave's lights */
  WG.crys.forEach((c) => { c.mat.emissiveIntensity = 0.6 + (reduced ? 0 : Math.sin(time * 1.1 + c.k * 1.7) * 0.25) + (WG.wake > 4.6 && WG.wake < 6 ? 0.8 : 0); });
  WG.jel.forEach((j) => { const h = j.userData.home, ph = j.userData.ph; j.position.set(h[0] + (reduced ? 0 : Math.sin(time * 0.3 + ph) * 0.8), h[1] + (reduced ? 0 : Math.sin(time * 0.7 + ph) * 0.25), h[2] + (reduced ? 0 : Math.cos(time * 0.25 + ph) * 0.6)); wgJellyPulse(j, time * 2.2 + ph); });
  if (WG.motes) { const P = WG.motes.geometry.attributes.position; if (!reduced) { for (let k = 0; k < P.count; k++) { let y = P.getY(k) + dt * (0.12 + (k % 5) * 0.03); if (y > 3.6) y = 0; P.setY(k, y); } P.needsUpdate = true; } WG.motes.material.opacity = 0.5 + 0.4 * (typeof nightAmt === 'number' ? nightAmt : 0); }
  if (WG.bub) WG.bub = WG.bub.filter((b) => { b.t += dt; b.m.position.y += dt * 0.7; b.m.position.x += Math.sin(b.t * 5) * dt * 0.1; b.m.scale.setScalar(0.6 + b.t * 0.5); b.m.material.opacity = 0.7 * (1 - b.t / 2); if (b.t > 2) { sc.remove(b.m); return false; } return true; });
  wgGlimStep(dt); wgWakeStep(dt); wgConchStep(dt);
}
function wgBubble(x, z) { const m = new T.Mesh(WG.bubGeo || (WG.bubGeo = new T.SphereGeometry(0.09, 8, 6)), new T.MeshBasicMaterial({ color: '#e8fbff', transparent: true, opacity: 0.7, depthWrite: false })); m.position.set(x, 0.75, z); sc.add(m); (WG.bub = WG.bub || []).push({ m, t: 0 }); }

/* ---- the lagoon glows on nights after the whale has woken ---- */
function wgGlowStep(dt) {
  if (!wgS().awake || inCave) { if (WG.sea) WG.sea.visible = false; return; }
  const n = typeof nightAmt === 'number' ? nightAmt : 0; if (!WG.sea) { if (n < 0.05) return; const N = 420, P = new Float32Array(N * 3); let k = 0;
    for (let tries = 0; k < N && tries < 6000; tries++) { const x = SUN_L.x0 + Math.random() * (SUN_L.x1 - SUN_L.x0), z = SUN_L.z0 + Math.random() * (SUN_L.z1 - SUN_L.z0); if (slSdf(x, z) < -0.4 && walkSdf(x, z) > 0.4) { P[k * 3] = x; P[k * 3 + 1] = 0.1; P[k * 3 + 2] = z; k++; } }
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(P.subarray(0, k * 3), 3)); WG.sea = new T.Points(geo, new T.PointsMaterial({ color: '#7ff0ff', size: 0.16, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending })); sc.add(WG.sea); }
  WG.sea.visible = n > 0.02; WG.sea.material.opacity = n * (0.65 + (reduced ? 0 : Math.sin(time * 1.7) * 0.2)); WG.sea.material.size = 0.14 + (reduced ? 0 : Math.sin(time * 0.9) * 0.03);
}
ISLE_STEPS.push((dt) => { wgStep(dt); wgGlowStep(dt); });
const wgTest = () => ({ tb: !!wgS().tb, hung: !!wgS().hung, awake: !!wgS().awake, conch: !!wgS().conch, grotto: !!HAS.l8, cut: !!WG.cut, demo: WG.demo ? WG.demo.i : null, seq: WG.seq, wake: +(WG.wake || 0).toFixed(2), riding: !!WG.riding, away: !!WG.away, need: WG.need ? +WG.need.material.opacity.toFixed(2) : -1 });
