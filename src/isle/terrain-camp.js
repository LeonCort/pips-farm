// Leon's campsite tutorial. The first three jobs teach picking, building,
// then tooling up. Save impacts individually so an interrupted log stays cut.
function brookCampPlan(plan){
  const [garden,pen,bench]=plan.plots;
  const jobs=[
    [plan.fire,3,2,'🔥','Tänd lägerelden'],
    [bench,5,2,'🛠️','Bygg arbetsbänken'],
    [bench,2,1,'🪓','Gör en enkel yxa'],
    [garden,9,2,'🥕','Anlägg trädgården'],
    [pen,12,5,'🐷','Bygg hagen'],
    [plan.tent,15,6,'⛺','Utöka lägret']
  ].map(([[x,z],wood,stone,icon,label],i)=>({x,z,wood,stone,icon,label,i,job:'build'}));
  // Required stage, swings, effort per swing, yield, radius, seconds per stroke.
  const kinds={
    twig:[0,1,1,1,0,.38],stone:[0,1,1,1,0,.46],brush:[1,1,3,1,0,.81],
    sapling:[3,2,4,3,.24,.87],branch:[3,2,4,3,.33,.94],log:[3,4,6,7,.49,1.04],
    rock:[4,3,5,4,.43,1.13],stump:[4,4,5,6,.47,1.08],
    boulder:[5,5,5,7,.65,1.22],pine:[6,6,4,9,.48,1.05],oak:[6,7,4,11,.58,1.09]
  };
  const nodes=[];
  function group(kind,points,site=-1){
    const [stage,hits,effort,yieldCount,r,duration]=kinds[kind];
    const mineral=['stone','rock','boulder'].includes(kind);
    for(const [x,z,angle] of points){
      const id=nodes.length;
      nodes.push({id,x,z,kind,stage,hits,effort,yieldCount,r,duration,site,mineral,
        angle:angle??hash(id,77)*6.28,tool:hits===1?'hand':mineral?'pick':'axe'});
    }
  }
  // Kindling beside the sleeping spot, gravel along the trail. Keep the
  // first little loop within sight of the unlit pit.
  group('twig',[[29.3,5.4],[29.45,6.45],[30.55,6.87]]);
  group('stone',[[30.88,5.21],[31.59,6.18]]);
  group('twig',[[25.12,5.4],[24.64,4.35],[25.18,3.54],[26.22,3.16],[27.49,3.19],
    [28.1,1.24],[26.94,.53],[25.6,.94],[32.5,4.83],[33.1,5.95],[33.95,6.4]]);
  group('stone',[[32.7,3.94],[32.2,2.88],[32.68,1.95],[31.68,.78],
    [25.14,2.38],[24.35,1.75],[26.12,6.84],[24.82,7.36],[34.86,5.67]]);
  group('brush',[[29,3.64],[30.98,3.81]],3);
  group('branch',[[30.04,3.15,-.5]],3);
  group('log',[[29.46,2.06,.08]],3);
  group('sapling',[[31.1,2.09]],3);
  group('rock',[[34.56,3.72],[36.46,2.42]],4);
  group('stump',[[35.3,2.28]],4);
  group('brush',[[36.15,3.8],[34.23,2.22]],4);
  group('branch',[[32.52,.23,-.76],[24.1,3.36,.74],[37.99,5.3,-.93]]);
  group('brush',[[23.66,4.18],[23.52,5.09],[24.4,6.06],[23.11,6.42],[22.87,5.5],
    [30.74,-.45],[31.45,-1.23],[30.26,-1.65],[29.46,-.72],[28.82,-1.57],
    [37.94,1.09],[38.78,1.75],[38.46,2.7],[39.35,2.56],[38.54,3.45]]);
  group('log',[[26.2,-1.73,-.51],[34.7,-2.36,.47],[40.17,4.09,1.17]]);
  group('stump',[[24.48,-.41],[33.35,-3.39],[39.82,.38]]);
  group('rock',[[33.83,.04],[36.56,-.39],[37.17,-1.57],[37.98,-.84],[41.45,2.4]]);
  group('sapling',[[22.42,3.65],[27.74,-1.24],[30.11,-3.28],[39,-2.73],[40.11,5.74]]);
  group('boulder',[[36.02,-1.73],[40.68,1.59],[24.66,-3.93]]);
  // The woodland frames the first projects. Nothing on these sites
  // requires felling a mature tree, even for the final tent upgrade.
  group('oak',[[23.6,1.42],[27.98,-3.62],[32.34,-5.22],[39.8,-1.5],[42.15,4.6],[22.13,7.35]]);
  group('pine',[[22.19,-1.47],[25.32,-5.47],[30.18,-6.91],[34.78,-5.19],[37.7,-4.88],[41.78,-2.84]]);
  return {jobs,nodes};
}

