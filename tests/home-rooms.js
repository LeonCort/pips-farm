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
 const room={tiles:8,w:4.48,d:4.52,porch:{half:1.04},doors:c.hmDoors(level,8)};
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
const room={tiles:8,w:4.48,d:4.52,porch:{half:1.04},doors:c.hmDoors(5,8)};
const fence=Array.from({length:8},(_,n)=>({key:'velvet#'+(n+1),x:(n-3.5)*1.1,z:-2.2,turn:0}));
assert(!c.hmRoute(fence.map(o=>c.hmSnap(o,o.x,o.z,8,8)),{x:0,z:4},room));
assert(c.hmReflow(fence,5).moved>0);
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
