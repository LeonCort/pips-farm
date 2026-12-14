/* Leon, 2026-12-14. An isolated walk from a meadow camp to a summit.
   Reuse Island actors and finishes, but no unlocks, game clock or save handlers. */
function terrainScene(meadow) {
  const {field:f,edge,distance}=meadow, scene=new T.Scene();
  scene.background=new T.Color('#bfe9ef');
  scene.fog=new T.Fog('#d4efeb',19,43);
  const light=new T.DirectionalLight('#fff0d6',1.22);
  light.position.set(-14,20,7); light.castShadow=!gfxLow;
  light.shadow.mapSize.setScalar(gfxLv===2?2048:1024);
  Object.assign(light.shadow.camera,{left:-24,right:24,top:24,bottom:-24,near:.5,far:65});
  light.shadow.camera.updateProjectionMatrix(); light.shadow.normalBias=.025; light.shadow.bias=-.00035;
  const fill=new T.HemisphereLight('#fffaff','#c5b790',.87);
  scene.add(light,fill);
  const geo=new T.PlaneGeometry(f.nx*f.step,f.nz*f.step,f.nx,f.nz);
  const pos=geo.attributes.position, col=new T.BufferAttribute(new Float32Array(pos.count*3),3);
  const layer=new Uint8Array(pos.count), bins=[[],[],[]];
  const c=new T.Color(), dirt=new T.Color('#dfad68'), sand=new T.Color('#fae3aa');
  const green=new T.Color('#72b957'), lime=new T.Color('#bedc64');
  for(let i=0;i<pos.count;i++) {
    const x=f.x0+i%(f.nx+1)*f.step, z=f.z0+Math.floor(i/(f.nx+1))*f.step;
    pos.setXYZ(i,x,f.values[i],z);
    const e=edge(x,z), n=hash(i,57), t=distance(x,z)+.12*Math.sin(z*3)+.21*n;
    const path=1-smooth(.62,1.14,t), shore=smooth(-3.3,-1.7,e);
    const pad=1-smooth(1.5,2.4,Math.hypot(x+1.6,z-8));
    c.copy(green).lerp(lime,.45+.25*Math.sin(x*.71+z*.54)+.18*Math.cos(z*1.2-x*.43));
    c.lerp(dirt,Math.max(path,pad)).lerp(sand,shore).multiplyScalar(.91+.12*n);
    col.setXYZ(i,c.r,c.g,c.b); layer[i]=shore>.5 ? 2 : Math.max(path,pad)>.5 ? 1 : 0;
  }
  geo.setAttribute('color',col); geo.computeVertexNormals();
  // Group by finish without splitting the shared normals or height samples.
  const ix=geo.index.array;
  for(let i=0;i<ix.length;i+=3) bins[layer[ix[i]]].push(ix[i],ix[i+1],ix[i+2]);
  let start=0;
  bins.forEach((b,i)=>{geo.addGroup(start,b.length,i);ix.set(b,start);start+=b.length;});
  const ground=new T.Mesh(geo,['grass','soil','sand'].map(k=>islandScatterFinish(k)));
  ground.receiveShadow=true; ground.castShadow=!gfxLow; scene.add(ground);
  const sea=new T.Mesh(new T.PlaneGeometry(200,200).rotateX(-Math.PI/2),
    islandTint('water',{color:'#45bfd1'}));
  scene.add(sea);
  const obstacles=[];
  function place(g,x,z,r) {
    g.position.set(x,f.at(x,z),z); scene.add(g);
    if(r) obstacles.push([x,z,r]);
    return g;
  }
  const tent=new T.Group(), fire=new T.Group();
  propTent(tent,1.25,.84,1.8,true); propFire(fire);
  place(tent,-3,7.3,1.36).rotation.y=.52;
  place(fire,-1.74,8.65,.55);
  const parts=[];
  function piece(q,color,coat) {
    const i=parts.length; parts.push(fac(q,color,75+i)); islandTag(parts,i,coat);
  }
  const fx=1.2,fz=-9.8,fy=f.at(fx,fz);
  piece(new T.CylinderGeometry(.047,.075,2.75,8).translate(fx,fy+1.32,fz),'#905630','wood');
  piece(new T.SphereGeometry(.115,10,7).translate(fx,fy+2.73,fz),'#f8bc47','brass');
  for(let i=0;i<8;i++){
    const q=new T.BoxGeometry(.152,.69-.067*i,.045);
    q.translate(fx+.09+.15*i,fy+2.25+.075*Math.sin(i*.86),fz+.055*Math.sin(i));
    piece(q,i===2?'#ffeb9e':'#f15136','cloth');
  }
  // Keep the pass and the line of sight to the summit open.
  const grove=[[-6,4],[-8,2],[-9,-3],[-5,-6],[-8,-10],[-3,-12],[4,-12],
    [6,-7],[8,-6],[10,-3],[6,2],[9,4],[12,5],[5,10],[-8,10],[-11,7]];
  grove.forEach(([x,z],i)=>{
    const g=propTree(i%3?'pine':'tree',513+i,1);
    g.scale.setScalar(.85+.42*hash(i,3));
    place(g,x,z,.64).rotation.y=i*2.39;
  });
  for(let i=0;i<75;i++){
    const x=hash(i,321)*34-17,z=hash(i,410)*32-16;
    if(edge(x,z)>-1 || distance(x,z)<1.9 || Math.hypot(x+2,z-8)<3) continue;
    const r=.2+hash(i,233)*.56;
    const q=stoneForm(r,304+i,false).scale(1,.76,1);
    piece(q.translate(x,f.at(x,z)-.06,z),i%2?'#978e7a':'#ab9e86','stone');
    obstacles.push([x,z,r+.17]);
  }
  // Small clumps share one batch. Sample the ground individually on slopes.
  const verts=[],colors=[];
  for(let i=0;i<(gfxLow?1400:gfxLv===2?7600:4200);i++){
    const x=hash(i,11)*36-18,z=hash(i,13)*32-16;
    if(edge(x,z)>-2.8 || distance(x,z)<.9 || Math.hypot(x+1.7,z-8)<2) continue;
    const y=f.at(x,z), h=.09+.19*hash(i,121);
    for(let k=0;k<3;k++){
      const a=i+k*2.1,dx=Math.sin(a)*.045,dz=Math.cos(a)*.045;
      verts.push(x-dx,y-.025,z-dz,x+dx,y-.025,z+dz,x+dz*2,y+h*(1-k*.19),z-dx*2);
      colors.push(.23,.48,.12,.27,.54,.11,.73,.85,.25);
    }
    if(i%39===0) {
      piece(new T.SphereGeometry(.086,5,3).scale(1,.66,1).translate(x,y+h*.81,z),
        ['#fff6df','#ffca42','#ff8869'][i%5%3],'petal');
    }
  }
  const blades=new T.BufferGeometry();
  blades.setAttribute('position',new T.Float32BufferAttribute(verts,3));
  blades.setAttribute('color',new T.Float32BufferAttribute(colors,3)); blades.computeVertexNormals();
  const grass=new T.Mesh(blades,islandScatterFinish('grass',T.DoubleSide));
  grass.receiveShadow=true; scene.add(grass);
  islandMix(parts,'stone',scene);
  return {scene,ground,light,fill,obstacles};
}

