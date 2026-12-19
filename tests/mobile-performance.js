// Mobile pass regression: compare live clumps and root colours with the original
// window, including repeated ground, edits and changes of view distance.
const fs=require('fs'),assert=require('node:assert/strict');
const lab=fs.readFileSync('src/isle/terrain-lab.js','utf8'),cin=fs.readFileSync('src/isle/cinema.js','utf8');
const read=(src,name)=>src.slice(src.indexOf('function '+name+'(')).split('\n}')[0]+'\n}';
const n=34*34*32,seeds=new Float32Array(4*n);
let seed=2345;
for(let i=0;i<seeds.length;i++)seeds[i]=i%4===3?i>>2:(seed=Math.imul(seed,16807)>>>0)/4294967296*(i%4<2?34:1);
function setup(src,name){
 const attr=array=>({array,updateRange:{},setUsage(){}});
 const a=attr(seeds.slice()),r=attr(new Float32Array(n*4)),g={attributes:{aI:a,aRoot:r}};
 const focus={},fade={},GR={L:34,tex:{version:0,image:{}},mesh:{geometry:g,visible:true},u:{uGFocus:{value:focus},uGFade:{value:fade}}};
 let samples=0,edit=0;
 const update=Function('GR','T',read(src,name)+';return '+name)(GR,{} )((x,z,k,i)=>{
   samples++;
   if(Math.floor(x+z+edit)%3===0)return false;
   r.array[k*4]=x;r.array[k*4+1]=z;r.array[k*4+2]=edit;r.array[k*4+3]=i;
   return true;
 });
 return {get samples(){return samples;},run(x,z,y,change){
   focus.x=x;focus.z=z;fade.y=y;if(change){edit++;update.invalidate();}
   update();
   const roots=new Float32Array(n*4);
   for(let j=0;j<g.instanceCount*4;j+=4){
     const id=a.array[j+3]*4;
     assert.equal(id,r.array[j+3]);
     roots[id]=r.array[j];roots[id+1]=r.array[j+1];roots[id+2]=r.array[j+2];roots[id+3]=1;
   }
   return Buffer.from(roots.buffer);
 }};
}
const old=setup(cin,'islandGrassWindow'),next=setup(lab,'islandMovingGrass');
for(let i=0;i<360;i++){
 const args=[i*.41-58,Math.sin(i/23)*9+(i>250?55:0),[16,11,7.8][Math.floor(i/120)],i%97===0];
 assert(old.run(...args).equals(next.run(...args)),'mismatch at '+i);
}
console.log('360 grass windows matched. Root queries',old.samples,'to',next.samples);
assert(next.samples<old.samples*.3);
// Use the production scheduler with simulated display timestamps.
const frame=lab.slice(lab.indexOf('  function frameLab('),lab.indexOf('  if(window.__farmTest) window.__farmTest.terrain'));
for(const hz of [60,90,120,144,165])for(const cap of [20,30,60,120]){
 const run=Function('fpsCap','hz','let last=0,nextFrame=1000/fpsCap,count=0;const window={},district=null,requestAnimationFrame=()=>{},tick=()=>count++;'+frame+';for(let i=1;i<=hz*10;i++)frameLab(i*1000/hz);return count;');
 assert.equal(run(cap,hz),Math.min(cap,hz)*10);
}
console.log('60 through 165 Hz cadence passed');
// Replay partial index uploads. Visibility changes can move a material group
// without touching earlier ranges, or happen while the mesh isn't submitted.
const T=require('../three.min.js');
for(const [fixed,split] of [[true,false],[false,false],[true,true]]){
const size=fixed?6:10,source=new T.BufferGeometry(),points=[],indices=[];
for(let j=0;j<2;j++){
 source.addGroup(indices.length,30,j);
 for(let i=0;i<10;i++){
   const k=points.length/3;
   points.push(i*size,0,j,i*size+1,0,j,i*size,0,j+1);indices.push(k,k+1,k+2);
 }
}
source.setAttribute('position',new T.Float32BufferAttribute(points,3));source.setIndex(indices);
const render=Function('T','CURVE','curveDrop','clamp','islandStableSun',read(cin,'islandTiles')+';return islandTiles')(
 T,{u:{origin:{value:new T.Vector3()}}},()=>0,T.MathUtils.clamp,true)(source,fixed,0,split);
const gpu=new Uint16Array(indices.length);
let partial=0;
for(let step=0;step<80;step++){
 const visible=i=>i<step%11||i===8,shadow=i=>step%3===0&&(i===9||i===8||i===1);
 const view=test=>({intersectsBox:box=>test((box.min.x+(fixed?0:2))/size)});
 const geo=render(view(visible),view(shadow)),index=geo.index,range=index.updateRange;
 if(step%5===0)continue;
 if(range.count>0){
   if(range.offset>0)partial++;
   gpu.set(index.array.subarray(range.offset,range.offset+range.count),range.offset);
   range.count=-1;
 }
 const expected=indices.filter(id=>visible(Math.floor(id/3)%10)||shadow(Math.floor(id/3)%10));
 if(split){
   assert.equal(geo.drawRange.count,expected.length);
   for(const g of geo.groups){
     assert.equal(g.start,g.sunStart);assert.equal(g.count,g.sunCount);
     for(const [pass,test] of [['eye',visible],['sun',shadow]]){
       const start=g[pass+'Start'],count=g[pass+'Count'];
       const wanted=indices.filter(id=>Math.floor(id/30)===g.materialIndex && test(Math.floor(id/3)%10));
       assert.deepEqual([...gpu.slice(start,start+count)].sort((a,b)=>a-b),wanted);
     }
   }
   continue;
 }
 assert.deepEqual([...gpu.slice(0,geo.drawRange.count)],expected);
 assert.equal(geo.groups[1].start,expected.length/2);
}
assert(partial>0);
}
console.log('Partial terrain uploads matched including skipped submissions');

