// Run with node tests/island-render.js. No browser, saves or audio required.
const fs=require('node:fs'), vm=require('node:vm'), assert=require('node:assert/strict');
const T=require('../three.min.js');
const src=fs.readFileSync(__dirname+'/../src/isle/cinema.js','utf8');
const env={T,islandCinema:false,CURVE:{u:{origin:{value:new T.Vector3()}}},
  clamp:(v,a,b)=>Math.max(a,Math.min(v,b)),curveDrop:(x,z)=>.0135*z*z};
vm.runInNewContext(src,env);
const base=new T.PlaneGeometry(124,140,200,220).rotateX(-Math.PI/2).toNonIndexed();
const view=env.islandTiles(base), p=base.attributes.position;
const cam=new T.PerspectiveCamera(36,1.5,.5,300), v=new T.Vector3();
for(const [x,z] of [[0,0],[6,5],[-40,-27],[48,39]]) {
  cam.position.set(x,10,z+9);cam.lookAt(x,0,z);cam.updateMatrixWorld();
  const frustum=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
  const g=view(frustum), n=g.drawRange.count;
  assert.equal(base.index,null);
  assert.equal(g.attributes.position,p);
  assert(n>0 && n<p.count);
  const included=new Set(g.index.array.subarray(0,n));
  for(let i=0;i<p.count;i++) {
    v.fromBufferAttribute(p,i); v.y-=env.curveDrop(v.x,v.z);
    if(frustum.containsPoint(v)) assert(included.has(i),'visible surface vertex dropped');
  }
  const version=g.index.version;
  view(frustum);
  assert.equal(g.index.version,version,'stationary camera reuploaded indices');
}
console.log('Curved terrain visibility and shared geometry passed');

// A seed culled outdoors must return on approach, including after a mask edit.
const focus=new T.Vector3(), mask=new Uint8Array(32*32*4).fill(255);
const GR={L:34,u:{uGFocus:{value:focus},uGFade:{value:new T.Vector2(12,16)}},
  tex:{image:{data:mask},version:1}};
Object.assign(env,{islandSpecial:(mat,name)=>{assert.equal(name,'grass');return mat;},GR,GRX0:-16,GRZ0:-16,GRW:32,GRH:32,fxWorld(){},grBuild(){
  const geometry=new T.InstancedBufferGeometry();
  geometry.setAttribute('aI',new T.InstancedBufferAttribute(new Float32Array([
    0,0,0,1, 3,0,0,1, 10,0,0,1, 10,0,.05,1]),4));
  GR.mesh={geometry,visible:true,material:{onBeforeCompile(){}}};
}});
env.islandGrassSetup(); GR.W=GR.H=32;
env.grBuild(32);env.fxWorld(0);
const grass=GR.mesh.geometry;
assert.equal(grass.instanceCount,2);
assert.equal(grass.attributes.aI.getX(0),3);
assert(grass.attributes.aI.getZ(1)>0);
focus.x=7;env.fxWorld(0);
assert.equal(grass.instanceCount,3);
mask.fill(0); GR.tex.version++;env.fxWorld(0);
assert.equal(grass.instanceCount,0);
mask.fill(255); GR.tex.version++;env.fxWorld(0);
assert.equal(grass.instanceCount,3);
console.log('Grass distance, plaza exclusion and regrowth passed');

// Compile the real engine clump hook so a renamed shader token cannot silently
// disconnect the terrain palette, trail coordinates or wind from the blades.
const rays=fs.readFileSync(__dirname+'/../src/engine/rays.js','utf8');
const ctx={...env,sc:new T.Scene(),HERE:'isle',GU:{mask:{},det:{}},
  hash:()=>.4,GR:{L:17,W:16,H:16,push:[]},GR_SIZES:{17:[5.2,7.8]}};
vm.runInNewContext(rays.slice(rays.indexOf('function grClump('),rays.indexOf('function grMask(')),ctx);
vm.runInNewContext(src,ctx);
ctx.islandGrassSetup();ctx.grBuild(1);
const shader={uniforms:{},vertexShader:T.ShaderLib.lambert.vertexShader,fragmentShader:T.ShaderLib.lambert.fragmentShader};
ctx.GR.mesh.material.onBeforeCompile(shader);
assert.equal(ctx.GR.mesh.geometry.index.count,27);
for(const token of ['meadowUV(guv,patchPaint)','meadowTrail(gmk.rg)','meadowTint(growth)','meadowCrest(groot)','1.08*crest'])
  assert(shader.vertexShader.includes(token),token);
assert(!shader.vertexShader.includes('patchHeight'));
console.log('Meadow palette, trail, wind and triangle budget passed');
