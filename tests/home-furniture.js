// The furniture contract. Walks every piece in hmKinds and the shops, so a new
// piece is tested as soon as its data exists. No list to keep: the only pieces
// named here are the bed and the table that every first home has.
// Failures read "piece: rule: what is wrong". The rules are in AGENTS.md,
// "Adding furniture". About a minute, after a local build:
// PIPS_BROWSER=chrome node tests/home-furniture.js [rules|low|full|ultra] ...
const fs=require('fs'),vm=require('vm');
const all=['rules','low','full','ultra'],parts=all.filter(v=>process.argv.includes(v)),seen=new Set(),problems=[];
const fail=(kind,rule,text)=>{const line=kind+': '+rule+': '+text;if(!seen.has(kind+rule)){seen.add(kind+rule);problems.push(line);}};
const read=f=>fs.readFileSync(f,'utf8'),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const base=()=>JSON.parse(read('build/morning.json'));
// The first of a kind may come from the first shop. The rest are numbered.
const keyOf=(g,kind,n=1)=>Object.hasOwn(g.catalog,kind)?kind+'#'+n:kind;

// The rules of the data and the editor, without any drawing.
function rules(){
  const T=require('../three.min.js'),c=vm.createContext({T,console});
  vm.runInContext(['decor','home','rooms','cottage','keepsake'].map(k=>read('src/isle/terrain-'+k+'.js')).join('\n')+`
    hmBuild=()=>new T.Group();hmMarks=()=>({grid:null,pad:null,top:null});hmLampState=()=>{};hmSwing=()=>{};var islandFavours=[];
    this.g={kinds:hmKinds,catalog:hmCatalog,first:hmFirst,stages:hmStages,isBed:hmIsBed};`,c);
  const {g}=c,kinds=[...new Set([...Object.keys(g.kinds),...Object.keys(g.catalog)])];
  const makeRoom=level=>{
    const tiles=g.stages[level].size;
    return {tiles,depthTiles:tiles,w:tiles*.55+.08,d:tiles*.55+.12,porch:c.hmPorch(''),windows:c.hmWindows(tiles*.55+.08,'',level),doors:c.hmDoors(level,tiles),scene:new T.Scene(),obstacles:[]};
  };
  const bed={key:'bed',x:-1.1,z:-1.1,turn:0};
  const setup=(level,pieces)=>{
    const room=makeRoom(level),items=new Map(),pip={x:0,z:room.d-.65},e=c.hmEditor(null,items,pip);
    e.restore(pieces,room.tiles,[],room.depthTiles);e.sync(room);
    return {room,items,pip,e};
  };
  // Walk everywhere in small steps, independent of the editor's own search.
  const step=.055,body=.229;
  function walk(room,solid,from){
    const n=2*Math.ceil(room.w/step)+2,at=i=>(i-n/2)*step;
    room.floor??=Uint8Array.from({length:n*n},(_,i)=>Number(c.hmInside(room,at(i%n),at(Math.floor(i/n)))));
    const open=room.floor.slice();
    for(const o of solid){
      const r0=Math.max(0,Math.ceil((o.z-o.b-body)/step+n/2)),r1=Math.min(n-1,Math.floor((o.z+o.b+body)/step+n/2));
      const q0=Math.max(0,Math.ceil((o.x-o.a-body)/step+n/2)),q1=Math.min(n-1,Math.floor((o.x+o.a+body)/step+n/2));
      for(let r=r0;r<=r1;r++)open.fill(0,r*n+q0,r*n+q1+1);
    }
    const queue=[];
    const visit=i=>{if(open[i]===1){open[i]=2;queue.push(i);}};
    visit(Math.round(from.z/step+n/2)*n+Math.round(from.x/step+n/2));
    while(queue.length){const i=queue.pop();visit(i-1);visit(i+1);visit(i-n);visit(i+n);}
    return (x,z,near)=>{
      for(let r=Math.max(0,Math.floor((z-near)/step+n/2));r<=(z+near)/step+n/2&&r<n;r++)
        for(let q=Math.max(0,Math.floor((x-near)/step+n/2));q<=(x+near)/step+n/2&&q<n;q++)
          if(open[r*n+q]===2&&Math.abs(at(q)-x)<=near&&Math.abs(at(r)-z)<=near)return true;
      return false;
    };
  }
  const blocks=room=>room.obstacles.concat(room.doors.flatMap(d=>d.block||[]));
  const beside=(got,o)=>got(o.x-o.a-.29,o.z,.1)||got(o.x+o.a+.29,o.z,.1)||got(o.x,o.z-o.b-.29,.1)||got(o.x,o.z+o.b+.29,.1);
  // One broken piece never hides the others.
  for(const kind of kinds)try{
    const k=g.kinds[kind],sold=g.catalog[kind],first=g.first[kind],entry=sold||first,key=keyOf(g,kind);
    if(!k){fail(kind,'entry','is sold but missing from hmKinds');continue;}
    if(!entry){fail(kind,'entry','has no name or price in hmCatalog');continue;}
    for(const v of [sold,first].filter(Boolean))if(!v.name||!v.object)fail(kind,'entry','needs a name and the object form');
    const cost=Object.entries(entry.cost||{});
    if(!entry.price===!cost.length)fail(kind,'price','needs a price or a recipe, and only one of them');
    if(entry.price!==undefined&&!(Number.isInteger(entry.price)&&entry.price>0))fail(kind,'price','is '+entry.price);
    if(cost.some(([id,n])=>!['wood','stone'].includes(id)||!Number.isInteger(n)||n<1))fail(kind,'price','recipe '+JSON.stringify(entry.cost));
    if(entry.min!==undefined&&!(Number.isInteger(entry.min)&&entry.min>0&&entry.min<g.stages.length))fail(kind,'gate','opens at level '+entry.min);
    if([k.rug,k.wall,k.ceiling,k.small].filter(Boolean).length>1)fail(kind,'layer','can only have one of rug, wall, ceiling and small');
    if(sold){
      // Exactly enough buys one. One less, or a house that is too small, does not.
      const level=entry.min||1,wallet={coins:entry.price||0},bag={wood:0,stone:0,...entry.cost},house={level};
      const buy=(h,w,b,go)=>c.hmAcquire(h,['bed'],{size:9},w,b,()=>0,kind,go);
      if(level>1&&buy({level:level-1},wallet,bag)!=='locked')fail(kind,'gate','can be bought before level '+level);
      if(entry.price?buy(house,{coins:entry.price-1},bag)!=='coins':buy(house,wallet,{...bag,[cost[0]?.[0]]:cost[0]?.[1]-1})!=='short')fail(kind,'price','can be had for less');
      const why=buy(house,wallet,bag,true);
      if(why||!same(house.decor,[key])||wallet.coins||bag.wood||bag.stone||!c.hmDecorValid(house))fail(kind,'price','the right amount does not buy it: '+(why||JSON.stringify([house.decor,wallet,bag])));
    }
    const save=(level,furniture,packed=[])=>{
      const s=base();delete s.story.pin;s.story.offers=[];s.market.goods=['bed','plant','stool','light'];
      s.market.house={level,balance:0,wall:0,floor:0,decor:sold?[key,'table#2']:[]};
      s.market.furniture=furniture;s.market.packed=packed;return JSON.parse(JSON.stringify(s));
    };
    // Saved, checked, loaded and saved again without a hair of difference.
    const keeps=(level,{e,items},label)=>{
      const here=JSON.parse(JSON.stringify(e.snapshot())),s=save(level,here,e.packed),room=makeRoom(level);
      if(!c.morningValidSave(s))return fail(kind,'save','the save check refuses it '+label+' '+JSON.stringify(here.find(o=>o.key===key)));
      const loaded=new Map(),again=c.hmEditor(null,loaded,{x:0,z:0});again.restore(s.market.furniture,room.tiles,s.market.packed,room.depthTiles);
      // Compare what stands in the room too, not only what was written down.
      const stands=list=>[...list.values()].map(o=>[o.key,o.x,o.z,o.turn,o.on,o.slot||0,!!o.off]);
      if(!same(again.snapshot(),here)||!same(stands(loaded),stands(items)))fail(kind,'save','moves when loaded '+label);
    };
    const turns=k.wall?[0,1,3]:[0,1,2,3];
    // The full house has every door and both stairs. Every place the editor
    // allows must leave a way to each of them and to the only bed.
    const top=g.stages.length-1,home=setup(top,[bed]),{room,items,pip,e}=home;
    const o=e.begin(key,room);
    for(const turn of turns){
      while(o.turn!==turn)e.adjust(o,room,o.x,o.z,1);
      let good=0,last=null;
      for(let x=.275-room.w;x<room.w;x+=.55)for(let z=k.wall?-1.1:.275-room.d;z<(k.wall?1.2:room.d);z+=.55){
        if(!e.adjust(o,room,x,z))continue;
        good++;last=[o.x,o.z];
        if(k.rug||k.wall||k.ceiling||o.on)continue;
        if(!c.hmSolid(o)){fail(kind,'layer','stands on the floor but nothing bumps into it');continue;}
        const got=walk(room,blocks(room).filter(v=>v.key!==key).concat(o),pip),where=' at '+[o.x.toFixed(2),o.z.toFixed(2),'turn '+turn];
        for(const d of room.doors)if(!got(d.landing?.x??d.x,d.landing?.z??d.z,.3))fail(kind,d.stairs?'blocked stairs':'blocked door',d.name+' cannot be reached with it'+where);
        for(const v of items.values())if(g.isBed(v)&&v.key!==key&&!beside(got,v))fail(kind,'blocked bed','the last bed cannot be reached with it'+where);
      }
      if(!good){
        // Doors and windows can fill a wall of the full house. Then a smaller
        // house has room for it there.
        const s=setup(2,[bed]),v=s.e.begin(key,s.room);
        while(v.turn!==turn)s.e.adjust(v,s.room,v.x,v.z,1);
        if(!k.wall||![0,.55,1.1].some(x=>s.e.adjust(v,s.room,x,-.275)))fail(kind,'placement','fits nowhere with turn '+turn);
        continue;
      }
      e.adjust(o,room,...last);
      e.finish(o,room,false);keeps(top,home,'at turn '+turn);
      e.undo(room);if(items.has(key))fail(kind,'storage','undo does not take it back');
      Object.assign(o,{x:last[0],z:last[1]});
      room.scene.add(o.mesh);
    }
    // Alone in the middle of the smallest house that sells it. Pip walks all the way round a
    // piece on the floor, and over or under any other.
    // A house of six by six is tried as well as one of eight by eight.
    const level=entry.min||1;let small;
    for(const at of new Set([level,Math.max(2,level)])){
    const corner=g.stages[at].size*.55-1.1;
    small=setup(at,[{...bed,x:corner,z:-corner}]);
    for(const turn of turns){
      const v=small.e.begin(key,small.room);
      while(v.turn!==turn)small.e.adjust(v,small.room,v.x,v.z,1);
      if(!small.e.adjust(v,small.room,0,k.wall?-.275:0)){
        fail(kind,'placement','does not fit in the middle of the room with turn '+turn+' at level '+at);
        small.e.finish(v,small.room,true);continue;
      }
      small.e.finish(v,small.room,false);
      const got=walk(small.room,blocks(small.room),small.pip);
      if(!k.wall)for(const [x,z] of [[v.x-v.a-.29,v.z],[v.x+v.a+.29,v.z],[v.x,v.z-v.b-.29],[v.x,v.z+v.b+.29]])if(!got(x,z,.1))fail(kind,'walk','Pip cannot get round it with turn '+turn);
      if(!k.wall&&c.hmSolid(v)===got(v.x,v.z,.05))fail(kind,'walk',c.hmSolid(v)?'Pip walks through it':'it stops Pip');
      if(k.seats||k.bed)for(let i=0;i<(k.seats?.length||1);i++){
        if(!c.hmPath(small.room.obstacles.concat(c.hmThresholds(small.room)),small.room,small.pip,v,i))fail(kind,'use','no way to place '+(i+1)+' with turn '+turn);
        if(k.seats){const s=c.hmTurned(v,...k.seats[i]);if(Math.abs(s.x-v.x)>v.a||Math.abs(s.z-v.z)>v.b)fail(kind,'use','place '+(i+1)+' is beside it');}
      }
      // Bigger houses keep it, or put it in storage. The save stays good.
      for(let next=at+1;next<g.stages.length;next++){
        const plan=c.hmReflow(small.e.snapshot(),next);
        if(!plan){fail(kind,'growing','no place for the bed at level '+next);continue;}
        const bigger=setup(next,plan.pieces);keeps(next,bigger,'after building to level '+next);
      }
    }
    }
    // Into storage and out again. The last bed can never go there.
    if(small.items.has(key)){
      if(!small.e.stow(small.room,key,99)||small.items.has(key))fail(kind,'storage','cannot be put away');
      const v=small.e.begin(key,small.room),fits=small.e.valid(v);
      if(!fits)fail(kind,'storage','cannot be placed again');
      small.e.finish(v,small.room,!fits);keeps(Math.max(2,level),small,'placed again');
      if(g.isBed(v)&&(!small.e.stow(small.room,'bed',99)||small.e.stow(small.room,key,99)))fail(kind,'storage','as the last bed it can be put away');
    }
    // A build moves pieces about. None may end up inside another.
    if(k.wall||k.ceiling||k.high)for(const other of kinds){
      const v=g.kinds[other];
      if(!v||!(v.wall||v.ceiling||v.high)||!(k.swing||v.swing))continue;
      for(let at=Math.max(2,level,g.catalog[other]?.min||1);at<g.stages.length-1;at++)for(const turn of k.wall?[0,1,3]:[0]){
        const s=setup(at,[{...bed,x:3.3,z:3.3}]),mate=keyOf(g,other,2);
        const u=s.e.begin(key,s.room);while(u.turn!==turn)s.e.adjust(u,s.room,u.x,u.z,1);
        if(!s.e.adjust(u,s.room,0,k.wall?-.825:0))s.e.adjust(u,s.room,1.1,k.wall?-.825:0);
        if(!s.e.valid(u))continue;s.e.finish(u,s.room,false);
        // Beside every wall in turn, just where a new door or wall meets it.
        for(const [x,z] of [[-3.85,0],[3.85,0],[0,-3.85],[-3.85,-3.85],[3.85,-3.85]]){
          const w=s.e.begin(mate,s.room);
          if(!s.e.adjust(w,s.room,x,v.wall?-.825:z)){s.e.finish(w,s.room,true);continue;}
          s.e.finish(w,s.room,false);
          const plan=c.hmReflow(s.e.snapshot(),at+1);s.e.undo(s.room);
          if(!plan)continue;
          const next=makeRoom(at+1),got=plan.pieces.map(o=>c.hmSnap({...o},o.x,o.z,next.tiles,next.tiles)),a=got.find(o=>o.key===key),b=got.find(o=>o.key===mate);
          if(a&&b&&c.hmClash(a,b,next))fail(kind,'growing','ends up inside '+mate+' at level '+(at+1));
        }
      }
    }
    // A small piece rests on a table, and is packed away with it.
    if(k.small){
      const t=setup(2,[bed,{key:'table#2',x:1.1,z:1.1,turn:0}]),v=t.e.begin(key,t.room);
      if(!t.e.adjust(v,t.room,1.1,1.1)||v.on!=='table#2')fail(kind,'placement','does not rest on a table');
      else{t.e.finish(v,t.room,false);keeps(2,t,'on a table');t.e.stow(t.room,'table#2',99);keeps(2,t,'packed with its table');}
    }
  }catch(e){fail(kind,'error',e.stack.split('\n').slice(0,2).join(' '));}
  return kinds.length;
}

