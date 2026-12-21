// Tent decorating: real Chrome touch events for jitter, drag, grab offset and cancellation.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:process.env.PIPS_BROWSER,args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 try{
 for(const width of [1024,390]){
 const p=await b.newPage({viewport:{width,height:width===390?844:768},hasTouch:true}),errors=[];
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200))});
 await p.route('**/*',r=>{const u=new URL(r.request().url()),file=u.pathname.slice(1);return u.origin==='http://localhost'&&!file.includes('..')?r.fulfill({path:file==='test-isle.html'?'build/test-isle.html':file}):r.abort()});
 await p.addInitScript(()=>window.__farmTest=1);
 await p.goto('http://localhost/test-isle.html?terrain=northwest&brook=1&mill=1&quality=ultra&nolog=1&start=home&practice=1&projection=stable&opening=landing&season=summer&days=1&interior=pip&visit=1');
 await p.locator('#boot').waitFor({state:'hidden',timeout:120000});

 await p.locator('[aria-label="Placera fältsäng"]').tap({timeout:60000});
 await p.waitForTimeout(1000);
 const client=await p.context().newCDPSession(p);
 const touch=(type,x,y)=>client.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:x===undefined?[]:[{x,y,id:1}]});
 const state=()=>p.evaluate(async()=>{await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));const o=__farmTest.terrain.yard.morning.market.editing;return o&&[o.gx,o.gz,o.turn]});
 const [x,y]=width===390?[195,370]:[512,324];
 const start=await state();
 await touch('Start',x,y);
 const down=await state();
 await touch('Move',x,y+2);
 const wobble=await state();
 await touch('Move',x,y+60);
 const drag=await state();
 await touch('Move',x,y);
 const back=await state();await touch('End');
 console.log(width,{start,down,wobble,drag,back});
 assert.deepEqual(wobble,down);assert.deepEqual(back,down);assert.notDeepEqual(drag,down);
 await p.locator('[aria-label="Avbryt"]').tap();
 await p.locator('[aria-label="Placera fältsäng"]').tap();
 await p.waitForTimeout(600);
 const [fx,fy]=width===390?[122,367]:[380,287];
 await touch('Start',fx,fy);assert.deepEqual(await state(),start);
 await touch('Move',fx+65,fy);assert.notDeepEqual(await state(),start);
 await touch('Cancel');assert(await state());
 await p.locator('[aria-label="Avbryt"]').tap();
 for(const [x,z] of [[-1.8,0],[1.8,0],[-1.56,.736]]){
   await p.evaluate(([x,z])=>__farmTest.isle().run('pip.position.set('+x+',.04,'+z+')'),[x,z]);
   await p.locator('[aria-label="Placera fältsäng"]').tap();
   await p.locator('button[aria-label="Placera här"]').waitFor({timeout:5000});
   await p.locator('[aria-label="Avbryt"]').tap();
 }
 if(width===390){
   await p.locator('[aria-label="Placera fältsäng"]').tap();
   for(const [w,h] of [[320,568],[390,844],[568,320],[667,375],[844,390],[600,800],[768,1024],[820,1180],[1024,768]]){
     await p.setViewportSize({width:w,height:h});
     await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
     const buttons=await p.locator('.tentEdit button').evaluateAll(nodes=>nodes.map(b=>{
       const r=b.getBoundingClientRect(),s=b.querySelector('small')?.getBoundingClientRect();
       return {name:b.getAttribute('aria-label'),visible:r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight,
         inset:s?Math.min(s.left-r.left,r.right-s.right,r.bottom-s.bottom):99};
     }));
     assert.equal(buttons.length,7);
     for(const b of buttons)assert(b.visible&&b.inset>=3,w+'x'+h+' '+JSON.stringify(b));
   }
 }
 assert.deepEqual(errors,[]);await p.close();console.log(width,'passed');
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
