/* ---------- the island's pause sign (Leon, 2026-11-29: settings C) ----------
   The cog no longer opens one long list for three audiences. It lowers a wooden sign with pictures only, for the child:
   keep playing, sound, steering, clothes, and the way back to the game picker. The world stands still behind it.
   A small grey cog on the sign opens the old side panel as the grown-up page (graphics, camera, update, log, start over).
   The test tools left the menu: five taps on the version line bring up a dark dev bar in the game itself.
   Going home and starting over both ask first, with a picture card: red cross = no, green tick = yes. */
const M2 = { on: false, ask: null, taps: 0, tapT: 0 };
const gamePaused = () => M2.on || !!M2.ask || !!(M2.mode && M2.pg?.hidden===false);
// The sign, wardrobe, confirmation and settings panel belong to Island.
// A different game loop supplies only its save and camera bindings.
function m2Connect(mode){
  M2.mode=mode;
  for(const el of [$('menuBtn'),M2.el,M2.askEl,M2.pg,$('ward')])el.classList.add('islandMenu');
  $('menuBtn').setAttribute('aria-label','Paus');
  // Part of the pause target so a tap on the gift leads to the marked shirt.
  if(mode.creator){
    const gift=document.createElement('span');
    gift.className='closetGift';gift.setAttribute('aria-hidden','true');
    gift.innerHTML=m2Svg('ward');
    $('menuBtn').appendChild(gift);
  }
  $('homeBtn').hidden=false;
  for(const key of mode.omit)M2P.rows[key].b.hidden=true;
  const version=M2.pg.querySelector('.m2ver');
  version.textContent=String(version.textContent).replace('Pips ö',mode.name);
}
const M2I = {
  play: '<path d="M17 10 L39 24 L17 38 Z" fill="#fff6e4" stroke="#22303c" stroke-width="3" stroke-linejoin="round"/>',
  sound: '<path d="M10 19 h7 l9 -8 v26 l-9 -8 h-7 z" fill="#fff6e4" stroke="#22303c" stroke-width="3" stroke-linejoin="round"/><path class="m2w" d="M31 17 q5 7 0 14 M35 13 q9 11 0 22" fill="none" stroke="#22303c" stroke-width="3" stroke-linecap="round"/><path class="m2m" d="M31 18 l10 12 M41 18 l-10 12" stroke="#b8401f" stroke-width="3.5" stroke-linecap="round"/>',
  ctrl: '<g class="m2d"><circle cx="24" cy="24" r="17" fill="none" stroke="#22303c" stroke-width="3" stroke-dasharray="4 4"/><circle cx="31" cy="18" r="8" fill="#e9684a" stroke="#22303c" stroke-width="3"/><path d="M24 24 L30 19" stroke="#22303c" stroke-width="3" stroke-linecap="round"/></g><g class="m2t"><circle cx="24" cy="24" r="7" fill="#e9684a" stroke="#22303c" stroke-width="3"/><circle cx="24" cy="24" r="15" fill="none" stroke="#22303c" stroke-width="3"/><path d="M24 3 v5 M24 40 v5 M3 24 h5 M40 24 h5" stroke="#22303c" stroke-width="3" stroke-linecap="round"/></g>',
  ward: '<path d="M17 8 L8 14 L11 23 L15 21 V40 H33 V21 L37 23 L40 14 L31 8 C29 12 19 12 17 8 Z" fill="#e9684a" stroke="#22303c" stroke-width="3" stroke-linejoin="round"/>',
  home: '<path d="M8 24 L24 9 L40 24 M13 20 V39 H35 V20" fill="#fff6e4" stroke="#22303c" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"/><rect x="20" y="27" width="8" height="12" fill="#e9684a" stroke="#22303c" stroke-width="3"/>',
  cog: '<g fill="#eef3f5"><rect x="20" y="4" width="8" height="40" rx="3"/><rect x="20" y="4" width="8" height="40" rx="3" transform="rotate(60 24 24)"/><rect x="20" y="4" width="8" height="40" rx="3" transform="rotate(120 24 24)"/><circle cx="24" cy="24" r="14"/></g><circle cx="24" cy="24" r="6" fill="#9aa3ad"/>',
  again: '<path d="M36 16 A15 15 0 1 0 39 26" fill="none" stroke="#b8401f" stroke-width="4" stroke-linecap="round"/><path d="M38 6 V17 H27" fill="none" stroke="#b8401f" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>',
  no: '<path d="M14 14 L34 34 M34 14 L14 34" stroke="#fff6e4" stroke-width="6" stroke-linecap="round"/>',
  yes: '<path d="M10 25 L20 35 L38 13" fill="none" stroke="#fff6e4" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>',
  back: '<path d="M30 10 L16 24 L30 38" fill="none" stroke="#22303c" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>',
  x: '<path d="M14 14 L34 34 M34 14 L14 34" stroke="#22303c" stroke-width="5" stroke-linecap="round"/>',
  sun: '<circle cx="20" cy="22" r="9" fill="#f2c14a" stroke="#22303c" stroke-width="3"/><path d="M36 12 V36 M30 30 L36 37 L42 30" fill="none" stroke="#22303c" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>',
  rain: '<path d="M12 26 a8 8 0 0 1 4 -15 a10 10 0 0 1 19 3 a6 6 0 0 1 0 12 z" fill="#dfe7ee" stroke="#22303c" stroke-width="3" stroke-linejoin="round"/><path d="M16 33 l-2 6 M25 33 l-2 6 M34 33 l-2 6" stroke="#22303c" stroke-width="3" stroke-linecap="round"/>',
  globe: '<circle cx="24" cy="24" r="16" fill="#7cc4e8" stroke="#22303c" stroke-width="3"/><path d="M14 18 q6 -4 10 2 q-2 6 -8 6 z M26 30 q6 -2 8 4 q-4 4 -8 0 z" fill="#8fbf6a"/>',
  log: '<rect x="10" y="9" width="28" height="32" rx="4" fill="#fff6e4" stroke="#22303c" stroke-width="3"/><rect x="18" y="5" width="12" height="8" rx="2" fill="#e9684a" stroke="#22303c" stroke-width="3"/><path d="M16 22 H32 M16 29 H32" stroke="#22303c" stroke-width="3" stroke-linecap="round"/>',
  hold: '<circle cx="24" cy="24" r="16" fill="#fff6e4" stroke="#22303c" stroke-width="3"/><path class="m2go" d="M24 14 V24 L31 29" fill="none" stroke="#22303c" stroke-width="3" stroke-linecap="round"/><g class="m2st"><rect x="16" y="15" width="6" height="18" rx="2" fill="#c8643a"/><rect x="26" y="15" width="6" height="18" rx="2" fill="#c8643a"/></g>',
};
const m2Svg = (k) => '<svg viewBox="0 0 48 48" aria-hidden="true">' + M2I[k] + '</svg>';
const m2Btn = (cls, k, label) => { const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.setAttribute('aria-label', label); b.innerHTML = m2Svg(k); return b; };

