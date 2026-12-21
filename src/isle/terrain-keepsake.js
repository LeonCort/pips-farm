// First Morning lives outside the campaign. Checkpoint only settled actions,
// never a tent preview, half a purchase or an actor midway through a handoff.
function morningJournal(query,read,restore){
  if(query.has('practice')||query.has('lineup')||query.has('interior'))return;
  const slot=query.get('slot'),key='pips-first-morning-v2'+(/^[2-9]$/.test(slot)?'-'+slot:'');
  // The decorating release starts a new journal. A rejected record must never
  // be overwritten by the fresh landing, even when the page is hidden.
  let previous='',elapsed=0,warning;
  function warn(){
    if(!warning&&document.createElement){
      warning=document.createElement('div');
      warning.setAttribute('role','alert');
      warning.style.cssText='position:fixed;top:env(safe-area-inset-top,0px);left:50%;transform:translateX(-50%);z-index:99999;background:#713b28;color:white;padding:8px 14px;border-radius:12px;pointer-events:none';
      warning.textContent='⚠ Spelet sparas inte';
      document.body.appendChild(warning);
    }
  }
  try{
    previous=localStorage.getItem(key)||'';
  }catch(e){warn();return;}
  if(previous){
    let saved;
    try{saved=JSON.parse(previous);}catch(e){/* Ignore a truncated local save. */}
    if(!saved||!morningValidSave(saved)){
      // Preserve the damaged record before allowing a fresh landing to save.
      // Keep previous unchanged for the tab conflict check on the first write.
      try{
        const backup=key+'-recovery-'+Date.now();
        if(localStorage.getItem(backup)!=null)throw Error('Recovery already exists');
        localStorage.setItem(backup,previous);
        if(localStorage.getItem(backup)!==previous)throw Error('Recovery unavailable');
      }catch(e){warn();return;}
    }else if(restore(saved)===false){warn();return;}
  }
  function flush(){
    const next=read();
    if(!next)return;
    const raw=JSON.stringify(next);
    if(raw===previous)return;
    try{
      // Another tab may have continued the same home in the meantime.
      if((localStorage.getItem(key)||'')!==previous){warn();return;}
      localStorage.setItem(key,raw);previous=raw;
      warning?.remove();warning=null;
    }
    catch(e){warn();}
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
  const record=o=>!!o&&typeof o==='object'&&!Array.isArray(o);
  const items=o=>record(o)&&Object.values(o).every(count);
  const list=(a,test)=>a===undefined||(Array.isArray(a)&&a.every(test));
  const located=o=>point(o?.pos);
  // restoreState mutates the scene as it goes. Check every nested list it
  // walks before pitching tents, moving trees or assigning the wallet.
  const e=s?.errands,m=s?.market;
  if(!record(e)||!record(m)||(m.house!==undefined&&!hmHouseValid(m.house))||!record(s.wallet)||!record(s.story)||
    !list(s.wallet.fed,Number.isFinite)||!list(e.marked,point)||!list(e.planted,point)||
    !list(e.apples,o=>located(o)&&point(o.tree))||
    !list(e.scraps,o=>o===null||located(o))||
    !['pits','trees','fossils','rocks'].every(k=>list(e[k],located))||
    !['shells','bugs'].every(k=>list(e[k],v=>typeof v==='boolean'))||
    !list(m.goods,k=>typeof k==='string')||
    !list(m.furniture,o=>typeof o?.key==='string'&&Number.isFinite(o.x)&&Number.isFinite(o.z)&&count(o.turn)))return false;
  for(const k of ['seen','today','chats','used'])if(s.story[k]!==undefined&&!items(s.story[k]))return false;
  if(s.story.pin!=null&&(!count(s.story.pin)||!s.story.offers?.[s.story.pin]))return false;
  if(s.wallet.riverBook!==undefined&&!record(s.wallet.riverBook))return false;
  if(Array.isArray(m.furniture)){
    const ids=new Map(m.furniture.map(o=>[o.key,o]));
    if(ids.size!==m.furniture.length||m.furniture.some(o=>o.turn>3))return false;
    const occupied=new Set();
    // Every small piece has a place of its own on top of a larger one.
    const place=o=>o.on+':'+(o.slot||0);
    const rests=(o,parent)=>!!hmKinds[hmKind(o.key)]?.small&&(o.slot===undefined||count(o.slot))&&(o.slot||0)<hmSlots(parent).length;
    if(m.packed!==undefined){
      if(!m.house?.level||!Array.isArray(m.packed))return false;
      const owned=new Set(hmStock(m.house,m.goods||[])),seen=new Set();
      for(const o of m.packed){
        if(!owned.has(o?.key)||!owned.has(o.on)||!count(o.turn)||o.turn>3||
          !rests(o,o.on)||ids.has(o.key)||ids.has(o.on)||seen.has(o.key)||occupied.has(place(o)))return false;
        seen.add(o.key);occupied.add(place(o));
      }
    }
    for(const o of m.furniture){
      if(o.room!==undefined&&!Object.hasOwn(m.house?.rooms||{},o.room))return false;
      if(o.off!==undefined&&typeof o.off!=='boolean')return false;
      if(o.key.includes('#')&&!m.house?.decor?.includes(o.key))return false;
      if(m.house&&(!Object.hasOwn(hmKinds,hmKind(o.key))||hmKinds[hmKind(o.key)].wall&&o.turn===2))return false;
      if(o.on!==undefined){
        const parent=ids.get(o.on);
        if(!parent||parent.room!==o.room||!rests(o,parent.key)||occupied.has(place(o)))return false;
        const at=hmSlotPos(parent,o.slot);
        if(Math.abs(at.x-o.x)>.002||Math.abs(at.z-o.z)>.002)return false;
        occupied.add(place(o));
      }else if(o.slot!==undefined)return false;
    }
  }
  if(![1,2,3,4].includes(s.wallet?.lesson)||!point(s.position)||!Number.isFinite(s.clock)||
    !count(s.colour)||s.colour>5||!count(s.story?.step)||!items(s.story.hearth)||
    !Array.isArray(s.story.offers)||!s.story.offers.every(o=>o&&count(o.slot)&&islandFavours[o.slot]?.some(f=>f.kind===o.kind)))return false;
  return count(s.wallet?.day)&&s.wallet.day>0&&count(s.wallet.coins)&&items(s.bag)&&
    count(s.index)&&Array.isArray(s.owned)&&s.owned.every(k=>typeof k==='string')&&
    Array.isArray(s.homes)&&s.homes.length<=3&&new Set(s.homes.map(h=>h?.owner)).size===s.homes.length&&
    s.homes.every(h=>h&&['pip','west','east'].includes(h.owner)&&point(h.pos)&&count(h.colour)&&h.colour<6&&[undefined,-1,1].includes(h.mail))&&
    Array.isArray(s.drops)&&s.drops.every(d=>point(d?.pos))&&
    Array.isArray(s.cuts)&&s.cuts.every(point)&&list(s.moved,o=>point(o?.from)&&point(o.to))&&s.market&&s.errands;
}

// Rebuild only committed structures. Restoring should never rerun dialogue,
// collect payment, announce a reward or launch the pitching animation.
function morningRebuild({plan,m,blocks,camps,people,craft,place,scene,homes,office,moved=[],avoid=[],planted=[]}){
  // Trees that already made way for a home go straight back to their new spot.
  for(const {from,to} of moved){
    const t=m.trees.find(t=>Math.hypot(t.x-from[0],t.z-from[1])<.01);
    if(t)hmSetTree(m,t,to);
  }
  const grown=planted.map(pos=>hmTreeAt(plan,m,pos));
  for(const {pos,colour,owner,mail} of homes){
    // An older home keeps its place even where today's plot would not fit.
    const plot=hmPlot(owner,pos);
    plan.clearSite(...pos,plot.soil,plot.contains);m.clearTurf?.(plot.soil);plan.clearPlants(plot.contains);
    const model=place(camps[colour].clone(),pos);
    model.name='Pitched tent';model.visible=true;
    hmSettlePlot({plan,m,blocks,craft,place,scene},{owner,pos,colour,...mail&&{mail}},model,
      {homes,avoid,post:false,keep:t=>grown.includes(t)});
  }
  // Mailboxes last, once every wall and yard is known.
  if(plan.days)for(const home of plan.homes)hmPlacePost(plan,home,craft,place,m,blocks);
  if(office)morningOffice(plan,scene,m,blocks,people,place,craft);
}
