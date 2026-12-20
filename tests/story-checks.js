// Phase 7C. Exercise the writing checks through the same controls as authors.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('path');
(async()=>{
 const browser=await chromium.launch({channel:process.env.PIPS_BROWSER||undefined});
 try{
  const p=await browser.newPage({viewport:{width:1280,height:900}}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.goto(require('url').pathToFileURL(path.resolve(__dirname,'../tools/dialogue/editor.html')).href);
  const notes=p.locator('#notes button'),lines=p.locator('#fields > label textarea'),link=()=>p.getAttribute('#play','href');
  const shot=name=>p.screenshot({path:'build/double-pass/checks-after/'+name+'.png',fullPage:true});
  await shot('start');
  const draft=async()=>JSON.parse(decodeURIComponent(new URL(await link()).hash.slice(1)));
  assert(await p.evaluate(d=>{
    const c=islandDraft(d),snapshot=JSON.stringify(c);
    if(!islandRehearse(c)||JSON.stringify(c)!==snapshot)return false;
    c.sample.steps[d.after+1].take[d.item]++;
    return !islandRehearse(c);
  },await draft()));
  assert.equal(await notes.count(),0);
  await p.locator('#steps button').nth(1).click();
  await p.locator('#fields input[type=number]').first().fill('5');
  for(const field of (await lines.all()).slice(1))await field.fill('Vi behöver {kvar}!');
  await p.click('#checks summary');
  await shot('mismatch');
  assert.match(await p.innerText('#notes'),/5 äpplen/);
  assert(await notes.count()>=4);
  const valid=await link();
  assert(valid);
  await lines.last().fill('');
  await shot('missing');
  assert.equal(await link(),null);
  assert(await p.isDisabled('#export'));
  await notes.first().click();
  assert(await lines.last().evaluate(n=>n===document.activeElement));
  await p.reload();
  assert.equal(await link(),valid);
  await p.click('#checks summary');
  await notes.first().click();
  assert(await lines.nth(1).evaluate(n=>n===document.activeElement));
  await p.setViewportSize({width:375,height:812});
  await shot('phone');
  assert(await notes.evaluateAll(rows=>rows.every(b=>b.scrollWidth<=b.clientWidth)));
  await lines.first().fill('Jag heter Rut. Kvack!');
  assert.match(await p.innerText('#notes'),/Stämmer namnet/);
  assert.match(await p.innerText('#notes'),/Kvack brukar/);
  assert(await link());
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  for(const type of ['talk','event']){
    await p.selectOption('#kind',type);await p.click('#create');
    assert(await link());assert.equal(await notes.count(),0);
    if(type==='event'){
      assert(await p.evaluate(d=>{
        const c=islandDraft(d);
        delete c.sample.voices[d.event.friend].memories[d.event.id];
        return !islandRehearse(c);
      },await draft()));
      await p.locator('#fields select').nth(1).selectOption('wood');
      assert.match(await p.innerText('#notes'),/Festens fynd är gren/);
      await p.locator('#fields select').nth(1).selectOption('shell');
    }
    await lines.first().fill('');await lines.last().fill('');
    assert.equal(await notes.count(),2);
    await notes.first().click();assert(await lines.first().evaluate(n=>n===document.activeElement));
  }
  assert.deepEqual(errors,[]);
  console.log('Narrative checks, field navigation and save isolation passed');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
