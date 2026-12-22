// Home growth at full capacity. Ensure each new entrance has a safe route
// and no tabletop group becomes detached during the overnight move.
const fs=require('fs'),assert=require('node:assert/strict'),vm=require('vm');
const T=require('../three.min.js'),c=vm.createContext({T});
vm.runInContext(['decor','home','rooms','cottage'].map(k=>fs.readFileSync('src/isle/terrain-'+k+'.js','utf8')).join('\n')+
  '\nthis.stages=hmStages;this.styles=hmStyles;',c);
const h=c.hmHouse({level:1}),wallet={lesson:4,day:1,coins:1000};
for(let level=2;level<=5;level++){
 const spec=c.stages[level],prev=c.stages[level-1];
 assert.equal(spec.slots,[0,80,120,240,320,400][level]);
 const door=c.hmDoors(level,8).at(-1);
 const x=door?Math.sign(door.x)*3.85:1.1,z=door?Math.sign(door.z)*3.85:-1.1;
 const data=[{key:'bed',x:-1.1,z:-1.1,turn:0},{key:'table',x,z,turn:0},{key:'mug',x,z,on:'table',turn:0},
  {key:'tide#1',x:0,z:-.275,turn:door?.turn||0}];
 const goods=new Set(['bed']);
 h.decor=['tide#1'];while(c.hmStock(h,goods).length-data.length<prev.slots)h.decor.push('mat#'+(h.decor.length+1));
 assert.equal(c.hmAcquire(h,goods,{size:data.length},wallet,{},()=>0,'velvet',true),'full');
 const before=JSON.stringify(data),preview=c.hmReflow(data,level);
 assert.equal(JSON.stringify(data),before);assert(preview);
 assert(c.hmProject(h,wallet,'order'));assert(!c.hmProject(h,wallet,'dawn'));wallet.day++;
 assert(c.hmProject(h,wallet,'dawn'));assert.equal(h.level,level);assert.equal(h.balance,spec.price);
 const result=c.hmReflow(data,level);assert.deepEqual(result,preview);
 assert.equal(result.pieces.length,4);assert(!result.packed.length);
 const [bed,table,mug,clock]=result.pieces;
 assert.deepEqual({...bed},data[0]);assert.equal(table.x,mug.x);assert.equal(table.z,mug.z);
 assert.equal(mug.on,table.key);assert.equal(result.moved,door?2:0);
 const room={tiles:8,w:4.48,d:4.52,porch:c.hmPorch(''),windows:c.hmWindows(4.48,'',level),doors:c.hmDoors(level,8)};
 const solids=[bed,table].map(o=>c.hmSnap(o,o.x,o.z,8,8));
 assert(c.hmRoute(solids,{x:0,z:4},room));
 assert(!room.doors.some(d=>solids.some(o=>c.hmOverlap(o,d))));
 assert(c.hmWallFits(c.hmSnap(clock,clock.x,clock.z,8,8),room));
 assert(!c.hmProject(h,wallet,'order'));
 while(c.hmProject(h,wallet,'pay')){}
 assert.equal(h.balance,0);
 assert(c.hmHouseValid(h));
}
assert(!c.hmHouseValid({...h,roof:3}));assert(!c.hmHouseValid({...h,rooms:{vault:{wall:0,floor:0,dim:false}}}));
const room={tiles:8,w:4.48,d:4.52,porch:c.hmPorch(''),windows:c.hmWindows(4.48,'',5),doors:c.hmDoors(5,8)};
const fence=Array.from({length:8},(_,n)=>({key:'velvet#'+(n+1),x:(n-3.5)*1.1,z:-2.2,turn:0}));
assert(!c.hmRoute(fence.map(o=>c.hmSnap(o,o.x,o.z,8,8)),{x:0,z:4},room));
assert(c.hmReflow(fence,5).moved>0);
{
 // A wide screen on the back wall moves when the back room is built. It must
 // not end up in a lamp that hangs from the ceiling, whatever the saved order.
 const list=[{key:'bed',x:-1.1,z:1.1,turn:0},{key:'tv#2',x:0,z:-.825,turn:0},{key:'pendant#1',x:-2.2,z:-3.85,turn:0}];
 for(const data of [list,[list[0],list[2],list[1]]]){
  const r={...room,windows:[],doors:c.hmDoors(3,8)},got=c.hmReflow(data,3).pieces.map(o=>c.hmSnap({...o},o.x,o.z,8,8)),find=k=>got.find(o=>o.key.startsWith(k));
  assert(find('tv')&&find('pendant'));assert(!c.hmClash(find('tv'),find('pendant'),r),'the screen hangs in the lamp');
 }
}
{
 // What stands on a mantel reaches up to a screen on a side wall and to a low lamp.
 const at=(key,x,z,turn=0)=>c.hmSnap({key,turn},x,z,8,8),hearth=at('hearth',-3.6,0,1),low=at('hearth',0,0);
 assert(c.hmClash(at('tv',0,-.825,1),hearth,{...room,windows:[]}),'a screen hangs over the mantel');
 assert(c.hmClash(at('pendant',.55,0),low,room)&&c.hmClash(low,at('pendant',.55,0),room),'a low lamp hangs over the mantel');
 assert(!c.hmClash(at('pendant',2.75,0),low,room)&&!c.hmClash(at('chandelier',0,0),low,room),'nothing else is in the way');
 assert(!c.hmClash(at('pendant',0,0),at('piano',0,0),room),'older homes keep a lamp over the piano');
}
{
 // A metronome on the kitchen island reaches up to a screen turned out over it.
 const at=(key,x,z,turn=0)=>c.hmSnap({key,turn},x,z,8,8),island=at('island',-3.3,-2.2);
 assert(c.hmClash(at('tv',2.2,-.825,1),island,{...room,windows:[]}),'a screen hangs over the island');
 assert(!c.hmClash(at('pendant',-3.3,-2.2),island,room),'a lamp may hang over the island');
}
console.log('Four expansions, full store, clock and occupied table relocation, route and payments passed');
// A second bed must never mask an inaccessible cot. Moving either bed puts
// it last in the candidate list, but must not change the reachability rule.
vm.runInContext('hmBuild=()=>new T.Group();hmMarks=()=>({grid:null,pad:null,top:null});',c);
room.scene=new T.Scene();room.obstacles=[];
const items=new Map(),editor=c.hmEditor(null,items,{x:0,z:3.85});
const pocket=[[-2.75,3.85],[-2.75,2.75],[-2.75,1.65],[-3.85,1.65]].map(([x,z],i)=>({key:'velvet#'+(i+1),x,z,turn:0}));
for(const key of ['bed','bed#5']){
 const other=key==='bed'?'bed#5':'bed';
 editor.restore([{key,x:-1.1,z:-1.1,turn:0},{key:other,x:1.1,z:-1.1,turn:0},...pocket],8);
 editor.sync(room);
 const o=editor.begin(key,room);
 assert(!editor.adjust(o,room,-3.85,3.3),key+' must have a reachable side');
 editor.finish(o,room,true);
 const next=editor.begin('velvet#6',room);
 assert(editor.adjust(next,room,2.2,2.2));editor.finish(next,room,true);
}
console.log('Main and guest beds both require a reachable side in either order');
// The last two builds reserve one stair per floor. Packed pieces must stay together.
wallet.coins=2000;
for(const level of [6,7]){
 assert(c.hmProject(h,wallet,'order'));wallet.day++;assert(c.hmProject(h,wallet,'dawn'));
 assert.equal(c.hmCapacity(h),level===6?800:1600);
 assert(!c.hmProject(h,wallet,'storage'));
 const stair=c.hmDoors(level,8).at(-1);
 const pos={x:stair.x,z:3.85,turn:0};
 const moved=c.hmReflow([{key:'table',...pos},{key:'mug',on:'table',...pos}],level);
 assert.equal(moved.moved,1);assert.equal(moved.pieces[0].x,moved.pieces[1].x);
 assert(!c.hmOverlap(c.hmSnap(moved.pieces[0],moved.pieces[0].x,moved.pieces[0].z,8,8),stair));
 assert(!c.hmHouseValid({...h,roof:3}));
 while(c.hmProject(h,wallet,'pay')){}
 assert.equal(h.balance,0);
}
assert(c.hmHouseValid({...h,roof:3}));
const first=wallet.coins;
for(const cap of [2400,3200,4000,5000,7000,9000]){
 const broke={...wallet,coins:1},before=JSON.stringify(h);
 assert(!c.hmProject(h,broke,'storage'));assert.equal(broke.coins,1);assert.equal(JSON.stringify(h),before);
 assert(c.hmProject(h,wallet,'storage'));assert.equal(c.hmCapacity(h),cap);
 assert(c.hmHouseValid(JSON.parse(JSON.stringify(h))));
}
assert.equal(first-wallet.coins,792);assert(!c.hmProject(h,wallet,'storage'));assert(!c.hmProject(h,wallet,'order'));
assert(!c.hmHouseValid({...h,storage:7}));assert(!c.hmHouseValid({...h,storage:1.5}));
console.log('Loft, basement, final finishes, upfront storage to 9000 passed');
// Pip needs the landing behind each stair, not merely a cell inside its steps.
{
 const room={tiles:8,w:4.48,d:4.52,porch:c.hmPorch(''),windows:c.hmWindows(4.48,'',7),doors:c.hmDoors(7,8)},entry={x:0,z:4};
 for(const d of room.doors.filter(d=>d.stairs)){
  const body={...d.landing,a:.23,b:.23};
  assert(!c.hmOverlap(body,d.solid));
  assert(d.solid.z-d.solid.b>=d.z-d.b&&d.solid.z+d.solid.b<=d.z+d.b+.001&&d.solid.a<=d.a);
  assert(body.z-body.b>=d.z-d.b,'landing stays inside the reserved bay');
  assert(c.hmRoute([],entry,room)&&c.hmRoute([],d.landing,room));
  // Wall off the landing on the room side and from the entrance.
  const s=Math.sign(d.x),wall=[[1.1,2.75],[1.1,1.65],[2.2,2.2],[3.3,2.2],[3.85,2.2]].map(([x,z],i)=>({key:'velvet#'+(i+1),x:s*x,z,turn:0}));
  const snapped=wall.map(o=>c.hmSnap(o,o.x,o.z,8,8));
  assert(!snapped.some(o=>c.hmOverlap(o,d)));
  assert(!c.hmRoute(snapped,entry,room),d.id+' landing must be reachable');
 }
}
console.log('Both stair landings are clear, reserved and reachable');
// A wall keeps its windows until there is a room behind it. The other rooms keep theirs.
for(let level=1;level<=7;level++){
 const w=c.hmWidth('',level)*.55+.08,rear=c.hmDoors(level,c.hmWidth('',level),'').some(d=>d.id==='rear');
 assert.equal(rear,level>=3);assert.equal(c.hmWindows(w,'',level).length,rear?0:2,'windows at level '+level);
 for(const id of ['rear','left','right','loft','cellar'])assert.equal(c.hmWindows(3.38,id,level).length,2);
}
console.log('No window looks into another room');
// New panes may free wall space but never claim it. Every spot the first
// windows allowed must stay valid, and no legal spot may cover a new pane.
{
 const pane={loft:[1.8,.767,.767],cellar:[2.42,.45,.24]};
 for(const id of ['loft','cellar']){
  const room={tiles:10,depthTiles:6,w:5.58,d:3.42,windows:c.hmWindows(5.58,id)};
  let kept=0,freed=0;
  for(const turn of [0,1,3])for(let x=-10;x<=10;x++)for(let z=-3;z<=3;z++){
   const o=c.hmSnap({key:'tide#1',turn},x*.55,z*.55,turn?6:10,6);
   const was=c.hmWallFits(o,{...room,windows:undefined}),now=c.hmWallFits(o,room);
   assert(!was||now,id+' lost a wall spot');kept+=was;freed+=now&&!was;
   if(turn||!now)continue;
   const [y,a,b]=pane[id];
   assert(Math.abs(Math.abs(o.x)-room.w*.6)>=a+.4||Math.abs(1.375-o.z-y)>=b+.4,id+' clock covers a window');
  }
  assert(kept>50);assert(id==='loft'?freed===0:freed>0);
 }
}
console.log('Loft and cellar windows keep every existing wall spot');
// The cellar opening pushes rugs aside. Nothing may cover it or disappear.
{
 const doors=c.hmDoors(7,8),snap=o=>c.hmSnap({...o},o.x,o.z,8,8);
 const bed={key:'bed',x:-1.1,z:-1.1,turn:0},near={key:'mat',x:2.75,z:3.3,turn:0},far={key:'mat#1',x:-2.75,z:0,turn:0};
 assert(c.hmOverHole(snap(near),doors)&&!c.hmOverHole(snap(far),doors));
 assert(!c.hmOverHole(snap(near),c.hmDoors(6,8)),'only the way down is open');
 const before=JSON.stringify([bed,near,far]),r=c.hmReflow([bed,near,far],7);
 assert.equal(JSON.stringify([bed,near,far]),before);
 assert.equal(r.pieces.length,3);assert.equal(r.moved,1);
 assert.deepEqual({...r.pieces[0]},bed);assert.deepEqual({...r.pieces[2]},far);
 const rugs=r.pieces.slice(1).map(snap);
 assert(!rugs.some(o=>c.hmOverHole(o,doors)));assert(!c.hmOverlap(...rugs));
 assert(Math.hypot(rugs[0].x-near.x,rugs[0].z-near.z)<=1.2,'moves to the nearest free floor');
 assert.equal(c.hmReflow([bed,near,far],6).moved,0);
 // A floor covered in rugs has no free spot. The rug waits in storage, unplaced.
 const all=[];for(let x=-3.3;x<4;x+=2.2)for(let z=-3.3;z<4;z+=2.2)all.push({key:'mat#'+(all.length+1),x,z,turn:0});
 const full=c.hmReflow([bed,...all],7),lost=all.filter(o=>!full.pieces.some(v=>v.key===o.key));
 assert.equal(lost.length,2);assert(lost.every(o=>c.hmOverHole(snap(o),doors)));
 assert(!full.pieces.some(o=>c.hmOverHole(snap(o),doors)&&o.key!=='bed'));
}
console.log('Rugs clear the cellar opening and are never lost');
// Climbing takes intent. Walking past from the landing or the front mat does not.
for(const {solid,block:s,landing:l} of c.hmDoors(7,8).filter(d=>d.stairs)){
 const to=(x,z,from=l)=>c.hmClimbs(s,x-from.x,z-from.z,{x,z});
 for(const [x,z] of [[0,3.9],[0,4.2],[0,6],[0,1],[l.x,l.z]])assert(!to(x,z),'tap '+x+','+z);
 for(const x of [s.x-.7,s.x,s.x+.9,Math.sign(s.x)*4.4])assert(to(x,3.9)&&to(x,3.9,{x:0,z:3.9}));
 assert(!to(l.x,l.z,{x:0,z:3.9}),'a tap on the landing goes round');
 const side=Math.sign(s.x);
 assert(c.hmClimbs(s,0,1)&&c.hmClimbs(s,side,0)&&c.hmClimbs(s,side,1));
 assert(!c.hmClimbs(s,-side,1)&&!c.hmClimbs(s,side,-1)&&!c.hmClimbs(s,-side,-1));
 // The walking footprint starts at the drawn steps and ends at the side wall.
 assert(Math.abs(Math.abs(s.x)-s.a-1.75)<1e-9&&Math.abs(Math.abs(s.x)+s.a-4.48)<1e-9);
 assert(s.z===solid.z&&s.b===solid.b&&Math.abs(Math.abs(solid.x)-solid.a-1.75)<1e-9);
 // The route planner agrees with movement: nobody stands behind the railing.
 const room={tiles:8,w:4.48,d:4.52,porch:c.hmPorch(''),windows:c.hmWindows(4.48,'',7),doors:c.hmDoors(7,8)};
 assert(!c.hmRoute([],{x:side*4.05,z:4.2},room));assert(c.hmRoute([],{x:side*4.05,z:3.0},room));
}
console.log('Only a step into the stairs changes floor');
