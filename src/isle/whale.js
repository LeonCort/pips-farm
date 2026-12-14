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
const WG_REST = [-1.6, 70.2], WG_ROT = Math.PI * 0.38, WG_S = 1.3, WG_Y = -0.42, WG_SEAT = 0.82; /* where the whale lies in its pool: head to the east-south-east, so the camera (south, looking north) sees its face and flank; tail toward the waterfall */
const wgAt = (d, side) => [WG_REST[0] + Math.sin(WG_ROT) * d * WG_S + Math.cos(WG_ROT) * (side || 0) * WG_S, WG_REST[1] + Math.cos(WG_ROT) * d * WG_S - Math.sin(WG_ROT) * (side || 0) * WG_S]; /* a spot along the resting whale: d toward the head */
const WG_FWD = 1.4; /* Pip sits this far ahead of the whale's middle, in front of the garden on its back */
const wgBlow = () => { const W = WG.whale, a = W ? W.rotation.y : WG_ROT, x = W ? W.position.x : WG_REST[0], z = W ? W.position.z : WG_REST[1]; return [x + Math.sin(a) * WG_S, z + Math.cos(a) * WG_S]; }; /* the blowhole, wherever the whale is */
const WG_STONE = { at: [4.9, 57.0], ring: [4.3, 58.6] }; /* the Tide Stone, east of the sea cliff (l6): far enough north that the Grotto's back wall never hides it */
const WG_CONCH = [0.9, -2.9]; /* where the conch lands, on the shelf inside the doorway */
const WG_LAND = [0.5, 32.4]; /* the Landing's beach, where the ride ends */
/* the ride: from the ring by the whale's head, onto its back, west under the sea gate, north on the open sea outside the
   cliffs (the row of islets is one long wall), into the lagoon, and up to the Landing's beach */
const WG_PATH = [[0.7, 73.3], [-1.2, 76.2], [-7, 77], [-14, 75.2], [-19, 70.5], [-21.5, 63], [-21.5, 54], [-20, 49], [-14, 47.8], [-6, 47.6], [-1, 44.5], [0.5, 39.5], [0.5, 35.6]];
const wgS = () => { const I = slS(); return I.wg || (I.wg = {}); };
const wgL = (x, z) => [AREA_BY.l8.cx + x, AREA_BY.l8.cz + z];
const wgGlowMat = (c, k) => islandSpecial(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0, emissive: new T.Color(c), emissiveIntensity: k == null ? 0.9 : k, transparent: false }),'gemstone');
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
/* the whale: a humpback, round-headed and friendly. Pale blue back, cream belly with long throat pleats, a jaw line that
   ends in a smile, big sleepy eyes, long knobbly flippers, wide flukes. It has slept so long that a little garden grows
   on its back (moss, corals, barnacles, a starfish) and a small red crab lives there. Its body glows faintly, so it never
   sinks into a dark shape at night or in shade (Leon, 2026-11-30: "increase the fidelity of both the whale and the
   environment"). Built at size 1 with the head toward +z; the group is scaled by WG_S. */
