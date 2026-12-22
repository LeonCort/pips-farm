// First Morning home projects. The mayor advances the cottage at dawn.
// Keep payment, order and appearance inside the existing journal transaction.
const hmStages=[
  {size:4,slots:0,price:0},
  {size:6,slots:80,price:24,name:'Från tält till stuga'},
  {size:8,slots:120,price:48,name:'Större rum'},
  {size:8,slots:240,price:84,name:'Bakre rummet'},
  {size:8,slots:320,price:132,name:'Vänstra rummet'},
  {size:8,slots:400,price:184,name:'Högra rummet'},
  {size:8,slots:800,price:300,name:'Övervåningen'},
  {size:8,slots:1600,price:600,name:'Källaren'}
];
// Storage is bought outright. Never allocate one model per empty slot.
const hmStorage=[[2400,72],[3200,96],[4000,120],[5000,144],[7000,168],[9000,192]];
function hmCapacity(s){return s.storage?hmStorage[s.storage-1][0]:hmStages[s.level].slots;}
function hmNextStorage(s){return s.level===7&&!s.balance&&hmStorage[s.storage||0];}
const hmWalls=['#91c7b9','#eebba1','#b3bfdd'],hmFloors=['#cf8c53','#f1c083','#9e6650'];
function hmHouse(data={}){
  return {level:0,balance:0,wall:0,floor:0,dim:false,...data};
}
function hmHouseValid(s){
  if(!s||!Number.isInteger(s.level)||!hmStages[s.level])return false;
  if(s.storage!==undefined&&(!Number.isInteger(s.storage)||s.storage<1||s.storage>hmStorage.length||s.level!==7||s.balance!==0))return false;
  return hmWingValid(s)&&hmDecorValid(s)&&Number.isInteger(s.balance)&&s.balance>=0&&s.balance<=hmStages[s.level].price&&
    Number.isInteger(s.wall)&&!!hmWalls[s.wall]&&Number.isInteger(s.floor)&&!!hmFloors[s.floor]&&
    (s.dim===undefined||typeof s.dim==='boolean')&&(!s.order||(!s.balance&&s.order.to===s.level+1&&
      !!hmStages[s.order.to]&&Number.isSafeInteger(s.order.day)&&s.order.day>0));
}
function hmProject(s,wallet,action){
  if(action==='dawn'){
    if(!s.order||wallet.day<s.order.day||s.order.to!==s.level+1)return false;
    s.level=s.order.to;s.balance=hmStages[s.level].price;delete s.order;return true;
  }
  if(wallet.lesson!==4||s.order)return false;
  if(action==='storage'){
    const next=hmNextStorage(s);
    if(!next||wallet.coins<next[1])return false;
    wallet.coins-=next[1];s.storage=(s.storage||0)+1;return true;
  }
  if(action==='order'&&!s.balance&&hmStages[s.level+1]){
    s.order={day:wallet.day+1,to:s.level+1};return true;
  }
  if(action==='pay'&&s.balance&&wallet.coins>0){
    const give=Math.min(wallet.coins,s.balance,s.level>1?24:4);
    s.balance-=give;wallet.coins-=give;return true;
  }
  return false;
}
function hmExterior(plan,craft,house){
  const tent=plan.pipShelter;
  if(!tent)return;
  plan.refreshPost?.(house);
  // Restoring a journal in the same scene must also restore its original tent.
  const signature=hmStyles.filter(([k])=>k!=='mailbox').map(([k])=>house[k]||0).join('-')+'-'+Math.max(1,house.level);
  if(plan.cottageShell&&(!house.level||signature===plan.cottageVersion)){
    plan.cottageShell(!!house.level);plan.refreshShelter?.(house);return;
  }
  if(!house.level)return plan.refreshShelter?.(house);
  if(plan.cottageShell){
    plan.cottageShell(false);
    const old=plan.cottageGlow.parent;
    tent.remove(old);old.traverse(o=>o.geometry?.dispose());
    plan.cottageGlow.material.dispose();
  }
  plan.cottageVersion=signature;
  const cottage=hmCottageModel(plan,craft,house);
  // The door is hung after the walls are fused, or it would be nailed shut.
  const leaf=cottage.getObjectByName('Door leaf');
  if(leaf)cottage.remove(leaf);
  if(plan.garden){cottage.add(plan.garden());hmFuse(cottage);}
  if(leaf)cottage.add(leaf);
  plan.doorGlow=leaf?.getObjectByName('Door light');
  const pieces=tent.children.map(o=>[o,o.visible]),scale=tent.scale.clone(),name=tent.name;
  // The pane glow sits behind the wooden crossbars. Baked panes are one shape.
  const panes=hmBefore?hmShell().panes:[],pose=new T.Object3D();
  const gleam=new T.InstancedMesh(hmBefore?new T.PlaneGeometry(1,1):hmStageGlow(house.level,house.side===1),
    new T.MeshBasicMaterial({color:0xffcb70}),panes.length||1);
  if(!hmBefore)gleam.setMatrixAt(0,pose.matrix);
  gleam.frustumCulled=false;
  for(const [i,[x,y,z,w,h,turn]] of panes.entries()){
    pose.position.set(x,y,z);pose.rotation.y=turn;pose.scale.set(w-.01,h-.01,1);pose.updateMatrix();
    gleam.setMatrixAt(i,pose.matrix);
  }
  gleam.visible=false;cottage.add(gleam);plan.cottageGlow=gleam;
  tent.add(cottage);
  plan.cottageShell=shown=>{
    for(const [child,visible] of pieces)child.visible=!shown&&visible;
    cottage.visible=shown;tent.name=shown?'Pip cottage':name;
    if(shown)tent.scale.setScalar(1);else tent.scale.copy(scale);
  };
  plan.cottageShell(true);plan.refreshShelter?.(house);
}
// One reusable shell. Refresh the two finish meshes only when a swatch changes.
function hmInterior(scene,craft,w,d,house,doors,wing){
  const cellar=wing==='cellar',loft=wing==='loft';
  const hole=hmWell(doors);
  const cream='#ffe5af',oak='#95502f',panel=loft?'#d99f62':'#34786e',groove=loft?'#efc48c':'#4e9083';
  scene.add(craft((add,oval)=>{
    const {board:b,windowAt,bunch,ring}=houseKit(add,oval);
    for(const [x1,x2,z1,z2] of hmAround(-w-.095,w+.095,-d-.1,d+.1,hole))b((x1+x2)/2,-.14,(z1+z2)/2,x2-x1,.24,z2-z1,'#77442f');
    b(0,1.44,-d-.1,w*2+.3,2.99,.16,oak);
    for(const a of [-1,1]){
      b(a*w,1.39,0,.13,2.82,2*d+.08,cream);
      b(a*w,2.83,0,.2,.11,2*d+.2,oak);
      if(!cellar){
        b(a*(w-.075),.41,0,.05,.82,2*d,panel);
        for(let z=-d+.15;z<d;z+=.31)b(a*(w-.103),.41,z,.017,.79,.032,groove);
        b(a*(w-.07),.84,0,.105,.065,2*d,cream);
      }
      b(a*(w-.04),1.43,-d+.07,.175,2.9,.17,cellar?'#7a4a30':cream);
      b(a*w,1.38,d,.18,2.8,.15,oak);
    }
    for(const {x,y} of hmWindows(w,wing,house.level)){
      if(cellar){
        // A slit under the beam, set deep in a pale stone surround.
        for(const s of [-1,1]){
          b(x,y+s*.2,-d+.13,.9,.08,.2,'#c9b8a5','stone');
          b(x+s*.41,y,-d+.13,.08,.33,.2,'#c9b8a5','stone');
        }
        for(const u of [-.12,.12])b(x+u,y,-d+.18,.028,.32,.028,'#4c4445','metal');
        continue;
      }
      if(loft){
        // The same round pane and brass sun as the gable outside.
        ring(x,y,-d+.19,.55,.062,cream,'boards');ring(x,y,-d+.17,.635,.032,oak,'boards');
        b(x,y,-d+.19,.04,1.08,.04,cream);b(x,y,-d+.19,1.08,.04,.04,cream);
        for(let i=0;i<12;i++){
          const t=i*Math.PI/6;
          oval(x+.725*Math.cos(t),y+.725*Math.sin(t),-d+.13,.042,.042,.035,'#e5a839','brass');
        }
        continue;
      }
      windowAt(x,y,-d+.07,1.05,1.18);
      b(x,2.555,-d+.16,1.54,.06,.085,oak);
      for(const s of [-1,1]){
        for(let i=0;i<3;i++)b(x+s*(.48+i*.09),1.915,-d+.19+i%2*.035,.11,1.22,.075,i%2?'#e49545':'#ffc163','cloth');
        b(x+s*.57,1.61,-d+.255,.3,.085,.065,'#ca6439','cloth');
      }
      bunch(x,1.18,-d+.23,4,.073);
    }
    b(0,2.88,-d,w*2+.29,.15,.22,oak);
    if(cellar){hmStoneWall(b,w,d);hmCellarBeam(b,w,d);}
    else{
      b(0,.41,-d+.025,w*2,.82,.1,panel);
      b(0,.84,-d+.085,w*2,.08,.105,cream);
      for(let x=-w+.15;x<w;x+=.31)b(x,.41,-d+.08,.032,.79,.028,groove);
      b(0,.09,-d+.095,w*2,.145,.07,oak);
    }
    if(loft)hmAttic(add,b,w,d);
    if(loft||cellar)hmArrival(add,oval,b,d,loft);
    else if(!hmBesideMain(wing))b(0,-.045,d+.73,2.08,.085,1.49,oak,'driftwood');
    if(hmBesideMain(wing))b(0,.023,d,w*2,.07,.095,cream);
    else for(const a of [-1,1])b(a*(w+1.04)/2,.023,d,w-1.04,.07,.095,cream);
  }));
  let old='',skin;
  return ()=>{
    const id=house.wall+'-'+house.floor+'-'+house.accent;
    if(id===old)return;old=id;
    if(skin){scene.remove(skin);skin.traverse(o=>o.geometry?.dispose());}
    skin=craft((add,oval)=>{
      const {board:b}=houseKit(add,oval);
      b(0,1.85,-d,2*w,2,.055,hmWalls[house.accent??house.wall],'cloth');
      for(const a of [-1,1])b(a*(w-.07),1.84,0,.025,1.94,d*2,hmWalls[house.wall],'cloth');
      for(const a of [-1,1])for(let z=-d+.24;z<d;z+=.39){
        b(a*(w-.089),1.85,z,.009,1.92,.027,'#fff0c8','cloth');
        // Leave out a dot that would hang past the corner.
        if(z+.21<d)for(let i=0;i<4;i++)b(a*(w-.09),1.08+i*.49,z+.18,.009,.066,.066,cream,'cloth');
      }
      for(let x=-w+.24;x<w;x+=.39){
        b(x,1.85,-d+.034,.027,1.96,.008,'#fff0c8','cloth');
        if(x+.23<w)for(let i=0;i<4;i++)b(x+.18,1.08+i*.49,-d+.038,.066,.066,.008,cream,'cloth',.785);
      }
      const rows=Math.ceil(2*d/.38),size=d*2/rows;
      for(let j=0;j<rows;j++){
        const z=-d+(j+.5)*size,cut=(j%3-1)*w*.55;
        for(const [x1,x2] of [[-w,cut],[cut,w]])
          for(const [l,r,n,f] of hmAround(x1+.006,x2-.006,z-size/2+.006,z+size/2-.006,hole))
            b((l+r)/2,-.019,(n+f)/2,r-l,.038,f-n,hmFloors[house.floor],'driftwood');
      }
    });
    scene.add(skin);
  };
}

