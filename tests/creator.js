// Leon's creator regression. node tests/creator.js LABEL [previous] [rain]
// Start with an empty browser profile and use touch throughout.
const {chromium}=require('playwright'),path=require('path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const query='terrain=northwest&brook=1&mill=1&quality=ultra&nolog=1&start=home&practice=1&projection=stable&opening=landing&season=summer&days=1';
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

    await page.addInitScript(()=>window.__farmTest=1);
    const previous=process.argv.includes('previous'),rain=process.argv.includes('rain');
    page.setDefaultTimeout(90000);
    await page.goto('http://localhost/test-isle.html?'+query+'&creator='+(previous?'previous':'1')+(rain?'&rain=1':''));
    page.on('pageerror',console.error);page.on('console',m=>{if(m.type()==='error')console.log(m.text())});
    const shot=id=>page.screenshot({path:path.join(root,'build/double-pass',process.argv[2]+'-'+id+'.png')});
    const tap=s=>page.locator('#morningMirror '+s).tap({timeout:90000});
    if(!previous){
      await page.locator('#morningMirror').waitFor({timeout:60000});
      await page.locator('#morningMirror input').fill('Maja');
      await shot('mirror');
      await tap('[aria-label="Hårfärg 4"]');
      await tap('[aria-label="Hudton"]');await tap('[aria-label="Hudton 3"]');
      await tap('[aria-label="Ögon och fräknar"]');await tap('[aria-label="Fräknar 2"]');await tap('[aria-label="Ögonfärg 2"]');
      if(process.argv.includes('lashes'))await tap('[aria-label="Ögonform 2"]');
      await page.setViewportSize({width:390,height:844});await page.waitForTimeout(600);await shot('phone');
      await page.setViewportSize({width:1024,height:768});await tap('footer button:last-child');
    }
    await page.locator('#boot').waitFor({state:'hidden',timeout:120000});
    if(!previous){
      const look=await page.evaluate(()=>JSON.parse(localStorage.getItem('morning-look-v1-practice')));
      assert.equal(look.name,'Maja');
      assert.equal(look.freckles,1);
      assert.deepEqual(await page.evaluate(()=>__farmTest.isle().run('islandFinishAudit(pip).gaps')),[]);
    }
    const stats=await page.evaluate(()=>__farmTest.isle().run('({...renderer.info.render})'));
    console.log('Landing',stats.calls,'calls',stats.triangles,'triangles');
    await shot('outside');
    // Stand at the same end of the approach path for matched greetings.
    await page.evaluate(()=>{
      const [x,z]=document.querySelector('.speech.greet').destination;
      __farmTest.isle().run('pip.position.set('+ (x+1.02) +',pip.position.y,'+ (z+1.06) +')');
      __farmTest.terrain.goal.copy(__farmTest.isle().run('pip.position'));
    });
    await page.locator('.speech.greet').tap({timeout:90000});
    await page.waitForFunction(()=>window.__farmTest.terrain.yard.morning.talking,null,{timeout:180000});
    await page.waitForFunction(()=>[...document.querySelectorAll('.dialogue .line i')].some(i=>i.textContent==='!'&&getComputedStyle(i).visibility==='visible'&&getComputedStyle(i).opacity==='1'),null,{timeout:120000});
    await shot('hello');
    if(!previous){
      assert.equal(await page.locator('.dialogue .line strong').first().textContent(),'Maja');
      assert.equal(await page.evaluate(()=>__farmTest.isle().run("dayCard({actor:'west',lines:['Hej, Pip!']}).lines[0]")),'Hej, Maja!');
    }
    assert.match(await page.locator('.dialogue').first().textContent(),previous?/Pip/:/Maja/);
    assert.deepEqual(errors,[]);
    console.log('Named greeting passed');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