function m2Draw() {
  if (!M2.el) return;
  M2.snd.classList.toggle('off', !state.sound); M2.snd.setAttribute('aria-pressed', String(!!state.sound));
  M2.ctl.classList.toggle('tap', !dragMode()); M2.ctl.setAttribute('aria-label', dragMode() ? 'Styrning: dra med fingret' : 'Styrning: tryck dit du vill gå');
  M2.home.hidden = !$('homeBtn') || $('homeBtn').hidden;
}
function m2Open() { M2.mode?.pause(); if (typeof h2Dock === 'function' && H2.dock) h2Dock(false); closeMenu(); M2.on = true; M2.el.hidden = false; $('menuBtn').setAttribute('aria-expanded', 'true'); Snd.init(); Snd.play('pop', { gain: 0.4, f: 700 }); m2Draw(); }
function m2Close() { if (!M2.on) return; M2.on = false; M2.el.hidden = true; $('menuBtn').setAttribute('aria-expanded', 'false'); }
/* the yes/no card: what = 'home' | 'again'. No is the easy answer: the cross, a tap beside the card and Escape all mean no. */
function m2Ask(what, yes) {
  M2.ask = { yes }; M2.askPic.innerHTML = m2Svg(what); M2.askEl.dataset.k = what; M2.askEl.hidden = false;
  M2.askEl.querySelector('.m2card').setAttribute('aria-label', what === 'home' ? 'Gå till spelvalet?' : 'Börja om från början? Allt på ön försvinner.');
  Snd.play('tock', { gain: 0.3, f: 420 });
}
function m2Answer(ok) { const a = M2.ask; if (!a) return; M2.ask = null; M2.askEl.hidden = true; if (ok) a.yes(); else Snd.play('pop', { gain: 0.3, f: 500 }); }
function m2Dev(on) { setDev(on); document.body.classList.toggle('m2dev', on); if (M2.hold) M2.hold.classList.toggle('on', timeHold); }

