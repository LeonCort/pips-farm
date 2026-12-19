// Exercise the save-free rehearsal room with touch controls on tablet and phone.
const {chromium}=require('playwright'),path=require('path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
(async()=>{
  const browser=await chromium.launch({channel:process.env.PIPS_BROWSER||undefined,args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  try{
    const page=await browser.newPage({viewport:{width:1024,height:768},hasTouch:true});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
    await page.route('http://localhost/**',r=>{
      const file=new URL(r.request().url()).pathname.slice(1);
      if(!['test.html','three.min.js','assets/isle/pip.glb','bondgard.html','version.json'].includes(file))return r.abort();
      return r.fulfill({path:path.join(root,file==='test.html'?'build/test-isle.html':file)});
    });
    await page.addInitScript(()=>{
      window.__farmTest=1;
      localStorage.setItem('pips-first-morning-v1','untouched');
    });
    await page.goto('http://localhost/test.html?terrain=northwest&opening=landing&animations=all&quality=ultra&nolog=1');
    const deck=page.locator('.pipDeck');
    await deck.waitFor({timeout:90000});
    const buttons=await deck.locator('[data-clip]').all();
    assert.equal(buttons.length,19);
    for(const button of buttons){
      await button.tap();
      await deck.locator('input').evaluate(el=>{el.value=305;el.dispatchEvent(new Event('input'));});
      await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
      assert.equal(await button.getAttribute('aria-pressed'),'true');
      assert.equal(await deck.locator('[data-play]').textContent(),'Spela');
    }
    await deck.locator('[data-clip=receive]').tap();
    for(const key of ['net','shovel','coin','axe','rod','seed','can','pick','blade','tent']){
      await deck.locator('select').selectOption(key);
      const raised=await deck.locator('input').evaluate(async el=>{
        el.value=500;el.dispatchEvent(new Event('input'));
        await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
        return window.__farmTest.isle().run("pip.children.filter(o=>o.visible&&o.name==='Raised gift'&&o.position.y>2).map(o=>o.userData.item)");
      });
      assert.deepEqual(raised,key==='tent'?[]:[key]);
    }
    for(const [clip,phase,x,y] of [['sleep',610,.5,0],['sleep',290,.5,.5],['talk',140,.5,.5],['talk',0,0,0]]){
      await deck.locator('[data-clip='+clip+']').tap();
      const face=await deck.locator('input').evaluate(async(el,value)=>{
        el.value=value;el.dispatchEvent(new Event('input'));
        await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
        return window.__farmTest.isle().run('PIP2.refs.portrait.offset.toArray()');
      },phase);
      assert.deepEqual(face,[x,y],clip+' expression at '+phase);
    }
    await deck.locator('[data-clip=craft]').tap();
    for(const phase of [230,420,760,610]){
      const head=await deck.locator('input').evaluate(async(el,value)=>{
        el.value=value;el.dispatchEvent(new Event('input'));
        await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
        return window.__farmTest.isle().run("pip.worldToLocal(pip.getObjectByName('Bench mallet').localToWorld(new T.Vector3(0,.1695,.30))).toArray()");
      },Math.round(phase*2.16/4.03));
      if(phase===610)assert(head[1]>1.14,'mallet wind-up');
      else assert(Math.hypot(head[0]+.32,head[1]-.813,head[2]-.525)<.01,'mallet missed collar '+head);
    }
    await deck.locator('input').evaluate(el=>{el.value=760;el.dispatchEvent(new Event('input'));});
    await page.waitForFunction(()=>window.__farmTest.isle().run("pip.children.some(o=>o.visible&&o.userData.item==='net'&&o.position.y>2)"));
    for(const id of ['dinner','picnic']){
      await deck.locator('[data-clip='+id+']').tap();
      for(const [phase,expected] of [[180,.72],[320,.55],[530,.39],[760,0],[90,.72]]){
        const size=await deck.locator('input').evaluate(async(el,value)=>{
          el.value=value;el.dispatchEvent(new Event('input'));
          await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
          return window.__farmTest.isle().run("pip.children.find(o=>o.name==='Supper apple').scale.x");
        },phase);
        assert(Math.abs(size-expected)<1e-6,id+' bite at '+phase);
      }
    }
    // Seek backwards as well. A previous expression must never stick after a cut.
    for(const [clip,blink] of [['dig',430],['bug',550],['fish',760]]){
      await deck.locator('[data-clip='+clip+']').tap();
      for(const [phase,x,y] of [[clip==='bug'?820:clip==='fish'?850:720,.5,.5],[blink,.5,0],[240,0,.5],[0,0,0]]){
        const face=await deck.locator('input').evaluate(async(el,value)=>{
          el.value=value;el.dispatchEvent(new Event('input'));
          await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
          return window.__farmTest.isle().run('PIP2.refs.portrait.offset.toArray()');
        },phase);
        assert.deepEqual(face,[x,y],clip+' expression at '+phase);
      }
    }
    await page.setViewportSize({width:390,height:844});
    await deck.locator('[data-clip=fish]').tap();
    await deck.locator('[data-speed]').tap();
    await deck.locator('[data-view]').tap();
    await deck.locator('[data-all]').tap();
    await page.waitForFunction(()=>document.querySelector('[data-clip=receive]').getAttribute('aria-pressed')==='true');
    assert.equal(await page.evaluate(()=>localStorage.getItem('pips-first-morning-v1')),'untouched');
    assert.deepEqual(errors,[]);
    console.log('All 19 clips, touch selection, scrubbing, playlist advance and save isolation passed');
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
