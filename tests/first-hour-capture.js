// First Morning local captures for Leon's Double Pass. No server or deployment.
const {chromium}=require('playwright'),path=require('path'),fs=require('fs');
const root=path.resolve(__dirname,'..'),out=path.join(root,'build/double-pass');
const [label,...views]=process.argv.slice(2);
const all=['outside','welcome','welcome-portrait','host','portrait','resume'];
const allowed=all.concat(['bench-portrait','chat','morning','morning-portrait','fishing','grass','sleep','daily','daily-portrait','shop','shop-portrait','pip','west','east','pip-portrait','west-portrait','east-portrait','rain']);
if(!label||!/^[a-z0-9_-]+$/i.test(label)||views.some(v=>!allowed.includes(v)))
  throw Error('Usage: node tests/first-hour-capture.js LABEL ['+allowed.join(' ')+']');
const film=process.env.PIPS_FILM;
const query='terrain=northwest&brook=1&mill=1&quality=ultra&nolog=1&start=home&practice=1&projection=stable&opening=landing&season=summer&days=1';
(async()=>{
  fs.mkdirSync(out,{recursive:true});
  const browser=await chromium.launch({channel:process.env.PIPS_BROWSER||undefined,args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  try{
    for(const id of views.length?views:all){
      const fixture=['fishing','sleep','morning','morning-portrait','bench-portrait','chat'].includes(id),daily=id.startsWith('daily'),shop=id.startsWith('shop'),outdoor=fixture||daily||id==="grass"||['outside','welcome','welcome-portrait','resume','rain'].includes(id),portrait=id.endsWith('portrait'),room=id==='portrait'?'host':id.split('-')[0];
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
      // A new child names Pip first. Resume tests the journal after that step.
      if(id==='resume')await page.addInitScript(()=>localStorage.setItem('morning-look-v2-1',JSON.stringify({name:'Liv'})));
      if(daily)await page.addInitScript(raw=>localStorage.setItem('pips-first-morning-v2',raw),
        fs.readFileSync(path.join(root,'build/morning.json'),'utf8'));
      if(fixture){
        const save=JSON.parse(fs.readFileSync(path.join(root,'build/morning.json'+(id==='sleep'?'.bed':id==='fishing'?'':'.dawn'))));
        if(id==='bench-portrait'){
          save.story.key='fish';save.story.step=save.index=2;save.bag.wood=2;
        }
        if(id==='fishing'){
          save.position=[1,-3.95];save.active='rod';save.story.pin=1;
          save.story.offers[1]={slot:1,kind:'fish',count:1,actor:'east',pay:8,done:false,progress:0};
        }
        await page.addInitScript(raw=>localStorage.setItem('pips-first-morning-v2',raw),JSON.stringify(save));
      }
      const route=fixture||daily||id==='resume'?query.replace('practice=1&',''):query+(shop?'':outdoor?id==='rain'?'&rain=1':'':'&interior='+room);
      await page.goto('http://localhost/test-isle.html?'+route+(film==='rain'?'&rain=1':''));
      await page.locator('#boot').waitFor({state:'hidden',timeout:90000});
      if(daily)await page.evaluate(()=>{
        const {wallet,plan,market,tale}=__farmTest.terrain.yard.morning;
        if(!wallet.goldRod||!plan.office||plan.homes.length!==3||!market.furniture.has('plant')||tale.state.offers.length!==2)
          throw Error('Incomplete restoration');
      });
      if(shop)await page.evaluate(()=>{
        const {wallet,market}=__farmTest.terrain.yard.morning;
        market.restoreState({...market.exportState(),furniture:[{key:'bed',x:-1.38,z:-1.125,turn:0}]});
        Object.assign(wallet,{cleared:true,lesson:4,coins:72});
        market.enter({owner:'host',pos:[0,6.21]});
      });
      if(!outdoor)await page.locator('.tentRoom').waitFor({state:'visible'});
      await page.waitForTimeout(1500);
      if(id==='bench-portrait'||id==='chat'){
        const bench=id==='bench-portrait';
        await page.evaluate(bench=>{
          const {market,plan}=__farmTest.terrain.yard.morning;
          market.enter(bench?{owner:'host',pos:plan.host}:plan.homes.find(h=>h.owner==='west'));
        },bench);
        await page.waitForFunction(()=>!__farmTest.terrain.yard.visit.entry);
        await page.getByLabel(bench?'Tillverka verktyg':'Prata med Rut',{exact:true}).click();
        if(!bench){
          const card=page.locator('.story:not(.writing)');
          await card.waitFor({timeout:90000});
          await page.screenshot({path:path.join(out,label+'-chat-hello.png')});
          await card.click();
          await page.locator('.story.ask:not(.writing)').waitFor({timeout:90000});
          await page.waitForTimeout(400);
        }
      }
      if(id.startsWith('morning')){
        await page.evaluate(()=>{
          const {market,plan}=__farmTest.terrain.yard.morning;
          if(!plan.office)throw Error('Missing workshop on day two');
          market.enter({owner:'host',pos:plan.host});
        });
        await page.waitForFunction(()=>!__farmTest.terrain.yard.visit.entry);
        await page.waitForTimeout(900);
        await page.screenshot({path:path.join(out,label+'-'+id+'-room.png')});
        await page.getByLabel('Prata med borgmästaren',{exact:true}).click();

        await page.waitForFunction(()=>document.querySelector('.story:not(.writing)'),null,{timeout:90000});
      }
      if(id==='sleep'){
        const day=await page.evaluate(()=>{
          const {plan,market,wallet}=__farmTest.terrain.yard.morning;
          market.enter({owner:'pip',pos:plan.homes[0].pos});
          return wallet.day;
        });
        await page.waitForFunction(()=>!__farmTest.terrain.yard.visit.entry);
        await page.evaluate(()=>__farmTest.terrain.yard.morning.market.sleep());
        await page.waitForFunction(()=>__farmTest.terrain.yard.sleepView?.phase==='night',null,{timeout:120000});
        await page.waitForTimeout(1200);
        await page.screenshot({path:path.join(out,label+'-night.png')});
        await page.waitForFunction(()=>__farmTest.terrain.yard.sleepView?.dawned,null,{timeout:120000});
        await page.screenshot({path:path.join(out,label+'-sunrise.png')});
        await page.waitForFunction(d=>{
          const y=__farmTest.terrain.yard;
          return y.morning.wallet.day===d+1&&y.visit?.phase==='inside'&&!y.sleepView;
        },day,{timeout:120000});
        await page.waitForTimeout(1000);
        if(!await page.evaluate(()=>__farmTest.terrain.yard.visit?.owner==='pip'))throw Error('Automatic exit after waking');
      }
      if(id==='fishing'){
        await page.waitForFunction(()=>{
          const {plan}=__farmTest.terrain.yard.morning;
          return Math.hypot(plan.east[0]-plan.help.east[0],plan.east[1]-plan.help.east[1])<1.4;
        },null,{timeout:120000});
        await page.waitForTimeout(1000);
      }
      if(id==='grass'){
        await page.evaluate(()=>{
          const lab=__farmTest.terrain;
          __farmTest.isle().tp(0,17);
          lab.goal.set(0,0,17);lab.focus.copy(lab.goal);
        });
        await page.waitForTimeout(1200);
      }
      if(id.startsWith('welcome')||id==='resume'){
        await page.locator('.speech.greet').click();
        await page.waitForFunction(()=>window.__farmTest.terrain.yard.morning.talking,null,{timeout:90000});
        if(film&&id.startsWith('welcome'))for(const beat of [1,2]){
          await page.waitForTimeout(620);
          await page.screenshot({path:path.join(out,label+'-'+id+'-beat'+beat+'.png')});
        }
        await page.waitForFunction(()=>document.querySelector('.dialogue.story:not(.writing)'),null,{timeout:90000});
        if(id.startsWith('welcome')){
          await page.screenshot({path:path.join(out,label+'-'+id+'-hello.png')});
          if(film&&id==='welcome'){
            // Use the live palette and weather at each clock preset.
            for(const phase of ['dusk','night','dawn','day']){
              await page.evaluate(()=>__farmTest.terrain.atmosphere.next());
              await page.waitForTimeout(900);
              await page.screenshot({path:path.join(out,label+'-'+phase+'.png')});
            }
          }
          await page.evaluate(()=>{
            const y=__farmTest.terrain.yard;
            for(let i=0;i<6&&!document.querySelector('.story.ask');i++){y.hold(true);y.hold(false);}
          });
          await page.waitForFunction(()=>document.querySelector('.story.ask:not(.writing)'),null,{timeout:90000});
        }
      }
      if(id.startsWith('welcome'))await page.waitForTimeout(450);
      if(id==='resume'){
        await page.evaluate(()=>{
          const y=window.__farmTest.terrain.yard;
          for(let i=0;i<9&&y.morning.talking;i++){y.hold(true);y.hold(false);}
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
        await page.waitForFunction(()=>JSON.parse(localStorage.getItem('pips-first-morning-v2')).homes.length===1);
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
