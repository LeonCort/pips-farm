/* ---------- the upgrade bubble and the hold hammer (Leon, 2026-11-30, board D2 on the HUD canvas) ----------
   At a spot (tent ring, campfire ring, kennel, gear bench, anvil, oven, a village) the card is no longer a box in the
   middle of a dimmed screen: it is a speech bubble standing over the spot in the world, the island stays bright and
   playable, and walking away closes it (bldStep). The bubble has no button of its own. It shows:
     - the next look, and a level row: now -> the next one (glowing) ... the last one, greyed (no full path, so a thing
       with many levels never gets long);
     - what the next level does, as the "now -> after" strip (bldHow) or the effect picture (bldEff);
     - one chip per thing it costs. A chip fills like a bar as pieces are paid in; a pale part shows what Pip still has.
   The hammer sits just left of the backpack on every screen, so all actions are in one thumb corner (Leon, 2026-11-30:
   the bottom middle was a stretch in landscape on a phone), and is only there while a bubble is open. Holding it
   pays the way the island signs do: pieces jump out of the backpack and fly into their chips, a handful at a time, and
   a ring round the hammer fills. Let go and what was paid stays paid (state.isle.bpaid, per thing and level). When every
   chip is full the upgrade happens. When nothing Pip has is still needed, the hammer goes grey and shakes, the missing
   chip glows and the map opens where it is found.
   The hammer button's full list (bldOpen(null)) keeps its cards in the middle, drawn the same way; there the hammer
   at the bottom of each card is the hold button. */
const UB = { hold: null, t: 0, fl: [], sel: null, rt: 0, cards: {}, gone: 0, auto: (() => { try { return localStorage.getItem('pips-autopay') === '1'; } catch (e) { return false; } })() };
/* paying is something the child does on purpose (Leon, 2026-11-30): gathering is as before, but whenever things go INTO
   something (an island sign, a bridge, a key, an upgrade, the lava crossings) the hold hammer must be held. The settings
   page has a switch, "Betala av sig själv", for the old way: signs and upgrades fill by themselves while Pip stands there.
   It is kept per device (pips-autopay), off by default. */
function autoPaySet(on) { UB.auto = !!on; try { localStorage.setItem('pips-autopay', on ? '1' : '0'); } catch (e) {} }
/* may this thing take pieces now? Yes in the auto mode, else only while the hammer is held on it (isle.js signStep, ember.js) */
const payHeld = (id) => UB.auto || !!(UB.hold && UB.hold.id === id);
const signShutNow = (s) => (((s.kind === 'bridge' || s.kind === 'lift') && LOOP_KEY[s.A.id] && !lkeys()[LOOP_KEY[s.A.id]]) || (s.kind === 'bridge' && GE.webs.some((w) => w.id === s.A.id)));
const signGive = (s) => FINDS.concat(KINDS, ['coin']).find((t) => haveN(t) > 0 && signNeed(s, t) > 0);
const signFrac = (s) => { const c = signCost(s); let a = 0, b = 0; Object.keys(c).forEach((t) => { a += Math.min(c[t], paidN(s, t)); b += c[t]; }); return b ? a / b : 1; };
/* what the hold hammer works on right now: the open upgrade bubble, else a sign Pip stands at, else a lava crossing */
function ubTarget() {
  if (ubWalk() && UB.sel && BLD[UB.sel].cost[bldLv(UB.sel) + 1]) return { id: 'k:' + UB.sel, k: UB.sel };
  if (rising || building || jobBusy() || enSleep) return null; /* jobBusy: a new square still filling in (jobs.js) */
  const pp = pip.position, s = signs.find((q) => Math.hypot(pp.x - q.x, pp.z - q.z) <= 0.85 && !signShutNow(q));
  if (s) return { id: 's:' + s.key, sign: s };
  const C = typeof emberRingAt === 'function' ? emberRingAt() : null; if (C) return { id: 'e:' + C.id, ember: C };
  return null;
}
const bldPaidN = (k, t) => { const p = state.isle.bpaid && state.isle.bpaid[k]; return p && p.lv === bldLv(k) + 1 ? p[t] || 0 : 0; };
function bldPaidAdd(k, t, n) { const I = state.isle, lv = bldLv(k) + 1; I.bpaid = I.bpaid || {}; let p = I.bpaid[k]; if (!p || p.lv !== lv) p = I.bpaid[k] = { lv }; p[t] = (p[t] || 0) + n; }
const ubFlyN = (k, t) => UB.fl.reduce((q, f) => q + (f.k === k && f.t === t ? f.n : 0), 0);
const ubNeed = (k, t) => { const c = BLD[k].cost[bldLv(k) + 1]; return c ? (c[t] || 0) - bldPaidN(k, t) - ubFlyN(k, t) : 0; };
const ubGive = (k) => { const c = BLD[k].cost[bldLv(k) + 1]; return c ? Object.keys(c).find((t) => ubNeed(k, t) > 0 && haveN(t) > 0) : null; };
const ubBusy = () => !!UB.hold || UB.fl.length > 0;
const ubWalk = () => !!(BM.menu && !BM.menu.hidden && BM.menu.classList.contains('walk'));

