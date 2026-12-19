// Follow the real picker link and exercise the shared pause sign on a touch screen.
const {chromium}=require('playwright'),path=require('path'),assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({channel:process.env.PIPS_BROWSER||undefined,args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  try{
    const page=await browser.newPage({hasTouch:true,viewport:{width:390,height:844}});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('**/*',route=>{
      const url=new URL(route.request().url()),file=decodeURIComponent(url.pathname.slice(1))||'index.html';
      if(url.origin!=='http://localhost'||file.includes('..'))return route.abort();
      return route.fulfill({path:path.resolve(__dirname,'..',file==='isle.html'?'build/test-isle.html':file==='index.html'?'build/index.html':file)});
    });
    const tap=s=>page.locator(s).tap({timeout:120000});
    await page.goto('http://localhost/');
    await tap('[data-go=morning]');
    await page.waitForURL('**/isle.html?*');
    await tap('#morningMirror footer button:last-child');
    await page.locator('#boot').waitFor({state:'hidden',timeout:150000});
    await tap('#menuBtn');
    await tap('.m2snd');
    await tap('.m2ctl');
    await tap('.m2cog');
    await tap('.m2r:visible:has-text("Kamera")');
    const prefs=await page.evaluate(()=>JSON.parse(localStorage.getItem('pips-morning-settings')));
    assert.deepEqual(prefs,{sound:true,ctrl:'tap',closeCamera:true});
    await tap('.m2hd button');
    await tap('.m2home');
    await tap('.m2no');
    await tap('.m2play');
    await page.setViewportSize({width:1024,height:768});
    await tap('.trailMap');
    await page.keyboard.press('Escape');
    await page.keyboard.press('Escape');
    await tap('.m2big[aria-label="Kläder och hår"]');
    await page.locator('#morningMirror input').fill('Åsa');
    const garment=label=>tap('#morningMirror [aria-label="'+label+'"]');
    for(const label of ['Kläder','Hattar','Basker 2','Tillbaka','Glasögon','Kattögon 2','Tillbaka','Byxor och kjolar','Klockkjol 2'])await garment(label);
    await tap('#morningMirror footer button:last-child');
    assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('morning-look-v1-practice')).name),'Åsa');
    await tap('#menuBtn');
    await page.keyboard.press('b');
    assert.equal(await page.locator('.pocketShade:visible').count(),0);
    await tap('.m2home');
    await tap('.m2yes');
    await page.waitForURL('http://localhost/');
    await page.locator('[data-go=morning]').waitFor();
    await tap('[data-go=morning]');
    await page.waitForURL('**/isle.html?*');
    await page.locator('#boot').waitFor({state:'hidden',timeout:150000});
    await tap('#menuBtn');
    await tap('.m2big[aria-label="Kläder och hår"]');
    await garment('Kläder');await garment('Hattar');
    for(const label of ['Basker 2'])
      assert.equal(await page.locator('#morningMirror [aria-label="'+label+'"]').getAttribute('aria-pressed'),'true');
    await garment('Ta av');await tap('#morningMirror footer button:last-child');
    const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('morning-look-v1-practice')).clothes);
    assert.equal(saved.hat,undefined);
    assert.equal(saved.legs.id,'legs-2-1');
    assert.equal(saved.specs.id,'specs-2-1');
    await tap('#menuBtn');
    assert.equal(await page.locator('.m2snd').getAttribute('aria-pressed'),'true');
    assert.equal(await page.locator('.m2ctl.tap').count(),1);
    assert.deepEqual(errors,[]);
    console.log('First Morning settings, resume and return to picker passed');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
