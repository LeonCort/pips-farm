// Phase 7B. Compile only known data fields, never executable story source.
// Each playtest owns its steps, voices and optional seasonal gathering.
function islandDraftLimit(kind){return kind==='shell'?4:5;}
function islandDraftScene(tale,job){
  return [tale.have(job)+'/'+job.count+' '+job.kind,'>',job.target||'fire'];
}
function islandDraft(data){
  const check=(ok,message)=>{if(!ok)throw Error(message);};
  const text=(s,n=140)=>{
    if(typeof s==='string')s=s.replace(/[ \t]*[\r\n]+[ \t]*/g,' ');
    check(typeof s==='string'&&s.trim()&&s.length<=n&&!/[<>&\[\]\x00-\x1f]/.test(s),
      'Skriv 1–'+n+' tecken utan taggar, hakparenteser eller &.');
    return s.trim();
  };
  const pick=(v,list)=>{check(list.includes(v),'Okänt val.');return v;};
  const person=v=>pick(v,['west','east','host']);
  const item=v=>pick(v,['apple','shell','stone','wood']);
  const number=(v,min,max)=>{check(Number.isInteger(v)&&v>=min&&v<=max,'Välj ett heltal mellan '+min+' och '+max+'.');return v;};
  const phases=data?.phases;
  check(data?.version===1||(data?.version===2&&data.type==='quest'&&phases),'Okänd filversion.');
  const pack={version:1,title:text(data.title,48),type:pick(data.type,['talk','quest','event'])};
  const sample={draft:true,steps:[],rules:[]};
  if(pack.type==='event'){
    const g=data.event;
    check(g,'Händelsen saknas.');
    const row={id:'draftFest',season:pick(g.season,['summer','autumn','winter','spring']),item:item(g.item),friend:pick(g.friend,['west','east'])};
    for(const k of ['invite','hint','found','finish','memory'])row[k]=text(g[k]);
    pack.event=row;
    sample.gatherings=true;
    sample.fairs=[row];
    sample.voices={...islandVoices};
    const voice=islandVoices[row.friend];
    sample.voices[row.friend]={...voice,memories:{...voice.memories,[row.id]:row.memory}};
  }else{
    check(Array.isArray(data.cards)&&data.cards.length>=1&&data.cards.length<=12,'Använd 1–12 samtal.');
    pack.cards=data.cards.map(c=>{
      check(Array.isArray(c?.lines)&&c.lines.length>=1&&c.lines.length<=5,'Använd 1–5 repliker per samtal.');
      return {actor:person(c.actor),mood:pick(c.mood,['happy','curious','proud','excited','calm','grateful']),lines:c.lines.map(s=>text(s))};
    });
    const steps=sample.steps;
    for(const [i,c] of pack.cards.entries()){
      const name=islandVoices[c.actor].name;
      steps.push({key:'draft.talk'+i,id:'speak',actor:c.actor,lines:c.lines,tip:'Prata med '+name+'.',
        scene:pack.cards[i+1]? [pack.cards[i+1].actor]:[],direction:{mode:'casual',moods:c.lines.map(()=>c.mood)}});
    }
    if(pack.type==='quest'){
      const at=pack.after=number(data.after,1,steps.length-1);
      const kind=pack.item=item(data.item),count=pack.count=number(data.count,1,islandDraftLimit(kind));
      const tip=pack.tip=text(data.tip),target=steps[at].actor;
      pack.replies={};
      const actors=['west','east','host'];
      function reply(value){
        const line=text(value);
        check(line.includes('{kvar}')&&!/[{}]/.test(line.replace('{kvar}','')),'Använd {kvar} en gång i varje ledtråd.');
        return line;
      }
      for(const who of actors)pack.replies[who]=reply(data.replies?.[who]);
      // Older editors must reject a draft containing variations instead of
      // silently dropping them on autosave. Empty overrides retain v1.
      if(phases!==undefined){
        const group=o=>check(o&&typeof o==='object'&&!Array.isArray(o),'Ogiltig grupp med ledtrådar.');
        group(phases);
        for(const [phase,row] of Object.entries(phases)){
          pick(phase,['start','partial','last']);group(row);
          for(const [who,value] of Object.entries(row)){
            person(who);
            if(typeof value==='string'&&!value.trim())continue;
            pack.version=2;
            ((pack.phases??={})[phase]??={})[who]=reply(value);
          }
        }
      }
      pack.pay=number(data.pay,0,50);
      steps[at-1].scene=[count+' '+kind,'>',target];
      steps[at].take={[kind]:count};
      if(pack.pay)steps[steps.length-1].pay=pack.pay;
      steps.splice(at,0,{id:'work',key:'draft.collect',kind,count,tip,target,source:'inventory',replies:{...pack.phases,any:pack.replies}});
    }
  }
  return {pack,sample};
}
function islandDraftFromLink(hash){
  try{
    if(hash.length>80000)throw Error('För stor fil.');
    return islandDraft(JSON.parse(decodeURIComponent(hash.slice(1)))).sample;
  }catch(e){
    // A bad practice link must never look like the ordinary opening chapter.
    const dialog=document.createElement('dialog');
    dialog.lang='sv';
    dialog.style.cssText='display:block!important;visibility:visible!important;pointer-events:auto!important;box-sizing:border-box;position:fixed;inset:0;margin:auto;padding:24px;width:min(90vw,420px);height:fit-content;background:#fff9e9;color:#243f36;border:none;border-radius:20px;font:18px/1.5 system-ui';
    dialog.innerHTML='<h2>Utkastet kunde inte öppnas</h2><p>Länken är skadad eller ofullständig.</p><a href="tools/dialogue/editor.html">Tillbaka till Berättarverkstan</a>';
    dialog.oncancel=event=>event.preventDefault();
    document.body.append(dialog);dialog.showModal();
    return {draft:true,steps:[],rules:[]};
  }
}
