// Walking into, past and around both stairs with real keys and touches.
// Run with PIPS_BROWSER=chrome node tests/home-stairs.js [tablet].
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs');
const width=process.argv[2]==='tablet'?1024:390;
(async()=>{
 const b=await chromium.launch({channel:process.env.PIPS_BROWSER,args:['--enable-unsafe-swiftshader']});
 try{
  const p=await b.newPage({viewport:{width,height:width===390?844:768},hasTouch:true}),errors=[],bad=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/*',r=>{const u=new URL(r.request().url()),file=u.pathname.slice(1);return u.origin==='http://localhost'&&!file.includes('..')?r.fulfill({path:file==='test-isle.html'?'build/test-isle.html':file}):r.abort()});
  const seed=JSON.parse(fs.readFileSync('build/morning.json'));seed.position=[4.25,18.55];
  seed.market.house={level:7,balance:0,wall:0,floor:0};
  seed.market.furniture=[{key:'bed',x:-1.1,z:-1.1,turn:0}];
  await p.addInitScript(seed=>{window.__farmTest=1;localStorage.setItem('morning-look-v2-1','{"name":"Sol"}');localStorage.setItem('pips-first-morning-v2',JSON.stringify(seed))},seed);
  await p.goto('http://localhost/test-isle.html?terrain=northwest&brook=1&mill=1&quality=low&nolog=1&start=home&projection=stable&opening=landing&season=summer&days=1');
  await p.locator('#boot').waitFor({state:'hidden',timeout:90000});
  await p.evaluate(()=>{const m=__farmTest.terrain.yard.morning;m.market.enter(m.plan.homes.find(h=>h.owner==='pip'))});
  await p.waitForFunction(()=>{const v=__farmTest.terrain.yard.morning.market.visit;return v&&!v.entry;});
  const place=()=>p.evaluate(()=>{const n=document.querySelector('.tentRoom').getAttribute('aria-label');return n==='Din stuga'?'Stora rummet':n;});
  const home=async()=>{
   if(await place()!=='Stora rummet')await p.locator('.tentRoom button[aria-label="Till stora rummet"]').tap();
   await p.waitForFunction(()=>bigRoom());
  };
  // The page itself checks every frame: Pip may never stand beside or behind
  // the drawn stairs. It also keeps the last place in the big room.
  await p.evaluate(()=>{
   // The big room is called Din stuga until Pip has been in another one.
   window.stairs={pos:null,wrong:null};window.bigRoom=()=>['Din stuga','Stora rummet'].includes(document.querySelector('.tentRoom').getAttribute('aria-label'));
   const look=()=>{
    if(bigRoom()){
     const pos=__farmTest.isle().run('pip.position.toArray()');stairs.pos=pos;
     if(Math.abs(pos[0])>1.53&&pos[2]>3.08)stairs.wrong=stairs.wrong||pos;
    }
    requestAnimationFrame(look);
   };look();
  });
  // Wait for what should happen, not for a time. A slow computer only takes
  // longer. Pip has finished once in the wanted room, or past the goal.
  const watch=async(name,want,goal)=>{
   await p.waitForFunction(([want,goal])=>{
    if(stairs.wrong||!bigRoom())return true;
    const [x,,z]=__farmTest.isle().run('pip.position.toArray()');
    return want==='Stora rummet'&&(goal.side?goal.side*x<=1.2:Math.hypot(x-goal.x,z-goal.z)<=.2);
   },[want,goal||null],{timeout:20000,polling:'raf'}).catch(()=>bad.push(name+': nothing happened'));
   const {pos,wrong}=await p.evaluate(()=>stairs);
   if(wrong)bad.push(name+' stood at '+wrong.map(n=>+n.toFixed(2)));
   return pos;
  };
  const start=([x,z])=>p.evaluate(([x,z])=>{__farmTest.isle().run(`pip.position.set(${x},.04,${z})`);stairs.pos=[x,.04,z];stairs.wrong=null;},[x,z]);
  // Two keys go down in the same instant. Were a frame to run in between, a
  // lone S on the landing would rightly climb, and test something else.
  const keys=(type,list)=>p.evaluate(([type,list])=>{for(const k of list)document.activeElement.dispatchEvent(new KeyboardEvent(type,{key:k,code:'Key'+k.toUpperCase(),bubbles:true,cancelable:true}));},[type,list]);
  const walk=async(name,from,list,want,goal)=>{
   await home();await start(from);await keys('keydown',list);
   const pos=await watch(name,want,goal);
   await keys('keyup',list);
   const got=await place();if(got!==want)bad.push(name+': '+got+' at '+pos.map(n=>+n.toFixed(2)));
   return pos;
  };
  const touch=async(name,from,to,want)=>{
   await home();await start(from);
   await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
   await p.touchscreen.tap(...await p.evaluate(([x,z])=>{
    const v=new THREE.Vector3(x,0,z).project(__farmTest.terrain.yard.morning.market.homeCamera);
    return [(1+v.x)*innerWidth/2,(1-v.y)*innerHeight/2];
   },to));
   const pos=await watch(name,want,{x:to[0],z:to[1]}),got=await place();
   if(got!==want)bad.push(name+': '+got+' at '+pos.map(n=>+n.toFixed(2)));
   return pos;
  };
  for(const [side,room,out,back] of [[1,'Källaren','d','a'],[-1,'Övervåningen','a','d']]){
   // A diagonal into the steps climbs them, from the room and from the front.
   for(const [x,z] of [[0,0],[1,2],[1.2,3.8]])await walk(`${room} S+${out} from ${x},${z}`,[side*x,z],['s',out],room);
   // Along the outer wall there is no way round the railing.
   await walk(room+' S along the wall',[side*4.05,2.4],['s'],room);
   await walk(room+' S+wall from the landing',[side*2.2,3.025],['s',out],room);
   for(const x of [3.7,4.05])await touch(`${room} touch behind the railing from ${x}`,[side*x,2.6],[side*4.2,4.1],room);
   // From the landing, the front door is still free to reach.
   const past=await walk(`${room} S+${back} toward the door`,[side*2.2,3.025],['s',back],'Stora rummet',{side});
   if(side*past[0]>1.6)bad.push(room+' did not pass the steps: '+past);
   for(const z of [3.9,4.2]){
    const pos=await touch(`${room} landing to mat ${z}`,[side*2.2,3.025],[0,z],'Stora rummet');
    if(Math.hypot(pos[0],pos[2]-z)>.2)bad.push(room+' mat not reached: '+pos);
   }
  }
  assert.deepEqual(errors,[]);assert.deepEqual(bad,[]);
  console.log(width,'Both stairs: diagonals, outer wall, touch and the way to the door passed');
 }finally{await Promise.race([b.close(),new Promise(r=>setTimeout(r,5000))])}
})().then(()=>process.exit(0),e=>{console.error(e.message);process.exit(1)})
