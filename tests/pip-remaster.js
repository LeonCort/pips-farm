// Run with node tests/pip-remaster.js. Exercise the shipping mesh builders
// with Three.js, without creating a WebGL context or reading a player save.
const fs = require('node:fs'), vm = require('node:vm'), assert = require('node:assert/strict');
const T = require('../three.min.js');
const read = name => fs.readFileSync(__dirname + '/../src/engine/' + name + '.js', 'utf8');
const env = {
  T, window: {}, setTimeout() {}, buildAvatar() {},
  document: {
    createElement: () => ({ style: {}, addEventListener() {}, querySelectorAll: () => [],
      getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), fillRect() {} }) }),
    getElementById() {}
  },
  ink: new T.MeshBasicMaterial(), pb: new T.Group(), limbs: [], eyes: [],
  av: { skin: 1, hc: 1, hs: 6, ts: 0, bs: 0, bc: 0, sh: 0, ss: 1, sc: 0 },
  NO_BASKET: true, reduced: false, dressing: false, riding: () => false, time: 1
};
const code = read('base').match(/const AVO = [^;]+;/)[0] + read('core').match(/const PAL = [^;]+;/)[0] +
  read('pip2').replace('if (PIP2.v) buildPip2();\np2Chips', 'p2FeltMat = new T.MeshBasicMaterial(); buildPip2();\np2Chips');
vm.runInNewContext(code + '\nObject.assign(this,{PIP2,buildPip2,pip2Rain,p2Count,p2Balance});', env);
const { pb, PIP2, av } = env;
function build(v) {
  PIP2.v = v;
  env.buildPip2();
  const R = { parts: [], hair: [] };
  assert(env.pip2Rain(R));
  assert.equal(env.eyes.length, 2);
  assert.equal(env.limbs.length, 4);
  assert.equal(pb.userData.head, PIP2.refs.hg);
  return [false, true].map(on => {
    R.parts.forEach(m => m.visible = on);
    R.hair.forEach(m => m.visible = !on);
    assert.equal(PIP2.refs.torso.visible, !on);
    if (PIP2.refs.top) assert.equal(PIP2.refs.top.visible, !on);
    env.p2Count();
    return PIP2.cost;
  });
}
assert.equal(PIP2.v, 2);
const baseline = build(4), film = build(2);
console.log({ baseline, film });
assert.equal(film[0].meshes, baseline[0].meshes);
assert.equal(film[1].meshes, baseline[1].meshes);
pb.rotation.z = .05;
env.p2Balance(1/60, true);
env.p2Balance(1/60, false);
assert(pb.rotation.z > 0 && pb.rotation.z < .05);
assert(PIP2.refs.hg.rotation.z < 0);
for (const flag of ['reduced', 'sleep', 'dressing', 'work', 'riding']) {
  env[flag] = flag === 'riding' ? () => true : true;
  PIP2.refs.hg.rotation.z = .1;
  env.p2Balance(1/60, false);
  assert.equal(PIP2.refs.hg.rotation.z, 0);
  env[flag] = flag === 'riding' ? () => false : false;
}
build(1); build(3);
for (let i = 0; i < 189; i++) {
  Object.assign(av, { hs: i%7, ts: Math.floor(i/7)%3, bs: Math.floor(i/21)%3, ss: Math.floor(i/63),
    hc: i%8, skin: i%5, sh: i%8, bc: i%7, sc: i%7 });
  if (i%2) delete env.NO_BASKET;
  else env.NO_BASKET = true;
  const before = { ...av };
  build(2);
  assert.deepEqual(av, before);
  pb.traverse(o => {
    if (o.isMesh) for (const attr of Object.values(o.geometry.attributes)) {
      assert(attr.array.every(Number.isFinite), 'Invalid geometry for ' + JSON.stringify(av));
    }
  });
}
console.log('189 outfits passed, including rain gear and alternating carrying frames');

// Exercise the island hooks on the same real mesh builders. Use separate gear
// and wardrobe states so the walking pose can never leak into a tool action.
Object.assign(env, {ISL:{}, WEAR:{pip:{}}, state:{isle:{tools:{}}}, pip:new T.Group(),
  GO:{}, HR:{}, SL:{}, SCO:{}, pipWalk:0, riding2:()=>false, ferryBusy:()=>false, enSleep:false});
vm.runInNewContext(fs.readFileSync(__dirname+'/../src/isle/stride.js','utf8'),env);
for (let i=0;i<21;i++) {
  Object.assign(av,{ts:i%3,hs:i%7,ss:i%3,bs:Math.floor(i/3)%3});
  const costs=build(2),r=PIP2.refs;
  r.torso.visible=true;
  const hat=r.top?.geometry.attributes.position;
  const fixed=hat?.array.slice();
  const arm=r.arms[0].geometry.attributes.position,rest=arm.array.slice();
  env.state.isle.tools.bag=false;
  env.strideStep(1/60,true);
  assert(!r.pack.group.visible);
  env.state.isle.tools.bag=true;
  for(let k=1;k<=12;k++) {
    env.pipWalk=k/24;
    env.strideStep(1/24,true);
    assert(arm.array.every(Number.isFinite));
  }
  assert(r.pack.group.visible && r.pack.bag.position.length()>0);
  assert(!rest.every((x,k)=>x===arm.array[k]));
  if(hat) assert.deepEqual(hat.array,fixed);
  env.work=true;
  env.strideStep(.016,false);
  assert.deepEqual(arm.array,rest);
  env.work=false;
  if(!i)console.log('Island outfit',costs);
}
console.log('Island stride, pack unlock, fixed hats and work transitions passed');
