// Phase 7C. Rehearse a compiled copy with disposable state, never the player's save.
'use strict';
function islandRehearse({pack:d,sample}){
  const wallet={day:1,coins:0},bag={},t=islandTale(wallet,bag,new Set(),sample);
  const g=d.event;
  if(g){
    const host=()=>t.gathering('host',g.season);
    const start=host();
    if(start?.lines[0]!==g.invite||start.lines[1]!==g.hint)return false;
    bag[g.item]=1;
    if(host()?.lines[1]!==g.found)return false;
    delete bag[g.item];
    t.settle(start,g.season);
    wallet.day++;
    if(host()?.lines[0]!==g.hint)return false;
    bag[g.item]=1;
    const finish=host();
    if(!finish?.ready||finish.lines[0]!==g.finish)return false;
    t.settle(finish,g.season);
    wallet.day++;
    return !host()&&bag[g.item]===1&&t.chat(g.friend)===g.memory;
  }
  for(const job of sample.steps){
    if(t.stage()!==job)return false;
    if(job.id==='work'){
      for(let n=0;n<d.count;n++){
        bag[d.item]=n;
        if(t.ready()||t.advance())return false;
        for(const who of Object.keys(d.replies)){
          const card=islandConversation(t,who,{wallet,leadScene:()=>islandDraftScene(t,job)});
          const phase=n===0?'start':n===d.count-1?'last':'partial';
          const line=(d.phases?.[phase]?.[who]??d.replies[who]).replace('{kvar}',islandStoryAmount({kind:d.item,left:d.count-n}));
          if(!card.lines.includes(line))return false;
        }
      }
      bag[d.item]=d.count;
      if(!t.ready())return false;
    }
    if(!t.advance(job)||t.advance(job))return false;
  }
  return t.stage().id==='free'&&wallet.coins===(d.pay||0)&&(!d.item||bag[d.item]===0);
}

// The editor holds typed controls even when fields are incomplete. Keep field
// references only for this render. The compiler remains authoritative for import.
const islandDraftPhases={
  start:{label:'Inget hittat än',min:1,have:()=>0},
  partial:{label:'En bit på väg',min:3,have:()=>1},
  last:{label:'Ett kvar',min:2,have:n=>n-1}
};
function islandDraftNotes(d,people,stages){
  const errors=[],tips=[],seen=new Map();
  function inspect(obj,key,step,label,actor,goal=false){
    const add=(message,blocking=false)=>(blocking?errors:tips).push({obj,key,step,label,message});
    const line=obj[key].replace(/[ \t]*[\r\n]+[ \t]*/g,' ');
    if(!line.trim())return add('Fyll i texten.',true);
    if(/[<>&\[\]\x00-\x1f]/.test(line)||line.length>(key==='title'?48:140))return add('Kontrollera längd och specialtecken.',true);
    if(key==='title')return;
    const phase=Object.keys(islandDraftPhases).find(k=>d.phases?.[k]===obj);
    if(obj===d.replies||phase){
      if(!line.includes('{kvar}')||/[{}]/.test(line.replace('{kvar}','')))return add('Använd {kvar} exakt en gång.',true);
      if(phase&&d.count<islandDraftPhases[phase].min)add('Visas inte med detta antal. Texten finns kvar.');
      if(phase==='start'&&/\{kvar\} till\s*([.!?]|$)/i.test(line))add('Pip har inte hittat något än. Behövs ”till”?');
    }else if(line.includes('{kvar}'))add('Bara ledtrådar till personer kan använda {kvar}.');
    const words=line.toLowerCase().replace(/[^a-zåäö0-9]+/g,' ').trim();
    if(words&&seen.has(words))add('Samma ord som i '+seen.get(words)+'. Ge repliken en egen vinkel?');
    else seen.set(words,label);
    if(words==='hej pip')add('Vill du byta ut exempelrepliken?');
    if(actor){
      const name=Object.values(people).find(n=>words.startsWith('jag heter '+n.toLowerCase()+' ')||words==='jag heter '+n.toLowerCase());
      if(name&&name!==people[actor])add('Det är '+people[actor]+' som talar. Stämmer namnet?');
      if(/\bkvack\b/.test(words)&&actor!=='east')add('Kvack brukar höra till Tage. Passar det här?');
    }
    const numbers={en:1,ett:1,två:2,tre:3,fyra:4,fem:5,sex:6,sju:7,åtta:8,nio:9,tio:10};
    const tokens=words.split(' ');
    if(d.event&&key!=='memory'&&['apple','wood','stone','shell'].some(k=>k!==d.event.item&&islandStoryNouns[k].some(noun=>tokens.includes(noun))))
      add('Festens fynd är '+islandStoryNouns[d.event.item][0]+'. Stämmer texten?');
    for(let i=1;i<tokens.length;i++){
      const n=numbers[tokens[i-1]]??Number(tokens[i-1]);
      if(!Number.isInteger(n))continue;
      if(goal&&Number.isInteger(d.count)&&['apple','wood','stone','shell'].some(k=>islandStoryNouns[k].includes(tokens[i])&&(k!==d.item||n!==d.count))){
        add('Målet är '+islandStoryAmount({kind:d.item,left:d.count})+'. Stämmer texten?');break;
      }
      if(tokens[i]==='mynt'&&Number.isInteger(d.pay)&&n!==d.pay){add('Slutbelöningen är '+d.pay+' mynt. Stämmer texten?');break}
    }
  }
  inspect(d,'title',0,'Titel');
  if(d.event){
    const g=d.event;
    ['invite','hint','found','finish','memory'].forEach((k,i)=>inspect(g,k,i,stages[i],i===4?g.friend:'host'));
  }else d.cards.forEach((card,i)=>{
    const step=i+Number(d.type==='quest'&&i>=d.after);
    card.lines.forEach((_,j)=>inspect(card.lines,j,step,people[card.actor]+' · samtal '+(i+1)+', replik '+(j+1),card.actor,i===d.after-1||i===d.after));
    if(i===d.after-1){
      for(const [key,label,min,max] of [['count','Antal',1,islandDraftLimit(d.item)],['pay','Slutbelöning',0,50]]){
        if(!Number.isInteger(d[key])||d[key]<min||d[key]>max)errors.push({obj:d,key,step:d.after,label,message:'Välj ett heltal mellan '+min+' och '+max+'.'});
      }
      inspect(d,'tip',d.after,'Vägledning',null,true);
      for(const who in people)inspect(d.replies,who,d.after,'Ledtråd · '+people[who],who);
      for(const [phase,{label}] of Object.entries(islandDraftPhases)){
        const row=d.phases?.[phase];
        for(const who in people)if(row?.[who]?.trim())inspect(row,who,d.after,people[who]+' · '+label,who);
      }
    }
  });
  return {errors,tips};
}