function wgBodyMat() { if (WG.bodyMat) return WG.bodyMat; const m = MAT.clone(); m.roughness = 0.55; islandSpecial(m,'skin'); m.emissive = new T.Color('#24406a'); m.emissiveIntensity = 0.45; m.onBeforeCompile = function (sh, r) { if (typeof MAT.onBeforeCompile === 'function') MAT.onBeforeCompile.call(MAT, sh, r); }; return (WG.bodyMat = grotSkin(m)); /* wet skin (grotto.js) */ }
function wgWhaleModel() {
  const g = new T.Group(), body = new T.Group(), L = [], BM = wgBodyMat(); g.add(body); let q;
  q = new T.SphereGeometry(1, 40, 24); const P = q.attributes.position;
  for (let i = 0; i < P.count; i++) { let x = P.getX(i), y = P.getY(i), z = P.getZ(i); /* z runs along the body: a big round head, a back that tapers into the tail */
    const s = z < 0 ? 1 - 0.66 * Math.pow(-z, 1.5) : 1 - 0.1 * z * z * z; x *= s; y *= s; if (y < 0) y *= z > 0.2 ? 0.8 : 0.9; if (z > 0.3 && y > 0) y *= 1 + 0.08 * Math.sin((z - 0.3) / 0.7 * Math.PI); P.setXYZ(i, x * 1.14, y * 0.9, z * 2.75); }
  q.computeVertexNormals();
  L.push(fac(q, (cx, cy, cz, i) => { const belly = cy < -0.16 - Math.max(0, -cz) * 0.07 + Math.sin(cz * 2.2) * 0.03;
    if (belly) { const pleat = cz > -0.9 && Math.floor((cx + 3) * 8) % 2; return tone(pleat ? '#d9cfba' : '#f6efde', i, 0.12); }
    const c = shadeY(hash(i, 7931) > 0.9 ? '#9cc3ee' : '#6f9fd6', cy, -0.5, 0.9, i, 0.22); if (cy < 0.05 && hash(i, 7933) > 0.8) c.lerp(new T.Color('#f6efde'), 0.55); /* pale flecks low on the flanks */ return c; }, 7930));
  /* knobs on the head (a humpback's bumps), the blowholes, a small fin */
  for (let k = 0; k < 12; k++) { const a = -1.0 + (k % 6) / 5 * 2.0, zz = 1.55 + Math.floor(k / 6) * 0.55 + hash(k, 7936) * 0.2; q = ico(0.075, 1, 7940 + k, 0.005); q.scale(1, 0.6, 1); q.translate(Math.sin(a) * 0.86 * (1 - (zz - 1.5) * 0.25), 0.36 + Math.cos(a) * 0.42, zz); L.push(fac(q, '#8fb8e6', 7940 + k)); }
  [-1, 1].forEach((sd, k) => { q = new T.TorusGeometry(0.07, 0.03, 6, 12); q.rotateX(Math.PI / 2); q.scale(0.7, 1, 1.4); q.translate(sd * 0.09, 0.9, 1.0); L.push(fac(q, '#456f9f', 7955 + k)); });
  q = ico(0.3, 1, 7934, 0.01); q.scale(0.45, 0.75, 1.3); q.translate(0, 0.68, -1.25); L.push(fac(q, (cx, cy, cz, i) => tone('#5f8fc6', i, 0.2), 7934));
  /* the jaw line, ending in a smile under the eye */
  [-1, 1].forEach((sd, k) => { const C = new T.CatmullRomCurve3([[0, -0.2, 2.72], [0.5, -0.27, 2.45], [0.88, -0.25, 1.9], [1.04, -0.14, 1.35], [1.02, 0.0, 1.12]].map(([x, y, z]) => new T.Vector3(sd * x, y, z))); q = new T.TubeGeometry(C, 18, 0.028, 5); L.push(fac(q, '#2f4668', 7957 + k)); });
  merged(L, BM, body);
  /* the garden on its back */
  const GD = [], GS2 = []; [[0.25, 0.86, 0.2, 0.42, 0], [-0.3, 0.82, -0.5, 0.36, 4], [0.1, 0.7, -1.1, 0.3, 2]].forEach(([x, y, z, s, c], k) => sgBranch(GD, x, y, z, s, SG_CORAL[c], 7965 + k * 10));
  [[-0.2, 0.88, 0.55, 0.3], [0.35, 0.8, -0.3, 0.26], [-0.1, 0.78, -0.85, 0.24], [0.3, 0.9, 0.75, 0.2]].forEach(([x, y, z, r], k) => { q = ico(r, 1, 7990 + k, r * 0.15); q.scale(1.3, 0.3, 1.1); q.translate(x, y, z); GD.push(fac(q, (cx, cy, cz, i) => tone(i % 3 ? '#6fb47c' : '#8fcf7f', i, 0.5), 7990 + k)); });
  for (let k = 0; k < 5; k++) { const a = -0.8 + hash(k, 7996) * 1.6, zz = 1.2 + hash(k, 7997) * 1.0; q = new T.CylinderGeometry(0.04, 0.065, 0.06, 6); q.translate(Math.sin(a) * 0.7, 0.5 + Math.cos(a) * 0.36, zz); GD.push(fac(q, '#f3ecdb', 8000 + k)); }
  { for (let j = 0; j < 5; j++) { q = new T.ConeGeometry(0.05, 0.2, 4); q.rotateX(Math.PI / 2); q.translate(0, 0, 0.1); q.rotateY(j / 5 * 6.283); q.scale(1, 0.4, 1); q.translate(-0.42, 0.8, 0.05); GD.push(fac(q, '#ff8a6b', 8010 + j)); } }
  merged(GD, islandScatterFinish('gold'), body).castShadow = true;
  /* glowing spots along the back: they shine at night */
  const SP = []; for (let k = 0; k < 12; k++) { const zz = -2.0 + k * 0.3, side = k % 2 ? 1 : -1; const s = new T.SphereGeometry(0.04 + hash(k, 7950) * 0.02, 8, 6); s.translate(side * 0.62 * (1 - Math.max(0, -zz) * 0.2), 0.68 - Math.max(0, -zz) * 0.13, zz); SP.push(fac(s, '#cff8ff', 7952 + k)); }
  const spots = merged(SP, wgGlowMat('#7fe3ff', 0.9), body); spots.castShadow = false;
  /* flippers: long, pale underneath, knobbly at the front edge; each on its own pivot so it can wave */
  const fins = [-1, 1].map((sd, k) => { const p = new T.Group(); p.position.set(sd * 0.95, -0.38, 1.0); body.add(p); const F = []; q = ico(0.5, 2, 7932 + k, 0.006); q.scale(2.3, 0.13, 0.66); q.translate(1.05, 0, -0.1);
    F.push(fac(q, (cx, cy, cz, i) => tone(cy > 0.0 ? (cx > 1.6 ? '#dfe9f4' : '#6392c9') : '#f3ecdb', i, 0.2), 7932 + k)); for (let n = 0; n < 5; n++) { q = ico(0.07, 1, 8020 + n + k * 9, 0.004); q.scale(1, 0.6, 1); q.translate(0.5 + n * 0.36, 0.02, 0.22 - n * 0.02); F.push(fac(q, '#8fb8e6', 8020 + n)); }
    const m = merged(F, BM, p); m.castShadow = true; p.scale.x = sd; p.rotation.set(0, sd * 0.5, sd * -0.35); p.userData = { sd }; return p; });
  /* the tail: a stock and two wide flukes, pale underneath, on a pivot so it can lift and slap */
  const tail = new T.Group(); tail.position.set(0, 0.02, -2.4); body.add(tail); const TL = [];
  q = new T.CylinderGeometry(0.2, 0.42, 1.25, 12); q.rotateX(Math.PI / 2); q.translate(0, 0, -0.55); TL.push(fac(q, (cx, cy, cz, i) => tone(cy < -0.1 ? '#f3ecdb' : '#6392c9', i, 0.2), 7960));
  { const f = ico(0.5, 2, 7961, 0.006), FP = f.attributes.position; for (let i = 0; i < FP.count; i++) { const x = FP.getX(i); FP.setZ(i, FP.getZ(i) * (0.55 + Math.abs(x) * 1.1) - x * x * 1.7 + (Math.abs(x) < 0.08 ? 0.12 : 0)); } f.scale(3.5, 0.12, 0.8); f.translate(0, 0, -1.25); TL.push(fac(f, (cx, cy, cz, i) => tone(cy < 0 ? '#f3ecdb' : '#5f8fc6', i, 0.2), 7961)); }
  merged(TL, BM, tail).castShadow = true;
  /* the face: sleeping eyes (soft arcs with lashes), open eyes (white, dark, a shine), rosy cheeks */
  const eyeC = new T.Group(), eyeO = new T.Group(); body.add(eyeC); body.add(eyeO);
  [-1, 1].forEach((sd) => { const ex = sd * 1.0, ey = 0.14, ez = 1.5, ry = sd * 1.2;
    const c = new T.Mesh(new T.TorusGeometry(0.17, 0.035, 6, 14, Math.PI), ink); c.position.set(ex, ey - 0.02, ez); c.rotation.set(0, ry, Math.PI); eyeC.add(c);
    [-0.6, 0, 0.6].forEach((a) => { const l = new T.Mesh(new T.CylinderGeometry(0.014, 0.014, 0.1, 4), ink); l.position.set(ex + sd * 0.02, ey - 0.2 - Math.cos(a) * 0.03, ez + Math.sin(a) * 0.17 * 0.9); l.rotation.x = a * 0.6; eyeC.add(l); });
    const w = new T.Mesh(new T.SphereGeometry(0.21, 14, 12), islandSpecial(new T.MeshStandardMaterial({ color: '#ffffff', roughness: 0.35, emissive: new T.Color('#8a8a8a'), emissiveIntensity: 0.5 }),'glaze')); w.position.set(ex - sd * 0.05, ey, ez); w.scale.set(0.5, 1, 1); eyeO.add(w);
    const p = new T.Mesh(new T.SphereGeometry(0.14, 12, 10), ink); p.position.set(ex + sd * 0.03, ey, ez + 0.03); p.scale.set(0.45, 1, 1); eyeO.add(p);
    const h = new T.Mesh(new T.SphereGeometry(0.045, 6, 5), new T.MeshBasicMaterial({ color: '#ffffff' })); h.position.set(ex + sd * 0.09, ey + 0.07, ez + 0.08); eyeO.add(h);
    const ck = new T.Mesh(new T.CircleGeometry(0.2, 16), new T.MeshBasicMaterial({ color: '#ff9fb4', transparent: true, opacity: 0.6, depthWrite: false })); ck.position.set(sd * 1.08, -0.16, 1.18); ck.rotation.y = sd * 1.35; body.add(ck); });
  /* the crab that lives on its back */
  const crab = new T.Group(), CR = []; q = ico(0.11, 1, 8040, 0.004); q.scale(1.3, 0.55, 1); CR.push(fac(q, '#e8503e', 8040));
  [-1, 1].forEach((sd, k) => { q = ico(0.055, 1, 8041 + k, 0.003); q.translate(sd * 0.17, 0.02, 0.1); CR.push(fac(q, '#f26a52', 8041 + k)); for (let n = 0; n < 3; n++) { q = new T.CylinderGeometry(0.012, 0.012, 0.13, 4); q.rotateZ(sd * 1.0); q.translate(sd * 0.16, -0.03, -0.06 + n * 0.05); CR.push(fac(q, '#c7402f', 8043 + n)); }
    q = new T.SphereGeometry(0.022, 6, 5); q.translate(sd * 0.045, 0.09, 0.08); CR.push(fac(q, '#2a1a14', 8047 + k)); });
  merged(CR, islandScatterFinish('shell'), crab).castShadow = true; crab.position.set(0, 0.93, -0.1); body.add(crab);
  eyeO.visible = false; g.userData = { body, tail, eyeC, eyeO, spots, fins, crab }; g.scale.setScalar(WG_S); return g;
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
  merged(L, islandScatterFinish('boards'), g).castShadow = true;
  /* the hooks: three small (the sunken bells) round a big one (the tide bell) at the top */
  WG.hooks = [[-0.55, 1.05], [0.55, 1.05], [0, 0.72], [0, 2.05]].map(([hx, hy], k) => { const big = k === 3, h = new T.Group(); h.position.set(hx, hy, 0.55); g.add(h);
    const hk = new T.Mesh(new T.TorusGeometry(0.06, 0.015, 5, 10), ink); hk.position.y = 0.05; h.add(hk);
    const b = new T.Group(), bq = new T.CylinderGeometry(big ? 0.1 : 0.06, big ? 0.24 : 0.14, big ? 0.32 : 0.2, 12, 1, true); const bm = new T.Mesh(bq, islandSpecial(new T.MeshStandardMaterial({ color: '#f6c63c', roughness: 0.3, metalness: 0.5, emissive: new T.Color('#a8741a'), emissiveIntensity: 0.4, side: T.DoubleSide }),'gold')); bm.position.y = big ? -0.18 : -0.11; b.add(bm);
    const cl = new T.Mesh(new T.SphereGeometry(big ? 0.05 : 0.035, 6, 5), ink); cl.position.y = big ? -0.36 : -0.22; b.add(cl); h.add(b); b.visible = false; return { h, b, t: 0, big }; });
  WG.stoneRing = ringMake({ x: WG_STONE.ring[0], z: WG_STONE.ring[1], icon: 'tidebell', ok: () => !HAS.l8 && wgReady() && !WG.cut, go: () => wgTideStart() });
  WG.solid.push([x, z, 0.9, 1]);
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
  if (!WG.g && !inCave && !riding2()) { const dx = pp.x - WG_STONE.at[0], dz = pp.z - WG_STONE.at[1], d = Math.hypot(dx, dz); if (d < 1.15 && d > 1e-4) { pp.x += dx / d * (1.15 - d); pp.z += dz / d * (1.15 - d); } } /* solid before the Grotto too (after it rises the Grotto's own list holds it) */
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
  if (t >= 4.4 && t - dt < 4.4) { const bl = wgAt(1); wgSpout(bl[0], bl[1], 3.6); Snd.play('whoosh', { gain: 0.5, dur: 1.6, top: 1200 }); }
  if (t >= 5.6 && !C.rose) { C.rose = 1; secretOpen('l8'); }
  if (C.rose && !rising && t > 7) { C.done = (C.done || 0) + dt; if (C.done > 2.4) { const k = clamp(1 - (C.done - 2.4) / 1.2, 0, 1); WG.cutV.set(pp.x + (WG.cutV.x - pp.x) * k, 0, pp.z + (WG.cutV.z - pp.z) * k); WG.cutV.zoom = 1 + (WG.cutV.zoom - 1) * k; if (k <= 0) WG.cut = null; } }
}
/* a ring of foam that runs out over the water and fades */
function wgFoamRing(x, z, r, grow) {
  const q = new T.RingGeometry(0.85, 1, 48); q.rotateX(-Math.PI / 2); const m = new T.Mesh(q, new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.8, depthWrite: false })); m.position.set(x, 0.08, z); m.scale.setScalar(r); m.renderOrder = 3; sc.add(m); WG.foam.push({ m, t: 0, r, g: grow == null ? 9 : grow });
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
  WG.foam = WG.foam.filter((F) => { F.t += dt; const u = F.t / 2.4; F.m.scale.setScalar(F.r + u * F.g); F.m.material.opacity = 0.8 * (1 - u); if (u >= 1) { sc.remove(F.m); return false; } return true; });
  if (WG.sp) WG.sp = WG.sp.filter((S) => { S.t += dt; const u = S.t / 2.4, hh = Math.sin(Math.min(1, u * 1.6) * Math.PI / 2) * (u < 0.6 ? 1 : Math.max(0, 1 - (u - 0.6) / 0.4)); S.m.scale.set(1 + hh * 0.5, Math.max(0.02, hh * S.h), 1 + hh * 0.5); S.m.material.opacity = 0.85 * Math.min(1, hh * 1.5);
    if (S.rb) { S.rb.material.opacity = 0.55 * Math.sin(clamp((u - 0.2) / 0.8, 0, 1) * Math.PI); S.rb.position.y = 0.4 + S.h * 0.25; }
    if (u >= 1) { sc.remove(S.m); if (S.rb) sc.remove(S.rb); return false; } return true; });
  WG.drops = WG.drops.filter((d) => { const v = d.userData; v.vy -= 9 * dt; d.position.x += v.vx * dt; d.position.y += v.vy * dt; d.position.z += v.vz * dt; if (d.position.y < 0) { sc.remove(d); return false; } return true; });
  /* before the Grotto rises, a spout now and then out at sea where it sleeps: something to see from the cliffs */
  if (!HAS.l8 && HAS.l6 && !inCave && !WG.cut) { WG.preT = (WG.preT || 3) - dt; if (WG.preT <= 0) { WG.preT = 6 + Math.random() * 3; const bl = wgAt(1); wgSpout(bl[0], bl[1], 2.2); if (Math.hypot(pip.position.x - WG_REST[0], pip.position.z - WG_REST[1]) < 16) Snd.play('whoosh', { gain: 0.2, dur: 1.2, top: 900 }); } }
}

