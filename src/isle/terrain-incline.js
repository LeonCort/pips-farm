// Leon's one-use incline kit. A placement records the chosen section of rim,
// never a mesh or a second set of heights. Recheck it when the terrain loads.
function morningInclineSite(m,x,level){
  if(!Number.isFinite(x)||Math.abs(x)>25||(level!==0&&level!==1))return null;
  const ridge=m.world.yard.study.ridge,base=.57+1.5*level;
  // Find the south face from its distance field. Reject corners and side faces.
  let z=-9;
  for(let i=0;i<6;i++)z-=ridge.rim(x,z,level);
  const foot=z+2.36,top=z-.62;
  for(let i=-4;i<=4;i++){
    const a=x+i*.22;
    if(Math.abs(ridge.rim(a,z,level))>.21)return null;
    for(let j=0;j<=20;j++){
      const b=foot+.24-j*.18;
      if(m.edge(a,b)>-4.9||m.bank(a,b)<.51||ridge.brook(a,b)<.42||
        ridge.rung(a,b)>=0||m.support.blocked(pip.position,a,b))return null;
      const d=ridge.rim(a,b,level);
      if(Math.abs(d)>.43&&(ridge.blocked(a,b)||Math.abs(m.field.at(a,b)-base-(d<0?1.5:0))>.08))return null;
    }
  }
  return {x,z,base,foot,top,level};
}

