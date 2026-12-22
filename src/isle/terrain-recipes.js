// First Morning recipe collection. Authored IDs survive page reordering.
// Knowledge, inventory and the right to use a particular bench are independent.
function islandRecipeCollection(entries,bag,owns){
  const cards=new Map(),known=new Set(),fresh=new Set();
  for(const entry of entries){
    const {id,output,cost,requires}=entry;
    if(!id||typeof id!=='string'||cards.has(id)||!output||typeof output!=='string'||
      !cost||Array.isArray(cost)||typeof cost!=='object'||!Object.keys(cost).length||
      Object.entries(cost).some(([k,n])=>!k||!Number.isSafeInteger(n)||n<1)||
      requires!==undefined&&(!requires||typeof requires!=='string'))throw Error('Invalid recipe '+id);
    cards.set(id,{...entry,cost:{...cost}});
  }
  function learn(id,notify=true){
    if(!cards.has(id)||known.has(id))return false;
    known.add(id);if(notify)fresh.add(id);
    return true;
  }
  function inspect(id){
    const card=cards.get(id);
    if(!card||!known.has(id))return null;
    const items=Object.entries(card.cost).map(([key,need])=>({key,need,have:bag[key]||0}));
    if(card.requires)items.unshift({key:card.requires,need:1,have:Number(owns(card.requires)),tool:true});
    const made=!card.repeatable&&owns(card.output);
    return {card,items,made,ready:!made&&items.every(i=>i.have>=i.need)};
  }
  return {learn,inspect,has:id=>known.has(id),unread:id=>fresh.has(id),read:id=>fresh.delete(id),
    get count(){return known.size;},get pending(){return fresh.size;},
    save:()=>({known:[...known],fresh:[...fresh]}),
    load(data){
      known.clear();fresh.clear();
      if(Array.isArray(data?.known))for(const id of data.known)learn(id,false);
      if(Array.isArray(data?.fresh))for(const id of data.fresh)if(known.has(id))fresh.add(id);
    }};
}

// Only authored recipes appear. Prototypes exercise upgrades and repeatable
// decorations without committing new prices, reward order or shop stock.
function morningRecipes({wallet,bag,owned,plan,trial,pack,hud,backpack,reduced}){
  const costs=plan.workshop?travelRecipes:islandRecipes;
  const entries=Object.entries(costs).map(([id,cost])=>({id,output:id,cost,section:'tools'}));
  const names={...pack.names},art={...pack.icons};
  if(trial){
    Object.assign(art,{'rod.reel':art.rod.replace('#ae6436','#147783').replace('</svg>','<circle cx="19" cy="38" r="7" fill="#ffd675"/></svg>'),'axe.twig':art.axe});
    Object.assign(names,{'rod.reel':'Fiskespö med rulle','axe.twig':'Kvistyxa'});
    for(const [id,cost,requires] of [['axe.twig',{wood:3,stone:1}],['can',{wood:2}],['shovel',{wood:3}],['rod.reel',{stone:2},'rod']])
      entries.push({id,output:id,section:'tools',cost,requires});
    for(const [id,cost] of [['plant',{flower:2,stone:1}],['stool',{wood:3}],['light',{wood:2,stone:1}],['bed',{wood:4}]])
      entries.push({id,output:id,section:'home',repeatable:true,cost});
  }
  const owns=k=>owned.has(k)||k==='incline'&&plan.inclineBuilt;
  const collection=islandRecipeCollection(entries,bag,owns);
  // Only the original starter recipes are automatic. Future entries wait
  // for a grant, even when every ingredient is already in the backpack.
  const starters=plan.workshop?['pole','ladder','incline']:['net'];
  const started=()=>(wallet.lesson??(wallet.day>1?4:1))>=2;
  function sync(notify=true){
    for(const id of starters)collection.learn(id,false);
    if(started()||owns('rod'))collection.learn('rod',notify);
  }
  sync(false);
  if(trial)for(const id of ['rod','axe.twig','can','plant','stool'])collection.learn(id,false);
  const ui=morningRecipePages({entries,collection,art,names,pack,hud,backpack,reduced,
    gifts:trial?['rod.reel']:[],sections:{tools:art.bench,home:art.door}});
  return {costs,collection,...ui,
    available(id){sync();return collection.has(id)&&(id!=='rod'||started());},
    grant(id){
      if(!collection.learn(id))return false;
      ui.refresh();return true;
    },
    sync(){sync();ui.refresh();},
    save(){sync();return collection.save();},
    load(data){collection.load(data);sync(false);ui.refresh();}};
}

