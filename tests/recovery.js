const assert=require('node:assert/strict'),fs=require('fs');
const location={search:''},GS=4,hash=(x,y)=>Math.abs(Math.sin(x*13+y*23))%1;
const [yard,rules,shore]=Function('location','GS','hash',
 ['yard','phases','camp','shore'].map(k=>fs.readFileSync('src/isle/terrain-'+k+'.js','utf8')).join('\n')+
 '\nreturn [brookYardPlan,brookCampRules,islandShorePlan]')(location,GS,hash);
let r=rules(yard()),s=r.s;
for(let i=0;i<800 && r.active();i++){
 const j=r.active(),work=r.doWork;
 if(s.energy<6&&s.stage){assert(work('sleep'));continue;}
 if(r.ready()){assert(work('build',j));continue;}
 if(s.storage&&r.load()){assert(work('deposit'));continue;}
 const target=r.nodes.filter(r.eligible).sort((a,b)=>Number(b.site===j.i)-Number(a.site===j.i))[0];
 if(!target)throw Error(JSON.stringify([j,s.wood,s.stone,s.energy,r.nodes.filter(n=>n.site===j.i && r.left(n))]));
 assert(work('clear',target));assert(r.load()<=r.limit());
 if(i%11===0){r=rules(yard(),JSON.parse(JSON.stringify(s)));s=r.s;}
}
assert.equal(s.stage,8);assert.equal(s.project,11);
for(const k of ['wood','stone']){
 const supply=r.nodes.filter(n=>!!n.mineral===(k==='stone')).reduce((t,n)=>t+n.yieldCount,0);
 const cost=r.jobs.reduce((t,j)=>t+(j[k]||0),0);
 assert(supply>=cost,'Insufficient '+k+' for all building projects');
}
const a=shore({point:(x,z)=>[x,z]});
for(let i=0;i<60&&s.shore.level<3;i++)a.finish(s.shore,a.jobs(s.shore,s.day)[0],s.day);
assert.equal(s.shore.level,3);
a.finish(s.shore,a.jobs(s.shore,s.day)[0],s.day);
assert.equal(a.jobs(s.shore,s.day).length,0);
assert.equal(a.jobs(s.shore,s.day+1).length,1);
console.log('Camp, storage, dock and all beach stages passed');
