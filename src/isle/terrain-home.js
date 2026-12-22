// First Morning home editor. Integer half-tiles are measured from the centre
// so expanding the room never shifts the child's corner.
const hmStep=.55,hmAxis=new T.Vector3(0,1,0);
const hmKit=['mat','table','mug','mug2'];
// top holds small pieces, one per place in slots (offsets in metres before the
// piece is turned, one centred place when left out). use names what a tap does.
// seats are where Pip sits, tall is how high a tap or the button should reach.
// face turns the seat by quarters, for a stool that looks along the piece.
// closed means the only way in is from the front. row fixes the height of a wall piece, swing turns it out from a side wall, and
// high is how far up a floor piece reaches, with what may stand on it, when that
// is above Pip's head. low is how far down a ceiling piece hangs, if it is low.
// lamp is the light of a lamp: which part of the model glows, in which colour,
// and the height, size and distance forward of its halo. fire adds flames to it: where, and how big.
// shine is what a piece gives the room: strength by day and with the lights
// dimmed, reach, height above the piece, how far out in front, colour and the
// size of the pool on the floor. A lamp without it shines like hmShine. hands are the hands of a clock: name,
// length, width and depth. slim narrows the model to fit its footprint.
// foot is the contact shadow of a small piece, feet those of four legs (offset
// along and across, then size). instead names what the first such piece takes
// the place of: the portable lantern, or the round rug painted on the floor.
// Moving parts and tunes of a single piece are in hmActs, terrain-home-sound.js.
const hmKinds={
  bed:{w:2,d:4,bed:true,use:'rest',tall:.7,slim:.89,feet:[.5,.76,.49,.32]},
  quilt:{w:4,d:4,bed:true,berth:.5,use:'rest',tall:.72},
  stool:{use:'sit',seats:[[0,.186]],tall:.6},
  velvet:{use:'sit',seats:[[0,.186]],tall:.66},
  sofa:{w:4,d:2,use:'sit',seats:[[-.47,.24],[.47,.24]],tall:.95},
  bookcase:{w:4,d:2},
  mat:{rug:true,w:4,d:4,instead:'rug'},
  smallMat:{rug:true,w:3,d:3},
  plant:{small:true,foot:.87},
  monstera:{},
  piano:{w:4,d:4,use:'piano',seats:[[-.8,0]],face:1,tall:1.25,high:1.95},
  metronome:{small:true,use:'beat'},
  tape:{small:true,use:'tape'},
  tv:{wall:true,w:4,d:2,use:'tv',row:-2.5,swing:true},
  table:{top:.58,feet:[.315,.315,.38,.38]},
  cafe:{w:4,d:4,top:.66,slots:[[-.43,-.36],[.43,-.36],[-.43,.36],[.43,.36]]},
  island:{w:4,d:4,top:.86,high:1.72,slots:[[-.5,-.45],[.5,-.45],[-.5,.45],[.5,.45]]},
  shower:{w:3,d:3,use:'wash',seats:[[0,.04]],closed:true,tall:1.2,high:2},
  mug:{small:true},
  light:{instead:'lantern',shine:{day:1.43,dim:1.43,reach:5.25,y:1.43,tone:0xffce81,pool:2.9}},
  ember:{w:3,d:3,use:'lamp',tall:.8,lamp:{part:'ore',glow:0xff5a1c,halo:[.72,1.75,0],fire:[0,.47,0,.82]},shine:{day:.95,dim:1.4,reach:5,y:.95,tone:0xffa552,pool:3.9}},
  hearth:{w:4,d:2,use:'lamp',tall:1.3,high:2.05,top:1.18,slots:[[-.7,-.08],[.7,-.08]],lamp:{part:'ore',glow:0xff5a1c,halo:[.5,1.6],fire:[0,.24,.12,.86]},shine:{day:1.1,dim:1.5,reach:5.5,y:.7,out:.95,tone:0xffa552,pool:4.3}},
  reading:{small:true,use:'lamp',lamp:{part:'cloth',glow:0xffa238,halo:[.47,1.18]}},
  pendant:{ceiling:true,low:1.95,use:'lamp',lamp:{part:'glass',glow:0xffdc83,halo:[-.12,1.39]}},
  chandelier:{ceiling:true,w:4,d:4,use:'lamp',lamp:{part:'glass',glow:0xffdc83,halo:[.36,2.5]},shine:{day:1,dim:1.45,reach:7.5,y:-.3,tone:0xffd48a,pool:5.2}},
  tide:{wall:true,hands:[['hour',.18,.047,.142],['minute',.26,.029,.153]]}
};
// Where the pieces of a first home are offered, before the child moves them.
const hmStart={bed:{x:-1.1,z:-1.1},table:{x:1.1,z:-1.1},mat:{x:.55,z:-.55},mug2:{x:1.1,z:.55}};
function hmKind(id){return id==='mug2'?'mug':id.split('#',1)[0];}
const hmIsBed=o=>!!o.key&&!!hmKinds[hmKind(o.key)]?.bed;
// Only the first piece counts, never a numbered copy.
function hmInstead(list,what){for(const o of list)if(hmKinds[o.key]?.instead===what)return o;}
// Turn a local offset by whole quarters without rounding, so the editor, the
// overnight move and the save check always land on exactly the same numbers.
const hmQuarters=[[1,0],[0,1],[-1,0],[0,-1]];
function hmTurned(o,x,z){
  const [c,s]=hmQuarters[o.turn];
  return {x:o.x+x*c+z*s,z:o.z-x*s+z*c};
}
const hmCentre=[[0,0]];
function hmSlots(key){const k=hmKinds[hmKind(key)];return k?.top?k.slots||hmCentre:[];}
function hmSlotPos(parent,slot=0){
  const [x,z]=hmSlots(parent.key)[slot];
  return hmTurned(parent,x,z);
}
// Put a small piece in its place on top. The grid cell is only kept for display.
function hmRest(o,parent,tiles,depth){
  const p=hmSlotPos(parent,o.slot);
  hmSnap(o,p.x,p.z,tiles,depth);o.x=p.x;o.z=p.z;
  return o;
}
function hmSnap(o,x,z,w=4,d=4){
  o.kind=hmKind(o.key);
  // A turned wall piece hangs on the next wall. It is never tipped on its side.
  const k=hmKinds[o.kind],odd=!k.wall&&o.turn%2;
  if(k.wall)d=2.5;
  const a=(odd?k.d:k.w)||2,b=(odd?k.w:k.d)||2;
  o.gx=Math.max(-w,Math.min(w-a,Math.round(x/hmStep-a/2)));
  o.gz=k.row??Math.max(-d,Math.min(d-b,Math.round(z/hmStep-b/2+d)-d));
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
// Where Pip stands on the way in: by the only door, or at the open front.
const hmWayOut=room=>room.doors?.find(d=>!d.id);
function hmEntry(room){
  const out=hmWayOut(room);
  return out?{x:out.x*.9,z:out.z}:{x:0,z:room.d-.65};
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
  const beds=list.filter(hmIsBed),size=w*2,seen=new Uint8Array(size*d*2);
  // Sample the outer columns just inside the walk limit. Dropping those
  // columns strands children who have stepped aside to decorate. Furniture
  // still needs full body clearance at these adjusted points.
  const side=hmSide(room)-.001;
  const doors=(room.doors||[]).map(d=>d.landing||d);let reached=0;
  // Steps are solid. Reach their landing without brushing the way upstairs.
  list=list.concat((room.doors||[]).flatMap(d=>d.block||[]));
  const out=hmWayOut(room),start=out?Math.floor(out.z/hmStep+d)*size+Math.floor(out.x/hmStep+w):(2*d-1)*size+w;
  const queue=[start];let returning=pipPos.z>d*hmStep;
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
// Can Pip's body go straight from p to q?
function hmClear(list,p,q){
  const dx=q.x-p.x,dz=q.z-p.z;
  return !list.some(o=>{
    let from=0,to=1;
    for(const [at,step,mid,half] of [[p.x,dx,o.x,o.a+.2299],[p.z,dz,o.z,o.b+.2299]]){
      if(Math.abs(step)<1e-9){if(Math.abs(at-mid)>=half)return false;continue;}
      const u=(mid-half-at)/step,v=(mid+half-at)/step;
      from=Math.max(from,Math.min(u,v));to=Math.min(to,Math.max(u,v));
    }
    return from<to;
  });
}
// Which free spot beside a piece is best to use it from? Zero is best. Pip
// sits down from the front and climbs into bed from a long side.
function hmBeside(o,x,z,seat){
  if(Math.abs(x-o.x)>=o.a+.32||Math.abs(z-o.z)>=o.b+.32||Math.abs(x-o.x)>=o.a&&Math.abs(z-o.z)>=o.b)return;
  const p=hmTurned({x:0,z:0,turn:(4-o.turn)%4},x-o.x,z-o.z),k=hmKinds[hmKind(o.key)];
  const end=o.turn%2?o.a:o.b,side=Math.abs(p.z)<end;
  if(k.bed)return side?0:p.z>0?1.4:4;
  if(k.closed)return !side&&p.z>0?Math.abs(p.x):undefined;
  // Up on the piano stool from its own end, or from beside it. Never across.
  if(k.face)return side?p.x<0?Math.abs(p.z)*.5:undefined:p.x<-.2?.5+Math.abs(p.x-k.seats[seat][0]):undefined;
  return Math.abs(p.x-k.seats[seat][0])*1.5+(side?1.5:p.z>0?0:4);
}
// The short way round the furniture to a spot beside o, or null.
function hmPath(solid,room,from,o,seat=0){
  const w=room.tiles||4,d=room.depthTiles||w,size=w*2,side=hmSide(room)-.001;
  const list=solid.concat((room.doors||[]).flatMap(v=>v.block||[]));
  const cells=[],open=[];
  for(let r=0;r<2*d;r++)for(let c=0;c<size;c++){
    const x=Math.max(-side,Math.min(side,(c-w+.5)*hmStep)),z=(r-d+.5)*hmStep;
    const free=hmInside(room,x,z)&&!list.some(v=>Math.abs(x-v.x)<v.a+.23&&Math.abs(z-v.z)<v.b+.23);
    cells.push(free?{x,z,far:Infinity}:null);
  }
  cells.forEach((n,i)=>{
    const far=n&&Math.hypot(n.x-from.x,n.z-from.z);
    if(n&&far<1.4&&hmClear(list,from,n)){n.far=far;open.push(i);}
  });
  let best=null;
  while(open.length){
    let at=0;
    for(let i=1;i<open.length;i++)if(cells[open[i]].far<cells[open[at]].far)at=i;
    const i=open.splice(at,1)[0],n=cells[i];
    if(n.done)continue;
    n.done=true;
    const extra=hmBeside(o,n.x,n.z,seat);
    if(extra!==undefined&&(!best||n.far+extra<best.cost))best={n,cost:n.far+extra};
    for(const [j,ok] of [[i-1,i%size],[i+1,i%size<size-1],[i-size,true],[i+size,true]]){
      const m=ok&&cells[j];
      if(!m||m.done||!hmClear(list,n,m))continue;
      const far=n.far+Math.hypot(m.x-n.x,m.z-n.z);
      if(far<m.far){m.far=far;m.back=n;open.push(j);}
    }
  }
  if(!best)return null;
  const steps=[];
  for(let n=best.n;n;n=n.back)steps.unshift({x:n.x,z:n.z});
  // Cut the corners a grid leaves, as far as the furniture allows.
  const path=[];
  for(let p=from,i=0;i<steps.length;i++){
    let j=steps.length-1;
    while(j>i&&!hmClear(list,p,steps[j]))j--;
    path.push(p=steps[i=j]);
  }
  return path;
}
// Walking through a door changes room. Keep a walk to a chair out of there.
// The solid part is just narrow enough for a body in the first grid column
// beside the door, so hmPath finds the same ways as hmRoute. The opening that
// changes room is a little narrower still: walking past never leads through.
const hmDoorHalf=.59;
function hmAtDoor(d,x,z){
  const [along,out]=d.turn?[z,Math.sign(d.x)*x-Math.abs(d.x)-.31]:[x,d.z-.39-z];
  return !d.stairs&&out>0&&Math.abs(along)<hmDoorHalf+.22;
}
function hmThresholds(room){
  return (room.doors||[]).filter(d=>!d.stairs).map(d=>{
    const wall=d.turn?room.w:room.d,near=d.turn?Math.abs(d.x)+.31:-d.z+.39;
    const mid=(wall+1+near)/2,half=(wall+1-near)/2-.23;
    return d.turn?{x:Math.sign(d.x)*mid,z:0,a:half,b:hmDoorHalf}:{x:0,z:-mid,a:hmDoorHalf,b:half};
  });
}
// Where the picture of a piece is drawn. Every source works with every property.
function hmDraw(key,owner){
  const parts=hmModels[key],art=hmRestArt[key]||hmSoundArt[key];
  if(art)return art;
  if(!parts)return (add,oval,limb)=>hmTentArt[key]({add,oval,limb,b:campJoinery(add),...houseKit(add,oval)},owner);
  return add=>{
    for(const [color,coat,vertices,indices] of parts){
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
      g.setIndex(indices);g.scale(.001,.001,.001);add(g,color,coat);
    }
  };
}
const hmFurnishing=(craft,key,owner='pip')=>craft(hmDraw(key,owner));
function hmBuild(craft,key){
  const {lamp,hands}=hmKinds[key],draw=hmDraw(key,'pip');
  // The part that glows is a mesh of its own. The finish is the last argument.
  const build=shade=>craft((...pens)=>{
    draw(...pens.map((pen,i)=>!lamp?pen:(...a)=>{if((a[[2,7,5][i]]===lamp.part)===shade)pen(...a);}));
  });
  const mesh=build(false);
  for(const [name,l,w,z] of hands||[]){
    const hand=new T.Mesh(box(w,l,.012).translate(0,l/2,z),islandTint('satinEnamel',{color:0x173548}));
    hand.name=name;mesh.add(hand);
  }
  if(lamp){
    // Share both shade materials across copies. Switch visibility per instance.
    const shade=build(true),bright=shade.clone(),[y,size,z=.19]=lamp.halo;
    shade.name='unlit';bright.name='lit';
    const warm=islandTint(lamp.part,{vertexColors:true,emissive:lamp.glow});
    bright.traverse(o=>{if(o.isMesh)o.material=warm;});
    const glow=new T.Sprite(new T.SpriteMaterial({map:campTextiles().spot,color:0xffb450,opacity:.26,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
    glow.name='halo';glow.position.set(0,y,z);glow.scale.setScalar(size);
    mesh.add(shade,bright,glow);
    if(lamp.fire)mesh.add(hmFire(craft,...lamp.fire));
  }
  return hmActs[key]?.build?.(craft,mesh)||mesh;
}
// These are temporary editing marks. Paint once per page, never per drag.
function hmMarks(tiles=4,wall=false,ceiling=false,depth=tiles,side=0){
  const maps=hmMarks.maps??={};
  const id=tiles+"x"+depth+(wall?":wall":ceiling?":ceiling":"")+(side||"");if(maps[id])return maps[id];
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
    if(side){g.translate(tiles*128,depth*128);g.rotate(side===3?-Math.PI/2:Math.PI/2);g.translate(-tiles*128,-depth*128);}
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
  let plate,grid,checked,valid,held=[],portable,packed=[];
  function remember(before){
    history.push({before,packed});if(history.length>10)history.shift();
  }
  function model(key){
    const kind=hmKind(key);
    if(!templates.has(kind)){
      const mesh=hmBuild(craft,kind);
      if(hmKinds[kind].slim)mesh.scale.x=hmKinds[kind].slim;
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
    grid.material.map=hmMarks(room.tiles,false,false,room.depthTiles,hmWayOut(room)?.turn).grid;
    grid.scale.set((room.tiles||4)/4,1,(room.depthTiles||room.tiles||4)/4);
    room.scene.add(grid,plate);
  }
  function pose(o,room){
    o.mesh.rotation.y=o.turn*Math.PI/2;
    if(o.wall){
      const {angle,distance}=hmWallFrame(o,room);
      o.mesh.position.set(o.x,1.375-o.z,-distance).applyAxisAngle(hmAxis,angle);
      if(hmKinds[hmKind(o.key)].swing)hmSwing(o);
      return;
    }
    o.mesh.position.set(o.x,o.ceiling?2.16:o.on?hmKinds[hmKind(o.on)].top:0,o.z);
  }
  function sync(room){
    room.poolsDirty=true;
    for(let i=room.obstacles.length-1;i>=0;i--)if(room.obstacles[i].home)room.obstacles.splice(i,1);
    const lantern=room.obstacles.find(o=>o.portable),placed=hmInstead(items.values(),'lantern');
    if(room.tiles>4)portable=null;else if(lantern)portable=lantern;
    if(placed&&lantern)room.obstacles.splice(room.obstacles.indexOf(lantern),1);
    if(!placed&&!lantern&&portable)room.obstacles.push(portable);
    for(const o of items.values()){
      room.scene.add(o.mesh);pose(o,room);
      if(!o.rug&&!o.on&&!o.wall&&!o.ceiling)room.obstacles.push(o);
    }
    room.scene.children.forEach(o=>{if(o.userData.hmRound)o.visible=!hmInstead(items.values(),'rug');});
  }
  function snapshot(){
    return [...items.values()].map(({key,gx,gz,x,z,turn,on,off,slot})=>({key,gx,gz,x,z,turn,...(off?{off:true}:{}),...(on?{on}:{}),...(on&&slot?{slot}:{})}));
  }
  function reset(data,room,tiles=room?.tiles||4,depth=room?.depthTiles||tiles){
    for(const o of items.values())o.mesh.parent?.remove(o.mesh);
    items.clear();
    const fresh=o=>({key:o.key,turn:o.turn,home:true,off:o.off,on:o.on,slot:o.slot,mesh:model(o.key)});
    // Keep the saved order, but wait for every table before setting it.
    for(const o of data)items.set(o.key,o.on?fresh(o):hmSnap(fresh(o),o.x,o.z,hmKinds[hmKind(o.key)].wall&&o.turn%2?depth:tiles,depth));
    for(const o of items.values())if(o.on){
      const parent=items.get(o.on);
      // A piece whose table is gone goes back on the shelf.
      if(parent&&hmSlots(o.on)[o.slot||0])hmRest(o,parent,tiles,depth);else items.delete(o.key);
    }
    if(room)sync(room);
  }
  function adjust(o,room,x,z,spin=0){
    o.turn=(o.turn+spin+4)%4;
    // The front is cut away during play. Never offer an invisible mount.
    if(spin&&o.turn===2&&hmKinds[hmKind(o.key)].wall)o.turn=spin<0?1:3;
    const tiles=room.tiles||4,depth=room.depthTiles||tiles;
    const from={x:o.x,z:o.z};
    hmSnap(o,x,z,hmKinds[hmKind(o.key)].wall&&o.turn%2?depth:tiles,depth);delete o.on;delete o.slot;
    const others=[...items.values()].filter(v=>v.key!==o.key&&v.on!==o.key);
    const parent=hmKinds[hmKind(o.key)].small&&others.find(v=>hmSlots(v.key).length&&Math.abs(v.x-o.x)<v.a-.15&&Math.abs(v.z-o.z)<v.b-.15);
    if(parent){
      // Nearest free place first. On a tie keep going the way the child pushed.
      const taken=new Set(others.filter(v=>v.on===parent.key).map(v=>v.slot||0));
      const best=hmSlots(parent.key).map((_,slot)=>{
        const p=hmSlotPos(parent,slot);
        return {slot,rank:(taken.has(slot)?100:0)+Math.hypot(p.x-o.x,p.z-o.z)-(Math.hypot(p.x-from.x,p.z-from.z)>.1?.001:0)};
      }).reduce((a,b)=>b.rank<a.rank?b:a);
      o.on=parent.key;if(best.slot)o.slot=best.slot;
      hmRest(o,parent,tiles,depth);
    }
    const floor=others.filter(v=>!v.rug&&!v.on&&!v.wall&&!v.ceiling);
    const lamp=room.obstacles.find(v=>v.portable);
    if(lamp&&!hmInstead([o,...items.values()],'lantern'))floor.push(lamp);
    if(o.wall)valid=hmWallFits(o,room)&&!others.some(v=>v.wall&&v.turn===o.turn&&hmOverlap(o,v));
    else if(o.ceiling)valid=!others.some(v=>v.ceiling&&hmOverlap(o,v));
    else if(o.on)valid=!others.some(v=>v.on===o.on&&(v.slot||0)===(o.slot||0));
    else if(o.rug)valid=!others.some(v=>v.rug&&hmOverlap(o,v))&&!hmOverHole(o,room.doors);
    else valid=!(room.porch.half&&o.z+o.b>(depth-2)*hmStep+.001&&Math.abs(o.x)<.55+o.a-.001)&&
      !room.doors?.some(d=>hmOverlap(o,d))&&!floor.some(v=>hmOverlap(o,v))&&!hmOverlap(o,{x:position.x,z:position.z,a:.24,b:.24})&&hmRoute([...floor,o],position,room);
    valid&&=!others.some(v=>hmClash(o,v,room));
    checked=o;pose(o,room);
    for(const child of held){
      const p=hmSlotPos(o,child.slot);child.mesh.position.set(p.x,hmKinds[hmKind(o.key)].top,p.z);
    }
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
    held=[...items.values()].filter(v=>v.on===key);
    if(!held.length)for(const child of packed)if(child.on===key){
      const top={...child,home:true,kind:hmKind(child.key),mesh:model(child.key)};
      hmLampState(top);room.scene.add(top.mesh);held.push(top);
    }
    if(old)old.mesh.visible=false;
    room.scene.add(o.mesh);mark(room);
    const tops=[...items.values()].filter(t=>hmSlots(t.key).length);
    const free=t=>[...items.values()].filter(v=>v.on===t.key).length<hmSlots(t.key).length;
    const start=old||(hmKinds[hmKind(key)].wall?{x:0,z:-.275}:null)||hmStart[key]||
      ((hmKinds[hmKind(key)].small||hmKinds[hmKind(key)].ceiling)&&tops.find(t=>!hmKinds[hmKind(key)].small||free(t)))||{x:1.1,z:0};
    if(!adjust(o,room,start.x,start.z)&&!old){
      const wall=hmKinds[hmKind(key)].wall,tiles=room.tiles||4,candidates=[];
      const ends=wall?2:(room.depthTiles||tiles)-1;
      // A full back wall is no dead end. Try the side walls as well.
      for(const turn of wall?[0,1,3]:[0]){
        const edge=(turn?room.depthTiles||tiles:tiles)-1;
        for(let x=-edge;x<=edge;x++)for(let z=-ends;z<=ends;z++)
          candidates.push({x:x*hmStep,z:z*hmStep,turn,dist:turn*100+Math.hypot(x*hmStep-start.x,z*hmStep-start.z)});
      }
      for(const p of candidates.sort((a,b)=>a.dist-b.dist)){o.turn=p.turn;if(adjust(o,room,p.x,p.z))break;}
    }
    return o;
  }
  function finish(o,room,cancel){
    room.scene.remove(grid,plate);
    const old=items.get(o.key);
    if(cancel){
      room.scene.remove(o.mesh);if(old)old.mesh.visible=true;
      for(const child of held)if(!items.has(child.key))room.scene.remove(child.mesh);
    }
    else{
      remember(snapshot());
      packed=packed.filter(v=>v.key!==o.key&&v.on!==o.key);
      if(old)room.scene.remove(old.mesh);
      items.set(o.key,o);
      for(const child of held)items.set(child.key,hmRest(child,o,room.tiles,room.depthTiles||room.tiles));
    }
    held=[];checked=null;sync(room);
  }
  return {begin,adjust,finish,sync,snapshot,valid:o=>checked===o&&valid,
    get packed(){return packed.map(o=>({...o}));},
    restore(data,tiles=4,groups=[],depth=tiles){history.length=0;packed=groups.map(o=>({...o}));reset(data,null,tiles,depth);},
    // The main room always keeps one bed. Any other bed may go in storage.
    keeps:(room,key)=>!room.wing&&hmIsBed({key})&&[...items.values()].filter(hmIsBed).length<2,
    stow(room,key,space){
      if(!items.has(key)||this.keeps(room,key))return false;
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
        const at=hmEntry(room);position.x=at.x;position.z=hmWayOut(room)?at.z:room.d-.4;
      }
    }};
}
