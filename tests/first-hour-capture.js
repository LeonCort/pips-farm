// First Morning local captures for Leon's Double Pass. No server or deployment.
const {chromium}=require('playwright'),path=require('path'),fs=require('fs');
const root=path.resolve(__dirname,'..'),out=path.join(root,'build/double-pass');
const [label,...views]=process.argv.slice(2);
const all=['outside','welcome','welcome-portrait','host','portrait','resume'];
const allowed=all.concat(['daily','daily-portrait','shop','shop-portrait','pip','west','east','pip-portrait','west-portrait','east-portrait','rain']);
if(!label||!/^[a-z0-9_-]+$/i.test(label)||views.some(v=>!allowed.includes(v)))
  throw Error('Usage: node tests/first-hour-capture.js LABEL ['+allowed.join(' ')+']');
const query='terrain=northwest&brook=1&mill=1&quality=ultra&nolog=1&start=home&practice=1&projection=stable&opening=landing&season=summer&days=1';
(async()=>{
  fs.mkdirSync(out,{recursive:true});
  const browser=await chromium.launch({channel:process.env.PIPS_BROWSER||undefined,args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  try{
    for(const id of views.length?views:all){
      const daily=id.startsWith('daily'),shop=id.startsWith('shop'),outdoor=daily||['outside','welcome','welcome-portrait','resume','rain'].includes(id),portrait=id.endsWith('portrait'),room=id==='portrait'?'host':id.split('-')[0];
      const page=await browser.newPage({viewport:portrait?{width:480,height:850}:{width:1024,height:768}});
      const errors=[];
      page.on('pageerror',e=>{console.error(e.message);errors.push(e.message);});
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
      if(daily)await page.addInitScript(raw=>localStorage.setItem('pips-first-morning-v1',raw),
        fs.readFileSync(path.join(root,'build/morning.json'),'utf8'));
      const route=daily||id==='resume'?query.replace('practice=1&',''):query+(shop?'':outdoor?id==='rain'?'&rain=1':'':'&interior='+room);
      await page.goto('http://localhost/test-isle.html?'+route);
      await page.locator('#boot').waitFor({state:'hidden',timeout:90000});
      if(daily)await page.evaluate(()=>{
        const {wallet,plan,market,tale}=__farmTest.terrain.yard.morning;
        if(!wallet.goldRod||!plan.office||plan.homes.length!==3||!market.furniture.has('plant')||tale.state.offers.length!==2)
          throw Error('Incomplete restoration');
      });
      if(shop)await page.evaluate(()=>{
        const {wallet,market}=__farmTest.terrain.yard.morning;
        Object.assign(wallet,{cleared:true,lesson:4,coins:72});
        market.enter({owner:'host',pos:[0,6.21]});
      });
      if(!outdoor)await page.locator('.tentRoom').waitFor({state:'visible'});
      await page.waitForTimeout(1500);
      if(id.startsWith('welcome')||id==='resume'){
        await page.locator('.speech.greet').click();
        await page.waitForFunction(()=>window.__farmTest.terrain.yard.morning.talking,null,{timeout:90000});
        await page.waitForTimeout(1100);
      }
      if(id==='resume'){
        await page.evaluate(()=>{
          const y=window.__farmTest.terrain.yard;
          for(let i=0;i<3&&y.morning.talking;i++){y.hold(true);y.hold(false);}
        });
        await page.waitForFunction(()=>window.__farmTest.terrain.yard.morning.job==='pitch');
        await page.waitForTimeout(1100);
        await page.reload();
        await page.locator('#boot').waitFor({state:'hidden',timeout:90000});
        await page.waitForFunction(()=>window.__farmTest.terrain?.yard.morning.job==='pitch');
        await page.evaluate(()=>{
          const lab=window.__farmTest.terrain;
          const [x,z]=lab.yard.morning.plan.sites[0];
          window.__farmTest.isle().tp(x,z+2.36);
          lab.goal.set(x,0,z+2.36);lab.focus.copy(lab.goal);
          lab.yard.shortcut('t');
        });
        await page.locator('.pitchChoice.accept').click();
        await page.locator('.thought.yes').click({timeout:90000});
        await page.waitForFunction(()=>window.__farmTest.terrain.yard.morning.plan.homes.length===1);
        await page.waitForFunction(()=>JSON.parse(localStorage.getItem('pips-first-morning-v1')).homes.length===1);
        await page.reload();
        await page.locator('#boot').waitFor({state:'hidden',timeout:90000});
        await page.waitForFunction(()=>window.__farmTest.terrain?.yard.morning.plan.homes[0]?.owner==='pip');
        await page.waitForTimeout(1000);
      }
      if(shop){
        await page.getByLabel('Öboden',{exact:true}).click();
        await page.screenshot({path:path.join(out,label+'-'+id+'-menu.png')});
        await page.evaluate(()=>{
          const {market}=__farmTest.terrain.yard.morning;
          market.leave();
          for(const k of ['light','goldRod']){market.buy(k);market.dialog.ok();}
        });
        await page.waitForTimeout(800);
      }
      const file=path.join(out,label+'-'+id+'.png');
      await page.screenshot({path:file});
      if(portrait&&!outdoor){
        await page.keyboard.press('Escape');
        await page.locator('.tentRoom').waitFor({state:'hidden'});
      }
      if(errors.length)throw Error(id+' '+errors.join('\n'));
      console.log(file);
      await page.close();
    }
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
