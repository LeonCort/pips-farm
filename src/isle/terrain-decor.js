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
  bookcase:{name:'Bokhylla',cost:{wood:5},object:'bokhyllan'},
  mug:{name:'Mugg',cost:{stone:1},object:'muggen'},
  reading:{name:'Bordslampa',cost:{wood:1,stone:2},object:'lampan'},
  pendant:{name:'Taklampa',cost:{wood:2,stone:1},object:'taklampan'},
  tide:{name:'Havsklocka',cost:{wood:2,stone:2},object:'klockan'}
};
// Shop pictures, drawn in a 56 by 56 box. The first shop's pictures are in the
// backpack, with everything else Pip can carry.
const hmIcons={
  quilt:'<path fill="#a7653a" d="M7 27V16Q28 1 49 16V27Z"/><path d="M8 44V50M48 44V50" stroke-width="6"/><rect x="11" y="18" width="15" height="10" rx="4" fill="#fff9e8"/><rect x="30" y="18" width="15" height="10" rx="4" fill="#fff9e8"/><path fill="#f6c25a" d="M5 27H51V45H5Z"/><path fill="#e4694f" d="M5 27H20V36H5ZM36 27H51V36H36ZM20 36H36V45H20Z"/><path fill="#4f9f92" d="M20 27H36V36H20Z"/>',
  sofa:'<path d="M13 46V51M43 46V51" stroke-width="5"/><path fill="#55b0a4" d="M8 34Q5 9 18 8Q28 9 28 18Q28 9 38 8Q51 9 48 34Z"/><path d="M18 30V14M12 29L11 18M24 29L25 18M38 30V14M32 29L31 18M44 29L45 18" stroke-width="2"/><rect x="10" y="29" width="36" height="13" rx="5" fill="#2f918b"/><path d="M28 30V41"/><rect x="3" y="24" width="10" height="22" rx="5" fill="#2f918b"/><rect x="43" y="24" width="10" height="22" rx="5" fill="#2f918b"/>',
  monstera:'<path d="M28 38Q27 26 17 18M28 38Q30 26 40 14M28 38Q34 30 45 30" stroke="#3f7a43" stroke-width="3"/><path fill="#5aa552" d="M4 22Q3 8 17 7L15 12L22 9L20 15L27 15Q25 28 11 28L12 22L7 25Z"/><path fill="#3f8b4d" d="M30 17Q28 4 42 2L41 8L48 5L46 11L53 13Q49 24 37 23L38 17L33 20Z"/><path fill="#5aa552" d="M38 34Q39 25 48 25L53 30Q50 38 42 38Z"/><path fill="#fff0d0" d="M16 37H40L36 53H20Z"/><path d="M18 45H38" stroke="#e4694f" stroke-width="4"/>',
  smallMat:'<g fill="none" stroke-linecap="round" transform="matrix(1 0 0 .86 0 4)"><g stroke-width="10.5"><circle cx="28" cy="28" r="19.5" stroke="#e4694f" stroke-dasharray="0 20.42"/><circle cx="28" cy="28" r="19.5" stroke="#f6c25a" stroke-dasharray="0 20.42" stroke-dashoffset="10.21"/></g><circle cx="28" cy="28" r="17" fill="#2f918b"/><circle cx="28" cy="28" r="14.2" stroke="#8fd0bf" stroke-width="2.4" stroke-dasharray="0 7.44"/><circle cx="28" cy="28" r="11.4" fill="#fff0cf"/><circle cx="28" cy="28" r="5.7" stroke="#e4694f" stroke-width="6" stroke-dasharray="0 5.97"/><circle cx="28" cy="28" r="2.9" fill="#ffc84f"/></g>',
  piano:'<path d="M12 44V52M42 40V52" stroke-width="5"/><path fill="#1f706c" d="M8 27L18 5Q34 3 41 10Q50 16 52 27Z"/><path fill="#ffc84f" stroke-width="2" d="M22 25A9 9 0 0 1 40 25Z"/><path fill="#2f8f86" d="M5 27H52V39Q44 44 34 41H5Z"/><path fill="#fff3d8" d="M5 31H28V39H5Z"/><path d="M11 31V36M17 31V36M23 31V36" stroke-width="3"/>',
  metronome:'<path fill="#2f8f86" d="M20 6H36L47 50H9Z"/><path fill="#fff0cf" d="M23 13H33L39 40H17Z"/><path d="M28 39L41 9" stroke="#4b2f2a" stroke-width="4"/><circle cx="37" cy="18" r="6" fill="#e4694f"/><path d="M8 50H48" stroke-width="6"/>',
  tape:'<path d="M14 15V7H42V15" stroke="#2f8f86" stroke-width="5"/><rect x="4" y="15" width="48" height="34" rx="8" fill="#e4694f"/><rect x="9" y="20" width="38" height="20" rx="4" fill="#fff0cf"/><circle cx="19" cy="30" r="7" fill="#7a4a35"/><circle cx="37" cy="30" r="7" fill="#7a4a35"/><path d="M19 30v.1M37 30v.1" stroke="#ffc84f" stroke-width="6"/><path d="M17 45H39" stroke="#ffc84f" stroke-width="4"/>',
  tv:'<path d="M20 8Q28 0 36 8" fill="#f0b54f"/><rect x="3" y="8" width="50" height="38" rx="7" fill="#a7653a"/><rect x="8" y="13" width="40" height="25" rx="3" fill="#7fd2dc"/><path fill="#ffc84f" d="M20 33A8 8 0 0 1 36 33Z"/><path fill="#2f8f86" d="M8 32Q18 27 28 32T48 32V38H8Z" stroke-width="2"/><path d="M14 42H30M40 42h1" stroke="#ffe0a2" stroke-width="3"/>',
  velvet:'<path d="M14 26L11 48M42 26L45 48M28 27V43" stroke-width="6"/><ellipse cx="28" cy="24" rx="22" ry="12" fill="#fdaf56"/><ellipse cx="28" cy="19" rx="22" ry="12" fill="#db495e"/><path d="M17 18H39" stroke-dasharray="2 7" stroke="#ffe0a2"/>',
  tide:'<circle cx="28" cy="28" r="24" fill="#177974"/><circle cx="28" cy="28" r="19" fill="#fff3c6" stroke="#edb642" stroke-width="4"/><path d="M28 15V28L38 33" stroke-width="4"/>',
  reading:'<ellipse cx="28" cy="46" rx="12" ry="4" fill="#f3b84f"/><circle cx="28" cy="37" r="10" fill="#299c9b"/><path fill="#ffc34c" d="M17 7H39L48 29H8Z"/><path d="M22 11L19 24" stroke="#fff4c4" stroke-width="4"/>',
  pendant:'<path d="M20 5H36M28 5V24" stroke-width="5"/><circle cx="28" cy="39" r="10" fill="#ffdf78"/><path fill="#249d8a" d="M6 36L21 19H35L50 36Z"/><path d="M8 36H48" stroke="#ee9c3e" stroke-width="4"/>',
  mat:'<path fill="#d6924a" d="M4 38L17 11H39L52 38Z"/><path fill="#fff1bc" d="M17 28L28 17L39 28L28 35Z"/><path d="M9 39v5m8-5v5m8-5v5m8-5v5m8-5v5m7-5v5"/>',
  bookcase:'<path d="M10 48V53M46 48V53" stroke-width="5"/><path fill="#a7653a" d="M4 49V15Q28 -3 52 15V49Z"/><path fill="#2f8f86" d="M9 18H47V30H9ZM9 34H47V45H9Z" stroke-width="2"/><g stroke-width="2"><path fill="#e4694f" d="M11 19H16V30H11Z"/><path fill="#f6c25a" d="M16 21H21V30H16Z"/><path fill="#fff0cf" d="M21 19H25V30H21Z"/><path fill="#f6c25a" d="M31 35H36V45H31Z"/><path fill="#e4694f" d="M36 37H40V45H36Z"/><path fill="#fff0cf" d="M40 35H45V45H40Z"/><path fill="#ffe3a3" d="M30 30Q27 20 37 20T44 30ZM12 45Q9 36 19 36T26 45Z"/></g><path d="M37 21V29M33 23L35 29M41 23L39 29M19 37V44M15 39L17 44M23 39L21 44" stroke="#e8925a" stroke-width="2"/>',
  table:'<path d="M12 21L11 46M44 21L45 46" stroke-width="6"/><path fill="#31958b" d="M9 18H47V33H9Z"/><ellipse cx="28" cy="17" rx="23" ry="9" fill="#edb870"/><circle cx="28" cy="29" r="2" fill="#ffdb74"/>',
  mug:'<path d="M38 20Q56 16 48 32L39 36" stroke-width="5"/><path fill="#208781" d="M7 16Q8 51 24 46Q40 51 41 16Z"/><ellipse cx="24" cy="16" rx="17" ry="6" fill="#fff2cb"/><path d="M21 31h6" stroke="#ffd779" stroke-width="6"/>'
};
// The first of a kind can come another way: with the tent, from the first shop
// or in the kit of a new house. It keeps the name it was given there. A price
// here is the one in the first shop, where why is the reason to buy it.
const hmFirst={
  bed:{name:'Fältsäng',object:'sängen'},
  plant:{name:'Blomkruka',object:'blomkrukan',price:8,why:'Fin vid sängen.'},
  stool:{name:'Pall',object:'pallen',price:12,why:'Skön att sitta på.'},
  light:{name:'Golvlampa',object:'lampan',price:20,why:'Lampa och ny hylla.',sold:'Lampmonter med golvlampa'},
  mat:{name:'Vävd matta',object:'mattan'},
  table:{name:'Litet bord',object:'bordet'},
  mug:{name:'Mugg',object:'muggen'},
  mug2:{name:'Mugg 2',object:'muggen'}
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
  if(!hmKinds[o.kind].lamp)return;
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
  if(edit&&hmKinds[edit.kind].hands)clock(edit.mesh);
  if(edit)hmLampState(edit);
  let changed=!!room.poolsDirty;
  let brightest=null;
  for(const o of items.values()){
    const k=hmKinds[o.kind];
    if(k.hands)clock(o.mesh);
    if(o.wall)o.mesh.visible=o.key!==edit?.key&&(!edit?.wall||o.turn===edit.turn);
    if(o.ceiling)o.mesh.visible=!edit||!!edit.ceiling&&o.key!==edit.key;
    if(k.lamp){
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
        if(o.off||!hmKinds[o.kind].lamp||o.ceiling===!!layer)continue;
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
