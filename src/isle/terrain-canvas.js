// Grayscale fabric maps are shared by all shelters. Paint seams and occlusion
// once, then let the room lights and dyed material supply the colour.
function campTextiles(){
  if(campTextiles.maps)return campTextiles.maps;
  function paint(size,draw){
    const c=document.createElement('canvas');
    c.width=c.height=size;
    const ctx=c.getContext('2d');
    ctx.scale(size/1024,size/1024);
    draw(ctx);
    const map=new T.CanvasTexture(c);
    map.anisotropy=gfxLow?1:4;
    return map;
  }
  function weave(c,soft=false){
    c.fillStyle='#eee4d9';c.fillRect(0,0,1024,1024);
    c.save();if(soft)c.globalAlpha=.4;
    let seed=339;
    const rand=()=>((seed=seed*16807%2147483647)/2147483647);
    for(let i=0;i<1024;i+=3){
      c.fillStyle='rgba(69,39,26,'+(.03+.1*rand())+')';
      c.fillRect(i,0,1.3,1024);c.fillRect(0,i,1024,1.4);
    }
    for(let i=0;i<(soft?0:12000);i++){
      c.fillStyle=i%2?'#ffffff32':'#6d40301c';
      c.fillRect(rand()*1024,rand()*1024,1+rand()*6,1.4);
    }
    c.restore();
  }
  function shade(c,vertical,stops){
    const g=c.createLinearGradient(0,0,vertical?0:1024,vertical?1024:0);
    for(const [t,a] of stops)g.addColorStop(t,'rgba(49,20,19,'+a+')');
    c.fillStyle=g;c.fillRect(0,0,1024,1024);
  }
  const floor=paint(gfxLow?512:1024,c=>{
    weave(c,true);
    if(morningFestival())fairWeave(c,false);
    c.strokeStyle='#744b3955';c.lineWidth=7;c.strokeRect(26,26,972,972);
    c.setLineDash([8,5]);c.strokeStyle='#fff5dbb0';c.lineWidth=2;
    for(const i of [19,33])c.strokeRect(i,i,1024-i*2,1024-i*2);
    for(const axis of [true,false])shade(c,axis,[[0,.94],[.035,.52],[.14,.18],[.45,0],[.8,.1],[.96,.29],[1,axis?.36:.85]]);
  });
  // The door is a continuation of the groundsheet, darkening towards the outside.
  const flap=paint(256,c=>{
    weave(c,true);
    for(const x of [32,992]){
      c.fillStyle='#653e3050';c.fillRect(x-9,0,18,1024);
      c.fillStyle='#ffdeae65';
      for(let y=0;y<1024;y+=36)c.fillRect(x-2,y,4,19);
    }
    shade(c,true,[[0,.77],[.18,.37],[.5,.57],[1,1]]);
  });
  const canvas=paint(gfxLow?512:1024,c=>{
    weave(c);
    for(let i=1;i<4;i++){
      c.save();c.translate(i*1024/4,0);
      const fold=c.createLinearGradient(-63,0,38,0);
      for(const [t,col] of [[0,'#84604100'],[.56,'#93583820'],[.63,'#69342c46'],[.65,'#ffffff40'],[1,'#ffffff00']])fold.addColorStop(t,col);
      c.fillStyle=fold;c.fillRect(-63,0,101,1024);
      c.fillStyle='#69433436';
      for(let y=0;y<1024;y+=11)c.fillRect(6,y,1.8,6);
      c.restore();
    }
    shade(c,false,[[0,.54],[.08,.14],[.5,0],[.9,.13],[1,.54]]);
    shade(c,true,[[0,.32],[.36,.02],[.56,0],[.85,.18],[.97,.45],[1,.87]]);
  });
  const rug=paint(512,c=>{
    weave(c);
    c.translate(512,512);
    function ring(r,w,col,dash=[]){
      c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.strokeStyle=col;c.lineWidth=w;c.setLineDash(dash);c.stroke();
    }
    ring(499,26,'#492923');ring(480,21,'#ffdea2');ring(445,54,'#994535');
    ring(445,26,'#ffdfa0',[7,22]);ring(406,12,'#ffdea2');ring(378,5,'#ffdea2',[15,11]);
    ring(315,65,'#ffffff24');ring(245,5,'#fee6b644');
  });
  // A field sketch of the landing, with the bend in the river and camp pins.
  const chart=paint(512,c=>{
    c.fillStyle='#ffedbd';c.fillRect(0,0,1024,1024);
    c.scale(1,2);
    c.fillStyle='#95cebf';c.fillRect(25,23,974,466);
    c.strokeStyle='#ffefc0';c.lineWidth=5;
    for(let i=0;i<30;i++){
      const x=52+(i*137)%858,y=52+(i*97)%405;
      c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+12,y+12,x+24,y);c.stroke();
    }
    c.fillStyle='#8eba73';c.strokeStyle='#ffe2a1';c.lineWidth=24;
    c.beginPath();c.moveTo(238,115);
    c.bezierCurveTo(394,39,524,114,622,93);
    c.bezierCurveTo(860,51,969,314,770,381);
    c.bezierCurveTo(718,419,605,357,515,402);
    c.bezierCurveTo(306,481,52,307,238,115);
    c.closePath();c.stroke();c.fill();
    c.strokeStyle='#95cebf';c.lineWidth=22;
    c.beginPath();c.moveTo(327,417);c.bezierCurveTo(246,47,572,313,889,173);c.stroke();
    for(const [x,y] of [[420,311],[574,268],[707,300]]){
      c.fillStyle='#be5440';c.fillRect(x-24,y-12,48,36);
      c.beginPath();c.moveTo(x-36,y-6);c.lineTo(x,y-38);c.lineTo(x+36,y-6);c.fill();
      c.fillStyle='#ffe6aa';c.fillRect(x-8,y+2,16,22);
    }
    c.fillStyle='#ed9344';c.beginPath();c.arc(106,98,36,0,Math.PI*2);c.fill();
  });
  const spot=paint(128,c=>{
    const g=c.createRadialGradient(512,512,0,512,512,512);
    for(const [t,a] of [[0,1],[.21,.78],[.51,.35],[.8,.07],[1,0]])g.addColorStop(t,'rgba(255,255,255,'+a+')');
    c.fillStyle=g;c.fillRect(0,0,1024,1024);
  });
  const tarp=paint(gfxLow?512:1024,c=>{
    weave(c);
    if(morningFestival())fairWeave(c,true);
    for(const angle of [0,Math.PI/2]){
      c.save();c.translate(512,512);c.rotate(angle);
      for(const x of [-258,0,258]){
        const fold=c.createLinearGradient(x-25,0,x+32,0);
        for(const [t,col] of [[0,'#44415100'],[.4,'#44415120'],[.5,'#ffffff3b'],[1,'#ffffff00']])fold.addColorStop(t,col);
        c.fillStyle=fold;c.fillRect(x-25,-512,57,1024);
      }
      c.restore();
    }
    for(const axis of [true,false])shade(c,axis,[[0,.32],[.18,.04],[.52,0],[.82,.03],[1,.23]]);
  });
  return campTextiles.maps={floor,flap,canvas,rug,spot,chart,tarp};
}

