"""Build the illustrated mode picker with the same artwork as the loader."""
import os, sys
here = os.path.dirname(os.path.abspath(__file__))
r = lambda f: open(os.path.join(here, f)).read()
head = r('../engine/head.part')
page = head + '''<title>Pips värld</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fredoka:wght@500;600;700&display=swap">
<style>
html, body { margin: 0; height: 100%; background: #1a2045; }
''' + r('../engine/boot/boot.css') + '''
''' + r('settings.css') + r('picker.css') + '''
#boot .baySlots{width:min(380px,86vw);max-height:85dvh;box-sizing:border-box;overflow:auto;text-align:center;padding:18px;border:5px solid #fff9e9;border-radius:26px;background:#fff3d4;color:#245b62;font:700 18px Fredoka,system-ui;box-shadow:0 6px #bc8e52}
#boot .baySlots::backdrop{background:#121c36a8}
#boot .baySlots h2,#boot .baySlots p{margin:0 0 8px}
#boot .baySlots div{display:grid;grid-template-columns:repeat(2,1fr);gap:12px;padding:8px 0 18px}
#boot .baySlots a,#boot .baySlots button{display:block;color:inherit;font:inherit;text-decoration:none;background:#fffdf1;border:2px solid #e8c995;border-radius:18px;box-shadow:0 4px #a97040;padding:10px;cursor:pointer;touch-action:manipulation}
#boot .baySlots button{margin:auto;padding:8px 24px}
#boot .baySlots svg{display:block;width:clamp(36px,7vh,60px);margin:0 auto 6px}
@media(max-height:500px) and (orientation:landscape){
 #boot .baySlots{width:90vw;max-height:96dvh;padding:10px}
 #boot .baySlots div{grid-template-columns:repeat(4,1fr)}
}
</style>
</head>
<body>
<div id="boot" class="isStart"></div>
<script>
(function () {
''' + r('modes.js') + '''
  var el = document.getElementById('boot');
  var v = ''; try { v = localStorage.getItem('pipsVer') || ''; } catch (e) {}
  var q = v ? '?v=' + encodeURIComponent(v) : '';
  var KEY='pip-farm-care-v1';
  function saved(key,fallback){
    try{return JSON.parse(localStorage.getItem(key)||(fallback&&localStorage.getItem(fallback))||'null');}
    catch(e){return null;}
  }
  function slotDay(i){
    var save=saved('pip-brook-homestead-v5'+(i?'-'+(i+1):''),!i&&'pip-brook-homestead-v4');
    return save&&Number.isInteger(save.day)&&save.day>0?save.day:0;
  }
  function progress(id){
    if(id==='bay')return [0,1,2,3].some(slotDay);
    if(id==='morning'){
      var journal=saved('pips-first-morning-v2');
      return !!(journal&&journal.wallet&&Number.isInteger(journal.wallet.day)&&journal.wallet.day>0);
    }
    if(id==='wake')return !!saved('pip-wake-1');
    var state=saved({farm:KEY,island:'pip-isle-v2',open:'pip-isle-open',sandbox:'pip-farm-sandbox-v1'}[id]);
    return !!(state&&state.v===1&&typeof state.coins==='number');
  }
  var COG = '<svg viewBox="0 0 48 48" aria-hidden="true" fill="none" stroke="#fffaf0" stroke-width="4.5" stroke-linecap="round"><circle cx="24" cy="24" r="7"/><path d="M24 5v6M24 37v6M5 24h6M37 24h6M10.6 10.6l4.2 4.2M33.2 33.2l4.2 4.2M10.6 37.4l4.2-4.2M33.2 14.8l4.2-4.2"/></svg>';
  var RING = '<svg class="ring" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46" fill="none" stroke="#e9684a" stroke-width="7" stroke-linecap="round" stroke-dasharray="0 999" transform="rotate(-90 50 50)"/></svg>';
  var sub = v ? '&v=' + encodeURIComponent(v) : '';
  function quality(){
    try { var g=localStorage.getItem('pips-gfx'); if(['low','full','ultra'].includes(g))return g; } catch(e){}
    return 'ultra';
  }
  var picks='';
  function pick(id,url){
    var resume=progress(id);
    var m=modes[id];
    picks+='<a class="pick" data-go="'+id+'" href="'+url+'" style="--ink:#'+m[4]+'">'+
      '<span class="view">'+modeArt(id)+'</span><strong>'+m[0]+'</strong><small>'+m[1]+'</small>'+
      (resume?'<b>▶ Fortsätt</b>':'')+'</a>';
  }
  pick('morning','isle.html?terrain=northwest&brook=1&mill=1&start=home&creator=auto&projection=stable&opening=landing&season=summer&days=1&nolog=1&quality='+quality()+sub);
  pick('bay','#westbay');
  pick('island','isle.html'+q);
  pick('farm','bondgard.html'+q);
  pick('sandbox','bondgard.html?sandbox=1'+sub);
  pick('open','isle.html?open=1'+sub);
  /* the wake-up island, the new mode (isle.html?wake=1, src/isle/wake.js): its own world and save */
  pick('wake','isle.html?wake=1'+sub);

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
    + '<div class="m2fill"></div><div class="m2ver">Pips värld' + (v && /^[0-9]+$/.test(v) ? ' · version ' + v : '') + '</div></div></div>';

  var reset=progress('farm')?'<a class="hold" data-go="new" href="bondgard.html'+q+'">'+RING+'Ny bondgård · håll i 2 s</a>':'';
  el.innerHTML='<main><h1>Pips värld</h1><button type="button" class="gear" aria-label="Inställningar">'+COG+'</button>'+
    '<nav aria-label="Välj spel">'+picks+'</nav></main>'+panel;
  el.querySelector('.m2fill').insertAdjacentHTML('beforebegin',reset);

  var slots=document.createElement('dialog');
  slots.className='baySlots';
  slots.setAttribute('aria-label','West Bay · välj spelare');
  slots.innerHTML='<h2>West Bay</h2><p>Välj din plats</p><div></div><button type="button">← Tillbaka</button>';
  el.appendChild(slots);
  function selectPlayer(){
    var url='isle.html?mode=westbay&terrain=northwest&brook=1&mill=1&start=home&projection=stable&nolog=1&quality='+quality()+sub;
    var grid=slots.querySelector('div');grid.textContent='';
    var icons=[
      '<path d="M24 24V46Q6 46 5 32Q18 32 22 40" fill="#48945c"/><circle cx="24" cy="18" r="13" fill="#99512b" stroke="#f8b827" stroke-width="9" stroke-dasharray="6 2"/>',
      '<path d="M25 14Q23 3 38 3Q36 15 25 14" fill="#488952"/><path d="M24 16C-3 1 4 46 18 44Q24 42 30 44C44 46 51 1 24 16" fill="#df5342"/><path d="M25 17L21 6" stroke="#844322" stroke-width="4"/>',
      '<path d="M18 42Q-10 14 12 10Q24-3 36 10Q58 14 30 42Z" fill="#ee9973"/><path d="M24 39V7M20 39L10 12M28 39L38 12" stroke="#ffdab6" stroke-width="4"/>',
      '<rect x="15" y="20" width="18" height="25" rx="8" fill="#e1b080"/><path d="M2 28Q5 3 24 3T46 28Z" fill="#d94232"/><g fill="#fff5de"><circle cx="15" cy="19" r="4"/><circle cx="26" cy="10" r="4"/><circle cx="34" cy="22" r="4"/></g>'
    ];
    icons.forEach(function(icon,i){
      var a=document.createElement('a'),day=slotDay(i);
      a.href=url+'&slot='+(i+1);
      var text=day?'▶ Dag '+day:'+ Ny start';
      a.innerHTML=IC(icon)+text;
      a.setAttribute('aria-label',['Solros','Äpple','Snäcka','Svamp'][i]+' · '+text);
      a.onclick=function(e){e.preventDefault();slots.close();go(a);};
      grid.appendChild(a);
    });
    slots.showModal();
  }
  slots.querySelector('button').onclick=function(){slots.close();};
  var going = false;

  function go(a) {
    if (going) return;
    if(a.dataset.go==='bay'){selectPlayer();return;}
    if(a.dataset.go==='morning'){
      var target=new URL(a.href);target.searchParams.set('quality',quality());a.href=target.href;
    }
    going = true;
    if (a.dataset.go === 'new') { try { localStorage.removeItem(KEY); localStorage.removeItem('pips-delivery'); if(localStorage.getItem('pips-last')==='bondgard.html')localStorage.removeItem('pips-last'); } catch (e) {} }
    a.classList.add('press');
    el.classList.add('leave');
    setTimeout(function () { location.href = a.href; }, matchMedia("(prefers-reduced-motion: reduce)").matches?0:180);
  }
  el.querySelectorAll('.pick,.hold').forEach(function (a) {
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
  var FPS = [30, 60, 120, 20], isFull = function () { return !!(document.fullscreenElement || document.webkitFullscreenElement); };
  function draw() {
    var g = get('pips-gfx') || 'ultra'; gb.forEach(function (b) { b.classList.toggle('on', b.dataset.gfx === g); b.setAttribute('aria-pressed', String(b.dataset.gfx === g)); });
    var f = +get('pips-fps'); R.fps.v.innerHTML = chip(FPS.indexOf(f) >= 0 ? f : 120);
    var d = get('pips-draw'); R.draw.v.innerHTML = chip(d === '0' || d === '1' ? +d + 1 : 3);
    R.cam.v.innerHTML = chip(get('pips-cam') === '1' ? 2 : 1);
    R.full.v.innerHTML = tog(isFull());
  }
  function setOpen(on) { if (going) return; pg.hidden = !on; el.querySelector('main').inert=on; if (on) {draw();pg.querySelector('[data-k=back]').focus();} else el.querySelector('.gear').focus(); }
  el.querySelector('.gear').addEventListener('click', function () { setOpen(true); });
  pg.addEventListener('pointerdown', function (e) { if (e.target === pg) setOpen(false); });
  pg.querySelector('[data-k="back"]').addEventListener('click', function () { setOpen(false); });
  gb.forEach(function (b) { b.addEventListener('click', function () { put('pips-gfx', b.dataset.gfx); put('pips-gfx-by', 'hand'); draw(); }); });
  ['fps', 'draw', 'cam'].forEach(function (k) { R[k].b.hidden = false; });
  R.fps.b.addEventListener('click', function () { var f = +get('pips-fps'), i = FPS.indexOf(f); put('pips-fps', FPS[((i < 0 ? 2 : i) + 1) % FPS.length]); draw(); });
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
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !pg.hidden) setOpen(false); });

  /* coming back with the browser's back button shows the page as it was left */
  window.addEventListener('pageshow', function (e) { if(e.persisted)location.reload(); });
})();
</script>
</body>
</html>
'''
open(sys.argv[1], 'w').write(page)
print(len(page))
