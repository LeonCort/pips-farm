// Phase 7A browser checks. Run against the same source files served on Pages.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('path'),fs=require('fs');
const root=path.resolve(__dirname,'..'),out=root+'/build/double-pass/simulator';
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await chromium.launch({channel:process.env.PIPS_BROWSER||undefined});
 try{
 const page=await browser.newPage({viewport:{width:1250,height:840}}),errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
 await page.route('**/*',route=>{
   const url=new URL(route.request().url());
   if(url.origin!=='http://localhost'||!/^\/(tools\/dialogue|src\/isle)\/[\w.-]+$/.test(url.pathname))return route.abort();
   return route.fulfill({path:path.join(root,url.pathname)});
 });
 await page.addInitScript(()=>localStorage.setItem('pips-first-morning-v2','untouched'));
 await page.goto('http://localhost/tools/dialogue/index.html');
 const cards=()=>page.innerText('#cards'),select=(id,value)=>page.selectOption('#'+id,value);
 const shot=name=>page.screenshot({path:out+'/'+name+'.png',fullPage:true});
 assert.equal(await page.locator('article').count(),3);
 await shot('initial');
 assert.match(await cards(),/2 äpplen till/);
 await select('scene','five');await shot('five');
 assert.match(await cards(),/2 äpplen till/);
 await page.fill('#have','4');assert.match(await cards(),/1 äpple till/);
 await page.fill('#have','5');assert.match(await cards(),/Jag tar brödet/);
 await select('memory','supper');await select('time','evening');
 assert.match(await cards(),/MINNE/i);
 await page.click('#next');assert.match(await cards(),/REGN/i);
 const repeat=await cards();await page.reload();assert.equal(await cards(),repeat);
 await page.click('#reset');
 for(const scene of ['welcome','walk','free','picnic','favour','season']){
   await select('scene',scene);
   if(scene==='picnic'||scene==='favour')await page.fill('#have','2');
   if(scene==='favour')assert.match(await cards(),/Ge äpplena till Rut!/);
   if(scene==='welcome'||scene==='picnic'){
     const story=page.locator(scene==='welcome'?'article:last-child b':'article:first-child b');
     assert.deepEqual(await story.allTextContents(),Array.from({length:scene==='welcome'?3:2},(_,i)=>(i+1)+' · Berättelse'));
   }
   await shot(scene);
   assert.doesNotMatch(await cards(),/undefined|NaN/);
 }
 for(const season of ['winter','spring','autumn','summer']){
   await select('season',season);
   for(const stage of ['invite','found','hint','finish','later']){
     await select('stage',stage);
     assert.match(await cards(),stage==='later'?/minne/i:/årstidsfest/i);
   }
 }
 await page.setViewportSize({width:390,height:844});await shot('phone');
 await page.evaluate(()=>location.hash='scene=five&have=3');
 await page.waitForFunction(()=>document.querySelector('#count').textContent==='3 / 5');
 await page.screenshot({path:out+'/viewport.png'});
 assert(await page.locator('#weather').isHidden());
 await page.click('#toggle');await select('weather','clear');
 assert.doesNotMatch(await cards(),/REGN/);
 await page.click('#toggle');
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),390);
 assert.deepEqual(await page.evaluate(()=>Object.entries(localStorage)),[['pips-first-morning-v2','untouched']]);
 assert.deepEqual(errors,[]);
 console.log('Conversation simulator passed');
 }finally{await browser.close()}
})();
