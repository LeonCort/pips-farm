// Portable canvas shelters. Furnishings use floor coordinates, independent
// of the size and position of the pitched shell on the island.
function campCanvas(craft,key){
  const office=key==='host',w=office?4.35:3.26,d=office?3.4:2.86;
  const fabric={pip:'#efad55',host:'#368e81',west:'#e78274',east:'#4889ac'}[key];
  const obstacles=[],scene=new T.Scene(),camera=new T.PerspectiveCamera(36,1,.1,65);
  scene.background=new T.Color('#202937');
  scene.add(new T.HemisphereLight(0xfff2df,0xe6b695,.73));
  const sun=new T.DirectionalLight(0xffebcc,.57);
  sun.position.set(3,6,4);scene.add(sun);
  const lamp=new T.PointLight(0xffae51,1.56,5);
  lamp.position.set(-w+.66,1.55,-d+.68);scene.add(lamp);
  function obstacle(x,z,a,b){obstacles.push({x,z,a,b});}
  const shell=craft((add,oval,limb)=>{
    const {board:b,disk,lantern,bunch}=houseKit(add,oval);
    const v=(...args)=>new T.Vector3(...args);
    const cream='#ffe6b4',edge='#885034',pole='#536862';
    b(0,-.12,0,w*2+.1,.22,2*d+.08,edge);
    for(let i=0;i<16;i++)b(0,-.029,d*((i+.5)/8-1),w*2,.056,d/8-.009,i%3?'#c08c5f':'#ca986b');
    for(let i=-3;i<=3;i++)b(i*w/3.5,1.32,-d,w/3.5+.01,2.68,.09,fabric,'cloth');
    const peak=new T.Shape();
    peak.moveTo(-w,0);peak.lineTo(0,1.54);peak.lineTo(w,0);
    add(new T.ShapeGeometry(peak).translate(0,2.65,-d+.02),fabric,'cloth');
    b(0,2.62,-d+.08,w*2,.068,.07,pole,'metal');
    for(const s of [-1,1]){
      b(s*(w-.12),1.02,0,.068,2.12,d*2,fabric,'cloth',s*.14);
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
    lantern(-w+.52,1.49,-d+.45,1.42);
    if(!office){
      for(const [r,h,c] of [[1.14,.013,cream],[1.04,.022,fabric],[.92,.031,'#31877c']])
        disk(0,h,.28,r,.009,c,'cloth');
      if(key!=='pip'){
        b(1.94,.39,-1.92,1.28,.78,.85,edge);
        bunch(1.92,.82,-1.92,4,.12);obstacle(1.94,-1.92,.65,.45);
      }
      return;
    }
    b(0,.012,.02,6.54,.02,4.69,'#527f98','cloth');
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
    b(0,1.74,-d+.21,2.32,1.21,.055,cream,'cloth');
    oval(0,1.74,-d+.27,.89,.45,.04,'#80be86','leaf');
    for(let i=-1;i<2;i++)oval(.5*i,1.72+.12*i,-d+.33,.075,.075,.046,'#d95137','petal');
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
  function draw(){
    const a=innerWidth/innerHeight,r=Math.max((d*.69+2.06)/.31,(w+.42)/(.31*a)+d*.74);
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
