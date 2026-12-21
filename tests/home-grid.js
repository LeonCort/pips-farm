// Home phase 1: the integer grid, duplicate mugs, table groups and undo.
const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm');
const T=require('../three.min.js'),ctx=vm.createContext({T});
vm.runInContext(fs.readFileSync('src/isle/terrain-home.js','utf8')+fs.readFileSync('src/isle/terrain-decor.js','utf8')+
  '\nhmBuild=()=>new T.Group();hmMarks=()=>({grid:null,pad:null,top:null});',ctx);
const cell=(key,x,z,turn=0)=>ctx.hmSnap({key,turn},x,z);
const row=Array.from({length:7},(_,i)=>cell('stool',(i-3)*.55,0));
assert.deepEqual(row.map(o=>o.gx),[-4,-3,-2,-1,0,1,2]);
assert(ctx.hmOverlap(row[0],row[1]));assert(!ctx.hmOverlap(row[0],row[2]));
const room={w:2.24,d:2.32,porch:{half:1.04},scene:new T.Scene(),obstacles:[]},items=new Map(),pip={x:0,z:1.16};
const h=ctx.hmEditor(null,items,pip);
function put(key){
 const o=h.begin(key,room);assert(h.valid(o),key);h.finish(o,room,false);return o;
}
put('bed');put('mat');put('table');put('mug');put('mug2');
assert.equal(items.get('mug').on,'table');assert(!items.get('mug2').on);
assert.equal(room.obstacles.length,3);
const saved=JSON.stringify(h.snapshot());
const held=h.begin('table',room);
assert(!h.adjust(held,room,0,1.65));
assert(!h.adjust(held,room,-1.1,-1.1));
assert(h.adjust(held,room,1.65,-1.1,-1));assert.equal(held.turn,3);
assert.equal(JSON.stringify(h.snapshot()),saved);
h.finish(held,room,true);assert.equal(JSON.stringify(h.snapshot()),saved);
const move=h.begin('table',room);
assert(h.adjust(move,room,1.65,-1.1,1));h.finish(move,room,false);
assert.equal(items.get('mug').x,move.x);assert.equal(items.get('mug2').x,1.1);
h.undo(room);assert.equal(JSON.stringify(h.snapshot()),saved);
h.restore(JSON.parse(saved));h.sync(room);
assert.equal(JSON.stringify(h.snapshot()),saved);assert.equal(items.get('mug').mesh.position.y,.58);
const wall=[-1.65,-.55,.55,1.65].map(x=>cell('stool',x,.55));
assert(!ctx.hmRoute([...wall,cell('bed',-1.1,-1.1)],pip,room));
// The half-cell next to the sloping canvas is too narrow for Pip.
assert(!ctx.hmRoute([cell('bed',-.55,-.55,1),cell('table',1.1,-.55)],{x:0,z:-1.5},room));
assert(!ctx.hmRoute([cell('bed',-1.1,-1.1),cell('table',0,-1.65),cell('mug2',0,-.55)],pip,room));
console.log('Home grid, passage, two mugs, table motion, cancel, rotation, undo and reload passed');
// A child can step aside anywhere along either wall to decorate.
for(const sign of [-1,1]){
  const edge={x:sign*1.8,z:0};
  assert(ctx.hmRoute([],edge,room));
  assert(ctx.hmRoute([cell('bed',0,-1.1)],edge,room));
  for(let i=0;i<16;i++)for(let j=0;j<20;j++){
    const p={x:sign*(1.66+.01*i),z:(j-10)*.055};
    assert(ctx.hmInside(room,p.x,p.z)&&ctx.hmRoute([],p,room));
  }
}
// Undo after walking behind the moved cot must leave an exit route.
room.obstacles.push({portable:true,x:-1.56,z:1.28,a:.28,b:.28});
h.restore([cell('bed',.55,-1.1),cell('table',1.65,1.65),cell('mug',1.1,.55)]);h.sync(room);
assert(ctx.hmRoute(room.obstacles,pip,room));
const cot=h.begin('bed',room);
assert(h.adjust(cot,room,-1.1,-1.1));h.finish(cot,room,false);
Object.assign(pip,{x:1.375,z:-.275});
assert(ctx.hmRoute(room.obstacles,pip,room));
h.undo(room);
assert(ctx.hmRoute(room.obstacles,pip,room),'Undo must leave a route to the door');
// The portable lantern sits off-grid. Sweep the entire walkable room including
// the strip where children bump into it before opening the furniture shelf.
const lantern=room.obstacles.find(o=>o.portable);
let samples=0;
for(let i=-45;i<=45;i++)for(let j=-49;j<=52;j++){
  const p={x:i*.04,z:j*.04};
  if(!ctx.hmInside(room,p.x,p.z)||Math.abs(p.x-lantern.x)<.51&&Math.abs(p.z-lantern.z)<.51)continue;
  assert(ctx.hmRoute([lantern],p,room),JSON.stringify(p));
  samples++;
}
for(const z of [.69,.72,.736,.76]){
  Object.assign(pip,{x:-1.56,z});
  h.restore([]);h.sync(room);
  for(const key of ['bed','table','mug','stool']){
    const piece=h.begin(key,room);assert(h.valid(piece),key+' at '+z);h.finish(piece,room,true);
  }
}
console.log('Reachable tent positions with lantern:',samples);
