// Bait shares the backpack and tool wheel, but keeps the original nine number keys.
const out='build/double-pass/'+(process.argv[2]||'bait-pack');
require('fs').mkdirSync(out,{recursive:true});
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:process.env.PIPS_BROWSER,args:['--enable-unsafe-swiftshader']});
 try{

 const p=await b.newPage({hasTouch:true,viewport:{width:390,height:844}});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
 await p.addInitScript(()=>window.__farmTest=1);
 const url='http://localhost/test-isle.html?terrain=northwest&brook=1&mill=1&quality=full&nolog=1&start=home&practice=1&projection=stable&opening=landing&season=summer&days=1&moves=1&tools=1&angling=demo';
 await p.route('**/*',r=>{
   const u=new URL(r.request().url()),file=decodeURIComponent(u.pathname.slice(1));
   if(u.origin!=='http://localhost'||file.includes('..'))return r.abort();
   return r.fulfill({path:file==='test-isle.html'?'build/'+file:file});
 });

 await p.goto(url);await p.locator('#boot').waitFor({state:'hidden',timeout:90000});
 const tap=k=>p.locator('[data-angler='+k+']').tap({timeout:9000});
 const bait=p.locator('.pocketShade [data-item=bait]'),rod=p.locator('.pocketShade [data-number="3"]');
 const active=()=>p.evaluate(()=>__farmTest.terrain.yard.morning.active);
 await tap('buy');await tap('buy');await tap('buy');
 await p.keyboard.press('q');
 await bait.waitFor({state:'visible'});
 assert.equal(await bait.textContent(),'10');
 assert.equal(await bait.getAttribute('data-number'),null);
 await p.waitForTimeout(600);
 await p.screenshot({path:out+'/phonewheel.png'});
 await bait.tap();
 assert.equal(await active(),'bait');
 await p.keyboard.press('b');
 assert.equal(await bait.getAttribute('aria-pressed'),'true');
 await p.waitForTimeout(500);await p.screenshot({path:out+'/phoneactive.png'});
 await rod.tap();
 assert.equal(await active(),'rod');
 await tap('bait');
 await p.keyboard.press('Enter');
 assert.equal(await active(),'bait');
 await p.keyboard.press('3');assert.equal(await active(),'rod');
 await tap('bait');await bait.tap();
 await p.waitForTimeout(850);
 const start=await p.evaluate(()=>__pip.position.toArray());
 await p.keyboard.press('e');
 await p.keyboard.press('m');
 await p.keyboard.down('d');
 await p.waitForTimeout(300);
 await p.keyboard.up('d');
 assert(!await p.locator('.trailMap.expanded').count());
 assert.deepEqual(await p.evaluate(()=>__pip.position.toArray()),start);
 await p.waitForFunction(()=>__farmTest.terrain.yard.morning.wallet.fed!=null,null,{timeout:8000});
 assert.equal(await active(),'rod');
 await p.keyboard.press('b');
 await bait.waitFor({state:'visible'});
 assert.equal(await bait.textContent(),'9');
 await bait.tap();
 await p.locator('[data-angler=throw]').waitFor({state:'visible'});
 await p.touchscreen.tap(244,266);
 await rod.waitFor({state:'visible',timeout:5000});
 assert(await rod.evaluate(el=>el.parentElement.classList.contains('pocketCursor')));
 await rod.tap();
 assert.equal(await active(),'rod');
 assert.equal(await p.evaluate(()=>__farmTest.terrain.yard.morning.wallet.bait),9);
 await p.keyboard.press('b');await bait.tap();
 await p.locator('[data-angler=throw]').waitFor({state:'visible'});
 await p.keyboard.press('e');
 await rod.waitFor({state:'visible',timeout:5000});
 assert(await rod.evaluate(el=>el.parentElement.classList.contains('pocketCursor')));
 assert.equal(await bait.textContent(),'9');
 assert.deepEqual(errors,[]);console.log('Wheel, backpack, number keys, Enter, E, return and count passed');await p.close();
 }catch(e){console.error(e);process.exitCode=1}finally{await b.close()}
})();
