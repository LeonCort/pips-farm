// First Morning recipe collection. Authored IDs survive page reordering.
// Knowledge, inventory and the right to use a particular bench are independent.
function islandRecipeCollection(entries,bag,owns){
  const cards=new Map(),known=new Set(),fresh=new Set(),sources=new Map();
  for(const entry of entries){
    const {id,output,cost,requires}=entry;
    if(!id||typeof id!=='string'||cards.has(id)||!output||typeof output!=='string'||
      !entry.preview&&(!cost||Array.isArray(cost)||typeof cost!=='object'||!Object.keys(cost).length||
      Object.entries(cost).some(([k,n])=>!k||!Number.isSafeInteger(n)||n<1))||
      requires!==undefined&&(!requires||typeof requires!=='string'))throw Error('Invalid recipe '+id);
    cards.set(id,{...entry,cost:{...cost}});
  }
  function learn(id,notify=true,source){
    if(!cards.has(id)||known.has(id))return false;
    known.add(id);if(typeof source==='string'&&source)sources.set(id,source);if(notify)fresh.add(id);
    return true;
  }
  function inspect(id){
    const card=cards.get(id);
    if(!card||!known.has(id))return null;
    const items=Object.entries(card.cost).map(([key,need])=>({key,need,have:bag[key]||0}));
    if(card.requires)items.unshift({key:card.requires,need:1,have:Number(owns(card.requires)),tool:true});
    const made=!card.repeatable&&owns(card.output);
    return {card,items,made,ready:!card.preview&&!made&&items.every(i=>i.have>=i.need)};
  }
  return {learn,inspect,source:id=>sources.get(id),has:id=>known.has(id),unread:id=>fresh.has(id),read:id=>fresh.delete(id),
    get count(){return known.size;},get pending(){return fresh.size;},
    save:()=>({known:[...known],fresh:[...fresh],...(sources.size?{sources:[...sources]}:{})}),
    load(data){
      sources.clear();known.clear();fresh.clear();
      if(Array.isArray(data?.known))for(const id of data.known)learn(id,false);
      if(Array.isArray(data?.sources))for(const pair of data.sources){
        if(Array.isArray(pair)&&known.has(pair[0])&&typeof pair[1]==='string')sources.set(pair[0],pair[1]);
      }
      if(Array.isArray(data?.fresh))for(const id of data.fresh)if(known.has(id))fresh.add(id);
    }};
}

