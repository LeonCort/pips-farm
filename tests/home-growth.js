// First Morning room growth. Prepare the journal with
// PIPS_MORNING_FIXTURE=build/morning.json node tests/island-coverage.js low brook full mill opening landing days
// Run with PIPS_BROWSER=chrome node tests/home-growth.js [capture-prefix] [tablet].
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs');
const capture=process.argv[2];
(async()=>{
 const b=await chromium.launch({channel:process.env.PIPS_BROWSER,args:['--enable-unsafe-swiftshader']});
 try{

 const width=process.argv[3]==='tablet'?1024:390;
 const p=await b.newPage({viewport:{width,height:width===390?844:768},hasTouch:true}),errors=[];
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200))});
 await p.route('**/*',r=>{const u=new URL(r.request().url()),file=u.pathname.slice(1);return u.origin==='http://localhost'&&!file.includes('..')?r.fulfill({path:file==='test-isle.html'?'build/test-isle.html':file}):r.abort()});
 const seed=JSON.parse(fs.readFileSync('build/morning.json'));seed.position=[4.25,18.55];
 seed.market.house={level:4,balance:0,wall:0,floor:0,decor:['tide#1','bed#2']};
 seed.market.furniture=[{key:'bed',x:-1.1,z:-1.1,turn:0},{key:'table',x:3.85,z:0,turn:0},
  {key:'mug',x:3.85,z:0,turn:0,on:'table'},{key:'mat',x:.55,z:-.55,turn:0},{key:'tide#1',x:0,z:-.275,turn:3}];
  await p.addInitScript(seed=>{window.__farmTest=1;localStorage.setItem('morning-look-v2-1','{"name":"Sol"}');if(!localStorage.getItem('pips-first-morning-v2'))localStorage.setItem('pips-first-morning-v2',JSON.stringify(seed))},seed);
 await p.goto('http://localhost/test-isle.html?terrain=northwest&brook=1&mill=1&quality=ultra&nolog=1&start=home&projection=stable&opening=landing&season=summer&days=1');
 await p.locator('#boot').waitFor({state:'hidden',timeout:90000});
 const tap=async s=>{await p.locator('.tentRoom button[aria-label="'+s+'"]').tap({timeout:8000});await p.waitForFunction(()=>!__farmTest.terrain.yard.morning.market.visit?.leaving);};
 const state=()=>p.evaluate(()=>__farmTest.terrain.yard.morning.market.exportState());
 const enter=async owner=>{await p.waitForFunction(()=>{const m=__farmTest.terrain.yard.morning;return !m.market.visit&&!m.busy;});await p.evaluate(owner=>{const m=__farmTest.terrain.yard.morning;m.market.enter(owner==='pip'?m.plan.homes.find(h=>h.owner==='pip'):{owner,pos:[4,18]})},owner);await p.waitForTimeout(1700)};
 const shop=async()=>{await enter('host');await tap('Öboden');await tap('Din stuga')};
 const saved=async expr=>p.waitForFunction(expr,null,{timeout:120000});
 const reload=async()=>{await p.reload();await p.locator('#boot').waitFor({state:'hidden',timeout:90000});};
 const shot=async n=>{
   await p.waitForTimeout(1200);
   if(capture)await p.screenshot({path:'build/double-pass/'+capture+'-'+width+'-'+n+'.png'});
   console.log(width,n);
 };
 await shop();await shot('proposal');await tap('Tillbaka');assert(!(await state()).house.order);
 await tap('Din stuga');await tap('Beställ stuga');await tap('Okej');await tap('Gå ut');
 await enter('pip');await shot('before');await tap('Bakre rummet');
 await tap('Möblera');await tap('Gästsäng 2, placera');await tap('Placera här');
 for(const k of ['Golv','Tapet','Byt ljus']){await tap('Möblera');await tap(k)}
 await shot('bedroom');await tap('Sov till nästa morgon');
 await saved(()=>JSON.parse(localStorage.getItem('pips-first-morning-v2')).market.house.level===5);
 await shot('dawn');await tap('Till stora rummet');await shot('expanded');
 const data=await state(),get=k=>data.furniture.find(o=>o.key===k);
 assert.equal(data.house.balance,184);assert.equal(get('bed#2').room,'rear');
 assert(data.house.rooms.rear.dim&&!data.house.dim);assert.notEqual(get('table').x,3.85);
 assert.equal(get('mug').x,get('table').x);assert.equal(get('mug').z,get('table').z);
 assert(get('tide#1').turn!==3||Math.abs(get('tide#1').x)>=1.65);
 await tap('Högra rummet');await tap('Möblera');await tap('Blomkruka, placera');await tap('Placera här');
 await tap('Till stora rummet');await tap('Möblera');await tap('Husets utsida');
 const portrait=()=>p.locator('.hmFacade canvas').evaluate(c=>c.toDataURL());
 const original=await portrait();
 await tap('Tak');assert.notEqual(await portrait(),original);await tap('Avbryt');assert.equal((await state()).house.roof,undefined);
 await tap('Husets utsida');
 assert.equal(await portrait(),original);
 for(const k of ['Tak','Dörr','Fasad','Husstil','Brevlåda','Flytta lådan']){
   const prior=await portrait();await tap(k);assert.notEqual(await portrait(),prior,k);
 }
 await p.setViewportSize({width:568,height:320});
 assert(await p.locator('.hmFacade button').evaluateAll(bs=>bs.every(b=>{
   const r=b.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight&&b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
 })));
 await p.setViewportSize({width,height:width===390?844:768});
 await shot('styles');await tap('Spara utsidan');
 await saved(()=>JSON.parse(localStorage.getItem('pips-first-morning-v2')).market.house.side===1);
 await tap('Högra rummet');await tap('Möblera');await tap('Byt ljus');
 await saved(()=>JSON.parse(localStorage.getItem('pips-first-morning-v2')).market.house.rooms.right.dim);
 await reload();const restored=await state();assert.equal(restored.house.level,5);assert.equal(restored.house.roof,1);
 assert.equal(restored.furniture.find(o=>o.key==='plant').room,'right');
 assert(restored.house.rooms.rear.dim&&restored.house.rooms.right.dim&&!restored.house.dim);await enter('pip');await tap('Högra rummet');await shot('restored');
 await tap('Till stora rummet');await shot('rightDoor');
 assert.deepEqual(errors,[]);await p.close();
 console.log('Cancel, build, guest sleep, doorway relocation, finishes, exterior and reload passed');
 }finally{await b.close()}
})().then(()=>process.exit(0),e=>{console.error(e);process.exit(1)})
