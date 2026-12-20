// Leon's wardrobe acting rehearsal. Seek the actual renderer from the test
// bundle only. Keep the live game free of capture controls and test clocks.
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),dir=path.join(root,'build/double-pass');
const label=process.argv[2]||'mirror',previous=process.argv.includes('previous'),reduced=process.argv.includes('reduce');
(async()=>{
  fs.mkdirSync(dir,{recursive:true});
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  try{
    const page=await browser.newPage({viewport:{width:1024,height:768},hasTouch:true,reducedMotion:reduced?'reduce':'no-preference'});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    const key='morning-look-v1-practice';
    await page.addInitScript(k=>localStorage.setItem(k,'{"name":"Ella"}'),key);
    await page.route('http://localhost/**',r=>{
      const file=new URL(r.request().url()).pathname.slice(1);
      if(file==='mirror.html'){
        const html=fs.readFileSync(path.join(root,'build/test-isle.html'),'utf8');
        // Stop after the actual creator returns, before building the island.
        // tests/creator.js exercises the complete handoff and named greeting.
        const enter='await morningCreator(asset.outfit,new URLSearchParams(location.search));';
        assert(html.includes(enter));
        const src=html.replace(enter,enter+'window.mirrorClosed=true;await new Promise(()=>{});').replace('    function tick(now){\n      if(guide)',`
    window.seekFitting=ms=>{
      cancelAnimationFrame(frame);
      tick(guide.picked+ms);
      cancelAnimationFrame(frame);
      const point=k=>bones[k].getWorldPosition(new T.Vector3()).toArray();
      return {foot:point('Ankle.R'),support:point('Ankle.L'),head:bones.Skull.rotation.x,
        angle:bones['Ankle.R'].rotation.y,face:face.offset.toArray(),calls:renderer.info.render.calls};
    };
    function tick(now){
      if(guide)`).replace('const t=now*.001;\n      motion.Idle.apply','const t=1;\n      motion.Idle.apply');
        assert(src.includes('window.seekFitting='));
        return r.fulfill({body:src,contentType:'text/html'});
      }
      if(file.includes('..'))return r.abort();
      return r.fulfill({path:path.join(root,file)});
    });
    const url='http://localhost/mirror.html?terrain=northwest&brook=1&mill=1&quality=ultra&nolog=1&start=home&practice=1&projection=stable&opening=landing&season=summer&days=1&fitting=1';
    await page.goto(url+(previous?'&fittingMotion=previous':''));
    const m=page.locator('#morningMirror');
    await m.waitFor({timeout:90000});
    const tap=selector=>m.locator(selector).tap({timeout:60000});
    const tabs={top:'Tröjor',blouse:'Blusar',coat:'Jackor',legs:'Byxor och kjolar',shoes:'Skor',hat:'Hattar',specs:'Glasögon'};
    const tab=type=>tap('nav [aria-label="'+tabs[type]+'"]');
    const seek=ms=>page.evaluate(ms=>window.seekFitting(ms),ms);
    const shot=async(id,ms)=>{
      const state=await seek(ms);
      await page.screenshot({path:path.join(dir,label+'-'+id+'.png')});
      return state;
    };
    const idle=await seek(2000);
    for(const [type,id,peak] of [['shoes','shoes-2-1',770],['legs','legs-1-2',710],['blouse','blouse-0-4',450],
      ['top','top-0-0',430],['coat','coat-1-2',510],['hat','hat-0-1',480],['specs','specs-2-2',560]]){
      await tab(type);
      await tap('[data-item="'+id+'"]');
      const times=type==='shoes'?[190,530,770,1090,1520]:[peak,Math.round(peak*1.5)];
      for(const ms of times){
        const s=await shot(type+ms,ms);
        if(type==='shoes'){
          console.log(ms,JSON.stringify(s,(k,v)=>typeof v==='number'?+v.toFixed(3):v));
          if(!previous&&!reduced){
            assert(Math.hypot(...s.support.map((x,i)=>x-idle.support[i]))<.001);
            assert(s.foot[0]-s.support[0]>.195);
          }
          if(ms===770&&!previous&&!reduced){
            assert(s.foot[1]>idle.foot[1]+.07);
            assert(s.head>idle.head+.25);
            assert(s.angle>idle.angle+.25);
          }
          if(ms===1520||reduced)assert.deepEqual(s.foot,idle.foot);
        }
      }
      await seek(2000);
    }
    await tap('.nothing');await shot('off',510);
    await page.setViewportSize({width:390,height:844});
    await tab('shoes');await tap('[data-item="shoes-0-0"]');
    const lift=await shot('phone',770);
    if(!previous&&!reduced){
      // A bent knee must stay inside the skirt. A quick swap starts
      // exactly where the previous shoe left off.
      assert(lift.foot[1]>idle.foot[1]+.025&&lift.foot[1]<idle.foot[1]+.09);
      await tap('[data-item="shoes-0-4"]');
      const swap=await seek(0);
      assert(Math.hypot(...swap.foot.map((x,i)=>x-lift.foot[i]))<.001);
    }
    await tap('[data-item="shoes-1-2"]');await seek(290);
    await tab('top');assert.deepEqual((await seek(280)).foot,idle.foot);
    await tap('[data-item="top-2-2"]');await seek(410);
    // Test the handoff before the entire landing is loaded.
    await tap('footer button:last-child');await m.waitFor({state:'detached'});
    await page.waitForFunction(()=>window.mirrorClosed);
    assert.equal(await page.evaluate(k=>localStorage.getItem(k),key),'{"name":"Ella"}');
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
