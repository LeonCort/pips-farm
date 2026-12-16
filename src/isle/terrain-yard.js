// Leon's one-island MVP. A region is 4 × 4 areas, each three grid squares.
// Keep the ford, the village and the rest of the island open from day one.
function brookYardPlan(){
  const span=12*GS,x=32,z=-6;
  const plots=[[30,3],[35.5,3],[32.6,-1.7]];
  return {x,z,span,plots,spawn:[30,5.55],tent:[27,4.7],fire:[27.92,6.65],
    owns:(u,v)=>Math.max(Math.abs(u-x),Math.abs(v-z))<=span/2,
    clearing:(u,v)=>u>24 && u<39 && v> -5.8 && v<9,
    bare:(u,v)=>plots.some(([a,b])=>Math.abs(u-a)<1.86 && Math.abs(v-b)<1.62) ||
      Math.hypot(u-27,v-4.7)<1.46 || Math.hypot(u-27.92,v-6.65)<.69,
    grade(u,v,y){
      const d=Math.max(25.5-u,u-37.6,-3.6-v,v-7.5);
      return y+(2.43-y)*(1-smooth(0,3.8,d));
    }};
}

// Cost is charged only on a successful action. Energy, date and world state
// live in one record. The clock is a projection of that record, never a timer.
function brookYardRules(saved){
  const kinds=[
    ['twig','stone','twig','stone','sapling','stone'],
    ['twig','rock','branch','stump','stone','stump'],
    ['root','boulder','rock','pine','branch','root']
  ];
  const spec={twig:[0,0],stone:[0,1],sapling:[0,0],branch:[1,0],rock:[1,1],stump:[1,0],pine:[2,0],root:[2,0],boulder:[2,1]};
  const bills=[[3,3],[4,2],[4,2]],capacity=8;
  const s=saved||{day:1,energy:capacity,stage:0,wood:0,stone:0,crop:0,ripe:false,paint:0,cleared:0};
  const tier=()=>Math.min(2,s.stage);
  function cost(id){return spec[kinds[Math.floor(id/6)][id%6]][0]<tier()?1:2;}
  function eligible(id){return Math.floor(id/6)===s.stage && !(s.cleared & (1<<id));}
  function ready(){
    const bill=bills[s.stage];
    return !!bill && ((s.cleared>>(6*s.stage))&63)===63 && s.wood>=bill[0] && s.stone>=bill[1];
  }
  function doWork(job,id){
    if(job==='sleep'){
      s.day++;s.energy=capacity;s.ripe=s.stage>0;
    }else if(job==='clear'){
      if(!Number.isInteger(id) || id<0 || id>=18 || !eligible(id) || s.energy<cost(id)) return false;
      s.energy-=cost(id);s.cleared|=1<<id;
      if(spec[kinds[s.stage][id%6]][1]) s.stone++;else s.wood++;
    }else if(job==='build'){
      if(!ready()) return false;
      const [a,b]=bills[s.stage++];s.wood-=a;s.stone-=b;
    }else if(job==='harvest'){
      if(!s.ripe || !s.energy) return false;
      s.ripe=false;s.crop++;s.energy--;
    }else if(job==='paint'){
      if(s.stage<2 || (!s.paint && !s.crop)) return false;
      if(!s.paint) s.crop--;
      s.paint=s.paint%3+1;
    }else return false;
    return true;
  }
  return {s,kinds,bills,capacity,cost,eligible,ready,doWork,tier};
}