// A 120 preference means the highest supported setting on shared pages.
const scene=fs.readFileSync('src/engine/scene.js','utf8');
const readCap=Function('localStorage',scene.slice(scene.indexOf('const FPS_OPTS'),scene.indexOf('renderer.setPixelRatio'))+';return fpsCap;');
for(const [saved,want] of [[120,60],[60,60],[30,30],[20,20],[null,30]]){
 assert.equal(readCap({getItem:()=>saved}),want);
}
// Verify that clearing the root cache also refreshes stationary grass
// when the comparison route doesn't allocate the optional tile cache.
const refresh=Function('tile','col','update','let revision=-1;return ()=>{'+lab.match(/if\(revision!==col.version\).*$/m)[0]+'}');
for(const tile of [null,new Int32Array(2)]){
 let clears=0;
 const col={version:1},check=refresh(tile,col,{invalidate(){clears++;}});
 check();check();col.version++;check();
 assert.equal(clears,2);
}
console.log('Shared FPS preferences and seasonal grass refresh passed');

// Static beds must recover their exact transforms after the camera leaves,
// including a wide view, a hidden season and an empty selection.
const bed=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshBasicMaterial(),4);
for(const [i,x] of [2,12,3,-8].entries())bed.setMatrixAt(i,new T.Matrix4().makeTranslation(x,1,0));
const select=Function('T','CURVE','curveDrop','clamp',read(lab,'terrainBedView')+';return terrainBedView')(
 T,{u:{origin:{value:new T.Vector3()}}},(x,z)=>x*x*.01,T.MathUtils.clamp)(bed);
