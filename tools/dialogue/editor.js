// Phase 7B. Local writing desk. Only a validated snapshot crosses into practice.
'use strict';
(()=>{
const $=id=>document.getElementById(id),key='pips-studio-v1',art={};
islandDayArt(art,{});
const people={west:'Rut',east:'Tage',host:'Borgmästaren'},items={apple:'Äpple',shell:'Snäcka',wood:'Gren',stone:'Sten'};
const seasons={summer:'Sommar',spring:'Vår',autumn:'Höst',winter:'Vinter'};
const moods={happy:'Glad',curious:'Nyfiken',proud:'Stolt',excited:'Ivrig',calm:'Lugn',grateful:'Tacksam'};
const stages=['Inbjudan','Ledtråd','Redan hittat','Visa fyndet','Minne'];
function template(type){
  const base={version:1,type};
  if(type==='event')return {...base,title:'Sommarkonserten',event:{...islandGatherings.find(g=>g.season==='summer')}};
  if(type==='talk')return {...base,title:'Välkommen',cards:[{actor:'host',mood:'proud',lines:islandChapters({owns:()=>false})[1][0].lines.slice(0,2)}]};
  const cards=islandQuestSamples.picnic.steps.filter(s=>s.id==='speak').map(s=>({actor:s.actor,mood:islandDirections[s.key].moods[0],lines:s.lines.slice()}));
  return {...base,title:'Picknick på torget',cards,after:1,item:'apple',count:2,pay:6,tip:islandQuestSamples.picnic.steps[1].tip,
    replies:{west:'Jag har mjöl och smör. Jag saknar {kvar}!',east:'Jag sjunger medan du plockar! Rut behöver {kvar}.',host:'Plocka {kvar} för Ruts paj!'}};
}
let drafts=[],index=0,step=0,have=0,compiled;
// Separate records preserve the last valid revision of an unfinished draft.
// Keep older or unreadable records intact. Never rewrite another tab's changes.
const prefix=key+':',records=new WeakMap();
let warning='';
function read(raw,id){
  try{
    const pack=islandDraft(JSON.parse(raw)).pack;
    drafts.push(pack);records.set(pack,{id,raw});
  }catch{warning='Ett oläsbart utkast lämnades orört. ';}
}
try{
  for(const id of Object.keys(localStorage).filter(k=>k.startsWith(prefix)).sort()){
    read(localStorage.getItem(id),id);
  }
  const old=JSON.parse(localStorage.getItem(key));
  if(Array.isArray(old))old.forEach((value,i)=>{
    const id=prefix+'old-'+i;
    if(localStorage.getItem(id)===null&&!localStorage.getItem('deleted-'+id)){
      try{
        const pack=islandDraft(value).pack;
        drafts.push(pack);records.set(pack,{id,raw:null});
      }catch{warning='Ett oläsbart utkast lämnades orört. ';}
    }
  });
}catch{warning='Kunde inte läsa alla utkast. ';}
if(!drafts.length)drafts.push(template('quest'));
function save(d,pack){
  let record=records.get(d);
  const raw=JSON.stringify(pack);
  if(record&&record.raw===raw)return;
  if(record&&localStorage.getItem(record.id)!==record.raw){
    warning='Ändrat i en annan flik. Din version sparades separat. ';
    record=null;
  }
  const id=record?.id||prefix+Date.now()+'-'+Math.random().toString(36).slice(2);
  localStorage.setItem(id,raw);
  records.set(d,{id,raw});
}
const current=()=>drafts[index];
function node(parent,tag,text){
  const n=document.createElement(tag);
  if(text!==undefined)n.textContent=text;
  parent.append(n);return n;
}
function button(parent,text,fn,disabled=false){
  const b=node(parent,'button',text);b.disabled=disabled;b.onclick=fn;return b;
}
function options(n,list,value){
  n.replaceChildren();
  for(const [id,title] of Object.entries(list))n.add(new Option(title,id));
  n.value=String(value);
}
const controls=new WeakMap();
function field(parent,title,obj,k,list){
  const label=node(parent,'label',title);
  const input=node(label,list&&typeof list==='object'?'select':list==='number'?'input':'textarea');
  if(!controls.has(obj))controls.set(obj,new Map());
  controls.get(obj).set(k,input);
  if(input.tagName==='SELECT')options(input,list,obj[k]);
  else{
    if(list==='number'){input.type='number';input.min=k==='pay'?0:1;input.max=k==='pay'?50:islandDraftLimit(obj.item);}
    else input.maxLength=140;
    input.value=obj[k]??'';
  }
  input.oninput=()=>{
    obj[k]=list==='number'?input.valueAsNumber:input.value;
    if(k==='item'&&obj.type==='quest'){
      const amount=parent.querySelector('input[type=number]');
      amount.max=islandDraftLimit(obj.item);
    }
    if(k==='actor')timeline();
    preview();
  };
}
function timeline(){
  const d=current(),box=$('steps');box.replaceChildren();
  const names=d.cards?d.cards.map(c=>people[c.actor]):stages.slice();
  if(d.type==='quest')names.splice(d.after,0,'Samla fynd');
  names.forEach((name,i)=>{
    const b=button(box,(i+1)+' · '+name,()=>{step=i;draw();$('steps').children[i].focus()});
    b.setAttribute('aria-current',String(i===step));
  });
}
function draw(){
  const d=current(),box=$('fields');
  options($('library'),drafts.map(x=>x.title),index);
  $('title').value=d.title;$('delete').disabled=drafts.length===1;
  $('add').hidden=!d.cards;$('add').disabled=d.cards?.length>=12;
  timeline();box.replaceChildren();$('progress').replaceChildren();
  if(d.type==='event'){
    const g=d.event;
    node(box,'h3','Årstidsfest');
    const row=node(box,'div');row.className='row';
    field(row,'Årstid',g,'season',seasons);field(row,'Fynd',g,'item',items);
    field(box,'Vem minns festen?',g,'friend',{west:'Rut',east:'Tage'});
    ['invite','hint','found','finish','memory'].forEach((k,i)=>{
      field(box,stages[i],g,k);
      box.lastChild.lastChild.onfocus=()=>{step=i;timeline();preview()};
    });
  }else if(d.type==='quest'&&step===d.after){
    node(box,'h3','Samla och lämna');
    const order=Object.fromEntries(d.cards.slice(0,-1).map((c,i)=>[i+1,'Efter samtal '+(i+1)+' · '+people[c.actor]]));
    field(box,'Placering',d,'after',order);
    box.lastChild.lastChild.oninput=e=>{step=d.after=+e.target.value;draw()};
    const row=node(box,'div');row.className='row';
    field(row,'Fynd',d,'item',items);field(row,'Antal',d,'count','number');field(row,'Slutbelöning · mynt',d,'pay','number');
    node(box,'p','Fynden går till '+people[d.cards[d.after].actor]+'. Kontrollera antal, namn och belöning i replikerna.');
    field(box,'Vägledning',d,'tip');
    node(box,'p','Skriv {kvar} för antal och sak, till exempel ”2 äpplen”.');
    for(const who in people)field(box,people[who],d.replies,who);
    node(box,'p','Variera ledtrådarna om du vill. Tomma rutor använder personens vanliga ledtråd.');
    d.phases??={};
    for(const [phase,rule] of Object.entries(islandDraftPhases)){
      const row=d.phases[phase]??={},panel=node(box,'details');
      panel.dataset.phase=phase;
      node(panel,'summary',rule.label);
      for(const who in people){
        field(panel,people[who],row,who);
        controls.get(row).get(who).onfocus=()=>{
          if(d.count>=rule.min){have=rule.have(d.count);preview()}
        };
      }
    }
    const label=node($('progress'),'label','I väskan'),range=node(label,'input');
    range.type='range';range.min=0;range.id='have';
    range.oninput=()=>{have=+range.value;preview()};
  }else{
    const i=step-(d.type==='quest'&&step>d.after?1:0),c=d.cards[i];
    node(box,'h3','Samtal '+(i+1));
    const row=node(box,'div');row.className='row';
    field(row,'Talare',c,'actor',people);field(row,'Känsla',c,'mood',moods);
    c.lines.forEach((line,j)=>{
      field(box,'Replik '+(j+1),c.lines,j);
      if(c.lines.length>1)button(box,'Ta bort replik '+(j+1),()=>{c.lines.splice(j,1);draw()});
    });
    button(box,'+ Replik',()=>{c.lines.push('Hej, Pip!');draw()},c.lines.length>=5);
    node(box,'p','Pip ersätts med spelarens namn. Skriv en tanke per replik.');
    const actions=node(box,'div');actions.className='row';
    for(const delta of [-1,1]){
      const j=i+delta;
      button(actions,delta<0?'Flytta upp':'Flytta ned',()=>{
        [d.cards[i],d.cards[j]]=[d.cards[j],c];
        step=j+(d.type==='quest'&&j>=d.after?1:0);draw();
      },!d.cards[j]);
    }
    button(actions,'Ta bort samtal',()=>{
      d.cards.splice(i,1);
      if(d.type==='quest')d.after=Math.min(d.after,d.cards.length-1);
      step=0;draw();
    },d.cards.length<=(d.type==='quest'?2:1));
  }
  preview();
}
function checklist({errors,tips}){
  const box=$('notes'),panel=$('checks');
  panel.querySelector('summary').textContent='Textkontroll · '+(errors.length||tips.length?
    errors.length+' fel · '+tips.length+' skrivtips':'Inga fel eller skrivtips');
  panel.classList.toggle('blocked',!!errors.length);
  box.replaceChildren();
  for(const [list,title] of [[errors,'Åtgärda före provspelning'],[tips,'Skrivtips · du väljer själv']]){
    if(!list.length)continue;
    node(box,'h3',title);
    for(const {obj,key,step:i,label,message} of list){
      if(!obj){node(box,'p',message);continue}
      button(box,label+' — '+message,()=>{
        step=i;draw();
        const field=key==='title'?$('title'):controls.get(obj).get(key);
        const panel=field.closest('details');
        if(panel)panel.open=true;
        field.focus();field.scrollIntoView({block:'center'});
      });
    }
  }
}
function preview(){
  const box=$('result');box.replaceChildren();$('play').removeAttribute('href');$('export').disabled=true;
  const d=current();
  for(const panel of $('fields').querySelectorAll('details[data-phase]')){
    const phase=panel.dataset.phase,rule=islandDraftPhases[phase];
    const used=Object.values(d.phases[phase]).filter(s=>s.trim()).length;
    panel.firstChild.textContent=rule.label+' · '+used+' av 3'+(d.count<rule.min?' · Kräver minst '+rule.min+' fynd':'');
  }
  const notes=islandDraftNotes(d,people,stages);
  try{
    compiled=islandDraft(d);
    if(!islandRehearse(compiled))throw Error('Förloppet gick inte att spela klart.');
    checklist(notes);
    const {pack,sample}=compiled,g=pack.event,season=g?.season||'summer';
    const wallet={lesson:1,day:2},bag={},t=islandTale(wallet,bag,new Set(),sample);
    function show(job){
      const card=dayCard(job),h=node(box,'h3');
      h.innerHTML='<svg aria-hidden="true" viewBox="-3 -3 62 62" fill="none" stroke="#573d2e" stroke-width="3">'+art[job.actor]+'</svg>';
      h.append(card.speaker);
      for(const line of card.lines)node(box,'p',line);
      if(job.pay)node(box,'small','+ '+job.pay+' mynt');
    }
    if(g){
      node(box,'p','Börja hos borgmästaren på torget.');
      if(step===1||step===3)t.state.gathering=g.id;
      if(step===2||step===3)bag[g.item]=1;
      if(step===4){
        t.state.receipts.push(g.id);t.state.earnedDay={[g.id]:1};
        show({actor:g.friend,lines:[t.chat(g.friend)]});
      }else show(t.gathering('host',season));
    }else{
      t.state.step=step;
      if(t.stage().id==='work'){
        const slider=$('have');slider.max=pack.count;slider.value=Math.min(have,pack.count);
        bag[pack.item]=+slider.value;
        slider.parentNode.firstChild.data='I väskan · '+slider.value+' / '+pack.count;
        if(t.ready()){t.advance();show(t.stage());}
        else{
          const scene=islandDraftScene(t,t.stage());
          const summary=node(box,'h3');
          summary.dataset.item=pack.item;
          summary.innerHTML='<svg aria-hidden="true" viewBox="-3 -3 62 62" fill="none" stroke="#573d2e" stroke-width="3">'+art[pack.item]+'</svg>';
          summary.append(scene[0].split(' ')[0]+' → '+people[scene[2]]);
          const phase=t.progress(t.stage()).phase;
          node(box,'p',islandDraftPhases[phase].label);
          for(const who in people){
            show(islandConversation(t,who,{wallet,season,leadScene:()=>scene}));
            if(pack.phases)node(box,'small',pack.phases[phase]?.[who]?'Egen ledtråd':'Vanlig ledtråd');
          }
        }
      }else show(t.stage());
    }
    const url=new URL('../../isle.html',location.href);
    url.search='terrain=northwest&brook=1&mill=1&quality=ultra&nolog=1&start=home&practice=1&projection=stable&opening=landing&days=1&quest=draft&season='+season;
    url.hash=encodeURIComponent(JSON.stringify(pack));
    if(url.hash.length>80000)throw Error('Länken är för lång. Korta texten.');
    $('play').href=url.href;$('export').disabled=false;
    try{
      save(d,pack);
      $('status').textContent=warning+'Sparat lokalt';
    }catch{$('status').textContent='Ej sparat. Exportera en kopia.'}
  }catch(e){
    if(!notes.errors.length)notes.errors.push({message:e.message});
    checklist(notes);
    node(box,'p',e.message).className='error';$('status').textContent='Ändringarna är inte sparade';
  }
}
function jump(id){
  const button=$(id);
  button.scrollIntoView({block:'start'});
  button.focus({preventScroll:true});
}
$('previewJump').onclick=()=>jump('editJump');
$('editJump').onclick=()=>jump('previewJump');
function select(i){index=i;step=have=0;draw()}
function insert(pack){drafts.push(pack);select(drafts.length-1)}
$('library').onchange=e=>select(+e.target.value);
$('title').oninput=e=>{current().title=e.target.value;$('library').selectedOptions[0].text=e.target.value;preview()};
$('create').onclick=()=>insert(template($('kind').value));
$('copy').onclick=()=>insert({...structuredClone(current()),title:current().title.slice(0,39)+' · kopia'});
$('delete').onclick=()=>{if(confirm('Ta bort utkastet?')){const record=records.get(current());
    try{
      if(record&&localStorage.getItem(record.id)===record.raw){
        if(record.id.startsWith(prefix+'old-'))localStorage.setItem('deleted-'+record.id,'1');
        localStorage.removeItem(record.id);
      }
    }catch{$('status').textContent='Kunde inte ta bort utkastet.';return}
    drafts.splice(index,1);select(0)}};
$('add').onclick=()=>{const d=current();d.cards.push({actor:'west',mood:'happy',lines:['Hej, Pip!']});step=d.cards.length-1+Number(d.type==='quest');draw()};
$('export').onclick=()=>{
  const link=document.createElement('a');
  link.href=URL.createObjectURL(new Blob([JSON.stringify(compiled.pack,null,2)],{type:'application/json'}));
  link.download='pips-'+compiled.pack.type+'.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000);
};
$('load').onclick=()=>$('file').click();
$('file').onchange=async e=>{
  const file=e.target.files[0];if(!file)return;
  try{
    if(file.size>64000)throw Error('Filen är för stor.');
    insert(islandDraft(JSON.parse(await file.text())).pack);
  }catch(err){$('status').textContent='Importen avbröts: '+err.message}
  e.target.value='';
};
draw();
})();