/* ---- the Grotto ----
   Second pass (Leon, 2026-11-30: side by side with the Sea Garden it had "less": plain sand, a few boulders). Now it is a
   place of its own: a dark wet cave floor with light patterns running over it, a tall rim of rock behind and to the east
   with a doorway from the cliffs, a wide pool open to the sea in the south-west where the whale lies in plain view,
   a waterfall, corals, anemones, glowing mushrooms and crystals, giant clams, shafts of light, fish that leap, jellyfish. */
const WG_SHELL = [[-3.6, -3.4], [-1.4, -3.6], [3.3, -3.1], [3.6, -1.4], [3.6, 0.6]]; /* the singing shells, left to right round the pool's corner */
const WG_ROCK = ['#3d5468', '#4a6478', '#33485a', '#57728a'];
function wgRock(L, x, z, r, h, sd) {
  const q = ico(r, 1, sd, r * 0.2); q.scale(1, h / (1.6 * r), 1); q.rotateY(hash(sd, 2) * 6);
  const g = fac(q, (cx, cy, cz, i) => { const k = hash(i, sd), up = clamp(cy / Math.max(0.6, h * 0.62) * 0.5 + 0.5, 0, 1), c = tone(WG_ROCK[(i + sd) % 4], i, 0.5).multiplyScalar(0.6 + 0.62 * up);
    if (k > 0.92) c.lerp(new T.Color(i % 2 ? '#7fe3d8' : '#c9a0f0'), 0.55); else if (k < 0.14) c.lerp(new T.Color('#4f9a80'), 0.5); return c; }, sd); g.translate(x, h * 0.3, z); L.push(g);
}
function wgSwayMat() { const m = islandSpecial(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0, side: T.DoubleSide }),'leaf'); WG.uT = WG.uT || { value: 0 };
  m.onBeforeCompile = function (sh, r) { if (typeof MAT.onBeforeCompile === 'function') MAT.onBeforeCompile.call(MAT, sh, r); sh.uniforms.uWgT = WG.uT;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uWgT;').replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat wgH = max(0.0, position.y - 0.05);\ntransformed.x += (sin(uWgT * 1.15 + position.x * 0.9 + position.z * 1.7 + position.y * 1.3) * 0.07 + sin(uWgT * 0.5 + position.z * 0.6) * 0.04) * wgH;\ntransformed.z += cos(uWgT * 0.9 + position.x * 1.3 + position.y * 1.1) * 0.045 * wgH;'); };
  return m; }
function wgBasic(o) { return new T.MeshBasicMaterial(Object.assign({ transparent: true, depthWrite: false }, o)); }
function wgFallTex() { if (WG.fallTex) return WG.fallTex; const c = document.createElement('canvas'); c.width = 64; c.height = 128; const x = c.getContext('2d'); x.fillStyle = 'rgba(190,240,250,0.55)'; x.fillRect(0, 0, 64, 128);
  for (let k = 0; k < 26; k++) { const px = hash(k, 9301) * 64, py = hash(k, 9302) * 128, h = 18 + hash(k, 9303) * 46; const g = x.createLinearGradient(0, py, 0, py + h); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,0.95)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(px, py, 2 + hash(k, 9304) * 4, h); x.fillRect(px, py - 128, 2 + hash(k, 9304) * 4, h); }
  const t = WG.fallTex = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; return t; }
