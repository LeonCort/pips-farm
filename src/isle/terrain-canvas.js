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
  function weave(c){
    c.fillStyle='#eee4d9';c.fillRect(0,0,1024,1024);
    let seed=339;
    const rand=()=>((seed=seed*16807%2147483647)/2147483647);
    for(let i=0;i<1024;i+=3){
      c.fillStyle='rgba(69,39,26,'+(.03+.1*rand())+')';
      c.fillRect(i,0,1.3,1024);c.fillRect(0,i,1024,1.4);
    }
    for(let i=0;i<12000;i++){
      c.fillStyle=i%2?'#ffffff32':'#6d40301c';
      c.fillRect(rand()*1024,rand()*1024,1+rand()*6,1.4);
    }
  }
  function shade(c,vertical,stops){
    const g=c.createLinearGradient(0,0,vertical?0:1024,vertical?1024:0);
    for(const [t,a] of stops)g.addColorStop(t,'rgba(49,20,19,'+a+')');
    c.fillStyle=g;c.fillRect(0,0,1024,1024);
  }
  const floor=paint(gfxLow?512:1024,c=>{
    weave(c);
    c.strokeStyle='#744b3955';c.lineWidth=7;c.strokeRect(26,26,972,972);
    c.setLineDash([8,5]);c.strokeStyle='#fff5dbb0';c.lineWidth=2;
    for(const i of [19,33])c.strokeRect(i,i,1024-i*2,1024-i*2);
    for(const axis of [true,false])shade(c,axis,[[0,.94],[.035,.52],[.14,.18],[.45,0],[.8,.1],[.96,.29],[1,axis?.36:.85]]);
  });
  const canvas=paint(gfxLow?512:1024,c=>{
    weave(c);
    for(let i=1;i<6;i++){
      c.save();c.translate(i*1024/6,0);
      const fold=c.createLinearGradient(-63,0,38,0);
      for(const [t,col] of [[0,'#84604100'],[.56,'#93583842'],[.63,'#69342c96'],[.65,'#ffffff77'],[1,'#ffffff00']])fold.addColorStop(t,col);
      c.fillStyle=fold;c.fillRect(-63,0,101,1024);
      c.fillStyle='#69433455';
      for(let y=0;y<1024;y+=11)c.fillRect(6,y,1.8,6);
      c.restore();
    }
    shade(c,false,[[0,.54],[.08,.14],[.5,0],[.9,.13],[1,.54]]);
    shade(c,true,[[0,.48],[.36,.1],[.56,0],[.85,.18],[.97,.45],[1,.87]]);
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
  return campTextiles.maps={floor,canvas,rug,spot,chart};
}

function campInterior(scene,key,w,d,fabric,obstacles,pendants){
  const maps=campTextiles(),office=key==='host';
  const surface=(geo,map,color)=>{
    const mesh=new T.Mesh(geo,islandTint('cloth',{color,map,side:T.DoubleSide}));
    scene.add(mesh);return mesh;
  };
  surface(new T.PlaneGeometry(w*2,d*2).rotateX(-Math.PI/2),maps.floor,office?'#ce9e76':'#a98058');
  const peak=new T.Shape();
  peak.moveTo(-w,0);peak.lineTo(w,0);peak.lineTo(w,2.65);peak.lineTo(0,4.19);peak.lineTo(-w,2.65);
  const wall=new T.ShapeGeometry(peak),uv=wall.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setXY(i,.5+uv.getX(i)/(w*2),uv.getY(i)/4.19);
  surface(wall.translate(0,0,-d+.045),maps.canvas,fabric);
  for(const s of [-1,1]){
    const side=new T.PlaneGeometry(d*2,2.16).rotateY(-s*Math.PI/2).rotateZ(s*.14);
    surface(side.translate(s*(w-.12),1.02,0),maps.canvas,fabric);
  }
  if(!office){
    // Dye the centre while leaving the woven border in its natural colours.
    const g=new T.CircleGeometry(1.13,64,0,Math.PI*2);
    const inner=new T.CircleGeometry(.895,64);
    // Keep the groundsheet's square hem out of the round rug.
    const coords=inner.attributes.uv;
    for(let i=0;i<coords.count;i++)coords.setXY(i,.14+.72*coords.getX(i),.14+.72*coords.getY(i));
    surface(g.rotateX(-Math.PI/2).translate(0,.012,.28),maps.rug,'#ffedcb');
    surface(inner.rotateX(-Math.PI/2).translate(0,.016,.28),maps.floor,
      {pip:'#399289',west:'#9b4357',east:'#355e89'}[key]);
  }else{
    surface(new T.PlaneGeometry(2.31,1.19).translate(0,1.74,-d+.21),maps.chart,'#ffffff');
    surface(new T.PlaneGeometry(6.54,4.69).rotateX(-Math.PI/2).translate(0,.022,.02),maps.floor,'#6497bb');
  }
  // The cutaway camera has a fixed pitch. Batch the warm halos on one
  // camera-facing plane per bulb, without extra point lights for the string.
  const glow=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-.693),
    new T.MeshBasicMaterial({map:maps.spot,color:0xffbd53,depthWrite:false,transparent:true,
      blending:T.AdditiveBlending,opacity:.67}),15);
  glow.count=0;glow.frustumCulled=false;scene.add(glow);
  function halo(x,y,z,r){
    glow.setMatrixAt(glow.count++,new T.Matrix4().makeScale(r,r,r).setPosition(x,y,z));
  }
  for(const {x,y,z,power} of pendants){
    halo(x,y,z+.23,1.7);
    const bulb=new T.PointLight(0xffcc89,power,office?5.7:4.85);
    bulb.position.set(x,y-.07,z);
    scene.add(bulb);
  }
  for(const s of [-1,1])for(let j=1;j<=6;j++)halo(s*w*j/7,3.14-.63*Math.sin(j*.42),-d+.24,.58);
  if(office)halo(-2.44,1.21,.52,1.15);
  // One instanced draw for soft contact shadows, including moved furniture.
  const shade=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),
    new T.MeshBasicMaterial({map:maps.spot,color:0x230f18,transparent:true,opacity:.62,depthWrite:false}),32);
  shade.frustumCulled=false;scene.add(shade);
  const mat=new T.Matrix4();
  function contact(x,z,a,b){
    mat.makeScale(a,1,b).setPosition(x,.042,z);
    shade.setMatrixAt(shade.count++,mat);
  }
  const reading=new T.PointLight(0xffbf74,0,3.25);
  if(office){
    reading.position.set(-2.44,1.24,.34);reading.intensity=.78;reading.distance=2.1;
  }
  scene.add(reading);
  return ()=>{
    shade.count=0;if(!office)reading.intensity=0;
    for(const o of obstacles){
      contact(o.x,o.z,o.a*3.4,o.b*3.4);
      if(o.key==='light'){
        reading.position.set(o.x,1.1,o.z);reading.intensity=1.65;
      }
    }
    if(!office&&key!=='pip')contact(0,-1.43,1.35,.86);
    if(pip.position.y<.3)contact(pip.position.x,pip.position.z,1.25,.84);
    shade.instanceMatrix.needsUpdate=true;
  };
}

