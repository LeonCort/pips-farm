// First Morning Phase 5. Tap the real rehearsal controls and check favourite isolation.
const {chromium}=require('playwright'),path=require('path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');

const query='terrain=northwest&brook=1&mill=1&quality=ultra&nolog=1&start=home&practice=1&projection=stable&opening=landing&season=summer&days=1';
(async()=>{
  const browser=await chromium.launch({channel:process.env.PIPS_BROWSER||undefined,args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  try{
    const page=await browser.newPage({hasTouch:true,reducedMotion:process.argv.includes('reduced')?'reduce':'no-preference',viewport:{width:390,height:844}});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
    const heads=[];
    page.on('response',r=>{if(r.status()>=400)errors.push([r.url(),r.status()]);});
    page.on('requestfailed',r=>{
      // Chromium can cancel the ferry HEAD after receiving its headers.
      // Require a successful HTTP response even for this bodyless probe.
      if(r.method()==='HEAD'&&new URL(r.url()).pathname==='/bondgard.html'){
        heads.push(r.response().then(response=>{
          console.log('Ferry HEAD',response?.status(),r.failure()?.errorText);
          return response?.ok()&&r.failure()?.errorText==='net::ERR_ABORTED';
        }));
      }else errors.push([r.url(),r.failure()?.errorText]);
    });
    // Serve the test bundle at the game root so relative assets resolve normally.
    if(!process.env.PIPS_MAGIC_URL)await page.route('**/*',route=>{
      const url=new URL(route.request().url()),file=decodeURIComponent(url.pathname.slice(1));
      if(url.origin!=='http://localhost'||file.includes('..')||
        !/^(test-isle\.html|version\.json|bondgard\.html|three\.min\.js|(assets|audio)\/.*)$/.test(file))return route.abort();
      return route.fulfill({path:path.join(root,file==='test-isle.html'?'build':'',file)});
    });

    await page.addInitScript(()=>{
      window.__farmTest=1;
      localStorage.setItem('pips-first-morning-v2','untouched');
      localStorage.setItem('morning-look-v2-1','untouched');
    });
    const url=process.env.PIPS_MAGIC_URL||'http://localhost/test-isle.html?'+query+'&magic=1';
    const load=async()=>{
      await page.goto(url);
      await page.locator('#boot').waitFor({state:'hidden',timeout:120000});
      await page.locator('[data-magic=wood]').waitFor({state:'visible',timeout:60000});
    };
    await load();
    const tap=async key=>{
      await page.locator('[data-magic='+key+']').tap({timeout:45000});
      // SwiftShader may take seconds per frame. Resolve the real contact, reveal
      // and recovery after each touch without depending on the machine's speed.
      await page.evaluate(()=>{
        const lab=__farmTest.terrain,b=lab.yard.morning.busy;
        if(!b)return;
        for(const u of [.4,.55,.72,1.01])if(b.time<b.duration*u){
          b.time=b.duration*u-.001;lab.tick(.001);
        }
        if(lab.yard.morning.busy)throw Error('Control was not returned');
      });
    };
    const status=()=>page.evaluate(()=>{
      const {magic,active}=__farmTest.terrain.yard.morning;
      return [active,magic.high,magic.balloon.visible,magic.box.visible];
    });
    await tap('wood');assert.deepEqual(await status(),['sling',false,false,true]);
    await tap('wood');assert.deepEqual(await status(),['sling',true,true,true]);
    await tap('gold');assert.deepEqual(await status(),['sling',true,false,true]);
    await tap('star');assert.deepEqual(await status(),['wand',true,false,false]);
    await tap('look4');await tap('save');await tap('look0');
    const slots=()=>page.evaluate(()=>__farmTest.terrain.yard.morning.magic.slots);
    const saved=await slots();
    assert.equal(saved.length,8);assert(saved[4].hat);assert.deepEqual(saved[0],saved[4]);
    await tap('bamboo');await tap('look1');await tap('save');await tap('look7');
    assert.deepEqual((await slots())[7],saved[1]);
    await load();
    assert.deepEqual((await slots())[0],saved[4]);assert.deepEqual((await slots())[7],saved[1]);
    assert.deepEqual(await page.evaluate(()=>['pips-first-morning-v2','morning-look-v2-1','morning-look-v2-practice']
      .map(k=>localStorage.getItem(k))),['untouched','untouched',null]);
    assert.deepEqual(errors,[]);
    assert((await Promise.all(heads)).every(Boolean));
    console.log('Magic touch, shared favourites and reload passed',url);
  }finally{await browser.close();}
})();
