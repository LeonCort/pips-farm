// Home phase 6: using furniture by touch. A tap acts when the finger lifts, a
// drag always walks, Pip walks to seats and beds and can always get up.
// PIPS_BROWSER=chrome node tests/home-use.js [tablet|phone|low] ... [touch|turns|rooms|night] ...
// Every part opens its own page, so the parts can also run side by side.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs');
const pick=all=>{const some=all.filter(v=>process.argv.includes(v));return some.length?some:all;};
const views=pick(['tablet','phone','low']),parts=pick(['touch','turns','rooms','night']);
const decor=['quilt#1','sofa#2','monstera#3','smallMat#4','reading#5','pendant#6','velvet#7','quilt#8','sofa#9'];
const home=[{key:'bed',x:3.3,z:-3.3,turn:0},{key:'quilt#1',x:-3.3,z:-3.3,turn:0},{key:'smallMat#4',x:-1.375,z:-1.925,turn:0},
  {key:'sofa#2',x:1.1,z:-1.65,turn:0},{key:'table',x:2.75,z:-1.65,turn:0},{key:'reading#5',x:2.75,z:-1.65,turn:0,on:'table'},
  {key:'velvet#7',x:-1.1,z:.55,turn:0},{key:'monstera#3',x:-3.85,z:2.2,turn:0},{key:'pendant#6',x:0,z:2.2,turn:0}];
