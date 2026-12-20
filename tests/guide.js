// Leon's guided mirror. Test legacy outfits and every step on compact touch layouts.
// Start with an empty browser profile and use touch throughout.
const {chromium}=require('playwright'),path=require('path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const query='terrain=northwest&brook=1&mill=1&quality=low&nolog=1&start=home&practice=1&projection=stable&opening=landing&season=summer&days=1';
(async()=>{
  const browser=await chromium.launch({channel:process.env.PIPS_BROWSER||undefined,args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  try{
    const page=await browser.newPage({hasTouch:true,viewport:{width:1024,height:768}});
    // Confirm starts the island load, which can block animation frames on SwiftShader.
    const saveWait={timeout:120000,polling:100};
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

    const key='morning-look-v1-practice';
    const clothes={hat:{id:'hat-1-3'},specs:{id:'specs-2-2'},coat:{id:'coat-1-2'},legs:{id:'legs-1-1'}};
    await page.addInitScript(({key,clothes})=>localStorage.setItem(key,JSON.stringify({name:'Ella',cut:5,clothes})),{key,clothes});
    await page.goto('http://localhost/test-isle.html?'+query+'&creator=1&wardrobe=1');
    const mirror=page.locator('#morningMirror');
    await mirror.waitFor({timeout:60000});
    const tap=label=>mirror.getByRole('button',{name:label,exact:true}).tap({timeout:60000});
    for(const [width,height] of [[320,568],[667,375],[390,844],[1024,768]]){
      await page.setViewportSize({width,height});
      for(const label of ['Hudton','Frisyr','Hårfärg','Ögon','Fräknar','Namn','Kläder']){
        await tap(label);
        const overflow=await mirror.evaluate(d=>[...d.querySelectorAll('button:not([hidden]),input')].filter(el=>{
          const r=el.getBoundingClientRect();
          return r.left<0||r.top<0||r.bottom>innerHeight+1||r.right>innerWidth+1;
        }).map(el=>el.ariaLabel));
        assert.deepEqual(overflow,[],label+' '+width+' '+overflow);
      }
      assert.equal(await mirror.locator('.choices button').count(),3);
      assert.equal(await mirror.locator('.rack,.pages').count(),0);
    }
    await tap('Hudton');await tap('Hudton 5');await tap('Kläder');await tap('Klar');
    await mirror.waitFor({state:'detached'});
    await page.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).skin===4,key,saveWait);
    assert.deepEqual(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).clothes,key),clothes);
    await page.reload();await mirror.waitFor({timeout:60000});
    await tap('Frisyr');await tap('Mössa');await tap('Nästa');
    assert.equal(await mirror.getAttribute('data-step'),'eye');
    await tap('Tillbaka');assert.equal(await mirror.getAttribute('data-step'),'cut');
    await tap('Namn');await mirror.locator('input').fill('   ');await mirror.locator('input').press('Enter');
    await tap('Klädsel 1');await tap('Klar');
    await page.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).name==='',key,saveWait);
    assert.deepEqual(errors,[]);
    console.log('Compact layouts, legacy clothes, cap navigation and blank name passed');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
