// First Morning lives outside the campaign. Checkpoint only settled actions,
// never a tent preview, half a purchase or an actor midway through a handoff.
function morningJournal(query,read,restore){
  if(query.has('practice')||query.has('lineup')||query.has('interior'))return;
  const slot=query.get('slot'),key='pips-first-morning-v1'+(/^[2-9]$/.test(slot)?'-'+slot:'');
  let previous='',elapsed=0;
  try{
    previous=localStorage.getItem(key)||'';
  }catch(e){return;}
  if(previous){
    let saved;
    try{saved=JSON.parse(previous);}catch(e){/* Ignore a truncated local save. */}
    if(saved&&morningValidSave(saved))restore(saved);
  }
  function flush(){
    const next=read();
    if(!next)return;
    const raw=JSON.stringify(next);
    if(raw===previous)return;
    try{localStorage.setItem(key,raw);previous=raw;}
    catch(e){/* A full or private store must not interrupt play. */}
  }
  window.addEventListener('pagehide',flush);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)flush();});
  return dt=>{
    elapsed+=dt;
    if(elapsed>=.75){elapsed=0;flush();}
  };
}

function morningValidSave(s){
  const count=n=>Number.isSafeInteger(n)&&n>=0;
  const point=p=>Array.isArray(p)&&p.length===2&&p.every(x=>Number.isFinite(x)&&Math.abs(x)<48);
  const items=o=>o&&typeof o==='object'&&Object.values(o).every(count);
  if(![1,2,3,4].includes(s.wallet?.lesson)||!point(s.position)||!Number.isFinite(s.clock)||
    !count(s.colour)||s.colour>5||!count(s.story?.step)||!items(s.story.hearth)||
    !Array.isArray(s.story.offers)||!s.story.offers.every(o=>o&&islandFavours[o.slot]?.some(f=>f.kind===o.kind)))return false;
  return count(s.wallet?.day)&&s.wallet.day>0&&count(s.wallet.coins)&&items(s.bag)&&
    count(s.index)&&Array.isArray(s.owned)&&s.owned.every(k=>typeof k==='string')&&
    Array.isArray(s.homes)&&s.homes.length<=3&&new Set(s.homes.map(h=>h?.owner)).size===s.homes.length&&
    s.homes.every(h=>h&&['pip','west','east'].includes(h.owner)&&point(h.pos)&&count(h.colour)&&h.colour<6)&&
    Array.isArray(s.drops)&&s.drops.every(d=>point(d?.pos))&&
    Array.isArray(s.cuts)&&s.cuts.every(point)&&s.market&&s.errands;
}

// Rebuild only committed structures. Restoring should never rerun dialogue,
// collect payment, announce a reward or launch the pitching animation.
function morningRebuild({plan,m,blocks,camps,people,craft,place,scene,intersects,homes,office}){
  for(const {pos,colour,owner} of homes){
    const [x,z]=pos;
    const contains=(u,v)=>Math.abs(u-x)<1.76&&Math.abs(v-z)<1.57;
    plan.clearSite(x,z,contains);m.clearTurf?.(contains);plan.clearPlants(contains);
    for(let i=m.trees.length-1;i>=0;i--){
      const t=m.trees[i];
      if(!t.g.userData.campTree||!intersects(x,z,1.71,1.5,...t.block))continue;
      scene.remove(t.g);m.trees.splice(i,1);
      const b=blocks.indexOf(t.block);
      if(b>=0)blocks.splice(b,1);
    }
    const model=place(camps[colour].clone(),pos);
    model.name='Pitched tent';model.visible=true;
    plan.homes.push({owner,pos,colour});
    place(campPost(craft),[x-1.19,z+1.57]);
    m.buildings.add(model);
    for(const dx of [-.89,0,.89])blocks.push([x+dx,z,1.23]);
    plan.mow(x,z,2.4);
  }
  if(office){
    scene.remove(plan.booth);
    const hall=place(campHall(craft),[0,4.15]);
    m.buildings.add(hall);people.host.visible=false;
    const i=blocks.findIndex(b=>b[0]===0&&b[1]===7);
    if(i>=0)blocks.splice(i,1);
    plan.office=true;plan.host=[0,6.21];place(campPost(craft),[-1.85,6.04]);
  }
}
