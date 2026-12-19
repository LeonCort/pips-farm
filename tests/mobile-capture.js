// Mobile performance pass: same movement and simulation time for every capture.
const {chromium}=require('playwright'),path=require('path'),fs=require('fs');
const out=path.resolve('build/double-pass',process.argv[2]);
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const b=await chromium.launch({channel:process.env.PIPS_BROWSER||undefined,args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 try{
 for(const id of process.argv.slice(3).length?process.argv.slice(3):['morning','bay','rain']){
 const bay=id==='bay',rain=id==='rain'||id==='drizzle',errors=[];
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
   window.requestAnimationFrame=fn=>fn.name==='frameLab'?(window.mobileFrame=now=>{window.drawStats={calls:0,triangles:0,post:0};fn(now);},1):raf(fn);
 });
 // Count submitted triangles across all passes, including instanced draws.
 // The optional count-only run skips rasterization and never produces images.
 const countsOnly=!!process.env.PIPS_COUNTS_ONLY;
 await p.addInitScript(skip=>{
   window.drawStats={calls:0,triangles:0,post:0};
   for(const C of [window.WebGLRenderingContext,window.WebGL2RenderingContext]){
     if(!C)continue;
     for(const key of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){
       const draw=C.prototype[key];
       if(!draw)continue;
       C.prototype[key]=function(...args){
         drawStats.calls++;
         if(args[0]===this.TRIANGLES){
           const n=key.includes('Arrays')?args[2]:args[1];
           // Fullscreen effects render one plane into a depth-disabled target.
           if(n===6&&!this.isEnabled(this.DEPTH_TEST)&&!key.endsWith('Instanced'))drawStats.post++;
           drawStats.triangles+=n*(key.endsWith('Instanced')?args.at(-1):1)/3;
         }
         if(!skip)return draw.apply(this,args);
       };
     }
   }
 },countsOnly);
 const url='http://localhost/test-isle.html?'+(process.env.PIPS_PREVIOUS?'mobileLight=previous&':'')+'terrain=northwest&brook=1&mill=1&quality=ultra&nolog=1&start=home&projection=stable&'+(bay?'mode=westbay&slot=1':'practice=1&opening=landing&season=summer&days=1'+(id==='drizzle'?'&rain=light':rain?'&rain=1':''));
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
 // The left shoulder of the West Bay ramp separates from the upper path.
 // Test the real follower at each approach, then wait for it to settle.
 if(bay&&process.env.PIPS_LEDGE){
   console.log('West Bay ledge',await p.evaluate(()=>{
     const t=__farmTest.terrain,m=t.meadow,p=__pip.position,q=__farmTest.isle().run('dog.g.position');
     let worst=0;
     for(const hz of [60,120])for(const x of [.2,.35,.47,.6,.8,2.7]){
       t.home();t.held.clear();p.set(x,m.field.at(x,28.2),28.2);
       q.set(x,m.field.at(x,28.9),28.9);t.goal.copy(p);
       for(let i=0;i<5;i++)mobileFrame(clock+=1000/hz);
       t.held.add('w');
       for(let i=0;i<10*hz;i++){
         if(i===5*hz)t.held.clear();
         const u=q.x,v=q.z;
         mobileFrame(clock+=1000/hz);
         worst=Math.max(worst,Math.hypot(p.x-q.x,p.z-q.z));
         if(Math.hypot(q.x-u,q.z-v)>5.21/hz)throw Error('Ledge jump');
       }
       if(worst>2||Math.hypot(p.x-q.x,p.z-q.z)>1.3||p.z>=27)throw Error('Ledge follow failed at '+x+' / '+hz);
     }
     return worst;
   }));
   if(errors.length)throw Error(errors.join('\n'));
   await p.close();continue;
 }
 if(process.env.PIPS_PUP_WALK){
   const hz=Number(process.env.PIPS_PUP_WALK);
   const shore=!!process.env.PIPS_SHORE;
   const stress=!!process.env.PIPS_STRESS;
   const timing=process.env.PIPS_TIMING||'steady';
   const report=await p.evaluate(({hz,shore,stress,timing})=>{
     const t=__farmTest.terrain,q=__farmTest.isle().run('dog.g.position'),p=__pip.position,m=t.meadow;
     if(shore && m.world.brook?.deck){
       // Feed the real bridge footprints to the follower independently of
       // the current quest and its locked paths.
       const b=m.world.brook,step=__farmTest.isle().run('terrainPupStep');
       const start=b.cz-b.half-2,actor=new THREE.Vector3(b.cx,m.field.at(b.cx,start),start);
       const dog=actor.clone(),lead=actor.clone();
       dog.x-=.84;
       let deck=false;
       for(let i=1;i<=3*hz;i++){
         const z=start+i*3.6/hz,x=dog.x,prev=dog.z;
         actor.set(b.cx,b.deck(b.cx,z)?b.height(z):m.field.at(b.cx,z),z);
         lead.z=z+.9;
         step(m,dog,actor,lead,1/hz,[]);
         if(Math.hypot(dog.x-x,dog.z-prev)>5.21/hz)throw Error('Bridge jump');
         if(m.support.layer(dog)==='deck')deck=true;
       }
       if(!deck||dog.z<b.cz+b.half+1)throw Error('Bridge crossing stalled');
     }
     const samples=[],dog=__farmTest.isle().run('dog.g');
     let still=0,clockSeed=99;
     // Keep frame drops independent of the movement seed.
     const jitter=()=>((clockSeed=Math.imul(clockSeed,1664525)+1013904223>>>0)/4294967296);
     const mixed=[1/120,1/60,1/30,1/20];
     // The coastal route deliberately enters shallow water and returns to land.
     const route=shore?'sswwwwdsaasw':'wasdws';
     // Repeat the long diagonal walk that exposed the original shoreline snap.
     let seed=7;
     const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
     const pick=()=>'wasd'[Math.floor(random()*4)];
     for(let leg=0;leg<(stress?90:route.length);leg++){
       const key=stress?('wsa'[leg]||pick()):route[leg];
       t.held.add(key);
       if(stress&&random()<.35)t.held.add(pick());
       const duration=stress ? .8+2*random() : 1.36,frames=Math.round(duration*hz);
       let time=0,dx=0,dz=0,turn=0,reversals=0,wobbles=0,speed=0,shuffling=0;
       let startX=q.x,startZ=q.z,startTime=0;
       let maxGap=0,stall=0,peak=0,close=0,overlap=0,blocked=0,wet=0,off=0;
       for(let i=0;timing==='steady'?i<frames:time<duration;i++){
         const x=q.x,z=q.z,px=p.x,pz=p.z,yaw=dog.rotation.y;
         const dt=timing==='mix'?mixed[Math.floor(jitter()*4)]:(timing==='drop'&&jitter()<.05?2:1)/hz;
         time+=dt;
         mobileFrame(clock+=1000*dt);
         if(stress&&!t.held.size)t.held.add(key);
         const step=Math.hypot(q.x-x,q.z-z),gap=Math.hypot(p.x-q.x,p.z-q.z);
         peak=Math.max(peak,step);
         speed=Math.max(speed,step/dt);
         if(step>.002){
           const u=(q.x-x)/step,v=(q.z-z)/step;
           if(dx*u+dz*v<-.5)reversals++;
           dx=u;dz=v;
         }
         const delta=dog.rotation.y-yaw,angle=Math.atan2(Math.sin(delta),Math.cos(delta));
         if(Math.abs(angle)>.035){if(angle*turn<0)wobbles++;turn=angle;}
         if(time-startTime>=.25){
           if(gap>1.3&&Math.hypot(q.x-startX,q.z-startZ)<.05)shuffling++;
           startX=q.x;startZ=q.z;startTime=time;
         }
         maxGap=Math.max(maxGap,gap);
         if(step>1e-5||gap<=1.3)still=0;
         else if(Math.hypot(p.x-px,p.z-pz)>.001)still+=dt;
         stall=Math.max(stall,still);
         if(gap<.5)close++;
         if(Math.abs(p.x-q.x)<.45)overlap++;
         if(m.support.blocked(q,q.x,q.z))blocked++;
         if(m.support.water(q.x,q.z)>q.y+.02)wet++;
         if(Math.abs(m.field.at(q.x,q.z)-q.y)>.03)off++;
       }
       t.held.clear();samples.push({key,maxGap,stall,peak,speed,reversals,wobbles,shuffling,close,overlap,blocked,wet,off});
       if(stress)for(let j=0;j<4;j++)mobileFrame(clock+=(timing==='steady'?1000/hz:16.67));
     }
     return samples;
   },{hz,shore,stress,timing});
   console.log(id,hz,JSON.stringify(report));
   if(errors.length)throw Error(errors.join('\n'));
   if(!process.env.PIPS_PREVIOUS){
     if(report.some(r=>r.maxGap>4||r.stall>.25||r.blocked||(!shore&&!stress&&(r.wet||r.off))||r.speed>5.21))throw Error('Unsafe companion step');
     // Count repeated changes within a single leg, away from planned turns.
     if(stress&&report.some(r=>r.shuffling||r.reversals>10||r.wobbles>15))throw Error('Companion oscillation');
     if(shore&&(!report.some(r=>r.wet)||report.at(-1).wet||report.at(-1).off))throw Error('Missing shoreline crossing or return');
   }
   await p.close();continue;
 }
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
   console.log(id,step,await p.evaluate(()=>{
     return {...drawStats,light:__fx.u.uRays.value,bloom:__fx.u.uBloom.value};
   }));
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