function morningRecipePages({entries,collection,art,names,pack,hud,backpack,reduced,gifts,sections}){
  // The workshop can add a new section without changing the controls.
  const pages=[];
  for(const section of new Set(entries.map(c=>c.section))){
    const list=entries.filter(c=>c.section===section);
    for(let i=0;i<list.length;i+=6)pages.push(list.slice(i,i+6));
  }
  const svg=body=>'<svg aria-hidden="true" viewBox="0 0 64 64" fill="none" stroke="#67452b" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">'+body+'</svg>';
  // A mesh bag reads more clearly at book scale than the tiny inventory glyph.
  art.net=svg('<path d="M8 56L30 26" stroke-width="8"/><path d="M8 56L30 26" stroke="#dc9850" stroke-width="4"/><path fill="#c6ece7" d="M21 19L57 19Q55 50 42 52Q28 52 21 19Z"/><path stroke="#488282" stroke-width="1.6" d="M24 28L47 49M33 25L53 40M44 24L55 33M56 27L35 48M46 26L30 41M37 24L26 33"/><ellipse cx="39" cy="18" rx="18" ry="10" fill="#739eac" stroke="#d95738" stroke-width="5"/>');
  const cover=svg('<rect x="9" y="6" width="46" height="54" rx="6" fill="#df9a43"/><rect x="10" y="5" width="45" height="49" rx="5" fill="#339b8a"/><path d="M18 7V53M26 56H51" stroke="#fff0b5"/><path fill="#ffce55" d="M34 14L38 23L48 25L40 32L42 42L33 37L24 42L26 32L19 25L30 23Z"/>');
  const lock=svg('<path d="M21 31V21A11 11 0 0 1 43 21V31" stroke-width="6"/><rect x="14" y="27" width="36" height="27" rx="6" fill="#dfa446"/><path d="M32 38V44" stroke-width="6"/>');
  const tick=svg('<circle cx="32" cy="32" r="28" fill="#17836f" stroke="#fff6d8"/><path stroke="white" stroke-width="7" d="M17 33L27 43L47 21"/>');
  function el(tag,cls,parent,html){
    const node=document.createElement(tag);node.className=cls;
    if(html)node.innerHTML=html;parent.appendChild(node);return node;
  }
  function button(cls,parent,html,label,fn){
    const b=el('button',cls,parent,html);b.setAttribute('aria-label',label);b.onclick=fn;return b;
  }
  const tab=button('recipeTab',pack.panel,cover,'Receptbok',open);
  const shade=el('div','recipeShade',hud);shade.hidden=true;
  const book=el('section','recipeBook',shade);
  book.setAttribute('role','dialog');book.setAttribute('aria-label','Receptbok');
  const left=el('div','recipeLeaf',book),right=el('div','recipeLeaf recipeDetail',book);
  const top=el('div','recipeTop',left),badge=el('div','recipeBadge',top),count=el('b','recipeCount',top);
  const cards=el('div','recipeCards',left),foot=el('div','recipeFoot',left);
  const prev=button('recipePrev',foot,'‹','Föregående sida',()=>turn(-1));
  const dots=el('div','recipeDots',foot);
  const next=button('recipeNext',foot,'›','Nästa sida',()=>turn(1));
  const exit=button('recipeExit',book,'✕','Till ryggsäcken',close);
  const veil=el('div','recipeVeil',shade);veil.hidden=true;
  const gift=el('div','recipeGift',veil);
  const picture=el('div','recipeIllustration',gift);
  el('div','recipeCrest',gift,svg('<path fill="#ffefaf" d="M7 25L32 5L57 25V55H7Z"/><rect x="14" y="12" width="36" height="32" rx="4" fill="#fffcdf"/><path fill="#ffb626" d="M32 6L37 19L51 20L40 29L44 43L32 35L20 43L24 29L13 20L27 19Z"/><path fill="#ffc149" d="M7 25L32 42L57 25V55H7Z"/><path fill="#ffe998" d="M7 55L32 36L57 55Z"/>'));
  const accept=button('recipeAccept',gift,cover,'Lägg i receptboken',finish);
  gift.onclick=e=>{if(!accept.contains(e.target))finish();};
  const tabs=el('nav','recipeTabs',book);
  const bookmarks=[];
  for(const section of new Set(entries.map(c=>c.section))){
    const first=pages.findIndex(p=>p[0].section===section);
    const b=button('recipeMark',tabs,sections[section]||cover,section==='tools'?'Verktyg':section==='home'?'Hem':section,()=>turn(first-page));
    bookmarks.push({section,b});
  }
  tabs.hidden=bookmarks.length<2;
  let page=0,selected,revealing,buttons=[];
  const visible=()=>!shade.hidden;
  function refresh(){
    const notify=collection.pending>0||gifts.some(id=>!collection.has(id));
    tab.classList.toggle('recipeNew',notify);backpack.classList.toggle('recipeNew',notify);
  }
  refresh();
  function open(){
    shade.hidden=false;pack.panel.inert=true;
    const unread=entries.find(c=>collection.unread(c.id));
    if(unread)page=pages.findIndex(p=>p.includes(unread));
    draw(unread||selected);brookSound('fabric');
    if(unread)reveal(unread);else exit.focus?.();
  }
  function close(){
    if(!visible())return;
    shade.hidden=veil.hidden=true;book.inert=false;pack.panel.inert=false;revealing=null;refresh();tab.focus?.();
  }
  shade.onclick=e=>{if(e.target===shade&&!revealing)close();};
  function turn(step){
    if(revealing||!pages[page+step])return;
    page+=step;draw();brookSound('fabric');
  }
  function reveal(card){
    revealing=card;book.inert=true;picture.innerHTML=art[card.output];veil.hidden=false;
    accept.focus?.();brookSound('morning');
  }
  function finish(){
    if(!revealing)return;
    const card=revealing;revealing=null;book.inert=false;veil.hidden=true;
    collection.read(card.id);draw(card);refresh();brookSound('chirp');
    buttons[pages[page].indexOf(card)].focus?.();
  }
  function pick(card){
    if(revealing)return;
    if(!collection.has(card.id)){
      if(!gifts.includes(card.id))return;
      collection.learn(card.id);refresh();
    }
    if(collection.unread(card.id))reveal(card);
    else{detail(card);brookSound('fabric');}
  }
  function detail(card){
    selected=card;right.innerHTML='';
    buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(pages[page][i]===card)));
    const info=card&&collection.inspect(card.id);
    if(!info){el('div','recipeIllustration mystery',right,lock);return;}
    const hero=el('div','recipeHero',right);
    if(card.requires){
      const base=el('div','recipeBase',hero,art[card.requires]);
      base.setAttribute('aria-label',names[card.requires]);
      if(!info.items[0].have)base.classList.add('absent');
      el('div','recipeArrow',hero,svg('<path d="M6 24H34V9L58 32L34 55V40H6Z" fill="#efa53b"/>'));
    }
    const main=el('div','recipeIllustration',hero,art[card.output]);
    main.setAttribute('aria-label',names[card.output]);
    if(info.made)el('span','recipeDone',main,tick);
    const parts=el('div','recipeParts',right);
    for(const {key,have,need,tool} of info.items){
      if(tool)continue;
      if(parts.children.length)el('span','recipePlus',parts,'+');
      const item=el('div','recipePart'+(have>=need?' met':''),parts);
      const row=el('div','recipeSamples',item);
      // Show each missing piece as an empty impression. Keep big costs compact.
      for(let j=0;j<(need>4?1:need);j++)el('span',j<have?'':'absent',row,art[key]);
      el('b','',item,Math.min(have,need)+'/'+need);
      item.setAttribute('aria-label',names[key]+', '+have+' av '+need);
    }
    if(!reduced)main.animate?.([{transform:'scale(.84) rotate(-6deg)'},{transform:'scale(1)'}],{duration:240});
  }
  function draw(preferred){
    const list=pages[page];buttons=[];cards.innerHTML='';
    badge.innerHTML=sections[list[0].section]||cover;
    for(const {section,b} of bookmarks)b.setAttribute('aria-pressed',String(section===list[0].section));
    cards.classList.toggle('shortList',list.length<=3);
    count.textContent=collection.count+' / '+entries.length;
    dots.innerHTML=pages.map((_,i)=>'<i'+(i===page?' class="current"':'')+'></i>').join('');
    prev.disabled=!page;next.disabled=page===pages.length-1;foot.hidden=pages.length===1;
    for(const c of list){
      const info=collection.inspect(c.id),mail=collection.unread(c.id)||(!info&&gifts.includes(c.id));
      const b=button('recipeTile',cards,mail?art.mail:info?art[c.output]:lock,
        mail?'Nytt recept':info?names[c.output]:'Okänt recept',()=>pick(c));
      b.dataset.recipe=c.id;b.disabled=!mail&&!info;
      if(mail)b.classList.add('recipeNew');
      else if(info?.made)el('span','recipeDone',b,tick);
      buttons.push(b);
    }
    const readable=list.filter(c=>collection.has(c.id)&&!collection.unread(c.id));
    detail(readable.includes(preferred)?preferred:readable.find(c=>!collection.inspect(c.id).made)||readable[0]);
  }
  function key(k){
    if(k==='escape'||k==='b'||k==='q'){if(revealing)finish();else close();return;}
    if(revealing){if(k==='enter'||k==='e')finish();return;}
    if(k==='arrowleft'||k==='arrowright'||k==='a'||k==='d')turn(k==='arrowleft'||k==='a'?-1:1);
    else if(k==='arrowup'||k==='arrowdown'||k==='w'||k==='s'){
      const step=k==='arrowup'||k==='w'?-1:1;
      let i=buttons.indexOf(document.activeElement);
      for(let j=0;j<buttons.length;j++){
        i=(i+step+buttons.length)%buttons.length;
        if(!buttons[i].disabled){buttons[i].focus?.();break;}
      }
    }else if(k==='enter'||k==='e'){if(book.contains(document.activeElement))document.activeElement.click();}
  }
  return {tab,open,close,visible,refresh,key};
}
