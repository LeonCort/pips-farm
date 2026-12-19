// Leon's First Morning rehearsal room. Sample the live rig at an absolute
// phase without starting a world, dispatching rewards or loading a journal.
async function morningStudio(query){
  document.body.classList.add('terrainLab','pipStudio');
  gfxLv=2;gfxLow=false;gfxApply();islandSharedFinishes();
  const response=await fetch('assets/isle/'+campModelPath(query,'Pip'));
  if(!response.ok)throw Error('Missing Pip');
  const outfit=await loadCampModel(pipOutfit(await response.arrayBuffer()));
  if(!dressCampPip(outfit))throw Error('Missing First Morning rig');
  const r=PIP2.refs,arm=limbs.find(l=>l.arm&&l.g.position.x<0);
  r.active=true;
  const studio=new T.Scene(),lens=new T.OrthographicCamera(-2,2,2,-2,.1,30);
  const sun=new T.DirectionalLight(0xfff3e4,.78),rim=new T.DirectionalLight(0xffe6bf,.52);
  sun.position.set(-3,4,4);rim.position.set(1,2,-3);
  studio.add(pip,sun,rim,new T.HemisphereLight(0xfff9ef,0xffdbcd,.8));
  studio.background=new T.Color('#b6d6c9');
  pip.position.set(0,0,0);pip.visible=pb.visible=true;
  const shadow=new T.Mesh(new T.PlaneGeometry(1.34,.83).rotateX(-Math.PI/2),
    new T.MeshBasicMaterial({map:campTextiles().spot,color:0x344c46,transparent:true,opacity:.6,depthWrite:false}));
  studio.add(shadow);
  CURVE.u.strength.value=0;
  const {craft,v}=brookResourceKit(),gear=morningToolKit(craft,v),roll=tentBundle(craft,0);
  gear.blade=landingBlade(craft);
  const bench=morningBench(craft,true);
  const bed={mesh:campFurnishing(craft,'bed'),x:0,z:0};
  const from=v(0,.04,1.52),origin=v(0,0,0);
  const stage=new T.Group();studio.add(stage);stage.add(pip,bed.mesh);
  const meal=morningApple(craft,v);
  meal.name='Supper apple';pip.add(roll,meal);
  const tools=Object.values(gear);
  for(const tool of tools)arm.g.add(tool);
  const clips=[
    ['run','Spring',.55],['receive','Ta emot',1.87],['pitch','Res tält',5.4],
    ['sickle','Slå gräs',.88,'blade'],['hand','Plocka upp',morningPickupTime],['shake','Skaka träd',1.55],
    ['dig','Gräv',1.55,'shovel'],['seed','Så frön',1.75],['grow','Vattna',1.42,'can'],
    ['fish','Fiska',3.26,'rod'],['bug','Fånga fjäril',1.19,'net'],['tree','Hugg ved',2.35,'axe'],
    ['rock','Hacka sten',1.95,'pick'],['dinner','Ät middag',5.6],['picnic','Ät sittande',5.6],['cheer','Originalgest',5.6],
    ['craft','Tillverka',morningCraftTime+morningPrizeTime],['talk','Prata',2.4],['sleep','Gå och lägg dig',morningBedTime+1.3]
  ];
  const panel=document.createElement('section');
  panel.className='pipDeck';
  panel.innerHTML='<header><strong></strong><select aria-label="Gåva" hidden></select><button data-all>Spela alla</button></header><nav></nav>'+
    '<div><button data-restart aria-label="Börja om">↺</button><button data-play></button>'+
    '<input aria-label="Tid" type="range" min="0" max="1000" value="0">'+
    '<button data-speed>1×</button><button data-view aria-label="Vrid Pip">↻ 90°</button></div>';
  document.body.append(panel);
  const find=s=>panel.querySelector(s),seek=find('input'),play=find('[data-play]'),all=find('[data-all]');
  const awards=morningAwards(gear,arm,craft),gift=find('select');
  const gifts={tent:'Tält',blade:'Machete',shovel:'Spade',seed:'Frö',can:'Vattenkanna',axe:'Yxa',pick:'Hacka',rod:'Fiskespö',net:'Håv',coin:'Mynt'};
  for(const [key,name] of Object.entries(gifts))gift.add(new Option(name,key));
  if(Object.keys(gifts).includes(query.get('gift')))gift.value=query.get('gift');
  gift.onchange=()=>select(index,false);
  const wanted=clips.findIndex(c=>c[0]===query.get('animations'));
  let index=Math.max(0,wanted),auto=wanted<0,paused=!!reduced,speed=1,elapsed=0,angle=.68,drag=null;
  if(clips[index][0]==='sleep')angle=1.18;
  if(clips[index][0]==='craft')angle=-.86;
  const buttons=clips.map(([id,label],i)=>{
    const button=document.createElement('button');
    button.textContent=label;button.dataset.clip=id;find('nav').append(button);
    button.onclick=()=>select(i,false);return button;
  });
  function sync(){
    gift.hidden=clips[index][0]!=='receive';
    buttons.forEach((b,i)=>b.setAttribute('aria-pressed',i===index));
    play.textContent=paused?'Spela':'Paus';
    all.setAttribute('aria-pressed',auto);
    find('strong').textContent=(index+1)+' / '+clips.length+' · '+clips[index][1];
  }
  function select(i,cycle){
    if(clips[i][0]==='sleep')angle=1.18;
    if(clips[i][0]==='craft')angle=-.86;
    index=i;elapsed=0;auto=cycle;paused=false;sync();
    buttons[i].scrollIntoView({block:'nearest',inline:'nearest'});
  }
  all.onclick=()=>select(auto?index:0,!auto);
  play.onclick=()=>{paused=!paused;sync();};
  find('[data-restart]').onclick=()=>select(index,auto);
  find('[data-speed]').onclick=e=>{
    speed=speed===1?.5:speed===.5?.25:1;e.currentTarget.textContent=speed+'×';
  };
  find('[data-view]').onclick=()=>{angle+=Math.PI/2;};
  seek.oninput=()=>{paused=true;elapsed=clips[index][2]*seek.valueAsNumber/1000;sync();};
  const canvas=renderer.domElement;
  canvas.style.touchAction='none';
  canvas.onpointerdown=e=>{drag={x:e.clientX,angle};canvas.setPointerCapture(e.pointerId);};
  canvas.onpointermove=e=>{if(drag)angle=drag.angle+(e.clientX-drag.x)*6/canvas.clientWidth;};
  canvas.onlostpointercapture=canvas.onpointerup=canvas.onpointercancel=()=>{drag=null;};
  const action={yaw:0,id:'pitch',gesture:'cloth',distance:.86,beats:4,impact:1.944,period:.864};
  function pose(id,u,tool){
    const sleep=id==='sleep';
    bed.mesh.visible=sleep;stage.rotation.y=angle;
    shadow.visible=!sleep;pip.position.copy(origin);pip.rotation.set(0,0,0,'YXZ');
    for(const obj of tools)obj.visible=false;
    awards.hide();roll.visible=false;meal.visible=id==='dinner'||id==='picnic'||id==='cheer';
    r.expression(!reduced&&u>.92&&u<.96&&clips[index][2]>1.8?1:0);
    r.speed=id==='run'?1:0;r.cycle=u;
    strideRun(r,0,id==='run',0,0,false);
    meal.rotation.z=0;
    bench.rig.visible=id==='craft';
    if(bench.rig.visible){
      const t=u*(morningCraftTime+morningPrizeTime);
      pip.position.y+=.31;
      if(!reduced)stage.rotation.y+=.54*smooth(0,1.73,t)-.43*smooth(1.72,2.79,t);
      bench.play(r,t,awards,'net',0);
    }
    else if(sleep){
      const t=u*(morningBedTime+1.3),wake=t>morningBedTime;
      const beat=wake?morningBedTime*(1-(t-morningBedTime)/1.3):t;
      morningBedPlace(pip,from,bed,beat,wake);morningBedPose(r,beat,wake);
    }else if(id==='talk'){
      const phase=u*2%1;
      morningReply(r,Math.min(1,phase*1.2),u<.5?1:-1);
    }else if(id==='receive'){
      const raise=landingPose(action,u);
      if(gift.value!=='tent')awards.show(gift.value,raise);
      else {
        arm.g.rotation.z-=.34*(1-raise);
        arm.bend(-.12-.05*raise,-.65+.37*raise,-.54+.38*raise);
        roll.visible=true;
        arm.chain[2].updateWorldMatrix(true,false);
        arm.chain[2].localToWorld(roll.position.set(-.054,-.056,.003));
        pip.worldToLocal(roll.position);
        roll.position.x*=1-raise;
        roll.position.z+=(.24-roll.position.z)*raise+.31*Math.sin(Math.PI*raise);
        roll.position.y+=(2.21-roll.position.y)*raise;
        roll.rotation.y=-1.14+.71*raise;
      }
    }else if(id==='dinner'||id==='picnic'){
      morningEat(r,arm,meal,u,id==='picnic');
    }else if(id==='pitch'){
      action.time=u*5.4;action.hit=u>=.36;
      strideWork(r,action,u,null,arm,null);
    }else if(id==='sickle'||id==='hand'){
      action.gather=id;action.contact=id==='hand'?.6:.54;
      strideGather(r,action,id==='hand'?morningPickupPhase(u):u,arm,tool);
    }else if(id!=='run'){
      const phase=id==='tree'?Math.min(1,u/.41-(u<.41?0:1)):u;
      morningAct(r,arm,tool,morningKeys[id==='cheer'?'dinner':id],phase);
      if(meal.visible){
        meal.scale.setScalar(1-smooth(.29,.73,u));
        arm.chain[2].updateWorldMatrix(true,false);
        arm.chain[2].localToWorld(meal.position.set(-.054,-.056,.003));
        pip.worldToLocal(meal.position);
        meal.position.x=0;meal.position.y-=.04*meal.scale.x;
      }
    }
  }
  function layout(){
    wrap.style.bottom=panel.offsetHeight+'px';wrap.style.height='auto';
    resize();
    const a=wrap.clientWidth/wrap.clientHeight,h=Math.max(1.46,1.66/a);
    lens.top=h;lens.bottom=-h;lens.right=h*a;lens.left=-h*a;lens.updateProjectionMatrix();
  }
  lens.position.set(0,2.4,8);lens.lookAt(0,1.23,0);
  sync();layout();new ResizeObserver(layout).observe(panel);
  let last=0;
  function draw(now){
    if(!paused&&last){
      elapsed+=Math.min(.08,(now-last)/1000)*speed;
      const duration=clips[index][2];
      if(elapsed>=duration*(clips[index][0]==='run'&&auto?4:1)){
        elapsed%=duration;
        if(auto)select((index+1)%clips.length,true);
      }
    }
    last=now;
    const [id,,duration,key]=clips[index],phase=elapsed>duration?elapsed%duration/duration:elapsed/duration;
    seek.value=Math.round(phase*1000);
    const zoom=id==='craft'?.84:1;
    if(lens.zoom!==zoom){lens.zoom=zoom;lens.updateProjectionMatrix();}
    pose(id,phase,gear[key]);
    renderer.render(studio,lens);
    requestAnimationFrame(draw);
  }
  draw(performance.now());$('boot')?.remove();
}
