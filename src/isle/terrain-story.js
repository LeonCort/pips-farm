// Leon's reusable First Morning objectives. Keep frame checks scalar and
// take a fresh snapshot only when opening a conversation.
function islandStory(state,bag,hints){
  const sources={
    inventory:j=>bag[j.kind]||0,
    event:j=>state.seen[j.event||j.kind]||0,
    show:j=>j.progress||0,
    shop:()=>Number(!!hints.shopped?.()),
    hearth:j=>{
      for(const k in j.cost)if((state.hearth[k]||0)<j.cost[k])return 0;
      return 1;
    }
  };
  function have(j){
    const source=j.slot===1?'show':j.slot===0?'inventory':j.source||'event';
    return Math.min(j.count,sources[source](j));
  }
  function progress(j){
    const count=j.count,n=have(j),left=count-n;
    return {kind:j.kind,count,have:n,left,phase:!left?'ready':!n?'start':left===1?'last':'partial'};
  }
  function record(kind){
    for(const o of [state.seen,state.today])o[kind]=(o[kind]||0)+1;
    for(const o of state.offers)if(o.slot===1&&!o.done&&o.kind===kind)o.progress=Math.min(o.count,o.progress+1);
  }
  function missing(job,key){
    return Math.max(0,job.cost[key]-(state.hearth[key]||0)-(bag[key]||0));
  }
  return {have,progress,record,missing};
}

// A beat can override a single phase or supply a default for all speakers.
// Functions receive a snapshot, never the wallet or a mutable quest.
const islandSupperCount=3;
const islandReplies={
  picnic:{any:{
    host:p=>'Plocka '+islandStoryAmount(p)+' för Ruts paj!',
    west:p=>'Jag har mjöl och smör. Jag saknar '+islandStoryAmount(p)+'!',
    east:p=>'Jag sjunger medan du plockar! Rut behöver '+islandStoryAmount(p)+(p.have?' till.':'.')
  }},
  supperApples:{
    start:{
      host:p=>'Vi behöver '+islandStoryAmount(p)+' för middagen. Skaka ett äppelträd!',
      west:p=>'Jag räknar! Skaka ett äppelträd och plocka '+islandStoryAmount(p)+'!',
      east:p=>'Skaka ett äppelträd i takt! Plocka '+islandStoryAmount(p)+'!'
    },
    ready:{any:'Ta med äpplena till brasan på torget!'},
    any:{
      host:p=>'Vi behöver '+islandStoryAmount(p)+' till. Skaka ett äppelträd!',
      west:p=>'Jag räknar! Skaka ett äppelträd och plocka '+islandStoryAmount(p)+' till.',
      east:p=>'Skaka ett äppelträd i takt! Plocka '+islandStoryAmount(p)+' till!'
    }
  },
  supperWalk:{any:{
    host:'Ta med äpplena till brasan på torget. Jag dukar!',
    west:'Jag tar brödet! Ta med äpplena till brasan på torget.',
    east:'Kvack! Jag har en gaffel. Ta med äpplena till brasan på torget!'
  }},
  favour:{
    partial:{any:p=>islandStoryAmount(p)+' kvar. '+p.where},
    last:{any:p=>'Bara '+islandStoryAmount(p)+' kvar! '+p.where}
  }
};
const islandStoryNouns={apple:['äpple','äpplen'],wood:['gren','grenar'],stone:['sten','stenar'],shell:['snäcka','snäckor'],bug:['fjäril','fjärilar']};
function islandStoryAmount(p){
  return p.left+' '+islandStoryNouns[p.kind][p.left===1?0:1];
}
function islandStoryReply(beat,actor,p){
  const lines=islandReplies[beat];
  if(!lines)return;
  return islandStoryPick(lines,actor,p);
}
function islandStoryPick(lines,actor,p){
  const phase=lines[p.phase],fallback=lines.any;
  const line=phase?.[actor]??phase?.any??fallback?.[actor]??fallback?.any;
  return typeof line==='function'?line(p):line;
}