function brookCampRules(plan,saved){
  const {jobs,nodes}=brookCampPlan(plan),capacity=60;
  const s=saved||{day:1,energy:capacity,stage:0,wood:0,stone:0,crop:0,ripe:false,paint:0,hits:{}};
  const left=n=>n.hits-(s.hits[n.id]||0);
  const cost=n=>Math.max(1,n.effort-(s.stage>n.stage && n.tool!=='hand'?2:0));
  const eligible=n=>left(n)>0 && s.stage>=n.stage;
  const ready=()=>{
    const j=jobs[s.stage];
    return !!j && s.wood>=j.wood && s.stone>=j.stone && !nodes.some(n=>n.site===s.stage && left(n));
  };
  function doWork(job,n){
    if(job==='sleep'){
      s.day++;s.energy=capacity;s.ripe=s.stage>=4;
    }else if(job==='clear'){
      if(!n || nodes[n.id]!==n || !eligible(n) || s.energy<cost(n)) return false;
      s.energy-=cost(n);s.hits[n.id]=(s.hits[n.id]||0)+1;
      if(!left(n)) s[n.mineral?'stone':'wood']+=n.yieldCount;
    }else if(job==='build'){
      if(!ready() || jobs[s.stage]!==n) return false;
      s.wood-=n.wood;s.stone-=n.stone;s.stage++;
    }else if(job==='harvest'){
      if(!s.ripe || !s.energy) return false;
      s.ripe=false;s.crop++;s.energy--;
    }else if(job==='paint'){
      if(s.stage<5 || (!s.paint && !s.crop)) return false;
      if(!s.paint) s.crop--;
      s.paint=s.paint%3+1;
    }else return false;
    return true;
  }
  return {s,jobs,nodes,capacity,doWork,cost,eligible,left,ready};
}

