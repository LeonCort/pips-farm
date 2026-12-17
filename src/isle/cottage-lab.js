// Only the inspector moves the panels. The village keeps the original
// shared vertex buffers and does no per-frame work for shutters.
function cottageShutterMotion(mesh,panels){
  const src=mesh.geometry,geom=new T.BufferGeometry();
  geom.setIndex(src.index);
  for(const [key,a] of Object.entries(src.attributes))
    geom.setAttribute(key,key==='position'||key==='normal'?a.clone():a);
  mesh.geometry=geom;
  const {position:p,normal:n}=src.attributes;
  const {position:out,normal:light}=geom.attributes;
  return amount=>{
    for(const {axis:[x,z,angle],vertices} of panels){
      const c=Math.cos(amount*angle),s=Math.sin(amount*angle);
      for(const i of vertices){
        const dx=p.getX(i)-x,dz=p.getZ(i)-z;
        out.setXYZ(i,x+dx*c+dz*s,p.getY(i),z+dz*c-dx*s);
        light.setXYZ(i,n.getX(i)*c+n.getZ(i)*s,n.getY(i),n.getZ(i)*c-n.getX(i)*s);
      }
    }
    out.needsUpdate=light.needsUpdate=true;
    geom.boundingSphere=null;
  };
}

// Leon, Phase C. ?terrain=cottage is an isolated turntable, never a campaign lot.
function cottageLab(params,asset){
  document.body.classList.add('terrainLab');
  const scene=new T.Scene(), sun=new T.DirectionalLight(), fill=new T.HemisphereLight('#fff8eb','#d8b793');
  const at=(x,z)=>.16*Math.sin(.84*x)*Math.cos(.6*z)+.045*Math.sin(z*1.7);
  const house=asset?rowanLibrary(asset.parts).place(at,0,params.get('garden')!=='0'):cottageBuild(at),ground=new T.PlaneGeometry(46,46,144,144).rotateX(-Math.PI/2);
  const pos=ground.attributes.position,colors=new T.BufferAttribute(new Float32Array(pos.count*3),3);
  const turf=new T.Color(),path=new T.Color('#d7ac70');
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),z=pos.getZ(i);
    pos.setY(i,at(x,z));
    turf.set('#92c553').lerp(path,z>1?1-smooth(.53,1.14,Math.abs(x-.48*Math.sin(z-2.6))+.22*hash(i,7)):0);
    turf.multiplyScalar((.87+.16*hash(i,5))*(.56+.44*smooth(0,.95,Math.max(Math.abs(x)-2,Math.abs(z)-1.6))));
    colors.setXYZ(i,turf.r,turf.g,turf.b);
  }
  ground.setAttribute('color',colors);ground.computeVertexNormals();
  const lawn=islandPiece(ground.toNonIndexed(),'grass');lawn.receiveShadow=true;
  scene.add(lawn,sun,fill,house.root);
  scene.background=new T.Color();scene.fog=new T.Fog(0xd7edda,8,21);
  sun.castShadow=!gfxLow;sun.shadow.mapSize.setScalar(gfxLv===2?2048:1024);
  Object.assign(sun.shadow.camera,{left:-7,right:7,bottom:-7,top:7,near:.1,far:44});
  sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.012;sun.shadow.bias=-.0002;
  for(let j=0;j<(gfxLow?8:17);j++){
    const a=2*Math.PI*j/(gfxLow?8:17),d=10+hash(j,47)*4;
    const tree=propTree(j%3?'tree':'pine',720+j,2);
    const x=d*Math.sin(a),z=d*Math.cos(a);
    tree.position.set(x,at(x,z),z);tree.scale.setScalar(1.38+hash(j,9));scene.add(tree);
  }
  const lamp=gfxLow?null:new T.PointLight('#ffad4f',0,4,2);
  if(lamp){lamp.position.set(0,1.48,2.32);house.root.add(lamp);}
  const drops=new T.BufferGeometry(),dots=new T.BufferAttribute(new Float32Array(1350*3),3);
  drops.setAttribute('position',dots);
  const shower=new T.Points(drops,new T.PointsMaterial({color:0xffffff,transparent:true,opacity:.64,size:.04,depthWrite:false}));
  shower.frustumCulled=false;scene.add(shower);
  const bar=document.createElement('div');bar.id='terrainControls';document.body.appendChild(bar);
  function button(label,path,action){
    const b=document.createElement('button');b.type='button';b.setAttribute('aria-label',label);
    b.innerHTML='<svg width="32" height="32" viewBox="0 0 32 32"><path d="'+path+'"/></svg>';
    b.onclick=action;bar.appendChild(b);return b;
  }
  let night=params.get('time')==='night',weather=params.has('snow')?2:params.has('rain')?1:0,open=false;
  let yaw=.56,pitch=.36,distance=12.8,pointer=null;
  const nightBtn=button('Natt','M26 21A12 12 0 0 1 11 5A12 12 0 1 0 26 21Z',()=>{night=!night;apply();});
  const rainBtn=button('Regn','M16 4Q6 16 8 21A8.5 8.5 0 0 0 24 21Q26 16 16 4Z',()=>{weather=weather===1?0:1;apply();});
  const snowBtn=button('Snö','M16 3V29M5 10L27 22M5 22L27 10M12 6L16 10L20 6M12 26L16 22L20 26',()=>{weather=weather===2?0:2;apply();});
  const doorBtn=button('Öppna dörren','M5 27H27M8 27V5H24V27M19 16H20',()=>{open=!open;apply();});
  const panels=asset?.parts.shutters.fixed;
  const swing=panels?cottageShutterMotion(house.fixed,panels):null;
  let closed=params.get('shutters')==='closed',angle=0;
  if(swing){
    const shutter=button('Stäng fönsterluckorna','M3 5H29V27H3ZM16 5V27M4 10H15M17 10H28M4 22H15M17 22H28M4 22L15 10M17 10L28 22',()=>{
      closed=!closed;
      shutter.setAttribute('aria-pressed',String(closed));
    });
    shutter.setAttribute('aria-pressed',String(closed));
    if(closed) swing(angle=1);
  }
  button('Zooma','M22 14A9 9 0 1 1 4 14A9 9 0 1 1 22 14M20 21L27 28M9 14H17M13 10V18',()=>{distance=distance>10?8:12.8;});
  function apply(){
    [nightBtn,rainBtn,snowBtn,doorBtn].forEach((b,i)=>b.setAttribute('aria-pressed',String([night,weather===1,weather===2,open][i])));
    const wetRoof=weather===1,frost=weather===2;
    if(house.blooms) { house.bedSnow.visible=frost; house.blooms.visible=!house.bedSnow.visible; }
    house.cap.visible=frost;shower.visible=!!weather&&!gfxLow&&!reduced;
    shower.material.size=frost?.058:.028;
    islandWeather(+wetRoof*!gfxLow,!gfxLow);
    sun.position.set(-5,10,6);sun.color.set(night?'#b4ceff':'#fff0d6');
    sun.intensity=night?.34:wetRoof?.55:1.28;
    fill.intensity=night?.42:.92;fill.color.set(night?'#8399ec':wetRoof?'#c5dcf2':'#fffaff');
    scene.background.set(night?'#24375a':wetRoof?'#afcbd8':'#d5eedd');scene.fog.color.copy(scene.background);
    islandSkyInputs(sun.position,sun.color,scene.background,scene.background);
    cinema.light.value.set(night?0:wetRoof?.4:1,0,0,+!gfxLow);
    house.lit.emissive.set(night?'#ffad42':wetRoof?'#98511c':'#152b30');
    if(lamp) lamp.intensity=night?2.45:0;
  }
  apply();
  // Capture before the campaign walking listener takes ownership of the drag.
  function orbit(e){
    e.stopImmediatePropagation();
    if(e.type==='pointerdown' && !pointer){
      wrap.setPointerCapture(e.pointerId);
      pointer={id:e.pointerId,x:e.clientX,y:e.clientY,yaw,pitch};
    }
    if(!pointer || e.pointerId!==pointer.id) return;
    if(e.type==='pointermove'){
      yaw=pointer.yaw+(pointer.x-e.clientX)*.009;
      pitch=clamp(pointer.pitch+(e.clientY-pointer.y)*.005,.13,1.35);
    }else if(e.type!=='pointerdown') pointer=null;
  }
  for(const name of ['pointerdown','pointermove','pointerup','pointercancel','lostpointercapture'])
    wrap.addEventListener(name,orbit,true);
  window.addEventListener('blur',()=>{pointer=null;});
  let last=0;
  function frame(now){
    requestAnimationFrame(frame);
    if(now-last<1000/fpsCap-.6)return;
    const dt=Math.min(.06,(now-last)/1000);last=now;
    const d=distance*Math.max(1,1/aspect);
    cam.position.set(d*Math.sin(yaw)*Math.cos(pitch),1.99+d*Math.sin(pitch),d*Math.cos(yaw)*Math.cos(pitch));
    cam.lookAt(0,1.99,0);
    house.leaf.rotation.y+=((open?-1.35:0)-house.leaf.rotation.y)*(reduced?1:1-Math.exp(-9*dt));
    if(swing && angle!==+closed){
      const delta=+closed-angle;
      angle+=reduced || Math.abs(delta)<.001?delta:delta*(1-Math.exp(-7*dt));
      swing(angle);
    }
    if(shower.visible){
      const snow=weather===2;
      for(let j=0;j<dots.count;j++){
        const edge=!snow && j<110;
        const x=edge?(j%2?2.57:-2.57):hash(j,8)*14-7,z=(hash(j,44)-.5)*(edge?4.25:14);
        const top=edge?2.55:9,y=top-((hash(j,5)*top+now*(snow?.001:.008))%top);
        dots.setXYZ(j,x,!edge && Math.abs(z)<2.2 && Math.abs(x)<2.6 && y<4.8-.9*Math.abs(x)?-2:y,z);
      }
      dots.needsUpdate=true;
    }
    renderer.render(scene,cam);
    if(window.PipsBoot) window.PipsBoot.frame();
  }
  if(window.__farmTest) window.__farmTest.cottage={scene,house};
  requestAnimationFrame(frame);
}