// Shared lens and focus distance. A larger room buys floor space, not a smaller Pip.
const campLens={fov:25,pitch:29,distance:12.8,height:.66};
const campHome={w:2.24,d:2.32,eave:1.42,peak:2.65};
const campOffice={w:4.35,d:3.4,eave:2.62,peak:4.2};
function campInterior(scene,key,w,d,fabric,obstacles,lamp,porch,house){
  const maps=campTextiles(),office=key==='host';
  const surface=(geo,map,color)=>{
    const mesh=new T.Mesh(geo,islandTint('cloth',{color,map,side:T.DoubleSide}));
    scene.add(mesh);return mesh;
  };
  if(!house){
  const dye=office?'#dcae89':'#82694f';
  surface(new T.PlaneGeometry(w*2,d*2).rotateX(-Math.PI/2),maps.floor,dye);
  surface(new T.PlaneGeometry(2*porch.half,porch.length).rotateX(-Math.PI/2)
    .translate(0,.004,d+porch.length/2),maps.flap,dye);
  // The straight side panels meet a pitched back sewn from a single piece.
  const {eave,peak}=office?campOffice:campHome;
  const outline=new T.Shape();
  outline.moveTo(-w,0);outline.lineTo(w,0);outline.lineTo(w,eave);
  outline.lineTo(0,peak);outline.lineTo(-w,eave);
  const wall=new T.ShapeGeometry(outline),uv=wall.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setXY(i,.5+uv.getX(i)/(w*2),uv.getY(i)/peak);
  surface(wall.translate(0,0,-d),maps.canvas,fabric);
  for(const s of [-1,1]){
    const side=new T.PlaneGeometry(d*2,eave).rotateY(-s*Math.PI/2);
    surface(side.translate(s*w,eave/2,0),maps.canvas,fabric);
  }
  if(!office){
    // Dye the centre while leaving the woven border in its natural colours.
    const g=new T.CircleGeometry(1.13,64,0,Math.PI*2);
    const inner=new T.CircleGeometry(.895,64);
    // Keep the groundsheet's square hem out of the round rug.
    const coords=inner.attributes.uv;
    for(let i=0;i<coords.count;i++)coords.setXY(i,.14+.72*coords.getX(i),.14+.72*coords.getY(i));
    surface(g.rotateX(-Math.PI/2).translate(0,.012,.28),maps.rug,'#ffedcb').userData.hmRound=true;
    surface(inner.rotateX(-Math.PI/2).translate(0,.016,.28),maps.floor,
      {pip:'#399289',west:'#9b4357',east:'#355e89'}[key]).userData.hmRound=true;
  }else{
    surface(new T.PlaneGeometry(1.42,.74).translate(1.26,1.86,-d+.105),maps.chart,'#ffffff');
    surface(new T.PlaneGeometry(7.43,5.36).rotateX(-Math.PI/2).translate(0,.018,.036),maps.tarp,'#76acd6');
  }
  }
  if(lamp||house){
    const glow=new T.Sprite(new T.SpriteMaterial({map:maps.spot,color:0xffbe61,depthWrite:false,
      transparent:true,blending:T.AdditiveBlending,opacity:.42}));
    // Keep the billboard clear of the floor. The bulb lights the groundsheet.
    glow.scale.set(1.14,1.14,1);scene.add(glow);
    const bulb=new T.PointLight(0xffce81,1.43,5.25);
    // At home hmTickDecor has the one light of the room.
    if(!house)scene.add(bulb);
    // A placed floor lamp takes over from the portable lantern.
    lamp??={};
    lamp.update=()=>{
      const placed=hmInstead(obstacles,'lantern');
      glow.visible=bulb.visible=!!(placed||lamp.mesh);
      if(!glow.visible)return;
      const {x,z}=placed||lamp;
      const h=placed?1.14:.425;
      bulb.position.set(x,h+(placed?.29:.43),z+.04);glow.position.set(x,h,z+.25);
      if(lamp.mesh)lamp.mesh.visible=!placed;
    };
  }
  // One instanced draw for soft contact shadows, including moved furniture.
  const shades=384;
  const shade=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),
    new T.MeshBasicMaterial({map:maps.spot,color:0x230f18,transparent:true,opacity:.78,depthWrite:false}),shades);
  shade.frustumCulled=false;scene.add(shade);
  const mat=new T.Matrix4();
  function contact(x,z,a,b,y=.042){
    if(shade.count===shades)return;
    mat.makeScale(a,1,b).setPosition(x,y,z);
    shade.setMatrixAt(shade.count++,mat);
  }
  return (guest,edit)=>{
    shade.count=0;
    lamp?.update();
    // A held object still owns its saved position until confirmation.
    // Draw only the moving shadow, keeping collision and save state intact.
    const preview=edit?.home&&hmSolid(edit);
    for(let i=0;i<obstacles.length+(preview?1:0);i++){
      const o=obstacles[i]||edit;
      if(o.home&&o.mesh.visible===false)continue;
      if(guest&&o.action===0)continue;
      if(o.portable){if(lamp.mesh.visible)contact(o.x,o.z,1.14,1.08);continue;}
      const kind=o.key?hmKinds[hmKind(o.key)]:{};
      if(o.home&&kind.small){
        // The child's one-tile grab area is much wider than a cup's foot.
        const width=kind.foot||.65;
        contact(o.x,o.z,width,width);contact(o.x,o.z,width*.66,width*.66);continue;
      }
      // Let the soft edge extend beyond the footprint even on wide desks.
      contact(o.x,o.z,o.a*3.5+.32,o.b*3.5+.34);
      contact(o.x,o.z,o.a*2.45,o.b*2.35);
      if(kind.feet){
        const [across,along,a,b]=kind.feet,side=across*(o.home&&kind.slim||1);
        for(const s of [-1,1])for(const t of [-1,1])contact(o.x+s*(o.turn%2?along:side),o.z+t*(o.turn%2?side:along),a,b);
      }
    }
    if(guest){
      const {x,z}=guest.position;
      contact(x,z,office?1.64:1.35,1.02);
      contact(x,z,.85,.46);
    }else if(!office&&key!=='pip')contact(0,-1.43,1.35,.86);
    // Follow the steps between floors, but never a jump or the bed.
    const step=porch.rise&&pip.position.z>d?pip.position.y+.02:.042;
    if(pip.position.y<.3||step!==.042){
      contact(pip.position.x,pip.position.z,1.31,step===.042?.91:.4,step);
      contact(pip.position.x,pip.position.z,.76,step===.042?.42:.3,step);
    }
    // Send only the shadows in use, not the whole reserve.
    shade.instanceMatrix.updateRange.count=shade.count*16;
    shade.instanceMatrix.needsUpdate=true;
  };
}

