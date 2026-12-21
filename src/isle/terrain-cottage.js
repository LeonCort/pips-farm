// First Morning home projects. The mayor advances the cottage at dawn.
// Keep payment, order and appearance inside the existing journal transaction.
const hmStages=[
  {size:4,slots:0,price:0},
  {size:6,slots:80,price:24}
];
const hmWalls=['#91c7b9','#eebba1','#b3bfdd'],hmFloors=['#cf8c53','#f1c083','#9e6650'];
function hmHouse(data={}){
  return {level:0,balance:0,wall:0,floor:0,dim:false,...data};
}
function hmHouseValid(s){
  if(!s||!Number.isInteger(s.level)||!hmStages[s.level])return false;
  return hmDecorValid(s)&&Number.isInteger(s.balance)&&s.balance>=0&&s.balance<=hmStages[s.level].price&&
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
  if(action==='order'&&!s.balance&&hmStages[s.level+1]){
    s.order={day:wallet.day+1,to:s.level+1};return true;
  }
  if(action==='pay'&&s.balance&&wallet.coins>0){
    const give=Math.min(wallet.coins,s.balance,4);
    s.balance-=give;wallet.coins-=give;return true;
  }
  return false;
}
// Fixed camp clearance, even when a friend pitched their tent right beside Pip.
function hmExterior(plan,craft,house){
  const tent=plan.pipShelter;
  if(!tent)return;
  // Restoring a journal in the same scene must also restore its original tent.
  if(plan.cottageShell){
    plan.cottageShell(!!house.level);return;
  }
  if(!house.level)return;
  const trim=campFabrics[plan.homes.find(o=>o.owner==='pip').colour];
  const cottage=craft((add,oval)=>{
    const {board:b,windowAt,gable,bunch,lantern,cream,umber}=houseKit(add,oval);
    b(0,.01,0,2.88,.35,2.36,'#826352','stone');
    b(0,.98,0,2.78,1.76,2.27,'#f8db9e','stone');
    for(let i=0;i<7;i++)b(0,.25+i*.224,1.139,2.76,.213,.04,i%2?'#f7d696':'#f3d091');
    for(const a of [-1,1]){
      b(a*1.35,1,1.14,.13,1.85,.13,cream);
      b(a*1.39,.46,0,.065,.63,2.28,trim);
      windowAt(a*.91,1.18,1.16,.52,.63,true);
      b(a*.91,.72,1.275,.68,.16,.22,trim);
      bunch(a*.91,.84,1.32,4,.075);
    }
    const face=new T.Shape();face.moveTo(-1.39,0);face.lineTo(1.39,0);face.lineTo(0,.98);
    add(new T.ExtrudeGeometry(face,{depth:2.27,bevelEnabled:false}).translate(0,1.8,-1.135),cream,'boards');
    gable(0,1.83,0,3.04,2.58,1.08,'#d15b3b');
    b(-.95,2.44,-.45,.36,1.19,.4,'#a35740','clay');
    b(-.95,3.05,-.45,.46,.15,.49,'#764332','stone');
    b(0,.83,1.19,1,1.59,.13,umber);
    b(0,.81,1.265,.86,1.48,.06,trim);
    for(let i=0;i<5;i++)b((i-2)*.166,.81,1.306,.154,1.44,.03,trim);
    b(0,.14,1.33,1.1,.12,.32,'#bd8b56');
    oval(.29,.83,1.36,.063,.065,.067,'#ffcf53','brass');
    for(const [r,z,c,k] of [[.27,1.17,trim,'boards'],[.205,1.2,'#ffca65','glass']])
      add(cyl(r,r,.06,24).rotateX(Math.PI/2).translate(0,2.12,z),c,k);
    b(0,2.12,1.238,.036,.41,.035,cream);b(0,2.12,1.238,.41,.036,.035,cream);
    lantern(0,1.75,1.36,.69);
  });
  const pieces=tent.children.map(o=>[o,o.visible]),scale=tent.scale.clone(),name=tent.name;
  // The pane glow sits behind the wooden crossbars.
  const gleam=new T.InstancedMesh(new T.PlaneGeometry(.51,.62),new T.MeshBasicMaterial({color:0xffcb70}),2);
  for(let i=0;i<2;i++)gleam.setMatrixAt(i,new T.Matrix4().makeTranslation((2*i-1)*.91,1.18,1.257));
  gleam.visible=false;cottage.add(gleam);plan.cottageGlow=gleam;
  tent.add(cottage);
  plan.cottageShell=shown=>{
    for(const [child,visible] of pieces)child.visible=!shown&&visible;
    cottage.visible=shown;tent.name=shown?'Pip cottage':name;
    if(shown)tent.scale.setScalar(1);else tent.scale.copy(scale);
  };
  plan.cottageShell(true);
}
// One reusable shell. Refresh the two finish meshes only when a swatch changes.
function hmInterior(scene,craft,w,d,house){
  const cream='#ffe5af',oak='#95502f',pine='#34786e';
  scene.add(craft((add,oval)=>{
    const {board:b,windowAt,bunch}=houseKit(add,oval);
    b(0,-.14,0,w*2+.19,.24,d*2+.2,'#77442f');
    b(0,1.44,-d-.1,w*2+.3,2.99,.16,oak);
    for(const a of [-1,1]){
      b(a*w,1.39,0,.13,2.82,2*d+.08,cream);
      b(a*w,2.83,0,.2,.11,2*d+.2,oak);
      b(a*(w-.075),.41,0,.05,.82,2*d,pine);
      for(let z=-d+.15;z<d;z+=.31)b(a*(w-.103),.41,z,.017,.79,.032,'#4e9083');
      b(a*(w-.07),.84,0,.105,.065,2*d,cream);
      b(a*(w-.04),1.43,-d+.07,.175,2.9,.17,cream);
      b(a*w,1.38,d,.18,2.8,.15,oak);
      const x=a*w*.6;
      windowAt(x,1.8,-d+.07,1.05,1.18);
      b(x,2.555,-d+.16,1.54,.06,.085,oak);
      for(const s of [-1,1]){
        for(let i=0;i<3;i++)b(x+s*(.48+i*.09),1.915,-d+.19+i%2*.035,.11,1.22,.075,i%2?'#e49545':'#ffc163','cloth');
        b(x+s*.57,1.61,-d+.255,.3,.085,.065,'#ca6439','cloth');
      }
      bunch(x,1.18,-d+.23,4,.073);
    }
    b(0,2.88,-d,w*2+.29,.15,.22,oak);
    b(0,.41,-d+.025,w*2,.82,.1,pine);
    b(0,.84,-d+.085,w*2,.08,.105,cream);
    for(let x=-w+.15;x<w;x+=.31)b(x,.41,-d+.08,.032,.79,.028,'#4e9083');
    b(0,.09,-d+.095,w*2,.145,.07,oak);
    b(0,-.045,d+.73,2.08,.085,1.49,oak);
    for(const a of [-1,1])b(a*(w+1.04)/2,.023,d,w-1.04,.07,.095,cream);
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
        for(let i=0;i<4;i++)b(a*(w-.09),1.08+i*.49,z+.18,.009,.066,.066,cream,'cloth');
      }
      for(let x=-w+.24;x<w;x+=.39){
        b(x,1.85,-d+.034,.027,1.96,.008,'#fff0c8','cloth');
        for(let i=0;i<4;i++)b(x+.18,1.08+i*.49,-d+.038,.066,.066,.008,cream,'cloth',.785);
      }
      const rows=Math.ceil(2*d/.38),size=d*2/rows;
      for(let j=0;j<rows;j++){
        const z=-d+(j+.5)*size,cut=(j%3-1)*w*.55;
        for(const [x1,x2] of [[-w,cut],[cut,w]])b((x1+x2)/2,-.019,z,x2-x1-.012,.038,size-.012,hmFloors[house.floor],'boards');
      }
    });
    scene.add(skin);
  };
}

// A painted horizon behind the real window bars and a single sun mask for
// both windows. No second camera, render target or additional scene lights.
function hmDaylight(scene,w,d,house){
  const sky=document.createElement('canvas'),sun=document.createElement('canvas');
  sky.width=256;sky.height=144;sun.width=sun.height=128;
  const c=sky.getContext('2d'),g=sun.getContext('2d');
  g.fillStyle=g.shadowColor='#ffe29e';g.shadowBlur=9;
  for(const x of [13,68])for(const y of [13,68])g.fillRect(x,y,47,47);
  const view=new T.CanvasTexture(sky),windows=[],pools=[];
  for(const a of [-1,1]){
    const pane=new T.PlaneGeometry(1.05,1.18).translate(a*w*.6,1.8,-d+.167);
    const uv=pane.attributes.uv;
    for(let i=0;i<uv.count;i++)uv.setX(i,uv.getX(i)*.5+(a>0?.5:0));
    windows.push(pane);
    pools.push(new T.PlaneGeometry(1.68,2.38).rotateX(-Math.PI/2)
      .rotateY(-.21).translate(a*w*.6-.31,.007,-d+1.63));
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