// The model, its finish, the pictures, buying and using, in the real game.
async function play(b,quality){
  const p=await b.newPage({viewport:{width:1024,height:768}});p.setDefaultTimeout(20000);
  p.on('pageerror',e=>fail('page',quality,e.message));p.on('console',m=>{if(m.type()==='error')fail('page',quality,m.text().slice(0,200));});
  await p.route('**/*',r=>{const u=new URL(r.request().url()),file=u.pathname.slice(1);return u.origin==='http://localhost'&&!file.includes('..')?r.fulfill({path:file==='test-isle.html'?'build/test-isle.html':file}):r.abort();});
  const seed=base();seed.position=[4.25,18.55];seed.active=null;seed.market.goods=['bed','plant','stool','light'];
  seed.market.house={level:7,storage:1,balance:0,wall:0,floor:0};seed.market.furniture=[{key:'bed',x:3.3,z:-3.3,turn:0}];delete seed.market.packed;seed.wallet.coins=5000;seed.bag.wood=seed.bag.stone=500;
  await p.addInitScript(s=>{
    window.__farmTest=1;localStorage.setItem('morning-look-v2-1','{"name":"Sol"}');localStorage.setItem('pips-morning-settings','{"sound":false}');
    if(!localStorage.getItem('pips-first-morning-v2'))localStorage.setItem('pips-first-morning-v2',JSON.stringify(s));
  },seed);
  const boot=async()=>{
    await p.goto('http://localhost/test-isle.html?terrain=northwest&brook=1&mill=1&quality='+quality+'&nolog=1&start=home&projection=stable&opening=landing&season=summer&days=1',{timeout:60000});
    await p.locator('#boot').waitFor({state:'hidden',timeout:90000});
    await p.evaluate(()=>{
      window.game=s=>__farmTest.isle().run(s);window.market=__farmTest.terrain.yard.morning.market;
      window.frames=(n=2)=>new Promise(r=>{const f=()=>n--?requestAnimationFrame(f):r();f();});
      window.until=async(test,ms=6000)=>{for(const end=performance.now()+ms;performance.now()<end;await frames())if(test())return true;return false;};
      window.kinds=[...new Set([...game('Object.keys(hmKinds)'),...game('Object.keys(hmCatalog)')])];window.catalog=game('hmCatalog');
      // The picture comes first on a card. The rest can be coins, wood and stone.
      window.drawn=e=>{
        const pic=e.firstElementChild;if(pic?.tagName!=='svg')return false;
        const b=pic.getBoundingClientRect(),ink=pic.getBBox();return b.width>=20&&b.height>=20&&ink.width>=20&&ink.height>=12;
      };
      window.broke=[];addEventListener('error',e=>broke.push(e.message));
      // The game keeps running with the piece in the room. Its own error is its own fault.
      window.steady=async(n=3)=>{broke.length=0;await frames(n);return broke[0];};
      window.standing=()=>[...market.furniture.values()].map(o=>[o.key,o.x,o.z,o.turn,o.on,o.slot||0,!!o.off]);
      window.goHome=async()=>{market.enter(__farmTest.terrain.yard.morning.plan.homes.find(h=>h.owner==='pip'));await until(()=>!market.visit.entry);};
    });
  };
  await boot();
  const report=list=>{for(const [kind,rule,text] of list)fail(kind,rule,text+(rule==='page'?'':' ('+quality+')'));};
  if(quality==='ultra')report(await p.evaluate(async()=>{
    // Buy one of each at the counter and the bench, by the buttons.
    const bad=[],press=async l=>{const e=[...document.querySelectorAll('.tentRoom button')].find(b=>b.getAttribute('aria-label')===l);if(!e||e.disabled)return false;e.click();await frames();return true;};
    market.enter({owner:'host',pos:[4,18]});await until(()=>!market.visit.entry);
    for(const kind of kinds){
      const item=catalog[kind];if(!item)continue;
      const build=!!item.cost,before=market.exportState().house.decor?.length||0;
      await press(build?'Tillverka verktyg':'Öboden');await press(build?'Bygg möbler':'Köp möbler');
      const tile=[...document.querySelectorAll('.tentRoom section button')].find(b=>b.getAttribute('aria-label')===item.name);
      if(tile&&!drawn(tile))bad.push([kind,'icon','has no picture in the shop']);
      if(!tile)bad.push([kind,'entry','is not for sale']);
      else if(!await press(item.name)||!await press((build?'Bygg ':'Köp ')+item.name))bad.push([kind,'price','cannot be bought: '+tile.textContent]);
      await press('Okej');for(let i=0;i<3&&market.dialog;i++)market.dialog.back?market.dialog.back():await press('Stäng');
      const decor=market.exportState().house.decor||[];
      if(decor.length!==before+1||decor.at(-1)!==kind+'#'+decor.length)bad.push([kind,'price','buying gave '+decor.slice(before)]);
    }
    market.leave();await until(()=>!market.visit);
    return bad;
  }));
  const own=()=>p.evaluate(()=>{const s=market.exportState();s.house.decor=Object.keys(catalog).map((k,i)=>k+'#'+(i+1));market.restoreState(s);});
  if(quality!=='ultra')await own();
  await p.evaluate(()=>goHome());
  // A piece can stop the whole game. Then name it, start again and go on.
  const sick=[];
  for(let todo=await p.evaluate(()=>kinds);todo;){
    const {bad,broken}=await p.evaluate(inspect,todo);
    report(bad);if(!broken)break;
    sick.push(broken);todo=todo.slice(todo.indexOf(broken)+1);
    await boot();await own();await p.evaluate(()=>goHome());
  }
  if(quality==='full')report(await p.evaluate(useAll,sick));
  if(quality!=='ultra')return;
  // Every piece out in the room and a real reload. What does not fit beside
  // the others comes in the next round, until each has been there once.
  const left=await p.evaluate(()=>{return ['plant','stool','light',...market.exportState().house.decor];}).then(l=>l.filter(k=>!sick.includes(k.split('#')[0])));
  for(let round=0;left.length;round++){
    const put=await p.evaluate(async([left,bed])=>{
      const s0=market.exportState();market.restoreState({...s0,furniture:[bed],packed:[]});await goHome();
      const out=[];
      for(const key of left){market.decorate(key);market.confirm();if(market.editing)market.confirm(true);if(market.furniture.has(key))out.push(key);}
      const s=market.exportState(),stood=standing();market.leave();await until(()=>!market.visit);
      const all=JSON.parse(localStorage.getItem('pips-first-morning-v2'));all.market=s;
      if(!game('morningValidSave')(all))return null;
      Storage.prototype.setItem.call(localStorage,'pips-first-morning-v2',JSON.stringify(all));Storage.prototype.setItem=()=>{};
      return {s,stood,out};
    },[left,seed.market.furniture[0]]);
    if(!put)return fail('all','save','a house with every piece is refused');
    if(!put.out.length||round>4){for(const key of left)fail(key.split('#')[0],'placement','finds no place in an empty room');return;}
    await boot();
    const got=await p.evaluate(async()=>{const r={s:market.exportState(),stood:standing()};await goHome();r.sick=await steady(5);r.home=standing();return r;});
    if(got.sick)fail(left.length===1?left[0].split('#')[0]:'all','running','the room breaks after a reload: '+got.sick);
    const lost=put.stood.find((o,i)=>!same(o,got.stood[i])||!same(o,got.home[i])||!same(put.s.furniture[i],got.s.furniture[i]));
    if(lost||put.stood.length!==got.stood.length||put.stood.length!==got.home.length||!same(put.s.house,got.s.house))fail((lost?.[0]||'all').split('#')[0],'save','is different after a reload');
    for(const key of put.out)left.splice(left.indexOf(key),1);
  }
}
// Runs in the page: pick up each piece, look at it, and let it stand in the room.
async function inspect(todo){
    const bad=[],decor=market.exportState().house.decor||[],{Box3,Vector3,Raycaster}=game('T'),say=n=>n.toFixed(2);
    document.querySelector('.tentRoom button[aria-label="Möblera"]').click();await frames();
    const cards=[...document.querySelectorAll('.tentRoom section button')];
    for(const kind of kinds){
      const k=game('hmKinds')[kind],key=decor.find(id=>id.split('#')[0]===kind)||kind,name=(catalog[kind]||game('hmFirst')[kind])?.name;
      const card=cards.find(b=>b.getAttribute('aria-label').replace(/( \d+)?, (placera|flytta)$/,'')===name);
      if(card&&!drawn(card))bad.push([kind,'icon','has no picture under Möblera']);
      if(!card)bad.push([kind,'entry','is not under Möblera']);
    }
    market.dialog?.back?.();document.querySelector('.tentRoom button[aria-label="Stäng"]')?.click();await frames();
    for(const kind of todo){
      const k=game('hmKinds')[kind],key=decor.find(id=>id.split('#')[0]===kind)||kind;
      if(!k)continue;
      try{market.decorate(key);}catch(e){bad.push([kind,'model','cannot be built: '+e.message]);continue;}
      const o=market.editing;
      if(!o){bad.push([kind,'placement','cannot be picked up']);continue;}
      for(let i=0;i<4&&o.turn;i++)market.adjust(0,0,1);
      o.mesh.updateMatrixWorld(true);
      const box=new Box3(),v=new Vector3();let draws=0,triangles=0;
      o.mesh.traverse(m=>{
        if(!m.isMesh&&!m.isSprite)return;
        draws++;if(m.isSprite)return;
        const at=m.geometry.attributes.position;triangles+=(m.geometry.index?.count||at.count)/3;
        for(let i=0;i<at.count;i++)box.expandByPoint(v.fromBufferAttribute(at,i).applyMatrix4(m.matrixWorld).sub(o.mesh.position));
      });
      const {min,max}=box,wide=Math.max(-min.x,max.x),deep=Math.max(-min.z,max.z);
      if(!triangles){bad.push([kind,'model','is empty']);market.confirm(true);continue;}
      // The model stays on its footprint, and the footprint is no larger than needed.
      const spill=(size,half,axis)=>{if(size>half+.02)bad.push([kind,'footprint','the model reaches '+say(size)+' '+axis+' from the middle, the footprint '+say(half)]);};
      spill(wide,k.small?.45:o.a,'sideways');
      if(k.wall){
        if(Math.max(-min.y,max.y)>o.b+.17)bad.push([kind,'footprint','the model is higher than its place on the wall']);
        if(min.z<-.18||max.z>.35)bad.push([kind,'footprint','the model sticks through or far out from the wall']);
      }else spill(deep,k.small?.45:o.b,'deep');
      if(k.w>2||k.d>2){
        const fill=[(max.x-min.x)/o.a/2,k.wall?1:(max.z-min.z)/o.b/2];
        if(Math.max(...fill)<.8||Math.min(...fill)<.5)bad.push([kind,'footprint','the model fills only '+fill.map(n=>Math.round(n*100)+'%').join(' by ')+' of it']);
      }
      if(k.rug&&max.y>.05)bad.push([kind,'layer','is '+say(max.y)+' high, too much for a rug to walk on']);
      if(!k.wall&&!k.ceiling&&(min.y<-.03||min.y>.03))bad.push([kind,'model','stands '+say(min.y)+' above the floor']);
      if(!k.wall&&!k.ceiling&&max.y>1.6&&!(k.high>=max.y-.01))bad.push([kind,'height','is '+say(max.y)+' high and needs high, so nothing hangs in it']);
      if(k.top)for(const [x,z] of game('hmSlots')(key)){
        const down=new Raycaster(o.mesh.position.clone().add(new Vector3(x,3,z)),new Vector3(0,-1,0));down.camera=market.homeCamera;
        const hit=down.intersectObject(o.mesh,true).find(h=>h.object.isMesh);
        if(!hit||Math.abs(hit.point.y-o.mesh.position.y-k.top)>.03)bad.push([kind,'height','the top is at '+say(hit?hit.point.y-o.mesh.position.y:0)+', not '+k.top]);
      }
      if(draws>8||triangles>12000)bad.push([kind,'budget',draws+' draws and '+Math.round(triangles)+' triangles, the most is 8 and 12000']);
      const audit=game('islandFinishAudit')(o.mesh);
      if(audit.gaps.length||!Object.keys(audit.counts).length)bad.push([kind,'finish',audit.gaps.map(g=>g.reason).join(', ')||'has no lit surface']);
      let sick=await steady();if(sick){bad.push([kind,'running','breaks the game while it is moved: '+sick]);return {bad,broken:kind};}
      // Really in the room, with everything its data promises.
      const old=market.exportState(),count=()=>{const {geometries,textures}=game('renderer').info.memory;return [geometries,textures];};
      market.confirm(true);market.decorate(key);
      market.confirm();if(market.editing){market.confirm(true);bad.push([kind,'placement','has no place in an empty room']);continue;}
      const set=market.furniture.get(key),part=n=>set.mesh.getObjectByName(n),solid=n=>{let t=0;part(n)?.traverse(m=>{if(m.isMesh)t+=m.geometry.attributes.position?.count||0;});return t;};
      sick=await steady();if(sick){bad.push([kind,'running','breaks the game when it stands in the room: '+sick]);return {bad,broken:kind};}
      if(k.lamp){
        if(!solid('lit')||!solid('unlit')||!part('halo'))bad.push([kind,'lamp','no part of the model is made of '+k.lamp.part+', so nothing glows']);
        else{
          const shows=()=>['lit','halo','unlit'].map(n=>part(n).visible).join();
          const on=shows();market.use(set);await frames(3);const off=shows();market.use(set);await frames(3);
          if(on!=='true,true,false'||off!=='false,false,true'||shows()!==on)bad.push([kind,'lamp','does not go on and off: '+on+' / '+off]);
        }
      }
      if(k.hands)for(const [name] of k.hands)if(!part(name)||!part(name).rotation.z)bad.push([kind,'hands','the '+name+' hand does not show the time']);
      if(k.swing&&!part('swing'))bad.push([kind,'use','swings out from the wall but has no swing part, see hmActs']);
      if(k.use==='tv'&&!part('picture'))bad.push([kind,'use','has no picture to show, see hmActs']);
      // Moving it again and again costs nothing that is left behind.
      const again=async()=>{for(let i=0;i<3;i++){market.decorate(key);market.confirm();await frames(1);}};
      await again();const before=count();await again();const after=count();
      if(after[0]>before[0]||after[1]>before[1])bad.push([kind,'leak','three moves leave '+(after[0]-before[0])+' geometries and '+(after[1]-before[1])+' textures behind']);
      // Out of the way of the next piece.
      market.restoreState(old);await goHome();
    }
    return {bad};
}
// Runs in the page: Pip uses every piece that can be used, by the button beside it.
async function useAll(sick){
    const bad=[],decor=market.exportState().house.decor,pip=game('pip'),start=market.exportState();
    for(const kind of kinds){
      const k=game('hmKinds')[kind],key=decor.find(id=>id.split('#')[0]===kind)||kind;
      if(!k?.use||sick.includes(kind))continue;
      market.leave();await until(()=>!market.visit);market.restoreState({...start,furniture:start.furniture});await goHome();
      market.decorate(key);
      const e=market.editing;if(!k.wall)market.adjust(-e.x,-e.z);market.confirm();
      const o=market.furniture.get(key);
      if(!o){market.confirm(true);bad.push([kind,'placement','cannot be placed in the room']);continue;}
      const state=()=>JSON.stringify([market.visit.seat?.key,!!o.off,market.player.now?.key]),was=state();
      if(k.use==='rest')market.use(o);else{
        const at=o.mesh.position,a=o.turn*Math.PI/2;
        if(k.wall)pip.position.set(at.x+.8*Math.sin(a),.04,at.z+.8*Math.cos(a));
        else pip.position.set(o.x+(k.seats?k.seats[0][0]:0),.04,k.ceiling?o.z:o.z+o.b+.3);await frames(4);
        const button=document.querySelector('.hmUse');
        if(button.hidden||!button.getAttribute('aria-label').trim()||/undefined/.test(button.innerHTML)){bad.push([kind,'use','offers no button beside it']);continue;}
        button.click();
      }
      if(!await until(()=>state()!==was))bad.push([kind,'use','nothing happens']);
      // Its own tunes, or those of its use. Never those of another piece.
      const how=n=>game('hmActs')[kind]?.[n]??game('hmUses')[k.use]?.[n],plays=market.player;
      if(how('tunes')&&plays.now?.score!==how('tunes')[0])bad.push([kind,'use','plays the wrong tune: '+plays.now?.score?.name]);
      if(how('song')){
        // A shower starts by itself. On anything else Pip is asked to play.
        if(k.use!=='wash')plays.song(o);await until(()=>plays.now?.clock>.6,4000);
        if(plays.now?.score!==how('song')||how('hands')&&!plays.now.hits.length)bad.push([kind,'use','Pip does not play the song on it']);
        if(k.use!=='wash')plays.stop();
      }
      if(market.visit.seat){
        await until(()=>market.visit.seat.time>.7);
        const seat=market.visit.seat,up=document.querySelector('.tentRoom button[aria-label="'+(k.use==='wash'?'Kliv ut':'Res dig')+'"]');
        if(!up){bad.push([kind,'use','has no button to get up']);continue;}
        up.click();if(!seat.up)bad.push([kind,'use','the button does not get Pip up']);
        if(!await until(()=>!market.visit.seat,8000))bad.push([kind,'use','Pip cannot get up']);
      }
      market.player.stop();
    }
    return bad;
}
(async()=>{
  const began=Date.now(),run=parts.length?parts:all;
  const count=run.includes('rules')?rules():0,views=run.filter(v=>v!=='rules');
  if(views.length){
    const {chromium}=require('playwright');
    const b=await chromium.launch({channel:process.env.PIPS_BROWSER,args:['--enable-unsafe-swiftshader']});
    await Promise.all(views.map(v=>play(b,v).catch(e=>fail('page',v,e.message.slice(0,400)))));
  }
  for(const line of problems)console.log(line);
  console.log(problems.length?problems.length+' furniture rules broken':'Every piece keeps the furniture contract',(count?count+' pieces, ':'')+run.join(' ')+', '+Math.round((Date.now()-began)/1000)+' s');
  process.exit(problems.length?1:0);
})();