// Project the outer grid onto a rounded box. The centre faces stay flat
// and retain their original UVs through the normal island finish pass.
function campSoftBox(w,h,d,r){
  const g=new T.BoxGeometry(1,1,1,3,3,3),p=g.attributes.position;
  const q=new T.Vector3(),v=new T.Vector3();
  r=Math.min(r,w*.47,h*.47,d*.47);
  const core=new T.Vector3(w/2-r,h/2-r,d/2-r);
  for(let i=0;i<p.count;i++){
    q.fromBufferAttribute(p,i);
    v.set(Math.sign(q.x),Math.sign(q.y),Math.sign(q.z));
    q.set(Math.abs(q.x)>.4?v.x:0,Math.abs(q.y)>.4?v.y:0,Math.abs(q.z)>.4?v.z:0);
    v.multiply(core).addScaledVector(q.normalize(),r);
    p.setXYZ(i,v.x,v.y,v.z);
  }
  return g;
}

function campJoinery(add,finish='boards'){
  return (x,y,z,w,h,d,c,k=finish,r=.058)=>{
    const g=Math.min(w,h,d)<.055?box(w,h,d):campSoftBox(w,h,d,r);
    add(g.translate(x,y,z),c,k);
  };
}

function campWorkshop(add,oval,limb,obstacle){
  const b=campJoinery(add,'sandedWood'),{disk}=houseKit(add,oval);
  const wood='#b97547',honey='#d69959',mint='#287e76',ink='#344556',iron='#839197',paper='#fff1cb';
  const v=(...args)=>new T.Vector3(...args);
  function handle(x,y,z){
    b(x,y,z,.27,.055,.058,ink,'metal');
    b(x,y+.01,z+.025,.21,.03,.044,'#efc477','brass');
  }
  function parcel(x,y,z,w,h,d){
    b(x,y+h/2,z,w,h,d,'#cb9861','kraftPaper');
    b(x,y+h+.004,z,.12,.012,d+.008,'#ffdea2','cloth');
    b(x,y+h*.78,z+d/2,.12,h*.42,.015,'#ffdea2','cloth');
    b(x-w*.26,y+h*.39,z+d/2,.22,.12,.017,paper,'cloth');
  }
  // Shipments, tea and field notebooks share the rear storage corner.
  parcel(-3.39,.02,-2.61,1.31,.69,1.04);
  parcel(-3.51,.72,-2.66,.96,.58,.82);
  parcel(-3.61,.02,-1.69,.75,.49,.67);
  obstacle(-3.4,-2.27,.68,.94);
  b(-2.01,.36,-2.67,1.33,.68,.9,mint);
  b(-2.01,.75,-2.67,1.47,.12,1.03,honey);
  b(-2.01,.43,-2.2,1.18,.4,.06,'#69ac9b');handle(-2.01,.46,-2.13);
  obstacle(-2.01,-2.67,.73,.53);
  oval(-2.21,1,-2.76,.24,.21,.23,'#f8af37','metal');
  disk(-2.21,1.19,-2.76,.135,.05,ink,'metal');
  add(new T.TorusGeometry(.205,.023,6,20).translate(-2.21,1.14,-2.76),ink,'metal');
  limb(v(-2.37,1,-2.76),v(-2.56,1.14,-2.76),.08,.044,'#f8af37','metal');
  for(const [x,z,c] of [[-1.6,-2.7,paper],[-1.88,-2.41,'#89cde0']]){
    disk(x,.917,z,.108,.2,c,'clay');disk(x,1.02,z,.087,.009,'#63321e','clay');
    add(new T.TorusGeometry(.055,.016,5,14).translate(x+.113,.93,z),c,'clay');
  }
  // Research desk faces the open floor, with a specimen tray and lens.
  const desk=-3.27;
  b(desk,.39,-.45,.98,.74,1.5,wood);
  b(desk,.81,-.45,1.15,.13,1.66,honey);
  for(const z of [-.84,-.12]){
    b(desk-.01,.9,z,.72,.05,.54,paper,'cloth');
    for(let i=0;i<3;i++)oval(desk-.23+i*.2,.977,z,.083,.086,.12,['#659898','#c87450',iron][i],'stone');
  }
  limb(v(desk-.38,.91,-.64),v(desk-.38,1.37,-.64),.034,.033,ink,'metal');
  add(new T.TorusGeometry(.226,.04,8,28).translate(desk-.15,1.37,-.64),'#efb94e','brass');
  obstacle(desk,-.45,.58,.84,3,.94);
  // A deep worktop on a drawer pedestal, open tool shelf and vise.
  b(2.07,.96,-2.42,3.83,.18,1.59,honey,'sandedWood',.083);
  obstacle(2.07,-2.42,1.92,.8,1,1.04);
  b(2.98,.45,-2.48,1.43,.88,1.24,'#85482a');
  for(let i=0;i<3;i++){
    b(2.98,.19+i*.265,-1.81,1.32,.24,.123,wood);
    handle(2.98,.19+i*.265,-1.72);
  }
  for(const z of [-2.94,-1.93])b(.44,.45,z,.18,.89,.18,wood);
  b(1.38,.16,-2.47,1.8,.14,1.2,wood);
  parcel(1.56,.23,-2.33,.89,.5,.75);
  disk(.82,.46,-2.32,.19,.44,iron,'metal');
  b(.62,.95,-1.58,.44,.28,.2,ink,'metal');
  limb(v(.26,.86,-1.42),v(.96,.86,-1.42),.026,.026,iron,'metal');
  b(2.09,1.064,-2.37,2.1,.025,1.13,mint,'cloth');
  for(let i=0;i<11;i++)b(1.14+i*.19,1.08,-2.37,.009,.006,1.04,'#86c2ac','cloth');
  for(let i=0;i<6;i++)b(2.09,1.08,-2.84+i*.19,1.98,.006,.009,'#86c2ac','cloth');
  add(box(1.05,.045,.11).rotateY(-.38).translate(1.81,1.12,-2.44),paper,'wood');
  b(2.64,1.14,-2.19,.67,.085,.092,wood);
  b(2.37,1.16,-2.19,.148,.154,.36,ink,'metal');
  for(let j=0;j<3;j++){
    const x=.48+j*.21;
    disk(x,1.24,-2.86,.091,.38,paper,'cloth');
    disk(x,1.441,-2.86,.062,.025,wood,'cloth');
  }
  disk(3.55,1.26,-2.76,.19,.42,'#e48049','clay');
  for(let j=-1;j<2;j++)limb(v(3.55,1.37,-2.76),v(3.55+j*.16,1.77-j*.07,-2.76),.024,.024,ink,'wood');
  // Locking trunk and shop kiosk flank the entrance.
  const chest=-3.21,kiosk=3.45;
  b(chest,.41,1.96,1.56,.78,1.2,'#759d96','satinEnamel',.1);
  b(chest,.86,1.96,1.64,.26,1.25,'#f0ad43','satinEnamel',.12);
  for(const x of [chest-.48,chest+.48])b(x,.72,2.59,.131,.32,.067,ink,'metal');
  handle(chest,.5,2.58);obstacle(chest,1.96,.82,.63,4,.86);
  b(kiosk,.84,1.89,1.19,1.64,1.13,'#369586','satinEnamel',.13);
  b(kiosk,1.59,1.93,1.21,.34,1.13,'#b3daca','satinEnamel',.13);
  b(kiosk,1.23,2.46,1.02,.87,.23,'#d7e3cf','satinEnamel',.105);
  b(kiosk,1.29,2.59,.81,.56,.091,ink,'metal');
  b(kiosk,1.29,2.645,.67,.43,.024,'#7cdae1','glass');
  disk(kiosk,.077,1.91,.64,.14,ink,'metal');
  b(kiosk,.811,2.601,1.03,.12,.49,iron,'metal');
  for(let j=0;j<4;j++)b(kiosk-.27+j*.18,.89,2.65,.134,.05,.123,j===3?'#ffc455':ink,'metal');
  b(kiosk,.49,2.47,.58,.084,.08,ink,'metal');
  for(let i=0;i<3;i++)add(new T.TorusGeometry(.32,.038,6,28).rotateY(1.57).translate(kiosk-.7-i*.068,.51,1.89),ink,'rubber');
  obstacle(kiosk-.11,1.97,.78,.85,2,1.27);
  for(const [x,z,c] of [[-2.21,-1.39,'#c96245'],[-1.79,-.56,'#e6a848'],[2.48,-.78,'#468982']]){
    b(x,.124,z,.74,.205,.68,c,'cloth',.1);
    b(x,.23,z,.67,.047,.61,c,'cloth');obstacle(x,z,.37,.34);
  }
}