// Phase 8A. Only the person asking can accept a delivery. Everyone else
// points Pip to that person. The live bag supplies the count, even after spending.
const islandDeliveryLines={
  wood:{
    intro:{west:'Jag har sparat lite bark till brasan.',east:'Jag övar på att låta som en brasa. Sprak, sprak!'},
    giver:{
      start:{west:'Kan du hitta {kvar} på marken?',east:'Plocka {kvar} från marken. En, två, tre!'},
      partial:{west:'Har du känt på barken? Hittar du {kvar} till på marken?',east:'Knak! Där har vi första tonen. Leta efter {kvar} till på marken.'},
      last:{west:'Två grenar kan jag lägga i kors. Hittar du {kvar} till på marken?',east:'Knak, knak … Jag saknar {kvar} till. Titta på marken!'},
      ready:{west:'Tre grenar! Får jag dem till min brasa?',east:'Nu kan det spraka! Vill du ge mig grenarna?'}
    },
    friend:{
      start:{west:'Undrar vilken gren som brinner längst. {vem} behöver {kvar}.',east:'Hör du hur det knakar? {vem} behöver {kvar}.',host:'Vi ska ha en brasa! {vem} behöver {kvar}.'},
      partial:{west:'Känn på barken. {vem} behöver {kvar} till.',east:'Knacka takten med grenen! {vem} behöver {kvar} till.',host:'Jag räknar in den första! {vem} behöver {kvar} till.'},
      last:{west:'En kort eller en lång? {vem} behöver bara {kvar} till.',east:'Bara ett knak kvar! {vem} behöver {kvar} till.',host:'Jag har räknat två. {vem} behöver {kvar} till.'},
      ready:{west:'Vilken tror du tar eld först? Ge grenarna till {vem}.',east:'Tre grenar i takt! Ge dem till {vem}.',host:'Alla tre är med! Gå till {vem} med grenarna.'}
    }
  },
  stone:{
    intro:{west:'Jag läser samma rad om och om igen. Tältet fladdrar så!',east:'Mitt tält dansar fortfarande i vinden!'},
    giver:{
      start:{west:'Leta efter {kvar} på marken. Gärna platta!',east:'Hitta {kvar} på marken så får tältet vila.'},
      last:{west:'Den passar i ena hörnet. Leta efter {kvar} till på marken.',east:'Den kan hålla ena hörnet! Hittar du {kvar} till på marken?'},
      ready:{west:'Snart kan jag läsa i lugn och ro. Får jag stenarna?',east:'Nu får jag dansa i stället för tältet! Får jag stenarna?'}
    },
    friend:{
      start:{west:'Ser du hur tältduken buktar? {vem} behöver {kvar}.',east:'Tältduken klappar i takt! {vem} behöver {kvar}.',host:'Vi får hålla kvar tälten! {vem} behöver {kvar}.'},
      last:{west:'Den första stenen ser tung ut. {vem} behöver {kvar} till.',east:'Flapp, flapp! {vem} behöver {kvar} till.',host:'Ett hörn kvar att rädda! {vem} behöver {kvar} till.'},
      ready:{west:'Ge stenarna till {vem}. Undrar om tältet blir tyst nu.',east:'Två stenar, två trumslag! Ge stenarna till {vem}.',host:'Båda stenarna är med! Ta dem till {vem}.'}
    }
  }
};
function islandDeliveryReply(actor,offer,p){
  if(islandOldVoices||offer.slot!==0)return;
  const role=actor===offer.actor?'giver':'friend',lines=islandDeliveryLines[offer.kind]?.[role];
  const line=lines&&islandStoryPick(lines,actor,p);
  if(!line)return;
  const text=line.replace('{vem}',islandVoices[offer.actor].name).replace('{kvar}',islandStoryAmount(p));
  return role==='friend'&&p.left?text+' '+p.where:text;
}

