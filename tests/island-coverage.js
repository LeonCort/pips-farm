// Run after tools/build.py. Real Island models, stubbed DOM and renderer.
// No saves, network, GPU or elapsed animation frames required.
const fs = require('fs'),
  assert = require('node:assert/strict'),
  T = require('../three.min.js');
function element() {
  const E = {
    click(){if(!this.disabled)this.onclick?.();},
    captured: {},
    addEventListener(type,fn,capture){ if(capture===true) this.captured[type]=fn; },
    toDataURL: () => '',
    parentNode: null,
    parentElement: null,
    width: 512,
    clientWidth: 1024, clientHeight: 768,
    height: 512,
    style: {setProperty(k,v){this[k]=v;}},
    offsetWidth: 140,offsetHeight: 54,open:false,
    showModal(){this.open=true;},close(){this.open=false;},
    dataset: {},
    children: [],
    appendChild(i) {
      this.children.push(i);
      return i;
    },
    removeChild(i) {
      this.children.splice(this.children.indexOf(i), 1);
    },
    get lastChild() {
      return this.children.at(-1);
    },
    get firstChild() {
      return this.children[0];
    },
    classList: {
      add() {},
      remove() {},
      toggle() {},
      contains() {
        return false;
      },
    },
    getContext() {
      return this;
    },
    querySelectorAll(selector){
      if(selector!=='i'||this.className!=='dialogue')return [];
      return this.letters=Array.from(this.innerHTML.matchAll(/<i>(.)<\/i>/gu),m=>({textContent:m[1],style:{}}));
    },
    getBoundingClientRect: () => ({ width: 512, height: 512, left: 0, top: 0 }),
    measureText: () => ({ width: 40 }),
    getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
    createImageData(w, h) {
      return this.getImageData(0, 0, w, h);
    },
  };
  return new Proxy(E, { get: (o, k) => (k in o ? o[k] : () => element()) });
}
const dom = element(),
  nodes = new Map();
dom.createElement = element;
dom.head = element();
dom.body = element();
dom.documentElement = element();
dom.getElementById = (k) => {
  if (!nodes.has(k))
    nodes.set(k, Object.assign(element(), { parentNode: element(), parentElement: element() }));
  return nodes.get(k);
};
const C = {
  Path2D: class {
    constructor() {
      return element();
    }
  },
  THREE: {
    ...T,
    WebGLRenderer: class {
      constructor() {
        return Object.assign(element(), {
          shadowMap: {}, offscreen:false,
          info: { reset(){},render:{calls:0,triangles:0} },
          getDrawingBufferSize: v=>v.set(1024,768),
          getClearAlpha(){return 1;},setClearAlpha(){},
          getRenderTarget(){ return this.target||null; },
          setRenderTarget(target){ this.target=target; if(target) this.offscreen=true; },
          capabilities: { isWebGL2:true, getMaxAnisotropy: () => 4 },
          domElement: element(),
          getPixelRatio: () => 1,
          render: (scene,camera) => { camera.updateMatrixWorld(); scene.userData.testCamera=camera; },
        });
      }
    },
  },
  document: dom,
  performance,
  console,
  navigator: { userAgent: '' },
  innerWidth: 1024,
  innerHeight: 768,
  devicePixelRatio: 1,
  location: { search: process.argv[3]==='brook'?'?terrain=northwest&brook=1&quality='+process.argv[2]:process.argv[3]==='district'?'?terrain=northwest&village=12&quality='+process.argv[2]+(process.argv[4]==='follow'?'&follow=1':''):process.argv[3]==='house'?'?house=new&quality='+process.argv[2]+(process.argv[4]==='village'?'&open=1':'&terrain=northwest'):process.argv[3]==='cottage'?'?terrain=cottage&quality='+process.argv[2]:process.argv[3]==='northwest'?'?terrain=northwest&start=beach&quality='+process.argv[2]:process.argv[3]==='discovery'?'?terrain=discovery&quality='+process.argv[2]:process.argv[3]==='reach'?'?terrain=reach&quality='+process.argv[2]:process.argv[3]==='rises'?'?terrain=compare&rise=1&quality='+process.argv[2]:process.argv[3]==='terraces'?'?terrain=terraces&quality='+process.argv[2]:process.argv[3]==='compare'?'?terrain=compare&quality='+process.argv[2]:process.argv[3]==='valley'?'?terrain=valley&quality='+process.argv[2]+(process.argv[4]==='mountain'?'&start=mountain':''):process.argv[3]==='river'?'?terrain=river&quality='+(process.argv[2]||'ultra')+'&crossing='+(process.argv[4]||'ford')+'&width='+(process.argv[5]||'normal'):process.argv[3]==='falls'?'?terrain=falls&quality='+(process.argv[2]||'ultra'):process.argv[3]==='bridge'?'?terrain=bridge&quality='+(process.argv[2]||'ultra'):process.argv[3]==='canyon'?'?terrain=canyon&quality='+(process.argv[2]||'ultra'):process.argv[3]==='terrain' ? ('?terrain=1'+(process.argv[2]?'&quality='+process.argv[2]:'')) : '?open=1', pathname: '/isle.html' },
  matchMedia: () => ({ matches: false }),
  URLSearchParams,
  localStorage: {
    getItem(k) {
      return this[k] || null;
    },
    setItem(k, v) {
      this[k] = v;
      if(k==='pips-first-morning-v2'&&process.env.PIPS_MORNING_FIXTURE){
        const s=JSON.parse(v);
        // The last journal before each tent, for tests/home-plot.js.
        if(s.homes.length<3)fs.writeFileSync(process.env.PIPS_MORNING_FIXTURE+'.homes'+s.homes.length,v);
        if(s.story.key==='dinner')fs.writeFileSync(process.env.PIPS_MORNING_FIXTURE+'.dinner',v);
        if(s.wallet.day===1&&s.market.furniture?.some(item=>item.key==='bed'))
          fs.writeFileSync(process.env.PIPS_MORNING_FIXTURE+'.bed',v);
        if(s.wallet.day===2&&s.story.step===0)
          fs.writeFileSync(process.env.PIPS_MORNING_FIXTURE+'.dawn',v);
      }
    },
  },
  sessionStorage: { getItem: () => null, setItem() {} },
  addEventListener() {},
  setTimeout() {},
  clearTimeout() {},
  setInterval() {},
  requestAnimationFrame() {},
  getComputedStyle: () => Object.assign(element(),{getPropertyValue:k=>k==='--cols'?'6':''}),
  Image: class {
    constructor() {
      return element();
    }
  },
  __farmTest: 1,
};
C.window = C;
if(['district','brook'].includes(process.argv[3])){
 for(const species of ['rabbit','duck']){
   const file=fs.readFileSync(__dirname+'/../assets/isle/'+species+'.glb');
   C[species+'Bytes']=file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength);
 }
 C.hatCuts=JSON.parse(fs.readFileSync(__dirname+'/../assets/isle/hat-hair.json','utf8'));
 C.creatorCuts=JSON.parse(fs.readFileSync(__dirname+'/../assets/isle/hair.json','utf8'));
 const outfit=fs.readFileSync(__dirname+'/../assets/isle/pip.glb');
 C.outfitBytes=outfit.buffer.slice(outfit.byteOffset,outfit.byteOffset+outfit.byteLength);
 const mayor=fs.readFileSync(__dirname+'/../assets/isle/mayor.glb');
 C.mayorBytes=mayor.buffer.slice(mayor.byteOffset,mayor.byteOffset+mayor.byteLength);
 const hazel=fs.readFileSync(__dirname+'/../assets/isle/hazel.glb');
 const shop=fs.readFileSync(__dirname+'/../assets/isle/bakehouse.glb');
 const groveFile=fs.readFileSync(__dirname+'/../assets/isle/grove.glb');
 C.groveBytes=groveFile.buffer.slice(groveFile.byteOffset,groveFile.byteOffset+groveFile.byteLength);
 C.shopBytes=shop.buffer.slice(shop.byteOffset,shop.byteOffset+shop.byteLength);
 C.hazelTile=new Uint8Array(fs.readFileSync(__dirname+'/../assets/isle/hazel-relief.bin'));
 C.hazelBytes=hazel.buffer.slice(hazel.byteOffset,hazel.byteOffset+hazel.byteLength);
 const bytes=fs.readFileSync(__dirname+'/../assets/isle/rowan.glb');
 C.rowanBytes=bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength);
}
const fit=process.argv[3]==='brook' && ['small','full'].includes(process.argv[4]);
if(fit && process.argv[5]==='mill') C.location.search+='&mill=1'+(['64','96'].includes(process.argv[6])?'&size='+process.argv[6]:'');
if(fit && process.argv[6]==='layout')C.location.search+='&start=home&practice=1&projection=stable&layout='+process.argv[7];
if(fit && process.argv[6]==='yard') C.location.search+='&start=home&projection=stable';
if(fit && process.argv[6]==='retreat') C.location.search+='&start=retreat&spot=corner&level=3&projection=stable&time=dusk&rain=1';
if(fit && process.argv[6]==='tool')C.location.search+='&start=home&practice=1&projection=stable&phase=3&spot='+process.argv[7];
if(fit && process.argv[6]==='opening')C.location.search+='&start=home&practice=1&projection=stable&opening='+process.argv[7];
if(fit && process.argv[6]==='run')C.location.search+='&start=home&practice=1&projection=stable&phase=3&spot=run';
if(fit && process.argv[6]==='phase')C.location.search+='&start=home&practice=1&projection=stable&phase='+process.argv[7];
if(fit && process.argv[6]==='tide') C.location.search+='&grove=1';
if(process.argv[8]==='days'){
 C.location.search+='&days=1';
 if(process.argv[9]==='magic')C.location.search+='&magic=1';
 if(process.argv[9]==='axes')C.location.search+='&axes=1';
 if(process.argv[9]==='workshop')C.location.search+='&travel=1&workshop=1';
 if(process.argv[9]==='incline')C.location.search+='&travel=1&incline=1';
 if(process.argv[9]==='routes')C.location.search+='&travel=1&routes=1';
 if(process.argv[9]==='travel')C.location.search+='&travel=1';
 if(process.env.PIPS_MORNING_FIXTURE)C.location.search=C.location.search.replace('&practice=1','');
}
if(fit) C.location.search+='&homes='+process.argv[4];
const level = process.argv[2] || 'ultra';
assert(['low', 'full', 'ultra'].includes(level), 'Expected low, full or ultra');
C.localStorage.setItem('pips-gfx', level);
C.localStorage.setItem('pips-fps', '60');
const src = fs
  .readFileSync(__dirname + '/../isle.html', 'utf8')
  .split('<script>')
  .pop()
  .split('</script>')[0];
