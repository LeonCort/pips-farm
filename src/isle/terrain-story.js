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
      last:{west:'Den passar i ena hörnet. Leta efter {kvar} till på marken.',east:'Ena hörnet står still! Hittar du {kvar} till på marken?'},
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
