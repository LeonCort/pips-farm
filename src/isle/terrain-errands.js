// Things to do outdoors. Fish, shells, apples and butterflies are always out
// there, with or without a request. Story and favour sites join them when
// needed. The map, hints and interaction radius use these same positions.
function islandErrands({angling,scene,m,plan,blocks,place,craft,v,stones,gear,arm,bag,drops,people,fire,flame,wallet,tale,owned}){
  const at=m.field.at,centre=[-2.25,8.05],sites=[],holes=[],growing=[];
  const given=tale.state.hearth;
  let dinner=false,ready=false,round=0;
  const make=build=>craft(build);
  const apple=morningApple(make,v);
  const splash=make((add,oval)=>{
    for(let i=0;i<8;i++)oval(.12*Math.sin(i*3),i*.063,.116*Math.cos(i),.04,.065,.04,'#80e1f3','glaze');
  });
  const float=make((add,oval)=>{
    oval(0,0,0,.116,.14,.116,'#ff5532','petal');
    oval(0,.06,0,.12,.036,.12,'#fff5ce','cloth');
  });
  const catches={};
  let fish=make((add,oval)=>{
    if(plan.ridge){
      oval(-.04,.105,0,.105,.069,.029,'#ef7437','petal');
      for(const s of [-1,1]){
        oval(.018,-.028,s*.091,.078,.043,.026,'#ff9948','petal',s*.43);
        oval(.131,.029,s*.08,.042,.043,.018,'#ffefcc','shell');
        oval(.139,.035,s*.102,.011,.011,.008,'#fffefa','shell');
        for(let i=0;i<3;i++)oval(-.121+i*.058,.045,s*(.076+i*.007),.013,.018,.012,'#ffe49e','shell');
      }
    }
    oval(0,0,0,.24,.135,.098,'#56bbbe','glaze');
    oval(0,-.056,0,.198,.087,.09,'#ffecbb','glaze');
    for(const side of [-1,1]){
      oval(-.225,side*.052,0,.092,.058,.04,'#f98b56','petal',side*.52);
      oval(.127,.026,side*.081,.027,.03,.021,'#343342','stone');
    }
  });
  if(plan.ridge)fish.scale.setScalar(1.32);
  const ring=make(add=>add(new T.TorusGeometry(.36,.024,6,36).rotateX(-Math.PI/2),'#a2f9ef','glaze'));
  const string=new T.Line(new T.BufferGeometry().setFromPoints([v(0,0,0),v(0,0,0)]),new T.LineBasicMaterial({color:0xfff9d7}));
  string.frustumCulled=false;
  scene.add(splash,float,string,fish);
  fish.visible=splash.visible=float.visible=string.visible=false;
  const sprout=make((add,oval,limb)=>{
    limb(v(0,0,0),v(0,.58,0),.048,.025);
    for(const s of [-1,1])oval(.125*s,.5+.055*s,0,.19,.1,.132,'#7cbe42','leaf');
  });
  const band=make(add=>add(cyl(.42,.443,.16,18).translate(0,.85,0),'#ffd647','cloth'));
  const flower=make((add,oval,limb)=>{
    for(const x of [-.23,0,.23]){
      const h=x?.36:.52;
      limb(v(x,0,0),v(x,h,0),.024,.018,'#5f983f','leaf');
      oval(x+.07,h/2,0,.112,.04,.055,'#84b536','leaf');
      for(let j=0;j<6;j++)oval(x+.10*Math.cos(j*1.047),h+.06*Math.sin(j*1.047),.077*Math.sin(j*1.047),.072,.062,.07,x?'#fff5cc':'#fd9388','petal');
      oval(x,h+.035,.043,.075,.064,.073,'#ffd343','petal');
    }
  });
  const shell=make((add,oval)=>{
    for(let j=-3;j<=3;j++)oval(j*.056,.071,.016*j*j,.057,.091,.177,j%2?'#ffb79b':'#ffebc8','shell',-j*.16);
  });
  const earth=make((add,oval,limb)=>{
    oval(0,.018,0,.46,.085,.38,'#b67b50','soil');
    for(let j=0;j<5;j++)limb(v(0,.107,0),v(.27*Math.cos(j*2.51),.087,.24*Math.sin(j*2.51)),.026,.009,'#553824','soil');
  });
  const fossil=make((add,oval)=>{
    oval(0,.19,0,.24,.21,.17,'#945637','stone');
    for(let j=0;j<16;j++)oval(.01*j*Math.cos(j*.55),.19+.01*j*Math.sin(j*.55),.147,.038,.038,.036,'#ffe7b0','stone');
  });
  // Day 2 onwards: two pulled weed bundles by the village route and one
  // discarded tin toward the shore. Optional tidying, so no story progress.
  const weeds=make((add,oval,limb)=>{
    oval(0,.05,0,.2,.07,.16,'#6a4528','soil');
    for(let j=0;j<7;j++){
      const a=j*.9,h=.12+.05*(j%3);
      limb(v(0,.07,0),v(.27*Math.cos(a),h,.22*Math.sin(a)),.026,.012,j%2?'#9ad24a':'#c3e45a','leaf');
      oval(.3*Math.cos(a),h+.02,.25*Math.sin(a),.1,.032,.05,j%2?'#7cbe42':'#a6d84f','leaf');
    }
    for(const [x,z] of [[.1,.08],[-.13,-.05]]){
      limb(v(x,.07,z),v(x,.3,z),.012,.01,'#6f9f3a','leaf');
      oval(x,.33,z,.06,.045,.06,'#ffd343','petal');
    }
  });
  const tin=make((add,oval)=>{
    add(cyl(.105,.105,.24,14).rotateZ(Math.PI/2).translate(0,.11,0),'#35b8c9','metal');
    add(cyl(.114,.114,.07,14).rotateZ(Math.PI/2).translate(-.04,.11,0),'#ff6f61','cloth');
    add(cyl(.114,.114,.04,14).rotateZ(Math.PI/2).translate(.05,.11,0),'#ffd647','cloth');
    for(const x of [-.125,.125])add(new T.TorusGeometry(.105,.016,6,14).rotateY(Math.PI/2).translate(x,.11,0),'#d9dfe2','metal');
  });
  const scraps=[{name:'weeds',at:[-1.9,12.6]},{name:'weeds',at:[2.2,21.2]},{name:'tin',at:[8.2,22.8]}];
  const scrapOn=typeof location!=='undefined'&&new URLSearchParams(location.search).get('basket')!=='previous';
  let savedScraps=null;
  const pits=[],bugs=[];
  const hollow=make(add=>{
    if(plan.festival){
      // A low lip with a shadowed inner bevel. Keep the centre open to seeds.
      add(cyl(.35,.34,.018,12).translate(0,.022,0),'#341f25','soil');
      for(let j=0;j<12;j++){
        const a=j*Math.PI/6,h=.025+.068*hash(j,941);
        add(box(.211,h,.1+.063*hash(j,321)).rotateZ(.23*Math.cos(j*2.7)).translate(0,h*.5+.022,.392).rotateY(a),j%3?'#a96737':'#ce8446','soil');
        add(box(.18,.058,.056).rotateX(.52).translate(0,.048,.322).rotateY(a),'#562c23','soil');
        if(j%3)add(box(.068,.056,.073).translate(.06,.029,.49+.085*hash(j,49)).rotateY(a),'#ad6a3b','soil');
      }
      return;
    }
    add(cyl(.397,.36,.025,24).translate(0,.027,0),'#513322','soil');
    add(new T.TorusGeometry(.396,.062,7,28).rotateX(1.57).translate(0,.042,0),'#a76b3d','soil');
  });
  const shoal=make((add,oval)=>{
    if(plan.ridge){
      for(const s of [-1,1]){
        oval(.04,0,s*.14,.12,.02,.055,'#204259','stone',s*.46);
        oval(.19,.012,s*.065,.036,.009,.023,'#76becc','glaze');
      }
    }
    oval(0,0,0,.38,.015,.154,'#24435a','stone');
    for(const s of [-1,1])oval(-.374,0,s*.06,.126,.014,.059,'#24435a','stone');
  });
  for(const [x,z] of [[-7,13],[9,14],[-13,4],[12,3],[2,17]]){
    const model=place(new T.Group(),[x,z]);
    for(const side of [-1,1]){
      const wing=make((add,oval)=>{
        oval(.102*side,0,0,.115,.027,.148,'#fc9e27','petal');
        oval(.142*side,.02,0,.046,.023,.055,'#fff8cb','petal');
      });
      model.add(wing);
    }
    bugs.push({kind:'bug',tool:'net',base:[x,z],pos:[x,z],errand:true,model});
  }
  function gardenAction(active,p,yaw){
    // Little hands can overshoot or turn away. Pip turns to the nearest
    // usable bed on tap. Only the shovel needs aiming to choose new ground.
    if(active==='can'||active==='seed'){
      let best,reach=2.2;
      for(const pit of pits){
        if(active==='can'?!pit.planted||pit.wet:pit.planted)continue;
        const d=Math.hypot(pit.pos[0]-p.x,pit.pos[1]-p.z);
        if(d<reach){best=pit;reach=d;}
      }
      if(best)return {kind:active==='can'?'grow':'sow',pos:best.pos,tool:active,pit:best,errand:true,model:best.model};
      return;
    }
    if(active!=='shovel')return;
    const x=Math.round((p.x+Math.sin(yaw)*.94)*4)/4,z=Math.round((p.z+Math.cos(yaw)*.94)*4)/4;
    const pit=pits.find(o=>Math.hypot(o.pos[0]-x,o.pos[1]-z)<.72);
    if(pit)return {kind:'fill',pos:pit.pos,tool:active,pit,errand:true,model:pit.model};
    if((!plan.ridge||Math.abs(at(x,z)-p.y)<.2&&m.field.walkable(x,z))&&plan.edge(x,z)<-5&&plan.bank(x,z)>1&&!plan.bare(x,z)&&free(x,z)&&
      !hmOnPlot(plan,x,z,.5)){
      return {kind:'dig',pos:[x,z],tool:active,errand:true};
    }
  }
  function dig(pos){
    const [x,z]=pos;
    const clear=(u,w)=>Math.hypot(u-x,w-z)<.48;
    pits.push({pos,model:place(hollow.clone(),pos),restore:[plan.clearSite(x,z,clear),m.clearTurf?.(clear),plan.clearPlants(clear)]});
  }
  // A disposable test garden. Remove only our own beds and restore each
  // patch of turf before changing activities. Keep the normal forest intact.
  let sampleSoil,sampleBug;
  const samples=[],gardenBeds=new Set();
  function practicePlot(key,level,p){
    if(sampleSoil)scene.remove(sampleSoil);
    if(sampleBug)scene.remove(sampleBug);
    for(const pit of gardenBeds){
      scene.remove(pit.model);if(pit.planted)scene.remove(pit.planted);
      const index=pits.indexOf(pit);
      if(index<0)continue;
      for(const restore of pit.restore)restore?.();
      pits.splice(index,1);
    }
    gardenBeds.clear();
    const x=p.x+(key==='can'?1.13:.88),z=p.z+(key==='can'?.1:.64);
    if(key==='can'){
      for(let i=0;i<3;i++)for(let j=-1;j<=1;j++){
        const pos=[x+.95*i,z+j*.97-.18*i];
        dig(pos);
        const pit=pits.at(-1);gardenBeds.add(pit);
        pit.planted=place(sprout.clone(),pos);
      }
      return gardenAction('can',p,0);
    }
    if(key==='net'){
      const model=samples[level]??=new T.Group();
      if(!model.children.length)for(const side of [-1,1])model.add(make((add,oval)=>{
        const c=['#ff9b27','#36b5e5','#b353dd'][level];
        oval(.134*side,0,0,.148,.026,.172,c,'petal');
        oval(.11*side,0,-.139,.093,.028,.09,c,'petal');
        for(let i=0;i<=level;i++)oval(.18*side,.019,.08-i*.078,.037,.019,.035,'#fff4bf','petal');
      }));
      sampleBug=place(model,[x,z]);model.visible=true;model.position.y+=1.17;
      return {kind:'bug',tool:key,pos:[x,z],model,errand:true,flight:[1,1.55,2.2][level]};
    }
    const pos=[x,z];
    sampleSoil=place(samples[3+level]??=make((add,oval)=>{
      oval(0,.026,0,.53,.084,.45,['#a16137','#cb633e','#7c7473'][level],'soil');
      for(let j=0;j<4+level*3;j++){
        const t=j*2.4,r=.14+.25*hash(j,321);
        oval(r*Math.cos(t),.086,r*Math.sin(t),.084,.055+level*.036,.105,
          ['#ca8951','#ec9858','#b6b0a7'][level],level===2?'stone':'soil');
      }
    }),pos);
    sampleSoil.visible=true;sampleSoil.scale.setScalar(1);
    return {kind:'dig',tool:key,pos,errand:true,hardness:level+1,sample:sampleSoil};
  }
  const soilBursts=[];
  function dirtBurst(level){
    return soilBursts[level]??=make(add=>{
      const colours=[['#9e552d','#edaa57'],['#b74925','#f79352'],['#796a61','#c3bbac']][level];
      for(let i=0;i<9;i++){
        const r=.045+.051*hash(i,8);
        add(box(r,r,r).rotateZ(i).translate(0,hash(i,23)*.23,.16+.28*hash(i,46)).rotateY(2.4*i),colours[i%2],level===2?'stone':'soil');
      }
    });
  }
  let crumbs=plan.festival&&!reduced?dirtBurst(0):null;
  if(crumbs){scene.add(crumbs);crumbs.visible=false;}
  // The float and hoop supply the contact point. Keep the centre clear so
  // a child can see what has landed, including in the top-down fishing view.
  const spray=plan.festival&&!reduced?make(add=>{
    for(let i=0;i<12;i++){
      const r=i%2?.039:.062;
      add(new T.IcosahedronGeometry(r*.78,0).scale(1,1.5,1).rotateZ(i).translate(0,.1+.26*hash(i,79),.29+.24*hash(i,27)).rotateY(i*2.4),i%3?'#fbffff':'#8de6ed','glaze');
    }
  }):null;
  if(spray){scene.add(spray);spray.visible=false;}
  const tools=morningToolKit(make,v,!!plan.ridge,plan.festival);
  Object.assign(gear,tools);
  for(const tool of Object.values(tools)){tool.visible=false;arm?.g.add(tool);}
  const rods={twig:tools.rod};
  function useRod(id){
    if(gear.rod===rods[id])return;
    gear.rod.visible=false;
    arm?.g.remove(gear.rod);
    gear.rod=rods[id]??=morningRod(make,v,id);
    gear.rod.visible=false;arm?.g.add(gear.rod);
    for(const n of sites)if(n.castDistance)n.model.visible=!n.done&&canReach(n);
  }
  const rodSpec=()=>morningTools.rod[gear.rod.userData.rod];
  const gardenModels={can:[gear.can],shovel:[gear.shovel],net:[gear.net]};
  function useGarden(key,level){
    const choices=gardenModels[key];
    if(gear[key]===choices[level])return;
    gear[key].visible=false;arm?.g.remove(gear[key]);
    gear[key]=choices[level]??=morningGardenTool(make,v,key,level);
    gear[key].visible=false;arm?.g.add(gear[key]);
  }
  const ability=key=>morningTools[key][gear[key].userData.gardenLevel||0];
  function canReach(n){
    if(n.flight)return n.flight<=ability('net').flight;
    if(n.hardness)return n.hardness<=ability('shovel').hardness;
    return !n.castDistance||n.castDistance<=rodSpec().reach;
  }
  function wateringBeds(first){
    const {beds,radius}=ability('can');
    if(beds===1)return [first];
    const distance=o=>Math.hypot(o.pos[0]-first.pos[0],o.pos[1]-first.pos[1]);
    return pits.filter(o=>o.planted&&!o.wet&&distance(o)<=radius)
      .sort((a,b)=>distance(a)-distance(b)).slice(0,beds);
  }
  // All drops share one draw, including the nine-bed shower. The line
  // starts at the animated spout and lands on the actual sprout.
  let stream;
  const nozzle=v(0,0,0),dropMatrix=new T.Matrix4();
  function waterArc(b,u){
    if(reduced||morningOldGarden)return;
    if(!stream){
      const bead=make(add=>add(new T.IcosahedronGeometry(.034,0),'#92efff','glaze')).children[0];
      stream=new T.InstancedMesh(bead.geometry,bead.material,9*8);
      stream.frustumCulled=false;scene.add(stream);
    }
    stream.visible=u>.18&&u<.82;
    if(!stream.visible)return;
    gear.can.updateWorldMatrix(true,false);
    gear.can.localToWorld(nozzle.set(0,-.085,.47));
    let count=0;
    const steps=gfxLow?4:8;
    for(let i=0;i<b.beds.length;i++){
      const end=b.beds[i].model.position;
      for(let j=0;j<steps;j++){
        const f=(j+(b.time*5+i*.37)%1)/steps;
        if(f>(u-.18)*5||f<(u-.62)*5)continue;
        dropMatrix.makeTranslation(nozzle.x+(end.x-nozzle.x)*f,
          nozzle.y+(.48+end.y-nozzle.y)*f+f*(1-f)*(1.12+.09*i),
          nozzle.z+(end.z-nozzle.z)*f);
        stream.setMatrixAt(count++,dropMatrix);
      }
    }
    stream.count=count;stream.instanceMatrix.needsUpdate=true;
  }
  const showers=[splash];
  // Friends demonstrate the current activity but never change Pip's stock.
  // Clone the prop only, leaving the player's live tool and grip untouched.
  const helpers={west:{},east:{}};
  const timber=make((add,oval,limb)=>{
    for(let i=0;i<3;i++)limb(v(-.28,.08*i,0),v(.28,.08*i,.03*i),.048,.052);
  });
  const demo={fire:timber,wood:timber,stone:stones(),apple,dinner:apple,shell,fish:tools.rod,
    fossil:tools.shovel,sow:tools.seed,grow:tools.can,bug:tools.net,tree:tools.axe,rock:tools.pick,seed:sprout};
  function showWork(key,kind){
    const helper=helpers[key],actor=people[key];
    if(helper.kind===kind)return;
    if(helper.prop)actor.remove(helper.prop);
    if(helper.line){scene.remove(helper.line,helper.float);helper.line.geometry.dispose();helper.line=null;}
    actor.workProp=null;
    helper.kind=kind;helper.prop=null;
    if(!demo[kind])return;
    const prop=helper.prop=demo[kind].clone();
    prop.visible=true;prop.rotation.set(0,0,0);prop.scale.setScalar(kind==='fish'?1.1:.8);
    if(kind==='fish'){
      helper.line=string.clone();helper.line.geometry=string.geometry.clone();
      helper.float=float.clone();helper.tip=v(0,0,0);
      scene.add(helper.line,helper.float);
    }
    actor.workProp=prop;
    actor.add(prop);
  }
  function workPose(key,t){
    const {prop,kind}=helpers[key];
    if(!prop)return;
    const actor=people[key],goal=plan.help?.[key],pos=plan[key];
    prop.visible=actor.parent===scene&&!plan.walking(key)&&(!goal||Math.hypot(pos[0]-goal[0],pos[1]-goal[1])<1.4);
    const helper=helpers[key],look=plan.look?.[key];
    if(plan.speaking===key)prop.visible=false;
    if(helper.line)helper.float.visible=helper.line.visible=prop.visible;
    if(!prop.visible)return;
    if(look)actor.rotation.y=Math.atan2(look[0]-pos[0],look[1]-pos[1]);
    const cycle=reduced?.5:.5+.5*Math.sin(t*(kind==='rock'||kind==='tree'?2.4:3.1)+(key==='west'?0:2));
    const swing=kind==='tree'||kind==='rock'||kind==='fossil';
    const tilt=swing?.48+1.59*cycle:kind==='fish'?1.07+.13*cycle:kind==='bug'?1.35*cycle:kind==='grow'?.95*cycle:0;
    actor.demonstrate?.(prop,cycle,tilt,swing);
    if(helper.line){
      const tip=prop.localToWorld(helper.tip.set(0,1.14,0)),end=helper.float.position;
      end.set(look[0],m.sea+.08+.04*cycle,look[1]);
      const points=helper.line.geometry.attributes.position;
      points.setXYZ(0,tip.x,tip.y,tip.z);points.setXYZ(1,end.x,end.y,end.z);
      points.needsUpdate=true;
    }
  }
  const light=new T.PointLight(0xff943f,0,6);
  light.position.set(centre[0],1.53,centre[1]);scene.add(light);
  const logs=[];
  for(let i=0;i<5;i++){
    const log=make(add=>add(cyl(.09,.115,1.04,9).rotateZ(.97).translate(.15,.43,0),'#894928','wood'));
    place(log,centre);log.rotation.y=1.257*i;log.visible=false;logs.push(log);
  }
  // Each delivered branch and stone shows at once, even a single one.
  function hearth(lit){
    if(lit){given.wood=5;given.stone=2;}
    if(given.wood||given.stone){if(!fire.parent)place(fire,centre);}
    else scene.remove(fire);
    fire.scale.setScalar(Math.max(.01,[0,1.1,1.63][Math.min(2,given.stone)]));
    logs.forEach((g,i)=>{g.visible=i<given.wood;g.scale.setScalar(1);});
    flame.visible=lit;light.intensity=lit?1.8:0;
  }
  function canStoke(){
    return ['wood','stone'].some(k=>bag[k]>0&&given[k]<(k==='wood'?5:2));
  }
  function add(kind,pos,model,tool){
    const n={kind,pos,model,tool,size:model.scale.x,errand:true};
    sites.push(n);return n;
  }
  function drop(n){
    if(n.prop)scene.remove(n.prop);
    if(n.shadow)scene.remove(n.shadow);
    sites.splice(sites.indexOf(n),1);
  }
  function free(x,z,skip,plots=true){
    return !m.wall(x,z)&&!(plots&&hmOnPlot(plan,x,z,.45))&&blocks.every(([u,w,r])=>Math.hypot(u-x,w-z)>r+.87)&&
      sites.every(s=>s===skip||s.kind==='bug'||s.done||Math.hypot(x-s.pos[0],z-s.pos[1])>1.8)&&
      growing.every(t=>Math.hypot(x-t.x,z-t.z)>1.8)&&pits.every(o=>Math.hypot(x-o.pos[0],z-o.pos[1])>1.02);
  }
  function spot(x,z){
    for(let i=0;i<260;i++){
      const u=x+.46*Math.sqrt(i)*Math.cos(i*2.4),w=z+.46*Math.sqrt(i)*Math.sin(i*2.4);
      if(free(u,w)&&plan.bank(u,w)>1&&plan.edge(u,w)<-5)return [u,w];
    }
    return [x,z];
  }
  // Same search as spot(), but also clear of branches, stones, tent lots and the hearth.
  function tidy(x,z){
    const clear=(u,w)=>free(u,w)&&plan.bank(u,w)>1&&plan.edge(u,w)<-5&&Math.hypot(u-centre[0],w-centre[1])>3&&
      drops.every(d=>Math.hypot(u-d.pos[0],w-d.pos[1])>1.6)&&(plan.sites||[]).every((pos,i)=>!hmPlot(i?'west':'pip',pos).contains(u,w,.5));
    for(let i=0;i<260;i++){
      const u=x+.46*Math.sqrt(i)*Math.cos(i*2.4),w=z+.46*Math.sqrt(i)*Math.sin(i*2.4);
      if(clear(u,w))return [u,w];
    }
    return [x,z];
  }
  // The nearest open ground on the same level, for a find on a new plot.
  // Never across the river, up a ledge or onto the paved square.
  function outside(x,z,skip,kept=[]){
    const side=plan.startBank?.(x,z);
    const near=(u,w)=>free(u,w,skip)&&Math.abs(at(u,w)-at(x,z))<.3&&plan.bank(u,w)>1&&plan.edge(u,w)<-5&&
      plan.startBank?.(u,w)===side&&!(plan.plaza?plan.plaza(u,w)<1.12:plan.bare(u,w))&&
      kept.every(o=>Math.hypot(u-o[0],w-o[1])>1.3);
    const clear=(u,w)=>near(u,w)&&Math.hypot(u-centre[0],w-centre[1])>2.4&&drops.every(d=>Math.hypot(u-d.pos[0],w-d.pos[1])>1.2);
    return hmNearest(x,z,clear)||hmNearest(x,z,near,7000)||spot(x,z);
  }
  // Day 2 onwards. Safe to repeat: slots already out are left alone.
  function litter(){
    if(!scrapOn||wallet.day<2)return;
    scraps.forEach((s,i)=>{
      if(sites.some(n=>n.kind==='scrap'&&n.slot===i))return;
      const was=savedScraps?.[i],pos=was?.pos?was.pos.slice():tidy(...s.at);
      const n=add('scrap',pos,(s.name==='tin'?tin:weeds).clone());
      n.slot=i;n.variant=s.name;n.size=1.25;n.done=!!was?.done;
      if(n.done)return;
      n.prop=place(n.model,pos);n.model.scale.setScalar(1.25);
      plan.mow(...pos,.95);
    });
  }
  const alive=t=>m.trees.includes(t)&&!t.cut;
  // Six apple trees on this island. A tree can make way for a home or fall to
  // the axe, but never the fruit: supper needs three and favours ask for more.
  const orchard=Math.min(8,Math.ceil(near().length/2));
  const fruit=()=>sites.filter(n=>n.tree&&(n.kind==='shake'||n.kind==='apple'));
  // The nearest standing tree with the least fruit, without a ribbon if possible.
  function branch(n,[x,z]){
    const load=t=>fruit().filter(o=>o!==n&&o.tree===t).length+(sites.some(o=>o.kind==='tree'&&!o.done&&o.tree===t)?.5:0);
    const list=near(),rest=list.length?list:m.trees.filter(t=>t.g.userData.campTree&&alive(t)&&(!plan.startBank||plan.startBank(t.x,t.z)));
    return rest.map(t=>[load(t),Math.hypot(t.x-x,t.z-z),t]).sort((a,b)=>a[0]-b[0]||a[1]-b[1])[0]?.[2];
  }
  function bear(tree){
    const n=add('shake',[tree.x,tree.z],tree.g);
    n.tree=tree;n.prop=place(apple.clone(),n.pos);n.prop.scale.setScalar(1.25);
    hang(n);return n;
  }
  // Hanging, fallen and picked fruit alike always has a living tree to return to.
  function tend(){
    for(const n of fruit())if(!alive(n.tree)){
      const tree=branch(n,[n.tree.x,n.tree.z]);
      if(!tree)continue;
      n.tree=tree;
      if(n.kind==='shake')hang(n);
    }
    for(let i=fruit().length;i<orchard;i++){
      const tree=branch(null,[0,9]);
      if(tree)bear(tree);
    }
  }
  // Where shaken fruit comes to rest: in front, beside or behind the trunk,
  // but never in somebody's yard.
  function landing({tree:{x,z},prop,pos}){
    const side=prop.position.x-x,dry=([u,w])=>!hmOnPlot(plan,u,w,.35)&&!m.wall(u,w)&&plan.bank(u,w)>.6&&plan.edge(u,w)<-3;
    return [[x+side,z+1.45],[x+1.5,z+.5],[x-1.5,z+.5],[x,z-1.5]].find(dry)||outside(...pos);
  }
  function hang(n){
    // Fruit always returns to the same branch it fell from.
    const {x,z}=n.tree,taken=fruit().filter(o=>o!==n&&o.tree===n.tree&&o.kind==='shake').map(o=>o.side||0);
    n.side=[0,.6,-.6].find(s=>!taken.includes(s))??0;
    n.kind='shake';n.model=n.tree.g;n.pos=[x,z];n.size=n.model.scale.x;n.done=false;
    n.reach=plan.festival?1.54*n.size:1.28;
    n.prop.visible=true;
    n.prop.position.set(x+n.side,at(x,z)+(plan.festival?1.39*n.size:1.63),z+n.reach);
  }
  function setup(){
    ready=true;
    sites.push(...bugs);
    for(const x of [1,-11,11]){
      // Find the southern bank by walking north from the meadow.
      let z=3;
      while(z> -14&&plan.bank(x,z)>.05)z-=.1;
      const waterZ=z-1.72;
      z+=1.18;
      while(z<4&&!free(x,z,null,false))z+=.1;
      const pos=[x,z],model=place(ring.clone(),pos),n=add('fish',pos,model,'rod');
      n.prop=model;model.position.set(x,m.sea+.086,waterZ);n.water=model.position;
      n.shadow=place(shoal.clone(),pos);n.shadow.position.copy(n.water);n.shadow.position.y+=.027;
      model.scale.setScalar(1.48);
      plan.mow(...pos,1.95);
    }
    // Keep the original three lesson spots. Cast diagonally up the channel
    // from the western bank, using its safe standing point for all three.
    const west=sites.find(n=>n.water&&n.pos[0]===-11);
    for(const dx of angling?[]:[2.4,4.9]){
      const x=west.pos[0]-dx;
      let z=west.water.z;
      for(let i=-16;i<=16;i++){
        const w=west.water.z+i*.125;
        if(plan.bank(x,w)<plan.bank(x,z))z=w;
      }
      const model=place(ring.clone(),west.pos),n=add('fish',west.pos,model,'rod');
      n.prop=model;model.position.set(x,m.sea+.086,z);n.water=model.position;
      n.castDistance=Math.hypot(dx,z-west.pos[1]);
      model.visible=canReach(n);
      n.shadow=place(shoal.clone(),n.pos);n.shadow.position.copy(n.water);
      n.shadow.scale.multiplyScalar(dx>3?1.5:1.23);
      model.scale.setScalar(dx>3?1.92:1.68);
    }
    for(const x of [-13,-6,4,12]){
      let z=29;
      while(z>18&&(plan.edge(x,z)>-2.48||!free(x,z)))z-=.1;
      const pos=[x,z],model=place(shell.clone(),pos);
      add('shell',pos,model).prop=model;
    }
    for(const tree of near().filter((t,i)=>i%2===0).slice(0,orchard))bear(tree);
    tend();
    hearth(false);
    if(wallet.lesson===1&&given.wood>=5&&given.stone>=2)hearth(true);
  }
  function near(){
    return m.trees.filter(t=>t.g.userData.campTree&&t.z>0&&Math.abs(t.x)<24&&alive(t))
      .sort((a,b)=>Math.hypot(a.x,a.z-9)-Math.hypot(b.x,b.z-9));
  }
  function one(kind,wanted,make){
    const n=sites.find(s=>s.kind===kind);
    if(n&&!n.done&&!wanted)drop(n);
    if(!n&&wanted)make();
  }
  function ground(kind,points,model,tool,size=1){
    const pos=spot(...points[(wallet.day+round)%points.length]);
    const n=add(kind,pos,place(model,pos),tool);
    n.prop=n.model;n.model.scale.setScalar(size);n.size=size;
    plan.mow(...pos,1.15);
  }
  // Bring the world in step with the story. Safe to repeat after a load.
  function start(job){
    if(!ready)setup();
    const asked=kind=>job.kind===kind||tale.state.offers.some(o=>o&&!o.done&&o.kind===kind&&o.progress<o.count);
    one('fire',job.kind==='fire',()=>{const n=add('fire',centre,fire);n.prop=place(ring.clone(),centre);n.prop.scale.setScalar(2.1);});
    one('dinner',job.kind==='dinner',()=>add('dinner',centre,fire));
    one('fossil',owned.has('shovel')||job.reward==='shovel',()=>ground('fossil',[[-7,10],[9,9],[-12,13],[6,15]],earth.clone(),'shovel'));
    one('rock',asked('rock')||job.reward==='pick',()=>ground('rock',wallet.lesson<4?[[5.6,4.4]]:[[-9,12],[12,14],[-6,15]],stones(),'pick',3.2));
    for(const pos of holes)if(!sites.some(n=>n.kind==='seed'&&n.pos===pos)){
      const n=add('seed',pos,place(earth.clone(),pos),'seed');n.prop=n.model;
    }
    one('tree',job.kind==='tree'||job.reward==='axe'||!holes.length&&asked('seed')&&!sites.some(n=>n.kind==='tree'&&n.done),()=>{
      const tree=near().find(t=>!sites.some(n=>n.tree===t))||near().at(-1);
      if(!tree)return;
      const n=add('tree',[tree.x,tree.z],tree.g,'axe');
      n.tree=tree;n.prop=place(band.clone(),n.pos);
      plan.mow(...n.pos,1.57);
    });
    litter();
    if(job.kind==='fire')state.clock=.5*DAY;
    dinner=job.kind==='dinner'||!!job.feast;
    const seat=s=>[centre[0]+1.56*s,centre[1]-.48];
    const beside=(n,dx=2.1,dz=.9)=>n&&spot(n.pos[0]+dx,n.pos[1]+dz,n);
    const help=plan.help={},look=plan.look={};
    const find=k=>sites.find(n=>n.kind===k);
    const lesson=wallet.lesson;
    if(dinner){help.west=seat(-1);help.east=seat(1);look.west=look.east=centre;}
    if(lesson===2&&job.actor==='east')help.east=[3.1,9.5];
    if(lesson===2&&(job.actor==='west'||['fossil','sow','grow'].includes(job.kind))){
      const n=find('fossil');
      if(n){help.west=n.friend??=beside(n);look.west=n.pos;}
    }
    if(lesson===3&&(job.actor==='west'||['tree','seed'].includes(job.kind))){
      const n=find('tree')||find('seed');
      if(n){help.west=n.friend??=beside(n);look.west=n.pos;}
    }
    if(lesson===3&&(job.actor==='east'||job.kind==='rock')){
      const n=find('rock');
      if(n){help.east=n.friend??=beside(n);look.east=n.pos;}
    }
    // A real site anchors each demonstration. Keep a second working spot
    // beside Pip's, and leave the objective untouched until Pip performs it.
    const task=job.kind;
    for(const key of ['west','east']){
      const rut=key==='west';
      let kind=task;
      if(lesson===4)kind=tale.offerFor(key)?.kind;
      if(dinner)kind=job.feast&&!islandOldVoices?null:'dinner';
      if(kind==='wood'||kind==='stone'){
        // Keep the guided find free. A friend gathers beside another patch.
        const patch=drops.filter(d=>d.kind===kind&&!d.taken).at(-1);
        if(patch){help[key]=beside(patch,rut?-1.9:1.9);look[key]=patch.pos;}
      }
      if(kind==='fire'){help[key]=seat(rut?-1:1);look[key]=centre;kind=rut?'wood':'stone';}
      if(kind==='apple'||kind==='shell'||kind==='bug'){
        const source=sites.filter(n=>!n.done&&n.kind===(kind==='apple'?'shake':kind));
        const site=source[rut?0:1]||source[0];
        if(site){help[key]=beside(site,rut?-1.9:1.9,.94);look[key]=site.pos.slice();}
      }
      if(kind==='fish'){
        const bank=sites.filter(n=>n.water)[rut?1:0];
        help[key]=spot(bank.pos[0]+(rut?-1.95:1.95),bank.pos[1]+.35);
        look[key]=[bank.water.x+(rut?-.85:.85),bank.water.z];
      }
      if(['fossil','sow','grow','tree','seed','rock'].includes(kind)){
        const target=kind==='grow'||kind==='sow'?pits.at(-1):find(kind==='seed'&&!holes.length?'tree':kind);
        if(target){
          help[key]=beside(target,rut?-2:2,1.12);look[key]=target.pos;
        }
      }
      showWork(key,kind);
    }
  }
  // Open places for the current kind, nearest handled by the caller.
  function find(kind){
    if(kind==='fish')return sites.filter(n=>n.water&&!n.done&&canReach(n))
      .sort((a,b)=>(b.castDistance||0)-(a.castDistance||0));
    if(kind==='apple')return sites.filter(n=>!n.done&&['apple','shake'].includes(n.kind)&&n.prop.visible);
    if(kind==='seed'&&!holes.length)return sites.filter(n=>!n.done&&n.kind==='tree');
    if(kind==='sow'||kind==='grow'){
      const wet=kind==='grow'?pits.filter(o=>o.planted&&!o.wet):[];
      if(wet.length)return wet.map(pit=>({kind:'grow',pos:pit.pos,tool:'can',pit,errand:true,model:pit.model}));
      return pits.filter(o=>!o.planted).map(pit=>({kind:'sow',pos:pit.pos,tool:'seed',pit,errand:true,model:pit.model}));
    }
    return sites.filter(n=>!n.done&&n.kind===kind&&canReach(n));
  }
  function stoke(){
    const wood=Math.min(bag.wood,5-given.wood),stone=Math.min(bag.stone,2-given.stone);
    return {wood,stone,count:wood+stone};
  }
  function begin(n){
    if(!canReach(n))return null;
    const durations={fire:1.1+.42*stoke().count,dinner:5.6,shake:1.55,tree:2.35,fossil:1.8,seed:1.75,rock:1.95,fish:rodSpec().seconds,dig:morningPrevious?1.35:1.55,fill:1.2,sow:1,grow:1.42,bug:morningPrevious?.78:1.19};
    const b={id:'errand',time:0,n,put:n.kind==='fire'&&stoke(),was:{...given},duration:durations[n.kind]||(!morningPrevious&&['apple','shell','scrap'].includes(n.kind)?.55/.75:.55),contact:.55,distance:1,gesture:'cloth',impact:.38,period:.7,beats:4};
    if(crumbs&&(n.kind==='dig'||n.kind==='fill'||n.kind==='fossil')){
      scene.remove(crumbs);crumbs=dirtBurst((n.hardness||1)-1);
      crumbs.visible=false;scene.add(crumbs);
    }
    if(n.kind==='grow'){
      b.beds=wateringBeds(n.pit);
      while(showers.length<b.beds.length){
        const copy=splash.clone();copy.visible=false;scene.add(copy);showers.push(copy);
      }
    }
    if(n.kind==='shake'){b.from=[n.prop.position.x,n.prop.position.z];b.land=landing(n);}
    if(n.kind==='fish'){
      pip.rotation.y=Math.atan2(n.water.x-pip.position.x,n.water.z-pip.position.z);
      if(angling){
        b.fed=!!wallet.fed?.includes(n.pos[0]);
        const f=b.species=riverCatch(wallet,n.pos[0]);
        if(!catches[f.id]){
          const g=catches[f.id]=riverModel(craft,f);
          g.scale.setScalar(1.3+f.length*.006);g.visible=false;scene.add(g);
        }
        fish=catches[f.id];
        b.fishing=riverCast(f,wallet.goldRod,b.fed);
        b.tip=v(0,0,0);b.yaw=pip.rotation.y;b.palm=v(0,0,0);b.fishing.species=f;
      }
      if(b.fed)b.duration*=.78;
      b.from=n.shadow.position.clone();n.casting=true;
      b.watch=float.position;
    }
    if(n.kind==='bug'&&!morningPrevious&&!reduced&&arm?.chain){
      n.netting=true;b.watch=n.model.position;
      b.pouch=gear.net.getObjectByName('Butterfly pouch');
      b.from=n.model.position.clone();
      b.rim=v(0,0,0);
    }
    if(n.kind==='dig'||n.kind==='fill'||n.kind==='fossil')
      b.watch=v(n.pos[0],at(...n.pos),n.pos[1]);
    if(n.kind==='fossil'){b.find=place(fossil.clone(),n.pos);b.find.visible=false;}
    if(n.kind==='dinner'){
      b.meal=place(apple.clone(),[pip.position.x,pip.position.z]);
      b.meal.position.y+=.96;b.meal.position.z+=.31;
      pip.rotation.y=0;
    }
    return b;
  }
  // Local comparison for the original First Morning action timing.
  function previousPose(b,u,k){
    const n=b.n;
    if(k==='bug'){
      arm.bend(-.7,-1.23,-1.11);
      strideGrip(arm,gear.net,-.7,-1.23,-1.11,.65+u,-1.25+2.5*smooth(.16,.76,u),0,.36);
    }else if(k==='tree'||k==='rock'){
      b.gather=n.tool;
      strideGather(PIP2.refs,b,Math.min(1,u*2.45-(u>=.4082?1:0)),arm,gear[n.tool]);
    }else if(k==='fish'||k==='grow'){
      const tool=gear[n.tool],pour=k!=='fish'?smooth(.06,.32,u)*(1-smooth(.68,.94,u)):0;
      arm.bend(-.7,-1.23,-1.11);
      strideGrip(arm,tool,-.7,-1.23,-1.11,k==='fish'?(.26+.79*smooth(0,.19,u)-.8*smooth(.73,.92,u)+.13*Math.sin(Math.PI*smooth(.63,.77,u))):.8*pour,0,0,k==='fish'?.36:0);
    }else{
      b.gesture=['fossil','dig','fill'].includes(k)?'dig':['seed','sow'].includes(k)?'seed':k==='dinner'?'welcome':'cloth';
      b.hit=b.time>b.impact;
      strideWork(PIP2.refs,b,u,null,arm,b.gesture==='dig'?gear.shovel:null);
    }
  }
  function pose(b,u){
    const n=b.n,k=n.kind,model=n.model;
    if(n.sample)n.sample.scale.setScalar(1-smooth(.44,.67,u));
    if(crumbs&&(k==='dig'||k==='fossil'||k==='fill')){
      const f=clamp((u-(n.sample?.412:.48))/.39,0,1);
      crumbs.visible=f>0&&f<1;
      if(crumbs.visible){
        const [x,z]=n.pos;
        crumbs.position.set(x,at(x,z)+(n.sample?1.5+.48*n.hardness:1.88)*f*(1-f),z);
        crumbs.scale.setScalar((.54+f)*(1-smooth(.71,1,f)));
      }
    }
    const strike=k==='tree'||k==='rock';
    const contact=k==='rock'?.745:.59,stroke=k==='tree'&&u>=.41?1:0,phase=k==='rock'?u:u/.41-stroke;
    if(reduced&&b.fishing&&arm){
      // Carry hides every tool during an errand. Keep a static grip so the
      // line has a visible anchor without replaying the cast or swing.
      strideGrip(arm,gear.rod,0,0,0,.78,-.60,0);
    }else if(!reduced&&PIP2.refs?.active&&arm){
      if(morningPrevious){
        previousPose(b,u,k);
      }else if(strike){
        morningAct(PIP2.refs,arm,gear[n.tool],morningKeys[k],Math.min(1,phase));
      }else if(k==='dig'||k==='fossil'||k==='fill'){
        // A harder patch produces a short second bite, keeping both hands
        // on the shaft by playing back through the contact poses.
        const bounce=n.sample?.044*(n.hardness-1)*Math.sin(Math.PI*smooth(.42,.55,u)):0;
        morningAct(PIP2.refs,arm,gear.shovel,morningKeys.dig,u-bounce);
      }else if(k==='sow'||k==='seed'){
        morningAct(PIP2.refs,arm,null,morningKeys.seed,u);
      }else if(k==='dinner'&&arm.chain){
        morningEat(PIP2.refs,arm,b.meal,u);
      }else if(morningKeys[k]){
        morningAct(PIP2.refs,arm,gear[n.tool],b.fishing&&u>.785?riverLanding:morningKeys[k],u);
      }else if(k==='apple'||k==='shell'||k==='scrap'){
        b.gather='hand';b.contact=.6;
        strideGather(PIP2.refs,b,morningPickupPhase(u),arm,null);
      }else{
        b.gesture='cloth';
        b.hit=b.time>b.impact;
        strideWork(PIP2.refs,b,u,null,arm,null);
      }
    }
    if(n.flight&&u<.52&&b.from){
      const f=u*n.flight*13;
      model.children.forEach((wing,i)=>wing.rotation.z=(i?1:-1)*(.64+.55*Math.sin(f*3)));
      model.position.copy(b.from);
      model.position.x+=.38*Math.sin(f);
      model.position.z+=.39*Math.cos(f);
      model.position.y+=.21*Math.sin(f*1.6);
    }
    if(k==='bug'&&b.rim){
      // The butterfly dives just ahead of the hoop, then rides inside it
      // while Pip peeks. Stop the ambient flight from overwriting contact.
      const bag=b.pouch;
      // Roll the shaft in the mittens after the sweep. The opening faces
      // up for the peek, leaving the catch below it under its own weight.
      const roll=bag?1-smooth(0,.25,u)+smooth(.66,.823,u):0;
      if(bag)gear.net.rotateY(Math.PI*roll);
      gear.net.updateWorldMatrix(true,false);
      if(bag){
        // Shear the cloth only. Z=0 stays sewn to the hoop throughout
        // the sweep. The tail trails the swing, then settles as Pip peeks.
        const lift=smooth(.08,.39,u)*(1-smooth(.86,1,u));
        const trail=smooth(.47,.63,u)*(1-smooth(.68,.9,u));
        bag.matrix.elements[9]=.82-.65*lift-.47*trail+.26*roll*lift;
        bag.matrix.elements[10]=.72+.24*lift-.25*trail-.19*roll*lift;
        bag.matrixWorldNeedsUpdate=true;
        gear.net.localToWorld(b.rim.set(0,0,.06-.49*smooth(.39,.58,u)).applyMatrix4(bag.matrix));
      }else gear.net.localToWorld(b.rim.set(0,.97,.045));
      if(!n.flight)model.position.copy(b.from);
      model.position.lerp(b.rim,smooth(.26,bag?.48:.56,u));
      model.position.y+=.13*Math.sin(Math.PI*smooth(.1,.5,u));
      if(u===1)n.netting=false;
    }
    if(b.fishing){
      gear.rod.updateWorldMatrix(true,false);
      gear.rod.localToWorld(b.tip.set(0,1.14,0));
      riverLift(b,u,fish,float,string,b.tip,string.geometry.attributes.position);
      if(u>=.858)riverPresent(b,u,fish,gear.rod,string);
    }else if(k==='fish'){
      const cast=smooth(.08,.26,u),lift=smooth(.73,1,u);
      gear.rod.updateWorldMatrix(true,false);
      const tip=gear.rod.localToWorld(v(0,rodSpec().tip,0)),line=string.geometry.attributes.position;
      float.visible=string.visible=u>.055;
      float.position.copy(tip).lerp(n.water,cast);
      float.position.y+=.09+Math.sin(cast*Math.PI)*.52+.032*Math.sin(32*u);
      n.shadow.position.copy(b.from).lerp(n.water,smooth(.25,.73,u));n.shadow.position.y+=.025;
      n.shadow.rotation.y=Math.atan2(b.from.z-n.water.z,n.water.x-b.from.x);
      n.shadow.visible=u<.73;
      if(u>=.73){
        if(!b.caught){b.caught=true;brookSound('water');}
        float.position.lerp(pip.position,lift);
        float.position.y+=1.17*lift+1.6*Math.sin(Math.PI*lift);
        fish.visible=true;fish.position.copy(float.position);fish.position.y-=plan.ridge?.32:.17;
        fish.rotation.z=.35*Math.sin(16*lift);
      }
      line.setXYZ(0,tip.x,tip.y,tip.z);line.setXYZ(1,float.position.x,float.position.y,float.position.z);line.needsUpdate=true;
    }
    if(spray&&(k==='fish'||k==='bug')){
      const fishing=k==='fish',f=b.fishing?clamp((u-.754)/.079,0,1):clamp((u-(fishing?.73:.51))/.26,0,1);
      spray.visible=f>0&&f<1;
      if(spray.visible){
        spray.position.copy(fishing?n.water:model.position);
        spray.position.y+=f*(1-f)*(fishing?1.86:.55);
        spray.scale.setScalar((fishing?1.48:1)*(.69+f)*(1-smooth(.6,1,f)));
      }
    }
    if(k==='fire'){
      const step=b.put.count*Math.min(1,u*1.18),full=b.was.wood+b.put.wood>=5&&b.was.stone+b.put.stone>=2;
      const rocks=Math.min(b.put.stone,Math.floor(step+.01)),sticks=Math.max(0,Math.floor(step+.01)-b.put.stone);
      if(rocks+sticks>(b.placed||0)){b.placed=rocks+sticks;brookSound('lift');}
      given.stone=b.was.stone+rocks;given.wood=b.was.wood+Math.min(b.put.wood,sticks);
      hearth(false);
      flame.visible=full&&u>.87;light.intensity=full?1.8*smooth(.87,1,u):0;
    }
    if(k==='grow'){
      waterArc(b,u);
      for(let i=0;i<b.beds.length;i++){
        const drops=showers[i];
        drops.position.copy(b.beds[i].model.position);
        drops.position.y+=.21+.18*(1-(b.time*4+i*.31)%1);
        drops.visible=u>.22+i*.021&&u<.79;
      }
    }
    if(strike){
      if(!morningPrevious&&phase>=contact&&b.struck!==stroke){
        b.struck=stroke;brookSound(k==='rock'?'pick':'chop');
      }
      if(!reduced){
        const beat=phase-contact;
        model.rotation.z=morningPrevious?.068*Math.sin(29*u)*(1-smooth(.65,.85,u)):beat<0?0:.14*Math.sin(beat*18)*(1-smooth(0,.39,beat));
      }
      if(k==='tree')model.rotation.z+=1.4*smooth(.67,1,u);
      if(u>.82)model.scale.setScalar(n.size*(1-smooth(.82,1,u)));
    }
    if(k==='fossil'){
      b.find.visible=u>.44;b.find.position.y=at(...n.pos)+.22+1.25*Math.sin(Math.PI*smooth(.44,1,u));
    }
    if(k==='shake'){
      if(plan.clearings){n.falling=true;n.prop.scale.setScalar(1.25);}
      if(!reduced)model.rotation.z=.11*Math.sin(22*u)*(1-smooth(.54,.91,u));
      const t=smooth(.41,.89,u);
      const start=plan.festival?1.39*n.size:1.49;
      n.prop.position.x=b.from[0]+(b.land[0]-b.from[0])*t;
      n.prop.position.z=b.from[1]+(b.land[1]-b.from[1])*t;
      const low=at(n.prop.position.x,n.prop.position.z)+.03,high=at(...n.pos)+start;
      n.prop.position.y=high+(low-high)*t+.21*Math.sin(Math.PI*smooth(.89,1,u));
    }
    if(k==='dinner'){
      state.clock=(.57+.23*smooth(0,.87,u))*DAY;
      if(morningPrevious||reduced||!arm?.chain||!PIP2.refs?.active){
        b.meal.scale.setScalar(1-smooth(.29,.73,u));
        if(morningPrevious)b.meal.position.y=pip.position.y+.93+.19*Math.sin(u*19);
      }
    }
    const collected=!morningPrevious&&(k==='apple'||k==='shell'||k==='scrap')&&u>=.45;
    if(!collected&&(u<1||(k==='fish'&&!b.caught)))return false;
    if(k==='fire'){
      given.wood=b.was.wood+b.put.wood;given.stone=b.was.stone+b.put.stone;
      bag.wood-=b.put.wood;bag.stone-=b.put.stone;
      const full=given.wood>=5&&given.stone>=2;
      hearth(full);brookSound(full?'morning':'basket');
      if(full)finish(n);
      return true;
    }
    if(k==='fish'){
      if(b.species)riverRecord(wallet,b.species,Math.random(),b.fed);
      fish.visible=float.visible=string.visible=false;
      // The fish hides for a moment, then the same shadow comes back.
      model.visible=n.shadow.visible=n.casting=false;n.rest=b.fishing?4:14;
      if(b.fed){
        wallet.fed=wallet.fed.filter(x=>x!==n.pos[0]);
        if(!wallet.fed.length)delete wallet.fed;
        n.rest=2;
      }
    }
    if(k==='dinner'){scene.remove(b.meal);bag.apple=Math.max(0,(bag.apple||0)-islandSupperCount);}
    if(k==='shake'){
      n.pos=[n.prop.position.x,n.prop.position.z];n.model=n.prop;n.kind='apple';n.falling=false;
      plan.mow(...n.pos,.87);brookSound('lift');return true;
    }
    if(k==='tree'){
      fell(n.tree,n.pos);tend();model.rotation.z=0;model.scale.setScalar(n.size);
    }
    if(k==='fossil')scene.remove(b.find);
    if(k==='dig'||k==='fossil')dig(n.pos);
    if(n.sample){n.sample.visible=false;gardenBeds.add(pits.at(-1));}
    if(k==='fill'){
      scene.remove(n.model);if(n.pit.planted)scene.remove(n.pit.planted);
      for(const restore of n.pit.restore)restore?.();
      pits.splice(pits.indexOf(n.pit),1);
    }
    if(k==='sow')n.pit.planted=place(sprout.clone(),n.pos);
    if(k==='grow'){
      // A single pour is one story action even when several beds bloom.
      for(const pit of b.beds){
        pit.wet=true;scene.remove(pit.planted);pit.planted=place(flower.clone(),pit.pos);
      }
    }
    if(k==='seed')plant(growing.find(t=>t.x===n.pos[0]&&t.z===n.pos[1]));
    if(['fish','fossil','bug','shell'].includes(k)){
      wallet.found??={};wallet.found[k]=(wallet.found[k]||0)+1;
    }
    if(['apple','fish','fossil','bug','shell','scrap'].includes(k))bag[k]=(bag[k]||0)+1;
    finish(n);
    brookSound('basket');return true;
  }
  function finish(n){
    // Renewable things wait hidden for the next dawn. The rest leave.
    n.done=true;
    if(n.kind==='bug')n.model.visible=false;
    else if(n.kind==='shell'||n.kind==='apple')n.prop.visible=false;
    else if(n.kind==='seed')drop(n);
    else if(n.prop&&n.kind!=='fish')scene.remove(n.prop);
    if(n.kind==='fire'||n.kind==='dinner')drop(n);
    if(n.kind!=='scrap')tale.event(n.kind);
    if(['tree','seed'].includes(n.kind))start(tale.stage());
  }
  function fell(tree,pos){
    tree.g.parent?.remove(tree.g);tree.g.visible=false;tree.cut=true;
    const i=blocks.indexOf(tree.block);if(i>=0)blocks.splice(i,1);
    holes.push(pos);growing.push(tree);tree.hole=pos;
  }
  function plant(tree){
    const i=holes.findIndex(([x,z])=>x===tree.x&&z===tree.z);
    if(i>=0)holes.splice(i,1);
    tree.shoot=place(sprout.clone(),[tree.x,tree.z]);
  }
  function morning(){
    round++;
    for(const n of sites.slice()){
      if(n.kind==='bug'){n.done=false;n.model.visible=true;}
      else if(n.kind==='fish')n.rest=0;
      else if(n.kind==='shell'){n.done=false;n.prop.visible=true;}
      else if(n.kind==='scrap')drop(n);
      else if(n.tree&&n.kind==='apple'&&n.done)hang(n);
      else if(n.done)drop(n);
    }
    // A planted shoot is a full tree by morning. An empty hole in the story
    // stays, because the lesson it belongs to also carries over.
    const stage=tale.stage(),keep=wallet.lesson<4&&stage.kind==='seed';
    for(const t of growing.slice()){
      if(keep&&!t.shoot)continue;
      if(t.shoot){scene.remove(t.shoot);t.planted=true;}
      t.shoot=null;scene.add(t.g);t.g.visible=true;t.cut=false;blocks.push(t.block);
      growing.splice(growing.indexOf(t),1);
      const i=holes.findIndex(([x,z])=>x===t.x&&z===t.z);
      if(i>=0){
        const n=sites.find(n=>n.kind==='seed'&&n.pos===holes[i]);
        if(n)drop(n);
        holes.splice(i,1);
      }
    }
    litter();
    state.clock=.26*DAY;light.intensity=0;flame.visible=false;
  }
  // Everything the player changed outdoors. Call start(stage) first, then
  // restoreState. Positions identify trees because their order can change.
  function exportState(){
    const list=k=>sites.filter(n=>n.kind===k);
    return {round,shells:list('shell').map(n=>!!n.done),bugs:bugs.map(n=>!!n.done),
      apples:sites.filter(n=>n.tree&&n.kind!=='tree').map(n=>({tree:[n.tree.x,n.tree.z],pos:n.pos.slice(),down:n.kind==='apple',done:!!n.done})),
      fossils:list('fossil').map(n=>({pos:n.pos.slice(),done:!!n.done})),
      rocks:list('rock').map(n=>({pos:n.pos.slice(),done:!!n.done})),
      marked:list('tree').filter(n=>!n.done).map(n=>n.pos.slice()),
      scraps:scraps.map((s,i)=>{const n=sites.find(o=>o.kind==='scrap'&&o.slot===i);return n&&{pos:n.pos.slice(),done:!!n.done};}),
      pits:pits.map(o=>({pos:o.pos.slice(),planted:!!o.planted,wet:!!o.wet})),
      planted:m.trees.filter(t=>t.planted).map(t=>[t.x,t.z]),
      trees:growing.map(t=>({pos:[t.x,t.z],shoot:!!t.shoot}))};
  }
  function restoreState(data){
    if(!data)return;
    if(!ready)setup();
    const treeAt=pos=>hmTreeAt(plan,m,pos);
    round=data.round||0;
    sites.filter(n=>n.kind==='shell').forEach((n,i)=>{n.done=!!data.shells?.[i];n.prop.visible=!n.done;});
    bugs.forEach((n,i)=>{n.done=!!data.bugs?.[i];n.model.visible=!n.done;});
    for(const n of sites.slice())if(['fossil','rock','tree','seed','scrap'].includes(n.kind)||n.tree)drop(n);
    savedScraps=data.scraps||null;
    for(const {pos,shoot} of data.trees||[]){
      const tree=treeAt(pos);
      if(!tree||tree.cut)continue;
      fell(tree,[tree.x,tree.z]);
      if(shoot)plant(tree);
    }
    for(const pos of data.planted||[]){const tree=treeAt(pos);if(tree)tree.planted=true;}
    // Fruit from a tree that made way for a home finds another branch, after
    // everything that still has its own.
    const crop=(data.apples||[]).map(o=>({...o,home:treeAt(o.tree)}));
    crop.sort((a,b)=>!!(b.home&&alive(b.home))-!!(a.home&&alive(a.home)));
    for(const {tree,home,pos,down,done} of crop){
      const t=home&&alive(home)?home:branch(null,tree);
      if(!t)continue;
      const n=bear(t);
      if(!down)continue;
      n.kind='apple';n.model=n.prop;n.pos=pos.slice();n.done=done;n.prop.visible=!done;
      n.prop.position.set(pos[0],at(...pos)+.03,pos[1]);
    }
    const lay=(kind,list,model,tool,size)=>{
      for(const {pos,done} of list||[]){
        const n=add(kind,pos.slice(),model(),tool);
        n.done=done;n.prop=n.model;n.size=size;
        if(!done){place(n.model,pos);n.model.scale.setScalar(size);}
      }
    };
    lay('fossil',data.fossils,()=>earth.clone(),'shovel',1);
    lay('rock',data.rocks,()=>stones(),'pick',3.2);
    for(const pos of data.marked||[]){
      const tree=treeAt(pos);
      if(!tree||tree.cut)continue;
      const n=add('tree',[tree.x,tree.z],tree.g,'axe');
      n.tree=tree;n.prop=place(band.clone(),n.pos);
    }
    // Beds last, so one that has to move keeps clear of every saved find.
    const beds=data.pits||[],stay=beds.filter(o=>!hmOnPlot(plan,...o.pos,.45));
    const kept=(savedScraps||[]).filter(o=>o&&!o.done).map(o=>o.pos);
    for(const {pos:was,planted,wet} of [...stay,...beds.filter(o=>!stay.includes(o))]){
      const pos=hmOnPlot(plan,...was,.45)?outside(...was,null,kept):was;
      dig(pos);
      const pit=pits.at(-1);
      pit.wet=!!wet;
      if(planted)pit.planted=place((wet?flower:sprout).clone(),pos);
    }
    start(tale.stage());
    tend();
    savedScraps=null;
  }
  // A new tent can land on fallen fruit or take an apple tree away.
  function settle(){
    // A felled tree must not grow back through the floor.
    for(const t of growing.slice())if(!m.trees.includes(t)){
      growing.splice(growing.indexOf(t),1);
      if(t.shoot)scene.remove(t.shoot);
      const i=holes.findIndex(([x,z])=>x===t.x&&z===t.z);
      if(i<0)continue;
      const n=sites.find(n=>n.kind==='seed'&&n.pos===holes[i]);
      if(n)drop(n);
      holes.splice(i,1);
    }
    // Stumps, shoots, fruit and markings follow a tree that moved.
    for(const t of growing)if(t.hole&&(t.hole[0]!==t.x||t.hole[1]!==t.z)){
      t.hole[0]=t.x;t.hole[1]=t.z;
      t.shoot?.position.set(t.x,at(t.x,t.z),t.z);
      sites.find(n=>n.kind==='seed'&&n.pos===t.hole)?.model.position.set(t.x,at(t.x,t.z),t.z);
    }
    tend();
    for(const n of sites)if(n.tree&&n.kind!=='apple'&&(n.pos[0]!==n.tree.x||n.pos[1]!==n.tree.z)){
      if(n.kind==='shake')hang(n);
      else{n.pos=[n.tree.x,n.tree.z];n.prop?.position.set(n.tree.x,at(...n.pos),n.tree.z);}
    }
    for(const n of sites.slice()){
      if(n.kind==='tree'&&!n.done&&!m.trees.includes(n.tree)){drop(n);continue;}
      if(n.done||!['scrap','apple','fossil','rock'].includes(n.kind)||!hmOnPlot(plan,...n.pos,.35))continue;
      n.pos=outside(...n.pos,n);
      n.prop.position.set(n.pos[0],at(...n.pos)+(n.kind==='apple'?.03:0),n.pos[1]);
      plan.mow(...n.pos,.8);
    }
  }
  function tick(dt,t){
    if(!ready)start(tale.stage());
    workPose('west',t);workPose('east',t);
    if(fire.parent&&flame.visible)light.intensity=1.9+.16*Math.sin(7*t);
    for(const n of sites)if(n.shadow&&!n.casting){
      n.shadow.position.x=n.water.x+(n.castDistance?.43:.69)*Math.sin(t*1.56+n.pos[0]);
      n.shadow.position.z=n.water.z+.28*Math.cos(t*1.56+n.pos[0]);
      n.shadow.rotation.y=Math.atan2(.28*Math.sin(t*1.56+n.pos[0]),.69*Math.cos(t*1.56+n.pos[0]));
    }
    for(const n of bugs)if(!n.done){
      // Keep fluttering wings out of the close-up without pausing their flight.
      n.model.visible=!plan.speaking;
      if(n.netting)continue;
      const [x,z]=n.base;
      const speed=t*(n.flight||1);
      n.pos[0]=x+1.27*Math.cos(speed*.75+x);n.pos[1]=z+.97*Math.sin(speed*1.12+x);
      n.model.position.set(n.pos[0],at(...n.pos)+1.2+.22*Math.sin(t*3+x),n.pos[1]);
      n.model.children.forEach((g,i)=>g.rotation.z=(i?1:-1)*(.64+.62*Math.sin(19*t+x)));
    }
    for(const n of sites){
      if(n.water&&n.done&&(n.rest-=dt)<=0){
        n.done=false;n.model.visible=canReach(n);n.shadow.visible=true;
      }
      // Fruit hides with its tree while a tent preview covers the trunk.
      if(n.kind==='shake'){
        n.prop.visible=!n.done&&n.tree.g.visible&&!n.tree.cut;
        // Keep the action available even when the camera hides the fruit.
        if(plan.clearings&&!n.falling)n.prop.scale.setScalar(1.25*smooth(.06,.68,n.tree.alpha));
      }
    }
  }
  return {useRod,useGarden,canReach,wateringBeds,practicePlot,wares:{apple,shell,scrap:weeds},openOffice:()=>morningOffice(plan,scene,m,blocks,people,place,craft),start,begin,bugs,pits,holes,gardenAction,pose,tick,morning,sites,find,free,spot,outside,settle,hearth,canStoke,centre,
    exportState,restoreState,get dinner(){return dinner;}};
}

