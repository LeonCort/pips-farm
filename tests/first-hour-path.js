// Tage must reach the fishing bank around the actual village collision circles.
const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const C=vm.createContext({});
for(const name of ['plot','landing'])vm.runInContext(fs.readFileSync(__dirname+'/../src/isle/terrain-'+name+'.js','utf8'),C);
const plan={edge:(x,z)=>Math.max(Math.abs(x)-32,Math.abs(z)-24),bank:(x,z)=>z+7,
  homes:[{owner:'west',pos:[-5,1]}],help:{east:[2.7,-4]}};
const blocks=[-2,-1,0,1,2].map(x=>[x,4.15,1.48]);
blocks.push([-4.2,5.4,1.05],[3.5,6,.68],[4.5,6,.68],[4.5,7,.68],[-4.7,7.3,.68]);
const walker={key:'east',g:{rotation:{}}};
const step=C.landingRoutes(plan,blocks,[walker,{}]);
for(const start of [[3.1,9.5],[0,9],[-6,8],[22,14],[-20,12]]){
  plan.east=start.slice();walker.count=-1;
  for(let i=0;i<800;i++){
    const d=step(walker,.05,{x:20,z:20},false,{pos:start});
    assert(d<=.136);
    const [x,z]=plan.east;
    for(const [u,v,r] of blocks)assert(Math.hypot(x-u,z-v)>r+.28,'entered workshop or crate');
    assert(Math.abs(x+5)>2.2||Math.abs(z-1)>1.65,'entered tent');
    if(!d&&!walker.path.length)break;
  }
  assert(Math.hypot(plan.east[0]-2.7,plan.east[1]+4)<.37);
}
console.log('Tage reached the river from five approaches');

// Pip stops right on the route along the bank.
plan.east=[2.5,1];walker.count=-1;
for(let i=0;i<200;i++){
  step(walker,.05,{x:2.5,z:-2},false,{pos:[0,0]});
  assert(Math.hypot(plan.east[0]-2.5,plan.east[1]+2)>=.92);
}
assert(Math.hypot(plan.east[0]-2.7,plan.east[1]+4)<.37);
