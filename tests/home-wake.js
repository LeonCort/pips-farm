// Pip sleeps while the builders put in each staircase. Pip must wake on clear
// floor, and the first step must stay in the main room. The bed stands far away,
// or so close that Pip gets into it from the very floor where the steps come up.
// Run with PIPS_BROWSER=chrome node tests/home-wake.js [capture-prefix] [tablet].
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs');
const capture=process.argv[2],width=process.argv[3]==='tablet'?1024:390;
(async()=>{
 const b=await chromium.launch({channel:process.env.PIPS_BROWSER,args:['--enable-unsafe-swiftshader']});
 try{
  const run=async([level,name,x,near])=>{
   const c=await b.newContext({viewport:{width,height:width===390?844:768},hasTouch:true}),p=await c.newPage(),errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   await p.route('**/*',r=>{const u=new URL(r.request().url()),file=u.pathname.slice(1);return u.origin==='http://localhost'&&!file.includes('..')?r.fulfill({path:file==='test-isle.html'?'build/test-isle.html':file}):r.abort()});
   const seed=JSON.parse(fs.readFileSync('build/morning.json'));seed.position=[4.25,18.55];
   seed.market.house={level,balance:0,wall:0,floor:0,order:{day:seed.wallet.day+1,to:level+1},decor:['mat#1','quilt#2']};
   if(near==='wing')seed.market.house.rooms={rear:{wall:0,floor:0,dim:false}};
   seed.market.furniture=[near?{key:'bed',x:Math.sign(x)*1.1,z:3.3,turn:0}:{key:'bed',x:-1.1,z:-1.1,turn:0},{key:'mat#1',x:2.75,z:3.3,turn:0}];
   if(near==='wing')seed.market.furniture.push({key:'quilt#2',x:-1.1,z:-1.1,turn:0,room:'rear'});
   await p.addInitScript(seed=>{window.__farmTest=1;localStorage.setItem('morning-look-v2-1','{"name":"Sol"}');localStorage.setItem('pips-first-morning-v2',JSON.stringify(seed))},seed);
   await p.goto('http://localhost/test-isle.html?terrain=northwest&brook=1&mill=1&quality=ultra&nolog=1&start=home&projection=stable&opening=landing&season=summer&days=1');
   await p.locator('#boot').waitFor({state:'hidden',timeout:90000});
   await p.evaluate(()=>{const m=__farmTest.terrain.yard.morning;m.market.enter(m.plan.homes.find(h=>h.owner==='pip'))});
   await p.waitForTimeout(1700);
   if(near==='wing'){
    await p.locator('.hmPassage[aria-label="Bakre rummet"]').tap();
    await p.locator('.tentRoom[aria-label="Bakre rummet"]').waitFor();
   }else
   // The story may still own this evening. Stand on the empty future bay.
   await p.evaluate(x=>__farmTest.isle().run('pip.position.set('+x+',.04,3.7)'),x);
   await p.locator('.tentRoom button[aria-label="Sov till nästa morgon"]').tap({timeout:8000});
   await p.waitForFunction(()=>__farmTest.terrain.yard.morning.market.visit?.phase==='settle',null,{timeout:20000});
   const from=await p.evaluate(()=>__farmTest.terrain.yard.morning.market.visit.from.toArray());
   if(near!=='wing')assert.equal(Math.abs(from[0])>1.53&&from[2]>3.071,near,name+' goes to bed from '+from);
   await p.waitForFunction(n=>{const m=__farmTest.terrain.yard.morning.market;return m.exportState().house.level===n&&m.visit?.phase==='inside'},level+1,{timeout:120000});
   await p.waitForTimeout(300);
   const at=await p.evaluate(()=>__farmTest.isle().run('pip.position.toArray()'));
   if(near==='wing'){
    // A night in a side room ends in that room, and it still says so.
    assert.equal(await p.locator('.tentRoom').getAttribute('aria-label'),'Bakre rummet');
    assert.deepEqual(errors,[]);await c.close();console.log(width,name,'woke in the side room');return;
   }
   if(capture)await p.screenshot({path:'build/double-pass/'+capture+'-'+width+'-'+name+(near?'Near':'')+'Wake.png'});
   // Only the cellar opens the floor. Its rug slides clear and stays laid.
   const rug=await p.evaluate(()=>__farmTest.terrain.yard.morning.market.exportState().furniture.find(o=>o.key==='mat#1'));
   assert.deepEqual([rug?.x,+rug?.z.toFixed(2)],[2.75,name==='cellar'?2.2:3.3],name+' rug');
   assert(Math.abs(at[0]-x)>=1.22||at[2]<=3.071,name+' wakes in the steps: '+at);
   const inside=await p.evaluate(([x,z])=>[...__farmTest.terrain.yard.morning.market.furniture.values()].filter(o=>!o.rug&&Math.abs(x-o.x)<o.a+.2&&Math.abs(z-o.z)<o.b+.2).map(o=>o.key),[at[0],at[2]]);
   assert.deepEqual(inside,[],name+' wakes inside furniture at '+at);
   for(const key of ['w','a','d']){
    await p.keyboard.down(key);await p.waitForTimeout(180);await p.keyboard.up(key);
    assert.equal(await p.evaluate(()=>__farmTest.terrain.yard.morning.market.visit&&document.querySelector('.tentRoom button[aria-label="Gå ut"]')!=null),true,name+' first step left the main room');
   }
   assert.deepEqual(errors,[]);await c.close();console.log(width,name,near?'near':'far','woke at',at.map(n=>+n.toFixed(2)).join(', '));
  };
  for(const jobs of [[[5,'loft',-2.75,false],[6,'cellar',2.75,false],[5,'loft',-2.75,'wing']],[[5,'loft',-2.75,true],[6,'cellar',2.75,true]]])await Promise.all(jobs.map(run));
  console.log('Waking after both staircases are built passed');
 }finally{await Promise.race([b.close(),new Promise(r=>setTimeout(r,5000))])}
})().then(()=>process.exit(0),e=>{console.error(e);process.exit(1)})
