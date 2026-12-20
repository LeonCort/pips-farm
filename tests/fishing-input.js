// Check actual pointer, keyboard and assisted catches through to the guide.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:process.env.PIPS_BROWSER,args:['--enable-unsafe-swiftshader']});
 try{
 for(const mode of ['water','touch','keyboard','assist']){
 const p=await b.newPage({hasTouch:true,viewport:{width:390,height:844},reducedMotion:mode==='keyboard'?'reduce':'no-preference'});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
 await p.addInitScript(()=>window.__farmTest=1);
 let url='http://localhost/test-isle.html?terrain=northwest&brook=1&mill=1&quality=ultra&nolog=1&start=home&practice=1&projection=stable&opening=landing&season=summer&days=1&moves=1&tools=1&angling=demo';
 await p.route('**/*',r=>{
   const u=new URL(r.request().url()),file=decodeURIComponent(u.pathname.slice(1));
   if(u.origin!=='http://localhost'||file.includes('..'))return r.abort();
   return r.fulfill({path:file==='test-isle.html'?'build/'+file:file});
 });
 if(mode==='keyboard')url=url.replace('quality=ultra','quality=low');
 await p.goto(url);await p.locator('#boot').waitFor({state:'hidden',timeout:90000});
 const tap=k=>p.locator('[data-angler='+k+']').tap({timeout:9000});
 if(mode==='touch'){
   await p.locator('.brookUI button.pack').tap();
   await p.locator('[data-item=bait]').tap();
   await p.locator('[data-angler=throw]').waitFor({state:'visible'});
   await p.touchscreen.tap(244,266);
   await p.waitForFunction(()=>__farmTest.terrain.yard.morning.wallet.fed!=null);
   assert.deepEqual(await p.evaluate(()=>{const m=__farmTest.terrain.yard.morning;return [m.active,m.wallet.bait]}),['rod',0]);
 }
 await tap('cast');

   await p.locator('[data-angler=reel]').waitFor({state:'visible'});
   if(mode==='water')await p.touchscreen.tap(244,266);
   if(mode==='touch')await tap('reel');
   if(mode==='keyboard')await p.keyboard.press('e');
   await p.waitForFunction(()=>__farmTest.terrain.yard.morning.busy?.fishing?.phase==='show');
   assert.equal(await p.evaluate(()=>__farmTest.terrain.yard.morning.busy.fishing.pulled),mode!=='assist');
   if(mode==='touch'){
     // Pausing during the turn must not award a fish or lose the reveal.
     await p.waitForFunction(()=>__farmTest.terrain.yard.morning.busy?.fishing?.pose>=.89);
     await p.locator('#menuBtn').tap();
     await p.locator('.m2play').waitFor({state:'visible'});
     const read=()=>p.evaluate(()=>{
       const m=__farmTest.terrain.yard.morning;
       return [m.busy?.fishing?.pose,m.bag.fish||0];
     });
     const paused=await read();
     assert(paused[0]>=.89&&paused[1]===0);
     await p.waitForTimeout(1700);
     assert.deepEqual(await read(),paused);
     await p.locator('.m2play').tap();
   }
   await p.locator('.riverReveal').waitFor({state:'visible'});
   assert.equal(await p.locator('.riverReveal').textContent(),mode==='touch'?'Lax':'Röding');
   assert.deepEqual(await p.evaluate(()=>__farmTest.isle().run(
     'islandFinishAudit(window.__farmTest.terrain.scene).gaps')),[]);
   await tap('prize');
 assert.deepEqual(await p.evaluate(()=>{const m=__farmTest.terrain.yard.morning;return [m.bag.fish,m.wallet.found.fish,document.activeElement.dataset.fish]}),[1,1,mode==='touch'?'salmon':'char']);
 assert.deepEqual(errors,[]);console.log(mode,'passed');await p.close();
 }
 }catch(e){console.error(e);process.exitCode=1}finally{await b.close()}
})();