function ubCss() {
  if (UB.css) return; UB.css = true;
  const B0 = 'max(16px,env(safe-area-inset-bottom,0px))';
  const st = document.createElement('style');
  st.textContent = 'body .bldMenu.walk{display:block}body .bldMenu.walk .x{display:none}'
    + 'body .bldMenu.walk .row{position:fixed;left:0;top:0;display:flex;flex-direction:column;align-items:center;gap:6px;max-width:none;will-change:transform}'
    + '.bldMenu.walk .row .bldCard{width:252px;padding:10px 12px 12px;gap:7px;border-radius:26px}'
    + '.ubTail{position:absolute;bottom:-21px;width:0;height:0;border-left:15px solid transparent;border-right:15px solid transparent;border-top:24px solid #8a5a36;pointer-events:none}'
    + '.ubTail::after{content:"";position:absolute;left:-10px;top:-27px;border-left:10px solid transparent;border-right:10px solid transparent;border-top:17px solid #f3e2bf}'
    + '.ubTabs{display:flex;gap:8px;pointer-events:auto}.ubTabs button{width:50px;height:50px;border-radius:50%;padding:4px;border:3px solid #6e4426;background:#fdf3dc;box-shadow:0 3px 0 rgba(70,40,18,.35);position:relative}'
    + '.ubTabs button canvas{width:100%;height:100%;display:block}.ubTabs button.on{border-color:#22303c;box-shadow:0 0 0 4px #f2c23c,0 3px 0 rgba(70,40,18,.35)}.ubTabs button i{position:absolute;top:-4px;right:-4px;width:16px;height:16px;border-radius:50%;background:#74a857;border:3px solid #22303c}'
    + '.bldCard.ubc{width:252px;box-sizing:border-box}.ubc .top{display:flex;align-items:center;gap:4px}.ubc .top canvas{width:70px;height:70px}'
    + '.ubc .lv{display:flex;align-items:center;gap:4px}.ubc .lv b{display:flex;align-items:center;justify-content:center;border-radius:50%;box-sizing:border-box;font:700 20px Fredoka,"Baloo 2",sans-serif;color:#3a2414}'
    + '.ubc .lv b.now{width:36px;height:36px;border:3px solid #6e4426;background:#f2c23c}'
    + '.ubc .lv b.nx{width:44px;height:44px;font-size:24px;border:3px solid #22303c;background:#fff6c8;box-shadow:0 0 0 4px rgba(255,214,90,.7),0 0 14px 4px rgba(255,214,90,.55)}'
    + '.ubc .lv b.mx{width:30px;height:30px;font-size:15px;border:3px dashed #a8875a;background:rgba(230,217,189,.6);color:#8a6a4a}'
    + '.ubc .lv b.top{width:50px;height:50px;font-size:27px;border:3px solid #22303c;background:#f2c23c;box-shadow:0 0 0 5px rgba(255,214,90,.6)}'
    + '.ubc .lv svg{width:24px;height:18px}.ubc .lv s{display:flex;gap:3px;text-decoration:none}.ubc .lv s i{width:5px;height:5px;border-radius:50%;background:#c9b38a}'
    + '.ubc .how{width:212px;height:68px;box-sizing:border-box;border:3px solid #c9b38a;border-radius:16px;background:#fffaf0}'
    + '.ubc .effOnly{width:212px;height:68px;box-sizing:border-box;border:3px solid #c9b38a;border-radius:16px;background:#fffaf0;display:flex;align-items:center;justify-content:center}.ubc .effOnly canvas{width:62px;height:62px}'
    + '.ubc .cost{gap:6px}.ubc .cost span{position:relative;overflow:hidden;padding:2px 9px 2px 3px;font-size:19px;background:#fffaf0;z-index:0}'
    + '.ubc .cost span em{position:absolute;left:0;top:0;bottom:0;z-index:-1;background:#ffe7a6;width:0}.ubc .cost span u{position:absolute;left:0;top:0;bottom:0;z-index:-1;background:#f2c23c;width:0}'
    + '.ubc .cost span.full{border-color:#3f8a3a}.ubc .cost span.full u{background:#bfe3a4}.ubc .cost span img{width:26px;height:26px}.ubc .cost span.bump{animation:h2Bump .25s ease-out}'
    + '.ubc .cost span.want{box-shadow:0 0 0 4px #f4b23a;animation:costTap 1.1s ease-in-out infinite}'
    + '.ubc .go{position:relative;overflow:hidden;touch-action:none;-webkit-user-select:none;user-select:none}.ubc .go u{position:absolute;left:0;top:0;bottom:0;width:0;background:rgba(242,193,74,.75);z-index:-1}'
    + '.ubHold{position:fixed;right:calc(max(14px,env(safe-area-inset-right,0px)) + var(--h2d,100px) + 18px);bottom:calc(' + B0 + ' + var(--h2d,100px)/2 - 46px);width:92px;height:92px;border-radius:50%;border:none;background:none;padding:0;z-index:7;touch-action:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}'
    + '.ubHold[hidden]{display:none}.ubHold svg{position:absolute;left:-8px;top:-8px;width:108px;height:108px;pointer-events:none}'
    + '.ubHold .in{position:absolute;inset:0;border-radius:50%;border:4px solid #22303c;background:#cfc6b4;box-shadow:0 4px 0 rgba(34,48,60,.3);display:flex;align-items:center;justify-content:center;transition:transform .1s}'
    + '.ubHold .in canvas{width:66%;height:66%;pointer-events:none}.ubHold.can .in{background:linear-gradient(#8cc46a,#5f9a48);box-shadow:0 0 0 6px rgba(140,196,106,.35),0 5px 0 #3f6a30}'
    + '.ubHold.can:not(.down) .in{animation:ready 1.4s ease-in-out infinite}.ubHold.down .in{transform:scale(.9)}.ubHold.no .in{animation:invWig .32s ease-out}.ubHold:not(.can) .in canvas{opacity:.65}'
    + '.ubHold svg.ubKey{left:50%;top:-40px;width:78px;height:28px;margin-left:-39px;display:none;filter:drop-shadow(0 2px 2px rgba(34,48,60,.25))}body.kbd .ubHold svg.ubKey{display:block}.ubHold.down svg.ubKey{transform:translateY(2px)}'
    + '.ubHold.pop{animation:h2Pop .3s ease-out}body.dockOpen .ubHold{display:none}'
    + '@media (prefers-reduced-motion: reduce){.ubHold .in,.ubc .cost span.want{animation:none!important}}';
  document.head.appendChild(st);
}

