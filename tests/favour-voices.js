// Phase 8A. Start with the completed First Morning journal from island-coverage.
const {chromium}=require('playwright'),path=require('path'),fs=require('fs'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),label=process.argv[2]||'after';
const out=path.join(root,'build/double-pass/favour-'+label);
(async()=>{
 fs.mkdirSync(out,{recursive:true});
 const browser=await chromium.launch({channel:process.env.PIPS_BROWSER||undefined,args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 try{
  for(const width of [1024,390]){
   const page=await browser.newPage({viewport:{width,height:width===390?844:768},reducedMotion:'reduce'}),errors=[];
   page.on('pageerror',e=>{console.error(e.message);errors.push(e.message);});
   page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
   page.on('requestfailed',r=>errors.push(r.url()));
   // Serve the test bundle at the game root so relative assets resolve normally.
   await page.route('**/*',route=>{
     const url=new URL(route.request().url()),file=decodeURIComponent(url.pathname.slice(1));
     if(url.origin!=='http://localhost'||file.includes('..')||
       !/^(test-isle\.html|version\.json|bondgard\.html|three\.min\.js|(assets|audio)\/.*)$/.test(file))return route.abort();
     return route.fulfill({path:path.join(root,file==='test-isle.html'?(process.env.PIPS_TEST_BUILD||'build'):'',file)});
   });
   const save=JSON.parse(fs.readFileSync(path.join(root,'build/morning.json')));
   save.story.offers[0]={slot:0,kind:'wood',actor:'west',count:3,pay:4,done:false,progress:0};
   save.story.offers[1].done=true;
   save.story.pin=0;save.story.receipts.push('summerSea');save.bag.wood=1;
   await page.addInitScript(raw=>{
     window.__farmTest=1;localStorage.setItem('morning-look-v1-1',JSON.stringify({name:'Liv'}));
     const key='pips-first-morning-v1';
     if(!localStorage.getItem(key))localStorage.setItem(key,raw);
   },JSON.stringify(save));
   await page.goto('http://localhost/test-isle.html?terrain=northwest&brook=1&mill=1&quality=ultra&nolog=1&start=home&projection=stable&opening=landing&season=summer&days=1');
   const boot=()=>page.locator('#boot').waitFor({state:'hidden',timeout:90000});
   await boot();assert.equal(await page.evaluate(()=>__farmTest.terrain.yard.morning.stage.kind),'wood');
   const wait=()=>page.waitForFunction(()=>!__farmTest.terrain.yard.morning.busy);
   const visit=async (who,ready=false)=>{
     await wait();await page.locator('.story:visible').first().waitFor({state:'hidden',timeout:3000});
     await page.evaluate(who=>{
       const pos=__farmTest.terrain.yard.morning.plan[who],p=window.__pip.position;
       p.x=pos[0]+1.1;p.z=pos[1]+.3;
     },who);
     await page.waitForTimeout(1400);
     await page.evaluate(who=>{
       const y=__farmTest.terrain.yard;
       y.hold(true,{kind:who,pos:y.morning.plan[who]});y.hold(false);
     },who);
     const story=page.locator('.story:visible').first();
     await story.waitFor({timeout:8000});
     await page.evaluate(()=>{const y=__farmTest.terrain.yard;y.hold(true);y.hold(false)});
     await page.waitForTimeout(1400);
     const text=await story.getAttribute('aria-label',{timeout:3000});
     assert.match(text,ready?/4 mynt.*Ge/:/2 grenar/);
     if(!ready&&who!=='west'&&label!=='before')assert.match(text,/Rut/);
     await page.screenshot({path:path.join(out,width+'-'+(ready?'ready':who)+'.png')});
     if(ready){
       await page.locator('.answers button:first-child').click({timeout:5000});
       return;
     }
     await page.evaluate(()=>{const y=__farmTest.terrain.yard;for(let i=0;i<4&&y.morning.talking;i++){y.hold(true);y.hold(false)}});
   };
   for(const who of ['west','east','host'])await visit(who);
   const reload=async()=>{
     await wait();
     await page.evaluate(()=>__farmTest.terrain.yard.checkpoint(1));
     await page.reload();await boot();
     return page.evaluate(()=>{
       const m=__farmTest.terrain.yard.morning;
       return [m.bag.wood,m.wallet.coins,m.tale.state.offers[0].done];
     });
   };
   await page.evaluate(()=>__farmTest.terrain.yard.morning.bag.wood=2);
   assert.deepEqual(await reload(),[2,save.wallet.coins,false]);
   await page.evaluate(()=>__farmTest.terrain.yard.morning.bag.wood=3);
   await visit('west',true);
   assert.deepEqual(await reload(),[0,save.wallet.coins+4,true]);
   assert.deepEqual(errors,[]);
   await page.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