// A single event can deliver several cards. The first successful gift keeps
// its stamp, even if a different islander offers the same card tomorrow.
function islandRecipeRewards(rules,grant){
  const events=new Map();
  for(const {source,key,id} of rules){
    if(!source||!key||!id)throw Error('Incomplete recipe reward');
    if(!events.has(source))events.set(source,new Map());
    const row=events.get(source);
    if(!row.has(key))row.set(key,[]);
    row.get(key).push(id);
  }
  return (source,key)=>{
    let added=0;
    const ids=events.get(source)?.get(key);
    if(ids)for(const id of ids)if(grant(id,source,key))added++;
    return added;
  };
}
const morningRecipeTrials=[
  {source:'mail',key:'pip',id:'rod.reel'},
  {source:'islander',key:'east',id:'shovel'},
  {source:'quest',key:'garden',id:'can.iron'},
  {source:'discovery',key:'shell',id:'net.iron'},
  {source:'season',key:'winter',id:'light'},
  {source:'balloon',key:'high',id:'wand.star'}
];
function morningRecipes({wallet,bag,owned,plan,trial,showAll,pack,hud,backpack,reduced}){
  const costs=plan.workshop?travelRecipes:islandRecipes;
  const entries=Object.entries(costs).map(([id,cost])=>({id,output:id,cost,section:'tools'}));
  const names={plant:'Krukväxt',stool:'Pall',...pack.names},art={...pack.icons};
  const equipment=morningEquipment(art);
  for(const item of equipment){names[item.id]=item.name;art[item.id]=item.art;}
  if(trial){
    for(const [id,cost,requires] of [['axe.twig',{wood:3,stone:1}],['can',{wood:2}],['shovel',{wood:3}],['rod.reel',{stone:2},'rod']])
      entries.push({id,output:id,section:'tools',cost,requires});
    for(const [id,cost] of [['plant',{flower:2,stone:1}],['stool',{wood:3}],['light',{wood:2,stone:1}],['bed',{wood:4}]])
      entries.push({id,output:id,section:'home',repeatable:true,cost});
  }
  for(const item of equipment)if(!entries.some(c=>c.id===item.id))
    entries.push({id:item.id,output:item.id,section:'gear',preview:true,requires:item.previous||undefined,...item});
  const owns=k=>owned.has(k)||k==='rod.gold'&&wallet.goldRod||k==='incline'&&plan.inclineBuilt;
  const collection=islandRecipeCollection(entries,bag,owns);
  // Only the original starter recipes are automatic. Future entries wait
  // for a grant, even when every ingredient is already in the backpack.
  const starters=plan.workshop?['pole','ladder','incline']:['net'];
  const started=()=>(wallet.lesson??(wallet.day>1?4:1))>=2;
  function sync(notify=true){
    for(const id of starters)collection.learn(id,false);
    if(costs.rod&&(started()||owns('rod')))collection.learn('rod',notify);
  }
  sync(false);
  if(trial)for(const id of ['rod','axe.twig','can','plant','stool'])collection.learn(id,false);
  // A separate save-free art sheet exposes every illustration for review.
  if(trial&&showAll)for(const card of entries)collection.learn(card.id,false);
  const rewards=trial?morningRecipeTrials:plan.recipeRewards||[];
  function grant(id,source,key){
    if(source==='islander'&&['host','west','east'].includes(key))source+='.'+key;
    if(!collection.learn(id,true,source))return false;
    ui.refresh();return true;
  }
  const receive=islandRecipeRewards(rewards,grant);
  const ui=morningRecipePages({entries,collection,art,names,pack,hud,backpack,reduced,receive,
    gifts:trial?rewards:[],sections:{tools:art.bench,gear:art.satchel,home:art.door}});
  return {costs,collection,...ui,grant,receive,
    available(id){sync();return Object.prototype.hasOwnProperty.call(costs,id)&&collection.has(id)&&(id!=='rod'||started());},
    sync(){sync();ui.refresh();},
    save(){sync();return collection.save();},
    load(data){collection.load(data);sync(false);ui.refresh();}};
}