function brookCamp(scene,m,blocks,control,bar,home){
  const plan=m.world.yard,p=pip.position,at=m.field.at;
  const key=new URLSearchParams(location.search).has('practice')?null:'pip-brook-homestead-v3';
  let saved=null;
  try {if(key) saved=JSON.parse(localStorage.getItem(key));}catch(_){}
  const rules=brookCampRules(plan,saved),{s,jobs,nodes,capacity,left,eligible,cost,ready}=rules;
  const {craft,stones,sapling,wood,stump,v}=brookResourceKit();
  const plots=plan.plots,solid=[];
  function place(obj,x,z,r=0){
    obj.position.set(x,at(x,z),z);scene.add(obj);
    if(r) blocks.push([x,z,r]);
    return obj;
  }
  function tent(big){
    const t=new T.Group();
    propTent(t,big?1.42:1.04,.87,big?2:1.5,big);
    return place(t,...plan.tent);
  }
  const tents=[tent(false),tent(true)],fire=place(new T.Group(),...plan.fire);
  blocks.push([...plan.tent,1.04]);propFire(fire);
  const flames=[];
  for(let i=0;i<3;i++){
    const flame=new T.Mesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({color:[0xff7932,0xffbb33,0xffef88][i]}));
    flame.position.set((i-1)*.11,.26,.055*i);fire.add(flame);flames.push(flame);
  }
  const glow=gfxLow?null:new T.PointLight(0xff9f40,1.2,3.4);
  if(glow){glow.position.y=.6;fire.add(glow);}
  const {garden,crops,rails,pig,bench}=brookYardProps(place,craft,plots);
  // Use the woodland sightline fade for the two places where a player
  // can stand behind canvas or behind the worktop.
  for(const g of [...tents,bench]){
    const bounds=new T.Box3().setFromObject(g);
    m.trees.push({g,x:g.position.x,z:g.position.z,top:bounds.max.y,radius:1.26,alpha:1,parts:null});
  }
  const boundary=brookYardBoundary(scene,m,plan,at);
  const pit=place(craft((add,oval)=>{
    oval(0,.01,0,.62,.053,.59,'#a97b46','soil');
    for(let i=0;i<5;i++){
      const a=i*1.28;
      oval(.48*Math.cos(a),.04,.48*Math.sin(a),.064,.05,.067,'#c7af88','stone');
    }
  }),...plan.fire);
  const loose=wood(false),pebbles=stones();
  const shrubs=[0,1,2].map(k=>craft((add,oval,limb)=>{
    for(let i=0;i<7;i++){
      const a=2.4*i,r=i?.24+.13*hash(k,i):0,x=r*Math.cos(a),z=r*Math.sin(a),h=.26+.36*hash(i+3,k+2);
      limb(v(x*.48,-.035,z*.48),v(x,h,z),.036,.016,'#84842b','leaf');
      const leaf=new T.IcosahedronGeometry(1,0).scale(.115,.27,.112).rotateZ(-.83).rotateY(-a);
      add(leaf.translate(x,h*.75,z),['#619642','#86ad32','#447936'][(k+i)%3],'leaf');
      if(i%3===k) oval(x,h+.056,z,.06,.062,.06,k?'#ffcd56':'#fff4c2','fruit');
    }
  }));
  function model(n){
    const {kind,id}=n;
    if(kind==='twig') return loose.clone();
    if(kind==='stone') return pebbles.clone();
    if(kind==='brush') return shrubs[id%3].clone();
    if(kind==='branch') return wood(true);
    if(kind==='sapling') return sapling();
    if(kind==='stump') return stump(2);
    if(kind==='pine'||kind==='oak') return propTree(kind==='pine'?'pine':'tree',180+id,2);
    if(kind==='log') return craft((add,oval,limb)=>{
      limb(v(-.96,.21,0),v(.96,.22,0),.245,.19);
      for(const a of [-1,1]){
        for(let i=0;i<3;i++) add(cyl(.17-.044*i,.17-.044*i,.018,12).rotateZ(1.57)
          .translate(a*(.964+i*.013),.215,0),i===1?'#b87842':'#edb974','wood');
        limb(v(a*.46,.22,0),v(a*.61,.54,.11*a),.094,.071);
        oval(a*.44,.415,-.05,.26,.055,.12,'#8eac45','leaf');
      }
    });
    const large=kind==='boulder',r=large?.69:.38;
    return craft((add,oval)=>{
      add(stoneForm(r,916+id,true).scale(1.17,1,1).translate(0,.35*r,0),'#8992a1','stone');
      oval(-r*.76,.1,r*.48,.18,.16,.17,'#afac9d','stone');
      if(large) for(let j=0;j<4;j++) oval(.1*j-.16,.52+.053*j,.33,.095,.105,.083,'#ef9954','ore');
    });
  }
  for(const n of nodes){
    n.obj=place(model(n),n.x,n.z);n.obj.rotation.y=n.angle;
    n.tree=n.kind==='oak'||n.kind==='pine';
    n.obj.scale.setScalar(n.tree?1.38+hash(n.id,66)*.42:n.r?1:.87+.32*hash(n.id,71));
    n.base=n.obj.scale.y;
    if(n.tree){
      const bounds=new T.Box3().setFromObject(n.obj);
      m.trees.push({g:n.obj,x:n.x,z:n.z,top:bounds.max.y,radius:Math.min(1.7,(bounds.max.x-bounds.min.x)*.42),alpha:1,parts:null});
    }
  }
  const stakes=plots.slice(0,2).map(([x,z],i)=>place(craft(add=>{
    for(const a of [-1,1]) for(const b of [-1,1]){
      add(cyl(.044,.064,.39,7).translate(a*1.72,.18,b*1.42),'#a56535','wood');
      add(cyl(.054,.058,.065,7).translate(a*1.72,.35,b*1.42),i?'#70b8b2':'#ffcc57','boards');
    }
  }),x,z));
  const stock=[0,1].map(side=>Array.from({length:3},(_,i)=>place(side?pebbles.clone():loose.clone(),...plan.fire)));
  const marker=new T.Mesh(new T.RingGeometry(.9,1,36).rotateX(-Math.PI/2),
    new T.MeshBasicMaterial({color:0xffe26e,transparent:true,opacity:.94,depthWrite:false}));
  scene.add(marker);
  const star=place(craft(add=>add(new T.OctahedronGeometry(.125).scale(1,1.42,1),'#ffbd33','brass')),...plan.fire);
  const arms=limbs.filter(l=>l.arm),arm=arms.find(l=>l.g.position.x<0)||arms[0];
  if(arm) arm.g.add(TOOL.axe,TOOL.pick);
  const award=TOOL.axe.clone();
  award.visible=false;scene.add(award);
  const reveals=[[fire],[bench],[award],[garden,crops[0]],[rails[0],pig],[tents[1]]];
  let reveal=null;
  function showBuild(dt){
    if(!reveal) return;
    const r=reveal,u=Math.min(1,r.time+=dt/1.12);
    const lift=smooth(0,.68,u)+.075*Math.sin(Math.PI*smooth(.68,1,u));
    for(const obj of reveals[r.i]){
      if(obj===award){
        obj.visible=u<1;
        obj.position.set(bench.position.x,bench.position.y+2.06+.55*lift,bench.position.z);
        obj.rotation.set(-.42,u*5,-.88);
      }else obj.scale.y=lift+.001*(1-lift);
    }
    if(u===1) reveal=null;
  }
  const chips=craft(add=>{
    for(let i=0;i<7;i++) add(box(.105,.048,.045).rotateY(i).translate(.38*Math.sin(i),.21*hash(i,8),.4*Math.cos(i)),'#ffd991','wood');
  });
  scene.add(chips);chips.visible=false;
  const hud=document.createElement('div');hud.id='yardHud';bar.appendChild(hud);
  const target=document.createElement('div');target.id='yardTarget';bar.appendChild(target);
  const action=control('Plocka upp','',act);action.className='yardAction';
  const sleep=control('Sov i tältet','',()=>perform('sleep'));sleep.textContent='🌙';
  const harvest={x:plots[0][0],z:plots[0][1],job:'harvest',icon:'🥕',label:'Skörda'};
  const paint={x:plots[1][0],z:plots[1][1],job:'paint',icon:'🎨',label:'Måla staketet'};
  let current=null,busy=null,held=false,flash=0,spray=0,fall=null,showTime=0;
  function setTime(){
    timeHold=true;state.clock=(.11+.53*(1-s.energy/capacity))*DAY;
  }
  function sync(){
    for(const b of solid) blocks.splice(blocks.indexOf(b),1);
    solid.length=0;
    function block(...b){solid.push(b);blocks.push(b);}
    for(const n of nodes){
      n.obj.visible=!!left(n) || fall===n;
      if(!left(n)) continue;
      if(n.r) block(n.x,n.z,n.r);
      if(n.kind==='log') for(const a of [-.68,.68]) block(n.x+a*Math.cos(n.angle),n.z-a*Math.sin(n.angle),.37);
      if(!n.tree) n.obj.scale.y=n.base*(.72+.28*left(n)/n.hits);
    }
    pit.visible=!s.stage;fire.visible=s.stage>=1;
    if(fire.visible) block(...plan.fire,.46);
    bench.visible=s.stage>=2;
    if(bench.visible) for(const dx of [-.65,0,.65]) block(plots[2][0]+dx,plots[2][1],.58);
    garden.visible=s.stage>=4;crops.forEach((g,i)=>g.visible=garden.visible && i===+s.ripe);
    pig.visible=s.stage>=5;rails.forEach((g,i)=>g.visible=pig.visible && i===s.paint);
    if(pig.visible) for(let i=-1;i<=1;i++) for(let j=-1;j<=1;j++) block(plots[1][0]+i*1.12,plots[1][1]+j*.87,.68);
    tents[0].visible=s.stage<6;tents[1].visible=!tents[0].visible;
    stakes.forEach((g,i)=>g.visible=s.stage===3+i);
    const job=jobs[s.stage];
    stock.forEach((stack,side)=>stack.forEach((obj,i)=>{
      obj.visible=!!job && s.stage!==2 && (side?s.stone:s.wood)>=Math.ceil((i+1)*(side?job.stone:job.wood)/3);
      if(!obj.visible) return;
      const x=job.x+(side?1:-1)*(s.stage===0?.37:.76),z=job.z+(s.stage===0?.1:s.stage===1?.4:1.41);
      obj.position.set(x,at(x,z)+.09*i,z);obj.rotation.y=i*.4;
    }));
    setTime();
  }
  function recipe(){
    const j=jobs[s.stage];
    if(!j) return s.paint?'🎨　🐷':'🥕 → 🎨';
    if(ready()) return '🔨 → '+j.icon;
    const site=nodes.filter(n=>n.site===s.stage && left(n)).length;
    return '🪵 '+Math.min(j.wood,s.wood)+'/'+j.wood+'　🪨 '+Math.min(j.stone,s.stone)+'/'+j.stone+
      (site?'　🌿 '+site:'')+' → '+j.icon;
  }
  function draw(){
    hud.innerHTML='<span>'+(s.energy?'☀️':'🌅')+' '+s.day+'</span><span class="yardEnergy">'+
      Array.from({length:10},(_,i)=>'<i'+(i*capacity<10*s.energy?' class="lit"':'')+'></i>').join('')+
      '</span><span>'+(s.stage<3?'✋':s.stage<4?'🪓':'🪓 ⛏️')+'</span>'+(s.stage>=4?'<span>🥕 '+s.crop+'</span>':'');
    if(flash<=0) target.textContent=recipe();
    sleep.className=s.energy?'':'yardRest';
  }
  function message(str,d){flash=d;target.textContent=str;}
  function distance(n){return Math.hypot(n.x-p.x,n.z-p.z);}
  const range=n=>n.job?2.35:n.tool==='hand'?1.53:1.75;
  let bearing=-1;
  function seek(){
    const j=jobs[s.stage];
    let best=Infinity,next=null;
    if(ready()) next=j;
    else for(const n of nodes){
      if(!eligible(n) || s.energy<cost(n)) continue;
      const d=distance(n),needed=j && (n.mineral?s.stone<j.stone:s.wood<j.wood);
      // Guide through the first recipe. Later, prefer the nearby things
      // Pip can actually reach, with the current footprint breaking ties.
      if(s.stage<3 && !needed) continue;
      const score=d+(d>range(n)?30:0)+(n.site===s.stage?0:needed?2:6);
      if(score<best){best=score;next=n;}
    }
    if(!next || distance(next)>range(next)){
      if(s.ripe && s.energy && distance(harvest)<2.16) next=harvest;
      if(s.stage>=5 && (s.crop || s.paint) && distance(paint)<2.32) next=paint;
    }
    const near=next && distance(next)<=range(next);
    // A compact compass keeps the next site findable in portrait.
    const direction=!next || near?-1:(Math.round(Math.atan2(next.x-p.x,p.z-next.z)*4/Math.PI)+8)%8;
    if(next===current && next && near===next.near && direction===bearing){
      const disabled=!!reveal || (!near && !held);
      if(action.disabled!==disabled) action.disabled=disabled;
      return;
    }
    bearing=direction;
    current=next;
    marker.visible=star.visible=!!next;
    action.style.display=next?'grid':'none';
    if(!next){
      if(flash<=0 && target.textContent!=='🌙 → ⚡') target.textContent='🌙 → ⚡';
      sleep.className='yardRest';return;
    }
    next.near=near;
    const icon=next.icon || (next.tool==='axe'?'🪓':next.tool==='pick'?'⛏️':'✋');
    const label=next.label || (next.tool==='axe'?'Hugg':next.tool==='pick'?'Hacka':next.kind==='brush'?'Dra upp':'Plocka upp');
    const hits=next.job?0:left(next);
    action.innerHTML='<span>'+icon+'</span>'+(!near?'<small>'+['↑','↗','→','↘','↓','↙','←','↖'][direction]+'</small>':hits>1?'<small>× '+hits+'</small>':'');
    action.setAttribute('aria-label',label+(hits>1?' '+hits:''));
    action.disabled=!!reveal || (!near && !held);
    marker.position.set(next.x,at(next.x,next.z)+.053,next.z);
    marker.scale.setScalar(next.job?1:Math.max(.43,next.r+.13));
    star.position.x=next.x;star.position.z=next.z;
  }
  function perform(job,n){
    if(!rules.doWork(job,n)) return false;
    if(job==='build'){
      // Step off the footprint if a bench or fence is about to occupy it.
      if(n.i===4 || n.i===1 && distance(n)<1.4 || n.i===0 && distance(n)<.55)
        home(n.x+(n.i===1?1.31:0),n.z+(n.i===4?2.1:1.02));
      if(!reduced){reveal={i:n.i,time:0};showBuild(0);}
      message(n.icon+' ✨'+(n.i===3?' ⛏️':''),1.25);
      Snd.play('success',{gain:.46});
    }else if(job==='sleep'){
      showBuild(2);busy=null;held=false;home();message('🌅 '+s.day,.95);
    }else if(job==='clear'){
      if(n.tree && !left(n) && !reduced){fall=n;showTime=0;}
      // A held chop finishes this obstacle only. Do not spend the
      // remaining energy on a different trunk or nearby brush.
      if(n.tool!=='hand' && !left(n)) held=false;
      if(!left(n)) message('+'+n.yieldCount+(n.mineral?' 🪨':' 🪵'),.44);
      Snd.play(n.mineral && n.r?'impact':n.tool==='axe'?'tock':n.kind==='brush'?'swish':'blip',{f:230+left(n)*48,gain:.34});
      if(!gfxLow && !reduced && n.tool==='axe'){
        spray=.32;chips.visible=true;chips.position.copy(n.obj.position);
      }
    }else message(job==='harvest'?'+1 🥕':'🎨 ✨',.65);
    sync();
    try {if(key) localStorage.setItem(key,JSON.stringify(s));}catch(_){}
    draw();current=null;seek();return true;
  }
  function act(){
    if(busy || fall || reveal) return;
    seek();
    const n=current;
    if(!n || !n.near) return;
    Snd.init();
    pip.rotation.y=Math.atan2(n.x-p.x,n.z-p.z);
    if(n.job){held=false;perform(n.job,n);return;}
    busy={n,time:0,hit:false};
  }
  function hold(down){
    held=down && !reveal && !current?.job;
    if(down) act();
    else if(current) action.disabled=!!reveal || !current.near;
  }
  let handled=false;
  action.onpointerdown=e=>{
    handled=!!current && !current.job;
    if(!handled) return;
    action.setPointerCapture(e.pointerId);hold(true);
  };
  action.onpointerup=action.onlostpointercapture=action.onpointercancel=()=>hold(false);
  action.onclick=e=>{if(!e || !e.detail || !handled) act();};
  window.addEventListener('blur',()=>hold(false));
  function tap(hit){
    for(const n of nodes){
      if(left(n) && !eligible(n) && Math.hypot(n.x-hit.x,n.z-hit.z)<Math.max(.49,n.r)){
        message('🔒　'+jobs[n.stage-1].icon+' → '+(n.mineral?'⛏️':n.kind==='brush'?'✋':'🪓'),1.3);
        return true;
      }
    }
    if(!current?.near || Math.hypot(hit.x-current.x,hit.z-current.z)>(current.job?1.35:.66)) return false;
    act();return true;
  }
  function frame(dt,wide,t){
    boundary.visible=wide;setTime();showBuild(dt);
    if(flash>0){flash-=dt;if(flash<=0) draw();}
    TOOL.axe.visible=TOOL.pick.visible=false;pb.rotation.x=0;
    if(fall){
      showTime=Math.min(1,showTime+dt/1.03);
      fall.obj.rotation.z=showTime*showTime*1.52;
      if(showTime===1){fall.obj.visible=false;fall=null;Snd.play('thud',{gain:.4});}
    }
    if(spray>0){
      spray=Math.max(0,spray-dt);
      const u=1-spray/.32;
      chips.position.y=at(chips.position.x,chips.position.z)+.25+.49*Math.sin(u*Math.PI);
      chips.scale.setScalar(.3+u);chips.rotation.y=u*1.73;chips.visible=spray>0;
    }
    if(busy){
      const b=busy,n=b.n,u=Math.min(1,(b.time+=dt)/n.duration);
      const hand=n.tool==='hand',pick=n.tool==='pick';
      if(!b.hit && (wide || distance(n)>range(n)+.14)) busy=null;
      else {
        if(!reduced){
          const wave=Math.sin(u*Math.PI);
          const motion=hand?{a:-1.22*wave,lean:.48*wave}:pick?toolHeavy(u,3,1):toolChop(u,2.95,1);
          if(!hand) TOOL[n.tool].visible=true;
          for(const l of arms) l.g.rotation.x=motion.a;
          pb.rotation.x=motion.lean;pb.position.y+=hand?-.17*wave:motion.hop||0;
          if(n.obj.visible && n!==fall) n.obj.rotation.z=u>.7?.09*Math.sin((u-.7)*Math.PI/.3):0;
        }
        if(!b.hit && u>=(hand?.6:.72)){b.hit=true;perform('clear',n);}
        if(u===1){if(n!==fall)n.obj.rotation.z=0;busy=null;}
      }
    }
    seek();
    if(held && !busy && !wide && current?.near && !current.job) act();
    const a=reduced?0:t;
    star.rotation.y=a*2.7;
    star.position.y=marker.position.y+(current?.tree?3.9:current?.job?1.53:1)+.09*Math.sin(a*3);
    if(pig.visible){pig.position.x=plots[1][0]+.65*Math.sin(a*.67);pig.rotation.y=.72*Math.cos(a*.67);}
    for(let i=0;i<3;i++) flames[i].scale.set(.13,.21+.06*Math.sin(8*a+i*3),.12);
  }
  sync();draw();seek();
  return {rules,nodes,hold,frame,act,tap,perform,action,sleep,marker,star,pig,tents,garden,bench,fire,get current(){return current;}};
}
