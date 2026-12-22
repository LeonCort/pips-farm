// Reading a recipe must not grant an item or bypass the opening lesson.
const {chromium}=require('playwright'),assert=require('assert');
(async()=>{
 const browser=await chromium.launch({channel:process.env.PIPS_BROWSER,args:['--enable-unsafe-swiftshader']});
 try{
 const page=await browser.newPage({hasTouch:true,viewport:{width:390,height:844}});
 const errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
 page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.log(m.text().slice(0,200))}});
 await page.route('**/*',r=>{
 const u=new URL(r.request().url()),file=decodeURIComponent(u.pathname.slice(1));
 if(u.origin!=='http://localhost'||file.includes('..'))return r.abort();
 return r.fulfill({path:file==='test-isle.html'?'build/test-isle.html':file});
 });

 await page.addInitScript(()=>{window.__farmTest=1;localStorage.setItem('morning-look-v2-1',JSON.stringify({name:'Liv'}))});
 await page.goto('http://localhost/test-isle.html?terrain=northwest&brook=1&mill=1&quality=low&nolog=1&start=home&projection=stable&opening=landing&season=summer&days=1&angling=1');
 const boot=()=>page.locator('#boot').waitFor({state:'hidden',timeout:120000});
 await boot();
 const read=()=>page.evaluate(()=>{
   const y=__farmTest.terrain.yard;y.checkpoint(1);
   return JSON.parse(localStorage.getItem('pips-first-morning-v2')).recipes;
 });
 assert.deepEqual(await read(),{known:['net'],fresh:[]});
 assert.deepEqual(await page.evaluate(()=>{
   const book=__farmTest.terrain.yard.morning.recipeBook;
   return [book.grant('rod'),book.grant('rod'),book.grant('missing'),book.available('rod')];
 }),[true,false,false,false]);
 const pending=await read();
 assert.deepEqual(pending,{known:['net','rod'],fresh:['rod']});
 await page.reload();await boot();
 assert.deepEqual(await read(),pending);
 const tap=s=>page.locator(s).tap({timeout:30000});
 await tap('button.pack');await tap('.recipeTab');
 await tap('.recipeAccept');await tap('.recipeExit');
 assert.deepEqual(await read(),{known:pending.known,fresh:[]});
 await page.reload();await boot();
 assert.deepEqual(await read(),{known:pending.known,fresh:[]});
 const raw=await page.evaluate(()=>localStorage.getItem('pips-first-morning-v2'));
 await page.goto(page.url()+'&practice=1&recipes=1');await boot();
 await tap('button.pack');await tap('.recipeTab');
 assert.equal(await page.locator('.recipeCount').textContent(),'6 / 30');
 await tap('[data-recipe="rod.reel"]');await tap('.recipeAccept');
 assert.equal(await page.locator('.recipeCount').textContent(),'7 / 30');
 assert.equal(await page.locator('.recipeBase svg').count(),1);
 assert.equal(await page.locator('.recipeSamples span').count(),2);
 assert.equal(await page.locator('.recipeSamples .absent').count(),1);
 // The same decoration remains makeable when Pip already has one.
 assert(await page.evaluate(()=>{
   const {owned,bag,recipeBook}=__farmTest.terrain.yard.morning;
   owned.add('plant');bag.flower=2;
   const info=recipeBook.collection.inspect('plant');
   return info.ready&&!info.made&&bag.flower===2;
 }));
 await tap('.recipeMark:last-child');assert.equal(await page.locator('[data-recipe=plant]').count(),1);
 assert.equal(await page.locator('[data-recipe=plant][data-state=owned]').count(),0);
 assert.equal(await page.locator('.recipeSamples .absent').count(),0);
 // Walk every album slot, including locked cards and all demo reward types.
 await tap('.recipeMark:first-child');
 const stats=await page.evaluate(()=>{
  const game=__farmTest.terrain.yard.morning,book=game.recipeBook;
  const items=new Set(),orig=JSON.stringify([game.bag,[...game.owned]]);
  const click=s=>document.querySelector(s).click();
  let gifts=0,stops=0;
  do{
    for(const id of Array.from(document.querySelectorAll('[data-recipe]'),b=>b.dataset.recipe)){
      const card=document.querySelector('[data-recipe="'+id+'"]');
      items.add(id);
      if(!card.querySelector('svg'))throw Error('Missing picture '+id);
      card.click();
      if(!document.querySelector('.recipeVeil').hidden){
        click('.recipeAccept');gifts++;
      }
      if(!document.querySelector('.recipeHero svg'))throw Error('Missing detail '+id);
      if(document.querySelector('.recipeBook').innerHTML.includes('undefined'))throw Error('Bad content '+id);
    }
    if(document.querySelector('.recipeNext').disabled)break;
    click('.recipeNext');
  }while(++stops<12);
  return [items.size,gifts,book.collection.pending,orig===JSON.stringify([game.bag,[...game.owned]]),book.save().sources.length];
 });
 assert.deepEqual(stats,[30,5,0,true,6]);
 await tap('.recipePrev');await page.keyboard.press('Escape');
 assert(await page.locator('.recipeShade').isHidden());
 assert.equal(await page.evaluate(()=>localStorage.getItem('pips-first-morning-v2')),raw);
 assert.deepEqual(errors,[]);
 console.log('Story journal kept a recipe through suspension and remembered reading it');
 }finally{await browser.close();}
})();
