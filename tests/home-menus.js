// The furniture shop and the workshop with many cards: the way back is always on
// screen, only the cards scroll, and the arrow keys follow the columns. Then the
// same with a phone's notch and home bar, for the menus and the room's own buttons.
// PIPS_BROWSER=chrome node tests/home-menus.js [notch]
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs');
async function run(b,[width,height,top=0,side=0,bottom=0]){
  const p=await b.newPage({viewport:{width,height},hasTouch:true}),errors=[],size=width+'x'+height+(side||top||bottom?' with a notch':'');
  p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/*',r=>{const u=new URL(r.request().url()),file=u.pathname.slice(1);return u.origin==='http://localhost'&&!file.includes('..')?r.fulfill({path:file==='test-isle.html'?'build/test-isle.html':file}):r.abort();});
  const seed=JSON.parse(fs.readFileSync('build/morning.json'));seed.position=[4.25,18.55];seed.active=null;
  Object.assign(seed.wallet,{coins:200});Object.assign(seed.bag,{wood:40,stone:40});
  seed.market.goods=['bed','plant'];seed.market.house={level:5,balance:0,wall:0,floor:0,decor:['velvet#1','quilt#2','sofa#3','monstera#4','smallMat#5']};seed.market.furniture=[{key:'bed',x:3.3,z:-3.3,turn:0},{key:'velvet#1',x:0,z:.55,turn:0}];
  await p.addInitScript(s=>{window.__farmTest=1;localStorage.setItem('morning-look-v2-1','{"name":"Sol"}');localStorage.setItem('pips-first-morning-v2',JSON.stringify(s));},seed);
  await p.goto('http://localhost/test-isle.html?terrain=northwest&brook=1&mill=1&quality=low&nolog=1&start=home&projection=stable&opening=landing&days=1&season=summer');
  await p.locator('#boot').waitFor({state:'hidden',timeout:90000});
  await p.waitForFunction(()=>__farmTest.terrain?.yard.morning.plan);
  // Desktop Chrome has no notch, so give the page one.
  await p.addStyleTag({content:':root:root{--safe-top:'+top+'px;--safe-right:'+side+'px;--safe-bottom:'+bottom+'px;--safe-left:'+side+'px}'});
  await p.evaluate(()=>__farmTest.terrain.yard.morning.market.enter({owner:'host',pos:[4,18]}));
  await p.waitForFunction(()=>!__farmTest.terrain.yard.morning.market.visit?.entry);
  assert.equal(await p.evaluate(()=>getComputedStyle(document.querySelector('.tentRoom')).getPropertyValue('--safe-bottom').trim()),bottom+'px','the notch is in place');
  const safe={left:side,top,right:width-side,bottom:height-bottom};
  // Every button inside the safe area, and the finger really lands on it.
  const buttons=async(name,where)=>{
    const wrong=await p.evaluate(([where,safe])=>{
      const out=[];
      for(const e of document.querySelectorAll(where)){
        const cards=e.closest('.tentStore section');if(cards)e.scrollIntoView({block:'nearest'});
        const q=e.getBoundingClientRect();if(!q.width||getComputedStyle(e).visibility==='hidden')continue;
        const label=e.getAttribute('aria-label')||e.textContent,box=[q.left,q.top,q.right,q.bottom].map(Math.round);
        if(q.left<safe.left-.6||q.top<safe.top-.6||q.right>safe.right+.6||q.bottom>safe.bottom+.6)out.push([label,'outside',box]);
        else if(document.elementFromPoint(q.x+q.width/2,q.y+q.height/2)?.closest('button')!==e)out.push([label,'covered',box]);
      }
      const s=document.querySelector('.tentStore section');if(s)s.scrollTop=0;
      return out;
    },[where,safe]);
    assert.deepEqual(wrong,[],size+' '+name);
  };
  const fits=async name=>{
    const r=await p.evaluate(safe=>{
      const rack=document.querySelector('.tentStore'),cards=rack.querySelector('section'),out=[],box=rack.getBoundingClientRect();
      for(const e of [rack,...rack.children]){const q=e.getBoundingClientRect();if(q.left<safe.left-1||q.top<safe.top-1||q.right>safe.right+1||q.bottom>safe.bottom+1||q.left<box.left-1||q.right>box.right+1||q.bottom>box.bottom+1)out.push(e.className||e.tagName);}
      for(const e of cards.querySelectorAll('strong')){const t=document.createRange();t.selectNodeContents(e);if(t.getBoundingClientRect().width>e.closest('button').clientWidth-10)out.push('tight '+e.textContent);}
      return {out,rack:rack.scrollHeight-rack.clientHeight,tall:rack.querySelector('.tentOk').offsetHeight,seen:cards.clientHeight,card:cards.firstChild.offsetHeight};
    },safe);
    assert.deepEqual(r.out,[],size+' '+name+' stays on the paper');assert(r.rack<=1,size+' '+name+' only the cards scroll');
    assert(r.tall>=40,size+' '+name+' the way back is big enough');assert(r.seen>=r.card*.8,size+' '+name+' shows a card '+JSON.stringify(r));
    await buttons(name,'.tentStore button');
  };
  // Down never stops at a card on the same row.
  const down=async name=>{
    const top=()=>p.evaluate(()=>document.querySelector('.tentStore .campSelected').getBoundingClientRect().top+document.querySelector('.tentStore section').scrollTop);
    await p.evaluate(()=>{const e=document.querySelector('.tentStore section button:enabled');e?.dispatchEvent(new PointerEvent('pointerenter'));});
    const was=await top();await p.keyboard.press('ArrowDown');assert(Math.abs(await top()-was)>8,size+' '+name+' down goes to another row');
  };
  await buttons('workshop pins','.tentRoom>div:last-child button');
  for(const [first,second] of [['Öboden','Köp möbler'],['Tillverka verktyg','Bygg möbler']]){
    await p.locator('.tentRoom button[aria-label="'+first+'"]').first().tap();await fits(first);if(process.env.SHOT)await p.screenshot({path:process.env.SHOT+'-first'+(first==='Öboden'?'shop':'bench')+'-'+width+(side||top?'n':'')+'.png'});if(first==='Öboden')await down(first);
    await p.locator('.tentStore button[aria-label="'+second+'"]').tap();await fits(second);
    // The keys: down goes to the card right below, or the last one, then back.
    const chosen=()=>p.evaluate(()=>{const s=document.querySelector('.tentStore section'),i=[...s.children].findIndex(e=>e.classList.contains('campSelected')),e=document.querySelector('.tentStore .campSelected').getBoundingClientRect(),q=s.getBoundingClientRect();
      return {i,cards:s.children.length,cols:getComputedStyle(s).gridTemplateColumns.split(' ').length,seen:i<0||e.top>=q.top-1&&e.bottom<=q.bottom+1};});
    let at=await chosen(),steps=0;assert.equal(at.i,0);
    while(at.i>=0){
      const next=Math.floor(at.i/at.cols)===Math.floor((at.cards-1)/at.cols)?-1:Math.min(at.i+at.cols,at.cards-1);
      await p.keyboard.press('ArrowDown');at=await chosen();
      assert.equal(at.i,next,size+' '+second+' one row down');assert(at.seen,size+' '+second+' the chosen card is on screen');assert(++steps<20);
    }
    await p.keyboard.press('ArrowUp');assert.equal((await chosen()).i,at.cards-1);
    await p.locator('.tentStore section button').first().tap();await buttons(second+', yes or no','.tentRoom>div:first-child button');
    await p.locator('.tentRoom button[aria-label="Tillbaka"]').tap();
    // Stand-ins for the furniture that is still to come.
    await p.evaluate(()=>{const s=document.querySelector('.tentStore section');for(let i=0;s.children.length<16;i++)s.append(s.children[i].cloneNode(true));});
    await fits(second+' with 16 cards');
    if(process.env.SHOT)await p.screenshot({path:process.env.SHOT+'-'+(first==='Öboden'?'shop':'bench')+'-'+width+(side||top?'n':'')+'.png'});
    const end=await p.evaluate(()=>{const s=document.querySelector('.tentStore section');s.scrollTop=1e5;const q=s.getBoundingClientRect(),e=s.lastChild.getBoundingClientRect();return e.bottom<=q.bottom+1;});
    assert(end,size+' the last card can be reached');
    await p.locator('.tentStore .tentOk').tap();await p.locator('.tentStore .tentOk').tap();
  }
  // The basket for sale fills the whole screen.
  await p.locator('.tentRoom button[aria-label="Öboden"]').first().tap();
  if(await p.locator('.tentStore button[aria-label="Sälj"]').count()){
    await p.locator('.tentStore button[aria-label="Sälj"]').tap();await buttons('selling','.saleRack button');
    if(process.env.SHOT)await p.screenshot({path:process.env.SHOT+'-sell-'+width+(side||top?'n':'')+'.png'});
  }else assert.fail('no selling');
  await p.keyboard.press('Escape');await p.keyboard.press('Escape');
  // At home: the toolbar, the use button, the room arrows, Möblera and placing.
  await p.keyboard.press('Escape');await p.waitForFunction(()=>!__farmTest.terrain.yard.morning.market.visit);
  await p.evaluate(()=>{const m=__farmTest.terrain.yard.morning;m.market.enter(m.plan.homes.find(h=>h.owner==='pip'));});
  await p.waitForFunction(()=>!__farmTest.terrain.yard.morning.market.visit?.entry);
  await p.evaluate(()=>__farmTest.isle().run('pip.position.set(0,.04,1.2)'));
  await p.locator('.hmUse').waitFor();await buttons('at home','.tentRoom>div:last-child button,.hmUse');
  await p.locator('.tentRoom button[aria-label="Möblera"]').tap();await p.locator('.hmUse').waitFor({state:'hidden'});await fits('Möblera');
  if(process.env.SHOT)await p.screenshot({path:process.env.SHOT+'-home-'+width+(side||top?'n':'')+'.png'});
  await down('Möblera');
  await p.locator('.tentStore button[aria-label="Husets utsida"]').tap();await buttons('Utsida','.hmFacade button');
  if(process.env.SHOT)await p.screenshot({path:process.env.SHOT+'-facade-'+width+(side||top?'n':'')+'.png'});
  await p.keyboard.press('Escape');if(!await p.locator('.tentStore button[aria-label="Soffa, placera"]').count())await p.locator('.tentRoom button[aria-label="Möblera"]').tap();
  await p.locator('.tentStore button[aria-label="Soffa, placera"]').tap();await p.locator('.tentEdit').waitFor();
  await buttons('placing','.tentEdit button');
  assert.deepEqual(errors,[]);await p.close();console.log(size,'menus passed');
}
(async()=>{
  const b=await chromium.launch({channel:process.env.PIPS_BROWSER,args:['--enable-unsafe-swiftshader']});
  try{const only=process.argv[2]==='notch'?1:0;
    for(const views of [[[390,844],[844,390],[568,320],[1024,768]],[[844,390,0,59,21],[812,375,0,47,21],[390,844,59,0,34]]].slice(only))await Promise.all(views.map(v=>run(b,v)));}
  finally{await Promise.race([b.close(),new Promise(r=>setTimeout(r,5000))]);}
})().then(()=>process.exit(0),e=>{console.error(e);process.exit(1);});
