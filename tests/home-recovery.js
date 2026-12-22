// Home phase 0: a malformed garden must never strand a child on the loading screen.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({channel:process.env.PIPS_BROWSER,args:['--enable-unsafe-swiftshader']});
  try{
    const p=await browser.newPage({viewport:{width:390,height:844}}),errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    await p.route('**/*',r=>{
      const u=new URL(r.request().url()),file=decodeURIComponent(u.pathname.slice(1));
      if(u.origin!=='http://localhost'||file.includes('..'))return r.abort();
      return r.fulfill({path:file==='test-isle.html'?'build/test-isle.html':file});
    });
    const key='pips-first-morning-v2-2';
    await p.addInitScript(k=>{
      window.__farmTest=1;
      localStorage.setItem('morning-look-v2-2',JSON.stringify({name:'Liv'}));
      if(sessionStorage.damage){
        localStorage.setItem(k,sessionStorage.damage);
        delete sessionStorage.damage;
      }
    },key);
    const ready=async()=>{
      await p.waitForFunction(()=>window.__farmTest?.terrain?.yard?.morning?.plan?.days,null,{timeout:90000});
      await p.waitForFunction(k=>localStorage.getItem(k)&&!JSON.parse(localStorage.getItem(k)).errands.pits.includes(null),key);
    };
    await p.goto('http://localhost/test-isle.html?terrain=northwest&brook=1&mill=1&quality=low&nolog=1&start=home&projection=stable&opening=landing&season=summer&days=1&slot=2');
    await ready();
    const damaged=await p.evaluate(k=>{
      const s=JSON.parse(localStorage.getItem(k));
      s.wallet.coins=777;s.errands.pits=[null];
      return sessionStorage.damage=JSON.stringify(s);
    },key);
    await p.reload();await ready();
    assert.equal(await p.evaluate(k=>localStorage.getItem(Object.keys(localStorage).find(i=>i.startsWith(k+'-recovery-'))),key),damaged);
    assert.notEqual(await p.evaluate(()=>__farmTest.terrain.yard.morning.wallet.coins),777);
    assert.equal(await p.evaluate(()=>localStorage.getItem('pips-first-morning-v2')),null);
    assert.deepEqual(errors,[]);
    console.log('Damaged slot two preserved and fresh game checkpointed without partial restore');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
