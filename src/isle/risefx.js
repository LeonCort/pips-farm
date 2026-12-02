/* A new square coming up out of the sea (Leon, 2026-11-30): it should feel like discovering a place, not a jolt.
   1. Fog: a bank of mist lies over every square that has a buy sign. Paying thins it and pushes it apart, piece by piece;
      when the square rises, what is left drifts off and fades. You find the place, the camera does not show it to you.
   2. Camera: while the land rises the camera eases back a little and leans toward it, then comes back to Pip. Kept small
      on purpose. Both can be switched off in the settings page (Dimma över ny mark / Kameran backar vid ny mark), so they
      can be tried with and without. */
const RFX = { opt: { fog: true, cam: true }, banks: new Map(), tex: null, k: 0, hold: 0, cv: new T.Vector3(), ax: 0, az: 0 };
try { const o = JSON.parse(localStorage.getItem('pips-rise-fx') || 'null'); if (o) { RFX.opt.fog = o.fog !== false; RFX.opt.cam = o.cam !== false; } } catch (e) {}
function riseOpt(k) { RFX.opt[k] = !RFX.opt[k]; try { localStorage.setItem('pips-rise-fx', JSON.stringify(RFX.opt)); } catch (e) {} if (k === 'fog' && !RFX.opt.fog) RFX.banks.forEach((b) => { b.gone = 1; }); }
/* one soft round puff, shared by all the mist */
function rfxTex() {
  if (RFX.tex) return RFX.tex;
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 4, 64, 64, 62);
  g.addColorStop(0, 'rgba(255,255,255,0.95)'); g.addColorStop(0.45, 'rgba(250,252,255,0.55)'); g.addColorStop(1, 'rgba(240,246,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  RFX.tex = new T.CanvasTexture(c); return RFX.tex;
}
function rfxBank(s) {
  const A = s.A, n = gfxLow ? 6 : 11, half = areaHalf(A), mat = new T.SpriteMaterial({ map: rfxTex(), color: '#eef3f8', transparent: true, depthWrite: false, opacity: 0 }), P = [];
  for (let k = 0; k < n; k++) { const sd = AREAS.indexOf(A) * 31 + k, x = A.cx + (hash(sd, 1) - 0.5) * half * 1.7, z = A.cz + (hash(sd, 2) - 0.5) * half * 1.7, sc0 = 4.2 + hash(sd, 3) * 2.6;
    const sp = new T.Sprite(mat); sp.scale.set(sc0 * 1.5, sc0 * 0.8, 1); sp.renderOrder = 3; sc.add(sp);
    const dx = x - A.cx, dz = z - A.cz, l = Math.hypot(dx, dz) || 1; P.push({ sp, x, z, y: 0.5 + hash(sd, 4) * 0.9, ux: dx / l, uz: dz / l, ph: hash(sd, 5) * 6.28, sc0 }); }
  return { s, A, mat, P, f: 0, show: 0, gone: 0, t: 0 };
}
function rfxPaid(s) { const c = signCost(s); let need = 0, got = 0; Object.keys(c).forEach((t) => { need += c[t] || 0; got += Math.min(c[t] || 0, paidN(s, t) + (s.fly[t] || 0) * 0.5); }); return need ? got / need : 0; }
function riseFxStep(dt) {
  /* fog banks follow the area signs */
  if (RFX.opt.fog && !inCave) signs.forEach((s) => { if (s.kind === 'area' && s.A && !s.A.cave && !s.A.secret && !RFX.banks.has(s.key)) RFX.banks.set(s.key, rfxBank(s)); });
  RFX.banks.forEach((b, key) => {
    if (!b.gone && !signs.includes(b.s)) b.gone = HAS[b.A.id] ? 2 : 1; /* bought: drifts away; else (a reload of the signs) just fades */
    if (inCave && !b.gone) b.gone = 1;
    if (b.gone) b.t += dt; else { b.f += (rfxPaid(b.s) - b.f) * Math.min(1, dt * 3); b.show = Math.min(1, b.show + dt * 0.8); }
    const away = b.gone === 2 ? b.t : 0, fade = b.gone ? clamp(1 - b.t / (b.gone === 2 ? 2.6 : 0.8), 0, 1) : 1;
    b.mat.opacity = 0.62 * b.show * (1 - 0.6 * b.f) * fade;
    b.P.forEach((q) => { const push = b.f * 2.2 + away * away * 1.6 + away * 2.5, w = reduced ? 0 : Math.sin(time * 0.35 + q.ph) * 0.5, x = q.x + q.ux * push + w, z = q.z + q.uz * push + Math.cos(time * 0.3 + q.ph) * 0.4;
      q.sp.position.set(x, q.y + away * 0.6 - (typeof curveDrop === 'function' ? curveDrop(x, z) : 0), z); const sc1 = q.sc0 * (1 - 0.25 * b.f + away * 0.2); q.sp.scale.set(sc1 * 1.5, sc1 * 0.8, 1); });
    if (fade <= 0) { b.P.forEach((q) => sc.remove(q.sp)); b.mat.dispose(); RFX.banks.delete(key); }
  });
  /* the camera: eases back while land rises, holds a moment after, then comes home */
  const R = rising, on = RFX.opt.cam && !inCave && R && R.area && !(AREAS.find((a) => a.id === R.area) || {}).cave;
  if (on) { RFX.hold = 0.9; RFX.ax = R.cx; RFX.az = R.cz; } else RFX.hold = Math.max(0, RFX.hold - dt);
  RFX.k = clamp(RFX.k + ((on || RFX.hold > 0) && RFX.opt.cam ? dt / 0.8 : -dt / 0.9), 0, 1);
}
/* the point the camera looks at instead of Pip (gold.js camCut), with a zoom; null when it is just Pip */
function riseCut() {
  if (RFX.k <= 0) return null; const e = RFX.k * RFX.k * (3 - 2 * RFX.k), p = pip.position;
  RFX.cv.set(p.x + (RFX.ax - p.x) * 0.3 * e, 0, p.z + (RFX.az - p.z) * 0.3 * e); RFX.cv.zoom = 1 + 0.22 * e; return RFX.cv;
}
