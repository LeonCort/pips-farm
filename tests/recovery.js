const assert=require('node:assert/strict'),fs=require('fs');
const location={search:''},GS=4,hash=(x,y)=>Math.abs(Math.sin(x*13+y*23))%1;
const [yard,rules,shore,homeLevel,inventory]=Function('location','GS','hash',
 ['yard','housing','phases','camp','shore','inventory'].map(k=>fs.readFileSync('src/isle/terrain-'+k+'.js','utf8')).join('\n')+
 '\nreturn [brookYardPlan,brookCampRules,islandShorePlan,homeLevel,campInventory]')(location,GS,hash);
let r=rules(yard()),s=r.s;
const visited=new Set();
assert.deepEqual(s.links,{campWalk:false,fieldWalk:false});
assert(r.nodes.filter(n=>n.z< -7).length>55);
assert(!r.nodes.some(n=>n.site===20&&Math.abs(n.x-29)<2.1&&Math.abs(n.z-.5)<1.56));
assert(!r.nodes.some(n=>['pine','oak'].includes(n.kind)&&Math.abs(n.x-35)<2.65&&n.z> -8.5&&n.z< -2));
for(let i=0;i<800 && r.active();i++){
 visited.add(homeLevel(s));
 const j=r.active(),work=r.doWork;
 if(s.energy<6&&s.stage){assert(work('sleep'));continue;}
 if(r.ready()){assert(work('build',j));continue;}
 if(s.storage&&r.load()){assert(work('deposit'));continue;}
 const target=r.nodes.filter(r.eligible).sort((a,b)=>Number(b.site===j.i)-Number(a.site===j.i))[0];
 if(!target)throw Error(JSON.stringify([j,s.wood,s.stone,s.energy,r.nodes.filter(n=>n.site===j.i && r.left(n))]));
 assert(work('clear',target));assert(r.load()<=r.limit());
 if(i%11===0){r=rules(yard(),JSON.parse(JSON.stringify(s)));s=r.s;}
}
assert.deepEqual([...visited],[0,1,2,3,4,5,6,7]);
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
