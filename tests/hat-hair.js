// Leon's fitted hair review. Sample the live rig at matched angles, holding
// the idle clock still. Columns are cuts, rows are hats and the bare head.
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),dir=path.join(root,'build/double-pass');
const label=process.argv[2]||'hair',previous=process.argv.includes('previous');
(async()=>{
  fs.mkdirSync(dir,{recursive:true});
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:1024,height:768},hasTouch:true,reducedMotion:'reduce'});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('http://localhost/**',r=>{
      const file=new URL(r.request().url()).pathname.slice(1);
      if(file==='mirror.html'){
        const source=fs.readFileSync(path.join(root,'build/test-isle.html'),'utf8');
        const src=source.replace('    function finish(){\n      acting?.start',`
    window.hats=(turn,previous,icon)=>{
      const sheet=document.createElement('canvas'),ctx=sheet.getContext('2d');
      const w=198,h=180;
      sheet.width=5*w;sheet.height=5*h;
      motion.Idle.apply(0,1);actor.position.y=actor.rotation.z=0;face.offset.set(0,0);
      for(let row=0;row<5;row++)for(let cut=1;cut<=5;cut++){
        look.cut=previous&&row===4?0:cut;look.hair=2;
        const id=row===4?'hat-3-0':'hat-'+(row-1)+'-1';
        look.clothes=row&&!(previous&&row===4)?{hat:{id}}:{};
        style(look.cut);tint();paint();dress();
        if(icon&&row===4){
          actor.traverse(o=>{if(o.isMesh&&!/^(Beanie|Pompom)/.test(o.name))o.visible=false;});
          contact.visible=false;scene.background=new T.Color('#f5fcf5');
          draw(180,180,.39,1.31,.2);
          return canvas.toDataURL('image/webp',.94);
        }
        draw(w,h,.515,1.14,turn);
        ctx.drawImage(canvas,(cut-1)*w,row*h,w,h);
      }
      return sheet.toDataURL();
    };
    function finish(){
      acting?.start`);
        assert(src.includes('window.hats='));
        return r.fulfill({body:src,contentType:'text/html'});
      }
      if(file.includes('..'))return r.abort();
      return r.fulfill({path:path.join(root,file)});
    });
    await page.goto('http://localhost/mirror.html?terrain=northwest&brook=1&mill=1&quality=ultra&nolog=1&start=home&practice=1&projection=stable&opening=landing&season=summer&days=1&fitting=1'+(previous?'&hatHair=previous':''));
    const m=page.locator('#morningMirror');
    await m.waitFor({timeout:90000});
    const tap=name=>m.getByRole('button',{name,exact:true}).tap();
    await tap('Hattar');await tap('Solhatt 2');
    for(const width of [1024,320]){
      await page.setViewportSize(width===320?{width,height:568}:{width,height:768});
      await page.waitForTimeout(500);
      await page.screenshot({path:path.join(dir,label+'-'+width+'.png')});
    }
    for(const [name,turn] of [['front',.15],['side',1.45],['back',3.14],['icon',0]]){
      if(name==='icon'&&!process.argv.includes('icon'))continue;
      const data=await page.evaluate(a=>window.hats(...a),[turn,previous,name==='icon']);
      fs.writeFileSync(name==='icon'?path.join(root,'assets/isle/wardrobe/beanie.webp'):path.join(dir,label+'-'+name+'.png'),Buffer.from(data.split(',')[1],'base64'));
    }
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
