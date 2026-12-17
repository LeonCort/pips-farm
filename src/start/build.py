"""Builds the start page (repo index.html): wooden signs over a dusk backdrop. A title board, a signpost with one plank per pick, a settings token.
python3 build.py <out.html>"""
import os, sys
here = os.path.dirname(os.path.abspath(__file__))
r = lambda f: open(os.path.join(here, f)).read()
shop, farm = r('icons.txt').split('\n')[:2]
FARMJS = farm.replace("'", "\\'")
head = r('../engine/head.part')
page = head + '''<title>Pips gård</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fredoka:wght@500;600;700&display=swap">
<style>
html, body { margin: 0; height: 100%; background: #1a2045; }
''' + r('../engine/boot/boot.css') + '''
#boot .plank.bay{background-color:#318876}
#boot .plank.p4{left:5.8em;top:5.36em;--r:-2deg}
#boot .stage{font-size:min(100vw / 11.8,100dvh / 9.35)}
#boot .baySlots{width:min(380px,86vw);max-height:85dvh;box-sizing:border-box;overflow:auto;text-align:center;padding:18px;border:4px solid #553c2c;border-radius:26px;background:#fff3d4;color:#523921;font:700 18px Fredoka,system-ui;box-shadow:0 6px #57391f}
#boot .baySlots::backdrop{background:#121c36a8}
#boot .baySlots h2,#boot .baySlots p{margin:0 0 8px}
#boot .baySlots div{display:grid;grid-template-columns:repeat(2,1fr);gap:12px;padding:8px 0 18px}
#boot .baySlots a,#boot .baySlots button{display:block;color:inherit;font:inherit;text-decoration:none;background:#fffdf1;border:2px solid #835834;border-radius:18px;box-shadow:0 4px #a97040;padding:10px;cursor:pointer;touch-action:manipulation}
#boot .baySlots button{margin:auto;padding:8px 24px}
#boot .baySlots span{display:block;font:clamp(28px,7vh,54px) system-ui}
@media(orientation:portrait){
 #boot .stage{font-size:min(100vw / 3.9,100dvh / 7.98)}
 #boot .plank.p4{left:1.2em;top:4.86em}
}
@media(max-height:500px) and (orientation:landscape){
 #boot .baySlots{width:90vw;max-height:96dvh;padding:10px}
 #boot .baySlots div{grid-template-columns:repeat(4,1fr)}
}
</style>
</head>
<body>
<div id="boot" class="isStart"><div class="bBg bNight"></div><div class="bBg bDusk"></div></div>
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
  function plank(cls, go, href, label, pic, text, extra) { return '<a class="plank bWood ' + cls + '" data-go="' + go + '" href="' + href + '" aria-label="' + label + '"><span class="disc">' + pic + (extra || '') + '</span><span class="t">' + text + '</span>' + (cls.indexOf('main') >= 0 ? PLAY : '') + '</a>'; }
  var list = has
    ? [plank('main', 'go', lastQ, 'Fortsätt spela', lastPic, 'Fortsätt'), ['hold', 'new', 'bondgard.html' + q, 'Nytt spel: håll inne', SPROUT, 'Nytt spel', RING]]
    : [plank('main', 'new', 'bondgard.html' + q, 'Nytt spel', SPROUT, 'Nytt spel')];
  /* the sandbox and the whole island have their own saves, so they never touch the main game above */
  list.push(['', 'go', 'bondgard.html?sandbox=1' + sub, 'Sandlåda: allt är redan köpt', RAINBOW, 'Sandlåda']);
  list.push(['', 'go', 'isle.html?open=1' + sub, 'Hela ön: alla öar är redan öppna', ISLES, 'Hela ön']);
  var BAY = '<svg viewBox="0 0 100 100" aria-hidden="true"><g stroke="#22303c" stroke-width="5" stroke-linejoin="round"><path fill="#79cdc9" d="M10 73Q25 64 43 73T90 73Q81 92 50 92T10 73Z"/><path fill="#ecb04c" d="M9 68L46 13L69 68Z"/><path fill="#e17149" d="M46 13L67 18L92 65L69 68Z"/><path fill="#66452d" d="M31 68L46 40L54 68Z"/></g></svg>';
  list.splice(1,0,['bay','bay','#westbay','West Bay · välj spelare',BAY,'West Bay']);
  /* the wake-up island, the new mode (isle.html?wake=1, src/isle/wake.js): its own world and save, the game above untouched */
  var DAWN = '<svg viewBox="0 0 120 100" aria-hidden="true"><circle cx="60" cy="58" r="26" fill="#f6b94a" stroke="#22303c" stroke-width="3"/><ellipse cx="60" cy="72" rx="56" ry="22" fill="#5a9fc4"/><path d="M22 74 C34 58 50 56 60 60 C72 54 88 58 98 74 Z" fill="#74a857" stroke="#22303c" stroke-width="3" stroke-linejoin="round"/><path d="M56 72 L64 72 M60 60 L60 72" stroke="#c98d52" stroke-width="5" stroke-linecap="round"/></svg>';
  list.push(['', 'go', 'isle.html?wake=1' + sub, 'Väck ön: ett nytt sätt att spela', DAWN, 'Väck ön']);
  var picks = list[0], n = 0;
  list.slice(1).forEach(function (p) { n++; picks += plank('p' + n + (p[0] ? ' ' + p[0] : ''), p[1], p[2], p[3], p[4], p[5], p[6]); });

  /* settings: the same cream page as in the game (isle/menu2.js). Everything here is read by the game when it starts:
     pips-gfx, pips-fps, pips-draw, pips-cam. */
  var IC = function (d) { return '<svg viewBox="0 0 48 48" aria-hidden="true">' + d + '</svg>'; };
  var I_BACK = IC('<path d="M30 10 L16 24 L30 38" fill="none" stroke="#22303c" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>');
  var I_FPS = IC('<circle cx="24" cy="26" r="16" fill="#fff6e4" stroke="#22303c" stroke-width="3"/><path d="M24 26 L33 17" stroke="#e9684a" stroke-width="4" stroke-linecap="round"/><circle cx="24" cy="26" r="3" fill="#22303c"/>');
  var I_DRAW = IC('<path d="M4 30 Q14 14 24 24 Q33 13 44 26" fill="none" stroke="#22303c" stroke-width="3" stroke-linecap="round"/><path d="M4 41 Q16 29 26 37 Q36 29 44 39 V44 H4 Z" fill="#8fbf6a" stroke="#22303c" stroke-width="3" stroke-linejoin="round"/>');
  var I_CAM = IC('<rect x="6" y="15" width="30" height="22" rx="5" fill="#fff6e4" stroke="#22303c" stroke-width="3"/><path d="M36 22 L44 17 V35 L36 30 Z" fill="#cfe3b0" stroke="#22303c" stroke-width="3" stroke-linejoin="round"/>');
  var I_FULL = IC('<path d="M9 19 V9 H19 M29 9 H39 V19 M39 29 V39 H29 M19 39 H9 V29" fill="none" stroke="#22303c" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>');
  var I_UPD = IC('<path d="M38 20 A15 15 0 0 0 11 15 M8 8 L10 17 L19 15 M10 28 A15 15 0 0 0 37 33 M40 40 L38 31 L29 33" fill="none" stroke="#22303c" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>');
  var row = function (k, ic, label) { return '<button type="button" class="m2r" data-k="' + k + '" hidden>' + ic + '<span>' + label + '</span><em></em></button>'; };
  var panel = '<div class="m2pg" hidden><div class="m2pgIn" role="dialog" aria-label="Inställningar"><div class="m2hd"><button type="button" class="m2rnd" data-k="back" aria-label="Tillbaka">' + I_BACK + '</button><h2>Inställningar</h2></div>'
    + '<div class="m2h">Grafik</div><div class="m2seg" role="group" aria-label="Grafik"><button type="button" data-gfx="low">Lätt</button><button type="button" data-gfx="full">Full</button><button type="button" data-gfx="ultra">Ultra</button></div>'
    + row('fps', I_FPS, 'Bilder per sekund') + row('draw', I_DRAW, 'Hur långt man ser')
    + '<div class="m2h">Spelet</div>' + row('cam', I_CAM, 'Kamera') + row('full', I_FULL, 'Helskärm') + row('upd', I_UPD, 'Sök uppdatering')
    + '<div class="m2fill"></div><div class="m2ver">Pips gård' + (v ? ' · version ' + v : '') + '</div></div></div>';

  el.insertAdjacentHTML('beforeend', '<div class="stage"><div class="titleB"><div class="sw"><i class="rope l"></i><i class="rope r"></i><div class="board bWood">' + TITLE + '</div></div></div>'
    + '<button type="button" class="cog bWood" aria-label="Inställningar"><i class="rope"></i>' + COG + '</button>'
    + '<nav class="postW"><i class="post"></i>' + picks + '</nav></div>' + panel);

  var slots=document.createElement('dialog');
  slots.className='baySlots';
  slots.setAttribute('aria-label','West Bay · välj spelare');
  slots.innerHTML='<h2>West Bay</h2><p>Välj din plats</p><div></div><button type="button">Tillbaka</button>';
  el.appendChild(slots);
  function selectPlayer(){
    var quality=get('pips-gfx');
    if(['low','full','ultra'].indexOf(quality)<0)quality='ultra';
    var url='isle.html?mode=westbay&terrain=northwest&brook=1&mill=1&start=home&projection=stable&nolog=1&quality='+quality+sub;
    var grid=slots.querySelector('div');grid.textContent='';
    ['🌻','🍎','🐚','🍄'].forEach(function(icon,i){
      var a=document.createElement('a'),save;
      try{save=JSON.parse(get('pip-brook-homestead-v5'+(i?'-'+(i+1):''))||(!i&&get('pip-brook-homestead-v4'))||'null');}catch(e){}
      a.href=url+'&slot='+(i+1);
      var text=save&&Number.isInteger(save.day)?'Dag '+save.day:'Ny start';
      a.innerHTML='<span>'+icon+'</span>'+text;
      a.setAttribute('aria-label',['Solros','Äpple','Snäcka','Svamp'][i]+' · '+text);
      a.onclick=function(e){e.preventDefault();slots.close();go(a);};
      grid.appendChild(a);
    });
    slots.showModal();
  }
  slots.querySelector('button').onclick=function(){slots.close();};
  var going = false;
  /* a pick was pressed: the signpost sinks into the ground, the title is pulled up and the evening turns to night; then the game opens and its signs pop up */
  function go(a) {
    if (going) return;
    if(a.dataset.go==='bay'){selectPlayer();return;}
    going = true;
    if (a.dataset.go === 'new') { try { localStorage.removeItem(KEY); localStorage.removeItem('pips-delivery'); localStorage.removeItem('pips-last'); } catch (e) {} }
    a.classList.add('press');
    setTimeout(function () { el.classList.add('leave', 'toNight'); }, 140);
    setTimeout(function () { location.href = a.href; }, 580);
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
    a.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();if(!e.repeat&&!t0){t0=performance.now();raf=requestAnimationFrame(tick);}
    } });
    a.addEventListener('keyup',stop);a.addEventListener('blur',stop);
  });

  /* the settings page */
  var pg = el.querySelector('.m2pg'), R = {};
  [].forEach.call(pg.querySelectorAll('.m2r'), function (b) { R[b.dataset.k] = { b: b, v: b.querySelector('em'), t: b.querySelector('span') }; });
  var gb = [].slice.call(pg.querySelectorAll('[data-gfx]'));
  var get = function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, put = function (k, x) { try { localStorage.setItem(k, x); } catch (e) {} };
  var chip = function (x) { return '<i class="m2chip">' + x + '</i>'; }, tog = function (on) { return '<i class="m2tog' + (on ? ' on' : '') + '"><i></i></i>'; };
  var FPS = [30, 60, 20], isFull = function () { return !!(document.fullscreenElement || document.webkitFullscreenElement); };
  function draw() {
    var g = get('pips-gfx') || 'ultra'; gb.forEach(function (b) { b.classList.toggle('on', b.dataset.gfx === g); b.setAttribute('aria-pressed', String(b.dataset.gfx === g)); });
    var f = +get('pips-fps'); R.fps.v.innerHTML = chip(FPS.indexOf(f) >= 0 ? f : 30);
    var d = get('pips-draw'); R.draw.v.innerHTML = chip(d === '0' || d === '1' ? +d + 1 : 3);
    R.cam.v.innerHTML = chip(get('pips-cam') === '1' ? 2 : 1);
    R.full.v.innerHTML = tog(isFull());
  }
  function setOpen(on) { if (going) return; pg.hidden = !on; if (on) draw(); }
  el.querySelector('.cog').addEventListener('click', function () { setOpen(true); });
  pg.addEventListener('pointerdown', function (e) { if (e.target === pg) setOpen(false); });
  pg.querySelector('[data-k="back"]').addEventListener('click', function () { setOpen(false); });
  gb.forEach(function (b) { b.addEventListener('click', function () { put('pips-gfx', b.dataset.gfx); put('pips-gfx-by', 'hand'); draw(); }); });
  ['fps', 'draw', 'cam'].forEach(function (k) { R[k].b.hidden = false; });
  R.fps.b.addEventListener('click', function () { var f = +get('pips-fps'), i = FPS.indexOf(f); put('pips-fps', FPS[((i < 0 ? 0 : i) + 1) % 3]); draw(); });
  R.draw.b.addEventListener('click', function () { var d = get('pips-draw'), n = d === '0' || d === '1' ? +d : 2; put('pips-draw', (n + 1) % 3); draw(); });
  R.cam.b.addEventListener('click', function () { put('pips-cam', get('pips-cam') === '1' ? '0' : '1'); draw(); });
  var de = document.documentElement, req = de.requestFullscreen || de.webkitRequestFullscreen;
  if (req && !navigator.standalone) {
    R.full.b.hidden = false;
    R.full.b.addEventListener('click', function () { try { if (isFull()) (document.exitFullscreen || document.webkitExitFullscreen).call(document); else req.call(de); } catch (e) {} });
    document.addEventListener('fullscreenchange', draw); document.addEventListener('webkitfullscreenchange', draw);
  }
  var host = location.hostname;
  if (/github[.]io$/.test(host) || host === 'localhost' || host === '127.0.0.1') {
    var up = R.upd; up.b.hidden = false;
    up.b.addEventListener('click', function () {
      if (up.b.classList.contains('busy')) return; up.b.classList.add('busy'); up.t.textContent = 'Söker…';
      fetch('version.json?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (j) {
        var nv = String(j.v); put('pipsVer', nv);
        if (nv !== v) { up.t.textContent = 'Uppdaterar…'; setTimeout(function () { location.replace(location.pathname + '?v=' + encodeURIComponent(nv)); }, 600); return; }
        up.b.classList.remove('busy'); up.t.textContent = 'Senaste versionen';
      }).catch(function () { up.b.classList.remove('busy'); up.t.textContent = 'Inget nät?'; });
    });
  }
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