// Portable canvas shelters. Furnishings use floor coordinates, independent
// of the size and position of the pitched shell on the island.
function campCanvas(craft,key,house,wing=false){
  const tiles=house?hmWidth(wing,house.level):4,depthTiles=wing?6:tiles;
  const office=key==='host',{w,d,eave,peak}=house?{w:tiles*hmStep+.08,d:depthTiles*hmStep+.12}:office?campOffice:campHome;
  const porch=hmPorch(wing);
  const fabric={pip:'#f79a47',host:'#368e81',west:'#e78274',east:'#4889ac'}[key];
  const obstacles=[],scene=new T.Scene(),camera=new T.PerspectiveCamera(campLens.fov,1,.1,65);
  scene.background=new T.Color('#080709');
  const ambient=office?new T.HemisphereLight(0xfff6e8,0xd7e2ee,.76):new T.HemisphereLight(0xffe6c6,0xc09894,.47);scene.add(ambient);
  const sun=new T.DirectionalLight(office?0xffffff:0xffe0c3,office?.48:.23);
  sun.position.set(1,7,3);scene.add(sun);
  function obstacle(x,z,a,b,action,height){obstacles.push({x,z,a,b,action,height});}
  const resident=office?[-.71,-1.38]:[0,-1.43];
  let lamp=null;
  if(!office&&!house){
    // A wire bail, rolled brim and fuel knob give the little light a silhouette
    // even against the brightest panel. Batch everything except the diffuser.
    lamp={x:-1.56,z:1.28,mesh:craft((add,oval,limb)=>{
      const {disk}=houseKit(add,oval),ink='#234342',gold='#e4a857';
      disk(0,.045,0,.222,.08,ink,'satinEnamel',.24);
      disk(0,.132,0,.168,.1,ink,'satinEnamel',.219);
      disk(0,.19,0,.128,.045,gold,'brass');
      disk(0,.24,0,.191,.064,ink,'satinEnamel',.12);
      disk(0,.63,0,.117,.094,ink,'satinEnamel',.292);
      disk(0,.584,0,.293,.018,gold,'brass');
      disk(0,.72,0,.098,.092,ink,'satinEnamel');
      disk(0,.775,0,.123,.027,gold,'brass');
      oval(.112,.127,.18,.048,.045,.047,gold,'brass');
      for(const side of [-1,1]){
        const v=(x,y)=>new T.Vector3(side*x,y,.035);
        limb(v(.165,.255),v(.192,.588),.016,.016,ink,'metal');
        limb(v(.103,.719),v(.163,.88),.012,.012,gold,'brass');
        limb(v(.163,.88),v(0,.978),.012,.012,gold,'brass');
      }
    })};
    // A frosted diffuser avoids reflecting its own point light.
    const glass=new T.Mesh(new T.CylinderGeometry(.145,.157,.32,24),
      new T.MeshBasicMaterial({color:0xffe6a3}));
    glass.position.y=.424;lamp.mesh.add(glass);
    lamp.mesh.position.set(lamp.x,0,lamp.z);scene.add(lamp.mesh);
    obstacles.push({x:lamp.x,z:lamp.z,a:.28,b:.28,portable:true});
  }
  const shell=house?new T.Group():craft((add,oval,limb)=>{
    const {bunch,disk}=houseKit(add,oval),b=campJoinery(add);
    const v=(...args)=>new T.Vector3(...args);
    const pole='#809297',joint='#35494a';
    b(0,-.077,0,w*2+.035,.142,2*d+.02,office?'#906d50':'#573928','leather');
    if(office){
      const bar=(a,b)=>limb(v(...a),v(...b),.034,.034,pole,'metal');
      bar([-w,2.62,-d+.09],[w,2.62,-d+.09]);
      for(const s of [-1,1]){
        const x=s*(w-.18);
        bar([x,2.1,-d],[x,2.1,d]);bar([x,.72,-d],[x,.72,d]);
        bar([s*w,2.62,-d],[0,4.2,-d]);
        bar([s*(w-.05),.07,-d],[x,2.62,-d+.095]);
        for(const z of [-d+.11,-.16,d-.06]){
          bar([s*(w-.04),0,z],[x,2.1,z]);
          disk(x,2.1,z,.061,.16,joint,'metal');
          disk(s*(w-.04),.064,z,.097,.118,joint,'rubber');
        }
        for(const z of [-d+.11,d-.06])bar([x,.72,z],[x,2.1,z>0?z-1.6:z+1.6]);
        for(let i=0;i<5;i++)disk(s*3.63,.028,-2.54+i*1.29,.047,.015,pole,'brass');
      }
      campWorkshop(add,oval,limb,obstacle);
      obstacle(...resident,.38,.38,0,1);
    }else{
      for(const s of [-1,1]){
        for(const z of [-d+.025,d])limb(v(s*(w-.025),0,z),v(s*(w-.025),eave,z),.034,.034,'#74462e','leather');
        limb(v(s*w,eave,-d),v(0,peak,-d),.032,.032,'#74462e','leather');
        limb(v(s*w,eave,-d),v(s*w,eave,d),.03,.03,'#865739','leather');
      }
      // Sew the gable to the side panels at the eaves. Pip's trail pennant
      // stays above furniture so the starter floor is entirely customisable.
      b(0,eave,-d+.009,w*2,.021,.015,fabric,'cloth');
      if(key==='pip'){
        const x=1.18,z=-d+.058;
        limb(v(x-.41,1.51,z),v(x+.41,1.51,z),.026,.026,'#84472b','sandedWood');
        const flag=new T.Shape();
        flag.moveTo(-.315,0);flag.lineTo(.315,0);flag.lineTo(.315,-.61);
        flag.lineTo(0,-.8);flag.lineTo(-.315,-.61);
        add(new T.ExtrudeGeometry(flag,{depth:.014,bevelEnabled:false}).translate(x,1.51,z),'#286e68','cloth');
        add(cyl(.112,.112,.018,20).rotateX(Math.PI/2).translate(x+.09,1.29,z+.022),'#ffbd50','cloth');
        for(const [dx,size,c] of [[-.084,.183,'#ffe7ba'],[.122,.132,'#7fba99']]){
          const hill=new T.Shape();
          hill.moveTo(-size,0);hill.lineTo(0,size*1.35);hill.lineTo(size,0);
          add(new T.ExtrudeGeometry(hill,{depth:.01,bevelEnabled:false}).translate(x+dx,1,z+.037+dx*.06),c,'cloth');
        }
      }else{
        b(1.34,.39,-1.7,1.28,.78,.85,'#986342','sandedWood',.11);
        b(1.34,.78,-1.7,1.33,.102,.91,'#ce884f','sandedWood');
        // A garden for Rut and a pond yacht for Tage share one trunk footprint.
        b(1.34,.56,-1.26,.23,.17,.052,'#e6ac58','brass');
        b(1.34,.56,-1.226,.07,.07,.026,'#66452b','metal');
        if(key==='west'){
          for(const [x,r,n] of [[1.06,.22,3],[1.68,.15,2]]){
            disk(x,.83+r*.64,-1.69,r,r*1.28,'#b95538','clay',r*.68);
            disk(x,.83+r*1.2,-1.69,r*1.11,r*.3,'#ffcb71','ceramic');
            bunch(x,.83+r*1.54,-1.69,n,r*.56);
          }
        }else{
          b(1.34,.87,-1.7,.67,.085,.31,'#61412e','sandedWood');
          add(cyl(.5,.32,.16,16).scale(1,1,.41).translate(1.34,.985,-1.7),'#bd4932','satinEnamel');
          disk(1.31,1.35,-1.7,.021,.68,'#935428','sandedWood');
          for(const side of [-1,1]){
            const sail=new T.Shape();
            sail.moveTo(0,0);sail.lineTo(side*.35,0);sail.lineTo(0,side<0?.55:.39);
            add(new T.ExtrudeGeometry(sail,{depth:.025,bevelEnabled:false}).translate(1.31+side*.033,1.094,-1.7),
              side<0?'#fff0c8':'#ffb43c','cloth');
          }
        }
        obstacle(1.34,-1.7,.65,.45);
      }
    }
    b(0,-.036,d+porch.length/2,porch.half*2,.068,porch.length,'#34251e','cloth',.015);
  });
  scene.add(shell);
  const doors=house?hmDoors(house.level,tiles,wing):[];
  if(doors.length)hmDoorArt(craft,{scene,w,d,doors});
  const daylight=house?hmDaylight(scene,w,d,house,wing):null;
  const refresh=house?hmInterior(scene,craft,w,d,house,doors,wing):null;refresh?.();
  const lightRoom=campInterior(scene,key,w,d,fabric,obstacles,lamp,porch,house);
  const r=campLens.distance,h=campLens.height,pitch=campLens.pitch*Math.PI/180;
  const up=Math.sin(pitch),back=Math.cos(pitch),f=Math.tan(campLens.fov*Math.PI/360);
  const travel=d-campHome.d;
  let pan=0,depth=travel,orbit=0,overview=0;
  const fullTent=key==='pip'&&!(new URLSearchParams(location.search).get('home')==='previous'&&new URLSearchParams(location.search).has('practice'));
  const turnTo=(from,to,t)=>from+Math.atan2(Math.sin(to-from),Math.cos(to-from))*t;
  // A wall has its own vertical work plane. The front is normally cut away.
  let wallLens,activeCamera=camera;
  function draw(dt,edit,talking,guest,benchTime=-1,handoff=null){
    // Pan only into the floor space beyond the starter room. On narrow
    // displays allow extra lateral travel to keep the far corners accessible.
    const a=innerWidth/innerHeight;
    const halfView=(r-back*campHome.d+up*h)*a*f;
    const edge=Math.max(.045,w-halfView+.08);
    const x=edit?.x??pip.position.x,z=edit?.z??pip.position.z;
    const focusX=clamp(x*edge/Math.max(.5,w-.5),-edge,edge);
    const focusZ=clamp(z*.56,-travel-.08,travel+.08);
    pan=clamp(pan+(focusX-pan)*(1-Math.exp(-dt*9)),-edge,edge);
    depth+=(focusZ-depth)*(1-Math.exp(-dt*8));
    camera.aspect=a;camera.position.set(pan,h+r*up,r*back+depth);camera.lookAt(pan,h,depth);
    // Orbit into a two-shot as outdoors. Stage the pair on the clear rug
    // for this render only, so talking from a corner never moves the player.
    const yaw=pip.rotation.y,gYaw=guest?.rotation.y;
    orbit=reduced?+talking:clamp(orbit+(talking?dt/.58:-dt/.38),0,1);
    const t=smooth(0,1,orbit);
    if(!gfxLow)sun.position.set(1+t,7-3*t,3+t);
    if(orbit&&guest){
      const angle=office?-.54:-.19,span=handoff?.609:office?.88:.76;
      const dx=span*Math.cos(angle),dz=-span*Math.sin(angle);
      const cx=office?0:.24,cz=office?-.45:.42;
      const pose=smooth(0,.84,orbit);
      pip.position.set(x+(cx+dx-x)*pose,pip.position.y,z+(cz+dz-z)*pose);
      guest.position.x=resident[0]+(cx-dx-resident[0])*pose;
      guest.position.z=resident[1]+(cz-dz-resident[1])*pose;
      // Face across the basket so the near paws reach the same rim as the far ones.
      const turnIn=handoff?1.49:1.10;
      pip.rotation.y=turnTo(yaw,angle-turnIn,pose);
      guest.rotation.y=turnTo(gYaw,angle+turnIn,pose);
      const from=Math.atan2(pan-cx,r*back+depth-cz);
      const turn=from+(angle-from)*t,dist=Math.max(2.83,(2*span+1.48)/a)/(2*f);
      const radius=Math.hypot(pan-cx,r*back+depth-cz)*(1-t)+dist*t;
      // See more of the floor in portrait, keeping the eyes above the card.
      const narrow=1-smooth(.6,1.2,a);
      camera.position.set(cx+Math.sin(turn)*radius,(h+r*up)*(1-t)+(1.34+dist*(.09+.18*narrow))*t,cz+Math.cos(turn)*radius);
      camera.lookAt(pan+(cx-pan)*t,h+(.40+.23*narrow-h)*t,depth+(cz-depth)*t);
      camera.near=Math.max(.1,(radius-1.63)*smooth(.12,.72,orbit));
    }else camera.near=.1;
    camera.fov=campLens.fov;
    if(benchTime>=0){
      // Stay on the mallet side, opening up for the overhead prize.
      const turn=smooth(0,1.73,benchTime),pop=smooth(1.72,2.79,benchTime);
      const angle=2.42+.46*turn-2.41*pop,radius=2.48-.34*turn+2.05*pop;
      camera.position.set(x+Math.sin(angle)*radius,3.27-.32*turn+.22*pop,z+Math.cos(angle)*radius);
      camera.lookAt(x+.23*(1-pop),1.22+.16*pop,z-.19*(1-pop));
      camera.fov=Math.max(36+7*pop,2*Math.atan((.253-.03*pop)/a)*180/Math.PI);
    }
    if(fullTent){
      // Frame the near corners in portrait. Only ease on release, so the first
      // touch in the editor is always projected through the fixed edit lens.
      overview=edit?.home?1:reduced?0:Math.max(0,overview-dt/.38);
      const mix=smooth(0,1,overview),rest=Math.max(r*tiles/4,(w+.14)/(a*f)+back*d);
      const tight=1-smooth(.6,1.05,a),focus=pan*(1-tight)*(1-mix);
      const dist=Math.max((house?3.53:3.2)*depthTiles,2.85*tiles/a)/(4*f);
      // At phone aspect a 10-wide floor can sit beyond the old 65-unit far plane.
      camera.far=Math.max(65,rest+12,dist+12);
      const cy=h*(1-mix),cz=depth*(1-tight)*(1-mix)+(house&&a>1?.62:.45)*mix;
      camera.position.set(focus,cy+rest*up*(1-mix)+dist*(house?.992:.84)*mix,cz+rest*back*(1-mix)+dist*(house?.13:.55)*mix);
      camera.lookAt(focus,cy,cz);
    }
    if(handoff)handoff();
    camera.updateProjectionMatrix();
    if(house){
      daylight(edit);ambient.intensity=house.dim?.39:.78;sun.intensity=!house.dim?.44:scene.userData.lamplight?.27:.095;
      ambient.color.set(house.dim?0xd4e1ff:wing==='cellar'?0xf3e4dc:0xffe6c6);
      if(wing==='cellar'&&!house.dim)ambient.intensity=.72;
    }
    lightRoom(orbit?guest:null,edit);
    // fxCompose disables autoReset. Advance the frame here too so Three refreshes bone textures.
    renderer.info.reset();
    CURVE.u.strength.value=0;
    activeCamera=camera;
    if(edit?.wall){
      const across=edit.turn%2?d:w,range=edit.turn%2?w:d;
      const span=Math.max(2.42,(across+.36)/a),angle=edit.turn*Math.PI/2;
      wallLens??=new T.OrthographicCamera();
      Object.assign(wallLens,{left:-span*a,right:span*a,top:span,bottom:-span,near:range-.55,far:range+.6});
      wallLens.position.set(0,1.12,0);wallLens.rotation.set(0,angle,0);wallLens.updateProjectionMatrix();
      activeCamera=wallLens;
    }
    try{renderer.render(scene,activeCamera);}
    finally{
      if(orbit&&guest){
        pip.position.set(x,pip.position.y,z);pip.rotation.y=yaw;
        guest.position.x=resident[0];guest.position.z=resident[1];guest.rotation.y=gYaw;
      }
    }
  }
  return {scene,doors,wing,get camera(){return activeCamera;},tiles,depthTiles,windows:hmWindows(w,wing,house?.level),refresh,gridDark:()=>house&&!house.dim,draw,resetView(){overview=0;orbit=0;pan=0;depth=travel;},w,d,porch,obstacles,resident};
}

