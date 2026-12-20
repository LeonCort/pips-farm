// Fishing prototype matched gameplay captures and interaction checks.
const {chromium}=require('playwright'),fs=require('fs'),assert=require('assert');
const normal=process.argv.includes('normal'),label=process.argv[2],out='build/double-pass/'+label;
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
 return r.fulfill({path:file==='test-isle.html'?(label==='syncA'?'build/double-pass/oneA3.html':'build/'+file):file});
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
 await page.goto('http://localhost/test-isle.html?terrain=northwest&brook=1&mill=1&quality=ultra&nolog=1&start=home&practice=1&projection=stable&opening=landing&season=summer&days=1&tools=1'+(normal?'&angling=1':'&moves=1&angling=demo')+(label.startsWith('baseline')?'&fishing=previous':'')+(portrait?'&rain=1':''));
 await page.locator('#boot').waitFor({state:'hidden',timeout:90000});
 const shot=async name=>{
   const stem=out+'/'+(portrait?'phone':'pad')+name;
   await page.screenshot({path:stem+'.png'});
   fs.writeFileSync(stem+'.json',await page.evaluate(()=>__farmTest.isle().run('JSON.stringify(renderer.info.render)')));
 };
 if(normal){
   await page.waitForFunction(()=>__farmTest.terrain.yard.morning.errands.find('fish').length);
   await page.evaluate(()=>{
     const [x,z]=__farmTest.terrain.yard.morning.errands.find('fish')[1].pos;
     window.__pip.position.set(x-.72,window.__pip.position.y,z+1.21);__farmTest.terrain.goal.copy(window.__pip.position);
   });
   await page.waitForTimeout(1800);await shot('normal');await page.close();continue;
 }
 await page.waitForTimeout(1400);await shot('bank');
 if(!label.startsWith('baseline')){
   const read=()=>page.evaluate(()=>{const {wallet,bag}=__farmTest.terrain.yard.morning;return [wallet.coins,wallet.bait,bag.fish||0]});
   const tap=k=>page.locator('[data-angler="'+k+'"]').click({timeout:12000});
   await tap('book');await shot('blank');await page.locator('.riverGuide [data-close]').click();
   await tap('buy');assert.deepEqual(await read(),[4,4,0]);
   await page.evaluate(()=>{
     const times=[150,460,1140,1970,2450];
     let start;
     function tick(t){
       if(!window.freezeRiver&&__farmTest.terrain.yard.morning.wallet.fed!=null){
         start??=t;
         if(t-start>=times[0]){times.shift();window.freezeRiver=true;}
       }
       if(times.length)window.riverClock(tick);
     }
     window.riverClock(tick);
   });
   await tap('bait');await page.waitForTimeout(650);await shot('inventory');await page.locator('[data-item=bait]').click();await page.waitForTimeout(800);await shot('equipped');await tap('throw');await page.waitForTimeout(140);await shot('wind');
   await page.waitForTimeout(230);await shot('throw');
   for(const name of ['impact','ripple','bite','second','shoal']){
     await page.waitForFunction(()=>window.freezeRiver,null,{polling:25});
     await shot(name);await page.evaluate(()=>window.resumeRiver());
   }
   assert.deepEqual(await read(),[4,3,0]);
   await tap('cast');await page.waitForTimeout(940);await shot('cast');
   await page.waitForFunction(()=>__farmTest.terrain.yard.morning.busy?.caught);
   await shot('lift');
   await page.waitForFunction(()=>__farmTest.terrain.yard.morning.bag.fish===1);
   assert.deepEqual(await read(),[4,3,1]);
   await tap('book');await shot('book');
   await page.locator('[data-fish=perch]').click();await shot('hint');
   await page.locator('.riverGuide [data-close]').click();
   await tap('buy');await tap('buy');await shot('empty');
   assert.deepEqual(await read(),[0,9,1]);assert(await page.locator('[data-angler=buy]').isDisabled());
 }
 console.log(errors);assert.deepEqual(errors,[]);
 await page.close();
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
