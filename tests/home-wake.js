// Pip falls asleep where the builders put each staircase overnight. He must
// wake on clear floor and his first step must stay in the main room.
// Run with PIPS_BROWSER=chrome node tests/home-wake.js [capture-prefix] [tablet].
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs');
const capture=process.argv[2],width=process.argv[3]==='tablet'?1024:390;
(async()=>{
 const b=await chromium.launch({channel:process.env.PIPS_BROWSER,args:['--enable-unsafe-swiftshader']});
 try{
  for(const [level,name,x] of [[5,'loft',-2.75],[6,'cellar',2.75]]){
   const c=await b.newContext({viewport:{width,height:width===390?844:768},hasTouch:true}),p=await c.newPage(),errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   await p.route('**/*',r=>{const u=new URL(r.request().url()),file=u.pathname.slice(1);return u.origin==='http://localhost'&&!file.includes('..')?r.fulfill({path:file==='test-isle.html'?'build/test-isle.html':file}):r.abort()});
   const seed=JSON.parse(fs.readFileSync('build/morning.json'));seed.position=[4.25,18.55];
   seed.market.house={level,balance:0,wall:0,floor:0,order:{day:seed.wallet.day+1,to:level+1},decor:['mat#1']};
   seed.market.furniture=[{key:'bed',x:-1.1,z:-1.1,turn:0},{key:'mat#1',x:2.75,z:3.3,turn:0}];
   await p.addInitScript(seed=>{window.__farmTest=1;localStorage.setItem('morning-look-v2-1','{"name":"Sol"}');localStorage.setItem('pips-first-morning-v2',JSON.stringify(seed))},seed);
   await p.goto('http://localhost/test-isle.html?terrain=northwest&brook=1&mill=1&quality=ultra&nolog=1&start=home&projection=stable&opening=landing&season=summer&days=1');
   await p.locator('#boot').waitFor({state:'hidden',timeout:90000});
   await p.evaluate(()=>{const m=__farmTest.terrain.yard.morning;m.market.enter(m.plan.homes.find(h=>h.owner==='pip'))});
   await p.waitForTimeout(1700);
   // The story may still own this evening. Stand on the empty future bay.
   await p.evaluate(x=>__farmTest.isle().run('pip.position.set('+x+',.04,3.7)'),x);
   await p.locator('.tentRoom button[aria-label="Sov till nästa morgon"]').tap({timeout:8000});
   await p.waitForFunction(n=>{const m=__farmTest.terrain.yard.morning.market;return m.exportState().house.level===n&&m.visit?.phase==='inside'},level+1,{timeout:120000});
   await p.waitForTimeout(300);
   const at=await p.evaluate(()=>__farmTest.isle().run('pip.position.toArray()'));
   if(capture)await p.screenshot({path:'build/double-pass/'+capture+'-'+width+'-'+name+'Wake.png'});
   // Only the cellar opens the floor. Its rug slides clear and stays laid.
   const rug=await p.evaluate(()=>__farmTest.terrain.yard.morning.market.exportState().furniture.find(o=>o.key==='mat#1'));
   assert.deepEqual([rug?.x,+rug?.z.toFixed(2)],[2.75,name==='cellar'?2.2:3.3],name+' rug');
   assert(Math.abs(at[0]-x)>=1.22||at[2]<=3.071,name+' wakes in the steps: '+at);
   for(const key of ['w','a','d']){
    await p.keyboard.down(key);await p.waitForTimeout(180);await p.keyboard.up(key);
    assert.equal(await p.evaluate(()=>__farmTest.terrain.yard.morning.market.visit&&document.querySelector('.tentRoom button[aria-label="Gå ut"]')!=null),true,name+' first step left the main room');
   }
   assert.deepEqual(errors,[]);await c.close();console.log(width,name,'woke at',at.map(n=>+n.toFixed(2)).join(', '));
  }
  console.log('Waking after both staircases are built passed');
 }finally{await Promise.race([b.close(),new Promise(r=>setTimeout(r,5000))])}
})().then(()=>process.exit(0),e=>{console.error(e);process.exit(1)})
