"""Generate a silent offline comparison from a working-tree snapshot and the new build.
Usage: python3 tools/island-review.py /path/to/snapshot/isle.html
"""
import base64
import sys
from pathlib import Path

root = Path(__file__).resolve().parents[1]
three = (root / 'three.min.js').read_text()
setup = """<script>
(()=>{
  let seed=12345;
  Math.random=()=>(seed=seed*16807%2147483647)/2147483647;
  const items=new Map(Object.entries({'pips-gfx':'ultra','pips-gfx-by':'hand','pips-fps':'60',
    'pips-avatar':JSON.stringify({skin:1,hc:1,hs:6,ts:0,bs:0,bc:0,sh:0,ss:1,sc:0})}));
  Object.defineProperty(window,'localStorage',{value:{getItem:k=>items.get(k)??null,
    setItem:(k,v)=>items.set(k,String(v)),removeItem:k=>items.delete(k)}});
  window.addEventListener('error',e=>parent.postMessage({failure:e.message},'*'));
})();
</script>"""
record = """
const samples=[];
function frame(now) {
  if(samples.length>=90) return;
"""
capture = """
samples.push(performance.now());
step(1/60);
if(samples.length===90){
  const frames=[], intervals=samples.slice(30).map((t,i)=>t-samples[29+i]).sort((a,b)=>a-b);
  function shoot(){
    fxFrame(0);
    frames.push({image:renderer.domElement.toDataURL('image/jpeg',.97),
      triangles:renderer.info.render.triangles,calls:renderer.info.render.calls});
  }
  shoot();
  cam.position.set(-2.2,3.35,1.35); cam.lookAt(-2.2,.7,-3.22); shoot();
  cam.position.set(3.1,3.1,.7); cam.lookAt(3.3,.81,-4.58); shoot();
  villageCobbles();
  step(1/60);
  cam.position.set(.35,4.2,6.6); cam.lookAt(0,.1,2.4); shoot();
  parent.postMessage({frames,median:intervals[30],p95:intervals[56],quality:GFX_NAMES[gfxLv],cap:fpsCap},'*');
}
"""


def wrap(path):
    s = path.read_text()
    for a, b in [
        ('<head>', '<head>' + setup), ('rel="stylesheet"', 'rel="x"'),
        ('this.out.connect(this.ctx.destination);', ''), ('master.connect(o.dest || ctx.destination);', ''),
        ('state = load() || hot || fresh();', 'state = fresh();state.moved=true;state.clock=DAY*.17;state.sound=false;'),
        ('function frame(now) {', record),
        ('try { step(dt); } catch (e) { if (LOG) LOG.caught(e); else console.error(e); }', 'try {' + capture + "} catch (e) { parent.postMessage({failure:e.message},'*'); throw e; }"),
        ('<script src="three.min.js"></script>', '<script>' + three + '</script>')
    ]:
        assert a in s, a
        s = s.replace(a, b)
    return base64.b64encode(s.encode()).decode()


html = """<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Pip’s Island · World study</title>
<style>
*{box-sizing:border-box}body{background:#102e33;color:#fff4d9;font:16px system-ui;margin:0;padding:3vw}
h1{font-size:clamp(24px,3vw,44px);margin:0 0 8px}small,p{color:#abd2c8}
nav{display:flex;flex-wrap:wrap;gap:8px;margin:20px 0}
button{color:inherit;background:#295054;border:none;border-radius:22px;padding:10px 19px;font:600 15px system-ui;cursor:pointer}
button[aria-pressed=true]{background:#ffd47d;color:#113135}
main{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}
img{display:block;width:100%;margin:12px 0;border-radius:14px}
iframe{position:fixed;inset:0;width:1200px;height:800px;opacity:.001;pointer-events:none;border:0}
@media(max-width:800px){main{grid-template-columns:1fr}}
</style>
<h1>Pip’s Island · World study</h1>
<small>Matching cameras · Seed 12345 · Daylight · Silent</small>
<nav></nav><main></main><p id="status">Rendering the original island…</p>
<script>
const sources=['BEFORE64','AFTER64'], pairs=[], names=['Camp','Tent & kennel','Noticeboard','Paved street'];
const stage=document.querySelector('main'), msg=document.getElementById('status');
let choice=0,child;
function display(n) {
  choice=n; stage.replaceChildren();
  document.querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-pressed',String(n===i)));
  pairs.forEach((result,i)=>{
    const f=result.frames[n], title=i?'Remaster':'Original';
    const panel=document.createElement('article');
    panel.innerHTML='<b>'+title+'</b><a><img></a><small>'+result.quality+' · '+result.cap+' FPS cap · '+f.calls+
      ' calls · '+f.triangles.toLocaleString()+' triangles<br>Camp frame intervals, median '+result.median.toFixed(1)+
      ' ms · p95 '+result.p95.toFixed(1)+' ms</small>';
    const link=panel.querySelector('a');
    link.download='Island-'+title+'-'+n+'.jpg'; link.href=f.image;
    panel.querySelector('img').src=f.image; stage.appendChild(panel);
  });
}
names.forEach((name,i)=>{const b=document.createElement('button');b.textContent=name;b.onclick=()=>display(i);document.querySelector('nav').appendChild(b)});
function run(){
  child=document.createElement('iframe');child.setAttribute('sandbox','allow-scripts');
  child.srcdoc=new TextDecoder().decode(Uint8Array.from(atob(sources[pairs.length]),c=>c.charCodeAt(0)));
  document.body.appendChild(child);
}
window.addEventListener('message',e=>{
  if(!child || e.source!==child.contentWindow) return;
  if(e.data?.failure){msg.textContent=e.data.failure;return}
  if(!e.data?.frames) return;
  pairs.push(e.data);child.remove();child=null;display(choice);
  if(pairs.length===1){msg.textContent='Rendering the remaster…';run()}
  else msg.textContent='Select any frame to save it. The paved street view simulates completing the mason’s upgrade.';
});
display(0);run();
</script>"""
result = html.replace('BEFORE64',wrap(Path(sys.argv[1]))).replace('AFTER64',wrap(root/'isle.html'))
(root/'build/Island-Review.html').write_text(result)