function checkBed(x,want){
 select(x==null?null:{intersectsBox:b=>b.min.x<=x && b.max.x>=x});
 const transforms=[];
 for(let i=0;i<bed.count;i++){
   const m=new T.Matrix4();bed.getMatrixAt(i,m);
   const v=m.elements[12];transforms.push(v);
   assert.deepEqual(m.elements,new T.Matrix4().makeTranslation(v,1,0).elements);
 }
 assert.deepEqual(transforms.sort((a,b)=>a-b),want);
}
checkBed(2,[2,3]);const version=bed.instanceMatrix.version;
checkBed(3,[2,3]);assert.equal(bed.instanceMatrix.version,version);
bed.visible=false;checkBed(21,[]);checkBed(-8,[-8]);assert.equal(bed.visible,false);
bed.visible=true;checkBed(null,[-8,2,3,12]);checkBed(12,[12]);
console.log('Static bed visibility and wide view passed');

// Exercise the real harbour placement and undo closures across view changes.
const harbour=fs.readFileSync('src/isle/terrain-harbour.js','utf8');
const clearPlants=Function('T','beds','const plan={};'+harbour.slice(harbour.indexOf('    function setPlant('),harbour.indexOf('    // Loose drifts'))+';return plan.clearPlants;')(T,[bed]);
function heights(x,want){
 select(x==null?null:{intersectsBox:b=>b.min.x<=x && b.max.x>=x});
 const rows=[];
 for(let i=0;i<bed.count;i++){
   const m=new T.Matrix4();bed.getMatrixAt(i,m);
   rows.push([m.elements[12],m.elements[13]]);
 }
 assert.deepEqual(rows.sort((a,b)=>a[0]-b[0]),want);
}
const undoTent=clearPlants(x=>x===12);
heights(12,[[12,-2]]);heights(-8,[[-8,1]]);heights(12,[[12,-2]]);
const undoTool=clearPlants(x=>x===3);
heights(null,[[-8,1],[2,1],[3,-2],[12,-2]]);
heights(2,[[2,1],[3,-2]]);undoTent();
heights(null,[[-8,1],[2,1],[3,-2],[12,1]]);
undoTool();checkBed(null,[-8,2,3,12]);
console.log('Harbour clear, offscreen edits, pan and undo passed');

// Real moving frusta must never lose a required triangle when cached ranges
// include a little extra ground. Include reversals and abrupt camera cuts.
{
 const source=new T.PlaneGeometry(120,120,60,60).rotateX(-Math.PI/2);
 source.addGroup(0,source.index.count,0);
 const render=Function('T','CURVE','curveDrop','clamp','islandStableSun',read(cin,'islandTiles')+';return islandTiles')(
   T,{u:{origin:{value:new T.Vector3()}}},()=>0,T.MathUtils.clamp,true)(source,true,0,true);
 function view(x,z,r){
   const cam=new T.OrthographicCamera(-r,r,r,-r,.1,60);
   cam.position.set(x,20,z);cam.up.set(0,0,-1);cam.lookAt(x,0,z);cam.updateMatrixWorld();
   return new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
 }
 const vertex=new T.Vector3();
 let uploads=0,last=-1;
 for(let i=0;i<180;i++){
   const x=12*Math.sin(i*.025)+(i>=90?30:0),z=5*Math.cos(i*.05);
   const eye=view(x,z,10),sun=view(x-4,z+3,20),geo=render(eye,sun),g=geo.groups[0];
   if(geo.index.version!==last){last=geo.index.version;uploads++;}
   for(const [pass,frustum] of [['eye',eye],['sun',sun]]){
     const start=g[pass+'Start'],end=start+g[pass+'Count'];
     const ids=new Set(geo.index.array.subarray(start,end));
     for(let k=0;k<source.attributes.position.count;k++){
       vertex.fromBufferAttribute(source.attributes.position,k);
       if(frustum.containsPoint(vertex))assert(ids.has(k),pass+' missed vertex '+k+' at '+i);
     }
   }
 }
 assert(uploads<90);
 console.log('Moving camera and shadow coverage passed,',uploads,'uploads in 180 frames');
}
