// Performance regression checks for the December Island pass. Run with node tests/phase1.js.
const fs=require('fs'), vm=require('vm'), assert=require('node:assert/strict'), T=require('../three.min.js');
const read=f=>fs.readFileSync(__dirname+'/../src/'+f+'.js','utf8');
const env={T,islandCinema:false,cam:new T.PerspectiveCamera(36,4/3,.5,300),inCave:false,
  fxFrame(){},FX:{},fxRays:{fragmentShader:''},sky:{},curveDrop:(x,z)=>.0135*z*z,
  ground:new T.Mesh(new T.PlaneGeometry()),water:new T.Mesh(new T.PlaneGeometry()),
  SNX:{u:{uSnow:{value:0}},W:8,map:new Uint8Array(256),box:new T.Vector4(-4,-4,8,8),tex:{}},
  AREAS:[],drawSdf:()=>-1,LOOK:{all:[],feet:[]},areaAt:()=>({id:'w',biome:'snow'}),HAS:{},mons:()=>({}),hollowWarm:()=>0,
  GR:{W:2,H:2,eventMask:true,tex:new T.DataTexture(new Uint8Array(16),2,2)},
  GRX0:-1,GRZ0:-1,GRW:2,GRH:2,HOUSE:{x:50,z:50},isleD:()=>0,smoothstep:()=>0,
  clamp:(x,a,b)=>Math.max(a,Math.min(x,b)),sc:new T.Scene(),hash:()=>0,PAL:{ochre:1,accent:2,seaShallow:3}};
const run=s=>vm.runInNewContext(s,env);
run(read('isle/cinema'));
const chunk={lights_fragment_begin:T.ShaderChunk.lights_fragment_begin};
env.islandPointLights(chunk);
assert.match(chunk.lights_fragment_begin,/if \( directLight.visible \) \{ RE_Direct/);
assert.throws(()=>env.islandPointLights({lights_fragment_begin:''}));
const snow=read('isle/snowfx');
run(snow.slice(snow.indexOf('const snxBounds'),snow.indexOf('function snxAt')));
env.islandRenderSetup();
function frame(x,want) {
  env.cam.position.set(x,8,10); env.cam.lookAt(x,0,0); env.fxFrame(.016);
  assert.equal(env.SNX.u.uSnow.value,want);
}
env.snxMap(); frame(0,0);
env.HAS.w=true; env.snxMap(); frame(0,1); frame(80,0); frame(0,1);
env.inCave=true; frame(0,0);
const rays=read('engine/rays');
env.ground.geometry.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(12).fill(1),3));
run(rays.slice(rays.indexOf('function grMask()'),rays.indexOf('function grPushers()')));
const tick=run('(dt)=>{'+rays.slice(rays.indexOf('GR.t -= dt'),rays.indexOf('const u = GR.u; u.uGFocus'))+'}');
const initial=env.GR.tex.version;
tick(.016); const acc=env.GR.acc; assert.equal(env.GR.tex.version-initial,1);
tick(60); assert.equal(env.GR.tex.version-initial,1);
env.snxMap(); env.snxMap(); tick(.016); assert.equal(env.GR.tex.version-initial,2); assert.equal(env.GR.acc,acc);
env.GR.eventMask=false; env.GR.t=0; tick(.016); tick(11); assert.equal(env.GR.tex.version-initial,4);
const fx=read('engine/fx');
run(fx.slice(fx.indexOf('const pops'),fx.indexOf('/* guide arrow')));
env.pop([0,0]); env.pop([1,1]);
assert.equal(env.sc.children.length,20);
assert.equal(new Set(env.sc.children.map(m=>m.geometry)).size,1);
assert.equal(new Set(env.sc.children.map(m=>m.material)).size,3);
console.log('Point light guard, snow visibility, grass scheduling and particle reuse passed');
