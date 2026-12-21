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
      localStorage.setItem('pips-first-morning-v2','untouched');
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
    assert.equal(await page.evaluate(()=>localStorage.getItem('pips-first-morning-v2')),'untouched');
    assert.deepEqual(errors,[]);
    // A wider canopy must not swallow a pickup or move its landing spot.
    const orchard=await page.evaluate(()=>{
      const e=window.__farmTest.terrain.yard.morning.errands;
      // Old saves identify trees by coordinates. Preserve a fallen apple
      // at its landing spot while migrating the branch it grows back on.
      const saved=e.exportState();
      const legacy={...saved,apples:[{tree:[8,6],pos:[8,7.45],down:true,done:false}]};
      e.restoreState(legacy);
      const old=e.exportState().apples[0];
      if(!old?.down||old.pos[1]!==7.45||old.tree[0]!==6.9||old.tree[1]!==3.3)
        throw Error('Orchard save migration');
      e.restoreState(saved);
      const fruit=e.sites.filter(n=>n.kind==='shake');
      const anchors=fruit.map(n=>n.prop.position.clone());
      for(const n of fruit){
        n.tree.alpha=0;e.tick(.01,1);
        if(n.prop.scale.x!==0||!e.find('apple').includes(n))throw Error('Hidden crown should keep its action');
        const b=e.begin(n);
        e.pose(b,.05);e.tick(.01,1);
        if(n.prop.scale.x!==1.25)throw Error('Invisible falling apple');
        n.tree.alpha=1;
        for(const u of [.1,.45,.9,1])e.pose(b,u);
        if(n.kind!=='apple'||Math.abs(n.pos[1]-n.tree.z-1.45)>.001)throw Error('Fruit landing');
        e.pose(e.begin(n),1);
        if(!n.done)throw Error('Fruit pickup');
      }
      e.morning();e.tick(.01,1);
      return fruit.map((n,i)=>n.kind==='shake'&&n.prop.visible&&n.prop.position.distanceTo(anchors[i])<.001);
    });
    assert(orchard.length&&orchard.every(Boolean),'All apples should return to their branches');
    const workshop=query.replace('moves=1','interior=host&craft=net');
    await page.goto('http://localhost/test-isle.html?'+workshop);
    await page.locator('#boot').waitFor({state:'hidden',timeout:90000});
    await page.waitForFunction(()=>window.__farmTest.terrain.yard.morning.market.visit?.phase==='craft');
    await page.waitForFunction(()=>window.__farmTest.isle().run("pip.children.some(o=>o.visible&&o.userData.item==='net'&&o.position.y>2)"),null,{timeout:60000});
    await page.waitForFunction(()=>!!window.__farmTest.terrain.yard.morning.market.dialog);
    await page.evaluate(()=>window.__farmTest.terrain.yard.morning.market.dialog.ok());
    assert.equal(await page.evaluate(()=>window.__farmTest.terrain.yard.morning.market.visit.reward),null);
    assert.equal(await page.evaluate(()=>localStorage.getItem('pips-first-morning-v2')),'untouched');
    assert.deepEqual(errors,[]);
    console.log('Riverbank, automatic workshop celebration and save isolation passed');
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