// Phase 8C. Resolve the next action from live supplies and sites on demand.
// Directions stand alone on the HUD. Residents add their own observation.
const islandRecipes={rod:{wood:2},net:{wood:1,stone:1}};
const islandAdventure={
  gather:['Plocka upp {antal} från marken.','Jag räknar åt oss!','Jag såg något i gräset.','Ett steg, två steg, böj på knäna!'],
  fire:['Bygg brasan vid eldstaden på torget.','Nu har vi allt!','Jag undrar hur högt gnistorna når.','Dags för sprak och knaster!'],
  rod:['Bygg ett fiskespö vid bänken i verkstaden på torget.','Alla delar är på plats!','Vilken gren böjer sig bäst?','Snart blir det napp!'],
  net:['Bygg en håv vid bänken i verkstaden på torget.','Nu har vi delarna!','Tänk så lätt en vinge är.','Snart kan vi dansa med fjärilar!'],
  fish:['Kasta med spöet där fisken simmar i ån norr om torget.','Vi har fisk i ån!','Såg du ringarna på vattnet?','Plums! Det var visst min fot.'],
  fossil:['Gräv med spaden i en spricka i marken.','Vi kan hitta spår från förr!','Vad gömmer sig där nere?','Knack, knack! Är någon hemma?'],
  dig:['Gräv en grop i gräset med spaden.','Här finns plats för fler blommor.','Jag undrar om det finns maskar här.','Jag stampar jorden mjuk!'],
  sow:['Så ett frö i gropen.','Nu kan vi börja odla.','Vilken färg tror du det blir?','Jag kan sjunga för fröet!'],
  grow:['Vattna fröet med kannan.','Snart blommar det på ön!','Ser du den lilla grodden?','Dropp, dropp! Jag håller takten.'],
  bought:['Gå ut ur verkstaden.','Tack för besöket!','Vad valde du?','Jag vill höra vad du hittade!'],
  shop:['Gå till Öboden i verkstaden och köp något till ditt tält.','Dags att göra det hemtrevligt!','Jag gillar att ha lite grönt vid sängen.','Jag skulle välja något att trumma på!'],
  tree:['Ta yxan och hugg ner trädet med gult band.','Vi gör plats för ett nytt träd.','Jag vill räkna ringarna i stubben.','Hör du hur det knarrar?'],
  seed:['Plantera ett frö där trädet stod.','Ett nytt träd för hela byn!','Tänk så liten en skog börjar.','Här ska fåglarna sjunga!'],
  rock:['Slå sönder stenblocket med hackan.','Vi behöver en väg förbi.','Vad finns på andra sidan?','Jag vill höra ekot!'],
  bug:['Fånga en fjäril på ängen med håven.','En liten gäst till torget!','Hur många färger ser du på vingarna?','Följ den där dansen!']
};
function islandNextAction(job,bag,hints,missing){
  let key=job.kind,amount='';
  const recipe=islandRecipes[job.tool];
  const cost=key==='fire'?job.cost:recipe&&!hints.owns(job.tool)?recipe:null;
  if(cost){
    const parts=[];
    for(const kind in cost){
      const left=recipe?cost[kind]-(bag[kind]||0):missing(job,kind);
      if(left>0)parts.push(islandStoryAmount({kind,left}));
    }
    key=parts.length?'gather':recipe?job.tool:'fire';
    amount=parts.join(' och ');
  }else if(['sow','grow','seed'].includes(key)&&hints.site)key=hints.site(key);
  if(key==='shop'&&hints.shopped?.())key='bought';
  const row=islandAdventure[key];
  if(row)return {key,tip:row[0].replace('{antal}',amount),say:actor=>row[{host:1,west:2,east:3}[actor]]};
}
const islandWishLines={
  apple:['Jag har smort pajformen.','Får jag äpplena till pajen?'],
  shell:['Jag har ett öra ledigt!','Får jag snäckorna?'],
  fish:['Jag har övat på en sång.','Får jag se fisken?'],
  fossil:['Tänk att det låg där så länge!','Får jag se fossilet?'],
  bug:[{west:'Jag har börjat räkna prickarna.',east:'Jag övar på fjärilsdansen!'},'Får jag se fjärilarna?'],
  grow:['Jag vill se vilken färg det blev.','Vill du visa mig blomman?'],
  seed:['Tänk när trädet blir stort!','Vill du visa mig var du planterade?'],
  rock:[{west:'Vad fanns under stenen?',east:'Nu får mina tår plats!'},'Vill du visa mig vad du gjorde?']
};
function islandWishIntro(offer){
  const intro=islandWishLines[offer.kind][0];
  return typeof intro==='string'?intro:intro[offer.actor];
}
function islandWishReply(actor,offer,p,next){
  const own=actor===offer.actor,name=islandVoices[offer.actor].name;
  if(!p.left)return own?islandWishLines[p.kind][1]:
    (actor==='host'?'Då är vi klara! ':actor==='west'?'Jag är också nyfiken! ':'Hurra! ')+(offer.slot?'Visa '+name+' vad du har gjort!':'Ge '+({apple:'äpplena',shell:'snäckorna'})[p.kind]+' till '+name+'!');
  if(islandStoryNouns[p.kind]){
    const amount=islandStoryAmount(p)+(p.have?' till':'');
    const verb={apple:'Plocka',shell:'Hämta',bug:'Fånga'}[p.kind];
    const start=actor==='host'?name+' väntar på ':actor==='west'?'Jag tror att '+name+' saknar ':name+' vill ha ';
    return (own?verb+' '+amount+' åt mig!':start+amount+'.')+' '+p.where;
  }
  return (own?'':next.say(actor)+' ')+next.tip+(own?'':' Visa sedan '+name+'!');
}