/* the level row: now -> next (glowing) ... the last one, greyed; the top level is one gold badge with a star */
function ubLevels(k) {
  const B = BLD[k], lv = bldLv(k), d = document.createElement('div'); d.className = 'lv';
  const b = (n, c) => { const e = document.createElement('b'); e.className = c; e.textContent = n; d.appendChild(e); };
  if (lv >= B.max) { b(String(lv), 'top'); const s = document.createElement('span'); s.textContent = '⭐'; s.style.fontSize = '24px'; d.appendChild(s); return d; }
  b(String(lv), 'now');
  d.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 26 20" aria-hidden="true"><path d="M2 10 H20 M13 3 L21 10 L13 17" fill="none" stroke="#6e4426" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/></svg>');
  b(String(lv + 1), 'nx');
  if (B.max > lv + 1) { d.insertAdjacentHTML('beforeend', '<s><i></i><i></i><i></i></s>'); b(String(B.max), 'mx'); }
  return d;
}
/* one card: the next look and the levels, what it does, what it costs (chips that fill), and in the list a hold hammer */
function ubCard(k, list) {
  const B = BLD[k], lv = bldLv(k), next = Math.min(B.max, lv + 1), c = B.cost[lv + 1];
  const card = document.createElement('div'); card.className = 'bldCard ubc'; BM[k] = card;
  const top = document.createElement('div'); top.className = 'top'; top.appendChild(bldPic(B.pic[next], 128)); top.appendChild(ubLevels(k)); card.appendChild(top);
  if (c) { const how = bldHow(k, lv, next); if (how) { how.className = 'how'; card.appendChild(how); } else if (!HAM_KEY[k]) { const e = document.createElement('div'); e.className = 'effOnly'; e.appendChild(bldEff(k, next)); card.appendChild(e); } }
  const ch = UB.cards[k] = { card, chips: {}, go: null };
  if (c) {
    const cost = document.createElement('div'); cost.className = 'cost';
    Object.keys(c).forEach((t) => { const s = document.createElement('span'); s.appendChild(document.createElement('em')); s.appendChild(document.createElement('u')); s.appendChild(bldIco(t)); const h = document.createElement('i'); s.appendChild(h); const n = document.createTextNode(''); s.appendChild(n);
      /* a missing one opens the map where it is found (Leon, 2026-11-27) */
      s.addEventListener('click', (e) => { e.stopPropagation(); if (haveN(t) + bldPaidN(k, t) < c[t] && mapHintSpots(t).length) mapOpen(t); });
      ch.chips[t] = { s, h, n }; cost.appendChild(s); });
    card.appendChild(cost);
    if (list) { const go = document.createElement('button'); go.type = 'button'; go.className = 'go'; go.setAttribute('aria-label', 'Håll för att bygga'); go.appendChild(document.createElement('u')); go.appendChild(bldPic('hammer', 96)); ubHoldOn(go, () => ({ id: 'k:' + k, k })); ch.go = go; card.appendChild(go); }
  } else if (list) { const d = document.createElement('div'); d.className = 'done'; d.textContent = '⭐'; card.appendChild(d); }
  ubChips(k);
  return card;
}
/* the chips: the number is what Pip has or paid of it (green when enough), the bar is what is paid, the pale part what Pip could add */
function ubChips(k) {
  const ch = UB.cards[k], c = BLD[k].cost[bldLv(k) + 1]; if (!ch || !c) return;
  Object.keys(ch.chips).forEach((t) => { const q = ch.chips[t], paid = bldPaidN(k, t), has = Math.min(c[t], paid + haveN(t)), ok = has >= c[t];
    q.s.className = (ok ? 'ok' : 'lack') + (paid >= c[t] ? ' full' : '') + (!ok && mapHintSpots(t).length ? ' tap' : '') + (q.s.classList.contains('want') ? ' want' : '');
    q.h.textContent = String(has); q.n.textContent = '/' + c[t];
    q.s.firstChild.style.width = (100 * has / c[t]) + '%'; q.s.children[1].style.width = (100 * paid / c[t]) + '%'; });
  if (ch.go) { ch.go.classList.toggle('can', !!ubGive(k) || bldCan(k)); ch.go.firstChild.style.width = (100 * ubFrac(k)) + '%'; }
}
const ubFrac = (k) => { const c = BLD[k].cost[bldLv(k) + 1]; if (!c) return 1; let a = 0, b = 0; Object.keys(c).forEach((t) => { a += Math.min(c[t], bldPaidN(k, t)); b += c[t]; }); return b ? a / b : 1; };

