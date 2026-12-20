// Summer concert. Skip walking, use actual shell pickup and card taps.
const {chromium}=require('playwright'),path=require('path'),fs=require('fs');
const root=path.resolve(__dirname,'..'),out=path.join(root,'build/double-pass');
const draft=process.argv.includes('--draft'),label=draft?'author/event':'gathering';
const link=draft?new URL(fs.readFileSync(path.join(out,'author/event.txt'),'utf8')):null;
const query='terrain=northwest&brook=1&mill=1&quality=ultra&nolog=1&start=home&practice=1&projection=stable&opening=landing&season=summer&days=1';
(async()=>{
  fs.mkdirSync(out,{recursive:true});
  const browser=await chromium.launch({channel:process.env.PIPS_BROWSER||undefined,args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  try{
    for(const device of ['tablet','phone']){
      const page=await browser.newPage({viewport:device==='tablet'?{width:1024,height:768}:{width:480,height:850}});
      if(device==='phone')await page.emulateMedia({reducedMotion:'reduce'});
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
      await page.goto('http://localhost/test-isle.html'+(link?link.search+link.hash:'?'+query+'&quest=gathering'));
      await page.locator('#boot').waitFor({state:'hidden',timeout:90000});
      const wait=()=>page.waitForFunction(()=>!__farmTest.terrain.yard.morning.busy);
      const action=async (actor,beat)=>{
        await wait();
        await page.evaluate(actor=>{
          const m=__farmTest.terrain.yard.morning,p=window.__pip.position;
          const pos=actor==='pick'?(m.errands.find('shell')[0]).pos:m.plan[actor];
          p.x=pos[0]+1.1;p.z=pos[1]+.3;
        },actor);
        await page.waitForTimeout(600);
        console.log(actor,await page.evaluate(actor=>{
          const y=__farmTest.terrain.yard,m=y.morning;
          const n=actor==='pick'?m.errands.find('shell')[0]:{kind:actor,pos:m.plan[actor]};
          if(!n)throw Error('missing target '+m.stage.key);
          y.hold(true,n);y.hold(false);
          return [m.stage.key,n.kind,m.bag.shell];
        },actor));
        if(actor==='pick'){await wait();return;}
        await page.locator('.story:visible').first().waitFor();
        const card=page.locator('.story:visible').first();
        const tap=()=>page.evaluate(()=>{const y=__farmTest.terrain.yard;y.hold(true);y.hold(false)});
        for(const part of beat==='invite'?['invite','hint']:[beat]){
          await page.waitForTimeout(500);
          if(await card.evaluate(el=>el.classList.contains('writing')))await tap();
          await page.waitForTimeout(900);
          await card.waitFor({state:'visible'});
          const expected={invite:'sommarkonsert',hint:'stranden',finish:'övar redan',memory:draft?'vågorna än':'Minns du snäckan'};
          require('node:assert/strict').ok((await card.getAttribute('aria-label')).includes(expected[part]));
          await page.screenshot({path:path.join(out,label+'-'+device+'-'+part+'.png')});
          await tap();
        }
        await page.waitForFunction(()=>!__farmTest.terrain.yard.morning.talking);
      };
      await action('host','invite');
      await action('pick');
      await action('host','finish');
      const result=await page.evaluate(()=>{const m=__farmTest.terrain.yard.morning;return [m.bag.shell,m.wallet.coins,m.tale.state.receipts]});
      require('node:assert/strict').deepEqual(result,[1,0,[draft?'draftFest':'summerSea']]);
      await page.evaluate(()=>{const m=__farmTest.terrain.yard.morning;m.wallet.day=2});
      await action('east','memory');
      if(draft){
        await page.goto('http://localhost/test-isle.html?'+query+'&quest=draft&broken=1#%7B');
        await page.locator('dialog[open] a[href="tools/dialogue/editor.html"]').waitFor({timeout:90000});
        if(errors.length)throw Error(errors.join());
        await page.close();
        continue;
      }
      await page.goto('http://localhost/test-isle.html?'+query+'&quest=gathering&interior=host&visit=1');
      await page.waitForFunction(()=>window.__farmTest?.terrain?.yard?.visit?.phase==='inside',null,{timeout:100000});
      for(const ready of [false,true]){
        await page.evaluate(ready=>{
          const m=__farmTest.terrain.yard.morning;
          if(ready)m.bag.shell=1;
          m.market.speak();
        },ready);
        const inside=page.locator('.tentTalk .story');
        await inside.waitFor();
        await page.waitForFunction(()=>document.querySelector('.tentTalk .story:not(.writing)'));
        await page.screenshot({path:path.join(out,label+'-'+device+'-office-'+ready+'.png')});
        for(let i=0;i<5&&await inside.isVisible();i++)await inside.click();
        await inside.waitFor({state:'hidden'});
        require('node:assert/strict').equal(await page.evaluate(()=>__farmTest.terrain.yard.morning.tale.state.receipts.includes('summerSea')),ready);
      }
      await page.close();
      if(errors.length)throw Error(errors.join());
    }
  }finally{await browser.close()}
})();