// The furniture of the first tents. The bed takes the colours of its owner.
const hmTentArt={
  bed({add,b,limb},owner){
    for(const s of [-1,1]){
      for(const t of [-1,1])limb(new T.Vector3(.5*s,.045,.76*t),new T.Vector3(-.5*s,.42,.76*t),.046,.046,'#5e6b71','metal');
      b(s*.55,.425,0,.064,.071,2.14,'#774934');
    }
    b(0,.43,0,1.1,.084,2,'#ac5934','cloth');
    b(0,.504,0,1.04,.096,1.94,'#ffecbb','cloth');
    b(0,.576,.28,1.09,.11,1.42,{pip:'#22827a',west:'#b95360',east:'#34648c'}[owner],'cloth');
    for(const z of [-.32,.78,.87])b(0,.636,z,1.08,.017,.041,'#ffe9b6','cloth');
    b(0,.617,-.694,.89,.191,.47,'#fff5d9','cloth',.093);
  },
  plant({disk,bunch}){
    disk(0,.18,0,.23,.36,'#dc673e','clay',.16);disk(0,.339,0,.25,.07,'#ffda88');
    bunch(0,.4,0,3,.115);
  },
  stool({b,disk,oval}){
    for(const x of [-.18,.18])for(const z of [-.18,.18])b(x,.21,z,.078,.42,.078,'#86442a');
    disk(0,.42,0,.34,.1,'#cb8348','wood');oval(0,.49,0,.32,.077,.32,'#49b1a1','cloth');
  },
  light({disk}){
    disk(0,.04,0,.25,.07,'#935434','wood');disk(0,.55,0,.044,1,'#c78c42','brass');
    disk(0,1.14,0,.19,.39,'#ffd877','cloth',.32);
  }
};
function hmPlacePost(plan,home,craft,place,m,blocks){
  const {owner,pos}=home,own=hmPlot(owner,pos),z=own.z+2.1;
  // Read the island each time. Homes, walls and trees come and go.
  const dry=(u,v)=>!m.wall(u,v)&&plan.bank(u,v)>.75&&plan.edge(u,v)<-1.5;
  const free=(u,v,pad)=>plan.homes.every(h=>h===home||!hmPlot(h.owner,h.pos).contains(u,v,pad));
  const room=(u,v)=>Math.min(...blocks.map(([x,w,r])=>Math.hypot(u-x,v-w)-r));
  // At the edge of the front row. An older home may stand close to a friend
  // or the river. Then the box moves in toward the door, or to the other side.
  const at=side=>{
    const spots=[side,-side].flatMap(s=>[.5,1,1.4,1.6].map(inset=>[own.x+s*(own.w-inset),z]));
    const open=spots.filter(o=>dry(...o)&&room(...o)>.25);
    return open.find(o=>free(...o,.2))||open.find(o=>free(...o,0))||open[0]||spots[3];
  };
  // Seen from the usual way in, straight in front of the door.
  const hidden=([u,v])=>m.trees.some(t=>{
    const eye=own.z+14.3,near=(eye-t.z)/(eye-v);
    return t.z>v&&near>0&&Math.abs(t.x-own.x-(u-own.x)*near)<t.radius+.25;
  });
  const open=(u,v)=>free(u,v,.15)&&dry(u,v)&&room(u,v)>-.2;
  // Stepping stones and hedges belong to the home itself, in the same draw.
  const garden=()=>craft((add,oval)=>hmEntrance(add,oval,own,open)),shelter=plan.shelters[owner],yard=garden();
  yard.scale.divide(shelter.scale);shelter.add(yard);
  m.buildings.refresh(shelter);hmFuse(shelter);
  plan.posts??={};
  if(owner!=='pip'){
    // Remember the side, so a tree felled later never moves the box.
    const pos=home.mail?at(home.mail):[-1,1].map(at).find(o=>!hidden(o))||at(-1);
    home.mail=pos[0]<own.x?-1:1;
    return place(campPost(craft),plan.posts[owner]=pos);
  }
  let current,previous;
  plan.garden=garden;
  // Share the physical mailbox and the letter interaction target. Reuse
  // place() so each new location reads the terrain beneath its own post.
  plan.refreshPost=h=>{
    const style=h.level>=2?h.mailbox||0:0,side=h.level>=5?h.side||0:0;
    const id=style+'-'+side;
    if(id===previous)return;
    previous=id;
    if(current){current.parent?.remove(current);current.traverse(o=>o.geometry?.dispose());}
    plan.pipPost=plan.posts.pip=at(side?1:-1);
    current=place(campPost(craft,style),plan.pipPost);
  };
  plan.refreshPost({level:0});
}
function campPost(craft,style=0){
  return craft((add,oval)=>{
    const {board:b}=houseKit(add,oval);
    b(0,.39,0,.088,.78,.092,'#955734');
    b(0,.81,0,.46,.32,.38,['#d95137','#298770','#375d91'][style],'metal');
    add(cyl(.246,.246,.42,16).rotateX(1.57).translate(0,.93,0),['#da553b','#4da883','#5083b5'][style],'metal');
    b(0,.914,.218,.323,.154,.02,'#fff6d2');
    b(0,.936,.233,.232,.033,.014,'#67352b');
    b(.27,1.08,0,.044,.48,.034,'#ffb13a','metal');
    b(.35,1.27,0,.16,.12,.038,'#ffe182');
  });
}

