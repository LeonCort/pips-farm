// Home phase 3. Five independent grids, household copies and atomic purchases.
const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm');
const T=require('../three.min.js'),ctx=vm.createContext({T});
vm.runInContext(['decor','rooms','cottage','home'].map(n=>fs.readFileSync('src/isle/terrain-'+n+'.js','utf8')).join('\n')+
  '\nhmBuild=(_,key)=>{const root=new T.Group();if(key==="reading"){for(const name of ["halo","lit","unlit"]){const part=new T.Group();part.name=name;root.add(part);}}return root;};hmMarks=()=>({grid:null,pad:null,top:null});',ctx);
const wallet={coins:24},bag={wood:4,stone:2},goods=new Set(['bed']),house=ctx.hmHouse({level:1});
const items=new Map(),e=ctx.hmEditor(null,items,{x:0,z:2});
const room={tiles:6,w:3.38,d:3.42,porch:{half:1.04},scene:new T.Scene(),obstacles:[]};
const buy=k=>ctx.hmAcquire(house,goods,items,wallet,bag,id=>id==='wood'?3:0,k,true);
const snapshot=()=>JSON.stringify([wallet,bag,house,e.snapshot(),e.packed]);
let before=snapshot();assert.equal(buy('table'),'reserved');assert.equal(snapshot(),before);
assert.equal(buy('reading'),'');assert.deepEqual(bag,{wood:3,stone:0});
assert.equal(buy('velvet'),'');assert.equal(buy('velvet'),'');assert.equal(wallet.coins,0);
assert.deepEqual([...house.decor],['reading#1','velvet#2','velvet#3']);assert(ctx.hmHouseValid(house));
before=snapshot();assert.equal(buy('mat'),'coins');assert.equal(buy('mug'),'short');assert.equal(snapshot(),before);
wallet.coins=1000;
while(ctx.hmStock(house,goods).length<80)assert.equal(buy('mat'),'');
before=snapshot();assert.equal(buy('velvet'),'full');assert.equal(snapshot(),before);
function place(key,x,z,turn=0){
 const o=e.begin(key,room);assert(e.adjust(o,room,x,z,turn),key);e.finish(o,room,false);return o;
}
place('bed',-1.1,-1.1);
for(const k of ['mat','table','reading#1','pendant#4'])place(k,0,-1.1);
place('tide#5',0,-.275);
assert.equal(items.get('reading#1').on,'table');assert.equal(room.obstacles.length,2);
for(const key of ['mat#6','velvet#2','pendant#7','tide#8','mug']){
 const o=e.begin(key,room);assert(!e.adjust(o,room,0,key==='tide#8'?-.275:-1.1),key);e.finish(o,room,true);
}
const clock=e.begin('tide#5',room);
assert(!e.adjust(clock,room,2,-.275));assert(e.adjust(clock,room,0,-.275,1));
assert(e.adjust(clock,room,0,-.275,1));assert.equal(clock.turn,3);
assert(!ctx.hmWallFits({...clock,turn:2,x:2.2},room));
assert(e.adjust(clock,room,-2,-.275,-1));assert.equal(clock.turn,1);
e.finish(clock,room,true);
place('table',1.65,-1.1,1);
assert.equal(items.get('reading#1').x,3*.55);assert.equal(items.get('pendant#4').x,0);
items.get('reading#1').off=true;
before=snapshot();assert(!e.stow(room,'table',1));assert.equal(snapshot(),before);
assert(e.stow(room,'table',2));assert.equal(e.packed.length,1);
const record=JSON.parse(JSON.stringify({pieces:e.snapshot(),packed:e.packed}));
e.restore(record.pieces,6,record.packed);e.sync(room);
const group=e.begin('table',room);
assert.equal(room.scene.getObjectByName('halo').visible,false,'Stored lamp preview preserves the off switch');
e.finish(group,room,true);assert.equal(e.packed.length,1);
place('table',2.2,-1.1);assert.equal(items.get('reading#1').x,2.2);assert.equal(e.packed.length,0);
e.undo(room);assert.equal(e.packed.length,1);place('reading#1',1.1,0);assert(!e.packed.length);
console.log('Five layers, three visible walls, reserved quest stock, full storage, copies, groups and undo passed');
// Pick each layer independently, commit a move and undo. The rug and light
// above a table must stay put when the table carries its own lamp away.
e.undo(room);e.undo(room);
for(const [id,x,z,turn] of [['mat',1.65,1.1,0],['reading#1',1.65,0,0],['pendant#4',0,0,0],['tide#5',0,.275,1],['table',.55,-1.1,0]]){
 const original=snapshot(),rest=e.snapshot().filter(o=>o.key!==id&&o.on!==id);
 const held=e.begin(id,room);
 assert(e.adjust(held,room,x,z,turn),id);e.finish(held,room,false);
 assert.notEqual(snapshot(),original);
 assert.deepEqual(e.snapshot().filter(o=>o.key!==id&&o.on!==id),rest);
 e.undo(room);assert.equal(snapshot(),original);
}
console.log('Every layer moves independently and restores exactly');
// The wall warning must survive glass and curtain geometry. Reusing the
// same plate in a subsequent floor edit must restore ordinary depth testing.
const wall=e.begin('tide#5',room),plate=room.scene.children.find(m=>m.renderOrder===2);
for(const [x,spin,valid] of [[2.2,0,false],[0,1,true],[0,1,true],[2.2,1,false]]){
 assert.equal(e.adjust(wall,room,x,-.275,spin),valid);
 assert.equal(plate.material.depthTest,valid);
}
e.finish(wall,room,true);
const seat=e.begin('velvet#2',room);
assert(plate.material.depthTest);e.finish(seat,room,true);
// Copies must have independent switches. Static pools need no new buffer upload.
ctx.gfxLow=true;ctx.dayFrac=()=>.25;ctx.campTextiles=()=>({spot:null});
const lamps=new Map();
for(const x of [0,1.1]){
 const o=ctx.hmSnap({key:'reading#'+(lamps.size+1),turn:0,mesh:ctx.hmBuild(null,'reading')},x,0,6,6);
 lamps.set(o.key,o);
}
const tick=()=>ctx.hmTickDecor(room,lamps,null,true);
tick();assert.equal(room.pools.pool.count,2);assert(!room.decorLight);
const version=room.pools.pool.instanceMatrix.version;tick();assert.equal(room.pools.pool.instanceMatrix.version,version);
lamps.get('reading#1').off=true;tick();assert.equal(room.pools.pool.count,1);
for(const o of lamps.values())assert.equal(o.mesh.getObjectByName('lit').visible,!o.off);
ctx.gfxLow=false;tick();assert(room.decorLight.intensity>0);
assert(room.scene.userData.lamplight);
lamps.get('reading#2').off=true;tick();assert(!room.scene.userData.lamplight&&!room.pools.pool.visible&&!room.decorLight.intensity);
console.log('Packed lamp, separate switches, cached pools and Low light budget passed');
// A fire on the edge, or facing a wall, keeps its glow and its light in the room.
for(const kind of ['hearth','ember','chandelier','light'])for(const gfxLow of [true,false])for(let turn=0;turn<4;turn++)for(const x of [-9,0,9])for(const z of [-9,0,9]){
 const mesh=new T.Group();for(const n of ['halo','lit','unlit']){const g=new T.Group();g.name=n;mesh.add(g);}
 const o=ctx.hmSnap({key:kind,turn,mesh},x,z,6,6),only=new Map([[kind,o]]),say=[kind,turn,x,z].join();
 ctx.gfxLow=gfxLow;room.poolsDirty=true;if(room.decorLight)room.decorLight.intensity=0;
 ctx.hmTickDecor(room,only,null,false);
 const {pool}=room.pools,m=pool.instanceMatrix.array;
 for(let i=0;i<pool.count;i++){
  const size=m[i*16];assert(size>0,say+' pool '+size);
  assert(Math.abs(m[i*16+12])+size/2<room.w+.01&&Math.abs(m[i*16+14])+size/2<room.d+.01,say+' pool outside');
 }
 if(!gfxLow){const p=room.decorLight.position;assert(room.decorLight.intensity>0&&Math.abs(p.x)<room.w&&Math.abs(p.z)<room.d,say+' light outside '+[p.x,p.z]);}
}
console.log('Fires keep their glow inside the room, on every edge and turn');
