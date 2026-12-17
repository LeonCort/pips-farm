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

// Exercise the actual weighted vertices, including touch-speed acceleration,
// a sharp turn, carrying a delivery, stopping and the low-motion handoff.
pb.scale.setScalar(.8);
const runRig=PIP2.refs;
const hands=env.limbs.filter(l=>l.arm);
function palm(l){
  const pos=l.g.children[0].geometry.attributes.position;
  let sum=0,count=0;
  for(let i=0;i<pos.count;i++)if(pos.getY(i)<-.07){
    sum+=pos.getZ(i);count++;
  }
  return sum/count;
}
for(const fps of [24,60]){
  runRig.cycle=runRig.speed=0;
  const dt=1/fps;
  let changes=0,previous;
  for(let i=0;i<fps*2;i++){
    env.pip.position.z+=3.6*dt;
    env.strideStep(dt,true);
    if(i>fps/2){
      if(previous!=null && previous!==runRig.contact)changes++;
      previous=runRig.contact;
      for(const l of hands)assert(palm(l)<-.12,'each hand trails independently');
      assert(runRig.torso.rotation.x>.26,'athletic forward lean');
    }
  }
  assert(changes>=6 && changes<=8,'footfalls follow ground distance '+changes);
  env.pip.rotation.y+=1;
  env.strideStep(dt,true);
  assert(runRig.bank>0);
  for(let i=0;i<fps;i++){
    env.pip.position.z+=3.6*dt;
    env.strideStep(dt,true,true);
  }
  assert(hands.every(l=>palm(l)>.09),'both hands in front when carrying');
  for(let i=0;i<fps;i++)env.strideStep(dt,false);
  assert(runRig.speed<.001 && Math.abs(runRig.bank)<.001);
  assert(Math.abs(runRig.torso.rotation.x-.022)<.001);
}
// Use the original hand vertices to check the moving grip in arm space.
const lead=hands.find(l=>l.g.position.x<0),verts=lead.g.children[0].geometry.attributes.position;
lead.bend(0,0,0);
const region=[];
for(let i=0;i<verts.count;i++)if(verts.getY(i)<-.368)region.push(i);
assert(region.length>10);
const point=new T.Vector3(),center=new T.Vector3(),grip=new T.Vector3();
function handCenter(){
  center.set(0,0,0);
  for(const i of region)center.add(point.fromBufferAttribute(verts,i));
  center.divideScalar(region.length);
  return center;
}
function checkGrip(tool,handle){
  handCenter();
  grip.set(0,-handle*tool.scale.y,0).applyQuaternion(tool.quaternion).add(tool.position);
  assert(grip.distanceTo(center)<.043,'handle misses palm '+grip.distanceTo(center));
}
for(const material of ['hand','axe','pick','sickle','boulder','log']){
  const gather=material==='boulder'?'pick':material==='log'?'axe':material;
  const tool=new T.Group();tool.scale.setScalar(1.35);lead.g.add(tool);
  const b={gather,n:{kind:material},contact:gather==='sickle'||gather==='hand'?.6:.72,low:material!=='axe',distance:gather==='sickle'||gather==='hand'?.83:1.10};
  const sweep=material==='axe'||material==='sickle';
  const arc=[];
  for(let i=0;i<=100;i++){
    tool.visible=false;
    env.strideStep(.01,false,false,true);
    env.strideGather(runRig,b,i/100,lead,tool);
    if(tool.visible)checkGrip(tool,.36);
    if(sweep && tool.visible){
      tool.updateWorldMatrix(true,false);
      arc[i]=tool.localToWorld(new T.Vector3(0,material==='axe'?-.84:-.9,material==='axe'?.21:.15));
    }
    if(i===b.contact*100){
      assert.equal(tool.visible,gather!=='hand');
      tool.updateWorldMatrix(true,false);
      const tip=tool.localToWorld(new T.Vector3(0,gather==='axe'?-.84:gather==='pick'?-.884:-.9,gather==='axe'?.21:gather==='pick'?.266:.15));
      const contact=gather==='hand'?handCenter().clone().applyMatrix4(lead.g.matrixWorld):tip;
      const height={hand:.13,axe:.36,pick:.35,sickle:.07,boulder:.65,log:.16}[material];
      assert(Math.abs(contact.x)<.125 && Math.abs(contact.y-height)<.07 &&
        Math.abs(contact.z-b.distance)<.19,material+' misses target '+contact.toArray());
    }
  }
  assert(!tool.visible);
  if(sweep){
    const t=Math.round(100*b.contact),start=arc[t-28],end=arc[t+12];
    assert(start.z<0 && start.x<-.6 && end.x>.35,material+' needs a full backswing and follow-through');
    const slash=arc[t+4].clone().sub(arc[t-4]);
    assert(slash.x>.39 && slash.x>4*Math.abs(slash.y),material+' must travel sideways through contact');
    assert(arc.every(p=>p.y>0),material+' clips the ground');
  }
  if(gather==='axe'||gather==='pick'){
    env.strideGather(runRig,{...b,link:true},1,lead,tool);
    const grip=tool.position.clone(),orientation=tool.quaternion.clone();
    env.strideGather(runRig,{...b,linked:true},0,lead,tool);
    assert(tool.visible && grip.distanceTo(tool.position)<.001 && orientation.angleTo(tool.quaternion)<.001);
  }
  lead.g.remove(tool);
}
const mallet=new T.Group();
for(const gesture of ['hammer','seed','dig','water','cloth']){
  const b={gesture,impact:1,period:.54,beats:4};
  for(let i=0;i<=120;i++){
    const u=i/120;
    b.time=u<.36?u/.36:1+(u-.36)*3.65;
    b.hit=b.time>=1;
    env.strideStep(1/60,false,false,true);
    env.strideWork(runRig,b,u,mallet,hands[0]);
    assert(Number.isFinite(runRig.torso.rotation.x));
    if(mallet.visible)checkGrip(mallet,.326);
    if(i===60)assert.deepEqual(mallet.visible,gesture==='hammer');
  }
  for(const l of env.limbs)assert(l.g.children[0].geometry.attributes.position.array.every(Number.isFinite));
  assert(!mallet.visible);
}
env.reduced=true;
env.strideStep(.016,true);
assert(!runRig.active && runRig.contact===null);
console.log('Run cadence, trailing hands, carrying, turns, stops and construction poses passed');
