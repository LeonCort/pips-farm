// Leon's First Morning character review. Drag to turn the four rigs, tap to isolate one.
function campModelPath(query,name){
  return (query.get('cast')==='previous'?'previous/':'')+name.toLowerCase()+'.glb';
}
async function campLineup(query){
  document.body.classList.add('terrainLab');
  const studio=new T.Scene(),lens=new T.OrthographicCamera(-2,2,1,-1,.1,30);
  studio.background=new T.Color('#accbc1');
  const sun=new T.DirectionalLight(0xfff3e4,.68),rim=new T.DirectionalLight(0xffe6bf,.57);
  sun.position.set(-3,4,4);rim.position.set(1,2,-3);
  studio.add(sun,rim,new T.HemisphereLight(0xfff9ef,0xffdbcd,.72));
  const names=['Rabbit','Pip','Mayor','Duck'];
  const cast=await Promise.all(names.map(async name=>{
    const response=await fetch('assets/isle/'+campModelPath(query,name));
    if(!response.ok)throw Error('Missing '+name);
    const bytes=await response.arrayBuffer();
    return loadCampModel(name==='Pip'?pipOutfit(bytes):neighbourGLB(bytes,name));
  }));
  const places=[-1.42,-.57,.41,1.46];
  const spot=campTextiles().spot;
  for(const {actor} of cast){
    studio.add(actor);
    const shadow=new T.Mesh(new T.PlaneGeometry(1.34,.83).rotateX(-Math.PI/2),
      new T.MeshBasicMaterial({map:spot,color:0x344c46,transparent:true,opacity:.67,depthWrite:false}));
    actor.add(shadow);
  }
  let angle=0,down=null,focus=names.indexOf(query.get('lineup')),start=0;
  const el=renderer.domElement;
  el.style.touchAction='none';
  el.onpointerdown=e=>{e.stopPropagation();down=e.clientX;start=angle;el.setPointerCapture(e.pointerId);};
  el.onpointermove=e=>{if(down!==null)angle=start+(e.clientX-down)*6/innerWidth;};
  el.onpointercancel=()=>{down=null;};
  el.onpointerup=e=>{
    if(down!==null&&Math.abs(e.clientX-down)<6){
      const x=(e.clientX/innerWidth-.5)*2*lens.right;
      focus=focus>=0?-1:places.reduce((i,p,j)=>Math.abs(p-x)<Math.abs(places[i]-x)?j:i,0);
    }
    down=null;
  };
  lens.position.set(0,1.56,8);lens.lookAt(0,.79,0);
  CURVE.u.strength.value=0;
  let previous=0;
  function show(now){
    const t=now*.001,dt=Math.min(.05,t-previous);previous=t;
    const a=innerWidth/innerHeight,h=Math.max(.94,(focus<0?2.05:.61)/a);
    if(lens.top!==h||lens.right!==h*a){
      lens.top=h;lens.bottom=-h;lens.right=h*a;lens.left=-h*a;lens.updateProjectionMatrix();
    }
    for(let i=0;i<cast.length;i++){
      const {actor,motion,parts}=cast[i];
      actor.visible=focus<0||focus===i;
      if(!actor.visible)continue;
      actor.position.x=focus<0?places[i]:0;actor.rotation.y=angle;
      if(actor.perform)actor.perform(dt,t,false,0,0);
      else{
        motion.Idle.apply(t/motion.Idle.duration%1,1);
        parts.get('Face').material.map.offset.x=morningBlink(t)<.48?.5:0;
      }
    }
    renderer.info.reset();renderer.render(studio,lens);
    requestAnimationFrame(show);
  }
  resize();show(0);$('boot')?.remove();
}
