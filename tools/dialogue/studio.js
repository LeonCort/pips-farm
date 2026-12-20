// Phase 7A. Rebuild isolated visits from a shareable snapshot, never a save.
'use strict';
(()=>{
const el=id=>document.getElementById(id),form=el('settings'),art={};
islandDayArt(art,{});
const controls=[...form.querySelectorAll('input,select')];
let visit;
const limits={apples:islandSupperCount,five:5,picnic:islandQuestSamples.picnic.steps[1].count,favour:islandFavours[0][0].count};
function setup(){
  const scene=el('scene').value;
  el('amount').hidden=!limits[scene];
  el('event').hidden=scene!=='season';
  el('have').max=limits[scene]||3;
  el('season').disabled=scene!=='season';
}
function restore(){
  form.reset();
  const query=new URLSearchParams(location.hash.slice(1));
  visit=Math.min(50,Math.max(1,parseInt(query.get('visit'),10)||1));
  for(const input of controls){
    const v=query.get(input.id);
    if(v!==null&&(!input.options||[...input.options].some(o=>o.value===v)))input.value=v;
    if(input.id==='scene')setup();
  }
  render();
}
function simulate(who,s){
  const late=['season','free','favour'].includes(s.scene);
  const wallet={day:5,lesson:late?4:1,coins:0},bag={apple:limits[s.scene]?+s.have:0};
  const sample=s.scene==='picnic'?islandQuestSamples.picnic:late&&s.scene!=='season'?{steps:[],rules:[]}:null;
  const t=islandTale(wallet,bag,new Set(),sample);
  const g=islandGatherings.find(row=>row.season===s.season);
  const state=t.state;
  if(late){
    // Leave an unpinned offer so the ordinary morning stays in free play.
    state.offers=[{slot:0,actor:'west',kind:'apple',pay:4,count:limits.favour,done:false}];
    if(s.scene==='favour')state.pin=0;
  }else if(sample){
    state.step=1;
    if(t.ready())t.advance();
  }else{
    t.load({key:({walk:'dinner',welcome:'welcome'})[s.scene]||'apples'});
    if(s.scene==='five')t.stage().count=5;
    if(t.ready())t.advance();
  }
  if(s.memory!=='none')state.receipts.push(s.memory);
  if(s.scene==='season'){
    if(['found','finish'].includes(s.stage))bag[g.item]=1;
    else bag[g.item]=0;
    if(['hint','finish'].includes(s.stage))state.gathering=g.id;
    if(s.stage==='later')state.receipts.push(g.id);
  }
  state.earnedDay=Object.fromEntries(state.receipts.map(id=>[id,4]));
  const context={wallet,season:s.season,homeless:s.scene==='welcome'&&who!=='host',
    rain:s.weather==='rain',evening:s.time==='evening',leadScene:()=>[],favourScene:()=>[],toolHint:()=>'',
    guidance:()=>t.stage().id==='favour'&&t.offerReady(state.offers[0])?islandHandoffHint(state.offers[0]):t.stage().tip,offer:s.scene==='favour'?t.offerFor(who):null};
  let job;
  for(let i=0;i<visit;i++){
    job=islandConversation(t,who,context);
    if(job.gathering)t.settle(job,s.season);
  }
  const id=job.opening;
  const reason=job.gathering?'Årstidsfest':job.claim?'Önskan':!job.tipOnly?'Berättelse':
    state.receipts.includes(id)?'Minne':id==='rain'?'Regn':id==='evening'?'Kväll':'Småprat';
  return {reason,card:dayCard(job)};
}
function render(){
  const s=Object.fromEntries(controls.map(c=>[c.id,c.value]));
  morningName=s.name.replace(/[^\p{L}\p{M} ’'-]/gu,'').trim()||'Pip';
  el('count').textContent=s.have+' / '+el('have').max;
  el('title').textContent='Besök '+visit+' · Tre röster';
  el('note').textContent=({five:'Testscenario med fem äpplen. I spelet behövs tre.',season:'Borgmästaren bjuder in. Välj Dagen efter för att höra ett minne.',favour:'Rut ger en önskan. De andra hjälper till med ledtrådar.',welcome:'Berättelsen går före småprat.'})[s.scene]||'Ett nytt minne går före regn, kväll och vanligt småprat.';
  if(s.scene==='season'&&s.stage==='later'){
    const friend=islandVoices[islandGatherings.find(g=>g.season===s.season).friend].name;
    el('note').textContent=friend+' minns festen en gång.'+(s.memory==='none'?'':' Äldre minnen kan komma först.');
  }
  const summary=['weather','time','memory','name'].map(id=>id==='name'?morningName:el(id).selectedOptions[0].text);
  el('toggle').textContent=summary.join(' · ')+(el('toggle').ariaExpanded==='true'?'  −':'  +');
  el('cards').replaceChildren();
  for(const who of ['west','east','host']){
    const {reason,card}=simulate(who,s);
    const article=document.createElement('article');
    article.innerHTML='<header><svg viewBox="-3 -3 62 62" aria-hidden="true" fill="none" stroke="#573d2e" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">'+art[who]+'</svg><h3></h3></header>';
    article.querySelector('h3').textContent=card.speaker;
    card.lines.forEach((line,i)=>{
      const p=document.createElement('p'),label=document.createElement('b');
      label.textContent=(i+1)+' · '+(i===0||reason==='Berättelse'||reason==='Årstidsfest'?reason:card.picture.claim||'Vägledning');
      p.append(label,line.replace(/\s*\[[a-z]+\]/g,''));
      article.append(p);
    });
    el('cards').append(article);
  }
  el('next').disabled=visit>=50;
  el('status').textContent='';
  history.replaceState(null,'','#'+new URLSearchParams({...s,name:morningName,visit}));
}
form.onsubmit=e=>e.preventDefault();
form.oninput=e=>{
  visit=1;
  if(e.target===el('scene')){
    setup();
    el('have').value=e.target.value==='five'?3:1;
  }
  render();
};
el('next').onclick=()=>{visit++;render()};
el('reset').onclick=()=>{form.reset();visit=1;setup();render()};
el('share').onclick=async()=>{
  try{await navigator.clipboard.writeText(location.href);el('status').textContent='Länk kopierad.'}
  catch{el('status').textContent='Kopiera länken från adressfältet.'}
};
el('toggle').onclick=()=>{
  const toggle=el('toggle');
  toggle.ariaExpanded=String(toggle.ariaExpanded!=='true');
  render();
};
window.addEventListener('hashchange',restore);
restore();
})();
