// Fishing purchases and thrown bread should settle once, even on a double tap.
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const node=()=>({classList:{toggle(){},contains(){return false}},dataset:{},setAttribute(){},append(){},lastChild:{}});
const vector=()=>({x:1,y:0,z:0,clone:vector,copy(){return this},lerp(){return this}});
const mesh=()=>({position:vector(),rotation:{},scale:{setScalar(){}},clone:mesh});
const context={riverBookIcon:"",document:{createElement:node},pip:mesh(),smooth:()=>1,gfxLow:true,reduced:false,clamp:n=>Math.min(1,Math.max(0,n)),brookSound(){}};
vm.runInNewContext(fs.readFileSync('src/isle/terrain-angling.js','utf8'),context);
const buttons={},hud=node(),wallet={coins:2},n={pos:[1,0],water:vector(),shadow:mesh()};
hud.append=bar=>bar.append=b=>buttons[b.dataset.angler]=b;
let selected=false;
const args={baitReady:()=>selected,choose:()=>selected=true,restoreRod:()=>selected=false,icons:{},hud,wallet,scene:{add(){}},craft:mesh,errands:{sites:[n]},distance:()=>0,available:()=>true,cast:()=>n.casting=true};
const tick=context.morningAngling(args);
tick(.1,0);
assert.equal(wallet.bait,1);
buttons.buy.onclick();buttons.buy.onclick();
assert.deepEqual(wallet,{coins:0,bait:4});
buttons.throw.onclick();assert(!tick.throwing());
buttons.bait.onclick();tick(.01,0);assert(selected);
buttons.throw.onclick();buttons.throw.onclick();
tick(.2,0);assert.equal(wallet.bait,4);
tick(.9,0);assert(!selected);assert.deepEqual(JSON.parse(JSON.stringify(wallet)),{coins:0,bait:3,fed:[1]});
buttons.throw.onclick();tick(1,0);assert.equal(wallet.bait,3);
// A journal from the single-bank prototype must still attract fish at that bank.
const legacy={...wallet,fed:1};
const restored=context.morningAngling({...args,wallet:legacy});
assert.deepEqual([...legacy.fed],[1]);
restored(.1,0);assert(buttons.throw.disabled);assert(!buttons.cast.disabled);
buttons.cast.onclick();assert(n.casting);
console.log('Bait purchase, double tap, flight, bank restore and cast passed');
// Walk to every other bank without fishing. Taps on a fed bank cost nothing.
const sites=[-11,1,11].map(x=>({pos:[x,0],water:vector(),shadow:mesh()}));
const bag={bait:4},models=[];
let here;
const frame=context.morningAngling({...args,wallet:bag,errands:{sites},scene:{add:g=>models.push(g)},distance:p=>p===here.pos?0:10});
for(here of sites){
  selected=true;frame(.1,0);
  assert(!buttons.throw.disabled);
  assert(frame.water({distanceSqToPoint:()=>0}));frame(1.1,1);
  assert(buttons.throw.disabled);
  selected=true;frame(.1,2);frame.use(here);frame(3,5);
  assert(!frame.throwing());
}
assert.deepEqual([...bag.fed],[-11,1,11]);assert.equal(bag.bait,1);
// Each settled bank has two extra shadows and a crumb. Clear just the middle one.
assert.equal(models.filter(g=>g.visible).length,9);
bag.fed.splice(1,1);here=sites[1];selected=false;frame(.1,6);
assert.equal(models.filter(g=>g.visible).length,6);
assert(!buttons.bait.disabled);
selected=true;frame(.1,7);frame.use(here);frame(1.1,8);
assert.equal(bag.bait,0);assert.deepEqual([...bag.fed],[-11,11,1]);
console.log('Three independent banks, no duplicate spend and reuse passed');
// Discovery fairness, records and JSON persistence are independent of the scene.
const fish=vm.runInNewContext(fs.readFileSync('src/isle/terrain-fishbook.js','utf8')+';({riverCatch,riverRecord,riverSpecies})');
for(const fed of [false,true]){
 let w={};
 for(const x of [-11,1,11]){
   if(fed)w.fed=[x];
   for(let i=0;i<60;i++){
     const f=fish.riverCatch(w,x);
     if(!i)assert.equal(f.marks,fed?2:0);
     const best=w.riverBook?.[f.id]?.best||0;
     fish.riverRecord(w,f,(59-i)/60);
     assert(w.riverBook[f.id].best>=best);
     w=JSON.parse(JSON.stringify(w));
   }
 }
 assert.equal(Object.keys(w.riverBook).length,9);
 assert(Object.values(w.riverBook).every(e=>e.count===20));
}
console.log('All nine species, free and baited rotation, counts and longest records passed');
// Inputs before the bite and repeated taps must never skip the landing or
// turn a catch into a failure. Compare the same fish at different rates.
const reel=vm.runInNewContext(fs.readFileSync('src/isle/terrain-reel.js','utf8')+';({riverCast,riverAdvance,riverPull})',{brookSound(){}});
function play(f,gold,fed,tap,hz){
 const q=reel.riverCast(f,gold,fed);
 reel.riverPull(q);assert(!q.pulled);
 const phases=new Set();
 for(let frame=0;frame<10*hz;frame++){
   phases.add(q.phase);
   if(tap===true||tap&&q.ready&&q.elapsed>=tap){reel.riverPull(q);reel.riverPull(q);}
   const prev=q.pose;
   reel.riverAdvance(q,1/hz);assert(q.pose>=prev-1e-8);
   if(q.pose===1){
     assert.equal(q.pulled,!!tap);assert.equal(phases.size,6);return frame/hz;
   }
 }
 assert.fail('Catch did not settle');
}
for(const f of fish.riverSpecies)for(const hz of [15,30,60,120]){
 const normal=play(f,false,false,true,hz);
 assert(play(f,true,false,true,hz)<normal);
 assert(play(f,false,true,true,hz)<normal);
 const late=play(f,false,false,2,hz);
 assert(late>normal+1.6&&late<play(f,false,false,false,hz));
}
console.log('Reel timing, assistance, early and repeated taps, gold and bait passed');