function morningRecipePages({entries,collection,art,names,pack,hud,backpack,reduced,receive,gifts,sections}){
  // The workshop can add a new section without changing the controls.
  const pages=[],order=Object.keys(sections).filter(k=>entries.some(c=>c.section===k));
  for(const section of order){
    const list=entries.filter(c=>c.section===section);
    for(let i=0;i<list.length;i+=6)pages.push(list.slice(i,i+6));
  }
  const svg=body=>'<svg aria-hidden="true" viewBox="0 0 64 64" fill="none" stroke="#67452b" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">'+body+'</svg>';
  const cover=svg('<rect x="9" y="6" width="46" height="54" rx="6" fill="#df9a43"/><rect x="10" y="5" width="45" height="49" rx="5" fill="#339b8a"/><path d="M18 7V53M26 56H51" stroke="#fff0b5"/><path fill="#ffce55" d="M34 14L38 23L48 25L40 32L42 42L33 37L24 42L26 32L19 25L30 23Z"/>');
  const seal=svg('<path d="M21 31V21A11 11 0 0 1 43 21V31" stroke-width="6"/><rect x="14" y="27" width="36" height="27" rx="6" fill="#ffcc5e"/><path d="M32 38V44" stroke-width="6"/>');
  const unknown=svg('<path d="M13 21Q19 3 39 9Q56 17 42 31Q30 37 31 43M31 55h1" stroke-width="8" stroke="#ab865c"/>');
  const stamps=new Map([['quest',art.atlas],['islander',art.talk],['islander.host',art.host],['islander.west',art.west],['islander.east',art.east],['mail',art.heart],['season',art.flower],
    ['discovery',art.shell],['balloon',svg('<ellipse cx="32" cy="21" rx="18" ry="19" fill="#fa664f"/><path d="M24 13L21 19" stroke="white"/><path d="M31 40V47"/><rect x="22" y="46" width="20" height="14" fill="#ffda59"/>')]]);
  const offers=new Map(gifts.map(g=>[g.id,g]));
  const image=k=>art[k]||unknown;
  const giftStamp=id=>{
    const offer=offers.get(id);
    return stamps.get(collection.source(id))||(offer?.source==='islander'?art[offer.key]:stamps.get(offer?.source));
  };
  const readyMark=svg('<circle cx="32" cy="32" r="29" fill="#ffbc36" stroke="#fff9df"/><path d="M17 49L40 24" stroke-width="9"/><path fill="#fff3ab" d="M20 19L28 11L48 25L40 35Z"/>');
  const missingMark=svg('<circle cx="32" cy="32" r="26" fill="#fff8e2" stroke="#b57e52" stroke-width="5" stroke-dasharray="6 7"/><path d="M20 32H44M32 20V44" stroke-width="6"/>');
  const stateOf=info=>!info?'locked':info.made?'owned':info.card.preview?'learned':info.ready?'ready':'missing';

  const tick=svg('<circle cx="32" cy="32" r="28" fill="#17836f" stroke="#fff6d8"/><path stroke="white" stroke-width="7" d="M17 33L27 43L47 21"/>');
  const marks={ready:readyMark,owned:tick,missing:missingMark,locked:seal};
  function el(tag,cls,parent,html){
    const node=document.createElement(tag);node.className=cls;
    if(html)node.innerHTML=html;parent.appendChild(node);return node;
  }
  function button(cls,parent,html,label,fn){
    const b=el('button',cls,parent,html);b.setAttribute('aria-label',label);b.onclick=fn;return b;
  }
  const tab=button('recipeTab',pack.panel,cover,'Receptbok',open);
  const shade=el('div','recipeShade',hud);shade.hidden=true;
  const book=el('section','recipeBook',shade,morningPocketPaper);
  book.setAttribute('role','dialog');book.setAttribute('aria-label','Receptbok');
  const left=el('div','recipeLeaf',book),right=el('div','recipeLeaf recipeDetail',book);
  const top=el('div','recipeTop',left),count=el('b','recipeCount',top);
  const cards=el('div','recipeCards',left),foot=el('div','recipeFoot',left);
  const prev=button('recipePrev',foot,'‹','Föregående sida',()=>turn(-1));
  const dots=el('div','recipeDots',foot);
  const next=button('recipeNext',foot,'›','Nästa sida',()=>turn(1));
  const exit=button('recipeExit',book,'✕','Till ryggsäcken',close);
  const veil=el('div','recipeVeil',shade);veil.hidden=true;
  const gift=el('div','recipeGift',veil);
  const picture=el('div','recipeIllustration',gift);
  el('div','recipeCrest',gift,svg('<path fill="#ffefaf" d="M7 25L32 5L57 25V55H7Z"/><rect x="14" y="12" width="36" height="32" rx="4" fill="#fffcdf"/><path fill="#ffb626" d="M32 6L37 19L51 20L40 29L44 43L32 35L20 43L24 29L13 20L27 19Z"/><path fill="#ffc149" d="M7 25L32 42L57 25V55H7Z"/><path fill="#ffe998" d="M7 55L32 36L57 55Z"/>'));
  const sender=el('span','recipeSender',gift);
  const accept=button('recipeAccept',gift,cover,'Lägg i receptboken',finish);
  gift.onclick=e=>{if(!accept.contains(e.target))finish();};
  const tabs=el('nav','recipeTabs',book);
  const bookmarks=[];
  for(const section of order){
    const first=pages.findIndex(p=>p[0].section===section);
    const b=button('recipeMark',tabs,sections[section]||cover,section==='tools'?'Verktyg':section==='home'?'Hem':'Utrustning',()=>turn(first-page));
    bookmarks.push({section,b});
  }
  tabs.hidden=bookmarks.length<2;
  let page=0,selected,revealing,buttons=[];
  const visible=()=>!shade.hidden;
  function refresh(){
    const notify=collection.pending>0||gifts.some(g=>!collection.has(g.id));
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
    revealing=card;book.inert=true;picture.innerHTML=image(card.output);veil.hidden=false;
    sender.innerHTML=giftStamp(card.id)||'';sender.hidden=!sender.innerHTML;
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
      const gift=offers.get(card.id);
      if(!gift){detail(card);brookSound('fabric');return;}
      receive(gift.source,gift.key);
    }
    if(collection.unread(card.id))reveal(card);
    else{detail(card);brookSound('fabric');}
  }
  function detail(card){
    selected=card;right.innerHTML='';
    buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(pages[page][i]===card)));
    const info=card&&collection.inspect(card.id);
    if(!card)return;
    const source=collection.source(card.id);
    const stamp=el('div','recipeStamp',right,stamps.get(source));
    stamp.hidden=!stamps.has(source);
    const hero=el('div','recipeHero',right);
    if(card.requires){
      const base=el('div','recipeBase',hero,image(card.requires));
      base.setAttribute('aria-label',names[card.requires]);
      if(!info?.items[0]?.have)base.classList.add('absent');
      el('div','recipeArrow',hero,svg('<path d="M6 24H34V9L58 32L34 55V40H6Z" fill="#efa53b"/>'));
    }
    const main=el('div','recipeIllustration',hero,image(card.output));
    main.setAttribute('aria-label',names[card.output]);
    const state=stateOf(info);
    main.dataset.state=state;
    main.classList.toggle('mystery',!info);
    if(marks[state])el('span','recipeDone',main,marks[state]);
    const parts=el('div','recipeParts',right);
    if(!info)return;
    if(card.preview){
      const ability=el('div','recipeAbility',parts,card.action||unknown);
      if(card.amount)el('b','',ability,String(card.amount));
    }
    for(const {key,have,need,tool} of info?.items||[]){
      if(tool)continue;
      if(parts.children.length)el('span','recipePlus',parts,'+');
      const item=el('div','recipePart'+(have>=need?' met':''),parts);
      const row=el('div','recipeSamples',item);
      // Show each missing piece as an empty impression. Keep big costs compact.
      for(let j=0;j<(need>4?1:need);j++)el('span',j<have?'':'absent',row,image(key));
      el('b','',item,Math.min(have,need)+'/'+need);
      item.setAttribute('aria-label',names[key]+', '+have+' av '+need);
    }
    if(!reduced)main.animate?.([{transform:'scale(.84) rotate(-6deg)'},{transform:'scale(1)'}],{duration:240});
  }
  function draw(preferred){
    const list=pages[page];buttons=[];cards.innerHTML='';

    for(const {section,b} of bookmarks)b.setAttribute('aria-pressed',String(section===list[0].section));
    cards.classList.toggle('shortList',list.length<=3);
    count.textContent=collection.count+' / '+entries.length;
    dots.innerHTML=pages.map((_,i)=>'<i'+(i===page?' class="current"':'')+'></i>').join('');
    prev.disabled=!page;next.disabled=page===pages.length-1;foot.hidden=pages.length===1;
    for(const c of list){
      const info=collection.inspect(c.id),mail=collection.unread(c.id)||(!info&&offers.has(c.id));
      const b=button('recipeTile',cards,mail?art.mail:image(c.output),
        mail?'Nytt recept':info||c.preview?names[c.output]:'Okänt recept',()=>pick(c));
      b.dataset.recipe=c.id;if(!mail&&!info)b.classList.add('mystery');
      const state=mail?'gift':stateOf(info);
      b.dataset.state=state;
      if(mail){
        b.classList.add('recipeNew');
        const sender=giftStamp(c.id);
        if(sender)el('span','recipeSender',b,sender);
      }else if(marks[state])el('span','recipeDone',b,marks[state]);
      buttons.push(b);
    }
    const readable=list.filter(c=>collection.has(c.id)&&!collection.unread(c.id));
    detail(readable.includes(preferred)?preferred:readable.find(c=>!collection.inspect(c.id).made)||readable[0]||list.find(c=>!offers.has(c.id))||list[0]);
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
