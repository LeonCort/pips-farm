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
// Fixed camp clearance, even when a friend pitched their tent right beside Pip.
function hmExterior(plan,craft,house){
  const tent=plan.pipShelter;
  if(!tent)return;
  plan.refreshPost?.(house);
  // Restoring a journal in the same scene must also restore its original tent.
  const signature=hmStyles.map(([k])=>house[k]||0).join('-')+'-'+Math.max(1,house.level);
  if(plan.cottageShell&&(!house.level||signature===plan.cottageVersion)){
    plan.cottageShell(!!house.level);return;
  }
  if(!house.level)return;
  if(plan.cottageShell){
    plan.cottageShell(false);
    const old=plan.cottageGlow.parent;
    tent.remove(old);old.traverse(o=>o.geometry?.dispose());
    plan.cottageGlow.material.dispose();
  }
  plan.cottageVersion=signature;
  const cottage=hmCottageModel(plan,craft,house);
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
    for(const {x,y} of hmWindows(w,wing)){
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
    else b(0,-.045,d+.73,2.08,.085,1.49,oak);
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
            b((l+r)/2,-.019,(n+f)/2,r-l,.038,f-n,hmFloors[house.floor],'boards');
      }
    });
    scene.add(skin);
  };
}

// A painted horizon behind the real window bars and a single sun mask for
// both windows. No second camera, render target or additional scene lights.
function hmDaylight(scene,w,d,house,wing){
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
  for(const {x,y} of hmWindows(w,wing)){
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

function hmCottageModel(plan,craft,house){
  const paint=k=>hmStyleOptions(house,k)[house[k]||0];
  const trim=campFabrics[plan.homes.find(o=>o.owner==='pip').colour];
  const door=paint("door")||trim;
  return craft((add,oval)=>{
    const {board:b,windowAt,gable,bunch,lantern,cream,umber}=houseKit(add,oval);
    b(0,.01,0,2.88,.35,2.36,'#826352','stone');
    b(0,.98,0,2.78,1.76,2.27,house.siding?paint('siding'):'#f8db9e','stone');
    for(let i=0;i<7;i++)b(0,.25+i*.224,1.139,2.76,.213,.04,house.siding?paint('siding'):i%2?'#f7d696':'#f3d091');
    for(const a of [-1,1]){
      b(a*1.35,1,1.14,.13,1.85,.13,cream);
      b(a*1.39,.46,0,.065,.63,2.28,trim);
      windowAt(a*.91,1.18,1.16,.52,.63,true);
      b(a*.91,.72,1.275,.68,.16,.22,trim);
      bunch(a*.91,.84,1.32,4,.075);
    }
    const face=new T.Shape();face.moveTo(-1.39,0);face.lineTo(1.39,0);face.lineTo(0,.98);
    add(new T.ExtrudeGeometry(face,{depth:2.27,bevelEnabled:false}).translate(0,1.8,-1.135),cream,'boards');
    const roof=paint('roof'),shade=['#b55236','#28636d','#50477d','#345339'][house.roof||0];
    const ridge=['#8e3c30','#254d54','#392f5d','#243c2b'][house.roof||0];
    gable(0,1.83,0,3.04,2.58,1.08,roof,shade,ridge);
    // Each new wing gets a projecting window gable within the tent plot.
    for(const a of [-1,1])if(house.level>=(a<0?4:5)){
      const x=a*.94;
      b(x,1.69,1.08,1.01,.31,.39,paint('siding'));
      const peak=new T.Shape();peak.moveTo(-.51,0);peak.lineTo(.51,0);peak.lineTo(0,.52);
      add(new T.ExtrudeGeometry(peak,{depth:.65,bevelEnabled:false}).translate(x,1.82,.64),paint('siding'),'boards');
      gable(x,1.82,.81,1.24,1.13,.61,roof,shade,ridge);
      b(x,1.76,1.31,1.02,.09,.09,paint('style'));
      for(let j=-1;j<=1;j++)b(x+j*.11,1.99,1.31,.054,.21-Math.abs(j)*.07,.05,umber);
    }
    b(-.95,2.44,-.45,.36,1.19,.4,'#a35740','clay');
    b(-.95,3.05,-.45,.46,.15,.49,'#764332','stone');
    b(0,.83,1.19,1,1.59,.13,umber);
    b(0,.81,1.265,.86,1.48,.06,door);
    for(let i=0;i<5;i++)b((i-2)*.166,.81,1.306,.154,1.44,.03,door);
    b(0,.14,1.33,1.1,.12,.32,'#bd8b56');
    oval(.29,.83,1.36,.063,.065,.067,'#ffcf53','brass');
    for(const [r,z,c,k] of [[.27,1.17,trim,'boards'],[.205,1.2,'#ffca65','glass']])
      add(cyl(r,r,.06,24).rotateX(Math.PI/2).translate(0,2.12,z),c,k);
    b(0,2.12,1.238,.036,.41,.035,cream);b(0,2.12,1.238,.41,.036,.035,cream);
    lantern(0,1.75,1.36,.69);
    if(house.level>=3)b(0,1.57,1.37,1.15,.082,.23,cream);
    if(house.level>=4){
      for(const sign of [-1,1]){
        b(sign*1.35,1.01,1.214,.095,1.75,.045,paint('style'));
        if(house.style){
          b(sign*.91,1.56,1.31,.87,.1,.16,umber);
          for(const j of [-1,1])b(sign*.91+j*.34,1.19,1.24,.12,.57,.07,paint('style'));
          b(sign*.49,.88,1.29,.109,1.54,.12,paint('style'));
          b(sign*.34,1.54,1.34,.4,.09,.07,paint('style'),'boards',-sign*.76);
        }
      }
    }
    if(house.level>=6){
      // A brass sun in the attic and a stone cellar vent at the step.
      for(let i=0;i<8;i++){
        const a=i*Math.PI/4;
        oval(.32*Math.cos(a),2.12+.32*Math.sin(a),1.25,.04,.04,.035,'#e5a839','brass');
      }
      if(house.level>=7)for(const side of [-1,1]){
        b(side*.94,.16,1.2,.52,.21,.08,umber,'stone');
        for(let i=-1;i<=1;i++)b(side*.94+i*.13,.16,1.26,.04,.2,.04,cream,'metal');
      }
    }
    if(house.level>=5)for(const sign of [-1,1])b(sign*1.12,1.73,1.23,.38,.085,.13,trim);
  });
}

// A postcard of the actual draft. Render only on a swatch tap, without
// touching the saved shelter, the island camera or the indoor scene.
function hmPostcard(canvas,plan,craft,draft){
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-3,3,2.15,-2.15,.1,30);
  const post=campPost(craft,draft.mailbox);
  post.position.set(draft.side?1.19:-1.19,0,1.57);
  const sun=new T.DirectionalLight(0xffefd7,.46);
  sun.position.set(-4,7,5);
  scene.add(hmCottageModel(plan,craft,draft),post,sun,new T.HemisphereLight(0xfff8ea,0xffd5bd,.68));
  camera.position.set(2.4,4.7,10);camera.lookAt(0,1.34,0);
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
