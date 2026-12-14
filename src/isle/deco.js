/* ---------- decor on the plot grid (Leon 2026-12-13 evening, step 6: "tailor it, build it exactly where you want";
   "light Minecraft"; free building once the story is done) ----------
   The town ring by the friends board also offers decor, as many times as the player likes: a flower garden, a pond with
   lilies, a little orchard, a picnic spot, a stone statue. Buying one turns the free plots into rings with its picture
   (lots.js, after any friend or pet who is still choosing); standing on one puts it there. Decor takes its plot, so
   homes and their yards keep their room, and nothing grows back on it. Once every friend is home and every wonder
   stands (loopAllDone), decor is free: the island is the player's to dress up.
   Saved as state.isle.deco = [[kind, i, j], ...]; DCR.placing = the kind bought but not yet put down (saved too). */
const DECO_KIND = {
  flowers: { cost: { berry: 6, coin: 6 } },
  pond: { cost: { stone: 16, coin: 12 } },
  grove: { cost: { log: 12, berry: 8, coin: 10 } },
  picnic: { cost: { log: 14, coin: 10 } },
  statue: { cost: { stone: 30, crystal: 2, coin: 20 } }
};
const DCR = { m: [], free: null };
const decoS = () => state.isle.deco || (state.isle.deco = []);
Object.keys(DECO_KIND).forEach((k) => { BLD['deco_' + k] = { max: 999, cost: [null].concat(Array(999).fill(DECO_KIND[k].cost)), pic: Array(1000).fill('deco_' + k), zero: true, deco: k }; });
/* the cards (town.js townSpotKeys adds these); free after the ending */
function decoKeys() {
  const free = typeof loopAllDone === 'function' && loopAllDone(); if (free !== DCR.free) { DCR.free = free; Object.keys(DECO_KIND).forEach((k) => { BLD['deco_' + k].cost = [null].concat(Array(999).fill(free ? {} : DECO_KIND[k].cost)); }); }
  return state.isle.decoPlacing ? [] : Object.keys(DECO_KIND).map((k) => 'deco_' + k);
}
/* bought (build.js bldUp): now the plots glow for it */
function decoBought(k) { state.isle.decoPlacing = BLD[k].deco; save(); if (typeof planOpen === 'function') setTimeout(() => planOpen('deco'), 400); } /* placed in the plan view (plan.js) */
function decoPlace(kind, i, j) {
  const [x, z] = [i * GS, j * GS]; decoS().push([kind, i, j]); delete state.isle.decoPlacing; save();
  for (let k = nodes.length - 1; k >= 0; k--) { const n = nodes[k]; if (Math.abs(n.x - x) < 2.1 && Math.abs(n.z - z) < 2.1) { burst(n.x, 0.6, n.z, 6); sc.remove(n.g); nodes.splice(k, 1); } }
  decoMesh(decoS().length - 1, true); LOTS.key = ''; Snd.play('success', { gain: 0.45, f: 'E6' }); Snd.play('sparkle', { gain: 0.35 }, 0.1);
}
/* nothing grows back on decor */
ISLE_KEEPS.push((a, x, z) => a.id[0] === 'h' && !!state.isle && (state.isle.deco || []).some(([k, i, j]) => Math.abs(x - i * GS) < 2.2 && Math.abs(z - j * GS) < 2.2));
function decoMesh(n, anim) {
  const [kind, i, j] = decoS()[n], x = i * GS, z = j * GS, g = new T.Group(), L = []; let q; g.position.set(x, 0, z); sc.add(g); DCR.m[n] = g; const S = 8000 + n * 40;
  if (kind === 'flowers') { /* a round bed edged with stones, flowers in rings of colour */
    for (let k = 0; k < 18; k++) { const a = k / 18 * 6.283; q = ico(0.16, 0, S + k); q.scale(1, 0.6, 1); q.translate(Math.cos(a) * 1.45, 0.06, Math.sin(a) * 1.45); L.push(fac(q, (cx, cy, cz, v) => tone('#b7ae9c', v + k, 0.35), S + k)); }
    q = new T.CircleGeometry(1.35, 20); q.rotateX(-Math.PI / 2); q.translate(0, 0.03, 0); L.push(fac(q, (cx, cy, cz, v) => tone('#6b4a3c', v, 0.25), S + 19));
    for (let k = 0; k < 26; k++) { const r = k < 8 ? 0.45 : k < 18 ? 0.85 : 1.15, a = k * 2.4, fx = Math.cos(a) * r * (0.8 + (k % 3) * 0.1), fz = Math.sin(a) * r * (0.8 + (k % 3) * 0.1);
      q = new T.CylinderGeometry(0.015, 0.02, 0.32, 4); q.translate(fx, 0.18, fz); L.push(fac(q, '#4f7d34', S + 20));
      q = ico(0.1, 1, S + 21 + k); q.scale(1, 0.55, 1); q.translate(fx, 0.36, fz); L.push(fac(q, ['#f29ab8', '#f6d24a', '#e9684a', '#fffbf4', '#b48ad8'][(r * 3 | 0) % 5], S + 21 + (k % 9))); } }
  if (kind === 'pond') { /* a pond with a stone rim, lily pads and a frog's stone */
    for (let k = 0; k < 22; k++) { const a = k / 22 * 6.283; q = ico(0.2, 0, S + k); q.scale(1.2, 0.55, 1); q.translate(Math.cos(a) * 1.5, 0.08, Math.sin(a) * 1.3); L.push(fac(q, (cx, cy, cz, v) => tone('#a39b8c', v + k, 0.35), S + k)); }
    q = new T.CircleGeometry(1.42, 24); q.scale(1, 0.88, 1); q.rotateX(-Math.PI / 2); q.translate(0, 0.07, 0); L.push(fac(q, (cx, cy, cz, v) => tone('#4fa9c4', v, 0.15), S + 23));
    [[-0.5, 0.3], [0.4, -0.4], [0.6, 0.45]].forEach(([a, b], k) => { q = new T.CircleGeometry(0.22, 10, 0.4, 5.6); q.rotateX(-Math.PI / 2); q.translate(a, 0.09, b); L.push(fac(q, '#5f9a3c', S + 24 + k)); });
    q = ico(0.08, 1, S + 28); q.translate(0.6, 0.12, 0.45); L.push(fac(q, '#f29ab8', S + 28)); }
  if (kind === 'grove') { /* three little fruit trees on a patch of clover */
    [[-0.9, -0.6], [0.95, -0.4], [0, 0.85]].forEach(([a, b], k) => { q = new T.CylinderGeometry(0.07, 0.1, 0.9, 6); q.translate(a, 0.45, b); L.push(fac(q, '#7a5232', S + k));
      q = ico(0.55, 1, S + 4 + k, 0.06); q.translate(a, 1.15, b); L.push(fac(q, (cx, cy, cz, v) => tone('#5f9a3c', v, 0.35), S + 4 + k));
      for (let f = 0; f < 5; f++) { const an = f * 1.3 + k; q = ico(0.07, 1, S + 10 + f); q.translate(a + Math.cos(an) * 0.56, 1.0 + (f % 2) * 0.22, b + Math.sin(an) * 0.56); L.push(fac(q, k === 1 ? '#f2c23c' : '#e04a3a', S + 10 + f)); } }); }
  if (kind === 'picnic') { /* a checked blanket, a basket, a small table and two stools */
    q = new T.BoxGeometry(1.8, 0.03, 1.4, 6, 1, 5); q.translate(-0.3, 0.02, 0.2); L.push(fac(q, (cx, cy, cz, v) => new T.Color(((Math.floor((cx + 1.2) * 3.3) + Math.floor((cz + 0.5) * 3.3)) % 2) ? '#e04a3a' : '#fff6e4'), S));
    q = new T.CylinderGeometry(0.2, 0.17, 0.22, 10); q.translate(-0.5, 0.13, 0.3); L.push(fac(q, (cx, cy, cz, v) => tone('#c99158', v, 0.35), S + 1));
    q = new T.TorusGeometry(0.15, 0.02, 4, 10, Math.PI); q.translate(-0.5, 0.24, 0.3); L.push(fac(q, '#8a5f3c', S + 2));
    q = new T.CylinderGeometry(0.42, 0.42, 0.06, 12); q.translate(1.0, 0.55, -0.4); L.push(fac(q, '#b9824c', S + 3)); q = new T.CylinderGeometry(0.06, 0.08, 0.55, 6); q.translate(1.0, 0.27, -0.4); L.push(fac(q, '#8a5f3c', S + 4));
    [[1.6, -0.4], [0.4, -0.4]].forEach(([a, b], k) => { q = new T.CylinderGeometry(0.18, 0.18, 0.06, 10); q.translate(a, 0.32, b); L.push(fac(q, '#a8774f', S + 5 + k)); q = new T.CylinderGeometry(0.05, 0.06, 0.32, 6); q.translate(a, 0.16, b); L.push(fac(q, '#7a5232', S + 7 + k)); });
    q = ico(0.08, 1, S + 9); q.translate(1.0, 0.65, -0.4); L.push(fac(q, '#e04a3a', S + 9)); }
  if (kind === 'statue') { /* a stone friend on a plinth: Pip, with the hat */
    kitStone(L, 0.9, 0.5, 0.9, 0, 0, 0, S, { ch: 0.1, bl: 0.3 });
    q = new T.SphereGeometry(0.32, 12, 9); q.scale(1, 1.1, 0.9); q.translate(0, 0.86, 0); L.push(fac(q, (cx, cy, cz, v) => tone('#c9c0ae', v, 0.2), S + 1));
    q = new T.SphereGeometry(0.26, 12, 9); q.translate(0, 1.35, 0); L.push(fac(q, (cx, cy, cz, v) => tone('#d3cab8', v, 0.2), S + 2));
    q = new T.SphereGeometry(0.27, 12, 8, 0, 6.283, 0, 1.4); q.translate(0, 1.4, 0); L.push(fac(q, (cx, cy, cz, v) => tone('#bdb3a0', v, 0.2), S + 3));
    q = new T.SphereGeometry(0.07, 8, 6); q.translate(0, 1.7, 0); L.push(fac(q, '#bdb3a0', S + 4));
    q = new T.CylinderGeometry(0.42, 0.42, 0.04, 14); q.translate(0, 0.52, 0); L.push(fac(q, '#a39b8c', S + 5)); }
  merged(L.map((p) => (p.index ? p.toNonIndexed() : p)), MAT, g); lookFoot(x, z, 1.6, 1.6);
  if (anim) { g.scale.setScalar(0.01); DCR.pop = { g, t: 0 }; burst(x, 1.0, z, 16); }
}
function decoStep(dt) {
  if (!state.isle) return; if (!DCR.loaded) { DCR.loaded = 1; decoS().forEach((d, n) => decoMesh(n, false)); }
  if (DCR.pop) { DCR.pop.t += dt; const u = Math.min(1, DCR.pop.t / 0.5); DCR.pop.g.scale.setScalar(Math.max(0.01, u < 1 ? u * 1.12 : 1)); if (u >= 1) DCR.pop = null; }
  /* Pip walks round the pond, the statue and the trees */
  const pp = pip.position; decoS().forEach(([kind, i, j]) => { const x = i * GS, z = j * GS, r = kind === 'pond' ? 1.5 : kind === 'statue' ? 0.6 : 0; if (!r) return;
    const dx = pp.x - x, dz = pp.z - z, d = Math.hypot(dx, dz); if (d < r && d > 1e-4) { pp.x = x + dx / d * r; pp.z = z + dz / d * r; } });
}
ISLE_STEPS.push(decoStep);
['flowers', 'pond', 'grove', 'picnic', 'statue'].forEach((k) => { ISLE_ICON['deco_' + k] = (x) => {
  const f = (c) => { x.fillStyle = c; x.fill(); x.stroke(); };
  if (k === 'flowers') { [[-10, 4, '#f29ab8'], [8, 2, '#f6d24a'], [0, -8, '#e9684a'], [-2, 10, '#b48ad8']].forEach(([a, b, c]) => { for (let q = 0; q < 5; q++) { const an = q / 5 * 6.283; x.beginPath(); x.arc(a + Math.cos(an) * 5, b + Math.sin(an) * 5, 3.5, 0, 7); f(c); } x.beginPath(); x.arc(a, b, 3, 0, 7); f('#fff6e4'); }); }
  if (k === 'pond') { x.beginPath(); x.ellipse(0, 4, 20, 13, 0, 0, 7); f('#4fa9c4'); x.beginPath(); x.arc(-6, 2, 5, 0.5, 5.8); x.closePath(); f('#5f9a3c'); x.beginPath(); x.arc(8, 8, 4, 0.5, 5.8); x.closePath(); f('#5f9a3c'); }
  if (k === 'grove') { [[-10, 2], [10, 2], [0, -6]].forEach(([a, b]) => { x.beginPath(); x.rect(a - 2, b + 6, 4, 10); f('#7a5232'); x.beginPath(); x.arc(a, b, 9, 0, 7); f('#5f9a3c'); x.beginPath(); x.arc(a + 3, b + 2, 2.5, 0, 7); f('#e04a3a'); }); }
  if (k === 'picnic') { x.beginPath(); x.moveTo(-20, 10); x.lineTo(20, 10); x.lineTo(14, -4); x.lineTo(-14, -4); x.closePath(); f('#e04a3a'); x.fillStyle = '#fff6e4'; for (let q = 0; q < 4; q++) x.fillRect(-12 + q * 7, -2 + (q % 2) * 5, 5, 5); x.beginPath(); x.rect(-6, -14, 12, 10); f('#c99158'); }
  if (k === 'statue') { x.beginPath(); x.rect(-12, 8, 24, 12); f('#b7ae9c'); x.beginPath(); x.ellipse(0, -2, 9, 11, 0, 0, 7); f('#c9c0ae'); x.beginPath(); x.arc(0, -15, 7, 0, 7); f('#d3cab8'); x.beginPath(); x.arc(0, -17, 7.5, Math.PI, 0); x.closePath(); f('#bdb3a0'); }
}; });
