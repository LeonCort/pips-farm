// Phase 8C. Start with the completed First Morning journal from island-coverage.
const {chromium}=require('playwright'),path=require('path'),fs=require('fs'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),label=process.argv[2]||'after';
const out=path.join(root,'build/double-pass/adventure-'+label);
(async()=>{
 fs.mkdirSync(out,{recursive:true});
 const browser=await chromium.launch({channel:process.env.PIPS_BROWSER||undefined,args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 try{
  for(const scenario of [
    {suffix:'',id:'stoneLast',kind:'stone',bag:{stone:1},actors:['east'],giver:'east',expect:/Den kan hålla ena hörnet/},
    {suffix:'',id:'appleReady',kind:'apple',bag:{apple:2},actors:['east'],giver:'west',expect:/Ge äpplena till Rut/},
    {suffix:'',id:'shellReady',kind:'shell',bag:{shell:2},actors:['east'],giver:'west',expect:/Ge snäckorna till Rut/},
    {suffix:'.dinner',key:'fire',bag:{wood:1,stone:0},actors:['west','east','host']},
    {suffix:'.dawn',key:'fish',bag:{wood:1},actors:['east']},
    {suffix:'.dawn',key:'grow',bag:{},actors:['west']},
    {suffix:'',kind:'grow',id:'watered',bag:{},actors:['west']},
    {suffix:'',kind:'bug',bag:{},actors:['east','west']},
    {suffix:'',kind:'shell',bag:{shell:1},actors:['west','east']}
  ].filter(s=>!process.env.PIPS_CASES||process.env.PIPS_CASES.split(',').includes(s.id||s.key||s.kind)))for(const width of [1024,390]){
   const page=await browser.newPage({viewport:{width,height:width===390?844:768},reducedMotion:'reduce'}),errors=[];
   page.on('pageerror',e=>{console.error(e.message);errors.push(e.message);});
   page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
   page.on('requestfailed',r=>errors.push(r.url()));
   // Serve the test bundle at the game root so relative assets resolve normally.
   await page.route('**/*',route=>{
     const url=new URL(route.request().url()),file=decodeURIComponent(url.pathname.slice(1));
     if(url.origin!=='http://localhost'||file.includes('..')||
       !/^(test-isle\.html|version\.json|bondgard\.html|three\.min\.js|(assets|audio)\/.*)$/.test(file))return route.abort();
     return route.fulfill({path:path.join(root,file==='test-isle.html'?(process.env.PIPS_TEST_BUILD||'build'):'',file)});
   });
   const save=JSON.parse(fs.readFileSync(path.join(root,'build/morning.json'+scenario.suffix)));
   Object.assign(save.bag,scenario.bag);
   if(scenario.key){
     save.story.key=scenario.key;
     if(scenario.key==='grow'){
       save.owned.push('rod','shovel','seed','can');
       save.errands.pits=[{pos:[1,6],planted:false,wet:false}];
     }
     if(scenario.key==='fire')save.story.hearth={wood:2,stone:2};
   }else if(scenario.id==='watered'){
     save.story.offers[0].done=true;
     save.story.offers[1]={slot:1,kind:'grow',actor:'east',count:1,pay:8,done:false,progress:1};
     save.story.pin=1;save.active=null;
     save.errands.pits=save.errands.pits.filter(p=>p.wet);
   }else if(scenario.kind==='bug'){
     save.story.offers[0].done=true;
     save.story.offers[1]={slot:1,kind:'bug',actor:'east',count:2,pay:8,done:false,progress:1};
     save.story.pin=1;
   }else{
     save.story.offers[0]={slot:0,kind:scenario.kind,actor:scenario.giver||'west',count:2,pay:4,done:false,progress:0};
     save.story.offers[1].done=true;save.story.pin=0;
   }
   await page.addInitScript(raw=>{
     window.__farmTest=1;localStorage.setItem('morning-look-v2-1',JSON.stringify({name:'Liv'}));
     const key='pips-first-morning-v2';
     if(!localStorage.getItem(key))localStorage.setItem(key,raw);
   },JSON.stringify(save));
   await page.goto('http://localhost/test-isle.html?terrain=northwest&brook=1&mill=1&quality=ultra&nolog=1&start=home&projection=stable&opening=landing&season=summer&days=1');
   const boot=()=>page.locator('#boot').waitFor({state:'hidden',timeout:90000});
   await boot();assert.equal(await page.evaluate(()=>__farmTest.terrain.yard.morning.stage.kind),scenario.key||scenario.kind);
   const wait=()=>page.waitForFunction(()=>!__farmTest.terrain.yard.morning.busy);
   const visit=async who=>{
     await wait();await page.locator('.story:visible').first().waitFor({state:'hidden',timeout:3000});
     await page.evaluate(who=>{
       const pos=__farmTest.terrain.yard.morning.plan[who],p=window.__pip.position;
       p.x=pos[0]+1.1;p.z=pos[1]+.3;
     },who);
     await page.waitForTimeout(1400);
     await page.evaluate(who=>{
       const y=__farmTest.terrain.yard;
       y.hold(true,{kind:who,pos:y.morning.plan[who]});y.hold(false);
     },who);
     const story=page.locator('.story:visible').first();
     await story.waitFor({timeout:8000});
     await page.evaluate(()=>{const y=__farmTest.terrain.yard;y.hold(true);y.hold(false)});
     await page.waitForTimeout(1400);
     const text=await story.getAttribute('aria-label',{timeout:3000});

     if(label!=='before'){
       const expected={fire:/2 grenar/,fish:/1 gren från/,grow:/Så ett frö/,shell:/1 snäcka till/,bug:/1 fjäril till/};
       if(scenario.id==='watered'){
         assert.match(text,/Visa Tage/);assert.doesNotMatch(text,/spaden|ryggsäcken/);
       }else assert.match(text,scenario.expect||expected[scenario.key||scenario.kind]);
       assert.doesNotMatch(text,/undefined|[{}]/);
     }
     console.log(width,scenario.key||scenario.kind,who,text);
     await page.screenshot({path:path.join(out,width+'-'+(scenario.id||scenario.key||scenario.kind)+'-'+who+'.png')});
     await page.evaluate(()=>{const y=__farmTest.terrain.yard;for(let i=0;i<4&&y.morning.talking;i++){y.hold(true);y.hold(false)}});
   };
   for(const who of scenario.actors)await visit(who);
   assert.deepEqual(errors,[]);
   await page.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
