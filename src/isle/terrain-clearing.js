// Leon's clearing detour. The actual spur from the grove to the fork is the
// practice trail. One tap per effort, no timer or persistent campaign changes.
function brookClearing(scene,m,blocks,asset,control,bar,clearWater){
  const nodes=[],bag=Object.create(null),p=pip.position,tide=m.world.tide;
  const {craft,wood,stones,stump,sapling,v,cut}=brookResourceKit();
  const up=new T.Vector3(0,1,0);
  function node(x,z,obj,r,hits,item,level=0){
    obj.position.set(x,m.field.at(x,z),z);scene.add(obj);
    const block=[x,z,r];
    if(r) blocks.push(block);
    const n={x,z,obj,block,hits,item,level,base:obj.position.y};
    nodes.push(n);return n;
  }
  // Alternate sides of the desire line. Leave a way around each trunk.
  node(-11.89,61.93,wood(false),0,1,'twig');
  node(-11.37,61.26,stones(),0,1,'pebble');
  node(-11.91,59.86,wood(true),.42,2,'wood');
  node(-11.97,58.59,stump(1),.43,1,'wood');
  node(-11.18,57.22,sapling(),.34,1,'wood');
  node(-11.54,55.94,stump(2),.53,2,'wood');
  function tree(x,z,key,size,level){
    const obj=islandPiece(asset[key],'leaf');
    obj.scale.setScalar(size);obj.castShadow=obj.receiveShadow=true;
    const n=node(x,z,obj,.38+.1*level,level+1,'wood',level);
    n.remnant=stump(level);n.remnant.position.copy(obj.position);
    n.remnant.visible=false;scene.add(n.remnant);
  }
  tree(-10.31,54.59,'firC',.78,1);
  node(-10.24,53.01,stump(3),.73,3,'wood');
  tree(-8.63,51.57,'oakC',1.31,3);
  const finds=['shell','glass','pearl','shell','glass'];
  for(const [i,s] of tide.shells.entries()){
    node(s.x,s.z,s.obj,0,1,finds[i]);
    if(!clearWater) s.obj.position.y=m.sea+.015;
  }
  const prizes={
    pearl:craft((add,oval)=>oval(0,0,0,.17,.17,.17,'#fff3e4','shell')),
    glass:craft(add=>add(new T.OctahedronGeometry(.2).scale(.81,1.24,.66),'#27d6bd','gemstone')),
    wood:craft((add,oval,limb)=>{
      for(let i=0;i<2;i++){
        const y=.15*i;
        limb(v(-.3,y,0),v(.27,y+.04,.14),.095,.084);
        limb(v(.27,y+.04,.14),v(.29,y+.04,.145),.071,.071,cut,'wood');
      }
    }),pebble:stones(),twig:wood(false)
  };

  for(const reward of Object.values(prizes)){reward.visible=false;scene.add(reward);}
  const icons={
    pick:'<path d="M5 19l5 8h12l6-12-3-1-4 5V7q-2-4-4 0v8V5q-2-4-4 0v10V8q-3-3-3 1v10l-3-3Z"/>',
    dig:'<path d="M19 4h9v8l-6-1ZM22 11L13 20M9 15l8 8Q13 30 3 29Q2 21 9 15Z"/>',
    chop:'<path d="M5 28L22 5M16 8Q22 12 27 12L23 22Q20 17 12 14Z"/>'
  };
  let picked=null,busy=null,time=0,reward=null,total=0;
  const button=control('Samla',icons.pick,act);
  button.className='ledgeJump';
  const tally=document.createElement('div');
  tally.style.cssText='position:absolute;left:0;bottom:calc(100% + 15px);background:#fff5d8;color:#654127;border-radius:20px;padding:7px 10px;font:bold 16px system-ui;pointer-events:none;display:none';
  bar.appendChild(tally);
  const marker=new T.Mesh(new T.RingGeometry(.92,1,36).rotateX(-Math.PI/2),
    new T.MeshBasicMaterial({color:0xffe18a,transparent:true,opacity:.91,depthWrite:false}));
  marker.renderOrder=5;scene.add(marker);marker.visible=false;button.style.display='none';
  function nearest(){
    if(tide.stroke(p)>0) return null;
    let best=null,dist=1.48;
    for(const n of nodes){
      if(!n.hits) continue;
      const d=Math.hypot(n.x-p.x,n.z-p.z);
      if(d<dist){dist=d;best=n;}
    }
    return best;
  }
  function show(n){
    picked=n;
    marker.visible=!!n;button.style.display=n?'grid':'none';
    if(!n) return;
    const kind=n.item==='wood'?'chop':n.item==='twig' || n.item==='pebble'?'pick':'dig';
    button.setAttribute('aria-label',({pick:'Plocka upp',dig:'Gräv',chop:'Röj'})[kind]+' '+n.hits);
    const dots=Array.from({length:n.hits},(_,i)=>'<circle cx="'+(16+5*(i-(n.hits-1)/2))+'" cy="30" r=".7"/>').join('');
    button.innerHTML='<svg viewBox="0 0 32 34" width="31" height="32">'+icons[kind]+dots+'</svg>';
    marker.scale.setScalar(Math.max(.41,n.block[2]+.16));
    marker.position.set(n.x,Math.max(n.base+.063,m.sea+.042),n.z);
    const at=m.field.at;
    marker.quaternion.setFromUnitVectors(up,v(at(n.x-.15,n.z)-at(n.x+.15,n.z),.3,at(n.x,n.z-.15)-at(n.x,n.z+.15)).normalize());
  }
  // Reuse a single small spray for sand and wood chips.
  const bits=new T.InstancedMesh(fac(new T.IcosahedronGeometry(1,0),'#efbc72',18),islandScatterFinish('sand'),8);
  const piece=new T.Object3D();
  bits.visible=false;bits.frustumCulled=false;scene.add(bits);
  let impact=null,age=0;
  function scatter(dt){
    if(!impact) return;
    age+=dt;
    if(age>=.42){bits.visible=false;impact=null;return;}
    const u=age/.42;
    bits.visible=true;
    for(let i=0;i<bits.count;i++){
      const a=i*2.4,r=(.32+.09*(i%4))*u,w=.062*(1-u);
      piece.position.set(impact.x+r*Math.cos(a),Math.max(impact.base,m.sea)+.08+u*(1-u)*(1.2+.22*(i%4)),impact.z+r*Math.sin(a));
      piece.scale.set(w*1.6,w,w*.72);piece.rotation.set(a,u*8,a+u*5);
      piece.updateMatrix();bits.setMatrixAt(i,piece.matrix);
    }
    bits.instanceMatrix.needsUpdate=true;
  }
  function tap(hit){
    if(!picked || Math.hypot(hit.x-picked.x,hit.z-picked.z)>Math.max(.5,picked.block[2]+.12)) return false;
    act();return true;
  }
  function act(){
    if(busy || !picked || picked!==nearest()) return;
    if(reward){reward.visible=false;reward=null;}
    busy=picked;time=0;show(null);
    pip.rotation.y=Math.atan2(busy.x-p.x,busy.z-p.z);
  }
  function finish(n){
    n.obj.rotation.z=0;
    if(!reduced && !gfxLow && n.item!=='twig' && n.item!=='pebble'){
      age=0;impact=n;
      bits.material=islandScatterFinish(n.item==='wood'?'wood':'sand');
    }
    if(--n.hits) return;
    n.obj.visible=false;
    bag[n.item]=(bag[n.item]||0)+1;
    tally.textContent='🧺 '+(++total);tally.style.display='block';
    reward=prizes[n.item]||n.obj;
    reward.visible=true;
    if(n.remnant){
      n.obj=n.remnant;n.remnant=null;n.obj.visible=true;n.hits=n.level;
      n.block[2]=n.level===1?.43:.73;
    }else if(n.block[2]){
      blocks.splice(blocks.indexOf(n.block),1);
    }
  }
  function frame(dt,hidden){
    scatter(dt);
    if(reward){
      time+=dt;
      reward.position.set(p.x,p.y+1.85+(reduced?0:.32*Math.sin(Math.min(1,time/.76)*Math.PI)),p.z);
      if(time>.76 || hidden){reward.visible=false;reward=null;}
    }
    if(busy){
      const n=busy;
      if(hidden || nearest()!==n){n.obj.rotation.z=0;busy=null;}
      else {
        time+=dt;
        const u=Math.min(1,time/(n.item==='wood'?.53:.31));
        if(!reduced){
          const swing=Math.sin(u*Math.PI);
          for(const l of limbs) if(l.arm) l.g.rotation.x=-1.24*swing;
          pb.position.y-=.11*swing;
          n.obj.rotation.z=.12*Math.sin(u*2*Math.PI);
        }
        if(u===1){finish(n);busy=null;time=0;}
      }
    }

    const next=hidden || busy?null:nearest();
    if(next!==picked) show(next);
  }
  return {nodes,bag,button,frame,act,tap};
}

