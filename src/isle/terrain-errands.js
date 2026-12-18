// Work sites are chosen after the tents are pitched. The map, hints and
// interaction radius all use these same positions.
function islandErrands({scene,m,plan,blocks,place,craft,v,stones,gear,arm,bag,people,fire,flame,wallet}){
  const at=m.field.at,centre=[-2.25,8.05],sites=[],holes=[],growing=[];
  let dinner=false;
  const garden=[];
  const make=build=>craft(build);
  const apple=make((add,oval,limb)=>{
    oval(0,.14,0,.15,.15,.143,'#ed4b31','petal');
    limb(v(0,.23,0),v(.036,.35,0),.02,.016);
    oval(-.06,.31,0,.086,.029,.045,'#86c542','leaf');
  });
  const splash=make((add,oval)=>{
    for(let i=0;i<8;i++)oval(.12*Math.sin(i*3),i*.063,.116*Math.cos(i),.04,.065,.04,'#80e1f3','glaze');
  });
  const float=make((add,oval)=>{
    oval(0,0,0,.116,.14,.116,'#ff5532','petal');
    oval(0,.06,0,.12,.036,.12,'#fff5ce','cloth');
  });
  const fish=make((add,oval)=>{
    oval(0,0,0,.24,.135,.098,'#56bbbe','glaze');
    oval(0,-.056,0,.198,.087,.09,'#ffecbb','glaze');
    for(const side of [-1,1]){
      oval(-.225,side*.052,0,.092,.058,.04,'#f98b56','petal',side*.52);
      oval(.127,.026,side*.081,.027,.03,.021,'#343342','stone');
    }
  });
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
  const tools={
    axe:TOOL.axe,pick:TOOL.pick,shovel:TOOL.shovel,
    can:make((add,oval,limb)=>{
      add(cyl(.145,.16,.245,14).translate(0,-.224,0),'#37aa9a','metal');
      add(new T.TorusGeometry(.117,.022,6,14).rotateY(1.57).translate(0,-.111,0),'#367878','metal');
      limb(v(0,-.27,.09),v(0,-.12,.39),.057,.029,'#59bcb3','metal');
      limb(v(0,-.12,.39),v(0,-.10,.44),.034,.062,'#ffc056','brass');
    }),
    rod:make((add,oval,limb)=>{
      limb(v(0,-.52,0),v(0,1.14,0),.034,.012,'#d7a051','wood');
      limb(v(0,-.52,0),v(0,-.19,0),.049,.049,'#824623','leather');
      oval(0,-.15,0,.08,.08,.068,'#deb645','brass');
    }),
    seed:make((add,oval)=>oval(0,-.36,0,.088,.062,.062,'#b4743b','wood'))
  };
  Object.assign(gear,tools);
  for(const tool of Object.values(tools)){tool.visible=false;arm?.g.add(tool);}
  const light=new T.PointLight(0xff943f,0,6);
  light.position.set(centre[0],1.53,centre[1]);scene.add(light);
  const logs=[];
  for(let i=0;i<5;i++){
    const log=make(add=>add(cyl(.09,.115,1.04,9).rotateZ(.97).translate(.15,.43,0),'#894928','wood'));
    place(log,centre);log.rotation.y=1.257*i;log.visible=false;logs.push(log);
  }
  function hearth(lit){
    place(fire,centre);fire.scale.setScalar(1.63);flame.visible=lit;
    for(const log of logs)log.visible=lit;
    light.intensity=lit?1.8:0;
  }
  function add(kind,pos,model,tool){
    const n={kind,pos,model,tool,size:model.scale.x,errand:true};
    sites.push(n);return n;
  }
  function clear(){
    for(const s of sites)if(s.prop)scene.remove(s.prop);
    sites.length=0;plan.dayMarks=[];
  }
  function free(x,z){
    return !m.wall(x,z)&&blocks.every(([u,w,r])=>Math.hypot(u-x,w-z)>r+.87)&&
      sites.every(s=>Math.hypot(x-s.pos[0],z-s.pos[1])>1.8);
  }
  function spot(x,z){
    for(let i=0;i<180;i++){
      const u=x+.46*Math.sqrt(i)*Math.cos(i*2.4),w=z+.46*Math.sqrt(i)*Math.sin(i*2.4);
      if(free(u,w)&&plan.bank(u,w)>1&&plan.edge(u,w)<-5)return [u,w];
    }
    return [x,z];
  }
  function start(job){
    clear();
    if(job.id==='rest')return;
    if(job.id!=='work')return;
    const k=job.kind;
    if(k==='fire'||k==='dinner'){
      add(k,centre,fire);
      if(k==='dinner')dinner=true;
    }
    if(k==='fish'||k==='shell'){
      const beach=k==='shell';
      for(const x of beach?[-13,-6,4,12]:[-11,1,11]){
        // Find the southern bank by walking north from the meadow.
        let z=beach?29:3;
        if(beach){
          while(z>18&&(plan.edge(x,z)>-2.48||!free(x,z)))z-=.1;
        }else{
          while(z> -14&&plan.bank(x,z)>.05)z-=.1;
          const waterZ=z-.95;
          z+=1.18;
          while(z<4&&!free(x,z))z+=.1;
          const pos=[x,z],model=place(ring.clone(),pos);
          const n=add(k,pos,model,job.tool);
          n.prop=model;model.position.set(x,m.sea+.042,waterZ);n.water=model.position;
          plan.mow(...pos,1.35);
          continue;
        }
        const pos=[x,z],model=place(shell.clone(),pos);
        const n=add(k,pos,model,job.tool);
        n.prop=model;
      }
    }
    if(k==='apple'||k==='tree'){
      const trees=m.trees.filter(t=>t.g.userData.campTree&&t.z>0&&Math.abs(t.x)<24&&!t.cut)
        .sort((a,b)=>Math.hypot(a.x,a.z-9)-Math.hypot(b.x,b.z-9));
      for(const tree of trees.slice(0,k==='apple'?5:2)){
        const pos=[tree.x,tree.z],n=add(k==='apple'?'shake':'tree',pos,tree.g,job.tool);
        n.tree=tree;n.prop=place((k==='apple'?apple:band).clone(),pos);
        if(k==='apple'){n.prop.position.y+=1.49;n.prop.position.z+=.48;n.prop.scale.setScalar(1.25);}
        plan.mow(...pos,1.57);
      }
    }
    const coords={flower:[[3.3,6],[4.5,7.8],[3.1,9]],rock:[[-9,12],[12,14]],fossil:[[-7,10],[9,9]],seed:holes};
    if(k==='flower')for(const bloom of garden.splice(0))scene.remove(bloom);
    if(coords[k])for(const point of coords[k]){
      const pos=k==='seed'?point:spot(...point);
      const model=place(k==='rock'?stones():k==='flower'?flower.clone():earth.clone(),pos);
      model.scale.setScalar(k==='rock'?3.2:k==='flower'?.59:1);
      const n=add(k,pos,model,job.tool);n.prop=model;
      plan.mow(...pos,1.15);
    }
    plan.dayMarks=sites.map(n=>n.pos);
  }
  function begin(n){
    const durations={fire:4.7,dinner:5.6,shake:1.55,tree:2.35,flower:1.65,fossil:1.8,seed:1.75,rock:1.95,fish:6};
    const b={id:'errand',time:0,n,duration:durations[n.kind]||.55,contact:.55,distance:1,gesture:'cloth',impact:.38,period:.7,beats:4};
    if(n.kind==='fish')b.bite=1.3+Math.random()*1.5;
    if(n.kind==='fossil'){b.find=place(fossil.clone(),n.pos);b.find.visible=false;}
    if(n.kind==='dinner'){
      b.meal=place(apple.clone(),[pip.position.x,pip.position.z]);
      b.meal.position.y+=.96;b.meal.position.z+=.31;
      pip.rotation.y=0;
    }
    return b;
  }
  function reel(b){
    if(b.n.kind!=='fish'||b.caught)return;
    if(b.time<b.bite){brookSound('fabric');return;}
    b.caught=true;b.duration=b.time+.58;brookSound('lift');
  }
  function pose(b,u){
    const n=b.n,k=n.kind,model=n.model;
    if(!reduced&&PIP2.refs?.active&&arm){
      if(k==='tree'||k==='rock'){
        b.gather=n.tool;
        strideGather(PIP2.refs,b,Math.min(1,u*2.45-(u>=.4082?1:0)),arm,gear[n.tool]);
      }else if(k==='fish'||k==='flower'){
        const tool=gear[n.tool],pour=k==='flower'?smooth(.06,.32,u)*(1-smooth(.68,.94,u)):0;
        arm.bend(-.7,-1.23,-1.11);
        strideGrip(arm,tool,-.7,-1.23,-1.11,k==='fish'?(b.caught?.32:1.04):.8*pour,0,0,k==='fish'?.36:0);
      }else{
        b.gesture=k==='fossil'?'dig':k==='seed'?'seed':k==='dinner'?'welcome':'cloth';
        b.hit=b.time>b.impact;
        strideWork(PIP2.refs,b,u,null,arm,k==='fossil'?gear.shovel:null);
      }
    }
    if(k==='fish'){
      const bite=b.time>=b.bite;
      if(bite&&!b.signal){b.signal=true;brookSound('chirp');}
      if(!b.caught&&b.time>b.bite+(wallet.goldRod?2.45:1.65)){b.time=0;b.signal=false;return false;}
      float.visible=string.visible=true;
      float.position.copy(n.water);float.position.y+=.085+Math.sin(b.time*(bite?25:6))*(bite?.13:.028);
      if(b.caught){
        const lift=smooth(b.duration-.58,b.duration,b.time);
        float.position.lerp(pip.position,lift);
        float.position.y+=1.17*lift+1.6*Math.sin(Math.PI*lift);
        fish.visible=true;fish.position.copy(float.position);fish.position.y-=.17;
        fish.rotation.z=.35*Math.sin(16*lift);
      }
      gear.rod.updateWorldMatrix(true,false);
      const tip=gear.rod.localToWorld(v(0,1.14,0)),line=string.geometry.attributes.position;
      line.setXYZ(0,tip.x,tip.y,tip.z);line.setXYZ(1,float.position.x,float.position.y,float.position.z);line.needsUpdate=true;
    }
    if(k==='fire'){
      if(!fire.parent)hearth(false);
      fire.scale.setScalar(1.63*smooth(0,.26,u));
      logs.forEach((g,i)=>{g.visible=u>.24+.119*i;g.scale.setScalar(smooth(.23+.119*i,.35+.119*i,u));});
      flame.visible=u>.87;light.intensity=1.8*smooth(.87,1,u);
    }
    if(k==='flower'){
      splash.position.copy(model.position);splash.position.y+=.21+.18*(1-b.time*4%1);
      splash.visible=u>.22&&u<.79;model.scale.setScalar(.59+.65*smooth(.29,.92,u));
    }
    if(k==='tree'||k==='rock'){
      if(!reduced)model.rotation.z=.068*Math.sin(29*u)*(1-smooth(.65,.85,u));
      if(k==='tree')model.rotation.z+=1.4*smooth(.67,1,u);
      if(u>.82)model.scale.setScalar(n.size*(1-smooth(.82,1,u)));
    }
    if(k==='fossil'){
      b.find.visible=u>.44;b.find.position.y=at(...n.pos)+.22+1.25*Math.sin(Math.PI*smooth(.44,1,u));
    }
    if(k==='shake'){
      if(!reduced)model.rotation.z=.11*Math.sin(22*u)*(1-smooth(.54,.91,u));
      const t=smooth(.41,.89,u);
      n.prop.position.y=at(...n.pos)+1.49-1.46*t+.21*Math.sin(Math.PI*smooth(.89,1,u));
      n.prop.position.z=n.pos[1]+.48+.38*t;
    }
    if(k==='dinner'){
      state.clock=(.57+.23*smooth(0,.87,u))*DAY;
      b.meal.scale.setScalar(1-smooth(.29,.73,u));
      b.meal.position.y=pip.position.y+.93+.19*Math.sin(u*19);
    }
    if(u<1||(k==='fish'&&!b.caught))return false;
    if(k==='fish'){fish.visible=float.visible=string.visible=false;model.visible=false;}
    if(k==='dinner'){scene.remove(b.meal);bag.apple-=3;dinner=false;}
    if(k==='shake'){
      n.pos=[n.prop.position.x,n.prop.position.z];n.model=n.prop;n.kind='apple';
      plan.mow(...n.pos,.87);brookSound('lift');return true;
    }
    if(k==='tree'){
      model.parent?.remove(model);model.visible=false;model.rotation.z=0;model.scale.setScalar(n.size);n.tree.cut=true;
      const i=blocks.indexOf(n.tree.block);if(i>=0)blocks.splice(i,1);
      holes.push(n.pos);growing.push(n.tree);
    }
    if(k==='fossil')scene.remove(b.find);
    if(k==='seed'){
      const tree=growing.find(t=>t.x===n.pos[0]&&t.z===n.pos[1]);
      tree.shoot=place(sprout.clone(),n.pos);
    }
    if(k==='flower'){garden.push(model);n.prop=null;n.model.visible=true;}
    if(n.prop)scene.remove(n.prop);
    bag[k]=(bag[k]||0)+1;n.done=true;
    plan.dayMarks=sites.filter(s=>!s.done).map(s=>s.pos);
    brookSound('basket');return true;
  }
  function morning(){
    for(const t of growing){
      scene.remove(t.shoot);scene.add(t.g);t.g.visible=true;t.cut=false;blocks.push(t.block);
    }
    holes.length=growing.length=0;
    state.clock=.26*DAY;light.intensity=0;flame.visible=false;
  }
  function tick(dt,t){
    if(fire.parent&&flame.visible)light.intensity=1.9+.16*Math.sin(7*t);
    if(!dinner)return;
    for(const [key,dx] of [['west',-1.56],['east',1.56]]){
      const actor=people[key],a=actor.position;
      a.set(centre[0]+dx,.57,centre[1]-.48);
      actor.rotation.y=-dx*.63;
    }
  }
  return {start,begin,reel,pose,tick,morning,sites,hearth,get dinner(){return dinner;}};
}
