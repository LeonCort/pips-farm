// One exchange per card. Objectives use the same inventory keys as the
// actual handoff. Only authored copy and local illustrations go into the card.
function morningDialogue(job,landing,bag){
  const mayor='Borgmästaren';
  const friends={west:'Kaninen',east:'Ankan'};
  if(job.id==='hello')return {
    speaker:landing?mayor:'Stickaren',item:'tent',count:1,
    lines:landing?['Välkommen till ön, Pip!','Sätt upp ditt tält.','Kom sedan tillbaka.']:
      ['Här är ditt tält!','Följ stigen till lägret.']
  };
  if(job.id==='help')return {
    speaker:friends[job.actor],item:'tent',count:1,
    lines:job.actor==='west'?['Var ska jag bo?','Kan du sätta upp mitt tält?']:
      ['Jag behöver också en plats.','Vill du sätta upp mitt tält?'],
    hint:'Gå sedan till borgmästaren.'
  };
  if(job.id==='report')return job.reward?{
    speaker:mayor,item:job.reward,count:1,
    lines:['Här får du en machete!','Skär ner det höga gräset.'],
    hint:'Prata med kaninen i väster.',friend:'🐰'
  }:{
    speaker:mayor,item:'tent',count:1,
    lines:['Tack för hjälpen!','Ankan behöver också ett tält.'],
    hint:'Prata med ankan i öster.',friend:'🦆'
  };
  const [item,count]=Object.entries(job.cost)[0];
  const done=bag[item]>=count;
  return {speaker:job.id==='trade'?'Snickaren':'Pip',item,count,progress:Math.min(bag[item],count),
    reward:job.reward,lines:job.id==='trade'?
      (done?['Tack för grenarna!','Här får du en yxa.']:['Samla '+count+' grenar åt mig.','Då får du en yxa.']):
      ['Jag behöver '+count+' stenar.','Sedan kan jag tända elden.']};
}

function morningCard(button,card,art){
  const {speaker,lines,item,count,progress,reward,hint,friend}=card;
  const amount=progress==null?count:progress+'/'+count;
  button.className='dialogue';
  button.style.left=button.style.top='';
  button.setAttribute('lang','sv');
  button.setAttribute('aria-label',[speaker,...lines,hint,'Fortsätt'].filter(Boolean).join(' '));
  button.innerHTML='<span class="speaker">'+speaker+'</span>'+
    lines.map(line=>'<span class="line">'+line+'</span>').join('')+
    '<span class="task"><span class="item">'+art(item)+'<b>'+amount+'</b></span>'+
    (reward?' → '+art(reward):'')+(friend?'<span aria-hidden="true">'+friend+'</span>':'')+
    (hint?'<strong>'+hint+'</strong>':'')+'</span><span class="next" aria-hidden="true">▾</span>';
}
