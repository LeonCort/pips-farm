// Per-piece finishes keep the original mesh count, snow and comparison mode.
const T=require('../three.min.js'),fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const read=f=>fs.readFileSync(__dirname+'/../src/'+f+'.js','utf8');
const clip=(file,a,b)=>{const s=read(file),i=s.indexOf(a),j=s.indexOf(b,i);assert(i>=0&&j>i);return s.slice(i,j);};
const src=[read('engine/core').match(/^function hash.*$/m)[0],
  clip('engine/scene','const MAT =','function part('),
  clip('engine/kit','function merged(','/* at(x'),
  ...['foundation','surfaces','finishes'].map(f=>read('isle/'+f)),
  clip('isle/props','function prBox(','function propBoat('),
  clip('isle/look','function kitStone(','function kitFlame('),
  'Object.assign(this,{MAT,islandProfiles,islandFinishIds,islandFilm});'].join('\n');
for(const search of ['','?finish=previous','?render=classic']){
  const ctx={T,URLSearchParams,location:{search},clamp:T.MathUtils.clamp,shadeY:c=>new T.Color(c)};
  vm.runInNewContext(src,ctx);
  const a=new T.Group(),lid=new T.Group(),parts=[];
  ctx.propChest(a,lid);
  assert.equal(a.children.length,2);assert.equal(lid.children.length,1);
  ctx.kitStone(parts,1,.3,1,0,0,0,21);
  ctx.kitPlanks(parts,1,1,1,.3,22);
  ctx.kitRoof(parts,1.3,1.3,1.3,.7,23);
  const house=ctx.islandMix(parts,'wood',a);
  if(search){
    assert.equal(house.material,ctx.MAT);assert.equal(ctx.MAT.roughness,.92);
    assert(!house.geometry.attributes.coat);continue;
  }
  const check=(mesh,kinds)=>{
    const g=mesh.geometry.attributes;
    assert.equal(mesh.material,ctx.islandMixed());
    assert.equal(g.coat.count,g.position.count);
    assert.equal(g.coat.itemSize,1);
    assert(g.uv.array.every(Number.isFinite));
    const names=new Set(Array.from(g.coat.array,i=>ctx.islandFinishIds[i]));
    for(const k of kinds)assert(names.has(k),k);
  };
  check(house,['stone','boards','shingle']);
  check(a.children[0],['cloth','wood']);check(lid.children[0],['brass','metal','wood']);
  const p=ctx.islandProfiles;
  assert(p.stone.gloss>p.cloth.gloss && p.rope.absorb===p.cloth.absorb);
  assert(p.brass.metal>p.wood.metal && p.bark.rough>p.boards.rough);
  const sh={...T.ShaderLib.standard,uniforms:{}};
  const maps=T.ShaderChunk.normal_fragment_maps;
  T.ShaderChunk.normal_fragment_maps+='\n// snow sentinel';
  try {house.material.onBeforeCompile(sh);} finally {T.ShaderChunk.normal_fragment_maps=maps;}
  assert(sh.fragmentShader.includes('snow sentinel'));
  assert.equal(sh.uniforms.uFinishes.value.length,ctx.islandFinishIds.length*2);
  ctx.islandWeather(1,true);assert.deepEqual(sh.uniforms.uFinishFilm.value.toArray(),[1,1]);
  ctx.islandWeather(0,false);assert.deepEqual(sh.uniforms.uFinishFilm.value.toArray(),[0,0]);
  assert.throws(()=>ctx.islandDress(new T.BoxGeometry().toNonIndexed(),[new T.BoxGeometry()],'missing'),/Unknown/);
}
console.log('Island finish inheritance, mixed meshes, weather, snow and comparison passed');
