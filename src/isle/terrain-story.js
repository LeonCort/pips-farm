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
