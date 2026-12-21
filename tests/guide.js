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
      if(file==='test-isle.html'){
        // Keep this test in the mirror between saves. tests/creator.js
        // covers the full island load, while this one reopens five times.
        const html=require('fs').readFileSync(path.join(root,'build',file),'utf8');
        const enter='await morningCreator(asset.outfit,new URLSearchParams(location.search));';
        assert(html.includes(enter));
        return route.fulfill({body:html.replace(enter,enter+'await new Promise(()=>{});'),contentType:'text/html'});
      }
      return route.fulfill({path:path.join(root,file)});
    });

    const key='morning-look-v2-practice';
    const clothes={hat:{id:'hat-1-3'},specs:{id:'specs-2-2'},coat:{id:'coat-1-2'},legs:{id:'legs-1-1'}};
    await page.addInitScript(({key,clothes})=>{
      if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({name:'Ella',cut:5,clothes}));
    },{key,clothes});
    await page.goto('http://localhost/test-isle.html?'+query+'&creator=1&wardrobe=1');
    const mirror=page.locator('#morningMirror');
    await mirror.waitFor({timeout:60000});
    const tap=label=>mirror.getByRole('button',{name:label,exact:true}).tap({timeout:60000});
    for(const [width,height] of [[320,568],[667,375],[390,844],[1024,768]]){
      await page.setViewportSize({width,height});
      for(const label of ['Hudton','Frisyr','Hårfärg','Ögon','Fräknar','Namn','Tröjor','Byxor och kjolar','Skor']){
        await tap(label);
        if(['Tröjor','Byxor och kjolar','Skor'].includes(label))
          assert.equal(await mirror.locator('[data-item]').count(),3);
        const overflow=await mirror.evaluate(d=>[...d.querySelectorAll('button:not([hidden]),input')].filter(el=>{
          const r=el.getBoundingClientRect();
          return r.left<0||r.top<0||r.bottom>innerHeight+1||r.right>innerWidth+1;
        }).map(el=>el.ariaLabel));
        assert.deepEqual(overflow,[],label+' '+width+' '+overflow);
      }
      assert.equal(await mirror.locator('.choices button').count(),3);
      assert.equal(await mirror.locator('.rack,.pages').count(),0);
      await tap('Tröjor');await tap('Tillbaka');
    }
    await tap('Hudton');await tap('Hudton 5');await tap('Tröjor');await tap('Skor');await tap('Hattar');await tap('Klar');
    await mirror.waitFor({state:'detached'});
    await page.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).skin===4,key,saveWait);
    assert.deepEqual(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).clothes,key),clothes);
    await page.reload();await mirror.waitFor({timeout:60000});
    await tap('Frisyr');
    assert.equal(await mirror.locator('.choices button').count(),5);
    await tap('Lockar');await tap('Nästa');
    assert.equal(await mirror.getAttribute('data-step'),'hair');
    await tap('Hårfärg 6');await tap('Nästa');
    assert.equal(await mirror.getAttribute('data-step'),'eye');
    await tap('Tillbaka');assert.equal(await mirror.getAttribute('data-step'),'hair');
    await tap('Namn');await mirror.locator('input').fill('   ');await mirror.locator('input').press('Enter');
    await tap('T-shirt 1');await tap('Skor');await tap('Hattar');await tap('Klar');
    await page.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).name==='',key,saveWait);
    const changed=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
    assert.deepEqual(changed.clothes.hat,clothes.hat);
    assert.equal(changed.cut,4);assert.equal(changed.hair,5);
    // Migrate the original beanie without unlocking the full closet.
    await page.evaluate(k=>localStorage.setItem(k,JSON.stringify({name:'Ella',cut:0})),key);
    await page.reload();await mirror.waitFor({timeout:60000});
    await tap('Tröjor');await tap('Hattar');
    assert.equal(await mirror.locator('[data-item]').count(),1);
    assert.equal(await mirror.getByRole('button',{name:'Mössa'}).getAttribute('aria-pressed'),'true');
    await tap('Klar');
    await page.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).cut===1,key,saveWait);
    assert.equal(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).clothes.hat.id,key),'hat-3-0');
    // Load an earned collection on a fresh page. All prints are reachable
    // directly, and removing one accessory preserves the rest of the look.
    await page.addInitScript(({key,clothes})=>localStorage.setItem(key,
      JSON.stringify({name:'Ella',cut:5,wardrobe:true,clothes})),{key,clothes});
    await page.setViewportSize({width:320,height:568});
    await page.reload();await mirror.waitFor({timeout:60000});
    const ids=new Set();
    for(const category of ['Tröjor','Blusar','Jackor','Byxor och kjolar','Skor','Hattar','Glasögon']){
      await tap(category);
      const optional=['Jackor','Hattar','Glasögon'].includes(category);
      assert.equal(await mirror.locator('.nothing').count(),optional?1:0);
      const visible=await mirror.locator('[data-item]').evaluateAll(items=>items.map(item=>{
        const r=item.getBoundingClientRect();
        return r.left>=0&&r.right<=innerWidth+1&&r.top>=0&&r.bottom<=innerHeight+1&&item.dataset.item;
      }));
      assert.equal(visible.length,category==='Hattar'?16:15);assert(visible.every(Boolean));
      visible.forEach(id=>ids.add(id));
    }
    assert.equal(ids.size,106);
    const clear=async label=>{
      await tap(label);
      assert.equal(await mirror.locator('.nothing').getAttribute('aria-pressed'),'true');
      assert.equal(await mirror.locator('[data-item][aria-pressed=true]').count(),0);
    };
    await clear('Kattögon 3');
    await tap('Runda 1');await clear('Inga glasögon');
    await tap('Jackor');await clear('Ingen jacka');
    await tap('Hattar');await clear('Ingen hatt');
    await tap('Klar');
    await page.waitForFunction(k=>!JSON.parse(localStorage.getItem(k)).clothes.specs,key,saveWait);
    const after=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
    assert.equal(after.wardrobe,true);
    assert.equal(after.cut,5);
    assert.deepEqual(after.clothes,{legs:clothes.legs});
    await page.setViewportSize({width:1024,height:768});
    await page.reload();await mirror.waitFor({timeout:60000});
    await tap('Hattar');await tap('Mössa');await tap('Ändra figur');await tap('Frisyr');await tap('Två knutar');await tap('Tröjor');
    await tap('Hattar');assert.equal(await mirror.getByRole('button',{name:'Mössa'}).getAttribute('aria-pressed'),'true');
    await clear('Ingen hatt');await tap('Klar');
    await page.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).cut===3,key,saveWait);
    assert.deepEqual(errors,[]);
    console.log('Compact layouts, legacy outfits, cap, blank name, 106 items and optional layers passed');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
