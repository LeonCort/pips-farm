// First Morning home editor. Integer half-tiles are measured from the centre
// so expanding the room never shifts the child's corner.
const hmStep=.55;
const hmKit=['mat','table','mug','mug2'];
const hmKinds={
  bed:{w:2,d:4},plant:{small:true},light:{},stool:{},
  table:{top:.58},mat:{rug:true,w:4,d:4},mug:{small:true}
};
function hmKind(id){return id==='mug2'?'mug':id;}
function hmSnap(o,x,z,w=4,d=4){
  const k=hmKinds[hmKind(o.key)],odd=o.turn%2;
  const a=(odd?k.d:k.w)||2,b=(odd?k.w:k.d)||2;
  o.gx=Math.max(-w,Math.min(w-a,Math.round(x/hmStep-a/2)));
  o.gz=Math.max(-d,Math.min(d-b,Math.round(z/hmStep-b/2)));
  o.a=a*hmStep/2;o.b=b*hmStep/2;
  o.x=(o.gx+a/2)*hmStep;o.z=(o.gz+b/2)*hmStep;
  o.rug=!!k.rug;
  return o;
}
function hmOverlap(u,v){return Math.abs(u.x-v.x)<u.a+v.a-.0001&&Math.abs(u.z-v.z)<u.b+v.b-.0001;}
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
function hmRoute(list,pipPos,room,w=4,d=4){
  const bed=list.find(o=>o.key==='bed'),size=w*2,seen=new Uint8Array(size*d*2);
  // Sample the outer columns just inside the walk limit. Dropping those
  // columns strands children who have stepped aside to decorate. Furniture
  // still needs full body clearance at these adjusted points.
  const side=hmSide(room)-.001;
  const queue=[(2*d-1)*size+w];let access=!bed,returning=pipPos.z>d*hmStep;
  for(let i=0;i<queue.length;i++){
    const n=queue[i];if(seen[n])continue;seen[n]=1;
    const c=n%size,r=Math.floor(n/size),x=Math.max(-side,Math.min(side,(c-w+.5)*hmStep)),z=(r-d+.5)*hmStep;
    if(!hmInside(room,x,z)||list.some(o=>Math.abs(x-o.x)<o.a+.23&&Math.abs(z-o.z)<o.b+.23))continue;
    if(!returning&&hmConnect(list,room,x,z,pipPos))returning=true;
    if(bed&&Math.abs(x-bed.x)<bed.a+.32&&Math.abs(z-bed.z)<bed.b+.32&&
      (bed.turn%2?Math.abs(x-bed.x)<bed.a:Math.abs(z-bed.z)<bed.b))access=true;
    if(access&&returning)return true;
    if(c)queue.push(n-1);if(c<size-1)queue.push(n+1);
    if(r)queue.push(n-size);if(r<2*d-1)queue.push(n+size);
  }
  return false;
}
function hmBuild(craft,key){
  const parts=hmModels[hmKind(key)];
  if(!parts)return campFurnishing(craft,key);
  return craft(add=>{
    for(const [color,coat,vertices,indices] of parts){
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
      g.setIndex(indices);g.scale(.001,.001,.001);add(g,color,coat);
    }
  });
}
// These are temporary editing marks. Paint once per page, never per drag.
function hmMarks(){
  if(hmMarks.maps)return hmMarks.maps;
  function paint(size,draw){
    const c=document.createElement('canvas');c.width=c.height=size;
    const g=c.getContext('2d');g.fillStyle=g.strokeStyle='#fff';draw(g);
    return new T.CanvasTexture(c);
  }
  const grid=paint(1024,g=>{
    for(let i=0;i<=8;i++)for(let j=0;j<=8;j++){
      const x=i*128,y=j*128;
      g.globalAlpha=i%2||j%2?.65:1;
      g.fillRect(x-13,y-2,26,4);g.fillRect(x-2,y-13,4,26);
      g.globalAlpha=.48;
      for(let n=24;n<120;n+=20){g.fillRect(x+n,y-1.5,8,3);g.fillRect(x-1.5,y+n,3,8);}
    }
    // A stitched runner with two footprints marks the reserved entrance.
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
  return hmMarks.maps={grid,pad,top};
}
function hmEditor(craft,items,position){
  const templates=new Map(),history=[];
  let plate,grid,checked,valid,held,portable;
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
    room.scene.add(grid,plate);
  }
  function pose(o){
    o.mesh.rotation.y=o.turn*Math.PI/2;
    o.mesh.position.set(o.x,o.on?hmKinds[hmKind(o.on)].top:0,o.z);
  }
  function sync(room){
    for(let i=room.obstacles.length-1;i>=0;i--)if(room.obstacles[i].home)room.obstacles.splice(i,1);
    const lantern=room.obstacles.find(o=>o.portable);
    if(lantern)portable=lantern;
    if(items.has('light')&&lantern)room.obstacles.splice(room.obstacles.indexOf(lantern),1);
    if(!items.has('light')&&!lantern&&portable)room.obstacles.push(portable);
    for(const o of items.values()){
      room.scene.add(o.mesh);pose(o);
      if(!o.rug&&!o.on)room.obstacles.push(o);
    }
    room.scene.children.forEach(o=>{if(o.userData.hmRound)o.visible=!items.has('mat');});
  }
  function snapshot(){
    return [...items.values()].map(({key,gx,gz,x,z,turn,on})=>({key,gx,gz,x,z,turn,...(on?{on}:{})}));
  }
  function reset(data,room){
    for(const o of items.values())o.mesh.parent?.remove(o.mesh);
    items.clear();
    for(const o of data){
      const entry=hmSnap({key:o.key,turn:o.turn,home:true,on:o.on,mesh:model(o.key)},o.x,o.z);
      items.set(o.key,entry);
    }
    if(room)sync(room);
  }
  function adjust(o,room,x,z,spin=0){
    o.turn=(o.turn+spin+4)%4;hmSnap(o,x,z);delete o.on;
    const others=[...items.values()].filter(v=>v.key!==o.key&&v.on!==o.key);
    const parent=hmKinds[hmKind(o.key)].small&&others.find(v=>hmKinds[hmKind(v.key)].top&&Math.abs(v.x-o.x)<.4&&Math.abs(v.z-o.z)<.4);
    if(parent){o.on=parent.key;hmSnap(o,parent.x,parent.z);}
    const floor=others.filter(v=>!v.rug&&!v.on);
    const lamp=room.obstacles.find(v=>v.portable);
    if(lamp&&o.key!=='light'&&!items.has('light'))floor.push(lamp);
    if(o.on)valid=!others.some(v=>v.on===o.on);
    else if(o.rug)valid=!others.some(v=>v.rug&&hmOverlap(o,v));
    else valid=!(o.z+o.b>1.1+.001&&Math.abs(o.x)<.55+o.a-.001)&&
      !floor.some(v=>hmOverlap(o,v))&&!hmOverlap(o,{x:position.x,z:position.z,a:.24,b:.24})&&hmRoute([...floor,o],position,room);
    checked=o;pose(o);
    if(held)held.mesh.position.set(o.x,hmKinds[hmKind(o.key)].top,o.z);
    plate.material.map=o.on?hmMarks().top:hmMarks().pad;
    plate.scale.set(o.on?.84:o.a*2,1,o.on?.84:o.b*2);
    plate.position.set(o.x,o.mesh.position.y+(o.on?.008:.052),o.z);
    plate.material.color.set(valid?0x72eac1:0xff6146);
    return valid;
  }
  function begin(key,room){
    const old=items.get(key),o={key,home:true,mesh:model(key),turn:old?.turn||0};
    held=[...items.values()].find(v=>v.on===key);
    if(old)old.mesh.visible=false;
    room.scene.add(o.mesh);mark(room);
    const start=old||({bed:{x:-1.1,z:-1.1},table:{x:1.1,z:-1.1},mat:{x:.55,z:-.55},mug2:{x:1.1,z:.55}}[key])||
      (hmKinds[hmKind(key)].small&&items.get('table'))||{x:1.1,z:0};
    if(!adjust(o,room,start.x,start.z)&&!old){
      const candidates=[];
      for(let x=-3;x<=3;x++)for(let z=-3;z<=3;z++)candidates.push({x:x*hmStep,z:z*hmStep});
      const dist=p=>Math.hypot(p.x-start.x,p.z-start.z);
      for(const p of candidates.sort((a,b)=>dist(a)-dist(b)))if(adjust(o,room,p.x,p.z))break;
    }
    return o;
  }
  function finish(o,room,cancel){
    room.scene.remove(grid,plate);
    const old=items.get(o.key);
    if(cancel){room.scene.remove(o.mesh);if(old)old.mesh.visible=true;}
    else{
      history.push(snapshot());if(history.length>10)history.shift();
      if(old)room.scene.remove(old.mesh);
      items.set(o.key,o);
      if(held)hmSnap(held,o.x,o.z);
    }
    held=checked=null;sync(room);
  }
  return {begin,adjust,finish,sync,snapshot,valid:o=>checked===o&&valid,
    restore(data){history.length=0;reset(data);},
    clear(){history.length=0;},get canUndo(){return history.length>0;},
    undo(room){
      if(!history.length)return;
      reset(history.pop(),room);
      // Pip may have walked onto the old footprint since the move.
      if(!hmRoute(room.obstacles,position,room)||room.obstacles.some(o=>hmOverlap(o,{x:position.x,z:position.z,a:.24,b:.24}))){
        position.x=0;position.z=room.d-.4;
      }
    }};
}
