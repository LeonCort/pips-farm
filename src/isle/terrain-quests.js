// Phases 2 and 3. Compile once per game. Preserve live job objects and
// lazy dialogue getters, especially when Pip already owns a tool.
// Frozen positions for saves written before named steps.
const islandLegacySteps={
  1:'welcome pitchHome blade meetFirst pitchFirst reportFirst meetSecond pitchSecond fireIntro fire appleIntro apples dinner feast'.split(' '),
  2:'workshop rod fish showFish shovel fossil showFossil sow can grow flower shopIntro shop'.split(' '),
  3:'clearing axe tree seed planted pick breakRock rockReport net bug finale'.split(' ')
};
function islandQuestCondition(when){
  if(!when)return;
  for(const [key,value] of Object.entries(when)){
    if(key==='owns'||key==='fact'){
      if(typeof value==='string'&&value)continue;
    }else if((key==='items'||key==='events')&&value&&typeof value==='object'&&
      Object.values(value).every(n=>Number.isSafeInteger(n)&&n>0))continue;
    throw Error('Invalid quest condition '+key);
  }
}
function islandQuestBook(book,sides=[]){
  const ids=new Set();
  for(const steps of [book[1],book[2],book[3],...sides.map(q=>q.steps)]){
    for(const job of steps){
      if(!job.key||ids.has(job.key))throw Error('Missing or duplicate quest step '+job.key);
      ids.add(job.key);
      islandQuestCondition(job.when);
      if(!['speak','work','pitch','route'].includes(job.id))throw Error('Unknown step '+job.key);
      if(job.id==='work'&&(!Number.isSafeInteger(job.count)||job.count<1||
        !['inventory','event','shop','hearth'].includes(job.source||'event')))throw Error('Invalid objective '+job.key);
      if(job.id==='speak'&&!['host','west','east'].includes(job.actor))throw Error('Unknown speaker '+job.key);
      if(job.take&&Object.values(job.take).some(n=>!Number.isSafeInteger(n)||n<1))throw Error('Invalid cost '+job.key);
      if(job.pay!==undefined&&(!Number.isSafeInteger(job.pay)||job.pay<1))throw Error('Invalid reward '+job.key);
    }
  }
  const names=new Set();
  for(const q of sides){
    const steps=q.steps,last=steps.at(-1);
    if(!q.id||names.has(q.id)||steps.length<2||steps[0].id!=='speak'||last.id!=='speak'||
      !q.rules.some(r=>r.id===q.done&&r.on==='complete:'+last.key&&!r.when))
      throw Error('Invalid side quest '+q.id);
    names.add(q.id);
    for(const [i,s] of steps.entries()){
      const hand=steps[i+1];
      if(s.pay||!['speak','work'].includes(s.id)||s.take&&steps[i-1]?.id!=='work'||
        s.id==='speak'&&(!s.lines?.length||s.when&&(!s.when.fact||Object.keys(s.when).length!==1))||
        s.id==='work'&&
        (s.when||!['apple','shell','wood','stone'].includes(s.kind)||s.source!=='inventory'||hand?.id!=='speak'||hand.take?.[s.kind]!==s.count||Object.keys(hand.take).length!==1||hand.actor!==s.target))
        throw Error('Invalid side step '+s.key);
    }
  }
  return book;
}

// Events are synchronous. Count actions before checking conditions. Rules
// cannot recursively emit, and their receipts survive saves and day changes.
function islandQuestEvents(state,bag,owned,wallet,record,earn,rules){
  const listeners=new Map(),ids=new Set();
  for(const rule of rules){
    if(!rule.id||ids.has(rule.id)||!rule.on)throw Error('Invalid quest rule '+rule.id);
    ids.add(rule.id);
    islandQuestCondition(rule.when);
    if(!/^(action|complete):.+/.test(rule.on))throw Error('Invalid event '+rule.on);
    if(rule.coins!==undefined&&(!Number.isSafeInteger(rule.coins)||rule.coins<1))throw Error('Invalid coins '+rule.id);
    if(rule.unlock&&!['supper','cleared'].includes(rule.unlock))throw Error('Unknown unlock '+rule.unlock);
    if(!listeners.has(rule.on))listeners.set(rule.on,[]);
    listeners.get(rule.on).push(rule);
  }
  function matches(when){
    if(!when)return true;
    if(when.owns&&!owned.has(when.owns))return false;
    if(when.fact&&!state.receipts.includes(when.fact))return false;
    for(const k in when.items)if((bag[k]||0)<when.items[k])return false;
    for(const k in when.events)if((state.seen[k]||0)<when.events[k])return false;
    return true;
  }
  function emit(name){
    const list=listeners.get(name);
    if(!list)return;
    for(const rule of list){
      if(rule.quest&&state.side?.id!==rule.quest)continue;
      if(state.receipts.includes(rule.id)||!matches(rule.when))continue;
      state.receipts.push(rule.id);
      (state.earnedDay??={})[rule.id]=wallet.day||1;
      if(rule.unlock)wallet[rule.unlock]=true;
      if(rule.coins)earn(rule.coins);
    }
  }
  function pay(key,coins){
    const receipt='pay:'+key;
    if(state.receipts.includes(receipt))return;
    state.receipts.push(receipt);
    earn(coins);
  }
  function action(kind){
    record(kind);
    emit('action:'+kind);
  }
  return {emit,action,matches,pay};
}

