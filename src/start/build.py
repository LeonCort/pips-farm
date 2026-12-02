"""Builds the start page (repo index.html): wooden signs over a dusk backdrop. A title board, a signpost with one plank per pick, a settings token.
python3 build.py <out.html>"""
import os, sys
here = os.path.dirname(os.path.abspath(__file__))
r = lambda f: open(os.path.join(here, f)).read()
shop, farm = r('icons.txt').split('\n')[:2]
FARMJS = farm.replace("'", "\\'")
head = r('../engine/head.part')
ART = os.path.join(here, '..', '..', 'art')
art = lambda n: '<img src="art/' + n + '" alt="">' if os.path.exists(os.path.join(ART, n)) else ''
page = head + '''<title>Pips gård</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fredoka:wght@500;600;700&display=swap">
<style>
html, body { margin: 0; height: 100%; background: #1a2045; }
''' + r('../engine/boot/boot.css') + '''
</style>
</head>
<body>
<div id="boot" class="isStart"><div class="bg night">''' + art('night.jpg') + '''</div><div class="bg dusk">''' + art('start.jpg') + '''</div></div>
<script>
(function () {
  var FARM = \'''' + FARMJS + '''\';
  var el = document.getElementById('boot');
  var v = ''; try { v = localStorage.getItem('pipsVer') || ''; } catch (e) {}
  var q = v ? '?v=' + encodeURIComponent(v) : '';
  var KEY = 'pip-farm-care-v1', has = false;
  try { var sv = JSON.parse(localStorage.getItem(KEY) || 'null'); has = !!(sv && sv.v === 1); } catch (e) {}
  var PLAY = '<span class="go"><svg viewBox="0 0 48 48" aria-hidden="true"><path d="M17 10 L39 24 L17 38 Z" fill="#fff6e4" stroke="#22303c" stroke-width="4" stroke-linejoin="round"/></svg></span>';
  var TITLE = '<svg viewBox="0 0 760 240" role="img" aria-label="Pips g\u00e5rd"><defs><linearGradient id="bTi" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffaf0"/><stop offset="0.6" stop-color="#ffe9b0"/><stop offset="1" stop-color="#f6c76a"/></linearGradient>'
    + '<path id="bArc" d="M70 200 Q380 40 690 200"/></defs>'
    + '<g font-family="Fredoka, \\'Trebuchet MS\\', system-ui, sans-serif" font-weight="700" font-size="124" text-anchor="middle" letter-spacing="2">'
    + '<text fill="#22303c" stroke="#22303c" stroke-width="22" stroke-linejoin="round" transform="translate(0 10)"><textPath href="#bArc" startOffset="50%">Pips g\u00e5rd</textPath></text>'
    + '<text fill="url(#bTi)" stroke="#22303c" stroke-width="14" stroke-linejoin="round" paint-order="stroke"><textPath href="#bArc" startOffset="50%">Pips g\u00e5rd</textPath></text></g>'
    + '<g stroke="#22303c" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><path d="M380 92 V62" fill="none"/><path d="M380 72 C364 70 356 56 360 46 C372 48 380 58 380 72 Z" fill="#74a857"/><path d="M380 66 C392 60 404 46 400 36 C388 38 380 50 380 66 Z" fill="#8fc46a"/></g>'
    + '<path d="M694 70 C676 58 676 44 686 42 C690 41 693 44 694 47 C695 44 698 41 702 42 C712 44 712 58 694 70 Z" fill="#e9684a" stroke="#22303c" stroke-width="4" stroke-linejoin="round"/>'
    + '<g fill="#fff1b8"><path d="M78 70 l4 10 l10 4 l-10 4 l-4 10 l-4 -10 l-10 -4 l10 -4 z"/><path d="M640 18 l3 7 l7 3 l-7 3 l-3 7 l-3 -7 l-7 -3 l7 -3 z"/></g></svg>';
  var COG = '<svg viewBox="0 0 48 48" aria-hidden="true" fill="none" stroke="#fffaf0" stroke-width="4.5" stroke-linecap="round"><circle cx="24" cy="24" r="7"/><path d="M24 5v6M24 37v6M5 24h6M37 24h6M10.6 10.6l4.2 4.2M33.2 33.2l4.2 4.2M10.6 37.4l4.2-4.2M33.2 14.8l4.2-4.2"/></svg>';
  var SPROUT = '<svg viewBox="0 0 120 100" aria-hidden="true"><g stroke="#22303c" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><path d="M22 84 C30 66 90 66 98 84 Z" fill="#8a6a4e"/><path d="M60 72 V40" fill="none"/><path d="M60 52 C42 50 32 34 36 22 C50 24 60 36 60 52 Z" fill="#74a857"/><path d="M60 44 C74 38 88 22 84 10 C70 12 60 26 60 44 Z" fill="#8fc46a"/></g><g fill="#f2c14a" stroke="#22303c" stroke-width="2.5" stroke-linejoin="round"><path d="M96 34 l3 7 l7 3 l-7 3 l-3 7 l-3 -7 l-7 -3 l7 -3 z"/><path d="M24 30 l2.5 5.5 l5.5 2.5 l-5.5 2.5 l-2.5 5.5 l-2.5 -5.5 l-5.5 -2.5 l5.5 -2.5 z"/></g></svg>';
  /* the sandbox: a rainbow over a pig, a cow and a hen, the whole farm there to play with */
  var RAINBOW = '<svg viewBox="0 0 120 100" aria-hidden="true"><g fill="none" stroke-linecap="round" stroke-width="7"><path d="M14 66 A46 46 0 0 1 106 66" stroke="#e9684a"/><path d="M21 66 A39 39 0 0 1 99 66" stroke="#f2c14a"/><path d="M28 66 A32 32 0 0 1 92 66" stroke="#74a857"/><path d="M35 66 A25 25 0 0 1 85 66" stroke="#5a9fc4"/></g>'
    + '<g stroke="#22303c" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">'
    + '<path d="M44 60 L40 50 L50 55 Z M76 60 L80 50 L70 55 Z" fill="#f6b8c8"/><ellipse cx="60" cy="72" rx="20" ry="17" fill="#f6b8c8"/><ellipse cx="60" cy="78" rx="9" ry="6.5" fill="#f19aae"/>'
    + '<path d="M14 64 L8 58 M30 64 L36 58" /><ellipse cx="22" cy="76" rx="14" ry="13" fill="#fffaf0"/><path d="M14 70 Q18 64 24 68 Q22 74 16 74 Z" fill="#3a2e2a"/><ellipse cx="22" cy="84" rx="9" ry="5.5" fill="#f3c7a6"/>'
    + '<path d="M95 61 Q98 54 102 60 Q106 55 106 63" fill="#e9684a"/><circle cx="98" cy="76" r="13" fill="#fffaf0"/><path d="M108 75 L117 78 L108 81 Z" fill="#f2c14a"/></g>'
    + '<g fill="#22303c"><circle cx="53" cy="68" r="2.4"/><circle cx="67" cy="68" r="2.4"/><circle cx="57" cy="78" r="1.8"/><circle cx="63" cy="78" r="1.8"/><circle cx="18" cy="76" r="2.2"/><circle cx="27" cy="76" r="2.2"/><circle cx="101" cy="73" r="2.2"/></g>'
    + '<g fill="#f2c14a" stroke="#22303c" stroke-width="2.5" stroke-linejoin="round"><path d="M60 6 l3 7 l7 3 l-7 3 l-3 7 l-3 -7 l-7 -3 l7 -3 z"/></g></svg>';
  /* the open island: islands of every kind (meadow, stone, snow, beach, volcano) round the camp tent, all lit by a big star */
  var ISLES = '<svg viewBox="0 0 120 100" aria-hidden="true"><ellipse cx="60" cy="62" rx="56" ry="34" fill="#5a9fc4"/><g stroke="#22303c" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">'
    + '<path d="M38 62 C36 50 52 44 62 46 C76 46 86 52 82 64 C78 74 46 76 38 62 Z" fill="#8fc46a"/>'
    + '<path d="M10 52 C10 44 24 42 30 46 C34 52 28 58 18 58 C12 58 10 56 10 52 Z" fill="#cfe0f6"/>'
    + '<path d="M88 44 C88 36 104 34 110 42 C112 50 100 54 94 52 C90 51 88 48 88 44 Z" fill="#a9a79c"/>'
    + '<path d="M14 76 C14 70 28 68 34 72 C36 78 28 82 20 82 C16 82 14 80 14 76 Z" fill="#f6e7bd"/>'
    + '<path d="M86 78 C86 72 98 70 104 74 C108 80 100 86 92 85 C88 84 86 82 86 78 Z" fill="#4a403a"/><path d="M92 76 L96 66 L100 76 Z" fill="#e9684a"/>'
    + '<path d="M50 62 L58 48 L66 62 Z" fill="#e9684a"/><path d="M56 62 L58 56 L60 62 Z" fill="#7a3a2a"/><path d="M98 44 L102 34 L106 44 Z" fill="#fffaf0"/><path d="M18 50 L22 40 L26 50 Z" fill="#74a857"/></g>'
    + '<g fill="#f2c14a" stroke="#22303c" stroke-width="2.5" stroke-linejoin="round"><path d="M60 4 l4 9 l9 4 l-9 4 l-4 9 l-4 -9 l-9 -4 l9 -4 z"/><path d="M28 18 l2.5 5 l5 2.5 l-5 2.5 l-2.5 5 l-2.5 -5 l-5 -2.5 l5 -2.5 z"/><path d="M92 16 l2.5 5 l5 2.5 l-5 2.5 l-2.5 5 l-2.5 -5 l-5 -2.5 l5 -2.5 z"/></g></svg>';
  var RING = '<svg class="ring" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46" fill="none" stroke="#e9684a" stroke-width="7" stroke-linecap="round" stroke-dasharray="0 999" transform="rotate(-90 50 50)"/></svg>';
  /* "Fortsätt" goes back to where the main game was last played: the farm or the island (engine/core.js writes pips-last).
     Sandlåda and Hela ön keep their own saves and buttons, so the real game is always one tap away. */
  var last = ''; try { last = localStorage.getItem('pips-last') || ''; } catch (e) {}
  if (last !== 'isle.html') last = 'bondgard.html';
  if (last === 'isle.html') has = true;
  var lastQ = last + q, lastPic = last === 'isle.html' ? ISLES : FARM;
  var sub = v ? '&v=' + encodeURIComponent(v) : '';
  function plank(cls, go, href, label, pic, text, extra) { return '<a class="plank wood ' + cls + '" data-go="' + go + '" href="' + href + '" aria-label="' + label + '"><span class="disc">' + pic + (extra || '') + '</span><span class="t">' + text + '</span>' + (cls.indexOf('main') >= 0 ? PLAY : '') + '</a>'; }
  var list = has
    ? [plank('main', 'go', lastQ, 'Fortsätt spela', lastPic, 'Fortsätt'), ['hold', 'new', 'bondgard.html' + q, 'Nytt spel: håll inne', SPROUT, 'Nytt spel', RING]]
    : [plank('main', 'new', 'bondgard.html' + q, 'Nytt spel', SPROUT, 'Nytt spel')];
  /* the sandbox and the whole island have their own saves, so they never touch the main game above */
  list.push(['', 'go', 'bondgard.html?sandbox=1' + sub, 'Sandlåda: allt är redan köpt', RAINBOW, 'Sandlåda']);
  list.push(['', 'go', 'isle.html?open=1' + sub, 'Hela ön: alla öar är redan öppna', ISLES, 'Hela ön']);
  var picks = list[0], n = 0;
  list.slice(1).forEach(function (p) { n++; picks += plank('p' + n + (p[0] ? ' ' + p[0] : ''), p[1], p[2], p[3], p[4], p[5], p[6]); });

  /* settings: pictures only. Graphics light / full / ultra (the game reads pips-gfx), full screen, look for a new version. */
  var G1 = '<svg viewBox="0 0 48 48" aria-hidden="true" stroke="#22303c" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"><path d="M24 42 V26" fill="none"/><path d="M24 32 C14 31 9 22 11 15 C19 16 24 23 24 32 Z" fill="#74a857"/><path d="M24 27 C32 24 39 15 37 8 C29 9 24 17 24 27 Z" fill="#8fc46a"/></svg>';
  var G2 = '<svg viewBox="0 0 48 48" aria-hidden="true" stroke="#22303c" stroke-width="3" stroke-linejoin="round"><path d="M21 44 V30 H27 V44 Z" fill="#7d5e4e"/><circle cx="24" cy="19" r="14" fill="#8fc46a"/></svg>';
  var G3 = '<svg viewBox="0 0 48 48" aria-hidden="true" stroke="#22303c" stroke-width="3" stroke-linejoin="round"><path d="M19 44 V32 H25 V44 Z" fill="#7d5e4e"/><circle cx="22" cy="22" r="13" fill="#8fc46a"/><g fill="#f2c14a" stroke-width="2"><path d="M39 4 l2.5 5.5 l5.5 2.5 l-5.500 2.500 l-2.500 5.500 l-2.500 -5.500 l-5.500 -2.500 l5.500 -2.500 z"/><path d="M40 28 l2 4 l4 2 l-4 2 l-2 4 l-2 -4 l-4 -2 l4 -2 z"/><path d="M8 3 l2 4 l4 2 l-4 2 l-2 4 l-2 -4 l-4 -2 l4 -2 z"/></g></svg>';
  var FULL = '<svg viewBox="0 0 48 48" aria-hidden="true" fill="none" stroke="#22303c" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><path d="M8 18 V8 H18 M30 8 H40 V18 M40 30 V40 H30 M18 40 H8 V30"/></svg>';
  var UPD = '<svg viewBox="0 0 48 48" aria-hidden="true" fill="none" stroke="#22303c" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><path d="M40 24 A16 16 0 1 1 34 11.500"/><path d="M36 3 V13 H26"/></svg>';
  var OK = '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M10 25 L20 35 L38 13" fill="none" stroke="#fff6e4" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var panel = '<div class="scrim"></div><div class="panel wood" role="dialog" aria-label="Inställningar" aria-hidden="true"><i class="rope l"></i><i class="rope r"></i><h2>Grafik</h2>'
    + '<div class="row"><button type="button" data-gfx="low" aria-label="Grafik: lätt">' + G1 + '</button><button type="button" data-gfx="full" aria-label="Grafik: vanlig">' + G2 + '</button><button type="button" data-gfx="ultra" aria-label="Grafik: finast">' + G3 + '</button></div>'
    + '<div class="row"><button type="button" class="small" data-do="full" aria-label="Helskärm" hidden>' + FULL + '</button><button type="button" class="small" data-do="upd" aria-label="Sök uppdatering" hidden>' + UPD + '</button><button type="button" class="small ok" data-do="close" aria-label="Klar">' + OK + '</button></div></div>';

  el.insertAdjacentHTML('beforeend', '<div class="stage"><div class="titleB"><div class="sw"><i class="rope l"></i><i class="rope r"></i><div class="board wood">' + TITLE + '</div></div></div>'
    + '<button type="button" class="cog wood" aria-label="Inställningar"><i class="rope"></i>' + COG + '</button>'
    + '<nav class="postW"><i class="post"></i>' + picks + '</nav>' + panel + '</div>');

  var going = false;
  /* a pick was pressed: the signpost sinks into the ground, the title is pulled up and the evening turns to night; then the game opens and its signs pop up */
  function go(a) {
    if (going) return; going = true;
    if (a.dataset.go === 'new') { try { localStorage.removeItem(KEY); localStorage.removeItem('pips-delivery'); localStorage.removeItem('pips-last'); } catch (e) {} }
    a.classList.add('press');
    setTimeout(function () { el.classList.add('leave', 'toNight'); }, 140);
    setTimeout(function () { location.href = a.href; }, 1050);
  }
  el.querySelectorAll('.plank').forEach(function (a) {
    if (!a.classList.contains('hold')) { a.addEventListener('click', function (e) { e.preventDefault(); go(a); }); return; }
    /* starting over wipes the farm, so it needs a 2 second hold while a ring fills */
    var arc = a.querySelector('.ring circle'), L = 2 * Math.PI * 46, t0 = 0, raf = 0;
    var draw = function (f) { arc.setAttribute('stroke-dasharray', (f * L).toFixed(1) + ' 999'); };
    var tick = function () { if (!t0) return; var f = Math.min(1, (performance.now() - t0) / 2000); draw(f); if (f >= 1) { t0 = 0; go(a); return; } raf = requestAnimationFrame(tick); };
    var stop = function () { if (going) return; cancelAnimationFrame(raf); t0 = 0; draw(0); a.classList.remove('press'); };
    a.addEventListener('click', function (e) { e.preventDefault(); });
    a.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    a.addEventListener('pointerdown', function (e) { e.preventDefault(); if (going) return; a.classList.add('press'); t0 = performance.now(); raf = requestAnimationFrame(tick); });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (ev) { a.addEventListener(ev, stop); });
    a.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(a); } });
  });

  /* the settings board */
  var pn = el.querySelector('.panel'), gb = [].slice.call(pn.querySelectorAll('[data-gfx]'));
  function setOpen(on) { if (going) return; el.classList.toggle('setOpen', on); pn.setAttribute('aria-hidden', on ? 'false' : 'true'); }
  function gfxShow() { var g = ''; try { g = localStorage.getItem('pips-gfx') || ''; } catch (e) {} gb.forEach(function (b) { b.classList.toggle('on', b.dataset.gfx === g); }); }
  gfxShow();
  el.querySelector('.cog').addEventListener('click', function () { setOpen(!el.classList.contains('setOpen')); });
  el.querySelector('.scrim').addEventListener('click', function () { setOpen(false); });
  gb.forEach(function (b) { b.addEventListener('click', function () { try { localStorage.setItem('pips-gfx', b.dataset.gfx); localStorage.setItem('pips-gfx-by', 'hand'); } catch (e) {} gfxShow(); }); });
  var fs = pn.querySelector('[data-do="full"]'), de = document.documentElement, req = de.requestFullscreen || de.webkitRequestFullscreen;
  if (req && !(navigator.standalone)) {
    fs.hidden = false;
    fs.addEventListener('click', function () { try { if (document.fullscreenElement || document.webkitFullscreenElement) (document.exitFullscreen || document.webkitExitFullscreen).call(document); else req.call(de); } catch (e) {} });
  }
  var up = pn.querySelector('[data-do="upd"]'), host = location.hostname;
  if (/github[.]io$/.test(host) || host === 'localhost' || host === '127.0.0.1') {
    up.hidden = false;
    up.addEventListener('click', function () {
      if (up.classList.contains('busy')) return; up.classList.remove('fine'); up.classList.add('busy');
      fetch('version.json?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (j) {
        var nv = String(j.v); try { localStorage.setItem('pipsVer', nv); } catch (e) {}
        if (nv !== v) { setTimeout(function () { location.replace(location.pathname + '?v=' + encodeURIComponent(nv)); }, 500); return; }
        up.classList.remove('busy'); up.classList.add('fine');
      }).catch(function () { up.classList.remove('busy'); });
    });
  }
  pn.querySelector('[data-do="close"]').addEventListener('click', function () { setOpen(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setOpen(false); });

  /* coming back with the browser's back button shows the page as it was left */
  window.addEventListener('pageshow', function (e) { if (e.persisted) { going = false; el.classList.remove('toNight', 'leave'); el.querySelectorAll('.press').forEach(function (a) { a.classList.remove('press'); }); } });
})();
</script>
</body>
</html>
'''
open(sys.argv[1], 'w').write(page)
print(len(page))
