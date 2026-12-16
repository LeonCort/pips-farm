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
    [plan.tent,15,6,'⛺','Utöka lägret'],
    [bench,8,4,'🪓','Förstärk yxan']
  ].map(([[x,z],wood,stone,icon,label],i)=>({x,z,wood,stone,icon,label,i,job:'build'}));
  // Required stage, swings, effort per swing, yield, radius, seconds per stroke.
  const kinds={
    twig:[0,1,1,1,0,.47],stone:[0,1,1,1,0,.55],brush:[1,1,3,1,0,.9],
    grass:[0,1,4,0,0,1.12],
    sapling:[3,2,4,3,.24,.87],branch:[3,2,4,3,.33,.94],log:[3,4,6,7,.49,1.04],
    rock:[4,3,5,4,.43,1.13],stump:[4,4,5,6,.47,1.08],
    boulder:[5,5,5,7,.65,1.22],pine:[7,6,4,9,.48,1.05],oak:[7,7,4,11,.58,1.09]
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
  group('twig',[[30.78,5.53],[29.45,6.45],[30.55,6.87]]);
  group('stone',[[30.42,4.78],[31.59,6.18]]);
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
  // A swath stays down. A find has its own identity so the second
  // action and its plot obstruction survive a night or a reload.
  const grassAt=(x,z,find)=>{
    group('grass',[[x,z]]);
    const grass=nodes[nodes.length-1];
    if(find){
      if(typeof find==='string'){group(find,[[x,z]]);find=nodes[nodes.length-1];}
      find.cover=grass.id;grass.find=find.id;
    }
  };
  for(const id of [1,4,5,7,10,12,13,16,19,21,24]){
    const n=nodes[id];grassAt(n.x,n.z,n);
  }
  for(const [x,z,item] of [
    [28.65,5.65],[29.64,4.53],[31.68,5.18],[32.31,5.87,'twig'],
    [28.6,2.95,'stone'],[29.94,3.98,'twig'],[30.59,2.26],[31.5,3.15,'stone'],
    [29.37,1.22],[30.42,1.18,'twig'],[31.3,1.28],[32.27,1.04],
    [28.45,-.04,'twig'],[29.6,.21],[30.5,-1.15],[31.65,-.42,'stone'],
    [33.41,2.81],[34.34,2.97,'twig'],[35.41,3.65,'stone'],[35.96,2.95],
    [36.93,3.43,'stone'],[35.02,4.59],[36.09,4.86],[33.58,4.45],
    [24.29,5.09],[25.04,6.32,'twig'],[24.21,6.94],[23.43,5.67],
    [38.33,4.11],[39.22,4.26,'twig'],[39.92,3.39],[25.88,-.39],[26.85,-.55,'stone']
  ]) grassAt(x,z,item);
  return {jobs,nodes};
}

