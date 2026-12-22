// A request has a giver, a cost and a reward. Only resources actually
// handed over are consumed. Stockpiling doesn't skip the conversation.
function morningStory(){
  return [
    {id:'hello',actor:'host',reward:'tent'},
    {id:'pitch'},
    {id:'light',cost:{stone:2},reward:'fire'},
    {id:'trade',actor:'smith',cost:{wood:5},reward:'axe'},
    {id:'fell'},{id:'find'},{id:'home'}
  ];
}

// Cache lateral slices of the actual shore and banks. No second shoreline
// for artists to keep in sync and no resource coordinates on the chart.
function morningChart(plan,p,camp,job,pole=false,art=null){
  const width=plan.landing?328:230,height=plan.landing?240:280;
  const cx=plan.landing?164:123,cz=height/2;
  const X=x=>cx+x*4,Y=z=>cz+z*4;
  if(!plan.chart){
    // Flood from the starting point on this same projection. Keep every
    // pixel of the beach in the calculation so a gap at a mouth is visible.
    const cells=new Int8Array(width*height),open=new Uint8Array(cells.length);
    for(let i=0;i<cells.length;i++){
      const x=(i%width-cx)/4,z=(Math.floor(i/width)-cz)/4,e=plan.edge(x,z);
      cells[i]=e>-.8||plan.bank(x,z)<0||plan.ridge?.brook(x,z)<0?-1:e>-4?0:
        plan.ridge&&plan.ridge.height(x,z)>.8?3+Number(plan.ridge.height(x,z)>2.25):
        plan.paths.some(line=>line.some(([u,v],idx)=>idx&&segD(x,z,...line[idx-1],u,v)<.52))?2:1;
    }
    const queue=[Math.round(Y(plan.spawn[1]))*width+Math.round(X(plan.spawn[0]))];
    open[queue[0]]=1;
    for(let i=0;i<queue.length;i++)for(const d of [1,-1,width,-width]){
      const next=queue[i]+d;
      if(cells[next]>=0&&!open[next]){open[next]=1;queue.push(next);}
    }
    const paths=['','','','','',''];
    for(let j=0;j<height;j++){
      let start=0,last=-1,shade=-1;
      for(let i=0;i<=width;i++){
        const key=j*width+i,k=i===width?-1:cells[key];
        if(last!==k){
          if(last>=0)paths[last]+=`M${start} ${j}h${i-start}`;
          last=k;start=i;
        }
        if(k>=0&&!open[key]){
          if(shade<0)shade=i;
        }else if(shade>=0){
          paths[5]+=`M${shade} ${j}h${i-shade}`;shade=-1;
        }
      }
    }
    plan.shade=paths.pop();
    plan.chart=paths.map((d,i)=>`<path d="${d}" stroke="${['#ffe2a0','#98c86b','#ffefbc','#72ad55','#528e48'][i]}" stroke-width="1.25"/>`).join('');
  }
  if(plan.landing)return `<svg viewBox="0 0 328 240" width="328" style="max-height:55vh" aria-hidden="true">
    <rect width="328" height="240" rx="18" fill="#63bfc5"/>${art?'<g style="filter:blur(.55px)">':''}${plan.chart}
    <path d="${plan.shade}" stroke="#43695c" stroke-width="1.25" opacity=".53"/>
    ${art?'</g>':''}${landingMarkers(plan,job,X,Y,art)}
    ${art?`<g transform="translate(${X(p.x)} ${Y(p.z)})" stroke="#fffbea" stroke-width="2">
      <path d="M0 0L-11 -10A15 15 0 1 1 11 -10Z" fill="#e76338"/>
      <circle cy="-20" r="12" fill="#ffda99" stroke="#694329" stroke-width="1.5"/>
      <path d="M-12 -22Q-12 -34 0 -33Q12 -34 12 -22Z" fill="#ffad2e" stroke="#744127" stroke-width="1.5"/>
      <path d="M-12 -22H12" stroke="#ffca4f" stroke-width="4" stroke-linecap="round"/>
      <circle cy="-34" r="3" fill="#ffb434"/><path d="M-5 -16v.5M5 -16v.5" stroke="#623a22" stroke-width="3" stroke-linecap="round"/>
    </g>`:'<circle cx="'+X(p.x)+'" cy="'+Y(p.z)+'" r="5" fill="#d34f3e" stroke="white" stroke-width="2"/>'}</svg>`;
  const destination=job==='trade'?plan.smith:job==='fell'?plan.gate:
    job==='find'?plan.chest:job==='home'?camp.pos:null;
  const dot=(x,z,icon)=>`<text x="${X(x)}" y="${Y(z)+6}" text-anchor="middle" font-size="17">${icon}</text>`;
  return `<svg viewBox="0 0 230 280" width="230" aria-hidden="true">
    <rect width="230" height="280" rx="18" fill="#63bfc5"/>
    ${plan.chart}
    ${pole?'':'<path d="'+plan.shade+'" stroke="#43695c" stroke-width="1.25" opacity=".53"/>'}
    ${destination?`<circle cx="${X(destination[0])}" cy="${Y(destination[1])}" r="14" fill="#ffe59b" stroke="#fff9dc" stroke-width="2"/>`:''}
    ${(camp?[camp.pos]:plan.sites).map(([x,z],i)=>`<g transform="translate(${X(x)} ${Y(z)})">
      <path d="M-13 6L-4-10H5L14 6Z" fill="${(camp?camp.colour:i)?'#309783':'#eca435'}" stroke="#75522f" stroke-width="1.6"/>
      <path d="M-13 6L-4-10 5 6Z" fill="#fff1cb" stroke="#805733" stroke-width="1.5"/>
      <path d="M-8 6L-4-2 0 6Z" fill="#754933"/>
    </g>`).join('')}
    ${dot(2,20,'🏡')}${dot(...plan.smith,'🛠️')}${dot(-16,-4,'🌲')}${dot(-14,12,'🌲')}
    ${pole?dot(...plan.chest,'🎁'):'<g transform="translate(143 47)"><circle r="12" fill="#325450"/><path d="M-4 0V-4a4 4 0 0 1 8 0V0" fill="none" stroke="#fff2c6" stroke-width="2.5"/><rect x="-6" y="-1" width="12" height="8" rx="2" fill="#fff2c6"/></g>'}
    ${job==='fell'?dot(...plan.gate,'🪵'):''}
    ${pole?`<polyline points="${plan.landings.map(([x,z])=>X(x)+','+Y(z)).join(' ')}" fill="none" stroke="#fff7c0" stroke-width="4" stroke-dasharray="4 3"/>`:''}
    <circle cx="${X(p.x)}" cy="${Y(p.z)}" r="5" fill="#d34f3e" stroke="white" stroke-width="2.4"/>
  </svg>`;
}

