"""After tools/build.py, generate an offline, silent A/B from the built island."""
from pathlib import Path
root = Path(__file__).resolve().parents[1]
page = (root / 'build/test-isle.html').read_text()


def replace(old, new):
    global page
    assert page.count(old) == 1, old
    page = page.replace(old, new)


replace('<head>', '''<head><script>
(()=> {
  let seed = 12345;
  Math.random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const prefs = new Map(Object.entries({'pips-fps':'60','pips-gfx':'ultra','pips-gfx-by':'hand',
    'pips-avatar':JSON.stringify({skin:1,hs:6,hc:1,ts:0,sh:0,bs:0,bc:0,ss:1,sc:0})}));
  Object.defineProperty(window,'localStorage',{value:{
    getItem:k=>prefs.get(k)??null,setItem:(k,v)=>prefs.set(k,String(v)),removeItem:k=>prefs.delete(k)
  }});
})();
</script>''')
replace('master.connect(o.dest || ctx.destination);', '')
replace('this.out.connect(this.ctx.destination);', '')
replace('state = load() || hot || fresh();', 'state = fresh(); state.moved = true; state.clock = DAY*.17; state.sound = false;')
replace('function frame(now) {', '''
const reviewTimes = [];
let reviewPlaying = false;
function frame(now) {
  if (!reviewPlaying && reviewTimes.length >= 100) return;''')
replace('try { step(dt);', '''try {
  if (reviewPlaying) step(dt);
  else {
    reviewTimes.push(performance.now());
    step(1/60);
    if (reviewTimes.length === 100) reviewPip();
  }''')
replace('const LOG = window.PipsLog;', '''
function reviewPip() {
  const panel = document.createElement('dialog');
  panel.id = 'pipReview';
  panel.innerHTML = `
  <style>
  #pipReview{background:#122c31;color:#fef5da;position:fixed;inset:0;width:100vw;height:100dvh;
   max-width:none;max-height:none;box-sizing:border-box;border:0;padding:16px;margin:0;
   font:15px system-ui;visibility:visible!important;overflow:auto;touch-action:pan-y}
  #pipReview *{visibility:visible!important;box-sizing:border-box}
  #pipReview nav{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-bottom:12px}
  #pipReview strong{font-size:21px;margin-right:auto}
  #pipReview button{position:static;background:#28474a;color:inherit;padding:9px 14px;border:0;
   border-radius:24px;cursor:pointer;font:600 14px system-ui;box-shadow:none}
  #pipReview button[aria-pressed=true]{background:#ffd479;color:#122c31}
  #pipReview section{display:grid;grid-template-columns:1fr 1fr;gap:10px}
  #pipReview img{display:block;width:100%;margin:7px 0;border-radius:10px}
  #pipReview a{color:inherit;text-decoration:none;min-width:0}
  #pipReview small{display:block;color:#b6d6cc;font:13px/1.6 system-ui}
  @media(max-width:760px){#pipReview section{grid-template-columns:1fr}}
  </style>
  <nav><strong>Pip’s Island</strong></nav><section></section><p></p><small>Click an image to save the full frame. Audio is off. Reload after playing to return to this comparison.</small>`;
  document.body.appendChild(panel);
  panel.showModal();
  panel.oncancel = e => e.preventDefault();
  const gameplay = cam.clone(), p = pip.position.clone();
  const names = ['Gameplay','Three-quarter','Wardrobe','Jacket','Rain'];
  const times = reviewTimes.slice(40).map((t,i)=>t-reviewTimes[i+39]).sort((a,b)=>a-b);
  function show(n) {
    panel.querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===n)));
    const grid = panel.querySelector('section');
    grid.replaceChildren();
    cam.copy(gameplay);
    if (n === 2) {
      const k = (aspect < 1 ? 1.5 : 1.15)*.3;
      cam.position.set(camFocus.x,9.5*k,camFocus.z+8.5*k);
      cam.lookAt(camFocus.x+(aspect<1?0:.75),.55,camFocus.z+.3+(aspect<1?.55:-.1));
    } else if (n !== 0) {
      cam.position.set(p.x,p.y+1.29,p.z+3.12);
      cam.lookAt(p.x,p.y+.8,p.z);
    }
    pip.rotation.y = [Math.PI,-.57,0,Math.PI,.45][n];
    pb.rotation.z = 0;
    for (const v of [4,2]) {
      PIP2.v = v;
      buildAvatar();
      rainGearShow(n===4);
      p2Count();
      fxFrame(0);
      const a = document.createElement('a'), label = v===4?'Before':'After';
      a.download = 'Pip-'+names[n]+'-'+label+'.png';
      a.href = renderer.domElement.toDataURL('image/png');
      a.innerHTML = '<b>'+label+'</b><img alt="'+label+'"><small>Pip · '+PIP2.cost.tris.toLocaleString()+
        ' triangles · '+PIP2.cost.meshes+' meshes<br>Scene · '+renderer.info.render.calls+
        ' calls · '+renderer.info.render.triangles.toLocaleString()+' triangles</small>';
      a.querySelector('img').src = a.href;
      grid.appendChild(a);
    }
    panel.querySelector('p').textContent = GFX_NAMES[gfxLv]+' · '+fpsCap+' FPS cap · Seed 12345 · Frame 100 · After, last 60 frame intervals, median '+
      times[30].toFixed(1)+' ms, p95 '+times[56].toFixed(1)+' ms';
  }
  names.forEach((name,n)=>{
    const b = document.createElement('button');
    b.textContent = name; b.onclick = ()=>show(n); panel.querySelector('nav').appendChild(b);
  });
  for (const v of [4,2]) {
    const play = document.createElement('button');
    play.textContent = v===4 ? 'Play original' : 'Play remaster';
    play.onclick = () => {
      cam.copy(gameplay);
      PIP2.v = v;
      buildAvatar();
      rainGearShow(false);
      panel.close(); panel.remove();
      reviewPlaying = true;
      lastT = performance.now();
      requestAnimationFrame(frame);
    };
    panel.querySelector('nav').appendChild(play);
  }
  show(0);
}
const LOG = window.PipsLog;''')
replace('<script src="../three.min.js"></script>', '<script>' + (root/'three.min.js').read_text() + '</script>')
(root/'build/Pip-Remaster.html').write_text(page)