/* fill the bubble (at a spot) or the list (from the hammer button) */
function ubFill() {
  ubCss(); const row = BM.row; row.textContent = ''; UB.cards = {};
  const keys = BM.keys || bldKeys();
  row.style.transform = '';
  if (!BM.at) { keys.forEach((k) => row.appendChild(ubCard(k, true))); return; }
  if (!UB.sel || keys.indexOf(UB.sel) < 0) UB.sel = keys.find((k) => bldCan(k)) || keys.find((k) => ubGive(k)) || keys.find((k) => bldLv(k) < BLD[k].max) || keys[0];
  if (keys.length > 1) { const tb = document.createElement('div'); tb.className = 'ubTabs';
    keys.forEach((k) => { const b = document.createElement('button'); b.type = 'button'; b.className = k === UB.sel ? 'on' : ''; b.appendChild(bldPic(BLD[k].pic[Math.min(BLD[k].max, bldLv(k) + 1)], 72)); if (bldCan(k)) b.appendChild(document.createElement('i'));
      b.addEventListener('click', (e) => { e.stopPropagation(); if (ubBusy()) return; UB.sel = k; ubFill(); Snd.play('tock', { gain: 0.25, f: 520 }); }); tb.appendChild(b); });
    row.appendChild(tb); }
  const card = ubCard(UB.sel, false); const tail = document.createElement('div'); tail.className = 'ubTail'; card.appendChild(tail); UB.tail = tail; row.appendChild(card);
  UB.place = 0;
}

