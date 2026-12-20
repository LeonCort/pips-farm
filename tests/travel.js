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
    const page=await browser.newPage({hasTouch:true,reducedMotion:label==='reduced'?'reduce':'no-preference',viewport:{width:1024,height:768}});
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
    if(label==='menu'){
      await page.goto('http://localhost/test-isle.html?'+query.replace('&practice=1','')+'&creator=previous&travel=1');
      await page.locator('#boot').waitFor({state:'hidden',timeout:90000});

      assert.equal(await page.evaluate(()=>__farmTest.terrain.yard.morning.plan.travel),false);
      const tap=sel=>page.locator(sel).tap({timeout:30000});
      await tap('#menuBtn');await tap('.m2cog');
      for(let i=0;i<5;i++)await tap('.m2pg .m2ver:visible');
      await tap('.travelLab');
      await page.waitForURL(/practice=1.*travel=1/);
      await page.locator('#boot').waitFor({state:'hidden',timeout:90000});
      assert(await page.evaluate(()=>__farmTest.terrain.yard.morning.plan.travel));
      assert.deepEqual(errors,[]);return;
    }
    await page.goto('http://localhost/test-isle.html?'+query+(baseline?'':'&travel=1'));
    await page.locator('#boot').waitFor({state:'hidden',timeout:90000});
    const run=code=>page.evaluate(code=>__farmTest.isle().run(code),code);
    const place=async(x,z,yaw=Math.PI)=>{
      await run(`(()=>{const l=__farmTest.terrain;pip.position.set(${x},l.meadow.field.at(${x},${z}),${z});pip.rotation.y=${yaw};l.goal.copy(pip.position);dog.g.position.copy(pip.position);dog.g.position.x+=.84*Math.cos(pip.rotation.y);dog.g.position.z-=.84*Math.sin(pip.rotation.y);})()`);
      await page.waitForTimeout(1700);
    };
    const shot=async name=>{await page.screenshot({path:path.join(out,label+'-'+name+'.png')});console.log(name,await run('[renderer.info.render.calls,renderer.info.render.triangles]'),errors)};
    const act=async()=>{await page.locator('.yardAction').tap({timeout:30000});};
    const idle=()=>page.waitForFunction(()=>!__farmTest.terrain.yard.morning.busy,null,{timeout:90000});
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