// The two previews share geometry, never progression.
function brookResourceKit(detail=false){
  const up=new T.Vector3(0,1,0),bark='#915130',cut='#ffcf80';
  function craft(build){
    const parts=[],root=new T.Group();
    function add(g,color,kind){
      parts.push(fac(g,color,parts.length+19));
      islandTag(parts,parts.length-1,kind);
    }
    // Mark a complete plant as one reveal unit, even inside a mixed prop.
    add.beginPlant=()=>parts.length;
    add.endPlant=start=>{
      for(let i=start;i<parts.length-1;i++)parts[i].userData.continues=true;
      parts[parts.length-1].userData.plant=true;
    };
    function oval(x,y,z,w,h,d,c,k,turn=0){
      add(new T.IcosahedronGeometry(1,1).scale(w,h,d).rotateY(turn).translate(x,y,z),c,k);
    }
    function limb(a,b,r,s,color=bark,kind='bark'){
      const d=new T.Vector3().subVectors(b,a),g=cyl(s,r,d.length(),9);
      g.applyMatrix4(new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(up,d.normalize())));
      add(g.translate((a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2),color,kind);
    }
    build(add,oval,limb);
    const mesh=islandMix(parts,'wood',root);
    // Keep component boundaries in the merged draw for staged construction.
    if(parts.length>1){
      let end=0;
      const ends=mesh.geometry.userData.ends=[];
      let plants=0;
      for(const part of parts){
        end+=(part.index||part.attributes.position).count;
        if(!part.userData.continues)ends.push(end);
        if(part.userData.plant)plants++;
      }
      root.userData.grows=plants===ends.length;
    }
    return root;
  }
  const v=(x,y,z)=>new T.Vector3(x,y,z);
  function wood(big){
    return craft((add,oval,limb)=>{
      const w=big?.82:.4,r=big?.115:.049;
      limb(v(-w,r,.15),v(.13,r+.02,0),r*1.25,r);
      limb(v(.09,r+.02,0),v(w,r,-.09),r,r*.68);
      limb(v(-.14,r,.045),v(w*.45,r+.09,.31),r*.78,r*.4);
      limb(v(-w-.025,r,.15),v(-w,r,.15),r,r,cut,'wood');
      if(detail&&!big){
        limb(v(.09,.06,.02),v(.26,.205,-.16),.046,.03);
        limb(v(.26,.205,-.16),v(.275,.22,-.17),.03,.026,cut,'wood');
        limb(v(-w-.03,r,.15),v(-w-.025,r,.15),.026,.026,'#ba6e39','wood');
        oval(.34,.235,-.17,.145,.043,.072,'#b9d947','leaf',.35);
        oval(.22,.234,-.25,.061,.034,.115,'#6fa934','leaf',.68);
      }
      if(big) limb(v(.21,r,0),v(.52,.23,-.33),.065,.043);
      oval(w*.47,r+.11,.29,.135,.041,.067,'#9cc844','leaf',-.65);
      oval(w*.49,r+.14,.36,.065,.044,.124,'#60a443','leaf',.72);
    });
  }
  function stones(){
    return craft((add,oval)=>{
      if(detail){
        oval(-.11,.206,.04,.135,.079,.095,'#cfdddf','stone',.38);
        oval(-.17,.195,.11,.103,.042,.08,'#859942','leaf');
        oval(.08,.069,.19,.066,.052,.054,'#d79654','stone');
      }
      oval(-.08,.105,.04,.22,.145,.165,'#a1a7ad','stone',.38);
      oval(.2,.07,-.1,.145,.093,.13,'#c7c1ad','stone');
      oval(.19,.035,.15,.082,.064,.091,'#687a88','stone');
    });
  }
  function stump(level){
    return craft((add,oval,limb)=>{
      const r=[0,.21,.31,.46][level],h=.2+.12*level;
      add(cyl(r,r*1.22,h+.18,13).translate(0,(h-.18)/2,0),bark,'bark');
      for(let i=0;i<5;i++){
        const w=r*(.89-.16*i);
        add(cyl(w,w,.009,18).translate(.018,h+.005+i*.006,0),[cut,'#bd783f','#f4bd6d','#cf8846','#ecaa58'][i],'wood');
      }
      for(let i=0;i<9;i++){
        const a=i*2.4,x=r*Math.cos(a),z=r*Math.sin(a);
        limb(v(x*.87,h*(.78+.15*Math.sin(i)),z*.87),v(x*1.28,-.09,z*1.28),r*.125,r*.22,i%2?'#734027':'#a35c30');
        if(i<level+3) limb(v(x*.87,h*.64,z*.87),v(x*1.93,-.105,z*1.93),r*.33,r*.12);
      }
      if(level>1){
        limb(v(-r*.64,.12,0),v(-r*1.33,h+.085,.02),.135,.088);
        for(let i=0;i<3;i++) add(box(.021,.017,r*.63).translate(0,h+.033,r*.5).rotateY(i*2.27),'#603a25','bark');
      }
      if(level===3) for(let i=0;i<6;i++){
        const x=.38*Math.cos(i*.38),z=.38*Math.sin(i*.38);
        oval(x,h+.014,z,.115,.045,.089,'#81a443','moss');
      }
    });
  }
  function sapling(){
    return craft((add,oval,limb)=>{
      limb(v(0,-.08,0),v(.045,1.08,0),.074,.023);
      for(let i=0;i<7;i++){
        const a=i*2.4,x=.28*Math.cos(a),z=.28*Math.sin(a),y=.32+i*.108;
        limb(v(.023,y,0),v(x,y+.13,z),.026,.009);
        oval(x,y+.15,z,.22,.085,.125,i%2?'#73b54a':'#afcf51','leaf',-a);
      }
    });
  }
  return {craft,wood,stones,stump,sapling,v,cut};
}
