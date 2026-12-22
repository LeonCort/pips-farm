// Home phase 6: piano, metronome, tape player and screen. Listens to the real
// output of the game, so silence means silence.
// PIPS_BROWSER=chrome node tests/home-sound.js [tablet|phone|low] ... [play|piano|stops|muted|walls] ...
// Every part opens its own page, so the parts can also run side by side.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs');
const pick=all=>{const some=all.filter(v=>process.argv.includes(v));return some.length?some:all;};
const views=pick(['tablet','phone','low']),parts=pick(['play','piano','stops','muted','walls']);
const decor=['piano#1','metronome#2','tape#3','tv#4','table#5','tv#6','reading#7'];
const home=[{key:'bed',x:3.3,z:-3.3,turn:0},{key:'piano#1',x:-1.65,z:-1.1,turn:0},{key:'table',x:1.65,z:-2.75,turn:0},{key:'tape#3',x:1.65,z:-2.75,turn:0,on:'table'},
  {key:'table#5',x:.55,z:1.65,turn:0},{key:'metronome#2',x:.55,z:1.65,turn:0,on:'table#5'},{key:'tv#4',x:3.3,z:-.275,turn:3}];
async function run(b,view,part){
  const width=view==='phone'?390:1024,c=await b.newContext({viewport:{width,height:width===390?844:768},hasTouch:true}),p=await c.newPage(),errors=[];p.setDefaultTimeout(8000);
  p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200));});
  await p.route('**/*',r=>{const u=new URL(r.request().url()),file=u.pathname.slice(1);return u.origin==='http://localhost'&&!file.includes('..')?r.fulfill({path:file==='test-isle.html'?'build/test-isle.html':file}):r.abort();});
  const seed=JSON.parse(fs.readFileSync('build/morning.json'));seed.position=[4.25,18.55];
  seed.market.goods=['bed','plant'];seed.market.house={level:part==='walls'?2:5,balance:0,wall:0,floor:0,decor};seed.market.furniture=part==='walls'?[{key:'bed',x:1.1,z:1.1,turn:0}]:home;
  await p.addInitScript(([s,sound])=>{
    window.__farmTest=1;localStorage.setItem('morning-look-v2-1','{"name":"Sol"}');
    if(!localStorage.getItem('pips-first-morning-v2')){localStorage.setItem('pips-first-morning-v2',JSON.stringify(s));localStorage.setItem('pips-morning-settings',JSON.stringify({sound}));}
    window.made=0;
    for(const n of ['createOscillator','createBufferSource']){const old=BaseAudioContext.prototype[n];BaseAudioContext.prototype[n]=function(){window.made++;return old.call(this);};}
  },[seed,part!=='muted']);
  const boot=async()=>{
    await p.goto('http://localhost/test-isle.html?terrain=northwest&brook=1&mill=1&quality='+(view==='low'?'low':'ultra')+'&nolog=1&start=home&projection=stable&opening=landing&season=summer&days=1');
    await p.locator('#boot').waitFor({state:'hidden',timeout:90000});
  };
  const enter=async()=>{await p.evaluate(()=>{const m=__farmTest.terrain.yard.morning;m.market.enter(m.plan.homes.find(h=>h.owner==='pip'));});await p.waitForFunction(()=>!__farmTest.terrain.yard.morning.market.visit?.entry);await p.waitForTimeout(700);};
  await boot();await enter();
  const market=(fn,arg)=>p.evaluate(([fn,arg])=>(0,eval)('('+fn+')')(__farmTest.terrain.yard.morning.market,arg),[fn.toString(),arg]);
  const game=s=>p.evaluate(s=>__farmTest.isle().run(s),s),until=(fn,arg,timeout=15000)=>p.waitForFunction(fn,arg,{timeout});
  const now=()=>market(m=>m.player.now&&{key:m.player.now.key,step:m.player.now.step});
  const put=async(x,z)=>{await p.keyboard.down('a');await p.waitForTimeout(60);await p.keyboard.up('a');await game('pip.position.set('+x+',.04,'+z+')');await p.waitForTimeout(700);};
  // The loudest sample that reached the speakers over the next moments.
  const listen=(ms=500)=>p.evaluate(async ms=>{
    const ctx=__farmTest.isle().run('Snd.ctx');if(!ctx)return 0;
    const a=window.ear??=(()=>{const a=ctx.createAnalyser();a.fftSize=8192;__farmTest.isle().run('Snd.out').connect(a);return a;})(),d=new Float32Array(a.fftSize);
    let peak=0;const end=performance.now()+ms;
    while(performance.now()<end){await new Promise(r=>setTimeout(r,60));a.getFloatTimeDomainData(d);for(const x of d)peak=Math.max(peak,Math.abs(x));}
    return peak;
  },ms);
  const silent=async (label,wait=260)=>{/* The circle covers the change of room first. */await p.waitForFunction(()=>!__farmTest.terrain.yard.morning.market.visit?.leaving);assert.equal(await now(),null,label);await p.waitForTimeout(wait);assert((await listen(260))<1e-4,label+' can still be heard');};
  const spot=key=>market((m,key)=>{
    const o=m.furniture.get(key),mesh=o.mesh.getObjectByName('swing')||o.mesh,v=m.homeCamera.position.clone();
    v.set(0,mesh===o.mesh?.25:0,0);mesh.localToWorld(v);v.project(m.homeCamera);return [(v.x+1)*innerWidth/2,(1-v.y)*innerHeight/2];
  },key);
  const tap=async key=>{mark('tap '+key);const [x,y]=await spot(key);await p.touchscreen.tap(x,y);await p.waitForTimeout(120);};
  const still=()=>market(m=>[...m.furniture.values()].map(o=>[o.kind,o.mesh]).flatMap(([k,g])=>k==='tape'?g.children.filter(c=>c.name==='reel').map(c=>c.rotation.z):
    k==='metronome'?[g.getObjectByName('arm').rotation.z]:k==='tv'?g.getObjectByName('swing').children.filter(c=>c.name==='picture').map(c=>Number(c.visible)):[]));
  const quiet=async label=>{for(const v of await still())assert.equal(v||0,0,label+' still moves');};
  const button=name=>p.locator('.tentRoom button[aria-label="'+name+'"]');
  const began=Date.now(),mark=n=>process.env.TIMES&&console.log(part,n,Date.now()-began);
  // Nothing plays, or is even scheduled, before a tap.
  assert.equal(await now(),null);await quiet('on load');const idle=await p.evaluate(()=>made);await p.waitForTimeout(500);assert.equal(await p.evaluate(()=>made),idle);

  if(part==='play'){
    for(const [key,steps] of [['tape#3',3],['metronome#2',3],['tv#4',4]]){
      for(let i=0;i<steps;i++){
        await tap(key);assert.deepEqual(await now(),{key,step:i},key);
        // Tick after tick: listen for a whole beat.
        assert((await listen(key[0]==='m'?1300:900))>.004,key+' '+i+' makes no sound');
      }
      await tap(key);await silent(key+' off');await quiet(key+' off');
    }
    // Starting one stops the other, both sound and movement.
    await tap('tape#3');await p.waitForTimeout(400);assert((await still()).some(Boolean));
    await tap('metronome#2');assert.equal((await now()).key,'metronome#2');
    assert.deepEqual(await market(m=>m.furniture.get('tape#3').mesh.children.filter(c=>c.name==='reel').map(c=>c.rotation.z)),[0,0]);
    await tap('tv#4');assert.equal(await market(m=>m.furniture.get('metronome#2').mesh.getObjectByName('arm').rotation.z),0);
    // Quick tapping never leaves two tunes running.
    for(let i=0;i<11;i++)await tap(['tape#3','tv#4','metronome#2'][i%3]);
    assert((await market(m=>m.player.now.voices?.count||0))<=6);
    for(let i=0;i<6&&await now();i++)await tap((await now()).key);
    await silent('after quick tapping');await quiet('after quick tapping');
    // Nothing is scheduled and the picture is not painted while all is off.
    const before=await game('made=window.made,hmScreen().map.version');const count=await p.evaluate(()=>made);await p.waitForTimeout(900);
    assert.equal(await game('hmScreen().map.version'),before);assert.equal(await p.evaluate(()=>made),count);
    // The same by the button next to Pip.
    await put(1.65,-1.8);assert.equal(await p.locator('.hmUse').textContent(),'Spela');
    await p.locator('.hmUse').tap();await p.waitForTimeout(150);assert.equal(await p.locator('.hmUse').textContent(),'Nästa');
    for(let i=0;i<2;i++)await p.locator('.hmUse').tap();await p.waitForTimeout(150);
    assert.equal(await p.locator('.hmUse').textContent(),'Stäng av');await p.locator('.hmUse').tap();await silent('button off');
  }
  const sit=async()=>{await put(-3.2,.9);await tap('piano#1');await until(()=>__farmTest.terrain.yard.morning.market.visit.seat?.time>.7);await p.waitForTimeout(200);};
  const keys=p.locator('.hmKeys button');
  if(part==='piano'){
    await sit();assert(await p.locator('.hmKeys').isVisible());assert.equal(await now(),null,'sitting down is silent');
    const boxes=await keys.evaluateAll(l=>l.map(b=>{const r=b.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom,document.elementFromPoint((r.left+r.right)/2,(r.top+r.bottom)/2)?.closest('button')===b];}));
    for(const [l,t,r,bottom,free] of boxes)assert(free&&l>=0&&t>=0&&r<=width&&bottom<=(width===390?844:768)&&r-l>=44&&bottom-t>=60,'key '+[l,t,r,bottom]);
    for(let i=0;i<5;i++){
      await keys.nth(i).tap();assert((await listen(250))>.01,'key '+(i+1));
      // The mittens are on the keys, not in the air.
      const gap=await game(`(()=>{const v=new T.Vector3();return limbs.filter(l=>l.arm).map(l=>{l.chain[2].getWorldPosition(v);return Math.hypot(v.x+1.65+.46,v.y-.78);});})()`);
      for(const g of gap)assert(g<.17,'hand '+g);
    }
    // As fast as a child can, on several keys at once.
    const client=await c.newCDPSession(p),at=boxes.slice(0,5).map(([l,t,r,bottom])=>[(l+r)/2,(t+bottom)/2]);
    for(let i=0;i<30;i++){const [x,y]=at[i%5],[u,v]=at[(i+2)%5];await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1},{x:u,y:v,id:2}]});await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
    assert((await market(m=>m.player.now.voices.count))<=6);assert((await listen(200))<.9);
    await p.waitForTimeout(3200);await silent('keys fade by themselves');
    for(const k of ['1','3','5']){await p.keyboard.press(k);await p.waitForTimeout(60);}assert((await listen(200))>.01);
    // Two fingers slide in from both ends, each starting on the digit itself.
    // Every key on the way rings, and neither finger starts the tune.
    await p.waitForTimeout(2800);
    await market(m=>{window.struck=[];const old=m.player.key;m.player.key=(o,i)=>{window.struck.push(i);old(o,i);};});
    const digit=await keys.evaluateAll(l=>l.map(b=>{const r=b.querySelector('b,small').getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2];}));
    const slide=async(type,...at)=>client.send('Input.dispatchTouchEvent',{type,touchPoints:at.map(([x,y],i)=>({x,y,id:i+1}))});
    await slide('touchStart',digit[0]);await slide('touchStart',digit[0],digit[4]);
    for(let i=1;i<=16;i++){const f=i/16,g=k=>[digit[0][0]+(digit[4][0]-digit[0][0])*k,digit[0][1]];await slide('touchMove',g(f),g(1-f));await p.waitForTimeout(20);}
    await slide('touchMove',digit[5],digit[0]);await slide('touchEnd');
    const struck=await p.evaluate(()=>window.struck);
    assert.deepEqual(struck.slice().sort(),[0,0,1,1,2,2,3,3,4,4],'sliding struck '+struck);
    assert.equal(await market(m=>m.player.playing),false);
    assert(!await market(m=>!!m.visit.seat.up),'sliding got Pip up');
    // The short tune, played along with, stopped, and ended by itself.
    await keys.last().tap();assert.equal(await market(m=>m.player.playing),true);assert.equal(await keys.last().textContent(),'Stopp');
    await keys.nth(2).tap();assert.equal(await market(m=>m.player.playing),true);assert((await listen(400))>.01);
    await keys.last().tap();await silent('tune stopped');
    await keys.last().tap();await p.waitForTimeout(500);await button('Res dig').tap();await silent('stood up');
    await until(()=>!__farmTest.terrain.yard.morning.market.visit.seat);assert(await p.locator('.hmKeys').isHidden());
    if(view==='tablet'){await sit();await keys.last().tap();await until(()=>!__farmTest.terrain.yard.morning.market.player.playing,null,25000);await p.waitForTimeout(2700);await silent('tune over');await button('Res dig').tap();await until(()=>!__farmTest.terrain.yard.morning.market.visit.seat);}
    // Every way to turn it. Pip sits at the keys and gets up on free floor.
    for(const turn of [0,1,2,3]){
      await market((m,turn)=>{m.decorate('piano#1');m.adjust(0,0,turn);},(turn-await market(m=>m.furniture.get('piano#1').turn)+4)%4);
      assert(await market(m=>{m.confirm();return !m.editing;}),'turn '+turn+' does not fit');await put(-.4,2.6);
      await market(m=>m.use(m.furniture.get('piano#1'),0));await until(()=>__farmTest.terrain.yard.morning.market.visit.seat?.time>.7);
      const face=await game('pip.rotation.y'),want=(turn+1)*Math.PI/2;assert(Math.cos(face-want)>.999,'turn '+turn+' faces '+face);
      await p.keyboard.press('Escape');await until(()=>!__farmTest.terrain.yard.morning.market.visit.seat);
      assert(await game(`(()=>{const o=pip.position;return true;})()`));
      const inside=await p.evaluate(()=>{const [x,,z]=__farmTest.isle().run('pip.position.toArray()');return [...__farmTest.terrain.yard.morning.market.furniture.values()].filter(o=>!o.rug&&!o.on&&!o.wall&&Math.abs(x-o.x)<o.a+.2&&Math.abs(z-o.z)<o.b+.2).map(o=>o.key);});
      assert.deepEqual(inside,[]);
    }
  }
  if(part==='stops'){
    const start=async key=>{for(let i=0;i<5&&(await now())?.key!==key;i++)await tap(key);assert.equal((await now()).key,key);assert((await listen(key[0]==='m'?1300:700))>.004,key);};
    await start('tape#3');await market(m=>m.decorate('tape#3'));await silent('editing the piece');await market(m=>m.confirm(true));
    await start('tape#3');await market(m=>m.decorate('table'));await silent('editing its table');await market(m=>m.confirm(true));
    // Something else may be moved while the music plays.
    await start('tape#3');await market(m=>m.decorate('bed'));await p.waitForTimeout(300);assert.equal((await now()).key,'tape#3');await market(m=>m.confirm(true));
    await button('Möblera').tap();await button('Förvaring').tap();await button('Bandspelare, lägg undan').tap();await silent('storing');
    await button('Ångra flytt').tap();await p.waitForTimeout(300);assert.equal(await now(),null);
    await start('tape#3');await p.locator('.hmPassage').first().tap();
    await silent('another room',1200);await button('Till stora rummet').tap();await silent('back again',1200);await quiet('back again');
    await start('tv#4');await button('Gå ut').tap();await silent('left the house',1500);await enter();await silent('came home',1200);await quiet('came home');
    // The pause menu and the wardrobe stop the music for good.
    for(const [open,shut] of [['#menuBtn','#m2 [data-k="back"],#m2 .m2rnd'],['#wardBtn','']]){
      await start('tape#3');await p.evaluate(s=>document.querySelector(s).click(),open);await p.waitForTimeout(250);
      assert.equal(await now(),null,open);if(shut)await p.keyboard.press('Escape');
      if(shut){await p.waitForTimeout(500);await silent(open,800);}else{await boot();await enter();}
    }
    // The page goes to the background, as with a phone call or the home button.
    for(const type of ['visibilitychange','pagehide']){
      await start('metronome#2');
      await p.evaluate(type=>{if(type==='pagehide')dispatchEvent(new Event(type));else{Object.defineProperty(document,'hidden',{value:true,configurable:true});document.dispatchEvent(new Event(type));}},type);
      assert.equal(await now(),null,type);await p.evaluate(()=>{delete document.hidden;});await silent(type);await quiet(type);
    }
    await start('tape#3');
    const saved=await market(m=>JSON.stringify(m.exportState()));assert(!/step|playing|clock/.test(saved),'playing is never saved');
    // Going to bed.
    const can=await button('Sov till nästa morgon').count();assert(can,'the seed has had supper');
    await button('Sov till nästa morgon').tap();await silent('bedtime',1500);
    await until(()=>__farmTest.terrain.yard.morning.market.visit?.phase==='inside'&&__farmTest.terrain.yard.morning.market.visit.woke,null,45000);await silent('next morning');
    await start('tape#3');await boot();await enter();assert.equal(await now(),null);assert.equal(await p.evaluate(()=>made),0,'silent after loading');await quiet('after loading');
  }
  if(part==='muted'){
    const hush=p.locator('.hmHush'),made=()=>p.evaluate(()=>window.made);
    assert(await hush.isHidden());
    for(const key of ['tape#3','metronome#2','tv#4']){
      await tap(key);await p.waitForTimeout(700);assert((await still()).some(Boolean),key+' does not move');
      assert(await hush.isVisible());assert.equal(await hush.getAttribute('aria-label'),'Ljudet är av. Slå på');
    }
    assert.equal(await made(),0);await tap('tape#3');
    // The notice never lies on top of another button, and can be tapped.
    const clear=()=>p.evaluate(()=>{const h=document.querySelector('.hmHush').getBoundingClientRect();window.covered='';return h.left>=0&&h.right<=innerWidth&&h.height>=42&&![...document.querySelectorAll('.tentRoom button:not(.hmHush),#menuBtn,.tentHint')].filter(b=>getComputedStyle(b).opacity>0).some(b=>{const r=b.getBoundingClientRect();return r.width&&r.left<h.right&&r.right>h.left&&r.top<h.bottom&&r.bottom>h.top&&(window.covered=b.getAttribute('aria-label')||b.className);});});
    assert(await clear());await hush.tap();await p.waitForTimeout(500);
    assert(await hush.isHidden());assert((await listen(900))>.004,'turned on');
    assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('pips-morning-settings')).sound),true);
    // Safari pauses the sound clock after a call. A tap brings it back.
    await game('Snd.ctx.suspend()');await p.waitForTimeout(1100);assert.equal(await hush.getAttribute('aria-label'),'Ljudet pausades. Fortsätt');
    assert((await still()).some(Boolean));await hush.tap();await p.waitForTimeout(400);assert(await hush.isHidden());assert((await listen(900))>.004,'resumed');
    // Upright and lying down, on phones and tablets.
    await game('state.sound=false,Snd.set(false)');
    const sizes=async label=>{const home=p.viewportSize();for(const [w,h] of [[768,1024],[834,1194],[1024,1366],[390,844],[320,568],[844,390],[667,375],[740,560],[700,520],[1024,768]]){await p.setViewportSize({width:w,height:h});await p.waitForTimeout(350);assert(await hush.isVisible());assert(await clear(),label+' notice covers '+await p.evaluate(()=>covered)+' at '+w+'x'+h);}await p.setViewportSize(home);await p.waitForTimeout(350);};
    await sizes('standing');
    // A key pressed while the clock sleeps rings once, not as a pile.
    for(let i=0;i<4&&await now();i++)await tap((await now()).key);
    await game('state.sound=false,Snd.set(false)');await sit();await keys.nth(1).tap();await p.waitForTimeout(300);assert(await hush.isVisible());assert(await clear(),'notice over the keys');
    await keys.last().tap();await sizes('at the piano');
  }
  if(part==='walls'){
    // Every place the editor allows clears Pip, the stairs and tall furniture.
    const spots=await game(`(()=>{
      const m=__farmTest.terrain.yard.morning.market,out=[],box=new T.Box3(),v=new T.Vector3();
      const measure=(o,mesh)=>{box.makeEmpty();mesh.updateMatrixWorld(true);mesh.traverse(c=>{if(!c.isMesh||c.name==='mount')return;const a=c.geometry.attributes.position;for(let i=0;i<a.count;i++)box.expandByPoint(v.fromBufferAttribute(a,i).applyMatrix4(c.matrixWorld));});return [box.min.x,box.max.x,box.min.y,box.max.y,box.min.z,box.max.z];};
      window.boxOf=key=>measure(null,m.furniture.get(key).mesh);
      m.decorate('tv#4');
      for(const turn of [0,1,3]){while(m.editing.turn!==turn)m.adjust(0,0,1);
        for(let x=-2.2;x<2.21;x+=.55)for(let z=-1.1;z<.6;z+=.55){m.adjust(x-m.editing.x,z-m.editing.z);out.push([turn,m.editing.x,m.editing.z,...measure(m.editing,m.editing.mesh)]);}}
      m.confirm(true);return out;})()`);
    assert(spots.length>80);
    for(const s of spots)assert(s[5]>1.55,'the screen hangs down to '+s[5].toFixed(2)+' at '+s.slice(0,3));
    const place=(turn,x,z)=>market((m,[turn,x,z])=>{
      m.decorate('tv#4');const o=m.editing;while(o.turn!==turn)m.adjust(0,0,1);m.adjust(x-o.x,z-o.z);
      const fits=!document.querySelector('.tentBad')&&m.editing&&[o.turn,o.x,o.z];m.confirm();const kept=!m.editing;if(m.editing)m.confirm(true);return [kept,fits];
    },[turn,x,z]);
    // On a wall x runs along it and z is the height. Between the windows, never over one.
    assert.equal((await place(0,0,-.825))[0],true);await p.waitForTimeout(400);await tap('tv#4');assert.equal((await now()).key,'tv#4');assert((await listen(900))>.004);
    assert.equal((await place(0,2.2,-.825))[0],false);
    for(const turn of [1,3]){
      assert.equal((await place(turn,.55,-.825))[0],true,'side wall '+turn);
      await p.waitForTimeout(400);await tap('tv#4');assert.equal((await now())?.key,'tv#4','tap on side wall '+turn);
      // The picture is turned toward the room, and stays inside it.
      const at=await game(`(()=>{const c=__farmTest.terrain.yard.morning.market.furniture.get('tv#4').mesh.getObjectByName('swing').children[0],b=c.localToWorld(new T.Vector3(-.94,0,.1)),e=c.localToWorld(new T.Vector3(.94,0,.1));return [b.x,e.x,b.z,e.z];})()`);
      assert(Math.max(...at.slice(0,2).map(Math.abs))<4.4&&Math.abs(at[0]-at[1])>.9,'turned '+at);
    }
    // From a save: every wall, next to a door, never over it, never on the open front.
    const state=await market(m=>m.exportState());
    const load=(level,list)=>p.evaluate(([state,level,list,decor])=>{
      const m=__farmTest.terrain.yard.morning.market,s={...state,house:{...state.house,level,decor},furniture:[{key:'bed',x:1.1,z:1.1,turn:0},...list]};
      const ok=!!__farmTest.isle().run('morningValidSave')({...JSON.parse(localStorage.getItem('pips-first-morning-v2')),market:s});
      if(ok)m.restoreState(s);const spots=l=>JSON.stringify(l.map(({key,x,z,turn})=>[key,x.toFixed(3),z.toFixed(3),turn]));return ok&&spots(m.exportState().furniture)===spots(s.furniture);
    },[state,level,list,decor]);
    await button('Gå ut').tap();await until(()=>!__farmTest.terrain.yard.morning.market.visit);
    const tv=(key,x,turn)=>({key,x,z:-.825,turn});
    assert.equal(await load(2,[tv('tv#4',0,0)]),true);
    // Builders who open a wall move the set to a free one. Nothing goes missing.
    for(const level of [3,4,5,6,7])for(const [x,turn] of [[0,0],[0,1],[0,3]]){
      const [kept,fits]=await game('(()=>{const data='+JSON.stringify([{key:'bed',x:1.1,z:1.1,turn:0},tv('tv#4',x,turn)])+',level='+level+',size=hmStages[level].size,o=hmReflow(data,level).pieces.find(o=>o.key==="tv#4");return [!!o,!!o&&hmWallFits(hmSnap({...o},o.x,o.z,size,size),{tiles:size,w:size*hmStep+.08,windows:hmWindows(size*hmStep+.08,"",level),doors:hmDoors(level,size)})];})()');
      assert(kept&&fits,'level '+level+' wall '+turn);
    }
    assert.equal(await load(5,[tv('tv#4',2.2,3),tv('tv#6',-2.2,1)]),true,'beside the doors');
    await enter();await tap('tv#4');assert.equal((await now()).key,'tv#4');await market(m=>m.player.stop());
    // Its glow takes no taps from the lamp beside it.
    assert.equal(await load(5,[tv('tv#4',2.2,3),{key:'table#5',x:2.75,z:2.2,turn:0},{key:'reading#7',x:2.75,z:2.2,turn:0,on:'table#5'}]),true);
    const lamp=()=>market(m=>!!m.furniture.get('reading#7').off),before=await lamp();
    await enter();await tap('reading#7');assert.equal(await now(),null,'the screen took a tap on the lamp');assert.equal(await lamp(),!before);
    // Under the turned-out screen there is no room for the stairs or a grand piano.
    assert.equal(await load(7,[tv('tv#4',2.2,3)]),true);await enter();
    const free=(key,turn,x,z)=>market((m,[key,turn,x,z])=>{m.decorate(key);while(m.editing.turn!==turn)m.adjust(0,0,1);m.adjust(x-m.editing.x,z-m.editing.z);m.confirm();const ok=!m.editing;if(!ok)m.confirm(true);return ok;},[key,turn,x,z]);
    assert.equal(await free('tv#4',1,-3.3,-.825),false,'over the stairs');
    assert.equal(await free('tv#4',3,3.3,-.825),true,'the way down is low');
    assert.equal(await free('piano#1',0,3.3,-2.2),true);assert.equal(await free('tv#4',3,-2.2,-.825),false,'over the piano');
    assert.equal(await free('tv#4',1,2.2,-.825),true);assert.equal(await free('piano#1',0,-3.3,-2.2),false,'piano under the screen');
  }
  assert.deepEqual(errors,[]);console.log(view,part,'passed');
}
(async()=>{
  const b=await chromium.launch({channel:process.env.PIPS_BROWSER,args:['--enable-unsafe-swiftshader','--autoplay-policy=user-gesture-required']});
  for(const view of views)for(const part of parts)await run(b,view,part);
  process.exit(0);
})().catch(e=>{console.error(e);process.exit(1);});
