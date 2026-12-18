// Disposable opening studies. All coordinates in a preset are local metres.
// Paths, collision, scenery, prompts and interaction share the same anchors.
function morningPlan(params){
  const opening=params.get('opening');
  if(!['green','cove'].includes(opening))return null;
  const green=opening==='green';
  const map=green?{
    host:[0,3],smith:[4,-2],sites:[[-4,1],[5,2]],gate:[-2,-7],
    wood:[[-3.1,2.9],[2,4],[4,5],[-5,4],[-6,-2],[0,-3],[3,-5],[-4,-5],[7,-2],[1,-6]],
    stone:[[-2,5],[2,1],[-3,-2],[7,4]],
    trees:[[-7,2],[-8,-4],[-5,7],[8,1],[9,-4],[7,7],[.95,-.65],[7,-7]],
    pond:[-12,-2,4.7]
  }:{
    host:[0,4],smith:[8,-7],sites:[[-4,2],[5,-1]],gate:[0,-10],
    wood:[[-2,4],[3,5],[-5,5],[7,2],[-3,-2],[2,-4],[7,-4],[10,-5],[5,-8],[-1,-6]],
    stone:[[-3,6],[1,1],[3,-2],[9,0]],
    trees:[[-7,4],[-5,8],[6,6],[9,4],[11,-2],[4,-6],[11,-10],[-3,-5]],
    pond:[-12,-4,6.1]
  };
  const origin=[32,0],point=([x,z])=>[origin[0]+x,origin[1]+z];
  const host=point(map.host),smith=point(map.smith),gate=point(map.gate);
  const spawn=[host[0],host[1]+1.25],chest=[gate[0],gate[1]-3];
  const sites=map.sites.map(point),fires=sites.map(([x,z],i)=>[x+(i?-1.65:1.65),z+1.35]);
  const [a,b]=point(map.pond),bank=(x,z)=>Math.hypot(x-a,z-b)-map.pond[2]+.16*Math.sin(x+z*.55);
  const grade=(x,z,y,d)=>{
    const blend=smooth(.12,1,d)*(1-smooth(0,3,Math.max(18-x,x-44,-15-z,z-8)));
    const level=2.43+1.02*smooth(green?7.6:4,green?10:6.4,-z);
    return y+(level-y)*blend;
  };
  const paths=[[[32,8],host,point(green?[1.7,.3]:[2,0]),smith],
    [smith,point([map.gate[0]+2,map.gate[1]+2]),gate,chest],
    ...fires.map(f=>[host,f])];
  const clear=[...sites,...fires,host,smith,gate,chest];
  return {opening,paths,spawn,host,smith,gate,chest,sites,fires,bank,grade,
    wood:map.wood.map(point),stone:map.stone.map(point),trees:map.trees.map(point),
    bare:(x,z)=>clear.some(([u,v])=>Math.hypot(x-u,z-v)<1.17)};
}

// A request has a giver, a cost and a reward. Only resources actually
// handed over are consumed. Stockpiling doesn't skip the conversation.
function morningStory(){
  return [
    {id:'hello',actor:'host',reward:'tent'},
    {id:'choose'},{id:'pitch'},
    {id:'hearth',actor:'host',cost:{wood:3,stone:2},reward:'fire'},
    {id:'light'},
    {id:'trade',actor:'smith',cost:{wood:5},reward:'axe'},
    {id:'fell'},{id:'find'},{id:'home'}
  ];
}

