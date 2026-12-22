// Phase 8B. Start with the completed First Morning journal from island-coverage.
const {chromium}=require('playwright'),path=require('path'),fs=require('fs'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),label='after';
const out=path.join(root,'build/double-pass/side-'+label);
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
   save.story.offers[0]={slot:0,kind:'wood',actor:'west',count:3,pay:4,done:true,progress:0};
   save.story.offers[1].done=true;
   save.bag.apple=0;save.story.pin=null;save.story.receipts.push('summerSea');save.bag.wood=1;
   await page.addInitScript(raw=>{
     window.__farmTest=1;localStorage.setItem('morning-look-v2-1',JSON.stringify({name:'Liv'}));
     const key='pips-first-morning-v2';
     if(!localStorage.getItem(key))localStorage.setItem(key,raw);
   },JSON.stringify(save));
   await page.goto('http://localhost/test-isle.html?terrain=northwest&brook=1&mill=1&quality=ultra&nolog=1&start=home&projection=stable&opening=landing&season=summer&days=1');
   const boot=()=>page.locator('#boot').waitFor({state:'hidden',timeout:90000});
   await boot();assert.equal(await page.evaluate(()=>__farmTest.terrain.yard.morning.stage.id),'rest');
   const wait=()=>page.waitForFunction(()=>!__farmTest.terrain.yard.morning.busy);

   await page.evaluate(()=>{const m=__farmTest.terrain.yard.morning;m.market.enter({owner:'host',pos:m.plan.host})});
   await page.waitForFunction(()=>{const v=__farmTest.terrain.yard.morning.market.visit;return v?.phase==='inside'&&!v.entry});
   await page.evaluate(()=>__farmTest.terrain.yard.morning.market.speak());
   const card=page.locator('.tentTalk .story');
   await card.waitFor({timeout:8000});
   await page.waitForTimeout(1400);
   console.log(width,await card.getAttribute('aria-label'));
   await page.screenshot({path:path.join(out,width+'-office.png')});

   assert.match(await card.getAttribute('aria-label'),/picknick/);
   const state=()=>page.evaluate(()=>{
     const m=__farmTest.terrain.yard.morning;
     return [m.stage.key,m.bag.apple,m.wallet.coins,m.tale.state.side?.key];
   });
   assert.equal((await state())[3],undefined);
   for(let i=0;i<4&&await card.isVisible();i++)await card.click();
   assert.equal((await state())[0],'picnic.pick');
   const reload=async()=>{
     await wait();
     await page.evaluate(()=>__farmTest.terrain.yard.checkpoint(1));
     await page.reload();await boot();
     return state();
   };
   const coins=save.wallet.coins;
   assert.deepEqual(await reload(),['picnic.pick',0,coins,'picnic.pick']);
      const action=async actor=>{
        await wait();
        await page.evaluate(actor=>{
          const m=__farmTest.terrain.yard.morning,p=window.__pip.position;
          const pos=actor==='pick'?(m.targets.find(n=>n.kind==='apple')||m.targets[0]).pos:m.plan[actor];
          p.x=pos[0]+1.1;p.z=pos[1]+.3;
        },actor);
        await page.waitForTimeout(600);
        console.log(actor,await page.evaluate(actor=>{
          const y=__farmTest.terrain.yard,m=y.morning;
          const n=actor==='pick'?m.targets.find(n=>n.kind==='apple')||m.targets[0]:{kind:actor,pos:m.plan[actor]};
          if(!n)throw Error('missing target '+m.stage.key);
          y.hold(true,n);y.hold(false);
          return [m.stage.key,n.kind,m.bag.apple];
        },actor));
        if(actor==='pick'){await wait();return;}
        await page.locator('.story:visible').first().waitFor();

        await page.evaluate(()=>{const y=__farmTest.terrain.yard;y.hold(true);y.hold(false)});
        await page.waitForTimeout(1400);
        await page.screenshot({path:path.join(out,width+'-'+actor+'.png')});
        await page.evaluate(()=>{const y=__farmTest.terrain.yard;for(let i=0;i<5&&y.morning.talking;i++){y.hold(true);y.hold(false)}});
      };
   for(let n=1;n<=2;n++){
     for(let i=0;i<5&&(await state())[1]<n;i++)await action('pick');
     assert.deepEqual(await reload(),[n===1?'picnic.pick':'picnic.bake',n,coins,'picnic.pick']);
   }
   await action('west');
   assert.deepEqual(await reload(),['picnic.sing',0,coins,'picnic.sing']);
   await action('east');
   assert.deepEqual((await reload()).slice(1),[0,coins+6,undefined]);
   assert(await page.evaluate(()=>__farmTest.terrain.yard.morning.tale.state.receipts.includes('picnicPaid')));
   assert.deepEqual(errors,[]);
   await page.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
