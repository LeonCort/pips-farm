/* Island rock pass, 2026-12-14. Geometry and water state without a browser. */
const assert = require('assert'), fs = require('fs'), vm = require('vm'), T = require('../three.min.js');
const read = f => fs.readFileSync(__dirname + '/../src/' + f + '.js', 'utf8');
const env = { T, location:{search:''}, URLSearchParams, CV:{water:new T.Mesh(), spires:new T.Group(),
  hint:{},pit:new T.Group(), glint:new T.Group(),drain:0}, mineS:()=>({lake:0}) };
const cave = read('isle/cave');
vm.createContext(env);
const run = s => vm.runInContext(s,env);
run(read('engine/core').match(/^function hash.*$/m)[0] + '\n' + read('isle/stone') + '\n' +
  cave.match(/^const MINE_LAKE = .*$/m)[0] + '\n' + cave.match(/function mineLake\(\) \{[^]*?\n\}/)[0]);
for (const shore of [false,true]) for (let seed=0; seed<100; seed++) {
  const geo = env.stoneForm(1,seed,shore), p = geo.attributes.position, edges = new Map();
  assert.equal(p.count,shore ? 300 : 240);
  assert.deepStrictEqual(p.array,env.stoneForm(1,seed,shore).attributes.position.array);
  const point = i => new T.Vector3().fromBufferAttribute(p,i);
  for (let i=0; i<p.count; i+=3) {
    const tri = new T.Triangle(point(i),point(i+1),point(i+2));
    assert(tri.getArea() > .0001);
    assert(tri.getNormal(new T.Vector3()).dot(tri.getMidpoint(new T.Vector3()))>0);
    for(let j=0;j<3;j++) {
      const key = [point(i+j).toArray().join(),point(i+(j+1)%3).toArray().join()].sort().join('/');
      edges.set(key,(edges.get(key)||0)+1);
    }
  }
  for(const n of edges.values()) assert.equal(n,2);
}
const src = run('stoneLake'), K = run('MINE_LAKE');
for (const d of [0,.25,.5,.75,1]) {
  env.CV.drain=d; env.mineLake();
  const pos = src.uStonePool.value;
  assert.equal(pos.x,K.x); assert.equal(pos.z,K.z); assert.equal(pos.y,env.CV.water.position.y);
  assert.equal(pos.w,K.r*env.CV.water.scale.x); assert.equal(src.uStoneGain.value,1-d*d*(3-2*d));
}
console.log('200 closed rocks and five lake levels passed');

// Both water sources share the stone profile while their uniforms stay independent.
env.islandCoats=true;
env.islandProfiles={stone:{saturatedRough:.213}};
for(const name of ['stoneLake','stoneFall']){
  const sh={uniforms:{},fragmentShader:T.ShaderLib.standard.fragmentShader};
  const source=run(name);
  env.stoneDamp(sh,source);
  assert.strictEqual(sh.uniforms.uStonePool,source.uStonePool);
  assert(sh.fragmentShader.includes('min(0.213,roughnessFactor)'));
  assert(sh.fragmentShader.includes('uGrotLv > .5'));
}
assert.notStrictEqual(run('stoneLake').uStonePool,run('stoneFall').uStonePool);
assert.throws(()=>env.stoneDamp({fragmentShader:''},src),/shader changed/);
