// First Morning phase 3. Repeatable furnishings live separately from one-off
// workshop unlocks. Only a successful order consumes an ID or ingredients.
const hmCatalog={
  bed:{name:'Gästsäng',cost:{wood:4},min:3,object:'sängen'},
  quilt:{name:'Dubbelsäng',cost:{wood:6,stone:2},min:2,object:'sängen'},
  velvet:{name:'Sammetspall',price:12,object:'pallen'},
  sofa:{name:'Soffa',price:28,object:'soffan'},
  mat:{name:'Vävd matta',price:6,object:'mattan'},
  smallMat:{name:'Liten matta',price:8,object:'mattan'},
  plant:{name:'Blomkruka',price:8,object:'blomkrukan'},
  monstera:{name:'Monstera',price:10,object:'monsteran'},
  piano:{name:'Flygel',price:96,min:2,object:'flygeln'},
  metronome:{name:'Metronom',price:14,object:'metronomen'},
  tape:{name:'Bandspelare',price:22,object:'bandspelaren'},
  tv:{name:'Teve',price:44,min:2,object:'teven'},
  table:{name:'Litet bord',cost:{wood:3},object:'bordet'},
  mug:{name:'Mugg',cost:{stone:1},object:'muggen'},
  reading:{name:'Bordslampa',cost:{wood:1,stone:2},object:'lampan'},
  pendant:{name:'Taklampa',cost:{wood:2,stone:1},object:'taklampan'},
  tide:{name:'Havsklocka',cost:{wood:2,stone:2},object:'klockan'}
};
function hmStock(house,goods){
  return [...goods,...hmKit,...(house.decor||[])].filter(k=>k!=='goldRod');
}
function hmAcquire(house,goods,items,wallet,bag,reserve,kind,commit=false){
  const k=hmCatalog[kind];
  if(!house.level||!Object.hasOwn(hmCatalog,kind)||house.level<k.min)return 'locked';
  if(hmStock(house,goods).length-items.size>=hmCapacity(house))return 'full';
  if(k.price&&wallet.coins<k.price)return 'coins';
  for(const [id,n] of Object.entries(k.cost||{})){
    if((bag[id]||0)<n)return 'short';
    if(bag[id]-reserve(id)<n)return 'reserved';
  }
  if(commit){
    if(k.price)wallet.coins-=k.price;
    for(const [id,n] of Object.entries(k.cost||{}))bag[id]-=n;
    const copies=house.decor??=[];
    copies.push(kind+'#'+(copies.length+1));
  }
  return '';
}
function hmDecorValid(h){
  if(h.accent!==undefined&&(!Number.isInteger(h.accent)||!hmWalls[h.accent]))return false;
  return h.decor===undefined||!!h.level&&Array.isArray(h.decor)&&h.decor.every((id,i)=>
    typeof id==='string'&&Object.hasOwn(hmCatalog,hmKind(id))&&id===hmKind(id)+'#'+(i+1));
}
// Wall coordinates use x along the wall and z down from its centre.
// Rotating a wall decoration moves it to the next face, upright.
function hmWallFrame(o,room){
  const axis=o.turn%2?room.w:room.d;
  return {angle:o.turn*Math.PI/2,distance:axis-.18};
}
function hmWallFits(o,room){
  const panes=room.windows||hmWindows(room.w);
  if(o.turn===0&&panes.some(p=>Math.abs(o.x-p.x)<o.a+p.a&&Math.abs(1.375-o.z-p.y)<o.b+p.b))return false;
  if(o.turn===2||room.doors?.some(d=>!d.stairs&&d.turn===o.turn&&Math.abs(o.x)<1.1+o.a-.001))return false;
  return !room.doors?.some(d=>d.stairs>0&&hmClash(o,{...d.solid,high:3},room));
}
// A wide screen on a side wall turns on its near edge to face the room. The
// numbers are in the wall's own frame: along it, and out from it.
function hmSwung(o){
  const side=!hmKinds[hmKind(o.key)].swing?0:o.turn===1?-1:o.turn===3?1:0,edge=side*.94,a=side*.5;
  return {a,x:edge-edge*Math.cos(a),z:edge*Math.sin(a)+(side?.06:0),edge};
}
// The floor under a wall piece, turned screen and all.
function hmUnder(o,room){
  const w=hmSwung(o),half=hmKinds[hmKind(o.key)].swing?.94:o.a,{angle,distance}=hmWallFrame(o,room),xs=[],zs=[];
  for(const u of [-half,half])for(const v of [-.08,.17]){
    const x=o.x+w.x+u*Math.cos(w.a)+v*Math.sin(w.a),z=w.z-u*Math.sin(w.a)+v*Math.cos(w.a)-distance;
    xs.push(x*Math.cos(angle)+z*Math.sin(angle));zs.push(z*Math.cos(angle)-x*Math.sin(angle));
  }
  const l=Math.min(...xs),r=Math.max(...xs),b=Math.min(...zs),f=Math.max(...zs);
  return {x:(l+r)/2,z:(b+f)/2,a:(r-l)/2,b:(f-b)/2};
}
// The screen hangs above Pip and most furniture. A piece that reaches up to it,
// hangs from the ceiling or sits round the corner cannot share the spot.
function hmClash(o,v,room){
  const kind=p=>hmKinds[hmKind(p.key||'')]||{};
  if(!kind(o).swing)[o,v]=[v,o];
  if(!kind(o).swing||!(v.ceiling||(v.high||kind(v).high)>1.6||v.wall&&v.turn!==o.turn))return false;
  return hmOverlap(hmUnder(o,room),v.wall?hmUnder(v,room):v);
}
function hmSolid(o){return !o.rug&&!o.on&&!o.wall&&!o.ceiling;}
function hmLampState(o){
  if(o.kind!=='reading'&&o.kind!=='pendant')return;
  const on=!o.off;
  if(o.mesh.userData.lit===on)return;
  o.mesh.userData.lit=on;
  o.mesh.getObjectByName('halo').visible=on;
  o.mesh.getObjectByName('lit').visible=on;
  o.mesh.getObjectByName('unlit').visible=!on;
  return true;
}
// Stamp light onto the floor in one draw even on Low. A table lamp casts a
// smaller pool than a pendant, and stacked lamps share the same floor patch.
function hmPools(room){
  const pool=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),
    new T.MeshBasicMaterial({map:campTextiles().spot,color:0xffa342,opacity:.25,transparent:true,depthWrite:false,blending:T.AdditiveBlending}),
    room.tiles*room.tiles*2);
  pool.count=0;pool.frustumCulled=false;room.scene.add(pool);
  return {pool,stamp:new T.Matrix4(),cells:new Set()};
}
function hmTickDecor(room,items,edit,dim){
  const f=dayFrac();
  function clock(mesh){
    const a=(f+.25)*Math.PI*4;
    mesh.getObjectByName('hour').rotation.z=-a;
    mesh.getObjectByName('minute').rotation.z=-a*12;
  }
  if(edit?.kind==='tide')clock(edit.mesh);
  if(edit)hmLampState(edit);
  let changed=!!room.poolsDirty;
  let brightest=null;
  for(const o of items.values()){
    const k=o.kind;
    if(k==='tide')clock(o.mesh);
    if(o.wall)o.mesh.visible=o.key!==edit?.key&&(!edit?.wall||o.turn===edit.turn);
    if(o.ceiling)o.mesh.visible=!edit||!!edit.ceiling&&o.key!==edit.key;
    if(k==='reading'||k==='pendant'){
      if(hmLampState(o))changed=true;
      if(!o.off&&o.mesh.visible&&(!brightest||!o.ceiling))brightest=o;
    }
  }
  if(changed&&!edit){
    room.poolsDirty=false;
    if(room.pools||brightest){
      const {pool,stamp,cells}=room.pools??=hmPools(room);
      pool.count=0;cells.clear();
      // The pendant has the wider beam, regardless of purchase order.
      for(let layer=0;layer<2;layer++)for(const o of items.values()){
        if(o.off||o.kind!==(layer?'reading':'pendant'))continue;
        const id=o.gx*64+o.gz;
        if(cells.has(id))continue;
        cells.add(id);
        const size=Math.min(o.ceiling?3.7:2.9,2*(room.w-Math.abs(o.x)),2*(room.d-Math.abs(o.z)));
        pool.setMatrixAt(pool.count++,stamp.makeScale(size,1,size).setPosition(o.x,.046,o.z));
      }
      pool.instanceMatrix.needsUpdate=true;
    }
  }
  if(room.pools){
    const {pool}=room.pools;
    pool.visible=!edit&&!!pool.count;
    pool.material.opacity=dim?.34:.105;

  }
  // One pooled light for the whole room, independent of how many lamps are owned.
  if(!gfxLow&&brightest&&!room.decorLight){
    room.decorLight=new T.PointLight(0xffcb76,.72,4.2);room.scene.add(room.decorLight);
  }
  if(room.decorLight){
    room.decorLight.visible=!gfxLow&&!!brightest;
    room.decorLight.intensity=dim?1.18:.57;
    if(brightest){
      const o=brightest;room.decorLight.position.set(o.x,o.mesh.position.y+(o.ceiling?-.16:.43),o.z+.13);
    }
  }
}
