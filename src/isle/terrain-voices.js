// Leon's shared storybook voice. A resident's habits guide the performance,
// while a specific moment can give any neighbour a different feeling.
const islandVoices={
  host:{name:'Borgmästaren',mood:'proud',rain:'Alla får plats under mitt paraply. Om vi står väldigt nära.',
    evening:'Nu är det kväll. Har alla hittat hem?',
    memories:{picnicPaid:'Jag räknade in dig först, Pip. Utan dig hade vi fått picknick utan paj.',cleared:'Förut låg det ett stenblock här på ön. Nu har vi plats för en dans!',supper:'Minns du vår första middag? Då blev vi en by.'}},
  west:{name:'Rut',mood:'curious',rain:'I en enda regndroppe får ett helt träd plats.',
    evening:'Var tar alla fjärilar vägen när det blir mörkt?',
    memories:{picnicPaid:'Tack för äpplena! Nu har jag börjat nynna på Tages sång.',cleared:'Jag undrar hur länge den stora stenen låg där innan du slog sönder den.',supper:'Minns du vår första brasa? Jag satt kvar en stund och lyssnade.'},
    asks:{wood:'Brinner en stor gren längre än två små? Får jag tre grenar till min brasa?',
      bug:'Har alla fjärilar lika många prickar? Får jag se två? Vi släpper dem sedan.',
      grow:'Jag undrar vilken färg nästa blomma får. Vill du odla en åt mig?',
      rock:'Undrar vad som finns under stenblocket. Vill du slå sönder det?'}},
  east:{name:'Tage',mood:'excited',rain:'Hör du? Regnet spelar på min hatt!',
    evening:'Jag brukar sjunga nu. Men i kväll vill jag lyssna.',
    memories:{picnicPaid:'Jag har fortfarande pajsången i huvudet. Ska vi nynna lite?',cleared:'Där stenen låg får jag plats med tre danssteg. Fyra om jag tar små!',supper:'Minns du min gaffel vid brasan? Jag tog med den för säkerhets skull.'},
    asks:{shell:'Jag vill höra om havet sjunger i samma ton i två snäckor. Får jag två?',
      stone:'Tältet dansar i vinden. Har du två stenar som kan hålla tältet på plats?',
      fossil:'Jag vill sjunga för någon riktigt gammal. Får jag se ett fossil?',
      bug:'Fjärilar dansar utan musik! Får jag se två? Vi släpper dem sedan.',
      seed:'Trädet knarrar mitt i min sång. Kan du plantera ett nytt i stället?'}}
};
const islandDirections={
  'picnic.invite':{mode:'show',moods:['proud','show']},
  'picnic.bake':{mode:'close',moods:['curious','happy']},
  'picnic.sing':{mode:'close',moods:['excited','grateful']},
  feast:{mode:'group',speakers:['west','east','west','west'],moods:['happy','proud','grateful','calm']}
};
const islandOldVoices=typeof location!=='undefined'&&new URLSearchParams(location.search).get('voices')==='previous';
function islandVisit(state,wallet,actor,homeless,context={}){
  const voice=islandVoices[actor],list=islandSmallTalk[actor][homeless?0:wallet.lesson];
  const i=state.chats[actor]||0;
  if(islandOldVoices){state.chats[actor]=i+1;return {text:list[i%list.length]};}
  const day=wallet.day||1;
  const dates=state.remarks??={},said=dates[actor]??={};
  const history=state.visits??={},recent=history[actor]??=[];
  const recalled=state.recalled??={},heard=recalled[actor]??=[];
  function pick(id,text,mood,mode='casual'){
    recent.unshift(id);
    if(recent.length>3)recent.pop();
    return {text,mood,mode};
  }
  // The actual reward receipt is the source of truth, including on reload.
  for(const [id,line] of Object.entries(voice.memories)){
    // Practice has no dawn. Its encore is a reaction to the song just sung.
    const later=id==='picnicPaid'||day>(state.earnedDay?.[id]??(id==='supper'?1:3));
    if(later&&state.receipts.includes(id)&&!heard.includes(id)){
      heard.push(id);
      return pick(id,line,'grateful','close');
    }
  }
  for(const key of ['rain','evening']){
    if(context[key]&&said[key]!==day&&!recent.includes(key)){
      said[key]=day;
      return pick(key,voice[key],key==='rain'?'curious':'calm');
    }
  }
  for(let offset=0;offset<list.length;offset++){
    const n=(i+offset)%list.length,key='line'+(homeless?0:wallet.lesson)+'/'+n;
    if(!recent.slice(0,list.length-1).includes(key)){
      state.chats[actor]=i+offset+1;
      return pick(key,list[n],voice.mood);
    }
  }
  return pick('hello','Hej, Pip!','happy');
}

// A cue belongs to one page, never to the quest transaction. The original
// actor owns the handoff even if another friend takes a turn speaking.
function islandDirect(job){
  if(islandOldVoices)return;
  return islandDirections[job.key]||job.direction;
}
function islandGesture(head,arm,mood,time){
  if(!mood||reduced||islandOldVoices)return;
  const u=Math.min(1,time/1.35),accent=Math.sin(Math.PI*u)**2;
  if(mood==='curious')head.rotation.z+=.17*accent;
  if(mood==='grateful')head.rotation.x+=.22*accent;
  if(mood==='calm')head.rotation.x+=.08*accent;
  if(mood==='proud')head.rotation.x-=.12*accent;
  if(mood==='happy'||mood==='excited')head.rotation.z+=.12*accent*Math.sin(6*u);
  if(arm&&mood==='excited')arm.rotation.x-=accent*.47;
  if(arm&&mood==='show')arm.rotation.x-=accent*(.95+.32*Math.sin(19*u));
}
