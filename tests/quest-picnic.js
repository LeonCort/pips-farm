// Exercise the practice quest through real actions. Skip walking between targets.
const {chromium}=require('playwright'),path=require('path'),fs=require('fs');
const root=path.resolve(__dirname,'..'),out=path.join(root,'build/double-pass');
const draft=process.argv.includes('--draft'),label=draft?'author/picnic':'picnic';
const maximum=process.argv.includes('--maximum');
const query='terrain=northwest&brook=1&mill=1&quality=ultra&nolog=1&start=home&practice=1&projection=stable&opening=landing&season=summer&days=1';
(async()=>{
  fs.mkdirSync(out,{recursive:true});
  const browser=await chromium.launch({channel:process.env.PIPS_BROWSER||undefined,args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  try{
    for(const kind of maximum?['shell','wood','stone','apple']:['apple']){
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
      await page.addInitScript(()=>{window.__farmTest=1;localStorage.setItem('pips-first-morning-v1','untouched')});
      const link=draft?new URL(fs.readFileSync(path.join(out,'author/link.txt'),'utf8')):null;
      const count=maximum?(kind==='shell'?4:5):2;
      if(maximum){
        const pack=JSON.parse(decodeURIComponent(link.hash.slice(1)));
        link.hash=encodeURIComponent(JSON.stringify({...pack,item:kind,count}));
      }
      await page.goto('http://localhost/test-isle.html'+(link?link.search+link.hash:'?'+query+'&quest=picnic'));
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
        if(draft&&actor==='host')require('node:assert/strict').match(await page.locator('.story:visible').first().getAttribute('aria-label'),/Vill du baka med oss/);
        await page.evaluate(()=>{const y=__farmTest.terrain.yard;for(let i=0;i<5&&y.morning.talking&&!document.querySelector('.story.ask:not(.writing)');i++){y.hold(true);y.hold(false)}});
        if(!maximum)await page.waitForTimeout(2900);
        if(!maximum)await page.screenshot({path:path.join(out,label+'-'+actor+'.png')});
        await page.evaluate(()=>{const y=__farmTest.terrain.yard;for(let i=0;i<5&&y.morning.talking;i++){y.hold(true);y.hold(false)}});
      };
      await action('host');
      if(draft)require('node:assert/strict').match(await page.evaluate(()=>__farmTest.terrain.yard.morning.tale.save().key),/draft.collect/);
      for(let i=0;i<count*2&&await page.evaluate(()=>__farmTest.terrain.yard.morning.stage.id==='work');i++)await action('pick');
      await page.waitForFunction(()=>__farmTest.terrain.yard.morning.stage.actor==='west');
      await action('west');await action('east');
      await page.waitForFunction(()=>__farmTest.terrain.yard.morning.wallet.coins===6);
      require('node:assert/strict').equal(await page.evaluate(()=>localStorage.getItem('pips-first-morning-v1')),'untouched');
      if(errors.length)throw Error(errors.join());
      await page.waitForFunction(([id,item])=>{const m=__farmTest.terrain.yard.morning;return m.stage.id==='free'&&m.bag[item]===0&&m.tale.state.receipts.includes(id)},[draft?'pay:draft.talk2':'picnicPaid',kind]);
      console.log(kind,count,'passed');
      await page.close();
    }
  }finally{await browser.close()}
})();