function brookYard(scene,m,blocks,control,bar,home){
  const plan=m.world.yard,p=pip.position,at=m.field.at;
  const key=new URLSearchParams(location.search).has('practice')?null:'pip-brook-homestead-v1';
  let saved=null;
  try {if(key) saved=JSON.parse(localStorage.getItem(key));}catch(_){}
  const rules=brookYardRules(saved),{s,kinds,bills,capacity}=rules;
  const {craft,stones,sapling,wood,stump}=brookResourceKit();
  const nodes=[],plots=plan.plots,solid=[];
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
  const tents=[tent(false),tent(true)],fire=place(new T.Group(),...plan.fire,.52);
  blocks.push([...plan.tent,1.04]);propFire(fire);
  const flames=[];
  for(let i=0;i<3;i++){
    const flame=new T.Mesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({color:[0xff7932,0xffbb33,0xffef88][i]}));
    flame.position.set((i-1)*.11,.26,.055*i);fire.add(flame);flames.push(flame);
  }
  const glow=gfxLow?null:new T.PointLight(0xff9f40,1.2,3.4);
  if(glow){glow.position.y=.6;fire.add(glow);}
  function resource(kind,id){
    if(kind==='twig'||kind==='branch') return wood(kind==='branch');
    if(kind==='stone') return stones();
    if(kind==='sapling') return sapling();
    if(kind==='stump'||kind==='root') return stump(kind==='root'?3:1);
    if(kind==='pine') return propTree('pine',180+id,1);
    const large=kind==='boulder';
    return craft((add,oval)=>{
      const r=large?.56:.35;
      add(stoneForm(r,916+id,true).scale(1.18,.97,1).translate(0,.35*r,0),'#8992a1','stone');
      oval(-r*.76,.1,r*.48,.18,.16,.17,'#afac9d','stone');
      if(large) for(let j=0;j<4;j++) oval(.1*j-.16,.49+.053*j,.31,.095,.105,.083,'#ef9954','ore');
    });
  }
  // Small survey stakes outline the site even after its last obstacle is gone.
  const beds=[],offsets=[[-1.02,.73],[.03,.86],[1.09,.62],[-1.06,-.66],[0,-.79],[1.1,-.72]];
  plots.forEach(([x,z],i)=>{
    beds.push(place(craft((add)=>{
      for(const a of [-1,1]) for(const b of [-1,1]){
        add(cyl(.047,.066,.43,7).translate(a*1.72,.19,b*1.42),'#a56535','wood');
        add(cyl(.055,.058,.068,7).translate(a*1.72,.365,b*1.42),['#ffcc57','#70b8b2','#e68160'][i],'boards');
      }
    }),x,z));
    offsets.forEach(([u,v],j)=>{
      const id=i*6+j,kind=kinds[i][j],obj=place(resource(kind,id),x+u,z+v);
      const r=({branch:.39,root:.62,stump:.41,pine:.45,boulder:.55,rock:.34})[kind];
      nodes.push({obj,id,x:x+u,z:z+v,kind,block:r?[x+u,z+v,r]:null});
    });
  });
  const garden=place(craft((add,oval)=>{
    add(box(3.24,.13,2.52).translate(0,.04,0),'#804629','soil');
    for(const a of [-1,1]){
      add(box(3.5,.21,.115).translate(0,.09,a*1.31),'#bd803f','wood');
      add(box(.115,.21,2.58).translate(a*1.67,.09,0),'#d59953','wood');
    }
    for(let i=-1;i<=1;i++) oval(0,.13,i*.78,1.54,.14,.33,'#995332','soil');
  }),...plots[0]);
  const crops=[false,true].map(ripe=>place(craft((add,oval)=>{
    for(let i=-1;i<=1;i++) for(let j=-1;j<=1;j++){
      const x=j*.92,z=i*.78,y=ripe?.49:.26;
      if(ripe) oval(x,.35,z,.22,.21,.22,'#ff8150','fruit');
      for(const a of [-1,1]) oval(x+a*.1,y+.06,z,.16,ripe?.115:.075,.082,a>0?'#abcf45':'#6aa534','leaf',i*.43);
    }
  }),...plots[0]));
  const rails=['#b2753c','#428e83','#e9825b','#fcdf96'].map(color=>place(craft(add=>{
    for(const a of [-1,1]){
      for(const x of [-1.68,0,1.68]) add(box(.125,.81,.125).translate(x,.37,a*1.34),'#99613a','wood');
      for(const h of [.22,.5]){
        add(box(3.43,.107,.079).translate(0,h,a*1.34),color,'wood');
        add(box(.079,.107,2.7).translate(a*1.68,h,0),color,'wood');
      }
    }
  }),...plots[1]));
  const pig=place(craft((add,oval)=>{
    for(const a of [-1,1]) for(const b of [-1,1]) oval(.22*a,.145,.21*b,.083,.15,.084,'#c76d66','skin');
    oval(0,.394,0,.42,.33,.51,'#f99e8d','skin');
    oval(0,.47,.35,.36,.31,.33,'#ffb19b','skin');
    for(const a of [-1,1]){
      add(new T.ConeGeometry(.136,.24,6).rotateZ(-a*.4).translate(a*.23,.739,.33),'#ed847a','skin');
      oval(.165*a,.51,.63,.036,.047,.03,'#402932','glass');
    }
    oval(0,.413,.682,.165,.099,.063,'#eb797b','skin');
    for(const a of [-1,1]) oval(.07*a,.416,.74,.018,.028,.012,'#8e464a','skin');
  }),...plots[1]);
  const bench=place(craft((add)=>{
    for(const x of [-.79,.79]) for(const z of [-.33,.33]) add(box(.15,.83,.15).translate(x,.39,z),'#76482a','wood');
    for(let i=-1;i<=1;i++) add(box(2.06,.14,.32).translate(0,.84,i*.325),'#d29959','wood');
    for(let i=0;i<3;i++) add(cyl(.095,.095,.72,9).rotateZ(1.57).translate(-.41,1+.09*(i%2),.16*i-.2),'#885631','bark');
  }),...plots[2]);
  // Only the overview shows the region boundary. Follow the relief so the
  // survey does not read as a physical fence while Pip is exploring.
  const corners=[],half=plan.span/2;
  for(let i=0;i<4;i++) for(let j=0;j<96;j++){
    const u=j*plan.span/96-half;
    const x=plan.x+[u,half,-u,-half][i],z=plan.z+[-half,u,half,-u][i];
    corners.push(new T.Vector3(x,Math.max(at(x,z),m.world.surface(x,z),m.sea)+.43,z));
  }
  const boundary=new T.LineLoop(new T.BufferGeometry().setFromPoints(corners),
    new T.LineBasicMaterial({color:0xffe6a1,transparent:true,opacity:.94,depthTest:false,depthWrite:false}));
  boundary.renderOrder=90;boundary.visible=false;scene.add(boundary);
  const marker=new T.Mesh(new T.RingGeometry(.9,1,36).rotateX(-Math.PI/2),
    new T.MeshBasicMaterial({color:0xffe26e,transparent:true,opacity:.94,depthWrite:false}));
  scene.add(marker);
  const star=place(craft(add=>add(new T.OctahedronGeometry(.155).scale(1,1.42,1),'#ffbd33','brass')),...plots[0]);
  function setTime(){
    timeHold=true;state.clock=(.11+.53*(1-s.energy/capacity))*DAY;
  }
  function sync(){
    for(const b of solid) blocks.splice(blocks.indexOf(b),1);
    solid.length=0;
    function block(b){solid.push(b);blocks.push(b);}
    for(const n of nodes){
      n.obj.visible=!(s.cleared & (1<<n.id));
      if(n.obj.visible && n.block) block(n.block);
    }
    beds.forEach((g,i)=>g.visible=s.stage<=i);
    garden.visible=s.stage>0;crops.forEach((g,i)=>g.visible=garden.visible && i===+s.ripe);
    pig.visible=s.stage>1;rails.forEach((g,i)=>g.visible=pig.visible && i===s.paint);
    if(pig.visible) for(let i=-1;i<=1;i++) for(let j=-1;j<=1;j++) block([plots[1][0]+i*1.12,plots[1][1]+j*.87,.68]);
    bench.visible=s.stage===3;
    if(bench.visible) for(const dx of [-.65,0,.65]) block([plots[2][0]+dx,plots[2][1],.66]);
    tents[0].visible=!bench.visible;tents[1].visible=bench.visible;
    setTime();
  }
  const badge=['🥕','🐷','⛺'],tool=['✋','🪓','⛏️'];
  const hud=document.createElement('div');hud.id='yardHud';bar.appendChild(hud);
  const target=document.createElement('div');target.id='yardTarget';bar.appendChild(target);
  let current=null,pulse=0,feedback='',flash=0;
  const action=control('Arbeta','',act);action.className='yardAction';
  const sleep=control('Sov i tältet','',()=>perform('sleep'));sleep.textContent='🌙';
  function recipe(){
    const bill=bills[s.stage];
    return bill?'🪵 '+s.wood+'/'+bill[0]+'　🪨 '+s.stone+'/'+bill[1]+'　→ '+badge[s.stage]:s.paint?'🎨　🐷':'🥕 → 🎨';
  }
  function draw(){
    hud.innerHTML='<span>'+(s.energy?'☀️':'🌅')+' '+s.day+'</span><span class="yardEnergy">'+
      Array.from({length:capacity},(_,i)=>'<i'+(i<s.energy?' class="lit"':'')+'></i>').join('')+
      '</span><span>'+tool[rules.tier()]+'</span><span>🥕 '+s.crop+'</span>';
    target.textContent=recipe();
    sleep.className=s.energy?'':'yardRest';
  }
  function perform(job,id){
    if(!rules.doWork(job,id)) return false;
    if(job==='build'){
      const [x,z]=plots[s.stage-1];
      home(x,z+2.03);
    }else if(job==='sleep') home();
    sync();
    try {if(key) localStorage.setItem(key,JSON.stringify(s));}catch(_){}
    pulse=job==='clear'||job==='harvest'?.34:0;
    feedback=job==='build'?badge[s.stage-1]+' ✨ '+tool[rules.tier()]:
      job==='sleep'?'🌅 '+s.day:job==='harvest'?'+1 🥕':job==='paint'?'🎨 ✨':
      '+1 '+(['rock','stone','boulder'].includes(nodes[id].kind)?'🪨':'🪵');
    flash=job==='build'?2:.78;
    draw();current=null;seek();
    return true;
  }
  const projects=plots.map(([x,z],i)=>({x,z,job:'build',icon:'🔨',label:'Bygg',i}));
  const harvest={x:plots[0][0],z:plots[0][1],job:'harvest',icon:'🥕',label:'Skörda',cost:1};
  const paint={x:plots[1][0],z:plots[1][1],job:'paint',icon:'🎨',label:'Måla staketet'};
  const rest={x:plan.tent[0],z:plan.tent[1],job:'sleep',icon:'🌙',label:'Sov'};
  function distance(n){return Math.hypot(n.x-p.x,n.z-p.z);}
  function seek(){
    let next=null,best=Infinity;
    if(rules.ready()) next=projects[s.stage];
    else for(const n of nodes){
      if(!rules.eligible(n.id) || s.energy<rules.cost(n.id)) continue;
      const d=distance(n);
      if(d<best){best=d;next=n;}
    }
    // A mature crop or a paintable fence may be used between clearings.
    if(s.ripe && s.energy && distance(harvest)<2.25 && (!next || distance(next)>2.25)) next=harvest;
    if(s.stage>=2 && (s.crop || s.paint) && distance(paint)<2.55 && (!next || distance(next)>2.55)) next=paint;
    if(!next) next=s.stage===3 && s.ripe && s.energy?harvest:rest;
    const close=distance(next)<(next.job?2.65:1.75);
    if(next===current && close===current.near) return;
    current=next;next.near=close;
    const cost=next.job?next.cost||0:rules.cost(next.id);
    const icon=next.icon || (!rules.tier()||next.kind==='stone'||next.kind==='twig'?'✋':['rock','boulder'].includes(next.kind)?'⛏️':'🪓');
    action.innerHTML='<span>'+icon+'</span>'+(cost?'<small>⚡'+cost+'</small>':'');
    action.setAttribute('aria-label',(next.label||'Röj')+' '+cost);
    action.disabled=!close;action.style.display=next===rest?'none':'grid';
    marker.visible=next!==rest;
    marker.position.set(next.x,at(next.x,next.z)+.037,next.z);
    marker.scale.setScalar(next.job?1.27:Math.max(.44,(next.block?.[2]||.3)+.12));
    star.position.x=next.x;star.position.z=next.z;
  }
  function act(){
    if(pulse>0) return;
    seek();
    const n=current;
    if(!plan.owns(n.x,n.z) || !n.near || n===rest) return;
    pip.rotation.y=Math.atan2(n.x-p.x,n.z-p.z);
    perform(n.job||'clear',n.id);
  }
  function tap(hit){
    for(const n of nodes){
      if(n.obj.visible && Math.floor(n.id/6)>s.stage && Math.hypot(n.x-hit.x,n.z-hit.z)<.62){
        flash=1.35;feedback='🔒　'+badge[s.stage]+' → '+tool[s.stage+1];return true;
      }
    }
    if(!current || current===rest || !current.near || Math.hypot(hit.x-current.x,hit.z-current.z)>(current.job?1.5:.66)) return false;
    act();return true;
  }
  function frame(dt,wide,t){
    boundary.visible=wide;setTime();seek();
    if(!flash && current===rest && !s.energy && target.textContent!=='🌙 → ⚡ 8') target.textContent='🌙 → ⚡ 8';
    if(flash>0){
      flash-=dt;
      if(flash<=0) draw();else if(target.textContent!==feedback) target.textContent=feedback;
    }
    if(pulse>0){
      pulse=Math.max(0,pulse-dt);
      if(!reduced){
        const f=Math.sin(pulse/.34*Math.PI);
        for(const l of limbs) if(l.arm) l.g.rotation.x=-1.24*f;
        pb.position.y-=.13*f;
      }
    }
    const a=reduced?0:t;
    star.rotation.y=a*2.7;
    star.position.y=marker.position.y+(current===rest?2:current.kind==='pine'?3.15:current.job?1.28:1.04)+.09*Math.sin(a*3);
    if(pig.visible){pig.position.x=plots[1][0]+.65*Math.sin(a*.67);pig.rotation.y=.72*Math.cos(a*.67);}
    for(let i=0;i<3;i++) flames[i].scale.set(.13,.21+.06*Math.sin(8*a+i*3),.12);
  }
  sync();draw();seek();
  return {rules,nodes,frame,act,tap,perform,action,sleep,marker,star,pig,tents,garden,bench,get current(){return current;}};
}
