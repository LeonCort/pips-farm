// The three pitched tents: their own outline, flaps that move, canvas that
// glows only after dark, and no glow left behind once Pip's cottage stands.
// Run with PIPS_BROWSER=chrome node tests/tents.js [quality].
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs');
const quality=process.argv[2]||'low';
(async()=>{
 const b=await chromium.launch({channel:process.env.PIPS_BROWSER,args:['--enable-unsafe-swiftshader']});
 try{
  for(const level of [0,1]){
   const p=await b.newPage({viewport:{width:800,height:600}}),errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   await p.route('**/*',r=>{const u=new URL(r.request().url()),file=u.pathname.slice(1);return u.origin==='http://localhost'&&!file.includes('..')?r.fulfill({path:file==='test-isle.html'?'build/test-isle.html':file}):r.abort()});
   const seed=JSON.parse(fs.readFileSync('build/morning.json'));seed.market.house={level,balance:0,wall:0,floor:0};
   await p.addInitScript(seed=>{window.__farmTest=1;localStorage.setItem('morning-look-v2-1','{"name":"Sol"}');localStorage.setItem('pips-first-morning-v2',JSON.stringify(seed))},seed);
   await p.goto('http://localhost/test-isle.html?terrain=northwest&brook=1&mill=1&quality='+quality+'&nolog=1&start=home&projection=stable&opening=landing&season=summer&days=1');
   await p.locator('#boot').waitFor({state:'hidden',timeout:90000});
   await p.waitForFunction(()=>__farmTest.terrain?.yard.morning.plan);
   const look=async time=>{
    await p.evaluate(t=>__farmTest.isle().run('state.clock=(Math.floor(state.clock/DAY)+'+t+')*DAY;timeHold=true'),time);
    await p.waitForTimeout(900);
    return p.evaluate(()=>{
     const out={};
     for(const [owner,g] of Object.entries(__farmTest.terrain.yard.morning.plan.shelters)){
      const seen={shine:0,flaps:0,moved:0,scale:g.scale.x,wide:0,back:0,front:0,tall:0};
      g.updateMatrixWorld(true);
      g.traverseVisible(o=>{
       if(o.name==='Tent shine'&&o.material.opacity>0)seen.shine++;
       if(o.name==='Door flap'){
        seen.flaps++;const q=o.geometry,a=q.attributes.position.array.slice();q.hmPose(1);
        seen.moved=Math.max(seen.moved,...a.map((v,i)=>Math.abs(v-q.attributes.position.array[i])));q.hmPose(0);
       }
       if(o.isMesh&&!o.isInstancedMesh){o.geometry.computeBoundingBox();
        const {min,max}=o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld),at=g.position;
        seen.wide=Math.max(seen.wide,max.x-at.x,at.x-min.x);seen.back=Math.max(seen.back,at.z-min.z);
        seen.front=Math.max(seen.front,max.z-at.z);seen.tall=Math.max(seen.tall,max.y-at.y);}
      });
      out[owner]=seen;
     }
     return out;
    });
   };
   const day=await look(.3),night=await look(.92);
   for(const owner of ['pip','west','east']){
    const d=day[owner],n=night[owner],home=owner==='pip'&&level>0;
    assert.equal(d.shine,0,owner+' is dark by day');
    if(home){assert.equal(n.shine,0,'a cottage leaves no tent light behind');continue;}
    assert.equal(d.flaps,2,owner+' has two flaps');assert(d.moved>.1,owner+' flaps open');
    assert.equal(d.scale,1.5);assert(n.shine===3,owner+' glows after dark');
    // Pegs, ropes and hedges stay inside the plot (Pip's has one tile more).
    assert(d.wide<(owner==='pip'?2.76:2.21),owner+' fits its plot: '+d.wide);
    assert(d.back<1.66&&d.front<2.84,owner+' keeps to its rows: '+d.back+' '+d.front);
   }
   if(!level)assert(new Set(Object.values(day).map(d=>d.tall.toFixed(2))).size===3,'three outlines');
   assert.deepEqual(errors,[]);
   console.log('level',level,JSON.stringify(night));await p.close();
  }
  // The mat ends before the first stepping stone (its corner is at 1.82).
  const models=JSON.parse(fs.readFileSync('src/isle/terrain-cottage-models.js','utf8').split('const hmStageModels=')[1].replace(/;\s*$/,''));
  for(const name of ['ridge','dome','tunnel']){
   let front=0;
   for(const [,,points] of models[name][0]){
    const raw=Buffer.from(points,'base64');
    for(let i=0;i<raw.length;i+=6)if(Math.abs(raw.readInt16LE(i))<600)front=Math.max(front,raw.readInt16LE(i+4));
   }
   assert(front<1780,name+' leaves grass before the first stone: '+front);
  }
  console.log('Tents passed '+quality);
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exit(1);});
