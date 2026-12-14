/* ---------- Test states: isle.html?try=<state> (Leon 2026-12-14) ----------
   "Give me the option to change different states of having different animals being ready to be placed first, so I can
   quickly verify each state." A ?try link starts on its own save (pip-isle-try, rules.js), sets the island up as the
   state says (the camp built, the whole home owned, plenty of materials, then who is waiting for a plot), saves and
   reloads once, so what loads is an ordinary save. A small picker at the top switches state or starts it over. */
const TRY_BASE = (I) => { Object.assign(I.bld, { tent: 1, fire: 1, crate: 1, kennel: 1, stump: 1 }); I.camp.dog = 1; I.camp.pets = {};
  ['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'h7', 'h8', 'h9', 'h10', 'h11', 'h12'].forEach((id) => { I.areas[id] = 1; });
  const F = folk(); F.smith = 3; F.baker = 3; Object.assign(I.tools, { pick: 1, bag: 1 });
  Object.assign(I.store, { log: 400, stone: 300, berry: 150, coin: 400, crystal: 20, honey: 10 }); };
const TRY_WAIT = (ids) => { const F = folk(); ids.forEach((id) => { F[id] = 2; }); };
const TRY_PETS = (ks) => { const P = state.isle.camp.pets; ks.forEach((k) => { P[k] = 1; }); };
const TRY_STATES = [
  ['start', 'Brand new island (empty beach)', null],
  ['mason', 'Friend: mason (fox) waits for a plot', () => TRY_WAIT(['mason'])],
  ['friends', 'Three friends wait (mason, knitter, miner)', () => TRY_WAIT(['mason', 'knitter', 'miner'])],
  ['cat', 'Pet: cat found, waits for a home', () => TRY_PETS(['cat'])],
  ['wolf', 'Pet: wolf found, waits for a den', () => TRY_PETS(['wolf'])],
  ['bear', 'Pet: bear found, waits for a home', () => TRY_PETS(['bear'])],
  ['pets', 'All three pets wait (cat, wolf, bear)', () => TRY_PETS(['cat', 'wolf', 'bear'])],
  ['mixed', 'Friend + pets wait (friends go first)', () => { TRY_WAIT(['knitter']); TRY_PETS(['cat', 'bear']); }],
  ['homes', 'Friends housed: home and town upgrades', () => { const F = folk(); ['knitter', 'fisher'].forEach((id) => { F[id] = 3; }); }],
  ['farm', 'Farm fields owned, ready to sow', () => { ['hf1', 'hf2', 'hf3'].forEach((id) => { state.isle.areas[id] = 1; }); }],
  ['decor', 'Decor on plots (buy at the town ring)', () => { ['hf1', 'hf2', 'hf3'].forEach((id) => { state.isle.areas[id] = 1; }); }],
  ['ending', 'After the ending: everything free', () => { const F = folk(); Object.keys(LOOP_FOLK).forEach((id) => { F[id] = 3; }); Object.keys(LOOP_MON).forEach((m) => { mons()[m] = 1; }); ['hf1', 'hf2', 'hf3'].forEach((id) => { state.isle.areas[id] = 1; }); }]
];
const TRY = { t: 0, ui: null };
function tryStep() {
  if (!ISLE_TRY) return;
  if (!TRY.ui) tryUi();
  if (state.isle.tryAs === ISLE_TRY || TRY.t < 0) return;
  if ((TRY.t += 1) < 20) return; /* a few frames in, so the island and its friends exist */
  TRY.t = -1; const S = TRY_STATES.find((q) => q[0] === ISLE_TRY);
  if (S && S[2]) { TRY_BASE(state.isle); S[2](); }
  state.isle.tryAs = ISLE_TRY; save();
  location.reload();
}
function tryUi() {
  const d = TRY.ui = document.createElement('div');
  d.style.cssText = 'position:fixed;bottom:10px;left:10px;z-index:9999;background:rgba(40,30,20,.82);color:#fff;font:13px system-ui,sans-serif;padding:6px 8px;border-radius:10px;display:flex;gap:6px;align-items:center';
  const sel = document.createElement('select'); sel.style.cssText = 'font:13px system-ui,sans-serif;max-width:62vw';
  TRY_STATES.forEach(([k, label]) => { const o = document.createElement('option'); o.value = k; o.textContent = label; if (k === ISLE_TRY) o.selected = true; sel.appendChild(o); });
  sel.onchange = () => { tryGo(sel.value); };
  const again = document.createElement('button'); again.textContent = 'Start over'; again.style.cssText = 'font:13px system-ui,sans-serif;background:#f3e3c3;color:#3a2a1a;border:0;border-radius:6px;padding:3px 8px';
  again.onclick = () => { try { localStorage.removeItem(SAVE_KEY); } catch (e) {} tryGo(ISLE_TRY); };
  ['pointerdown', 'touchstart', 'mousedown', 'keydown'].forEach((ev) => d.addEventListener(ev, (e) => e.stopPropagation()));
  d.append('Test state', sel, again); document.body.appendChild(d);
}
/* a ?try link goes to the same address with the new state; a published page (PIPS_TRY) keeps it in localStorage and reloads */
function tryGo(k) { try { localStorage.setItem('pip-isle-try-as', k); } catch (e) {}
  if (/[?&]try=/.test(location.search)) location.replace(location.pathname + location.search.replace(/([?&]try=)[a-z0-9]+/, '$1' + k)); else location.reload(); }
ISLE_STEPS.push(tryStep);
