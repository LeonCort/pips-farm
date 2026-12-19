// First Morning input regression. Exercise real touch events and keyboard commands on the same save.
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
    await page.goto('http://localhost/test-isle.html?'+query);
    await page.locator('#boot').waitFor({state:'hidden',timeout:90000});
    const tap=selector=>page.locator(selector).tap({timeout:8000});
    const key=k=>page.keyboard.press(k);
    const money=()=>page.evaluate(()=>window.__farmTest.terrain.yard.morning.wallet.coins);
    await page.setViewportSize({width:375,height:812});
    await page.waitForFunction(()=>{
      const top=document.querySelector('.outdoorTop'),bubble=document.querySelector('.speech.greet');
      return bubble&&bubble.getBoundingClientRect().top>top.getBoundingClientRect().bottom+6;
    });
    await page.setViewportSize({width:844,height:390});
    await page.waitForFunction(()=>document.querySelector('.dayLead').getBoundingClientRect().right<
      document.querySelector('.speech.greet').getBoundingClientRect().left);
    await page.setViewportSize({width:1024,height:768});
    await tap('.trailMap');await tap('.trailMap.expanded span');
    await key('m');await page.locator('.trailMap.expanded').waitFor();await key('Escape');
    await page.evaluate(()=>{
      const m=window.__farmTest.terrain.yard.morning;
      m.wallet.coins=18;m.market.enter({owner:'host',pos:[0,0]});
    });
    await page.waitForFunction(()=>window.__farmTest.terrain.yard.morning.market.visit.phase==='inside'&&!window.__farmTest.terrain.yard.morning.market.visit.entry);
    // The old worktop hit box stole movement. Check a tap there and
    // both directions of a drag across the actual hammer button.
    const closed=async()=>assert.equal(await page.locator('.tentRoom [role=dialog]').count(),0);
    await page.touchscreen.tap(730,187);await closed();
    const hammer=page.getByLabel('Tillverka verktyg',{exact:true});
    const box=await hammer.boundingBox(),x=box.x+box.width/2,y=box.y+box.height/2;
    await page.mouse.move(510,410);await page.mouse.down();await page.mouse.move(x,y);await page.mouse.up();
    await closed();
    await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(510,410,{steps:4});await page.mouse.up();
    await closed();
    await hammer.tap();
    const shelf=()=>page.locator('.recipeGrid button').evaluateAll(bs=>bs.map(b=>b.dataset.recipe));
    await tap('[data-recipe=bench]');assert.deepEqual(await shelf(),['reset']);
    await tap('[data-recipe=reset]');assert.deepEqual(await shelf(),['rod','net']);
    // A longer catalogue must scroll below the filters, never squeeze cards into one viewport.
    await page.setViewportSize({width:375,height:667});
    assert(await page.locator('.recipeGrid').evaluate(grid=>{
      const first=grid.firstElementChild,tab=document.querySelector('.recipeTabs');
      for(let i=0;i<22;i++)grid.appendChild(first.cloneNode(true));
      const height=first.offsetHeight,top=tab.getBoundingClientRect().top;
      grid.scrollTop=grid.scrollHeight;
      return grid.scrollTop>0&&first.scrollHeight<=height+1&&height>=180&&tab.getBoundingClientRect().top===top;
    }));
    await tap('[data-recipe=pack]');
    await page.setViewportSize({width:1024,height:768});
    await tap('[data-recipe=rod]');
    assert.equal(await page.locator('[data-recipe=make]').getAttribute('aria-label'),'Fråga borgmästaren');
    await key('Escape');
    assert.equal(await page.locator('[data-recipe=pack]').getAttribute('aria-pressed'),'true');
    await tap('[data-recipe=net]');
    assert(await page.locator('[data-recipe=make]').isDisabled());
    await tap('[data-recipe=back]');await key('Escape');await closed();
    for(const label of ['Fynd på ön','Läs brev','Prata med borgmästaren']){
      await page.getByLabel(label,{exact:true}).tap();
      await page.locator('.tentRoom [role=dialog]').waitFor();
      if(label==='Fynd på ön'){
        const contrast=await page.locator('.islandNotice .tentCount').evaluateAll(chips=>{
          const luminance=rgb=>rgb.match(/\d+/g).slice(0,3).reduce((sum,n,i)=>{
            const v=n/255;
            return sum+[.2126,.7152,.0722][i]*(v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
          },.05);
          return chips.flatMap(chip=>[...chip.querySelectorAll('b,small')].map(el=>{
            const ratio=luminance(getComputedStyle(chip).backgroundColor)/luminance(getComputedStyle(el).color);
            return Math.max(ratio,1/ratio);
          }));
        });
        assert.equal(contrast.length,8);assert(Math.min(...contrast)>=4.5);
      }
      if(label==='Prata med borgmästaren'){
        await page.waitForFunction(()=>__farmTest.terrain.yard.morning.market.workshop.camera.position.x < -2);
        // Inspect the rendered pose, before the next scene updates the matrices.
        assert(await page.evaluate(()=>{
          const {workshop}=__farmTest.terrain.yard.morning.market;
          const head=new THREE.Vector3(0,1,0).applyMatrix4(__pip.matrixWorld).project(workshop.camera);
          return __pip.visible&&Math.abs(head.x)<1&&Math.abs(head.y)<1;
        }));
      }
      await key('Escape');
    }
    await tap('.sill [aria-label="Öboden"]');
    await tap('.tentStore section button:first-child');
    assert.equal(await money(),18);
    await key('Escape');await key('ArrowRight');await key('Enter');
    await page.locator('.checkout').waitFor();
    await tap('.checkout button:last-child');assert.equal(await money(),6);
    await key('Enter');await key('q');
    assert.equal(await page.locator('.recipeGrid button').count(),2);
    await key('Escape');await tap('.sill [aria-label="Gå ut"]');
    for(const owner of ['west','east']){
      await page.evaluate(owner=>__farmTest.terrain.yard.morning.market.enter({owner,pos:[0,0]}),owner);
      await page.waitForFunction(()=>!__farmTest.terrain.yard.morning.market.visit.entry);
      await page.touchscreen.tap(512,288);await closed();
      await tap('.pins [aria-label^="Prata"]');
      await page.locator('.tentTalk .story').waitFor();
      await key('Escape');await tap('.pins [aria-label="Gå ut"]');
    }
    // Give the tent using the normal dialogue completion path.
    await tap('.speech.greet');
    await page.waitForFunction(()=>window.__farmTest.terrain.yard.morning.talking,null,{timeout:90000});
    for(let i=0;i<10&&await page.evaluate(()=>window.__farmTest.terrain.yard.morning.talking);i++)await key('e');
    await page.locator('.seaside .pack').waitFor();
    await tap('.seaside .pack');await key('ArrowRight');await key('Enter');
    await page.locator('.pitchChoice.cancel').waitFor();await key('Escape');
    await key('b');await tap('.pocketClose');
    await page.setViewportSize({width:375,height:812});
    // Stage the late tool set. Selection still goes through the real keyboard and touch handlers.
    await page.evaluate(()=>{
      const m=window.__farmTest.terrain.yard.morning;
      m.owned.delete('tent');m.pack.tools.slice(1).forEach(k=>m.owned.add(k));
    });
    await key('3');await key('q');await key('ArrowRight');
    assert.equal(await page.evaluate(()=>window.__farmTest.terrain.yard.morning.pack.cursor),3);
    await key('Enter');
    assert.equal(await page.evaluate(()=>window.__farmTest.terrain.yard.morning.active),'shovel');
    await key('q');
    // Measure both boxes after the opening scale animation has settled.
    await page.locator('.wheel .pocketPanel').evaluate(el=>Promise.all(el.getAnimations().map(a=>a.finished)));
    const close=await page.locator('.wheel .pocketClose').boundingBox();
    const bottom=await page.locator('.wheel .pocketItem:visible').evaluateAll(bs=>Math.max(...bs.map(b=>b.getBoundingClientRect().bottom)));
    assert(close.y-bottom>=12);await tap('.wheel .pocketClose');
    await key('q');await tap('.wheel [aria-label="Fiskespö"]');
    assert.equal(await page.evaluate(()=>window.__farmTest.terrain.yard.morning.active),'rod');
    // A delivery needs a deliberate answer. Reading the last line must not spend the wood.
    await page.evaluate(()=>{
      const m=window.__farmTest.terrain.yard.morning;
      m.wallet.lesson=4;m.bag.wood=3;
      m.tale.state.offers=[{slot:0,kind:'wood',count:3,actor:'west',pay:4,done:false,progress:0}];
      m.tale.state.pin=0;
    });
    const offer=async()=>{
      await page.evaluate(()=>{
        const y=window.__farmTest.terrain.yard;
        y.hold(true,{kind:'west',pos:y.morning.plan.west});y.hold(false);
      });
      await page.locator('.speech.story:visible,.morning .story:visible').waitFor({timeout:8000});
      await page.evaluate(()=>{
        const y=window.__farmTest.terrain.yard;
        // Reduced motion skips the typing step. Stop before choosing a reply.
        for(let i=0;i<3&&!document.querySelector('.story.ask:not(.writing)');i++){
          y.hold(true);y.hold(false);
        }
      });
      await page.locator('.answers').waitFor();
    };
    await offer();await key('ArrowDown');await key('Enter');
    assert.equal(await money(),6);
    assert.equal(await page.evaluate(()=>window.__farmTest.terrain.yard.morning.bag.wood),3);
    await page.locator('.answers').waitFor({state:'hidden'});
    await offer();await tap('.answers button:first-child');
    assert.equal(await money(),10);
    assert.equal(await page.evaluate(()=>window.__farmTest.terrain.yard.morning.bag.wood),0);
    // Overshoot a hole, plant, then water without correcting position.
    await page.waitForFunction(()=>!window.__farmTest.terrain.yard.morning.busy);
    const reach=await page.evaluate(()=>{
      const {errands}=window.__farmTest.terrain.yard.morning,p=window.__pip.position;
      const pos=[p.x,p.z-2];
      errands.restoreState({...errands.exportState(),pits:[{pos:[p.x+2.1,p.z]},{pos}]});
      const pick=(tool,z,yaw)=>errands.gardenAction(tool,{x:p.x,z},yaw)?.kind;
      return [pick('seed',p.z,0),pick('seed',p.z,Math.PI/2),pick('seed',p.z+1,0),
        pick('can',p.z,0),pick('shovel',p.z-1,Math.PI)];
    });
    assert.deepEqual(reach,['sow','sow',undefined,undefined,'fill']);
    await key('8');await tap('.yardAction');
    await page.waitForFunction(()=>!!window.__farmTest.terrain.yard.morning.errands.pits[1].planted);
    await key('5');await tap('.yardAction');
    await page.waitForFunction(()=>window.__farmTest.terrain.yard.morning.errands.pits[1].wet);
    assert.equal(await page.evaluate(()=>{
      const {errands}=window.__farmTest.terrain.yard.morning,p=window.__pip.position;
      return !!errands.gardenAction('can',p,0);
    }),false);
    assert.deepEqual(errors,[]);
    console.log('Touch and keyboard passed for map, shop, workshop, tent, backpack, phone wheel, delivery replies and garden reach');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
