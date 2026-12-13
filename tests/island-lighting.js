// Run with node tests/island-lighting.js. Real Three.js materials, no WebGL.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const T=require('../three.min.js');
const read=name=>fs.readFileSync(__dirname+'/../src/isle/'+name+'.js','utf8');
const source=read('foundation')+'\n'+read('surfaces')+
  '\nObject.assign(this,{islandFinish,islandStudio,islandFinishes});';
for(const [mode,flags] of Object.entries({
  baseline:[0,0,0],classic:[0,0,0],light:[1,0,0],materials:[0,1,0],
  combined:[1,1,0],graded:[1,1,1],'':[1,1,1]})) {
  const ctx={T,URLSearchParams,location:{search:'?render='+mode},
    MAT:new T.MeshStandardMaterial({vertexColors:true}),hash:()=>.4,
    clamp:(n,a,b)=>Math.max(a,Math.min(n,b)),fxComp:{uniforms:{},fragmentShader:'if (uDbg > 0.5)'}};
  vm.runInNewContext(source,ctx);
  assert.deepEqual(Object.values(ctx.islandFinish).map(Number),flags);
  const keys=new Set();
  for(const kind of Object.keys(ctx.islandFinishes)) {
    const m=ctx.islandMaterial(kind), sh={uniforms:{},fragmentShader:T.ShaderLib.standard.fragmentShader};
    assert.equal(m,ctx.islandMaterial(kind));
    m.onBeforeCompile(sh);
    assert.equal(sh.uniforms.islandRelief.value,m.normalMap);
    assert.equal(sh.fragmentShader.includes('float relief='),!!flags[1]);
    assert.equal(sh.fragmentShader.includes('sqrt(max(diffuseColor.rgb'),!!flags[1] && kind==='cloth');
    keys.add(m.customProgramCacheKey());
  }
  if(flags[1]) assert.equal(keys.size,4);
  if(flags[2]) {
    ctx.islandGrade();
    assert.equal(ctx.fxComp.uniforms.uEvening,ctx.islandStudio.uEvening);
    assert(ctx.fxComp.fragmentShader.includes('uGrade>0.'));
  }
}
console.log('Island render switches, material reuse, shader keys and grading passed');