// Exercise the shipping bundle inside its existing closure. Only this test
// unlocks hidden areas directly and injects deliberately broken meshes.
const test = fit && process.argv[6]==='opening' ? `
const lab=window.__farmTest.terrain,y=lab.yard,p=pip.position;
lab.tick(.02);
const plan=y.morning.plan,other='${level}'==='full';
if(y.morning.magic){
 const {deck,rail,slots,balloon,box}=y.morning.magic;
 assert.equal(slots.length,8);
 function play(i,hit){
   deck.children[i].onclick();const b=y.morning.busy;
   assert.equal(b.hit,hit);
   for(const u of [.38,.5,.75,1.01]){
     b.time=b.duration*u-.001;lab.tick(.001);
     assert.deepEqual(islandFinishAudit(lab.scene).gaps,[]);
     assert(b.tool.visible);assert(b.tool.position.toArray().every(Number.isFinite));
   }
   assert(!y.morning.busy);
 }
 play(0,true);assert(!balloon.visible&&box.visible);
 play(0,false);assert(balloon.visible);
 play(1,true);assert(!balloon.visible);
 play(2);play(3);assert(!rail.hidden);
 // The VM has no creator mirror. Record the outfits passed to the live rig.
 let worn,count=0;
 creatorMagic={wear(s){worn=s;count++;},read(){return closetRead(worn);}};
 for(let i=0;i<8;i++){
   rail.children[i].onclick();const b=y.morning.busy;
   for(const u of [.32,.55,.72,1.01]){b.time=b.duration*u-.001;lab.tick(.001);}
   assert.equal(worn,slots[i]);assert.equal(count,i+1);
 }
 rail.children[8].onclick();rail.children[0].onclick();assert.deepEqual(slots[0],slots[7]);
 assert(!y.morning.busy);assert.equal(y.magicPortrait,1);
 play(1,true);assert.equal(y.magicPortrait,0);
 console.log('Magic equipment audit passed');return;
}
if(y.morning.grove){
 const {tree,deck,stock}=y.morning.grove;
 const source=lab.meadow.trees.find(t=>t.g.name==='Cove linden'&&t.g.userData.campTree).g;
 assert.notEqual(tree,source);
 for(let i=0;i<2;i++){
   assert.equal(tree.children[i].geometry,source.children[i].geometry);
   assert.equal(tree.children[i].material,source.children[i].material);
 }
 function edge(u){
   const b=y.morning.busy;b.time=b.duration*u-.001;lab.tick(.001);
   let tool;lab.scene.traverseVisible(n=>{if(n.userData.axe)tool=n;});
   assert(tool,'axe must stay in the hands');tool.updateWorldMatrix(true,false);
   const id=tool.userData.axe,h=id==='twig'?-1.01:id==='stone'?-1.04:-1.06;
   const head=tool.localToWorld(new T.Vector3(0,h,0));
   const bit=tool.localToWorld(new T.Vector3(0,h,id==='twig'?.35:id==='stone'?.39:.42));
   return {head,bit,dist:Math.hypot(bit.x-tree.position.x,bit.z-tree.position.z)};
 }
 const check=()=>assert.deepEqual(islandFinishAudit(lab.scene).gaps,[]);
 for(const button of deck.children){
   button.onclick();check();
   if(button.dataset.axe){
     const wind=edge(.38),mid=edge(.52),hit=edge(.59),release=edge(.87);
     const right=new T.Vector3(-1,0,0).applyQuaternion(pip.quaternion);
     const across=v=>v.clone().sub(pip.position).dot(right);
     assert(across(wind.bit)<-.8&&across(mid.bit)>across(wind.bit)+.22,'load on Pip’s left');
     assert(across(hit.bit)>across(mid.bit)+.4,'accelerate to the right');
     assert(Math.abs(wind.bit.y-hit.bit.y)<.22&&Math.abs(hit.bit.y-hit.head.y)<.08,'horizontal felling stroke');
     assert(across(hit.bit)>across(hit.head)+.18,'cutting edge leads');
     assert(hit.dist>.18&&hit.dist<.38,'edge meets the bark');
     assert(release.dist>hit.dist+.1,'pull free');
   }
   for(let i=0;i<30&&y.morning.busy;i++)lab.tick(.05);
   check();assert(tree.visible);
   tree.traverse(n=>assert(n.matrixWorld.elements.every(Number.isFinite)));
 }
 assert.equal(stock.vine,2);
 console.log('Axe grove audit passed');
 return;
}
if(plan.workshop){
 const {harvest,bag,market,pack,owned,chart}=y.morning;
 const tick=n=>{for(let i=0;i<n;i++)lab.tick(.05);};
 const use=()=>{y.hold(true);y.hold(false);assert(y.morning.busy);tick(60);assert(!y.morning.busy);};
 const select=k=>{pack.slots[pack.tools.indexOf(k)].onclick();tick(16);assert.equal(y.morning.active,k);};
 const make=k=>{chart.onclick();market.craftTool(k);tick(120);market.leave();market.leave();tick(2);};
 const tree=harvest.aim('axe'),rock=harvest.aim('pick');
 assert(tree&&rock,'missing targets at '+p.toArray());
 assert(!owned.has('pole')&&!owned.has('ladder')&&!owned.has('incline'));
 make('pole');assert(!owned.has('pole'));
 use();use();assert.equal(bag.timber,0);
 select('pick');use();assert.equal(rock.hits,1);
 select('axe');use();assert.equal(bag.timber,3);assert(!tree.tree.cut);
 assert(lab.meadow.support.blocked(p,...tree.pos));
 use();assert(tree.model.parent);use();
 assert(tree.tree.cut&&!tree.model.parent&&!harvest.aim('axe'));
 assert(!lab.meadow.support.blocked(p,...tree.pos));
 select('pick');use();assert.equal(bag.granite,0);use();assert.equal(bag.granite,2);
 assert(lab.meadow.support.blocked(p,...rock.pos));use();use();
 assert(!rock.model.parent&&!harvest.aim('pick'));
 assert(!lab.meadow.support.blocked(p,...rock.pos));
 assert.equal(bag.granite,2);assert.equal(bag.timber,3);
 make('pole');make('pole');assert(owned.has('pole'));assert.equal(bag.timber,2);
 make('incline');assert(!owned.has('incline'));assert.equal(bag.granite,2);
 make('ladder');assert(owned.has('ladder'));assert.equal(bag.timber,0);
 p.set(-9,.57,-.1);lab.goal.copy(p);select('axe');use();use();use();
 make('incline');assert(owned.has('incline'));assert.equal(bag.granite,0);assert.equal(bag.timber,0);
 assert.equal(bag.wood,0);assert.equal(bag.stone,0);
 const stand=z=>{p.set(-13,.57,z);pip.rotation.y=Math.PI;lab.goal.copy(p);};
 select('pole');stand(-4.2);use();assert(!plan.startBank(p.x,p.z));
 select('ladder');stand(-11.8);use();assert(Math.abs(p.y-2.07)<.01);
 pip.rotation.y=0;use();assert(Math.abs(p.y-.57)<.01);
 select('incline');stand(-10.17);use();assert(plan.inclineBuilt&&!owned.has('incline'));
 bag.timber=3;bag.granite=2;make('incline');
 assert(!owned.has('incline'));assert.equal(bag.timber,3);assert.equal(bag.granite,2);
 assert.deepEqual(islandFinishAudit(lab.scene).gaps,[]);
 return;
}
if(plan.inclines){
 const m=lab.meadow,check=()=>assert.deepEqual(islandFinishAudit(lab.scene).gaps,[]);
 const use=()=>{y.hold(true);y.hold(false);for(let i=0;i<35&&y.morning.busy;i++)lab.tick(.05);};
 assert(!y.checkpoint&&!m.incline);
 assert(!morningInclineSite(m,-10,0)&&!morningInclineSite(m,-5,0));
 assert(!morningInclineSite(m,NaN,0)&&!morningInclineSite(m,-13,3));
 const site=morningInclineSite(m,-13,0);
 assert(morningInclineSite(m,-14,0));
 assert(!morningInclineSite({...m,support:{blocked:(v,x,z)=>x< -13.6}},-13,0));
 assert(!morningInclineSite({...m,bank:(x,z)=>z> -11?0:1},-13,0));
 assert(site);
 let choices=0;
 for(let a=-20;a<18;a+=.25)if(morningInclineSite(m,a,0))choices++;
 assert(choices>8,'too few places for stairs');
 const {x,z,base,foot,top}=site;
 assert(!Number.isFinite(m.support.step(p,x,z)));
 check();use();assert.equal(y.morning.active,'incline');
 pip.rotation.y=0;use();assert(!m.incline&&y.morning.owned.has('incline'));
 pip.rotation.y=Math.PI;
 const here=p.clone();
 p.set(-14,m.field.at(-14,-10),-10);lab.goal.copy(p);
 use();assert(!m.incline&&y.morning.owned.has('incline'),'unsafe approach');
 p.copy(here);lab.goal.copy(p);lab.tick(.05);check();
 use();check();assert(m.incline&&!y.morning.owned.has('incline'));
 assert.deepEqual(JSON.parse(localStorage.getItem('pips-practice-incline-v1')),{x,level:0});
 const start=new T.Vector3(x,base,foot+.1),end=new T.Vector3(x,base+1.5,top-.12);
 for(const [a,b] of [[start,end],[end,start]]){
   assert(terrainRoute(a,b,m.anchors,[],m.support.step,m.support.layer));
   const v=a.clone();
   for(let i=1;i<=120;i++){
     const w=a.z+(b.z-a.z)*i/120,h=m.support.step(v,x,w);
     assert(Math.abs(h-v.y)<.1);v.set(x,h,w);
   }
   assert(Math.abs(v.y-b.y)<.01);
 }
 for(let i=0;i<8;i++){
   const h=m.support.step(start,x,foot-(i+.5)*.24);
   assert(Math.abs(h-base-(i+1)*.1875-.01)<.03,'tread height '+i);
 }
 const mid=new T.Vector3(x+.45,base+.75,foot-.96);
 assert(!Number.isFinite(m.support.step(mid,x+.76,mid.z)));
 for(const point of [end,start]){
   lab.tapWalk(point);
   for(let i=0;i<60;i++)lab.tick(.03);
   assert(p.distanceTo(point)<.08,'walk to '+point.toArray()+' stopped at '+p.toArray());
 }
 for(const side of [-1,1]){
   const u=x+side*.45;
   p.set(u,base,foot+.1);lab.goal.copy(p);
   for(const z of [foot-.24,foot-1.92])
     assert(!Number.isFinite(m.support.step(p,x+side*.70,z)),'walked through post');
   for(const dest of [end,start]){
     lab.tapWalk(new T.Vector3(u,dest.y,dest.z));
     for(let i=0;i<80;i++)lab.tick(.02);
     assert(Math.abs(p.y-dest.y)<.03&&Math.abs(p.z-dest.z)<.06);
   }
 }
 const count=m.anchors.length;use();assert.equal(m.anchors.length,count);
 return;
}
if(plan.routes){
 const routes=y.morning.routes,m=lab.meadow;
 const finish=()=>{
   assert(y.morning.busy);
   for(let i=0;i<70&&y.morning.busy;i++){
     lab.tick(.05);
     assert(Number.isFinite(dog.g.position.y)&&Number.isFinite(dog.body.position.y));
     if(i===9)assert.deepEqual(islandFinishAudit(lab.scene).gaps,[]);
   }
   assert(!y.morning.busy);
 };
 assert.equal(routes.sites.length,6);
 for(const site of routes.sites){
   const {up,top,bottom,button}=site;
   button.onclick();button.onclick();finish();
   assert(p.distanceTo(top)<.05,'wrong landing '+site.id);
   if(up.fixed){
     assert(!y.morning.active);
     assert(site.model.visible&&site.model.scale.y===1);
     assert(m.support.blocked(bottom,site.model.position.x+.345,site.model.position.z));
     assert(!Number.isFinite(m.support.step(bottom,up.cx,up.cz)));
     assert(routes.aim()===site.down);
     y.hold(true);y.hold(false);finish();
     assert(routes.aim()===up);
     assert.equal(lab.scene.children.filter(o=>o.name==='Fixed ladder '+site.id).length,1);
   }else{button.onclick();finish();}
   assert(p.distanceTo(bottom)<.05,'wrong return '+site.id);
 }
 assert.deepEqual(islandFinishAudit(lab.scene).gaps,[]);
 console.log('Six crossings, four fixed ladders and return paths passed');
 return;
}
if(plan.travel){
 const m=lab.meadow;
 const check=()=>assert.deepEqual(islandFinishAudit(lab.scene).gaps,[]);
 const use=()=>{
   y.hold(true);y.hold(false);assert(y.morning.busy);
   const action=y.morning.busy;
   let previousGrip;
   const tool=name=>lab.scene.children.find(g=>g.visible&&g.name===name);
   const step=action.n?.kind==='pole'?.01:.05;
   for(let i=0;i<Math.ceil(action.duration/step)+1&&y.morning.busy;i++){
     lab.tick(step);if(i===12)check();
     if(!y.morning.busy||action.id!=='crossing')continue;
     const u=action.time/action.duration;
     if(action.n.kind==='pole'){
       const shaft=tool('Vault shaft');
       assert(shaft&&shaft.scale.y>=.84&&shaft.scale.y<=.84*1.061,'pole stretched at '+u);
       if(u>=.18&&u<.855){
         shaft.updateWorldMatrix(true,false);
         const heights=[];
         for(const l of limbs)if(l.arm){
           l.chain[2].updateWorldMatrix(true,false);
           const hand=shaft.worldToLocal(l.chain[2].localToWorld(new T.Vector3(-l.s*.054,-.056,.003)));
           assert(Math.hypot(hand.x,hand.z)<.075&&hand.y>0&&hand.y<3.6,'missed grip '+[u,hand.x,hand.y,hand.z]);
           heights.push(hand.y);
         }
         for(const [i,grip] of heights.entries()){
           assert(grip>3&&(!previousGrip||Math.abs(grip-previousGrip[i])<.05),'sliding grip '+[u,grip]);
         }
         previousGrip=heights;
         if(u>.3&&u<.44)assert(Math.abs(shaft.position.y-action.n.surface)<.1,'missed the water');
         assert(Math.abs(heights[0]-heights[1])>.12,'mittens overlap');
       }
       const tip=shaft.position;
       if(u>.46&&m.bank(tip.x,tip.z)>0)
         assert(tip.y>m.field.at(tip.x,tip.z)+.35,'second plant on the bank '+u);
       if(u>.68)assert(shaft.position.y>action.n.surface+.1,'tip stuck at landing');
     }else{
       const ladder=tool('Climbing ladder');
       assert(ladder,'ladder lost before pickup');
       if(u>.68&&u<.85)assert(Math.abs(ladder.scale.y-1)<.001,'packed before reaching');
       if(u>.82)assert(Math.cos(pip.rotation.y-action.n.yaw)<-.98,'Pip must face the ladder');
       if(u>.96)assert(action.packed&&ladder.scale.y<.65,'ladder not retrieved');
     }
   }
   assert(!y.morning.busy);
 };
 check();use();use();
 assert.equal(y.morning.active,'pole');
 lab.tick(.05);
 const carried=pip.getObjectByName('Carried vault shaft');
 carried.updateWorldMatrix(true,false);
 assert(Math.abs(new T.Vector3().setFromMatrixColumn(carried.matrixWorld,1).length()-.84)<.001);
 assert(!y.checkpoint);
 const probe=(key,x,z,a)=>morningCrossing(m,new T.Vector3(x,m.field.at(x,z),z),a,key);
 // Sweep approaches along the winding bank and lower terrace, including
 // oblique landings. Test the return from the actual assisted heading.
 for(const key of ['pole','ladder']){
   let count=0;
   for(let x=-21;x<=19;x+=.5)for(let z=-20;z<0;z+=.2){
     if(!Number.isFinite(m.support.step(p,x,z)))continue;
     if(key==='pole'?m.bank(x,z)>1.55:Math.abs(plan.ridge.rim(x,z,0))>1.55)continue;
     const n=probe(key,x,z,Math.PI);
     if(!n)continue;
     count++;
     assert(probe(key,...n.pos,n.yaw+Math.PI),'no return from '+n.pos);
   }
   assert(count>250,'too few '+key+' crossings');
 }
 const strip=width=>({...m,bank:(x,z)=>Math.abs(z-width/2)-width/2,
   field:{at:()=>.57},edge:()=>-10,support:{step:()=>.57,blocked:()=>false}});
 const foot=new T.Vector3(0,.57,-1);
 assert(morningCrossing(strip(4),foot,0,'pole'));
 assert(!morningCrossing(strip(5.5),foot,0,'pole'));
 const obstructed=strip(4);
 obstructed.support.blocked=(p,x,z)=>z>4;
 assert(!morningCrossing(obstructed,foot,0,'pole'));
 assert(!probe('pole',0,14,0));
 assert(!probe('pole',0,25,0));
 assert(!probe('ladder',-13,-4.2,Math.PI));
 assert(!probe('pole',-13,-11.8,Math.PI));
 assert(!probe('ladder',-5,-11.8,Math.PI));
 for(const [key,x,z,a] of [['pole',-13,-4.2,Math.PI],['pole',-20.9,6,-Math.PI/2],['ladder',-13,-11.8,Math.PI],['ladder',-7,-11.8,Math.PI]]){
   const n=probe(key,x,z,a);
   assert(n,'missing '+[key,x,z]);
   assert(Number.isFinite(m.support.step(p,...n.pos)));
   assert(probe(key,...n.pos,n.yaw+Math.PI),'stranded '+n.pos);
 }
 use();assert(!plan.startBank(p.x,p.z));
 pip.rotation.y=0;use();assert(plan.startBank(p.x,p.z));
 // A leftward vault changes the leading arm and exposes the grip in profile.
 p.set(-20.9,m.field.at(-20.9,6),6);pip.rotation.y=-Math.PI/2;lab.goal.copy(p);
 use();assert(p.x<-26);
 y.morning.pack.slots[y.morning.pack.tools.indexOf('ladder')].onclick();
 p.set(-13,.57,-11.8);pip.rotation.y=Math.PI;lab.goal.copy(p);
 use();assert(Math.abs(p.y-2.07)<.01);
 pip.rotation.y=0;use();assert(Math.abs(p.y-.57)<.01);
 check();return;
}
const choice=Number((plan.opening==='green')!==other);
let travelTime=0;
function go(x,z){
 lab.meadow.walkToCampMark(x,z);
 for(let j=0;j<125;j++){
   lab.tick(.05);travelTime+=.05;
   if(Math.hypot(p.x-x,p.z-z)<.11)return;
 }
 assert.fail('stuck '+y.morning.job+' '+p.toArray()+' to '+[x,z]);
}
function tap(){
 y.hold(true);y.hold(false);lab.tick(.05);
}
function chat(){
 tap();assert(y.morning.talking&&!y.building);
 for(let j=0;j<10;j++)lab.tick(.05);
 assert(y.morning.talking);
 tap();assert(y.morning.talking);tap();assert(!y.morning.talking);
}
function workAt(pos,d=.68){
 go(pos[0],pos[1]+d);
 y.hold(true);
 assert(y.building,'no action '+pos);
 for(let j=0;j<125&&y.building;j++)lab.tick(.05);
 y.hold(false);assert(!y.building);
}
// Look for a walking bypass at either mouth or the beach. Flood at the
// resolution of the terrain, including diagonal steps and real collisions.
const m=lab.meadow;
const grove=m.trees.filter(t=>t.g.name==='Cove linden'),pines=m.trees.filter(t=>t.g.name==='High pine');
assert(grove.length>=plan.trees.length&&plan.trees.length>18);
assert(pines.length&&pines.every(t=>t.x< -14||t.z< -23||plan.ridge&&t.g.position.y>1.9));
const crowns=new Set();
for(const t of grove){
 const crown=t.g.children.find(o=>o.userData.y0!==undefined);
 assert(t.top-t.g.position.y>3,'short crown');
 assert(m.distance(t.x,t.z)>1.3&&m.bank(t.x,t.z)>.85&&m.edge(t.x,t.z)<-4.9,'tree on the trail or shore');
 assert.equal(crown.geometry.attributes.leafFold.count,crown.geometry.attributes.position.count);
 crowns.add(crown.geometry);
}
assert(crowns.size<=8);
for(const geometry of crowns){
 const {position,leafFold,leafPivot,leafAxis}=geometry.attributes;
 assert.equal(leafPivot.count,position.count);
 assert.equal(leafAxis.count,position.count);
 assert(leafAxis.normalized);
 const phases=new Set();
 let fixed=0;
 for(let i=0;i<position.count;){
   const timing=leafFold.getY(i);
   if(!timing){fixed++;i++;continue;}
   const n=gfxLow?12:18;
   phases.add(timing);
   const pivot=new T.Vector3().fromBufferAttribute(leafPivot,i);
   const axis=new T.Vector3().fromArray(leafAxis.array,3*i);
   assert(Math.abs(axis.length()-127)<1);
   let anchored=false;
   for(let j=i;j<i+n;j++){
     assert.equal(leafFold.getY(j),timing);
     assert(pivot.equals(new T.Vector3().fromBufferAttribute(leafPivot,j)));
     if(pivot.equals(new T.Vector3().fromBufferAttribute(position,j)))anchored=true;
   }
   assert(anchored,'leaf missing its stem');
   i+=n;
 }
 assert(fixed>0&&phases.size>100);
}
for(const t of [grove[0],pines[0]]){
 const sh={...T.ShaderLib.standard,uniforms:{}};
 t.g.children.find(o=>o.userData.y0!==undefined).material.onBeforeCompile(sh);
 assert.equal(sh.uniforms.uBreeze,meadowWind);
 assert(sh.vertexShader.includes('leafTurn(objectNormal,spin)'));
}
const blooms=lab.scene.getObjectByName('Wildflowers');
assert(blooms.isInstancedMesh&&blooms.count>50&&blooms.visible);
const flowerPose=new T.Matrix4();
for(let i=0;i<blooms.count;i++){
 blooms.getMatrixAt(i,flowerPose);
 const x=flowerPose.elements[12],z=flowerPose.elements[14];
 assert(m.distance(x,z)>1&&!plan.bare(x,z)&&m.bank(x,z)>.85);
}
plan.plantSeason('winter');assert(!blooms.visible);
plan.plantSeason('summer');assert(blooms.visible);
if(plan.festival){
 const beds=new Set(),hues=new Set(),tree=grove[0].g.children[1];
 const before=plan.booth.children.length;
 for(let round=0;round<2;round++){
   for(const s of ['spring','summer','autumn','winter']){
     plan.plantSeason(s);
     assert.equal(blooms.visible,s!=='winter');
     if(blooms.visible)beds.add(blooms.geometry);
     hues.add(tree.geometry.attributes.color.getX(0));
     assert.deepEqual(islandFinishAudit(plan.booth).gaps,[]);
   }
   assert(plan.booth.children.length<=before+3,'reuse festival decorations');
 }
 assert.equal(beds.size,3);assert.equal(hues.size,4);
 plan.plantSeason(season);
}
console.log('Grove',grove.length,pines.length,blooms.count);
function viewAt(x,z){
 p.set(x,m.field.at(x,z),z);lab.focus.copy(p);lab.goal.copy(p);
 for(let i=0;i<24;i++)lab.tick(.05);
 return Math.atan2(cam.position.y-p.y,cam.position.z-p.z);
}
const normal=viewAt(2,25);
for(const {x,z} of m.world.brook.lots){
 const side=viewAt(x+4.4,z),front=viewAt(x,z+3.8),rear=viewAt(x,z-3.1);
 if(x===10)assert(m.buildings.reveal.mix.value>.9,'reveal Pip beneath overhanging eaves');
 assert(Math.abs(side-normal)<.01&&Math.abs(front-normal)<.01,'keep the view level beside and in front');
 assert(rear>normal+.25,'lift behind the roof');
 assert(Math.abs(viewAt(x-4.4,z)-normal)<.01,'release after clearing a corner');
 assert.equal(m.buildings.reveal.mix.value,0);
}
lab.home();
function flood(origin,stop=null){
 const f=m.field,w=f.nx+1,seen=new Uint8Array(f.values.length);
 const cell=([x,z])=>Math.round((z-f.z0)/f.step)*w+Math.round((x-f.x0)/f.step);
 const queue=[cell(origin)];seen[queue[0]]=1;
 for(let i=0;i<queue.length;i++){
   for(const d of [1,-1,w,-w,w+1,w-1,-w+1,-w-1]){
     const k=queue[i]+d;
     if(seen[k])continue;
     const x=f.x0+k%w*f.step,z=f.z0+Math.floor(k/w)*f.step;
     if(!(stop&&stop(x,z))&&!m.wall(x,z)&&!m.support.blocked(p,x,z)){seen[k]=1;queue.push(k);}
   }
 }
 return pos=>!!seen[cell(pos)];
}
if(plan.landing){
 const rack=new T.Group();
 assert.equal(new Set(closetCatalog.map(item=>item.id)).size,105);
 for(const type of Object.keys(closetTypes)){
   const items=closetCatalog.filter(item=>item.type===type);
   assert.equal(items.length,15);
   for(let page=0;page<5;page++)
     assert.deepEqual(items.filter(x=>x.shelf===page).map(x=>x.cut),[0,1,2]);
   for(const entry of items){
     const {id,cut}=entry;
     const look={clothes:{}};
     closetSelect(look,type,entry);
     look.clothes=closetRead(JSON.parse(JSON.stringify(look.clothes)));
     const item=closetItem(look,type);
     assert.equal(item.id,id);
     if(type==='hat'||type==='specs')closetAccessory(type,item,rack);
     if(type==='legs'&&cut)closetSkirt(item,rack);
     if(type==='top'&&cut===2||type==='coat'&&cut===1||type==='blouse'&&cut<2)closetTrim(item,rack);
   }
 }
 assert.deepEqual(closetRead({top:{id:'coat-0-0'},specs:{id:'missing'}}),{});
 const outfits=new Set();
 for(const a of guideStarter.top)for(const b of guideStarter.legs)for(const c of guideStarter.shoes){
   const starter={clothes:closetRead(guideSets[0])};
   for(const id of [a,b,c]){
     const item=closetCatalog.find(x=>x.id===id);
     closetSelect(starter,item.type,item);
   }
   const saved=closetRead(starter.clothes);
   assert.equal(Object.keys(saved).length,3);
   outfits.add(JSON.stringify(saved));
 }
 assert.equal(outfits.size,27);
 const layered={clothes:{}};
 for(const id of ['top-0-0','coat-2-2','blouse-0-4']){
   const item=closetCatalog.find(x=>x.id===id);
   closetSelect(layered,item.type,item);
 }
 assert.deepEqual(layered.clothes,{blouse:{id:'blouse-0-4'}});
 assert.equal(rack.children.length,60);
 assert.deepEqual(islandFinishAudit(rack).gaps,[]);
 for(const m of rack.children){
   assert(m.geometry.attributes.uv);
   assert(m.geometry.attributes.position.array.every(Number.isFinite));
   m.geometry.dispose();m.material.map?.dispose();m.material.dispose();
 }
 const locks=creatorLocks();
 assert.equal(creatorCuts.length,5);
 assert.equal(closetItem({clothes:closetRead({hat:closetBeanie})},'hat'),closetBeanie);
 assert.equal(hatCuts.length,5);
 for(const [i,original] of creatorCuts.entries()){
   assert.equal(hatCuts[i].length,4);
   for(const cut of [original,...hatCuts[i]]){
     locks.geometry.dispose();locks.geometry=creatorGeometry(cut);
     assert(locks.geometry.index.count>0);
     assert(locks.geometry.attributes.position.array.every(Number.isFinite));
     assert.deepEqual(islandFinishAudit(locks).gaps,[]);
   }
 }
 locks.geometry.dispose();locks.material.dispose();
}
if(plan.days){
 // Catches are built lazily, so the ordinary story run misses most species.
 const fishKit=brookResourceKit(!!plan.ridge);
 for(const species of riverSpecies){
   const catchModel=riverModel(fishKit.craft,species);
   assert.deepEqual(islandFinishAudit(catchModel).gaps,[],species.id);
 }
 const reach=flood(plan.spawn);
 for(const pos of [...plan.sites,...plan.wood,...plan.stone,[0,8],[-14,3],[19,5]])assert(reach(pos),'unreachable '+pos);
 if(plan.ridge){
   // The falls and ladder terraces remain in view, but the river is
   // closed all the way to both beaches, including for returning saves.
   for(const pos of [[-5,-6],[-5,-9.6],[-5,-11],[-5,-15],[0,-19],[-31,0],[32,-20]]){
     assert(!reach(pos)&&m.wall(...pos)&&!m.onDeck(...pos)&&!Number.isFinite(m.travel(p,...pos)),'open crossing '+pos);
   }
   // Neighbours occupy their own collision discs. Check talking distance.
   for(const [x,z] of [plan.west,plan.east])
     assert([[1,0],[-1,0],[0,1],[0,-1]].some(([u,v])=>reach([x+u,z+v])));
   for(const pos of [[-5,-2.5],...y.morning.errands.sites.filter(n=>n.kind==='fish').map(n=>n.pos)])
     assert(reach(pos),'starting bank inaccessible '+pos);
   assert(Math.abs(m.field.at(-5,-15)-2.07)<.01&&Math.abs(m.field.at(0,-19)-3.57)<.01);
   assert.deepEqual(islandFinishAudit(lab.scene).gaps,[]);
   if(plan.clearings){
     if(plan.groves){
       // Only test authored planting, before a player changes the landscape.
       const defaults=grove.concat(pines);
       for(const [i,{x,z}] of defaults.entries()){
         for(const {x:u,z:v} of defaults.slice(0,i))
           assert(Math.hypot(x-u,z-v)>=5,'crowded default crowns '+[x,z,u,v]);
       }
       for(const [x,z] of plan.trees){
         for(const [u,v] of [...plan.wood,...plan.stone])
           assert(Math.hypot(x-u,z-v)>2,'tree at pickup '+[x,z,u,v]);
         for(const [u,v] of [[-14,8],[-8,12],[9,12.5],[11,-3]])
           assert(z<v||z>v+5||Math.abs(x-u)>2.4,'foreground tree '+[x,z,u,v]);
         for(const [u,v] of [plan.west,plan.east,...plan.sites])
           assert(Math.hypot(x-u,z-v)>3,'crowded campsite '+[x,z,u,v]);
       }
       for(const [,,x,z] of plan.treeMoves)
         assert(plan.trees.some(([u,v])=>x===u&&z===v),'lost saved tree '+[x,z]);
       for(const d of y.morning.drops)assert(d.g.scale.x<1.5,'oversized '+d.kind);
       for(const [x,z] of [[-13,-15],[1,-4],[-5,-2.5],[11,-3],[9,12.5],[-14,5],[19,7]])
         assert(plan.height(x,z)<.2,'overgrown view '+[x,z]);
     }
     // Both overlooks and the entire walk between them should work
     // without relying on a foreground tree disappearing over Pip.
     viewAt(-5,-2.5);
     for(const [x,z] of [[1,-4],[-5,-2.5]]){
       m.walkToCampMark(x,z);
       for(let j=0;j<90&&Math.hypot(p.x-x,p.z-z)>.11;j++){
         lab.tick(.05);
         assert(!m.trees.some(t=>t.alpha<.99&&Math.abs(t.x)<5&&t.z>=-4),'central bank crown');
       }
       assert(Math.hypot(p.x-x,p.z-z)<.11,'walk between river views');
     }
     const rushes=lab.scene.getObjectByName('Frosted rushes');
     const previous=zoneSeason;
     zoneSeason='winter';lab.tick(.05);
     assert(rushes.visible&&rushes.count===14,'mark finds in tall grass under snow');
     assert.deepEqual(islandFinishAudit(lab.scene).gaps,[]);
     zoneSeason=previous;lab.tick(.05);
     assert.equal(rushes.visible,previous==='winter');
     const loose=kind=>plan[kind].filter(pos=>plan.height(...pos)<.2);
     assert.equal(loose('wood').length,3);
     assert.equal(loose('stone').length,1);
     for(let z=11;z<=24;z+=.25)assert(plan.height(0,z)<.2,'clear arrival at '+z);
     assert(plan.height(0,19)<.2,'first visible twig is loose');
     for(const pos of [...plan.wood,...plan.stone])
       assert(plan.height(...pos)===0||plan.height(...pos)>.4,'ambiguous pickup '+pos);
   }
   console.log('Starting bank, closed estuary and terrace vista passed');
   lab.home();
 }else assert(!reach([0,-12])&&!reach([-31,0]));
 const wait=n=>{for(let j=0;j<n;j++)lab.tick(.05);};
 // No browser frames here, so the circle between scenes shuts at once. The walk through the door is played.
 hmIris.close=(point,then)=>{then();return true;};hmIris.open=()=>true;
 // Measure a standing Pip at the same point in the entrance animation.
 const pipHeight=()=>{
   const camera=pip.parent.userData.testCamera;
   const at=h=>pip.position.clone().add(new T.Vector3(0,h,0)).project(camera).y;
   return (at(1.54)-at(0))/2;
 };
 if(plan.clearings&&other&&!plan.homes.length){
   assert(!y.morning.backpack.hidden,'backpack visible on arrival');
   y.morning.backpack.onclick();lab.tick(.05);
   assert(y.morning.pockets&&!y.morning.owned.size,'open empty backpack before the mayor');
   y.shortcut('escape');lab.tick(.05);
   assert(!y.morning.pockets);
   const twig=y.morning.drops.find(d=>d.pos[0]===0&&d.pos[1]===19);
   viewAt(0,19.8);tap();wait(28);
   assert(twig.taken&&y.morning.bag.wood===1,'collect before the first conversation');
   for(const kind of ['wood','stone']){
     const d=y.morning.drops.find(d=>d.kind===kind&&!d.taken&&plan.height(...d.pos)>.4);
     const height=plan.height(...d.pos),count=y.morning.bag[kind];
     viewAt(d.pos[0],d.pos[1]+.88);tap();wait(28);
     assert(d.taken&&y.morning.bag[kind]===count+1,'hand pickup in tall grass '+kind);
     assert.equal(plan.height(...d.pos),height);
   }
   y.shortcut('b');lab.tick(.05);
   assert(y.morning.pockets&&!y.morning.owned.size);
   const {slots,tools}=y.morning.pack;
   for(const [i,count] of [2,1].entries()){
     const item=slots[tools.length+i];
     assert(!item.hidden&&item.innerHTML.includes('<b>'+count+'</b>'),'early pickup count');
   }
   y.shortcut('b');lab.tick(.05);
   assert(!y.morning.pockets);
   viewAt(...plan.spawn);
 }
 let homeHeight,turns=0,visited=false,checkedBank=false;
 // The headless world has no mirror. Observe the actual sleep-to-dawn handoff.
 const wardrobeDays=[];
 creatorDawn=day=>wardrobeDays.push(day);
 assert(y.morning.drops.some(d=>d.g.visible&&plan.height(...d.pos)>.2),'finds peek out before mowing');
 while(y.morning.wallet.day<12){
   wait(24);
   const {stage,targets,wallet,market}=y.morning;
   if(stage.id==='work'){
     for(const site of targets){
       const [x,z]=site.pos;
       assert([0,.84,-.84].some(dx=>[0,.84,-.84].some(dz=>reach([x+dx,z+dz]))),'blocked '+site.kind+' '+site.pos);
       if(site.water)assert(site.model.visible&&plan.bank(site.water.x,site.water.z)<0&&plan.bank(x,z)>0);
     }
   }
   assert(++turns<200,'loop '+stage.id+' '+stage.kind+' day '+wallet.day);
   const office=()=>{
     viewAt(...plan.host);tap();wait(45);assert.equal(y.visit?.owner,'host');
     assert(Math.abs(homeHeight-pipHeight())<.01,'Pip changes scale between rooms');
     assert.deepEqual(islandFinishAudit(pip.parent).gaps,[]);
     assert.equal(pip.parent.children.filter(o=>o.isPointLight).length,0);
     assert.deepEqual(islandFinishAudit(market.saleBasket()).gaps,[]);
   };
   const exitRoom=()=>{
     const start=pip.position.z;
     y.roomKey('s',true);wait(9);
     assert(y.visit&&pip.position.z>start+1.3,'walk onto the porch before exiting');
     wait(10);y.roomKey('s',false);assert(!y.visit);wait(30);
   };
   const {tale,bag}=y.morning;
   if(y.morning.busy){wait(110);continue;}
   if(!visited&&stage.kind==='fire'){
     // Let Rut reach the hearth, then stand on the far side. A branch beside
     // the path, or wood for the fire, comes before a chat.
     const seat=plan.help.west;
     for(let i=0;i<60&&Math.hypot(plan.west[0]-seat[0],plan.west[1]-seat[1])>.6;i++)wait(10);
     assert(Math.hypot(plan.west[0]-seat[0],plan.west[1]-seat[1])<.61,'Rut walks to the hearth');
     const [x,z]=plan.west;
     viewAt(x-1.2,z);p.x=plan.west[0]-1.2;p.z=plan.west[1];lab.goal.copy(p);tap();wait(5);
     assert(y.morning.talking,'talk to a friend without an assignment');
     for(let i=0;i<8&&y.morning.talking;i++)tap();
     assert.equal(y.morning.stage,stage,'a hint must not advance the story');
     visited=true;
   }
   if(!checkedBank&&stage.kind==='fish'){
     wait(205);
     assert(Math.hypot(plan.east[0]-plan.help.east[0],plan.east[1]-plan.help.east[1])<1.4,'Tage arrives beside the water');
     assert.deepEqual(islandFinishAudit(lab.scene).gaps,[]);
     const e=y.morning.errands;
     const schools=e.sites.filter(n=>n.water&&n.pos[0]===-11);
     assert.equal(schools.length,3);
     for(const [id,count] of [['twig',1],['reel',2],['gold',3],['twig',1]]){
       e.useRod(id);
       assert.equal(schools.filter(n=>e.canReach(n)).length,count);
       assert.equal(schools.filter(n=>n.model.visible).length,count,'only reachable fish get rings');
       assert(schools.every(n=>n.shadow.visible&&plan.bank(n.water.x,n.water.z)<0));
       assert.equal(e.find('fish').filter(n=>schools.includes(n)).length,count);
       assert.deepEqual(islandFinishAudit(pip).gaps,[]);
     }
     checkedBank=true;
   }
   if(stage.actor==='host'&&plan.office){
     office();market.speak();wait(4);
     for(let i=0;i<8&&market.dialog;i++)market.dialog.ok();
     exitRoom();
   }else if(stage.actor||targets[0]&&['west','east'].includes(targets[0].kind)){
     if(stage.feast)assert.deepEqual(islandFinishAudit(lab.scene).gaps,[]);
     if(!stage.auto){
       const actor=tale.meeting()&&'${level}'==='low'?'east':stage.actor||targets[0].kind;
       const [x,z]=plan[actor];viewAt(x,z+1);p.x=plan[actor][0];p.z=plan[actor][1]+1;lab.goal.copy(p);tap();
     }
     wait(6);assert(y.morning.talking,'no conversation '+stage.id);
     if(stage.joke==='wobble'){
       assert(plan.film&&y.dogTarget(),'the companion joins the first greeting');
       // viewAt teleports Pip alone. Allow the pup to cross from the last test location.
       const [tx,tz]=y.dogTarget(),q=dog.g.position;
       assert(Math.hypot(tx-p.x,tz-p.z)<1);
       for(let i=0;i<180&&Math.hypot(tx-q.x,tz-q.z)>.12;i++)wait(1);
       assert(Math.hypot(tx-q.x,tz-q.z)<=.12,'dog reaches the greeting mark');
       assert.deepEqual(islandFinishAudit(plan.booth).gaps,[]);
       assert.deepEqual(islandFinishAudit(lab.scene).gaps,[]);
       assert(cam.position.toArray().every(Number.isFinite));
     }
     for(let i=0;i<8&&y.morning.talking;i++)tap();
     wait(43);
   }else if(stage.id==='pitch'){
     const [x,z]=plan.sites[plan.homes.length];
     y.shortcut('t');viewAt(x,z+3.3);
     assert(y.morning.candidate.valid,'bad site '+x);
     tap();wait(115);assert(y.morning.reviewing);y.shortcut('e');wait(8);
   }else if(stage.id==='rest'){
     if(wallet.day===3||wallet.day===6){
       office();
       const key=wallet.day===3?'light':'goldRod',price=wallet.day===3?20:32;
       const before=wallet.coins;
       market.buy(key);market.dialog.ok();market.buy(key);
       assert.equal(wallet.coins,before-price);
       assert(market.goods.includes(key));
       const hall=market.workshop;
       for(const {block} of Object.values(hall.displays)){
         for(const o of hall.obstacles)if(o!==block)
           assert(Math.abs(o.x-block.x)>=o.a+block.a||Math.abs(o.z-block.z)>=o.b+block.b,'display overlaps furniture');
       }
       assert.deepEqual(islandFinishAudit(pip.parent).gaps,[]);
       const saved=market.exportState();
       exitRoom();assert(market.restoreState(saved));
       assert.deepEqual(market.exportState(),saved);
       if(key==='goldRod'){
         assert.equal(y.morning.pack.icons.rod,y.morning.pack.icons.goldRod);
         assert(y.morning.errands.sites.filter(n=>n.water).every(n=>y.morning.errands.canReach(n)));
       }
       assert(market.furniture.has('plant'));
     }
     const [x,z]=targets[0].pos;viewAt(x,z);tap();wait(45);assert(y.visit);
     if(wallet.day===1){
       assert.equal(wallet.coins,12);market.sleep();assert.equal(y.visit.phase,'inside');
       homeHeight=pipHeight();assert(homeHeight>.25&&homeHeight<.35);
       market.decorate('bed');market.confirm();
       assert.equal(market.furniture.get('bed').turn,0);
       market.decorate('bed');market.adjust(0,0,1);market.confirm();
       assert.equal(market.furniture.get('bed').turn,1);
       const simpleRoom=market.exportState();
       for(const id of ['mat','table','mug','mug2']){
         market.decorate(id);market.confirm();assert(market.furniture.has(id),id);
       }
       assert.equal(market.furniture.get('mug').on,'table');
       const fixed=JSON.stringify(market.exportState());
       market.decorate('table');market.adjust(.25,0,1);
       assert.equal(JSON.stringify(market.exportState()),fixed);
       market.confirm(true);assert.equal(JSON.stringify(market.exportState()),fixed);
       assert.deepEqual(islandFinishAudit(pip.parent).gaps,[]);
       assert.equal(pip.parent.children.filter(o=>o.isPointLight).length,1);
       exitRoom();
       const decorated=market.exportState();assert(market.restoreState(decorated));
       assert.deepEqual(market.exportState(),decorated);
       assert(market.restoreState(simpleRoom));
       viewAt(x,z);tap();wait(45);
     }else if(wallet.day===2){
       market.decorate('plant');market.adjust(3,0);market.confirm();assert(market.furniture.has('plant'));
     }
     const evening=wallet.day;
     market.sleep();
     const phases=new Set();
     for(let i=0;i<480;i++){
       wait(1);
       if(y.sleepView)phases.add(y.sleepView.phase);
       if(wallet.day===evening+1&&y.visit?.phase==='inside'&&!y.sleepView)break;
     }
     assert.equal([...phases].join(','),'evening,night,morning');
     assert.equal(wallet.day,evening+1);
     assert.equal(wardrobeDays.at(-1),wallet.day);
     assert.equal(wardrobeDays.length,evening);
     const tidy=y.morning.errands.find('scrap');
     assert.equal(tidy.length,3);
     for(const site of tidy)assert(reach(site.pos),'blocked cleanup '+site.pos);
     assert.deepEqual(islandFinishAudit(lab.scene).gaps,[]);
     assert(plan.office,'mayor built workshop overnight');
     wait(32);assert.equal(y.visit?.owner,'pip','wake up in bed');
     assert.equal(y.visit.phase,'inside');
     // Pip walked to bed last night, so the morning starts beside it.
     const cot=market.furniture.get('bed');
     assert(Math.abs(pip.position.x-cot.x)<cot.a+.33&&Math.abs(pip.position.z-cot.z)<cot.b+.33,'wake beside the bed');
     pip.position.set(0,pip.position.y,1.16);
     exitRoom();
   }else if(targets[0]?.door){
     office();market.buy('goldRod');assert(!wallet.goldRod);
     if(stage.kind==='shop'){
       market.buy('plant');assert(market.goods.includes('plant'));
     }else{
       const wood=bag.wood;
       y.roomKey('q',true);assert(market.dialog?.move);
       y.roomKey('e',true);assert.equal(y.morning.active,stage.tool);
       const paid=bag.wood;
       assert.equal(paid,wood-(stage.tool==='rod'?2:1));
       wait(15);assert.equal(market.visit.phase,'craft');
       assert(pip.getObjectByName('Workshop action').visible);
       assert.deepEqual(islandFinishAudit(pip.parent).gaps,[]);
       y.roomKey('e',true);market.craftTool(stage.tool);wait(36);
       assert.equal(bag.wood,paid);assert(!market.dialog,'show the tool before the card');
     }
     if(stage.kind!=='shop'){
       wait(18);
       assert(pip.children.some(o=>o.visible&&o.userData.item===stage.tool&&o.position.y>2),'raise crafted '+stage.tool);
       assert(limbs.filter(l=>l.arm).every(l=>Math.abs(l.g.rotation.z)>2));
       wait(20);assert(!pip.getObjectByName('Workshop action').visible);
     }
     market.dialog.ok();assert(!market.visit.reward,'no duplicate celebration');
     exitRoom();
     assert(!pip.children.some(o=>o.visible&&o.name==='Raised gift'));
   }else{
     assert(targets.length,'missing sites');
     const n=targets[0],[x,z]=n.pos;
     viewAt(x,z+.88);pip.rotation.y=Math.PI;
     const tool=n.tool;
     if(tool&&y.morning.active!==tool)y.shortcut(String(y.morning.pack.tools.indexOf(tool)+1));
     const grass=n.g&&plan.height(...n.pos);
     if(n.kind==='bug'){p.x=n.pos[0];p.z=n.pos[1]+.5;}
     tap();
     if(n.kind==='fish'){
       assert(n.shadow.visible);
       assert(Math.abs(pip.rotation.y-Math.atan2(n.water.x-p.x,n.water.z-p.z))<.01);
     }
     for(let j=0;j<125&&y.morning.busy;j++)lab.tick(.05);
     if(n.g)assert.equal(plan.height(...n.pos),grass,'pickup must leave grass intact');
     assert(n.taken||n.done||n.kind==='apple'||n.kind==='fish'||n.pit,'action '+n.kind);
   }
 }
 assert(visited&&checkedBank);assert(y.morning.wallet.cleared);
 assert(y.morning.wallet.goldRod);assert.equal(y.morning.wallet.coins,12+9*12-52);
 // Audit the two guest rooms while their furniture and residents are attached.
 for(const owner of ['west','east']){
   const {market,stage}=y.morning;
   market.enter(plan.homes.find(h=>h.owner===owner));wait(29);
   y.roomKey('e',true);assert(market.dialog?.writer,'chat inside '+owner);
   for(let i=0;i<8&&market.dialog;i++)market.dialog.ok();
   assert(!market.dialog);assert.equal(y.morning.stage,stage);
   assert.equal(y.visit?.owner,owner);
   assert(Math.abs(homeHeight-pipHeight())<.01,'guest tent camera scale');
   assert.deepEqual(islandFinishAudit(pip.parent).gaps,[]);
   y.morning.market.leave();assert(!y.visit);
 }
 // Keep fixture exports at the original tent. Exercise an ordered home on
 // the real overnight transition in the regular coverage run.
 if(!process.env.PIPS_MORNING_FIXTURE){
   const {market,wallet}=y.morning,save=market.exportState(),coins=wallet.coins;
   save.house.order={to:1,day:wallet.day+1};
   assert(market.restoreState(JSON.parse(JSON.stringify(save))));
   market.enter(plan.homes.find(h=>h.owner==='pip'));wait(30);
   market.sleep();wait(480);
   const built=market.exportState();
   assert.equal(built.house.level,1);assert.equal(built.house.balance,24);
   assert.equal(wallet.coins,coins);assert.deepEqual(built.furniture,save.furniture);
   assert.deepEqual(islandFinishAudit(pip.parent).gaps,[]);
   assert.deepEqual(islandFinishAudit(plan.pipShelter).gaps,[]);
   market.key('arrowdown',true);market.key('arrowdown',false);assert(!market.dialog);
   market.key('q',true);assert(market.dialog);market.leave();
   market.decorate('light');market.confirm();wait(2);
   assert(market.furniture.has('light'));
   if(!gfxLow)assert(pip.parent.children.some(o=>o.isPointLight&&o.visible&&o.intensity>0));
   market.leave();
   built.house.decor=['velvet#1','reading#2','pendant#3','tide#4','quilt#5','sofa#6','monstera#7','smallMat#8'];
   market.restoreState(built);market.enter(plan.homes.find(h=>h.owner==='pip'));wait(25);
   for(const id of ['table',...built.house.decor]){
     market.decorate(id);wait(2);market.confirm();wait(2);
     assert(market.furniture.has(id),id);
   }
   assert.equal(market.furniture.get('reading#2').on,'table');
   // Walk over, sit or lie down, and get up again on a free spot.
   for(const [id,seat] of [['velvet#1',0],['sofa#6',0],['sofa#6',1],['quilt#5',0],['bed',0]]){
     market.use(market.furniture.get(id),seat);wait(90);
     assert.equal(market.visit.seat?.key,id);
     market.key('w',true);market.key('w',false);wait(45);assert(!market.visit.seat,id);
     assert(![...market.furniture.values()].some(o=>!o.rug&&!o.on&&!o.wall&&!o.ceiling&&Math.abs(pip.position.x-o.x)<o.a+.2&&Math.abs(pip.position.z-o.z)<o.b+.2),id);
   }
   market.leave();
   // The pieces that sound, in the full-size home. Every setting plays and
   // moves, one piece at a time, and leaving stops it.
   market.restoreState({...built,furniture:[{key:'bed',x:3.3,z:-3.3,turn:0},{key:'table',x:1.65,z:-2.75,turn:0}],house:{...built.house,level:5,decor:['piano#1','metronome#2','tape#3','tv#4']}});
   market.enter(plan.homes.find(h=>h.owner==='pip'));wait(25);
   for(const id of ['tape#3','piano#1','tv#4']){
     market.decorate(id);wait(2);market.confirm();wait(2);
     assert(market.furniture.has(id),id);
   }
   for(const [id,steps] of [['tape#3',3],['tv#4',4]])for(let i=0;i<=steps;i++){
     market.player.press(market.furniture.get(id));wait(20);
     assert.equal(market.player.now?.key,i<steps?id:undefined);
     if(i===steps-1)assert.deepEqual(islandFinishAudit(pip.parent).gaps,[]);
   }
   market.player.press(market.furniture.get('tape#3'));wait(5);
   market.decorate('tape#3');assert(!market.player.now);market.confirm(true);
   market.use(market.furniture.get('piano#1'),0);wait(120);
   assert.equal(market.visit.seat?.key,'piano#1');
   for(let i=0;i<5;i++){market.player.key(market.furniture.get('piano#1'),i);wait(4);}
   assert.equal(market.player.now.key,'piano#1');
   market.key('w',true);market.key('w',false);wait(45);
   assert(!market.visit.seat&&!market.player.now);
   assert.deepEqual(islandFinishAudit(pip.parent).gaps,[]);
   market.decorate('metronome#2');wait(2);market.confirm();
   if(market.editing)market.confirm(true);
   else{market.player.press(market.furniture.get('metronome#2'));wait(20);assert.equal(market.player.now.key,'metronome#2');}
   market.leave();assert(!market.player.now);
   const main=plan.homes.find(h=>h.owner==='pip');
   for(let level=2;level<=7;level++){
     const house={level,balance:0,floor:1,wall:2,roof:2,mailbox:2};
     if(level>=3)house.door=2;
     if(level>=4){house.siding=2;house.style=1;}
     if(level>=5)house.side=1;
     market.restoreState({...save,house});market.enter(main);wait(25);
     assert.deepEqual(islandFinishAudit(pip.parent).gaps,[]);
     assert.deepEqual(islandFinishAudit(plan.pipShelter).gaps,[]);
     assert.equal(plan.pipPost[0],main.pos[0]+(level>=5?2.25:-2.25));
     market.leave();
   }
   assert.deepEqual(islandFinishAudit(lab.scene).gaps,[]);
 }
 // Exercise every family on the same staggered beds, then return to wood.
 const garden=y.morning.errands,origin={x:-1.35,z:16};
 for(const level of [0,1,2,0]){
   for(const key of ['can','net','shovel']){
     garden.useGarden(key,level);
     const action=garden.practicePlot(key,level,origin);
     assert(garden.canReach(action));
     if(key==='can'){
       const wet=garden.wateringBeds(action.pit);
       assert.equal(wet.length,[1,6,9][level]);
       assert(wet.every(o=>o.planted&&!o.wet));
     }else{
       for(let other=0;other<3;other++){
         const test=key==='net'?{flight:[1,1.55,2.2][other]}:{hardness:other+1};
         assert.equal(garden.canReach(test),other<=level);
         if(other>level)assert.equal(garden.begin(test),null);
       }
     }
     assert.deepEqual(islandFinishAudit(lab.scene).gaps,[]);
   }
 }
 const kit=brookResourceKit(true);
 for(const id of Object.keys(morningTools.axe))assert.deepEqual(islandFinishAudit(morningAxe(kit.craft,kit.v,id)).gaps,[]);
 for(const id of woodcraftSamples)assert.deepEqual(islandFinishAudit(morningMaterial(kit.craft,kit.v,id)).gaps,[]);
 console.log('Days complete');
}else if(plan.landing){

 const reach=flood(plan.spawn);
 assert(!plan.paths.length&&!m.world.brook.lots.length);
 for(const pos of [...plan.sites,...plan.wood,...plan.stone,[0,8],[0,29],[-14,3],[19,5]])assert(reach(pos),'unreachable '+pos);
 assert(!reach([-31,0])&&!reach([0,-21])&&!reach([0,34]));
 go(0,29);assert(p.y<m.sea,'walk into the shallows');go(0,21);go(0,8.2);
 function wait(n){for(let j=0;j<n;j++)lab.tick(.05);}
 const heads=[],residents=[];
 lab.scene.traverse(o=>{
   if(o.name==='Camp speaker')heads.push(o);
   if(o.name==='Camp resident')residents.push(o);
 });
 assert.equal(heads.length,3);
 const castHeights=residents.map(actor=>{
   assert(Number.isFinite(actor.eyeHeight));
   const box=new T.Box3().setFromObject(actor);
   return box.max.y-box.min.y;
 });
 // Stowed tools and spare clothing are still attached to Pip's skeleton.
 const puffer=pb.getObjectByName('Jacket');
 assert(puffer?.isSkinnedMesh && puffer.skeleton.bones.length===16);
 assert.equal(pb.getObjectByName('Face').material.map,PIP2.refs.portrait);
 assert(pb.getObjectByName('Beanie') && pb.getObjectByName('ScarfEnd'));
 const pipBox=new T.Box3();
 pb.updateWorldMatrix(true,true);
 pb.traverseVisible(o=>{
   if(!o.isMesh)return;
   o.geometry.computeBoundingBox();
   pipBox.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld));
 });
 const pipHeight=pipBox.max.y-pipBox.min.y;
 console.log('Camp heights',castHeights,'Pip',pipHeight);
 assert(castHeights.every(h=>h>pipHeight*.78&&h<pipHeight*1.16));
 assert(Math.max(...castHeights)-Math.min(...castHeights)>.17);
 const portrait=heads.find(h=>h.getObjectByName('Head'));
 assert(portrait && portrait.getObjectByName('Ear.L'));
 assert.equal(portrait.getObjectByName('Spectacles').parent,portrait);
 const mayorChest=portrait.parent;
 assert.equal(mayorChest.getObjectByName('Rosette').parent,mayorChest);
 assert(mayorChest.getObjectByName('Shawl').material.map);
 for(const actor of [...residents,pb])assert.deepEqual(islandFinishAudit(actor).gaps,[]);
 mayorChest.parent.traverse(o=>{
   if(o.material?.isMeshStandardMaterial){
     assert(o.material.roughness>=.85 && o.material.metalness===0 && !o.material.roughnessMap);
   }
 });
 const knit=plan.mayor.getObjectByName('Jacket');
 function checkSkin(mesh){
   assert(mesh.isSkinnedMesh);
   const {skinWeight}=mesh.geometry.attributes;
   let blended=0;
   for(let i=0;i<skinWeight.count;i++){
     const w=new T.Vector4().fromBufferAttribute(skinWeight,i);
     assert(Math.abs(w.x+w.y+w.z+w.w-1)<.0001);
     if(w.y>.05)blended++;
   }
   assert(blended>20,mesh.name+' needs soft joints');
   for(const side of ['L','R']){
     for(const key of ['Wrist','Forearm','Arm','Thigh','Shin','Ankle']){
       const bone=mesh.skeleton.getBoneByName(key+'.'+side);
       assert(bone?.isBone);
     }
   }
 }
 checkSkin(knit);checkSkin(puffer);
 for(const side of ['L','R']){
   const leg=pb.getObjectByName('Leg.'+side);
   checkSkin(leg);
   assert.equal(leg.skeleton,puffer.skeleton);
   assert.equal(pb.getObjectByName('Hand.'+side).parent.name,'Wrist.'+side);
 }
 // The mayor's cuffs blend into the forearms on each side.
 for(const side of ['L','R']){
   const {skinIndex,skinWeight}=knit.geometry.attributes;
   const joint=knit.skeleton.getBoneByName('Forearm.'+side);
   const id=knit.skeleton.bones.indexOf(joint);
   assert(knit.parent.getObjectByName('Paw.'+side).skeleton===knit.skeleton);
   assert(skinIndex.array.some((j,i)=>j===id&&skinWeight.array[i]>.7));
 }
 // Play actual exported poses. Both arms should trail during the sprint,
 // and a full loop must return to the same contact with no mesh rewrites.
 const runner=PIP2.refs;
 const shin=puffer.skeleton.getBoneByName('Shin.R');
 const legPos=pb.getObjectByName('Leg.R').geometry.attributes.position;
 const revision=legPos.version;
 runner.campStride(0,1,1);
 const contact=shin.quaternion.clone();
 for(const side of ['L','R'])assert(puffer.skeleton.getBoneByName('Arm.'+side).rotation.x>.75);
 runner.campStride(.625,1,1);
 assert(shin.rotation.x>1.3);
 runner.campStride(1,1,1);
 assert(Math.abs(contact.dot(shin.quaternion))>.99999);
 assert.equal(legPos.version,revision);
 runner.campStride(0,0,0);
 // Sample between keys too. The tool must stay in the palm through twists
 // and the jacket must take both shoulder sockets with it.
 const leadArm=limbs.find(l=>l.arm&&l.g.position.x<0),prop=new T.Group();
 leadArm.g.add(prop);
 // Rotating inside a nonuniform scale used to shear the skull and stretch the
 // jacket. The full Gram matrix detects both changes, including diagonal shear.
 const rigidParts=[pb.getObjectByName('Face'),runner.torso];
 function shape(part){
   const axes=[0,1,2].map(i=>new T.Vector3().setFromMatrixColumn(part.matrixWorld,i));
   return axes.flatMap(a=>axes.map(b=>a.dot(b)));
 }
 pb.updateWorldMatrix(true,true);
 const restShape=rigidParts.map(shape);
 for(const [kind,keys] of Object.entries(morningKeys)){
   assert.equal(keys[0][0],0);assert.equal(keys[keys.length-1][0],1);
   keys.forEach((key,i)=>assert(key.length===(['dig','fish','bug','tree'].includes(kind)?12:10)&&(!i||key[0]>keys[i-1][0])));
   for(let frame=0;frame<=60;frame++){
     morningAct(runner,leadArm,prop,keys,frame/60);
     pb.updateWorldMatrix(true,true);
     rigidParts.forEach((part,i)=>assert(shape(part).every((v,j)=>Math.abs(v-restShape[i][j])<.00001),kind+' distorted '+part.name));
     for(const l of limbs)if(l.arm){
       const socket=runner.torso.localToWorld(new T.Vector3(-l.s*.211,1.042,0));
       assert(socket.distanceTo(l.g.getWorldPosition(new T.Vector3()))<.001,kind+' shoulder');
     }
     if(['shake','dinner','pitch','seed'].includes(kind))continue;
     const palm=leadArm.chain[2].localToWorld(new T.Vector3(-.054,-.056,.003));
     const handle=prop.localToWorld(new T.Vector3(0,kind==='grow'?0:-.36,0));
     assert(handle.distanceTo(palm)<.001,kind+' grip '+frame);
     if(kind==='dig'&&frame>=25&&frame<=37){
       const left=prop.localToWorld(new T.Vector3(0,-1.06,-.08));
       const right=prop.localToWorld(new T.Vector3(0,-1.06,.08));
       assert(Math.abs(left.y-right.y)<.001,'shovel landed on one corner');
     }
     if(['fish','bug','tree','dig'].includes(kind)){
       const second=leadArm.partner.chain[2].localToWorld(new T.Vector3(.054,-.056,.003));
       const grip=prop.localToWorld(new T.Vector3(0,-.36+(['fish','bug'].includes(kind)?.136:-.136),0));
       assert(grip.distanceTo(second)<.001,kind+' support grip '+frame+' '+grip.distanceTo(second));
     }
   }
 }
 // The old pickup recoil lifted the find to Pip's mouth like a bite.
 for(let frame=0;frame<=60;frame++){
   strideGather(runner,{gather:'hand',distance:.86,contact:.6},morningPickupPhase(frame/60),leadArm,null);
   pb.updateWorldMatrix(true,true);
   const palm=leadArm.chain[2].localToWorld(new T.Vector3(-.054,-.056,.003));
   assert(palm.y<leadArm.g.getWorldPosition(new T.Vector3()).y-.08,'pickup lifted to face '+frame);
 }
 leadArm.g.remove(prop);
 strideRun(runner,0,false,0,0,false);
 const painted=portrait.getObjectByName('Head');
 assert(painted.material.map && painted.geometry.attributes.uv);
 const bunny=plan.neighbours.west,duck=plan.neighbours.east;
 const snout=bunny.getObjectByName('RabbitFace'),bill=duck.getObjectByName('Beak');
 assert(snout.material.map && duck.getObjectByName('DuckFace').material.map);
 // Use the real imported materials, including rigid and skinned variants.
 const down=duck.getObjectByName('DuckFace'),beak=duck.getObjectByName('Bill');
 assert.equal(pb.getObjectByName('Face').material.userData.islandFinish,'skin');
 assert.equal(bunny.getObjectByName('Daisy').parent.name,'Wrist.R');
 assert.equal(puffer.material.userData.islandFinish,gfxLow?'cloth':'puffer');
 assert.equal(beak.material.userData.islandFinish,gfxLow?'fur':'bill');
 for(const [part,finish] of [[snout,'plush'],[painted,'plush'],[down,'down'],[knit,'castKnit']]){
   const {material,geometry}=part;
   for(const attr of Object.values(geometry.attributes))assert.equal(attr.count,geometry.attributes.position.count);
   const sh={...T.ShaderLib.standard,uniforms:{}};
   material.onBeforeCompile(sh);
   if(gfxLow){
     assert(!sh.uniforms.uCampPile);
     continue;
   }
   assert.equal(material.userData.islandFinish,finish);
   assert.equal(sh.uniforms.uCampPile.value,campPileTexture());
   assert.equal(sh.uniforms.uCampWet,islandFilm);
   assert.equal(sh.fragmentShader.includes('vPileUV'),finish!=='castKnit');
 }
 for(const scout of [bunny,duck]){
   const garment=scout.getObjectByName('Jacket');
   checkSkin(garment);
   const left=scout.getObjectByName('Thigh.L'),right=scout.getObjectByName('Thigh.R');
   scout.step(.012,.5);
   scout.perform(.05,1,false,0,0);
   assert(left.rotation.x*right.rotation.x<0);
   if(scout===bunny){
     // The legs alternate, but the flower travels between the paws.
     for(const joint of ['Arm','Forearm']){
       const l=scout.getObjectByName(joint+'.L'),r=scout.getObjectByName(joint+'.R');
       assert(l.quaternion.angleTo(r.quaternion)<.001);
     }
   }
   assert(scout.getObjectByName('Shin.L').rotation.x>0);
   scout.step(null,.5);
   scout.perform(.05,1,false,0,0);
   assert(Math.abs(left.rotation.x)<.001);
 }
 assert(pb.userData.head.scale.x>=PIP2.refs.look.head*1.15);
 const idlePose=heads.map(h=>h.rotation.z),pipPose=pb.userData.head.rotation.x;
 wait(12);
 assert(heads.every((h,i)=>h.rotation.z!==idlePose[i]));
 assert.notEqual(pb.userData.head.rotation.x,pipPose);
 const bundles=()=>pip.children.filter(c=>c.name==='Rolled tent'&&c.visible);
 function receive(k){
   tap();assert(y.morning.talking&&y.choosing);
   const card=y.morning.bubble;
   assert.equal(card.className,'dialogue');
   assert(card.innerHTML.includes('<b>1</b>')&&card.innerHTML.includes('<svg'));
   assert(card.letters.map(l=>l.textContent).join('').includes(k==='blade'?'machete':'tält'));
   wait(14);assert(card.letters[3].style.visibility&&!card.letters.at(-1).style.visibility);
   const mouths=[painted,snout,bill];
   const jaw=o=>o===bill?o.rotation.x:o.material.map.offset.y;
   const rest=mouths.map(jaw);
   const changed=new Set();
   for(let j=0;j<5;j++){
     wait(1);
     mouths.forEach((o,i)=>{if(Math.abs(jaw(o)-rest[i])>.001)changed.add(o);});
   }
   assert.equal(changed.size,1);
   assert(changed.has(k==='blade'?painted:mouths[plan.homes.length]));
   y.shortcut('e');assert(y.morning.talking&&card.letters.at(-1).style.visibility);
   wait(15);
   assert(mouths.every(o=>Math.abs(jaw(o))<.001));
   y.shortcut('e');wait(18);
   assert(y.finishing&&Math.abs(pip.rotation.y)<.01&&limbs.filter(l=>l.arm).every(l=>Math.abs(l.g.rotation.z)>2));
   if(k==='tent'){
     assert.equal(bundles().length,1);
     assert(bundles()[0].position.y>2 && bundles()[0].position.x===0);
     assert.equal(bundles()[0].userData.colour,2*plan.homes.length);
   }else{
     assert(!bundles().length);
     assert(pip.children.some(o=>o.visible&&o.userData.item===k&&o.position.y>2));
   }
   wait(24);assert.equal(y.morning.active,k);
   if(k==='tent'){
     const hand=pb.getObjectByName('Hand.L');
     pb.updateWorldMatrix(true,true);
     const grip=hand.localToWorld(new T.Vector3(-.054,-.056,.003));
     assert(grip.distanceTo(bundles()[0].getWorldPosition(new T.Vector3()))<.001,'roll handle missed palm');
   }
 }
 function pitch(i){
   const [x,z]=plan.sites[i];
   const mask=m.world.yard.wild.image.data,prior=mask.slice();
   y.shortcut('q');y.shortcut('e');
   viewAt(x,z+3.3);
   assert(y.morning.preview&&y.morning.candidate.valid,'bad site '+i);
   const centre=4*(Math.floor((z+48)*4)*384+Math.floor((x+48)*4));
   assert.equal(bundles()[0].userData.colour,i*2);
   y.morning.swap.onclick();wait(1);
   assert.equal(bundles()[0].userData.colour,i*2+1);
   y.morning.swap.onclick();wait(1);
   assert.deepEqual(mask,prior,'preview must not clear grass');
   tap();
   assert(!bundles().length);
   assert.equal(mask[centre+1],255,'even short turf clears on the first frame of setup');
   assert.equal(plan.height(x,z),0);
   wait(119);assert(y.morning.reviewing);
   if(i===1){
     y.shortcut('arrowleft');wait(5);assert(pb.userData.head.rotation.y<-.6);
     y.shortcut('d');wait(5);assert(pb.userData.head.rotation.y>.6);
     y.shortcut('w');y.shortcut('e');wait(8);assert.equal(plan.homes.length,1);
     assert.deepEqual(mask,prior,'reject restores the original grass');
     assert.equal(bundles()[0].userData.colour,2);
     y.shortcut('t');tap();wait(119);
   }
   y.shortcut('a');y.shortcut('arrowright');y.shortcut('e');wait(9);
   assert.equal(plan.homes.length,i+1);
   assert.equal(plan.homes[i].colour,i*2);
   assert.equal(mask[centre+1],255);
   assert(!bundles().length);
   const models=lab.scene.children.filter(g=>g.name==='Pitched tent');
   assert.equal(models.length,i+1);assert(models.every(g=>g.scale.x===1.5));
   for(const [j,g] of models.entries()){
     assert.deepEqual([g.position.x,g.position.z],plan.homes[j].pos);
     let surfaces=0;
     g.traverseVisible(mesh=>{
       if(!mesh.isMesh)return;
       const shader={...T.ShaderLib[mesh.material.isMeshLambertMaterial?'lambert':'standard'],uniforms:{}};
       mesh.material.onBeforeCompile(shader,renderer);
       for(const source of [shader.vertexShader,shader.fragmentShader])
         assert.equal(source.split('uniform vec4 uSight;').length-1,1,'camera cutaway applied more than once to tent '+(j+1));
       surfaces++;
     });
     assert(surfaces>1,'tent must have visible canvas and frame');
   }
 }
 y.morning.chart.onclick();assert(y.morning.chart.innerHTML.includes('328 240'));y.dismissMap();
 receive('tent');assert(y.morning.drops.every(d=>!d.g.visible));
 pitch(0);assert.equal(y.morning.job,'report');
 viewAt(0,8.2);receive('blade');
 for(const kind of ['wood','stone']){
   const d=y.morning.drops.find(d=>d.kind===kind);
   assert(!d.g.visible);
   viewAt(d.pos[0],d.pos[1]+.89);pip.rotation.y=Math.PI;
   tap();
   const blade=pb.getObjectByName('Camp machete'),hand=pb.getObjectByName('Hand.L');
   let samples=0,lastTip,lastEdge;
   for(let j=0;j<19;j++){
     wait(1);
     if(j===8){
       // Facing north means local -X is world east. The leading tufts
       // should already be short while the far side still hides its loot.
       const [x,z]=d.pos;
       assert(plan.height(x+.68,z)<.2 && plan.height(x-.68,z)>.8,'cut must travel with the stroke');
       assert(!d.g.visible,'centre pickup revealed before the edge arrived');
     }
     if(j===11)assert(d.g.visible,'pickup should appear before the backswing ends');
     if(!blade.visible)continue;
     pb.updateWorldMatrix(true,true);
     const tip=blade.localToWorld(new T.Vector3(0,-.96,0));
     const edge=blade.localToWorld(new T.Vector3(.05,-.96,0)).sub(tip).normalize();
     // Compare the displacement with the edge halfway between frames.
     if(j>=7&&j<=9){
       assert(edge.clone().add(lastEdge).normalize().dot(tip.clone().sub(lastTip).normalize())>.72,'machete swung flat against the grass');
     }
     lastTip=tip;lastEdge=edge;
     const handle=blade.localToWorld(new T.Vector3(0,-.36,0));
     const palm=hand.localToWorld(new T.Vector3(-.054,-.056,.003));
     assert(handle.distanceTo(palm)<.001,'Pip grip slipped');
     samples++;
   }
   assert(samples>=6 && d.g.visible&&plan.height(...d.pos)===0);
   tap();assert.equal(y.morning.busy.duration,.64);
   wait(4);assert(!d.taken); // tap itself advances one 50 ms frame.
   wait(1);assert(d.taken&&!y.building,'free to walk at hand contact');
   wait(8);assert.equal(y.morning.bag[kind],1);assert(!y.building);
 }
 for(const [key,i] of [['west',1],['east',2]]){
   assert.equal(y.morning.targets[0].kind,key);
   const [x,z]=plan[key];viewAt(x,z+1.12);receive('tent');pitch(i);
   if(i===1){viewAt(0,8.2);chat();}
 }
 assert.equal(y.morning.job,undefined);
 assert.deepEqual(plan.homes.map(h=>h.owner),['pip','west','east']);
 assert.deepEqual(islandFinishAudit(lab.scene).gaps,[]);
 for(const yaw of [0,Math.PI/2,Math.PI,3*Math.PI/2]){
   const patch={edge:()=>-10,bank:()=>5,bare:()=>false,wood:[[0,0],[2,0]],stone:[]};
   const mask=landingGrass(patch),version=mask.version;
   const stroke=patch.beginSweep(0,0,yaw),x=.63*Math.cos(yaw),z=-.63*Math.sin(yaw);
   stroke(.38,.54);
   assert(patch.height(-x,-z)>.9);
   stroke(.54,.54);
   assert(patch.height(-x,-z)<.2 && patch.height(x,z)>.9);
   stroke(.58,.54);
   assert(patch.height(0,0)>.2 && patch.height(0,0)<.85);
   assert.equal(mask.version,version);
   assert(stroke(1,.54));
   assert.equal(mask.version,version+1);
   assert.equal(patch.height(x,z),0);
   assert(patch.height(2,0)>.9);
 }
 console.log('Three tents and directional machete passed');
}else{
const near=flood(plan.spawn),far=flood(plan.landings[1]);
for(const pos of [...plan.wood,...plan.stone,...plan.sites,...plan.fires,plan.landings[0],[6,30]])
 assert(near(pos),'unreachable '+pos);
assert(!near(plan.landings[1])&&!far(plan.spawn));
assert(far([plan.chest[0],plan.chest[1]+1]));
assert(!near([-14,0])&&far([-14,0]),'western shore belongs to the second region');
assert.equal(y.morning.job,'hello');
go(2,25.1);chat();
assert.equal(y.morning.job,'pitch');
assert(!y.morning.tentSlot.hidden);
y.shortcut('q');assert(y.inventoryOpen);
y.shortcut('q');assert(!y.inventoryOpen);
y.shortcut('q');y.shortcut('e');lab.tick(.05);
assert(y.morning.preview&&y.morning.confirmTent.disabled);
y.morning.confirmTent.onclick();assert(!y.building&&!y.morning.camp);
y.morning.cancelTent.onclick();lab.tick(.05);
assert(!y.morning.preview&&!y.morning.camp);
travelTime=0;
go(7,24);go(7,18);go(10,16.1);
if(!other){chat();assert(y.morning.accepted);}
function north(){go(5,12);go(5,7);go(8,3);go(6,-2);}
north();
if(other){
 y.morning.backpack.onclick();lab.tick(.05);
 assert(y.morning.pockets&&!y.morning.pack.slots[0].hidden&&y.morning.pack.slots[1].hidden);
 y.morning.pack.slots[0].onclick();y.morning.swap.onclick();
}else y.morning.tentSlot.onclick();
lab.tick(.05);
const initial=y.morning.candidate.pos;
let [tx,tz]=other&&choice===1?[9,-6]:plan.sites[choice];
go(tx,tz+1.6);
assert(y.morning.preview&&y.morning.candidate.pos!==initial);
const ghost=lab.scene.getObjectByName('Tent placement');
const canopy=ghost.children.find(g=>g.visible&&g.name==='Tent canopy');
const origin=canopy.getWorldPosition(new T.Vector3());
assert(Math.hypot(origin.x-tx,origin.z-tz)<.01,'preview must match placement');
canopy.traverse(o=>{if(o.isMesh)assert(o.material.transparent&&o.material.opacity<1);});
assert(y.morning.candidate.valid,'bad site '+JSON.stringify(y.morning.candidate));
y.morning.chart.onclick();lab.tick(.05);
assert(y.morning.confirmTent.hidden);
assert(y.dismissMap());lab.tick(.05);
assert(y.morning.preview&&!y.morning.confirmTent.hidden);
console.log('Run to camp',plan.opening,choice,travelTime);
assert(travelTime>=10&&travelTime<=16);
// Try the actual linden by the fork, reject it, then pitch again.
const tentTree=grove.find(t=>t.x===8&&t.z===-9);
viewAt(8.5,-7.4);
assert(y.morning.candidate.valid&&tentTree.tentPreview,'tent may replace a tree');
y.morning.confirmTent.onclick();
assert(!tentTree.g.visible&&y.building);
for(let j=0;j<120;j++)lab.tick(.05);
assert(y.morning.reviewing&&y.finishing&&!y.building&&!y.morning.camp);
assert(!y.morning.keepTent.hidden&&!y.morning.packTent.hidden);
tap();assert(y.morning.reviewing&&y.morning.job==='pitch');
y.morning.keepTent.onpointerenter();
for(let j=0;j<6;j++)lab.tick(.05);
assert(pb.userData.head.rotation.y>.6);
y.morning.packTent.onclick();
for(let j=0;j<4;j++)lab.tick(.05);
assert(y.morning.reviewing&&pb.userData.head.rotation.y<-.6);
for(let j=0;j<4;j++)lab.tick(.05);
assert(tentTree.g.visible&&m.trees.includes(tentTree)&&!tentTree.tentPreview);
assert(!y.morning.camp&&!y.morning.tentSlot.hidden&&!lab.scene.getObjectByName('Pitched tent'));
y.morning.tentSlot.onclick();
if(other){tx=8.5;tz=-9;}
viewAt(tx,tz+1.6);
assert.equal(tentTree.tentPreview,other);
y.morning.confirmTent.onclick();
assert(y.building&&!y.morning.preview);
for(let j=0;j<120;j++)lab.tick(.05);
assert(y.morning.reviewing&&y.morning.job==='pitch');
y.morning.keepTent.onclick();for(let j=0;j<8;j++)lab.tick(.05);
assert.equal(m.trees.includes(tentTree),!other);
assert.equal(tentTree.g.visible,!other);
assert(!y.morning.reviewing&&y.morning.keepTent.hidden);
assert.equal(y.morning.job,'light');
assert.equal(y.morning.camp.colour,Number(other));
const tent=lab.scene.getObjectByName('Pitched tent');
assert(tent);
const afterBuild=p.clone();
assert(viewAt(tx,tz-1.3)>normal+.15,'lift behind the pitched tent');
tent.position.x+=3;
assert(Math.abs(viewAt(tx,tz-1.3)-normal)<.01,'old tent position must clear');
assert(viewAt(tx+3,tz-1.3)>normal+.15,'camera follows the moved model');
tent.visible=false;
assert(Math.abs(viewAt(tx+3,tz-1.3)-normal)<.01,'hidden tent must not lift camera');
tent.visible=true;tent.position.x=tx;
viewAt(afterBuild.x,afterBuild.z);
workAt(plan.stone[2]);workAt(plan.stone[1]);
workAt(y.morning.camp.fire,1.13);
assert.equal(y.morning.job,'trade');
go(8,-10);go(8,-13);go(...plan.landings[0]);tap();
assert(!y.vaulting&&p.z>-14,'crossing must stay locked without the pole');
go(8,-13);go(7,-8);
for(const i of [3,4,2])workAt(plan.wood[i]);
assert.equal(y.morning.bag.wood,3);
go(10,16.1);chat();
assert(y.morning.accepted&&y.morning.job==='trade');
workAt(plan.wood[1]);go(7,24);workAt(plan.wood[0]);
assert.equal(y.morning.bag.wood,5);
go(7,24);go(7,18);go(10,16.1);chat();
for(let j=0;j<55;j++)lab.tick(.05);
assert.equal(y.morning.job,'fell');
north();workAt(plan.gate,1.13);
function vaultTo(i){
 go(...plan.landings[1-i]);tap();assert(y.vaulting);
 for(let j=0;j<30;j++)lab.tick(.05);
 assert(Math.hypot(p.x-plan.landings[i][0],p.z-plan.landings[i][1])<.1,'vault '+p.toArray());
}
vaultTo(1);workAt(plan.chest,1.13);
assert(y.morning.pockets&&y.morning.pack.slots[0].hidden);
for(const i of [1,2,3,4,5])assert(!y.morning.pack.slots[i].hidden);
const packStart=p.clone();
for(const [key,slot] of [['arrowright',3],['s',9],['arrowleft',8],['w',2],['a',1],['arrowdown',7],['arrowup',1],['d',2],['d',3]]){
 y.shortcut(key);lab.tick(.05);assert.equal(y.morning.pack.cursor,slot);
}
assert(p.distanceTo(packStart)<.001);
y.shortcut('e');assert(!y.inventoryOpen&&!y.building);
const plot=y.morning.bed.pos;
assert(m.distance(...plot)>.9&&!m.wall(...plot),'keep the patch off the trail');
assert.equal(y.morning.active,'pick');
y.shortcut('4');assert.equal(y.morning.active,null);
y.shortcut('4');assert.equal(y.morning.active,'pick');
workAt(plot,1.12);
assert.equal(y.morning.bed.tool,'shovel');
tap();assert(y.morning.pockets&&!y.building);
y.shortcut('5');workAt(plot,1.12);
assert.equal(y.morning.bed.tool,'can');
y.shortcut('6');workAt(plot,1.12);
assert(!y.morning.bed.tool&&y.morning.job==='home');
go(...plan.landings[1]);tap();assert(y.morning.pockets&&!y.vaulting);
y.morning.pack.slots[2].onclick();
vaultTo(0);go(...plan.gate);workAt(y.morning.camp.pos,1.13);
assert.equal(y.morning.job,undefined);
assert.deepEqual(y.morning.camp.pos,[tx,tz]);
assert.equal(y.morning.hits,3);
assert.equal(y.morning.bag.wood+y.morning.bag.stone,0);
assert.deepEqual(islandFinishAudit(lab.scene).gaps,[]);
console.log('First morning passed');
}
` : fit && process.argv[6]==='tool' ? `
const lab=window.__farmTest.terrain,y=lab.yard;
lab.tick(.02);
const n=y.current,kind=n.kind==='grass'?'sickle':n.tool;

assert.equal(n.kind,'${({wood:'oak',stone:'boulder',cut:'grass',gather:'twig'})[process.argv[7]]}');
assert(n.near);
const before=y.rules.left(n),tool=TOOL[kind];
y.act();
let frames=0,landed=false;
for(let i=0;i<90;i++){
 lab.tick(1/60);
 if(tool?.visible)frames++;
 if(!landed && y.rules.left(n)<before){
   landed=true;
   if(tool){
     assert(tool.visible);
     tool.updateWorldMatrix(true,false);
     const tip=tool.localToWorld(new T.Vector3(0,kind==='axe'?-.84:kind==='pick'?-.884:-.9,kind==='axe'?.21:kind==='pick'?.266:.15));
     const height=tip.y-n.obj.position.y;
     assert(Math.hypot(tip.x-n.x,tip.z-n.z)<.24 && height>0 && height<.85,'missed '+kind+' '+tip.toArray());
     console.log(kind,'impact height',height);
   }
 }
}
assert(landed && (!tool||frames>30&&!tool.visible));
assert.equal(y.rules.left(n),before-1);
if(kind==='axe'||kind==='pick'){
 y.hold(true);
 for(let i=0;i<42;i++){
   lab.tick(1/30);
   if(i>3)assert(tool.visible,'held stroke lost its tool '+i);
 }
 y.hold(false);
}
assert.deepEqual(islandFinishAudit(lab.scene).gaps,[]);
` : fit && process.argv[6]==='run' ? `
const lab=window.__farmTest.terrain;
let left=100,north=100,fast=0,bounds=0;
for(let i=0;i<340;i++){
 lab.tick(1/30);
 left=Math.min(left,pip.position.x);north=Math.min(north,pip.position.z);
 if(PIP2.refs.speed>.93)fast++;
 if(Math.abs(dog.tail.rotation.y)>.25 && Math.abs(dog.legs[0].rotation.x-dog.legs[2].rotation.x)>.4)bounds++;
}
assert(bounds>15,'dog bounds on the route '+bounds);
assert(left<26.2 && north< -8 && fast>220,'run sample '+[left,north,fast,pip.position.x,pip.position.z]);
lab.held.add('a');lab.tick(1/30);lab.held.clear();
for(let i=0;i<30;i++)lab.tick(1/30);
assert(PIP2.refs.speed<.001);
assert(!localStorage.getItem('pip-brook-homestead-v5'));
console.log('Run demo reaches both turns and yields to manual input');
` : fit && process.argv[6]==='layout' ? `
const lab=window.__farmTest.terrain,m=lab.meadow,spots=lab.yard.spots;
lab.tick(.02);
assert.deepEqual(islandFinishAudit(lab.scene).gaps,[]);
const key=(x,z)=>1000*x+z;
const queue=[[Math.round(spots.door[0]*4),12]],seen=new Set();
for(let i=0;i<queue.length;i++){
 const [a,b]=queue[i],v=new T.Vector3(a/4,m.field.at(a/4,b/4),b/4);
 for(const [x,z] of [[a+1,b],[a-1,b],[a,b+1],[a,b-1]]){
   if(x<65||x>184||z< -68||z>50||seen.has(key(x,z)))continue;
   if(Number.isFinite(m.support.step(v,x/4,z/4))){seen.add(key(x,z));queue.push([x,z]);}
 }
}
for(const [id,[x,z]] of Object.entries({...spots,dock:[28.5,12],bench:[38,1.25],hens:[41,-12],hives:[27,-11],potting:[23.4,-11],stall:[38,7.5],pen:[42,-6]})){
 assert(seen.has(key(Math.round(4*x),Math.round(4*z))),'unreachable '+id);
}
assert(!localStorage.getItem('pip-brook-homestead-v5'));
for(let level=1;level<=7;level++){lab.yard.switchTo(level);lab.tick(.02);assert.deepEqual(islandFinishAudit(lab.scene).gaps,[]);}
console.log('Study routes and finishes passed',m.world.yard.study.mode);
` : fit && process.argv[6]==='phase' ? `
const lab=window.__farmTest.terrain,y=lab.yard,r=y.rules,s=r.s;
const phase=Number(new URLSearchParams(location.search).get('phase'));
assert.equal(s.project,[0,0,1,8,14][phase]);
assert.equal(r.active()?.phase||4,phase);
lab.tick(.02);
assert(!lab.meadow.support.blocked(pip.position,pip.position.x,pip.position.z),'clear arrival');
assert.deepEqual(islandFinishAudit(lab.scene).gaps,[]);
assert(!localStorage.getItem('pip-brook-homestead-v5'));
console.log('Practice phase passed',phase);
` : fit && process.argv[6]==='retreat' ? `
const lab=window.__farmTest.terrain,m=lab.meadow,d=m.world.retreat;
assert.equal(d.level,3);
assert.equal(pip.position.y,1.05);
assert.deepEqual(islandFinishAudit(lab.scene).gaps,[]);
for(const level of [1,2,3]){
  d.setLevel(level);
  assert.equal(d.floor(...d.point(0,3)),1.05);
  const [x,z]=d.point(0,4.58),v=new T.Vector3(x,m.field.at(x,z),z);
  assert.equal(m.travel(v,...d.point(0,4.52)),1.05,'walk from lawn onto the porch');
  assert.equal(Number.isFinite(d.floor(...d.point(4,-2))),level>=2);
  assert.equal(Number.isFinite(d.floor(...d.point(7,0))),level===3);
  lab.tick(.02);
}
console.log('Retreat passed');
` : fit && process.argv[6]==='yard' ? `
const lab=window.__farmTest.terrain,m=lab.meadow,y=lab.yard,r=y.rules,s=r.s,p=pip.position;
assert.equal(m.world.yard.span,48);
const w=m.world;
assert.equal(w.lakes.length,3);
for(const l of w.lakes){
  assert(w.surface(l.x,l.z)-m.field.at(l.x,l.z)>.65 && !Number.isFinite(m.support.step(p,l.x,l.z)),l.name+' deep centre');
}
for(const [x,z,across,reach=4] of w.crossings){
  const v=new T.Vector3(x,m.field.at(x,z),z);
  let bad=0,wet=0;
  for(let i=-reach*10;i<=reach*10;i++){
    const u=x+(across?i/10:0),t=z+(across?0:i/10);
    const h=m.support.step(v,u,t);
    if(reach>4 && Math.abs(i)===reach*10)assert(w.bank(u,t)>0,'dry landing '+[u,t]);
    if(!Number.isFinite(h)){if(!bad)console.log('blocked at',u,t,w.bank(u,t),m.field.at(u,t));bad++;}
    if(w.bank(u,t)<0) wet++;
    v.set(u,h,t);
  }
  assert(!bad && wet>15,'walkable ford '+[x,z,bad,wet]);
}
assert.equal(w.crossings.length,15);
// Tap from each bank into the shallows and onward to the opposite bank.
// Use two taps because the longer approaches exceed the 16 m tap radius.
for(const [x,z,across,reach] of w.crossings.slice(-3)){
  for(const sign of [-1,1]){
    const point=d=>{
      const a=x+(across?d:0),b=z+(across?0:d);
      return new T.Vector3(a,m.field.at(a,b),b);
    };
    p.copy(point(sign*reach));lab.goal.copy(p);
    for(const d of [0,-sign*reach]){
      const target=point(d);
      lab.tapWalk(target);
      for(let i=0;i<175 && Math.hypot(p.x-target.x,p.z-target.z)>.15;i++)lab.tick(.02);
      assert(Math.hypot(p.x-target.x,p.z-target.z)<.2,'lake tap walk '+[p.x,p.z,target.x,target.z]);
    }
  }
}
lab.home();
const audit=()=>assert.deepEqual(islandFinishAudit(lab.scene).gaps,[]);
audit();
assert.equal(M2.mode.name,'West Bay');
state.wx.t=0;state.wx.nx='rain';lab.tick(.02);
assert(raining() && rainAmt>0 && rainAmt<1,'gradual weather');
previewWeather('clear',true);
assert(PIP2.refs.pack.group.visible,'wear backpack');
const energyBeforeNight=s.energy;
s.energy=0;y.frame(.02,false,0);assert(dayFrac()>.68 && isNight);
s.energy=energyBeforeNight;y.frame(.02,false,0);
assert(M2P.rows.again.b.hidden && M2P.rows.pay.b.hidden);
const pausedPosition=p.clone(),pausedEnergy=s.energy;
m2Open();assert(gamePaused());lab.held.add('w');lab.tick(.05);lab.held.clear();
assert.equal(p.distanceTo(pausedPosition),0);assert.equal(s.energy,pausedEnergy);
m2Close();assert(!gamePaused());
const initialCam=M2.mode.camera();
M2.mode.changeCamera();assert.notEqual(M2.mode.camera(),initialCam);
M2.mode.changeCamera();assert.equal(M2.mode.camera(),initialCam);
const clock=state.clock,initialEnergy=s.energy;
lab.held.add('w');for(let i=0;i<10;i++)lab.tick(.02);lab.held.clear();
assert(state.clock>clock);
assert(Math.abs(s.energy/r.capacity-(initialEnergy/r.capacity-.2/1800))<1e-8);
const stationary=state.clock;y.frame(1,false,0);assert.equal(state.clock,stationary);
const movingStart=s.energy;y.frame(60,false,1,true);
assert(Math.abs(movingStart-s.energy-r.capacity/30)<1e-8,'one minute of walking');
assert(y.nodes.filter(n=>n.site===8 && r.left(n)).length>=11);
assert(!s.pitched && !y.tents[0].visible && !y.fire.visible);
assert(!y.perform('sleep'));
assert(!y.perform('clear',y.nodes.find(n=>n.kind==='oak')));
assert(!y.perform('build',r.jobs[0]));
assert(m.world.retreat.level===0);
assert(T.ShaderChunk.shadowmap_vertex.includes('vec4( cwP'));
assert(!sky.material.fragmentShader.includes('flat layer'));
function restAtHome(){
  y.frame(2,false,0);
  const day=s.day;
  y.sleep.onclick();assert.equal(y.visit.phase,'inside');
  assert.equal(s.day,day);
  y.roomFrame(.05);
  assert(y.bed.hidden);
  y.bed.onclick();assert.equal(y.visit.phase,'inside');
  y.roomKey('w',true);y.roomFrame(.32);y.roomKey('w',false);
  y.roomKey('a',true);y.roomFrame(.23);y.roomKey('a',false);
  assert(!y.bed.hidden);assert.equal(s.day,day);
  y.bed.onclick();y.roomFrame(2);
  assert.equal(y.visit.phase,'night');assert(!pip.visible);
  y.frame(6,false,0);assert.equal(y.visit.phase,'exit');
  y.frame(2,false,0);assert(!y.visit && pip.visible);
  assert.equal(s.day,day+1);
}
function visit(n){
  p.set(n.x,m.field.at(n.x,n.z),n.z);lab.goal.copy(p);y.frame(.05,false,0);
}
visit(r.active());
const grassLeft=()=>y.nodes.filter(n=>n.site===8 && r.left(n)).length;
assert.equal(!!lab.patch,!gfxLow);
if(!gfxLow){
const meadowShader={...T.ShaderLib.lambert,uniforms:{}};
lab.patch.mesh.material.onBeforeCompile(meadowShader);
assert.equal(meadowShader.uniforms.uWild.value,w.yard.wild);
assert.equal(w.yard.wild.format,T.RGBAFormat,'portable growth and path texture');
for(const term of ['meadowCrest(groot)','texture2D(uWild','uGH + .74*wild','uGPush[i]'])
  assert(meadowShader.vertexShader.includes(term),term);
}
const wildAt=n=>w.yard.wild.image.data[4*(128*Math.floor((n.z+16)*4)+Math.floor((n.x-16)*4))];
const wildNodes=y.nodes.filter(n=>n.kind==='grass' && r.left(n));
for(const n of wildNodes){
  assert(!n.obj.children.length && !n.obj.isMesh,'No separate grass props');
  if(!gfxLow)assert(wildAt(n)>200,'missing tall grass '+[n.x,n.z]);
}
function tentRoots(){
  lab.patch.frame(p,p,0,false);
  const g=lab.patch.mesh.geometry,seeds=g.attributes.aI;
  let roots=0;
  for(let i=0;i<g.instanceCount;i++){
    const dx=seeds.getX(i)-29,dz=seeds.getY(i)-.5;
    if(Math.hypot(dx-GR.L*Math.round(dx/GR.L),dz-GR.L*Math.round(dz/GR.L))<1.46)roots++;
  }
  return roots;
}
if(gfxLow)assert.equal(y.tufts.count,wildNodes.length);
else assert(tentRoots()>25,'blade roots inside the future house footprint');
const beforeHold=grassLeft();
y.hold(true);
for(let i=0;i<80;i++)y.frame(.05,false,0);
y.hold(false);y.frame(2,false,0);
assert(beforeHold-grassLeft()>=2,'hold clears nearby targets');
if(gfxLow)assert.equal(y.tufts.count,wildNodes.filter(n=>r.left(n)).length);
else {
assert(wildNodes.some(n=>!r.left(n)&&wildAt(n)===0),'sickle restores meadow height');
assert(wildNodes.some(n=>r.left(n)&&wildAt(n)>200),'distant grass stays tall');
}
const afterRelease=grassLeft();
y.frame(2,false,0);y.frame(2,false,0);
assert.equal(grassLeft(),afterRelease,'release ends repeat');
for(let i=0;i<600 && r.active();i++){
  if(s.energy<7 && s.stage){
    restAtHome();continue;
  }
  if(s.storage && r.load()>=7 && !r.ready()){
    assert(y.perform('deposit'));continue;
  }
  const j=r.active();
  if(r.outing()){
    assert(!y.delivery && !r.ready());
    const goal=y.outingGoal;
    assert(goal?.trail && goal.job!=='build',goal?.label);
    visit(goal);
    assert.equal(y.current.job,goal.job);
    y.hold(true);y.frame(1.2,false,0);y.frame(3,false,0);y.hold(false);
    assert(!r.outing() && !s.crate && !s.work,'fresh activity before delivery');
    continue;
  }
  if(r.shipment()){
    const leg=r.shipment();
    visit(y.delivery);
    assert.equal(y.current.job,leg,j.label);
    assert(!m.support.blocked(p,p.x,p.z),'blocked delivery '+j.label);
    y.act();y.frame(1.2,false,0);
    assert.equal(r.shipment(),leg==='fetch'?'unload':null,j.label);continue;
  }
  if(r.ready()){
    visit(y.current?.job==='build'?y.current:j);
    if(y.current?.job!=='build'){visit(j);}
    assert.equal(y.current?.job,'build',j.label);
    if(y.current.edge){
      visit(y.current);
      assert(!m.support.blocked(p,p.x,p.z),'blocked work spot '+j.label+' '+p.x+','+p.z);
      assert(Math.hypot(j.x-p.x,j.z-p.z)>.5,'inside '+j.label);
    }
    const beforeBuild=p.clone();
    if(j.i===8 && y.current.edge){
      visit(j);assert(!y.current.near);
      assert.equal(y.action.style.display,'none');
      y.act();assert.equal(s.pitched,false);
      y.ui.cue.onclick();
      for(let k=0;k<65;k++)lab.tick(.02);
      assert(y.current.near && p.z>j.z+1.32,'walk to tent apron');
      beforeBuild.copy(p);
    }
    const stroke=s.work;
    if(j.id==='hens' && stroke===2){
      assert.equal(y.current.icon,'🥚');
      assert(y.flock.visible && y.flock.pairs.every(a=>a.egg.visible&&!a.bird.visible));
      audit();
    }
    y.act();y.frame(1.2,false,0);
    if(j.id==='hens' && stroke===2){
      assert(!y.mallet.visible && y.placing.length===1 && y.placing[0].hatching);
      y.frame(1.18,false,0);
      assert(y.flock.pairs[0].bird.visible && !y.flock.pairs[1].bird.visible);
      audit();
      y.frame(1.14,false,0);
      for(const a of y.flock.pairs){
        assert(a.bird.visible && !y.mallet.visible);
        assert.equal(a.bird.children[0].geometry.drawRange.count,Infinity,'always a whole bird');
      }
    }
    if(j.i===4 && stroke===5)assert(y.pig.visible && y.pig.scale.y===1 && !y.mallet.visible);
    if(j.id==='grain' && stroke===2){
      const field=y.placing.find(a=>a.grows);
      assert(field && field.ends.length===81,'whole stalks grow together');
    }
    if(j.i===7 && stroke%3===2){
      assert.equal(y.placing.length,4,'individual dock planks');
      const boards=y.placing.map(a=>a.g);
      y.frame(.18,false,0);
      assert(boards[0].children[0].visible && !boards[1].children[0].visible,'only the current board arrives');
      assert(y.mallet.visible,'Pip uses a mallet on the dock');
      audit();
      for(let piece=0;piece<4;piece++){
        const board=boards[piece];
        assert(board.children[0].visible && board.rotation.z>0 && board.scale.x===1,'tilt the full board into place');
        y.frame(.32,false,0);
        assert.equal(board.rotation.z,0);
        if(piece<3){
          assert(!boards[piece+1].children[0].visible);
          y.frame(.22,false,0);
        }
      }
    }
    if(j.i===3 && stroke===13){
      const a=y.placing.find(a=>a.seed);
      assert(a);
      y.frame(.24,false,0);
      assert(a.geo.drawRange.count>0 && a.geo.drawRange.count<a.geo.attributes.position.count);
    }
    if(j.i===1 && stroke===1)assert.equal(y.bench.userData.built,4);
    if(j.i===1 && stroke===2)assert.equal(y.bench.userData.built,7);
    if(j.i===3 && stroke===13){
      const a=y.placing.find(a=>a.seed);
      assert.equal(a.geo.drawRange.count,a.ends[0]);
      for(let k=1;k<6;k++){
        y.frame(.36,false,0);
        assert.equal(a.geo.drawRange.count,a.ends[k],'one mound then one seed');
      }
      y.frame(.16,false,0);
      assert.deepEqual(a.geo.attributes.position.array,a.original,'settled seed positions');
    }
    if(j.i===3 && stroke===18){
      assert(!y.garden.visible && y.placing.some(a=>a.cue==='water'));
      y.frame(2,false,0);
      assert(y.garden.visible);
    }
    y.frame(4,false,0);
    assert(!y.placing.length,'finished pieces settle');
    if(j.id==='hens' && stroke===2)assert(y.flock.pairs.every(a=>!a.egg.visible && a.bird.visible && a.bird.scale.y===1));
    assert(p.distanceTo(beforeBuild)<.001,'Pip jumped at '+j.label);
  }else{
    const options=y.nodes.filter(r.eligible).sort((a,b)=>Number(r.onSite(b,j))-Number(r.onSite(a,j)));
    if(!options.length && r.load() && s.storage){assert(y.perform('deposit'));continue;}
    const n=options[0];assert(n,'no resource for '+j.label);
    if(!s.pitched){
      visit(n);assert.equal(y.current?.site,8);y.act();y.frame(1.2,false,0);
    }else {assert(y.perform('clear',n));if(n.tree)y.frame(1.1,false,0);}
  }
  assert(r.load()<=r.limit());
}
visit({x:27.79,z:2.6});
if(!gfxLow)assert.equal(tentRoots(),0,'no tall grass under the finished house');
assert.equal(s.stage,8);
assert(s.links.campWalk&&s.links.fieldWalk);
const dayBeforeVisit=s.day,energyBeforeVisit=s.energy;
visit({x:27.79,z:2.6});
assert.equal(y.current.job,'enter');
y.act();y.roomFrame(.02);y.exit.onclick();y.frame(2,false,0);
assert(!y.visit && s.day===dayBeforeVisit && s.energy===energyBeforeVisit);
assert(y.pig.visible && !y.tents[1].visible && s.project===14 && y.bench.visible && y.garden.visible);
// Flood the finished farm from the front door using the live obstacle list.
const seen=new Set(),queue=[[111,12]];
for(let i=0;i<queue.length;i++){
  const [a,b]=queue[i],v=new T.Vector3(a/4,m.field.at(a/4,b/4),b/4);
  for(const [x,z] of [[a+1,b],[a-1,b],[a,b+1],[a,b-1]]){
    const key=x*1000+z;
    if(x<64 || x>184 || z< -64 || z>49 || seen.has(key))continue;
    if(Number.isFinite(m.support.step(v,x/4,z/4))){seen.add(key);queue.push([x,z]);}
  }
}
for(const j of farmSites){
  const [u,v]=j.id==='house'||j.id==='cottage'?[27.77,3]:j.id==='kitchen'?[32.92,-2]:[j.x,j.z];
  assert(queue.some(([x,z])=>Math.hypot(x/4-u,z/4-v)<1.4),'access '+j.id);
  if(j.id==='path')continue;
  const h=m.field.at(j.x,j.z);
  for(let a=-j.rx;a<=j.rx+.001;a+=.1)for(let b=-j.rz;b<=j.rz+.001;b+=.1){
    const x=j.x+a,z=j.z+b;
    assert(w.yard.owns(x,z) && w.bank(x,z)>0 && Math.abs(h-m.field.at(x,z))<.035,'footprint '+[j.id,x,z,m.field.at(x,z)-h]);
  }
}
assert(seen.has(114*1000+48),'dock access');
assert.equal(m.world.yard.dock.length,2.88);
assert.equal(m.deckY(12,28.5),2.29);
if(r.load())assert(y.perform('deposit'));
restAtHome();assert(s.ripe);assert(y.perform('harvest'));assert(!y.perform('harvest'));
assert(y.perform('paint'));assert(y.perform('paint'));assert.equal(s.energy,r.capacity-1);
assert.deepEqual(JSON.parse(localStorage.getItem('pip-brook-homestead-v5')),s);
audit();
// The actual home route must include the same shelf as the coast study.
assert(lab.tide && !lab.grove && !lab.clearing && !lab.tide.unlocked);
assert(lab.tide.shells.length>0);
p.set(29,m.field.at(29,-36),-36);lab.goal.copy(p);
function beachWalk(key,n){lab.held.add(key);for(let i=0;i<n;i++)lab.tick(.02);lab.held.clear();}
const shell=lab.tide.shells[1];
const shoreHit=m.pick(new T.Ray(new T.Vector3(shell.x,10,shell.z),new T.Vector3(0,-1,0)),p);
assert(shoreHit);
lab.tapWalk(shoreHit);
for(let i=0;i<180;i++)lab.tick(.02);
assert(lab.tide.band(p.x,p.z)>1.8,'tap into shallows');
beachWalk('w',230);
const dist=lab.tide.band(p.x,p.z);
assert(dist>4 && dist<=lab.tide.shallows && Math.abs(p.y-m.sea+.32)<.03,'homestead wade '+p.toArray());
beachWalk('s',230);
assert(lab.tide.band(p.x,p.z)<0,'walk back onto dry land');
function useAt(x,z,job){
  visit({x,z});
  assert.equal(y.current?.job,job,[x,z,y.current?.label].join(' '));
  assert(y.current.near);
  y.act();y.frame(1.2,false,0);
  const deck=y.placing.find(a=>a.planks);
  if(deck){
    assert.equal(deck.groups,deck.ends.length);
    for(let i=0;i<deck.groups;i++){
      assert.equal(deck.geo.drawRange.count,deck.ends[i],'one board at a time');
      y.frame(i?.36:.4,false,0);
    }
    assert.deepEqual(deck.geo.attributes.position.array,deck.original);
  }
  y.frame(4,false,0);
}
// The route may already have earned coins and caught a fish. Isolate
// the market arithmetic below from these independently verified rewards.
restAtHome();
if(s.market.bag.some(Boolean))useAt(29.25,28.26,'sell');
const earned=s.market.coins,priorGrain=s.grain||0;
useAt(28.93,12.1,'lake');
assert.equal(s.market.bag[4],1);
assert.equal(campInventory(s).carry.fish,1);
assert.equal(INV.fishWest.textContent,'1');
assert.equal(y.store.piles.fish[0].count,0);
const beforeSend=s.energy;
y.ui.courier.onclick();
assert.equal(r.load(),0);assert.equal(s.energy,beforeSend);
assert.equal(y.store.piles.fish[0].count,1);
assert(y.ui.courier.hidden);
y.ui.courier.onclick();assert.equal(s.market.bag[4],1);
s.pack.wood=1;s.wood++;y.frame(.02,false,0);
visit({x:35.5,z:3.45});
y.ui.bag.onclick();
assert(y.ui.dialog.open && !y.ui.deposit.hidden);
assert.equal(r.load(),1);
y.ui.deposit.onclick();y.ui.toggle();
assert.equal(ISL.stride.packFill,0);
assert.equal(r.load(),0);assert.equal(campInventory(s).stored.fish,1);
assert.equal(INV.fishWest.textContent,'1','deposits preserve total');
assert.equal(y.store.piles.fish[0].count,1);
useAt(29.25,28.26,'sell');assert.equal(s.market.coins,earned+4);assert.equal(INV.fishWest.textContent,'0');assert.equal(INV.coin.textContent,String(earned+4));assert.equal(y.store.piles.fish[0].count,0);
for(const [x,z] of [[30,8.52],[31.9,8.52],[34.4,8.94],[37.6,18.3],[31.7,21.2],[32.6,22.9]])useAt(x,z,'collect');
useAt(29.25,28.26,'sell');assert.equal(s.market.coins,earned+16);
const shorePlan=islandShorePlan(w.retreat);
for(let i=0;i<60 && s.shore.level<3;i++){
  const n=shorePlan.jobs(s.shore,s.day)[0];useAt(n.x,n.z,n.job);
}
assert.equal(s.shore.level,3);assert.equal(s.market.coins,earned);
useAt(...w.retreat.point(7.5,-.56),'fish');
assert.equal(s.shore.caught,s.day);
useAt(35,-14,'grain');useAt(41,-12.5,'egg');useAt(27,-12,'honey');
assert.equal(s.market.coins,earned+5);
useAt(29.6,2.6,'colour');assert.equal(s.colour,1);
assert.equal(r.limit(),20);
restAtHome();assert(y.perform('harvest'));
useAt(23.4,-12,'pot');assert.equal(s.flowerDay,s.day);
restAtHome();assert(y.perform('harvest'));
const beforeVisit=s.market.coins;
useAt(38,7.1,'visitor');assert.equal(s.market.coins,beforeVisit+4);
restAtHome();assert(y.perform('harvest'));
useAt(35,-14,'grain');useAt(32.92,-2,'soup');assert.equal(s.market.coins,beforeVisit+10);
assert.equal(s.cooked,s.day);assert.equal(s.grain,priorGrain);
if(r.load())assert(y.perform('deposit'));
assert.equal(y.village.homes.length,5);
const coins=s.market.coins,energy=s.energy;
s.market.bag=[7,5,3,0,2];s.crop=4;s.grain=3;
s.pack.crop=1;assert(y.perform('deposit'));
s.pack.goods=1;s.carriedFinds[0]=1;s.pack.crop=1;
y.ui.town.onclick();assert(y.ui.dialog.open);y.ui.toggle();
for(const h of y.village.homes){
  assert(h.layers[0].visible);
  for(let tier=0;tier<2;tier++){
    useAt(h.x,h.z,'deliver');
    assert.equal(s.village[h.i],tier+1);
    assert(h.layers[tier+1].visible && !h.layers[tier].visible);
    assert(!y.village.deliver({house:h,tier}));
  }
}
assert.equal(s.energy,energy);assert.equal(s.market.coins,coins+60);
assert.equal(r.load()+s.crop+s.grain+s.market.bag.reduce((a,b)=>a+b),0);
s.energy=120;
const looseTwig=y.nodes.find(n=>n.kind==='twig' && r.eligible(n));
assert(looseTwig);
s.wood+=r.limit()-1;s.pack.wood=r.limit()-1;
const beforeWood=s.wood;
assert(y.perform('clear',looseTwig));
assert.equal(r.load(),0);assert.equal(s.wood,beforeWood+1);
s.energy=23;y.frame(.02,false,0);
assert(y.fatigue.drops[0].visible && !y.fatigue.rest.visible);
s.energy=7;y.frame(.02,false,0);
assert(y.fatigue.rest.visible);
s.energy=120;y.frame(.02,false,0);
assert(!y.fatigue.rest.visible && !y.fatigue.drops.some(d=>d.visible));
audit();
console.log('Camp tutorial passed',requestedLevel,s.day);
` : process.argv[3]==='brook' ? `
const lab=window.__farmTest.terrain,m=lab.meadow,b=m.world.brook;
assert(!lab.district && !m.deck.visible);
assert.equal(b.lots.length,b.mill?6:location.search.includes('homes=')?3:0);
if(b.mill){
  const previous=Number(new URLSearchParams(location.search).get('size'));
  const f=m.field,w=m.world,margin=w.tide?.clear?3.2:0;
  assert.equal(f.nx*f.step,w.hi-w.lo+2*margin);
  assert.equal(f.nz*f.step,w.hi-w.lo+2*margin);
  assert.equal(w.walks.length,previous===64?0:previous===96?4:6);
  if(previous) assert.equal(f.nx*f.step,previous);
  else {
    // Count each patch once, including occupied ground and slopes. Never
    // credit the sea, coastal guard, riverbeds, springs or bridge decks.
    assert.equal(w.beaches.length,2);
    for(const beach of w.beaches) for(const [x,z] of beach){
      assert(w.edge(x,z)>-8 && w.edge(x,z)<-1.48);
      for(const dz of [-1,0,1]) assert(Math.abs(f.at(x,z+dz)-.12)<.02,'coastal shelf '+[x,z,dz]);
    }
    let cells=0,localSlope=0;
    for(let i=0;i<f.nx;i++) for(let j=0;j<f.nz;j++){
      const x=f.x0+(i+.5)*f.step,z=f.z0+(j+.5)*f.step;
      if(w.edge(x,z)>-1.48 || w.bank(x,z)<0 || m.headwater(x,z) || f.at(x,z)<=m.sea) continue;
      cells++;
      if(f.walkable(x,z)) localSlope++;
    }
    const dry=cells*f.step*f.step,goal=64*(3*GS)**2;
    console.log('Brook dry interior, slope-compatible ground (m²)',dry,localSlope*f.step*f.step);
    assert(dry>=goal && dry<goal+144,'8 × 8 dry land budget');
  }
  assert(m.onDeck(m.world.mid,28) && !m.onDeck(0,2.79));
  assert(m.support.blocked(pip.position,b.mill.x,b.mill.z));
  for(const h of b.lots.slice(1)){
    for(const u of [-3,0,3]) for(const v of [-2,0,3]){
      const x=h.x+h.c*u+h.s*v,z=h.z+h.c*v-h.s*u;
      assert(Math.abs(m.field.at(x,z)-m.field.at(h.x,h.z))<.08,'plot '+[x,z]);
    }
  }
}
for(const h of b.lots) assert(m.support.blocked(new T.Vector3(h.x,m.field.at(h.x,h.z),h.z),h.x,h.z));
assert.deepEqual(islandFinishAudit(lab.scene).gaps,[]);
assert.equal(GFX_NAMES[gfxLv],requestedLevel);
assert.equal(pip.position.x,b.cx);
assert(m.field.at(2,12)-m.field.at(0,30)>2.94);
assert(!Number.isFinite(m.support.step(pip.position,0,35)));
assert(m.onDeck(b.cx,b.cz));
assert(!Number.isFinite(m.support.step(new T.Vector3(b.cx,b.height(b.cz),b.cz),b.cx+.95,b.cz)));
// The trail must become fully walkable once its blockers have been removed.
if(location.search.includes('grove=1')){
  const p=pip.position,origin=p.clone();
  const trail=lab.clearing;
  assert.equal(trail.nodes.length,14);
  for(const n of trail.nodes){
    p.set(n.x,m.field.at(n.x,n.z+n.block[2]+.09),n.z+n.block[2]+.09);
    lab.goal.copy(p);
    assert.deepEqual(islandFinishAudit(n.obj).gaps,[]);
    const actions=n.hits+n.level;
    if(n.block[2]) assert(m.support.blocked(p,n.x,n.z));
    for(let i=0;i<actions;i++){
      trail.frame(.02,false);trail.button.onclick();trail.act();
      trail.frame(.56,false);
      assert.deepEqual(islandFinishAudit(lab.scene).gaps,[]);
      if(n.level && i===actions-n.level-1) assert(n.hits===n.level && n.obj.visible);
    }
    trail.frame(.81,false);
    assert(!n.hits && !n.obj.visible && !m.support.blocked(p,n.x,n.z),'clear '+[n.x,n.z]);
  }
  assert.deepEqual({...trail.bag},{twig:1,pebble:1,wood:9,shell:2,pearl:1,glass:2});
  p.copy(origin);lab.goal.copy(p);
}
for(const line of [b.tour,...b.links,...m.world.walks,...m.world.beaches]) for(const path of [line,line.slice().reverse()]){
  const [x,z]=path[0],v=new T.Vector3(x,m.field.at(x,z),z);
  for(const [a,c] of path.slice(1)){
    const u=v.clone(),n=Math.ceil(Math.hypot(u.x-a,u.z-c)/.06);
    for(let i=1;i<=n;i++){
      const X=u.x+(a-u.x)*i/n,Z=u.z+(c-u.z)*i/n,Y=m.support.step(v,X,Z);
      if(m.world.beaches.includes(line)) assert(Math.abs(Y-.12)<.02,'level beach '+[X,Z,Y]);
      assert(Math.abs(Y-v.y)<.085,'brook step '+[X,Z,v.y,Y,m.support.blocked(v,X,Z)]);
      v.set(X,Y,Z);
    }
  }
}
lab.tick(.02);
lab.play.onclick();
let climbed=false,returnedWest=false,visitedEast=false;
for(let i=0;i<(b.mill?3400:1600);i++){
  if(pip.position.x>34) visitedEast=true;
  lab.tick(.02);
  if(pip.position.y>5) climbed=true;
  if(climbed && pip.position.x< -7) returnedWest=true;
}
assert(returnedWest,'tour must visit both slopes');
if(b.mill) assert(visitedEast,'cross to the common');
assert(Math.hypot(pip.position.x-b.cx,pip.position.z-b.main[0][1])<.2,'return '+pip.position.toArray());
if(location.search.includes('grove=1')){
  assert(lab.tide && lab.grove);
  if(!gfxLow){
    const sea=lab.scene.children.find(o=>o.name==='Ocean');
    const shader={...T.ShaderLib.standard,uniforms:{}};
    sea.material.onBeforeCompile(shader,renderer);
    assert(sea.material.transparent && shader.fragmentShader.includes('diffuseColor.a=mix(diffuseColor.a,1.,foam)'));
    assert.equal(shader.fragmentShader.split('vec3 pool=').length,2);
  }
  for(const [j,root] of lab.grove.roots.entries()){
    lab.grove.select(j);
    assert(root.visible && lab.grove.roots.filter(r=>r.visible).length===1);
    assert.deepEqual(islandFinishAudit(root).gaps,[]);
    for(const obj of root.children){
      let tris=0,calls=0;
      obj.traverseVisible(o=>{if(o.isMesh){calls++;tris+=(o.geometry.index||o.geometry.attributes.position).count/3*(o.isInstancedMesh?o.count:1);}});
      console.log(j?'GLB'+j:'JS',obj.position.x,tris,calls);
    }
  }
  const t=lab.tide,p=pip.position;
  assert(t.breakers+.6<SEA.far,'foam must end inside the distance texture');
  p.set(29,m.field.at(29,-36),-36);lab.goal.copy(p);
  function walk(key,n){lab.held.add(key);for(let i=0;i<n;i++)lab.tick(.02);lab.held.clear();}
  walk('w',230);
  assert(t.shallows>=4 && t.band(p.x,p.z)>t.shallows-.15 && t.band(p.x,p.z)<=t.shallows,'wade '+p.toArray());
  assert(Math.abs(p.y-m.sea+.32)<.03);
  t.unlocked=true;walk('w',180);
  assert(t.band(p.x,p.z)>t.breakers-.15 && t.band(p.x,p.z)<=t.breakers,'breakers '+p.toArray());
  assert(t.stroke(p)>.95 && t.rings[0].visible);
  for(const ring of t.rings) assert.deepEqual(islandFinishAudit(ring).gaps,[]);
  walk('s',260);
  assert(t.band(p.x,p.z)<0,'return to beach');

}
console.log('Brook passed',requestedLevel);
` : process.argv[3]==='district' ? `
const lab=window.__farmTest.terrain,m=lab.meadow,d=lab.district;
assert.equal(d.models.length,12);
const parts=rowanGeometry(rowanBytes),library=rowanLibrary(parts);
assert.throws(()=>rowanGeometry(new ArrayBuffer(16)));
const row=library.place(()=>0,0),other=library.place(()=>0,1);
assert.deepEqual(islandFinishAudit(row.root).gaps,[]);
assert.equal(row.fixed.geometry.attributes.position,other.fixed.geometry.attributes.position);
assert.notEqual(row.fixed.geometry.attributes.color,other.fixed.geometry.attributes.color);
assert(row.leaf.position.distanceTo(d.models[0].model.leaf.position)<1e-5);
assert(!row.cap.visible && !row.distant.visible);
const triangles=key=>row[key].geometry.index.count/3;
const near=triangles('fixed')+triangles('leaf')+triangles('panes');
assert(near<=13500 && triangles('distant')<near*.55);
assert.equal(parts.opaque+parts.panes.index.count,parts.distant.index.count);
// A top-only tile leaves a dark slot below its nose at the gameplay angle.
// Check outward-facing vertical shingle edges on both slopes of every course.
assert.equal(hazelTile.length,256*256*4);
const original=rowanGeometry(hazelBytes,true);
const detailed=rowanGeometry(hazelBytes,true,hazelTile);
for(const key of ['fixed','distant','leaf']){
  assert.notDeepEqual(detailed[key].attributes.uv.array,original[key].attributes.uv.array);
  assert(detailed[key].attributes.uv.array.every(Number.isFinite));
  assert.deepEqual(detailed[key].index.array,original[key].index.array);
}
const forest=rowanLibrary(gfxLow?original:detailed);
const hazel=forest.place(()=>0,0),tinted=forest.place(()=>0,1);
assert.deepEqual(islandFinishAudit(hazel.root).gaps,[]);
const gardener=forest.place((x,z)=>.04*z,0,true);
assert(!hazel.garden && !row.garden && gardener.blooms);
assert.deepEqual(islandFinishAudit(gardener.root).gaps,[]);
for(const key of ['garden','blooms','bedSnow']){
  const src=detailed[key].attributes.position,dst=gardener[key].geometry.attributes.position;
  assert.notEqual(src,dst);
  for(let i=0;i<src.count;i++) assert(Math.abs(src.getY(i)+src.getZ(i)*.04-dst.getY(i))<1e-5);
}
assert((detailed.garden.index.count+detailed.blooms.index.count)/3<6000);
const yardBlocks=[],yard=villageBuild(m.world.village,new T.Scene(),{field:m.field,anchors:[]},yardBlocks,{parts:detailed,load:0,decode:0});
assert.equal(yard.models.filter(h=>h.model.garden).length,1);
// Measure the lab cottage against the campaign's own plot, including winter and distant geometry.
const spec=LOT.size.friend,cell=LOT.cell,[hx,hz]=lotAt(0,0,spec);
const [lx,lz,rx,rz]=lotBlock([0,0,spec.w,spec.d,lotG(spec)]);
const bounds=[(lx-.5)*cell,(lz-.5)*cell,(rx+.5)*cell,(rz+.5)*cell];
// A design probe only. Keep the pivot in the north-east cell, away from its outer edges.
// A shipping adapter would also have to move the door, plan ghost and interaction points.
const dx=-1.95,dz=1.35;
assert(Math.abs(hx+dx)<cell/2 && Math.abs(hz+dz)<cell/2);
// Optional west strip for a handcrafted workspace and a private yard.
// Exercise the same clash rules as plan view without changing existing saves.
const wideGarden=lotG(spec).slice();
wideGarden[0]++;
const wideLot=[0,0,spec.w,spec.d,wideGarden];
const yardWest=lotBlock(wideLot)[0];
assert.equal(yardWest,lx-1);
for(const j of [lz,rz]){
  assert(lotClash(wideLot,[yardWest,j,1,1]));
  assert(!lotClash(wideLot,[yardWest-1,j,1,1]));
}
assert(!lotClash(wideLot,[rx-yardWest+1,0,spec.w,spec.d,wideGarden]));
assert(lotClash(wideLot,[rx-yardWest,0,spec.w,spec.d,wideGarden]));
for(const [lot,trade] of ['gardener','baker'].entries()){
  const envelope=new T.Box3(),origin=m.world.village.lots[lot];
  assert.equal(origin.turn,0);
  for(let level=1;level<=4;level++){
    const pieces=settlementPlan({residents:[{lot,trade,level}],commons:{}},2);
    const garden=pieces.some(p=>p.part==='garden');
    const house=forest.place(()=>0,0,garden);
    house.root.scale.copy(yard.models[lot].model.root.scale);
    envelope.expandByObject(house.root);
    const extra=settlementBuild(new T.Scene(),()=>0,[{x:0,z:0,turn:0},{x:0,z:0,turn:0}],pieces);
    if(extra.mesh) envelope.expandByObject(extra.mesh);
    const local=yard.models[lot].walls.map(([x,z,r])=>[x-origin.x,z-origin.z,r]);
    for(const [x,z,r] of local.concat(extra.blocks)){
      for(const sign of [-1,1]) envelope.expandByPoint(new T.Vector3(x+sign*r,0,z+sign*r));
    }
    // Reserve a straight approach from the street edge to the lab steps.
    // This is a geometric check, not a substitute for campaign pathfinding.
    for(const [x,z,r] of local.concat(extra.blocks)){
      const nearest=Math.max(2.7,Math.min(z,bounds[3]-hz-dz));
      assert(Math.hypot(x,nearest-z)-r>=.6,trade+' obstructs the front walk at level '+level);
    }
    extra.dispose();
  }
  const margins=(x,z)=>[x+envelope.min.x-bounds[0],z+envelope.min.z-bounds[1],
    bounds[2]-x-envelope.max.x,bounds[3]-z-envelope.max.z];
  const shifted=margins(hx+dx,hz+dz);
  console.log('Plot margins W/N/E/S',trade,margins(hx,hz),shifted);
  assert(shifted.every(m=>m>=.45),trade+' exceeds the proposed flat plot');
}
const home=yard.models[0],savedWeather=season;
season='winter';yard.frame(1);assert(!home.model.blooms.visible && home.model.bedSnow.visible);
season='summer';yard.frame(0);assert(home.model.blooms.visible && !home.model.bedSnow.visible);
season=savedWeather;
const wall=home.walls[0];
assert(yardBlocks.includes(wall));
yard.select(0);assert(!yardBlocks.includes(wall));yard.select(12);
const route=m.world.village.route;
for(let i=1;i<route.length;i++){
 const [x,z]=route[i-1],[u,v]=route[i];
 for(let j=0;j<=100;j++) for(const [a,b,r] of home.walls)
   assert(Math.hypot(x+(u-x)*j/100-a,z+(v-z)*j/100-b)>r,'blocked market approach');
}
console.log('Hazel garden buffers',yard.profile.bytes);
// Preview visual state is independent of home purchase logic and saves.
const townScene=new T.Scene(),townBlocks=[];
const demo=villageBuild(m.world.village,townScene,{field:m.field,anchors:[]},townBlocks,
 {parts:detailed,load:0,decode:0},new URLSearchParams('settlement=1'));
const first=demo.models[0].model,baseline=townBlocks.length;
assert(!yard.stageButton);
const own=settlementPreview(1);
own.residents[1].level=4;
assert.deepEqual(settlementPlan(own,2).map(p=>p.part),['seedBox','oven','counter','awning','board']);
for(let stage=1;stage<=3;stage++){
  demo.frame(0);
  assert.equal(first.garden.visible,stage>1);
  assert.equal(first.blooms.visible,stage>1 && season!=='winter');
  assert.deepEqual(islandFinishAudit(townScene).gaps,[]);
  for(let i=1;i<route.length;i++){
    const [x,z]=route[i-1],[u,v]=route[i];
    for(let j=0;j<=100;j++) for(const [a,b,r] of townBlocks)
      assert(Math.hypot(x+(u-x)*j/100-a,z+(v-z)*j/100-b)>r,'blocked street '+stage+' '+a+' '+b);
  }
  for(const h of m.world.village.lots.slice(0,2)) for(const [a,b,r] of townBlocks)
    assert(Math.hypot(h.x-a,h.z+3.1-b)>r,'blocked door');
  assert(demo.profile.bytes<=10*1024*1024,'street geometry budget');
  console.log('Settlement',stage,townBlocks.length,demo.profile.bytes);
  demo.stageButton.onclick();
}
assert.equal(townBlocks.length,baseline);
demo.select(0);assert.equal(townBlocks.length,4);
demo.select(1);demo.frame(0);assert(!demo.models[1].model.root.visible);
// All six walks must connect the rotated steps to the street, including market day.
assert(!villagePlan(new URLSearchParams('village=12&angles=B')).study);
const breadShop=rowanGeometry(shopBytes,true,gfxLow?null:hazelTile);
for(const shop of [false,true])for(const letter of 'ABCD'){
  const params=new URLSearchParams('village=6&angles='+letter+'&settlement=1');
  if(shop){params.set('settlement','3');params.set('bakery','1');}
  const plan=villagePlan(params),blockers=[],viewScene=new T.Scene();
  assert.equal(plan.lots.length,6);
  const study=villageBuild(plan,viewScene,{field:m.field,anchors:[]},blockers,{parts:detailed,bakery:shop?breadShop:null,load:0,decode:0},params);
  if(shop){
    assert(study.models[1].shop);
    assert(study.models[1].model.fixed.geometry.index===breadShop.fixed.index);
    const bakeryModel=study.models[1].model;
    bakeryModel.root.updateMatrixWorld(true);
    const reserved=new T.Box3(),pt=new T.Vector3();
    bakeryModel.root.traverse(o=>{
      if(!o.isMesh)return;
      const pos=o.geometry.attributes.position;
      for(let i=0;i<pos.count;i++)reserved.expandByPoint(pt.fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld));
    });
    console.log('Bakehouse',letter,study.profile.bytes,reserved.min.toArray(),reserved.max.toArray());
    assert(study.profile.bytes<=10*1024*1024);
    assert(reserved.max.z<17.4 && reserved.max.z-reserved.min.z<8 && reserved.max.x-reserved.min.x<8);
    for(const block of blockers){
      if(study.models[1].walls.includes(block))continue;
      const [x,z,r]=block;
      assert(reserved.distanceToPoint(pt.set(x,reserved.min.y,z))>r,'reserved bakery space crossed by '+[x,z]);
    }
  }
  for(let stage=1;stage<=3;stage++){
    study.frame(0);
    for(const [k,line] of [...plan.walks,plan.route].entries()){
      if(k<6){
        const h=plan.lots[k],v=new T.Vector3(0,0,2.85).applyAxisAngle(new T.Vector3(0,1,0),study.models[k].model.root.rotation.y);
        assert(Math.hypot(line[1][0]-h.x-v.x,line[1][1]-h.z-v.z)<1e-6);
        assert(plan.inside(h.x,h.z));
      }
      for(let j=1;j<line.length;j++){
        const [ax,az]=line[j-1],[bx,bz]=line[j];
        if(k<6)assert(plan.path((ax+bx)/2,(az+bz)/2)<1e-6);
        if(k<6 && j===1)continue; // Painted under the stairs.
        for(const [x,z,r] of blockers)
          assert(segD(x,z,ax,az,bx,bz)>r,'blocked '+letter+' '+stage+' walk '+k+' near '+[x,z,r]);
      }
    }
    assert.deepEqual(islandFinishAudit(viewScene).gaps,[]);
    if(shop){assert(!study.models[1].proxy);break;}
    study.stageButton.onclick();
  }
}
const panels=detailed.shutters.fixed;
assert.equal(panels.length,8);
assert.deepEqual(panels.map(p=>p.axis),detailed.shutters.distant.map(p=>p.axis));
const sampleWindow=forest.place(()=>0,0),rest=hazel.fixed.geometry.attributes;
const swing=cottageShutterMotion(sampleWindow.fixed,panels);
swing(1);
const moved=sampleWindow.fixed.geometry.attributes;
assert.notEqual(moved.position,rest.position);
for(const {axis:[x,z],vertices} of panels){
  const front=Math.abs(z)>Math.abs(x);
  for(const i of vertices){
    const dist=front?moved.position.getZ(i)-z:moved.position.getX(i)-x;
    assert(Math.abs(dist)<.095,'closed shutter misses the jamb');
  }
}
swing(0);
assert.deepEqual(moved.position.array,rest.position.array);
assert.deepEqual(moved.normal.array,rest.normal.array);
if(!gfxLow){
  const m=hazel.fixed.material;
  assert.equal(m.bumpMap,tinted.fixed.material.bumpMap);
  assert.notEqual(m.bumpMap,islandMixed().bumpMap);
  const shader={...T.ShaderLib.standard,uniforms:{}};
  m.onBeforeCompile(shader);
  assert.notEqual(shader.uniforms.uFinishes.value,islandPalette);
  assert.equal(shader.uniforms.uFinishFilm,islandFilm);
}
assert(hazel.leaf.position.distanceTo(row.leaf.position)<1e-5);
assert.equal(hazel.fixed.geometry.attributes.position,tinted.fixed.geometry.attributes.position);
assert.notDeepEqual(hazel.fixed.geometry.attributes.color.array,tinted.fixed.geometry.attributes.color.array);
assert(['fixed','leaf','panes'].reduce((sum,k)=>sum+hazel[k].geometry.index.count/3,0)<=25000);
assert(hazel.distant.geometry.index.count/3<=7000);
for(const mesh of [row.fixed,row.distant,hazel.fixed,hazel.distant]){
  const {position:p,normal:n,coat}=mesh.geometry.attributes;
  const lips=new Set();
  for(let i=0;i<p.count;i++){
    if(coat.getX(i)!==islandFinishIds.indexOf('shingle') || Math.abs(n.getY(i))>.001) continue;
    const x=p.getX(i),z=p.getZ(i),course=Math.round((Math.abs(x)-.37)/.319);
    if(Math.abs(Math.abs(x)-(.37+course*.319))>.001 || x*n.getX(i)<=0) continue;
    lips.add([Math.sign(x),course,Math.round(z*100)].join('/'));
  }
  assert.equal(lips.size,2*4*(10+11),'missing shingle lips');
}
console.log('Rowan triangles', near, triangles('distant'),triangles('cap'));
const slope=library.place(()=>-1,0);
slope.fixed.geometry.computeBoundingBox();
assert(slope.fixed.geometry.boundingBox.min.y<-1);
const sample=d.models[0].model;
console.log('Village buffers and construction',d.profile);
assert(d.profile.shapes<d.models.length);
assert.equal(sample.fixed.geometry.attributes.position,d.models[1].model.fixed.geometry.attributes.position);
assert.notEqual(sample.fixed.geometry.attributes.color,d.models[1].model.fixed.geometry.attributes.color);
assert.notEqual(sample.fixed.geometry.attributes.position,d.models[5].model.fixed.geometry.attributes.position);
assert.notEqual(sample.leaf,d.models[1].model.leaf);
assert.equal(sample.leaf.geometry,d.models[1].model.leaf.geometry);
assert.equal(sample.cap.geometry,d.models[1].model.cap.geometry);
const unshared=[];
for(const [i,h] of m.world.village.lots.entries()){
 const {x,z,c,s}=h,at=m.field.at,y=at(x,z),scale=1.07;
 const floor=(u,v)=>(at(x+scale*(c*u+s*v),z+scale*(c*v-s*u))-y)/scale;
 const model=cottageBuild(floor,h.paint,true);
 unshared.push({model});
 for(const key of ['fixed','distant','leaf','panes','cap']){
   const attrs=model[key].geometry.attributes,actual=d.models[i].model[key].geometry.attributes;
   for(const name in attrs){
     const a=attrs[name].array,b=actual[name].array;
     assert.equal(a.length,b.length);
     for(let j=0;j<a.length;j++) if(Math.abs(a[j]-b[j])>.00001 || !Number.isFinite(b[j]))
       assert.fail('Cottage '+i+' '+key+' '+name+' changed at '+j+': '+a[j]+' vs '+b[j]);
   }
 }
}
console.log('Unshared buffers',villageBytes(unshared,null));
assert(d.profile.bytes<villageBytes(unshared,null)*.55);
unshared.length=0;
const verts=o=>o.geometry.attributes.position.count;
const full=verts(sample.fixed)+verts(sample.leaf)+verts(sample.panes);
console.log('Full and distant triangles',full/3,verts(sample.distant)/3);
assert(verts(sample.distant)<full*(requestedLevel==='low'?.65:.42));
assert.equal(verts(sample.distant)-sample.opaque,verts(sample.panes));
const probe=(x,night=0)=>d.frame(night,sample.root.position.clone().add(new T.Vector3(x,0,0)));
if(requestedLevel==='ultra'){
 for(const x of [30,12,8,6,9,20]){
   probe(x,1);
   assert(sample.fixed.visible && sample.leaf.visible && sample.panes.visible && !sample.distant.visible);
 }
}else{
  probe(10);
  assert(sample.distant.visible && !sample.fixed.visible && !sample.leaf.visible && !sample.panes.visible);
  probe(8.5,1);
  assert(sample.distant.visible && sample.panes.visible && sample.distant.geometry.drawRange.count===sample.opaque);
  probe(6);
  assert(!sample.distant.visible && sample.fixed.visible && sample.leaf.visible && sample.panes.visible);
  probe(8.5);
  assert(!sample.distant.visible);
  probe(10);
  assert(sample.distant.visible && sample.distant.geometry.drawRange.count===Infinity);
  d.detail.onclick();probe(12);assert(!sample.distant.visible);
  d.detail.onclick();probe(12);assert(sample.distant.visible);
}
d.frame(0,pip.position,true);
assert(d.models.every(h=>h.model.distant.visible));
// Replay the primary approach in 5 cm increments, including the first
// frame after overview. Neither market facade should change LOD on screen.
for(let step=0;step<=232;step++){
 const pos=new T.Vector3(0,0,29-step*.05);
 d.frame(0,pos);
 for(const {model} of d.models.slice(0,2)){
   assert(model.fixed.visible && !model.distant.visible,'late market detail at '+pos.z);
   if(!gfxLow && step===0) assert(!model.fixed.castShadow && !model.leaf.castShadow);
 }
}
d.frame(0,pip.position,true);
const batch=d.shadow.batch;
if(gfxLow) assert.equal(batch,null);
else {
 assert.equal(batch.count,12);
 assert(!batch.visible && batch.castShadow && !sample.distant.castShadow);
 assert(batch.geometry.attributes.position.count/3<400);
 const savedSeason=season,summer=batch.geometry;
 season='winter';d.frame(1,pip.position,true);
 assert(sample.cap.visible && !sample.cap.castShadow && !sample.panes.castShadow);
 assert.notEqual(batch.geometry,summer);
 season=savedSeason;
 d.select(6);d.frame(0,pip.position,true);assert.equal(batch.count,6);
 d.select(0);d.frame(0,pip.position,true);assert.equal(batch.count,0);
 d.select(12);d.frame(0,sample.root.position);assert(sample.fixed.castShadow && sample.panes.castShadow);
 d.caster.onclick();d.frame(0,pip.position,true);
 assert.equal(batch.count,0);assert(sample.distant.castShadow);
 d.caster.onclick();d.frame(0,pip.position,true);
 const map=renderer.shadowMap,original=map.render;
 const mock=()=>{assert(batch.visible);renderer.info.render.calls++;renderer.info.render.triangles+=19;};
 map.render=mock;
 d.shadow.draw(()=>map.render([{}],lab.scene,cam));
 assert.equal(d.shadow.stats.passes,1);assert.equal(d.shadow.stats.tris,19);
 assert.equal(map.render,mock);assert(!batch.visible);
 map.render=()=>{throw Error('shadow failure')};
 assert.throws(()=>d.shadow.draw(()=>map.render([{}],lab.scene,cam)),/shadow failure/);
 assert(!batch.visible);map.render=original;
}
if(d.instances){
 const oldSeason=season;
 season='winter';d.frame(1,pip.position,true);
 lab.tick(.04);d.frame(1,pip.position,true);
 d.instances.draw(()=>{
   const panes=d.instances.groups.find(g=>g.key==='panes');
   assert(panes.mesh.visible && panes.mesh.count>0);
   assert.equal(panes.mesh.count,d.models.filter(h=>!h.model.panes.visible).length);
 });
 assert(d.models.every(h=>h.model.panes.visible && h.model.cap.visible));
 d.select(0);d.frame(1);
 d.instances.draw(()=>assert(d.instances.groups.every(g=>!g.mesh.visible)));
 d.select(12);season=oldSeason;d.frame(0);
}
const initialClock=state.clock;
lab.tick(.04);assert.equal(state.clock,initialClock);
timeHold=false;
const sunLight=lab.scene.children.find(o=>o.isDirectionalLight);
const angle=()=>sunLight.position.clone().sub(sunLight.target.position).normalize();
const startDirection=angle();
for(let i=0;i<20;i++) lab.tick(.05);
assert(Math.abs(state.clock-initialClock-1/DAY_STRETCH)<.00001);
assert(angle().distanceTo(startDirection)>.001);
lab.play.onclick();assert.equal(state.clock,initialClock);lab.play.onclick();
timeHold=true;
for(const h of d.models){
 d.frame(0,h.model.root.position);
 assert(h.model.fixed.visible && !h.model.distant.visible);
}
const preset=location.search.includes('follow')?CURVE_ALT:{pitch:23,dist:10.65,ahead:1.55};
const rad=preset.pitch*Math.PI/180;
function checkVillageCamera(){
 lab.tick(.05);
 const offset=cam.position.clone().sub(lab.focus);
 assert(Math.abs(offset.y-(.4+preset.dist*Math.sin(rad)))<.001,'camera height '+offset.y);
 assert(Math.abs(offset.z-(preset.dist*Math.cos(rad)-preset.ahead))<.001,'camera depth '+offset.z);
 assert.equal(cam.fov,preset===CURVE_ALT?36:42);
 assert(Math.abs(cam.getWorldDirection(new T.Vector3()).y+Math.sin(rad))<.001);
}
assert.deepEqual(islandFinishAudit(lab.scene).gaps,[]);
const p=pip.position;
for(const i of [0,1,2,3]){
 d.buttons[i].onclick();
 checkVillageCamera();
 assert.equal(d.models.filter(h=>h.model.root.visible).length,d.keys[i]);
 for(const [j,h] of m.world.village.lots.entries()){
   assert.equal(m.support.blocked(p,h.x,h.z),j<d.keys[i]);
   assert(m.field.walkable(h.x,h.z));
 }
 assert(p.distanceTo(m.points[0])<.001);
}
for(const h of m.world.village.lots){
 const u=h.x+3.1*h.s,v=h.z+3.1*h.c;
 assert(!m.support.blocked(p,u,v),'blocked door '+u+' '+v);
 assert(m.field.walkable(u,v));
}
lab.play.onclick();
let maxZ=0,minZ=50,west=0,east=0;
for(let i=0;i<320;i++){
 lab.tick(.05);
 if(requestedLevel==='ultra') assert(d.models.every(({model:h})=>h.fixed.visible && !h.distant.visible),'Ultra mesh swap at '+i);
 maxZ=Math.max(maxZ,p.z);minZ=Math.min(minZ,p.z);west=Math.min(west,p.x);east=Math.max(east,p.x);
}
console.log('Village walk',minZ,maxZ,west,east,p);
assert(minZ<17.6 && maxZ>34.6 && west< -4 && east>4 && p.distanceTo(m.points[0])<.2);
assert.deepEqual(islandFinishAudit(lab.scene).gaps,[]);
d.measure(100,true);d.measure(116,true);d.measure(132,true);d.measure(148,false);
assert(d.out.textContent.includes('p95 16.0 ms'));
console.log('Village passed',requestedLevel);
` : process.argv[3]==='house' ? `
const lab=window.__farmTest.terrain;
const sample=lab?lab.houseTest:cottageVillage;
assert(sample);
assert.equal(SAVE_KEY,lab?'pip-terrain-lab':'pip-house-review');
assert.equal(gfxLv,GFX_NAMES.indexOf(requestedLevel));
assert.deepEqual(islandFinishAudit(sample.model.root).gaps,[]);
assert.deepEqual(islandFinishAudit(sample.original).gaps,[]);
assert(sample.model.root.position.equals(sample.original.position));
const doorBox=new T.Box3().setFromObject(sample.model.root);
sample.model.leaf.geometry.computeBoundingBox();
const leafSize=sample.model.leaf.geometry.boundingBox.getSize(new T.Vector3()).multiplyScalar(sample.model.root.scale.y);
assert(leafSize.y>1.8 && leafSize.x>1 && doorBox.max.y-doorBox.min.y>5);
assert(sample.near(pip.position)===1);
const feet=pip.position.clone(),eye=cam.position.clone();
assert(sample.model.root.visible && !sample.original.visible);
sample.button.onclick();
assert(!sample.model.root.visible && sample.original.visible);
assert(feet.equals(pip.position) && eye.equals(cam.position));
sample.button.onclick();
assert(sample.model.root.visible && !sample.original.visible);
if(lab){
 lab.tick(.017);
 const {x,z}=lab.meadow.world.lot;
 assert(!Number.isFinite(lab.meadow.support.step(pip.position,x,z)));
 console.log('Site height',lab.meadow.field.at(x,z),feet);
}else{
 assert.equal(SAVE_KEY,'pip-house-review');
 assert(LP.folk.knitter.house && LP.folk.miner.house);
}
console.log('House comparison passed',requestedLevel);
` : process.argv[3]==='cottage' ? `
const {scene,house}=window.__farmTest.cottage;
assert.deepEqual(islandFinishAudit(scene).gaps,[]);
assert.equal(house.cap.visible,false);
assert.equal(fpsCap,60);
let intercepted=0;
for(const type of ['pointerdown','pointermove','pointerup']){
 wrap.captured[type]({type,pointerId:1,clientX:intercepted*30,clientY:100,stopImmediatePropagation(){intercepted++;}});
}
assert.equal(intercepted,3);
console.log('Cottage preview passed',requestedLevel);
` : process.argv[3]==='northwest' ? `
const lab=window.__farmTest.terrain,foot=pip.position,m=lab.meadow;
function advance(n){for(let i=0;i<n;i++) lab.tick(.02);}
assert.deepEqual(islandFinishAudit(lab.scene).gaps,[]);
assert.equal(GFX_NAMES[gfxLv],requestedLevel);
assert.equal(fpsCap,60);
// The compact Northwest fixture predates the 12-square region design.
assert.equal(foot.x,33.5);
assert.equal(foot.z,-12);
advance(2);
for(const v of [foot,dog.g.position]){
  assert(m.field.walkable(v.x,v.z));
  assert(!m.wall(v.x,v.z));
  const d=Math.min(...m.trees.map(t=>Math.hypot(v.x-t.x,v.z-t.z)));
  console.log('Beach',v,d);assert(d>.55);
}
assert.equal(m.world.span,8*GS);
if(gfxLow) assert(!m.contacts);
else {
  assert(m.contacts.stones>0);
  assert.equal(m.contacts.roots>0,gfxLv===2);
  console.log('Grounded stones / roots',m.contacts.stones,m.contacts.roots);
}
// Sample many grid phases. A narrow raised crest used to drop by over
// 15 cm within one cell, producing a serrated edge at oblique angles.
for(let i=-100;i<=80;i++){
  const d=i/100, y=riverBankHeight(2,d,0,1.91);
  assert(y-riverBankHeight(2,d+.2,0,1.91)<.04);
}
assert.equal(riverBankHeight(2,-1.2,1,1.91),1.75);
assert(sky.material.fragmentShader.includes('uCover'));
assert(sky.material.fragmentShader.includes(gfxLow?'i < 3':'i < 5'));
assert.equal(shafts.parent,lab.scene);
assert.equal(motes.parent,lab.scene);
{
 const land=lab.scene.children.find(o=>o.geometry?.attributes.bankFilm);
 const col=land.geometry.attributes.color, spring=col.array.slice();
 assert.equal(ISL.seasonAt(),'spring');
 assert.equal(pollen.parent,lab.scene);
 assert.equal(pollen.visible,!gfxLow && !reduced);
 assert.equal(AO.on,!gfxLow);
 if(!gfxLow){
   assert(AO.list.some(r=>r.ao.some(v=>v<.8)));
   assert(!AO.list.some(r=>r.c===col));
 }
 const count=AO.list.length, stamp=state.clock;
 for(const s of ['summer','autumn','winter','spring']){
   lab.seasonBtn.onclick();advance(1);
   assert.equal(season,s);assert.equal(zoneSeason,s);
   assert.equal(state.wx.k,ZONE_WX[s][0]);assert.equal(state.clock,stamp);
   assert.equal(lab.seasonBtn.textContent,SEASON_SV[s]);
   assert.equal(fallMat.size,FALL[s].size);
   assert.equal(pollen.visible,!gfxLow && !reduced && (s==='spring'||s==='summer'));
   assert.equal(snowPts.visible,!gfxLow && s==='winter');
   assert.equal(SNX.u.uSnow.value,+(s==='winter'));
   assert.equal(SNX.mesh.visible,s==='winter' && !gfxLow);
   if(s==='winter'){
     assert.equal(SNX.mesh.parent,lab.scene);
     if(!gfxLow){
       const home=foot.clone();
       foot.set(32,m.field.at(32,22),22);
       snxWindow(foot,m.field);
       const g=SNX.mesh.geometry,{position:p,snowPack:h}=g.attributes;
       assert.equal(SNX.lu.uSlRange.value,gfxLv===2?10:7);
       assert(g.index.count/3<=(gfxLv===2?24200:12800));
       let peak=0;
       for(let i=0;i<p.count;i++){
         assert(Math.abs(p.getY(i)-m.field.at(p.getX(i),p.getZ(i)))<.00003);
         peak=Math.max(peak,h.getX(i));
       }
       assert(peak>.25);
       const version=p.version;
       snxTracks(.02,foot,m.field);
       assert(SNX.trail.some(v=>v>240));
       snxWindow(foot,m.field);
       assert.equal(p.version,version);
       // Crossing the snap threshold must not move a bank or its fade.
       const centre=(p.count-1)/2, x=p.getX(centre), z=p.getZ(centre);
       const depth=h.getX(centre), fade=h.getY(centre);
       foot.x+=1.6;
       snxWindow(foot,m.field);
       assert(p.version>version);
       const same=centre-Math.round(1.6/m.field.step);
       assert.equal(p.getX(same),x);
       assert.equal(p.getZ(same),z);
       assert(Math.abs(h.getX(same)-depth)<1e-5);
       assert(Math.abs(h.getY(same)-fade)<1e-5);
       foot.copy(home);
     }
     assert(snxAt(4.8,7.56),'snow must cover the inland hollow');
     assert.equal(snxAt(32,m.world.channel(32)),false);
     assert(m.riverMesh.material.userData.noSnow);
     if(lab.patch) assert(!lab.patch.mesh.visible);
   }
   if(s==='autumn') assert(col.array.some((v,i)=>v!==spring[i]));
   assert.equal(AO.list.length,count);assert.deepEqual(islandFinishAudit(lab.scene).gaps,[]);
 }
 assert.deepEqual(col.array,spring);
 lab.skyBtn.onclick();advance(1);
 const shower=lab.scene.getObjectByName('Terrain shower');
 const heavy=shower.geometry.drawRange.count;
 assert.equal(shower.visible,!gfxLow && !reduced);
 if(!gfxLow && !reduced){
   assert.equal(heavy,gfxLv===2?900:570);
   assert(shower.geometry.attributes.position.array.every(Number.isFinite));
   assert(shower.geometry.attributes.position.updateRange.count===heavy*3);
 }
 const heavyWet=wet;
 assert(heavyWet>=.8 && rainAmt===1 && !pollen.visible);
 if(!gfxLow && !reduced){
   previewWeather('rain',true);advance(1);
   assert(shower.geometry.drawRange.count>0 && shower.geometry.drawRange.count<heavy);
   previewWeather('heavy',true);
 }
 const soaked=wet;lab.skyBtn.onclick();advance(1);
 assert(!shower.visible && !rainAmt && wet>0 && wet<soaked);
 assert.equal(islandFilm.value.x,gfxLow?0:wet);
 surfaceMoisture(101,true,false,false,'clear');advance(1);
 assert.equal(wet,0);assert.equal(islandFilm.value.x,0);
}
const clockStart=state.clock;
timeHold=false;advance(1);assert(state.clock>clockStart);
state.clock=clockStart;timeHold=true;advance(1);
assert.equal(state.clock,clockStart);
assert.equal(CLOUDU.uCloudK.value,requestedLevel==='ultra'?.5:0);
{
const enabled=requestedLevel!=='low';
assert.equal(!!m.optics,enabled);
let receivers=0,rims=0,sheets=0;
lab.scene.traverse(o=>{
 if(!o.isMesh) return;
 const {waterContact,waterRim,coat,position}=o.geometry.attributes;
 if(waterContact){
   receivers++;
   assert(waterContact.normalized && waterContact.itemSize===2);
   let wet=0,dry=0;
   for(let i=0;i<position.count;i++){
     if(waterContact.getX(i)) wet++; else dry++;
     if(coat && coat.getX(i)!==islandFinishIds.indexOf('stone'))
       assert.equal(waterContact.getX(i)+waterContact.getY(i),0);
     if(position.getY(i)>4) assert.equal(waterContact.getX(i)+waterContact.getY(i),0);
   }
   assert(wet && dry);
 }
 if(waterRim){rims++;assert(waterRim.normalized && waterRim.array.some(x=>x>0));}
 for(const mat of [].concat(o.material)){
   const key=mat.customProgramCacheKey();
   if(!key.includes('-water-') && !key.endsWith('-shore')) continue;
   const sh={...T.ShaderLib.standard,uniforms:{}};
   mat.onBeforeCompile(sh);
   assert.equal(sh.uniforms.uWaterTint,m.optics.tint);
   if(waterContact) assert(sh.fragmentShader.includes('vWaterContact.x'));
   else assert.equal(sh.uniforms.uWaterClock,m.optics.clock);
   if(key.endsWith('-water-river')){
     assert(o.geometry.attributes.waterCurrent.normalized);
     assert(sh.vertexShader.includes('vCurrent=waterCurrent') && sh.fragmentShader.includes('fract(cycle+.5)'));
   }
   if(key.endsWith('-water-sheet')){sheets++;assert(sh.fragmentShader.includes('diffuseColor.a*=vAlpha'));}
 }
});
assert.deepEqual([receivers,rims,sheets],enabled?[2,3,2]:[0,0,0]);
}
assert(!m.deck.visible && !m.eastDeck.visible && m.mouth.visible && !m.interior.visible);
assert(Number.isNaN(m.travel(new T.Vector3(13.6,2,28),16,28)));
assert(m.wall(0,2.79) && !m.wall(-5,2.79));
// Block the sightline with a real prop. Restore the exact cached materials
// in overview and verify the slope from both sides of the camera.
{
const tree=m.trees.find(t=>t.top-t.g.position.y>1.8);
assert(tree);
const standing=new T.Vector3(tree.x,tree.g.position.y,tree.z-1);
const eye=standing.clone().add(new T.Vector3(0,4,8));
terrainTreeView([tree],standing,eye,false,.05);
assert(tree.parts.length && tree.alpha<.7);
for(const {o,base,veil} of tree.parts){
 assert(o.material===veil && veil!==base);
 assert.equal(veil.onBeforeCompile,base.onBeforeCompile);
 assert(veil.opacity<base.opacity);
}
assert.deepEqual(islandFinishAudit(lab.scene).gaps,[]);
for(let i=0;i<12;i++) terrainTreeView([tree],standing,eye,false,.05);
assert(tree.parts.some(v=>v.crown && !v.o.visible));
assert(tree.parts.some(v=>!v.crown && v.o.visible && v.veil.opacity>.3));
for(let i=0;i<12;i++) terrainTreeView([tree],standing,eye,true,.05);
assert(tree.alpha===1 && tree.parts.every(v=>v.o.visible && v.o.material===v.base));
standing.set(tree.x-1,tree.g.position.y,tree.z);
eye.copy(standing).add(new T.Vector3(8,4,0));
terrainTreeView([tree],standing,eye,false,.05);
assert(tree.alpha<.7);
for(let i=0;i<12;i++) terrainTreeView([tree],standing,eye,true,.05);
standing.set(tree.x,tree.g.position.y,tree.z+1);
eye.set(tree.x,tree.g.position.y+4,tree.z+7);
terrainTreeView([tree],standing,eye,false,.05);
assert.equal(tree.alpha,1);
assert(!m.trees.some(t=>Math.abs(t.z+4.75)<1.9 && t.x>6 && t.x<8.5));
}
// A diagonal climb can have a small rise per step on a steep face.
for(const step of [.125,.2]){
 const plane=terrainField(-1,-1,16,16,step,(x,z)=>.8*x+.8*z);
 assert(!plane.walkable(0,0));
 assert(plane.walkable(0,0,1.2));
}
const pupFoot=dog.g.position;
for(const hz of [20,60,120]) for(const offset of [0,-.8,.8]){
 lab.home();
 foot.set(6,m.field.at(6,-4.75),-4.75);
 pupFoot.set(5.45,m.field.at(5.45,-4.15),-4.15);
 lab.goal.set(10.15,0,-4.75+offset);
 for(let i=0;i<2*hz;i++){
   lab.tick(1/hz);
   for(const v of [foot,pupFoot]){
     assert(m.field.walkable(v.x,v.z));
     assert(Math.abs(v.y-m.field.at(v.x,v.z))<.001);
   }
 }
 assert(foot.x>8 && foot.x<8.5,JSON.stringify({hz,offset,foot}));
 assert(pupFoot.x>6 && pupFoot.x<foot.x);
 lab.goal.set(6,0,-4.75);
 for(let i=0;i<2*hz;i++) lab.tick(1/hz);
 assert(Math.abs(foot.x-6)<.02);
}
// The same tap must use the ford both ways. Test interruption separately
// from goal placement, since the guided tour never uses pointer routing.
{
 function stand(x,z){
   lab.home();foot.set(x,m.field.at(x,z),z);pupFoot.copy(foot);
   lab.focus.copy(foot);lab.goal.copy(foot);
 }
 // Compare the actual terrain material hooks and the campaign-owned inputs.
 {
   const ocean=lab.scene.children.find(o=>o.name==='Ocean');
   const land=lab.scene.children.find(o=>o.geometry?.attributes.bankFilm);
   assert.equal(!!lab.patch,!gfxLow);
   assert.equal(!!land.geometry.attributes.beach,!gfxLow);
   if(lab.patch){
     function compile(m,kind){
       const sh={...T.ShaderLib[kind],uniforms:{}};
       m.onBeforeCompile(sh);
       return sh;
     }
     const turf=compile(land.material[0],'standard');
     assert.equal(turf.uniforms.uTurf,cinema.turf);
     assert.equal(turf.uniforms.uSandDet,SAND.u.uSandDet);
     assert(turf.fragmentShader.includes('sandTilt') && turf.fragmentShader.includes('turfTilt'));
     const waves=compile(ocean.material,'standard');
     assert(waves.vertexShader.includes('seaPhase') && waves.fragmentShader.includes('float foam'));
     assert.notEqual(waves.uniforms.uShore,SEA.shore);
     const shore=waves.uniforms.uShore.value.image;
     assert(shore.width<SEA.N && shore.width===shore.height);
     assert(waves.fragmentShader.includes('uSeaFoam * sht.g'));
     assert(waves.vertexShader.includes('swell * vec4('));
     const swell=ocean.geometry.attributes.swell;
     assert(swell.array.includes(0) && swell.array.includes(1));
     const box=waves.uniforms.uSurfBox.value;
     function foamAt(x,z){
       const i=Math.floor(((x-box.x)/box.z+.5)*shore.width);
       const j=Math.floor(((z-box.y)/box.z+.5)*shore.height);
       return shore.data[4*(j*shore.width+i)+1];
     }
     assert.equal(foamAt(32,22),0);
     assert(foamAt(32,-15)>220);
     assert(foamAt(-14,m.world.channel(-14))<80);
     assert.equal(waves.uniforms.uSeaLag.value,0);
     const clock=SEA.t.value, start=waves.uniforms.uSeaT.value;
     const mesh=lab.patch.mesh, g=mesh.geometry, grass=compile(mesh.material,'lambert');
     assert(grass.vertexShader.includes('aRoot.w') && grass.vertexShader.includes('meadowCrest(groot)'));
     assert(!grass.vertexShader.includes('texture2D(gMask'));
     assert(grass.vertexShader.includes('float endDist=') && grass.vertexShader.includes('float gh = uGH'));
     const counts={};
     stand(32,22);
     for(let i=0;i<3;i++){
       advance(1);
       const size=lab.patch.size;
       assert.equal(GR.u.uGFade.value.y,GR_SIZES[size][1]);
       counts[size]=g.instanceCount;
       const roots=g.attributes.aRoot,seeds=g.attributes.aI;
       for(let j=0;j<g.instanceCount;j+=31){
         const x=seeds.getX(j)+GR.L*Math.round((foot.x-seeds.getX(j))/GR.L);
         const z=seeds.getY(j)+GR.L*Math.round((foot.z-seeds.getY(j))/GR.L);
         assert(Math.abs(roots.getW(j)+.018-m.field.at(x,z))<.001);
         assert(m.world.bank(x,z)>0 && m.distance(x,z)>.35);
       }
       const version=roots.version;advance(1);assert.equal(roots.version,version);
       lab.grassBtn.onclick();
     }
     assert(counts[17]>0 && counts[24]>counts[17] && counts[34]>counts[24],JSON.stringify(counts));
     console.log('Terrain grass clumps',counts);
     assert.equal(SEA.t.value,clock);
     assert(waves.uniforms.uSeaT.value>start);
     stand(0,5.25);advance(1);
   }
 }
 // Exercise Three's real light matrix even with the renderer stubbed.
 const sun=lab.scene.children.find(o=>o.isDirectionalLight);
 assert.equal(sun.castShadow,requestedLevel!=='low');
 // The lab samples the real solar arc without advancing the campaign clock.
 const direction=new T.Vector3(), mainSun=SUN_OFF.clone();
 const mainSky=SKYU.hor.value.clone(), dayColour=lab.scene.background.clone();
 const dome=lab.scene.children.find(o=>o.isMesh && o.geometry===sky.geometry);
 assert.equal(!!dome,!gfxLow);
 if(dome) assert.notEqual(dome.material.uniforms.hor,SKYU.hor);
 for(const [name,f] of [['dusk',.62],['night',.8],['dawn',.025],['day',.29]]){
   lab.timeBtn.onclick();advance(1);assert.equal(lab.atmosphere.name,name);
   sunArc(f,direction);direction.normalize();
   assert(islandStudio.uKeyDir.value.distanceTo(direction)<1e-6);
   assert(sun.position.clone().sub(sun.target.position).normalize().distanceTo(direction)<1e-6);
   const clear=lab.scene.background.clone(), power=sun.intensity;
   assert.equal(pipLamp.intensity>1,name==='night');
   assert.equal(cinema.light.value.x===0,name==='night');
   assert.equal(clear.equals(dayColour),name==='day');
   lab.skyBtn.onclick();advance(1);
   assert(sun.intensity<power && !lab.scene.background.equals(clear));
   const haze=lab.scene.background.clone().lerp(cinema.haze,.48*cinema.light.value.x).lerp(islandStudio.uHorizon.value,.22);
   assert(lab.scene.fog.color.equals(haze));
   assert.equal(FX.k.sun,0);
   assert.equal(renderer.target,null);
   assert.equal(!!renderer.offscreen,requestedLevel==='ultra');
   assert.equal(fxUse('grade'),requestedLevel==='ultra');
   if(fxUse('grade')) assert.equal(fxComp.uniforms.uGrade.value,1);
   assert(islandStudio.uKeyDir.value.distanceTo(direction)<1e-6);
   lab.skyBtn.onclick();advance(1);
   assert.equal(sun.intensity,power);assert(lab.scene.background.equals(clear));
   assert(Math.abs(dayFrac()-f)<1e-6);assert(SUN_OFF.equals(mainSun) && SKYU.hor.value.equals(mainSky));
   assert.deepEqual(islandFinishAudit(lab.scene).gaps,[]);
 }
 if(sun.castShadow){
   const shadow=sun.shadow;
   assert.equal(shadow.mapSize.x,requestedLevel==='ultra'?2048:1024);
   function project(point){
     sun.updateMatrixWorld();shadow.updateMatrices(sun);
     return point.clone().applyMatrix4(shadow.matrix);
   }
   for(const [x,z] of [[0,43],[16,28],[32,22],[36,-4]]){
     stand(x,z);advance(1);
     const centre=project(foot);
     assert(Math.abs(centre.x-.5)<.01 && Math.abs(centre.y-.5)<.01);
     assert(centre.z>.2 && centre.z<.8);
     assert.equal(shadow.camera.right,24);
   }
   const point=new T.Vector3(36,2,-4), previous=project(point);
   stand(36.13,-4);advance(1);
   const shift=project(point).sub(previous).multiplyScalar(shadow.mapSize.x);
   for(const v of [shift.x,shift.y]) assert(Math.abs(v-Math.round(v))<1e-6);
   lab.skyBtn.onclick();assert(islandStudio.uKeyDir.value.distanceTo(direction)<1e-6);lab.skyBtn.onclick();
   lab.view.onclick();advance(1);
   for(const x of [m.world.lo,m.world.hi]) for(const z of [m.world.lo,m.world.hi]){
     const uv=project(new T.Vector3(x,2,z));
     assert(uv.toArray().every(n=>n>0 && n<1));
   }
   lab.view.onclick();advance(1);assert.equal(shadow.camera.right,24);
 }
 // Check the actual geometry received by the renderer. The original must
 // remain available to picking after every frame, even a failed render.
 {
   const land=lab.scene.children.find(o=>o.geometry?.attributes.bankFilm);
   const full=land.geometry, source=full.index, render=renderer.render;
   const sea=lab.scene.children.find(o=>o.name==='Ocean');
   const meshes=[land,sea,m.riverMesh], originals=meshes.map(o=>o.geometry);
   const total=originals.reduce((n,g)=>n+g.index.count,0);
   let count=0, last;
   stand(0,5.25);
   renderer.render=(s,c)=>{
     const g=land.geometry;
     assert.notEqual(g,full);
     assert.equal(g.attributes.position,full.attributes.position);
     assert.equal(g.attributes.waterContact,full.attributes.waterContact);
     assert.equal(g.groups.length,full.groups.length);
     let start=0;
     for(let i=0;i<g.groups.length;i++){
       const group=g.groups[i];
       assert.equal(group.start,start);assert.equal(group.count%3,0);
       assert.equal(group.materialIndex,full.groups[i].materialIndex);
       start+=group.count;
     }
     assert.equal(start,g.drawRange.count);
     count=meshes.reduce((n,o)=>n+o.geometry.drawRange.count,0);
     last=g;render(s,c);
   };
   advance(1);
   assert(count>0 && count<total);
   console.log('Northwest surface triangles',requestedLevel,total/3,count/3);
   const version=last.index.version;
   advance(1);assert.equal(last.index.version,version);
   renderer.render=()=>{throw Error('test interrupted draw');};
   assert.throws(()=>advance(1),/test interrupted draw/);
   for(let i=0;i<meshes.length;i++) assert.equal(meshes[i].geometry,originals[i]);
   assert.equal(full.index,source);
   renderer.render=()=>assert.equal(land.geometry,full);
   lab.view.onclick();advance(1);lab.view.onclick();
   renderer.render=render;
 }
 // A camera tile and a shadow-only tile in separate finish groups.
 // Tall corners and the third vertex of a straddling triangle count too.
 {
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute([
     0,0,0, 1,0,0, 1,12,0, 30,0,0, 31,0,0, 30,1,1
   ],3));
   g.setIndex([0,1,2,3,4,5]);g.addGroup(0,3,2);g.addGroup(3,3,1);
   const visible=islandTiles(g,true), no={intersectsBox:()=>false};
   const near={intersectsBox:b=>b.max.y>10}, far={intersectsBox:b=>b.min.x>=25};
   assert.equal(visible(no).drawRange.count,0);
   assert.equal(visible(near,far).drawRange.count,6);
   const view=visible(far);
   assert.deepEqual(view.groups,[{start:0,count:0,materialIndex:2},{start:0,count:3,materialIndex:1}]);
   assert.deepEqual(Array.from(view.index.array.slice(0,3)),[3,4,5]);
   assert.equal(visible(no).drawRange.count,0);
   const editable=g.toNonIndexed();editable.clearGroups();
   const campaign=islandTiles(editable);
   const v=campaign(far);assert.equal(v.drawRange.count,3);
   editable.attributes.position.setY(3,2);
   assert.equal(v.attributes.position.getY(3),2);
   const light=new T.DirectionalLight(), follow=sunTracker(light);
   for(const h of [0,2]){
     follow(new T.Vector3(12,h,-7),new T.Vector3(-3,10,5));
     assert.deepEqual(light.position.toArray(),[9,10,-2]);
     assert.deepEqual(light.target.position.toArray(),[12,h,-7]);
   }
 }
 // Two offset gates force more than one turn. Re-run with a closed gate
 // and make sure no path is fabricated through it.
 {
   const a=new T.Vector3(0,0,0),b=new T.Vector3(9,0,0);
   const landings=[[2,2],[4,2],[5,-2],[7,-2]];
   const gates=(v,x,z)=>x>2 && x<4 && z<1.9 || x>5 && x<7 && z> -1.9?NaN:0;
   const path=terrainRoute(a,b,landings,[],gates);
   assert(path && path.length===5);
   assert(!terrainRoute(a,b,landings,[],(v,x,z)=>x>5 && x<7?NaN:gates(v,x,z)));
   assert(!terrainRoute(a,new T.Vector3(17,0,0),[],[],gates));
 }
 // A real trunk is in the direct line. A second walk crosses the ford
 // and turns onto the mountain ramp in one tap.
 for(const [x,z,u,v] of [[-6,10.4,-2.5,10.4],[-3.4,5.25,-5,-6]]){
   stand(x,z);lab.tapWalk(new T.Vector3(u,m.field.at(u,v),v));advance(320);
   assert(Math.hypot(foot.x-u,foot.z-v)<.04,JSON.stringify({x,z,foot}));
 }
 // A lower tap must route via the narrow entrance. Verify that a tree
 // above it cannot block the lower floor or displace its shadow.
 {
   const info={},under=new T.Vector3(3.1,2,-5.7),roof=under.clone();
   roof.y=m.field.at(roof.x,roof.z);
   assert(roof.y>4.5);
   assert(m.anchors.some(([x,z,y])=>x===4.4 && z===-4.85 && y>4.7));
   assert(m.anchors.some(([x,z,y])=>x===3.1 && z===-5.7 && y===2));
   for(const v of [under,roof]){
     const s=m.support.sample(v,v.x,v.z,info);
     assert(s.walkable && Math.abs(s.y-v.y)<.01 && Math.abs(s.visible-v.y)<.01);
     assert.equal(s.layer,v===under?'cave':'ground');
   }
   const extra=terrainSupport(m,[[under.x,under.z,.5]]);
   assert(!extra.blocked(under,under.x,under.z) && extra.blocked(roof,roof.x,roof.z));
   stand(0,.24);lab.tapWalk(under);advance(200);
   assert(m.below(foot) && foot.distanceTo(under)<.04,JSON.stringify(foot));
   lab.tapWalk(new T.Vector3(0,2,.24));advance(200);
   assert(!m.below(foot) && Math.hypot(foot.x,foot.z-.24)<.04,JSON.stringify(foot));
   const water=m.support.sample(new T.Vector3(0,2,2.8),0,2.8,info);
   assert(!water.walkable && water.depth>.2);
   assert(!m.support.sample(foot,-4.3,10.4,info).walkable);
 }
 const north=new T.Vector3(-3.4,2,.24),south=new T.Vector3(-3.4,2,5.25);
 // Project the curved far bank into the actual camera, then exercise the
 // registered pointer handlers, including the capture release after a tap.
 for(const portrait of [true,false]){
   wrap.clientWidth=portrait?390:844;wrap.clientHeight=portrait?844:390;resize();
   stand(south.x,south.z);lab.focus.copy(foot);advance(3);
   const screen=north.clone();
   screen.y=m.field.at(screen.x,screen.z)-curveDrop(screen.x,screen.z);
   screen.project(cam);
   assert(Math.abs(screen.x)<1 && Math.abs(screen.y)<1);
   const event={pointerId:5,clientX:(1+screen.x)*256,clientY:(1-screen.y)*256,stopImmediatePropagation(){}};
   for(const type of ['pointerdown','pointerup','lostpointercapture']) wrap.captured[type]({...event,type});
   advance(200);
   assert(Math.hypot(foot.x-north.x,foot.z-north.z)<.04,JSON.stringify({foot,screen}));
 }
 for(const hz of [20,60,120]){
   stand(south.x,south.z);
   for(const dest of [north,south]){
     lab.tapWalk(dest);
     let ford=false,dogFord=false;
     for(let i=0;i<4*hz;i++){
       lab.tick(1/hz);
       for(const v of [foot,pupFoot]){
         if(m.world.bank(v.x,v.z)<0){
           assert(m.world.ford(v.x)<.87 && !m.wall(v.x,v.z));
           if(v===foot)ford=true;else dogFord=true;
         }
       }
     }
     assert(ford && dogFord && Math.hypot(foot.x-dest.x,foot.z-dest.z)<.03,JSON.stringify({hz,foot,dest}));
   }
 }
 stand(south.x,south.z);lab.tapWalk(north);advance(6);
 lab.tapWalk(south);advance(200);assert(foot.z>5.2 && foot.x>-3.45);
 lab.tapWalk(north);advance(6);lab.held.add('s');advance(5);lab.held.clear();advance(200);
 assert(foot.z>5.4 && foot.x>-4);
 stand(0,5.25);lab.tapWalk(new T.Vector3(0,2,.24));advance(250);
 assert(foot.z>4 && !m.deck.visible);
 stand(12,28);lab.tapWalk(new T.Vector3(20,2,28));advance(200);
 assert(foot.x<14.2 && !m.eastDeck.visible);
 stand(south.x,south.z);lab.tapWalk(new T.Vector3(-3.4,2,2.79));advance(200);
 assert(foot.x===south.x && foot.z>3.7);
}
for(const portrait of [true,false]){
 wrap.clientWidth=portrait?390:844;wrap.clientHeight=portrait?844:390;resize();
 lab.home();lab.play.onclick();
 let cave=false,roof=false,bridge=false;
 for(let i=0;i<3800;i++){
   lab.tick(.02);
   if(m.below(foot)) cave=m.interior.visible && !m.mouth.visible;
   if(foot.y>4.7 && foot.x>4 && foot.z< -4) roof=m.mouth.visible;
   if(m.onDeck(foot.x,foot.z) && foot.x>10) bridge=true;
 }
 assert(cave && roof && bridge && m.eastDeck.visible && Math.hypot(foot.x-36,foot.z+4)<.12,JSON.stringify({foot,cave,roof,bridge}));
 for(const point of [...m.points].reverse()){
   lab.goal.copy(point);advance(200);
   assert(Math.hypot(foot.x-point.x,foot.z-point.z)<.06,JSON.stringify([point,foot]));
 }
 lab.skyBtn.onclick();
}
// A deck has dry feet even when its ground sample is deep underwater.
{
 const v=new T.Vector3(0,m.deckY(2.79,0),2.79),info=m.support.sample(v,0,2.79,{});
 assert(info.layer==='deck' && info.depth>.2 && info.footDepth===0);
}
// Now approach both open bridges from the side. Check entry and exit.
for(const [x,z,u,v] of [[1.8,6,0,.24],[12,30,20,27],[20,27,12,30]]){
 foot.set(x,m.field.at(x,z),z);pupFoot.copy(foot);lab.goal.copy(foot);
 lab.tapWalk(new T.Vector3(u,2,v));
 let crossed=false;
 for(let i=0;i<310;i++){lab.tick(.02);if(m.onDeck(foot.x,foot.z))crossed=true;}
 assert(crossed && Math.hypot(foot.x-u,foot.z-v)<.04,JSON.stringify({foot,x,z,u,v}));
}
console.log('Northwest passed',requestedLevel);
` : process.argv[3]==='discovery' ? `
const lab=window.__farmTest.terrain,foot=pip.position,m=lab.meadow;
function advance(n){for(let i=0;i<n;i++) lab.tick(.02);}
assert.deepEqual(islandFinishAudit(lab.scene).gaps,[]);
assert.equal(GFX_NAMES[gfxLv],requestedLevel);
assert.equal(fpsCap,60);
assert(!m.deck.visible && m.wall(0,2.79) && !m.wall(-5,2.79));
assert(Math.abs(m.field.at(4.8,7.56)-.5)<.02);
lab.goal.set(0,0,.24);advance(200);assert(foot.z>4);
for(const portrait of [true,false]){
 wrap.clientWidth=portrait?390:844;wrap.clientHeight=portrait?844:390;resize();
 lab.home();lab.play.onclick();
 let cave=false,summit=false,cross=false;
 for(let i=0;i<1700;i++){
   lab.tick(.02);
   if(m.below(foot)) cave=m.interior.visible;
   if(foot.y>4.8 && Math.abs(foot.z+4.85)<.15 && foot.x>4) summit=m.deck.visible;
   if(m.onDeck(foot.x,foot.z) && foot.y>2.48) cross=true;
 }
 assert(cave && summit && cross && Math.hypot(foot.x,foot.z-5.25)<.12,JSON.stringify({foot,cave,summit,cross}));
 assert.equal(cam.fov,42);
 for(const point of [...m.points].reverse()){
   lab.goal.copy(point);advance(150);
   assert(Math.hypot(foot.x-point.x,foot.z-point.z)<.06,JSON.stringify([point,foot]));
   if(point.z===-5.7 || point.z===7.56 || point.z===-4.85){
     const target=foot.clone();target.y-=curveDrop(foot.x,foot.z);
     const hit=m.pick(new T.Ray(cam.position.clone(),target.sub(cam.position).normalize()),foot);
     assert(hit && Math.hypot(hit.x-foot.x,hit.z-foot.z)<.01,JSON.stringify({hit,foot}));
   }
 }
 lab.skyBtn.onclick();
}
console.log('Discovery Island passed',requestedLevel);
` : process.argv[3]==='reach' ? `
const lab=window.__farmTest.terrain,foot=pip.position,m=lab.meadow;
function advance(n){for(let i=0;i<n;i++) lab.tick(.02);}
assert.equal(terrainLevelY(2),1.5);
for(const y of [-1.5,0,1.5,3]){
  assert(terrainCanWade(y,y-.065,y-.215));
  assert(!terrainCanWade(y,y-.51,y-.6));
  assert(!terrainCanWade(y,y-.065,y-.47));
}
assert.equal(m.open,false);
assert.equal(m.deck.visible,false);
assert.equal(fpsCap,60);assert.equal(GFX_NAMES[gfxLv],requestedLevel);
assert(Math.abs(m.field.at(1.6,-9)-1.5)<.001);
assert(Math.abs(m.field.at(1.6,-4.4))<.001);
assert(m.wall(4,-6.58));
assert.deepEqual(islandFinishAudit(lab.scene).gaps,[]);
for(const v of m.line) assert(m.wall(v.x,v.z));
assert(m.line.some(v=>v.z>9 && v.x< -5));
assert(m.line.some(v=>v.z< -1 && v.x>3));
m.bendButton.onclick();advance(3);
assert(!m.wall(foot.x,foot.z));
assert.equal(CURVE.u.strength.value,.012);
assert.equal(cam.fov,42);
for(const [i,strength] of [[0,.012],[1,.012],[2,.022]]){
 m.tabs[i].onclick();advance(2);
 assert.equal(CURVE.u.strength.value,strength);
 assert.equal(cam.fov,i===0?36:42);
 const x=foot.x+.1,z=foot.z-1;
 const target=new T.Vector3(x,m.field.at(x,z)-curveDrop(x,z),z);
 const hit=m.pick(new T.Ray(cam.position.clone(),target.clone().sub(cam.position).normalize()));
 assert(hit && Math.hypot(hit.x-x,hit.z-z)<.005);
}
lab.home();
lab.goal.set(0,0,-3);advance(160);
assert(foot.z>2.12 && foot.z<2.3,JSON.stringify(foot));
lab.home();m.buildButton.onclick();
assert(m.open && m.deck.visible);
assert(Number.isNaN(m.travel(new T.Vector3(.84,.5,0),.91,0)));
assert(Number.isNaN(m.travel(new T.Vector3(2,0,0),2,0)));
for(const portrait of [true,false]){
 wrap.clientWidth=portrait?390:844;wrap.clientHeight=portrait?844:390;resize();
 lab.home();lab.play.onclick();advance(360);
 assert(Math.hypot(foot.x-3.5,foot.z+9.6,foot.y-1.5)<.12,JSON.stringify(foot));
 for(const x of [6.55,8,6.55,3.5]){
   lab.goal.set(x,0,-9.6);advance(90);
   assert(Math.abs(foot.x-x)<.06,JSON.stringify(foot));
   if(x===6.55){
     assert(m.upper-foot.y>.1 && m.upper-foot.y<.18);
     const target=new T.Vector3(x,m.upper-curveDrop(x,foot.z),foot.z);
     const hit=m.pick(new T.Ray(cam.position.clone(),target.clone().sub(cam.position).normalize()));
     assert(hit && Math.abs(hit.z-foot.z)<.005);
     lab.goal.set(x,0,-5);advance(90);
     assert(foot.z< -7.43 && foot.z> -7.53,JSON.stringify(foot));
     lab.goal.set(x,0,-9.6);advance(90);
   }
 }
 assert(m.wall(6.55,-5));
 for(const point of [...m.points].reverse()){
   lab.goal.copy(point);advance(130);
   assert(Math.hypot(foot.x-point.x,foot.z-point.z)<.06,JSON.stringify([point,foot]));
 }
 lab.skyBtn.onclick();
}
console.log('River bridge unlock passed',requestedLevel);
` : process.argv[3]==='rises' ? `
const lab=window.__farmTest.terrain,foot=pip.position;
function advance(n){for(let i=0;i<n;i++) lab.tick(.02);}
assert.equal(lab.meadow.layout,'1');
assert.equal(GFX_NAMES[gfxLv],requestedLevel);
assert.equal(fpsCap,60);
for(const [layout,heights] of [['1',[0,1,2,3]],['1.5',[0,1.5,3,4.5]],['2',[0,2,4,6]],['mixed',[0,1,2,4]]]){
  lab.compareUI.select(layout);
  const {field,points,clear}=lab.meadow;
  assert.deepEqual(islandFinishAudit(lab.scene).gaps,[]);
  assert.equal(field.at(-4.25,3),heights[1]);
  assert(Math.abs(field.at(4.875,-3)-heights[2]+.88)<.001);
  for(const [i,x] of [-1.75,2,-1.5].entries()){
    const z=6-6*i;
    assert.equal(field.at(x,z+2),heights[i]);
    assert.equal(field.at(x,z-2),heights[i+1]);
    assert.equal(field.at(x,z),(heights[i]+heights[i+1])/2);
    assert(clear(x,z+2,x,z-2) && !clear(-6,z+2,-6,z-2));
  }
  for(const portrait of [false,true]){
    wrap.clientWidth=portrait?390:844;wrap.clientHeight=portrait?844:390;resize();
    lab.home();lab.play.onclick();advance(580);
    assert.equal(cam.fov,36);
    assert(Math.hypot(foot.x-.65,foot.z+9.6,foot.y-heights[3])<.12,JSON.stringify(foot));
    for(const point of [...points].reverse()){
      lab.goal.copy(point);advance(110);
      assert(Math.hypot(foot.x-point.x,foot.z-point.z)<.06);
    }
  }
}
foot.set(-1.75,.5,6);
lab.compareUI.select('2');assert.equal(foot.y,1);
lab.compareUI.select('1');assert.equal(foot.y,.5);
assert.equal(foot.z,6);
console.log('Rise comparison passed',requestedLevel);
` : process.argv[3]==='terraces' ? `
const lab=window.__farmTest.terrain,foot=pip.position,m=lab.meadow;
function advance(n){for(let i=0;i<n;i++) lab.tick(.02);}
assert.deepEqual(islandFinishAudit(lab.scene).gaps,[]);
assert.equal(GFX_NAMES[gfxLv],requestedLevel);
assert.equal(fpsCap,60);
for(const [x,z,y] of [[0,11,0],[0,8,1],[0,5.25,2],[0,3,1.68],[-5,3,1.68],[-5,-5,4],[4.4,-5,6]])
 assert(Math.abs(m.field.at(x,z)-y)<.05,[x,z,m.field.at(x,z)]);
for(const [x,z] of [[4,3],[-2,2.7],[-2,-1],[-2,-2.35],[-2,-4],[2,-4],[5,-2.35],[0,-6]]) assert(m.wall(x,z),[x,z]);
assert(Number.isNaN(m.travel(new T.Vector3(2,6,-5),2,-4.95)));
for(const x of [-9,-8,-4,-3,-2,1.5,4,6,8,9]) assert(m.wall(x,2.79),x);
const roof=m.field.at(4.4,-4.85);
assert(roof>5.9);
assert.equal(m.travel(new T.Vector3(4.38,2,-4.85),4.4,-4.85),2);
assert.equal(m.travel(new T.Vector3(4.38,roof,-4.85),4.4,-4.85),roof);
for(const portrait of [false,true]){
 wrap.clientWidth=portrait?390:844;wrap.clientHeight=portrait?844:390;resize();
 lab.home();lab.play.onclick();advance(1120);
 assert(Math.hypot(foot.x-4.4,foot.z+4.85)<.12 && foot.y>5.94,JSON.stringify(foot));
 assert.equal(cam.fov,36);
 for(const point of [...m.points].reverse()){
   lab.goal.copy(point);advance(122);
   assert(Math.hypot(foot.x-point.x,foot.z-point.z)<.06,JSON.stringify([point,foot]));
   if(point.z===-5.7) assert(m.below(foot) && m.interior.visible);
 }
 lab.skyBtn.onclick();
}
console.log('Twin Falls passed',requestedLevel);
` : process.argv[3]==='compare' ? `
const lab=window.__farmTest.terrain,foot=pip.position;
function advance(n){for(let i=0;i<n;i++) lab.tick(.02);}
let reference;
for(const layout of ['free','tiers','hybrid']){
 const tiered=layout!=='free';
 lab.compareUI.select(layout);
 assert.equal(lab.meadow.layout,layout);
 if(layout==='tiers') reference=lab.meadow;
 if(layout==='hybrid'){
   for(let x=-9;x<=9;x+=.125) for(let z=-13;z<=13;z+=.125)
     assert.equal(lab.meadow.wall(x,z),reference.wall(x,z));
   assert(Math.abs(lab.meadow.field.at(-4,9)-reference.field.at(-4,9))>.01);
 }lab.home();
 assert.equal(lab.meadow.tiered,tiered);
 lab.compareUI.eye.onclick();
 assert(lab.meadow.mask.visible && lab.meadow.mask.geometry.attributes.position.count>0);
 lab.compareUI.eye.onclick();
 assert(!lab.meadow.mask.visible);
 assert.deepEqual(islandFinishAudit(lab.scene).gaps,[]);
 assert.equal(GFX_NAMES[gfxLv],requestedLevel);
 assert.equal(fpsCap,60);
 const {clear,field,points}=lab.meadow;
 for(const [x,z] of [[-1.75,6],[2,0],[-1.5,-6]]){
   assert(clear(x,z+2.25,x,z-2.25));
   assert(!clear(-6,z+2.25,-6,z-2.25));
 }
 assert(!clear(4.9,-1.2,4.9,-3));
 assert.equal(clear(-.35,8.2,-.35,3.8),!tiered);
 assert.equal(field.at(-4.25,3),2);
 if(tiered){
   for(const [z,y] of [[9,0],[3,2],[-3,4],[-9,6]]) assert.equal(field.at(0,z),y);
   assert(!clear(0,7,0,5));
 }
 for(const portrait of [false,true]){
   wrap.clientWidth=portrait?390:844;wrap.clientHeight=portrait?844:390;resize();
   lab.home();lab.play.onclick();advance(580);
   assert(Math.hypot(foot.x-.65,foot.z+9.6)<.12,JSON.stringify(foot));
   assert.equal(cam.fov,36);
   for(const point of [...points].reverse()){
     lab.goal.copy(point);advance(110);
     assert(Math.hypot(foot.x-point.x,foot.z-point.z)<.06,JSON.stringify(foot));
   }
 }
}
lab.compareUI.select('free');lab.home();
const compareStart=foot.clone();lab.compareUI.select('tiers');assert(compareStart.distanceTo(foot)<.001);
lab.compareUI.select('free');
foot.set(-.35,lab.meadow.field.at(-.35,6),6);
lab.compareUI.select('tiers');
assert(!lab.meadow.wall(foot.x,foot.z));
console.log('Elevation comparison passed',requestedLevel);
` : process.argv[3]==='valley' ? `
const lab=window.__farmTest.terrain,{valley:v,field,ledge}=lab.meadow;
const foot=pip.position;
function advance(n){for(let i=0;i<n;i++) lab.tick(.02);}
function orient(preset){
 wrap.clientWidth=preset?390:844;
 wrap.clientHeight=preset?844:390;
 resize();
 advance(100);
 assert.equal(cam.fov,36);
}
function valleyWalk(x,z,n){lab.goal.set(x,0,z);advance(n);}
function valleyStart(x,z){lab.home();foot.set(x,field.at(x,z),z);lab.goal.copy(foot);dog.g.position.copy(foot);advance(2);}
assert.deepEqual(islandFinishAudit(lab.scene).gaps,[]);
assert.equal(GFX_NAMES[gfxLv],requestedLevel);
assert.equal(fpsCap,60);
const ocean=new T.Mesh(v.sea(),new T.MeshBasicMaterial({side:T.DoubleSide}));
function oceanAt(x,z){return new T.Raycaster(new T.Vector3(x,10,z),new T.Vector3(0,-1,0)).intersectObject(ocean).length>0;}
assert(!oceanAt(-10,0) && !oceanAt(9,4.5) && oceanAt(0,20));
assert(!oceanAt(-5,5) && !oceanAt(-14,0) && oceanAt(0,16));
assert(lab.turn);
valleyStart(-10,5.08);
const savedSide=lab.meadow.river.side;
const drawScene=renderer.render;
let passes=0;
renderer.render=(s,c)=>{
 drawScene(s,c);
 if(s!==lab.scene || c===cam) return;
 passes++;
 // In the cropped pass the point above Pip's feet stays at its optical centre.
 const centre=foot.clone();centre.y+=.66;centre.project(c);
 assert(Math.abs(centre.x)<.0001 && Math.abs(centre.y)<.0001);
};
for(let side=0;side<4;side++){
 if(side) lab.turn.onclick();
 for(let preset=0;preset<2;preset++){
  orient(preset);
  const toCamera=cam.position.clone().sub(foot);
  const horizontal=Math.hypot(toCamera.x,toCamera.z);
  const sample=foot.clone().addScaledVector(toCamera,2.9/horizontal);
  // The lift clears the ramp. Only the two steep rims still need a cutout.
  assert.equal(lab.sight.obscures(sample),side===1 || side===3);
  assert.equal(lab.sight.mix.value>0,side===1 || side===3);
  assert(!lab.sight.obscures(sample.clone().setY(foot.y)));
  assert(!lab.sight.obscures(foot.clone().sub(toCamera)));
  const forward=cam.getWorldDirection(new T.Vector3());
  const tilt=Math.asin(-forward.y)-CURVE_ALT.pitch*Math.PI/180;
  assert(tilt>=-.001 && tilt<=10*Math.PI/180+.001);
  if(side===2) assert(Math.abs(tilt)<.001);
  if(side===1 || side===3) assert(tilt>9.9*Math.PI/180);
  if(side===0) assert(tilt>.08);
  const previous=passes;
  lab.view.onclick();advance(1);assert(!lab.sight.obscures(sample));
  assert.equal(passes,previous);
  lab.view.onclick();advance(1);
  if(side===1 || side===3){
   // Leaving overview starts a gentle lift, even beside a high wall.
   const first=Math.asin(-cam.getWorldDirection(new T.Vector3()).y)-CURVE_ALT.pitch*Math.PI/180;
   assert(first>0 && first<tilt*.12);
  }
 }
}
assert(passes>0);
renderer.render=drawScene;
// Look across the waterfall with a tall ridge beside Pip, outside the sightline.
valleyStart(.18,-4.75);
for(let preset=0;preset<2;preset++){
 orient(preset);
 assert.equal(lab.sight.mix.value,0);
 const dist=CURVE_ALT.dist*(preset?1.15:1),rad=CURVE_ALT.pitch*Math.PI/180;
 const eye=cam.position.clone().sub(foot);
 assert(Math.abs(eye.y-(.4+dist*Math.sin(rad)))<.001);
 assert(Math.abs(Math.hypot(eye.x,eye.z)-(dist*Math.cos(rad)-CURVE_ALT.ahead))<.001);
 assert(Math.abs(Math.asin(-cam.getWorldDirection(new T.Vector3()).y)-CURVE_ALT.pitch*Math.PI/180)<.001);
}
lab.meadow.river.side=savedSide;
for(let preset=0;preset<2;preset++){
 valleyStart(-.32,-3.35);orient(preset);
 const roof=lab.inland.chamber.roof;
 assert(roof.visible && !roof.material.transparent);
 valleyWalk(-.32,-4.92,50);valleyWalk(1.86,-4.92,70);
 assert(Math.abs(foot.x-1.86)<.1 && lab.falls.sheet.material.opacity<.25);
 valleyWalk(1.86,-9.6,110);
 assert(foot.z< -9.5 && dog.g.position.z< -8 && !roof.visible && lab.falls.found());
 assert.equal(lab.sight.mix.value,0);
 const lowPoint=foot.clone();
 valleyWalk(-.64,-9.6,60);assert(foot.x<-.55);
 valleyWalk(1.86,-9.6,60);
 valleyWalk(3.4,-9,45);assert(v.cave.pool(foot.x,foot.z)>1.08);
 valleyWalk(1.86,-9.6,45);valleyWalk(1.86,-14,70);assert(foot.z< -12.6 && foot.z> -13.3);
 valleyWalk(1.86,-4.92,130);valleyWalk(-.32,-4.92,75);valleyWalk(-.32,-3.35,60);
 assert(roof.visible && !roof.material.transparent && lab.falls.sheet.material.opacity>.84);
 assert(!v.cave.inside(foot.x,foot.z) && foot.x<0 && foot.z> -3.4);
 // The entire route between layers is walkable without a teleport.
 for(const [x,z] of [[-.87,3],[4,3],[6,1],[9.5,-2.5],[9.5,-10],[1.86,-9.6]]){
   valleyWalk(x,z,180);

   assert(Math.hypot(foot.x-x,foot.z-z)<.09);
 }
 assert(v.cave.onTop(foot) && v.cave.onTop(dog.g.position) && roof.visible && !roof.material.transparent);
 assert(Math.hypot(lowPoint.x-foot.x,lowPoint.z-foot.z)<.06 && foot.y-lowPoint.y>5.5);
 assert.equal(lab.sight.mix.value,0);
 const pick=new T.Raycaster(cam.position,foot.clone().sub(cam.position).normalize()).intersectObject(roof)[0];
 assert(pick && pick.point.distanceTo(foot)<.05);
 valleyWalk(1.86,-5,90);assert(v.cave.onTop(foot) && foot.z< -6.8);
 valleyWalk(1.86,-9.6,90);valleyWalk(9.5,-10,150);valleyWalk(9.5,-2,185);
 assert(foot.z> -2.1 && foot.y<1 && !v.cave.onTop(foot));

}

lab.play.onclick();
if(location.search.includes('start=mountain')){
 let entered=false;
 for(let i=0;i<1300;i++){
   lab.tick(.02);
   if(v.cave.below(foot) && foot.z< -11.8) entered=true;
 }
 console.log('Mountain',foot,entered);
 assert(entered && v.cave.onTop(foot) && Math.hypot(foot.x-1.86,foot.z+9.6)<.13);
} else {
let high=false,low=false;
for(let i=0;i<1650;i++){
 lab.tick(.02);
 if(v.above(foot) && Math.abs(foot.x-v.cx)<.15) high=true;
 if(foot.y<-2 && Math.abs(foot.z)<.15) low=true;
}
console.log('Valley',foot,lab.goal,high,low,lab.inland.pearls.map(m=>m.visible));
assert(high && low && foot.z<-3 && foot.y<-2 && dog.g.position.y<-2);
assert.deepEqual(lab.inland.pearls.map(m=>m.visible),[false,false,false,true]);
valleyWalk(-10,10.22,265);
assert(foot.y>0 && foot.z>10);
valleyStart(ledge.x,ledge.z);valleyWalk(-10,3,50);assert(foot.x<-13 && foot.y>1.5);
valleyStart(ledge.x,ledge.z);lab.leap.onclick();advance(85);
assert(foot.y<-2 && foot.x>-12);
valleyStart(5.84,4.5);valleyWalk(9,4.5,65);assert(foot.x<6.4 && foot.y>0);
lab.floatBtn.onclick();valleyWalk(9,4.5,80);
assert(Math.abs(foot.x-9)<.1 && foot.y>.3 && field.at(9,4.5)<-1);
assert(!lab.inland.pearls[3].visible && lab.inland.rings[0].visible);
lab.floatBtn.onclick();advance(3);assert(lab.inland.rings[0].visible);
valleyWalk(3.9,4.5,110);lab.floatBtn.onclick();valleyWalk(9,4.5,120);assert(foot.x<6.4);
}
console.log('Valley passed',requestedLevel);
` : process.argv[3]==='river' ? `
const lab=window.__farmTest.terrain, {field,river:r,stream,clear}=lab.meadow;
const foot=pip.position,dogFoot=dog.g.position;
function advance(n){for(let i=0;i<n;i++) lab.tick(.02);}
assert.equal(GFX_NAMES[gfxLv],requestedLevel);
assert.equal(fpsCap,60);
advance(2);
assert.deepEqual(islandFinishAudit(lab.scene).gaps,[]);
const origin=foot.clone();
for(let i=0;i<4;i++){
 const before=cam.position.clone();
 lab.turn.onclick();advance(3);
 assert(cam.position.distanceTo(before)>5);
 assert(foot.distanceTo(origin)<.001);
 lab.held.add('d');advance(2);lab.held.clear();
 assert(foot.clone().sub(origin).applyQuaternion(cam.quaternion.clone().invert()).x>0);
 lab.home();advance(3);
}
// The coast closes the guard even beyond the end of the water mesh.
for(let z=11;z<=18;z+=.125){
 const x=stream.center(z);
 assert(!clear(x-6,z,x+6,z));
 assert(field.at(x,z)<stream.level(z));
 assert(Math.abs(field.at(x,z)-field.at(x,z+.125))<.2);
}
assert.equal(!!lab.falls.steps,r.ford);
lab.play.onclick();
let wake=false;
for(let frame=0;frame<285;frame++){
 advance(1);
 if(lab.falls.steps && lab.falls.steps.mesh.visible) wake=true;
}
assert.equal(wake,r.ford);
assert(!lab.falls.steps?.mesh.visible);
console.log('River tour',r.kind,r.broad,foot,dogFoot);
if(r.kind==='mixed'){
 const b=r.bridge;
 advance(255);
 assert(foot.x<b.left && dogFoot.x<b.left+.5);
 assert(Math.abs(foot.z-b.station)<.1);
 assert(stream.width(b.station)>stream.width(r.station));
 assert(clear(b.left-1,b.station,b.right+1,b.station));
 assert(!clear(b.mid,b.station,b.mid,b.station+1.4));
 lab.goal.set(b.mid,0,b.station);advance(105);
 assert(Math.abs(foot.x-b.mid)<.03 && foot.y>stream.level(foot.z)+.28);
 lab.home();lab.goal.set(r.left-.83,0,r.station);advance(120);
 lab.goal.set(r.mid,0,r.station);advance(100);
 assert(Math.abs(foot.x-r.mid)<.03 && foot.y<stream.level(foot.z));
 assert(!clear(r.mid,r.station,r.mid,6));
} else if(r.kind==='deep'){
 assert(foot.x<r.left && foot.z>7);
 lab.goal.set(r.left-.83,0,r.station);advance(110);
} else {
 assert(foot.x>r.right && dogFoot.x>r.right-.5);
 lab.goal.set(r.mid,0,r.station);advance(100);
 assert(Math.abs(foot.x-r.mid)<.03);
 if(r.deck){
  assert(foot.y>stream.level(foot.z)+.28);
  lab.scene.updateMatrixWorld(true);
  const ray=new T.Raycaster(new T.Vector3(r.mid,12,r.station),new T.Vector3(0,-1,0));
  assert(Math.abs(ray.intersectObject(lab.footbridge)[0].point.y-foot.y)<.01);
 } else {
  assert(foot.y<stream.level(foot.z) && foot.y>stream.level(foot.z)-.16);
 }
 lab.held.add('s');advance(40);lab.held.clear();
 assert(Math.abs(foot.z-r.station)<.85);
 lab.goal.set(r.mid,0,r.station);advance(24);
 lab.goal.set(r.left-.83,0,r.station);advance(105);
 assert(foot.x<r.left);
}
assert(!clear(r.left-1,6,r.right+1,6));
assert.equal(clear(r.left-1,r.station,r.right+1,r.station),r.kind!=='deep');
if(r.kind==='deep'){
 lab.goal.set(r.right+1,0,r.station);advance(110);
 assert(foot.x<r.mid && !stream.blocked(foot.x,foot.z));
}
lab.home();lab.goal.set(0,0,-5.1);advance(95);
lab.goal.set(1.96,0,-5.1);advance(80);
assert(lab.falls.found());
lab.skyBtn.onclick();lab.nearBtn.onclick();advance(20);
assert.deepEqual(islandFinishAudit(lab.scene).gaps,[]);
console.log('River passed',requestedLevel,r.kind,r.broad);
` : ['bridge','falls'].includes(process.argv[3]) ? `
const lab=window.__farmTest.terrain, {field,span}=lab.meadow;
const foot=pip.position,dogFoot=dog.g.position,deck=lab.crossing.mesh;
assert.equal(GFX_NAMES[gfxLv],requestedLevel);
assert.equal(fpsCap,60);
lab.tick(.016);lab.scene.updateMatrixWorld(true);
const original=deck.material;
if(!lab.falls){
  for(const high of [true,false]){
    const x=high?-5.85:0,z=high?1.5:2;
    foot.set(x,field.at(x,z),z);dogFoot.copy(foot);
    lab.tapWalk(new T.Vector3(0,high?span.height(0):field.at(0,0),0));
    advance(180);
    assert(Math.hypot(foot.x,foot.z)<.03 && span.above(foot)===high,JSON.stringify({high,foot}));
    lab.home();
  }
}

lab.guide.onclick();
const hint=lab.scene.children.at(-1);
assert(hint.visible && hint.geometry.attributes.position.count>0);
lab.guide.onclick();assert(!hint.visible);lab.guide.onclick();
assert.deepEqual(islandFinishAudit(lab.scene).gaps,[]);
const rayTest=new T.Raycaster(new T.Vector3(0,12,0),new T.Vector3(0,-1,0));
for(let i=-11;i<=11;i++){
 rayTest.ray.origin.x=span.end*i/12;
 assert(Math.abs(rayTest.intersectObject(deck)[0].point.y-span.height(rayTest.ray.origin.x))<.025);
}
function advance(n,dt=.02){for(let i=0;i<n;i++) lab.tick(dt);}
for(const dt of [.05,1/60,1/120]){
 lab.play.onclick();
 let high=false,low=false,dogHigh=false,dogLow=false;
 for(let i=0;i<Math.ceil(21/dt);i++){
  const y=foot.y;
  lab.tick(dt);
  assert(Math.abs(foot.y-y)<.22);
  if(lab.falls && !span.above(foot)) assert(!lab.meadow.stream.blocked(foot.x,foot.z));
  for(const v of [foot,dogFoot]){
   const above=span.above(v);
   assert(Math.abs(v.y-(above?span.height(v.x):field.at(v.x,v.z)))<.001);
   if(Math.abs(v.x)<.45 && Math.abs(v.z)<.45){
    if(above){
      assert(deck.material===original);
      if(v===foot) high=true;else dogHigh=true;
    } else {
      assert(deck.material.opacity<.25);
      if(v===foot) low=true;else dogLow=true;
    }
   }
  }
 }
 console.log('Bridge tour',dt,foot,high,low,dogHigh,dogLow);
 assert(high && low && dogHigh && dogLow && foot.z>2.9);
}
lab.home();
lab.goal.set(-5.85,0,0);advance(155);
lab.goal.set(0,0,0);advance(120);
assert(span.above(foot));
for(const key of ['w','s']){
 lab.held.add(key);advance(65,.05);lab.held.clear();
 assert(span.above(foot) && Math.abs(foot.z)<=span.rail);
}
lab.goal.set(-6,0,0);advance(150);
assert(foot.x<-5.9);
lab.skyBtn.onclick();lab.nearBtn.onclick();lab.play.onclick();
advance(230);
assert.deepEqual(islandFinishAudit(lab.scene).gaps,[]);
for(let i=0;i<650 && !(foot.y<2 && Math.abs(foot.z)<.35);i++) lab.tick(.02);
assert(foot.y<2 && Math.abs(foot.z)<.35);
assert(deck.material.transparent);
assert.deepEqual(islandFinishAudit(lab.scene).gaps,[]);
if(lab.falls){
 const {stream}=lab.meadow;
 assert(!lab.falls.found());
 for(let z=-3;z<15;z+=.25) assert(field.at(stream.center(z),z)<stream.level(z));
 lab.goal.set(0,0,-2);advance(90);
 lab.goal.set(3,0,-2);advance(80);
 assert(foot.x<1.6 && !stream.blocked(foot.x,foot.z));
 lab.goal.set(0,0,-5.1);advance(105);
 lab.goal.set(1.96,0,-5.1);advance(80);
 assert(lab.falls.found());
 assert(lab.falls.sheet.material.opacity<.25);
 assert(lab.falls.roof.material.transparent && lab.falls.roof.material.opacity<.04);
 assert.deepEqual(islandFinishAudit(lab.scene).gaps,[]);
 lab.goal.set(2,0,-6.5);advance(40);
 assert(lab.falls.roof.material.opacity<.04);
 lab.goal.set(0,0,-5.1);advance(90);
 assert(lab.falls.sheet.material.opacity>.8 && !lab.falls.roof.material.transparent);
 assert.deepEqual(islandFinishAudit(lab.scene).gaps,[]);
 console.log('Stream passed',requestedLevel);
}
console.log('Bridge passed',requestedLevel);
` : process.argv[3]==='canyon' ? `
const lab=window.__farmTest.terrain, {field,clear,ledge}=lab.meadow;
const foot=pip.position, dogFoot=dog.g.position;
assert.equal(GFX_NAMES[gfxLv],requestedLevel);
assert.equal(fpsCap,60);
lab.tick(.02);
assert.deepEqual(islandFinishAudit(lab.scene).gaps,[]);
assert(Math.abs(cam.rotation.x+CURVE_ALT.pitch*Math.PI/180)<.001);
function advance(n,dt=.02){
 for(let i=0;i<n;i++) lab.tick(dt);
}
lab.leap.onclick(); advance(50);assert.equal(foot.x,-6);
lab.play.onclick();advance(770);
console.log('Walk',foot,dogFoot);
assert(foot.distanceTo(new T.Vector3(ledge.end,field.at(ledge.end,3),3))<.13);
assert(foot.distanceTo(dogFoot)<1.3);
for(const side of [-1,1]) for(let z=-6;z<10;z+=.25) {
 assert(!clear(0,z,side*6,z));assert(!clear(side*6,z,0,z+.55));
}
lab.home();
lab.goal.set(-4.25,0,3);advance(130);
assert.equal(lab.leap.style.display,'grid');
lab.held.add('d');advance(45,.05);lab.held.clear();
assert(foot.x<-3.95 && foot.y>4.7);
lab.goal.set(0,0,3);advance(90);
assert(foot.x<-3.95);
lab.leap.onclick();lab.leap.onclick();
let high=0;
for(let i=0;i<120;i++){
 lab.tick(.02);high=Math.max(high,foot.y);
 for(const v of [foot,dogFoot]) assert(v.y>=field.at(v.x,v.z)-.001);
}
console.log('Jump',foot,dogFoot);
assert(high>5.2 && Math.abs(foot.x-ledge.end)<.01 && dogFoot.x>-2.7);
assert.equal(dogFoot.y,field.at(dogFoot.x,dogFoot.z));
assert(foot.distanceTo(dogFoot)>.6);
lab.goal.set(-5.1,0,3);advance(45);
assert(foot.x>-2.6);
lab.leap.onclick();lab.held.add('a');advance(55,.05);lab.held.clear();
assert(foot.x>-2.6 && foot.y<1);
lab.home();lab.held.add('d');lab.held.add('w');advance(65,.05);lab.held.clear();
assert(foot.x<-3.6 && foot.y>3);
for(const dt of [.05,1/60,1/120]){
 lab.home();lab.goal.set(-5.1,0,3);advance(Math.ceil(3/dt),dt);
 lab.leap.onclick(); advance(Math.ceil(2.6/dt),dt);
 assert.equal(foot.x,ledge.end);
 assert(dogFoot.x>-2.7 && dogFoot.y===field.at(dogFoot.x,dogFoot.z));
 lab.goal.set(0,0,-10.8);advance(Math.ceil(5/dt),dt);
 lab.goal.set(-5,0,-10.8);advance(Math.ceil(2/dt),dt);
 lab.goal.set(-5,0,3);advance(Math.ceil(6/dt),dt);
 assert(foot.y>4.7 && foot.z>2.9);
}
lab.skyBtn.onclick();lab.nearBtn.onclick();advance(30);
assert.deepEqual(islandFinishAudit(lab.scene).gaps,[]);
console.log('Canyon passed',requestedLevel);
` : process.argv[3]==='terrain' ? `
const lab=window.__farmTest.terrain;
assert(started && lab);
assert.equal(GFX_NAMES[gfxLv],requestedLevel);
assert.equal(fpsCap,60);
lab.tick(.016);
assert.deepEqual(islandFinishAudit(lab.scene).gaps,[]);
lab.play.onclick();
for(let i=0;i<580;i++){
  lab.tick(.02);
  for(const v of [pip.position,dog.g.position])
    assert.equal(v.y,lab.meadow.field.at(v.x,v.z));
}
console.log("Summit",pip.position, dog.g.position);
assert(pip.position.y>5 && dog.g.position.y>4.5);
lab.view.onclick();lab.skyBtn.onclick();lab.tick(.016);lab.home();
assert(pip.position.z===8);
lab.view.onclick();
const foot=pip.position, groundAt=lab.meadow.field.at;
lab.tick(.02);
const closeDistance=cam.position.distanceTo(foot);
lab.nearBtn.onclick();
for(let i=0;i<60;i++) lab.tick(.02);
assert(cam.position.distanceTo(foot)>closeDistance*1.4);
lab.nearBtn.onclick();
for(let i=0;i<60;i++) lab.tick(.02);
let blocked=0;
for(let x=-3;x<=3;x++) for(let z=-15;z<=-11;z+=.5) {
  foot.set(x,groundAt(x,z),z);lab.focus.copy(foot);lab.goal.copy(foot);
  lab.tick(.016);
  for(let dx of [-.65,0,.65]) {
    const y=groundAt(x+dx,z);
    for(let i=1;i<=60;i++) {
      const t=i/60;
      if(groundAt(x+dx*(1-t),z+7.05*t)>y+4.25*t) blocked++;
      assert(groundAt(x+dx*(1-t),z+(cam.position.z-z)*t)<=y+(cam.position.y-y)*t+.002);
    }
  }
}
assert(blocked>0);
console.log('Ridge visibility passed',requestedLevel,blocked);
// Exercise the detached terrain preview with the same production materials.
for(const flat of [true,false]){
 const meadow=terrainMeadow(flat), {scene,ground}=terrainScene(meadow);
 assert.deepEqual(islandFinishAudit(scene).gaps,[]);
 const height=meadow.field.at;
 assert(Math.abs(height(0,8)-.62)<1e-5);
 assert(flat ? height(0,-9)<.7 : height(0,-9)>5);
 const cast=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0));
 for(const p of meadow.points.filter((_,i)=>i%6===0)){
   cast.ray.origin.set(p.x,20,p.z);
   assert(Math.abs(cast.intersectObject(ground)[0].point.y-height(p.x,p.z))<1e-5);
 }
}
` : `
while(jobBusy())jobRun(JOBS.q.shift());
assert(started);
assert.equal(GFX_NAMES[gfxLv], requestedLevel);
// Exercise the real campaign frame as well as terrain. The game loop
// catches frame exceptions, so call its render path directly in this test.
gfxApply();
state.clock=.29*DAY;
state.wx.k='clear';
nightAmt=0;
cam.position.set(0,10,9);
cam.lookAt(0,0,0);
fxFrame(1/60);
assert.equal(glints.visible,!gfxLow);
assert.equal(renderer.offscreen,requestedLevel==='ultra');
assert.equal(renderer.target,null);
assert(islandCoats, 'Material profiles must be enabled during coverage');
const check=()=>{
 const {counts,gaps,effects}=isleTest().finishes();
 assert.deepEqual(gaps,[]);
 assert(counts.actor>0 && counts.mixed>0 && effects>0);
 console.log('Profiled material slots',Object.values(counts).reduce((a,b)=>a+b,0),'effects',effects);
 return counts;
};
check();
{
 const model=cottageBuild((x,z)=>.16*Math.sin(x)*Math.cos(z));
 model.cap.visible=true;
 model.leaf.rotation.y=-1.35;
 assert.deepEqual(islandFinishAudit(model.root).gaps,[]);
 assert.equal(model.root.children.length,4);
 assert.notEqual(model.lit,islandMixed());
 assert.equal(model.fixed.geometry.attributes.uv.count,model.fixed.geometry.attributes.coat.count);
 const tris=showTris(model.root);
 console.log('Cottage triangles including snow',tris);
 assert(tris<(gfxLow?9000:16000));
}
for(const a of AREAS) if(a.secret && !HAS[a.id]){
 HAS[a.id]=true;
 areaFill(a,false);
}
while(jobBusy())jobRun(JOBS.q.shift());
const counts=check();
{
 snxMap();
 const a=AREA_BY.w0;
 snxWindow(new T.Vector3(a.cx,0,a.cz));
 assert.equal(SNX.lu.uSlRange.value,gfxLv===2?12:15);
 const {position:p,snowPack:h}=SNX.mesh.geometry.attributes;
 let drifts=0,sea=0;
 for(let i=0;i<p.count;i++){
   if(drawSdf(p.getX(i),p.getZ(i))>=0){
     assert.equal(h.getX(i),0);
     sea++;
   }
   if(h.getX(i)>.25) drifts++;
 }
 assert(sea>0 && drifts>0);
}
for(const name of ['ice','water','glass','gemstone','petal','snow','shell','gold','fur','grass'])assert(counts[name]>0,name);
// The mountain is a detached kit piece until gameplay places a summit.
assert(stoneOutdoor);
assert(MS.list.some(m=>m.blow) && MS.list.some(m=>m.A.biome==='stone'));
for(const family of ['cliff','coast','mountain','waterfall']){
  for(const seed of [1,37,106]){
    const opts={family,seed,w:5,d:3,h:2,strata:3,weathering:.8};
    const geo=rockFormation(opts), p=geo.attributes.position;
    assert.deepEqual(p.array,rockFormation(opts).attributes.position.array);
    assert.equal(p.count/3,gfxLow?192:512);
    assert.equal(geo.userData.coat,'stone');
    assert.deepEqual(islandFinishAudit(islandPiece(geo,'stone')).gaps,[]);
    const v=i=>new T.Vector3().fromBufferAttribute(p,i);
    const edges=new Map();
    for(let i=0;i<p.count;i+=3){
      const tri=new T.Triangle(v(i),v(i+1),v(i+2));
      assert(tri.getArea()>1e-7);
      for(let j=0;j<3;j++){
        const a=v(i+j),b=v(i+(j+1)%3);
        assert(Math.abs(a.x)<=2.5 && Math.abs(a.z)<=1.5 && a.y>=0 && a.y<=2);
        const key=[a.toArray().join(),b.toArray().join()].sort().join('/');
        edges.set(key,(edges.get(key)||0)+1);
      }
    }
    for(const count of edges.values()) assert.equal(count,2);
  }
}
for(const m of MS.list){
  const g=rockFormation({family:m.blow?'coast':'cliff',seed:m.sd,w:m.w,d:m.d,h:m.h});
  const mesh=islandPiece(g,'stone');
  for(const x of [m.lx-.3,m.lx+.3]){
    const ray=new T.Raycaster(new T.Vector3(x,m.h+1,m.d/2-.16),new T.Vector3(0,-1,0));
    assert(Math.abs(ray.intersectObject(mesh)[0].point.y-m.h)<1e-5);
  }
}
console.log('Closed formations and landing heights passed', MS.list.length);
// Test the production builders even if a future map has no pines or palms.
for(const kind of ['pine','palm']) for(const tier of [1,2,3]){
 const before=leafs.length, tree=propTree(kind,37,tier);
 assert.deepEqual(islandFinishAudit(tree).gaps,[]);
 const crown=leafs[before];
 assert.equal(crown.material.userData.islandFinish,'leaf');
 const a=crown.geometry.attributes;
 assert(a.position.count>0 && a.position.count%3===0);
 for(const key of ['position','normal','color']){
   assert.equal(a[key].count,a.position.count);
   assert(a[key].array.every(Number.isFinite));
 }
 assert(!!(kind==='pine' ? crown.userData.pine : crown.userData.keep));
 leafs.length=before;
 tree.traverse(o=>{if(o.isMesh)o.geometry.dispose()});
}
const sample = new T.Mesh(new T.BoxGeometry(),MAT);
assert.equal(islandFinishAudit(sample).gaps.length,1);
sample.material=islandMixed();
assert.equal(islandFinishAudit(sample).gaps[0].reason,'missing mixed data');
const partA=new T.BoxGeometry(), partB=new T.SphereGeometry();
partB.userData.coat='gold';
const mergedActor=p2Merge([partA,partB]);
p2Mesh.finish(mergedActor,[partA],[partB],'fur');
const attr=mergedActor.attributes.actor;
assert.equal(attr.count,partA.index.count+partB.index.count);
assert.equal(attr.array[0],Math.round(255*islandProfiles.fur.rough));
assert.equal(attr.array[4*partA.index.count+1],Math.round(255*islandProfiles.gold.metal));
const rain={parts:[],hair:[]};
assert(pip2Rain(rain));
assert(rain.parts.some(m=>m.geometry.attributes.actor.array[0]===Math.round(255*islandProfiles.rubber.rough)));
check();
`;
const end = /\}\)\(\);\s*$/;
assert(end.test(src));
new Function(
  ...Object.keys(C),
  'assert',
  'requestedLevel',
  (fit?src.replace("rowanPreview('hazel');","terrainLab({neighbours:location.search.includes('opening=landing')?{west:neighbourGLB(rabbitBytes,'Rabbit').actor,east:neighbourGLB(duckBytes,'Duck').actor}:null,outfit:location.search.includes('opening=landing')?pipOutfit(outfitBytes):null,mayor:location.search.includes('opening=landing')?neighbourGLB(mayorBytes,'Mayor').actor:null,resources:location.search.includes('grove=1')?rowanGeometry(groveBytes,false,null,true):null,parts:rowanGeometry(hazelBytes,true,gfxLow?null:hazelTile),bakery:rowanGeometry(shopBytes,true,gfxLow?null:hazelTile)});"):src).replace(end, () => test + '})();'),
)(...Object.values(C), assert, level);

// Optional offline Blender fixture from the real, level first village plot.
// Geometry is local to each part. Keep the hinge origin and lot scale separate.
if(process.argv[3]==='district' && process.env.PIPS_COTTAGE_FIXTURE){
  const model=C.__farmTest.terrain.district.models[0].model;
  const parts={};
  for(const name of ['fixed','leaf','panes','cap','distant']){
    const mesh=model[name],geometry=mesh.geometry;
    assert(!geometry.index);
    const attributes={};
    for(const key of ['position','normal','color','uv','coat'])
      attributes[key]=Array.from(geometry.attributes[key].array);
    parts[name]={offset:mesh.position.toArray(),attributes};
  }
  fs.writeFileSync(process.env.PIPS_COTTAGE_FIXTURE,JSON.stringify({scale:model.root.scale.x,parts}));
}

// Use a real playthrough for the browser resume and daily offer review.
if(process.argv[8]==='days'&&process.env.PIPS_MORNING_FIXTURE)
  fs.writeFileSync(process.env.PIPS_MORNING_FIXTURE,C.localStorage.getItem('pips-first-morning-v2'));