function brookCampRules(plan,saved){
  const {jobs,nodes}=brookCampPlan(plan),capacity=120;
  const s=saved||{day:1,energy:capacity,stage:0,wood:0,stone:0,crop:0,ripe:false,paint:0,hits:{},sites:{}};
  const left=n=>n.hits-(s.hits[n.id]||0);
  const cost=n=>Math.max(1,n.effort-(s.stage>n.stage && n.tool!=='hand'?2:0));
  const exposed=n=>n.cover===undefined || !left(nodes[n.cover]);
  const eligible=n=>left(n)>0 && s.stage>=n.stage && exposed(n);
  const needsPlan=()=>s.stage===3 || s.stage===4;
  const planned=()=>!needsPlan() || !!s.sites[s.stage];
  const overlaps=(x,z,u,v,rx,rz)=>Math.abs(x-u)<rx && Math.abs(z-v)<rz;
  function inside(n,x,z){
    let rx=n.r || (n.kind==='grass'?.43:.19),rz=rx;
    if(n.kind==='log'||n.kind==='branch'){
      const length=n.kind==='log'?.87:.65;
      rx=.16+Math.abs(Math.cos(n.angle))*length;rz=.16+Math.abs(Math.sin(n.angle))*length;
    }
    return overlaps(x,z,n.x,n.z,1.75+rx,1.42+rz);
  }
  function inspect(x,z){
    const hits=nodes.filter(n=>left(n) && inside(n,x,z));
    const lock=hits.find(n=>n.stage>s.stage);
    const garden=s.sites[3];
    const valid=needsPlan() && Number.isFinite(x+z) && x>=27.5 && x<=35.75 && z>=-2 && z<=6 &&
      !overlaps(x,z,...plan.tent,3.3,2.81) && !overlaps(x,z,...plan.fire,2.48,2.18) &&
      !overlaps(x,z,...plan.plots[2],3.02,2.32) &&
      !(s.stage===4 && overlaps(x,z,...plan.spawn,2.1,1.9)) &&
      !(s.stage===4 && garden && overlaps(x,z,...garden,3.98,3.32));
    return {hits,lock,ok:valid && !lock};
  }
  function assign(i,x,z){
    jobs[i].x=x;jobs[i].z=z;
    plan.plots[i-3]=[x,z];
    for(const n of nodes){
      if(n.site===i) n.site=-1;
      if(inside(n,x,z)) n.site=i;
    }
  }
  for(const n of nodes) n.site=-1;
  for(const i of [3,4]) if(s.sites[i]) assign(i,...s.sites[i]);
  function confirm(x,z){
    if(!inspect(x,z).ok) return false;
    s.sites[s.stage]=[x,z];assign(s.stage,x,z);return true;
  }
  const ready=()=>{
    const j=jobs[s.stage];
    return !!j && planned() && s.wood>=j.wood && s.stone>=j.stone && !nodes.some(n=>n.site===s.stage && left(n));
  };
  function doWork(job,n){
    if(job==='sleep'){
      s.day++;s.energy=capacity;s.ripe=s.stage>=4;
    }else if(job==='clear'){
      if(!n || nodes[n.id]!==n || !eligible(n) || s.energy<cost(n)) return false;
      s.energy-=cost(n);s.hits[n.id]=(s.hits[n.id]||0)+1;
      if(n.kind==='grass'){
        // One broad cut takes the edge off the neighbouring clumps.
        for(const other of nodes) if(other.kind==='grass' && Math.hypot(other.x-n.x,other.z-n.z)<1.18) s.hits[other.id]=1;
      }
      if(!left(n)) s[n.mineral?'stone':'wood']+=n.yieldCount;
    }else if(job==='build'){
      if(!ready() || jobs[s.stage]!==n) return false;
      s.wood-=n.wood;s.stone-=n.stone;s.stage++;
    }else if(job==='harvest'){
      if(!s.ripe || s.energy<1) return false;
      s.ripe=false;s.crop++;s.energy--;
    }else if(job==='paint'){
      if(s.stage<5 || (!s.paint && !s.crop)) return false;
      if(!s.paint) s.crop--;
      s.paint=s.paint%3+1;
    }else return false;
    return true;
  }
  return {s,jobs,nodes,capacity,doWork,cost,eligible,left,ready,inspect,confirm,needsPlan,planned,exposed};
}