function morningIncline(scene,m,craft,gear,arm,place){
  const plan=m.world.yard.study,key=plan.workshop?'pips-workshop-incline-v1':'pips-practice-incline-v1',p=pip.position;
  const stairs=craft(add=>{
    // Wide plank noses project beyond the recessed stringers. Three
    // broader landing boards keep the top quiet against the grass.
    for(let i=0;i<11;i++){
      const landing=i>=8,y=Math.min(8,i+1)*.1875;
      const z=landing?-1.92-(i-7.5)*.4:-(i+.5)*.24;
      const depth=landing?.395:.275;
      add(box(1.81,.108,depth).translate(0,y-.044,z),['#ffc374','#ffce84','#f7b264'][i%3],'driftwood');
      if(!landing)add(box(1.42,.046,.16).translate(0,y-.123,z-.035),'#98562b','wood');
      for(const s of [-1,1])add(cyl(.021,.021,.013,6).translate(.62*s,y+.014,z),'#cb8e4a','brass');
    }
    for(const s of [-1,1]){
      const x=.775*s;
      add(box(.16,.23,2.52).rotateX(.663).translate(.62*s,.65,-.96),'#945029','wood');
      add(box(.16,.18,1.3).translate(.62*s,1.34,-2.5),'#945029','wood');
      for(const z of [-.24,-1.92]){
        const y=-z*.78125;
        add(box(.17,y+.31,.17).translate(x,(y+.31)*.5,z),'#9d5731','wood');
        add(box(.19,.115,.19).translate(x,y+.24,z),'#128f82','cloth');
        add(box(.205,.065,.205).translate(x,y+.34,z),'#ffcb71','wood');
      }
    }
  });
  // Align the grain along each plank after the shared craft batch bakes UVs.
  const geometry=stairs.children[0].geometry,{position,uv,coat}=geometry.attributes;
  if(coat)for(let i=0;i<position.count;i++){
    if(islandFinishIds[coat.getX(i)]==='driftwood')
      uv.setXY(i,position.getY(i)+position.getZ(i),position.getX(i)*.45);
  }
  stairs.visible=false;stairs.name='Meadow incline';scene.add(stairs);
  const kit=gear.incline=craft(add=>{
    for(let i=0;i<3;i++)add(box(.6,.11,.34).translate(0,i*.125,0),'#ffc474','wood');
    for(const x of [-.18,.18])add(box(.075,.385,.36).translate(x,.125,0),'#129785','cloth');
  });
  kit.scale.setScalar(.78);kit.visible=false;arm.g.add(kit);
  function install(site){
    plan.inclineBuilt=true;
    const {x,base,foot,top}=site;
    stairs.position.set(x,base,foot);stairs.visible=true;stairs.scale.setScalar(1);
    // Reserve room for the actor either side of the centre line. The
    // side planks are solid from the first step to the upper posts.
    const inside=(a,b)=>Math.abs(a-x)<=.46&&b<=foot&&b>=top;
    const cheek=(a,b)=>b<=foot&&b>=foot-2.16&&Math.abs(a-x)<1.02&&!inside(a,b);
    // Round the transitions at the risers, keeping the centre of each
    // step at board height. Deck support also routes paw and boot shadows.
    function floor(a,b){
      const t=clamp((foot-b)/.24+.5,0,8),i=Math.floor(t);
      const h=i+smooth(0,1,t-i);
      return base+(i===0?.1975*smooth(.5,1,t):.01+.1875*h);
    }
    const priorDeck=m.onDeck,priorY=m.deckY;
    m.onIncline=inside;
    m.onDeck=(a,b)=>inside(a,b)||priorDeck(a,b);
    m.deckY=(b,a)=>inside(a,b)?floor(a,b):priorY(b,a);
    const travel=m.travel,wall=m.wall;
    // Use the same slope for the walker, route probes and the companion.
    // Enter at either end. Sideways shortcuts must never step into midair.
    m.travel=(v,a,b)=>{
      if(cheek(a,b))return NaN;
      const on=inside(a,b),y=on?floor(a,b):travel(v,a,b);
      const outsideX=on?v.x:a;
      if(on!==inside(v.x,v.z)&&Math.abs(outsideX-x)>.46&&Math.abs(v.y-y)>.18)return NaN;
      return y;
    };
    m.wall=(a,b)=>cheek(a,b)||!inside(a,b)&&wall(a,b);
    m.anchors.push([x,foot+.1,base],[x,top-.12,base+1.5]);
    for(let i=0;i<4;i++)m.world.yard.study.mow(x,foot+.18-.93*i,1.12);
    m.incline=site;
  }
  let saved;
  try{saved=JSON.parse(localStorage.getItem(key));}catch(_){}
  const restored=saved&&morningInclineSite(m,saved.x,saved.level);
  if(restored)install(restored);
  const pos=[-12.14,-10.34],prop=place(kit.clone(),pos);
  prop.visible=!restored&&!plan.workshop;
  const pick={kind:'incline',pos,prop,pickTravel:true};
  // The placement overlay shares the final silhouette but casts no shadow.
  const outline=new T.Group();
  outline.add(new T.Mesh(geometry,new T.MeshBasicMaterial({
    color:'#fff3ae',transparent:true,opacity:.32,depthWrite:false,vertexColors:true
  })));
  const lines=[];
  for(let i=0;i<8;i++){
    const y=(i+1)*.1875+.02,z=-.24*i;
    lines.push(-.905,y,z,.905,y,z);
    for(const a of [-.905,.905])lines.push(a,y,z,a,y,z-.24,a,y,z,a,y-.1875,z);
  }
  for(const a of [-.905,.905])lines.push(a,1.52,-1.92,a,1.52,-3.12);
  lines.push(-.905,1.52,-3.12,.905,1.52,-3.12);
  const edges=new T.BufferGeometry();
  edges.setAttribute('position',new T.Float32BufferAttribute(lines,3));
  outline.add(new T.LineSegments(edges,new T.LineBasicMaterial({color:'#fff8bc'})));
  outline.visible=false;scene.add(outline);
  let lastX,lastLevel,site,action;
  function aim(active,hidden){
    outline.visible=false;
    if(hidden||m.incline)return null;
    if(prop.visible&&Math.hypot(p.x-pos[0],p.z-pos[1])<1.6)return pick;
    if(active!=='incline'||Math.cos(pip.rotation.y)>-.7)return null;
    const x=Math.round(p.x*10)/10,level=Math.round((p.y-.57)/1.5);
    if(lastX!==x||lastLevel!==level){
      lastX=x;lastLevel=level;site=morningInclineSite(m,x,level);
      if(site)action={kind:'incline',site,pos:[x,site.top]};
    }
    if(!site||p.z<site.foot+.17||p.z>site.foot+1.15||
      !Number.isFinite(m.support.step(p,p.x,p.z)))return null;
    outline.position.set(x,site.base,site.foot);outline.visible=true;
    return action;
  }
  function build(n){
    if(aim('incline',false)!==n)return false;
    const site=morningInclineSite(m,n.site.x,n.site.level);
    if(!site||m.incline)return false;
    outline.visible=false;
    stairs.position.set(site.x,site.base,site.foot);stairs.visible=true;
    stairs.scale.y=.01;
    return site;
  }
  function animate(site,u){
    stairs.scale.y=reduced?1:smooth(0,.82,u)+.035*Math.sin(Math.PI*smooth(.82,1,u));
    if(u<1)return;
    install(site);
    try{localStorage.setItem(key,JSON.stringify({x:site.x,level:site.level}));}catch(_){}
    brookSound('basket');
  }
  return {aim,build,animate};
}