function morningGame(scene,m,blocks,control,bar){
  const plan=m.world.yard.study,p=pip.position,at=m.field.at;
  const {craft,wood,stones,v}=brookResourceKit(),steps=brookFootsteps();
  const story=morningStory(),bag={wood:0,stone:0};
  let index=0,accepted=false,site=-1,busy=null,held=false,hits=0;
  const stage=()=>story[index];
  let quiet=0;
  const icons={host:'💬',smith:'💬',wood:'🪵',stone:'🪨',fire:'🔥',tent:'⛺',axe:'🪓',find:'🎁',home:'🏮'};
  const names={host:'Prata med stickaren',smith:'Prata med snickaren',wood:'Samla en gren',stone:'Samla sten',fire:'Tänd elden',tent:'Res tältet',axe:'Hugg stocken',find:'Öppna kistan',home:'Häng upp lyktan'};
  function place(g,[x,z],radius=0){
    g.position.set(x,at(x,z),z);scene.add(g);
    if(radius)blocks.push([x,z,radius]);
    return g;
  }
  function tree(pos,i){
    const g=place(propTree(i%3?'tree':'pine',380+i,1),pos,.46);
    g.scale.setScalar(.85+.12*(i%4));
    m.trees.push({g,x:pos[0],z:pos[1],top:new T.Box3().setFromObject(g).max.y,radius:1.4,alpha:1,parts:null});
  }
  plan.trees.forEach(tree);
  const people={host:place(loopFolkModel('knitter'),plan.host,.33),smith:place(loopFolkModel('mason'),plan.smith,.34)};
  const [sx,sz]=plan.smith;
  place(benchShelter(craft),[sx,sz-1.6],1.23);
  const [hx,hz]=plan.host;
  function tent(pos,color){
    const g=place(new T.Group(),pos);
    propTent(g,1.04,.87,1.5,false,color,'#ffe5ad');furnishTent(g,craft,false);
    return g;
  }
  tent([hx-1.25,hz-1.66],'#ce6861');blocks.push([hx-1.25,hz-1.66,.94]);
  const camps=plan.sites.map((pos,i)=>{
    const g=tent(pos,i?'#428a85':'#e69b39');g.visible=false;
    const stakes=place(craft(add=>{
      for(const x of [-.9,.9])for(const z of [-.72,.72]){
        add(cyl(.043,.052,.44,8).translate(x,.2,z),'#88552d','wood');
        add(box(.23,.115,.03).translate(x+.09,.35,z),i?'#428a85':'#ffb233','cloth');
      }
    }),pos);
    const brush=place(wood(true),pos);
    return {g,stakes,brush};
  });
  const drops=['wood','stone'].flatMap(kind=>plan[kind].map((pos,i)=>{
    const g=place(kind==='wood'?wood(false):stones(),pos);
    g.rotation.y=i*1.74;g.scale.setScalar(1.25);
    return {kind,pos,g};
  }));
  const [gx,gz]=plan.gate;
  const log=place(craft((add,oval,limb)=>{
    limb(v(-1.6,.33,0),v(1.6,.3,0),.33,.29);
    for(const s of [-1,1])limb(v(s*1.6,.31,0),v(s*1.64,.31,0),.265,.26,'#edb974','wood');
    limb(v(-.85,.4,0),v(-1.2,.92,.28),.13,.08);
  }),plan.gate);
  const barrier=[];
  for(let i=-6;i<=6;i++){
    const block=[gx+i*.67,gz,.42];blocks.push(block);
    if(Math.abs(i)<3)barrier.push(block);
    else place(craft((add,oval)=>{
      oval(0,.52,0,.68,.68,.66,i%2?'#699345':'#487a45','leaf');
      oval(.2,.82,.29,.45,.46,.39,'#87b64b','leaf');
    }),block);
  }
  for(const s of [-1,1])tree([gx+s*4.4,gz-1.1],s+13);
  const chest=place(new T.Group(),plan.chest,.4),lid=new T.Group();
  lid.position.set(0,.42,-.24);chest.add(lid);propChest(chest,lid);
  const lamp=craft((add,oval)=>{
    add(cyl(.045,.065,1.65,8).translate(0,.8,0),'#865536','wood');
    add(box(.54,.075,.08).translate(.17,1.57,0),'#865536','wood');
    add(box(.24,.34,.24).translate(.31,1.31,0),'#ffdf76','brass');
    for(const y of [1.12,1.5])add(box(.32,.058,.32).translate(.31,y,0),'#496b64','boards');
  });
  const fire=new T.Group(),flame=new T.Group();propFire(fire);fire.add(flame);
  for(let i=0;i<5;i++){
    const f=new T.Mesh(new T.OctahedronGeometry(.15),new T.MeshBasicMaterial({color:i%2?0xffde55:0xff7926}));
    f.position.set(.13*Math.sin(i*3),.28,.13*Math.cos(i*3));flame.add(f);
  }
  const arm=limbs.find(l=>l.arm&&l.g.position.x<0),award=TOOL.axe.clone();
  if(arm)arm.g.add(TOOL.axe);
  scene.add(award);award.visible=TOOL.axe.visible=false;
  const distance=([x,z])=>Math.hypot(x-p.x,z-p.z);
  function targets(){
    const job=stage();
    if(!job)return [];
    if(job.actor){
      if(accepted){
        const needed=drops.filter(d=>d.g.visible && bag[d.kind]<job.cost[d.kind]);
        if(needed.length)return needed.sort((a,b)=>distance(a.pos)-distance(b.pos));
      }
      return [{kind:job.actor,pos:plan[job.actor]}];
    }
    switch(job.id){
      case 'choose':return camps.map((_,i)=>({pos:plan.sites[i],kind:'tent',i})).sort((a,b)=>distance(a.pos)-distance(b.pos));
      case 'pitch':return [{pos:plan.sites[site],kind:'tent'}];
      case 'light':return [{pos:plan.fires[site],kind:'fire'}];
      case 'fell':return [{pos:plan.gate,kind:'axe'}];
      case 'find':return [{pos:plan.chest,kind:'find'}];
      case 'home':return [{pos:plan.sites[site],kind:'home'}];
    }
  }
  // Let curious players pick up supplies before anyone asks. Keep the
  // story marker on the villager and favour a nearby conversation.
  function localAction(list){
    const first=list[0];
    if(!first||distance(first.pos)<=1.65)return first;
    return drops.find(d=>d.g.visible&&distance(d.pos)<1.02&&
      story.slice(index).some(job=>job.cost?.[d.kind]))||first;
  }
  function approach(item){
    return [item.pos[0],item.pos[1]+(item.g?.68:1.13)];
  }
  function finish(b){
    const job=stage(),n=b.n;
    if(n.g){
      n.g.visible=false;bag[n.kind]++;brookSound('basket');return;
    }
    if(job.cost){
      if(!accepted){accepted=true;brookSound('chirp');return;}
      for(const k of Object.keys(job.cost))bag[k]-=job.cost[k];
    }
    switch(job.id){
      case 'choose':
        site=n.i;camps[site].brush.visible=false;
        camps.forEach(c=>c.stakes.visible=false);
        break;
      case 'pitch':blocks.push([...n.pos,.91]);break;
      case 'hearth':place(fire,plan.fires[site],.42);flame.visible=false;break;
      case 'light':flame.visible=true;break;
      case 'fell':
        if(++hits<3)return;
        log.visible=false;
        for(const block of barrier)blocks.splice(blocks.indexOf(block),1);
        break;
      case 'home':lamp.visible=true;lamp.scale.setScalar(1);place(lamp,[n.pos[0]-1.12,n.pos[1]+.84]);break;
    }
    quiet=job.reward||job.id==='light'||job.id==='pitch'?1.65:.35;
    accepted=false;index++;brookSound(job.reward||!stage()?'morning':'lift');
  }
  function hold(down){
    held=down;
    if(!down||busy)return;
    if(state.sound&&window.navigator?.userActivation?.isActive)Snd.init();
    const n=localAction(targets());
    if(!n)return;
    const d=distance(n.pos);
    if(d>1.65)return;
    const [x,z]=n.pos;
    pip.rotation.y=Math.atan2(x-p.x,z-p.z);
    const job=stage(),id=n.g?'pickup':job.id,axe=id==='fell',gift=accepted&&job.reward==='axe'&&!n.g;
    const gather=axe?'axe':n.g||id==='choose'?'hand':null;
    const duration=axe?1.14:gather?.96:gift?2.45:id==='pitch'?5.4:id==='light'?2.4:1.45;
    busy={id,n,time:0,duration,distance:d,gather,contact:axe?.71:.6,low:true,gift,
      gesture:job.actor&&!n.g?'welcome':'cloth',impact:duration*.36,beats:4,period:duration*.16};
  }
  function animate(dt){
    const b=busy,id=b.id,u=Math.min(1,(b.time+=dt)/b.duration);
    if(!b.hit&&u>=(b.gather?b.contact:.36)){
      b.hit=true;brookSound(b.gather==='axe'?'chop':b.gather?'lift':id==='pitch'?'fabric':'chirp');
    }
    if(!reduced&&PIP2.refs?.active&&arm){
      if(b.gather)strideGather(PIP2.refs,b,u,arm,TOOL[b.gather]);
      else strideWork(PIP2.refs,b,u,null,arm);
    }
    if(id==='light'&&u>.55){
      flame.visible=true;flame.scale.setScalar(smooth(.55,.93,u));
    }
    if(id==='pitch'){
      const g=camps[site].g;g.visible=true;
      g.children.forEach((part,i)=>{
        const start=i/g.children.length;
        const t=smooth(start,start+1/g.children.length,u);
        part.visible=t>0;part.scale.y=Math.max(.001,t);
      });
    }
    if(b.gift){
      const a=people.smith.position,k=smooth(.12,.84,u);
      award.visible=u<1;
      award.position.set(a.x+(p.x-a.x)*k,a.y+1.4+Math.sin(k*Math.PI)*.89,a.z+(p.z-a.z)*k);
      award.rotation.set(-.42,k*Math.PI*2,-.92);
    }
    if(id==='find'){
      lid.rotation.x=-1.9*smooth(.12,.59,u);
      if(!lamp.parent)scene.add(lamp);
      lamp.scale.setScalar(.52);
      const k=smooth(.4,.94,u);
      lamp.visible=k>0&&u<1;
      lamp.position.copy(chest.position);lamp.position.y+=.36+k*.78;
      lamp.rotation.y=k*Math.PI*2;
    }
    if(id==='fell'&&b.hit)log.rotation.z=.045*Math.sin((u-b.contact)*Math.PI/(1-b.contact));
    if(u===1){
      finish(b);busy=null;TOOL.axe.visible=false;
      if(held&&id==='fell'&&hits<3)hold(true);
    }
  }

  bar.classList.add('morningBar');
  const action=control('Håll inne','',()=>{});action.className='yardAction';
  action.onpointerdown=e=>{
    e.preventDefault();action.setPointerCapture(e.pointerId);
    hold(true);
  };
  action.onlostpointercapture=action.onpointerup=action.onpointercancel=()=>hold(false);
  const hud=document.createElement('div');hud.className='brookUI morning';document.body.appendChild(hud);
  const markers=Array.from({length:2},()=>{
    const el=document.createElement('button');hud.appendChild(el);
    el.onclick=()=>{if(!busy&&el.dest)m.walkToCampMark(...el.dest);};
    return el;
  });
  const point=new T.Vector3();
  function draw(){
    const list=targets(),n=localAction(list),job=stage();
    action.hidden=!n||distance(n.pos)>1.65;
    const icon=n?icons[n.kind]:'';
    if(action.textContent!==icon){
      action.textContent=icon;action.setAttribute('aria-label',n?names[n.kind]:'Klar');
    }
    action.style.setProperty('--done',(busy?busy.time/busy.duration:0)*360+'deg');
    markers.forEach((el,i)=>{
      const item=list[i];
      el.hidden=!!busy||quiet>0||!item||!!i&&job.id!=='choose';
      if(el.hidden)return;
      const [x,z]=item.pos,dx=x-p.x,dz=z-p.z,c=CURVE.u;
      const height=job.actor&&!item.g?1.78:item.kind==='home'?1.76:.86;
      point.set(x,at(x,z)+height-c.strength.value*(c.side.value*dx*dx+dz*dz),z).project(cam);
      const left=(1+point.x)*innerWidth/2,top=(1-point.y)*innerHeight/2;
      const edge=left<24||left>innerWidth-24||top<60||top>innerHeight-115;
      let text=icons[item.kind];
      if(job.cost){
        const bill=Object.entries(job.cost).map(([k,count])=>icons[k]+bag[k]+'/'+count).join(' ');
        text=(item.g?'':icons[job.actor]+' ')+bill+' → '+icons[job.reward];
      }else if(job.reward)text+=' → '+icons[job.reward];
      if(job.id==='choose')text=(item.i?'🟢':'🟠')+text;
      if(edge)text=(left<24?'← ':left>innerWidth-24?'→ ':top<60?'↑ ':'↓ ')+text;
      if(el.textContent!==text)el.textContent=text;
      const w=(el.offsetWidth||60)/2+6;
      el.style.left=clamp(left,w,innerWidth-w)+'px';
      el.style.top=clamp(top,68,innerHeight-110)+'px';
      el.setAttribute('aria-label',names[item.kind]);el.dest=approach(item);
    });
  }
  function frame(dt,wide,t,moving){
    quiet=Math.max(0,quiet-dt);
    steps(dt,moving,()=>'grassStep',PIP2.refs?.contact);
    for(const actor of Object.values(people)){
      const a=actor.position;
      actor.rotation.y=Math.atan2(p.x-a.x,p.z-a.z);
      const speaking=busy&&people[busy.n.kind]===actor;
      if(!reduced)actor.scale.y=1+.016*Math.sin(t*3+a.x)+(speaking ? .08*Math.sin(Math.PI*busy.time/busy.duration) : 0);
    }
    if(flame.visible)flame.children.forEach((f,i)=>f.scale.y=1.5+.45*Math.sin(t*7+i*2));
    if(busy)animate(dt);
  }
  return {frame,project:draw,hold,tap(){return false;},get building(){return !!busy;},get finishing(){return !!busy;},
    get morning(){return {approach,plan,job:stage()?.id,targets:targets(),bag,site,accepted,hits};}};
}