{
  const st = document.createElement('style'), SB = 'max(12px,env(safe-area-inset-bottom,0px))', SL = 'max(10px,env(safe-area-inset-left,0px))';
  st.textContent = ''
    /* the sign */
    + '.m2{position:fixed;inset:0;z-index:160;background:rgba(34,48,60,.42);display:flex;align-items:center;justify-content:center;touch-action:none}.m2[hidden]{display:none}'
    + '.m2sign{position:relative;width:312px;box-sizing:border-box;padding:26px 18px 20px;border-radius:26px;border:5px solid #22303c;background:#b98556 repeating-linear-gradient(180deg,rgba(0,0,0,0) 0 58px,rgba(74,46,26,.28) 58px 61px);box-shadow:0 8px 0 rgba(34,48,60,.4),inset 0 4px 0 rgba(255,255,255,.18);display:flex;flex-direction:column;align-items:center;gap:20px;animation:m2drop .28s cubic-bezier(.3,1.4,.5,1)}'
    + '.m2sign::before,.m2sign::after{content:"";position:absolute;bottom:100%;width:6px;height:100vh;background:#7a5a3a;border:2px solid #22303c;box-sizing:border-box}.m2sign::before{left:56px}.m2sign::after{right:56px}'
    + '@keyframes m2drop{from{transform:translateY(-60px);opacity:0}to{transform:none;opacity:1}}@media (prefers-reduced-motion:reduce){.m2sign{animation:none}}'
    + '.m2 button{font:inherit;padding:0;margin:0;cursor:pointer;display:flex;align-items:center;justify-content:center;box-sizing:border-box;border-radius:50%;border:3px solid #22303c;background:#fff6e4;box-shadow:0 4px 0 rgba(34,48,60,.3);-webkit-tap-highlight-color:transparent}.m2 button:active{transform:translateY(3px);box-shadow:0 1px 0 rgba(34,48,60,.3)}.m2 button[hidden]{display:none}'
    + '.m2 .m2play{width:132px;height:132px;border-width:5px;background:#6fb04a;box-shadow:0 6px 0 rgba(34,48,60,.35)}.m2play svg{width:84px;height:84px}'
    + '.m2row{display:flex;gap:16px}.m2 .m2big{width:76px;height:76px}.m2big svg{width:46px;height:46px}'
    + '.m2foot{display:flex;width:100%;justify-content:space-between;align-items:center;flex-direction:row-reverse}.m2 .m2home{width:54px;height:54px}.m2home svg{width:32px;height:32px}.m2 .m2cog{width:44px;height:44px;background:#9aa3ad}.m2cog svg{width:26px;height:26px}'
    + '.m2snd .m2m{display:none}.m2snd.off{background:#e6d9bd}.m2snd.off .m2w{display:none}.m2snd.off .m2m{display:inline}.m2ctl .m2t{display:none}.m2ctl.tap .m2d{display:none}.m2ctl.tap .m2t{display:inline}'
    + '@media (max-height:520px){.m2sign{scale:.74}}@media (min-width:900px) and (min-height:700px){.m2sign,.m2card{scale:1.25}}'
    /* the yes/no card */
    + '.m2ask{z-index:170;background:rgba(34,48,60,.55)}.m2card{width:280px;box-sizing:border-box;padding:22px 20px 20px;border-radius:30px;border:5px solid #8a5a36;background:#fbefd9;box-shadow:0 8px 0 rgba(34,48,60,.4);display:flex;flex-direction:column;align-items:center;gap:8px}'
    + '.m2pic{width:112px;height:112px;border-radius:50%;border:3px solid #22303c;background:#fff6e4;display:flex;align-items:center;justify-content:center}.m2pic svg{width:72px;height:72px}.m2ask[data-k="again"] .m2pic{background:#f7dcd0}'
    + '.m2q{font:700 54px/1 Fredoka,system-ui,sans-serif;color:#22303c}.m2yn{display:flex;gap:34px;margin-top:6px}.m2 .m2no,.m2 .m2yes{width:86px;height:86px}.m2 .m2no{background:#d9553a}.m2 .m2yes{background:#6fb04a}.m2no svg,.m2yes svg{width:52px;height:52px}'
    + '@media (max-height:420px){.m2card{scale:.8}}'
    /* the grown-up page: the old side panel without the child rows and the test tools */
    /* (the extra 'body' keeps these ahead of the engine's own #menu rules wherever its style block ends up) */
    + 'body #menu #soundBtn,body #menu #ctrlBtn,body #menu #wardBtn,body #menu #homeBtn,body #menu #devBtn,body #menu #sunBtn,body #menu #timeRow,body #menu #restartBtn{display:none!important}'
    + 'body #menu #fpsBtn{margin-top:0}body #menu #fpsBtn::before{content:none}body #menu #gfxBtn{order:9}body #menu #camBtn{order:16}body #menu .sheetTop>#grassBtn::after{content:"Gräs runt Pip"}'
    + 'body #menu .sheetTop::before{padding-left:62px}body #menu #m2Back{position:absolute;left:16px;top:max(14px,env(safe-area-inset-top,0px));width:52px;height:52px;padding:8px}body #menu #m2Back::after{content:none}'
    + 'body #menu #m2Again{order:30;margin-top:14px}body #menu .sheetTop>#m2Again::after{content:"Börja om från början";color:#b8401f}body #menu #m2Again::before{content:"";position:absolute;left:0;top:-12px;width:min(270px,calc(86vw - 40px));border-top:2px dashed var(--line)}'
    + 'body #menu #m2Ver{order:40;margin-top:18px;align-self:stretch;text-align:center;font-size:13px;color:#8a7a68;padding:10px 0;user-select:none;-webkit-user-select:none}'
    + '@media (max-height:520px){body #menu #m2Back{width:44px;height:44px}body #menu .sheetTop::before{padding-left:52px}}'
    /* the dev bar; the engine's own floating test buttons are reached from it instead */
    + '#curveBtn,#wxBtn{display:none!important}'
    + '.m2bar{position:fixed;left:' + SL + ';bottom:' + SB + ';z-index:40;width:236px;box-sizing:border-box;padding:8px 10px;border-radius:20px;background:rgba(34,48,60,.88);color:#fff6e4;display:none;flex-direction:column;gap:7px;font:600 13px/1 Fredoka,system-ui,sans-serif}body.m2dev .m2bar{display:flex}'
    + '.m2bar>div{display:flex;align-items:center;gap:6px}.m2bar button{width:36px;height:36px;flex:none;padding:0;border-radius:50%;border:2px solid #22303c;background:#fff6e4;display:flex;align-items:center;justify-content:center;cursor:pointer}.m2bar button svg{width:24px;height:24px}.m2bar .m2x{background:#9aa3ad;margin-left:auto}'
    + '.m2bar .m2st{display:none}.m2bar .on .m2st{display:inline}.m2bar .on .m2go{display:none}.m2bar input{flex:1;min-width:0;margin:0}.m2bar span{min-width:38px;text-align:right}';
  document.head.appendChild(st);

  /* the sign */
  const el = document.createElement('div'); el.className = 'm2'; el.hidden = true; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Paus');
  const sign = document.createElement('div'); sign.className = 'm2sign';
  const play = m2Btn('m2play', 'play', 'Spela vidare'), row = document.createElement('div'), foot = document.createElement('div'); row.className = 'm2row'; foot.className = 'm2foot';
  M2.snd = m2Btn('m2big m2snd', 'sound', 'Ljud'); M2.ctl = m2Btn('m2big m2ctl', 'ctrl', 'Styrning'); const ward = m2Btn('m2big m2ward', 'ward', 'Kläder och hår');
  M2.home = m2Btn('m2home', 'home', 'Välj spel'); const cog = m2Btn('m2cog', 'cog', 'Inställningar för vuxna');
  row.append(M2.snd, M2.ctl, ward); foot.append(cog, M2.home); sign.append(play, row, foot); el.appendChild(sign); document.body.appendChild(el); M2.el = el;
  play.addEventListener('click', () => { m2Close(); Snd.play('pop', { gain: 0.4, f: 900 }); });
  el.addEventListener('pointerdown', (e) => { if (e.target === el) m2Close(); });
  M2.snd.addEventListener('click', () => { $('soundBtn').click(); M2.mode?.save(); m2Draw(); if (state.sound) Snd.play('pop', { gain: 0.4, f: 800 }); });
  M2.ctl.addEventListener('click', () => { $('ctrlBtn').click(); M2.mode?.save(); m2Draw(); });
  ward.addEventListener('click', async () => {
    if(!M2.mode?.creator){m2Close();openWardrobe();return;}
    ward.disabled=true;
    try{await M2.mode.creator();m2Close();}
    finally{ward.disabled=false;}
  });
  M2.home.addEventListener('click', () => m2Ask('home', () => { if(M2.mode)M2.mode.save();else save(); const f = $('fade'); if (f) f.style.opacity = '1'; setTimeout(() => { location.href = $('homeBtn').href; }, 300); }));
  cog.addEventListener('click', () => { m2Close(); m2Page(true); });

  /* the yes/no card */
  const ask = document.createElement('div'); ask.className = 'm2 m2ask'; ask.hidden = true; ask.setAttribute('role', 'alertdialog');
  ask.innerHTML = '<div class="m2card"><div class="m2pic"></div><div class="m2q" aria-hidden="true">?</div><div class="m2yn"></div></div>';
  const no = m2Btn('m2no', 'no', 'Nej'), yes = m2Btn('m2yes', 'yes', 'Ja'); ask.querySelector('.m2yn').append(no, yes); document.body.appendChild(ask); M2.askEl = ask; M2.askPic = ask.querySelector('.m2pic');
  no.addEventListener('click', () => m2Answer(false)); yes.addEventListener('click', () => m2Answer(true));
  ask.addEventListener('pointerdown', (e) => { if (e.target === ask) m2Answer(false); });
  window.addEventListener('keydown', (e) => { if (e.key !== 'Escape') return; if (M2.ask) m2Answer(false); else if (M2.pg && !M2.pg.hidden) { m2Page(false); m2Open(); } else if (M2.on) m2Close(); });

  /* the cog opens the sign, not the panel (this listener runs before the engine's own) */
  $('menuBtn').addEventListener('click', (e) => { e.stopImmediatePropagation(); if (M2.on) m2Close(); else if (M2.pg && !M2.pg.hidden) m2Page(false); else if (!$('menu').hidden) closeMenu(); else m2Open(); }, true);

  /* the grown-up page: a way back to the sign, start over with a question, and the version line (five quick taps = dev bar) */
  const top = document.querySelector('#menu .sheetTop');
  if (top) {
    const back = m2Btn('round', 'back', 'Tillbaka'); back.id = 'm2Back'; top.appendChild(back); back.addEventListener('click', (e) => { e.stopPropagation(); m2Open(); });
    const again = m2Btn('round', 'again', 'Börja om från början'); again.id = 'm2Again'; top.appendChild(again);
    again.addEventListener('click', (e) => { e.stopPropagation(); m2Ask('again', () => isleRestart()); });
    const ver = document.createElement('div'), m = document.querySelector('meta[name="app-ver"]'); ver.id = 'm2Ver'; ver.textContent = 'Pips ö · version ' + (m ? m.content : '?'); top.appendChild(ver);
    ver.addEventListener('click', () => { const now = performance.now(); M2.taps = now - M2.tapT < 600 ? M2.taps + 1 : 1; M2.tapT = now; if (M2.taps >= 5) { M2.taps = 0; m2Dev(!devOn); Snd.play('pop', { gain: 0.4, f: devOn ? 900 : 500 }); if (devOn) closeMenu(); } });
  }

  /* the dev bar */
  const bar = document.createElement('div'); bar.className = 'm2bar';
  const r1 = document.createElement('div'), r2 = document.createElement('div'), lab = document.createElement('b'); lab.textContent = 'DEV';
  const mk = (k, label, fn) => { const b = m2Btn('', k, label); b.addEventListener('click', (e) => { e.stopPropagation(); fn(); }); return b; };
  const tap = (id) => () => { const b = document.getElementById(id); if (b) b.click(); };
  const bx = mk('x', 'Göm utvecklarverktygen', () => m2Dev(false)); bx.classList.add('m2x');
  r1.append(lab, mk('sun', 'Solens väg', tap('sunBtn')), mk('rain', 'Byt väder', tap('wxBtn')), mk('globe', 'Kamera och kurva', tap('curveBtn')), mk('log', 'Kopiera loggen', tap('logBtn')), bx);
  const sl = document.createElement('input'), tx = document.createElement('span'); sl.type = 'range'; sl.min = 0; sl.max = 1000; sl.step = 1; sl.setAttribute('aria-label', 'Tid på dygnet');
  M2.hold = mk('hold', 'Stoppa tiden', () => { timeHold = !timeHold; M2.hold.classList.toggle('on', timeHold); });
  r2.append(M2.hold, sl, tx); bar.append(r1, r2); document.body.appendChild(bar);
  sl.addEventListener('input', () => { const day = Math.floor(state.clock / DAY); state.clock = day * DAY + (+sl.value / 1000) * DAY * 0.9999; });
  ['pointerdown', 'touchstart'].forEach((ev) => bar.addEventListener(ev, (e) => e.stopPropagation()));
  setInterval(() => { if (!devOn || typeof state === 'undefined' || !state || state.clock == null) return; const f = dayFrac(), h = (6 + f * 24) % 24; if (document.activeElement !== sl) sl.value = Math.round(f * 1000); tx.textContent = String(Math.floor(h)).padStart(2, '0') + ':' + String(Math.floor((h % 1) * 60)).padStart(2, '0') + (M2.fps ? ' · ' + M2.fps + ' fps' : ''); M2.hold.classList.toggle('on', timeHold); }, 250);
  document.body.classList.toggle('m2dev', devOn);
}