function campHall(craft){
  const g=new T.Group();
  if(!hmBefore){
    // The Blender workshop. ?cottage=previous shows the earlier one.
    const paints={umber:'#1f4c4a',ridge:'#1f6a66',roof0:'#3f9c8c',roof1:'#2f8a7e',roof2:'#2a7c74',roof3:'#256f6b'};
    g.add(craft(add=>{
      hmStagePiece(add,'hall',false,paints);
      houseKit(add).board(0,.014,morningFestival()?1.17:1.4,1.24,.03,morningFestival()?.8:1.22,'#bb5d40','cloth');
    }),hmHallFlaps(craft));
    const shine=new T.BufferGeometry();
    shine.setAttribute('position',new T.Float32BufferAttribute(hmStageModels.hall[1].map(v=>v*.001),3));
    const lamps=new T.Mesh(shine,new T.MeshBasicMaterial({color:0xffcb70}));
    lamps.name='Workshop lamps';lamps.visible=false;g.add(lamps);
    return g;
  }
  g.add(craft((add,oval,limb)=>{
    const {board:b,lantern}=houseKit(add,oval);
    for(const s of [-1,1]){
      b(s*2.35,.96,0,.08,1.95,2.77,'#32877c','cloth');
      b(s*1.52,.96,1.35,1.69,1.92,.1,'#459e85','cloth');
      b(s*.72,.96,1.45,.19,1.94,.18,'#ffdf97','cloth');
      b(s*1.24,2.39,0,2.76,.11,3.21,'#2d877b','cloth',-s*.37);
      b(s*1.24,2.39,1.61,2.76,.12,.09,'#f3c778','cloth',-s*.37);
      lantern(s*1.25,1.31,1.54,1.19);
    }
    b(0,1.1,-1.34,4.7,2.2,.12,'#184b47','cloth');
    b(0,1.92,1.43,4.69,.22,.15,'#ffdc93','cloth');
    const peak=new T.Shape();peak.moveTo(-2.39,0);peak.lineTo(0,.94);peak.lineTo(2.39,0);
    add(new T.ShapeGeometry(peak).translate(0,1.94,1.39),'#317666','cloth');
    oval(0,2.29,1.55,.24,.24,.06,'#ffbf49','brass');
    b(0,.014,morningFestival()?1.17:1.4,1.33,.03,morningFestival()?.8:1.22,'#bb5d40','cloth');
  }));
  g.add(hmHallFlaps(craft));
  return g;
}

