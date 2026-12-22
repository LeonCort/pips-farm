// Cottage loan, overnight cutover, storage and expanded-grid regressions.
const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm');
const T=require('../three.min.js'),ctx=vm.createContext({T,atob});
vm.runInContext(['decor','rooms','cottage-models','cottage','home'].map(n=>fs.readFileSync('src/isle/terrain-'+n+'.js','utf8')).join('\n')+
  '\nhmBuild=()=>new T.Group();hmMarks=()=>({grid:null,pad:null,top:null});',ctx);
let s=ctx.hmHouse(),w={day:5,coins:7,lesson:3};
const act=a=>ctx.hmProject(s,w,a);
assert(!act('order'));w.lesson=4;assert(act('order'));assert(!act('order'));assert(!act('dawn'));
assert(ctx.hmHouseValid(s));assert(!ctx.hmHouseValid({...s,balance:1}));
s=JSON.parse(JSON.stringify(s));w.day++;assert(act('dawn'));assert(!act('dawn'));
assert.equal(s.balance,24);assert.equal(w.coins,7);assert(!act('order'));
assert(act('pay'));assert(act('pay'));assert(!act('pay'));assert.equal(s.balance,17);
w.coins=21;while(act('pay')){}assert.equal(w.coins,4);assert.equal(s.balance,0);
const room={tiles:6,w:3.38,d:3.42,porch:{half:1.04},scene:new T.Scene(),obstacles:[]},items=new Map();
const e=ctx.hmEditor(null,items,{x:0,z:1.5});
for(const k of ['bed','table','mug']){
 const o=e.begin(k,room);assert(e.valid(o));e.finish(o,room,false);
}
const t=e.begin('table',room);
assert(!e.adjust(t,room,0,2.75));assert(e.adjust(t,room,2.75,-2.75));e.finish(t,room,false);
const saved=e.snapshot();e.restore(saved,6);e.sync(room);
assert.equal(items.get('mug').x,2.75);assert.equal(items.get('mug').gz,-6);
assert(!e.stow(room,'bed',80));assert(!e.stow(room,'table',1));assert(e.stow(room,'table',2));
assert.equal(items.size,1);e.undo(room);assert.deepEqual(e.snapshot(),saved);
console.log('Overnight order, installments, expanded placement, grouped storage and undo passed');

// The whole shell must fit the back three rows of the reserved plot. Measure the actual builder.
vm.runInContext('const box=(...a)=>new T.BoxGeometry(...a),cyl=(...a)=>new T.CylinderGeometry(...a),campFabrics=["#eee"];'+
  fs.readFileSync('src/isle/terrain-housing.js','utf8').split('function homePart(')[0],ctx);
const shelter=new T.Group();shelter.scale.setScalar(1.5);
const plan={pipShelter:shelter,homes:[{owner:'pip',colour:0}]};
const modelCraft=build=>{
 const root=new T.Group(),add=g=>root.add(new T.Mesh(g));
 build(add,(x,y,z,w,h,d)=>add(new T.IcosahedronGeometry(1,1).scale(w,h,d).translate(x,y,z)));
 return root;
};
ctx.hmExterior(plan,modelCraft,s);
const bounds=new T.Box3().setFromObject(shelter);
const inPlot=({min,max})=>assert(min.x>=-2.75&&max.x<=2.75&&min.z>=-1.65&&max.z<=2.35,JSON.stringify([min,max]));
inPlot(bounds);
console.log('Cottage fits the reserved plot');

ctx.hmExterior(plan,null,ctx.hmHouse());
assert(!shelter.children.at(-1).visible);assert.equal(shelter.scale.x,1.5);
ctx.hmExterior(plan,null,s);assert.equal(shelter.children.length,1);assert(shelter.children[0].visible);

// A light switch only tints the horizon. Repainting it as night at sunrise
// would contradict the island clock and the morning greeting.
let hour=.26,wet=false;
const fake=new Proxy({createLinearGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]||(()=>{})});
Object.assign(ctx,{document:{createElement:()=>({getContext:()=>fake})},raining:()=>wet,dayFrac:()=>hour,mergeUV:()=>new T.BufferGeometry()});
const scene=new T.Scene(),sky=ctx.hmDaylight(scene,3.38,3.42,s);
const [pane,sun]=scene.children;
sky(false);assert(sun.visible);
const version=pane.material.map.version;
s.dim=true;sky(false);assert(!sun.visible);assert.equal(pane.material.map.version,version);
s.dim=false;sky(true);assert(!sun.visible);wet=true;sky(false);assert(!sun.visible);
wet=false;hour=.82;sky(false);assert(!sun.visible);
s.dim=true;const dark=pane.material.map.version;hour=.26;sky(false);
assert(pane.material.map.version>dark);assert(!sun.visible);
console.log('Clock, switch, rain, sleeping dimmed and editor light checks passed');

// Leon, 2026-12-21: every upgrade must show from the path. Compare what the
// walking camera sees: how wide the walls are, how high the roof goes on each
// side, and how much is built. The house may grow but never shrink.
const seen=[];
for(let level=1;level<=7;level++){
 const model=ctx.hmCottageModel(plan,modelCraft,{level,style:level>=4?1:0,roof:2});
 inPlot(new T.Box3().setFromObject(model));
 model.updateMatrixWorld(true);
 const high={left:0,middle:0,right:0},at=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3();let corners=0,size=0;
 model.traverse(o=>{
  if(!o.isMesh)return;
  const {index,attributes:{position:p}}=o.geometry,n=index?index.count:p.count,q=k=>index?index.getX(k):k;corners+=n;
  for(let i=0;i<n;i+=3){
   for(let k=0;k<3;k++){
    at.fromBufferAttribute(p,q(i+k)).applyMatrix4(o.matrixWorld);
    assert(Number.isFinite(at.x+at.y+at.z));
    const part=at.x<-1.75?'left':at.x>1.75?'right':'middle';high[part]=Math.max(high[part],at.y);
   }
   // Signed volume. A mirrored wing turned inside out would come out negative.
   at.fromBufferAttribute(p,q(i));a.fromBufferAttribute(p,q(i+1));b.fromBufferAttribute(p,q(i+2));size+=at.dot(a.cross(b));
  }
 });
 assert(size>0,'inside out at '+level);assert(corners/3<27000,'too heavy at '+level);
 const names=ctx.hmStagePieces(level).map(o=>o.join()).join(' ');
 for(const old of seen)assert.notEqual(old.names,names,'step '+level+' looks like an earlier one');
 seen.push({names,...high});
}
const grew=(level,part,by)=>assert(seen[level-1][part]>seen[level-2][part]+by,part+' did not grow at '+level);
grew(2,'middle',.2);grew(3,'left',.9);grew(3,'right',.9);grew(4,'left',.15);grew(5,'right',.15);grew(6,'middle',.15);
for(let i=1;i<seen.length;i++)for(const k of ['left','middle','right'])assert(seen[i][k]>=seen[i-1][k]-.02,k+' shrank at '+(i+1));
console.log('Every upgrade changes the silhouette and stays inside the plot');