/* ---------- screen 2: the grown-up settings page (Leon, 2026-11-29: "add the second and third screen as well") ----------
   A page of its own, as on the mockup: Grafik with one Lätt / Full / Ultra choice and the fine-tune rows under it, then Spelet
   with camera, update, log and start over, and the version line at the bottom. Each row shows its value on the right.
   The rows drive the engine's own buttons in the old panel (hidden), so every setting keeps its one source of truth.
   Full screen on a phone; a centred card on big screens, where the game keeps running behind it so graphics changes show. */
const M2P = { rows: {}, t: 0 };
const m2Chip = (t) => '<i class="m2chip">' + t + '</i>';
const m2Tog = (on) => '<i class="m2tog' + (on ? ' on' : '') + '"><i></i></i>';
function m2PageDraw() {
  const r = M2P.rows; if (!r.fps) return;
  M2P.seg.forEach((b, i) => { b.classList.toggle('on', gfxLv === i); b.setAttribute('aria-pressed', String(gfxLv === i)); });
  r.fps.v.innerHTML = m2Chip(fpsCap); r.draw.v.innerHTML = m2Chip(drawLv + 1);
  const hi = typeof FX !== 'undefined' && FX.hi; r.fx.v.innerHTML = m2Tog(hi); r.fx.b.setAttribute('aria-pressed', String(hi));
  r.grass.v.innerHTML = m2Chip(typeof grSize !== 'undefined' ? grSize : '-'); r.grass.b.classList.toggle('dim', !fxUse('grass'));
  r.cam.v.innerHTML = m2Chip(M2.mode?M2.mode.camera():camMode + 1);
  if (r.rfog) { r.rfog.v.innerHTML = m2Tog(RFX.opt.fog); r.rcam.v.innerHTML = m2Tog(RFX.opt.cam); }
  if (r.pay) { r.pay.v.innerHTML = m2Tog(UB.auto); r.pay.b.setAttribute('aria-pressed', String(UB.auto)); } /* off: signs and upgrades are paid by holding the hammer (upbub.js) */
  const up = $('updBtn'); r.upd.b.hidden = !up || up.hidden; if (up) r.upd.t.textContent = up.classList.contains('busy') ? 'Söker…' : up.classList.contains('ok') ? 'Senaste versionen' : up.classList.contains('bad') ? 'Inget nät?' : up.classList.contains('new') ? 'Uppdaterar…' : 'Sök uppdatering';
  r.upd.b.classList.toggle('has', !!up && up.classList.contains('has'));
  const lg = $('logBtn'); r.log.b.hidden = !lg; r.log.t.textContent = lg && lg.classList.contains('ok') ? 'Kopierad!' : 'Kopiera loggen';
}
function m2Page(on) {
  if (!M2.pg) return; M2.pg.hidden = !on; $('menuBtn').setAttribute('aria-expanded', String(on));
  clearInterval(M2P.t); if (on) { m2PageDraw(); M2P.t = setInterval(m2PageDraw, 300); M2.pg.querySelector('.m2pgIn').scrollTop = 0; Snd.play('pop', { gain: 0.4, f: 640 }); }
}
{
  const st = document.createElement('style');
  st.textContent = ''
    + '.m2pg{position:fixed;inset:0;z-index:160;background:rgba(34,48,60,.42);display:flex;align-items:center;justify-content:center;font-family:Fredoka,system-ui,sans-serif;color:#22303c}.m2pg[hidden]{display:none}'
    + '.m2pgIn{position:relative;width:100%;height:100%;box-sizing:border-box;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;touch-action:pan-y;background:#fbefd9;'
    + 'padding:max(16px,env(safe-area-inset-top,0px)) max(20px,env(safe-area-inset-right,0px)) max(20px,env(safe-area-inset-bottom,0px)) max(20px,env(safe-area-inset-left,0px));display:flex;flex-direction:column;gap:10px;animation:m2in .2s ease-out}'
    + '@keyframes m2in{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:none}}@media (prefers-reduced-motion:reduce){.m2pgIn{animation:none}}'
    + '@media (min-width:701px) and (min-height:521px){.m2pgIn{width:440px;height:auto;max-height:calc(100% - 48px);border:5px solid #8a5a36;border-radius:30px;box-shadow:0 8px 0 rgba(34,48,60,.35);padding:18px 22px 20px}}'
    + '.m2pg button{font:inherit;color:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent}'
    + '.m2hd{display:flex;align-items:center;gap:12px;min-height:56px}.m2hd h2{margin:0;font-size:26px;font-weight:700}'
    + '.m2rnd{flex:none;width:48px;height:48px;padding:0;border-radius:50%;border:3px solid #22303c;background:#fff6e4;display:flex;align-items:center;justify-content:center;box-shadow:0 3px 0 rgba(34,48,60,.25)}.m2rnd svg{width:30px;height:30px}.m2rnd:active{transform:translateY(2px)}'
    + '.m2h{margin:8px 0 0;font-size:14px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#8a5a36}'
    + '.m2seg{display:flex;border:3px solid #22303c;border-radius:16px;overflow:hidden;background:#fff6e4;flex:none}.m2seg button{flex:1;border:0;background:none;padding:12px 0;font-size:18px;font-weight:600}.m2seg button+button{border-left:3px solid #22303c}.m2seg button.on{background:#8fbf6a}'
    + '.m2r{display:flex;align-items:center;gap:12px;width:100%;padding:3px 0;border:0;background:none;text-align:left;flex:none}.m2r[hidden]{display:none}.m2r.dim{opacity:.5}'
    + '.m2r>svg{flex:none;width:48px;height:48px;box-sizing:border-box;padding:7px;border-radius:50%;border:3px solid #22303c;background:#fff6e4}.m2r:active>svg{transform:translateY(2px)}'
    + '.m2r>span{flex:1;min-width:0;font-size:18px;font-weight:600}.m2r>em{flex:none;font-style:normal}.m2r.red>span{color:#b8401f}.m2r.has>svg{background:#e3f0d2}'
    + '.m2chip{display:inline-block;min-width:24px;text-align:center;font-style:normal;font-size:16px;font-weight:700;padding:3px 10px;border:2px solid #22303c;border-radius:12px;background:#fff6e4}'
    + '.m2tog{display:inline-block;position:relative;width:50px;height:30px;box-sizing:border-box;border-radius:15px;border:3px solid #22303c;background:#d9cdb8;vertical-align:middle}.m2tog>i{position:absolute;top:2px;left:2px;width:20px;height:20px;box-sizing:border-box;border-radius:50%;border:2px solid #22303c;background:#fff6e4;transition:left .15s}.m2tog.on{background:#8fbf6a}.m2tog.on>i{left:22px}'
    + '.m2sep{border-top:2px dashed #cdb89a;margin:8px 0 2px}.m2fill{flex:1;min-height:8px}'
    + '.m2ver{flex:none;align-self:center;border:0;background:none;padding:10px 24px;font-size:13px;color:#8a7a68;user-select:none;-webkit-user-select:none}'
    + '@media (max-height:520px){.m2pgIn{gap:6px}.m2hd{min-height:46px}.m2r>svg{width:40px;height:40px;padding:5px}.m2seg button{padding:8px 0}}';
  document.head.appendChild(st);
  const pg = document.createElement('div'); pg.className = 'm2pg'; pg.hidden = true; pg.setAttribute('role', 'dialog'); pg.setAttribute('aria-label', 'Inställningar');
  const ic = {
    rfog: '<path d="M10 30 A8 8 0 0 1 14 15 A11 11 0 0 1 35 16 A8 8 0 0 1 38 30 Z" fill="#eef3f8" stroke="#22303c" stroke-width="3" stroke-linejoin="round"/><path d="M8 37 H30 M16 43 H40" stroke="#9fb3c8" stroke-width="3.5" stroke-linecap="round"/>',
    rcam: '<rect x="14" y="17" width="22" height="16" rx="4" fill="#fff6e4" stroke="#22303c" stroke-width="3"/><path d="M36 22 L43 18 V32 L36 28 Z" fill="#cfe3b0" stroke="#22303c" stroke-width="2.5" stroke-linejoin="round"/><path d="M11 25 H3 M6 21 L2 25 L6 29" fill="none" stroke="#e9684a" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>',
    fps: '<path d="M8 33 A17 17 0 1 1 40 33" fill="#fff6e4" stroke="#22303c" stroke-width="3" stroke-linecap="round"/><path d="M24 30 L33 17" stroke="#e9684a" stroke-width="4" stroke-linecap="round"/><circle cx="24" cy="30" r="3.5" fill="#22303c"/>',
    draw: '<path d="M4 30 Q14 14 24 24 Q33 13 44 26" fill="none" stroke="#22303c" stroke-width="3" stroke-linecap="round"/><path d="M4 41 Q16 29 26 37 Q36 29 44 39 V44 H4 Z" fill="#8fbf6a" stroke="#22303c" stroke-width="3" stroke-linejoin="round"/>',
    fx: '<path d="M24 6 L28 19 L41 23 L28 27 L24 40 L20 27 L7 23 L20 19 Z" fill="#ffd66a" stroke="#22303c" stroke-width="3" stroke-linejoin="round"/>',
    grass: '<path d="M10 38 Q12 24 8 14 Q16 24 17 38 M19 38 Q22 20 24 8 Q26 20 29 38 M31 38 Q32 24 40 14 Q36 24 38 38" fill="#8fc163" stroke="#22303c" stroke-width="2.5" stroke-linejoin="round"/>',
    cam: '<rect x="6" y="15" width="30" height="22" rx="5" fill="#fff6e4" stroke="#22303c" stroke-width="3"/><path d="M36 22 L44 17 V35 L36 30 Z" fill="#cfe3b0" stroke="#22303c" stroke-width="3" stroke-linejoin="round"/>',
    pay: '<circle cx="18" cy="28" r="12" fill="#f2c23c" stroke="#22303c" stroke-width="3"/><path d="M18 22 V34 M14 25 H21 M14 31 H21" stroke="#22303c" stroke-width="2.5" stroke-linecap="round"/><path d="M30 14 Q40 14 40 26 M35 22 L40 27 L45 22" fill="none" stroke="#22303c" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>',
    upd: '<path d="M38 20 A15 15 0 0 0 11 15 M8 8 L10 17 L19 15 M10 28 A15 15 0 0 0 37 33 M40 40 L38 31 L29 33" fill="none" stroke="#22303c" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>',
  };
  const svgOf = (k) => '<svg viewBox="0 0 48 48" aria-hidden="true">' + (ic[k] || M2I[k]) + '</svg>';
  const row = (k, label, fn, cls) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'm2r' + (cls ? ' ' + cls : ''); b.innerHTML = svgOf(k) + '<span>' + label + '</span><em></em>';
    b.addEventListener('click', (e) => { e.stopPropagation(); fn(); setTimeout(m2PageDraw, 0); }); M2P.rows[k] = { b, v: b.querySelector('em'), t: b.querySelector('span') }; return b; };
  const tap = (id) => () => { const b = $(id); if (b) b.click(); };
  const h = (t) => { const d = document.createElement('div'); d.className = 'm2h'; d.textContent = t; return d; };
  const inn = document.createElement('div'); inn.className = 'm2pgIn';
  const hd = document.createElement('div'); hd.className = 'm2hd'; const back = document.createElement('button'); back.type = 'button'; back.className = 'm2rnd'; back.setAttribute('aria-label', 'Tillbaka'); back.innerHTML = m2Svg('back');
  const tt = document.createElement('h2'); tt.textContent = 'Inställningar'; hd.append(back, tt);
  back.addEventListener('click', (e) => { e.stopPropagation(); m2Page(false); m2Open(); });
  const seg = document.createElement('div'); seg.className = 'm2seg'; seg.setAttribute('role', 'group'); seg.setAttribute('aria-label', 'Grafik');
  M2P.seg = ['Lätt', 'Full', 'Ultra'].map((n, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = n; seg.appendChild(b);
    b.addEventListener('click', (e) => { e.stopPropagation(); gfxSet(i, true); M2.mode?.graphics(i); Snd.play('pop', { gain: 0.4, f: [420, 760, 980][i] }); if (i) Snd.play('sparkle', { gain: 0.3 }, 0.05); m2PageDraw(); }); return b; });
  const sep = document.createElement('div'); sep.className = 'm2sep'; const fill = document.createElement('div'); fill.className = 'm2fill';
  const ver = document.createElement('button'); ver.type = 'button'; ver.className = 'm2ver'; const mv = document.querySelector('meta[name="app-ver"]'); ver.textContent = 'Pips ö · version ' + (mv ? mv.content : '?');
  ver.addEventListener('click', (e) => { e.stopPropagation(); if(M2.mode&&!M2.mode.travelLab)return; const now = performance.now(); M2.taps = now - M2.tapT < 600 ? M2.taps + 1 : 1; M2.tapT = now;
    if(M2.mode&&M2.taps>=5){
      M2.taps=0;
      if(!inn.querySelector('.travelLab')){
        const launch=document.createElement('button');launch.className='travelLab m2ver';
        launch.textContent='DEV · Stav & stege';launch.onclick=()=>M2.mode.travelLab();inn.insertBefore(launch,ver);
        const stairs=launch.cloneNode(false);stairs.textContent='DEV · Trappa';
        stairs.onclick=()=>M2.mode.travelLab(true);stairs.className='inclineLab m2ver';inn.insertBefore(stairs,ver);
        const shop=launch.cloneNode(false);shop.textContent='DEV · Verkstad';
        shop.onclick=()=>M2.mode.travelLab('workshop');shop.className='workshopLab m2ver';inn.insertBefore(shop,ver);
      }
    }else if (M2.taps >= 5) { M2.taps = 0; m2Dev(!devOn); Snd.play('pop', { gain: 0.4, f: devOn ? 900 : 500 }); if (devOn) m2Page(false); } });
  inn.append(hd, h('Grafik'), seg,
    row('fps', 'Bilder per sekund', tap('fpsBtn')), row('draw', 'Hur långt man ser', tap('drawBtn')), row('fx', 'Ljuseffekter', tap('fxQBtn')), row('grass', 'Gräs runt Pip', tap('grassBtn')),
    h('Spelet'), row('cam', 'Kamera', () => M2.mode?M2.mode.changeCamera():tap('camBtn')()), row('pay', 'Betala av sig själv', () => { autoPaySet(!UB.auto); Snd.play('pop', { gain: 0.35, f: UB.auto ? 760 : 480 }); }), row('rfog', 'Dimma över ny mark', () => riseOpt('fog')), row('rcam', 'Kameran backar vid ny mark', () => riseOpt('cam')), row('upd', 'Sök uppdatering', tap('updBtn')), row('log', 'Kopiera loggen', tap('logBtn')),
    sep, row('again', 'Börja om från början', () => m2Ask('again', () => isleRestart()), 'red'), fill, ver);
  pg.appendChild(inn); document.body.appendChild(pg); M2.pg = pg;
  pg.addEventListener('pointerdown', (e) => { if (e.target === pg) m2Page(false); });
  ['pointerdown', 'touchstart'].forEach((ev) => inn.addEventListener(ev, (e) => e.stopPropagation()));
}
/* ---------- screen 3: the dev bar shows the frame rate next to the clock, as on the mockup ---------- */
{ let n = 0, t0 = performance.now(); const cnt = () => { n++; const now = performance.now(); if (now - t0 >= 1000) { M2.fps = Math.round(n * 1000 / (now - t0)); n = 0; t0 = now; } requestAnimationFrame(cnt); }; if(!terrainPreview) requestAnimationFrame(cnt);
  const st = document.createElement('style'); st.textContent = '.m2bar{width:272px}.m2bar span{min-width:96px;white-space:nowrap}'; document.head.appendChild(st); }