function terrainLab() {
  const params=new URLSearchParams(location.search), flat=terrainMode==='flat';
  const lv=GFX_NAMES.indexOf(params.get('quality'));
  gfxLv=lv>=0?lv:2;
  gfxLow=gfxLv===0; fpsCap=60; p2LineMat.visible=!gfxLow;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,gfxLow?1:1.5));
  renderer.shadowMap.enabled=!gfxLow; resize();
  islandSharedFinishes();
  const meadow=terrainMeadow(flat), {scene,ground,light,fill,obstacles}=terrainScene(meadow);
  const {at}=meadow.field, p=pip.position, pup=dog.g, q=pup.position;
  scene.add(pip,pup); pup.visible=pip.visible=true;
  const goal=new T.Vector3(), focus=new T.Vector3(), dir=new T.Vector3();
  const shadows=[pip,pup].map((o,i)=>{
    const m=new T.Mesh(blobGeo,blobMat); m.scale.setScalar(i ? .73:.97); scene.add(m); return m;
  });
  const held=new Set();
  let pointer=null, wide=params.has('wide'), tour=-1, rain=params.has('rain');
  let close=params.get('camera')!=='follow', lift=0, zoom=+close;
  const fixed=params.get('camera')==='fixed';
  let last=0, elapsed=0;
  // A local shower shows wet ground and the dry return without affecting game weather.
  const drops=new Float32Array((gfxLow?0:450)*6);
  const showerGeo=new T.BufferGeometry();
  showerGeo.setAttribute('position',new T.BufferAttribute(drops,3));
  const shower=new T.LineSegments(showerGeo,new T.LineBasicMaterial({color:0xe9f9ff,transparent:true,opacity:.43,depthWrite:false}));
  shower.frustumCulled=false; scene.add(shower);
  function home() {
    p.set(0,at(0,8),8); pip.rotation.y=-.35;
    q.set(1,at(1,7.7),7.7); pup.rotation.y=-.5;
    if(params.has('ridge') && tour===-1 && last===0) {
      p.set(0,at(0,-15),-15); q.set(1,at(1,-15),-15);
    }
    lift=0; focus.copy(p); goal.copy(p); tour=-1;
  }
  home();
  function weather() {
    islandWeather(rain&&!gfxLow?1:0,!gfxLow);
    light.intensity=rain ? .47:1.22; fill.intensity=rain ? .96:.87;
    fill.color.set(rain?'#c2dbfe':'#fffaff');
    scene.fog.color.set(rain?'#a1c0cc':'#d4efeb');
    scene.background.copy(scene.fog.color);
    islandStudio.uKeyDir.value.copy(light.position).normalize();
    islandStudio.uKeyTint.value.copy(light.color);
    islandStudio.uZenith.value.copy(fill.color);
    islandStudio.uHorizon.value.copy(scene.fog.color);
    cinema.light.value.set(rain ? .4:1,0,0,+!gfxLow);
  }
  weather();
  // Keep the ordinary HUD and flat-plane input out of this isolated mode.
  document.body.classList.add('terrainLab');
  const bar=document.createElement('div'); bar.id='terrainControls';
  document.body.appendChild(bar);
  function control(label,icon,action) {
    const b=document.createElement('button'); b.type='button'; b.setAttribute('aria-label',label);
    b.innerHTML='<svg viewBox="0 0 32 32" width="30" height="30" aria-hidden="true">'+icon+'</svg>';
    b.onclick=action; bar.appendChild(b); return b;
  }
  const pressed=(b,on)=>b.setAttribute('aria-pressed',String(on));
  control('Till lägret','<path d="M3 26L18 5M29 26L14 5M4 25H28M12 25L16 17L20 25"/>',()=>{home();pressed(play,false);});
  const play=control('Följ stigen','<path d="M10 6L25 16L10 26Z" fill="currentColor"/>',()=>{
    if(tour>=0) { tour=-1; goal.copy(p); }
    else { home(); tour=1; }
    pressed(play,tour>=0);
  });
  const nearBtn=control('Nära Pip','<circle cx="13" cy="13" r="8"/><path d="M19 19L27 27M9 13H17M13 9V17"/>',()=>{
    close=wide||!close; wide=false; pressed(view,false);pressed(nearBtn,close);
  });
  pressed(nearBtn,close&&!wide);
  const view=control('Översikt','<path d="M5 12V5H12M20 5H27V12M27 20V27H20M12 27H5V20"/><circle cx="16" cy="16" r="4"/>',()=>{wide=!wide;pressed(view,wide);pressed(nearBtn,close&&!wide);});
  pressed(view,wide);
  const skyBtn=control('Våt mark','<path d="M16 4Q6 16 8 21A8.5 8.5 0 0 0 24 21Q26 16 16 4ZM12 20L14 23"/>',()=>{rain=!rain;weather();pressed(skyBtn,rain);});
  pressed(skyBtn,rain);
  function labUrl() {
    const url=new URL(location.href); url.searchParams.set('terrain',flat?'1':'flat');
    for(const [k,on] of [['wide',wide],['rain',rain]]) {
      if(on) url.searchParams.set(k,'1'); else url.searchParams.delete(k);
    }
    if(!fixed) url.searchParams.set('camera',close?'close':'follow');
    return url.href;
  }
  const hill=control('Höjdskillnader','<path d="M3 26L13 7L20 19L24 13L30 26ZM10 13L14 15L16 13"/>',()=>location.replace(labUrl()));
  pressed(hill,!flat);
  // A review capture uses the real render buffer without the page controls.
  if(params.has('capture')) control('Spara bild','<path d="M4 10H10L12 6H20L22 10H28V26H4Z"/><circle cx="16" cy="18" r="5"/>',()=>{
    renderer.render(scene,cam);
    const link=document.createElement('a'); link.href=canvas.toDataURL('image/png');
    link.download=flat?'Island-Flat.png':'Island-Hills.png'; link.click();
  });
  function stopTour(){ if(tour>=0) {tour=-1;pressed(play,false);} }
  function touch(e) {
    e.stopImmediatePropagation();
    if(e.type==='pointerdown' && !pointer) {
      stopTour(); pointer={id:e.pointerId,x:e.clientX,y:e.clientY,dx:0,dz:0};
      wrap.setPointerCapture(e.pointerId); goal.copy(p);
    }
    if(!pointer || e.pointerId!==pointer.id) return;
    if(e.type==='pointermove'){
      pointer.dx=e.clientX-pointer.x; pointer.dz=e.clientY-pointer.y;
    }
    if(e.type==='pointerup'||e.type==='pointercancel'||e.type==='lostpointercapture') {
      if(e.type==='pointerup' && Math.hypot(pointer.dx,pointer.dz)<9){
        const r=canvas.getBoundingClientRect();
        ndc.set(2*(e.clientX-r.left)/r.width-1,1-2*(e.clientY-r.top)/r.height);
        ray.setFromCamera(ndc,cam);
        const hit=ray.intersectObject(ground)[0];
        if(hit && meadow.edge(hit.point.x,hit.point.z)<-.4) goal.copy(hit.point);
      }
      pointer=null;
    }
  }
  for(const name of ['pointerdown','pointermove','pointerup','pointercancel','lostpointercapture'])
    wrap.addEventListener(name,touch,true);
  function key(e) {
    const k=e.key.toLowerCase();
    if(!['a','d','w','s','arrowleft','arrowright','arrowup','arrowdown'].includes(k)) return;
    e.stopImmediatePropagation(); e.preventDefault();
    if(e.type==='keydown') {held.add(k);stopTour();goal.copy(p);} else held.delete(k);
  }
  window.addEventListener('keydown',key,true); window.addEventListener('keyup',key,true);
  window.addEventListener('blur',()=>{pointer=null;held.clear();goal.copy(p);stopTour();});
  function move(dt) {
    const down=(a,b)=>Number(held.has(a)||held.has(b));
    let dx=down('d','arrowright')-down('a','arrowleft'), dz=down('s','arrowdown')-down('w','arrowup');
    if(pointer && Math.hypot(pointer.dx,pointer.dz)>8) {dx=pointer.dx;dz=pointer.dz;}
    if(dx||dz) goal.copy(p);
    else {
      if(tour>=0) {
        goal.copy(meadow.points[tour]);
        if(Math.hypot(goal.x-p.x,goal.z-p.z)<.1 && ++tour===meadow.points.length) stopTour();
      }
      dx=goal.x-p.x; dz=goal.z-p.z;
    }
    const l=Math.hypot(dx,dz); if(l<.015) return false;
    const dist=Math.min(dt*3.6,l), x=p.x+dx/l*dist,z=p.z+dz/l*dist;
    // Keep speed measured along the hillside. Slide around trunks and the tent.
    const scale=dist/Math.hypot(dist,at(x,z)-p.y);
    let u=p.x+(x-p.x)*scale,v=p.z+(z-p.z)*scale;
    for(const [ox,oz,r] of obstacles) {
      const d=Math.hypot(u-ox,v-oz);
      if(d<r && d>0) {u=ox+(u-ox)*r/d; v=oz+(v-oz)*r/d;}
    }
    if(meadow.edge(u,v)>-.4 || Math.hypot(u-p.x,v-p.z)<.0001) {goal.copy(p);return false;}
    pip.rotation.y=Math.atan2(u-p.x,v-p.z);
    p.set(u,at(u,v),v);
    if(pointer || held.size) goal.copy(p);
    return true;
  }
  function tick(dt) {
    elapsed+=dt;
    const moving=move(dt);
    pipWalk=moving?pipWalk+dt:0;
    const swing=reduced?0:Math.sin(pipWalk*11);
    for(const l of limbs) l.g.rotation.x=swing*(l.arm ? .45:.6)*l.s;
    pb.position.y=.045*Math.abs(swing); strideStep(dt,moving);
    const gap=Math.hypot(p.x-q.x,p.z-q.z);
    if(gap>1.12) walkTo(pup,p.x,p.z,dt,Math.min(5,(gap-1)*11));
    q.y=at(q.x,q.z);
    dog.legs.forEach((leg,i)=>leg.rotation.x=gap>1.12&&!reduced?Math.sin(elapsed*15+i%2*Math.PI)*.45:0);
    for(let i=0;i<2;i++){
      const v=i?q:p, m=shadows[i];
      m.position.copy(v);m.position.y+=.022;
      dir.set(at(v.x-.12,v.z)-at(v.x+.12,v.z),.24,at(v.x,v.z-.12)-at(v.x,v.z+.12)).normalize();
      m.quaternion.setFromUnitVectors(T.Object3D.DefaultUp,dir);
    }
    focus.lerp(p,1-Math.exp(-dt*9));
    const k=aspect<1?1.26:1;
    const fov=wide?49:48;
    if(cam.fov!==fov) {cam.fov=fov;cam.updateProjectionMatrix();}
    if(wide) {
      const d=23*Math.max(1,1/aspect);
      cam.position.set(0,d,d*.68);cam.lookAt(0,1,0);scene.fog.near=d;scene.fog.far=d+35;
    } else {
      // Keep north fixed. Orbit up around Pip rather than exposing the
      // underside of the hill or changing the direction of touch controls.
      zoom+=(+close-zoom)*(reduced?1:1-Math.exp(-dt*7));
      const back=(10.5-3.45*zoom)*k, up=(8.8-4.55*zoom)*k;
      const radius=Math.hypot(back,up), pitch=Math.atan2(up,back);
      // Protect the trail on both sides of Pip. Probe from the actual feet
      // (not the lagged focus) and leave headroom for the next walking step.
      let slope=0;
      if(!fixed && !flat) for(let lane=-1;lane<=1;lane++) {
        const x=p.x+lane*.78, y=at(x,p.z);
        for(let dz=.25;dz<=back;dz+=.25) {
          const t=dz/back;
          const h=at(x+(focus.x-x)*t,p.z+dz);
          slope=Math.max(slope,(h-y)/dz);
        }
      }
      const need=Math.max(0,Math.atan(slope+.13)-pitch);
      // Clear a ridge immediately, then ease back down to avoid crest jitter.
      lift=Math.max(need,lift+(need-lift)*(1-Math.exp(-dt*3)));
      const angle=pitch+lift;
      cam.position.set(focus.x,focus.y+radius*Math.sin(angle),focus.z+radius*Math.cos(angle));
      const aim=angle-(.186-.065*zoom);
      cam.lookAt(focus.x,cam.position.y-radius*Math.sin(aim),cam.position.z-radius*Math.cos(aim));
      scene.fog.near=18*k;scene.fog.far=41*k;
    }
    shower.visible=rain&&!gfxLow&&!reduced;
    if(shower.visible) {
      for(let i=0;i<drops.length;i+=6) {
        const x=p.x+hash(i,85)*22-11,z=p.z+hash(i,88)*20-11;
        const y=at(x,z)+9-((elapsed*10+hash(i,87)*9)%9);
        drops[i]=x; drops[i+1]=y; drops[i+2]=z;
        drops[i+3]=x-.04; drops[i+4]=y+.28; drops[i+5]=z;
      }
      showerGeo.attributes.position.needsUpdate=true;
    }
    renderer.render(scene,cam);
  }
  function frameLab(now) {
    if(now-last>=1000/fpsCap-.6) {
      tick(Math.min(.05,(now-last)/1000));last=now;
      if(window.PipsBoot) window.PipsBoot.frame();
    }
    requestAnimationFrame(frameLab);
  }
  if(window.__farmTest) window.__farmTest.terrain={tick,scene,meadow,play,home,skyBtn,view,nearBtn,goal,focus};
  last=performance.now(); requestAnimationFrame(frameLab);
}
