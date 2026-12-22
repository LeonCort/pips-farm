// Home phase 6, core. Random homes built with the real editor, expanded and
// packed away, must always pass the save check. Every chair and bed must have
// a clear way in, and the spot Pip gets up on must be free.
// node tests/home-rest.js [seed] [homes]
const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm');
const T=require('../three.min.js'),c=vm.createContext({T,console});
vm.runInContext(['decor','home','rooms','cottage','keepsake'].map(k=>fs.readFileSync('src/isle/terrain-'+k+'.js','utf8')).join('\n')+`
  hmBuild=()=>new T.Group();hmMarks=()=>({grid:null,pad:null,top:null});hmLampState=()=>{};hmSwing=()=>{};
  // Stand-ins: a shelf with places off the grid and a plain wide wall piece.
  hmKinds.shelf={w:4,d:2,top:1.1,slots:[[-.62,-.13],[.62,-.13]]};
  hmKinds.screen={wall:true,w:4,d:2};
  Object.assign(hmCatalog,{shelf:{},screen:{}});
  this.kinds=hmKinds;this.catalog=hmCatalog;this.stages=hmStages;this.hmIsBed=hmIsBed;var islandFavours=[];`,c);
let seed=Number(process.argv[2]||7);
const rnd=()=>{seed=seed*1664525+1013904223>>>0;return seed/4294967296;},pick=a=>a[Math.floor(rnd()*a.length)];
const base=JSON.parse(fs.readFileSync('build/morning.json'));delete base.story.pin;base.story.offers=[];
const near=(a,b)=>Math.abs(a-b)<1e-9;
// `old` is a side room as it was before it got a door of its own.
const makeRoom=(level,id='',old=false)=>{
  const tiles=c.hmWidth(id,level),depth=id?6:tiles;
  return {tiles,depthTiles:depth,w:tiles*.55+.08,d:depth*.55+.12,porch:old?{half:1.04}:c.hmPorch(id),wing:id,windows:c.hmWindows(tiles*.55+.08,id,level),
    doors:old?[]:c.hmDoors(level,tiles,id),scene:new T.Scene(),obstacles:[]};
};
const save=(level,decor,furniture,packed,rooms)=>{
  const s=JSON.parse(JSON.stringify(base));
  s.market.goods=['bed','plant','stool','light'];
  s.market.house={level,balance:0,wall:0,floor:0,decor,...(level===7?{storage:6}:{}),...(rooms?{rooms}:{})};
  s.market.furniture=furniture;s.market.packed=packed;
  return JSON.parse(JSON.stringify(s));
};
const counts={saves:0,walks:0,blocked:0,packed:0,slots:0,turned:0};
function check(level,decor,e,room,items,position,label){
  const here=e.snapshot(),packed=e.packed,data=save(level,decor,here,packed,room.wing?{[room.wing]:{wall:0,floor:0,dim:false}}:undefined);
  if(room.wing)for(const o of data.market.furniture)o.room=room.wing;
  assert(c.morningValidSave(data),label+' rejected: '+JSON.stringify([data.market.furniture,data.market.packed]));
  counts.saves++;counts.packed+=packed.length;counts.slots+=here.filter(o=>o.slot).length;
  // Loading and saving again must not move anything.
  const again=new Map(),f=c.hmEditor(null,again,{x:0,z:0});
  f.restore(data.market.furniture,room.tiles,data.market.packed,room.depthTiles);
  assert.deepEqual(JSON.parse(JSON.stringify(f.snapshot())),JSON.parse(JSON.stringify(here)),label+' moved on reload');
  const solid=room.obstacles.concat(c.hmThresholds(room)),free=(p,pad=.2298)=>c.hmInside(room,p.x,p.z)&&!room.obstacles.some(o=>Math.abs(p.x-o.x)<o.a+pad&&Math.abs(p.z-o.z)<o.b+pad);
  for(const o of items.values()){
    const k=c.kinds[c.hmKind(o.key)];
    if(!k.use||!k.seats&&!k.bed)continue;
    for(let seat=0;seat<(k.seats?.length||1);seat++){
      const path=c.hmPath(solid,room,position,o,seat);
      if(!path){
        counts.blocked++;
        assert(!k.bed,label+' cannot reach '+o.key);
        // Walk everywhere in small steps. A blocked chair must really be shut in.
        const seen=new Set(),queue=[position],id=p=>Math.round(p.x*20)+','+Math.round(p.z*20);
        for(let p;p=queue.pop();){
          if(seen.has(id(p))||!free(p,.23)||solid.some(o=>Math.abs(p.x-o.x)<o.a+.23&&Math.abs(p.z-o.z)<o.b+.23)||p.z>room.d-.23)continue;
          seen.add(id(p));
          const side=c.hmBeside(o,p.x,p.z,seat);
          assert(side===undefined,label+' says '+o.key+' is blocked, but '+[p.x,p.z]+' is free');
          for(const [x,z] of [[.05,0],[-.05,0],[0,.05],[0,-.05]])queue.push({x:p.x+x,z:p.z+z});
        }
        continue;
      }
      counts.walks++;counts.turned|=1<<o.turn;
      let at=position;
      const door=room.doors.find(d=>path.some(p=>c.hmAtDoor(d,p.x,p.z)));
      assert(!door,label+' walks out through the '+door?.id+' door on the way to '+o.key);
      for(const p of path){
        assert(free(p),label+' stops inside furniture');
        for(let i=0;i<=20;i++)assert(free({x:at.x+(p.x-at.x)*i/20,z:at.z+(p.z-at.z)*i/20}),label+' walks through furniture to '+o.key);
        at=p;
      }
      assert(c.hmBeside(o,at.x,at.z,seat)!==undefined);
      if(k.seats){const s=c.hmTurned(o,...k.seats[seat]);assert(Math.abs(s.x-o.x)<=o.a&&Math.abs(s.z-o.z)<=o.b,'the seat is on the chair');}
    }
  }
}
{
  // Found in review: the only way to this stool runs right beside the back door.
  const room=makeRoom(5),items=new Map(),e=c.hmEditor(null,items,{x:0,z:0});
  const pieces=[['bed',-3.3,2.2],['table',1.65,-3.3],['table#1',2.75,-2.75],['table#2',3.85,-2.75],['stool',2.75,-3.85]].map(([key,x,z])=>({key,x,z,turn:0}));
  e.restore(pieces,room.tiles,[],room.depthTiles);e.sync(room);
  check(5,['table#1','table#2'],e,room,items,{x:0,z:0},'beside the door');
}
const homes=Number(process.argv[3]||110);
for(let n=0;n<homes;n++){
  const level=1+n%7,wing=level>2&&rnd()<.35?pick(['rear','left','right','loft','cellar'].filter((_,i)=>level>=3+i)):'';
  const room=makeRoom(level,wing),items=new Map(),position={...c.hmEntry(room)};
  const e=c.hmEditor(null,items,position),decor=[];
  const own=['bed','plant','stool','light','mat','table','mug','mug2'];
  for(let i=0;i<26;i++)decor.push(pick(['bed','quilt','quilt','sofa','sofa','monstera','smallMat','velvet','table','reading','plant','mug','mug','pendant','tide','cafe','cafe','shelf','shelf','screen','mat','piano','metronome','tape','tv',...Object.keys(c.catalog)])+'#'+(i+1));
  e.restore(wing?[]:[{key:'bed',x:-1.1,z:-1.1,turn:0}],room.tiles,[],room.depthTiles);e.sync(room);
  const label='home '+n+' level '+level+' '+wing;
  for(let step=0;step<46;step++){
    const roll=rnd(),key=pick(own.concat(decor));
    if(wing&&key==='bed')continue;
    if(roll<.12)e.stow(room,rnd()<.6?[...items.values()].find(o=>o.on)?.on||key:key,99);
    else if(roll<.2)e.undo(room);
    else{
      const o=e.begin(key,room);
      const tries=c.kinds[c.hmKind(key)].small&&rnd()<.7?0:5;
      for(let i=0;i<tries;i++){
        if(rnd()<.6)e.adjust(o,room,(rnd()*2-1)*room.w,(rnd()*2-1)*room.d,pick([0,0,1,-1]));
        else e.adjust(o,room,o.x+pick([-.55,0,.55]),o.z+pick([-.55,0,.55]));
      }
      e.finish(o,room,!e.valid(o));
    }
    if(step%5===0||step>42)check(level,decor,e,room,items,position,label+' step '+step);
    if(!wing)assert([...items.values()].some(o=>c.hmIsBed(o)),label+' lost its last bed');
  }
  if(!wing)for(let next=level+1;next<=7;next++){
    const before=e.snapshot(),plan=c.hmReflow(before,next);
    assert(plan,label+' has no room for a bed');
    const bigger=makeRoom(next),moved=new Map(),f=c.hmEditor(null,moved,{x:0,z:bigger.d-.65});
    f.restore(plan.pieces,bigger.tiles,e.packed.concat(plan.packed),bigger.depthTiles);f.sync(bigger);
    assert([...moved.values()].some(o=>c.hmIsBed(o)),label+' lost its bed when growing');
    check(next,decor,f,bigger,moved,{x:0,z:bigger.d-.65},label+' grown to '+next);
  }
}
if(homes>99)assert(counts.slots>50&&counts.packed>50&&counts.turned===15,JSON.stringify(counts));
console.log('Random homes always pass the save check, and every reachable seat has a clear way',JSON.stringify(counts));
// Side rooms saved before they had a door of their own were entered from the
// front. Whatever stands in the new way in moves over or goes to storage.
{
  // Its own rooms, whatever the loop above used up. A new piece must not change them.
  seed=Number(process.argv[2]||7)^0x5a5a5a5a;
  const sum={rooms:0,moved:0,stored:0,onDoor:0,packedTops:0};
  const own=o=>[o.key,o.x.toFixed(3),o.z.toFixed(3),o.turn].join(),json=o=>JSON.parse(JSON.stringify(o));
  for(let n=0;n<(homes>99?160:40);n++){
    const id=n%2?'left':'right',tight=n%8>5,level=tight?7:(id==='left'?4:5)+n%3,room=makeRoom(level,id,true),items=new Map(),e=c.hmEditor(null,items,{x:0,z:room.d-.65});
    e.restore([],room.tiles,[],room.depthTiles);e.sync(room);
    const decor=[],door=c.hmDoors(level,6,id)[0];
    // Every fourth room is packed as tightly as the editor allows.
    for(let i=0;i<(tight?44:22);i++)decor.push((tight&&i%2?pick(['table','velvet','shelf','mug','tide']):pick(['sofa','velvet','velvet','table','cafe','shelf','mug','reading','plant','monstera','smallMat','mat','tide','tide','screen','tv','piano','bookcase','pendant','quilt','tape'].filter(k=>c.kinds[k])))+'#'+(i+1));
    for(const [i,key] of decor.entries()){
      const o=e.begin(key,room);
      // Half of the pieces go for the wall and floor where the door will be.
      if(!o.on)for(const t of [0,1])if(i%2){e.adjust(o,room,0,0,o.wall&&t<1&&o.turn!==door.turn?(door.turn-o.turn+4)%4:0);e.adjust(o,room,door.x,door.z+(i%3-1)*.55);}
        else e.adjust(o,room,(rnd()*2-1)*room.w,(rnd()*2-1)*room.d);
      if(tight&&!e.valid(o))for(let k=0;k<144&&!e.valid(o);k++)e.adjust(o,room,((k%12)-5.5)*.55-o.x,(Math.floor(k/12)-5.5)*.55-o.z);
      e.finish(o,room,!e.valid(o));
    }
    const was=json(e.snapshot()).map(o=>({...o,room:id})),stored=json(e.packed),rest={key:'bed',x:-1.1,z:-1.1,turn:0};
    const label='old '+id+' room '+n;
    sum.onDoor+=was.some(o=>c.hmOverlap(c.hmSnap({...o},o.x,o.z,6,6),door));
    const [list,packed]=c.hmFitSides([rest,...was],stored,level),now=json(list).filter(o=>o.room===id);
    assert.deepEqual(json(list[0]),rest,label+' touched the main room');
    assert(c.morningValidSave(save(level,decor,json(list),json(packed).map(({key,on,turn,slot})=>({key,on,turn,...(slot?{slot}:{})})),{[id]:{wall:0,floor:0,dim:false}})),label+' cannot be saved');
    const next=makeRoom(level,id),here=new Map(),at={...c.hmEntry(next)},f=c.hmEditor(null,here,at);
    f.restore(now,6,json(packed),6);f.sync(next);
    // Nothing invented, nothing doubled, and every mug still knows its table.
    const seen=[...now,...packed].map(o=>o.key);assert.equal(new Set(seen).size,seen.length,label+' doubled a piece');
    for(const o of was){
      const got=now.find(v=>v.key===o.key),box=packed.find(v=>v.key===o.key);
      if(!got){sum.stored++;if(o.on){sum.packedTops++;assert(box&&box.on===o.on,label+' lost '+o.key);assert(!now.some(v=>v.key===o.on));}}
      else{assert.equal(got.on,o.on);assert.equal(got.off,o.off);if(own(got)!==own(o))sum.moved++;}
    }
    for(const o of here.values()){
      if(o.wall)assert(c.hmWallFits(o,next),label+' hangs '+o.key+' over the door or a window');
      else if(!o.on&&!o.rug&&!o.ceiling)assert(!c.hmOverlap(o,door),label+' leaves '+o.key+' in the door');
      assert(!o.ceiling||own(was.find(v=>v.key===o.key))===own(o));
    }
    assert(c.hmInside(next,at.x,at.z)&&!c.hmThresholds(next).concat(next.obstacles).some(v=>Math.abs(at.x-v.x)<v.a+.2298&&Math.abs(at.z-v.z)<v.b+.2298&&!v.door),label+' starts inside something');
    assert(c.hmRoute(next.obstacles,at,next),label+' shuts Pip in');
    check(level,decor,f,next,here,at,label);
    // The next visit finds the room as it was left.
    const again=c.hmFitSides(json(list),json(packed),level);
    assert.deepEqual(json(again),json([list,packed]),label+' moved again');
    sum.rooms++;
  }
  assert(sum.onDoor>10&&sum.moved>10&&(homes<100||sum.stored>5),JSON.stringify(sum));
  console.log('Side rooms from before their own door keep everything, and the way in is free',JSON.stringify(sum));
}
// Damaged places on a table are refused, never repaired by guesswork.
{
  const decor=['cafe#1','mug#2','mug#3'],at=(slot,x,z,on='cafe#1')=>({key:'mug#'+(slot===undefined?2:3),x,z,turn:0,on,...(slot===undefined?{}:{slot})});
  const cafe={key:'cafe#1',x:1.1,z:0,turn:1};
  const ok=(...tops)=>c.morningValidSave(save(3,decor,[cafe,...tops],[]));
  const p=c.hmSlotPos(cafe,0),q=c.hmSlotPos(cafe,3);
  assert(ok(at(undefined,p.x,p.z),at(3,q.x,q.z)));
  assert(!ok(at(undefined,q.x,q.z)));assert(!ok(at(4,q.x,q.z)));assert(!ok(at(-1,p.x,p.z)));assert(!ok(at(1.5,p.x,p.z)));
  assert(!ok(at(undefined,p.x,p.z),at(0,p.x,p.z)),'two pieces in one place');
  assert(!c.morningValidSave(save(3,decor,[{...cafe,turn:9},at(3,q.x,q.z)],[])),'a bad turn is refused, not a crash');
  assert(!c.morningValidSave(save(3,decor,[],[{key:'mug#2',on:'cafe#1',turn:0},{key:'mug#3',on:'cafe#1',turn:0}])));
  assert(c.morningValidSave(save(3,decor,[],[{key:'mug#2',on:'cafe#1',turn:0},{key:'mug#3',on:'cafe#1',turn:0,slot:2}])));
}
// A wide wall piece keeps its shape on every wall, and finds a side wall alone.
{
  const room=makeRoom(1),items=new Map(),e=c.hmEditor(null,items,{x:0,z:2});
  e.sync(room);
  for(const turn of [0,1,3]){const o=c.hmSnap({key:'screen#1',turn},0,0,6,6);assert(near(o.a,1.1)&&near(o.b,.55));}
  e.restore([-.825,.275].map((z,i)=>({key:'tide#'+(i+5),x:0,z,turn:0})),6);
  const o=e.begin('screen#2',room);
  assert(e.valid(o)&&o.turn,'the side wall is offered when the back wall is full');
}
// A child can swap the camp bed for the wide one, but never lose the last bed.
{
  const room=makeRoom(2),items=new Map(),e=c.hmEditor(null,items,{x:0,z:3.8});
  e.restore([{key:'bed',x:-1.1,z:-1.1,turn:0}],8);e.sync(room);
  assert(!e.stow(room,'bed',9));
  const o=e.begin('quilt#1',room);assert(e.valid(o));e.finish(o,room,false);
  assert(e.stow(room,'bed',9)&&!e.stow(room,'quilt#1',9));
  assert(e.stow({...room,wing:'rear'},'quilt#1',9));
}
// Real homes from the two earlier versions load exactly as they were saved.
let real=0;
for(const dir of ['build/','build/plot/'])for(const f of fs.readdirSync(dir).filter(f=>f.startsWith('morning.json'))){
  const s=JSON.parse(fs.readFileSync(dir+f)),items=new Map(),e=c.hmEditor(null,items,{x:0,z:0});
  assert(c.morningValidSave({...s,story:{...s.story,pin:undefined,offers:[]}}),dir+f);
  const list=s.market.furniture||[],level=s.market.house?.level||0;
  e.restore(list.filter(o=>!o.room),level?c.hmWidth('',level):4,s.market.packed||[]);
  // Early tents were placed off the grid. Those settle on the nearest half tile, as before.
  const here=e.snapshot(),was=list.filter(o=>!o.room),slack=level?0:.28;
  assert.equal(here.length,was.length);
  was.forEach((o,i)=>assert(here[i].key===o.key&&here[i].turn===o.turn&&here[i].on===o.on&&Math.abs(here[i].x-o.x)<=slack&&Math.abs(here[i].z-o.z)<=slack,dir+f+' '+o.key));
  real++;
}
assert(real>=4);
console.log('Damaged places refused, wide wall pieces, bed swap and',real,'real saves passed');
