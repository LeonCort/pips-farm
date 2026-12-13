"""Build a muted, deterministic five-way WebGL study from the current Island build.
Run python3 tools/build.py then python3 tools/lighting-review.py. Open
build/Lighting.html and save the recorded frames once the five runs finish.
"""
import base64
from pathlib import Path

root = Path(__file__).resolve().parents[1]
three = (root / 'three.min.js').read_text()
setup = """<script>
(()=>{
  let seed=12345;
  Math.random=()=>(seed=seed*16807%2147483647)/2147483647;
  Object.defineProperty(window,'devicePixelRatio',{value:1.5});
  const items=new Map(Object.entries({'pips-gfx':'ultra','pips-gfx-by':'hand','pips-fps':'60',
    'pips-avatar':JSON.stringify({skin:1,hc:1,hs:6,ts:0,bs:0,bc:0,sh:0,ss:1,sc:0})}));
  Object.defineProperty(window,'localStorage',{value:{getItem:k=>items.get(k)??null,
    setItem:(k,v)=>items.set(k,String(v)),removeItem:k=>items.delete(k)}});
  window.addEventListener('error',e=>parent.postMessage({failure:e.message},'*'));
})();
</script>"""
record = """
const samples=[];
const reportShader=console.error;
console.error=(...args)=>{if(String(args[0]).includes('Shader'))parent.postMessage({failure:args.join(' ').slice(0,600)},'*');reportShader(...args)};

function frame(now) {
  if(samples.length>=150) return;
"""
capture = """
samples.push(performance.now());
step(1/60);
if(samples.length===150){
  const frames=[], intervals=samples.slice(60).map((t,i)=>t-samples[59+i]).sort((a,b)=>a-b);
  function shoot(){
    fxFrame(0);
    frames.push({camera:cam.position.toArray(),clock:state.clock,x:pip.position.x,z:pip.position.z,grass:GR.mesh?.geometry.instanceCount,quality:GFX_NAMES[gfxLv],image:renderer.domElement.toDataURL('image/jpeg',.90),
      triangles:renderer.info.render.triangles,calls:renderer.info.render.calls});
  }

  shoot();
  function view(x,y,z,a,b,c){cam.position.set(x,y,z);cam.lookAt(a,b,c);shoot();}
  view(-.3,4.7,6.6,0,.4,-1.7);
  view(-2.2,2.6,.9,-2.8,.78,-3.3);
  view(2,3.8,1,3.35,.76,-4.25);
  function phase(f,lv){
    if(gfxLv!==lv) gfxSet(lv,true);
    state.clock=DAY*f; FX.k.sun=FX.k.gold=null; step(1/60);
    view(-.3,4.7,6.6,0,.4,-1.7);
  }
  phase(.585,2); phase(.8,2); phase(.17,0); phase(.17,1); phase(.17,2);
  parent.postMessage({frames,median:intervals[45],p95:intervals[85],quality:GFX_NAMES[gfxLv],cap:fpsCap},'*');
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


html = """<!doctype html><meta charset="utf-8"><title>Island lighting study</title>
<style>body{background:#142c35;color:white;font:18px system-ui;padding:4vw}a{color:gold}
iframe{position:fixed;inset:0;width:960px;height:640px;opacity:.001;pointer-events:none;border:0}</style>
<h1>Island lighting study</h1><pre></pre><a></a>
<script>
const modes=['baseline','light','materials','combined','graded'],results=[];
const base=new TextDecoder().decode(Uint8Array.from(atob('DATA64'),c=>c.charCodeAt(0)));
const msg=document.querySelector('pre');
let child;
function run(){
  const mode=modes[results.length];
  msg.textContent+='Rendering '+mode+'… ';
  child=document.createElement('iframe');child.setAttribute('sandbox','allow-scripts');
  child.srcdoc=base.replace("islandLook(new URLSearchParams(location.search).get('render'))","islandLook('"+mode+"')");
  document.body.appendChild(child);
}
window.addEventListener('message',e=>{
  if(!child || e.source!==child.contentWindow) return;
  if(e.data?.failure){msg.textContent+=e.data.failure;child.remove();child=null;return}
  if(!e.data?.frames) return;
  msg.textContent+=e.data.median.toFixed(1)+' ms median, '+e.data.p95.toFixed(1)+' ms p95\\n';
  results.push({...e.data,mode:modes[results.length]});child.remove();child=null;
  if(results.length<modes.length)run();
  else {
    const a=document.querySelector('a');
    a.href=URL.createObjectURL(new Blob([JSON.stringify(results)],{type:'application/json'}));
    a.download='LightStudy01.json';a.innerText='Save study';
  }
});
run();
</script>"""
(root/'build/Lighting.html').write_text(html.replace('DATA64',wrap(root/'isle.html')))