// A painted horizon behind the real window bars and a single sun mask for
// both windows. No second camera, render target or additional scene lights.
function hmDaylight(scene,w,d,house,wing){
  const panes=hmWindows(w,wing,house.level);if(!panes.length)return ()=>{};
  const cellar=wing==='cellar',loft=wing==='loft';
  const sky=document.createElement('canvas'),sun=document.createElement('canvas');
  sky.width=256;sky.height=144;sun.width=sun.height=128;
  const c=sky.getContext('2d'),g=sun.getContext('2d');
  g.fillStyle=g.shadowColor='#ffe29e';g.shadowBlur=9;
  if(cellar){
    // Light from a slit fades down the wall. It never reaches the floor.
    const fall=g.createLinearGradient(0,0,0,128);
    fall.addColorStop(0,'#fff0c4');fall.addColorStop(1,'#fff0c400');
    g.shadowBlur=0;g.fillStyle=fall;g.beginPath();
    g.moveTo(34,0);g.lineTo(94,0);g.lineTo(122,128);g.lineTo(6,128);g.fill();
  }else if(loft){
    for(const x of [0,1])for(const y of [0,1]){
      g.beginPath();g.moveTo(60+x*8,60+y*8);
      g.arc(60+x*8,60+y*8,48,(x?y?0:-.5:y?.5:1)*Math.PI,(x?y?.5:0:y?1:1.5)*Math.PI);g.fill();
    }
  }else for(const x of [13,68])for(const y of [13,68])g.fillRect(x,y,47,47);
  const view=new T.CanvasTexture(sky),windows=[],pools=[];
  for(const {x,y} of panes){
    const pane=(cellar?new T.PlaneGeometry(.76,.34):loft?new T.CircleGeometry(.54,32):new T.PlaneGeometry(1.05,1.18))
      .translate(x,y,-d+.167);
    const uv=pane.attributes.uv;
    for(let i=0;i<uv.count;i++){
      uv.setX(i,uv.getX(i)*.5+(x>0?.5:0));
      // Below ground only a strip of sky shows, never the sea.
      if(cellar)uv.setY(i,.62+uv.getY(i)*.3);
    }
    windows.push(pane);
    if(cellar)pools.push(new T.PlaneGeometry(1.15,1.05).translate(x,y-.74,-d+.15));
    else pools.push(new T.PlaneGeometry(1.68,2.38).rotateX(-Math.PI/2)
      .rotateY(-.21).translate(x-.31,.007,-d+1.63));
  }
  const glass=new T.Mesh(mergeUV(windows),new T.MeshBasicMaterial({map:view}));
  const shafts=new T.Mesh(mergeUV(pools),new T.MeshBasicMaterial({map:new T.CanvasTexture(sun),
    transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
  scene.add(glass,shafts);
  let last='';
  return edit=>{
    const f=dayFrac(),night=f>.68&&f<.95,rain=raining(),dawn=f<.18||f>=.95;
    const mode=night?'night':rain?'rain':dawn||f>.58?'gold':'day';
    // The room switch dims the view but cannot turn morning into night.
    glass.material.color.set(house.dim?0x859cc2:0xffffff);
    shafts.visible=!edit&&!house.dim&&!rain&&mode!=='night';
    if(last===mode)return;
    last=mode;
    shafts.material.opacity=mode==='gold'?.39:.27;
    const dark=mode==='night',gold=mode==='gold';
    const [high,low,sea]=dark?['#172856','#7876a1','#345584']:
      rain?['#7997ab','#dae0dc','#69a4ac']:gold?['#fba280','#ffefbf','#63bfc3']:['#65c8ff','#fff8ca','#38c5cd'];
    const skyWash=c.createLinearGradient(0,0,0,94);
    skyWash.addColorStop(0,high);skyWash.addColorStop(1,low);
    c.fillStyle=skyWash;c.fillRect(0,0,256,98);
    function oval(x,y,u,v,col){
      c.fillStyle=col;c.beginPath();c.ellipse(x,y,u,v,0,0,Math.PI*2);c.fill();
    }
    if(dark){
      for(let j=0;j<20;j++)oval((j*83+j*j*7)%256,7+(j*47+j*j*13)%70,1.4,1.4,'#fff6bd');
      oval(165,32,14,14,'#fff4c2');oval(171,28,12,12,'#414979');
    }else{
      if(!rain)oval(165,gold?51:31,17,17,'#ffffdd');
      for(const x of [29,96,220]){
        const y=20+x%23;
        oval(x,y,23,5,'#fff9e4');oval(x-5,y-5,10,7,'#fff9e4');
      }
    }
    oval(18,96,34,21,dark?'#253953':'#629a88');oval(54,97,30,12,dark?'#243653':'#88b79c');
    oval(244,99,36,26,dark?'#243653':'#589986');
    c.fillStyle=sea;c.fillRect(0,94,256,50);
    c.fillStyle=dark?'#96aed4':'#fffad8';
    for(let j=0;j<17;j++)c.fillRect(j*71%256,96+j*11%46,6+j%10,2);
    if(rain){
      c.fillStyle='#ffffff88';
      for(let j=0;j<35;j++)c.fillRect(j*47%256,j*37%144,1.7,7+j%10);
    }
    view.needsUpdate=true;
  };
}

// Leon, 2026-12-21: "our home looks the same despite new upgrades being done."
// Every paid step now changes the silhouette. The pieces are modelled and shaded
// in tools/home_stages.py. All of them stay inside the reserved plot.
const hmBefore=typeof location!=='undefined'&&new URLSearchParams(location.search).get('cottage')==='previous';
// The cellar stair keeps to the side without the mailbox.
function hmStagePieces(level,turned=false){
  // A finished wing swallows the shoulder of the room behind on its side.
  return [[level<2?'cabin':level<6?'house':'tall'],level===3&&['rear',true],(level===3||level===4)&&['rear'],
    level>=4?['wing',true]:['bed',true],level>=5?['wing']:['bed'],level>=7&&['hatch',turned]].filter(Boolean);
}
const hmBytes=(text,Type)=>new Type(Uint8Array.from(atob(text),c=>c.charCodeAt(0)).buffer);
// Mirroring turns every triangle inside out, so its corners change order too.
function hmStageShape(points,corners,mirror){
  const g=new T.BufferGeometry(),pos=new Float32Array(points.length),order=Uint16Array.from(corners);
  for(let i=0;i<pos.length;i++)pos[i]=points[i]*(mirror&&i%3===0?-.001:.001);
  if(mirror)for(let i=0;i<order.length;i+=3)[order[i],order[i+1]]=[order[i+1],order[i]];
  g.setAttribute('position',new T.BufferAttribute(pos,3));g.setIndex(new T.BufferAttribute(order,1));
  return g;
}
// The panes of this step, for the glow after dark.
function hmStageGlow(level,turned){
  const pos=[];
  for(const [name,mirror] of hmStagePieces(level,turned)){
    const list=hmStageModels[name][1];
    for(let i=0;i<list.length;i+=9)for(const k of mirror?[3,0,6]:[0,3,6])
      pos.push(list[i+k]*(mirror?-.001:.001),list[i+k+1]*.001,list[i+k+2]*.001);
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  return g;
}
function hmLeafGlow(){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(hmStageModels.leaf[1].map(v=>v*.001),3));
  return g;
}
// One module from tools/home_stages.py, painted and shaded.
function hmStagePiece(add,name,mirror,paints,speck=.45){
  const shade=new T.Color('#5d3a4e');
  for(const [ink,coat,points,corners,light] of hmStageModels[name][0]){
    const base=paints[ink]||ink,dim=hmBytes(light,Uint8Array);
    // Baked occlusion pulls a face towards plum, never towards grey.
    add(hmStageShape(hmBytes(points,Int16Array),hmBytes(corners,Uint16Array),mirror),(x,y,z,i)=>{
      const c=tone(base,x*31.1+y*53.3+z*77.7,speck),k=1-.54*(1-dim[i]/255);
      const r=c.r,g=c.g,b=c.b;
      return c.setRGB(r*(shade.r+(1-shade.r)*k),g*(shade.g+(1-shade.g)*k),b*(shade.b+(1-shade.b)*k));
    },coat);
  }
}
function hmCottageModel(plan,craft,house){
  if(hmBefore)return hmCottageClassic(plan,craft,house);
  const {level}=house,turned=house.side===1,paint=k=>hmStyleOptions(house,k)[house[k]||0];
  const mix=(c,to,k)=>'#'+new T.Color(c).lerp(new T.Color(to),k).getHexString();
  const wall=paint('siding'),roof=paint('roof'),beam=paint('style'),dusk='#3b1f45';
  const door=paint('door')||campFabrics[plan.homes.find(o=>o.owner==='pip').colour];
  const paints={wall,beam,umber:'#573a30',jamb:mix(beam,'#3b1f2c',.5),hall:'#c98d55',halllight:'#ffd58c',
    door,door2:mix(door,'#5a2320',.26),ridge:mix(roof,dusk,.36),
    roof0:mix(roof,'#ffe3bd',.13),roof1:roof,roof2:mix(roof,dusk,.13),roof3:mix(roof,dusk,.25)};
  const build=pieces=>craft((add,oval)=>{
    const {bunch}=houseKit(add,oval);
    for(const [name,mirror] of pieces){
      hmStagePiece(add,name,mirror,paints);
      const s=mirror?-1:1;
      if(name==='wing')bunch(s*1.79,.72,1.2,5,.074);
      if(name==='tall')bunch(0,2.14,1.69,5,.08);
    }
  });
  const cottage=build(hmStagePieces(level,turned));
  // The door hangs on its own hinge, just inside the frame.
  const leaf=new T.Group();leaf.name='Door leaf';leaf.position.set(.46,0,1.45);leaf.add(build([['leaf']]));
  const light=new T.Mesh(hmLeafGlow(),plan.leafGlow??=new T.MeshBasicMaterial({color:0xffcb70}));
  light.name='Door light';light.visible=false;leaf.add(light);cottage.add(leaf);
  return cottage;
}
// The earlier cottage. Compare with ?cottage=previous. It has one outline from
// the first level to the last and fills the back three rows of the plot.
function hmShell(){
  const w=2.1,front=1.35,window={x:1.43,y:1.17,w:.8,h:.76},dormer={x:1.5,y:2.5,z:1,w:.36,h:.32};
  // Every pane, for the glow after dark: x, y, z, width, height and turn.
  const panes=[-1,1].flatMap(a=>[[a*window.x,window.y,front+.122,window.w,window.h,0],
    [a*dormer.x,dormer.y,dormer.z+.097,dormer.w,dormer.h,0],[a*(w+.097),1.27,.05,.62,.62,a*Math.PI/2]]);
  return {w,front,back:-1.25,bay:1.5,window,dormer,panes};
}
// Small uneven tiles on a gently sagging roof. The rows keep a big slope
// lively from the walking camera, in one merged draw.
function hmTiledRoof(add,color,shade,ridge,umber){
  const base=1.83,run=1.555,rise=1.3,half=2.38,angle=Math.atan2(rise,run),length=Math.hypot(rise,run),rows=6;
  const sag=x=>-.085*(1-(x/half)**2),noise=n=>Math.abs(Math.sin(n*127.1)*43758.5453)%1;
  const a=new T.Color(color),b=new T.Color(shade),light=new T.Color('#fff0cf'),mix=new T.Color();
  for(const s of [-1,1]){
    add(box(2*half-.04,.12,length).rotateX(s*angle).translate(0,base+rise/2-.09,s*run/2),umber,'shingle');
    const columns=s>0?13:6,wide=2*half/columns;
    for(let r=0;r<rows;r++)for(let c=0;c<=columns;c++){
      const shift=r%2?0:wide/2,left=Math.max(-half,-half+c*wide-shift),right=Math.min(half,-half+(c+1)*wide-shift);
      if(right-left<.05)continue;
      const n=noise(r*17+c*5+s),t=(r+.5)/rows,x=(left+right)/2;
      mix.copy(a).lerp(b,.1+.62*n);
      if(n>.8)mix.copy(a).lerp(light,.17);
      add(box(right-left-.014,.075,length/rows+.07).rotateX(s*(angle-.05)).translate(x,base+rise*(1-t)+.075+sag(x)+.012*noise(c+r*9),s*run*t),
        '#'+mix.getHexString(),'clay');
    }
    add(box(2*half-.06,.13,.12).translate(0,base-.08,s*(run-.03)),umber,'boards');
    // A rounded lip softens the long eave.
    add(cyl(.062,.062,2*half,8).rotateZ(Math.PI/2).translate(0,base+.02,s*(run+.02)),shade,'clay');
  }
  for(let i=0;i<9;i++){
    const wide=2*half/9,x=-half+(i+.5)*wide;
    add(cyl(i%2?.125:.14,i%2?.125:.14,wide+.02,10).rotateZ(Math.PI/2).translate(x,base+rise+.1+sag(x),0),ridge,'clay');
  }
}
function hmCottageClassic(plan,craft,house){
  const paint=k=>hmStyleOptions(house,k)[house[k]||0],level=house.level;
  const trim=campFabrics[plan.homes.find(o=>o.owner==='pip').colour];
  const door=paint("door")||trim,{w,front,back,bay,window:pane,dormer}=hmShell();
  const deep=front-back,mid=(front+back)/2;
  return craft((add,oval)=>{
    const {board:b,windowAt,gable,bunch,blossom,lantern,cream,umber}=houseKit(add,oval);
    const wall=house.siding?paint('siding'):'#f8db9e',beam=level>=4?['#ffdfaa','#814531'][house.style||0]:'#a8683c';
    const roof=paint('roof'),shade=['#b55236','#28636d','#50477d','#345339'][house.roof||0];
    const ridge=['#8e3c30','#254d54','#392f5d','#243c2b'][house.roof||0];
    b(0,.01,mid,2*w+.14,.35,deep+.12,'#826352','stone');
    b(0,.98,mid,2*w,1.76,deep,wall,'stone');
    for(let i=0;i<7;i++)b(0,.25+i*.224,front+.004,2*w-.02,.213,.04,house.siding?wall:i%2?'#f7d696':'#f3d091');
    for(const a of [-1,1]){
      b(a*(w-.04),1,front+.005,.13,1.85,.13,cream);
      windowAt(a*pane.x,pane.y,front+.025,pane.w,pane.h,true);
      // The long roof runs sideways. Close its triangular ends.
      const end=new T.Shape();end.moveTo(-deep/2,0);end.lineTo(deep/2,0);end.lineTo(0,1.05);
      add(new T.ExtrudeGeometry(end,{depth:.12,bevelEnabled:false}).rotateY(Math.PI/2).translate(a*(w-.07)-.06,1.8,mid),wall,'boards');
      // A window, a stone skirt and timber braces on the short sides.
      const side=houseKit((g,...skin)=>add(g.rotateY(a*Math.PI/2),...skin),oval),u=-a*mid;
      side.windowAt(-a*.05,1.27,w,.62,.62,true);
      side.board(u,.27,w,deep,.3,.09,'#9a7a64','stone');
      side.board(u,1.8,w+.02,deep+.04,.13,.1,beam);
      side.board(u,.74,w+.02,deep,.09,.08,beam);
      for(const s of [-1,1]){
        side.board(u+s*(deep/2-.05),1.05,w+.02,.12,1.55,.1,beam);
        side.board(u+s*.83,1.27,w+.01,.085,1.12,.07,beam,'boards',s*.46);
        add(box(.1,.16,2.09).rotateX(s*Math.atan2(1.3,1.555)).translate(a*2.41,2.5,s*.79),cream,'boards');
      }
      // Two small attic windows break up the front of the roof.
      const x=a*dormer.x;
      b(x,2.45,dormer.z-.5,.66,.54,1,wall,'boards');
      const face=new T.Shape();face.moveTo(-.33,0);face.lineTo(.33,0);face.lineTo(0,.26);
      add(new T.ExtrudeGeometry(face,{depth:.9,bevelEnabled:false}).translate(x,2.71,dormer.z-.9),wall,'boards');
      gable(x,2.7,dormer.z-.46,.9,1.06,.3,roof,shade,ridge);
      windowAt(x,dormer.y,dormer.z,dormer.w,dormer.h,true);
    }
    hmTiledRoof(add,roof,shade,ridge,umber);
    // The front door has its own small gable, with the sun window above it.
    b(0,1,(front+bay)/2,1.42,1.82,bay-front+.02,cream);
    const face=new T.Shape();face.moveTo(-.76,0);face.lineTo(.76,0);face.lineTo(0,.86);
    add(new T.ExtrudeGeometry(face,{depth:1.2,bevelEnabled:false}).translate(0,1.9,bay-1.2),cream,'boards');
    gable(0,1.9,.9,1.8,1.36,.94,roof,shade,ridge);
    b(-.86,2.86,-.62,.42,1.3,.46,'#a35740','clay');
    b(-.86,3.53,-.62,.53,.15,.57,'#764332','stone');
    const z=bay+.03;
    b(0,.83,z,1.02,1.61,.1,umber);
    b(0,.81,z+.05,.88,1.5,.06,door);
    for(let i=0;i<5;i++)b((i-2)*.17,.81,z+.09,.158,1.46,.03,door);
    b(0,.14,z+.19,1.24,.12,.46,'#bd8b56');
    b(0,.06,z+.4,1.04,.1,.2,'#c9ad8c','stone');
    oval(.3,.83,z+.14,.063,.065,.067,'#ffcf53','brass');
    for(const [r,d,c,k] of [[.27,0,trim,'boards'],[.205,.03,'#ffca65','glass']])
      add(cyl(r,r,.06,24).rotateX(Math.PI/2).translate(0,2.16,z+d),c,k);
    b(0,2.16,z+.068,.036,.41,.035,cream);b(0,2.16,z+.068,.41,.036,.035,cream);
    lantern(.86,1.42,front+.2,.8);
    // Every paid step adds one thing a child can find on the front.
    // Two: full flower boxes, painted like the roof.
    if(level>=2)for(const a of [-1,1]){
      b(a*pane.x,pane.y-.53,front+.14,1.02,.19,.23,roof);
      b(a*pane.x,pane.y-.44,front+.14,1.06,.04,.26,cream);
      bunch(a*pane.x,pane.y-.38,front+.185,6,.086);
    }
    // Three: a striped awning in the colour of the door.
    if(level>=3){
      for(let i=0;i<7;i++){
        const c=i%2?cream:door,x=(i-3)*.17;
        add(box(.172,.045,.44).rotateX(.42).translate(x,1.76,z+.24),c,'cloth');
        add(cyl(.086,.086,.04,10).rotateX(Math.PI/2).translate(x,1.65,z+.43),c,'cloth');
      }
      for(const a of [-1,1])b(a*.6,1.62,z+.2,.045,.045,.4,umber,'metal');
    }
    // Four: painted shutters and corner posts.
    if(level>=4)for(const a of [-1,1]){
      b(a*(w-.04),1.01,front+.08,.115,1.75,.045,beam);
      b(a*.66,.9,z+.02,.1,1.62,.12,beam);
      for(const j of [-1,1]){
        const x=a*pane.x+j*.53;
        b(x,pane.y,front+.07,.21,.88,.05,umber);
        for(const y of [-.2,.2])b(x,pane.y+y,front+.1,.165,.35,.05,beam);
      }
      if(house.style){
        b(a*pane.x,pane.y+.51,front+.13,1.26,.1,.16,umber);
        b(a*.52,1.55,z+.07,.36,.08,.06,beam,'boards',-a*.76);
      }
    }
    // Five: a climbing rose on its trellis, up the corner and over the window.
    if(level>=5){
      for(const x of [1.93,2.13])b(x,.95,front+.15,.035,1.62,.035,beam);
      for(let i=0;i<5;i++)b(2.03,.35+i*.31,front+.17,.26,.035,.03,beam);
      const start=add.beginPlant?.();
      for(let i=0;i<17;i++){
        const u=i/16,up=Math.min(1,u*1.65),over=Math.max(0,u-.6)*2.5;
        const x=2.04-over*1.08+.08*Math.sin(i*2.6),y=.2+up*1.5+.05*Math.cos(i*3.1);
        oval(x,y,front+.21,.135,.1,.075,i%3?'#4f8a3f':'#6ba04a','leaf',i);
      }
      add.endPlant?.(start);
      for(const [x,y,r] of [[2.08,.52,.07],[1.97,.86,.085],[2.1,1.17,.075],[1.98,1.5,.09],[1.7,1.68,.08],[1.36,1.73,.085],[1.06,1.67,.07]])
        blossom(x,y,front+.29,r,y>1.4||x>2.05?'#ee7f8d':'#fff0dc');
    }
    // Six: a big brass sun and boxes of flowers in the attic windows.
    if(level>=6){
      for(let i=0;i<12;i++){
        const t=i*Math.PI/6;
        if(i%2)oval(.36*Math.cos(t),2.16+.36*Math.sin(t),z+.04,.04,.04,.035,'#ffc941','satinEnamel');
        else b(.355*Math.cos(t),2.16+.355*Math.sin(t),z+.04,.15,.055,.04,'#ffc941','satinEnamel',t);
      }
      for(const a of [-1,1]){
        b(a*dormer.x,2.27,dormer.z+.13,.56,.13,.17,door);
        bunch(a*dormer.x,2.37,dormer.z+.15,4,.062);
      }
    }
    // Seven: a sloping cellar hatch with a brass ring, tucked under the window.
    if(level>=7){
      const x=-pane.x;
      add(box(1.02,.1,.42).rotateX(.5).translate(x,.3,front+.2),umber,'boards');
      for(const s of [-1,1])add(box(.44,.07,.38).rotateX(.5).translate(x+s*.235,.345,front+.215),door,'boards');
      for(const s of [-1,1])add(new T.TorusGeometry(.06,.017,5,12).rotateX(-1.07).translate(x+s*.09,.385,front+.24),'#f2bd4b','brass');
      b(x,.12,front+.2,1.08,.22,.4,'#9a8a78','stone');
    }
  });
}

// A postcard of the actual draft. Render only on a swatch tap, without
// touching the saved shelter, the island camera or the indoor scene.
function hmPostcard(canvas,plan,craft,draft){
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-3.5,3.5,2.51,-2.51,.1,30);
  const post=campPost(craft,draft.mailbox);
  post.position.set(draft.side?2.25:-2.25,0,2.1);
  const sun=new T.DirectionalLight(0xffefd7,.46);
  sun.position.set(-4,7,5);
  scene.add(hmCottageModel(plan,craft,draft),post,sun,new T.HemisphereLight(0xfff8ea,0xffd5bd,.68));
  camera.position.set(2.4,4.7,10);camera.lookAt(0,1.45,.4);
  const w=canvas.width,h=canvas.height,ctx=canvas.getContext('2d');
  const target=new T.WebGLRenderTarget(w,h,{encoding:renderer.outputEncoding});
  const old=renderer.getRenderTarget(),alpha=renderer.getClearAlpha(),bend=CURVE.u.strength.value;
  const pixels=ctx.createImageData(w,h);
  try{
    CURVE.u.strength.value=0;
    renderer.setRenderTarget(target);renderer.setClearAlpha(0);renderer.clear();
    renderer.render(scene,camera);
    renderer.readRenderTargetPixels(target,0,0,w,h,new Uint8Array(pixels.data.buffer));
    ctx.putImageData(pixels,0,0);
  }finally{
    renderer.setRenderTarget(old);renderer.setClearAlpha(alpha);CURVE.u.strength.value=bend;
    scene.traverse(o=>o.geometry?.dispose());target.dispose();
  }
}
