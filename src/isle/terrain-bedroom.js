// A cutaway on the wardrobe's flat stage. Furniture stays in local coordinates
// so later upgrades can change a piece without moving the player or the camera.
function brookBedroom(craft,level,coast){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(33,1,.1,45);
  const tent=!coast&&level<3,large=level>=4||coast;
  const w=large?3.15:level===1?2.16:2.56;
  const wood='#935434',cream='#ffe7b6',teal=coast?'#298696':'#357675',rust='#c45738';
  scene.background=new T.Color('#233344');
  scene.add(new T.HemisphereLight(0xffebd0,0x956875,.68));
  const key=new T.DirectionalLight(0xffdcaf,.55);
  key.position.set(3,6,4);scene.add(key);
  const glow=new T.PointLight(0xffad48,1.22,2.7);
  glow.position.set(.03,1.24,-1.02);scene.add(glow);
  const room=craft((add,oval)=>{
    const {board:b,disk,windowAt,lantern,bunch}=houseKit(add,oval);
    b(0,-.17,0,2*w+.2,.32,4.35,'#62392a');
    for(let i=0;i<14;i++)b(0,-.038,-1.95+i*.3,w*2,.078,.292,i%3?'#bd8356':'#cc9363');
    if(tent){
      b(0,1.06,-2.03,2*w,2.1,.08,'#dca458','cloth');
      for(const a of [-1,1]){
        b(a*(w-.24),1.08,-.42,.09,2.31,3.35,'#ebb869','cloth',a*.25);
        b(a*(w-.24),1.08,1.22,.11,2.36,.1,wood,'wood',a*.25);
      }
      b(0,2.16,-2,2*w,.1,.14,wood);
      if(level===2)windowAt(.94,1.34,-1.94,.83,.76);
    }else{
      b(0,1.33,-2.04,2*w,2.72,.14,'#ffe0a2','clay');
      for(const a of [-1,1]){
        b(a*w,.67,0,.14,1.36,4.2,teal);
        b(a*w,1.37,0,.19,.085,4.23,wood);
        b(a*w,1.36,-1.94,.18,2.78,.18,wood);
      }
      b(0,2.69,-2,2*w,.18,.22,wood);
      for(let i=0;i<3;i++)b(0,.14+i*.24,-1.94,2*w,.23,.1,teal);
      windowAt(-1.06,1.67,-1.85,1.22,1.04);
      if(large)windowAt(1.63,1.77,-1.85,1.28,.93);
      if(level>=6)bunch(-1.19,1.14,-1.56,5,.106);
    }
    // Woven runner and concentric border.
    for(const [r,h,c] of [[1.14,.015,rust],[1.05,.023,cream],[.98,.031,teal]])
      add(cyl(r,r,.012,32).scale(.86,1,.62).translate(.82,h,.88),c,'cloth');
    for(const a of [-1,1])for(const d of [-1,1])
      b(-1.06+a*.62,.24,-.36+d*1.07,.116,.48,.116,wood);
    b(-1.06,.31,-.36,1.44,.19,2.32,wood);
    b(-1.06,.64,-1.48,1.45,.76,.12,wood);
    b(-1.06,.48,-.36,1.36,.19,2.2,cream,'cloth');
    oval(-1.06,.64,-1.05,.57,.13,.34,'#fff6dd','cloth');
    b(-1.06,.592,.01,1.41,.16,1.53,teal,'cloth');
    for(const z of [-.67,.43,.54])b(-1.06,.68,z,1.42,.03,z<0?.17:.052,cream,'cloth');
    b(.11,.35,-1.23,.68,.69,.65,wood);
    b(.11,.73,-1.23,.79,.095,.72,'#da9a58');
    b(.11,.48,-.89,.57,.27,.055,'#c27b42');
    oval(.11,.48,-.84,.052,.052,.052,'#ffcb5c','brass');
    lantern(.1,1,-1.22,1.35);
    if(level>1||coast){
      disk(w-.56,.26,.02,.28,.49,rust,'clay',.19);
      for(let i=0;i<7;i++)oval(w-.56+.21*Math.cos(i),.66+i*.04,.02+.2*Math.sin(i),.12,.31,.11,i%2?'#54833f':'#88a541','leaf');
    }
    if(level>=5&&!coast){
      b(1.78,.41,-1.4,1.84,.81,.82,teal);
      b(1.78,.86,-1.4,1.94,.105,.94,cream);
      for(const x of [1.32,2.22]){
        b(x,.43,-.975,.79,.67,.045,'#448383');
        oval(x,.6,-.93,.048,.048,.048,'#fcd381','brass');
      }
      disk(1.37,1.02,-1.34,.234,.21,rust);
      disk(1.37,1.14,-1.34,.25,.05,wood);
      disk(1.37,1.2,-1.34,.058,.07,wood);
      bunch(2.28,.91,-1.37,3,.14);
    }
    if(level>=7||coast)bunch(w-.58,.66,0,5,.15);
  });
  scene.add(room);
  const avatar=pip.clone(true);
  avatar.scale.setScalar(.85);avatar.visible=true;
  const shadow=new T.Mesh(new T.CircleGeometry(.33,24),new T.MeshBasicMaterial({color:0x49271c,transparent:true,opacity:.27}));
  shadow.rotation.x=-Math.PI/2;scene.add(avatar,shadow);
  // The clone shares Pip's materials and geometry. Only release the room.
  function dispose(){
    room.traverse(o=>{if(o.isMesh)o.geometry.dispose();});
    shadow.geometry.dispose();shadow.material.dispose();
    scene.clear();
  }
  const bed=new T.Vector3(),aim=new T.Vector3();
  function draw(u,button){
    const aspect=innerWidth/innerHeight,d=Math.max(9,(w+.42)/(.29*aspect));
    camera.aspect=aspect;camera.updateProjectionMatrix();
    camera.position.set(0,.9+d*.48,d*.88);camera.lookAt(0,.9,0);
    const walk=smooth(0,.66,u),lie=smooth(.66,1,u);
    avatar.position.set(.64-.67*walk-1.03*lie,.05+.69*lie+.22*Math.sin(lie*Math.PI),.89-.86*walk+.44*lie);
    avatar.rotation.set(-lie*Math.PI/2,-.55-1.02*walk+1.57*lie,0,'YXZ');
    shadow.position.set(avatar.position.x,.046,avatar.position.z);shadow.visible=lie<.1;
    CURVE.u.strength.value=0;
    renderer.render(scene,camera);
    aim.set(-1.06,.64,-.36);
    bed.copy(aim).project(camera);
    button.style.left=(bed.x+1)*50+'%';button.style.top=(1-bed.y)*50+'%';
  }
  return {draw,dispose};
}
