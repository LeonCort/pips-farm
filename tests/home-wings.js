// First Morning rooms beside the main one: a door on the wall they share, the
// front closed, inside doors, no window onto another room, and saves from
// before that. Needs build/morning.json, like tests/home-floors.js.
// PIPS_BROWSER=chrome node tests/home-wings.js [tablet|phone|low] ... (about 30 s)
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs');
const all={tablet:[1024,768,'ultra'],phone:[390,844,'full'],low:[844,390,'low']};
const views=process.argv.slice(2).filter(a=>all[a]);
const sides={left:{name:'Vänstra rummet',x:1,out:'ArrowRight',key:'d',into:'a'},right:{name:'Högra rummet',x:-1,out:'ArrowLeft',key:'a',into:'d'}};
async function run(b,view){
  const [width,height,quality]=all[view],p=await b.newPage({viewport:{width,height},hasTouch:true}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200));});
  await p.route('**/*',r=>{const u=new URL(r.request().url()),file=u.pathname.slice(1);return u.origin==='http://localhost'&&!file.includes('..')?r.fulfill({path:file==='test-isle.html'?'build/test-isle.html':file}):r.abort();});
  const seed=JSON.parse(fs.readFileSync('build/morning.json')),m=seed.market;seed.position=[4.25,18.55];seed.active=null;
  // As the game saved it while these rooms were entered from the front: a sofa,
  // a set table and a clock where the new door goes, in both rooms.
  const decor=['sofa','table','mug','tide','smallMat','sofa','table','mug','tide','smallMat','tide'].map((k,i)=>k+'#'+(i+1));
  const room=(id,n,s)=>[{key:'sofa#'+n,x:s*1.1,z:0,turn:0,room:id},{key:'table#'+(n+1),x:s*1.1,z:1.1,turn:0,room:id},{key:'mug#'+(n+2),x:s*1.1,z:1.1,turn:0,on:'table#'+(n+1),room:id},
    {key:'tide#'+(n+3),x:0,z:-.825,turn:s>0?3:1,room:id},{key:'smallMat#'+(n+4),x:-.275,z:1.375,turn:0,room:id}];
  m.goods=['bed','plant','stool','light'];m.packed=[];m.house={level:7,balance:0,wall:0,floor:0,decor,rooms:{left:{wall:1,floor:1,dim:false},right:{wall:2,floor:1,dim:false}}};
  m.furniture=[{key:'bed',x:-1.1,z:-1.1,turn:0},{key:'tide#11',x:2.75,z:-.825,turn:0},...room('left',1,1),...room('right',6,-1)];
  await p.addInitScript(s=>{window.__farmTest=1;localStorage.setItem('morning-look-v2-1','{"name":"Sol"}');localStorage.setItem('pips-morning-settings','{"sound":false}');if(!localStorage.getItem('pips-first-morning-v2'))localStorage.setItem('pips-first-morning-v2',JSON.stringify(s));},seed);
  const boot=async()=>{
    await p.goto('http://localhost/test-isle.html?terrain=northwest&brook=1&mill=1&quality='+quality+'&nolog=1&start=home&projection=stable&opening=landing&season=summer&days=1');
    await p.locator('#boot').waitFor({state:'hidden',timeout:90000});await p.waitForFunction(()=>__farmTest.terrain?.yard.morning.plan);
  };
  const market=(f,a)=>p.evaluate(([f,a])=>eval(f)(__farmTest.terrain.yard.morning.market,a),[f.toString(),a]);
  const enter=async()=>{await p.evaluate(()=>{const m=__farmTest.terrain.yard.morning;m.market.enter(m.plan.homes.find(h=>h.owner==='pip'));});await p.waitForFunction(()=>{const v=__farmTest.terrain.yard.morning.market.visit;return v&&!v.entry;});await p.waitForTimeout(250);};
  const button=n=>p.locator('.tentRoom button[aria-label="'+n+'"]'),tap=n=>button(n).tap({timeout:8000});
  const place=()=>p.locator('.tentRoom').getAttribute('aria-label');
  const inside=async n=>{await p.waitForFunction(n=>document.querySelector('.tentRoom')?.getAttribute('aria-label')===n,n,{timeout:8000});};
  const pip=()=>p.evaluate(()=>__farmTest.isle().run('({x:pip.position.x,z:pip.position.z,yaw:pip.rotation.y})'));
  const press=async(k,ms)=>{await p.keyboard.down(k);await p.waitForTimeout(ms);await p.keyboard.up(k);};
  // Tap where the picture stands still, as a child does.
  const still=()=>market(async m=>{let last='',same=0;for(let n=0;n<240&&same<6;n++){const at=m.homeCamera.matrixWorld.elements.map(v=>v.toFixed(3)).join();same=at===last?same+1:0;last=at;await new Promise(requestAnimationFrame);}});
  const touch=async(x,z,y=0)=>{await still();await p.touchscreen.tap(...await market((m,[x,y,z])=>{const v=new THREE.Vector3(x,y,z).project(m.homeCamera);return [(1+v.x)*innerWidth/2,(1-v.y)*innerHeight/2];},[x,y,z]));};
  const arrival=async(id,how)=>{
    const s=sides[id],at=await pip();
    assert(at.x*s.x>.8&&Math.abs(at.z)<.3,view+' '+id+' by '+how+': comes in at '+JSON.stringify(at));
    assert(Math.sin(at.yaw)*s.x<-.9,view+' '+id+' by '+how+': faces the door');
  };

  await boot();
  // Nothing was lost on the way, and the main room was left alone.
  const saved=(await market(m=>m.exportState())),keys=l=>l.map(o=>o.key).sort();
  assert.deepEqual(keys(saved.furniture.concat(saved.packed||[])),keys(m.furniture));
  assert.deepEqual(saved.furniture.filter(o=>!o.room).map(({key,x,z,turn})=>[key,+x.toFixed(3),+z.toFixed(3),turn]),[['bed',-1.1,-1.1,0],['tide#11',2.75,-.825,0]]);
  await enter();
  for(const [id,s] of Object.entries(sides)){
    // By the button, on foot with a key held, and by a tap on the door.
    await tap(s.name);await inside(s.name);await arrival(id,'button');
    const list=saved.furniture.filter(o=>o.room===id),find=k=>list.find(o=>o.key.startsWith(k));
    assert.equal(list.length,5);assert(find('mug').on===find('table').key&&find('mug').x===find('table').x&&find('mug').z===find('table').z);
    assert(Math.hypot(find('sofa').x-s.x*1.1,find('sofa').z)>.5,'the sofa left the doorway');
    assert(find('tide').turn!==(s.x>0?3:1)||Math.abs(find('tide').z)>.8,'the clock left the door');
    assert.equal(await button('Till stora rummet').count()>0||await button('Tillbaka').count()>0,true);
    // The old way in is closed. Walking there goes nowhere.
    await p.evaluate(()=>__farmTest.isle().run('pip.position.set(0,.04,3.1)'));
    await p.keyboard.down('s');await p.waitForTimeout(1100);await p.keyboard.up('s');
    assert.equal(await place(),s.name,view+' '+id+' leaves through the front');
    const front=await pip();assert(front.z<3.42,'Pip stays on the floor');
    // Back through the side, into the main room beside the same door.
    await tap('Till stora rummet');await inside('Stora rummet');
    const back=await pip();assert(back.x*s.x<-2.5&&Math.abs(back.z)<.3,view+' '+id+' returns at '+JSON.stringify(back));
    assert(Math.sin(back.yaw)*s.x>.9,'and faces the main room');
    // Keep the key down through the door: Pip must not bounce back out.
    await p.keyboard.down(s.into);await inside(s.name);
    for(let n=0;n<8;n++){await p.keyboard.down(s.into);await p.waitForTimeout(80);}
    assert.equal(await place(),s.name);await p.keyboard.up(s.into);
    // A new press toward the main room walks out.
    await press(s.out,120);if(await place()===s.name){await p.keyboard.down(s.key);await inside('Stora rummet');await p.keyboard.up(s.key);}
    // By a tap on the threshold, both ways.
    await touch(-s.x*4.3,0,.1);await inside(s.name);await arrival(id,'tap');
    await touch(s.x*3.2,0,.1);await inside('Stora rummet');
    // The editor keeps the door free and lends out the old entrance.
    await tap(s.name);await inside(s.name);await touch(-s.x*.8,-.6);await p.waitForTimeout(900);
    const put=(key,x,z,turn=0)=>market((m,[key,x,z,turn])=>{m.decorate(key);while(m.editing.turn!==turn)m.adjust(0,0,1);m.adjust(x-m.editing.x,z-m.editing.z);const at=[m.editing.x,m.editing.z];m.confirm();const ok=!m.editing;if(!ok)m.confirm(true);return {ok,at};},[key,x,z,turn]);
    const table=find('table').key,clock=find('tide').key;
    assert.equal((await put(table,s.x*2.75,0)).ok,false,view+' '+id+' table in the door');
    assert.equal((await put(clock,0,0,s.x>0?3:1)).ok,false,view+' '+id+' clock on the door');
    const low=await put(table,-s.x*.55,2.75);assert(low.ok&&Math.abs(low.at[1]-2.75)<.01,view+' '+id+' table at the old entrance '+JSON.stringify(low));
    // The way back also works from the sofa: Pip gets up and goes.
    await market((m,k)=>{m.use(m.furniture.get(k));},find('sofa').key);
    await p.waitForFunction(()=>__farmTest.terrain.yard.morning.market.visit.seat?.time>.7);
    await tap('Till stora rummet');await inside('Stora rummet');
    assert.equal(await market(m=>m.visit.seat),null,view+' '+id+' still sits');
  }
  // What is saved now comes back as it is.
  const kept=(await market(m=>m.exportState())).furniture;await tap('Gå ut');
  await p.waitForFunction(()=>!__farmTest.terrain.yard.morning.market.visit);
  await p.waitForFunction(k=>{const f=JSON.parse(localStorage.getItem('pips-first-morning-v2')).market.furniture;return k.every(o=>f.some(v=>v.key===o.key&&v.x===o.x&&v.z===o.z&&v.turn===o.turn));},kept,{timeout:60000});
  await boot();
  const spots=l=>l.map(o=>[o.key,o.room||'',o.x,o.z,o.turn].join()).sort();
  assert.deepEqual(spots((await market(m=>m.exportState())).furniture),spots(kept),'a second visit moves nothing');
  assert.deepEqual(errors,[]);await p.close();console.log(view,'passed');
}
(async()=>{
  const b=await chromium.launch({channel:process.env.PIPS_BROWSER,args:['--enable-unsafe-swiftshader']});
  const done=await Promise.allSettled((views.length?views:Object.keys(all)).map(v=>run(b,v)));
  for(const d of done)if(d.reason)console.error(d.reason);
  await Promise.race([b.close(),new Promise(r=>setTimeout(r,5000))]);process.exit(done.some(d=>d.reason)?1:0);
})();
