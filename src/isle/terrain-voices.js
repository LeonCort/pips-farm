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
function islandVisit(state,wallet,actor,homeless,context={},voices=islandVoices){
  const voice=voices[actor],list=islandSmallTalk[actor][homeless?0:wallet.lesson];
  const i=state.chats[actor]||0;
  if(islandOldVoices){state.chats[actor]=i+1;return {text:list[i%list.length]};}
  const day=wallet.day||1;
  const dates=state.remarks??={},said=dates[actor]??={};
  const history=state.visits??={},recent=history[actor]??=[];
  const recalled=state.recalled??={},heard=recalled[actor]??=[];
  function pick(id,text,mood,mode='casual'){
    recent.unshift(id);
    if(recent.length>3)recent.pop();
    return {id,text,mood,mode};
  }
  // The actual reward receipt is the source of truth, including on reload.
  for(const [id,line] of Object.entries(voice.memories)){
    // Practice has no dawn. Its encore is a reaction to the song just sung.
    const later=context.encore&&id==='picnicPaid'||day>(state.earnedDay?.[id]??(id==='supper'?1:3));
    if(later&&state.receipts.includes(id)&&!heard.includes(id)){
      heard.push(id);
      return pick(id,line,'grateful','close');
    }
  }
  const fair=state.gathering&&islandGatherings.find(g=>g.id===state.gathering);
  if(fair?.during?.[actor]&&said[fair.id]!==day){
    said[fair.id]=day;
    return pick(fair.id,fair.during[actor],voice.mood);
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

// Shared by First Morning and the conversation simulator. The caller owns
// the visit history and supplies spatial hints from its own world.
function islandConversation(tale,who,{wallet,season,offer,market,leadScene,favourScene,guidance,toolHint,homeless,rain,evening}){
  const job=tale.stage();
  if(job.actor===who)return job;
  if(offer){
    const ready=tale.offerReady(offer),have=tale.have(offer);
    const tool=islandFavourTools[offer.kind],reminder=tale.reply(who,offer);
    // Ready gifts travel toward the friend. A shown find gets an eye and
    // stays with Pip.
    const voiced=!islandOldVoices&&(islandDeliveryLines[offer.kind]||islandWishLines[offer.kind]);
    const intro=voiced&&have?(voiced.intro?.[who]||islandWishIntro(offer)):tale.line(offer);
    return {actor:who,claim:offer,ready,pay:offer.pay,
      lines:[intro,ready?reminder||(offer.slot?'Du är ju redan klar! Vill du visa mig?':'Du har ju allt med dig! Vill du ge det till mig?'):
        (reminder||tale.how(offer))+(voiced?' Du får ':' Kom sedan tillbaka till mig, så får du ')+offer.pay+' mynt!'],
      scene:offer.slot?[tool,have+'/'+offer.count+' '+offer.kind,'eye']:[ready?offer.count+' '+offer.kind:have+'/'+offer.count+' '+offer.kind,'>','hand']};
  }
  const invitation=tale.gathering(who,season);
  if(invitation)return invitation;
  const side=tale.invitation(who);
  if(side)return side;
  // Indoor visits have no claim buttons. Keep delivery outside.
  if(job.id==='favour'&&job.giver===who&&!islandOldVoices&&(islandDeliveryLines[job.kind]||islandWishLines[job.kind])){
    const wish=tale.state.offers[tale.state.pin];
    return {actor:who,tipOnly:true,scene:favourScene(),lines:[
      tale.have(wish)?(islandDeliveryLines[job.kind]?.intro[who]||islandWishIntro(wish)):tale.line(wish),
      tale.offerReady(wish)?(wish.slot?'Vi ses utanför! Visa mig där.':'Vi ses utanför! Där kan du lämna dem till mig.'):tale.reply(who)]};
  }
  const reply=tale.reply(who);
  if(Array.isArray(reply))return {actor:who,lines:reply.slice(),scene:leadScene(),tipOnly:true};
  const visit=tale.visit(who,homeless,{rain,evening});
  const lines=[visit.text],scene=leadScene();
  const direction={mode:visit.mode,moods:[visit.mood]};
  if(who==='host'&&wallet.cleared){
    const k=['light','goldRod'].find(k=>!market.goods.includes(k)),price=k==='light'?20:32;
    if(k&&wallet.coins>=price)lines.push('Du har '+wallet.coins+' mynt! I Öboden kan du köpa en '+(k==='light'?'lampmonter med en egen lampa':'fiskemonter med ett guldspö')+' för '+price+' mynt.');
  }
  if(!islandOldVoices&&job.id==='free')return {actor:who,lines,direction,opening:visit.id,scene:[],tipOnly:true};
  // A finished favour points to a friend, even if a fresh garden would need a shovel.
  const needsTool=job.id==='favour'?!tale.offerReady(tale.state.offers[tale.state.pin]):job.id==='work'&&!islandOldVoices;
  lines.push(reply?reply+(needsTool?toolHint?.(job)||'':''):(job.id==='free'||job.id==='rest'&&wallet.lesson>=4?'I dag kan du göra precis vad du vill. '+guidance():guidance()));
  return {actor:who,lines,direction,opening:visit.id,scene:scene.length?scene:favourScene(),tipOnly:true};
}

function islandHandoffHint(offer){
  return 'Gå till '+islandVoices[offer.actor].name+' och '+(offer.slot?'berätta att du är klar.':'lämna det du har samlat.');
}
