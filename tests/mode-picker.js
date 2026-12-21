// Exercise the generated menu and real loader before allowing Three.js to start.
// Local origin keeps saves shared across games without a development server.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('path');
(async()=>{
 const root=path.resolve(__dirname,'..'),browser=await chromium.launch({channel:process.env.PIPS_BROWSER||undefined,args:['--enable-unsafe-swiftshader']});
 try{
  const p=await browser.newPage({reducedMotion:'reduce'}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  let release;
  await p.route('**/*',async r=>{
    const u=new URL(r.request().url()),file=u.pathname.slice(1);
    if(u.origin!=='http://localhost'||file.includes('..'))return r.abort();
    if(file==='version.json')return r.fulfill({json:{v:'123'}});
    if(file==='three.min.js')await new Promise(resolve=>{release=resolve;});
    const page=/^(index|bondgard|isle|zoo)\.html$/.test(file);
    await r.fulfill({path:path.join(root,page&&process.argv[2]==='build'?'build':'',file)});
  });
  const start='http://localhost/index.html';
  await p.addInitScript(()=>window.__farmTest=1);
  await p.goto(start);
  for(const [width,height] of [[320,568],[667,375],[1024,768],[820,1180],[390,844]]){
    await p.setViewportSize({width,height});
    assert.equal(await p.locator('.pick').count(),6);
    assert(await p.locator('.pick').evaluateAll(cards=>cards.every(a=>{
      const r=a.getBoundingClientRect();
      return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight&&r.height>=44;
    })),width+'x'+height);
  }
  assert.equal(await p.locator('.pick b').count(),0);
  await p.evaluate(()=>{
    for(const key of ['pip-isle-v2','pip-isle-open','pip-farm-sandbox-v1'])localStorage.setItem(key,JSON.stringify({v:1,coins:7}));
    localStorage.setItem('pip-farm-care-v1','{"v":1,"coins":3}');
    localStorage.setItem('pipsVer','123');
    localStorage.setItem('pips-first-morning-v1','{"wallet":{"day":9}}');
    localStorage.setItem('morning-look-v1-1','{"name":"Old"}');
    localStorage.setItem('pip-brook-homestead-v5-2','{"day":8}');
  });
  await p.reload();
  assert.equal(await p.locator('.pick b').count(),5);
  assert.equal(await p.locator('[data-go=morning] b').count(),0);
  await p.click('.gear');
  for(const cap of [20,30,60,120]){
    await p.click('[data-k=fps]');
    assert.equal(await p.evaluate(()=>localStorage.getItem('pips-fps')),String(cap));
  }
  await p.click('[data-gfx=low]');
  await p.locator('.hold').press('Enter');
  await p.keyboard.press('Escape');
  await p.click('[data-go=bay]');
  assert.equal(await p.locator('dialog a').count(),4);
  assert.match(await p.locator('dialog a').nth(1).innerText(),/Dag 8/);
  await p.keyboard.press('Escape');
  for(const [id,file,flag] of [['farm','bondgard',''],['sandbox','bondgard','sandbox'],['island','isle',''],['open','isle','open'],['bay','isle','slot'],['morning','isle','days']]){
    const card=p.locator('[data-go='+id+']'),title=await card.locator('strong').innerText();
    const art=await card.locator('.view').innerHTML();
    release=null;
    const script=p.waitForRequest('**/three.min.js');
    await card.click();
    if(id==='bay')await p.locator('dialog a').nth(1).click();
    await p.waitForSelector('.ticket');
    await script;
    const u=new URL(p.url());
    assert.equal(await p.locator('.ticket .view').innerHTML(),art);
    assert.equal(u.pathname,'/'+file+'.html');
    assert.equal(u.searchParams.get('v'),'123');
    if(flag)assert.equal(u.searchParams.get(flag),id==='bay'?'2':'1');
    assert.equal(await p.locator('.ticket strong').innerText(),title);
    assert.equal(await p.evaluate(()=>localStorage.getItem('pip-farm-care-v1')),'{"v":1,"coins":3}');
    if(id==='morning'||id==='bay')assert.equal(u.searchParams.get('quality'),'low');
    if(id==='farm'){
      await p.evaluate(()=>{const t=performance.now();performance.now=()=>t+31000;});
      await p.waitForSelector('.bHelp a',{timeout:4000});
      assert.equal(await p.locator('.bHelp a').getAttribute('href'),'index.html');
    }
    if(id==='morning'){
      assert.equal(u.searchParams.get('opening'),'landing');
      assert(!u.searchParams.has('practice'));
      assert(release);
      release();
      assert.equal(u.searchParams.get('creator'),'auto');
      await p.locator('#morningMirror [aria-label="Namn"]').click();
      await p.locator('#morningMirror input').fill('Ella');
      await p.locator('#morningMirror [aria-label="Nästa"]').click();
      await p.locator('#morningMirror nav [aria-label="Skor"]').click();
      await p.locator('#morningMirror [aria-label="Klar"]').click();
      await p.waitForFunction(()=>window.__farmTest?.terrain?.yard?.morning?.plan?.days,null,{timeout:90000});
      await p.locator('#boot').waitFor({state:'hidden'});
      await p.waitForFunction(()=>localStorage.getItem('pips-first-morning-v2'));
      await p.evaluate(()=>{__farmTest.terrain.yard.morning.wallet.coins=37;});
      await p.waitForFunction(()=>JSON.parse(localStorage.getItem('pips-first-morning-v2')).wallet.coins===37);
      await p.goto(start);
      await p.waitForSelector('[data-go=morning] b');
      const resumeRequest=p.waitForRequest('**/three.min.js');
      await p.click('[data-go=morning]');
      await p.waitForSelector('.ticket');
      await resumeRequest;
      release();
      await p.waitForFunction(()=>window.__farmTest?.terrain?.yard?.morning?.plan?.days,null,{timeout:90000});
      assert.equal(await p.locator('#morningMirror:visible').count(),0);
      assert.equal(await p.evaluate(()=>__farmTest.terrain.yard.morning.wallet.coins),37);
      assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('pips-first-morning-v1')).wallet.day),9);
      assert.equal(await p.evaluate(()=>localStorage.getItem('pip-brook-homestead-v5-2')),'{"day":8}');
    }else{
      await p.goto(start,{waitUntil:'commit'});
      if(release)release();
      await p.waitForSelector('.pick');
    }
    console.log(id,'passed');
  }
  await p.goto(start);
  await p.click('.gear');
  await p.locator('.hold').focus();
  await p.keyboard.down('Enter');
  await p.waitForURL('**/bondgard.html*',{waitUntil:'commit',timeout:6000});
  await p.keyboard.up('Enter');
  await p.waitForSelector('.ticket');
  assert.equal(await p.evaluate(()=>localStorage.getItem('pip-farm-care-v1')),null);
  for(const key of ['pip-isle-v2','pip-isle-open','pip-farm-sandbox-v1'])
    assert.equal(await p.evaluate(k=>localStorage.getItem(k),key),'{"v":1,"coins":7}');
  release();
  assert.deepEqual(errors,[]);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