function brookCamp(scene,m,blocks,control,bar,home){
  const plan=m.world.yard,p=pip.position,at=m.field.at;
  const key=new URLSearchParams(location.search).has('practice')?null:'pip-brook-homestead-v4';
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
  // One merged, tapered patch per cut. A short golden seed head makes
  // tall grass legible against the permanent lawn at the walking camera.
  const swaths=[0,1,2].map(k=>craft(add=>{
    for(let i=0;i<(gfxLow?21:40);i++){
      const a=i*2.4,r=.57*Math.sqrt(hash(i,93+k)),x=r*Math.sin(a),z=r*Math.cos(a);
      const h=.41+.32*hash(i,7+k)-r*.21;
      const blade=new T.ConeGeometry(.083,h+.07,4).scale(.77,1,1.23).rotateZ(.16+.48*r)
        .rotateY(a).translate(x,h*.47,z);
      add(blade,['#96b838','#689637','#b1c549','#719e2e'][i%4],'leaf');
      if(i%6===1) add(new T.OctahedronGeometry(.043).scale(1,2.3,1).translate(x,h,z),'#edd271','leaf');
    }
  }));
  function model(n){
    if(n.kind==='grass') return swaths[n.id%3].clone();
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
  // Bright caps and rails remain after all the grass is gone.
  stakes.forEach((g,i)=>g.add(craft(add=>{
    for(const a of [-1,1]){
      const color=i?'#80e4db':'#ffce4d';
      add(box(3.43,.04,.038).translate(0,.27,a*1.42),color,'rope');
      add(box(.038,.04,2.83).translate(a*1.72,.27,0),color,'rope');
      for(const b of [-1,1]){
        add(cyl(.048,.05,.48,6).translate(a*1.72,.56,b*1.42),'#945a2c','wood');
        add(box(.29,.2,.04).translate(a*1.72+.14,.71,b*1.42),color,'cloth');
      }
    }
  })));
  const stock=[0,1].map(side=>Array.from({length:3},(_,i)=>place(side?pebbles.clone():loose.clone(),...plan.fire)));
  const marker=new T.Mesh(new T.RingGeometry(.9,1,36).rotateX(-Math.PI/2),
    new T.MeshBasicMaterial({color:0xffe26e,transparent:true,opacity:.94,depthWrite:false}));
  scene.add(marker);
  const star=place(craft(add=>add(new T.OctahedronGeometry(.125).scale(1,1.42,1),'#ffbd33','brass')),...plan.fire);
  const arms=limbs.filter(l=>l.arm),arm=arms.find(l=>l.g.position.x<0)||arms[0];
  if(arm) arm.g.add(TOOL.axe,TOOL.pick,TOOL.sickle);
  const award=TOOL.axe.clone();
  award.visible=false;scene.add(award);
  const reveals=[[fire],[bench],[award],[garden,crops[0]],[rails[0],pig],[tents[1]],[award]];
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
  const harvest={x:plots[0][0],z:plots[0][1],job:'harvest',duration:.72,tool:'hand',icon:'🥕',label:'Skörda'};
  const paint={x:plots[1][0],z:plots[1][1],job:'paint',icon:'🎨',label:'Måla staketet'};
  let current=null,busy=null,held=false,flash=0,spray=0,fall=null,showTime=0;
  // Plan freely before committing. A second visit can move the stakes
  // without resetting cut grass or charging for supplies.
  const layout=control('Välj byggplats','',openPlan);
  layout.className='campPlan';
  const cancel=control('Avbryt placering','',()=>closePlan(false));
  const accept=control('Bekräfta plats','',()=>closePlan(true));
  cancel.textContent='✕';accept.textContent='✓';
  cancel.className='campCancel';accept.className='campAccept';
  cancel.style.display=accept.style.display='none';
  const preview=new T.Group();scene.add(preview);preview.visible=false;
  const wash=new T.MeshBasicMaterial({transparent:true,opacity:.26,depthTest:false,depthWrite:false});
  const border=wash.clone();border.opacity=.98;
  function stripe(x,z,w,d,mat){
    const piece=new T.Mesh(new T.PlaneGeometry(w,d).rotateX(-Math.PI/2),mat);
    piece.position.set(x,0,z);piece.renderOrder=mat===wash?92:93;preview.add(piece);
  }
  stripe(0,0,3.5,2.84,wash);
  for(const a of [-1,1]){
    stripe(0,a*1.42,3.55,.069,border);
    stripe(a*1.75,0,.069,2.84,border);
    for(const b of [-1,1]) stripe(a*1.75,b*1.42,.24,.24,border);
  }
  const dots=new T.InstancedMesh(new T.CircleGeometry(.052,8).rotateX(-Math.PI/2),
    new T.MeshBasicMaterial({color:0xfff8d2,transparent:true,opacity:.78,depthTest:false,depthWrite:false}),17*17);
  dots.frustumCulled=false;dots.visible=false;dots.renderOrder=91;scene.add(dots);
  let planning=false,cx=0,cz=0;
  function locate(x,z){
    if(!planning) return;
    cx=Math.round(x*2)/2;cz=Math.round(z*2)/2;
    const {ok,hits,lock}=rules.inspect(cx,cz);
    preview.position.set(cx,at(cx,cz)+.07,cz);
    wash.color.set(ok?'#93ffaf':'#ff5847');border.color.set(ok?'#cbff99':'#ff6149');
    accept.disabled=!ok;
    const j=jobs[s.stage];
    target.textContent=ok?j.icon+'　🌿 '+hits.length+'　🪵 '+j.wood+'　🪨 '+j.stone:
      lock?'🔒  '+(lock.mineral?'🪨':'🌳')+' → '+(lock.mineral?'⛏️':'🪓'):'🚫　'+j.icon;
  }
  function openPlan(){
    if(dawn || !rules.needsPlan() || planning || busy || fall || reveal) return;
    const j=jobs[s.stage],matrix=new T.Matrix4();
    held=false;planning=preview.visible=dots.visible=true;flash=0;
    marker.visible=star.visible=false;
    bar.classList.add('campPlanning');action.style.display='none';
    cancel.style.display=accept.style.display='grid';
    let start=null;
    dots.count=0;
    for(let i=0;i<17;i++) for(let k=0;k<17;k++){
      const x=27.5+i*.5,z=-2+k*.5;
      if(!rules.inspect(x,z).ok) continue;
      dots.setMatrixAt(dots.count++,matrix.makeTranslation(x,at(x,z)+.04,z));
      if(!start || Math.hypot(x-j.x,z-j.z)<Math.hypot(start.x-j.x,start.z-j.z)) start={x,z};
    }
    dots.instanceMatrix.needsUpdate=true;
    locate(start?.x??j.x,start?.z??j.z);
  }
  function closePlan(commit){
    if(!planning) return;
    if(commit){
      if(!rules.confirm(cx,cz)) return;
      const i=s.stage-3,items=i?[pig,...rails]:[garden,...crops];
      for(const obj of [...items,stakes[i]]) obj.position.set(cx,at(cx,cz),cz);
      const spot=i?paint:harvest;spot.x=cx;spot.z=cz;
      saveCamp();Snd.play('tock',{gain:.33});
    }
    planning=preview.visible=dots.visible=false;
    bar.classList.remove('campPlanning');cancel.style.display=accept.style.display='none';
    current=null;sync();draw();seek();
  }
  function planKey(k){
    if(k==='escape') closePlan(false);
    else if(k==='enter'||k==='e') closePlan(true);
    else {
      const delta={a:[-1,0],d:[1,0],w:[0,-1],s:[0,1],arrowleft:[-1,0],arrowright:[1,0],arrowup:[0,-1],arrowdown:[0,1]}[k];
      if(delta) locate(cx+.5*delta[0],cz+.5*delta[1]);
    }
  }
  function saveCamp(){
    try {if(key) localStorage.setItem(key,JSON.stringify(s));}catch(_){}
  }
  window.addEventListener('pagehide',saveCamp);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)saveCamp();});

  const walkRate=new URLSearchParams(location.search).get('pace')==='work'?0:capacity/(30*60);
  let walked=0,dawn=null;
  const gauge=document.createElement('span');gauge.className='campDaylight';
  function setTime(){
    // Display the cost as part of the motion. The inventory commits at
    // impact, but the sun uses the entire stroke, including recovery.
    timeHold=true;
    const daylight=busy?busy.start-busy.spend*ease(Math.min(1,busy.time/busy.n.duration)):s.energy;
    const f=dawn?dawn.from+(1.11-dawn.from)*ease(dawn.u):.11+.53*(1-daylight/capacity);
    state.clock=(f%1)*DAY;
    const percent=Math.round(1000*daylight/capacity)/10;
    if(gauge.percent!==percent){
      gauge.percent=percent;gauge.style.width=percent+'%';
    }
  }
  function sync(){
    for(const b of solid) blocks.splice(blocks.indexOf(b),1);
    solid.length=0;
    function block(...b){solid.push(b);blocks.push(b);}
    for(const n of nodes){
      n.obj.visible=!!left(n) && rules.exposed(n) || fall===n;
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
    stakes.forEach((g,i)=>g.visible=s.stage===3+i && rules.planned());
    const job=jobs[s.stage];
    stock.forEach((stack,side)=>stack.forEach((obj,i)=>{
      obj.visible=!!job && rules.planned() && s.stage!==2 && s.stage!==6 && (side?s.stone:s.wood)>=Math.ceil((i+1)*(side?job.stone:job.wood)/3);
      if(!obj.visible) return;
      const x=job.x+(side?1:-1)*(s.stage===0?.37:.76),z=job.z+(s.stage===0?.1:s.stage===1?.4:1.41);
      obj.position.set(x,at(x,z)+.09*i,z);obj.rotation.y=i*.4;
    }));
    setTime();
  }
  function recipe(){
    const j=jobs[s.stage];
    if(!j) return s.paint?'🎨　🐷':'🥕 → 🎨';
    if(!rules.planned()) return '📐 → '+j.icon;
    if(ready()) return '🔨 → '+j.icon;
    const site=nodes.filter(n=>n.site===s.stage && left(n)).length;
    return '🪵 '+Math.min(j.wood,s.wood)+'/'+j.wood+'　🪨 '+Math.min(j.stone,s.stone)+'/'+j.stone+
      (site?'　🌿 '+site:'')+' → '+j.icon;
  }
  function draw(){
    hud.innerHTML='<span>'+(s.energy>=1?'☀️':'🌅')+' '+s.day+'</span><span class="campTrack"></span>'+
      '<span>'+(s.stage<3?'✋':s.stage<4?'🪓':'🪓 ⛏️')+'</span>'+(s.stage>=4?'<span>🥕 '+s.crop+'</span>':'');
    hud.querySelector?.('.campTrack')?.appendChild(gauge);
    layout.style.display=rules.needsPlan()?'grid':'none';
    layout.textContent=rules.planned()?'📐':jobs[s.stage].icon;
    layout.className=rules.planned()?'campPlan':'campPlan yardRest';
    if(flash<=0) target.textContent=recipe();
    sleep.className=s.energy>=1?'':'yardRest';
  }
  function message(str,d){flash=d;target.textContent=str;}
  function distance(n){return Math.hypot(n.x-p.x,n.z-p.z);}
  const range=n=>n.job?2.35:n.tool==='hand'?1.53:1.75;
  let bearing=-1;
  function seek(){
    const j=jobs[s.stage];
    let best=Infinity,next=null;
    if(planning) return;
    if(ready()) next=j;
    else for(const n of nodes){
      if(!eligible(n) || s.energy<cost(n)) continue;
      const d=distance(n),needed=j && (n.mineral?s.stone<j.stone:s.wood<j.wood);
      // Guide through the first recipe. Later, prefer the nearby things
      // Pip can actually reach, with the current footprint breaking ties.
      if(s.stage<3 && !needed && !(n.kind==='grass' && n.find!==undefined && (nodes[n.find].mineral?s.stone<j.stone:s.wood<j.wood))) continue;
      const score=d+(d>range(n)?30:0)+(n.site===s.stage?0:needed?2:6);
      if(score<best){best=score;next=n;}
    }
    if(!next || distance(next)>range(next)){
      if(s.ripe && s.energy>=1 && distance(harvest)<2.16) next=harvest;
      if(s.stage>=5 && (s.crop || s.paint) && distance(paint)<2.32) next=paint;
    }
    const near=next && distance(next)<=range(next);
    // A compact compass keeps the next site findable in portrait.
    const direction=!next || near?-1:(Math.round(Math.atan2(next.x-p.x,p.z-next.z)*4/Math.PI)+8)%8;
    if(next===current && next && near===next.near && direction===bearing){
      const disabled=!!dawn || !!reveal || (!near && !held);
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
    const icon=next.icon || (next.kind==='grass'?'🌾':next.tool==='axe'?'🪓':next.tool==='pick'?'⛏️':'✋');
    const label=next.label || (next.kind==='grass'?'Slå gräset':next.tool==='axe'?'Hugg':next.tool==='pick'?'Hacka':next.kind==='brush'?'Dra upp':'Plocka upp');
    const hits=next.job?0:left(next);
    action.innerHTML='<span>'+icon+'</span>'+(!near?'<small>'+['↑','↗','→','↘','↓','↙','←','↖'][direction]+'</small>':hits>1?'<small>× '+hits+'</small>':'');
    action.setAttribute('aria-label',label+(hits>1?' '+hits:''));
    action.disabled=!!dawn || !!reveal || (!near && !held);
    marker.position.set(next.x,at(next.x,next.z)+.053,next.z);
    marker.scale.setScalar(next.job?1:Math.max(.43,next.r+.13));
    star.position.x=next.x;star.position.z=next.z;
  }
  function perform(job,n){
    if(job==='sleep' && (busy || dawn || planning)) return false;
    if(!rules.doWork(job,n)) return false;
    if(job==='build'){
      // Step off the footprint if a bench or fence is about to occupy it.
      if(n.i===4 && Math.abs(n.x-p.x)<1.91 && Math.abs(n.z-p.z)<1.62){
        // Leave Pip on a free edge even if the player placed the pen
        // beside an uncleared log or right against the campsite.
        outer:for(const d of [2.16,2.68,3.18]) for(let i=0;i<16;i++){
          const a=i*Math.PI/8,x=n.x+d*Math.sin(a),z=n.z+d*Math.cos(a);
          if(Math.abs(x-n.x)<1.91 && Math.abs(z-n.z)<1.62) continue;
          if(Number.isFinite(m.support.step(p,x,z))){home(x,z);break outer;}
        }
      }else if(n.i===1 && distance(n)<1.4 || n.i===0 && distance(n)<.55)
        home(n.x+(n.i===1?1.31:0),n.z+1.02);
      if(!reduced){reveal={i:n.i,time:0};showBuild(0);}
      message(n.icon+' ✨'+(n.i===3?' ⛏️':''),1.25);
      Snd.play('success',{gain:.46});
    }else if(job==='sleep'){
      if(!reduced) dawn={from:state.clock/DAY,u:0};
      showBuild(2);busy=null;held=false;home();message('🌅 '+s.day,.95);
    }else if(job==='clear'){
      if(n.tree && !left(n) && !reduced){fall=n;showTime=0;}
      // A held chop finishes this obstacle only. Do not spend the
      // remaining energy on a different trunk or nearby brush.
      if(n.kind==='grass'){
        held=false;message(n.find===undefined?'🌾 ✓':'🌾 → '+(nodes[n.find].mineral?'🪨':'🪵'),.8);
      }else if(n.tool!=='hand' && !left(n)) held=false;
      if(!left(n) && n.kind!=='grass') message('+'+n.yieldCount+(n.mineral?' 🪨':' 🪵'),.44);
      Snd.play(n.mineral && n.r?'impact':n.tool==='axe'?'tock':n.kind==='brush'||n.kind==='grass'?'swish':'blip',{f:230+left(n)*48,gain:.34});
      if(!gfxLow && !reduced && n.tool==='axe'){
        spray=.32;chips.visible=true;chips.position.copy(n.obj.position);
      }
    }else message(job==='harvest'?'+1 🥕':'🎨 ✨',.65);
    sync();
    saveCamp();
    draw();current=null;seek();return true;
  }
  function act(){
    if(dawn || busy || fall || reveal || planning) return;
    seek();
    const n=current;
    if(!n || !n.near) return;
    Snd.init();
    pip.rotation.y=Math.atan2(n.x-p.x,n.z-p.z);
    if(n.job && n.job!=='harvest'){held=false;perform(n.job,n);return;}
    if(n.job==='harvest'){held=false;busy={n,time:0,hit:false,start:s.energy,spend:1};return;}
    busy={n,time:0,hit:false,start:s.energy,spend:cost(n)};
  }
  function hold(down){
    held=down && !dawn && !reveal && !current?.job;
    if(down) act();
    else if(current) action.disabled=!!dawn || !!reveal || !current.near;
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
    if(planning){locate(hit.x,hit.z);return true;}
    for(const n of nodes){
      if(left(n) && rules.exposed(n) && !eligible(n) && Math.hypot(n.x-hit.x,n.z-hit.z)<Math.max(.49,n.r)){
        message('🔒　'+jobs[n.stage-1].icon+' → '+(n.mineral?'⛏️':n.kind==='brush'?'✋':'🪓'),1.3);
        return true;
      }
    }
    if(!current?.near || Math.hypot(hit.x-current.x,hit.z-current.z)>(current.job?1.35:.66)) return false;
    act();return true;
  }
  function frame(dt,wide,t,moving=false){
    // A town errand barely changes the sky. Only actual displacement
    // counts. No second charge for moving during a swing.
    layout.disabled=!!(busy || fall || reveal || dawn);
    sleep.disabled=!!(busy || dawn);
    if(planning) return;
    if(dawn){
      dawn.u=Math.min(1,dawn.u+dt/1.65);
      if(dawn.u>=1) dawn=null;
    }
    if(!dawn && moving && walkRate && !wide && !busy && !reveal && s.energy>0){
      const before=s.energy;
      s.energy=Math.max(0,s.energy-dt*walkRate);
      if(before>=1 && s.energy<1) draw();
      walked+=dt;
      if(walked>=5 || !s.energy){walked=0;saveCamp();}
    }
    boundary.visible=wide;showBuild(dt);
    if(flash>0){flash-=dt;if(flash<=0) draw();}
    TOOL.axe.visible=TOOL.pick.visible=TOOL.sickle.visible=false;pb.rotation.x=pb.rotation.y=0;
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
      {
        if(!reduced){
          const wave=Math.sin(u*Math.PI);
          const motion=hand?{a:-1.22*wave,lean:.48*wave}:pick?toolHeavy(u,3,1):toolChop(u,2.95,1);
          if(n.kind==='grass'){
            TOOL.sickle.visible=true;motion.a=-1.24*wave;motion.lean=.32*wave;
            pb.rotation.y=.96*Math.sin(u*2*Math.PI);
            if(!b.hit) n.obj.scale.y=n.base*(1-.83*smooth(.28,.6,u));
          }else if(!hand) TOOL[n.tool].visible=true;
          for(const l of arms) l.g.rotation.x=motion.a;
          pb.rotation.x=motion.lean;pb.position.y+=hand?-.17*wave:motion.hop||0;
          if(n.obj?.visible && n!==fall) n.obj.rotation.z=u>.7?.09*Math.sin((u-.7)*Math.PI/.3):0;
        }
        if(!b.hit && u>=(hand?.6:.72)){b.hit=true;perform(n.job||'clear',n);}
        if(u===1){if(n.obj && n!==fall)n.obj.rotation.z=0;busy=null;}
      }
    }
    setTime();seek();
    if(held && !busy && !wide && current?.near && !current.job) act();
    const a=reduced?0:t;
    star.rotation.y=a*2.7;
    star.position.y=marker.position.y+(current?.tree?3.9:current?.job?1.53:1)+.09*Math.sin(a*3);
    if(pig.visible){pig.position.x=plots[1][0]+.65*Math.sin(a*.67);pig.rotation.y=.72*Math.cos(a*.67);}
    for(let i=0;i<3;i++) flames[i].scale.set(.13,.21+.06*Math.sin(8*a+i*3),.12);
  }
  sync();draw();seek();
  return {rules,nodes,hold,frame,act,tap,perform,action,sleep,marker,star,pig,tents,garden,bench,fire,layout,locate,planKey,accept,cancel,stakes,get planning(){return planning;},get current(){return current;}};
}
