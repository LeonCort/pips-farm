// Checkpoints after a throw and after a landing must restore independently.
const {chromium}=require('playwright'),assert=require('assert');
(async()=>{
 const browser=await chromium.launch({channel:process.env.PIPS_BROWSER,args:['--enable-unsafe-swiftshader']});
 try{
 const page=await browser.newPage({viewport:{width:390,height:844}});
 const errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
 page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.log(m.text().slice(0,200))}});
 await page.route('**/*',r=>{
 const u=new URL(r.request().url()),file=decodeURIComponent(u.pathname.slice(1));
 if(u.origin!=='http://localhost'||file.includes('..'))return r.abort();
 return r.fulfill({path:file==='test-isle.html'?'build/test-isle.html':file});
 });

 await page.addInitScript(()=>{window.__farmTest=1;localStorage.setItem('morning-look-v2-1',JSON.stringify({name:'Liv'}))});
 await page.goto('http://localhost/test-isle.html?terrain=northwest&brook=1&mill=1&quality=full&nolog=1&start=home&projection=stable&opening=landing&season=summer&days=1&angling=1');
 const boot=()=>page.locator('#boot').waitFor({state:'hidden',timeout:120000});
 await boot();
 await page.waitForFunction(()=>localStorage.getItem('pips-first-morning-v2'));
 await page.evaluate(()=>{
   const key='pips-first-morning-v2',s=JSON.parse(localStorage.getItem(key));
   s.owned.push('rod');s.active='rod';s.wallet.coins=4;
   s.position=__farmTest.terrain.yard.morning.errands.find('fish')[1].pos;
   sessionStorage.setItem('seed',JSON.stringify(s));
 });
 await page.addInitScript(()=>{if(sessionStorage.seed){localStorage.setItem('pips-first-morning-v2',sessionStorage.seed);delete sessionStorage.seed;}});
 async function reload(){await page.reload();await boot();}
 await reload();
 const tap=k=>page.locator('[data-angler="'+k+'"]').click({timeout:12000});
 await tap('buy');await tap('bait');
 await page.locator('[data-item=bait]').click();
 await page.waitForFunction(()=>JSON.parse(localStorage.getItem('pips-first-morning-v2')).active==='bait');
 await reload();
 assert.equal(await page.evaluate(()=>__farmTest.terrain.yard.morning.active),'bait');
 await tap('throw');
 await page.waitForFunction(()=>JSON.parse(localStorage.getItem('pips-first-morning-v2')).wallet.fed?.includes(-11));
 await reload();
 assert(await page.locator('[data-angler=bait]').isDisabled());
 // Leave the first shoal untouched, feed another bank and reload with both active.
 async function visit(x){
   await page.evaluate(x=>{
     const n=__farmTest.terrain.yard.morning.errands.sites.find(n=>n.water&&n.pos[0]===x);
     __pip.position.set(x,__pip.position.y,n.pos[1]);__farmTest.terrain.goal.copy(__pip.position);
   },x);
   await page.waitForTimeout(500);
 }
 await visit(11);
 await tap('bait');await page.locator('[data-item=bait]').click();await tap('throw');
 await page.waitForFunction(()=>JSON.parse(localStorage.getItem('pips-first-morning-v2')).wallet.fed?.length===2);
 await reload();
 const state=()=>page.evaluate(()=>__farmTest.terrain.yard.morning.wallet);
 assert.deepEqual((await state()).fed,[-11,11]);
 await visit(-11);
 assert(await page.locator('[data-angler=bait]').isDisabled());
 await tap('cast');
 await page.waitForFunction(()=>JSON.parse(localStorage.getItem('pips-first-morning-v2')).wallet.riverBook?.salmon?.count===1);
 await reload();
 const data=await page.evaluate(()=>__farmTest.terrain.yard.morning.wallet);
 assert.equal(data.coins,2);assert.equal(data.bait,2);assert.deepEqual(data.fed,[11]);assert.equal(data.riverBook.salmon.count,1);
 await tap('book');assert(await page.locator('[data-fish=salmon][aria-pressed=true]').isVisible());
 assert.equal(await page.evaluate(()=>document.activeElement.dataset.fish),'salmon');
 await page.locator('[data-fish=perch]').click();
 assert.equal(await page.evaluate(()=>document.activeElement.dataset.fish),'perch');
 await page.keyboard.press('Escape');
 assert.equal(await page.locator('.riverGuide').isVisible(),false);
 assert(await page.locator('#menuBtn').isVisible());
 await page.locator('.brookUI button.pack').click();
 const slot=page.locator('.pocketShade .pocketItem[aria-label^="Fiskar"]');
 assert.equal(await slot.locator('.toolKey').count(),0);
 // The menu button is hidden while the backpack is open, and back once it closes.
 assert(!await page.locator('#menuBtn').isVisible());
 await slot.click();
 assert(!await page.locator('#menuBtn').isVisible());
 await page.locator('.riverGuide [data-close]').click();
 await page.locator('.pocketShade').waitFor({state:'visible'});
 assert(!await page.locator('#menuBtn').isVisible());
 assert(await slot.evaluate(el=>document.activeElement===el));
 assert.equal(await page.evaluate(()=>__farmTest.terrain.yard.morning.active),'rod');
 await page.keyboard.press('Escape');
 await page.locator('.pocketShade').waitFor({state:'hidden'});
 assert(await page.locator('#menuBtn').isVisible());
 await visit(11);
 assert(await page.locator('[data-angler=bait]').isDisabled());
 await tap('cast');
 await page.waitForFunction(()=>__farmTest.terrain.yard.morning.wallet.riverBook?.pike?.count===1);
 assert.equal((await state()).fed,undefined);
 assert.equal((await state()).bait,2);
 assert.deepEqual(errors,[]);console.log('Two baited banks survived reload and each catch consumed only its own bait');
 await page.close();
 }catch(e){console.error(e);throw e}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
