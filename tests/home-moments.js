// Pip's small moments while standing still: each one really moves the rig and
// comes back to rest, a step ends it at once, and reduced motion has none.
// Run with PIPS_BROWSER=chrome node tests/home-moments.js [capture-prefix].
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs');
const capture=process.argv[2];
(async()=>{
 const b=await chromium.launch({channel:process.env.PIPS_BROWSER,args:['--enable-unsafe-swiftshader']});
 try{
  const open=async reducedMotion=>{
   const c=await b.newContext({viewport:{width:1024,height:768},hasTouch:true,reducedMotion}),p=await c.newPage(),errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   await p.route('**/*',r=>{const u=new URL(r.request().url()),file=u.pathname.slice(1);return u.origin==='http://localhost'&&!file.includes('..')?r.fulfill({path:file==='test-isle.html'?'build/test-isle.html':file}):r.abort()});
   const seed=JSON.parse(fs.readFileSync('build/morning.json'));
   await p.addInitScript(seed=>{window.__farmTest=1;localStorage.setItem('morning-look-v2-1','{"name":"Sol"}');localStorage.setItem('pips-first-morning-v2',JSON.stringify(seed))},seed);
   await p.goto('http://localhost/test-isle.html?terrain=northwest&brook=1&mill=1&quality=low&nolog=1&start=home&projection=stable&opening=landing&season=summer&days=1');
   await p.locator('#boot').waitFor({state:'hidden',timeout:90000});
   await p.waitForFunction(()=>__farmTest.terrain?.yard.morning.plan);
   await p.evaluate(()=>{__farmTest.isle().tp(3,28);__farmTest.terrain.goal.set(3,0,28)});
   await p.waitForTimeout(1500);
   return {c,p,errors};
  };
  // The height of the higher hand above Pip's feet, and how far the body left the ground.
  const pose=p=>p.evaluate(()=>__farmTest.isle().run('(()=>{pip.updateMatrixWorld(true);const v=new T.Vector3();return {hand:Math.max(...limbs.filter(l=>l.arm).map(l=>l.chain[l.chain.length-1].getWorldPosition(v).y))-pip.position.y,body:pb.position.y,turn:PIP2.refs.hg.quaternion.toArray(),asked:hmIdleAsk,x:pip.position.x,z:pip.position.z}})()'));
  const away=(a,b)=>1-Math.abs(a.turn.reduce((s,v,i)=>s+v*b.turn[i],0));
  const {c,p,errors}=await open('no-preference');
  for(const act of ['wave','stretch','look','hop']){
   const rest=await pose(p);
   const long=await p.evaluate(a=>{const run=__farmTest.isle().run;run('hmIdleAsk="'+a+'"');return run('hmIdleActs["'+a+'"]')},act);
   let hand=0,body=0,turn=0;const until=Date.now()+long*1000*1.2;
   while(Date.now()<until){const now=await pose(p);hand=Math.max(hand,now.hand-rest.hand);body=Math.max(body,now.body-rest.body);turn=Math.max(turn,away(now,rest));}
   if(capture)await p.screenshot({path:`build/${capture}-${act}.png`});
   await p.waitForTimeout(1200);
   const after=await pose(p);
   console.log(act,'hand',hand.toFixed(2),'body',body.toFixed(2),'head',turn.toFixed(3));
   if(act==='wave'||act==='stretch')assert(hand>.12,act+' lifts a hand: '+hand);
   if(act==='hop')assert(body>.05,'a hop leaves the ground: '+body);
   if(act==='look')assert(turn>.01,'Pip looks around: '+turn);
   assert(Math.abs(after.hand-rest.hand)<.08&&Math.abs(after.body-rest.body)<.03,act+' ends at rest');
   assert(Math.hypot(after.x-rest.x,after.z-rest.z)<.02,act+' never moves Pip along the ground');
  }
  // A step in the middle of a wave: Pip walks, and the arm is down again.
  const rest=await pose(p);
  await p.evaluate(()=>__farmTest.isle().run('hmIdleAsk="stretch"'));await p.waitForTimeout(1200);
  await p.keyboard.down('ArrowDown');await p.waitForTimeout(700);
  const step=await pose(p);await p.keyboard.up('ArrowDown');
  assert(Math.hypot(step.x-rest.x,step.z-rest.z)>.3,'a step interrupts the moment');
  assert(step.hand-rest.hand<.3,'the arms are down when Pip walks: '+(step.hand-rest.hand));
  assert.deepEqual(errors,[]);await c.close();
  const calm=await open('reduce'),still=await pose(calm.p);
  await calm.p.evaluate(()=>__farmTest.isle().run('hmIdleAsk="stretch"'));
  for(let i=0;i<8;i++){await calm.p.waitForTimeout(250);const now=await pose(calm.p);assert(now.hand-still.hand<.05,'reduced motion keeps Pip calm');}
  assert.deepEqual(calm.errors,[]);await calm.c.close();
  console.log('Pip moments passed');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)});