// Snow hides ordinary grass. Keep a single batch of frost-tipped stems
// around finds in long grass. Picking one leaves the grass mask intact.
function morningRushes(scene,plan,drops,at){
  const vertices=[],colors=[],indices=[],matrix=new T.Matrix4();
  for(let i=0;i<32;i++){
    const a=2.4*i,r=.28+.38*hash(i,8),x=r*Math.sin(a),z=r*Math.cos(a);
    const h=(.46+.33*hash(i,9))*(z>0?.73:1),dx=.052*Math.cos(a),dz=-.052*Math.sin(a),k=vertices.length/3;
    vertices.push(x-dx,0,z-dz,x+dx,0,z+dz,x*1.14-dx,h*.72,z*1.14-dz,x*1.14+dx,h*.72,z*1.14+dz,x*1.37,h,z*1.37);
    colors.push(.19,.10,.04,.22,.14,.05,.68,.44,.17,.77,.53,.2,.96,.98,1);
    indices.push(k,k+1,k+2,k+2,k+1,k+3,k+2,k+3,k+4);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geo.setIndex(indices);geo.computeVertexNormals();
  const stems=new T.InstancedMesh(geo,islandScatterFinish('grass',T.DoubleSide),drops.length);
  stems.name='Frosted rushes';stems.receiveShadow=true;stems.frustumCulled=false;
  scene.add(stems);
  let version=-1;
  return (mask,reset=false)=>{
    if(reset)version=-1;
    stems.visible=zoneSeason==='winter';
    if(!stems.visible||version===mask.version)return;
    version=mask.version;
    stems.count=0;
    for(const d of drops){
      const [x,z]=d.pos;
      if(!d.taken&&plan.height(x,z)>.2)
        stems.setMatrixAt(stems.count++,matrix.makeScale(1,plan.groves?.65:1,1).setPosition(x,at(x,z),z));
    }
    stems.instanceMatrix.needsUpdate=true;
  };
}

function morningGame(scene,m,blocks,control,bar){
  const plan=m.world.yard.study,p=pip.position,at=m.field.at;
  const {craft,wood,stones,stump,v}=brookResourceKit(!!plan.ridge),steps=brookFootsteps();
  const days=plan.days,wallet={day:1,coins:0};
  const landing=plan.landing,story=days?[]:landing?landingStory():morningStory(),bag={wood:0,stone:0},owned=new Set();
  const query=new URLSearchParams(location.search);
  const sample=query.get('practice')==='1'&&query.get('quest')==='draft'?islandDraftFromLink(location.hash):
    query.get('practice')==='1'&&Object.prototype.hasOwnProperty.call(islandQuestSamples,query.get('quest'))?islandQuestSamples[query.get('quest')]:null;
  const tale=days?islandTale(wallet,bag,owned,sample,earn,(source,key)=>recipeBook.receive(source,key)):null;
  const trade=story.find(job=>job.id==='trade');
  let talk=null,index=0,accepted=false,camp=null,colour=0,busy=null,held=false,hits=0;
  const stage=()=>tale?tale.stage():story[index];
  const fresh=()=>tale?tale.fresh:!index;
  let quiet=0,approaching=null,chartOpen=false;
  const icons={vault:'🦯',host:'💬',smith:'💬',wood:'🪵',stone:'🪨',fire:'🔥',tent:'⛺',axe:'🪓',find:'🎁',home:'🏮'};
  const names={vault:'Hoppa över floden',host:'Prata med stickaren',smith:'Prata med snickaren',wood:'Samla en gren',stone:'Samla sten',fire:'Tänd elden',tent:'Res tältet',axe:'Hugg stocken',find:'Öppna kistan',home:'Häng upp lyktan'};
  function place(g,[x,z],radius=0){
    g.position.set(x,at(x,z),z);scene.add(g);
    if(radius)blocks.push([x,z,radius]);
    return g;
  }
  if(landing){
    landingSquare(plan,place,craft,v,blocks,m);
    Object.assign(icons,{west:'💬',east:'💬'});
    Object.assign(names,{host:'Prata med borgmästaren',west:'Prata med kaninen',east:'Prata med ankan'});
  }
  const people=landing?landingPeople(plan,place,blocks):{host:place(morningActor('knitter'),plan.host,.33),smith:place(morningActor('mason'),plan.smith,.34)};
  // Trail ribbons point out suggested clearings on the map. The short
  // crossbars point along the path, including the turn behind the house.
  for(const [x,z,dir,colors] of plan.signs){
    place(craft(add=>{
      add(cyl(.048,.065,1.27,8).translate(0,.61,0),'#84512e','wood');
      for(const i of [0,1])if(colors&(1<<i)){
        const sign=dir||1,y=1.1-.24*i;
        add(box(.53,.18,.065).translate(sign*.2,y,0),i?'#358e81':'#f9a632','boards');
        if(dir)add(box(.14,.14,.065).rotateZ(.785).translate(sign*.46,y,0),'#ffe3a2','boards');
      }
    }),[x,z]);
  }
  function tent(color){
    const g=new T.Group();
    propTent(g,1.04,.87,1.5,false,color,'#ffe5ad',landing);furnishTent(g,craft,false);
    if(landing){g.add(hmTentFlaps(craft,1.04*.866,1.04*.87*1.5,.75,color));g.scale.setScalar(1.5);}
    return g;
  }
  const camps=campFabrics.slice(0,landing?6:2).map((c,i)=>landing&&!hmTentsBefore?hmTentModel(craft,i):i<2?tent(c):neighbourTent(craft,i));
  const rolls=landing?campFabrics.map((_,i)=>tentBundle(craft,i)):[];
  for(const roll of rolls){roll.visible=false;pip.add(roll);}

  // Keep tiny finds readable on snow. The mixed coat is shared with the
  // village, so only the pickup batch gets the dry snow uniform.
  const exposed=new Map();
  const drops=['wood','stone'].flatMap(kind=>plan[kind].map((pos,i)=>{
    const g=place(kind==='wood'?wood(false):stones(),pos);
    g.rotation.y=i*1.74;g.scale.setScalar(plan.ridge?(kind==='wood'?1.72:1.45):kind==='wood'?1.48:1.25);
    if(landing)g.visible=!!days;
    if(plan.groves){
      g.scale.multiplyScalar(kind==='wood'?.67:.84);
      const mesh=g.children[0],base=mesh.material;
      if(!exposed.has(base)){
        const coat=base.clone();
        coat.onBeforeCompile=base.onBeforeCompile;coat.customProgramCacheKey=base.customProgramCacheKey;
        coat.userData.noSnow=1;exposed.set(base,coat);
      }
      mesh.material=exposed.get(base);
    }
    else if(days)g.scale.multiplyScalar(1.14);
    return {kind,pos,g};
  }));
  const rushes=plan.clearings&&morningRushes(scene,plan,drops,at);
  const [gx,gz]=plan.gate||[];
  const log=landing?null:place(craft((add,oval,limb)=>{
    limb(v(-1.6,.33,0),v(1.6,.3,0),.33,.29);
    for(const s of [-1,1])limb(v(s*1.6,.31,0),v(s*1.64,.31,0),.265,.26,'#edb974','wood');
    limb(v(-.85,.4,0),v(-1.2,.92,.28),.13,.08);
  }),plan.gate);
  const barrier=[];
  if(!landing)for(let i=-2;i<=2;i++){
    const block=[gx+i*.67,gz,.42];blocks.push(block);barrier.push(block);
  }
  // Paired ribbon posts mark the single safe take-off and landing.
  for(const [x,z] of plan.landings){
    for(const s of [-1,1])place(craft(add=>{
      add(cyl(.064,.087,.74,9).translate(0,.35,0),'#86512d','wood');
      add(cyl(.072,.075,.16,9).translate(0,.57,0),'#e55f49','cloth');
      add(cyl(.079,.079,.058,9).translate(0,.7,0),'#ffe3ad','rope');
    }),[x+s*1.04,z]);
  }
  const pole=craft(add=>{
    add(cyl(.042,.056,3.55,10).translate(0,1.775,0),'#d39b53','wood');
    for(const y of [.18,2.95,3.37])add(cyl(.058,.058,.14,10).translate(0,y,0),'#cc4e38','cloth');
  });
  scene.add(pole);pole.visible=false;
  const poleIcon='<svg viewBox="0 0 40 40" width="1.2em" height="1.2em" aria-hidden="true"><path d="M6 34L34 6" stroke="#85542a" stroke-width="6" stroke-linecap="round"/><path d="M9 31L13 27M27 13L31 9" stroke="#ed6840" stroke-width="7"/><path d="M4 23Q12 6 22 8M18 3L24 8L18 13" fill="none" stroke="#467969" stroke-width="3"/></svg>';
  function vault(b,u){
    const [x,z]=b.n.pos,[,end]=plan.landings[1-b.n.i],dir=Math.sign(end-z);
    const t=smooth(.19,.89,u),h=4*t*(1-t),enter=smooth(0,.19,u);
    p.set(b.start.x+(x-b.start.x)*enter,at(x,z)+(reduced?0:1.55*h),b.start.z+(z-b.start.z)*enter+(end-z)*t);
    pip.rotation.y=dir<0?Math.PI:0;
    pole.visible=u<.94;
    const foot=(z+end)*.5;
    pole.position.set(x-dir*.26,m.sea,foot);
    pole.rotation.x=Math.atan2(p.z-foot,p.y+.76-m.sea);
    if(!reduced)pb.rotation.x=-.26*h;
    // The pup follows a little later and lands beside Pip. Break the old
    // movement trail here so it cannot pull the dog back across the water.
    const q=dog.g.position,k=smooth(.3,.99,u);
    q.set(b.pup.x+((x+.48)-b.pup.x)*smooth(0,.3,u),
      at(x,z)+(reduced?0:4.7*k*(1-k)),b.pup.z+(z-b.pup.z)*smooth(0,.3,u)+(end-z)*k);
    dog.g.rotation.y=pip.rotation.y;
    if(u>=.19&&!b.hit){b.hit=true;brookSound('water');}
    if(u===1){pb.rotation.x=0;brookSound('grassStep');busy=null;}
  }
  const chest=landing?new T.Group():place(new T.Group(),plan.chest,.4),lid=new T.Group();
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
  const bed=landing?null:morningBed(plan,place,craft,stones,v,arm);
  const travelPole=pole.clone();travelPole.scale.setScalar(.62);
  if(arm)arm.g.add(travelPole);
  const gear=landing?{}:{axe:TOOL.axe,pick:TOOL.pick,shovel:TOOL.shovel,can:bed.can,pole:travelPole};
  if(landing){
    gear.blade=landingBlade(craft);arm?.g.add(gear.blade);
  }
  const incline=plan.inclines?morningIncline(scene,m,craft,gear,arm,place):null;
  const travel=plan.travel&&(!incline||plan.workshop)?morningTravel(scene,m,craft,gear,arm,place):null;
  let routes;
  const palm=new T.Vector3();
  const awards=morningAwards(gear,arm,craft,plan.festival);
  function showRoll(raise,bob){
    const roll=rolls[colour];
    roll.visible=true;
    // Follow the real hand through the stride, then arc up in front of the
    // beanie for the reward pose. Keep the bundle level as the wrist turns.
    const hand=arm.chain?.[2];
    (hand||arm.g).updateWorldMatrix(true,false);
    if(hand)hand.localToWorld(palm.set(-.054,-.056,.003));
    else arm.g.localToWorld(palm.set(-.054,-.28,.19));
    pip.worldToLocal(palm);
    roll.position.copy(palm);
    roll.position.x*=1-raise;
    roll.position.z+=(.24-palm.z)*raise+.31*Math.sin(Math.PI*raise);
    roll.position.y+=(2.21-palm.y)*raise;
    roll.rotation.set(bob*.46,-1.14*(1-raise)-.43*raise,-bob*.32);
  }
  // The actual selection changes immediately. Only the visible prop waits
  // until the mitten is behind the jacket, so an action can interrupt freely.
  const carryFrame=new T.Quaternion(),wristDelta=new T.Quaternion(),carryAngles=new T.Euler(),carryRoll=-.31;
  let swapTime=0,stowed=null,showTool=false;
  function carry(t,moving,dt){
    if(busy||recovery||reviewing||talk||preview||pockets||chartOpen)swapTime=0;
    if(moving||!swapTime)showTool=false;
    swapTime=Math.max(0,swapTime-dt);
    const u=1-swapTime/.68,reach=smooth(0,.39,u)*(1-smooth(.51,1,u));
    const key=u<.42?stowed:active;
    awards.hide();
    for(const roll of rolls)roll.visible=false;
    for(const k in gear)gear[k].visible=false;
    const tool=gear[key],bundle=landing&&key==='tent';
    if((!tool&&!bundle&&!reach)||!arm||!PIP2.refs?.active||busy||recovery||reviewing||talk)return;
    const bob=moving&&!reduced?.11*Math.sin(t*11):0;
    if(bundle){
      arm.g.rotation.set(0,0,-.52);
      arm.bend(-.12+bob,-.65+bob,-.54+bob);
      showRoll(0,bob);return;
    }
    if(preview)return;
    // Lift the elbow forward and fold the forearm past the ear. Keep the
    // mitten clear of the hat without swinging the whole arm sideways.
    const lift=tool?smooth(.49,.74,u)*(1-smooth(.76,1,u)):0;
    // Let the heavier can swing ahead of the cuff as the elbow comes down.
    const swing=key==='can'?smooth(.55,.70,u)*(1-smooth(.73,.92,u)):0;
    const upper=-.23+bob-3.16*reach-.29*lift+.52*swing;
    const wristTurn=-3.10*reach-.34*lift+1.26*swing;
    const lower=-1+bob+wristTurn;
    arm.g.rotation.z=carryRoll+.59*reach-.09*lift;
    // A small shoulder shrug lets the wrist clear the scarf at the top.
    arm.g.position.y+=.078*reach;
    const sway=arm.g.rotation.x;
    arm.g.rotation.x*=1-reach;
    arm.bend(upper,lower,lower+.12);
    if(!tool||reach>.94)return;
    const stick=key==='pole',can=key==='can';
    // Keep the hanging bag beyond the nose, clear of the face in profile.
    const net=key==='net'&&tool.getObjectByName('Butterfly pouch');
    const pitch=tool.userData.magic?.28:net?1.09+bob:can?0:key==='ladder'?.18:stick?.35:(key==='rod'||key==='net')?.62+bob:-2.15+bob;
    // Transfer the normal carry angle into the moving wrist's frame.
    // The watering can hangs freely from its loop and keeps its own swing.
    const follow=swapTime>0&&!can;
    if(follow){
      carryFrame.setFromEuler(carryAngles.set(sway,0,carryRoll,'XYZ')).invert();
      carryFrame.premultiply(wristDelta.setFromEuler(carryAngles.set(wristTurn,0,0)));
    }
    strideGrip(arm,tool,upper,lower,lower+.12,can?.18*lift-.76*swing:pitch,key==='ladder'?-1.42:net?.37:-.26-.34*swing,tool.userData.axe?Math.PI:0,
      stick?-.87:key==='ladder'?-.83:can?0:.36,follow?carryFrame:null);
    if(net)tool.rotateY(Math.PI);
    if(stick&&travel)travel.carryPole(tool);
    if(swing)tool.rotateZ(-.78*swing*(1-smooth(.66,.75,u)));
  }
  let active=null;
  const distance=([x,z])=>Math.hypot(x-p.x,z-p.z);
  const ready=job=>Object.entries(job.cost||{}).every(([k,count])=>bag[k]>=count);
  // Fit the whole campsite while walking. Both suggested clearings and
  // arbitrary positions use the same test. No world edits until confirmation.
  let preview=false,pockets=false,candidate=null,pending=null,reviewing=false;
  const campTrees=m.trees.filter(tree=>tree.g.userData.campTree);
  function fadeTrees(on){
    for(const tree of candidate?.trees||[])tree.tentPreview=on;
  }
  const ghost=new T.Group();scene.add(ghost);ghost.name="Tent placement";
  ghost.visible=false;
  const wash=new T.MeshBasicMaterial({transparent:true,opacity:.59,depthWrite:false,vertexColors:true,side:landing&&!hmTentsBefore?T.FrontSide:T.DoubleSide});
  const tint=new T.MeshBasicMaterial({transparent:true,opacity:.7,depthWrite:false,color:'#8ff3b4'});
  const invalid=new T.MeshBasicMaterial({transparent:true,opacity:.56,depthWrite:false,color:'#ff6254'});
  const shade=camps.map(g=>{
    const mesh=g.clone();mesh.name="Tent canopy";ghost.add(mesh);return mesh;
  });
  const hearth=fire.clone();hearth.visible=!landing;hearth.children.forEach(o=>{if(o.material?.isMeshBasicMaterial)o.visible=false;});ghost.add(hearth);
  const corners=[],flat=o=>new T.MeshBasicMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,...o});
  const paint=landing&&{fill:flat({opacity:.4}),open:flat({opacity:.62}),line:flat({opacity:.95}),door:flat({opacity:.92})};
  const plots=landing&&{pip:hmPlotDrawing('pip',paint),friend:hmPlotDrawing('west',paint)};
  if(landing)for(const g of Object.values(plots)){
    ghost.add(g);g.traverse(o=>{if(o.isMesh)corners.push(o);});
  }else for(const a of [-1,1])for(const b of [-1,1]){
    for(const along of [false,true]){
      const corner=new T.Mesh(box(along?.4:.065,.034,along?.065:.4),tint);
      corner.position.set(a*(along?.97:1.14),.054,b*(along?.99:.82));
    corners.push(corner);ghost.add(corner);
    }
  }
  const pieces=[];
  ghost.traverse(o=>{
    if(!o.isMesh||corners.includes(o))return;
    o.castShadow=o.receiveShadow=false;o.renderOrder=5;
    pieces.push(o);
  });
  function intersects(x,z,w,h,u,v,r){
    return Math.max(0,Math.abs(u-x)-w)**2+Math.max(0,Math.abs(v-z)-h)**2<r*r;
  }
  // Every half tile of the reserved plot must be flat, dry and inland.
  function plotFits(plot,trees){
    const y=at(plot.x,plot.z);
    for(let i=0;i<=Math.round(plot.w/.275);i++)for(let j=0;j<=8;j++){
      const u=plot.x-plot.w+i*.55,v=plot.z-plot.back+j*.55;
      if(m.wall(u,v)||Math.abs(at(u,v)-y)>.085||m.world.brook.inside(u,v,.16)||
        plan.edge(u,v)>-5||plan.bank(u,v)<1||plan.ridge&&v< -8)return false;
    }
    if(blocks.some(b=>plot.touches(b[0],b[1],b[2]+.24)&&!trees.some(t=>t.block===b)))return false;
    // Leave the square, the fishing bank and anything Pip has planted. Loose
    // finds never block a site: they move aside once the tent is kept.
    if(days&&[[...errands.centre,1.7],[0,7.6,1.9],[0,4.2,2.9],...errands.sites.filter(n=>n.water).map(n=>[...n.pos,.8]),
      ...errands.pits.map(o=>[...o.pos,.6])].some(k=>plot.touches(...k)))return false;
    // One whole tile between yards, so everyone can always walk between homes.
    if(hmPlots(plan).some(o=>hmPlotGap(o,plot)<1.09))return false;
    return !Object.entries(plan.centres).some(([k,pos])=>!plan.homes.some(h=>h.owner===k)&&plot.touches(...pos,1.65));
  }
  function fits(x,z,w,h,trees){
    const y=at(x,z);
    for(const u of [x-w,x,x+w])for(const v of [z-h,z,z+h]){
      if(m.wall(u,v)||Math.abs(at(u,v)-y)>.085||m.world.brook.inside(u,v,.16))return false;
    }
    const overlaps=(u,v,r)=>intersects(x,z,w,h,u,v,r);
    if(blocks.some(b=>overlaps(b[0],b[1],b[2]+.24)&&!trees.some(t=>t.block===b)))return false;
    if(drops.some(d=>d.g.visible&&overlaps(...d.pos,.62)))return false;
    if(plan.signs.some(([u,v])=>overlaps(u,v,.47)))return false;
    if(plan.landings.some(pos=>overlaps(...pos,1.64))||overlaps(...plan.gate,2.1))return false;
    // Keep the main trail and village doors open. Side paths may end at camp.
    for(let i=1;i<plan.lane.length;i++){
      if(segD(x,z,...plan.lane[i-1],...plan.lane[i])<w+.57)return false;
    }
    return true;
  }
  // The grass and flowers under the drawing step aside, and return exactly.
  let lawn=[];
  function showYard(plot){
    for(const restore of lawn)restore?.();
    lawn=plot?[plan.fadeGrass(plot),plan.clearPlants(plot.contains)]:[];
    if(!plot)plan.fadeGrass?.();
  }
  function positionPlot(){
    const owner=stage().owner,pos=hmPlotSnap(owner,p.x,p.z-3.3);
    if(candidate&&candidate.pos[0]===pos[0]&&candidate.pos[1]===pos[1])return;
    const plot=hmPlot(owner,pos),trees=hmPlotTrees(m,plot),valid=plotFits(plot,trees);
    showYard(plot);
    fadeTrees(false);
    candidate={pos,plot,colour,fire:pos,valid,trees:valid?trees:[]};
    fadeTrees(true);
    // Lie on the highest corner, never cut into the lawn.
    ghost.position.set(pos[0],Math.max(m.sea+.12,at(...pos),...plot.corners.map(c=>valid?at(...c):-9))+.045,pos[1]);
    plots.pip.visible=owner==='pip';plots.friend.visible=owner!=='pip';
    for(const mesh of pieces)mesh.material=valid?(mesh.geometry.attributes.color?wash:tint):invalid;
    paint.fill.color.set(valid?'#7df0a4':'#ff5b48');paint.open.color.set(valid?'#ffd45a':'#ff5b48');
    paint.line.color.set(valid?'#fffbe2':'#ffd8c9');paint.door.color.set(valid?'#fff3bd':'#ffd8c9');
    confirmTent.disabled=!valid;
  }
  function positionTent(){
    if(landing)return positionPlot();
    const x=Math.round(p.x*4)/4,z=Math.round((p.z-1.6)*4)/4;
    if(candidate&&candidate.pos[0]===x&&candidate.pos[1]===z)return;
    const pos=[x,z],y=at(x,z);
    // Only the tent can displace a trunk. The hearth still needs open ground.
    const trees=campTrees.filter(t=>intersects(x,z,1.14,1,...t.block));
    const preferred=x<6?1:-1;
    const spots=[preferred,-preferred].map(s=>[x+s*1.65,z+1.35]);
    const firePos=spots.find(([u,v])=>fits(u,v,.56,.56,trees)&&Math.abs(at(u,v)-y)<.12);
    const valid=!!firePos&&fits(x,z,1.14,1,trees)&&fits(x-1.12,z+.84,.16,.16,trees);
    fadeTrees(false);
    candidate={pos,colour,fire:firePos||spots[0],valid,trees:valid?trees:[]};
    fadeTrees(true);
    ghost.position.set(x,Math.max(m.sea+.12,y)+.025,z);
    hearth.position.set(candidate.fire[0]-x,valid?at(...candidate.fire)-y:0,1.35);
    for(const mesh of pieces)mesh.material=valid?(mesh.geometry.attributes.color?wash:tint):invalid;
    tint.color.set(valid?'#9dfabe':'#ff6752');
    confirmTent.disabled=!valid;
  }
  function beginPlacement(){
    if(pockets||reviewing||stage()?.id!=='pitch'||busy||talk||chartOpen)return;
    if(days){
      const base={pip:0,west:2,east:4}[stage().owner];
      if(colour>>1!==base>>1)colour=base;
    }
    pockets=false;approaching=null;candidate=null;showYard();
    preview=ghost.visible=true;
    shade.forEach((g,i)=>g.visible=i===colour);
    positionTent();brookSound('fabric');
  }
  function cancelPlacement(){
    showYard();fadeTrees(false);preview=ghost.visible=false;candidate=null;
  }
  function confirmPlacement(){
    if(!preview)return;
    positionTent();
    if(!candidate.valid)return;
    pending=candidate;cancelPlacement();
    const [x,z]=pending.pos;
    if(landing){
      const {soil,contains}=pending.plot;
      pending.restore=[plan.clearSite(x,z,soil,contains),m.clearTurf?.(soil),plan.clearPlants(contains)];
    }
    for(const tree of pending.trees)tree.g.visible=false;
    // Keep the templates free of the camera cutaway shader installed on
    // confirmation. Each neighbour needs an independent instance.
    const g=pending.model=landing?camps[colour].clone():camps[colour];
    g.name='Pitched tent';place(g,pending.pos);g.visible=false;
    pip.rotation.y=Math.atan2(x-p.x,z-p.z);
    busy={id:'pitch',n:{pos:pending.pos,kind:'tent'},time:0,duration:5.4,distance:distance(pending.pos),
      gesture:'cloth',impact:5.4*.36,beats:4,period:5.4*.16};
  }
  // Loose finds on a reserved plot move to the nearest open ground outside it.
  function clearPlots(){
    for(const d of drops)if(hmOnPlot(plan,...d.pos,.35)){
      const dry=(u,v)=>!m.wall(u,v)&&Math.abs(at(u,v)-at(...d.pos))<.3&&plan.bank(u,v)>1&&plan.edge(u,v)<-5&&!hmOnPlot(plan,u,v,.5)&&
        blocks.every(([a,b,r])=>Math.hypot(u-a,v-b)>r+.6)&&drops.every(o=>o===d||Math.hypot(u-o.pos[0],v-o.pos[1])>1.2);
      d.pos=errands?.outside(...d.pos)||hmNearest(...d.pos,dry)||d.pos;
      d.g.position.set(d.pos[0],at(...d.pos),d.pos[1]);d.g.visible=!d.taken;
      // Short grass around it keeps the moved find in plain view.
      if(!d.taken)plan.mow(...d.pos,.8);
    }
    plan.packSnow?.(drops.map(d=>d.pos));
    errands?.settle();
  }
  function reviewTent(keep){
    if(!reviewing)return;
    reviewing=false;
    if(pb.userData.head)pb.userData.head.rotation.set(0,0,0,'XYZ');
    const g=pending.model;
    if(!keep){
      scene.remove(g);
      for(const restore of pending.restore||[])restore?.();
      for(const tree of pending.trees)tree.g.visible=true;
      pending=null;brookSound('fabric');
      return;
    }
    if(!landing)for(const tree of pending.trees){
      scene.remove(tree.g);
      blocks.splice(blocks.indexOf(tree.block),1);
      m.trees.splice(m.trees.indexOf(tree),1);
    }
    camp={pos:pending.pos,fire:pending.fire,colour};pending=null;
    const [x,z]=camp.pos;
    if(landing){
      hmSettlePlot({plan,m,blocks,craft,place,scene},{owner:stage().owner,pos:camp.pos,colour},g,
        {avoid:[...drops.filter(d=>!d.taken),...errands?.sites||[],...errands?.pits||[]].filter(o=>!o.tree||o.kind==='apple').map(o=>o.pos)});
      for(const d of drops)if((!d.taken||days)&&plan.height(...d.pos)<.2)d.g.visible=!d.taken;
      clearPlots();
      owned.delete('tent');active=owned.has('blade')?'blade':null;
      if(days)complete(stage(),false);else advance();brookSound('morning');plan.walk(0,p,true);return;
    }
    const inCamp=(u,v)=>Math.abs(u-x)<1.17&&Math.abs(v-z)<1.04||Math.hypot(u-camp.fire[0],v-camp.fire[1])<.64;
    m.clearTurf?.(inCamp);
    plan.clearPlants(inCamp);
    finish({n:{pos:camp.pos}});
  }
  function doors(){
    const entries=plan.homes.map(({owner,pos:[x,z]})=>({owner,door:true,kind:'door',pos:hmPlot(owner,[x,z]).door,post:plan.posts?.[owner]||[x-1.7,z+2.1]}));
    if(plan.office)entries.push({owner:'host',door:true,kind:'door',pos:plan.host,post:plan.post});
    return entries;
  }
  // 'Sender · text'. Letters change with the chapter and Pip's own letter
  // repeats the goal.
  function mail(owner){
    if(owner==='pip')return 'Till '+morningName+' · '+guidance();
    const late=wallet.lesson>2;
    return {west:'Rut · '+(late?'Jag är ute och läser. Ät gärna en kaka! Oj, det var visst den sista. Hälsningar Rut':
        'Jag läser under trädet. Kom gärna förbi! Ta med dina öron. Hälsningar Rut'),
      east:'Tage · '+(late?'Konsert i kväll! Biljetten kostar ingenting. Öronproppar kostar ett mynt. Hälsningar Tage':
        'Jag övar på en ny sång. Den går så här: kvack, kvack! Hälsningar Tage'),
      host:'Borgmästaren · Välkommen in! Här bygger du verktyg vid bänken och handlar i Öboden. Torka tassarna! Hälsningar borgmästaren'}[owner];
  }
  function mailScene(owner){
    return owner==='pip'?leadScene():{west:['book','heart'],east:['note','heart'],host:['canvas','heart']}[owner];
  }
  function needsCraft(){
    return days&&['rod','net'].includes(stage()?.tool)&&!owned.has(stage().tool);
  }
  function materials(){
    return islandRecipes[stage().tool];
  }
  // What the fire still needs from the bag, beyond earlier deliveries.
  const missing=k=>tale.missing(stage(),k);
  // The single next step as pictures. Counts are only for things to gather.
  function leadScene(){
    const job=stage();
    if(needsCraft()){
      const cost=materials(),list=Object.entries(cost);
      return list.some(([k,n])=>bag[k]<n)?[...list.map(([k,n])=>Math.min(n,bag[k])+'/'+n+' '+k),'>',job.tool]:['canvas','>',job.tool];
    }
    if(job.kind==='shop')return !islandOldVoices&&tale.hints.shopped?.()?['door']:['canvas','>','coin'];
    if(job.id==='speak')return tale.meeting()?['west','east']:job.actor==='host'&&plan.office?['canvas','>','host']:[job.actor];
    if(job.id==='pitch')return ['tent'];
    if(job.id==='rest')return ['tent','>',market?.hasBed?'rest':'bed'];
    if(job.id!=='work')return [];
    if(job.kind==='fire')return [...Object.entries(job.cost).map(([k,n])=>n-Math.max(0,missing(k))+'/'+n+' '+k),'>','fire'];
    if(job.replies||job.target&&job.source==='inventory'||job.kind==='apple')return islandDraftScene(tale,job);
    if(!islandOldVoices&&['sow','grow','seed'].includes(job.kind))return {dig:['shovel','>','dig'],sow:['seed','>','dig'],grow:['can','>','flower'],tree:['axe','>','tree'],seed:['seed','>','tree']}[tale.hints.site(job.kind)];
    if(job.kind==='dinner')return ['apple','>','fire'];
    return [...(job.tool?[job.tool,'>']:[]),job.kind==='seed'?'tree':job.kind==='sow'?'dig':job.kind==='grow'?'flower':job.kind];
  }
  const toolNames={rod:'fiskespöet',shovel:'spaden',seed:'fröna',can:'vattenkannan',axe:'yxan',pick:'hackan',net:'håven',blade:'macheten'};
  const called={west:'Rut',east:'Tage',host:'borgmästaren'};
  // One written instruction that always matches the pictured lead: what to
  // do now, with which tool and where. Residents repeat it on request.
  function guidance(){
    const job=stage();
    if(!islandOldVoices&&job.id==='work'&&!job.replies&&!job.beat){
      const action=tale.next(job);
      if(action)return action.tip+toolHint(job);
    }
    if(needsCraft()){
      const cost=materials(),net=job.tool==='net';
      if(!ready({cost}))return net?'Plocka upp en gren och en sten från marken.':'Plocka upp två grenar från marken.';
      return 'Gå in i verkstaden på torget. Bygg '+(net?'en håv':'ett fiskespö')+' vid bänken.';
    }
    if(tale.meeting())return 'Välj vem du vill hjälpa först. Rut är i väster och Tage är i öster.';
    if(job.id==='speak')return job.tip||(job.actor==='host'?'Gå tillbaka till borgmästaren på torget.':
      'Gå till '+called[job.actor]+' i '+(job.actor==='west'?'väster':'öster')+'. Följ pilen!');
    if(job.id==='rest'){
      const spare=market.goods.some(k=>k!=='bed'&&k!=='goldRod'&&!market.furniture.has(k));
      if(!market.hasBed)return 'Gå in i ditt tält. Ställ upp sängen och sov.';
      return spare?'Ställ din nya sak hemma. Sov sedan när du vill.':job.tip;
    }
    if(job.id==='favour'){
      const offer=tale.state.offers[tale.state.pin];
      if(tale.offerReady(offer))return islandHandoffHint(offer);
      if(!islandOldVoices&&job.kind==='shell'&&tale.hints.beachEmpty?.())return tale.locationHint(job);
      if(!islandOldVoices&&['grow','seed'].includes(job.kind))return tale.next(job).tip+toolHint(job);
    }else if(job.id!=='work')return job.tip;
    if(job.kind==='fire'&&missing('wood')<=0&&missing('stone')<=0)return 'Nu har du allt! Gå till eldstaden på torget och bygg brasan.';
    if((job.kind==='sow'||job.kind==='grow'&&job.id==='work')&&!errands.find(job.kind).length)return 'Gräv en ny grop i gräset med spaden. Så ett frö i den.';
    return job.tip+toolHint(job);
  }
  function toolHint(job){
    // A favour like growing a flower changes tool along the way.
    // Mention the backpack once Pip is close enough to need it.
    const near=dayTargets(job).find(n=>distance(n.pos)<5);
    const tool=(job.kind==='grow'||job.kind==='sow')&&!errands.find(job.kind).length?'shovel':near?.tool;
    return (tool&&owned.has(tool)&&active!==tool?' Välj '+toolNames[tool]+' i ryggsäcken.':'');
  }
  function chat(who,offer){
    return islandConversation(tale,who,{
      wallet,season,offer,market,leadScene,favourScene,guidance,toolHint,
      homeless:who!=='host'&&!plan.homes.some(h=>h.owner===who),
      rain:raining()&&!market?.visit,evening:state.clock/DAY>.68&&state.clock/DAY<.95
    });
  }
  // Favour steps can change tool midway, such as dig, sow and water.
  function favourScene(){
    const job=stage();
    if(job.id!=='favour')return [];
    const offer=tale.state.offers[tale.state.pin];
    if(tale.offerReady(offer))return [offer.kind,'>',offer.actor];
    if(job.kind==='grow'){
      const n=errands.find('grow')[0];
      return n?[n.tool,'>','flower']:['shovel','>','flower'];
    }
    if(job.kind==='seed')return errands.holes.length?['seed','>','tree']:['axe','>','tree'];
    return job.tool?[job.tool,'>',job.kind]:[];
  }
  function equip(k){owned.add(k);active=k;}
  // The ledger changes once, before any animation. Only the displayed total
  // waits for the coins, so interrupting a flight can never lose a payment.
  const basketMode=new URLSearchParams(location.search).get('basket')!=='previous';
  let payout=null;
  function balance(){return payout?.shown??wallet.coins;}
  function sendIcon(k,x,y,target,delay,land){
    const box=target.getBoundingClientRect();
    if(!box.width||reduced||!target.animate){land?.();return;}
    const endX=box.left+box.width/2,endY=box.top+box.height/2;
    const token=document.createElement('div');token.className='morningToken';
    token.innerHTML=pack.icons[k];document.body.appendChild(token);
    const at=(a,b,s)=>'translate3d('+(a-21)+'px,'+(b-21)+'px,0) scale('+s+')';
    const flight=token.animate([{transform:at(x,y,.54),opacity:0},
      {transform:at(x,y-24,1.18),opacity:1,offset:.21},
      {transform:at(x+(endX-x)*.43,Math.max(28,(y+endY)/2-68),1),offset:.61},
      {transform:at(endX,endY,.54)}],{delay,duration:540,easing:'ease-in',fill:'both'});
    flight.onfinish=flight.oncancel=()=>{token.remove();land?.();};
  }
  function pickupFlight(k,count=1){
    recipeBook?.receive('discovery',k);
    if(!days||!basketMode||reduced)return;
    requestAnimationFrame(()=>{
      if(backpack.hidden)return;
      point.set(p.x,p.y+1,p.z).project(cam);
      const x=(1+point.x)*innerWidth/2,y=(1-point.y)*innerHeight/2;
      for(let i=0;i<count;i++)sendIcon(k,x+34*(i-(count-1)/2),y,backpack,i*140,
        i===count-1?()=>backpack.animate?.([{scale:1},{scale:1.16},{scale:1}],220):null);
    });
  }
  function earn(coins,source){
    wallet.coins+=coins;wallet.paid=coins;wallet.flash=2.2;
    brookSound('basket');
    if(!basketMode||reduced){if(source)source.target.textContent=wallet.coins;return;}
    const ticket=payout={shown:wallet.coins-coins},total=wallet.coins;
    const launch=()=>{
      if(ticket!==payout)return;
      const target=source?source.target:hud.querySelector('.coinTotal');
      if(!target||!target.getBoundingClientRect().width){payout=null;return;}
      point.set(p.x,p.y+2.1,p.z).project(cam);
      const x=source?.x??(1+point.x)*innerWidth/2,y=source?.y??Math.max(125,(1-point.y)*innerHeight/2);
      const count=Math.min(6,coins);
      for(let i=1;i<=count;i++)sendIcon('coin',x+18*(i-(count+1)/2),y,target,(i-1)*95,()=>{
        if(ticket!==payout)return;
        ticket.shown=total-coins+Math.round(coins*i/count);
        if(source&&target.isConnected)target.textContent=ticket.shown;
        if(i===count){
          payout=null;brookSound('coins');
          target.parentElement?.animate?.([{scale:1},{scale:1.13},{scale:1}],240);
        }
      });
    };
    if(source)launch();
    // Wait for the dialogue camera to return and Pip to raise the coin.
    else ticket.launch=launch;
  }
  function claim(offer){
    const coins=tale.claim(offer,bag);
    if(!coins)return;
    earn(coins);busy=morningReceipt('coin');brookSound('morning');
    view.shout(offer.actor,offer.slot?'Oj, så fint! Tack, '+morningName+'! Här får du '+coins+' mynt.':'Precis vad jag behövde! Här får du '+coins+' mynt.',[offer.kind,'heart']);
    brief();
  }
  function complete(job,inside=true){
    if(job.gathering){tale.settle(job,season);return;}
    if(tale?.accept(job)){brief();return;}
    if(tale){
      if(!tale.canFinish(job))return;
    }else{
      // The picture-only landing shares this handoff but has no chapter engine.
      if(job!==stage())return;
      if(job.pay)earn(job.pay);
      for(const [k,count] of Object.entries(job.take||{}))bag[k]-=count;
    }
    if(job.reward&&!owned.has(job.reward)){
      if(!inside){
        busy=morningReceipt(job.reward);
        brookSound('morning');return;
      }
      equip(job.reward);
    }
    const coins=wallet.coins;
    advance();brookSound('chirp');
    if((job.pay||wallet.coins>coins)&&!inside)busy=morningReceipt('coin');
  }
  // Set the scene for the current step. A friend who just worked beside Pip
  // stays on the spot for the handover instead of running off.
  function brief(){
    const {help,look}=plan,job=stage();
    errands.start(job);
    if(!job.stay)return;
    if(help?.[job.actor])plan.help[job.actor]=help[job.actor];
    if(look?.[job.actor])plan.look[job.actor]=look[job.actor];
  }
  function advance(){
    if(!days){index++;return;}
    const {after,recipe}=stage();
    if(tale.advance()&&recipe)recipeBook.grant(recipe,'quest');
    recipeBook.sync();brief();
    if(after)view.shout(after.actor,after.line,after.scene);
  }
  const person=k=>({kind:k,pos:plan[k]});
  // Every place that moves the guided step forward. The marker, map and
  // action button share this list.
  function dayTargets(job){
    const office=()=>doors().filter(d=>d.owner==='host');
    const gather=need=>drops.filter(d=>!d.taken&&need(d.kind)>0);
    if(needsCraft()){
      const cost=materials();
      return ready({cost})?office():gather(k=>(cost[k]||0)-bag[k]);
    }
    switch(job.id){
      case 'speak':
        if(job.auto)return [];
        if(tale.meeting())return [person('west'),person('east')];
        return job.actor==='host'&&plan.office?office():[person(job.actor)];
      case 'rest':return doors().filter(d=>d.owner==='pip');
      case 'favour':{
        const offer=tale.state.offers[tale.state.pin];
        if(tale.offerReady(offer))return [person(offer.actor)];
        return ['wood','stone'].includes(job.kind)?gather(k=>k===job.kind):errands.find(job.kind);
      }
      case 'work':
        if(job.kind==='wood'||job.kind==='stone')return gather(k=>k===job.kind);
        if(job.kind==='shop')return office();
        if(job.kind==='fire'&&(missing('wood')>0||missing('stone')>0))return gather(missing);
        return errands.find(job.kind);
    }
    return [];
  }
  function targets(){
    const job=stage();
    if(!job)return [];
    if(days)return dayTargets(job);
    if(plan.office&&job.actor==='host')return doors().filter(d=>d.owner==='host');
    if(job.actor)return [{kind:job.actor,pos:plan[job.actor]}];
    switch(job.id){
      case 'pitch':return [];
      case 'light':return [{pos:camp.fire,kind:'fire'}];
      case 'fell':return [{pos:plan.gate,kind:'axe'}];
      case 'find':return [{pos:plan.chest,kind:'find'}];
      case 'home':return [{pos:camp.pos,kind:'home'}];
    }
  }
  // The carpenter can ask for branches on the outward journey. There is
  // no need to visit twice just to accept a request, or collect in order.
  function localAction(list){
    if(plan.travel){
      const hidden=!!(busy||talk||pockets||chartOpen||preview);
      const fixed=!hidden&&routes?.aim();
      const site=incline?.aim(active,hidden),crossing=travel?.aim(active,hidden||!!fixed);
      if(fixed)return fixed;
      return site||crossing||(!hidden&&harvest?.aim(active))||null;
    }
    if(landing){
      const soil=errands?.gardenAction(active,p,pip.rotation.y);
      // A matching bed takes precedence over pickups, chat and tool hints.
      if(soil?.kind==='grow'||soil?.kind==='sow')return soil;
      const near=(days?list.slice().sort((a,b)=>distance(a.pos)-distance(b.pos)):list).find(n=>!n.g&&distance(n.pos)<=1.65);
      if(near)return near;
      // A friend standing next to the requested find should not intercept
      // the action button. Their own Prata bubble still starts a conversation.
      if(days){
        const find=list.find(n=>n.g&&!n.taken&&distance(n.pos)<1.23);
        if(find)return find;
      }
      // Everyone is always up for a chat, also while Pip carries a tent.
      const friend=days&&['west','east','host'].find(k=>(k!=='host'||!plan.office)&&distance(plan[k])<=1.65);
      if(days&&stage().id!=='pitch'){
        if(friend&&friend!=='host'&&tale.offerFor(friend))return person(friend);
        const door=doors().find(d=>distance(d.pos)<.86);
        if(door)return door;
        const post=doors().find(d=>distance(d.post)<.81);
        if(post)return {kind:'mail',owner:post.owner,pos:post.post};
        if(stage().kind==='fire'&&errands.canStoke()&&distance(errands.centre)<1.65)return errands.find('fire')[0];
        if(friend)return person(friend);
        // The world is always open. Holding the right tool wins over a hint
        // to swap, and digging with a garden tool is never interrupted.
        const near=errands.sites.filter(n=>!n.done&&errands.canReach(n)&&n.prop?.visible!==false&&!['fire','dinner','canvas'].includes(n.kind)&&
          (!n.tool||owned.has(n.tool))&&(n.kind!=='bug'||active==='net')&&distance(n.pos)<(n.kind==='bug'?1.74:1.55))
          .sort((a,b)=>(b.tool===active)-(a.tool===active)||distance(a.pos)-distance(b.pos)||(b.castDistance||0)-(a.castDistance||0))[0];
        if(near&&(!near.tool||near.tool===active||!soil))return near;
      }else if(friend)return person(friend);
      const drop=drops.find(d=>!d.taken&&d.g.visible&&distance(d.pos)<1.23);
      if(drop)return drop;
      if(soil)return soil;
      if(!owned.has('blade')||p.y<.46)return null;
      if(rushes&&zoneSeason==='winter')return null;
      const x=p.x+Math.sin(pip.rotation.y)*.87,z=p.z+Math.cos(pip.rotation.y)*.87;
      if(plan.height(x,z)>.2||plan.height(p.x,p.z)>.2)return {kind:'blade',pos:[x,z]};
      return null;
    }
    if(hits>=3){
      const i=plan.landings.findIndex(pos=>distance(pos)<1.44);
      if(i>=0)return {kind:'vault',pos:plan.landings[i],i};
    }
    if(owned.has('pick')&&bed.tool&&distance(bed.pos)<1.38)return {kind:bed.tool,pos:bed.pos,bed:true};
    const first=list[0];
    if(!stage())return null;
    if(first&&distance(first.pos)<=1.65)return first;
    if(stage().id!=='hello'&&story.indexOf(trade)>=index&&distance(plan.smith)<=1.65)return {kind:'smith',pos:plan.smith};
    return drops.find(d=>d.g.visible&&distance(d.pos)<1.23&&
      story.slice(index).some(job=>job.cost?.[d.kind]>bag[d.kind]));
  }
  function finish(b){
    if(b.n.bed){
      if(b.id==='pick'){
        const patch=(x,z)=>Math.hypot(x-bed.pos[0],z-bed.pos[1])<.62;
        m.clearTurf?.(patch);plan.clearPlants(patch);
      }
      bed.finish();brookSound(bed.tool?'lift':'morning');return;
    }
    const job=b.gift?trade:stage(),n=b.n;
    if(n.g){
      n.g.visible=false;n.taken=true;
      if(rushes)rushes(m.world.yard.wild,true);
      bag[n.kind]++;tale?.event(n.kind);pickupFlight(n.kind);brookSound('basket');return;
    }
    if(job.cost){
      for(const k of Object.keys(job.cost))bag[k]-=job.cost[k];
    }
    switch(job.id){
      case 'hello':owned.add('tent');active='tent';break;
      case 'trade':owned.add('axe');active='axe';break;
      case 'find':
        for(const k of ['pick','shovel','can'])owned.add(k);
        bed.open();openPack();break;
      case 'pitch':
        owned.delete('tent');if(active==='tent')active=owned.has('axe')?'axe':null;
        m.buildings.add(camps[colour]);blocks.push([...n.pos,.91]);place(fire,camp.fire,.42);flame.visible=false;break;
      case 'light':flame.visible=true;break;
      case 'fell':
        if(++hits<3)return;
        owned.add('pole');active='pole';
        log.visible=false;
        for(const block of barrier)blocks.splice(blocks.indexOf(block),1);
        break;
      case 'home':lamp.visible=true;lamp.scale.setScalar(1);place(lamp,[n.pos[0]-1.12,n.pos[1]+.84]);break;
    }
    quiet=job.reward||job.id==='light'||job.id==='pitch'?1.65:.35;
    if(job===trade)accepted=false;
    // A player who explores first may already have the axe before pitching.
    if(job!==stage())story.splice(story.indexOf(job),1);
    else index++;
    brookSound(job.reward||!stage()?'morning':'lift');
  }
  function hold(down,chosen){
    if(market?.visit)return;
    if(down&&riverFrame?.throwing())return;
    if(down&&busy?.fishing){riverPull(busy.fishing);return;}
    held=down;
    if(plan.lineup||!down||busy||reviewing)return;
    if(state.sound&&window.navigator?.userActivation?.isActive)Snd.init();
    approaching=null;
    if(chartOpen){chart.onclick();return;}
    if(preview){confirmPlacement();return;}
    if(pockets){closePack();return;}
    if(talk){
      if(talk.writer?.finish())return;
      const {job,n}=talk;
      bubble.dataset.card='';
      if(talk.group&&supperProps){
        people.west.remove(supperProps.west);people.east.remove(supperProps.east);
      }
      talk=null;
      if(landing){
        if(job.claim){if(job.ready)claim(job.claim);}
        else if(!job.tipOnly)complete(job,false);
        return;
      }
      if(job===trade){
        accepted=true;
        if(!ready(trade)){brookSound('chirp');return;}
        busy={id:'trade',n,time:0,duration:2.45,gift:true};
      }else if(job.id==='hello')finish({n});
      return;
    }
    const n=chosen||localAction(targets());
    if(!n)return;
    if(n.kind==='fish'&&active==='bait'&&riverFrame?.use(n))return;
    if(n.pickTravel){
      n.prop.visible=false;
      busy={id:'receive',item:n.kind,yaw:pip.rotation.y,time:0,duration:reduced?.2:1.04,pickTravel:true};return;
    }
    if(n.site&&n.kind==='incline'&&incline){
      if(!owned.has('incline')||active!=='incline')return;
      const site=incline.build(n);
      if(site)busy={id:'incline',site,time:0,duration:reduced?.2:.94};
      return;
    }
    if(n.crossing){
      const fitting=n.fixed&&!n.fixed.model;
      if(fitting){
        routes.install(n.fixed);n.fixed.model.scale.setScalar(.01);
      }
      busy={id:'crossing',n,start:p.clone(),pup:dog.g.position.clone(),time:0,bound:0,fitting,setup:fitting&&!reduced?.23:0,
        duration:reduced?.38:n.kind==='pole'?1.46:n.fixed?(fitting?2.65:2.04):2.86};return;
    }
    const required=n.tool?n.tool:n.kind==='blade'?'blade':n.kind==='vault'?'pole':n.kind==='axe'||n.bed?n.kind:null;
    if(required&&active!==required){openPack(required);return;}
    if(n.kind==='vault'){
      busy={id:'vault',n,start:p.clone(),pup:dog.g.position.clone(),time:0,duration:1.35};return;
    }
    const d=distance(n.pos);
    const [x,z]=n.pos;
    pip.rotation.y=Math.atan2(x-p.x,z-p.z);
    if(n.harvest){busy=harvest.begin(n);return;}
    if(n.door){enterDoor(n);return;}
    if(days&&(people[n.kind]||n.kind==='mail')){talkTo(n);return;}
    if(n.errand){busy=errands.begin(n);return;}
    if(n.kind==='blade'){
      if(journal&&!cuts.some(([u,v])=>Math.abs(u-x)<.01&&Math.abs(v-z)<.01))cuts.push([x,z]);
      busy={id:'mow',n,time:0,duration:.88,gather:'sickle',distance:d,contact:.54,
        sweep:plan.beginSweep(x,z,pip.rotation.y)};return;
    }
    if(n.bed){
      const id=n.kind,duration=id==='can'?2.4:id==='pick'?1.34:1.9;
      busy={id,n,time:0,duration,distance:d,gather:id==='pick'?'pick':null,low:true,
        contact:.69,gesture:id==='can'?'water':'dig',impact:duration*.36,beats:1,period:duration*.64};
      return;
    }
    const job=stage(),id=n.g?'pickup':job.id,axe=id==='fell';
    if(people[n.kind]||(!n.g&&job.cost&&!ready(job))){
      if(landing&&job.reward==='tent')colour=job.actor==='west'?2:job.actor==='east'?4:0;
      talk={job:n.kind==='smith'?trade:job,n};
      brookSound('chirp');return;
    }
    const gather=axe?'axe':n.g?'hand':null;
    const duration=axe?1.14:gather?(landing&&!morningPrevious?morningPickupTime:landing?.48:.96):id==='light'?2.4:1.45;
    busy={id,n,time:0,duration,distance:d,gather,contact:axe?.71:.6,low:true,
      gesture:'cloth',impact:duration*.36,beats:4,period:duration*.16};
  }
  function talkTo(n){
    const who=n.kind;
    tale.choose(who);
    const job=stage(),offer=tale.offerFor(who);
    let next;
    if(who==='mail')recipeBook.receive('mail',n.owner);
    if(who==='mail')next={actor:null,face:n.owner==='pip'?'mail':n.owner,title:n.owner==='pip'?'Brev till dig':'Brev från '+called[n.owner],
      lines:[mail(n.owner).split(' · ')[1]],scene:mailScene(n.owner),tipOnly:true};
    else if(job.actor===who){
      if(job.reward==='tent')colour={host:0,west:2,east:4}[who];
      next=job;
    }else next=chat(who,offer);
    talk={job:next,n:{...n,pos:n.pos.slice()}};
    if(plan.film&&next.joke==='wobble'){
      const [x,z]=n.pos,yaw=Math.atan2(x-p.x,z-p.z);
      talk.side=yaw>0?1:-1;
      // The pup walks to Pip's outer shoulder instead of being clipped by
      // the portrait frame. Stay on the open plaza beside the greeter.
      talk.pup=[p.x-.79*Math.sin(yaw)-.27*talk.side*Math.cos(yaw),p.z-.79*Math.cos(yaw)+.27*talk.side*Math.sin(yaw)];
    }
    brookSound('chirp');
  }
  // Leave without handing anything over.
  function later(){
    if(!talk?.job.claim)return;
    talk=null;bubble.dataset.card='';held=false;
  }
  function enterDoor(n){
    pip.rotation.y=Math.PI;
    const walk=reduced?null:hmDoorwalk(shelterOf(n.owner),stepUp(n.owner),at);
    busy={id:'enter',n,time:0,duration:reduced?.05:walk?hmEnterTime.iris+1:.54,from:p.clone(),walk};
    if(busy.walk)walk.step=new T.Vector3(n.pos[0],at(n.pos[0],n.pos[1]+.65),n.pos[1]+.65);
  }
  const stepUp=owner=>owner==='pip'&&market.house.level?.3:owner==='host'&&plan.festival?.24:0;
  const shelterOf=owner=>owner==='host'?plan.hall:plan.shelters?.[owner];
  // Coming home from a room: the door opens, Pip steps out and it shuts again.
  // A workshop opened from the bag has no door behind Pip, only the circle.
  function stepOut(owner){
    const n=doors().find(d=>d.owner===owner);
    const walk=n&&distance([n.pos[0],n.pos[1]+.65])<.8?hmDoorwalk(shelterOf(owner),stepUp(owner),at):null;
    if(!busy&&walk){
      busy={id:'exit',n,walk,time:0,duration:hmExitTime.all,to:p.clone()};
      walk.step=busy.to;pip.rotation.y=0;walk.exit(p,busy);
    }
  }
  // Let the player move or start the next action as soon as the item is theirs.
  // Recovery is cosmetic and must never commit a second inventory change.
  let recovery=null;
  function animate(dt){
    const b=busy,id=b.id,phase=Math.min(1,(b.time+=dt)/b.duration);
    const pickup=id==='pickup'&&landing&&!morningPrevious;
    const u=b.fishing?riverAdvance(b.fishing,dt):pickup?morningPickupPhase(phase):phase;
    if(id==='magic'){if(magic.pose(b,u))busy=null;return;}
    if(id==='exit'){
      strideStep(dt,b.walk.exit(p,b));
      if(phase===1){b.walk.rest();busy=null;}
      return;
    }
    if(id==='enter'&&b.walk){
      strideStep(dt,b.walk.enter(p,b));b.walk.reach(b);
      if(b.time>hmEnterTime.iris&&!b.shut){
        b.shut=true;
        hmIris.close(()=>hmPipOn(cam),()=>{
          if(busy===b){
            b.walk.rest();
            p.set(b.n.pos[0],at(b.n.pos[0],b.n.pos[1]+.65),b.n.pos[1]+.65);
            busy=null;market.enter(b.n);
          }
          hmIris.open(market.spot);
        });
      }
      return;
    }
    if(id==='enter'){
      p.x=b.from.x+(b.n.pos[0]-b.from.x)*u;
      p.z=b.from.z+(b.n.pos[1]-.86-b.from.z)*u;
      strideStep(dt,true);
      if(u===1){
        p.set(b.n.pos[0],at(b.n.pos[0],b.n.pos[1]+.65),b.n.pos[1]+.65);
        busy=null;market.enter(b.n);
      }
      return;
    }
    if(id==='errand'){
      if(errands.pose(b,u)){
        if(!b.fishing&&['apple','shell','fish','bug','fossil','scrap'].includes(b.n.kind))pickupFlight(b.n.kind);
        if(b.gather==='hand'&&u<1)recovery=b;
        busy=null;
      }
      return;
    }
    if(id==='grove'){if(grove.pose(b,u))busy=null;return;}
    if(id==='harvest'){
      if(harvest.pose(b,u)){
        busy=null;
        if(b.reward){pickupFlight(b.reward,b.n.rule.amount);benchDirty=true;}
      }
      return;
    }
    if(id==='incline'){
      incline.animate(b.site,u);
      if(u===1){owned.delete('incline');active=null;busy=null;}
      return;
    }
    if(id==='crossing'){
      if(b.fitting){
        const f=reduced?1:Math.min(1,u/b.setup);
        travel.fit(b.n.fixed,f);
        if(f===1){routes.finish(b.n.fixed);b.fitting=false;brookSound('basket');}
        if(f<1)return;
      }
      travel.pose(b,(u-b.setup)/(1-b.setup));
      if(u===1){busy=null;brookSound('grassStep');}
      return;
    }
    if(id==='vault'){vault(b,u);return;}
    if(id==='receive'){
      const raise=landingPose(b,u);
      if(b.item==='tent'&&arm){
        if(!reduced){
          arm.g.rotation.z-=.34*(1-raise);
          arm.bend(-.12-.05*raise,-.65+.37*raise,-.54+.38*raise);
        }
        showRoll(raise,0);
      }else if(u<1)awards.show(b.item,raise);
      if(u===1){
        if(b.item!=='coin'){
          equip(b.item);
          if(b.pickTravel)pip.rotation.y=b.yaw;
          else advance();
        }
        quiet=.35;busy=null;
      }
      return;
    }
    if(id==='mow'){
      if(!reduced&&PIP2.refs?.active&&arm)strideSweep(PIP2.refs,b,u,arm,gear.blade);
      if(!b.hit&&u>=b.contact){b.hit=true;brookSound('sickle');}
      if(!b.cut&&u>=(reduced?b.contact:b.contact-.24)){
        b.cut=b.sweep(reduced?1:u,b.contact);
        for(const d of drops)if(!d.taken&&!d.g.visible&&plan.height(...d.pos)<.2)d.g.visible=true;
      }
      if(u===1)busy=null;
      return;
    }
    if(!b.hit&&u>=(b.gather?b.contact:.36)){
      if(pickup){
        if(!reduced&&PIP2.refs?.active&&arm)strideGather(PIP2.refs,b,u,arm,null);
        finish(b);recovery=b;busy=null;return;
      }
      b.hit=true;brookSound(b.n.bed?(id==='can'?'water':id==='shovel'?'dig':'pick'):b.gather==='axe'?'chop':b.gather?'lift':id==='pitch'?'fabric':'chirp');
    }
    if(!b.gift&&!reduced&&PIP2.refs?.active&&arm){
      if(b.gather)strideGather(PIP2.refs,b,u,arm,TOOL[b.gather]);
      else strideWork(PIP2.refs,b,u,null,arm,id==='shovel'?TOOL.shovel:null);
    }
    if(b.n.bed)bed.pose(b,u);
    if(id==='light'&&u>.55){
      flame.visible=true;flame.scale.setScalar(smooth(.55,.93,u));
    }
    if(id==='pitch'){
      const g=pending.model;g.visible=true;
      g.children.forEach((part,i)=>{
        const start=i/g.children.length;
        const t=smooth(start,start+1/g.children.length,u);
        part.visible=t>0;part.scale.y=Math.max(.001,t);
        // Unfold the roof from the eaves once the wall is standing.
        if(part.userData.eaves)part.position.y=part.userData.eaves*(1-part.scale.y);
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
    if(id==='fell'&&hits===2&&u>.72){
      const k=smooth(.72,1,u);
      pole.visible=true;pole.position.copy(log.position);
      pole.position.x-=1.5*(1-k);pole.position.y+=.36+.38*k;
      pole.rotation.set(0,0,-1.57*(1-k));
    }
    if(u===1){
      if(id==='fell'&&hits===2){
        pole.visible=false;brookSound('morning');
      }
      if(id==='pitch'){
        reviewing=true;turnTime=gaze=choice=0;aim=1;
        startYaw=pip.rotation.y;
      }
      else finish(b);
      busy=null;TOOL.axe.visible=false;
      if(held&&id==='fell'&&hits<3)hold(true);
    }
  }

  bar.classList.add('morningBar');
  const action=control('Håll inne','',()=>{});action.className='yardAction';
  if(travel)bar.style.left='76%';
  if(plan.routes)bar.style.bottom='calc(86px + env(safe-area-inset-bottom))';
  action.onpointerdown=e=>{
    e.preventDefault();action.setPointerCapture(e.pointerId);
    hold(true);
  };
  action.onlostpointercapture=action.onpointerup=action.onpointercancel=()=>hold(false);
  const hud=document.createElement('div');hud.className='brookUI morning';document.body.appendChild(hud);
  const seaside=days&&new URLSearchParams(location.search).get('ui')!=='previous';
  if(seaside){hud.classList.add('seaside');bar.classList.add('seaside');}
  const prize=document.createElement('div');prize.className='landingPrize';prize.hidden=true;hud.appendChild(prize);
  const bubble=document.createElement('button');hud.appendChild(bubble);
  let bubbleWidth=0,bubbleHeight=0,bubbleViewport='';
  // Re-measure after font loading or rotation, never between position writes.
  document.fonts?.ready?.then(()=>{bubbleWidth=0;});
  bubble.className='speech';bubble.hidden=true;
  const chart=document.createElement('button');hud.appendChild(chart);
  const mapLabel=landing?'Visa kartan':'Visa stigen';
  chart.className='trailMap';chart.textContent='🗺️';chart.setAttribute('aria-label',mapLabel);
  chart.onclick=()=>{
    if(riverFrame?.throwing())return;
    closePack();chartOpen=!chartOpen;
    approaching=null;
    chart.innerHTML=chartOpen?morningChart(plan,p,camp,landing?stage():stage()?.id,hits>=3,seaside?pack.icons:null):seaside?pack.icons.atlas:'🗺️';
    if(chartOpen&&seaside)chart.innerHTML+='<span aria-hidden="true">✕</span>';
    chart.className=chartOpen?'trailMap expanded':'trailMap';
    chart.setAttribute('aria-label',chartOpen?'Stäng kartan':mapLabel);
  };
  function greet(pos){
    const who=days&&['west','east','host'].find(k=>plan[k]===pos);
    hold(true,who?person(who):null);hold(false);
  }
  bubble.onclick=()=>{
    if(talk){if(seaside&&talk.writer?.reply)return;hold(true);hold(false);return;}
    const pos=bubble.destination;
    if(distance(pos)>1.65){
      approaching=pos;
      m.walkToCampMark(pos[0]+1.02,pos[1]+1.06);
    }else greet(pos);
  };
  function hudButton(label,icon,style,fn){
    const el=document.createElement('button');el.className=style;el.type='button';
    el.innerHTML=icon;el.setAttribute('aria-label',label);el.onclick=fn;
    hud.appendChild(el);return el;
  }
  const guide=landing&&hudButton(mapLabel,'','landingGuide',()=>chart.onclick());
  const backpack=hudButton('Ryggsäck','🎒','pack',()=>{
    if(pockets)closePack();else openPack();
  });
  function tentIcon(i){
    if(landing)return `<svg width="40" height="36" viewBox="0 0 48 40" aria-hidden="true">
      <g transform="rotate(-13 24 20)" stroke="#623f2a" stroke-width="2.2" stroke-linejoin="round">
        <path d="M17 12V7Q24 3 31 7V12" fill="none"/>
        <rect x="4" y="10" width="40" height="24" rx="9" fill="${campFabrics[i]}"/>
        <path d="M14 13H36" stroke="#fff1bc" stroke-linecap="round"/>
        <ellipse cx="12" cy="22" rx="8" ry="12" fill="#ffdf98"/>
        <path d="M12 28Q5 23 11 17Q17 15 15 23L12 24" fill="none" stroke="${campFabrics[i]}"/>
        <path d="M19 10Q27 21 19 34H24Q32 21 24 10ZM32 10Q40 21 32 34H37Q45 21 37 10Z" fill="#90512c" stroke-width="1.2"/>
        <path d="M23 20H28V25H23ZM36 20H41V25H36Z" fill="#ffd04a" stroke-width="1.2"/>
      </g></svg>`;

    return `<svg width="40" height="36" viewBox="0 0 42 36" aria-hidden="true">
      <path d="M4 30L15 6H26L40 30Z" fill="${i?'#408b82':'#efa034'}" stroke="#764926" stroke-width="2.3" stroke-linejoin="round"/>
      <path d="M3 30L15 6 27 30Z" fill="#ffe5aa" stroke="#764926" stroke-width="2.3"/>
      <path d="M9 30L15 15 21 30Z" fill="#774b36"/>
      <path d="M13 2L17 10M17 2L13 10" stroke="#764926" stroke-width="2.3" stroke-linecap="round"/>
    </svg>`;
  }
  const tentSlot=hudButton('Placera tält',tentIcon(0),'tentSlot',beginPlacement);
  const angling=days&&['demo','1'].includes(query.get('angling'))&&query.get('fishing')!=='previous';
  const baitCount=()=>angling&&owned.has('rod')?wallet.bait:0;
  const fishingTool=()=>active==='rod'||active==='bait';
  const pack=morningPocket(hud,hudButton,tentIcon,selectItem,closePack,landing,days,plan.travel,plan.inclines,plan.workshop,angling);
  if(seaside){
    chart.innerHTML=pack.icons.atlas;backpack.innerHTML=pack.icons.satchel;
    chart.setAttribute('aria-keyshortcuts','M');
    backpack.setAttribute('aria-keyshortcuts','B');
    action.setAttribute('aria-keyshortcuts','E');
    tentSlot.setAttribute('aria-keyshortcuts','T');
  }
  const errands=days?islandErrands({angling,scene,m,plan,blocks,place,craft,v,stones,gear,arm,bag,drops,people,fire,flame,wallet,tale,owned}):null;
  const recipeTrial=days&&!plan.travel&&query.get('practice')==='1'&&query.get('recipes')==='1';
  const recipeBook=days?morningRecipes({wallet,bag,owned,plan,trial:recipeTrial,showAll:query.get('equipment')==='all',pack,hud,backpack,reduced}):null;
  const twigIcon=pack.icons.rod;
  function setRod(id){
    errands.useRod(id);
    pack.icons.rod=id==='twig'?twigIcon:pack.icons[morningTools.rod[id].icon];
    if(equipped.dataset.key==='rod')equipped.dataset.key='';
  }
  const market=days?islandMarket({stepOut,recipeBook,setRod,wares:errands.wares,basketMode,earn,reserve:k=>Math.max(tale.reserve(k),stage()?.cost?.[k]||0,...tale.state.offers.filter(o=>o&&!o.done&&!o.slot&&o.kind===k).map(o=>o.count)),awards,plan,craft,hud,bar,wallet,pack,stage,people,gear,bag,owned,complete,equip,mail,chat,guidance,dawn(){
    for(const d of drops){
      // Branches and stones wash in again where Pip can still reach them.
      if(blocks.some(([x,z,r])=>Math.hypot(x-d.pos[0],z-d.pos[1])<r+.45)){
        d.pos=errands.spot(...d.pos);d.g.position.set(d.pos[0],at(...d.pos),d.pos[1]);
      }
      d.taken=false;d.g.visible=true;
    }
    clearPlots();
    if(rushes)rushes(m.world.yard.wild,true);
    wallet.day++;tale.dawn();recipeBook.sync();recipeBook.receive('season',season);creatorDawn?.(wallet.day);
    if(wallet.day>=2&&!plan.office)errands.openOffice();
    errands.morning();brief();brookSound('morning');
  }}):null;
  const harvest=plan.workshop?morningHarvest(m,place,craft,stones,blocks,gear,arm,bag):null;
  let benchDirty=false;
  if(harvest){
    owned.add('pick');equip('axe');
    chart.innerHTML=pack.icons.bench;chart.setAttribute('aria-label','Verkstaden');
    chart.onclick=()=>{
      if(busy||talk||preview||market.visit)return;
      benchDirty=true;closePack();market.enter({owner:'host',pos:[p.x,p.z]});market.key('q',true);
    };
  }
  if(tale)tale.hints.beachEmpty=()=>!errands.sites.some(n=>n.kind==='shell'&&!n.done);
  if(tale)tale.hints.site=k=>errands.find(k)[0]?.kind|| (k==='seed'?'tree':'dig');
  if(tale)tale.hints.shopped=()=>market.goods.length>1;
  const view=days?outdoorHud({balance,hud,pack,tale,wallet,art:k=>k==='tent'?tentIcon(colour):pack.icons[k],choose(act,slot){
    if(talk||busy||reviewing||preview)return;
    if(act==='pin')tale.pin(slot);
    else if(tale.swap(slot))brookSound('fabric');
    brief();
  }}):null;
  const laterButton=days?hudButton('Inte nu','✕','laterTrade',later):null;
  if(laterButton)laterButton.hidden=true;
  const answers=seaside&&document.createElement('div');
  let decline=false;
  function answerChoice(no){
    decline=no;
    yes.classList.toggle('picked',!no);noThanks.classList.toggle('picked',no);
  }
  const yes=seaside&&hudButton('Ge','','reply',()=>{if(talk?.writer?.reply){hold(true);hold(false);}});
  const noThanks=seaside&&hudButton('Inte nu','Inte nu','reply',later);
  if(seaside){
    answers.className='answers';answers.hidden=true;hud.appendChild(answers);
    answers.appendChild(yes);answers.appendChild(noThanks);
    yes.onpointerenter=()=>answerChoice(false);noThanks.onpointerenter=()=>answerChoice(true);
  }
  if(days)timeHold=true;
  // First Morning starts with an empty bag. The mayor grants the tent,
  // while older rehearsals still introduce the bag with their first gift.
  const packLocked=()=>!days&&fresh();
  function closePack(){recipeBook?.close();pockets=false;pack.hide();}
  function openPack(needed,quick=false){
    if(preview||reviewing||talk||chartOpen||packLocked()||riverFrame?.throwing())return;
    pockets=true;approaching=null;held=false;
    recipeBook?.sync();
    pack.show(owned,active,bag,colour,needed,seaside&&quick,baitCount());
    brookSound('fabric');
  }
  function selectItem(k){
    if(k==='fish'&&openFishBook&&pockets){openFishBook();return;}
    if((k==='bait'?!baitCount():!owned.has(k))||busy||reviewing||talk||chartOpen||preview||riverFrame?.throwing())return;
    // A touch can enter and choose a slot between two rendered frames.
    if(pockets&&!reduced&&!morningOldAttention)pack.target(k);
    showTool=pockets||showTool;
    closePack();
    stowed=active;
    swapTime=!reduced&&!morningOldAttention&&k!=='tent'&&active!=='tent'?.68:0;
    active=k===active&&k!=='tent'?null:k;
    if(k==='tent')beginPlacement();
    else brookSound('basket');
  }
  const swap=hudButton('Byt tältfärg','','fabric',()=>{
    if(!preview)return;
    colour^=1;
    if(candidate)candidate.colour=colour;
    shade.forEach((g,i)=>g.visible=i===colour);
    brookSound('fabric');
  });
  const equipped=hudButton('Byt verktyg','','readyTool',()=>openPack(null,true));
  if(seaside)equipped.setAttribute('aria-keyshortcuts','Q');
  const cancelTent=hudButton('Avbryt placering','✕','pitchChoice cancel',cancelPlacement);
  const confirmTent=hudButton('Res tältet här','✓','pitchChoice accept',confirmPlacement);
  // Keep the review choices anchored to Pip.
  function cloud(icon){
    return '<svg class="puff" viewBox="0 0 120 86" aria-hidden="true"><path d="M24 68C-3 68 -4 30 19 29C21 14 35 9 45 14C55 -2 79 1 85 18C97 14 108 22 107 34C126 44 115 71 96 69C90 81 72 84 61 76C49 86 31 82 24 68Z"/></svg><span aria-hidden="true">'+icon+'</span>';
  }
  let gaze=0,aim=0,choice=0,choiceTime=0,turnTime=0,startYaw=0;
  function choose(side){
    if(!reviewing||choice)return;
    choice=aim=side;choiceTime=0;
    if(reduced)reviewTent(side>0);
  }
  function thought(label,icon,side){
    const button=hudButton(label,cloud(icon+'<b>'+(side>0?'Ja':'Nej')+'</b>'),'thought '+(side>0?'yes':'no'),()=>choose(side));
    button.onfocus=button.onpointerenter=button.onpointerdown=()=>{if(!choice)aim=side;};
    return button;
  }
  const packTent=thought('Packa ihop tältet','👎',-1);
  const keepTent=thought('Behåll tältet här','👍',1);
  function ponder(dt){
    // Turn toward the viewer once, then lead with the head as the pointer changes sides.
    turnTime+=dt;
    const turn=reduced?1:smooth(0,.39,turnTime);
    gaze+=(aim-gaze)*(reduced?1:1-Math.exp(-dt*15));
    pip.rotation.y=startYaw*(1-turn)+.21*gaze*turn;
    const head=pb.userData.head;
    if(head)head.rotation.set(-.14-turn*(.18+.28*Math.abs(gaze)),.79*gaze*turn,.09*gaze*turn,'YXZ');
    // A quick tap still gets a visible glance before the clouds disappear.
    if(choice&&(choiceTime+=dt)>.29)reviewTent(choice>0);
  }
  function projectThoughts(){
    const hidden=!reviewing||(!reduced&&turnTime<.32);
    packTent.hidden=keepTent.hidden=hidden;
    if(hidden)return;
    const head=pb.userData.head;
    if(head)head.getWorldPosition(point);
    else point.set(p.x,p.y+1.3,p.z);
    point.project(cam);
    const x=(1+point.x)*innerWidth/2,y=(1-point.y)*innerHeight/2;
    const spread=clamp(innerWidth*.275,76,144);
    const center=clamp(x,spread+59,innerWidth-spread-59);
    const top=clamp(y-clamp(innerHeight*.105,54,102),48,innerHeight-52);
    for(const side of [-1,1]){
      const button=side>0?keepTent:packTent;
      const left=center+side*spread;
      button.style.left=Math.round(left)+'px';
      button.style.top=Math.round(top)+'px';
      button.style.setProperty('--dx',(x-left)+'px');
      button.style.setProperty('--dy',(y-top)+'px');
      button.classList.toggle('watch',aim===side);
      button.setAttribute('aria-pressed',String(aim===side));
    }
  }
  function packDraw(job){
    projectThoughts();
    const hidden=reviewing||!!talk||!!busy||chartOpen||packLocked();
    backpack.hidden=hidden||preview||pockets;
    backpack.setAttribute('aria-expanded',String(pockets));
    tentSlot.hidden=hidden||preview||pockets||job?.id!=='pitch';
    swap.hidden=!preview||chartOpen;
    const ready=active||(seaside&&owned.size>1?'toolRing':null);
    equipped.hidden=hidden||preview||pockets||!ready||active==='tent'||!tentSlot.hidden;
    if(tentSlot.dataset.colour!==String(colour)){
      tentSlot.dataset.colour=String(colour);
      tentSlot.innerHTML=tentIcon(colour);swap.innerHTML=tentIcon(colour^1);
    }
    if(!equipped.hidden&&(equipped.dataset.key!==ready||ready==='bait'&&equipped.dataset.amount!==String(wallet.bait))){
      equipped.dataset.key=ready;equipped.innerHTML=pack.icons[ready];
      if(ready==='bait'){
        equipped.dataset.amount=wallet.bait;
        equipped.insertAdjacentHTML('beforeend','<b>'+wallet.bait+'</b>');
      }
      equipped.setAttribute('aria-label',active?pack.names[active]+' – byt verktyg':'Välj verktyg');
    }
    cancelTent.hidden=confirmTent.hidden=!preview||chartOpen;
  }
  function shortcut(k){
    if(recipeBook?.visible())return recipeBook.key(k);
    if(reviewing){
      if(k==='escape')choose(-1);
      if(choice)return;
      if(['arrowleft','arrowup','a','w'].includes(k))aim=-1;
      if(['arrowright','arrowdown','d','s'].includes(k))aim=1;
      if(k==='enter'||k==='e')choose(aim);
      return;
    }
    if(talk){
      if(seaside&&talk.writer?.reply){
        if(['arrowup','arrowleft','w','a'].includes(k))answerChoice(false);
        if(['arrowdown','arrowright','s','d'].includes(k))answerChoice(true);
        if(k==='e'||k==='enter')decline?later():yes.onclick();
        if(k==='escape')later();
        return;
      }
      if(k==='escape')later();
      else if(k==='enter'||k==='e')bubble.onclick();
      return;
    }
    if(seaside&&k==='m'&&!preview&&!busy){chart.onclick();return;}
    if(seaside&&k==='q'&&!preview&&!busy&&!chartOpen){if(pockets)closePack();else openPack(null,true);return;}
    if(pockets&&pack.navigate(k))return;
    if(k==='escape'){
      if(chartOpen)chart.onclick();
      else if(preview)cancelPlacement();
      else if(pockets)closePack();
      else if(M2.mode)m2Open();
    }else if(!talk&&!busy&&!chartOpen&&!packLocked()){
      if((k==='b'||k==='q')&&!preview)backpack.onclick();
      if(k==='t')selectItem('tent');
      if(/^[1-9]$/.test(k))selectItem(pack.tools[Number(k)-1]);
      if(k==='enter'&&preview)confirmPlacement();
    }
  }
  const gifts={blade:'Du fick en machete!',shovel:'Du fick en spade!',seed:'Du fick frön!',can:'Du fick en vattenkanna!',axe:'Du fick en yxa!',pick:'Du fick en hacka!'};
  const memory=document.createElement('div');hud.appendChild(memory);
  memory.className='request';memory.hidden=true;
  const point=new T.Vector3();
  function draw(){
    if(market?.visit)return;
    if(plan.lineup){hud.hidden=bar.hidden=true;return;}
    if(days){
      plan.dayMarks=targets().map(n=>n.pos);
      const quietHud=plan.travel||reviewing||preview||pockets||!!talk||chartOpen;
      view.status(quietHud,stage().id==='favour'?favourScene():leadScene(),busy?'':guidance(),bag);
      if(payout?.launch&&(!busy||busy.time>=.68)){
        const launch=payout.launch;payout.launch=null;
        if(hud.querySelector)launch();else payout=null;
      }
      const reply=seaside&&talk?.writer?.reply;
      if(seaside){
        if(reply&&answers.hidden){
          yes.innerHTML=pack.icons[talk.job.claim.slot?'eye':'hand']+reply;
          yes.setAttribute('aria-label',reply);answerChoice(false);
        }
        answers.hidden=!reply;
        if(reply)answers.style.bottom=(innerHeight-bubble.offsetTop+8)+'px';
      }
      laterButton.hidden=seaside||!talk?.job.claim||!talk.job.ready;
      // Keep the way out on the upper corner of a card of any height.
      if(!laterButton.hidden)laterButton.style.top=bubble.offsetTop-30+'px';
      view.project(quietHud||!!busy,actor=>{
        const a=people[actor].position;
        point.set(a.x,a.y+1.9,a.z).project(cam);
        return [(1+point.x)*innerWidth/2,(1-point.y)*innerHeight/2];
      });
    }
    const job=stage(),n=localAction(targets());
    chart.hidden=pockets||reviewing||!!talk||!!busy||(!landing&&index===0);
    if(benchDirty&&!chart.hidden&&!market.visit){
      benchDirty=false;
      const ready=market.canBuild();
      chart.classList.toggle('benchReady',ready);
      chart.setAttribute('aria-label',ready?'Verkstaden, du kan bygga':'Verkstaden');
    }
    prize.hidden=busy?.id!=='receive'||!days||!gifts[busy.item];
    if(!prize.hidden){
      point.set(p.x,p.y+2.87,p.z).project(cam);
      prize.style.left=(1+point.x)*innerWidth/2+'px';
      prize.style.top=Math.max(52,(1-point.y)*innerHeight/2)+'px';
      if(prize.dataset.item!==busy.item){
        prize.dataset.item=busy.item;prize.innerHTML='<b class="prizeName">'+gifts[busy.item]+'</b>';
      }
    }
    packDraw(job);
    action.hidden=fieldMoves||angling&&fishingTool()&&n?.kind==='fish'||reviewing||preview||pockets||!n||!!talk||chartOpen||busy?.id==='receive';
    const icon=!n?'':n.fixed?n.fixed.button.innerHTML:n.harvest?harvest.icon(n,pack.icons):n.kind==='incline'&&n.site?pack.icons.buildIncline:days&&people[n.kind]?pack.icons[stage().actor!==n.kind&&tale.offerReady(tale.offerFor(n.kind))?'hand':'talk']:pack.icons[n.kind]||icons[n.kind];
    if(action.dataset.icon!==icon){
      action.dataset.icon=icon;action.innerHTML=n?.kind==='vault'?poleIcon:icon;
      action.setAttribute('aria-label',n?.fixed?(n.h>0?'Klättra upp':'Klättra ner'):n?.harvest?pack.names[n.tool]+', '+n.hits+' av '+n.rule.breakAt:n?.kind==='incline'&&n.site?pack.names.buildIncline:n?names[n.kind]||pack.names[n.kind]:'Klar');
    }
    action.style.setProperty('--done',(busy?busy.time/busy.duration:0)*360+'deg');
    const cost=j=>Object.entries(j.cost).map(([k,count])=>pack.icons[k]+' '+(bag[k]||0)+'/'+count).join(' ');
    const request=days?null:job?.id==='light'?job:accepted?trade:null;
    const crossing=!landing&&distance(plan.landings[0])<2.1&&!busy&&hits<3;
    memory.hidden=days||reviewing||preview||pockets||!!talk||chartOpen||(!request&&!crossing)||!!busy;
    if(!memory.hidden){
      const label=crossing?icons.axe+' → '+poleIcon:cost(request);
      if(memory.dataset.label!==label){memory.innerHTML=label;memory.dataset.label=label;}
      memory.setAttribute('aria-label',crossing?'Hugg en stav för att korsa floden':request===trade?'Grenar till snickaren':'Stenar till eldstaden');
    }
    // A small invitation belongs to the speaker. Only a deliberate tap
    // opens the full exchange. Never point to a particular collectible.
    const wanted=days?targets().slice().sort((a,b)=>distance(a.pos)-distance(b.pos))[0]:null;
    // A goal in sight speaks first. Otherwise whoever stands beside Pip gets
    // the bubble, and the guide keeps pointing toward the distant goal.
    const goalPerson=days&&people[wanted?.kind]?wanted.kind:null;
    const caller=!days?null:goalPerson&&(fresh()||distance(wanted.pos)<=6)?goalPerson:
      ['west','east'].find(k=>tale.offerFor(k)&&distance(plan[k])<6)||
      ['west','east','host'].find(k=>(k!=='host'||!plan.office)&&distance(plan[k])<3)||goalPerson;
    const actor=days?caller:plan.office&&job.actor==='host'?null:job?.actor||(job?.id==='pitch'&&story.includes(trade)&&(!accepted||ready(trade))?'smith':null);
    const pos=talk?.n.pos||(actor&&plan[actor]);
    bubble.hidden=plan.travel||fieldMoves&&!talk||reviewing||preview||pockets||chartOpen||!!busy||!pos||(!talk&&seaside&&view.shouting===actor)||(!talk&&(quiet>0||distance(pos)>6&&!(days&&fresh())));
    const goal=days?wanted?.pos:pos;
    if(guide){
      guide.hidden=true;
      if(!travel&&!fieldMoves&&goal&&(days?distance(goal)>2.4:actor||distance(goal)>2)&&!talk&&!busy&&!reviewing&&!preview&&!pockets&&!chartOpen){
        const dx=goal[0]-p.x,dz=goal[1]-p.z;
        // Leave the first approach to the canopy visible across the meadow.
        if(!fresh()||dz>=0||Math.abs(dx)>4){
          const k=Math.max(Math.abs(dx)/Math.max(1,innerWidth/2-36),Math.abs(dz)/Math.max(1,innerHeight/2-106));
          if(k>0){
            guide.hidden=false;
            guide.style.left=innerWidth/2+dx/k+'px';
            guide.style.top=innerHeight/2+dz/k+'px';
            guide.style.setProperty('--direction',Math.atan2(dz,dx)+'rad');
            const mark=days&&(wanted.door?wanted.owner==='host'?'canvas':'tent':wanted.kind==='shake'?'apple':wanted.kind);
            if(days){
              if(guide.dataset.actor!==mark){
                guide.dataset.actor=mark;guide.className='landingGuide picture';
                guide.innerHTML=mark==='tent'?tentIcon(0):pack.icons[mark]||'✦';
              }
            }else if(guide.dataset.actor!==actor){
              guide.dataset.actor=actor;
              guide.textContent=!actor?'✦':actor==='host'?'⭐':actor==='west'?'🐰':'🦆';
            }
          }
        }
      }
    }
    if(bubble.hidden)return;
    if(talk){
      if(bubble.dataset.card!=='talk'){
        bubble.dataset.card='talk';
        const dialogue=days?dayCard(talk.job):morningDialogue(talk.job,landing,bag);
        if(talk.solo){
          dialogue.direction=null;
          dialogue.lines=['Jag tog med bröd. Tage tog med sin bästa gaffel!',...dialogue.lines.slice(2)];
        }
        talk.writer=morningCard(bubble,dialogue,
          item=>item==='tent'?tentIcon(colour):pack.icons[item]||icons[item],pack.names);
        if(days){
          const card=dialogue,cast=card.direction?.speakers;
          view.say(cast?card.lines.map((line,i)=>islandVoices[cast[i]].name+'. '+line).join(' '):card.speaker+'. '+card.lines.join(' '));
        }
      }
      return;
    }
    const [x,z]=pos,c=CURVE.u,dx=x-p.x,dz=z-p.z;
    point.set(x,at(x,z)+1.85-c.strength.value*(c.side.value*dx*dx+dz*dz),z).project(cam);
    const left=(1+point.x)*innerWidth/2,top=(1-point.y)*innerHeight/2;
    if(!talk&&(left<0||left>innerWidth||top<20||top>innerHeight-90)){bubble.hidden=true;return;}
    if(guide&&(!days||wanted&&wanted.pos===pos))guide.hidden=true;
    const offer=days&&job.actor!==actor&&tale.offerFor(actor),card=offer?'invite '+offer.kind:'invite';
    if(bubble.dataset.card!==card){
      bubbleWidth=0;
      bubble.dataset.card=card;
      bubble.className=days?'speech greet picture':'speech greet';
      bubble.innerHTML=days?(fresh()?pack.icons.host:'')+pack.icons[offer?offer.kind:'talk']+'<span>Prata</span>':'Prata';
    }
    bubble.destination=pos;
    bubble.setAttribute('aria-label',days?'Prata med '+pack.names[actor]:names[actor]);
    const viewport=innerWidth+'x'+innerHeight;
    if(!bubbleWidth||bubbleViewport!==viewport){
      bubbleViewport=viewport; bubbleWidth=bubble.offsetWidth; bubbleHeight=bubble.offsetHeight;
    }
    const w=bubbleWidth/2+8;
    const above=seaside&&innerWidth<620?Math.min(view.bottom+14,innerHeight*.4):22;
    bubble.style.left=clamp(left,w,innerWidth-w)+'px';
    bubble.style.top=clamp(top,bubbleHeight+above,innerHeight-110)+'px';
  }
  const listen=morningListener(plan.outfit);
  const idle=hmMoments();
  const cast=Object.entries(people);
  let supperProps;
  function supperHands(){
    if(!supperProps){
      const west=craft((add,oval)=>{
        oval(0,.045,0,.197,.104,.116,'#cb6d29','crust');
        for(const x of [-.085,0,.085])oval(x,.13,0,.019,.023,.074,'#ffe19a','crust',.32);
      });
      const east=craft((add,oval,limb)=>{
        limb(v(0,-.11,0),v(0,.19,0),.026,.018,'#864426','wood');
        oval(0,.207,0,.08,.056,.02,'#e5f4fa','metal');
        for(const x of [-.055,0,.055])limb(v(x,.21,0),v(x,.345,0),.016,.01,'#f2fcff','metal');
      });
      west.name='Supper loaf';east.name='Supper fork';
      supperProps={west,east};
    }
    for(const key of ['west','east'])if(people[key].demonstrate)people[key].add(supperProps[key]);
  }
  const rehearsal=plan.lineup&&!reduced&&new URLSearchParams(location.search).get('motion')==='1';
  let beat=0;
  if(rehearsal)PIP2.refs.rehearse=()=>beat<2||beat>=8?0:beat<5?1.39:3.58;

  let resumeHere=false;
  // Only permanent strokes are recorded. Cancelling a tent restores its turf.
  const cuts=[];
  const journal=days&&morningJournal(query,()=>{
    if(busy||pending||reviewing||preview)return;
    // A night is one step. Never resume halfway through it in the dark.
    if(market.visit&&market.visit.phase!=='inside')return;
    const pos=market.visit?.out||p;
    return {wallet,index:tale.index,story:tale.save(),recipes:recipeBook.save(),bag,owned:Array.from(owned),active,colour,cuts,clock:state.clock,
      homes:plan.homes,moved:m.trees.filter(t=>t.home).map(t=>({from:t.home,to:[t.x,t.z]})),
      office:!!plan.office,position:[pos.x,pos.z],
      drops:drops.map(d=>({pos:d.pos,taken:!!d.taken})),
      errands:errands.exportState(),market:market.exportState()};
  },s=>{
    if(s.drops.length!==drops.length)return false;
    // The chapter in the wallet decides how an older story step is read.
    Object.assign(wallet,s.wallet,{flash:0});tale.load(s.story);Object.assign(bag,s.bag);
    for(const k of s.owned)owned.add(k);
    recipeBook.load(s.recipes);
    active=s.active==='bait'&&baitCount()?'bait':owned.has(s.active)?s.active:null;colour=s.colour;
    for(const pos of s.cuts){cuts.push(pos);plan.mow(...pos,1.58);}
    morningRebuild({plan,m,blocks,camps,people,craft,place,scene,homes:s.homes,office:s.office,moved:s.moved,
      planted:[...(s.errands.trees||[]).map(o=>o.pos),...s.errands.planted||[]],avoid:[...s.drops.filter(d=>!d.taken),
      ...['pits','fossils','rocks','scraps'].flatMap(k=>s.errands[k]||[]),...(s.errands.apples||[]).filter(o=>o.down)].filter(Boolean).map(o=>o.pos)});
    if(plan.homes.length)camp=plan.homes.at(-1);
    for(const [i,d] of drops.entries()){
      const [u,v]=d.pos;
      Object.assign(d,s.drops[i]);
      const [x,z]=d.pos;
      if(!d.taken&&Math.hypot(x-u,z-v)>.1)plan.mow(x,z,.8);
      d.g.position.set(x,at(x,z),z);
      d.g.visible=!d.taken;
    }
    plan.packSnow?.(drops.map(d=>d.pos));
    market.restoreState(s.market);creatorDawn?.(wallet.day);
    errands.start(stage());errands.restoreState(s.errands);
    if(wallet.day>=2&&!plan.office)errands.openOffice();
    clearPlots();
    plan.walk(0,p,true);state.clock=s.clock;
    if(s.position){
      // A larger home may now cover the spot where Pip stood. Wait at its door.
      const near=plan.homes.find(h=>Math.abs(s.position[0]-h.pos[0])<2.6&&Math.abs(s.position[1]-h.pos[1])<1.75);
      const [x,z]=near&&blocks.some(([u,v,r])=>Math.hypot(u-s.position[0],v-s.position[1])<r)?hmPlot(near.owner,near.pos).door:s.position;
      if(Number.isFinite(x)&&Number.isFinite(z)&&plan.edge(x,z)<0&&!m.wall(x,z)){
        p.set(x,m.travel(p,x,z),z);resumeHere=true;
      }
    }
  });
  recipeBook?.receive('season',season);
  // The field rehearsal uses the same actions, camera and inventory as play.
  // Never move the player or grant equipment in a journal-backed world.
  // Save-free menu rehearsal for testing the full wheel on a touch screen.
  if(days&&!incline&&query.get('practice')==='1'&&query.get('tools')==='1'){
    tale.state.step=2;
    for(const key of pack.tools)if(key!=='tent')owned.add(key);
    active='rod';
  }
  if(plan.routes){
    owned.add('ladder');owned.add('pole');active=null;
    routes=morningRoutes(m,craft,place,blocks,pack,
      ()=>!(busy||market.visit||preview||talk||reviewing||chartOpen||pockets),
      n=>{active=n.fixed?null:n.kind;hold(true,n);hold(false);});
  }
  let fieldPup;
  if(recipeTrial){bag.wood=2;bag.stone=1;owned.add('rod');}
  const rodPractice=days&&query.get('practice')==='1'&&query.get('rods')==='1';
  const gardenPractice=days&&!plan.travel&&query.get('practice')==='1'&&query.get('garden')==='1';
  if(days&&!gardenPractice&&!morningOldGarden){
    for(const key of ['can','net','shovel'])pack.icons[key]=morningGardenIcon(pack.icons[key],0);
  }
  let grove;
  const axePractice=days&&!plan.travel&&query.get('practice')==='1'&&query.get('axes')==='1';
  let magic;
  const magicPractice=days&&!plan.travel&&query.get('practice')==='1'&&query.get('magic')==='1';
  const fieldMoves=magicPractice||axePractice||gardenPractice||rodPractice||days&&query.get('practice')==='1'&&query.get('moves')==='1';
  if(magicPractice){
    errands.start(stage());resumeHere=true;hud.classList.add('movePractice');
    const reset=wand=>{p.set(-1.35,at(-1.35,16),16);pip.rotation.y=wand?.04:1.67;};
    reset(false);plan.mow(0,16,3.55);fieldPup=[p.x-1.42,p.z-.14];
    for(const d of drops)if(Math.hypot(d.pos[0],d.pos[1]-16)<3.7){d.g.visible=false;d.taken=true;}
    for(const bug of errands.bugs)if(Math.hypot(bug.base[0],bug.base[1]-16)<4)bug.base=[6,17];
    Object.assign(pack.names,{wand:'Trollstav',sling:'Slunga'});
    if(query.get('magicView')!=='previous')magic=morningMagic({receive:recipeBook.receive,scene,craft,v,arm,gear,at,reduced,
      ready:()=>!(busy||market.visit||preview||talk||reviewing||chartOpen||pockets),
      use(key,icon,b){reset(key==='wand');equip(key);pack.icons[key]=icon;equipped.dataset.key='';busy=b;}
    });
  }else if(axePractice){
    errands.start(stage());resumeHere=true;hud.classList.add('movePractice');
    const reset=()=>{p.set(-1.12,at(-1.12,17.17),17.17);pip.rotation.y=2.34;equip('axe');};
    reset();plan.mow(0,16,3.55);fieldPup=[p.x-1.25,p.z-2.28];
    for(const d of drops)if(Math.hypot(d.pos[0],d.pos[1]-16)<3.7){d.g.visible=false;d.taken=true;}
    grove=morningGrove(place,craft,v,gear,arm,campTrees.find(t=>t.g.name==='Cove linden').g,stump,
      ()=>!(busy||market.visit||preview||talk||reviewing||chartOpen||pockets),
      b=>{reset();busy=b;});
  }else if(gardenPractice){
    errands.start(stage());resumeHere=true;hud.classList.add('movePractice');
    const reset=()=>p.set(-1.35,at(-1.35,16),16);
    reset();plan.mow(0,16,3.55);fieldPup=[p.x-1.06,p.z-.54];
    // Keep loose branches and the ambient butterfly out of the test beds.
    for(const d of drops)if(Math.hypot(d.pos[0],d.pos[1]-16)<3.7){d.g.visible=false;d.taken=true;}
    for(const bug of errands.bugs)if(Math.hypot(bug.base[0],bug.base[1]-16)<4)bug.base=[6,17];
    const keys=['can','shovel','net'];
    const deck=document.createElement('section');
    deck.className='pipDeck fieldMoves gardenDeck';document.body.append(deck);
    function tryTool(key,level,button){
      if(busy||market.visit||preview||talk||reviewing||chartOpen||pockets)return;
      reset();equip(key);errands.useGarden(key,level);
      pack.icons[key]=button.innerHTML;equipped.dataset.key='';
      for(const b of deck.children)b.setAttribute('aria-pressed',String(b===button));
      const n=errands.practicePlot(key,level,p);
      hold(true,n);hold(false);
    }
    for(const key of keys){
      for(let level=0;level<(morningOldGarden?1:3);level++){
        const button=document.createElement('button');
        button.dataset.garden=key+level;
        button.setAttribute('aria-label',pack.names[key]+' '+(level+1));
        button.innerHTML=morningGardenIcon(morningTierArt(key,level),level);
        button.onclick=()=>tryTool(key,level,button);
        deck.appendChild(button);
      }
    }
    active='can';owned.add(active);pip.rotation.y=1.48;
    errands.practicePlot(active,0,p);
  }else if(fieldMoves){
    errands.start(stage());
    const bank=errands.find('fish')[1],bug=errands.bugs[0];
    const [x,z]=bank.pos;
    const resetBank=()=>p.set(x-.72,at(x-.72,z+1.21),z+1.21);
    resetBank();resumeHere=true;plan.mow(p.x,p.z,2.52);
    fieldPup=[p.x-1.42,p.z-.14];
    hud.classList.add('movePractice');
    for(const key of ['net','rod','shovel'])equip(key);
    const deck=document.createElement('section');
    deck.className='pipDeck fieldMoves';
    const row=document.createElement('nav');deck.append(row);document.body.append(deck);
    if(rodPractice){active='rod';deck.classList.add('rodDeck');}
    for(const [kind,label] of rodPractice?[['twig','Kvistspö'],['reel','Rullspö'],['gold','Guldspö']]:[['dig','Gräv'],['fish','Fiska'],['bug','Fånga fjäril']]){
      const button=document.createElement('button');
      if(rodPractice){
        button.innerHTML=pack.icons[morningTools.rod[kind].icon]||twigIcon;
        button.setAttribute('aria-label',label);button.setAttribute('aria-pressed',String(kind==='twig'));
      }else button.textContent=label;
      button.dataset.move=kind;row.append(button);
      button.onclick=()=>{
        if(busy||market.visit||preview||talk||reviewing||chartOpen||pockets)return;
        let n;
        if(rodPractice){
          resetBank();setRod(kind);
          for(const b of row.children)b.setAttribute('aria-pressed',String(b===button));
          for(const site of errands.sites)if(site.water&&site.pos===bank.pos){
            site.done=false;site.model.visible=errands.canReach(site);site.shadow.visible=true;
          }
          n=errands.find('fish').find(site=>site.pos===bank.pos);
        }else if(kind==='fish'){
          resetBank();
          bank.done=false;bank.model.visible=bank.shadow.visible=true;
          n=bank;
        }else if(kind==='bug'){
          bug.done=false;bug.model.visible=true;
          bug.pos[0]=p.x+1;bug.pos[1]=p.z+.78;
          bug.model.position.set(bug.pos[0],p.y+1.18,bug.pos[1]);
          n=bug;
        }else{
          const patch=()=>{
            for(const yaw of [.85,-.9,-.44,.38,0,1.58,-1.58]){
              const target=errands.gardenAction('shovel',p,yaw);
              if(target&&!target.pit?.planted)return target;
            }
          };
          n=patch();
          if(!n){resetBank();n=patch();}
          if(!n)return;
        }
        active=n.tool;hold(true,n);hold(false);
      };
    }
  }
  let interior=days&&query.get('practice')==='1'&&query.get('interior');
  // Practice only, never saved: a grown home with the newest furniture in it,
  // and enough of everything to buy and build more.
  function furnishedHome(){
    const at=(key,x,z,turn=0,more)=>({key,x,z,turn,...more});
    Object.assign(wallet,{day:5,coins:999,lesson:4});Object.assign(bag,{wood:99,stone:99});
    market.restoreState({goods:['bed','plant','light'],packed:[],upgrades:{light:true},
      house:{level:5,balance:0,wall:0,floor:0,rooms:{left:{wall:1,floor:1,dim:false}},
        decor:['shower#1','cafe#2','island#3','ember#4','hearth#5','chandelier#6','velvet#7','velvet#8','reading#9','tape#10','sofa#11','metronome#12']},
      furniture:[at('bed',-3.85,2.75),at('shower#1',-3.575,-3.575),at('island#3',-1.65,-1.65),at('hearth#5',2.2,-3.85),at('cafe#2',1.65,1.1),
        at('chandelier#6',0,0),at('ember#4',3.575,3.025),at('velvet#7',0,1.1,1),at('velvet#8',1.65,2.75,2),
        at('plant',-2.15,-2.1,0,{on:'island#3'}),at('mug',-1.15,-1.2,0,{on:'island#3',slot:3}),
        at('reading#9',1.22,.74,0,{on:'cafe#2'}),at('tape#10',2.08,1.46,0,{on:'cafe#2',slot:3}),at('sofa#11',-1.1,-1.1,0,{room:'left'})]});
  }

  if(query.get('angling')==='demo'&&fieldMoves){
    active='rod';wallet.coins=6;
    if(angling)document.querySelector('.pipDeck.fieldMoves').remove();
  }
  const openFishBook=angling?riverGuide(wallet,pack.icons,hud):null;
  if(angling)pack.fishSlot.disabled=false;
  const riverFrame=angling?morningAngling({openFishBook,arm,icons:pack.icons,hud,wallet,errands,scene,craft,distance,
    baitReady:()=>active==='bait',choose:openPack,
    restoreRod:()=>{if(active==='bait')active='rod';},
    available:(display=false)=>fishingTool()&&!busy&&!talk&&!preview&&(display||!pockets)&&!reviewing&&!chartOpen&&!market.visit,
    cast:n=>{hold(true,n);hold(false);}
  }):null;
  const smoke=hmChimneySmoke(scene);
  const doorPools=hmDoorPools(scene,(x,z)=>m.field.at(x,z));
  function frame(dt,wide,t,moving){
    const hour=dayFrac(),dark=Math.max(smooth(.62,.72,hour),1-smooth(.01,.05,hour));
    doorPools(dark>0?doors().map(d=>d.pos):[],dark);
    hmTentLights(plan.shelters,dark);
    if(market)smoke(plan.pipShelter,market.house,dt,dark,season==='winter');
    if(plan.hall){const lamps=plan.hall.getObjectByName('Workshop lamps');if(lamps)lamps.visible=dark>.3;}
    if(plan.cottageGlow){
      plan.cottageGlow.visible=dayFrac()>.68||dayFrac()<.04;
      if(plan.doorGlow)plan.doorGlow.visible=plan.cottageGlow.visible;
    }
    if(rushes)rushes(m.world.yard.wild);
    if(['pip','west','east','host'].includes(interior)){
      const demo=query.get('craft');
      if(interior==='host'&&query.get('basket')==='demo'){
        Object.assign(wallet,{day:2,coins:12,lesson:2});
        Object.assign(bag,{scrap:3,apple:4,shell:2,wood:5});
        owned.add('blade');errands.start(stage());
        market.enter({owner:interior,pos:[p.x,p.z]});
      }else if(interior==='host'&&['rod','net'].includes(demo)){
        bag.wood=4;bag.stone=3;wallet.lesson=3;
        market.enter({owner:interior,pos:[p.x,p.z]});
        market.visit.demo=demo;
      }else if(interior==='pip'&&query.get('home')==='furnished'){
        furnishedHome();market.enter({owner:interior,pos:[p.x,p.z]});
      }else if(query.get('visit')==='1')market.enter({owner:interior,pos:[p.x,p.z]});
      else market.tour(interior);
      interior=null;return;
    }
    if(fieldPup){
      fieldPup[0]=p.x-(magicPractice?-1.12:axePractice?1.25:gardenPractice?1.06:1.42);
      fieldPup[1]=p.z-(magicPractice?.65:axePractice?2.28:gardenPractice?.54:.14);
    }
    beat=rehearsal?t%12:0;
    const walking=beat>=2&&beat<8;
    talk?.writer?.paint(dt);
    if(preview)positionTent();

    if(approaching){
      const [x,z]=approaching;
      if(Math.hypot(p.x-x-1.02,p.z-z-1.06)<.12)greet(approaching);
      else if(!moving)approaching=null;
    }
    quiet=Math.max(0,quiet-dt);
    steps(dt,moving,()=>'grassStep',PIP2.refs?.contact);
    const greeting=plan.film&&talk?.job.joke==='wobble';
    if(greeting)talk.elapsed=(talk.elapsed||0)+dt;
    const circle=talk?.group,cardIndex=talk?.writer?.page||0;
    let sightline=0;
    for(const [key,actor] of cast){
      const a=actor.position;
      if(circle){
        const focus=cardIndex===2?errands.centre:cardIndex===3?null:
          key==='west'?plan.east:key==='east'||!cardIndex?plan.west:plan.east;
        const aim=Math.atan2((focus?focus[0]:p.x)-a.x,(focus?focus[1]:p.z)-a.z);
        const turn=aim-actor.rotation.y;
        actor.rotation.y+=Math.atan2(Math.sin(turn),Math.cos(turn))*(reduced?1:1-Math.exp(-dt*7));
      }else actor.rotation.y=Math.atan2(p.x-a.x,p.z-a.z);
      const addressed=(talk?.writer?.actor||talk?.job.actor)===key;
      const welcome=plan.film&&key==='host'&&stage()?.joke==='wobble';
      let glance=0;
      if(welcome){
        const near=1-smooth(2.6,7,Math.hypot(p.x-a.x,p.z-a.z));
        if(!reduced)glance=-.22*(1-near)+.11*Math.sin(near*Math.PI);
        if(greeting)actor.rotation.y+=talk.side*.39*(reduced?1:smooth(0,.58,talk.elapsed));
      }
      if(addressed){
        const pipEyes=p.y+(1.3+.091*pb.userData.head.scale.y)*pb.scale.y;
        sightline=clamp(Math.atan2(pipEyes-a.y-actor.eyeHeight,Math.hypot(p.x-a.x,p.z-a.z)),-.24,.24);
      }
      const cheering=view?.shouting===key;
      // Wave to a newcomer until the tent is up. Otherwise look at the work.
      const waving=days&&key!=='host'&&!addressed&&stage().id!=='pitch'&&tale.visiting()&&!plan.homes.some(h=>h.owner===key);
      const look=!circle&&!addressed&&!cheering&&distance([a.x,a.z])>2.6&&plan.look?.[key];
      if(look){
        actor.rotation.y=Math.atan2(look[0]-a.x,look[1]-a.z);
        sightline=-.21;
      }
      if(plan.walking?.(key)){
        const dest=plan.help?.[key];
        if(dest)actor.rotation.y=Math.atan2(dest[0]-a.x,dest[1]-a.z);
      }
      const gesture=beat>=8.6&&beat<11.4||cheering||waving&&Math.sin(t*2.7+a.x)>.1||!!look&&Math.sin(t*2.7+a.x)>.6;
      if(rehearsal)actor.step?.(walking?dt*(key==='west'?.51:.44):null,dt);
      actor.perform?.(dt,t,addressed||gesture||welcome,gesture||addressed&&talk.writer?.speaking?1:0,welcome&&!addressed?glance:sightline);
      if(addressed&&talk.writer?.mood)actor.express?.(talk.writer.mood,talk.writer.age);
      if(circle&&supperProps[key]&&actor.demonstrate){
        const raise=key==='east'?cardIndex===1:cardIndex===0;
        const lift=raise?(reduced?1:smooth(0,.42,talk.writer?.age||0)):0;
        actor.demonstrate(supperProps[key],1-lift*.77,key==='east'?-.18:0,true,key==='west');
      }
      if(greeting&&addressed&&!reduced)actor.welcome?.(talk.elapsed,talk.side);
    }
    if(flame.visible)flame.children.forEach((f,i)=>f.scale.y=1.5+.45*Math.sin(t*7+i*2));
    plan.speaking=talk?.writer?.actor||talk?.job.actor;
    if(talk?.group){
      const friend=people[plan.speaking].position;
      const delta=(cardIndex===2?Math.atan2(errands.centre[0]-p.x,errands.centre[1]-p.z):
        Math.atan2(friend.x-p.x,friend.z-p.z))-pip.rotation.y;
      pip.rotation.y+=Math.atan2(Math.sin(delta),Math.cos(delta))*(reduced?1:1-Math.exp(-dt*6));
    }
    if(landing&&!plan.lineup)plan.walk(dt,p,!!talk||!!busy||!!approaching||reviewing||pockets||chartOpen);
    listen(dt,t,talk,!walking&&!moving&&!busy&&!reviewing&&!preview,sightline);
    idle(dt,!walking&&!moving&&!busy&&!reviewing&&!preview&&!talk&&!approaching&&!pockets&&!chartOpen&&!recovery,arm,cam.position,dark);
    if(talk?.job.actor&&!moving&&(morningOldAttention||talk.pipSpeaking))morningConversation(PIP2.refs,talk,dt,.76*sightline);
    if(recovery&&(moving||busy||talk||preview||reviewing||pockets||chartOpen))recovery=null;
    carry(t,moving,dt);
    magic?.idle(t,busy);
    if(recovery){
      const b=recovery,u=Math.min(1,(b.time+=dt)/b.duration);
      if(u===1)recovery=null;
      else if(!reduced&&PIP2.refs?.active&&arm)strideGather(PIP2.refs,b,morningPickupPhase(u),arm,null);
    }
    if(reviewing)ponder(dt);
    if(busy)animate(dt);
    if(days&&!travel&&moving&&!busy&&!reviewing&&!talk&&!preview&&!pockets&&Math.cos(pip.rotation.y)<-.45&&stage().id!=='pitch'){
      const n=doors().find(d=>Math.abs(p.x-d.pos[0])<.52&&Math.abs(p.z-d.pos[1])<.28);
      if(n&&(n.owner==='host'||stage().actor!==n.owner))enterDoor(n);
    }
    if(wallet.flash>0)wallet.flash-=dt;
    errands?.tick(dt,t);
    riverFrame?.(dt,t,busy?.fishing);
    if(days&&!busy&&!talk&&!reviewing&&!preview&&!pockets&&!chartOpen&&!market.visit){
      const job=stage();
      if(tale.ready())complete(job,false);
      else if(job.auto){
        const a=people[job.actor].position;
        talk={job,n:{kind:job.actor,pos:[a.x,a.z]}};
        if(islandDirect(job)?.mode==='group'){
          const b=people.east.position;
          // A fast player can finish dinner while a friend is still on the path.
          // Keep the transaction on the live step and use a solo reading then.
          if(Math.hypot(b.x-p.x,b.z-p.z)<3.6&&Math.hypot(a.x-p.x,a.z-p.z)<3.6)
            {talk.group=[b.x,b.z];supperHands();}
          else talk.solo=true;
        }
        brookSound('chirp');
      }
    }
    view?.tick(dt);
  }
  function dismissMap(){
    if(!chartOpen)return false;
    chart.onclick();return true;
  }
  // A fixed comparison shot for validating the cast on the same ground plane.
  const profile=plan.lineup&&new URLSearchParams(location.search).get('view')==='side';
  function lineup(aspect){
    cam.position.set(0,p.y+1.06,p.z+Math.max(1.63,2.02/aspect)/Math.tan(cam.fov*Math.PI/360));
    const facing=x=>profile?Math.PI/2-Math.atan2(x,cam.position.z-p.z):0;
    pip.rotation.y=facing(p.x);dog.g.visible=false;
    for(const [key,g] of cast){
      g.position.set(key==='host'?.48:key==='west'?-1.44:1.44,p.y,p.z);
      g.rotation.set(0,facing(g.position.x),0);
    }
    cam.lookAt(0,p.y+.73,p.z);
  }
  // Settled progress as plain data. null mid-action, so a save never holds
  // half a handoff. Outdoor props come from errands.exportState().
  function snapshot(){
    if(!days||busy||talk||preview||reviewing||market.visit)return null;
    return JSON.parse(JSON.stringify({wallet,bag,owned:[...owned],active,colour,index:tale.index,story:tale.save(),
      homes:plan.homes,office:!!plan.office,errands:errands.exportState(),
      drops:drops.map(d=>({kind:d.kind,pos:d.pos,taken:!!d.taken}))}));
  }
  const camera=morningCamera(p,seaside&&plan.height,plan.film);
  let focusTime=0,lookX=0,lookY=0,face=.5;
  const localFace=new T.Vector3();
  const catchEye=new T.Vector3(),catchRotation=new T.Quaternion();
  // Step back until the whole reserved plot is on screen, clear of the buttons.
  let plotBack=0,plotPan=0;
  const plotSeen=Array.from({length:6},()=>new T.Vector3());
  function plotView(dt,aspect){
    const plot=preview?candidate?.plot:pending?.plot;
    let back=0,pan=0;
    // Clear the crowns between the camera and the yard, so no corner hides.
    for(const t of m.trees){
      const near=plot&&(cam.position.z-t.z)/(cam.position.z-plot.z-plot.front);
      t.plotVeil=!!plot&&near>0&&t.z>plot.z&&Math.abs(t.x-cam.position.x-(plot.x-cam.position.x)*near)<plot.w*near+t.radius+.2;
    }
    if(plot){
      cam.updateMatrixWorld();
      const tall=Math.tan(cam.fov*Math.PI/360),low=1-210/innerHeight,y=at(plot.x,plot.z);
      let left=1e3,right=-1e3;
      // Four corners on the ground, and the height of the home along the back.
      for(let i=0;i<6;i++){
        const [u,v]=plot.corners[i%4],o=plotSeen[i].set(u,y+(i>3?2.8:0),v).applyMatrix4(cam.matrixWorldInverse);
        left=Math.min(left,o.x);right=Math.max(right,o.x);
      }
      pan=(left+right)/2;
      for(const {x,y,z} of plotSeen)
        back=Math.max(back,Math.abs(x-pan)/(tall*aspect*.9)+z,Math.max(y/.82,-y/low)/tall+z);
    }
    const ease=reduced?1:1-Math.exp(-dt*4);
    plotBack+=(back-plotBack)*ease;plotPan+=(pan-plotPan)*ease;
    if(plotBack<.01&&!plot)return;
    cam.translateX(plotPan);cam.translateZ(plotBack);
    scene.fog.near+=plotBack;scene.fog.far+=plotBack;
  }
  function menuView(dt,aspect){
    camera(cam,talk,dt,aspect);
    if(landing)plotView(dt,aspect);
    // A phone held upright needs a few steps back to fit a house with wings.
    const wings=aspect<1&&market?.house.level>3&&plan.homes.find(h=>h.owner==='pip');
    if(wings)cam.translateZ(2.4*smooth(.2,1,(1-aspect)*1.9)*(1-smooth(4.5,8,distance(wings.pos))));
    const pose=busy?.fishing?.pose;
    if(pose>.846){
      const blend=reduced?+(pose>=.858):smooth(.846,.895,pose)*(1-smooth(.94,1,pose));
      catchEye.copy(cam.position);catchRotation.copy(cam.quaternion);
      const back=Math.max(1.48,.88/aspect)/Math.tan(cam.fov*Math.PI/360);
      cam.position.set(p.x,p.y+1.52,p.z+back);
      cam.lookAt(p.x,p.y+.78,p.z);
      cam.position.lerp(catchEye,1-blend);cam.quaternion.slerp(catchRotation,1-blend);
      return;
    }
    travel?.frame(dt,busy);
    if(reduced||morningOldAttention||!PIP2.refs?.active)return;
    const interrupted=busy||talk||reviewing||chartOpen||preview;
    const presenting=showTool&&swapTime>.08&&!interrupted;
    focusTime=clamp(focusTime+(pockets?dt/.42:presenting?0:-dt/(interrupted?.18:.36)),0,1);
    if(!focusTime)return;
    const w=smooth(0,1,focusTime),follow=1-Math.exp(-dt*13);
    if(pockets||presenting&&swapTime>.56){
      const aim=pack.target();
      lookX+=(aim.x-lookX)*follow;lookY+=(aim.y-lookY)*follow;
      face+=(aim.face-face)*follow;
    }else if(presenting){
      // Follow the reaching hand, then acknowledge the new tool.
      const dip=Math.sin(Math.PI*smooth(.08,.25,swapTime));
      lookX+=(-.58-lookX)*follow;
      lookY+=(.33+.14*dip-lookY)*follow;
    }
    // Rotate the rig only. Digging and walking keep the player's heading.
    const yaw=Math.atan2(cam.position.x-p.x,cam.position.z-p.z)-pip.rotation.y;
    if(!interrupted){
      pb.rotation.y=w*Math.atan2(Math.sin(yaw),Math.cos(yaw));
      const head=PIP2.refs.hg.rotation;
      head.y+=(lookX-head.y)*w;
      head.x+=(-.28+lookY-head.x)*w;
    }
    // Reframe in camera space so the hat clears the grid on portrait phones.
    cam.updateMatrixWorld();
    localFace.set(p.x,p.y+1,p.z).applyMatrix4(cam.matrixWorldInverse);
    const depth=-localFace.z*.81;
    cam.translateZ(.19*localFace.z*w);
    cam.translateY((localFace.y+(2*face-1)*depth*Math.tan(cam.fov*Math.PI/360))*w);
  }
  return {resumeHere,routePractice:plan.routes,magicPractice,get magicPortrait(){return magic?.portrait||0;},axePractice,gardenPractice,get gardenClose(){return gardenPractice&&active!=='can';},checkpoint:journal||undefined,get castOffset(){
      // Frame the float and the mitten together on narrow screens.
      const n=busy?.n;
      return n?.castDistance?(n.water.x-p.x)*.5:0;
    },get fishingLift(){
      if(!days||!fishingTool()||talk||busy?.fishing?.pose>.865)return 0;
      let nearest=8;
      for(const n of errands.sites)if(n.water&&!n.done&&errands.canReach(n))nearest=Math.min(nearest,distance(n.pos));
      return .56*(1-smooth(2,6,nearest));
    },get visit(){return market?.visit;},get sleepView(){return market?.sleepView;},roomInput:market?.key,roomKey:market?.key,roomFrame:market?.frame,
    get crossing(){return busy?.id==='crossing'?busy:null;},get doorstep(){return busy?.walk?.step||null;},
    dogTarget:()=>talk?.pup||fieldPup,
    get pupAction(){return !morningPrevious&&(busy?.watch||busy?.id==='receive')?busy:null;},
    frame,conversationView:(dt,aspect)=>plan.lineup?lineup(aspect):menuView(dt,aspect),project:draw,hold,shortcut,dismissMap,baitTap:ray=>riverFrame?.water(ray),reelTap(){
    if(!busy?.fishing)return false;
    riverPull(busy.fishing);return true;
  },tap(){
    approaching=null;
    if(reviewing||dismissMap())return true;
    if(pockets){closePack();return true;}
    return !!talk;
  },get speaker(){return talk?.job.actor?talk.n.pos:plan.film&&stage()?.joke==='wobble'&&!busy?plan.host:null;},get choosing(){return reviewing||!!talk;},get inventoryOpen(){return pockets;},get vaulting(){return busy?.id==='vault'||busy?.id==='crossing';},get building(){return !!busy&&!busy.gift&&busy.id!=='vault'&&busy.id!=='crossing';},get finishing(){return !!riverFrame?.throwing()||plan.lineup||pockets||reviewing||!!busy||!!talk||chartOpen;},
    get morning(){return {recipeBook,magic,routes,grove,harvest,wallet,errands,market,tale,hud:view,owned,colour,snapshot:snapshot(),stage:stage(),busy,plan,drops,bubble,talking:!!talk,job:stage()?.id,targets:targets(),bag,camp,preview,candidate,reviewing,keepTent,packTent,accepted,hits,tentSlot,confirmTent,cancelTent,chart,backpack,pack,pockets,active,swap,bed};}};
}
