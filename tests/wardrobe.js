// Leon's wardrobe review. Capture every fitted SKU in the actual mirror
// renderer, with deterministic pose and zoom. Instrument only the test page.
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),dir=path.join(root,'build/double-pass');
(async()=>{
  fs.mkdirSync(dir,{recursive:true});
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:844,height:390},hasTouch:true});
    const errors=[];
    page.on('pageerror',e=>{errors.push(e.message);console.error(e);});
    await page.route('**/*',route=>{
      const file=new URL(route.request().url()).pathname.slice(1);
      if(file==='test-isle.html'){
        const body=fs.readFileSync(path.join(root,'build',file),'utf8').replace('let thumbs=pictures();',`
          window.fitting=(type,turn,icons)=>{
            const sheet=document.createElement('canvas'),ctx=sheet.getContext('2d');
            const w=icons?144:208,h=icons?144:184;
            sheet.width=5*w;sheet.height=3*h;
            motion.Idle.apply(0,1);actor.position.y=0;actor.rotation.z=0;
            parts.get('Face').material.map.offset.x=0;
            if(turn>1)motion.Run.apply(.24,1);
            const [zoom,y]=({hat:[.45,1.27],specs:[.34,1.09],shoes:[.25,.18],legs:[.31,.27]})[type]||[.37,.625];
            for(const item of closetCatalog.filter(v=>v.type===type)){
              look.clothes={};closetSelect(look,type,item);dress();
              if(icons){
                const hidden=[],restore=[];contact.visible=false;
                // Clip skin, trousers and boots out of the product pictures.
                function crop(o,test){
                  const g=o.geometry,idx=g.index,uv=g.attributes.uv,keep=[];
                  for(let i=0;i<idx.count;i+=3){
                    const a=idx.getX(i),b=idx.getX(i+1),c=idx.getX(i+2);
                    if(test((uv.getY(a)+uv.getY(b)+uv.getY(c))/3))keep.push(a,b,c);
                  }
                  g.setIndex(keep);restore.push(()=>g.setIndex(idx));
                }
                actor.traverse(o=>{
                  if(!o.isMesh||!o.visible)return;
                  if(o.name==='Jacket'&&['coat','top','blouse'].includes(type)){
                    if(type==='top'&&!item.cut)crop(o,v=>v<.727);
                    return;
                  }
                  if(o.name.startsWith('closet-'))return;
                  if(type==='legs'&&!item.cut&&o.name==='Jeans')return;
                  if(o.name.startsWith('Leg.')){
                    if(type==='shoes'){crop(o,v=>v>=[.75,.7,.574][item.cut]);return;}
                    if(type==='legs'){crop(o,v=>v<.73&&(!item.cut||v>.24));return;}
                  }
                  if(o.material.visible){o.material.visible=false;hidden.push(o.material);}
                });
                const [z,c]=({hat:[.49,1.22],specs:[.318,1.04],shoes:[.25,.102],legs:[.35,.298]})[type]||[.416,.63];
                // A cool, light backing keeps pale hats and yellow shoes distinct.
                const background=scene.background;
                scene.background=new T.Color('#f5fcf5');
                draw(288,288,z,c,turn);
                scene.background=background;
                contact.visible=true;hidden.forEach(m=>m.visible=true);restore.forEach(fn=>fn());
              }else draw(416,368,zoom,y,turn);
              ctx.drawImage(canvas,w*item.print,h*item.cut,w,h);
            }
            return icons?sheet.toDataURL('image/webp',.94):sheet.toDataURL();
          };
          let thumbs=pictures();`);
        return route.fulfill({body,contentType:'text/html'});
      }
      if(file.includes('..')||!/^(version.json|three.min.js|(assets|audio)\/.*)$/.test(file))return route.abort();
      return route.fulfill({path:path.join(root,file)});
    });
    await page.goto('http://localhost/test-isle.html?terrain=northwest&brook=1&mill=1&quality=ultra&nolog=1&start=home&practice=1&projection=stable&opening=landing&season=summer&days=1&creator=1&mirror=previous&wardrobe=1');
    await page.waitForFunction(()=>window.fitting!==undefined,null,{timeout:90000});
    const snap=id=>page.screenshot({path:path.join(dir,process.argv[2]+'-'+id+'.png')});
    await snap('rack');
    if(!process.argv.includes('icons')){
      const ids=await page.locator('#morningMirror').evaluate(el=>{
        const seen=[];
        const tap=label=>el.querySelector('[aria-label="'+label+'"]').click();
        const labels=[...el.querySelectorAll('.rack button')].map(b=>b.ariaLabel);
        for(const label of labels){
          tap(label);
          for(let i=0;i<5;i++){
            const row=[...el.querySelectorAll('[data-item]')];
            if(row.length!==3)throw Error(label);
            for(const b of row)seen.push(b.dataset.item);
            tap('Nästa sida');
          }
          tap('Tillbaka');
        }
        return seen;
      });
      assert.equal(ids.length,105);assert.equal(new Set(ids).size,105);
      await page.locator('[aria-label="Tröjor"]').tap();
      await page.evaluate(()=>Promise.all(performance.getEntriesByType('resource').filter(e=>e.name.endsWith('.webp')).map(e=>{
        const i=new Image();i.src=e.name;return i.decode();
      })));
      await snap('rail');
    }
    for(const type of ['top','blouse','coat','legs','shoes','hat','specs']){
      if(process.env.WARDROBE_ONLY&&!process.env.WARDROBE_ONLY.split(',').includes(type))continue;
      const data=await page.evaluate(([k,a])=>window.fitting(k,a),[type,Number(process.argv[3])||(type==='shoes'?.61:.18)]);
      fs.writeFileSync(path.join(dir,process.argv[2]+'-'+type+'.png'),Buffer.from(data.split(',')[1],'base64'));
      if(process.argv.includes('icons')){
        const folder=path.join(root,'assets/isle/wardrobe');fs.mkdirSync(folder,{recursive:true});
        const art=await page.evaluate(k=>window.fitting(k,k==='shoes'?.61:.15,true),type);
        fs.writeFileSync(path.join(folder,type+'.webp'),Buffer.from(art.split(',')[1],'base64'));
      }
      console.log(type);
    }
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
