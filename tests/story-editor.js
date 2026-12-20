// Phase 7B. Exercise real controls and feed the generated URL to the picnic replay.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('path'),fs=require('fs');
const out=path.resolve(__dirname,'../build/double-pass/author');
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await chromium.launch({channel:process.env.PIPS_BROWSER||undefined});
 try{
  const context=await browser.newContext({viewport:{width:1280,height:900}}),p=await context.newPage(),errors=[];
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  await p.goto(require('url').pathToFileURL(path.resolve(__dirname,'../tools/dialogue/editor.html')).href);
  const shot=name=>p.screenshot({path:out+'/'+name+'.png',fullPage:true});
  await shot('start');
  assert(await p.locator('#play').getAttribute('href'),await p.innerText('#result'));
  await p.fill('textarea:first-of-type','Hej, Pip!\nVill du baka med oss?');
  assert.match(await p.innerText('#result'),/Hej, Pip! Vill du baka med oss\?/);
  await p.locator('#steps button').nth(1).click();
  await p.fill('#have','1');await shot('collect');
  assert.match(await p.innerText('#result'),/1 äpple/);
  const link=await p.locator('#play').getAttribute('href');
  fs.writeFileSync(out+'/link.txt',link);
  const waiting=p.waitForEvent('download');await p.click('#export');
  const file=await (await waiting).path();
  await p.setInputFiles('#file',file);
  await p.waitForFunction(()=>document.querySelector('#library').length===2);
  assert.equal(await p.locator('#play').getAttribute('href'),link);
  await p.fill('textarea','<b>');assert.equal(await p.locator('#play').getAttribute('href'),null);
  await p.reload();assert.equal(await p.locator('#play').getAttribute('href'),link);
  await p.selectOption('#kind','event');await p.click('#create');
  await p.locator('#steps button').last().click();await shot('event');
  assert.match(await p.innerText('#result'),/Minns du snäckan/);
  await p.locator('#fields textarea').last().fill('Minns du snäckan, Pip? Jag hör vågorna än.');
  fs.writeFileSync(out+'/event.txt',await p.locator('#play').getAttribute('href'));
  await p.selectOption('#kind','talk');await p.click('#create');await p.click('#add');
  await p.fill('textarea','Hej igen, Pip!');assert.match(await p.innerText('#result'),/Hej igen/);
  await p.setViewportSize({width:390,height:844});await p.click('#previewJump');await p.waitForTimeout(200);
  await p.screenshot({path:out+'/phone-preview.png'});await p.click('#editJump');
  await p.setViewportSize({width:390,height:1800});await shot('phone');
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),390);
  await p.fill('textarea','');
  await p.click('#create');await p.fill('#title','Sparad separat');
  await p.reload();
  assert.match(await p.innerText('#library'),/Sparad separat/);
  const tab=await p.context().newPage();
  await tab.goto(p.url());
  await tab.fill('#title','Andra fliken');
  await p.fill('#title','Första fliken');
  await p.reload();
  for(const name of ['Andra fliken','Första fliken'])assert((await p.innerText('#library')).includes(name));
  await tab.close();
  await p.evaluate(()=>localStorage.setItem('pips-studio-v1:future','{"version":2}'));
  await p.reload();
  assert.match(await p.innerText('#library'),/Sparad separat/);
  assert.equal(await p.evaluate(()=>localStorage.getItem('pips-studio-v1:future')),'{"version":2}');
  await p.selectOption('#kind','quest');await p.click('#create');
  await p.locator('#steps button').nth(1).click();
  for(const kind of ['wood','stone','apple','shell']){
    await p.locator('#fields .row select').selectOption(kind);
    const amount=p.locator('#fields input[type=number]').first();
    await amount.fill('5');
    if(kind==='shell'){
      assert.equal(await p.locator('#play').getAttribute('href'),null);
      await amount.fill('4');
    }
    assert.equal(await p.locator('#result [data-item]').getAttribute('data-item'),kind);
    assert(await p.locator('#result [data-item] svg path').count());
  }
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})();