// Shop displays for the First Morning workshop (docs/FIRST-HOUR.md, "Expand
// the shop"). Each stand is built empty first, so the cleared floor reads as
// room to grow. The stock arrives with the purchase, bundled at one price.
// Stands face +z at the origin. The market module places and turns them.
function campDisplay(craft,key){
  const g=new T.Group(),v=(...a)=>new T.Vector3(...a);
  const wood='#b97547',honey='#e8aa66',mint='#287e76',ink='#344556',paper='#fff1cb';
  const part=build=>{const m=craft(build);g.add(m);return m;};
  let stock=null;
  if(key==='goods'){
    // Two low steps by the kiosk. The plant and stool samples stand on top.
    part((add,oval)=>{
      const b=campJoinery(add),{disk}=houseKit(add,oval);
      b(0,.11,0,1.5,.22,.8,wood);b(0,.235,0,1.56,.05,.86,honey);
      b(-.36,.37,-.12,.7,.26,.5,mint);b(-.36,.515,-.12,.76,.045,.56,honey);
      // The leaf coin from the counter marks everything here as for sale.
      b(.62,.6,-.3,.05,.72,.05,ink,'metal');
      disk(.62,1.02,-.3,.15,.035,'#ffdc61','brass');
    });
    return {g,stock,a:.8,b:.45,height:.55};
  }
  if(key==='light'){
    part(add=>{
      const b=campJoinery(add);
      b(0,.2,0,1.24,.4,.62,wood);b(0,.42,0,1.3,.05,.68,honey);
      b(0,.62,-.14,1.24,.36,.34,'#85482a');b(0,.82,-.14,1.3,.05,.4,honey);
      b(0,.452,.12,1.1,.012,.3,mint,'cloth');b(0,.852,-.14,1.1,.012,.3,mint,'cloth');
    });
    stock=part((add,oval)=>{
      const {disk}=houseKit(add,oval);
      // One tall floor lamp and two table lamps, the same family as the one Pip takes home.
      for(const [x,y,z,s] of [[-.34,.86,-.14,.62],[.32,.86,-.14,.5],[0,.46,.12,.44]]){
        disk(x,y+.03*s,z,.25*s,.06*s,'#935434','wood');
        disk(x,y+.5*s,z,.044*s,.9*s,'#c78c42','brass');
        disk(x,y+1.06*s,z,.2*s,.36*s,'#ffd877','cloth',.32*s);
      }
    });
    // Unlit glow cards stand in for bulbs. The daylight office keeps zero point lights.
    for(const [x,y,z,s] of [[-.34,1.52,-.1,.9],[.32,1.4,-.1,.76],[0,.93,.16,.66]]){
      const glow=new T.Sprite(new T.SpriteMaterial({map:campTextiles().spot,color:0xffc467,depthWrite:false,
        transparent:true,blending:T.AdditiveBlending,opacity:.5}));
      glow.position.set(x,y,z);glow.scale.set(s,s,1);stock.add(glow);
    }
    return {g,stock,a:.68,b:.38,height:.9};
  }
  // Fishing wall: a pegboard with rods, a float line, the day's catch and a tackle box.
  part(add=>{
    const b=campJoinery(add);
    b(0,1.05,-.2,1.5,1.9,.07,'#85482a');b(0,2.02,-.2,1.6,.09,.13,honey);
    b(0,.2,.02,1.5,.4,.5,wood);b(0,.42,.02,1.56,.05,.56,honey);
    for(const x of [-.5,0,.5])b(x,1.5,-.15,.3,.05,.06,ink,'metal');
  });
  stock=part((add,oval,limb)=>{
    const b=campJoinery(add),{disk}=houseKit(add,oval);
    // The golden rod stands in the middle, between two plain spares.
    for(const [x,c,r] of [[-.5,'#ae6436',.022],[0,'#ffc533',.03],[.5,'#ae6436',.022]]){
      if(x){
        limb(v(x,.46,-.1),v(x,1.98,-.13),r,r*.5,c,'wood');
        disk(x,.62,-.07,.06,.07,ink,'metal');
      }
      limb(v(x,1.98,-.13),v(x+.12,1.2,-.08),.006,.006,paper,'cloth');
      oval(x+.12,1.16,-.08,.04,.06,.04,'#ed5941','glaze');
    }
    b(-.26,.98,-.15,.36,.24,.03,paper);
    oval(-.26,.98,-.12,.13,.065,.02,'#50bec7','glaze');
    add(new T.TorusGeometry(.15,.018,6,18).translate(.27,.98,-.13),'#e96a47','metal');
    b(.34,.56,.06,.5,.22,.3,mint,'metal',.05);b(.34,.69,.06,.52,.05,.32,'#f0ad43','metal',.03);
    b(-.38,.5,.08,.34,.1,.26,paper,'cloth');
  });
  const prize=morningRod(craft,v,'gold');
  prize.scale.setScalar(.68);prize.position.set(0,.81,-.085);stock.add(prize);
  return {g,stock,a:.8,b:.36,height:.9};
}