// Portable canvas shelters. Furnishings use floor coordinates, independent
// of the size and position of the pitched shell on the island.
function campCanvas(craft,key){
  const office=key==='host',w=office?4.35:3.26,d=office?3.4:2.86;
  const fabric={pip:'#f79a47',host:'#368e81',west:'#e78274',east:'#4889ac'}[key];
  const obstacles=[],scene=new T.Scene(),camera=new T.PerspectiveCamera(36,1,.1,65);
  scene.background=new T.Color('#100e17');
  scene.add(new T.HemisphereLight(0xffeddb,0xd18c78,office?.68:.54));
  const sun=new T.DirectionalLight(0xffeddf,.29);
  sun.position.set(3,6,4);scene.add(sun);
  // Hang each light from a short roof spar. The fixture, glow and bulb
  // share an anchor so the cutaway stays readable at both room sizes.
  const pendants=[
    {x:-w*.68,y:1.88,z:-d+1.03,power:2.04},
    {x:w*.54,y:2.23,z:-d+1.62,power:office?1.68:1.39}
  ];
  function obstacle(x,z,a,b){obstacles.push({x,z,a,b});}
  const shell=craft((add,oval,limb)=>{
    const {board:b,disk,lantern,bunch}=houseKit(add,oval);
    const v=(...args)=>new T.Vector3(...args);
    const cream='#ffe6b4',edge='#885034',pole='#536862';
    b(0,-.12,0,w*2+.1,.22,2*d+.08,edge);
    b(0,2.62,-d+.08,w*2,.068,.07,pole,'metal');
    for(const s of [-1,1]){
      limb(v(s*(w-.26),2.09,-d),v(s*(w-.26),2.09,d),.043,.043,edge,'leather');
      b(s*(w-.1),.16,0,.12,.32,d*2,edge,'leather');
      limb(v(s*w,2.62,-d),v(0,4.2,-d),.065,.064,pole,'metal');
      for(const z of [-d+.09,.12,d-.05]){
        limb(v(s*w,0,z),v(s*(w-.26),2.21,z),.053,.052,pole,'metal');
        disk(s*(w-.26),2.23,z,.084,.085,cream,'brass');
      }
      for(let j=1;j<=6;j++){
        const x=s*w*j/7,y=3.12-.63*Math.sin(j*.42);
        oval(x,y,-d+.14,.079,.102,.079,j%2?'#ffcd68':cream,'glass');
        limb(v(x,y+.08,-d+.14),v(s*w*(j-1)/7,3.2-.63*Math.sin((j-1)*.42),-d+.14),.013,.013,edge);
      }
    }
    // A woven threshold continues beyond the cutaway.
    b(0,.006,d-.12,1.52,.027,1.32,'#267d75','cloth');
    for(const s of [-1,1]){
      b(.66*s,.025,d-.12,.048,.016,1.29,cream,'cloth');
      for(const z of [d-.28,d+.06])add(new T.BoxGeometry(.37,.017,.065).rotateY(s*.55).translate(s*.144,.04,z),cream,'cloth');
    }
    for(const {x,y,z} of pendants){
      const top=4.2-1.58*Math.abs(x)/w;
      limb(v(x,top,-d),v(x,top,z+.065),.035,.035,pole,'metal');
      disk(x,top,z,.064,.09,'#c78c42','brass');
      limb(v(x,top,z),v(x,y+.35,z),.014,.014,'#593d2e','rope');
      lantern(x,y,z,1.46);
      disk(x,y+.236,z,.131,.086,'#39716c','metal',.319);
      disk(x,y+.19,z,.322,.023,'#e6ab55','brass');
      disk(x,y-.238,z,.162,.04,'#38645d','metal');
    }
    if(!office){
      if(key!=='pip'){
        b(1.94,.39,-1.92,1.28,.78,.85,edge);
        bunch(1.92,.82,-1.92,4,.12);obstacle(1.94,-1.92,.65,.45);
      }
      return;
    }
    for(const s of [-1,1])b(s*3.18,.029,.02,.056,.014,4.64,cream,'cloth');
    function bench(x,z,c){
      for(const a of [-1,1])for(const e of [-1,1])b(x+a*.85,.44,z+e*.39,.115,.88,.12,edge);
      b(x,.86,z,2.11,.145,1.09,'#db9a52');
      b(x,.95,z,1.61,.045,.78,c,'cloth');
      obstacle(x,z,1.06,.56);
    }
    bench(2.49,-2.36,'#319d87');bench(-2.51,-2.36,'#e28d49');
    for(let i=0;i<5;i++){
      b(2.18+i*.16,.986,-2.36,.012,.009,.69,cream);
      b(2.49,.986,-2.68+i*.16,.82,.009,.012,cream);
      b(-3+i*.217,1.13,-2.58,.19,.31+.045*(i%3),.28,['#cb5b37',cream,'#396883'][i%3],'cloth');
    }
    b(2.54,1.014,-2.24,.58,.065,.09,edge);b(2.29,1.055,-2.24,.13,.14,.32,pole,'metal');
    disk(-2.4,1.04,-2.15,.22,.11,cream);
    add(new T.TorusGeometry(.23,.044,8,24).translate(-1.99,1.32,-2.28),'#fbca5a','brass');
    b(-1.99,1.1,-2.28,.067,.25,.07,pole);
    b(0,1.74,-d+.12,2.47,1.35,.14,edge);
    bench(-2.94,.33,'#f1bd61');
    bunch(-3.43,1,.35,3,.12);lantern(-2.44,1.18,.34,1.26);
    for(let i=0;i<3;i++){
      const z=-.43+i*1.03;
      disk(3.47,.47,z,.37,.14,'#dc7946','cloth');
      disk(3.47,.22,z,.23,.44,edge,'wood');obstacle(3.47,z,.38,.38);
    }
    obstacle(0,-1.43,.37,.37);
  });
  scene.add(shell);
  const lightRoom=campInterior(scene,key,w,d,fabric,obstacles,pendants);
  function draw(){
    lightRoom();
    const a=innerWidth/innerHeight,r=Math.max((d*.69+2.28)/.31,(w+.42)/(.31*a)+d*.74);
    camera.aspect=a;camera.updateProjectionMatrix();camera.position.set(0,.88+r*.64,r*.77);camera.lookAt(0,.88,0);
    // fxCompose disables autoReset. Advance the frame here too so Three refreshes bone textures.
    renderer.info.reset();
    CURVE.u.strength.value=0;renderer.render(scene,camera);
  }
  return {scene,camera,draw,w,d,obstacles};
}

