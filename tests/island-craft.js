// Exercise the real procedural models without running the world or audio.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const T=require('../three.min.js');
const read=f=>fs.readFileSync(__dirname+'/../src/'+f+'.js','utf8');
const clip=(s,a,b)=>{const i=s.indexOf(a), j=s.indexOf(b,i);assert(i>=0&&j>i,a);return s.slice(i,j)};
const props=read('isle/props'),ctx={T,URLSearchParams,location:{search:''},
  document:{createElement:()=>({getContext:()=>new Proxy({},{get:()=>()=>{}})})},
  MAT:new T.MeshStandardMaterial({vertexColors:true}),hash:()=>.4,clamp:(v,a,b)=>Math.max(a,Math.min(v,b)),
  jit:g=>g,tone:c=>new T.Color(c),shadeY:c=>new T.Color(c)};
const source=[read('isle/foundation'),read('isle/surfaces'),read('isle/craft'),
  clip(read('engine/kit'),'function merged(','/* at(x'),
  clip(props,'function prBox(','/* ----- the treasure'),
  clip(props,'function propTent(','/* ---------- nature'),
  'function fac(g,c){return g.index?g.toNonIndexed():g;}'].join('\n');
vm.runInNewContext(source,ctx);
let print;
for(const big of [false,true,false]){
  const t=new T.Group();
  ctx.propTent(t,big?1.18:.98,.8,big?1.7:1.4,big);
  assert.equal(t.children.length,2);
  const cloth=t.children.find(m=>m.geometry.attributes.printUV);
  assert(cloth);
  if(print)assert.equal(print,cloth.material);
  print=cloth.material;
  for(const m of t.children)for(const a of Object.values(m.geometry.attributes))
    assert(a.array.every(Number.isFinite));
}
const sh={...T.ShaderLib.standard,uniforms:{}};
print.onBeforeCompile(sh);
assert(sh.uniforms.campInk && sh.uniforms.islandRelief);
assert(sh.fragmentShader.includes('texture2D(campInk,vPrint)'));
const cloth=[],wood=[],metal=[];
ctx.craftAwning(cloth,wood,metal);
for(const g of cloth){g.computeBoundingBox();assert(g.boundingBox.min.y>1.445);}
for(const side of [-1,1])assert(ctx.craftShingle(.2,.3,side).attributes.position.array.every(Number.isFinite));
console.log('Tent rebuilds, shared print, noticeboard clearance and shingles passed');
