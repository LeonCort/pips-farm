if (window.__farmTest) window.__farmTest = { go: (x, z) => target.set(x, 0, z), pip: () => [pip.position.x, pip.position.z], st: () => state, carry: () => carry.items.map((m) => m.userData.type).join(','), isle: () => isleTest() };
let started = false;
function start(data) {
  if (started) return; started = true;
  if(WAKE) { state=fresh(); state.sound=false; wakeMode(); return; }
  if(terrainPreview) { state=fresh(); state.sound=false;
    const review=new URLSearchParams(location.search);
    if(review.has('animations')&&campPortrait){
      morningStudio(review).catch(error=>{
        console.error(error);
        const boot=$('boot');
        if(boot)boot.textContent='Kunde inte ladda Pip. Ladda om sidan.';
      });
      return;
    }
    if(review.has('lineup')){
      campLineup(review).catch(error=>{
        console.error(error);
        $('boot')?.remove();
        terrainLab();
      });
      return;
    }
    if(terrainMode==='northwest' && review.get('brook')==='1' && brookScale(review)) rowanPreview('hazel');
    else if(['rowan','hazel'].includes(review.get('model')) && (terrainMode==='cottage' || (terrainMode==='northwest' && review.has('village')))) rowanPreview(review.get('model'));
    else terrainLab();
    return; }
  // Start Island at the review settings, respecting saved tablet preferences
  // and leaving the engine's first-run slow-device fallback active.
  let cap=60, level=2;
  try {
    const saved=+localStorage.getItem('pips-fps'), quality=GFX_NAMES.indexOf(localStorage.getItem('pips-gfx'));
    if(saved===120) cap=60;
    else if(FPS_OPTS.includes(saved)) cap=saved;
    if(quality>=0) level=quality;
  } catch(e) {}
  const params=new URLSearchParams(location.search);
  if(cottageStreet){
    const requested=GFX_NAMES.indexOf(params.get('quality'));
    if(requested>=0) level=requested;
    cap=60;
  }
  fpsCap=cap; gfxLv=level; gfxLow=level===0;
  const hot = data && data.state && data.state.v === 1 ? data.state : null;
  state = load() || hot || fresh(); /* the saved game first: a live-update snapshot can be from an older map (Leon's sunken middle, 2026-11-23) */
  isleInit(); { const c = document.querySelector(".coins"); if (c) c.style.display = "none"; }
  $('hint').hidden = !!state.moved; if(cottageStreet) cottageVillageStart(params); else if (avNew) openWardrobe(true);
  document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
  window.addEventListener('pagehide', save);
  lastT = performance.now(); requestAnimationFrame(frame);
}
const hotApi = window.claude && window.claude.hot;
if (hotApi && hotApi.snapshot) { try { hotApi.snapshot(() => ({ state })); } catch (e) {} }
if (hotApi && hotApi.ready) { try { hotApi.ready((d) => start(d || hotApi.data || {})); } catch (e) {} setTimeout(() => start({}), 1500); } else start((hotApi && hotApi.data) || {});
})();
