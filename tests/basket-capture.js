// First Morning trading regression. Capture the actual backpack, handoff and
// payout at fixed moments even when software rendering misses a frame.
// After tools/build.py build, run node tests/basket-capture.js [label].
const {chromium}=require('playwright'),path=require('path'),fs=require('fs');
const root=path.resolve(__dirname,'..');
const label=process.argv[2]||'basket';
const sizes={tablet:{width:1024,height:768},phone:{width:375,height:812}};
const all=['tablet-shop','phone-shop'];
const views=process.argv.slice(3);
if(!label||!/^[a-z0-9_-]+$/i.test(label)||views.some(v=>!all.includes(v)))
  throw Error('Usage: node tests/basket-capture.js LABEL ['+all.join(' ')+']');
const out=path.join(root,'build/double-pass',label);
const query='terrain=northwest&brook=1&mill=1&quality=ultra&nolog=1&start=home&practice=1&projection=stable&opening=landing&season=summer&days=1';
(async()=>{
  fs.mkdirSync(out,{recursive:true});
  const browser=await chromium.launch({channel:process.env.PIPS_BROWSER||undefined,args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const report={label,views:{}};
  try{
    for(const id of views.length?views:all){
      const [device]=id.split('-');
      const page=await browser.newPage({hasTouch:true,isMobile:device==='phone',viewport:sizes[device]});
      const errors=[],performance={};
      page.on('pageerror',e=>console.error(e.message)||errors.push(e.message));
      page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
      page.on('requestfailed',r=>errors.push(r.url()));
      await page.route('**/*',route=>{
        const url=new URL(route.request().url()),file=decodeURIComponent(url.pathname.slice(1));
        if(url.origin!=='http://localhost'||file.includes('..')||
          !/^(test-isle\.html|version\.json|bondgard\.html|three\.min\.js|(assets|audio)\/.*)$/.test(file))return route.abort();
        return route.fulfill({path:path.join(root,file==='test-isle.html'?'build':'',file)});
      });
      await page.addInitScript(()=>window.__farmTest=1);
      await page.goto('http://localhost/test-isle.html?'+query+(process.env.PIPS_FILM==='rain'?'&rain=1':'')+'&interior=host&basket=demo');
      await page.locator('#boot').waitFor({state:'hidden',timeout:90000});
      await page.waitForTimeout(1200);
      const shot=async name=>{
        const file=path.join(out,id+'-'+name+'.png');
        performance[name]=await page.evaluate(()=>{
          const {calls,triangles}=window.__fx.ren.info.render;
          return {calls,triangles};
        });
        await page.screenshot({path:file,timeout:90000});console.log(file);
      };
      const wait=fn=>page.waitForFunction(fn,null,{timeout:90000});
      const tap=s=>page.locator(s).tap({timeout:10000});
      await wait(()=>__farmTest.terrain.yard.visit?.entry===false);
      await tap('.sill [aria-label="Öboden"]');await shot('shop');
      if(await page.locator('.tentStore').evaluate(el=>el.scrollWidth>el.clientWidth+1))throw Error('Clipped shop');
      await tap('.marketExtras button:last-child');await page.waitForTimeout(350);await shot('bag');
      await tap('.selling [aria-label^="Ogräs"]');await shot('selected');
      await tap('.saleRow button:first-child');
      const wallet=()=>page.evaluate(()=>__farmTest.terrain.yard.morning.wallet.coins);
      if(await wallet()!==12)throw Error('Cancelled sale changed balance');
      await tap('.marketExtras button:last-child');await tap('.selling [aria-label^="Ogräs"]');
      await page.evaluate(()=>{
        const y=__farmTest.terrain.yard,frame=y.roomFrame;
        window.stopAt=.93;
        y.roomFrame=dt=>frame(y.visit?.phase==='sale'?Math.max(0,Math.min(dt,stopAt-y.visit.time)):dt);
        const animate=Element.prototype.animate;
        Element.prototype.animate=function(...args){
          const a=animate.apply(this,args);
          if(this.classList.contains('morningToken')){a.pause();a.currentTime=455;}
          return a;
        };
      });
      await tap('.saleRow button:last-child');
      await wait(()=>__farmTest.terrain.yard.visit.time>.89);
      await shot('pass');
      // Stop after a rendered frame, not a wall-clock delay, for contact review.
      for(const ms of process.env.PIPS_CONTACT?[950,1000,1050,1100,1150,1200,1220,1250,1300,1320,1350,1400,1450,1500,1550,1600,1650,1700,1750]:[1550]){
        await page.evaluate(t=>window.stopAt=t,ms/1000);
        await wait(()=>__farmTest.terrain.yard.visit.time>=window.stopAt-.0001);
        await shot(ms===1550?'take':'contact-'+ms);
      }
      await page.evaluate(()=>window.stopAt=2.15);
      await wait(()=>!!document.querySelector('.handoffPurse'));
      const coins=page.locator('.morningToken:visible');
      if(await coins.count()!==3||await wallet()!==15)throw Error('Expected three visible coins and a single payment');
      await shot('pay');
      await page.evaluate(()=>document.getAnimations().filter(a=>a.playState==='paused').forEach(a=>a.play()));
      await wait(()=>document.querySelector('.handoffPurse b')?.textContent==='15');
      await page.evaluate(()=>window.stopAt=4);
      await wait(()=>__farmTest.terrain.yard.visit.phase==='inside');await shot('paid');
      await tap('.marketExtras button:first-child');await shot('bundle');
      if(device==='phone'){
        for(const width of [320,360,375]){
          await page.setViewportSize({width,height:sizes.phone.height});
          await shot('bundle-'+width);
          const valid=await page.locator('.dailyOffer').evaluate(card=>{
            const rect=s=>card.querySelector(s).getBoundingClientRect();
            const price=rect('.tentCount'),coin=rect('.tentCount svg'),n=rect('.tentCount b');
            const buy=rect('section button:last-child'),label=rect('section button:last-child small');
            return price.right<=rect('.tentThen').left&&rect('.tentThen').right<=rect('.bundlePair').left&&
              Math.abs(coin.y+coin.height/2-n.y-n.height/2)<2&&buy.right-label.right>=13&&card.scrollWidth<=card.clientWidth+1;
          });
          if(!valid)throw Error('Bundle layout at '+width);
        }
      }
      await tap('.checkout button:last-child');await page.keyboard.press('Escape');
      const result=await page.evaluate(()=>{
        const {wallet,bag,errands}=__farmTest.terrain.yard.morning;
        return [wallet.coins,bag.wood,bag.scrap,errands.find('scrap').length];
      });
      report.views[id]={result,errors,performance};console.log(result,errors);if(result.join()!=='12,7,0,3'||errors.length)throw Error('sale regression');
      await tap('.sill [aria-label="Öboden"]');
      if(!await page.locator('.marketExtras button:first-child').isDisabled())throw Error('Second bundle available');
      await page.keyboard.press('Escape');
      await page.evaluate(()=>{
        const y=__farmTest.terrain.yard,m=y.morning;
        m.market.leave();
        const site=m.errands.find('scrap')[0];
        y.hold(true,site);y.hold(false);
      });
      await wait(()=>__farmTest.terrain.yard.morning.bag.scrap===1);
      await wait(()=>document.querySelector('.morningToken'));
      await shot('pickup');
      await page.evaluate(()=>document.getAnimations().filter(a=>a.playState==='paused').forEach(a=>a.finish()));
      await wait(()=>!document.querySelector('.morningToken'));
      await page.evaluate(()=>{
        const y=__farmTest.terrain.yard,m=y.morning;
        const saved=m.errands.exportState();
        m.errands.restoreState(saved);
        if(m.errands.find('scrap').length!==2)throw Error('Cleanup restored twice');
        m.wallet.day++;m.errands.morning();
        if(m.errands.find('scrap').length!==3)throw Error('Cleanup missing at dawn');
        Object.assign(m.wallet,{day:1,lesson:1,coins:0,supper:false});
        for(let i=0;i<30;i++){m.tale.state.step=i;if(m.tale.stage()?.feast)return;}
        throw Error('Missing supper');
      });
      await wait(()=>__farmTest.terrain.yard.morning.talking&&document.querySelector('.story'));
      for(let i=0;i<10&&await wallet()===0;i++){
        await page.evaluate(()=>{const y=__farmTest.terrain.yard;y.hold(true);y.hold(false);});
        await page.waitForTimeout(150);
      }
      await wait(()=>document.querySelectorAll('.morningToken').length>=6);
      if(await wallet()!==12)throw Error('Supper payment missing');
      await shot('supper');
      await page.evaluate(()=>document.getAnimations().filter(a=>a.playState==='paused').forEach(a=>a.play()));
      await wait(()=>document.querySelector('.coinTotal')?.textContent==='12');
      if(errors.length)throw Error(errors.join('\n'));
      await page.close();

    }
  }finally{
    fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,1));
    console.log(JSON.stringify(report));
    await browser.close();
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
