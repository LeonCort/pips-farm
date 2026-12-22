// First Morning phase 3 touch regression. Use the same build/morning.json fixture as home-cottage.js.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs');
const views=process.argv.length>2?process.argv.slice(2):['tablet','phone'];
(async()=>{
 const b=await chromium.launch({channel:process.env.PIPS_BROWSER,args:['--enable-unsafe-swiftshader']});
 try{
 for(const view of views){
 const width=view==='landscape'?844:view==='phone'||view==='floors'?390:1024;
 const p=await b.newPage({viewport:{width,height:width===844?390:width===390?844:768},hasTouch:true}),errors=[];
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200))});
 await p.route('**/*',r=>{const u=new URL(r.request().url()),file=u.pathname.slice(1);return u.origin==='http://localhost'&&!file.includes('..')?r.fulfill({path:file==='test-isle.html'?'build/test-isle.html':file}):r.abort()});
 const seed=JSON.parse(fs.readFileSync('build/morning.json'));seed.position=[4.25,18.55];
 seed.market.house={level:1,balance:24,wall:0,floor:0};
 seed.bag.wood=30;seed.bag.stone=25;seed.market.furniture=[{key:'bed',x:-1.1,z:-1.1,turn:0},{key:'table',x:1.1,z:-1.1,turn:0},{key:'mat',x:1.1,z:-1.1,turn:0}];
 await p.addInitScript(seed=>{window.__farmTest=1;localStorage.setItem('morning-look-v2-1','{"name":"Sol"}');if(!localStorage.getItem('pips-first-morning-v2'))localStorage.setItem('pips-first-morning-v2',JSON.stringify(seed))},seed);
 await p.goto('http://localhost/test-isle.html?terrain=northwest&brook=1&mill=1&quality='+(view==='low'||view==='full'?view:'ultra')+'&nolog=1&start=home&projection=stable&opening=landing&season=summer&days=1'+(view.includes('rain')?'&rain=1':''));
 await p.locator('#boot').waitFor({state:'hidden',timeout:90000});
 const shot=async n=>{await p.waitForTimeout(1400);console.log(view,n)};
 const tap=s=>p.locator('button[aria-label="'+s+'"]').tap({timeout:8000});
 const enter=async owner=>{await p.waitForFunction(()=>{const m=__farmTest.terrain.yard.morning;return !m.market.visit&&!m.busy;});await p.evaluate(owner=>{const m=__farmTest.terrain.yard.morning;m.market.enter(owner==='pip'?m.plan.homes.find(h=>h.owner==='pip'):{owner,pos:[4,18]})},owner);await p.waitForTimeout(1400)};
 await enter('host');await tap('Öboden');await shot('shop');await tap('Stäng');await tap('Tillverka verktyg');await shot('bench');await tap('Stäng');
 const state=()=>p.evaluate(()=>__farmTest.terrain.yard.morning.market.exportState());
 const acquire=async (k,b=true,n)=>{
   await tap(b?'Tillverka verktyg':'Öboden');await tap(b?'Bygg möbler':'Köp möbler');
   if(n)await shot(n);
   await tap(k);await tap((b?'Bygg ':'Köp ')+k);await tap('Okej');
 };
 await acquire('Bordslampa',true,'recipes');await acquire('Taklampa');await acquire('Havsklocka');await acquire('Sammetspall',false,'wares');await acquire('Sammetspall',false);
 await tap('Gå ut');await enter('pip');
 const place=async(k,view,steps=[])=>{
   await tap('Möblera');await tap(k+', placera');for(const t of steps)await tap(t);
   if(view)await shot(view);await tap('Placera här');
 };
 await place('Bordslampa','surface');await place('Taklampa','overhead');
 await tap('Möblera');await tap('Havsklocka, placera');await shot('wall');
 for(let i=0;i<3;i++)await tap('Flytta åt höger');
 await shot('window');assert(await p.locator('.tentBad').isVisible());
 for(let i=0;i<3;i++)await tap('Flytta åt vänster');
 {
   for(const [name,turn] of [['left',1],['right',3],['back',0]]){
     await tap('Nästa vägg');await shot(name);await tap('Placera här');await shot(name+'Placed');
     assert.deepEqual(await p.evaluate(()=>{
       const o=__farmTest.terrain.yard.morning.market.furniture.get('tide#3');
       return [o.turn,o.mesh.visible,!!o.mesh.parent];
     }),[turn,true,true]);
     await tap('Möblera');await tap('Havsklocka, flytta');
   }
 }
 await tap('Placera här');await place('Sammetspall 1','seat',['Flytta åt vänster']);await place('Sammetspall 2',null,['Flytta framåt']);
 await tap('Möblera');await tap('Fond');await shot('corner');
 if(width===1024){
   // Pip walks to the pouf now, so the camera has moved. Aim at the lamps themselves.
   const lamp=async key=>{const at=await p.evaluate(key=>{const m=__farmTest.terrain.yard.morning.market,o=m.furniture.get(key).mesh.position;
     const v=o.clone();v.y+=.3;v.project(m.homeCamera);return [(v.x+1)*innerWidth/2,(1-v.y)*innerHeight/2];},key);await p.touchscreen.tap(...at);};
   await p.touchscreen.tap(561,354);await shot('sit');await tap('Res dig');await p.waitForTimeout(1400);
   await lamp('reading#1');await shot('lampoff');
   assert((await state()).furniture.find(o=>o.key==='reading#1').off);
   await tap('Möblera');await tap('Bordslampa, flytta');await shot('offmove');
   assert(await p.evaluate(()=>!__farmTest.terrain.yard.morning.market.editing.mesh.getObjectByName('halo').visible));
   await tap('Avbryt');await p.waitForTimeout(1400);
   await lamp('reading#1');
   await lamp('pendant#2');assert((await state()).furniture.find(o=>o.key==='pendant#2').off);
   await lamp('pendant#2');
 }
 await tap('Möblera');await shot('stock');await tap('Stäng');
 const saved=await state();
 const get=id=>saved.furniture.find(o=>o.key===id);
 assert.equal(get('reading#1').on,'table');
 assert.equal(get('pendant#2').x,get('table').x);
 assert.equal(get('pendant#2').z,get('table').z);
 await p.waitForTimeout(1700);await p.reload();await p.locator('#boot').waitFor({state:'hidden',timeout:90000});
 assert.deepEqual(await state(),saved);await enter('pip');await shot('reload');
 await tap('Möblera');await tap('Förvaring');await tap('Litet bord, lägg undan');await tap('Stäng');
 assert.equal((await state()).packed.length,1);
 await tap('Möblera');await tap('Litet bord, placera');await tap('Placera här');
 assert.equal((await state()).furniture.find(o=>o.key==='reading#1').on,'table');
 await tap('Möblera');await tap('Byt ljus');await shot('dim');
 console.log('Craft, purchase, five layers, duplicate seats, accent and reload passed');
 assert.deepEqual(errors,[]);await p.close();
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
