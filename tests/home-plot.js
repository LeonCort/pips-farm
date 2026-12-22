// The reserved home plots, from the first drawing on the grass to the last
// room. Prepare the journals with
// PIPS_MORNING_FIXTURE=build/plot/morning.json node tests/island-coverage.js low brook full mill opening landing days
// Run with PIPS_BROWSER=chrome node tests/home-plot.js [place|grow|saves|trees|beds|apples|mail|night|snow].
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs');
const only=process.argv[2],key='pips-first-morning-v2';
const read=n=>JSON.parse(fs.readFileSync('build/plot/morning.json'+n));
(async()=>{
 const b=await chromium.launch({channel:process.env.PIPS_BROWSER,args:['--enable-unsafe-swiftshader']});
 async function open(seed,width=1024,height=768,quality='low',season='summer'){
   const c=await b.newContext({viewport:{width,height},hasTouch:true}),p=await c.newPage();
   p.errors=[];
   p.on('pageerror',e=>{p.errors.push(e.message);console.error(e.message)});
   p.on('console',m=>{if(m.type()==='error')p.errors.push(m.text().slice(0,200))});
   await p.route('**/*',r=>{const u=new URL(r.request().url()),file=u.pathname.slice(1);return u.origin==='http://localhost'&&!file.includes('..')?r.fulfill({path:file==='test-isle.html'?'build/test-isle.html':file}):r.abort()});
   await p.addInitScript(([key,seed])=>{window.__farmTest=1;localStorage.setItem('morning-look-v2-1','{"name":"Sol"}');if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(seed))},[key,seed]);
   p.start=async()=>{await p.locator('#boot').waitFor({state:'hidden',timeout:90000});await p.waitForFunction(()=>__farmTest.terrain?.yard.morning.plan)};
   await p.goto('http://localhost/test-isle.html?terrain=northwest&brook=1&mill=1&nolog=1&start=home&projection=stable&opening=landing&season='+season+'&days=1&quality='+quality);
   await p.start();
   p.done=async()=>{assert.deepEqual(p.errors,[]);await c.close()};
   return p;
 }
 // Everything lying loose or planted, with the plots measured independently.
 const world=p=>p.evaluate(()=>{
   const m=__farmTest.terrain.yard.morning,wild=__farmTest.terrain.yard,{plan,errands}=m;
   const loose=[...m.drops.filter(d=>!d.taken).map(d=>['drop',...d.pos]),
     ...errands.sites.filter(n=>!n.done&&['scrap','apple','fossil','rock','shell','seed'].includes(n.kind)).map(n=>[n.kind,...n.pos]),
     ...errands.pits.map(o=>['pit',...o.pos])];
   return {loose,homes:plan.homes.map(h=>({owner:h.owner,pos:[...h.pos]})),posts:plan.posts};
 });
 const inside=({owner,pos:[x,z]},u,v)=>Math.abs(u-x)<(owner==='pip'?2.75:2.2)&&v>z-1.65&&v<z+2.75;
 function clear({loose,homes}){
   for(const [kind,u,v] of loose)for(const h of homes)assert(!inside(h,u,v),kind+' on '+h.owner+"'s plot "+[u,v]);
 }
 const slots=p=>p.evaluate(()=>{
   const {errands}=__farmTest.terrain.yard.morning,trees=__farmTest.terrain.meadow.trees;
   return errands.sites.filter(n=>n.tree&&['shake','apple'].includes(n.kind)).map(n=>({kind:n.kind,done:!!n.done,pos:[...n.pos],
     alive:trees.includes(n.tree)&&!n.tree.cut&&n.tree.g.visible,under:Math.hypot(n.prop.position.x-n.tree.x,n.prop.position.z-n.tree.z)}));
 });
 function orchard(list,label){
   assert.equal(list.length,6,label+' keeps six apple slots');
   for(const n of list)assert(n.alive&&(n.kind==='apple'||n.under<2.2),label+' apple without its tree');
 }
 const place=async()=>{
  await Promise.all([[390,844],[1024,768],[844,390],[768,1024]].map(async([w,h],view)=>{
   for(const [i,owner] of ['pip','east','west'].entries()){
     if(view>1&&i)continue;
     const p=await open(read('.homes'+i),w,h),before=await world(p);
     const start=await p.evaluate(i=>{
       const lab=__farmTest.terrain,m=lab.yard.morning,site=m.plan.sites[i],mask=lab.meadow.world.yard.wild.image.data;
       // Both channels of the whole lawn, as one number.
       window.grass=()=>mask.reduce((sum,v,k)=>(sum*31+v+k%7)>>>0,7);
       window.trees=()=>__farmTest.terrain.scene.children.filter(o=>o.userData.campTree&&o.visible).length;
       __farmTest.isle().tp(site[0],site[1]+3.3);lab.goal.set(site[0],0,site[1]+3.3);lab.focus.copy(lab.goal);
       const first={grass:grass(),trees:trees()};lab.yard.shortcut('t');return first;
     },i);
     await p.waitForFunction(()=>__farmTest.terrain.yard.morning.candidate?.valid);
     await p.waitForTimeout(1500);
     const seen=await p.evaluate(()=>{
       const {candidate}=__farmTest.terrain.yard.morning,{plot}=candidate,y=__farmTest.terrain.scene.getObjectByName('Tent placement').position.y;
       return {pos:candidate.pos,felled:candidate.trees.length,box:plot.corners.map(([x,z])=>[x,y,z]),
         screen:plot.corners.map(([x,z])=>__curve.scr(x,y,z)),
         buttons:[...document.querySelectorAll('.pitchChoice')].filter(o=>o.offsetParent).map(o=>o.getBoundingClientRect().top)};
     });
     assert.equal(seen.felled,0,'suggested site without felling');
     for(const [x,y] of seen.screen)assert(x>=8&&x<=w-8&&y>=8&&y<=Math.min(...seen.buttons,h)-4,owner+' '+w+'x'+h+' corner off screen '+[x,y,...seen.buttons]);
     // Whole tiles, five or four wide and four deep, on one shared grid.
     const [[x0,,z0],[x1],[,,z1]]=seen.box;
     assert(Math.abs(x1-x0-(owner==='pip'?5.5:4.4))<1e-6&&Math.abs(z1-z0-4.4)<1e-6);
     for(const v of [x0,x1,z0,z1])assert(Math.abs(v/1.1-Math.round(v/1.1))<1e-6,'plot edge between tiles '+v);
     // The drawing only fades the grass. Heights that hide finds never change.
     assert.equal(await p.evaluate(()=>grass()),start.grass,'a drawing leaves the grass alone');
     assert(await p.evaluate(()=>__farmTest.terrain.yard.morning.plan.plotFade.z>-40));
     await p.locator('.pitchChoice.decline,.pitchChoice.cancel,.pitchChoice:not(.accept)').first().click();
     await p.waitForFunction(()=>!__farmTest.terrain.yard.morning.preview);
     assert.equal(await p.evaluate(()=>grass()),start.grass);
     assert.deepEqual(await p.evaluate(()=>__farmTest.terrain.yard.morning.plan.plotFade.toArray()),[0,0,0,0]);
     await p.evaluate(()=>__farmTest.terrain.yard.shortcut('t'));
     await p.waitForFunction(()=>__farmTest.terrain.yard.morning.candidate?.valid);
     assert.deepEqual((await world(p)).loose,before.loose,'nothing moves for a preview');
     const choose=keep=>p.evaluate(keep=>__farmTest.terrain.yard.morning[keep?'keepTent':'packTent'].click(),keep);
     if(!view){
       // Pitch it, look, change your mind.
       await p.locator('.pitchChoice.accept').click();
       assert.notEqual(await p.evaluate(()=>grass()),start.grass);
       await p.waitForFunction(()=>__farmTest.terrain.yard.morning.reviewing,null,{timeout:60000});
       assert.deepEqual((await world(p)).loose,before.loose,'nothing moves before the answer');
       await choose(false);await p.waitForFunction(()=>!__farmTest.terrain.yard.morning.reviewing);
       assert.equal(await p.evaluate(()=>grass()),start.grass,'every blade returns');
       assert.deepEqual((await world(p)).loose,before.loose);
       assert.equal((await world(p)).homes.length,i);
       await p.evaluate(()=>__farmTest.terrain.yard.shortcut('t'));
       await p.waitForFunction(()=>__farmTest.terrain.yard.morning.candidate?.valid);
     }
     await p.locator('.pitchChoice.accept').click();
     await p.waitForFunction(()=>__farmTest.terrain.yard.morning.reviewing,null,{timeout:60000});
     await choose(true);
     await p.waitForFunction(n=>__farmTest.terrain.yard.morning.plan.homes.length===n,i+1);
     const after=await world(p);clear(after);
     assert.equal(after.loose.length,before.loose.length,'every find survives');
     assert.deepEqual(after.homes[i].pos,seen.pos);
     await p.waitForFunction(([key,n])=>JSON.parse(localStorage.getItem(key)).homes.length===n,[key,i+1]);
     await p.reload();await p.start();
     const again=await world(p);clear(again);
     const plain=l=>l.loose.filter(o=>o[0]==='drop').map(o=>o.slice(1).map(v=>v.toFixed(3)).join());
     assert.deepEqual(plain(again),plain(after),'finds stay where they were moved');assert.deepEqual(again.homes,after.homes);
     await p.done();console.log(w+'x'+h,owner,'plot on screen, cancelled, kept and reloaded');
   }
  }));
 };
 // Walk every doorstep and mailbox at every level with real collision.
 const reach=p=>p.evaluate(()=>{
   const lab=__farmTest.terrain,{plan}=lab.yard.morning,out=[];
   const blocks=lab.obstacles,free=(x,z)=>!blocks.some(([a,b,r])=>Math.hypot(x-a,z-b)<r-.001);
   const id=(i,j)=>i*1000+j,start=[0,60],seen=new Set([id(...start)]),todo=[start];
   while(todo.length){
     const [i,j]=todo.pop();
     for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){
       const u=i+a,v=j+b,k=id(u,v);
       if(Math.abs(u)>160||v>110||v<-30||seen.has(k)||!free(u/5,v/5)||plan.edge(u/5,v/5)>-1||plan.bank(u/5,v/5)<.5)continue;
       seen.add(k);todo.push([u,v]);
     }
   }
   const near=([x,z],d)=>{for(let i=-4;i<=4;i++)for(let j=-4;j<=4;j++){const u=Math.round(x*5)+i,v=Math.round(z*5)+j;if(Math.hypot(u/5-x,v/5-z)<d&&seen.has(id(u,v)))return true}return false};
   for(const h of plan.homes){
     const [x,z]=h.pos;
     out.push([h.owner,near([x,z+2],.26),near(plan.posts[h.owner],.75)]);
   }
   out.push(['office',near(plan.host,.6),near(plan.post,.8)]);
   return out;
 });
 const grow=async()=>{
   const outlines=[];
   await Promise.all([0,1,2,3,4,5,6,7].map(async level=>{
     const seed=read('');seed.market.house={level,balance:0,wall:0,floor:0};
     const p=await open(seed,480,480),h=(await world(p)).homes.find(h=>h.owner==='pip');
     for(const [who,door,post] of await reach(p))assert(door&&post,'level '+level+' '+who+' door '+door+' post '+post);
     clear(await world(p));
     outlines[level]=await p.evaluate(()=>{
       const {plan}=__farmTest.terrain.yard.morning,o=plan.pipShelter,q=o.position,min=[9,9,9],max=[-9,-9,-9],v=q.clone();
       let wide=0;
       o.updateWorldMatrix(true,true);
       o.traverseVisible(n=>{if(!n.isMesh||n.isInstancedMesh)return;const a=n.geometry.attributes.position;
         for(let i=0;i<a.count;i++){v.fromBufferAttribute(a,i).applyMatrix4(n.matrixWorld).sub(q);if(v.y>.6)wide=Math.max(wide,Math.abs(v.x));v.toArray().forEach((c,k)=>{min[k]=Math.min(min[k],c);max[k]=Math.max(max[k],c)})}});
       return [...min,...max,wide].map(c=>+c.toFixed(2));
     });
     // Pip walks straight in from the open front row.
     await p.evaluate(([x,z])=>{const lab=__farmTest.terrain;__farmTest.isle().tp(x,z+2.4);lab.goal.set(x,0,z+1.2)},h.pos);
     await p.done();
   }));
   console.log(outlines.map((o,i)=>i+' '+o).join('\n'));
   // Rooms now show outside. The outline may only ever grow, always on the
   // plot. tests/home-projects.js checks that each step also looks different.
   for(let i=2;i<=7;i++)
     for(const k of [0,1,2])assert(outlines[i][k]<=outlines[i-1][k]+.02&&outlines[i][k+3]>=outlines[i-1][k+3]-.02,'level '+i+' shrank');
   for(const o of outlines){assert(o[0]>=-2.75&&o[3]<=2.75&&o[2]>=-1.65&&o[5]<=2.75);}
   for(const k of [2,6])assert(Math.abs(outlines[0][k])<Math.abs(outlines[7][k]),'the tent stays inside the finished house '+k);
   console.log('A growing outline and open doorsteps at every level');
 };
 const saves=async()=>{
   // The previous release, exactly as saved. Then its tightest neighbours, a
   // garden and finds on the new plot, and Pip standing in today's wall.
   const old=JSON.parse(fs.readFileSync('build/morning.json'));
   const tight=JSON.parse(JSON.stringify(old)),pip=tight.homes.find(h=>h.owner==='pip');
   tight.homes.find(h=>h.owner==='west').pos=[pip.pos[0]+3.95,pip.pos[1]];
   tight.homes.find(h=>h.owner==='east').pos=[pip.pos[0]-3.95,pip.pos[1]];
   tight.position=[pip.pos[0]+1.7,pip.pos[1]+.9];
   tight.market.house={level:7,balance:0,wall:1,floor:1,storage:1};
   for(const [i,d] of tight.drops.entries())if(i<5){d.taken=false;d.pos=[pip.pos[0]-2+i,pip.pos[1]+1.9];}
   if(tight.errands.pits)tight.errands.pits.push({pos:[pip.pos[0]+2.2,pip.pos[1]+2.2],planted:0,wet:0});
   await Promise.all([['previous',old],['tight',tight]].map(async([name,seed])=>{
     const p=await open(seed),now=await world(p);
     assert.deepEqual(now.homes,seed.homes.map(({owner,pos})=>({owner,pos})),name+' homes stay put');
     clear(now);
     assert.equal(now.loose.filter(o=>o[0]==='drop').length,seed.drops.filter(d=>!d.taken).length,name+' keeps every find');
     assert.equal(now.loose.filter(o=>o[0]==='pit').length,(seed.errands.pits||[]).length,name+' keeps the garden');
     const drops=now.loose.filter(o=>o[0]==='drop');
     for(const [i,[,x,z]] of drops.entries())for(const [,u,v] of drops.slice(0,i))assert(Math.hypot(x-u,z-v)>.5,'stacked finds');
     for(const [who,door,post] of await reach(p))assert(door&&post,name+' '+who+' door '+door+' post '+post);
     // Pip woke inside the new wall, and must stand free of it.
     const stuck=await p.evaluate(()=>{
       const [x,,z]=__farmTest.isle().run('pip.position.toArray()');
       return __farmTest.terrain.obstacles.filter(([u,v,r])=>Math.hypot(x-u,z-v)<r-.05).length;
     });
     assert.equal(stuck,0,name+' Pip is inside a wall');
     // Ten more dawns, and a spade at every half tile of every plot.
     await p.evaluate(()=>{const {errands}=__farmTest.terrain.yard.morning;for(let i=0;i<10;i++)errands.morning()});
     clear(await world(p));
     const loose=await p.evaluate(()=>{
       const {plan,errands}=__farmTest.terrain.yard.morning,out=[];
       for(const {owner,pos:[x,z]} of plan.homes)for(let u=owner==='pip'?-2.7:-2.15;u<2.75;u+=.54)for(let v=-1.6;v<=2.7;v+=.54)
         if(u<=(owner==='pip'?2.7:2.15)&&errands.free(x+u,z+v))out.push([owner,u,v]);
       return out;
     });
     assert.deepEqual(loose,[],name+' open for spawns or digging');
     const market=await p.evaluate(()=>__farmTest.terrain.yard.morning.market.exportState());
     assert.deepEqual(market.furniture.map(o=>o.key).sort(),seed.market.furniture.map(o=>o.key).sort());
     await p.done();console.log(name,'save keeps its homes, finds and garden');
   }));
 };
 // A tree on a plot moves. It keeps its fruit, its marking and its shoot.
 const forest=p=>p.evaluate(()=>{
   const {meadow,obstacles,yard}=__farmTest.terrain,{plan,errands}=yard.morning;
   return {trees:meadow.trees.filter(t=>t.g.userData.campTree).map(t=>({x:t.x,z:t.z,r:t.block[2],cut:!!t.cut,home:t.home,
       solid:obstacles.includes(t.block),shown:t.g.visible&&!!t.g.parent,at:[t.g.position.x,t.g.position.z]})),
     shoots:errands.exportState().trees,apples:errands.sites.filter(n=>n.kind==='shake').map(n=>[n.pos[0],n.pos[1],n.prop.position.x]),
     marked:errands.exportState().marked,homes:plan.homes.map(h=>({owner:h.owner,pos:[...h.pos]}))};
 });
 function standing(now,total){
   assert.equal(now.trees.length,total,'a tree was lost');
   for(const t of now.trees){
     for(const h of now.homes)assert(!inside(h,t.x,t.z),'tree on '+h.owner+"'s plot "+[t.x,t.z]);
     assert.deepEqual(t.at,[t.x,t.z]);
     if(!t.cut)assert(t.solid&&t.shown,'ghost tree '+[t.x,t.z]);
     if(t.home)for(const o of now.trees)assert(o===t||Math.hypot(o.x-t.x,o.z-t.z)>3,'crowded after the move');
   }
   for(const [x,z] of [...now.apples,...now.marked])assert(now.trees.some(t=>Math.hypot(t.x-x,t.z-z)<.02),'fruit or ribbon without a tree');
 }
 const trees=async()=>{
   await Promise.all([async()=>{
     // An older save: Pip's home beside [6,19] with the player's own shoot in
     // that hole, Rut's beside an apple tree and Tage's beside a marked one.
     const plain=await open(read('')),total=(await forest(plain)).trees.length;await plain.done();
     const seed=JSON.parse(fs.readFileSync('build/morning.json'));
     const put=(o,pos)=>seed.homes.find(h=>h.owner===o).pos=pos;
     put('pip',[5,17.2]);put('west',[21.2,15.2]);put('east',[-18.4,14.2]);
     seed.errands.trees=[{pos:[6,19],shoot:true}];seed.errands.marked=[[-18,16]];seed.errands.pits=[];
     const p=await open(seed),now=await forest(p);
     // Ordinary trees make way. Only the one Pip planted moves.
     assert(now.trees.length<total);standing(now,now.trees.length);orchard(await slots(p),'older save');
     assert.deepEqual(now.trees.filter(t=>t.home).map(t=>t.home.join()),['6,19']);
     const shoot=now.trees.find(t=>t.home?.join()==='6,19');
     assert(shoot.cut&&now.shoots.length===1&&now.shoots[0].shoot,'the shoot survives');
     assert.deepEqual(now.shoots[0].pos,[shoot.x,shoot.z]);
     clear(await world(p));
     // Saved again and loaded again, nothing wanders.
     await p.evaluate(()=>{__farmTest.isle().tp(0,12)});
     await p.waitForFunction(key=>JSON.parse(localStorage.getItem(key)).moved?.length===1,key,{timeout:60000});
     await p.reload();await p.start();
     const again=await forest(p);standing(again,now.trees.length);
     assert.deepEqual(again.trees.map(t=>[t.x,t.z]),now.trees.map(t=>[t.x,t.z]),'moved trees stay put');
     assert.deepEqual(again.shoots,now.shoots);
     // The shoot is a full tree by dawn, still off the plot.
     await p.evaluate(()=>__farmTest.terrain.yard.morning.errands.morning());
     const grown=await forest(p);standing(grown,now.trees.length);
     const tree=grown.trees.find(t=>t.home?.join()==='6,19');assert(!tree.cut&&tree.solid&&tree.shown,'the planted tree grows up');
     // Grown, it is still Pip's. It survives another save and load.
     await p.waitForFunction(key=>JSON.parse(localStorage.getItem(key)).errands.planted?.length===1,key,{timeout:60000});
     await p.reload();await p.start();
     const later=await forest(p);standing(later,now.trees.length);
     assert.deepEqual(later.trees.map(t=>[t.x,t.z]),now.trees.map(t=>[t.x,t.z]));
     await p.done();console.log('An older save keeps its fruit and the shoot Pip planted');
   },async()=>{
     // In play, a tree under the plot goes only once the tent is kept.
     const p=await open(read('.homes0')),before=await forest(p);
     await p.evaluate(()=>{const lab=__farmTest.terrain;__farmTest.isle().tp(6,20.4);lab.goal.set(6,0,20.4);lab.focus.copy(lab.goal);lab.yard.shortcut('t')});
     await p.waitForFunction(()=>__farmTest.terrain.yard.morning.candidate?.trees.length);
     assert(await p.evaluate(()=>__farmTest.terrain.yard.morning.candidate.valid));
     assert.deepEqual((await forest(p)).trees.map(t=>[t.x,t.z]),before.trees.map(t=>[t.x,t.z]));
     await p.locator('.pitchChoice.accept').click();
     await p.waitForFunction(()=>__farmTest.terrain.yard.morning.reviewing,null,{timeout:60000});
     await p.evaluate(()=>__farmTest.terrain.yard.morning.keepTent.click());
     await p.waitForFunction(()=>__farmTest.terrain.yard.morning.plan.homes.length===1);
     const after=await forest(p);standing(after,before.trees.length-1);orchard(await slots(p),'kept tent');clear(await world(p));
     await p.waitForFunction(key=>JSON.parse(localStorage.getItem(key)).homes.length===1,key);
     await p.reload();await p.start();
     assert.deepEqual((await forest(p)).trees.map(t=>[t.x,t.z]),after.trees.map(t=>[t.x,t.z]));
     await p.done();console.log('A tree in play makes way after the answer and its fruit moves on');
   }].map(f=>f()));
 };
 const crossing=[['pip',[-14.85,15.95]],['east',[-6.6,17.05]],['west',[14.3,10.45]]];
 // Beds must never land on a saved find, on the square or on each other.
 const beds=async()=>{
   const p=await open(JSON.parse(fs.readFileSync('build/morning.json'))),{loose}=await world(p);
   const pits=loose.filter(o=>o[0]==='pit');
   const paved=await p.evaluate(()=>{const {plan,errands}=__farmTest.terrain.yard.morning;return errands.pits.filter(o=>plan.bare(...o.pos)).length});
   assert.equal(paved,0,'a flower bed on the square');
   for(const a of pits)for(const b of loose)if(a!==b)assert(Math.hypot(a[1]-b[1],a[2]-b[2])>1,'bed on '+b+' at '+a);
   await p.done();console.log('Moved beds keep clear of every saved find');
 };
 // Three legal plots cover four of the six apple trees. Supper needs three.
 const apples=async()=>{
   await Promise.all([...crossing.map(([owner,[x,z]],i)=>async()=>{
     const seed=read('.homes'+i);
     seed.homes=crossing.slice(0,i).map(([owner,pos],n)=>({owner,pos,colour:[0,4,2][n]}));
     const p=await open(seed);orchard(await slots(p),'loading '+i+' homes');
     await p.evaluate(([x,z])=>{const lab=__farmTest.terrain;__farmTest.isle().tp(x,z+3.3);lab.goal.set(x,0,z+3.3);lab.focus.copy(lab.goal);lab.yard.shortcut('t')},[x,z]);
     await p.waitForFunction(([x,z])=>{const c=__farmTest.terrain.yard.morning.candidate;return c?.valid&&Math.hypot(c.pos[0]-x,c.pos[1]-z)<.01},[x,z]);
     await p.locator('.pitchChoice.accept').click();
     await p.waitForFunction(()=>__farmTest.terrain.yard.morning.reviewing,null,{timeout:60000});
     await p.evaluate(()=>__farmTest.terrain.yard.morning.keepTent.click());
     await p.waitForFunction(n=>__farmTest.terrain.yard.morning.plan.homes.length===n,i+1);
     const now=await slots(p);orchard(now,'pitching '+owner);
     assert(now.filter(n=>!n.done).length>=3,'supper needs three apples');
     await p.waitForFunction(([key,n])=>JSON.parse(localStorage.getItem(key)).homes.length===n,[key,i+1]);
     await p.reload();await p.start();orchard(await slots(p),'reloading '+owner);await p.done();
   }),async()=>{
     // Hanging, fallen and picked fruit in one older save.
     const seed=JSON.parse(fs.readFileSync('build/morning.json'));
     seed.homes=crossing.map(([owner,pos],n)=>({owner,pos,colour:[0,4,2][n]}));
     seed.errands.apples.forEach((o,i)=>{if(i%3)Object.assign(o,{down:true,done:i%3===2,pos:[o.tree[0],o.tree[1]+1.45]})});
     const p=await open(seed),now=await slots(p);orchard(now,'older save');
     assert.equal(now.filter(n=>n.done).length,2,'picked fruit stays picked');clear(await world(p));
     await p.evaluate(()=>__farmTest.terrain.yard.morning.errands.morning());
     const dawn=await slots(p);orchard(dawn,'dawn');assert(dawn.filter(n=>n.kind==='shake').length>=4,'picked fruit returns');
     await p.done();
   },async()=>{
     // Fruit shaken loose beside a yard rolls clear of it.
     const seed=JSON.parse(fs.readFileSync('build/morning.json'));
     seed.homes=[{owner:'pip',pos:[9.35,6.05],colour:0}];seed.active=null;seed.position=[5.5,3.6];
     const p=await open(seed);
     await p.evaluate(()=>{const lab=__farmTest.terrain;__farmTest.isle().tp(5.75,3.4);lab.goal.set(5.75,0,3.4);lab.yard.hold(true);lab.yard.hold(false)});
     await p.waitForFunction(()=>__farmTest.terrain.yard.morning.errands.sites.some(n=>n.kind==='apple'&&Math.hypot(n.tree.x-6.9,n.tree.z-3.3)<.1),null,{timeout:20000});
     clear(await world(p));await p.done();
   }].map(f=>f()));
   console.log('Six apple slots survive the three-plot case, live and restored');
 };
 // Mailboxes on homes as close as the older game allowed.
 const mail=async()=>{
   await Promise.all([[0,0],[2,0],[-2,1],[0,1]].map(async([shift,side])=>{
     const seed=JSON.parse(fs.readFileSync('build/morning.json')),[x,z]=seed.homes.find(h=>h.owner==='pip').pos;
     seed.homes.find(h=>h.owner==='west').pos=[x+3.95,z-shift];seed.homes.find(h=>h.owner==='east').pos=[x-3.95,z+shift];
     seed.market.house={level:side?7:0,balance:0,wall:0,floor:0,...side&&{side}};
     const p=await open(seed),{homes}=await world(p);
     const {posts,near,idle}=await p.evaluate(()=>{const {plan}=__farmTest.terrain.yard.morning,{obstacles}=__farmTest.terrain;
       const near={};for(const [k,[x,z]] of Object.entries(plan.posts))near[k]=Math.min(...obstacles.map(([u,v,r])=>Math.hypot(x-u,z-v)-r));
       return {posts:plan.posts,near,idle:{west:plan.west,east:plan.east}}});
     for(const [owner,pos] of Object.entries(posts)){
       assert(near[owner]>.2,owner+' mailbox in a wall '+pos);
       for(const h of homes)if(h.owner!==owner)assert(!inside(h,...pos),owner+"'s mailbox on "+h.owner+"'s plot "+pos);
       for(const [who,at] of Object.entries(idle))assert(Math.hypot(at[0]-pos[0],at[1]-pos[1])>.6,who+' stands on a mailbox');
     }
     for(const [who,door,post] of await reach(p))assert(door&&post,shift+' '+who+' door '+door+' post '+post);
     await p.done();
   }));
   console.log('Mailboxes stay on their own plots, clear of walls and friends');
 };
 // The whole house and its mailbox, from good night to sunrise.
 const night=async()=>{
   await Promise.all([[390,844,0,0],[390,844,7,0],[390,844,7,1],[768,1024,7,0],[320,568,7,0]].map(async([w,h,level,side])=>{
     const seed=read('');seed.market.house={level,balance:0,wall:0,floor:0,...side&&{side}};
     const p=await open(seed,w,h);
     await p.evaluate(()=>{
       const lab=__farmTest.terrain,y=lab.yard,{plan,market}=y.morning,home=plan.homes.find(o=>o.owner==='pip');
       window.wide=[9,-9,0];window.shots=0;
       const watch=()=>{
         const night=y.visit?.phase==='night';
         if(y.sleepView||night){
           const [x,z]=home.pos,[u,v]=plan.posts.pip,cottage=plan.pipShelter.name==='Pip cottage',a=cottage?2.46:1.6;
           for(const [i,j,k] of [[x-a,1.8,z+1.5],[x+a,1.8,z+1.5],[u-.25,1,v],[u+.35,1,v],[u-.25,.1,v]]){
             const q=__curve.scr(i,j,k)[0]/innerWidth*2-1;wide[0]=Math.min(wide[0],q);wide[1]=Math.max(wide[1],q);
           }
           shots++;
         }
         requestAnimationFrame(watch);
       };
       market.enter(home);watch();
     });
     await p.waitForTimeout(1700);await p.evaluate(()=>__farmTest.terrain.yard.morning.market.sleep());
     await p.waitForFunction(()=>shots>20&&!__farmTest.terrain.yard.sleepView&&__farmTest.terrain.yard.visit?.phase!=='night',null,{timeout:60000});
     const [low,high]=await p.evaluate(()=>wide);
     assert(low>-.97&&high<.97,w+'x'+h+' level '+level+' side '+side+' cut off '+[low,high].map(n=>n.toFixed(2)));
     await p.done();console.log(w+'x'+h,'level',level,'night fits',low.toFixed(2),high.toFixed(2));
   }));
 };
 // Deep winter snow stops at every doorstep. Its colour and tracks stay.
 const snow=async()=>{
   await Promise.all([0,7].map(async level=>{
     const seed=read('');seed.market.house={level,balance:0,wall:0,floor:0};
     const p=await open(seed,480,480,'low','winter'),{homes}=await world(p);
     const depth=await p.evaluate(homes=>homes.map(({pos:[x,z]})=>{
       const at=(u,v)=>JSON.parse(__farmTest.isle().run(`(()=>{const {W,box,map}=SNX,k=4*(Math.floor((${v}-box.y)/box.w*W)*W+Math.floor((${u}-box.x)/box.z*W));return JSON.stringify([map[k],map[k+1]])})()`));
       return {stones:[1.9,2.3,2.6].map(dz=>at(x,z+dz)),lawn:Math.max(...[-1,1].map(s=>at(x+s*2,z+3.6)[1]))};
     }),homes);
     assert.equal(depth.length,3);
     for(const {stones,lawn} of depth){
       assert(lawn>120,'deep snow beside the door '+lawn);
       for(const [cover,deep] of stones)assert(cover>150&&deep<40,'buried doorstep '+[cover,deep]);
     }
     await p.done();
   }));
   console.log('Tents and cottage keep a clear doorstep in winter');
 };
 try{
   const all={place,grow,saves,trees,beds,apples,mail,night,snow};
   for(const n of only?[only]:Object.keys(all))await all[n]();
 }finally{await Promise.race([b.close(),new Promise(r=>setTimeout(r,5000))])}
})().then(()=>process.exit(0),e=>{console.error(e);process.exit(1)});