/* the hold hammer, left of the backpack */
function ubBtn() {
  if (UB.btn) return UB.btn; ubCss();
  const b = document.createElement('button'); b.type = 'button'; b.className = 'ubHold'; b.hidden = true; b.setAttribute('aria-label', 'Håll för att bygga');
  b.innerHTML = '<svg viewBox="0 0 108 108" aria-hidden="true"><circle cx="54" cy="54" r="48" fill="none" stroke="rgba(255,250,240,.9)" stroke-width="9"/><circle class="ar" cx="54" cy="54" r="48" fill="none" stroke="#f2c23c" stroke-width="9" stroke-linecap="round" stroke-dasharray="0 999" transform="rotate(-90 54 54)"/></svg><span class="in"></span>';
  b.querySelector('.in').appendChild(bldPic('hammer', 96)); document.body.appendChild(b); UB.btn = b; UB.arc = b.querySelector('.ar');
  b.insertAdjacentHTML('beforeend', UB_KEYCAP); ubHoldOn(b, ubTarget);
  return b;
}
/* the space bar is the hold hammer (Leon, 2026-12-13): hold Space at a sign, a spot or a lava crossing and it pays just
   like holding the button. Once a key has been pressed the hammer wears a small picture of the space bar (body.kbd);
   a touch on the screen takes it away again, so iPads and phones never see it. */
