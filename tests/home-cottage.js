// First Morning cottage. Prepare the journal with
// PIPS_MORNING_FIXTURE=build/morning.json node tests/island-coverage.js low brook full mill opening landing days
// Run with PIPS_BROWSER=chrome node tests/home-cottage.js [--interrupt].
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs');
const interrupt=process.argv.includes('--interrupt');
(async()=>{
 const b=await chromium.launch({channel:process.env.PIPS_BROWSER,args:['--enable-unsafe-swiftshader']});
 try{

 const width=390;
 const p=await b.newPage({viewport:{width,height:844},hasTouch:true}),errors=[];
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200))});
 await p.route('**/*',r=>{const u=new URL(r.request().url()),file=u.pathname.slice(1);return u.origin==='http://localhost'&&!file.includes('..')?r.fulfill({path:file==='test-isle.html'?'build/test-isle.html':file}):r.abort()});
 const seed=JSON.parse(fs.readFileSync('build/morning.json'));seed.position=[4.25,18.55];
 seed.market.house={level:0,balance:0,wall:0,floor:0};
 seed.market.furniture=[{key:'bed',x:-1.1,z:-1.1,turn:0},{key:'table',x:1.1,z:-1.1,turn:0},{key:'mug',x:1.1,z:-1.1,turn:0,on:'table'},{key:'mat',x:.55,z:-.55,turn:0}];
 await p.addInitScript(seed=>{window.__farmTest=1;localStorage.setItem('morning-look-v2-1','{"name":"Sol"}');if(!localStorage.getItem('pips-first-morning-v2'))localStorage.setItem('pips-first-morning-v2',JSON.stringify(seed))},seed);
 await p.goto('http://localhost/test-isle.html?terrain=northwest&brook=1&mill=1&quality=ultra&nolog=1&start=home&projection=stable&opening=landing&season=summer&days=1');
 await p.locator('#boot').waitFor({state:'hidden',timeout:90000});
 const tap=async s=>{await p.locator('.tentRoom button[aria-label="'+s+'"]').tap({timeout:8000});await p.waitForFunction(()=>!__farmTest.terrain.yard.morning.market.visit?.leaving);};
 const state=()=>p.evaluate(()=>__farmTest.terrain.yard.morning.market.exportState());
 const enter=async owner=>{await p.waitForFunction(()=>{const m=__farmTest.terrain.yard.morning;return !m.market.visit&&!m.busy;});await p.evaluate(owner=>{const m=__farmTest.terrain.yard.morning;m.market.enter(owner==='pip'?m.plan.homes.find(h=>h.owner==='pip'):{owner,pos:[4,18]})},owner);await p.waitForTimeout(1700)};
 const shop=async()=>{await enter('host');await tap('Öboden');await tap('Din stuga')};
 const saved=async expr=>p.waitForFunction(expr,null,{timeout:120000});
 const reload=async()=>{await p.reload();await p.locator('#boot').waitFor({state:'hidden',timeout:90000});};
 await shop();
 const key=k=>p.keyboard.press(k);
 await key('Enter');assert(!(await state()).house.order);
 await tap('Din stuga');await key('ArrowRight');await key('Enter');await tap('Okej');await tap('Gå ut');
 await saved(()=>JSON.parse(localStorage.getItem('pips-first-morning-v2')).market.house.order?.day===13);
 const before=await state();
 if(interrupt){
 await enter('pip');await tap('Sov till nästa morgon');
 await saved(()=>__farmTest.terrain.yard.morning.market.sleepView?.phase==='night');
 await reload();assert.deepEqual(await state(),before);
 console.log('Interrupted before dawn, order intact');
 await enter('pip');await tap('Sov till nästa morgon');
 await saved(()=>__farmTest.terrain.yard.morning.market.sleepView?.dawned);
 await reload();assert.deepEqual(await state(),before);
 console.log('Interrupted during reveal, order intact');
 }
 await enter('pip');await tap('Sov till nästa morgon');
 await saved(()=>JSON.parse(localStorage.getItem('pips-first-morning-v2')).market.house.level===1);
 await reload();
 const done=await state();assert.equal(done.house.level,1);assert.equal(done.house.balance,24);assert(!done.house.order);
 assert.deepEqual(done.furniture,before.furniture);
 assert.deepEqual(await p.evaluate(()=>{const s=JSON.parse(localStorage.getItem('pips-first-morning-v2'));return [s.wallet.day,s.wallet.coins]}),[13,68]);
 await enter('pip');
 for(const a of ['Tapet','Golv','Byt ljus']){await tap('Möblera');await tap(a)}
 await tap('Möblera');await tap('Förvaring');await tap('Litet bord, lägg undan');
 assert.equal((await state()).furniture.length,2);await tap('Ångra flytt');assert.deepEqual((await state()).furniture,before.furniture);
 await tap('Gå ut');await shop();await key('ArrowRight');await key('Enter');
 await saved(()=>JSON.parse(localStorage.getItem('pips-first-morning-v2')).market.house.balance===20);
 await reload();
 assert.deepEqual((await state()).house,{level:1,balance:20,wall:1,floor:1,dim:true});assert.deepEqual((await state()).furniture,before.furniture);
 // The arrow key must still walk out through the porch after upgrading.
 await enter('pip');await p.keyboard.down('ArrowDown');
 await saved(()=>!__farmTest.terrain.yard.morning.market.visit);await p.keyboard.up('ArrowDown');
 const funds=n=>p.evaluate(n=>__farmTest.terrain.yard.morning.wallet.coins=n,n);
 await funds(0);await shop();await key('ArrowRight');await key('Enter');
 assert.equal((await state()).house.balance,20);
 await funds(23);
 for(let i=1;i<=5;i++){
   await tap('Din stuga');await key('ArrowRight');await key('Enter');
   assert.equal((await state()).house.balance,20-4*i);
   await tap('Okej');await tap('Öboden');
 }
 assert.equal(await p.evaluate(()=>__farmTest.terrain.yard.morning.wallet.coins),3);
 // The next expansion arrow is ivory, while the original coral roof keeps its colour.
 const ink=await p.locator('.tentRoom button[aria-label="Din stuga"] svg').evaluateAll(icons=>
   icons.map((svg,i)=>getComputedStyle(svg.querySelector(i?'path':'path[stroke]')).stroke));
 assert.deepEqual(ink,['rgb(223, 105, 71)','rgb(255, 248, 223)']);
 await tap('Din stuga');await tap('Tillbaka');assert.equal((await state()).house.balance,0);assert(!(await state()).house.order);
 console.log('Arrow exit, zero funds and complete payoff passed');
 console.log('Cottage order, wake, storage, undo, repayment and reload passed');
 assert.deepEqual(errors,[]);await p.close();
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
