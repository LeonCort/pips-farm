// Phase C (Leon, Dec 15). Compare one occupied lot without replacing the
// host camera, environment, clock, player movement or post-processing.
const cottageReview=new URLSearchParams(location.search).get('house');
const cottageCompare=cottageReview==='original'||cottageReview==='new';
let cottageVillage=null;
function cottageLot(scene,original,x,z,at){
  // Normalise the wall width to the same 1.8 m plot as loopHouse.
  const scale=1.8/4,y=at(x,z);
  const model=cottageBuild((u,v)=>(at(x+scale*u,z+scale*v)-y)/scale);
  model.root.scale.setScalar(scale);
  model.root.position.set(x,y,z);
  scene.add(model.root);
  const button=document.createElement('button');
  button.type='button';button.setAttribute('aria-label','Byt hus');
  button.innerHTML='<svg width="32" height="32" viewBox="0 0 32 32" stroke="currentColor" stroke-width="2.4" fill="none" stroke-linejoin="round"><path d="M2 16L16 4L30 16M6 13V28H26V13M10 20H22L18 16M22 20L18 24"/></svg>';
  button.style.cssText='position:fixed;display:grid!important;place-items:center;top:39%;left:max(12px,env(safe-area-inset-left));width:52px;height:52px;z-index:45;border:3px solid #fff9dc;border-radius:50%;box-shadow:0 3px 6px #40200855;touch-action:manipulation';
  document.body.appendChild(button);
  const meter=new URLSearchParams(location.search).has('meter')?document.createElement('output'):null;
  if(meter){
    meter.style.cssText='display:block!important;position:fixed;left:12px;top:31%;pointer-events:none;z-index:45;background:#22303cdd;color:white;border-radius:9px;padding:5px;font:12px monospace;white-space:pre';
    document.body.appendChild(meter);
  }
  let current,frames=0,since=0;
  function select(on){
    current=on;
    frames=0;since=performance.now();
    if(meter) meter.textContent='';
    original.visible=!on; model.root.visible=on;
    button.setAttribute('aria-pressed',String(on));
    button.style.background=on?'#25786d':'#fff5d8';button.style.color=on?'#fff5d8':'#603e28';
  }
  select(cottageReview==='new');
  button.onclick=()=>select(!current);
  const amber=new T.Color('#ff9f3c');
  function frame(night){
    // fxCompose sums every pass. Read the last completed frame.
    if(meter){
      const now=performance.now();
      frames++;
      if(now-since>=1000){
        const info=renderer.info.render;
        meter.textContent=Math.round(1000*frames/(now-since))+' fps · '+info.calls+' draws\n'+info.triangles+' tris';
        frames=0;since=now;
      }
    }
    model.cap.visible=season==='winter';
    model.lit.emissive.copy(amber).multiplyScalar(night);
  }
  return {model,original,button,frame};
}
function cottageVillageStart(params){
  const h=HOUSES.mason;
  pip.position.set(h.x,0,h.z+2.2);pip.rotation.y=Math.PI;
  target.copy(pip.position);camFocus.copy(pip.position);
  dog.g.position.set(h.x-.8,0,h.z+2.6);
  timeHold=true;state.clock=({dawn:.025,dusk:.62,night:.8}[params.get('time')]||.29)*DAY;
  previewWeather(params.has('rain')?'heavy':'clear',true);
  cottageVillage=cottageLot(sc,LP.folk.mason.house,h.x,h.z,()=>0);
}