const UB_KEYCAP = '<svg class="ubKey" viewBox="0 0 96 34" aria-hidden="true"><rect x="3" y="3" width="90" height="28" rx="8" fill="#22303c"/><rect x="3" y="1" width="90" height="25" rx="8" fill="#fffaf0" stroke="#22303c" stroke-width="3"/><path d="M30 10 V17 H66 V10" fill="none" stroke="#22303c" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
/* only when a finger could press it too: the hammer is shown and nothing (the dressing room, the map, a pause card) covers it */
function ubKeyOk() {
  if (UB.auto || !UB.btn || UB.btn.hidden || (typeof M2 !== 'undefined' && (M2.on || M2.ask))) return false;
  const r = UB.btn.getBoundingClientRect(); if (!r.width) return false;
  const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!top && UB.btn.contains(top);
}
window.addEventListener('keydown', (e) => {
  if (!e.ctrlKey && !e.metaKey && !e.altKey) document.body.classList.add('kbd');
  if (e.code !== 'Space' && e.key !== ' ') return;
  e.preventDefault(); /* no page scroll, and a focused button is not clicked by the space bar */
  if (e.repeat || UB.hold || !ubKeyOk()) return;
  Snd.init(); const T = ubTarget(); if (!T || (T.k && !BLD[T.k].cost[bldLv(T.k) + 1])) return;
  UB.hold = Object.assign({ el: UB.btn, stuck: 0, key: true }, T); UB.t = 0; UB.btn.classList.add('down'); Snd.play('tock', { gain: 0.3, f: 440 });
});
window.addEventListener('keyup', (e) => { if (e.code !== 'Space' && e.key !== ' ') return; e.preventDefault(); if (UB.hold && UB.hold.key) { UB.hold.el.classList.remove('down'); UB.hold = null; } });
window.addEventListener('blur', () => { if (UB.hold && UB.hold.key) { UB.hold.el.classList.remove('down'); UB.hold = null; } });
window.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch' || e.pointerType === 'pen') document.body.classList.remove('kbd'); }, true);
function ubHoldOn(el, tFn) {
  const up = (e) => { if (UB.hold && UB.hold.el === el) { UB.hold = null; el.classList.remove('down'); } };
  el.addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); Snd.init(); const T = tFn(); if (!T || (T.k && !BLD[T.k].cost[bldLv(T.k) + 1])) return;
    try { el.setPointerCapture(e.pointerId); } catch (_) {}
    UB.hold = Object.assign({ el, stuck: 0 }, T); UB.t = 0; el.classList.add('down'); Snd.play('tock', { gain: 0.3, f: 440 }); });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((ev) => el.addEventListener(ev, up));
  el.addEventListener('click', (e) => e.stopPropagation()); el.addEventListener('contextmenu', (e) => e.preventDefault());
}
/* nothing Pip has is still needed: the hammer shakes, the missing chips glow, and the map shows where the first one is found */
function ubStuck(k, el) {
  const c = BLD[k].cost[bldLv(k) + 1], ch = UB.cards[k]; el.classList.remove('no'); void el.offsetWidth; el.classList.add('no'); Snd.play('blip', { gain: 0.2, f: 260 });
  const miss = Object.keys(c).filter((t) => ubNeed(k, t) > 0); if (ch) miss.forEach((t) => ch.chips[t] && ch.chips[t].s.classList.add('want'));
  const hint = miss.filter((t) => mapHintSpots(t).length).sort((a, b) => (FINDS.indexOf(b) >= 0) - (FINDS.indexOf(a) >= 0));
  if (hint.length) setTimeout(() => { if (!UB.hold) mapOpen(hint[0]); }, 650);
}
/* the same for a sign or a lava crossing: shake, and the map shows where the first missing thing is found */
function ubStuckAt(T, el) {
  el.classList.remove('no'); void el.offsetWidth; el.classList.add('no'); Snd.play('blip', { gain: 0.2, f: 260 });
  const miss = T.ember ? ['crystal'] : costKinds(T.sign).filter((t) => signNeed(T.sign, t) > 0 && haveN(t) <= 0);
  const hint = miss.filter((t) => mapHintSpots(t).length).sort((a, b) => (FINDS.indexOf(b) >= 0) - (FINDS.indexOf(a) >= 0));
  if (hint.length) setTimeout(() => { if (!UB.hold) mapOpen(hint[0]); }, 650);
}
/* one handful leaves the backpack and flies to its chip */
function ubPay(k) {
  const t = ubGive(k); if (!t) return false;
  const c = BLD[k].cost[bldLv(k) + 1], tot = Object.keys(c).reduce((q, x) => q + c[x], 0), n = Math.max(1, Math.min(Math.ceil(tot / 24), ubNeed(k, t), haveN(t)));
  spendN(t, n).forEach((m) => { if (m.parent) m.parent.remove(m); }); invWig(t);
  const from = ((typeof h2Hid === 'function' && h2Hid() && H2.dock) ? H2.dock : (INV['m' + t] || H2.dock || UB.btn)).getBoundingClientRect();
  const el = document.createElement('img'); el.className = 'invfly'; el.alt = ''; el.src = bldIco(t).src; el.style.zIndex = '30'; document.body.appendChild(el);
  UB.fl.push({ k, t, n, el, u: 0, x0: from.left + from.width / 2, y0: from.top + from.height / 2, side: (Math.random() - 0.5) * 80 });
  Snd.play('pop', { gain: 0.3, f: 460 + (bldPaidN(k, t) % 10) * 30 });
  return true;
}
function ubStep(dt) {
  const walk = ubWalk(), open = BM.menu && !BM.menu.hidden, b = ubBtn();
  /* the bubble follows its spot on screen: over the spot, above Pip's head, inside the screen and below the top bar */
  if (walk && BM.at && BM.row.firstChild) {
    const r = canvas.getBoundingClientRect(), v = tmpV.set(BM.at.x, 2.35, BM.at.z); v.y -= typeof curveDrop === 'function' ? curveDrop(v.x, v.z) : 0; v.project(cam);
    const sx = r.left + (v.x + 1) / 2 * r.width, sy = r.top + (1 - v.y) / 2 * r.height, w = BM.row.offsetWidth, h = BM.row.offsetHeight, W = window.innerWidth;
    const x = Math.max(8, Math.min(W - w - 8, sx - w / 2)), y = Math.max(96, sy - h - 24);
    BM.row.style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px)';
    if (UB.tail) { const tl = Math.max(18, Math.min(w - 48, sx - x - 15)); UB.tail.style.left = Math.round(tl) + 'px'; UB.tail.style.display = sy - h - 24 < 96 ? 'none' : ''; }
  }
  /* the hold hammer: there while Pip is at something to pay into (not in the auto mode, where things fill by themselves) */
  const T = ubTarget(), want = !!T && !UB.auto;
  if (want === b.hidden) { b.hidden = !want; document.body.classList.toggle('ubOn', want); if (want) { b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); } }
  if (want) { const can = T.k ? !!ubGive(T.k) || bldCan(T.k) : T.sign ? !!signGive(T.sign) : haveN('crystal') >= T.ember.n, fr = T.k ? ubFrac(T.k) : T.sign ? signFrac(T.sign) : (typeof EM !== 'undefined' ? Math.min(1, EM.hold / 0.5) : 0);
    b.classList.toggle('can', can); UB.arc.setAttribute('stroke-dasharray', (2 * Math.PI * 48 * fr).toFixed(1) + ' 999'); }
  if (UB.hold && UB.hold.el === b && (!T || T.id !== UB.hold.id)) { UB.hold = null; b.classList.remove('down'); } /* walked off it */
  if (!open && UB.hold && UB.hold.k && UB.hold.el !== b) UB.hold = null;
  /* the auto mode: an open upgrade fills by itself, as long as Pip has something for it */
  if (UB.auto && !UB.hold && T && T.k && ubGive(T.k)) { UB.t -= dt; if (UB.t <= 0) { UB.t = 0.12; ubPay(T.k); } }
  /* paying while held: a handful every 0.12 s, like the signs (no sign takes more than about three seconds) */
  if (UB.hold && !UB.hold.k) { const H = UB.hold; /* a sign or a crossing takes pieces itself while held (payHeld); stop when nothing Pip has is needed */
    if (H.sign && !signGive(H.sign) && !Object.keys(H.sign.fly).some((t) => H.sign.fly[t] > 0) && !signFull(H.sign)) { UB.hold = null; H.el.classList.remove('down'); ubStuckAt(H, H.el); }
    else if (H.ember && haveN('crystal') < H.ember.n) { UB.hold = null; H.el.classList.remove('down'); ubStuckAt(H, H.el); } }
  if (UB.hold && UB.hold.k) { UB.t -= dt; if (UB.t <= 0) { UB.t = 0.12; const H = UB.hold;
    if (!ubPay(H.k) && !UB.fl.some((f) => f.k === H.k)) { UB.hold = null; H.el.classList.remove('down'); if (BLD[H.k].cost[bldLv(H.k) + 1] && ubFrac(H.k) >= 1) bldUp(H.k); else ubStuck(H.k, H.el); } } }
  for (let i = UB.fl.length - 1; i >= 0; i--) { const f = UB.fl[i]; f.u += dt / 0.45;
    const ch = UB.cards[f.k] && UB.cards[f.k].chips[f.t], q = ch && ch.s.isConnected ? ch.s.getBoundingClientRect() : null, x1 = q ? q.left + 16 : f.x0, y1 = q ? q.top + q.height / 2 : f.y0 - 200;
    const u = Math.min(1, f.u), e = u * u * (3 - 2 * u), x = f.x0 + (x1 - f.x0) * e + f.side * Math.sin(u * Math.PI), y = f.y0 + (y1 - f.y0) * e - 70 * Math.sin(u * Math.PI), s = 0.7 + 0.5 * Math.sin(u * Math.PI);
    f.el.style.transform = 'translate(' + x + 'px,' + y + 'px) scale(' + s + ') rotate(' + (u * 300) + 'deg)';
    if (u >= 1) { f.el.remove(); UB.fl.splice(i, 1);
      if (bldLv(f.k) < BLD[f.k].max) bldPaidAdd(f.k, f.t, f.n);
      if (ch) { ch.s.classList.remove('bump', 'want'); void ch.s.offsetWidth; ch.s.classList.add('bump'); }
      ubChips(f.k); Snd.play('tock', { gain: 0.4, f: 520 + (bldPaidN(f.k, f.t) % 12) * 40 }); save();
      if (ubFrac(f.k) >= 1 && !UB.fl.some((g) => g.k === f.k) && (!UB.hold || UB.hold.k === f.k || UB.auto)) { UB.hold = null; b.classList.remove('down'); document.querySelectorAll('.ubc .go.down').forEach((g) => g.classList.remove('down')); bldUp(f.k); } } }
  UB.rt -= dt; if (open && UB.rt <= 0 && !ubBusy()) { UB.rt = 0.3; Object.keys(UB.cards).forEach(ubChips); }
}
