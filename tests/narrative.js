// Replay a real dinner checkpoint. Verify taps, speaker changes and payment.
const {chromium}=require('playwright'),path=require('path'),fs=require('fs');
const root=path.resolve(__dirname,'..'),out=path.join(root,'build/double-pass');
const assert=require('node:assert/strict');
const label='feast';
const query='terrain=northwest&brook=1&mill=1&quality=ultra&nolog=1&start=home&practice=1&projection=stable&opening=landing&season=summer&days=1';
(async()=>{
  fs.mkdirSync(out,{recursive:true});
  const browser=await chromium.launch({channel:process.env.PIPS_BROWSER||undefined,args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  try{
    for(const id of ['tablet','phone']){
      const portrait=id==='phone';
      const page=await browser.newPage({viewport:portrait?{width:480,height:850}:{width:1024,height:768}});
      const errors=[];
      if(portrait)await page.emulateMedia({reducedMotion:'reduce'});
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
      await page.addInitScript(()=>{
        window.__farmTest=1;
        localStorage.setItem('morning-look-v1-1',JSON.stringify({name:'Liv'}));
      });
      await page.addInitScript(raw=>localStorage.setItem('pips-first-morning-v1',raw),fs.readFileSync(path.join(root,'build/morning.json.dinner'),'utf8'));
      await page.goto('http://localhost/test-isle.html?'+query.replace('practice=1&',''));
      await page.locator('#boot').waitFor({state:'hidden',timeout:90000});
      await page.waitForFunction(()=>{const m=__farmTest.terrain.yard.morning;return m.stage.kind==='dinner'&&['west','east'].every(k=>Math.hypot(m.plan[k][0]-m.plan.help[k][0],m.plan[k][1]-m.plan.help[k][1])<.7)},null,{timeout:100000});
      await page.evaluate(()=>{const y=__farmTest.terrain.yard;y.hold(true,y.morning.targets[0]);y.hold(false)});
      const story=page.locator('.story:visible').first();
      await story.waitFor({timeout:90000});
      for(let i=0;i<4;i++){
        await page.waitForTimeout(1000);await story.evaluate(el=>{if(el.classList.contains('writing')){const y=__farmTest.terrain.yard;y.hold(true);y.hold(false)}});
        await page.screenshot({path:path.join(out,label+'-'+id+i+'.png')});
        if(i===1)assert.deepEqual(await page.evaluate(()=>__farmTest.isle().run(`['Supper loaf','Supper fork'].map(name=>{
          const prop=window.__farmTest.terrain.scene.getObjectByName(name);
          return prop?islandFinishAudit(prop).gaps:null;
        })`)),[[],[]]);
        if(i===2)assert((await story.getAttribute('aria-label')).includes('Liv'));
        assert.equal(await story.getAttribute('data-voice'),i===1?'east':'west');
        assert((await story.getAttribute('aria-label')).startsWith(i===1?'Tage.':'Rut.'));
        await page.evaluate(()=>{const y=__farmTest.terrain.yard;const press=()=>{y.hold(true);y.hold(false)};if(document.querySelector('.story.writing'))press();press()});
      }
      assert.deepEqual(errors,[]);
      assert.equal(await page.evaluate(()=>__farmTest.terrain.yard.morning.wallet.coins),12);
      console.log(id,'Rut, Tage and campfire payment passed');
      await page.close();
    }
  }finally{await browser.close()}
})();
