// The furnished practice home (home=furnished): opens inside, has the newest
// furniture, and never touches a real First Morning save.
// PIPS_BROWSER=chrome node tests/home-try.js [tablet|phone]
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const all={tablet:[1024,768],phone:[390,844]},views=process.argv.slice(2).filter(a=>all[a]);
const link='isle.html?terrain=northwest&brook=1&mill=1&start=home&projection=stable&opening=landing&season=summer&days=1&nolog=1&quality=ultra&practice=1&interior=pip&home=furnished';
async function run(b,view){
  const [width,height]=all[view],p=await b.newPage({viewport:{width,height},hasTouch:true}),errors=[];p.setDefaultTimeout(20000);
  p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200));});
  await p.route('**/*',r=>{const u=new URL(r.request().url()),file=u.pathname.slice(1);return u.origin==='http://localhost'&&!file.includes('..')?r.fulfill({path:file==='isle.html'?'build/test-isle.html':file}):r.abort();});
  // Somebody's own game, and their own Pip. Only their exact text will do.
  const mine={'pips-first-morning-v2':'{"their":"home"}','morning-look-v2-1':'{"name":"Sol"}'};
  await p.addInitScript(o=>{window.__farmTest=1;for(const k in o)localStorage.setItem(k,o[k]);},mine);
  await p.goto('http://localhost/'+link,{timeout:90000});await p.locator('#boot').waitFor({state:'hidden',timeout:90000});
  const market=(f,a)=>p.evaluate(([f,a])=>(0,eval)('('+f+')')(__farmTest.terrain.yard.morning.market,a),[f.toString(),a]);
  await p.waitForFunction(()=>{const v=__farmTest.terrain?.yard.morning.market.visit;return v?.owner==='pip'&&!v.entry;});await p.waitForTimeout(700);
  if(process.env.SHOT)await p.screenshot({path:process.env.SHOT+'-'+view+'.png'});
  const s=await market(m=>m.exportState()),names=s.furniture.map(o=>o.key.split('#')[0]);
  assert.equal(s.house.level,5);assert.equal(s.furniture.length,14,'a piece did not fit: '+names);assert(!s.packed);
  for(const k of ['shower','cafe','island','ember','hearth','chandelier'])assert(names.includes(k),k);
  // Everything stands where the editor would allow it.
  for(const o of s.furniture.filter(o=>!o.room&&!o.on&&o.key!=='chandelier#6'))
    assert(await market((m,k)=>{m.decorate(k);m.confirm();const ok=!m.editing;if(!ok)m.confirm(true);return ok;},o.key),o.key+' stands in the way');
  assert.equal(await p.evaluate(()=>__farmTest.terrain.yard.morning.wallet.coins),999);
  // The shower can be used, and the side room is there.
  await market(m=>{m.use(m.furniture.get('shower#1'));});await p.waitForFunction(()=>__farmTest.terrain.yard.morning.market.visit.seat?.stay>0);
  await p.waitForFunction(()=>!__farmTest.terrain.yard.morning.market.visit.seat);
  await p.locator('.hmPassage[aria-label="Vänstra rummet"]').tap();await p.waitForFunction(()=>__farmTest.terrain.yard.morning.market.furniture.has('sofa#11'));
  // Out through the door as well, hidden and closed: still nobody's save.
  await market(m=>{m.leave();m.leave();});await p.waitForTimeout(1500);await p.evaluate(()=>dispatchEvent(new Event('pagehide')));
  const kept=await p.evaluate(()=>({...localStorage}));
  for(const k in mine)assert.equal(kept[k],mine[k],k+' was changed');
  assert.deepEqual(Object.keys(kept).filter(k=>/first-morning|homestead|recovery/.test(k)),['pips-first-morning-v2']);
  assert.deepEqual(errors,[]);await p.close();console.log(view,'passed');
}
(async()=>{
  const b=await chromium.launch({channel:process.env.PIPS_BROWSER,args:['--enable-unsafe-swiftshader']});
  const done=await Promise.allSettled((views.length?views:Object.keys(all)).map(v=>run(b,v)));
  for(const d of done)if(d.reason)console.error(d.reason);
  await Promise.race([b.close(),new Promise(r=>setTimeout(r,5000))]);process.exit(done.some(d=>d.reason)?1:0);
})();
