// Leon's portable travel tools. Sample the live action at matched phases on the actual terrain.
const label=process.argv[2]||'review',baseline=label==='base';
if(!/^[a-z0-9_-]+$/i.test(label))throw Error('Use a simple capture label');
const {chromium}=require('playwright'),path=require('path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),out=path.join(root,'build/double-pass');
require('fs').mkdirSync(out,{recursive:true});
const query='terrain=northwest&brook=1&mill=1&quality=ultra&nolog=1&start=home&practice=1&projection=stable&opening=landing&season=summer&days=1';
(async()=>{
  const browser=await chromium.launch({channel:process.env.PIPS_BROWSER||undefined,args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  try{
    const page=await browser.newPage({hasTouch:true,reducedMotion:label==='reduced'||label==='routesReduced'||label==='workshopReduced'?'reduce':'no-preference',viewport:{width:1024,height:768}});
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
      for(const C of [window.WebGLRenderingContext,window.WebGL2RenderingContext]){
        if(!C)continue;
        const compile=C.prototype.compileShader;
        C.prototype.compileShader=function(shader){
          compile.call(this,shader);
          if(!this.getShaderParameter(shader,this.COMPILE_STATUS))console.error(this.getShaderInfoLog(shader));
        };
      }
    });
    if(label==='routes'||label==='routesReduced'){
      await page.setViewportSize({width:390,height:844});
      await page.goto('http://localhost/test-isle.html?'+query+'&travel=1&routes=1');
      const loaded=()=>page.locator('#boot').waitFor({state:'hidden',timeout:120000});
      await loaded();
      const fitted=()=>page.evaluate(()=>__farmTest.terrain.yard.morning.routes.sites.filter(s=>s.model).map(s=>s.id));
      assert.deepEqual(await fitted(),[]);
      await page.evaluate(()=>{
        localStorage.setItem('pips-first-morning-v2','untouched');
        const lab=__farmTest.terrain;
        for(const site of lab.yard.morning.routes.sites){
          site.button.click();site.button.click();
          const b=lab.yard.morning.busy;
          for(const t of [.12,.28,.55,.9,1.01]){
            b.time=b.duration*t-.001;lab.tick(.001);
          }
          if(lab.yard.morning.busy)throw Error('Incomplete route '+site.id);
        }
      });
      const ids=['wood','vine','iron','gold'];
      assert.deepEqual(await fitted(),ids);
      await page.reload();await loaded();
      assert.deepEqual(await fitted(),ids);
      assert.equal(await page.evaluate(()=>localStorage.getItem('pips-first-morning-v2')),'untouched');
      const climb=page.locator('.yardAction');
      await climb.tap({timeout:30000});
      assert(await page.evaluate(()=>{
        const lab=__farmTest.terrain,b=lab.yard.morning.busy;
        if(!b||b.fitting||b.n.fixed?.id!=='vine'||lab.yard.morning.active)return false;
        b.time=b.duration;lab.tick(.001);
        return lab.yard.morning.routes.aim()===b.n.fixed.down;
      }));
      assert.deepEqual(errors,[]);
      console.log('Six crossings, four restored placements and empty-handed touch climb passed');
      return;
    }
    if(label==='menu'||label==='inclineMenu'||label==='workshopMenu'){
      await page.goto('http://localhost/test-isle.html?'+query.replace('&practice=1','')+'&creator=previous&travel=1&incline=1');
      await page.locator('#boot').waitFor({state:'hidden',timeout:90000});

      assert.equal(await page.evaluate(()=>__farmTest.terrain.yard.morning.plan.travel),false);
      const tap=sel=>page.locator(sel).tap({timeout:30000});
      await tap('#menuBtn');await tap('.m2cog');
      for(let i=0;i<5;i++)await tap('.m2pg .m2ver:visible');
      await tap(label==='menu'?'.travelLab':label==='workshopMenu'?'.workshopLab':'.inclineLab');
      await page.waitForURL(/practice=1.*travel=1/);
      await page.locator('#boot').waitFor({state:'hidden',timeout:90000});
      assert(await page.evaluate(()=>__farmTest.terrain.yard.morning.plan.travel));
      assert.equal(await page.evaluate(()=>__farmTest.terrain.yard.morning.plan.inclines),label!=='menu');
      assert.equal(await page.evaluate(()=>__farmTest.terrain.yard.morning.plan.workshop),label==='workshopMenu');
      assert.deepEqual(errors,[]);return;
    }
    await page.goto('http://localhost/test-isle.html?'+query+(baseline?'':'&travel=1')+(label.startsWith('workshop')?'&workshop=1':'')+(label.startsWith('stairs')&&label!=='stairsBase'?'&incline=1':''));
    await page.locator('#boot').waitFor({state:'hidden',timeout:90000});
    const run=code=>page.evaluate(code=>__farmTest.isle().run(code),code);
    const place=async(x,z,yaw=Math.PI)=>{
      await run(`(()=>{const l=__farmTest.terrain;pip.position.set(${x},l.meadow.field.at(${x},${z}),${z});pip.rotation.y=${yaw};l.goal.copy(pip.position);dog.g.position.copy(pip.position);dog.g.position.x+=.84*Math.cos(pip.rotation.y);dog.g.position.z-=.84*Math.sin(pip.rotation.y);})()`);
      await page.waitForTimeout(1700);
    };
    const shot=async name=>{await page.screenshot({path:path.join(out,label+'-'+name+'.png')});console.log(name,await run('[renderer.info.render.calls,renderer.info.render.triangles]'),errors)};
    const act=async()=>{await page.locator('.yardAction').tap({timeout:30000});};
    const idle=()=>page.waitForFunction(()=>!__farmTest.terrain.yard.morning.busy,null,{timeout:90000});
    if(label.startsWith('workshop')){
      const reduced=label==='workshopReduced';
      const state=()=>page.evaluate(()=>{const m=__farmTest.terrain.yard.morning;return [m.active,m.bag.timber,m.bag.granite]});
      // Count all awarded pieces even when the browser renders a slow frame.
      await page.evaluate(()=>{
        window.pieces=0;
        new MutationObserver(list=>{
          for(const row of list)for(const el of row.addedNodes)if(el.classList?.contains('morningToken'))window.pieces++;
        }).observe(document.body,{childList:true});
      });
      await shot('start');
      const hit=async()=>{await act();await idle();};
      await hit();await hit();await hit();
      assert.deepEqual(await state(),['axe',3,0]);
      await page.locator('.benchReady').waitFor();
      assert.equal(await page.locator('.hitReward').textContent(),'+3');
      await page.waitForTimeout(950);
      assert.equal(await page.evaluate(()=>window.pieces),reduced?0:3);
      await shot('yield');
      await page.keyboard.press('q');
      await page.locator('.pocketItem[aria-label="Hacka"]:visible').tap();
      await hit();await hit();await hit();
      assert.deepEqual(await state(),['pick',3,2]);
      await page.waitForTimeout(950);
      assert.equal(await page.locator('.hitReward').textContent(),'+2');
      assert.equal(await page.evaluate(()=>window.pieces),reduced?0:5);
      await shot('granite');
      await page.locator('.trailMap').tap();
      const cards=page.locator('.tentStore section button');
      await cards.first().waitFor();assert.equal(await cards.count(),3);
      await shot('recipes');
      await page.setViewportSize({width:390,height:844});await page.waitForTimeout(1200);await shot('phone');
      await page.setViewportSize({width:1024,height:768});
      await cards.nth(2).tap();
      await page.waitForFunction(()=>__farmTest.terrain.yard.morning.market.visit.phase==='inside',null,{timeout:90000});
      assert.deepEqual(await state(),['incline',0,0]);
      await shot('crafted');
      await page.keyboard.press('Escape');await page.keyboard.press('Escape');
      await place(-13,-10.17);await act();await idle();
      assert(await run('!!__farmTest.terrain.meadow.incline'));
      assert.equal(await page.locator('.benchReady').count(),0);
      await shot('built');
      await page.reload();await page.locator('#boot').waitFor({state:'hidden',timeout:90000});
      assert.equal(await run('__farmTest.terrain.meadow.incline.x'),-13);
      assert.deepEqual(await state(),['axe',0,0]);
      await page.locator('.trailMap').tap();
      assert.match(await cards.nth(2).innerText(),/klar/i);
      assert(await cards.nth(2).isDisabled());
      assert.deepEqual(errors,[]);return;
    }
    async function motion(prefix){
      if(baseline)return;
      await page.evaluate(()=>{window.liveRAF=requestAnimationFrame;window.requestAnimationFrame=cb=>{if(cb.name==="frameLab")window.resume=cb;else return window.liveRAF(cb)};});
      await page.waitForTimeout(300);
      await page.evaluate(()=>{const y=__farmTest.terrain.yard;y.hold(true);y.hold(false);});
      const climbing=prefix==='cliff'||prefix==='down';
      const phases=climbing?[['high',.35],['step',.68],['turn',.755],['grip',.845],['lift',.925],['end',1]]:
        [['plant',.21],['high',.5],['spring',.625],['release',.78],['settle',.94],['end',1]];
      for(const [name,u] of phases){
        await page.evaluate(u=>{
          const l=__farmTest.terrain,b=l.yard.morning.busy;
          if(!b)throw Error('Missing action');
          b.time=b.duration*u;
          l.tick(.00001);l.focus.copy(l.goal);l.tick(0);
        },u);
        await shot(prefix+'-'+name);
      }
      await page.evaluate(()=>{window.requestAnimationFrame=window.liveRAF;requestAnimationFrame(window.resume);});
    }
    if(label.startsWith('stairs')){
      const before=label==='stairsBase';
      if(before)await place(-13,-10.17);
      await page.waitForTimeout(1200);
      await shot('kit');
      if(!before){
        await act();await idle();await page.waitForTimeout(500);
        assert.equal(await run('__farmTest.terrain.yard.morning.active'),'incline');
        if(label==='stairsOffset')await place(-14,-10.36);
        await shot('site');await act();await idle();
        assert(!await run('__farmTest.terrain.yard.morning.owned.has("incline")'));
      }
      await shot('built');
      await page.setViewportSize({width:390,height:844});
      await page.waitForTimeout(600);await shot('phone');
      if(label==='stairsEdges'){
        for(const [side,x] of [['left',-13.45],['right',-12.55]]){
          const z=await run('__farmTest.terrain.meadow.incline.foot');
          await place(x,z+.1);
          await run('(()=>{const l=__farmTest.terrain;l.tapWalk(new T.Vector3(pip.position.x,.9,l.meadow.incline.foot-.24))})()');
          await page.waitForTimeout(500);await shot(side);
          assert(await run('pip.position.y>.8'));
        }
        assert.deepEqual(errors,[]);return;
      }
      if(!before){
        // Keep the real gait and companion trail. Pause only between rendered steps.
        await page.evaluate(()=>{window.liveRAF=requestAnimationFrame;window.requestAnimationFrame=cb=>{if(cb.name==='frameLab')window.resume=cb;else return window.liveRAF(cb)};});
        await page.waitForTimeout(300);
        for(const [key,indices] of [['up',[1,4,6]],['down',[6,4,1]]]){
          const ascending=key==='up';
          await run('(()=>{const l=__farmTest.terrain,s=l.meadow.incline;l.tapWalk(new T.Vector3(s.x,s.base+'+(ascending?'1.5,s.top-.12':'0,s.foot+.1')+'));})()');
          for(const i of indices){
            await run('(()=>{const l=__farmTest.terrain,s=l.meadow.incline;for(let j=0;j<90&&(pip.position.z-s.foot+'+((i+.5)*.24)+')*'+(ascending?1:-1)+'>.01;j++)l.tick(.008);})()');
            await shot(key+i);
          }
          await run('(()=>{for(let j=0;j<50;j++)__farmTest.terrain.tick(.02)})()');
          assert(await run(ascending?'pip.position.y>2':'pip.position.y<.64'));
        }
        await page.evaluate(()=>{window.requestAnimationFrame=window.liveRAF;requestAnimationFrame(window.resume);});
      }
      await run("previewWeather('heavy',true)");
      await page.waitForTimeout(900);await shot('rain');
      if(!before){
        const walk=async(key,condition)=>{
          await page.keyboard.down(key);
          try{await page.waitForFunction(condition,null,{timeout:15000});}finally{await page.keyboard.up(key);}
        };
        await walk('w',()=>__farmTest.isle().run('pip.position.y>2'));
        await shot('top');
        await walk('s',()=>__farmTest.isle().run('pip.position.y<.64'));
        await page.reload();await page.locator('#boot').waitFor({state:'hidden',timeout:90000});
        assert.equal(await run('__farmTest.terrain.meadow.incline.x'),label==='stairsOffset'?-14:-13);
        await shot('reload');
      }
      assert.deepEqual(errors,[]);return;
    }
    if(!baseline){
      await page.waitForTimeout(1000);await shot('pickup');
      for(const key of ['ladder','pole']){
        await act();await idle();if(key==='ladder')await shot('pole-pickup');
        assert.equal(await run('__farmTest.terrain.yard.morning.active'),key);
      }
    }
    if(!baseline&&!process.env.TRAVEL_FRAMES){
      // Play a continuous out-and-back before sampling the individual poses.
      await act();await idle();
      assert(await run('!__farmTest.terrain.yard.morning.plan.startBank(pip.position.x,pip.position.z)'));
      await run('pip.rotation.y=0');await page.waitForTimeout(300);
      await act();await idle();
      assert(await run('__farmTest.terrain.yard.morning.plan.startBank(pip.position.x,pip.position.z)'));
    }
    if(label==='reduced'||label.endsWith('extra')){
      await page.setViewportSize({width:390,height:844});
      await place(-20.9,6,-Math.PI/2);await shot('side-phone');
      await act();await idle();
      await swap('Stege');
      await run("previewWeather('heavy',true)");
      await place(-13,-11.8);await shot('cliff-phone');
      await act();await idle();
      assert(await run('pip.position.y>2'));
      await run('pip.rotation.y=0');await page.waitForTimeout(1000);await shot('down-phone');
      await act();await idle();
      assert(await run('pip.position.y<1'));
      assert.deepEqual(errors,[]);return;
    }
    await place(-13,-4.2);await shot('river');await motion('river');
    async function swap(key){
      if(baseline)return;
      await page.keyboard.press('q');
      await page.getByRole('button',{name:key,exact:true}).tap({timeout:30000});
    }
    await swap('Stege');
    await place(-13,-11.8);await shot('cliff');await motion('cliff');
    if(!baseline){
      await run('pip.rotation.y=0');await page.waitForTimeout(450);await shot('down');await motion('down');
      await swap('Stav');
    }
    await page.setViewportSize({width:390,height:844});await place(-13,-4.2);await shot('phone');await motion('phone');
    await page.setViewportSize({width:1024,height:768});await place(-20.9,6,-Math.PI/2);await shot('side');await motion('side');
    await run("previewWeather('heavy',true)");
    await place(-13,-4.2);await shot('rain');await motion('rain');
    assert.deepEqual(errors,[]);
  }finally{for(const context of browser.contexts())await context.close();await browser.close();}
})().then(()=>{console.log('Travel passed',label);process.exit(0);},err=>{console.error(err);process.exit(1);});