// A save-free playable example. Uses only existing actions, actors and art.
const islandQuestSamples={
  shells:{steps:[],rules:[],delivery:{kind:'shell',actor:'west',have:1}},
  branches:{steps:[],rules:[],delivery:{kind:'wood',actor:'west',have:1}},
  gathering:{steps:[],rules:[],gatherings:true},
  side:{steps:[],rules:[],sidePreview:true},
  picnic:{id:'picnic',done:'picnicPaid',
    steps:[
      {key:'picnic.invite',id:'speak',actor:'host',lines:islandOldVoices?['Vi ska ha picknick! Rut bakar en paj.','Skaka ett äppelträd och ta med två äpplen till Rut.']:['Jag har räknat oss alla. Fyra på picknick! Rut vill baka en paj.','Skaka ett äppelträd! Ge två äpplen till Rut.'],scene:['2 apple','>','west'],tip:'Prata med borgmästaren på torget.'},
      {key:'picnic.pick',id:'work',source:'inventory',kind:'apple',count:2,target:'west',beat:'picnic',tip:'Skaka ett äppelträd och plocka två äpplen.'},
      {key:'picnic.bake',id:'speak',actor:'west',take:{apple:2},lines:islandOldVoices?['Tack för äpplena! Nu kan jag baka.','Säg till Tage att pajen är klar!']:['Två äpplen. Om jag skär dem i tunna skivor får alla smaka.','Tack, Pip! Hälsa Tage att jag bakar paj.'],scene:['apple','>','east'],tip:'Ge Rut två äpplen.'},
      {key:'picnic.sing',id:'speak',actor:'east',when:{fact:'pieReady'},lines:islandOldVoices?['Kvack! Jag har skrivit en sång om paj.','Här får du sex mynt! Tack för hjälpen!']:['Då sjunger jag medan vi väntar. En bit åt dig, en bit åt mig …','Den sista versen är din, Pip. Tack! Här får du sex mynt.'],scene:['6 coin'],tip:'Berätta för Tage att Rut bakar paj.'}
    ],
    rules:[
      {id:'basketFull',on:'action:apple',when:{items:{apple:2}}},
      {id:'pieReady',on:'complete:picnic.bake'},
      {id:'picnicPaid',on:'complete:picnic.sing',coins:6}
    ]
  }
};
// Practice, simulator, authoring template and saved game share the same rows.
const islandSideQuests=[islandQuestSamples.picnic];
const islandChapterRules=[
  {id:'supper',on:'complete:feast',unlock:'supper'},
  {id:'cleared',on:'complete:breakRock',unlock:'cleared'}
];

// Seasonal gatherings. Show a find to the mayor, then hear what a friend
// noticed on a later visit. No bag reservation, expiry or second quest slot.
const islandGatherings=[
  {id:'springPath',season:'spring',item:'stone',
    found:'Du har ju en sten! Prata med mig igen så får jag se.',
    invite:'Vi gör en stig av stenar till vårfesten. Får jag se en sten?',
    hint:'Plocka upp en sten och visa mig den.',
    finish:'Så rund den är! Jag ritar av den. Den får bli första steget.',
    during:{west:'Vilken sten passar bäst under en liten fot?',east:'Jag tänker hoppa hela stigen!'},
    friend:'west',memory:'Jag provade din stig, Pip. Ett kaninhopp mellan varje sten!'},
  {id:'summerSea',season:'summer',item:'shell',
    found:'En snäcka! Prata med mig igen så lyssnar vi tillsammans.',
    invite:'Vi ska ha sommarkonsert. Jag vill bjuda in havet!',
    hint:'Leta på stranden i söder. Visa mig en snäcka.',
    finish:'Hör du? Havet övar redan. Håll snäckan mot örat!',
    during:{west:'Hur ryms hela havet i en snäcka?',east:'Jag sparar en vers åt havet!'},
    friend:'east',memory:'Minns du snäckan, Pip? Jag sjöng med havet. Havet behövde aldrig hämta andan!'},
  {id:'autumnPrint',season:'autumn',item:'apple',
    found:'Du har ju ett äpple! Prata med mig igen så tittar vi.',
    invite:'Vi behöver en stämpel till höstfesten. Hur ser ett äpple ut undertill?',
    hint:'Skaka ett äppelträd och visa mig ett äpple.',
    finish:'En liten stjärna! Den ritar jag på alla inbjudningar.',
    during:{west:'Tänk om alla äpplen har samma mönster?',east:'Jag vill stämpla i takt!'},
    friend:'west',memory:'Jag vände på mitt äpple, Pip. Där var ju stjärnan från inbjudan!'},
  {id:'winterBand',season:'winter',item:'wood',
    found:'Du har en gren! Prata med mig igen så trummar vi.',
    invite:'Snön är så tyst. Ska vi spela något för den?',
    hint:'Plocka upp en gren och visa mig den. Vi kan trumma med den!',
    finish:'Bom, bom, bom! Tack för lånet. Nu kan din gren hela låten.',
    during:{west:'Jag vill se hur snön dansar på grenen.',east:'Snön behöver en trummis!'},
    friend:'east',memory:'Jag provade din rytm i snön, Pip. Två steg och ett hopp!'}
];
function islandGatheringRules(rows){
  const seasons=new Set();
  return rows.map(g=>{
    if(!['spring','summer','autumn','winter'].includes(g.season)||seasons.has(g.season)||
      !['stone','shell','apple','wood'].includes(g.item)||!['west','east'].includes(g.friend)||
      ![g.id,g.invite,g.hint,g.found,g.finish,g.memory].every(s=>typeof s==='string'&&s.trim()))
      throw Error('Invalid gathering '+g.id);
    seasons.add(g.season);
    return {id:g.id,on:'complete:gathering.'+g.id};
  });
}
const islandGatheringEvents=islandGatheringRules(islandGatherings);
for(const g of islandGatherings)islandVoices[g.friend].memories[g.id]=g.memory;
