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
function islandQuestBook(book){
  const ids=new Set();
  for(const lesson of [1,2,3]){
    for(const job of book[lesson]){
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
  picnic:{
    steps:[
      {key:'picnic.invite',id:'speak',actor:'host',lines:islandOldVoices?['Vi ska ha picknick! Rut bakar en paj.','Skaka ett äppelträd och ta med två äpplen till Rut.']:['Jag har räknat oss alla. Fyra på picknick! Rut vill baka en paj.','Skaka ett äppelträd! Ge två äpplen till Rut i väster.'],scene:['2 apple','>','west'],tip:'Prata med borgmästaren på torget.'},
      {key:'picnic.pick',id:'work',source:'inventory',kind:'apple',count:2,target:'west',beat:'picnic',tip:'Skaka ett äppelträd och plocka två äpplen.'},
      {key:'picnic.bake',id:'speak',actor:'west',take:{apple:2},lines:islandOldVoices?['Tack för äpplena! Nu kan jag baka.','Säg till Tage att pajen är klar!']:['Två äpplen. Om jag skär dem i tunna skivor får alla smaka.','Tack, Pip! Hälsa Tage i öster att jag bakar paj.'],scene:['apple','>','east'],tip:'Ge Rut två äpplen i väster.'},
      {key:'picnic.sing',id:'speak',actor:'east',when:{fact:'pieReady'},lines:islandOldVoices?['Kvack! Jag har skrivit en sång om paj.','Här får du sex mynt! Tack för hjälpen!']:['Då sjunger jag medan vi väntar. En bit åt dig, en bit åt mig …','Den sista versen är din, Pip. Tack! Här får du sex mynt.'],scene:['6 coin'],tip:'Berätta för Tage i öster att Rut bakar paj.'}
    ],
    rules:[
      {id:'basketFull',on:'action:apple',when:{items:{apple:2}}},
      {id:'pieReady',on:'complete:picnic.bake'},
      {id:'picnicPaid',on:'complete:picnic.sing',when:{fact:'pieReady'},coins:6}
    ]
  }
};
const islandChapterRules=[
  {id:'supper',on:'complete:feast',unlock:'supper'},
  {id:'cleared',on:'complete:breakRock',unlock:'cleared'}
];