// The mayor finishes the workshop overnight on the stall’s existing footprint.
// Rebuilding a save and the first dawn must use exactly the same collision map.
function morningOffice(plan,scene,m,blocks,people,place,craft){
  if(plan.office)return;
  const [x,z]=plan.host;
  const centre=[plan.booth.position.x,plan.booth.position.z];
  scene.remove(plan.booth);
  const hall=plan.hall=place(campHall(craft),centre);m.buildings.add(hall);
  people.host.visible=false;
  const i=blocks.findIndex(b=>b[0]===x&&b[1]===z&&b[2]===.45);
  if(i>=0)blocks.splice(i,1);
  plan.office=true;
  if(plan.festival)fairStage(plan,craft,hall);
  plan.host=[centre[0],centre[1]+2.06];
  plan.post=[centre[0]-(plan.festival?1.38:1.85),centre[1]+1.89];
  place(campPost(craft),plan.post);
}

// The rehearsal room uses exactly the same grips and geometry as the island.
function morningToolKit(make,v,detail=false,fair=false){
  function fieldTool(key){
    if(!fair)return TOOL[key];
    const g=TOOL[key].clone();
    g.add(make((add,oval)=>{
      grip(add,-.456);
      add(cyl(.046,.052,.095,9).translate(0,-.806,0),'#176766','metal');
      if(key==='shovel'){
        oval(0,-.943,0,.052,.129,.125,'#438e99','metal');
        oval(0,-1.02,0,.043,.063,.098,'#f5e1ab','brass');
      }
    }));
    return g;
  }
  function grip(add,y){
    if(!detail)return;
    if(fair)for(let i=-1;i<=1;i++)add(cyl(.056,.057,.024,9).rotateZ(.18).translate(0,y+i*.069,0),'#ea6536','cloth');
    add(cyl(.052,.055,.26,9).translate(0,y,0),'#206866','leather');
    for(const dy of [-.13,.13])add(cyl(.058,.058,.032,10).translate(0,y+dy,0),'#ffbd50','brass');
  }
  return {
    net:!morningOldGarden?morningGardenTool(make,v,'net',0):make((add,oval,limb)=>{
      grip(add,-.34);
      if(fair)for(let i=0;i<8;i++)add(box(.085,.084,.085).translate(0,.319,0).rotateZ(i*.785).translate(0,.97,0),i%2?'#ffcd53':'#318386','cloth');
      limb(v(0,-.5,0),v(0,.67,0),.034,.025,'#9b5832','wood');
      add(new T.TorusGeometry(.32,.035,8,24).translate(0,.97,0),'#ec6444','cloth');
      for(let j=-2;j<=2;j++){
        const a=j*.104,h=Math.sqrt(.32*.32-a*a);
        limb(v(a,.97-h,0),v(a,.97+h,0),.009,.009,'#fff4cd','cloth');
        limb(v(-h,.97+a,0),v(h,.97+a,0),.009,.009,'#fff4cd','cloth');
      }
    }),
    axe:morningOldAxes?fieldTool('axe'):morningAxe(make,v,'iron'),pick:fieldTool('pick'),shovel:morningOldGarden?fieldTool('shovel'):morningGardenTool(make,v,'shovel',0),
    can:!morningOldGarden?morningGardenTool(make,v,'can',0):make((add,oval,limb)=>{
      if(detail){
        add(cyl(.156,.156,.036,16).translate(0,-.124,0),'#ffb644','brass');
        for(const s of [-1,1])oval(s*.15,-.22,0,.012,.05,.05,'#fff3c7','glaze');
      }
      add(cyl(.145,.16,.245,14).translate(0,-.224,0),'#37aa9a','metal');
      add(new T.TorusGeometry(.117,.022,6,14).rotateY(1.57).translate(0,-.111,0),'#367878','metal');
      limb(v(0,-.27,.09),v(0,-.12,.39),.057,.029,'#59bcb3','metal');
      limb(v(0,-.12,.39),v(0,-.10,.44),.034,.062,'#ffc056','brass');
    }),
    rod:morningRod(make,v,'twig'),
    seed:make((add,oval)=>oval(0,-.36,0,.088,.062,.062,'#b4743b','wood'))
  };
}

function morningApple(make,v){
  return make((add,oval,limb)=>{
    oval(0,.14,0,.15,.15,.143,'#ed4b31','petal');
    limb(v(0,.23,0),v(.036,.35,0),.02,.016);
    oval(-.06,.31,0,.086,.029,.045,'#86c542','leaf');
  });
}
