// First Morning fires and lamps. A room has one light on Full and Ultra and none
// on Low, whatever is lit. Fires go on and off by touch, and the mantel keeps
// what stands on it. PIPS_BROWSER=chrome node tests/home-warmth.js [ultra|low]
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs');
const all={ultra:[1024,768],low:[390,844]},views=process.argv.slice(2).filter(a=>all[a]);
async function run(b,quality){
  const [width,height]=all[quality],p=await b.newPage({viewport:{width,height},hasTouch:true}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200));});
  await p.route('**/*',r=>{const u=new URL(r.request().url()),file=u.pathname.slice(1);return u.origin==='http://localhost'&&!file.includes('..')?r.fulfill({path:file==='test-isle.html'?'build/test-isle.html':file}):r.abort();});
  const seed=JSON.parse(fs.readFileSync('build/morning.json')),m=seed.market;seed.position=[4.25,18.55];seed.active=null;
  const decor=['hearth','ember','chandelier','reading','mug','pendant','table'].map((k,i)=>k+'#'+(i+1));
  m.goods=['bed','plant','stool','light'];m.packed=[];
  m.house={level:7,balance:0,wall:0,floor:0,decor,rooms:{loft:{wall:1,floor:1,dim:false},cellar:{wall:1,floor:1,dim:false}}};
  // A home from before there was any fire: the lit pieces of that time.
  m.furniture=[{key:'bed',x:3.3,z:-3.3,turn:0},{key:'light',x:-3.85,z:2.75,turn:0},{key:'table#7',x:2.75,z:1.65,turn:0},{key:'reading#4',x:2.75,z:1.65,turn:0,on:'table#7'},{key:'pendant#6',x:0,z:-1.65,turn:0,off:true}];
  await p.addInitScript(s=>{window.__farmTest=1;localStorage.setItem('morning-look-v2-1','{"name":"Sol"}');localStorage.setItem('pips-morning-settings','{"sound":false}');if(!localStorage.getItem('pips-first-morning-v2'))localStorage.setItem('pips-first-morning-v2',JSON.stringify(s));},seed);
  const boot=async()=>{
    await p.goto('http://localhost/test-isle.html?terrain=northwest&brook=1&mill=1&quality='+quality+'&nolog=1&start=home&projection=stable&opening=landing&season=summer&days=1');
    await p.locator('#boot').waitFor({state:'hidden',timeout:90000});await p.waitForFunction(()=>__farmTest.terrain?.yard.morning.plan);
  };
  const market=(f,a)=>p.evaluate(([f,a])=>eval(f)(__farmTest.terrain.yard.morning.market,a),[f.toString(),a]);
  const enter=async()=>{await p.evaluate(()=>{const m=__farmTest.terrain.yard.morning;m.market.enter(m.plan.homes.find(h=>h.owner==='pip'));});await p.waitForFunction(()=>{const v=__farmTest.terrain.yard.morning.market.visit;return v&&!v.entry;});await p.waitForTimeout(500);};
  const spots=l=>l.map(o=>[o.key,o.room||'',+o.x.toFixed(3),+o.z.toFixed(3),o.turn,o.on||'',o.slot||0,!!o.off].join()).sort();
  const look=()=>market(async m=>{
    for(let i=0;i<3;i++)await new Promise(requestAnimationFrame);
    let scene=m.furniture.values().next().value.mesh;while(scene.parent)scene=scene.parent;
    // Pip carries a lamp too, dark indoors.
    const lights=[],pools=[],carried=__farmTest.isle().run('pipLamp');scene.traverseVisible(o=>{if(o.isPointLight&&o!==carried)lights.push([o.intensity,o.position.x,o.position.y,o.position.z]);if(o.isInstancedMesh&&o.instanceColor)pools.push(o.count);});
    return {lights,pools,programs:__farmTest.isle().run('renderer.info.programs.length')};
  });
  const put=(key,x,z,turn=0)=>market((m,[key,x,z,turn])=>{m.decorate(key);while(m.editing.turn!==turn)m.adjust(0,0,1);m.adjust(x-m.editing.x,z-m.editing.z);m.confirm();const ok=!m.editing;if(!ok)m.confirm(true);return ok;},[key,x,z,turn]);
  const flip=key=>market((m,key)=>{m.use(m.furniture.get(key));return !!m.furniture.get(key).off;},key);
  const touch=async(key,dy,dz=0)=>{await p.waitForTimeout(500);const at=await market((m,[key,dy,dz])=>{const v=m.furniture.get(key).mesh.position.clone();v.y+=dy;v.z+=dz;v.project(m.homeCamera);return [(1+v.x)*innerWidth/2,(1-v.y)*innerHeight/2];},[key,dy,dz]);await p.touchscreen.tap(...at);await p.waitForTimeout(200);};
  const off=key=>market((m,key)=>!!m.furniture.get(key).off,key),one=quality==='low'?0:1;

  await boot();
  assert.deepEqual(spots((await market(m=>m.exportState())).furniture),spots(m.furniture),'an older home is as it was left');
  await enter();
  let now=await look();assert.equal(now.lights.length,one,'one light with the old lamps');assert.deepEqual(now.pools,[2],'floor lamp and table lamp');
  assert(await put('hearth#1',-2.2,-3.3)&&await put('mug#5',-2.9,-3.3)&&await put('reading#4',-1.5,-3.3)&&await put('ember#2',1.925,-1.925)&&await put('chandelier#3',0,1.1));
  const mantel=(await market(m=>m.exportState())).furniture.filter(o=>o.on==='hearth#1');
  assert.deepEqual(mantel.map(o=>[o.key,o.slot||0]).sort(),[['mug#5',0],['reading#4',1]],'both places on the mantel are used');
  now=await look();assert.equal(now.lights.length,one);assert.deepEqual(now.pools,[5]);

  // By touch: the fire, the lamp on the mantel, the bowl. Each only itself.
  await touch('hearth#1',.4,.5);assert.equal(await off('hearth#1'),true,'a tap on the fire puts it out');assert.equal(await off('reading#4'),false);
  assert.equal(await market(m=>m.furniture.get('hearth#1').mesh.getObjectByName('fire').visible),false);
  await touch('reading#4',.25);assert.equal(await off('reading#4'),true,'a tap on the lamp on the mantel');assert.equal(await off('hearth#1'),true);
  await touch('ember#2',.5);assert.equal(await off('ember#2'),true,'a tap on the bowl');
  // The wheel is mostly air. A finger anywhere inside it still means the lamp.
  const wheel=[[0,0]];for(let i=0;i<6;i++)wheel.push([.42,i*Math.PI/3+.2],[.74,i*Math.PI/3+.5]);
  const missed=[];
  for(const [r,a] of wheel){
    const was=await off('chandelier#3'),at=await market((m,[x,z])=>{const v=m.furniture.get('chandelier#3').mesh.position.clone();v.x+=x;v.y+=.17;v.z+=z;v.project(m.homeCamera);return [(1+v.x)*innerWidth/2,(1-v.y)*innerHeight/2];},[r*Math.sin(a),r*Math.cos(a)]);
    await p.touchscreen.tap(...at);await p.waitForTimeout(120);if(await off('chandelier#3')===was)missed.push([r,+a.toFixed(1)]);
  }
  assert.deepEqual(missed,[],'taps in the wheel that miss');
  // Beside the mantel the button means the piece standing there, in the middle the fire.
  const offered=async x=>{await p.evaluate(()=>__farmTest.isle().run('pip.position.x=3.6;pip.position.z=.3;1'));await p.waitForTimeout(400);await p.evaluate(x=>__farmTest.isle().run('pip.position.x='+x+';pip.position.z=-2.35;1'),x);await p.waitForTimeout(400);return p.locator('.hmUse').getAttribute('aria-label');};
  assert.match(await offered(-1.5),/reading#4|lampa/i,'by the lamp on the mantel');assert.match(await offered(-2.2),/hearth#1|kamin/i,'before the fire');
  // Every mix of switches. The number of lights and of shaders never changes.
  const programs=(await look()).programs;
  for(const key of ['hearth#1','ember#2','hearth#1','chandelier#3','pendant#6','reading#4','ember#2','chandelier#3','pendant#6','reading#4']){
    await flip(key);now=await look();
    assert.equal(now.lights.length,one,'lights after '+key);assert.equal(now.programs,programs,'a switch builds a shader: '+key);
  }
  // The light stands at the only lamp, and between them when more are lit.
  if(one){
    await market(m=>{for(const o of m.furniture.values())if(['hearth#1','ember#2','chandelier#3','pendant#6','reading#4'].includes(o.key)&&!o.off)m.use(o);});
    now=await look();const [bright,x,,z]=now.lights[0];assert(Math.abs(x+3.85)<.01&&Math.abs(z-2.88)<.01,'only the floor lamp is left');
    await flip('hearth#1');now=await look();
    assert(now.lights[0][0]>bright+.1&&now.lights[0][1]>x+.1&&now.lights[0][1]<-3&&now.lights[0][3]<z-.3,'the light does not lean a little toward the fire: '+now.lights);
    await flip('chandelier#3');
  }
  // The flames move.
  await market(m=>{const o=m.furniture.get('ember#2');if(o.off)m.use(o);});
  const flame=()=>market(m=>m.furniture.get('ember#2').mesh.getObjectByName('fire').children.map(o=>o.scale.y));
  const first=await flame();await p.waitForTimeout(300);assert.notDeepEqual(await flame(),first,'the fire is still');
  // Turned and moved, the mantel comes along. Put away and out again as well.
  assert(await put('hearth#1',-3.3,2.2,1)||await put('hearth#1',-1.65,1.1,1),'a turned hearth fits');
  const kept=(await market(m=>m.exportState())).furniture;assert.equal(kept.filter(o=>o.on==='hearth#1').length,2);
  await market(m=>m.leave());await p.waitForFunction(()=>!__farmTest.terrain.yard.morning.market.visit);
  await p.waitForFunction(n=>{const f=JSON.parse(localStorage.getItem('pips-first-morning-v2')).market.furniture;return f.length===n&&f.some(o=>o.key==='hearth#1'&&o.turn===1);},kept.length,{timeout:60000});
  await p.emulateMedia({reducedMotion:'reduce'});
  await boot();assert.deepEqual(spots((await market(m=>m.exportState())).furniture),spots(kept),'a reload keeps fires, switches and the mantel');
  // The flames stand still for those who ask for it.
  await enter();const calm=await flame();await p.waitForTimeout(300);assert.deepEqual(await flame(),calm);
  // The loft and the cellar have one light as well.
  await market(m=>{const s=m.exportState();s.furniture=s.furniture.filter(o=>!['chandelier#3','ember#2'].includes(o.key)).concat([{key:'chandelier#3',x:0,z:0,turn:0,room:'loft'},{key:'ember#2',x:.275,z:-.275,turn:0,room:'cellar'}]);m.leave();m.restoreState(s);});
  await p.waitForFunction(()=>!__farmTest.terrain.yard.morning.market.visit);await enter();
  for(const [name,key] of [['Övervåningen','chandelier#3'],['Källaren','ember#2']]){
    await p.locator('.tentRoom button[aria-label="'+name+'"]').tap();await p.waitForFunction(n=>document.querySelector('.tentRoom').getAttribute('aria-label')===n,name);await p.waitForTimeout(400);
    if(await off(key))await flip(key);now=await look();assert.equal(now.lights.length,one,name);assert.deepEqual(now.pools,[1],name);
    if(one)assert(Math.hypot(now.lights[0][1],now.lights[0][3])<.6,name+' is lit by '+now.lights);
    // Its only lamp goes out: dark, but no light is taken away and no shader is built.
    const {programs}=now;await flip(key);now=await look();
    assert.equal(now.lights.length,one,name+' loses its light');assert.deepEqual(now.pools,[]);assert.equal(now.programs,programs);
    if(one)assert.equal(now.lights[0][0],0);
    await p.locator('.tentRoom button[aria-label="Till stora rummet"]').tap();await p.waitForFunction(()=>document.querySelector('.tentRoom').getAttribute('aria-label')==='Stora rummet');await p.waitForTimeout(300);
  }
  assert.deepEqual(errors,[]);await p.close();console.log(quality,'passed');
}
(async()=>{
  const b=await chromium.launch({channel:process.env.PIPS_BROWSER,args:['--enable-unsafe-swiftshader']});
  const done=await Promise.allSettled((views.length?views:Object.keys(all)).map(v=>run(b,v)));
  for(const d of done)if(d.reason)console.error(d.reason);
  await Promise.race([b.close(),new Promise(r=>setTimeout(r,5000))]);process.exit(done.some(d=>d.reason)?1:0);
})();
