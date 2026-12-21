// First Morning home editor. Integer half-tiles are measured from the centre
// so expanding the room never shifts the child's corner.
const hmStep=.55,hmAxis=new T.Vector3(0,1,0);
const hmKit=['mat','table','mug','mug2'];
const hmKinds={
  bed:{w:2,d:4},plant:{small:true},light:{},stool:{},
  velvet:{seat:true},reading:{small:true},pendant:{ceiling:true},tide:{wall:true},
  table:{top:.58},mat:{rug:true,w:4,d:4},mug:{small:true}
};
function hmKind(id){return id==='mug2'?'mug':id.split('#',1)[0];}
function hmSnap(o,x,z,w=4,d=4){
  o.kind=hmKind(o.key);
  const k=hmKinds[o.kind],odd=o.turn%2;
  if(k.wall)d=2.5;
  const a=(odd?k.d:k.w)||2,b=(odd?k.w:k.d)||2;
  o.gx=Math.max(-w,Math.min(w-a,Math.round(x/hmStep-a/2)));
  o.gz=Math.max(-d,Math.min(d-b,Math.round(z/hmStep-b/2+d)-d));
  o.a=a*hmStep/2;o.b=b*hmStep/2;
  o.x=(o.gx+a/2)*hmStep;o.z=(o.gz+b/2)*hmStep;
  o.rug=!!k.rug;o.wall=!!k.wall;o.ceiling=!!k.ceiling;
  return o;
}
function hmOverlap(u,v){return Math.abs(u.x-v.x)<u.a+v.a-.0001&&Math.abs(u.z-v.z)<u.b+v.b-.0001;}
// A rug may lie anywhere else, even by a door, but never across the opening.
function hmOverHole(o,doors){return !!doors?.some(d=>d.stairs<0&&hmOverlap(o,d.solid));}
// Walk between half-cell centres, checking clearance for the actual .23 radius.
function hmSide(room){return room.w-.42;}
function hmInside(room,x,z){
  return Math.abs(x)<hmSide(room)&&z> -room.d+.33&&(z<room.d-.23||Math.abs(x)<room.porch.half-.23);
}
// Connect the actual player position to a reachable cell by either pair of
// straight walking moves. Test the whole swept body, including off-grid props.
function hmConnect(list,room,x,z,p){
  const left=Math.min(x,p.x),right=Math.max(x,p.x),back=Math.min(z,p.z),front=Math.max(z,p.z);
  let across=hmInside(room,p.x,z),along=hmInside(room,x,p.z);
  for(const o of list){
    const l=o.x-o.a-.23,r=o.x+o.a+.23,b=o.z-o.b-.23,f=o.z+o.b+.23;
    if(right<=l||left>=r||front<=b||back>=f)continue;
    if((z>b&&z<f)||(p.x>l&&p.x<r))across=false;
    if((x>l&&x<r)||(p.z>b&&p.z<f))along=false;
    if(!across&&!along)return false;
  }
  return across||along;
}
function hmRoute(list,pipPos,room,w=room.tiles||4,d=room.depthTiles||w){
  const beds=list.filter(o=>o.key==='bed'||o.kind==='bed'),size=w*2,seen=new Uint8Array(size*d*2);
  // Sample the outer columns just inside the walk limit. Dropping those
  // columns strands children who have stepped aside to decorate. Furniture
  // still needs full body clearance at these adjusted points.
  const side=hmSide(room)-.001;
  const doors=(room.doors||[]).map(d=>d.landing||d);let reached=0;
  // Steps are solid. Reach their landing without brushing the way upstairs.
  list=list.concat((room.doors||[]).flatMap(d=>d.block||[]));
  const queue=[(2*d-1)*size+w];let returning=pipPos.z>d*hmStep;
  for(let i=0;i<queue.length;i++){
    const n=queue[i];if(seen[n])continue;seen[n]=1;
    const c=n%size,r=Math.floor(n/size),x=Math.max(-side,Math.min(side,(c-w+.5)*hmStep)),z=(r-d+.5)*hmStep;
    if(!hmInside(room,x,z)||list.some(o=>Math.abs(x-o.x)<o.a+.23&&Math.abs(z-o.z)<o.b+.23))continue;
    if(!returning&&hmConnect(list,room,x,z,pipPos))returning=true;
    // A guest cot can precede Pip's bed when moving furniture. Require a
    // reachable long side for every bed, regardless of insertion order.
    for(let j=beds.length-1;j>=0;j--){
      const bed=beds[j];
      if(Math.abs(x-bed.x)<bed.a+.32&&Math.abs(z-bed.z)<bed.b+.32&&
        (bed.turn%2?Math.abs(x-bed.x)<bed.a:Math.abs(z-bed.z)<bed.b))beds.splice(j,1);
    }
    for(let j=0;j<doors.length;j++)if(Math.abs(x-doors[j].x)<.4&&Math.abs(z-doors[j].z)<.4)reached|=1<<j;
    if(!beds.length&&returning&&reached===(1<<doors.length)-1)return true;
    if(c)queue.push(n-1);if(c<size-1)queue.push(n+1);
    if(r)queue.push(n-size);if(r<2*d-1)queue.push(n+size);
  }
  return false;
}
function hmBuild(craft,key){
  const parts=hmModels[hmKind(key)];
  if(!parts)return campFurnishing(craft,key);
  const lamp=key==='reading'||key==='pendant',reading=key==='reading';
  const build=shade=>craft(add=>{
    for(const [color,coat,vertices,indices] of parts){
      if((lamp&&coat===(reading?'cloth':'glass'))!==shade)continue;
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
      g.setIndex(indices);g.scale(.001,.001,.001);add(g,color,coat);
    }
  });
  const mesh=build(false);
  if(key==='tide'){
    for(const [name,l,w,z] of [['hour',.18,.047,.142],['minute',.26,.029,.153]]){
      const hand=new T.Mesh(box(w,l,.012).translate(0,l/2,z),islandTint('satinEnamel',{color:0x173548}));
      hand.name=name;mesh.add(hand);
    }
  }
  if(lamp){
    // Share both shade materials across copies. Switch visibility per instance.
    const shade=build(true),bright=shade.clone();
    shade.name='unlit';bright.name='lit';
    const warm=islandTint(reading?'cloth':'glass',{vertexColors:true,emissive:reading?0xffa238:0xffdc83});
    bright.traverse(o=>{if(o.isMesh)o.material=warm;});
    const glow=new T.Sprite(new T.SpriteMaterial({map:campTextiles().spot,color:0xffb450,opacity:.26,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
    glow.name='halo';glow.position.set(0,reading?.47:-.12,.19);glow.scale.setScalar(reading?1.18:1.39);
    mesh.add(shade,bright,glow);
  }
  return mesh;
}
// These are temporary editing marks. Paint once per page, never per drag.
function hmMarks(tiles=4,wall=false,ceiling=false,depth=tiles){
  const maps=hmMarks.maps??={};
  const id=tiles+"x"+depth+(wall?":wall":ceiling?":ceiling":"");if(maps[id])return maps[id];
  function paint(size,draw){
    const c=document.createElement('canvas');c.width=c.height=size;
    const g=c.getContext('2d');g.fillStyle=g.strokeStyle='#fff';draw(g);
    return new T.CanvasTexture(c);
  }
  const grid=paint(1024,g=>{
    g.scale(4/tiles,wall?8/5:4/depth);
    const stroke=tiles/4;
    for(let i=0;i<=tiles*2;i++)for(let j=0;j<=depth*2;j++){
      const x=i*128,y=j*128;
      g.globalAlpha=i%2||j%2?.65:1;
      g.fillRect(x-13,y-2*stroke,26,4*stroke);g.fillRect(x-2*stroke,y-13,4*stroke,26);
      g.globalAlpha=.48;
      for(let n=24;n<120;n+=20){g.fillRect(x+n,y-1.5*stroke,8,3*stroke);g.fillRect(x-1.5*stroke,y+n,3*stroke,8);}
    }
    if(wall||ceiling)return;
    // A stitched runner with two footprints marks the reserved entrance.
    g.translate((tiles-4)*128,(depth-4)*256);
    g.globalAlpha=.15;g.fillRect(384,768,256,256);
    g.globalAlpha=.8;
    for(const dir of [-1,1]){
      const x=512+dir*39,y=890+dir*27;
      g.beginPath();g.ellipse(x,y,21,34,dir*.14,0,Math.PI*2);g.fill();
      g.beginPath();g.arc(x-dir*6,y+44,15,0,Math.PI*2);g.fill();
    }
  });
  const pad=paint(256,g=>{
    g.beginPath();g.moveTo(34,7);
    for(const [x,y,a] of [[222,34,-1],[222,222,0],[34,222,1],[34,34,2]])
      g.arc(x,y,27,a*Math.PI/2,(a+1)*Math.PI/2);
    g.closePath();g.globalAlpha=.42;g.fill();g.globalAlpha=1;g.lineWidth=10;g.stroke();
  });
  const top=paint(128,g=>{
    g.beginPath();g.arc(64,64,56,0,Math.PI*2);g.lineWidth=9;g.stroke();
    g.globalAlpha=.32;g.fill();
  });
  return maps[id]={grid,pad,top};
}
function hmEditor(craft,items,position){
  const templates=new Map(),history=[];
  let plate,grid,checked,valid,held,portable,packed=[];
  function remember(before){
    history.push({before,packed});if(history.length>10)history.shift();
  }
  function model(key){
    const kind=hmKind(key);
    if(!templates.has(kind)){
      const mesh=hmBuild(craft,kind);
      if(kind==='bed')mesh.scale.x=.89;
      templates.set(kind,mesh);
    }
    return templates.get(kind).clone();
  }
  function mark(room){
    if(!grid){
      const maps=hmMarks();
      const marker=(size,map,color,opacity)=>new T.Mesh(new T.PlaneGeometry(size,size).rotateX(-Math.PI/2),
        new T.MeshBasicMaterial({map,color,transparent:true,opacity,depthWrite:false}));
      grid=marker(8*hmStep,maps.grid,0xffe6a1,.88);grid.position.y=.045;
      plate=marker(1,maps.pad,0xffffff,.94);plate.renderOrder=2;
    }
    grid.rotation.set(0,0,0);plate.rotation.set(0,0,0);
    grid.position.set(0,.045,0);
    grid.material.color.set(room.tiles>4&&room.gridDark?.()?0x38222a:0xffe6a1);
    grid.material.map=hmMarks(room.tiles,false,false,room.depthTiles).grid;
    grid.scale.set((room.tiles||4)/4,1,(room.depthTiles||room.tiles||4)/4);
    room.scene.add(grid,plate);
  }
  function pose(o,room){
    o.mesh.rotation.y=o.turn*Math.PI/2;
    if(o.wall){
      const {angle,distance}=hmWallFrame(o,room);
      o.mesh.position.set(o.x,1.375-o.z,-distance).applyAxisAngle(hmAxis,angle);
      return;
    }
    o.mesh.position.set(o.x,o.ceiling?2.16:o.on?hmKinds[hmKind(o.on)].top:0,o.z);
  }
  function sync(room){
    room.poolsDirty=true;
    for(let i=room.obstacles.length-1;i>=0;i--)if(room.obstacles[i].home)room.obstacles.splice(i,1);
    const lantern=room.obstacles.find(o=>o.portable);
    if(room.tiles>4)portable=null;else if(lantern)portable=lantern;
    if(items.has('light')&&lantern)room.obstacles.splice(room.obstacles.indexOf(lantern),1);
    if(!items.has('light')&&!lantern&&portable)room.obstacles.push(portable);
    for(const o of items.values()){
      room.scene.add(o.mesh);pose(o,room);
      if(!o.rug&&!o.on&&!o.wall&&!o.ceiling)room.obstacles.push(o);
    }
    room.scene.children.forEach(o=>{if(o.userData.hmRound)o.visible=!items.has('mat');});
  }
  function snapshot(){
    return [...items.values()].map(({key,gx,gz,x,z,turn,on,off})=>({key,gx,gz,x,z,turn,...(off?{off:true}:{}),...(on?{on}:{})}));
  }
  function reset(data,room,tiles=room?.tiles||4,depth=room?.depthTiles||tiles){
    for(const o of items.values())o.mesh.parent?.remove(o.mesh);
    items.clear();
    for(const o of data){
      const entry=hmSnap({key:o.key,turn:o.turn,home:true,off:o.off,on:o.on,mesh:model(o.key)},o.x,o.z,tiles,depth);
      items.set(o.key,entry);
    }
    if(room)sync(room);
  }
  function adjust(o,room,x,z,spin=0){
    o.turn=(o.turn+spin+4)%4;
    // The front is cut away during play. Never offer an invisible mount.
    if(spin&&o.turn===2&&hmKinds[hmKind(o.key)].wall)o.turn=spin<0?1:3;
    const tiles=room.tiles||4,depth=room.depthTiles||tiles;
    hmSnap(o,x,z,hmKinds[hmKind(o.key)].wall&&o.turn%2?depth:tiles,depth);delete o.on;
    const others=[...items.values()].filter(v=>v.key!==o.key&&v.on!==o.key);
    const parent=hmKinds[hmKind(o.key)].small&&others.find(v=>hmKinds[hmKind(v.key)].top&&Math.abs(v.x-o.x)<.4&&Math.abs(v.z-o.z)<.4);
    if(parent){o.on=parent.key;hmSnap(o,parent.x,parent.z,tiles,depth);}
    const floor=others.filter(v=>!v.rug&&!v.on&&!v.wall&&!v.ceiling);
    const lamp=room.obstacles.find(v=>v.portable);
    if(lamp&&o.key!=='light'&&!items.has('light'))floor.push(lamp);
    if(o.wall)valid=hmWallFits(o,room)&&!others.some(v=>v.wall&&v.turn===o.turn&&hmOverlap(o,v));
    else if(o.ceiling)valid=!others.some(v=>v.ceiling&&hmOverlap(o,v));
    else if(o.on)valid=!others.some(v=>v.on===o.on);
    else if(o.rug)valid=!others.some(v=>v.rug&&hmOverlap(o,v))&&!hmOverHole(o,room.doors);
    else valid=!(o.z+o.b>(depth-2)*hmStep+.001&&Math.abs(o.x)<.55+o.a-.001)&&
      !room.doors?.some(d=>hmOverlap(o,d))&&!floor.some(v=>hmOverlap(o,v))&&!hmOverlap(o,{x:position.x,z:position.z,a:.24,b:.24})&&hmRoute([...floor,o],position,room);
    checked=o;pose(o,room);
    if(held)held.mesh.position.set(o.x,hmKinds[hmKind(o.key)].top,o.z);
    plate.material.map=o.on?hmMarks().top:hmMarks().pad;
    plate.scale.set(o.on?.84:o.a*2,1,o.on?.84:o.b*2);
    plate.position.set(o.x,o.mesh.position.y+(o.on?.008:.052),o.z);
    if(o.wall){
      const {angle,distance}=hmWallFrame(o,room);
      for(const m of [grid,plate])m.rotation.set(Math.PI/2,angle,0,'YXZ');
      const across=o.turn%2?depth:tiles;
      grid.material.map=hmMarks(across,true).grid;grid.scale.set(across/4,1,5/8);grid.position.set(0,1.375,-distance-.1).applyAxisAngle(hmAxis,angle);
      plate.position.copy(o.mesh.position);plate.position.z-=Math.cos(angle)*.095;plate.position.x-=Math.sin(angle)*.095;
    }
    // On a blocked wall a window or another clock can cover the
    // warning. Draw its translucent fill and solid outline over the obstacle.
    plate.material.depthTest=!(o.wall&&!valid);
    if(o.ceiling){
      grid.material.map=hmMarks(tiles,false,true,depth).grid;
      grid.position.y=2.12;
    }
    if(o.wall){
      grid.material.color.set(0x443335);
      grid.position.z+=.025*Math.cos(o.turn*Math.PI/2);
      grid.position.x+=.025*Math.sin(o.turn*Math.PI/2);
    }
    plate.material.color.set(valid?0x72eac1:0xff6146);
    return valid;
  }
  function begin(key,room){
    const old=items.get(key),o={key,home:true,mesh:model(key),off:old?.off,turn:old?.turn||0};
    held=[...items.values()].find(v=>v.on===key);
    const child=packed.find(v=>v.on===key);
    if(!held&&child){
      held={...child,home:true,kind:hmKind(child.key),mesh:model(child.key)};
      hmLampState(held);room.scene.add(held.mesh);
    }
    if(old)old.mesh.visible=false;
    room.scene.add(o.mesh);mark(room);
    const start=old||(hmKind(key)==='tide'?{x:0,z:-.275}:null)||({bed:{x:-1.1,z:-1.1},table:{x:1.1,z:-1.1},mat:{x:.55,z:-.55},mug2:{x:1.1,z:.55}}[key])||
      ((hmKinds[hmKind(key)].small||hmKinds[hmKind(key)].ceiling)&&[...items.values()].find(t=>hmKind(t.key)==='table'&&(!hmKinds[hmKind(key)].small||![...items.values()].some(child=>child.on===t.key))))||{x:1.1,z:0};
    if(!adjust(o,room,start.x,start.z)&&!old){
      const candidates=[],edge=(room.tiles||4)-1;
      for(let x=-edge;x<=edge;x++)for(let z=-edge;z<=edge;z++)candidates.push({x:x*hmStep,z:z*hmStep});
      const dist=p=>Math.hypot(p.x-start.x,p.z-start.z);
      for(const p of candidates.sort((a,b)=>dist(a)-dist(b)))if(adjust(o,room,p.x,p.z))break;
    }
    return o;
  }
  function finish(o,room,cancel){
    room.scene.remove(grid,plate);
    const old=items.get(o.key);
    if(cancel){
      room.scene.remove(o.mesh);if(old)old.mesh.visible=true;
      if(held&&!items.has(held.key))room.scene.remove(held.mesh);
    }
    else{
      remember(snapshot());
      packed=packed.filter(v=>v.key!==o.key&&v.on!==o.key);
      if(old)room.scene.remove(old.mesh);
      items.set(o.key,o);
      if(held)items.set(held.key,hmSnap(held,o.x,o.z,room.tiles,room.depthTiles||room.tiles));
    }
    held=checked=null;sync(room);
  }
  return {begin,adjust,finish,sync,snapshot,valid:o=>checked===o&&valid,
    get packed(){return packed.map(o=>({...o}));},
    restore(data,tiles=4,groups=[],depth=tiles){history.length=0;packed=groups.map(o=>({...o}));reset(data,null,tiles,depth);},
    stow(room,key,space){
      if(!items.has(key)||key==='bed')return false;
      const before=snapshot(),keep=before.filter(o=>o.key!==key&&o.on!==key);
      if(before.length-keep.length>space)return false;
      remember(before);
      packed=packed.concat(before.filter(o=>o.on===key));
      reset(keep,room);return true;
    },
    clear(){history.length=0;},get canUndo(){return history.length>0;},
    undo(room){
      if(!history.length)return;
      const change=history.pop();packed=change.packed;reset(change.before,room);
      // Pip may have walked onto the old footprint since the move.
      if(!hmRoute(room.obstacles,position,room)||room.obstacles.some(o=>hmOverlap(o,{x:position.x,z:position.z,a:.24,b:.24}))){
        position.x=0;position.z=room.d-.4;
      }
    }};
}
