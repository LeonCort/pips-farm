// First Morning kitchen and bath. A shower is entered from the front only, runs
// for one tune and lets Pip out again. The big tables keep four things each.
// PIPS_BROWSER=chrome node tests/home-wash.js [tablet|phone|low] ...
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs');
const all={tablet:[1024,768,'ultra'],phone:[390,844,'ultra'],low:[390,844,'low']},views=process.argv.slice(2).filter(a=>all[a]);
async function run(b,view){
  const [width,height,quality]=all[view],p=await b.newPage({viewport:{width,height},hasTouch:true}),errors=[];p.setDefaultTimeout(20000);
  p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200));});
  await p.route('**/*',r=>{const u=new URL(r.request().url()),file=u.pathname.slice(1);return u.origin==='http://localhost'&&!file.includes('..')?r.fulfill({path:file==='test-isle.html'?'build/test-isle.html':file}):r.abort();});
  const seed=JSON.parse(fs.readFileSync('build/morning.json')),m=seed.market;seed.position=[4.25,18.55];seed.active=null;
  const decor=['shower','cafe','island','mug','reading','tape','plant','velvet'].map((k,i)=>k+'#'+(i+1));
  m.goods=['bed','plant'];m.packed=[];m.house={level:5,balance:0,wall:0,floor:0,decor};
  m.furniture=[{key:'bed',x:3.3,z:-3.3,turn:0},{key:'shower#1',x:.275,z:-.275,turn:0}];
  await p.addInitScript(s=>{window.__farmTest=1;localStorage.setItem('morning-look-v2-1','{"name":"Sol"}');localStorage.setItem('pips-morning-settings','{"sound":true}');if(!localStorage.getItem('pips-first-morning-v2'))localStorage.setItem('pips-first-morning-v2',JSON.stringify(s));},seed);
  const boot=async()=>{
    await p.goto('http://localhost/test-isle.html?terrain=northwest&brook=1&mill=1&quality='+quality+'&nolog=1&start=home&projection=stable&opening=landing&season=summer&days=1',{timeout:90000});
    await p.locator('#boot').waitFor({state:'hidden',timeout:90000});await p.waitForFunction(()=>__farmTest.terrain?.yard.morning.plan);
  };
  const market=(f,a)=>p.evaluate(([f,a])=>(0,eval)('('+f+')')(__farmTest.terrain.yard.morning.market,a),[f.toString(),a]);
  const game=s=>p.evaluate(s=>__farmTest.isle().run(s),s);
  const enter=async()=>{await p.evaluate(()=>{const m=__farmTest.terrain.yard.morning;m.market.enter(m.plan.homes.find(h=>h.owner==='pip'));});await p.waitForFunction(()=>{const v=__farmTest.terrain.yard.morning.market.visit;return v&&!v.entry;});await p.waitForTimeout(700);};
  const put=(key,x,z,turn=0)=>market((m,[key,x,z,turn])=>{m.decorate(key);while(m.editing.turn!==turn)m.adjust(0,0,1);m.adjust(x-m.editing.x,z-m.editing.z);m.confirm();const ok=!m.editing;if(!ok)m.confirm(true);return ok;},[key,x,z,turn]);
  const stand=async(x,z)=>{await game('pip.position.set('+x+',.04,'+z+');1');await p.waitForTimeout(400);};
  const tap=async()=>{const at=await market(m=>{const v=m.furniture.get('shower#1').mesh.position.clone();v.y+=.3;v.project(m.homeCamera);return [(1+v.x)*innerWidth/2,(1-v.y)*innerHeight/2];});await p.touchscreen.tap(...at);};
  const wet=()=>market(m=>['water','foam','steam'].map(n=>m.furniture.get('shower#1').mesh.getObjectByName(n).visible));
  const washing=()=>p.waitForFunction(()=>__farmTest.terrain.yard.morning.market.visit?.seat?.stay>0);
  const out=()=>p.waitForFunction(()=>!__farmTest.terrain.yard.morning.market.visit.seat);
  const at=async()=>(await game('[pip.position.x,pip.position.y,pip.position.z].join()')).split(',').map(Number);
  const dry=async label=>{assert.deepEqual(await wet(),[false,false,false],label+': the water still runs');assert.equal(await market(m=>m.player.now),null,label+': still sounds');};
  const loud=()=>p.evaluate(async()=>{const ctx=__farmTest.isle().run('Snd.ctx'),a=ctx.createAnalyser(),d=new Float32Array(2048);__farmTest.isle().run('Snd.out').connect(a);let top=0;for(let i=0;i<12;i++){await new Promise(r=>setTimeout(r,60));a.getFloatTimeDomainData(d);for(const x of d)top=Math.max(top,Math.abs(x));}return top;});

  await boot();await enter();await dry('on arrival');
  // From behind and with every turn: Pip walks round and steps in at the front.
  for(let turn=0;turn<4;turn++){
    if(turn)assert(await put('shower#1',.275,-.275,turn));
    const [dx,dz]=[[0,1],[1,0],[0,-1],[-1,0]][turn];
    await stand(.275-dx*1.5,-.275-dz*1.5);await tap();await p.waitForFunction(()=>__farmTest.terrain.yard.morning.market.visit.seat);
    const from=await market(m=>[m.visit.seat.from.x,m.visit.seat.from.z]);
    assert((from[0]-.275)*dx+(from[1]+.275)*dz>.82,'turn '+turn+': steps in through the wall from '+from);
    await washing();assert.deepEqual(await wet(),[true,true,true],'turn '+turn+': no water');
    const [x,,z]=await at();assert(Math.hypot(x-.275,z+.275)<.1,'turn '+turn+': Pip is not under the water');
    if(!turn){assert(await loud()>.004,'the shower makes no sound');assert.equal(await p.locator('.tentRoom button[aria-label="Kliv ut"]').count(),1);}
    const began=await market(m=>m.visit.seat.stay);assert(began<4);
    // Nobody touches anything. Pip comes out again.
    if(turn<2)await out();else{await p.keyboard.press('Escape');await out();}
    await p.waitForTimeout(200);await dry('turn '+turn);
    const now=await at();assert(Math.hypot(now[0]-from[0],now[2]-from[1])<.02&&Math.abs(now[1]-.04)<.01,'turn '+turn+': Pip ends up at '+now);
  }
  // The button offers it, and says what it does.
  assert(await put('shower#1',.275,-.275,0));await stand(.275,1);
  assert.match(await p.locator('.hmUse').getAttribute('aria-label'),/^Duscha/);await p.locator('.hmUse').tap();await washing();
  // Going outdoors in the middle of it turns the water off.
  await market(m=>m.leave());await p.waitForTimeout(200);
  assert.equal(await market(m=>m.player.now),null);assert.equal(await market(m=>m.furniture.get('shower#1').mesh.getObjectByName('water').visible),false,'the water runs in an empty house');
  await enter();
  // Something in front of the opening: say so, and stay outside.
  assert(await put('cafe#2',.55,1.65));await stand(-1.6,-.3);await tap();await p.waitForTimeout(500);
  assert.equal(await market(m=>!!(m.visit.seat||m.visit.walk)),false,'Pip gets into a blocked shower');await dry('blocked');
  // Four things on each big table. They turn and move with it, and are saved.
  assert(await put('shower#1',-3.575,2.475,1));assert(await put('cafe#2',1.1,1.1));
  for(const [table,x,z] of [['cafe#2',1.1,1.1],['island#3',-2.2,-2.2]]){
    if(table[0]==='i')assert(await put(table,x,z));
    const four=['mug#4','reading#5','tape#6','plant#7'];
    for(let i=0;i<4;i++)assert(await put(four[i],x+(i%2?.5:-.5),z+(i>1?.45:-.45)),table+' has no room for '+four[i]);
    const list=()=>market(m=>m.exportState().furniture),on=(await list()).filter(o=>o.on===table);
    assert.deepEqual(on.map(o=>o.slot||0).sort(),[0,1,2,3],table);
    assert(await put(table,x,z,1));assert.equal((await list()).filter(o=>o.on===table).length,4,table+' drops something when it turns');
  }
  const kept=(await market(m=>m.exportState())).furniture;
  await market(m=>m.leave());await p.waitForFunction(n=>{const f=JSON.parse(localStorage.getItem('pips-first-morning-v2')).market.furniture;return f.length===n&&f.some(o=>o.key==='island#3'&&o.turn===1);},kept.length,{timeout:60000});
  await p.emulateMedia({reducedMotion:'reduce'});await boot();
  const spots=l=>l.map(o=>[o.key,o.x.toFixed(3),o.z.toFixed(3),o.turn,o.on||'',o.slot||0].join()).sort();
  assert.deepEqual(spots((await market(m=>m.exportState())).furniture),spots(kept),'a reload keeps the tables as they were');
  // With less motion Pip still gets wet, and still gets out.
  await enter();await stand(-2.2,2.4);await tap();await washing();
  const still=()=>market(m=>m.furniture.get('shower#1').mesh.getObjectByName('water').position.y),y=await still();await p.waitForTimeout(150);assert.equal(await still(),y);
  await out();await p.waitForTimeout(200);await dry('with less motion');
  assert.deepEqual(errors,[]);await p.close();console.log(view,'passed');
}
(async()=>{
  const b=await chromium.launch({channel:process.env.PIPS_BROWSER,args:['--enable-unsafe-swiftshader','--autoplay-policy=user-gesture-required']});
  const done=await Promise.allSettled((views.length?views:Object.keys(all)).map(v=>run(b,v)));
  for(const d of done)if(d.reason)console.error(d.reason);
  await Promise.race([b.close(),new Promise(r=>setTimeout(r,5000))]);process.exit(done.some(d=>d.reason)?1:0);
})();