/* a singing shell: a wide ribbed scallop to step on, and a little lamp on a stalk behind it that lights with its note */
function wgShellMake(k) {
  const sg = new T.Group(), col = WG_COL[k], q = new T.SphereGeometry(0.66, 36, 7, 0, Math.PI * 2, 0, Math.PI / 2), P = q.attributes.position;
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), a = Math.atan2(z, x), rim = 1 - y / 0.66, w = 1 + Math.sin(a * 11) * 0.06 * rim; P.setXYZ(i, x * w * 1.12, y * 0.36 + Math.max(0, Math.sin(a * 11)) * 0.05 * rim, z * w); } q.computeVertexNormals();
  const mat = islandSpecial(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, emissive: new T.Color(col), emissiveIntensity: 0.12 }),'shell'); mat.onBeforeCompile = function (sh, r) { if (typeof MAT.onBeforeCompile === 'function') MAT.onBeforeCompile.call(MAT, sh, r); };
  const m = new T.Mesh(fac(q, (cx, cy, cz, i) => { const a = Math.atan2(cz, cx), c = tone(col, i, 0.2).multiplyScalar(Math.sin(a * 11) > 0 ? 1.08 : 0.82); if (Math.hypot(cx, cz) > 0.62) c.lerp(new T.Color('#fff6e4'), 0.6); return c; }, 8700 + k), mat); m.castShadow = m.receiveShadow = true; sg.add(m);
  const L = []; let h = new T.CylinderGeometry(0.2, 0.26, 0.14, 10); h.translate(0, 0.05, -0.66); L.push(fac(h, (cx, cy, cz, i) => tone(col, i, 0.2).multiplyScalar(0.8), 8710 + k));
  const C = new T.CatmullRomCurve3([[0, 0.05, -0.75], [0.05, 0.5, -0.95], [0, 0.95, -0.9], [-0.02, 1.15, -0.7]].map((v) => new T.Vector3(v[0], v[1], v[2]))); L.push(fac(new T.TubeGeometry(C, 12, 0.03, 5), '#7fae8c', 8720 + k)); merged(L, islandScatterFinish('brass'), sg).castShadow = true;
  const bm = islandSpecial(new T.MeshStandardMaterial({ color: col, roughness: 0.3, emissive: new T.Color(col), emissiveIntensity: 0.5 }),'glass'), bulb = new T.Mesh(new T.SphereGeometry(0.13, 12, 10), bm); bulb.position.set(-0.02, 1.08, -0.66); sg.add(bulb);
  const halo = new T.Sprite(new T.SpriteMaterial({ map: wgHaloTex(), color: col, transparent: true, opacity: 0.3, depthWrite: false, blending: T.AdditiveBlending })); halo.position.copy(bulb.position); halo.scale.setScalar(0.9); sg.add(halo);
  return { g: sg, m, mat, bm, halo };
}
SECRET_FILL.l8 = (A, fresh) => {
  if (WG.g) { sc.remove(WG.g); [WG.whale, WG.jelly, WG.motes].concat(WG.jel, WG.fish || []).forEach((m) => m && sc.remove(m.m || m)); } const g = WG.g = new T.Group(); g.position.set(A.cx, 0, A.cz); sc.add(g);
  WG.solid = WG.solid.filter((s) => s[3]); WG.crys = []; WG.jel = []; WG.organ = []; WG.fish = []; WG.uT = WG.uT || { value: 0 };
  const L = [], S = [], GL = [], C = SG_CORAL, art = grotOn(), FL = art ? [] : L, R = art ? [] : L, rock = art ? grotRock : wgRock; let q; /* the art pass (grotto.js): floor and rock get their own materials */
  const rim = (x, z, r, h, sd) => { rock(R, x, z, r, h, sd); WG.solid.push([A.cx + x, A.cz + z, r * 0.78]); };
  /* the floor: dark wet rock, rippled, over all the land of the square (the pool and the sea stay open) */
  { const N = 46, W = 11.9, st = W / N, V = [], yy = (x, z) => { const d = walkSdf(A.cx + x, A.cz + z) + 0.1; return 0.05 + Math.sin((z + Math.sin(x * 0.7) * 0.6) * 3.2) * 0.014 + Math.sin(x * 1.3 + z * 0.5) * 0.01 - (d > 0 ? Math.min(1.1, d * d * 2.2) : 0); }; /* a rock bank that slopes into the pool */
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x0 = -W / 2 + i * st, z0 = -W / 2 + j * st, x1 = x0 + st, z1 = z0 + st; if (walkSdf(A.cx + x0 + st / 2, A.cz + z0 + st / 2) > 0.75) continue;
      V.push(x0, yy(x0, z0), z0, x0, yy(x0, z1), z1, x1, yy(x1, z0), z0, x1, yy(x1, z0), z0, x0, yy(x0, z1), z1, x1, yy(x1, z1), z1); }
    q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(V, 3)); q.computeVertexNormals();
    FL.push(fac(q, (cx, cy, cz, i) => { const c = tone(['#34505f', '#3d5a69', '#2e4756'][(i >> 1) % 3], i >> 1, 0.4).multiplyScalar(0.9 + clamp((cy - 0.03) / 0.04, 0, 1) * 0.25); const h = hash(i >> 1, 9001); if (h > 0.975) c.lerp(new T.Color('#6fe0d0'), 0.6); else if (h < 0.03) c.lerp(new T.Color('#b48cf0'), 0.45); return c; }, 9000)); }
  /* the rim. North: a tall wall with a doorway from the cliffs (x 0.5..2.3); east: tall, stepping down to the south.
     West end of the north shelf: the waterfall rock. South end of the east shelf: low, the camera looks in over it. */
  for (let k = 0; k < 12; k++) { const x = -5.6 + k * 1.02 + (hash(k, 9010) - 0.5) * 0.2; if (x > -0.2 && x < 3.0) continue; rim(x, -5.5 + (hash(k, 9011) - 0.5) * 0.25, 0.95 + hash(k, 9012) * 0.25, (x < 0 ? 3.6 : 2.9) + hash(k, 9013) * 1.2, 9014 + k); }
  [[-5.0, -4.6, 0.7, 1.9], [-2.6, -4.75, 0.6, 1.5], [-0.75, -4.8, 0.55, 1.3], [3.6, -4.8, 0.6, 1.5], [4.7, -4.5, 0.7, 2.0]].forEach(([x, z, r, h], k) => rim(x, z, r, h, 9030 + k));
  rim(0.05, -5.5, 0.62, 2.7, 9040); rim(2.75, -5.5, 0.62, 2.7, 9041); /* the doorway's posts, and a slab across them */
  q = ico(1, 1, 9042, 0.12); q.scale(1.75, 0.42, 0.62); q.translate(1.4, 2.55, -5.5); R.push(fac(q, (cx, cy, cz, i) => tone(WG_ROCK[i % 4], i, 0.5).multiplyScalar(hash(i, 9043) < 0.2 ? 1.25 : 0.95), 9042));
  for (let k = 0; k < 9; k++) { const u = k / 8; rim(5.5 + (hash(k, 9050) - 0.5) * 0.2, -4.5 + k * 1.2, 0.85 + hash(k, 9052) * 0.25 - u * 0.2, 3.7 - u * 2.6 + hash(k, 9054) * 0.6, 9056 + k); }
  [[-5.55, -4.5, 0.9, 3.6], [-5.5, -3.4, 0.85, 3.3], [-5.45, -2.5, 0.8, 2.9]].forEach(([x, z, r, h], k) => rim(x, z, r, h, 9070 + k));
  [[2.7, 5.6, 0.45, 0.5], [3.7, 5.65, 0.5, 0.6], [4.7, 5.6, 0.5, 0.7]].forEach(([x, z, r, h], k) => rim(x, z, r, h, 9080 + k));
  /* low wet rocks along the pool's edge, half in the water: they break the straight bank (not solid: nothing to bump into) */
  for (let k = 0; k < 9; k++) { rock(R, -4.4 + k * 0.78 + (hash(k, 9084) - 0.5) * 0.4, -1.85 + (hash(k, 9085) - 0.5) * 0.3, 0.26 + hash(k, 9086) * 0.2, 0.3 + hash(k, 9087) * 0.3, 9088 + k); if (k < 8) rock(R, 1.85 + (hash(k, 9094) - 0.5) * 0.3, -1.2 + k * 0.95 + (hash(k, 9095) - 0.5) * 0.4, 0.26 + hash(k, 9096) * 0.2, 0.3 + hash(k, 9097) * 0.3, 9098 + k); }
  /* the waterfall: down the western rock into the pool */
  { const ft = wgFallTex(), mk = (w, h, x, z, op, rep) => { const t = ft.clone(); t.needsUpdate = true; t.repeat.set(rep, h / 2.2); const pq = new T.PlaneGeometry(w, h, 8, 10), PP = pq.attributes.position; for (let i = 0; i < PP.count; i++) { const px = PP.getX(i), v = 0.5 - PP.getY(i) / h, bow = 1 - Math.pow(px / (w / 2), 2); PP.setX(i, px * (0.75 + v * 0.5)); PP.setZ(i, bow * 0.22 + v * v * 0.55); } const m = new T.Mesh(pq, wgBasic({ map: t, color: '#ffffff', opacity: op, side: T.DoubleSide })); m.position.set(x, h / 2 - 0.25, z); m.renderOrder = 3; g.add(m); return m; };
    WG.falls = [mk(1.25, 3.1, -5.0, -1.72, 0.85, 1), mk(0.9, 3.0, -4.95, -1.68, 0.5, 0.7)];
    if (art && stoneOutdoor) {
      const f=WG.falls[0], width=f.geometry.parameters.width;
      const lip=rockFormation({family:'waterfall',seed:9090,w:width*1.25,d:.96,h:.42,strata:2,weathering:1});
      lip.translate(f.position.x-.1, f.position.y+f.geometry.parameters.height/2-.01, f.position.z-.28);
      R.push(lip);
    } else {
      q = ico(0.6, 1, 9090, 0.08); q.scale(1.3, 0.35, 0.8); q.translate(-5.1, 3.05, -2.0); R.push(fac(q, (cx, cy, cz, i) => tone(WG_ROCK[i % 4], i, 0.5), 9090));
    }
    if (art && stonePass) { const f = WG.falls[0]; stonePlace(stoneFall, A.cx + f.position.x, 0, A.cz + f.position.z, f.geometry.parameters.width * .55, 1); }
    WG.mist = [0, 1, 2].map((k) => { const sp = new T.Sprite(new T.SpriteMaterial({ map: wgHaloTex(), color: '#eafcff', transparent: true, opacity: 0.5, depthWrite: false })); sp.position.set(-5.0 + k * 0.3, 0.3, -1.5); sp.scale.setScalar(1.4); g.add(sp); return sp; }); }
  /* corals and sea plants along the walls, every one set by hand */
  [[-4.6, -3.9, 1.2, 0], [-2.2, -4.2, 0.9, 3], [-0.5, -4.2, 0.8, 1], [3.0, -4.3, 0.9, 4], [4.6, -3.6, 1.2, 2], [4.75, -2.3, 1.0, 5], [4.8, 2.0, 1.1, 6], [4.6, 4.7, 0.9, 0], [2.6, 4.9, 0.7, 3]].forEach(([x, z, s, c], k) => sgBranch(L, x, 0.05, z, s, C[c], 9100 + k * 10));
  [[-4.0, -4.4, 0.32, 1], [4.1, -4.4, 0.3, 4], [4.9, -0.2, 0.34, 0], [4.85, 3.1, 0.3, 6], [3.3, 5.0, 0.26, 2]].forEach(([x, z, r, c], k) => sgBrain(L, x, 0.04, z, r, C[c], 9200 + k));
  [[-3.1, -4.9, 0.6, 0.2, 2], [4.95, 0.9, 0.6, -1.2, 4], [4.95, 3.9, 0.5, -1.1, 6], [-1.2, -5.0, 0.7, -0.2, 0]].forEach(([x, z, r, ry, c], k) => sgFan(L, x, 0.04, z, r, ry, C[c], 9220 + k));
  [[-1.5, -4.9, 0.9, 3], [4.9, -3.0, 1.0, 5]].forEach(([x, z, s, c], k) => sgTubes(L, x, 0.04, z, s, C[c], 9240 + k * 9));
  [[-4.9, -3.0, 1.0, '#ff7fae', '#fff0a8'], [2.95, -4.75, 0.8, '#8f7fe6', '#bff3ff'], [4.9, 2.6, 0.9, '#5fd6c9', '#ffffff'], [4.0, 5.0, 0.8, '#ff6f9f', '#ffe9a0'], [-3.0, -4.3, 0.7, '#ff9a4d', '#fff6e4']].forEach(([x, z, s, c, t], k) => sgAnemone(L, S, x, 0.05, z, s, c, t, 9260 + k * 20));
  /* glowing mushrooms in clusters at the foot of the walls, and crystals growing out of them higher up */
  [[-4.3, -3.2, 0], [-2.0, -4.6, 1], [0.0, -4.4, 2], [2.9, -3.9, 0], [4.5, -1.9, 1], [4.6, 0.2, 2], [4.5, 4.1, 0], [3.0, 3.6, 1]].forEach(([x, z, c], k) => { for (let n = 0; n < 5; n++) { const h = 0.16 + hash(n, 9400 + k) * 0.3, mx = x + (hash(n, 9410 + k) - 0.5) * 0.6, mz = z + (hash(n, 9420 + k) - 0.5) * 0.5, r = 0.07 + hash(n, 9430 + k) * 0.08;
      q = new T.CylinderGeometry(0.02, 0.03, h, 5); q.translate(mx, 0.05 + h / 2, mz); L.push(fac(q, '#dfeee6', 9440 + k * 5 + n)); q = new T.SphereGeometry(r, 10, 5, 0, 6.283, 0, Math.PI / 2); q.scale(1, 0.75, 1); q.translate(mx, 0.05 + h, mz); GL.push(fac(q, ['#8ff6ff', '#ffb3ec', '#b9ffd0'][(c + n) % 3], 9480 + k * 5 + n)); } });
  [[-3.3, -5.2, 1.7, 0], [-1.0, -5.2, 2.2, 1], [4.3, -5.2, 1.5, 2], [5.2, -2.2, 2.0, 1], [5.2, 1.6, 1.4, 0], [-5.2, -3.9, 2.0, 2], [1.4, -5.45, 3.0, 0], [5.25, -0.4, 2.6, 2]].forEach(([x, z, y, c], k) => { const CR = []; for (let n = 0; n < 6; n++) { const h = 0.4 + hash(n, 9500 + k) * 0.7; q = new T.ConeGeometry(0.08 + hash(n, 9510 + k) * 0.07, h, 5); q.translate(0, h / 2, 0); q.rotateZ((hash(n, 9520 + k) - 0.5) * 1.5); q.rotateX(0.5 + (hash(n, 9530 + k) - 0.5) * 0.9); q.translate(x + (hash(n, 9540 + k) - 0.5) * 0.5, y, z + (hash(n, 9550 + k) - 0.5) * 0.2); CR.push(fac(q, ['#a8f3ff', '#e6c8ff', '#b5ffd9'][c], 9560 + k * 7 + n)); }
    const mat = wgGlowMat(['#45d6ff', '#c28cff', '#5cffb0'][c], 0.9), m = merged(CR, mat, g); m.castShadow = false; WG.crys.push({ mat, k }); });
  /* moss hanging in the doorway, small things on the floor: starfish, pebbles, shells */
  for (let k = 0; k < 8; k++) { q = new T.ConeGeometry(0.04 + hash(k, 9600) * 0.03, 0.3 + hash(k, 9601) * 0.45, 5); q.rotateX(Math.PI); q.translate(0.35 + k * 0.3, 2.05, -5.45 + (hash(k, 9602) - 0.5) * 0.3); GL.push(fac(q, '#9ff0c8', 9603 + k)); }
  for (let k = 0; k < 34; k++) { const x = -5 + hash(k, 9700) * 10, z = -5 + hash(k, 9701) * 10; if (walkSdf(A.cx + x, A.cz + z) > -0.5 || WG_SHELL.some((s) => Math.hypot(x - s[0], z - s[1]) < 0.95) || WG.solid.some((s) => Math.hypot(A.cx + x - s[0], A.cz + z - s[1]) < s[2] + 0.2)) continue;
    if (k % 3 === 0) { for (let j = 0; j < 5; j++) { q = new T.ConeGeometry(0.055, 0.2, 4); q.rotateX(Math.PI / 2); q.translate(0, 0, 0.1); q.rotateY(j / 5 * 6.283 + hash(k, 9702)); q.scale(1, 0.45, 1); q.translate(x, 0.085, z); L.push(fac(q, (cx, cy, cz, i) => tone(C[k % 7], i, 0.3), 9710 + k)); } }
    else if (k % 3 === 1) { q = ico(0.07 + hash(k, 9703) * 0.05, 1, 9740 + k); q.scale(1.2, 0.5, 0.9); q.rotateY(hash(k, 9704) * 6); q.translate(x, 0.08, z); L.push(fac(q, (cx, cy, cz, i) => tone(k % 2 ? '#e9f4f6' : '#ffd3df', i, 0.3), 9740 + k)); }
    else { q = ico(0.06 + hash(k, 9705) * 0.06, 1, 9770 + k); q.scale(1.2, 0.6, 1); q.translate(x, 0.07, z); L.push(fac(q, '#5d7688', 9770 + k)); } }
  const lm = merged(L.map((p) => (p.index ? p.toNonIndexed() : p)), islandScatterFinish('stone'), g); lm.castShadow = lm.receiveShadow = true;
  if (art) { const fm = merged(FL, grotFloorMat(), g); fm.receiveShadow = true; const rm = merged(R.map((p) => (p.index ? p.toNonIndexed() : p)), grotRockMat(), g); rm.castShadow = rm.receiveShadow = true; }
  const sm = merged(S.map((p) => (p.index ? p.toNonIndexed() : p)), WG.swayMat || (WG.swayMat = wgSwayMat()), g); sm.castShadow = false;
  const glow = merged(GL, wgGlowMat('#7fffd0', 0.85), g); glow.castShadow = false; WG.glowMat = glow.material;
  /* two great clams that lie open with a pearl */
  WG.deco = [sgClam(g, 4.3, 0.05, 2.6, 1.0, -1.2, 'b'), sgClam(g, 3.9, 0.05, -4.0, 0.9, 0.3, 'a')]; WG.deco.forEach((c) => { c.lid.rotation.x = -0.95; }); WG.solid.push([A.cx + 4.3, A.cz + 2.6, 0.5], [A.cx + 3.9, A.cz - 4.0, 0.45]);
  /* light: patterns of light running over floor and pool, a glow from under the water, shafts from above */
  { /* many small squares, so the plane follows the world's bend like the floor under it; painted darker over the pool and fading out to sea */
    const cau = sgCaustic(), top = new T.PlaneGeometry(11.76, 11.76, 30, 30); top.rotateX(-Math.PI / 2); { const TP = top.attributes.position, TC = []; for (let i = 0; i < TP.count; i++) { const x = TP.getX(i), z = TP.getZ(i), sea = walkSdf(A.cx + x, A.cz + z) > 0, k = (sea ? 0.32 : 1) * clamp((x + 5.88) / 2.2, 0, 1) * clamp((5.88 - z) / 2.2, 0, 1); TC.push(k, k, k); } top.setAttribute('color', new T.Float32BufferAttribute(TC, 3)); }
    const mk = (rep, op, y) => { const t = cau.clone(); t.needsUpdate = true; t.repeat.set(rep, rep); const m = new T.Mesh(top, wgBasic({ map: t, color: '#9ff5ee', opacity: op, blending: T.AdditiveBlending, vertexColors: true })); m.position.y = y; m.renderOrder = 2; g.add(m); return m; };
    WG.c1 = mk(3.0, art ? 0.09 : 0.3, 0.12); WG.c2 = mk(2.1, art ? 0.07 : 0.24, 0.13); /* the art pass: softer, so the floor's own stone shows through */
    const pg = new T.Mesh(new T.PlaneGeometry(10, 10, 14, 14), wgBasic({ map: wgHaloTex(), color: '#38e8d8', opacity: 0.4, blending: T.AdditiveBlending })); pg.rotation.x = -Math.PI / 2; pg.position.set(-2.2, 0.09, 2.2); pg.renderOrder = 2; g.add(pg); WG.poolGlow = pg;
    const st = sgGrad([[0, 'rgba(235,255,250,0.9)'], [0.6, 'rgba(170,250,240,0.35)'], [1, 'rgba(150,240,240,0)']], 64);
    WG.shafts = [[-3.4, 1.2, 1.8], [-0.6, 2.6, 1.4], [1.2, -3.2, 1.2], [3.6, 0.2, 1.3], [-2.2, -3.6, 1.1], [3.4, 3.6, 1.0]].map(([x, z, w], k) => { const m = new T.Mesh(new T.PlaneGeometry(w, 5.2), wgBasic({ map: st, color: '#ffffff', opacity: 0.16, blending: T.AdditiveBlending, side: T.DoubleSide })); m.position.set(x, 2.6, z); m.rotation.z = -0.2 + k * 0.03; m.renderOrder = 4; g.add(m); return m; }); }
  /* the singing shells */
  WG_SHELL.forEach(([x, z], k) => { const o = wgShellMake(k); o.g.position.set(x, 0.05, z); o.g.rotation.y = Math.atan2(WG_REST[0] - A.cx - x, WG_REST[1] - A.cz - z); g.add(o.g); WG.organ.push(Object.assign(o, { x: A.cx + x, z: A.cz + z, k, t: 0, on: false })); });
  /* the whale and its little friends */
  WG.whale = wgWhaleModel(); WG.whale.position.set(WG_REST[0], WG_Y, WG_REST[1]); WG.whale.rotation.y = WG_ROT; sc.add(WG.whale);
  WG.jelly = wgJellyMake(); sc.add(WG.jelly); WG.jelly.position.set(A.cx + 1.4, 1.6, A.cz - 3);
  for (let k = 0; k < 7; k++) { const j = wgJellyMake(['#ffb3e6', '#9ff0ff', '#c9b0ff'][k % 3], 0.6 + hash(k, 8800) * 0.5); j.userData.home = [A.cx - 5 + hash(k, 8801) * 6.5, 1.0 + hash(k, 8802) * 1.6, A.cz - 1 + hash(k, 8803) * 6]; j.userData.ph = k * 1.3; sc.add(j); WG.jel.push(j); }
  /* fish that leap out of the pool in little arcs */
  { const fm = new T.MeshBasicMaterial({ vertexColors: true }); [['#ff9a2e', '#ffffff'], ['#ffe14d', '#2f6fe0'], ['#6fd0ff', '#fff3a0'], ['#ff6fae', '#fff6e4'], ['#b9ffd0', '#2f9f8f']].forEach(([a, b], k) => { const m = new T.Mesh(sgFishGeo(a, b, 9800 + k), fm); m.scale.setScalar(1.7); m.visible = false; sc.add(m); WG.fish.push({ m, t: -1 - k * 1.3, x: 0, z: 0, a: 0, k }); }); }
  /* sparkles drifting up */
  { const n = 110, P = new Float32Array(n * 3); for (let k = 0; k < n; k++) { P[k * 3] = A.cx + (hash(k, 8900) - 0.5) * 11.5; P[k * 3 + 1] = hash(k, 8901) * 4; P[k * 3 + 2] = A.cz + (hash(k, 8902) - 0.5) * 11.5; }
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(P, 3)); WG.motes = new T.Points(geo, new T.PointsMaterial({ color: '#aef6ff', size: 0.1, transparent: true, opacity: 0.8, depthWrite: false, blending: T.AdditiveBlending })); sc.add(WG.motes); }
  const I = wgS(); if (I.awake) wgAwakeNow();
  if (WG.rideRing) ringDrop(WG.rideRing); WG.rideRing = ringMake({ x: A.cx + 2.8, z: A.cz + 3.1, y: 0.05, icon: 'whale', ok: () => !!wgS().awake && !WG.riding && !WG.away, go: () => wgRide(true) });
  if (fresh) { WG.pop = 0.001; g.position.y = -2; }
  WG.seq = 0; WG.demo = I.awake ? null : { i: -1, t: -1.5 };
};
function wgJellyMake(col, s) {
  col = col || '#8ff3ff'; const g = new T.Group(), q = new T.SphereGeometry(0.22, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2); q.scale(1, 0.8, 1);
  const mat = islandSpecial(new T.MeshStandardMaterial({ color: col, roughness: 0.3, emissive: new T.Color(col), emissiveIntensity: 0.9, transparent: true, opacity: 0.85 }),'gemstone'); const d = new T.Mesh(q, mat); g.add(d);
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
    const o = WG.demo && D.i >= 0 ? WG.organ[WG.tune[D.i]] : null; if (o) { tx = o.x; ty = 0.9 + Math.sin(Math.min(1, D.t / 0.25) * Math.PI) * 0.4; tz = o.z; } else { tx = A.cx + 1.2; ty = 1.6; tz = A.cz - 3.0; } }
  else if (wgS().awake) { tx = pp.x + Math.sin(time * 0.8) * 1.2; ty = 1.5 + Math.sin(time * 1.3) * 0.2; tz = pp.z - 0.8 + Math.cos(time * 0.8) * 0.6; } /* awake: Glim follows Pip about */
  else { tx = A.cx + 1.2 + Math.sin(time * 0.6) * 1.4; ty = 1.5 + Math.sin(time * 1.1) * 0.15; tz = A.cz - 2.9; }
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
  const t0 = WG.wake, t = WG.wake += dt, W = WG.whale, U = W.userData, [bx, bz] = wgAt(1), [tx, tz] = wgAt(-3.3), at = (s) => t >= s && t0 < s;
  WG.wakeCam = Math.min(1, (WG.wakeCam || 0) + dt / 1.2);
  if (at(0.6)) { U.eyeC.visible = false; U.eyeO.visible = true; Snd.play('pop', { gain: 0.3, f: 300 }); }
  if (at(1.0)) { Snd.play('whale', { gain: 0.7, f: 196, up: 1.5, dur: 2.4 }); }
  if (at(2.9)) { Snd.play('whale', { gain: 0.6, f: 262, up: 1.25, dur: 1.8 }); }
  if (at(3.4)) { Snd.play('impact', { gain: 0.35 }); wgFoamRing(tx, tz, 0.9); wgSplash(tx, tz, 22); U.crab.userData.hop = 1; }
  if (at(4.6)) { wgSpout(bx, bz, 5.2, true); Snd.play('whoosh', { gain: 0.55, dur: 1.8, top: 1600 }); Snd.play('fanfare', { gain: 0.35 }, 0.4); WG.organ.forEach((o, k) => { o.t = 1.4; wgNote(k, 0.18); }); }
  if (at(5.4)) { wgS().awake = 1; save(); WG.conch = new T.Mesh(wgConchGeo(), goldMat); WG.conch.position.set(bx, 4.8, bz); WG.conch.castShadow = true; sc.add(WG.conch); WG.conchV = 0; Snd.play('sparkle', { gain: 0.5 }); xpGain(30); }
  if (WG.conch && !WG.conch.userData.down) { WG.conchV -= 6 * dt; const [gx, gz] = wgL(WG_CONCH[0], WG_CONCH[1]), u = clamp((t - 5.4) / 1.4, 0, 1); WG.conch.position.set(bx + (gx - bx) * u, 4.8 - (4.8 - 0.4) * u * u, bz + (gz - bz) * u); WG.conch.rotation.y += dt * 4;
    if (u >= 1) { WG.conch.userData.down = 1; Snd.play('pop', { gain: 0.4, f: 500 }); burst(gx, 0.5, gz, 8); } }
  if (t > 7.5) { WG.wake = 0; wgAwakeNow(); }
}
function wgSplash(x, z, n) { for (let k = 0; k < (reduced ? 5 : n); k++) { const d = new T.Mesh(WG.dropGeo || (WG.dropGeo = new T.SphereGeometry(0.07, 6, 5)), WG.dropMat || (WG.dropMat = new T.MeshBasicMaterial({ color: '#dff7ff', transparent: true, opacity: 0.9 }))); const a = Math.random() * 6.283, s = 0.8 + Math.random() * 1.6; d.position.set(x, 0.2, z); d.userData = { vx: Math.cos(a) * s, vz: Math.sin(a) * s, vy: 2.5 + Math.random() * 2.5 }; sc.add(d); WG.drops.push(d); } }
function wgAwakeNow() { const U = WG.whale && WG.whale.userData; if (U) { U.eyeC.visible = false; U.eyeO.visible = true; }
  if (!state.isle.chests.slWhale && !WG.chest) WG.chest = makeChest(AREA_BY.l8.cx + 3.4, AREA_BY.l8.cz + 4.4, { coin: 60, pearl: 4, shell: 10 }, 'slWhale');
  if (!wgS().conch && !WG.conch) { const [gx, gz] = wgL(WG_CONCH[0], WG_CONCH[1]); WG.conch = new T.Mesh(wgConchGeo(), goldMat); WG.conch.position.set(gx, 0.4, gz); WG.conch.userData.down = 1; WG.conch.castShadow = true; sc.add(WG.conch); } }
