// Mobile performance pass: same movement and simulation time for every capture.
const {chromium}=require('playwright'),path=require('path'),fs=require('fs');
const out=path.resolve('build/double-pass',process.argv[2]);
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const b=await chromium.launch({args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 try{
 for(const id of process.argv.slice(3).length?process.argv.slice(3):['morning','bay','rain']){
 const bay=id==='bay',rain=id==='rain',errors=[];
 const p=await b.newPage({viewport:rain?{width:480,height:850}:{width:1024,height:768}});
 p.on('pageerror',e=>errors.push(e.message));
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 p.on('requestfailed',r=>errors.push(r.url()));
 await p.route('**/*',r=>{
   const u=new URL(r.request().url()),f=decodeURIComponent(u.pathname.slice(1));
   if(u.origin!=='http://localhost'||f.includes('..'))return r.abort();
   // Object counts change between builds. Isolate Three r128's UUID random
   // stream in the test response so it cannot change the weather sequence.
   if(f==='three.min.js'){
     const src=fs.readFileSync(f,'utf8'),draw='4294967295*Math.random()';
     if(src.split(draw).length!==5)throw Error('Three UUID generator changed');
     return r.fulfill({contentType:'application/javascript',body:src.replaceAll(draw,'4294967295*window.captureUUID()')});
   }
   return r.fulfill({path:path.resolve(f==='test-isle.html'?'build':'',f)});
 });
 await p.addInitScript(()=>{
   window.__farmTest=1;
   const stream=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
   Math.random=stream(42);window.captureUUID=stream(57);
   const raf=requestAnimationFrame;
   window.requestAnimationFrame=fn=>fn.name==='frameLab'?(window.mobileFrame=now=>{window.drawStats={calls:0,triangles:0};fn(now);},1):raf(fn);
 });
 // Count submitted triangles across all passes, including instanced draws.
 // The optional count-only run skips rasterization and never produces images.
 const countsOnly=!!process.env.PIPS_COUNTS_ONLY;
 await p.addInitScript(skip=>{
   window.drawStats={calls:0,triangles:0};
   for(const C of [window.WebGLRenderingContext,window.WebGL2RenderingContext]){
     if(!C)continue;
     for(const key of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){
       const draw=C.prototype[key];
       if(!draw)continue;
       C.prototype[key]=function(...args){
         drawStats.calls++;
         if(args[0]===this.TRIANGLES){
           const n=key.includes('Arrays')?args[2]:args[1];
           drawStats.triangles+=n*(key.endsWith('Instanced')?args.at(-1):1)/3;
         }
         if(!skip)return draw.apply(this,args);
       };
     }
   }
 },countsOnly);
 const url='http://localhost/test-isle.html?terrain=northwest&brook=1&mill=1&quality=ultra&nolog=1&start=home&projection=stable&'+(bay?'mode=westbay&slot=1':'practice=1&opening=landing&season=summer&days=1'+(rain?'&rain=1':''));
 await p.goto(url,{timeout:120000});
 await p.waitForFunction(()=>!!window.mobileFrame,null,{timeout:120000});
 if(process.env.PIPS_GRASS_BENCH){
   // Time the real heightfield and root cache without SwiftShader or screenshots.
   console.log(id,await p.evaluate(()=>{
     const patch=__farmTest.terrain.patch,point=new THREE.Vector3(),times=[];
     const start=performance.now();
     let instances=0;
     for(let i=0;i<600;i++){
       const t=i*.036;
       point.set(8*Math.sin(t),0,13+10*Math.cos(t));
       const before=performance.now();
       patch.frame(point,point,t,false);
       times.push(performance.now()-before);
       instances+=patch.mesh.geometry.instanceCount;
     }
     const total=performance.now()-start;
     times.sort((a,b)=>a-b);
     return {instances,total,p50:times[300],p95:times[570],p99:times[594]};
   }));
   if(errors.length)throw Error(errors.join('\n'));
   await p.close();continue;
 }
 console.log(id,await p.evaluate(()=>{
   window.clock=performance.now()+100;
   for(let i=0;i<4;i++)mobileFrame(clock+=51);
   return performance.getEntriesByType('resource').map(e=>e.name.split('/').pop()).filter(s=>/glb|bin$/.test(s));
 }));
 await p.locator('#boot').waitFor({state:'hidden',timeout:120000});
 if(rain)await p.evaluate(()=>{
   window.mobileReads=0;
   const measured=document.querySelectorAll('.outdoorTop,.speech.greet');
   if(measured.length!==2)throw Error('Missing opening banner or greeting');
   for(const node of measured){
     for(const key of ['offsetWidth','offsetHeight','offsetTop']){
       const get=Object.getOwnPropertyDescriptor(HTMLElement.prototype,key).get;
       Object.defineProperty(node,key,{get(){window.mobileReads++;return get.call(this)}});
     }
   }
 });
 for(const step of [0,6,12]){
   if(step)await p.evaluate(()=>{
     const t=__farmTest.terrain;t.held.add('w');
     for(let i=0;i<6;i++)mobileFrame(clock+=51);
     t.held.clear();
   });
   if(rain&&step===6)await p.evaluate(()=>{window.mobileReads=0});
   if(rain&&step===12){
     const reads=await p.evaluate(()=>window.mobileReads);
     console.log('Portrait banner and greeting layout reads over six steady frames',reads);
     if(reads)throw Error('Repeated layout measurements');
   }
   console.log(id,step,await p.evaluate(()=>drawStats));
   if(!countsOnly)await p.screenshot({path:path.join(out,id+step+'.png'),animations:'disabled',timeout:150000});
 }
 if(rain&&countsOnly){
   for(const [width,height] of [[844,390],[375,812],[480,850]]){
     await p.setViewportSize({width,height});
     await p.evaluate(()=>{
       mobileFrame(clock+=51);
       const banner=document.querySelector('.outdoorTop').getBoundingClientRect();
       const bubble=document.querySelector('.speech.greet').getBoundingClientRect();
       if(bubble.top<banner.bottom&&bubble.left<banner.right)throw Error('Greeting overlaps banner on rotation');
       if(bubble.left<0||bubble.right>innerWidth||bubble.bottom>innerHeight)throw Error('Greeting offscreen');
     });
   }
   console.log('Rotated greeting passed');
 }
 if(errors.length)throw Error(errors.join('\n'));
 await p.close();
 }
 }finally{await b.close()}
})()
