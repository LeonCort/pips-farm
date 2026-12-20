// Exercise the practice quest through real actions. Skip walking between targets.
const {chromium}=require('playwright'),path=require('path'),fs=require('fs');
const root=path.resolve(__dirname,'..'),out=path.join(root,'build/double-pass');
const label='picnic';
const query='terrain=northwest&brook=1&mill=1&quality=ultra&nolog=1&start=home&practice=1&projection=stable&opening=landing&season=summer&days=1';
(async()=>{
  fs.mkdirSync(out,{recursive:true});
  const browser=await chromium.launch({channel:process.env.PIPS_BROWSER||undefined,args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  try{
    {
      const page=await browser.newPage({viewport:{width:1024,height:768}});
      const errors=[];
      page.on('pageerror',e=>{console.error(e.message);errors.push(e.message);});
      page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
      page.on('requestfailed',r=>errors.push(r.url()));
      // Serve the test bundle at the game root so relative assets resolve normally.
      await page.route('**/*',route=>{
        const url=new URL(route.request().url()),file=decodeURIComponent(url.pathname.slice(1));
        if(url.origin!=='http://localhost'||file.includes('..')||
          !/^(test-isle\.html|version\.json|bondgard\.html|three\.min\.js|(assets|audio)\/.*)$/.test(file))return route.abort();
        return route.fulfill({path:path.join(root,file==='test-isle.html'?'build':'',file)});
      });
      await page.addInitScript(()=>window.__farmTest=1);
      await page.goto('http://localhost/test-isle.html?'+query+'&quest=picnic');
      await page.locator('#boot').waitFor({state:'hidden',timeout:90000});
      const wait=()=>page.waitForFunction(()=>!__farmTest.terrain.yard.morning.busy);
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
        await page.evaluate(()=>{const y=__farmTest.terrain.yard;for(let i=0;i<5&&y.morning.talking&&!document.querySelector('.story.ask:not(.writing)');i++){y.hold(true);y.hold(false)}});
        await page.waitForTimeout(2900);
        await page.screenshot({path:path.join(out,label+'-'+actor+'.png')});
        await page.evaluate(()=>{const y=__farmTest.terrain.yard;for(let i=0;i<5&&y.morning.talking;i++){y.hold(true);y.hold(false)}});
      };
      await action('host');
      for(let i=0;i<4;i++)await action('pick');
      await page.waitForFunction(()=>__farmTest.terrain.yard.morning.stage.actor==='west');
      await action('west');await action('east');
      await page.waitForFunction(()=>__farmTest.terrain.yard.morning.wallet.coins===6);
      console.log(await page.evaluate(()=>{const m=__farmTest.terrain.yard.morning;return [m.stage.id,m.bag.apple,m.wallet.coins,m.tale.state.receipts]}),errors);
      if(errors.length)throw Error(errors.join());
      await page.waitForFunction(()=>{const m=__farmTest.terrain.yard.morning;return m.stage.id==='free'&&m.bag.apple===0&&m.tale.state.receipts.includes('picnicPaid')});
    }
  }finally{await browser.close()}
})();
