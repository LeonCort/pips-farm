// First Morning room growth. Prepare the journal with
// PIPS_MORNING_FIXTURE=build/morning.json node tests/island-coverage.js low brook full mill opening landing days
// Run with PIPS_BROWSER=chrome node tests/home-floors.js [capture-prefix] [tablet].
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs');
const capture=process.argv[2];
(async()=>{
 const b=await chromium.launch({channel:process.env.PIPS_BROWSER,args:['--enable-unsafe-swiftshader']});
 try{

 const width=process.argv[3]==='tablet'?1024:390;
 const p=await b.newPage({viewport:{width,height:width===390?844:768},hasTouch:true}),errors=[];
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200))});
 await p.route('**/*',r=>{const u=new URL(r.request().url()),file=u.pathname.slice(1);return u.origin==='http://localhost'&&!file.includes('..')?r.fulfill({path:file==='test-isle.html'?'build/test-isle.html':file}):r.abort()});
 const seed=JSON.parse(fs.readFileSync('build/morning.json'));seed.position=[4.25,18.55];
 seed.market.house={level:7,balance:0,wall:0,floor:0,decor:['tide#1','bed#2']};
 const wings=['rear','left','right','loft','cellar'];
 const labels=['Bakre rummet','Vänstra rummet','Högra rummet','Övervåningen','Källaren'];
 const h=seed.market.house;
 h.rooms=Object.fromEntries(wings.map((k,i)=>[k,{floor:i%3,wall:(i+1)%3,dim:false}]));
 h.decor=wings.map((k,i)=>'velvet#'+(i+1));
 seed.market.furniture=[{key:'bed',x:-1.1,z:-1.1,turn:0},...wings.map((room,i)=>({key:h.decor[i],room,x:i<3?1.1:4.95,z:i<3?-2.75:0,turn:0}))];
 seed.wallet.coins=1000;
  await p.addInitScript(seed=>{window.__farmTest=1;localStorage.setItem('morning-look-v2-1','{"name":"Sol"}');if(!localStorage.getItem('pips-first-morning-v2'))localStorage.setItem('pips-first-morning-v2',JSON.stringify(seed))},seed);
 await p.goto('http://localhost/test-isle.html?terrain=northwest&brook=1&mill=1&quality=ultra&nolog=1&start=home&projection=stable&opening=landing&season=summer&days=1');
 await p.locator('#boot').waitFor({state:'hidden',timeout:90000});
 const tap=async s=>{await p.locator('.tentRoom button[aria-label="'+s+'"]').tap({timeout:8000});await p.waitForFunction(()=>!__farmTest.terrain.yard.morning.market.visit?.leaving);};
 const state=()=>p.evaluate(()=>__farmTest.terrain.yard.morning.market.exportState());
 const enter=async owner=>{await p.waitForFunction(()=>{const m=__farmTest.terrain.yard.morning;return !m.market.visit&&!m.busy;});await p.evaluate(owner=>{const m=__farmTest.terrain.yard.morning;m.market.enter(owner==='pip'?m.plan.homes.find(h=>h.owner==='pip'):{owner,pos:[4,18]})},owner);await p.waitForTimeout(1700)};
 const shop=async()=>{await enter('host');await tap('Öboden');await tap('Din stuga')};
 const saved=async expr=>p.waitForFunction(expr,null,{timeout:120000});
 const reload=async()=>{await p.reload();await p.locator('#boot').waitFor({state:'hidden',timeout:90000});};
 const shot=async n=>{
   await p.waitForTimeout(1200);
   if(capture)await p.screenshot({path:'build/double-pass/'+capture+'-'+width+'-'+n+'.png'});
   console.log(width,n);
 };

 await shop();await shot('storage');await tap('Tillbaka');assert(!(await state()).house.storage);
 for(let i=1;i<=6;i++){
   await tap('Din stuga');await tap('Köp förvaring');await tap('Okej');
   assert.equal((await state()).house.storage,i);
   if(i!==6)await tap('Öboden');
 }
 await tap('Gå ut');await enter('pip');await shot('landing');
 const memory=()=>p.evaluate(()=>__farmTest.isle().run('({...renderer.info.memory,draw:renderer.info.render.calls})'));
 const pip=()=>p.evaluate(()=>__farmTest.isle().run('pip.position.toArray()'));
 const place=()=>p.evaluate(()=>document.querySelector('.tentRoom').getAttribute('aria-label'));
 const press=async(k,ms)=>{await p.keyboard.down(k);await p.waitForTimeout(ms);await p.keyboard.up(k);};
 // Match terrain-rooms.js: the drawn steps, and Pip's body radius.
 const stairs={loft:-2.75,cellar:2.75};
 const clear=([x,,z],id)=>Math.abs(x-stairs[id])>=1.22||z<=3.071;
 let warm;
 for(let lap=0;lap<3;lap++){
   for(const [i,name] of labels.entries()){
     await tap(name);
     if(!lap){
       await shot(wings[i]);
       if(i>=3){
         await tap('Möblera');await tap('Litet bord, placera');await shot(wings[i]+'Grid');
         // Touch every corner. Nothing on screen may cover its tile.
         for(const [sx,sz] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
           const [x,y,z,target]=await p.evaluate(([sx,sz])=>{
             const market=__farmTest.terrain.yard.morning.market;
             const v=new THREE.Vector3(sx*4.95,0,sz*2.75).project(market.homeCamera);
             const x=(1+v.x)*innerWidth/2,y=(1-v.y)*innerHeight/2,hit=document.elementFromPoint(x,y);
             return [x,y,v.z,hit?.className+'#'+hit?.id];
           },[sx,sz]);
           assert(z<1&&z> -1&&x>0&&x<width&&y>0);
           assert(target.startsWith('tentRoom'),wings[i]+' corner '+sx+','+sz+' is covered by '+target);
           await p.touchscreen.tap(x,y);
           const at=await p.evaluate(()=>{const e=__farmTest.terrain.yard.morning.market.editing;return [e.x,e.z]});
           assert(Math.abs(at[0]-sx*4.95)<.01&&Math.abs(at[1]-sz*2.75)<.01,'corner reached '+at);
           assert(await p.locator('.tentRoom button[aria-label="Placera här"]').isVisible());
           if(sx===1&&sz===-1)await shot(wings[i]+'Corner');
         }
         await tap('Placera här');
         const table=(await state()).furniture.find(o=>o.key==='table');
         assert(Math.abs(table.x+4.95)<.01&&Math.abs(table.z-2.75)<.01);
         await tap('Möblera');await tap('Litet bord, flytta');await tap('Avbryt');
         await tap('Möblera');await tap('Förvaring');await tap('Litet bord, lägg undan');await tap('Stäng');
       }
     }
     await tap('Till stora rummet');
     if(i>=3){
       const at=await pip();
       assert(clear(at,wings[i]),wings[i]+' return stands in the steps: '+at);
       if(!lap){
         await shot(wings[i]+'Return');
         // Step away, then walk back in from the landing. Holding the key
         // through the change must not carry Pip straight out again.
         await press('w',250);assert.equal(await place(),'Stora rummet');
         assert((await pip())[2]<at[2]-.2);
         await p.keyboard.down('s');
         await p.waitForFunction(name=>document.querySelector('.tentRoom').getAttribute('aria-label')===name,labels[i]);
         for(let n=0;n<12;n++){await p.keyboard.down('s');await p.waitForTimeout(90);}
         assert.equal(await place(),labels[i]);await p.keyboard.up('s');
         // A fresh press works, and the landing is reachable on foot again.
         await press('s',900);assert.equal(await place(),'Stora rummet');
         assert(clear(await pip(),wings[i]));
         // From the landing, a tap by the front door walks past the steps.
         for(const z of [3.9,4.2]){
           await tap(name);await tap('Till stora rummet');await p.waitForTimeout(300);
           await p.touchscreen.tap(...await p.evaluate(z=>{
             const v=new THREE.Vector3(0,0,z).project(__farmTest.terrain.yard.morning.market.homeCamera);
             return [(1+v.x)*innerWidth/2,(1-v.y)*innerHeight/2];
           },z));
           await p.waitForTimeout(1800);
           assert.equal(await place(),'Stora rummet',wings[i]+' caught Pip on the way to the door');
           const [x,,front]=await pip();assert(Math.abs(x)<.2&&Math.abs(front-z)<.2,'stopped at '+x+','+front);
         }
         // A key released in another window, or outdoors, works again at once.
         for(const lost of ['blur','leave']){
           await tap(name);await p.waitForTimeout(200);await p.keyboard.down('w');await p.waitForTimeout(60);
           await tap('Till stora rummet');
           if(lost==='blur')await p.evaluate(()=>dispatchEvent(new Event('blur')));
           else{await tap('Gå ut');await enter('pip');}
           const from=(await pip())[2];
           await p.evaluate(()=>dispatchEvent(new KeyboardEvent('keydown',{key:'w',code:'KeyW',bubbles:true})));
           await p.waitForTimeout(250);await p.keyboard.up('w');
           assert((await pip())[2]<from-.2,'w ignored after '+lost);
         }
       }
     }
   }
   await p.waitForTimeout(500);
   const count=await memory();console.log('lap',lap,count);
   if(!lap)warm=count;
   else {assert(count.geometries<=warm.geometries+2);assert(count.textures<=warm.textures+1);}
 }
 const full=await state();
 assert.equal(full.house.storage,6);
 for(const room of ['loft','cellar'])assert.equal(full.furniture.find(o=>o.room===room).x,4.95);
 await tap('Gå ut');
 await saved(()=>JSON.parse(localStorage.getItem('pips-first-morning-v2')).market.house.storage===6);
 await p.evaluate(()=>{
   const key='pips-first-morning-v2',s=JSON.parse(localStorage.getItem(key)),m=s.market;
   const count=9000-m.goods.filter(k=>k!=='goldRod').length-4+m.furniture.length;
   m.packed=[];
   while(m.house.decor.length+2<=count){
     const n=m.house.decor.length,on='table#'+(n+1),key='mug#'+(n+2);
     m.house.decor.push(on,key);m.packed.push({key,on,turn:0});
   }
   if(m.house.decor.length<count)m.house.decor.push('mat#'+count);
   localStorage.setItem(key,JSON.stringify(s));
 });
 await reload();await enter('pip');await tap('Möblera');await shot('full');
 const shelf=p.locator('.tentStore');
 assert((await shelf.innerText()).includes('9000/9000'));assert(await shelf.locator('section button').count()<30);
 const group=(await state()).packed[0];
 await shelf.locator('section button').filter({hasText:'Litet bord'}).filter({has:p.locator('.hmCount')}).tap();await tap('Placera här');
 const placed=await state();
 assert.equal(placed.furniture.find(o=>o.key===group.key).on,group.on);
 assert(!placed.packed.some(o=>o.on===group.on));
 await tap('Källaren');assert.equal((await state()).house.storage,6);
 assert.deepEqual(errors,[]);await p.close();
 console.log('Six furnished rooms, 30 transitions, rectangular grid, storage purchases and 9000 slots passed');
 }finally{await Promise.race([b.close(),new Promise(r=>setTimeout(r,5000))])}
})().then(()=>process.exit(0),e=>{console.error(e);process.exit(1)})
