// Fishing prototype matched gameplay captures and interaction checks.
const {chromium}=require('playwright'),fs=require('fs'),assert=require('assert');
const small=process.argv[3]==='small',label=process.argv[2],out='build/double-pass/'+label;
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await chromium.launch({channel:process.env.PIPS_BROWSER,args:['--enable-unsafe-swiftshader']});
 try{
 for(const portrait of [false,true]){
 const page=await browser.newPage({viewport:portrait?{width:390,height:844}:{width:1024,height:768}});
 const errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await page.route('**/*',r=>{
 const u=new URL(r.request().url()),file=decodeURIComponent(u.pathname.slice(1));
 if(u.origin!=='http://localhost'||file.includes('..'))return r.abort();
 return r.fulfill({path:file==='test-isle.html'?(label==='stage2'?'build/double-pass/plate2B.html':'build/'+file):file});
 });
 await page.addInitScript(()=>{
   window.__farmTest=1;
   // Pause only the game frame queue during capture, so screenshot latency
   // cannot swallow the brief splash or the first feeding turn.
   const raf=window.requestAnimationFrame.bind(window),queue=[];
   window.requestAnimationFrame=cb=>raf(t=>{
     if(window.freezeRiver)queue.push(cb);else cb(t);
   });
   window.resumeRiver=()=>{window.freezeRiver=false;queue.splice(0).forEach(cb=>window.requestAnimationFrame(cb));};
   window.riverClock=raf;
 });
 await page.goto('http://localhost/test-isle.html?terrain=northwest&brook=1&mill=1&quality=ultra&nolog=1&start=home&practice=1&projection=stable&opening=landing&season=summer&days=1&tools=1'+'&moves=1&angling=demo'+(label.startsWith('baseline')?'&fishing=previous':'')+(portrait?'&rain=1':''));
 await page.locator('#boot').waitFor({state:'hidden',timeout:90000});
 const shot=async name=>{
   const stem=out+'/'+(portrait?'phone':'pad')+name;
   await page.screenshot({path:stem+'.png'});
   fs.writeFileSync(stem+'.json',await page.evaluate(()=>__farmTest.isle().run('JSON.stringify(renderer.info.render)')));
 };
 if(small){
   await page.evaluate(()=>{
     const {errands,wallet}=__farmTest.terrain.yard.morning,n=errands.sites.find(o=>o.water&&o.pos[0]===11);
     wallet.goldRod=true;
     window.__pip.position.set(n.pos[0],window.__pip.position.y,n.pos[1]);
     __farmTest.terrain.goal.copy(window.__pip.position);
   });
 }
 await page.waitForTimeout(1400);await shot('bank');
 if(!label.startsWith('baseline')){
   const read=()=>page.evaluate(()=>{const {wallet,bag}=__farmTest.terrain.yard.morning;return [wallet.coins,wallet.bait,bag.fish||0]});
   const tap=k=>page.locator('[data-angler="'+k+'"]').click({timeout:12000});

   if(!small){
   await tap('bait');await page.waitForTimeout(650);await shot('inventory');await page.locator('[data-item=bait]').click();await page.waitForTimeout(800);await shot('equipped');await tap('throw');
   await page.waitForFunction(()=>__farmTest.terrain.yard.morning.wallet.fed!=null);
   await page.waitForTimeout(1700);
   }
   await page.evaluate(()=>{
     const stops=[.12,.21,.45,.68,.747,.77,.802,.855,.87,.882,.901,.925,.94,.95,.962,.973,.982,.992];
     function tick(){
       const b=__farmTest.terrain.yard.morning.busy;
       if(!window.freezeRiver&&b&&(b.fishing?.pose??b.time/b.duration)>=stops[0]){
         window.freezeRiver=true;stops.shift();
       }
       if(stops.length)window.riverClock(tick);
     }
     window.riverClock(tick);
   });
   await tap('cast');
   for(const name of ['wind','release','wait','bite','turn','pull','surface','air','pivot','face','hold','identify','land','lower','settle','tuck','bag','rest']){
     await page.waitForFunction(()=>window.freezeRiver,null,{polling:25,timeout:15000});
     if(label!=='stage2'&&['hold','identify'].includes(name)){
       const card=page.locator('.riverReveal');
       assert.equal(await card.isVisible(),name==='identify');
       if(name==='identify'){
         assert.equal(await card.textContent(),small?'Mört':'Lax');
         assert(Math.abs(await page.evaluate(()=>__pip.rotation.y))<.01);
         assert.deepEqual(await read(),[6,small?1:0,0]);
       }
     }
     await shot(name);
     if(name==='bite'&&label!=='stage2'){
       assert(await page.locator('[data-angler=reel]').isVisible());
       await page.evaluate(()=>document.querySelector('[data-angler=reel]').click());
     }
     await page.evaluate(()=>window.resumeRiver());
   }
   await page.waitForFunction(()=>__farmTest.terrain.yard.morning.bag.fish===1);
   await page.waitForTimeout(380);await shot('reward');
   if(label!=='stage2'){
     assert(await page.locator('.riverReveal').isHidden());
     assert.equal(await page.locator('.riverPrize strong').textContent(),small?'Mört':'Lax');
   }
   assert.deepEqual(await read(),[6,small?1:0,1]);
   assert.deepEqual(errors,[]);
 }
 await page.close();
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
