/* ---------- the big island test: size and fill picker (Leon 2026-12-14) ----------
   Only with BIG (rules.js: isle.html?big=7x2, or a published test page with window.PIPS_BIG = 1). A small panel at the
   bottom left switches the island between 5, 7 and 9 areas across (60, 84, 108 m) and between three fills, and shows how
   long Pip takes to run across. A switch is a new map, so the island starts over. */
(function () {
  if (!BIG) return;
  const el = document.createElement('div'); el.id = 'bigPick';
  el.style.cssText = 'position:fixed;left:10px;bottom:10px;z-index:60;background:rgba(255,252,244,.94);border-radius:14px;padding:8px 10px;font:600 13px system-ui,sans-serif;color:#2b2b2b;box-shadow:0 2px 10px rgba(0,0,0,.2);display:flex;flex-direction:column;gap:6px';
  const row = (label, opts, cur, pick) => { const r = document.createElement('div'); r.style.cssText = 'display:flex;gap:5px;align-items:center';
    const l = document.createElement('span'); l.textContent = label; l.style.cssText = 'width:42px;color:#555'; r.appendChild(l);
    opts.forEach(([v, t]) => { const b = document.createElement('button'); b.textContent = t;
      b.style.cssText = 'border:0;border-radius:9px;padding:6px 9px;font:600 13px system-ui;cursor:pointer;min-height:32px;' + (v === cur ? 'background:#2f7d5b;color:#fff' : 'background:#e9e4d6;color:#333');
      b.onclick = (e) => { e.stopPropagation(); pick(v); }; r.appendChild(b); }); el.appendChild(r); };
  const go = (n, d) => { try { localStorage.setItem('pip-isle-big-as2', JSON.stringify({ n, d })); } catch (e) {}
    if (/[?&]big=/.test(location.search)) location.search = location.search.replace(/big=[\dx]+/, 'big=' + n + 'x' + d); else location.reload(); };
  row('Size', [[5, '5×5'], [7, '7×7'], [8, '8×8'], [9, '9×9']], BIG.n, (n) => go(n, BIG.d));
  row('Fill', [[1, 'today'], [2, 'fuller'], [3, 'lush']], BIG.d, (d) => go(BIG.n, d));
  const tp = (x, z) => { pip.position.set(x, 0, z); target.set(x, 0, z); camFocus.set(x, 0, z); }; /* the frost test: hop between the big island's camp and Frost Peaks' camp */
  row('Go', [['home', 'home camp'], ['frost', 'Frost Peaks']], '', (v) => { if (v === 'home') tp(0.5, 2.5); else tp(63.5, 3.0); });
  const info = document.createElement('div'); info.style.cssText = 'font-weight:500;color:#444;font-size:12px'; el.appendChild(info);
  const show = () => { const m = BIG.n * 3 * GS, s = typeof speed === 'function' && typeof state !== 'undefined' && state ? speed() : 3.2; info.textContent = m + ' m across · run across ≈ ' + Math.round(m / s) + ' s'; };
  ['pointerdown', 'touchstart', 'mousedown'].forEach((k) => el.addEventListener(k, (e) => e.stopPropagation()));
  document.body.appendChild(el); show(); setInterval(show, 3000);
})();