async function run(b,view,part){
  const width=view==='phone'?390:1024,c=await b.newContext({viewport:{width,height:width===390?844:768},hasTouch:true}),p=await c.newPage(),errors=[];
  p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200));});
  await p.route('**/*',r=>{const u=new URL(r.request().url()),file=u.pathname.slice(1);return u.origin==='http://localhost'&&!file.includes('..')?r.fulfill({path:file==='test-isle.html'?'build/test-isle.html':file}):r.abort();});
  const seed=JSON.parse(fs.readFileSync('build/morning.json'));seed.position=[4.25,18.55];
  seed.market.goods=['bed','plant','stool','light'];seed.market.house={level:7,balance:0,wall:0,floor:0,decor};seed.market.furniture=part==='night'?home.slice(0,1):home;
  await p.addInitScript(s=>{window.__farmTest=1;localStorage.setItem('morning-look-v2-1','{"name":"Sol"}');if(!localStorage.getItem('pips-first-morning-v2'))localStorage.setItem('pips-first-morning-v2',JSON.stringify(s));},seed);
  await p.goto('http://localhost/test-isle.html?terrain=northwest&brook=1&mill=1&quality='+(view==='low'?'low':'ultra')+'&nolog=1&start=home&projection=stable&opening=landing&season=summer&days=1');
  await p.locator('#boot').waitFor({state:'hidden',timeout:90000});
  await p.evaluate(()=>{const m=__farmTest.terrain.yard.morning;m.market.enter(m.plan.homes.find(h=>h.owner==='pip'));});
  await p.waitForTimeout(1500);
  const client=await c.newCDPSession(p);
  const touch=(type,x,y)=>client.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:x===undefined?[]:[{x,y,id:1}]});
  const at=()=>p.evaluate(()=>__farmTest.isle().run('pip.position.toArray()'));
  // A key press drops the last place Pip was asked to walk to.
  const put=async(x,z)=>{await p.keyboard.down('a');await p.waitForTimeout(60);await p.keyboard.up('a');await p.evaluate(([x,z])=>__farmTest.isle().run('pip.position.set('+x+',.04,'+z+')'),[x,z]);await p.waitForTimeout(700);};
  const seat=()=>p.evaluate(()=>{const s=__farmTest.terrain.yard.morning.market.visit?.seat;return s?{key:s.key,index:s.index,lie:!!s.cot}:null;});
  const until=(fn,arg)=>p.waitForFunction(fn,arg,{timeout:15000});
  const down=key=>until(k=>{const s=__farmTest.terrain.yard.morning.market.visit?.seat;return s?.key===k&&s.time>.5;},key);
  const standing=()=>until(()=>!__farmTest.terrain.yard.morning.market.visit?.seat);
  const screen=(x,y,z)=>p.evaluate(([x,y,z])=>{const m=__farmTest.terrain.yard.morning.market;const v=m.visit&&m.homeCamera.position.clone().set(x,y,z).project(m.homeCamera);return [(v.x+1)*innerWidth/2,(1-v.y)*innerHeight/2];},[x,y,z]);
  const tapAt=async(x,y,z)=>{const [u,v]=await screen(x,y,z);await touch('Start',u,v);await touch('End');};
  const free=async label=>{
    const [x,,z]=await at();
    const hit=await p.evaluate(([x,z])=>[...__farmTest.terrain.yard.morning.market.furniture.values()].filter(o=>!o.rug&&!o.on&&!o.wall&&!o.ceiling&&Math.abs(x-o.x)<o.a+.2&&Math.abs(z-o.z)<o.b+.2).map(o=>o.key),[x,z]);
    assert.deepEqual(hit,[],label+' stands inside furniture');
  };
  const near=async()=>p.evaluate(()=>{const b=document.querySelector('.hmUse');return b.hidden?null:b.textContent;});
  const use=async key=>{
    // The floating button offers the piece next to Pip.
    assert.equal(await near(),key);await p.locator('.hmUse').tap();
  };
  if(part==='touch'){
  // Across the room: Pip walks, and never jumps there.
  await put(.3,3);
  let from=await at();
  await tapAt(1.55,.5,-1.45);await p.waitForTimeout(120);
  assert(Math.hypot((await at())[0]-from[0],(await at())[2]-from[2])<1.2,'no teleport');assert.equal(await seat(),null);
  await down('sofa#2');assert.equal((await seat()).index,1);
  // Move over to the other seat, then get up from it.
  await tapAt(.63,.5,-1.45);await until(()=>__farmTest.terrain.yard.morning.market.visit?.seat?.index===0);await down('sofa#2');
  // Ask for the other seat, then at once for this one again: the last tap wins.
  const other=await screen(1.55,.5,-1.45),same=await screen(.63,.5,-1.45);
  await Promise.all([touch('Start',...other),touch('End'),touch('Start',...same),touch('End')]);
  await standing();await p.waitForTimeout(900);assert.equal(await seat(),null,'an old tap is forgotten');
  await use('Sitt');await down('sofa#2');
  await p.locator('button[aria-label="Res dig"]').tap();await standing();await free('Sofa');
  await p.waitForTimeout(350);await use('Sitt');await down('sofa#2');
  // A lamp can be switched from the sofa. A tap on the floor gets up and walks.
  await tapAt(2.75,.95,-1.65);await p.waitForTimeout(100);
  assert(await p.evaluate(()=>__farmTest.terrain.yard.morning.market.furniture.get('reading#5').off));assert(await seat());
  await tapAt(1.1,0,1.4);await standing();await p.waitForTimeout(1300);
  let now=await at();assert(Math.hypot(now[0]-1.1,now[2]-1.4)<.2,'walks where the child tapped '+now);
  // A finger that starts on the pouf and slides is a walk, never a seat.
  await put(-1.1,2.4);
  const [u,v]=await screen(-1.1,.45,.6);
  await touch('Start',u,v);await p.waitForTimeout(80);await touch('Move',u+4,v+3);await p.waitForTimeout(80);
  now=await at();assert(Math.abs(now[2]-2.4)<.02,'waits while the finger is still '+now);
  const [u2,v2]=await screen(1.6,0,2.6);
  await touch('Move',u2,v2);await p.waitForTimeout(900);await touch('End');await p.waitForTimeout(300);
  assert.equal(await seat(),null);now=await at();assert(now[0]>.6,'a drag from furniture walks '+now);
  // A cancelled touch does nothing at all.
  await put(-1.1,2.4);const [cu,cv]=await screen(-1.1,.45,.6);
  await touch('Start',cu,cv);await touch('Cancel');await p.waitForTimeout(400);
  assert.equal(await seat(),null);assert(Math.abs((await at())[2]-2.4)<.05);
  // Changing her mind on the way stops the walk to the chair.
  await put(2.7,2.6);await tapAt(-1.1,.45,.6);await p.waitForTimeout(150);await tapAt(2.75,0,1.4);await p.waitForTimeout(1500);
  assert.equal(await seat(),null);
  // The steps win over anything drawn near them.
  await put(1.2,2.6);await tapAt(2.75,.4,3.9);await until(()=>document.querySelector('.tentRoom').getAttribute('aria-label')==='Källaren');
  await p.locator('button[aria-label="Till stora rummet"]').tap();await p.waitForTimeout(500);
  // Lie down in daylight and at bedtime, get up again beside the bed.
  await put(-1.9,-.4);await tapAt(-3.3,.62,-2.7);await down('quilt#1');assert((await seat()).lie);
  await p.waitForTimeout(2600);
  assert(await p.locator('button[aria-label="Sov till nästa morgon"]').isVisible());
  await p.locator('button[aria-label="Res dig"]').tap();await standing();await free('Bed');
  // A change of mind while still turning beside the bed: Pip never leaves the floor.
  await p.waitForTimeout(400);
  const hop=await p.evaluate(()=>new Promise(done=>{
    const y=__farmTest.terrain.yard,m=y.morning.market;let high=0,asked=false;m.use(m.furniture.get('quilt#1'),0);
    const look=()=>{
      const s=m.visit.seat;if(s)high=Math.max(high,__farmTest.isle().run('pip.position.y'));
      if(s&&!asked&&s.time>.08){asked=true;m.key('w',true);m.key('w',false);}
      if(asked&&!s)done({high,turned:true});else requestAnimationFrame(look);
    };look();
  }));
  assert(hop.high<.06,'stops on the floor '+hop.high);await free('Stopped');
  }
  // Every way to turn the sofa, the bed and the pouf, boxed in by other things.
  if(part==='turns')for(const turn of [0,1,2,3])for(const key of ['sofa#2','quilt#1','velvet#7']){
    const placed=await p.evaluate(([key,turn])=>{
      const w=__farmTest.terrain.yard.morning.market,q=w.exportState();
      const wide=key==='quilt#1'?1.1:key==='sofa#2'?1.1:.55,deep=key==='quilt#1'?1.1:.55,[a,b]=turn%2?[deep,wide]:[wide,deep];
      const n=.55*Math.round(a/.55),x=a%1.1?.55:0,z=-1.1+(b%1.1?.55:0);
      // Leave one gap only, on another side each time.
      const ring=[[x-a-.55,z],[x+a+.55,z],[x,z+b+.55]],gap=turn%3;
      q.furniture=[{key:'bed',x:3.3,z:-3.3,turn:0},{key,x,z,turn}];
      const fill=['monstera#3','table','stool','plant'];
      ring.forEach(([u,v],i)=>{if(i!==gap)q.furniture.push({key:fill.shift(),x:Math.round(u/.55)*.55,z:Math.round(v/.55)*.55,turn:0});});
      const home=__farmTest.terrain.yard.morning.plan.homes.find(h=>h.owner==='pip');
      w.restoreState(q);w.enter(home);return [x,z,a,b];
    },[key,turn]);
    await p.waitForTimeout(1300);
    const reached=await p.evaluate(key=>{const m=__farmTest.terrain.yard.morning.market;m.use(m.furniture.get(key),0);return !!m.visit.walk;},key);
    assert(reached,key+' turned '+turn+' can be reached '+placed);
    await down(key);
    await p.keyboard.press('w');await standing();await free(key+' turned '+turn);
    await p.keyboard.down('s');await p.waitForTimeout(220);await p.keyboard.up('s');
    await p.keyboard.down('a');await p.waitForTimeout(220);await p.keyboard.up('a');await p.keyboard.down('d');await p.waitForTimeout(160);await p.keyboard.up('d');
    await p.keyboard.down('w');await p.waitForTimeout(160);await p.keyboard.up('w');
    await free(key+' walks off');
  }
  if(part==='rooms'){
  // The same by touch in a side room and in the wide loft: tap the piece, rest,
  // get up in both ways and walk off again.
  const rooms={rear:[['quilt#8',-1.1,-1.1,1],['sofa#9',1.1,.55,2]],loft:[['quilt#1',2.2,-1.1,3],['sofa#2',-1.65,-1.1,1],['velvet#7',.55,1.375,0]]};
  await p.evaluate(rooms=>{
    const y=__farmTest.terrain.yard.morning,w=y.market,q=w.exportState();
    q.house.rooms={rear:{wall:0,floor:0,dim:false},loft:{wall:1,floor:1,dim:false}};
    q.furniture=[{key:'bed',x:3.3,z:-3.3,turn:0}];
    for(const [room,list] of Object.entries(rooms))for(const [key,x,z,turn] of list)q.furniture.push({key,x,z,turn,room});
    w.restoreState(q);w.enter(y.plan.homes.find(h=>h.owner==='pip'));
  },rooms);
  await until(()=>!__farmTest.terrain.yard.morning.market.visit.entry);
  for(const [room,name] of [['rear','Bakre rummet'],['loft','Övervåningen']]){
    await p.locator('.hmPassage[aria-label="'+name+'"]').tap();
    await until(name=>document.querySelector('.tentRoom').getAttribute('aria-label')===name,name);
    for(const [key] of rooms[room])for(const how of ['button','floor']){
      await p.waitForTimeout(300);
      const o=await p.evaluate(k=>{const o=__farmTest.terrain.yard.morning.market.furniture.get(k);return {x:o.x,z:o.z,a:o.a,b:o.b};},key);
      await tapAt(o.x,.5,o.z);await down(key);
      if(how==='button')await p.locator('button[aria-label="Res dig"]').tap();
      else if((await seat()).lie)await tapAt(o.x,.5,o.z);
      else await tapAt(o.x>0?o.x-1.7:o.x+1.7,0,o.z+.8);
      await standing();await free(name+' '+key+' '+how);
      const was=await at();let moved=0;
      for(const k of ['s','a','w','d']){
        await p.keyboard.down(k);await p.waitForTimeout(150);await p.keyboard.up(k);
        const now=await at();moved=Math.max(moved,Math.hypot(now[0]-was[0],now[2]-was[2]));
      }
      assert(moved>.2,name+' '+key+' Pip can walk off');await free(name+' '+key+' walks off');
      assert.equal(await p.locator('.tentRoom').getAttribute('aria-label'),name);
    }
    await p.locator('.tentRoom button[aria-label="Till stora rummet"]').tap();
    await until(()=>document.querySelector('.tentRoom').getAttribute('aria-label')==='Stora rummet');
  }
  }
  if(part==='night'){
  // From the bed straight into the night, and up beside it in the morning.
  await p.evaluate(()=>{const m=__farmTest.terrain.yard.morning.market;m.use(m.furniture.get('bed'),0);});
  await down('bed');await p.locator('button[aria-label="Sov till nästa morgon"]').tap();
  const day=seed.wallet.day;
  await until(()=>__farmTest.terrain.yard.sleepView);
  await p.waitForFunction(d=>{const y=__farmTest.terrain.yard.morning;return y.wallet.day===d+1&&y.market.visit?.phase==='inside';},day,{timeout:60000});
  await free('Morning');await p.waitForTimeout(500);
  assert.equal(await near(),'Vila');
  // From the bed, a tap on the near edge of the entrance mat goes all the way out.
  await use('Vila');await down('bed');
  await tapAt(0,0,4.72);await until(()=>!__farmTest.terrain.yard.morning.market.visit);
  }
  assert.deepEqual(errors,[]);await c.close();console.log(view,part,'passed');
}
(async()=>{
  const b=await chromium.launch({channel:process.env.PIPS_BROWSER,args:['--enable-unsafe-swiftshader']});
  try{
    // Four pages at a time. More would only make them all slow.
    const jobs=views.flatMap(v=>parts.map(k=>[v,k]));
    await Promise.all([0,1,2,3].map(async()=>{while(jobs.length){const [v,k]=jobs.shift();await run(b,v,k).catch(e=>{e.message=v+' '+k+': '+e.message;throw e;});}}));
  }
  finally{await Promise.race([b.close(),new Promise(r=>setTimeout(r,5000))]);}
})().then(()=>process.exit(0),e=>{console.error(e);process.exit(1);});
