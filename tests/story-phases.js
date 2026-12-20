// Phase 7D. Exercise optional reply fields, preview, recovery and legacy exports.
const {chromium}=require('playwright'),path=require('path'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:process.env.PIPS_BROWSER||undefined});
 try{
  for(const width of [1280,375]){
   const p=await browser.newPage({viewport:{width,height:width===375?812:900}});
   const errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   await p.goto(require('url').pathToFileURL(path.resolve(__dirname,'../tools/dialogue/editor.html')).href);
   const collect=()=>p.locator('#steps button').nth(1).click();
   const amount=p.locator('#fields input[type=number]').first();
   const draft=async()=>JSON.parse(decodeURIComponent(new URL(await p.getAttribute('#play','href')).hash.slice(1)));
   await collect();await amount.fill('5');
   const original=await draft();
   const lines={start:'Jag har mjöl och smör. Kan du hitta {kvar}?',partial:'Så fina! Med {kvar} till räcker pajen åt alla.',last:'Jag sparade en plats i mitten för {kvar}.'};
   const field=k=>p.locator('[data-phase='+k+'] textarea').first();
   const toggle=k=>p.locator('[data-phase='+k+'] summary').click();
   for(const [k,line] of Object.entries(lines)){
    await toggle(k);await field(k).fill(line);
    assert.equal(await p.inputValue('#have'),{start:'0',partial:'1',last:'4'}[k]);
    await toggle(k);
   }
   assert.equal((await draft()).version,2);
   await p.reload();await collect();
   for(const [n,k] of [[0,'start'],[3,'partial'],[4,'last']]){
    await p.fill('#have',String(n));
    const text=await p.innerText('#result'),left=(5-n)+(n===4?' äpple':' äpplen');
    assert(text.includes(lines[k].replace('{kvar}',left)));
    assert(text.includes(original.replies.east.replace('{kvar}',left)));
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await p.screenshot({path:'build/double-pass/7d-after/'+width+'-'+n+'.png',fullPage:true});
   }
   await amount.fill('2');
   await p.click('#checks summary');
   await p.getByRole('button',{name:/En bit på väg.*Visas inte/}).click();
   assert.equal(await field('partial').inputValue(),lines.partial);
   await field('partial').fill('Oj!');
   assert.equal(await p.getAttribute('#play','href'),null);
   await field('partial').fill('');
   for(const k of ['start','last']){await toggle(k);await field(k).fill('')}
   await amount.fill('5');
   assert.deepEqual(await draft(),original);
   assert.deepEqual(errors,[]);
   await p.close();
  }
  console.log('Progress previews, fallback and round trips passed');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
