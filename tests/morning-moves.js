// Exercise the save-free riverbank rehearsal and check the actual gameplay results.
const {chromium}=require('playwright'),path=require('path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const query='terrain=northwest&brook=1&mill=1&quality=ultra&nolog=1&start=home&practice=1&projection=stable&opening=landing&season=summer&days=1&moves=1';
(async()=>{
  const browser=await chromium.launch({channel:process.env.PIPS_BROWSER||undefined,args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  try{
    const page=await browser.newPage({hasTouch:true,viewport:{width:1024,height:768}});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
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
      localStorage.setItem('pips-first-morning-v1','untouched');
    });
    await page.goto('http://localhost/test-isle.html?'+query);
    await page.locator('#boot').waitFor({state:'hidden',timeout:90000});
    const state=()=>page.evaluate(()=>{
      const m=window.__farmTest.terrain.yard.morning;
      return [m.busy?.n?.kind,m.active,m.errands.pits.length,m.bag.fish||0,m.bag.bug||0];
    });
    for(const [kind,action,tool,pits,fish,bugs] of [
      ['dig','dig','shovel',1,0,0],['fish','fish','rod',1,1,0],
      ['bug','bug','net',1,1,1],['dig','fill','shovel',0,1,1]
    ]){
      await page.locator('[data-move='+kind+']').tap({timeout:8000});
      assert.equal((await state())[0],action);
      await page.waitForFunction(()=>!window.__farmTest.terrain.yard.morning.busy,null,{timeout:60000});
      assert.deepEqual((await state()).slice(1),[tool,pits,fish,bugs]);
    }
    assert.equal(await page.evaluate(()=>localStorage.getItem('pips-first-morning-v1')),'untouched');
    assert.deepEqual(errors,[]);
    console.log('Riverbank dig, cast, catch, fill and save isolation passed');
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