function campFurnishing(craft,key){
  return craft((add,oval,limb)=>{
    const {board:b,bunch,disk}=houseKit(add,oval);
    if(key==='bed'){
      for(const s of [-1,1]){
        for(const t of [-1,1])limb(new T.Vector3(.5*s,.045,.76*t),new T.Vector3(-.5*s,.42,.76*t),.046,.046,'#5e6b71','metal');
        b(s*.55,.425,0,.064,.071,2.14,'#774934');
      }
      b(0,.43,0,1.1,.084,2,'#ac5934','cloth');
      b(0,.504,0,1.04,.096,1.94,'#ffecbb','cloth');
      b(0,.576,.28,1.09,.11,1.42,'#22827a','cloth');
      for(const z of [-.32,.78,.87])b(0,.636,z,1.08,.017,.041,'#ffe9b6','cloth');
      oval(0,.613,-.694,.438,.116,.216,'#fff5d9','cloth');
    }else if(key==='plant'){
      disk(0,.18,0,.23,.36,'#dc673e','clay',.16);disk(0,.339,0,.25,.07,'#ffda88');
      bunch(0,.4,0,3,.115);
    }else if(key==='stool'){
      for(const x of [-.18,.18])for(const z of [-.18,.18])b(x,.21,z,.078,.42,.078,'#86442a');
      disk(0,.42,0,.34,.1,'#cb8348','wood');oval(0,.49,0,.32,.077,.32,'#49b1a1','cloth');
    }else{
      disk(0,.04,0,.25,.07,'#935434','wood');disk(0,.55,0,.044,1,'#c78c42','brass');
      disk(0,1.14,0,.19,.39,'#ffd877','cloth',.32);
    }
  });
}

function campPost(craft){
  return craft((add,oval)=>{
    const {board:b}=houseKit(add,oval);
    b(0,.39,0,.088,.78,.092,'#955734');
    b(0,.81,0,.46,.32,.38,'#d95137','metal');
    add(cyl(.246,.246,.42,16).rotateX(1.57).translate(0,.93,0),'#da553b','metal');
    b(0,.914,.218,.323,.154,.02,'#fff6d2');
    b(0,.936,.233,.232,.033,.014,'#67352b');
    b(.27,1.08,0,.044,.48,.034,'#ffb13a','metal');
    b(.35,1.27,0,.16,.12,.038,'#ffe182');
  });
}

function campHall(craft){
  const g=new T.Group();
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
    b(0,.014,1.4,1.33,.03,1.22,'#bb5d40','cloth');
  }));
  return g;
}
