// Wall and ceiling pieces beside the loft and cellar windows, beam and rafters.
// The seed holds clocks hung against the first windows: none may move or vanish.
// Run with PIPS_BROWSER=chrome node tests/home-hang.js [capture-prefix] [tablet].
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs');
const capture=process.argv[2],width=process.argv[3]==='tablet'?1024:390,height=width===390?844:768;
(async()=>{
 const b=await chromium.launch({channel:process.env.PIPS_BROWSER,args:['--enable-unsafe-swiftshader']});
 try{
  const p=await b.newPage({viewport:{width,height},hasTouch:true}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/*',r=>{const u=new URL(r.request().url()),file=u.pathname.slice(1);return u.origin==='http://localhost'&&!file.includes('..')?r.fulfill({path:file==='test-isle.html'?'build/test-isle.html':file}):r.abort()});
  const seed=JSON.parse(fs.readFileSync('build/morning.json'));seed.position=[4.25,18.55];
  const floors=['loft','cellar'];
  seed.market.house={level:7,balance:0,wall:0,floor:0,decor:['tide#1','tide#2','tide#3','tide#4','tide#5','tide#6','pendant#7','pendant#8'],
   rooms:{loft:{wall:1,floor:1,dim:false},cellar:{wall:2,floor:2,dim:false}}};
  seed.market.furniture=[{key:'bed',x:-1.1,z:-1.1,turn:0},...floors.flatMap((room,i)=>[
   {key:'tide#'+(2*i+1),room,x:4.95,z:-.825,turn:0},{key:'tide#'+(2*i+2),room,x:0,z:-.275,turn:1}])];
  await p.addInitScript(seed=>{window.__farmTest=1;localStorage.setItem('morning-look-v2-1','{"name":"Sol"}');if(!localStorage.getItem('pips-first-morning-v2'))localStorage.setItem('pips-first-morning-v2',JSON.stringify(seed))},seed);
  const boot=()=>p.locator('#boot').waitFor({state:'hidden',timeout:90000});
  await p.goto('http://localhost/test-isle.html?terrain=northwest&brook=1&mill=1&quality=ultra&nolog=1&start=home&projection=stable&opening=landing&season=summer&days=1');
  await boot();
  const tap=s=>p.locator('.tentRoom button[aria-label="'+s+'"]').tap({timeout:8000});
  const state=()=>p.evaluate(()=>__farmTest.terrain.yard.morning.market.exportState());
  const enter=async()=>{await p.evaluate(()=>{const m=__farmTest.terrain.yard.morning;m.market.enter(m.plan.homes.find(h=>h.owner==='pip'))});await p.waitForTimeout(1700);};
  const at=(data,key)=>{const {x,z,turn,room}=data.furniture.find(o=>o.key===key);return [room,+x.toFixed(3),+z.toFixed(3),turn];};
  const shot=async n=>{await p.waitForTimeout(700);if(capture)await p.screenshot({path:'build/double-pass/'+capture+'-'+width+'-'+n+'.png'});console.log(width,n);};
  // Touch the projected world point, exactly as the active editing lens sees it.
  const touch=async (x,y,z)=>{
   const [u,v,hit]=await p.evaluate(([x,y,z])=>{
    const q=new THREE.Vector3(x,y,z).project(__farmTest.terrain.yard.morning.market.homeCamera),u=(1+q.x)*innerWidth/2,v=(1-q.y)*innerHeight/2;
    return [u,v,document.elementFromPoint(u,v)?.className];
   },[x,y,z]);
   assert(hit?.startsWith('tentRoom'),'covered by '+hit);await p.touchscreen.tap(u,v);
  };
  const verify=(data,label)=>{for(const [i,room] of floors.entries()){
   assert.deepEqual(at(data,'tide#'+(2*i+1)),[room,4.95,-.825,0],label);
   assert.deepEqual(at(data,'tide#'+(2*i+2)),[room,0,-.275,1],label);
  }};
  await enter();verify(await state(),'after loading');
  for(const [i,room] of floors.entries()){
   await tap(i?'Källaren':'Övervåningen');
   // Highest row, on the room side of the right-hand pane.
   await tap('Möblera');await tap('Havsklocka '+(5+i)+', placera');await p.waitForTimeout(300);
   await touch(1.65,2.2,-3.42);await shot(room+'Wall');await tap('Placera här');
   assert.deepEqual(at(await state(),'tide#'+(5+i)),[room,1.65,-.825,0]);
   // The back corner, right below the beam or the foot of the roof.
   await tap('Möblera');await tap('Taklampa '+(1+i)+', placera');await p.waitForTimeout(300);
   await touch(-4.95,2.16,-2.75);await shot(room+'Ceiling');await tap('Placera här');
   assert.deepEqual(at(await state(),'pendant#'+(7+i)),[room,-4.95,-2.75,0]);
   await shot(room+'Hung');await tap('Till stora rummet');
  }
  // A rug may lie beside the way down, never across the opening.
  await tap('Möblera');await tap('Vävd matta, placera');await p.waitForTimeout(300);
  await touch(2.75,0,3.6);await shot('rugHole');
  assert(await p.locator('.tentRoom button[aria-label="Får inte plats här, flytta lite"]').isVisible());
  await touch(2.75,0,1.6);await tap('Placera här');
  const rug=(await state()).furniture.find(o=>o.key==='mat');assert(!rug.room&&rug.z+1.1<=3.301,'rug at '+rug.z);
  const before=(await state()).furniture.length;verify(await state(),'after decorating');
  await tap('Gå ut');
  await p.waitForFunction(n=>JSON.parse(localStorage.getItem('pips-first-morning-v2')).market.furniture.length===n,before,{timeout:60000});
  await p.reload();await boot();await enter();
  const again=await state();verify(again,'after reload');assert.equal(again.furniture.length,before);
  for(const [i,room] of floors.entries())assert.equal(at(again,'pendant#'+(7+i))[0],room);
  assert.deepEqual(errors,[]);
  console.log('Hanging pieces beside both new windows, untouched clocks and reload passed');
 }finally{await Promise.race([b.close(),new Promise(r=>setTimeout(r,5000))])}
})().then(()=>process.exit(0),e=>{console.error(e);process.exit(1)})
