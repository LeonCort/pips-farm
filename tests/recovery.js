const assert=require('node:assert/strict'),fs=require('fs');
const location={search:''},GS=4,hash=(x,y)=>Math.abs(Math.sin(x*13+y*23))%1;
const [yard,rules,shore,homeLevel,inventory]=Function('location','GS','hash',
 ['yard','housing','phases','camp','shore','inventory'].map(k=>fs.readFileSync('src/isle/terrain-'+k+'.js','utf8')).join('\n')+
 '\nreturn [brookYardPlan,brookCampRules,islandShorePlan,homeLevel,campInventory]')(location,GS,hash);
let r=rules(yard()),s=r.s;
const visited=new Set(),outings=[];
assert.deepEqual(s.links,{campWalk:false,fieldWalk:false});
assert(r.nodes.filter(n=>n.z< -7).length>55);
assert(!r.nodes.some(n=>n.site===20&&Math.abs(n.x-29)<2.1&&Math.abs(n.z-.5)<1.56));
assert(!r.nodes.some(n=>['pine','oak'].includes(n.kind)&&Math.abs(n.x-35)<2.65&&n.z> -8.5&&n.z< -2));
for(let i=0;i<800 && r.active();i++){
 visited.add(homeLevel(s));
 const j=r.active(),work=r.doWork;
 if(s.energy<6&&s.stage){assert(work('sleep'));continue;}
 if(r.outing()){
   outings.push(j.id);
   r=rules(yard(),JSON.parse(JSON.stringify(s)));s=r.s;
   assert(r.outing()&&!r.ready()&&!r.shipment());
   assert(!r.doWork('build',r.active()));
   r.activity('deposit');assert(r.outing());
   r.activity('grain');assert(!r.outing());
   continue;
 }
 if(r.shipment()){
   const leg=r.shipment();
   assert(!work('build',j));
   const wood=s.wood,stone=s.stone;
   assert(work(leg));assert(!work(leg));
   assert.equal(s.wood,wood-(leg==='fetch'?j.wood:0));
   assert.equal(s.stone,stone-(leg==='fetch'?j.stone:0));
   r=rules(yard(),JSON.parse(JSON.stringify(s)));s=r.s;
   assert.equal(r.shipment(),leg==='fetch'?'unload':null);
   continue;
 }
 if(r.ready()){assert(work('build',j));continue;}
 if(s.storage&&r.load()){assert(work('deposit'));continue;}
 const target=r.nodes.filter(r.eligible).sort((a,b)=>Number(b.site===j.i)-Number(a.site===j.i))[0];
 if(!target)throw Error(JSON.stringify([j,s.wood,s.stone,s.energy,r.nodes.filter(n=>n.site===j.i && r.left(n))]));
 assert(work('clear',target));assert(r.load()<=r.limit());
 if(i%11===0){r=rules(yard(),JSON.parse(JSON.stringify(s)));s=r.s;}
}
assert.deepEqual(outings,['kitchen','beds','garden','gate','trim']);
assert.deepEqual([...visited],[0,1,2,3,4,5,6,7]);
// One trip to the store. A later obstruction never blocks an earlier run.
const testGarden=rules(yard(),{...JSON.parse(JSON.stringify(s)),project:10,wood:50,stone:25,energy:120,work:0,hits:{}});
const bed=testGarden.s;
assert.equal(testGarden.shipment(),'fetch');
assert(testGarden.doWork('fetch') && testGarden.doWork('unload'));
for(let i=0;i<5;i++){
 const j=testGarden.active();
 assert.equal(j.section,i);
 const local=testGarden.nodes.filter(n=>testGarden.onSite(n,j));
 if(i<4)assert(local.length && !testGarden.ready());
 for(const n of local)bed.hits[n.id]=n.hits;
 if(i<3)assert(testGarden.nodes.some(n=>n.section>i && testGarden.left(n)));
 assert(testGarden.ready() && !testGarden.shipment());
 assert(testGarden.doWork('build',j));
}
assert.deepEqual([bed.wood,bed.stone,bed.project],[40,23,11]);
const mid=rules(yard(),{...s,housingVersion:undefined,wood:0,stone:0,project:2}).s;
assert.deepEqual([mid.project,mid.wood,mid.stone],[1,12,4]);
assert.equal(rules(yard(),mid).s.wood,12);
const old={...s,housingVersion:undefined,project:11};
assert.equal(rules(yard(),old).s.project,14);
assert.equal(rules(yard(),old).s.project,14);
assert.equal(s.stage,8);assert.equal(s.project,14);
assert.deepEqual(s.links,{campWalk:true,fieldWalk:true});
const oldTrailSave={...s,links:undefined,project:8,work:2};
const resumed=rules(yard(),oldTrailSave);
assert.equal(resumed.active().id,'kitchen');assert.equal(resumed.s.work,2);
for(const k of ['wood','stone']){
 const supply=r.nodes.filter(n=>!!n.mineral===(k==='stone')).reduce((t,n)=>t+n.yieldCount,0);
 const cost=r.jobs.reduce((t,j)=>t+(j[k]||0),0);
 assert(supply>=cost,'Insufficient '+k+' for all building projects');
}
// Legacy saves tracked the amount of carried forage but omitted its breakdown.
const legacy=JSON.parse(JSON.stringify(s));
delete legacy.carriedFinds;
legacy.pack={wood:2,stone:1,crop:0,goods:3};
legacy.market.bag=[2,2,1,0,1];
const migrated=rules(yard(),legacy);
const split=inventory(legacy);
assert.equal(Object.values(split.carry).reduce((a,b)=>a+b),migrated.load());
assert.equal(split.stored.wood,legacy.wood-2);
assert.equal(split.carry.mushroom,2);
assert.equal(split.stored.berries,1);
assert(migrated.doWork('deposit'));
assert.equal(migrated.load(),0);
assert.deepEqual(legacy.market.bag,[2,2,1,0,1]);
assert.equal(inventory(legacy).stored.wood,legacy.wood);
assert.equal(inventory(legacy).stored.berries,2);
const a=shore({point:(x,z)=>[x,z]});
for(let i=0;i<60&&s.shore.level<3;i++)a.finish(s.shore,a.jobs(s.shore,s.day)[0],s.day);
assert.equal(s.shore.level,3);
a.finish(s.shore,a.jobs(s.shore,s.day)[0],s.day);
assert.equal(a.jobs(s.shore,s.day).length,0);
assert.equal(a.jobs(s.shore,s.day+1).length,1);
console.log('Camp, storage, dock and all beach stages passed');
// Village progress is per slot. Older saves have no village field.
const existing=JSON.parse(JSON.stringify(s));
delete existing.village;
const villageSave=rules(yard(),existing).s;
assert.deepEqual(villageSave.village,[0,0,0,0,0]);
villageSave.village[2]=2;
assert.deepEqual(rules(yard(),JSON.parse(JSON.stringify(villageSave))).s.village,[0,0,2,0,0]);
assert.deepEqual(rules(yard()).s.village,[0,0,0,0,0]);