function wgConchStep(dt) {
  const C = WG.conch; if (!C || !C.userData.down) return; const pp = pip.position; C.position.y = 0.4 + (reduced ? 0 : Math.sin(time * 2) * 0.05); C.rotation.y += dt * 1.2;
  if (!wgS().conch && !GO.hold && !riding2() && Math.hypot(pp.x - C.position.x, pp.z - C.position.z) < 0.8) { wgS().conch = 1; sc.remove(C); WG.conch = null; holdUp(new T.Mesh(wgConchGeo(), goldMat), { len: 3.2, s: 1.3, snd: 'fanfare', gain: 0.7, n: 22 }); save(); }
}

/* ---- the ride on the whale's back ---- */
function wgRide(out) {
  if (riding2() || WG.riding || !WG.whale) return; const pp = pip.position, W = WG.whale, seat = wgAt(WG_FWD / WG_S), A = AREA_BY.l8;
  let P; if (out) { P = [[pp.x, 0, pp.z], [seat[0], WG_SEAT, seat[1]]].concat(WG_PATH.map(([x, z]) => [x, WG_SEAT, z])).concat([[WG_LAND[0], 0, WG_LAND[1]]]); }
  else { const r = WG_PATH.slice(2).reverse(); W.position.set(r[0][0], -1.9, r[0][1] + 0.2 + WG_FWD); W.rotation.y = Math.PI; P = [[pp.x, 0, pp.z], [r[0][0], WG_SEAT, r[0][1]]].concat(r.slice(1).map(([x, z]) => [x, WG_SEAT, z])).concat([[A.cx - 6.6, WG_SEAT, A.cz + 5.6], [A.cx - 4.4, WG_SEAT, A.cz + 2.0], [seat[0], WG_SEAT, seat[1]], [A.cx + 3.2, 0, A.cz + 2.0]]); }
  WG.riding = { out, n: P.length, t: 0 }; WG.away = 0; Snd.play('whale', { gain: 0.45, f: 233, up: 1.3, dur: 1.4 }); Snd.play('jump', { gain: 0.3 });
  rideGo({ pts: P, speed: 4.2, seat: 0, each: (R) => wgRideEach(R), onEnd: () => { const was = WG.riding; WG.riding = null; Snd.play('pop', { gain: 0.4, f: 520 }); Snd.play('sparkle', { gain: 0.3 });
    if (was.out) { WG.away = 1; WG.dive = 0.001; } else { WG.away = 0; WG.whale.position.set(WG_REST[0], WG_Y, WG_REST[1]); WG.whale.rotation.y = WG_ROT; } if (typeof dog !== 'undefined' && dog && dog.g) dog.g.position.set(pip.position.x + 0.9, 0, pip.position.z + 0.5); } });
}
function wgRideEach(R) {
  const W = WG.whale, pp = pip.position, k = R.L.findIndex((l) => l >= R.d), seg = k < 0 ? R.L.length - 1 : k; WG.riding.t += 0.016;
  const hop = seg <= 1, last = seg >= R.L.length - 1; if (hop || last) { pip.position.y += Math.sin(clamp((R.d - (hop ? 0 : R.L[R.L.length - 2])) / Math.max(0.01, (hop ? R.L[1] : R.L[R.L.length - 1] - R.L[R.L.length - 2])), 0, 1) * Math.PI) * 0.8; }
  if (!hop && !last) { const a = pip.rotation.y; W.position.x += (pp.x - Math.sin(W.rotation.y) * WG_FWD - W.position.x) * 0.35; W.position.z += (pp.z - Math.cos(W.rotation.y) * WG_FWD - W.position.z) * 0.35; W.position.y += (WG_Y + Math.sin(time * 2.4) * 0.08 - W.position.y) * 0.2; let d = a - W.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); W.rotation.y += d * 0.1; pp.y = WG_SEAT + Math.sin(time * 2.4) * 0.08; target.copy(pp);
    WG.trailT = (WG.trailT || 0) - 0.016; if (WG.trailT <= 0) { WG.trailT = 0.22; wgFoamRing(W.position.x - Math.sin(W.rotation.y) * 4.2, W.position.z - Math.cos(W.rotation.y) * 4.2, 0.4); } }
  else if (hop && !WG.riding.out) W.position.y += (WG_Y - W.position.y) * 0.08; /* coming to fetch Pip: it rises from below */
}
function wgRideStep(dt) {
  WG.rideCam = clamp((WG.rideCam || 0) + (WG.riding ? dt / 1.0 : -dt / 1.0), 0, 1);
  if (WG.dive && WG.whale) { WG.dive += dt; const W = WG.whale; W.position.y = WG_Y - WG.dive * 1.2; if (WG.dive > 0.2 && WG.dive - dt <= 0.2) { wgSpout(W.position.x, W.position.z, 2.2); Snd.play('whale', { gain: 0.35, f: 262, up: 1.2, dur: 1.2 }); } if (WG.dive > 2.2) { WG.dive = 0; W.position.set(WG_REST[0], -2.2, WG_REST[1]); W.rotation.y = WG_ROT; WG.surface = 0.001; } }
  if (WG.surface && WG.whale && !WG.riding) { WG.surface += dt; WG.whale.position.y = Math.min(WG_Y, -2.2 + WG.surface * 0.8); if (WG.whale.position.y >= WG_Y) WG.surface = 0; }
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
  const NA = typeof nightAmt === 'number' ? nightAmt : 0, awake = !!I.awake || WG.wake > 0.6, br = Math.sin(time * (awake ? 1.6 : 0.7));
  if (!WG.riding && !WG.dive && !WG.surface && !WG.away) { W.position.y = WG_Y + (reduced ? 0 : br * (awake ? 0.08 : 0.04)) + (WG.wake > 2 && WG.wake < 4.6 ? Math.sin((WG.wake - 2) / 2.6 * Math.PI) * 0.45 : 0); W.rotation.z = reduced ? 0 : Math.sin(time * 0.45) * 0.03; }
  U.body.scale.set(1, 1 + (reduced ? 0 : br * 0.025), 1);
  U.tail.rotation.x = WG.wake > 2.4 && WG.wake < 3.6 ? -Math.sin((WG.wake - 2.4) / 1.2 * Math.PI) * 0.9 : WG.riding ? Math.sin(time * 4) * 0.25 : (reduced ? 0 : Math.sin(time * (awake ? 1.4 : 0.6)) * (awake ? 0.12 : 0.05));
  if (awake && !WG.wake) { U.eyeO.visible = (time % 3.7) > 0.14; U.eyeC.visible = !U.eyeO.visible; }
  WG.bodyMat.emissiveIntensity = 0.45 + NA * 0.75; U.spots.material.emissiveIntensity = 0.5 + 1.0 * (typeof nightAmt === 'number' ? nightAmt : 0) + (reduced ? 0 : Math.sin(time * 1.3) * 0.15);
  if (WG.wrong) { WG.wrong += dt; if (WG.wrong < 0.1 && !WG.wrongS) { WG.wrongS = 1; const bl = wgBlow(); wgSpout(bl[0], bl[1], 1.5); } if (WG.wrong > 1.2) WG.wrong = WG.wrongS = 0; }
  if (!awake && !reduced) { WG.zT = (WG.zT || 0) - dt; if (WG.zT <= 0) { WG.zT = 1.4; { const bl = wgBlow(); wgBubble(bl[0], bl[1]); } if (WG.inside && br > 0.5) Snd.play('whoosh', { gain: 0.08, dur: 1.6, top: 420 }); } }
  /* the shells sing when stepped on */
  WG.organ.forEach((o) => { const on = Math.hypot(pp.x - o.x, pp.z - o.z) < 0.62 && !riding2(); if (on && !o.on) wgShellHit(o); o.on = on;
    o.t = Math.max(0, o.t - dt * 1.6); o.g.scale.set(1 + o.t * 0.12, 1 - Math.min(1, o.t) * 0.25, 1 + o.t * 0.12); o.mat.emissiveIntensity = 0.12 + Math.min(0.55, o.t * 0.6) + (awake ? 0.12 + (reduced ? 0 : Math.sin(time * 2 + o.k) * 0.06) : 0); o.bm.emissiveIntensity = 0.45 + Math.min(1.6, o.t * 1.6) + (awake ? 0.5 : 0); o.halo.material.opacity = 0.25 + Math.min(0.6, o.t * 0.6) + (awake ? 0.2 : 0) + NA * 0.15; o.halo.scale.setScalar(0.9 + Math.min(1, o.t) * 0.9); /* glows in its own colour, never washed out to white */ });
  /* the cave's lights */
  WG.crys.forEach((c) => { c.mat.emissiveIntensity = 0.6 + (reduced ? 0 : Math.sin(time * 1.1 + c.k * 1.7) * 0.25) + (WG.wake > 4.6 && WG.wake < 6 ? 0.8 : 0); });
  WG.jel.forEach((j) => { const h = j.userData.home, ph = j.userData.ph; j.position.set(h[0] + (reduced ? 0 : Math.sin(time * 0.3 + ph) * 0.8), h[1] + (reduced ? 0 : Math.sin(time * 0.7 + ph) * 0.25), h[2] + (reduced ? 0 : Math.cos(time * 0.25 + ph) * 0.6)); wgJellyPulse(j, time * 2.2 + ph); });
  if (WG.motes) { const P = WG.motes.geometry.attributes.position; if (!reduced) { for (let k = 0; k < P.count; k++) { let y = P.getY(k) + dt * (0.12 + (k % 5) * 0.03); if (y > 3.6) y = 0; P.setY(k, y); } P.needsUpdate = true; } WG.motes.material.opacity = 0.5 + 0.4 * (typeof nightAmt === 'number' ? nightAmt : 0); }
  if (WG.bub) WG.bub = WG.bub.filter((b) => { b.t += dt; b.m.position.y += dt * 0.7; b.m.position.x += Math.sin(b.t * 5) * dt * 0.1; b.m.scale.setScalar(0.6 + b.t * 0.5); b.m.material.opacity = 0.7 * (1 - b.t / 2); if (b.t > 2) { sc.remove(b.m); return false; } return true; });
  /* the place itself: weeds sway, the fall runs, light plays over floor and pool, fish leap */
  WG.uT.value = reduced ? 0 : time;
  if (!reduced) { WG.falls.forEach((f, k) => { f.material.map.offset.y = (time * (0.55 + k * 0.2)) % 1; }); WG.c1.material.map.offset.set(time * 0.035, time * 0.022); WG.c2.material.map.offset.set(-time * 0.027, time * 0.031); }
  WG.mist.forEach((m, k) => { const u = reduced ? 0.5 : (time * 0.5 + k / 3) % 1; m.scale.setScalar(1.1 + u * 1.3); m.material.opacity = 0.55 * (1 - u); m.position.y = 0.25 + u * 0.5; });
  WG.c1.material.opacity = 0.3 + NA * 0.14; WG.c2.material.opacity = 0.24 + NA * 0.12; WG.poolGlow.material.opacity = 0.05 + NA * 0.3 + (reduced ? 0 : Math.sin(time * 0.9) * 0.05) + (WG.wake > 4.6 ? 0.25 : 0);
  WG.shafts.forEach((m, k) => { m.material.opacity = (0.17 - NA * 0.11) * (1 + (reduced ? 0 : Math.sin(time * 0.6 + k * 1.9) * 0.35)); });
  if (WG.glowMat) WG.glowMat.emissiveIntensity = 0.7 + NA * 0.5 + (reduced ? 0 : Math.sin(time * 1.4) * 0.12);
  WG.deco.forEach((c, k) => { c.lid.rotation.x = -0.95 + (reduced ? 0 : Math.sin(time * 0.8 + k * 2) * 0.08); });
  if (!reduced) WG.fish.forEach((F) => { F.t += dt; if (F.t < 0) return; if (!F.m.visible) { /* pick a clear spot in the pool, away from the whale */
      for (let n = 0; n < 8; n++) { const x = A.cx - 5.4 + Math.random() * 6.6, z = A.cz - 1.4 + Math.random() * 6.8, a = Math.random() * 6.283, ex = x + Math.sin(a) * 1.5, ez = z + Math.cos(a) * 1.5; const clear = (px, pz) => walkSdf(px, pz) > 0.5 && [-3, -1.5, 0, 1.5, 2.6].every((d) => { const w = wgAt(d); return Math.hypot(px - w[0], pz - w[1]) > 2.1; });
        if (clear(x, z) && clear(ex, ez)) { F.x = x; F.z = z; F.a = a; F.m.visible = true; F.t = 0; wgFoamRing(x, z, 0.12, 0.7); if (WG.inside) Snd.play('pop', { gain: 0.1, f: 900 + F.k * 90 }); break; } } if (!F.m.visible) { F.t = -1; return; } }
    const u = F.t / 0.95; F.m.position.set(F.x + Math.sin(F.a) * 1.5 * u, -0.1 + Math.sin(u * Math.PI) * 0.95, F.z + Math.cos(F.a) * 1.5 * u); F.m.rotation.set(-Math.cos(u * Math.PI) * 1.0, F.a, 0, 'YXZ');
    if (u >= 1) { F.m.visible = false; F.t = -(2.5 + Math.random() * 5); wgFoamRing(F.m.position.x, F.m.position.z, 0.12, 0.9); } });
  /* flippers wave, the crab on its back scuttles about (and hops when the tail slaps) */
  U.fins.forEach((p) => { const sd = p.userData.sd, big = WG.wake > 1 && WG.wake < 4.6 ? 0.45 : WG.riding ? 0.3 : awake ? 0.14 : 0.05; p.rotation.z = sd * (-0.35 + (reduced ? 0 : Math.sin(time * (awake ? 1.7 : 0.7) + sd) * big)); });
  { const cr = U.crab, cu = cr.userData; cu.hop = Math.max(0, (cu.hop || 0) - dt * 1.3); const ph = time * 0.35; cr.position.x = reduced ? 0 : Math.sin(ph) * 0.3; cr.position.y = 0.93 - Math.abs(cr.position.x) * 0.12 + Math.sin(cu.hop * Math.PI) * 0.6; cr.rotation.y = reduced ? 0 : Math.cos(ph) > 0 ? 0 : Math.PI; cr.rotation.z = cu.hop ? cu.hop * 6.283 : 0; }
  wgGlimStep(dt); wgWakeStep(dt); wgConchStep(dt);
}
function wgBubble(x, z) { const m = new T.Mesh(WG.bubGeo || (WG.bubGeo = new T.SphereGeometry(0.09, 8, 6)), new T.MeshBasicMaterial({ color: '#e8fbff', transparent: true, opacity: 0.7, depthWrite: false })); m.position.set(x, 0.95, z); sc.add(m); (WG.bub = WG.bub || []).push({ m, t: 0 }); }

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
