/* ---------- the calm screen (Leon, 2026-11-29) ----------
   Less on top of the game, and what is left belongs to the world:
     - a wooden level plaque with a vine growing out of it. The leaves are Pip's energy: they yellow, brown and hang
       from the tip as Pip works, and green up again after a pie or a sleep. The vine is longer the more energy Pip can
       hold (one leaf for about every 33), so a bigger tent or an energy pick grows a new leaf. Pies waiting at the
       bakery hang under the plaque, and a gold strip in the plaque fills towards the next level.
     - one backpack button, bottom right. The ring round it is the day: a sun (a moon at night) walks round a light
       day half and a dark night half. Pressing it shows every counter at once and fans out the map, the hammer and
       the look-inside-the-backpack button.
     - on a phone the counters stay away until one changes (then that one shows for a moment) or the backpack is
       pressed. On a big screen they are always there: children like to watch the numbers go up.
   The old energy bar, star badge, day dial and season strip are hidden (they still run; other files talk to them). */
const H2 = { el: null, key: '', seen: {}, show: {}, open: false, lv: 0, n: 0, ang: null, can: null, night: null };
const H2_LEAF = 'M0 0 C7 -12 22 -10 26 0 C18 9 6 9 0 0 Z', H2_MAX = 9, H2_NS = 'http://www.w3.org/2000/svg';
const h2Leaves = () => clamp(Math.round(enMax() / 33), 3, H2_MAX);
const h2El = (tag, at, to) => { const e = document.createElementNS(H2_NS, tag); for (const k in at) e.setAttribute(k, at[k]); if (to) to.appendChild(e); return e; };
function h2Build({preference='pip-isle-pills',openBag=null}={}) {
  const st = document.createElement('style'), SAFE_T = 'max(10px,env(safe-area-inset-top,0px))', SAFE_L = 'max(10px,env(safe-area-inset-left,0px))', R0 = 'max(14px,env(safe-area-inset-right,0px))', B0 = 'max(16px,env(safe-area-inset-bottom,0px))';
  const fan = (dx, dy) => 'right:calc(' + R0 + ' + var(--h2d)/2 - 32px + ' + dx + 'px)!important;bottom:calc(' + B0 + ' + var(--h2d)/2 - 32px + ' + dy + 'px)!important;top:auto!important';
  st.textContent = ':root{--h2d:100px}.enb,.clock{display:none!important}'
    /* page colour = grass, so any sliver the canvas can't reach is never a cream band */
    + 'html,body{background:#5f8f45}'
    /* the settings cog: small, grey and quiet, so it stops shouting over the game */
    + 'body .menuBtn{width:58px;height:58px;padding:7px;background:#9aa3ad!important;border:3px solid #22303c!important;box-shadow:0 4px 0 rgba(34,48,60,.35)!important}body .menuBtn>svg g{fill:#eef3f5}body .menuBtn>svg circle{fill:#9aa3ad}body .menuBtn .badge{top:-8px;right:-8px;width:26px;height:26px;font-size:19px;line-height:20px}'
    + '.h2v{position:fixed;left:' + SAFE_L + ';top:calc(' + SAFE_T + ' + 54px);pointer-events:none;z-index:5;transform-origin:left top;filter:drop-shadow(0 2px 1px rgba(24,37,42,.58)) drop-shadow(0 3px 4px rgba(18,30,31,.32))}'
    + '.h2v svg{display:block;overflow:visible}.h2v .lf{transition:transform .7s ease-out,fill .7s}.h2v .pies{position:absolute;left:2px;top:84px;display:flex;gap:2px}.h2v .pies img{width:30px;height:30px}.h2v .pies img.no{opacity:.45;filter:grayscale(1)}'
    + '.h2v.h2low{animation:h2Low 1s ease-in-out infinite}.h2v.wig{animation:invWig .32s ease-out}.h2v.h2up .pl{animation:h2Up .9s ease-out}.h2v.h2grow{animation:h2Grow .8s ease-out}'
    + '@keyframes h2Low{50%{transform:scale(1.05)}}@keyframes h2Up{0%,60%{fill:#f6d76a}30%{fill:#fff3b0}}@keyframes h2Grow{40%{transform:scale(1.1)}}@keyframes h2In{from{transform:scale(.5);opacity:0}}'
    + '.h2dock{position:fixed;right:' + R0 + ';bottom:' + B0 + ';width:var(--h2d);height:var(--h2d);border-radius:50%;border:3px solid #22303c;padding:0;z-index:6;box-shadow:0 5px 0 rgba(34,48,60,.35),0 10px 14px rgba(34,48,60,.25);'
    + 'background:conic-gradient(#8fd0f0 0 97deg,#f6b27a 97deg 126deg,#2b3560 126deg 212deg,#f6b27a 212deg 263deg,#8fd0f0 263deg)}'
    + '.h2dock .in{position:absolute;inset:9px;border-radius:50%;border:3px solid #4a2e1a;background:linear-gradient(#fdf3dc,#f0dcb2);display:flex;align-items:center;justify-content:center}.h2dock .in canvas{width:78%;height:78%}'
    + '.h2dock .sun{position:absolute;left:50%;top:50%;width:24px;height:24px;margin:-12px 0 0 -12px;border-radius:50%;background:#f2c14a;border:3px solid #22303c;box-sizing:border-box;pointer-events:none}.h2dock .sun.moon{background:#f4ecc8;box-shadow:inset -5px -2px 0 #a9b0cf}'
    + '.h2dock .dot{position:absolute;left:0;top:0;width:22px;height:22px;border-radius:50%;background:#74a857;border:3px solid #22303c;box-sizing:border-box;display:none}.h2dock.can .dot{display:block}'
    + '.h2dock:active{transform:translateY(3px)}body.dockOpen .h2dock{box-shadow:0 0 0 6px rgba(242,193,74,.6),0 5px 0 rgba(34,48,60,.35)}'
    + 'body .bldBtn{' + fan(0, 112) + ';transition:transform .18s ease-out,opacity .18s}body .bldBtn.mapBtn{' + fan(0, 112) + '}body .bldBtn:not(.mapBtn):not(.packBtn){' + fan(79, 79) + '}body .bldBtn.packBtn{' + fan(112, 0) + '}'
    + 'body:not(.dockOpen) .bldBtn{opacity:0!important;pointer-events:none!important;transform:scale(.3)!important;animation:none!important}'
    + '.inv.invf{top:calc(' + SAFE_T + ' + 62px)!important;left:calc(' + SAFE_L + ' + var(--h2w,300px) + 14px)!important;right:110px;flex-wrap:wrap}'
    /* big screens: an eye button after the pills hides them; hidden, they behave as on a phone (pop up on a gain, and with the backpack) */
    + '.h2tog{order:99;align-self:center;pointer-events:auto;width:40px;height:40px;padding:0;border-radius:50%;border:3px solid #22303c;background:#9aa3ad;box-shadow:0 4px 0 rgba(34,48,60,.3);display:flex;align-items:center;justify-content:center;cursor:pointer;opacity:.85}.h2tog svg{width:26px;height:26px}.h2tog:active{transform:translateY(3px)}.h2tog .sl{display:none}body.h2hide .h2tog .sl{display:inline}'
    + 'body.h2hide .inv .it{display:none}body.h2hide.dockOpen .inv .it{display:flex;animation:h2In .2s ease-out}'
    /* while the pills are hidden, what Pip gathers flies into the backpack and its pill pops up just above it (Leon, 2026-11-29) */
    + '.h2pop{position:fixed;right:' + R0 + ';bottom:calc(' + B0 + ' + var(--h2d) + 14px);width:var(--h2d);display:flex;flex-direction:column-reverse;align-items:center;gap:6px;pointer-events:none;z-index:6}body.dockOpen .h2pop{display:none}'
    + '.h2pop>div{display:flex;align-items:center;gap:4px;padding:3px 12px 3px 4px;border-radius:999px;background:var(--paper);border:3px solid var(--ink);box-shadow:0 4px 0 rgba(34,48,60,.25);animation:h2Pop .28s cubic-bezier(.3,1.5,.5,1);transition:opacity .35s,transform .35s;white-space:nowrap}'
    + '.h2pop>div.out{opacity:0;transform:translateY(10px) scale(.8)}.h2pop img{width:32px;height:32px}.h2pop b{font-size:24px;font-weight:700;font-variant-numeric:tabular-nums}.h2pop b.bump{animation:h2Bump .3s ease-out}'
    + '@keyframes h2Pop{from{transform:translateY(30px) scale(.4);opacity:0}}@keyframes h2Bump{40%{transform:scale(1.35)}}@keyframes h2Gulp{35%{transform:scale(1.12)}70%{transform:scale(.96)}}.h2dock.gulp .in{animation:h2Gulp .3s ease-out}'
    + '@media (max-width:700px),(max-height:520px){:root{--h2d:92px}.h2v{top:' + SAFE_T + ';transform:scale(.9)}.h2v.h2low{animation:none}'
    + '.inv{top:calc(' + SAFE_T + ' + 112px)!important;left:' + SAFE_L + '!important;right:10px;flex-wrap:wrap;gap:4px!important}.inv.invf{top:calc(' + SAFE_T + ' + 154px)!important;left:' + SAFE_L + '!important}'
    + '.h2tog{display:none}.inv .it{display:none}body.dockOpen .inv .it{display:flex;animation:h2In .2s ease-out}}'
    + '@media (prefers-reduced-motion: reduce){.h2v,.h2v.h2low,.h2v.wig,.h2v.h2grow,.h2v.h2up .pl,.inv .it{animation:none!important}.h2v .lf,body .bldBtn{transition:none}}';
  document.head.appendChild(st);
  /* the plaque and the vine */
  const el = document.createElement('div'); el.className = 'h2v'; el.setAttribute('role', 'meter'); el.setAttribute('aria-label', 'Energi'); el.setAttribute('aria-valuemin', '0');
  const svg = h2El('svg', { 'aria-hidden': 'true' }, el);
  h2Branch(svg,H2);
  h2El('rect', { class: 'pl', x: 4, y: 12, width: 66, height: 66, rx: 16, fill: '#c98c52', stroke: '#5e3f28', 'stroke-width': 4 }, svg);
  h2El('rect', { x: 11, y: 19, width: 52, height: 52, rx: 10, fill: 'none', stroke: '#f0c888', 'stroke-width': 2, 'stroke-dasharray': '5 4' }, svg);
  h2El('rect', { x: 15, y: 63, width: 44, height: 6, rx: 3, fill: '#8a5a36' }, svg); H2.xp = h2El('rect', { x: 15, y: 63, width: 0, height: 6, rx: 3, fill: '#f6d76a' }, svg);
  H2.num = h2El('text', { x: 37, y: 57, 'text-anchor': 'middle', 'font-family': 'Fredoka, sans-serif', 'font-weight': 700, fill: '#3a2a22' }, svg);
  if(!openBag){
  const pies = document.createElement('div'); pies.className = 'pies'; el.appendChild(pies); H2.pies = pies; H2.pieSrc = bldPic('pie', 64).toDataURL();
  }
  document.body.appendChild(el); H2.el = el; H2.svg = svg;
  /* the eye after the pills (big screens only); the choice is remembered on this device */
  { const inv = INV.el, t = document.createElement('button'); t.type = 'button'; t.className = 'h2tog';
    t.innerHTML = '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M4 24 C12 11 36 11 44 24 C36 37 12 37 4 24 Z" fill="#eef3f5" stroke="#22303c" stroke-width="3" stroke-linejoin="round"/><circle cx="24" cy="24" r="6.5" fill="#22303c"/><path class="sl" d="M9 40 L39 8" stroke="#22303c" stroke-width="8" stroke-linecap="round"/><path class="sl" d="M9 40 L39 8" stroke="#eef3f5" stroke-width="3" stroke-linecap="round"/></svg>';
    let hide = false; try { hide = localStorage.getItem(preference) === '0'; } catch (e) {}
    const set = (h) => { hide = h; document.body.classList.toggle('h2hide', h); t.setAttribute('aria-pressed', String(!h)); t.setAttribute('aria-label', h ? 'Visa vad Pip har' : 'Göm vad Pip har'); };
    set(hide); if (inv) inv.appendChild(t);
    t.addEventListener('click', (e) => { e.stopPropagation(); set(!hide); try { localStorage.setItem(preference, hide ? '0' : '1'); } catch (er) {} Snd.init(); Snd.play('pop', { gain: 0.3, f: hide ? 420 : 620 }); });
    ['pointerdown', 'pointerup', 'touchstart'].forEach((ev) => t.addEventListener(ev, (e) => e.stopPropagation())); }
  /* the backpack button with the day ring */
  const b = document.createElement('button'); b.type = 'button'; b.className = 'h2dock'; b.setAttribute('aria-label', 'Ryggsäck'); b.setAttribute('aria-expanded', 'false');
  const inn = document.createElement('span'); inn.className = 'in'; inn.appendChild(bldPic('packBtn', 96)); b.appendChild(inn);
  const sun = document.createElement('span'); sun.className = 'sun'; b.appendChild(sun); H2.sun = sun; const dot = document.createElement('span'); dot.className = 'dot'; b.appendChild(dot);
  document.body.appendChild(b); H2.dock = b;
  b.onclick=e=>{
    e?.stopPropagation();Snd.init();
    if(openBag)openBag();else h2Dock(!H2.open);
    Snd.play('pop',{gain:.3,f:H2.open?560:420});
  };
  ['pointerdown', 'pointerup', 'touchstart'].forEach((ev) => b.addEventListener(ev, (e) => e.stopPropagation()));
  if(openBag)return;
  [BM.btn, MP.btn, PK.btn].forEach((q) => { if (q) q.addEventListener('click', () => h2Dock(false)); });
  window.addEventListener('pointerdown', (e) => { if (H2.open && !(e.target.closest && e.target.closest('.h2dock,.bldBtn'))) h2Dock(false); }, true);
}
function h2Dock(on) { H2.open = on; document.body.classList.toggle('dockOpen', on); H2.dock.setAttribute('aria-expanded', String(on)); }
/* the vine: a wavy stem from the plaque, sagging past the last green leaf as the energy runs out */
function h2Branch(svg,vine){
  vine.out = h2El('path', { fill: 'none', stroke: '#22303c', 'stroke-width': 9, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, svg);
  vine.dry = h2El('path', { fill: 'none', stroke: '#a8875a', 'stroke-width': 5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, svg);
  vine.grn = h2El('path', { fill: 'none', stroke: '#5a9a3c', 'stroke-width': 5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, svg);
  vine.lf = []; for (let i = 0; i < H2_MAX; i++) vine.lf.push(h2El('path', { d: H2_LEAF, class: 'lf', stroke: '#22303c', 'stroke-width': 2.5, fill: '#9be05c' }, svg));
  vine.bud = h2El('circle', { r: 6, fill: '#f2c14a', stroke: '#22303c', 'stroke-width': 2.5 }, svg);
}
function h2Vine(N, f, vine=H2) {
  const x0 = 68, xe = 92 + (N - 1) * 24 + 20, g = f * N, xg = Math.min(xe, 80 + g * 24), sag = (1 - f) * 24;
  const y = (x) => 46 - (x - x0) * 0.09 + Math.sin((x - x0) / 21) * 7 + (x > xg ? sag * Math.pow((x - xg) / (xe - xg + 1), 2) : 0);
  let all = '', grn = '';
  for (let x = x0; x <= xe + 0.1; x += 4) { const p = (x === x0 ? 'M' : 'L') + x + ' ' + y(x).toFixed(1); all += p; if (x <= xg) grn += p; }
  vine.out.setAttribute('d', all); vine.dry.setAttribute('d', all); vine.grn.setAttribute('d', grn || 'M' + x0 + ' ' + y(x0).toFixed(1));
  vine.lf.forEach((L, i) => {
    if (i >= N) { L.style.display = 'none'; return; } L.style.display = '';
    const s = clamp(g - i, 0, 1), lx = 92 + i * 24, up = i % 2 ? -68 : 42, a = 95 + (up - 95) * s * s * (3 - 2 * s), k = 0.82 + 0.18 * s;
    L.style.transform = 'translate(' + lx + 'px,' + y(lx).toFixed(1) + 'px) rotate(' + a.toFixed(0) + 'deg) scale(' + k.toFixed(2) + ')';
    L.style.fill = s > 0.66 ? '#9be05c' : s > 0.2 ? '#e0cf5a' : '#b98a55';
  });
  const full = f > 0.97; vine.bud.style.display = full ? '' : 'none'; if (full) { vine.bud.setAttribute('cx', xe + 2); vine.bud.setAttribute('cy', (y(xe) - 2).toFixed(1)); }
  const w = xe + 18; vine.svg.setAttribute('width', w); vine.svg.setAttribute('height', 118); vine.svg.setAttribute('viewBox', '0 0 ' + w + ' 118'); if(vine===H2)document.documentElement.style.setProperty('--h2w', w + 'px');
}
function h2Number(n,progress=0){
  H2.num.textContent=String(n);
  H2.num.setAttribute('font-size',n>99?23:n>9?32:42);
  H2.num.setAttribute('y',n>9?53:57);
  H2.xp.setAttribute('width',progress);
}
function h2Draw() {
  const X = xpS(), N = h2Leaves(), f = clamp(state.isle.en / enMax(), 0, 1), np = pies(), oven = bldLv('oven') > 0, xf = Math.round(X.n / xpNeed(X.lv) * 22);
  const key = N + ':' + Math.round(f * N * 8) + ':' + X.lv + ':' + np + ':' + oven + ':' + xf; if (key === H2.key) return; H2.key = key;
  h2Vine(N, f);
  h2Number(X.lv,xf*2);
  if (H2.lv && X.lv > H2.lv) { H2.el.classList.remove('h2up'); void H2.el.offsetWidth; H2.el.classList.add('h2up'); } H2.lv = X.lv;
  if (H2.n && N > H2.n) { H2.el.classList.remove('h2grow'); void H2.el.offsetWidth; H2.el.classList.add('h2grow'); } H2.n = N;
  const want = np || (oven ? 1 : 0); while (H2.pies.children.length < want) { const i = document.createElement('img'); i.alt = ''; i.src = H2.pieSrc; H2.pies.appendChild(i); } while (H2.pies.children.length > want) H2.pies.lastChild.remove();
  if (want) H2.pies.firstChild.classList.toggle('no', !np);
  H2.el.classList.toggle('h2low', f <= 0.2); H2.el.setAttribute('aria-valuemax', String(enMax())); H2.el.setAttribute('aria-valuenow', String(Math.round(state.isle.en)));
}
function hud2Step(dt) {
  if (!state.isle || typeof state.isle.en !== 'number') return;
  if (!H2.el) { if (!INV.el || !BM.btn || !MP.btn || !PK.btn) return; h2Build(); }
  h2Draw();
  h2Ring();
  const can = BM.btn.classList.contains('can'); if (can !== H2.can) { H2.can = can; H2.dock.classList.toggle('can', can); }
  h2Counters(dt);
}
function h2Ring(){
  /* the day ring: midday at the top */
  const a = Math.round((dayFrac() - 0.35) * 360); if (a !== H2.ang) { H2.ang = a; H2.sun.style.transform = 'rotate(' + a + 'deg) translateY(calc(var(--h2d) / -2 + 6px)) rotate(' + -a + 'deg)'; }
  if (isNight !== H2.night) { H2.night = isNight; H2.sun.classList.toggle('moon', isNight); }
}
function h2Counters(dt){
  /* a counter that changes shows for a moment (this only matters on a phone, where they are hidden otherwise) */
  for (const t in INV) { const b = INV[t]; if (!b || b.tagName !== 'B') continue; const v = b.textContent;
    if (H2.seen[t] !== undefined && H2.seen[t] !== v) H2.show[t] = 2.6; H2.seen[t] = v; }
  for (const t in H2.show) { const was = H2.show[t]; H2.show[t] = was - dt; h2PopOne(t, was > 0 && h2Hid()); if (was <= 0) delete H2.show[t]; }
}

/* are the pills at the top hidden right now? (phone size, or the eye on a big screen) */
const H2_PHONE = window.matchMedia ? window.matchMedia('(max-width:700px),(max-height:520px)') : { matches: false };
const h2Hid = () => (H2_PHONE.matches || document.body.classList.contains('h2hide')) && !H2.open;
/* where a flying find goes: the backpack while the pills are hidden, else its own pill */
const h2FlyTo = () => (H2.dock && h2Hid() ? H2.dock.querySelector('.in') || H2.dock : null);
function h2Land() { if (!H2.dock || !h2Hid()) return; H2.dock.classList.remove('gulp'); void H2.dock.offsetWidth; H2.dock.classList.add('gulp'); }
/* one pill above the backpack: shown while its counter has just changed, then it sinks back into the bag */
function h2PopOne(t, on) {
  if (!H2.pop) { H2.pop = document.createElement('div'); H2.pop.className = 'h2pop'; H2.pop.setAttribute('aria-hidden', 'true'); document.body.appendChild(H2.pop); H2.pops = {}; }
  let d = H2.pops[t];
  if (on) {
    if (!INV['i' + t] || !INV[t]) return;
    if (!d || d.classList.contains('out')) { if (d) d.remove(); d = document.createElement('div'); d.innerHTML = '<img alt=""><b></b>'; d.firstChild.src = INV['i' + t]; H2.pop.insertBefore(d, H2.pop.firstChild); H2.pops[t] = d; }
    const b = d.lastChild, v = INV[t].textContent; if (b.textContent !== v) { if (b.textContent) { b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); } b.textContent = v; }
  } else if (d && !d.classList.contains('out')) { d.classList.add('out'); setTimeout(() => { if (H2.pops[t] === d) delete H2.pops[t]; d.remove(); }, 380); }
}