// Mid-pile saves must preserve both the timber and the number of cuts.
for(const kind of ['oak','rock']){
 const grove=rules(yard(),{...rules(yard()).s,stage:8,storage:true,pitched:true,project:8});
 const tree=grove.nodes.find(n=>n.kind===kind && grove.left(n) && grove.exposed(n));
 const k=tree.mineral?'stone':'wood';
 grove.s.pack[k]=grove.s[k]=grove.limit()-1;
 const start=grove.s[k];
 for(let i=0;i<tree.hits;i++)assert(grove.doWork('clear',tree));
 assert.equal(grove.pile(tree).cuts,kind==='oak'?2:0);
 while(!grove.loose(tree))assert(grove.doWork('clear',tree));
 assert.equal(grove.s[k],start);
 assert(grove.doWork('clear',tree));
 assert.equal(grove.load(),grove.limit());
 assert.equal(grove.left(tree),tree.yieldCount-1);
 const back=rules(yard(),JSON.parse(JSON.stringify(grove.s)));
 const pile=back.nodes[tree.id];
 assert(back.doWork('deposit'));
 while(back.left(pile))assert(back.doWork('clear',pile));
 assert.equal(back.s[k],start+tree.yieldCount);
 assert(!back.doWork('clear',pile));
 assert(!rules(yard(),back.s).left(pile));
}
let sounds=0;
const ping=()=>sounds++,prefs={sound:true};
const [fx,walk]=Function('Snd','state','document',fs.readFileSync('src/isle/terrain-feedback.js','utf8')+
  ';return [brookActionSound,brookFootsteps()]')({k:{tone:ping,noise:ping},ctx:{currentTime:1},base:0,play:ping},prefs,{hidden:false});
for(const job of 'fetch unload clear build collect deposit harvest grain lake fish sell gift deliver visitor egg honey soup pot paint colour sleep salvage construct'.split(' ')){
 const before=sounds;
 fx(job,{tool:'axe'},0,true);assert(sounds>before,job);
}
prefs.sound=false;sounds=0;fx('clear',{kind:'grass'},0,true);
assert.equal(sounds,0);
prefs.sound=true;
for(let i=0;i<10;i++)walk(.1,false,()=>'grassStep');
assert.equal(sounds,0);
for(let i=0;i<10;i++)walk(.1,true,()=>'grassStep');
assert(sounds>0);

// Record the actual envelopes independently of the browser audio device.
{
 const events=[],page={hidden:false},record=(t,o)=>events.push({t,...o});
 const audio={k:{tone:record,noise:record},ctx:{currentTime:1},base:0};
 const [steps,cue]=Function('Snd','state','document',fs.readFileSync('src/isle/terrain-feedback.js','utf8')+
   ';return [brookFootsteps(),brookSound]')(audio,prefs,page);
 const floor=()=>'floorStep';
 steps(.02,true,floor,0);
 steps(.02,true,floor,0);steps(.02,false,floor);steps(.02,true,floor,0);
 assert.equal(events.length,3);
 steps(.18,true,floor,1);assert.equal(events.length,6);
 page.hidden=true;cue('wetStep');page.hidden=false;
 prefs.sound=false;cue('sandStep');prefs.sound=true;
 assert.equal(events.length,6);
 for(const kind of ['floorStep','wetStep','grassStep','sandStep']){
   events.length=0;
   for(let i=0;i<32;i++)cue(kind,i%2);
   const contacts=events.filter(e=>e.t===1.02 && e.color==='pink');
   assert.equal(contacts.length,32);
   for(const prop of ['gain','dur'])assert(new Set(contacts.map(e=>e[prop])).size>16);
   assert(events.every(e=>e.gain<.073 && e.a>0 && e.a<e.dur && e.dur<.17));
   assert(events.every(e=>e.color || (kind==='floorStep' && e.gain<.015)));
 }
 events.length=0;cue('water');
 assert.equal(events.length,3);assert.equal(events[0].gain,.16);
}
