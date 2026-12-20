// One exchange per card. Objectives use the same inventory keys as the
// actual handoff. Only authored copy and local illustrations go into the card.
function morningDialogue(job,landing,bag){
  const mayor='Borgmästaren';
  const friends={west:'Kaninen',east:'Ankan'};
  if(job.id==='hello')return {
    speaker:landing?mayor:'Stickaren',item:'tent',count:1,
    lines:landing?['Vi är framme, '+morningName+'! Här är ditt tält.','Välj en plats där du vill bo. Kom tillbaka när tältet är uppe.']:
      ['Här är ditt tält!','Följ stigen till lägret.']
  };
  if(job.id==='help')return {
    speaker:friends[job.actor],item:'tent',count:1,
    lines:job.actor==='west'?['Jag gillar skuggan under träden.','Kan du hitta en mysig plats och sätta upp mitt tält?']:
      ['Jag älskar ljudet av vågorna.','Vill du välja en plats åt mig och sätta upp mitt tält?'],
    hint:job.actor==='west'?'Gå sedan till borgmästaren.':'Välj en plats du gillar.'
  };
  if(job.id==='report')return job.reward?{
    speaker:mayor,item:job.reward,count:1,
    lines:['Här får du en machete, '+morningName+'!','Klipp gräset om du vill. Grenar och stenar kan du plocka upp direkt!'],
    hint:'Prata med kaninen i väster.',friend:'🐰'
  }:{
    speaker:mayor,item:'tent',count:1,
    lines:['Kaninen är så glad för sitt tält!','Nu är det bara ankan som behöver hjälp att hitta en plats.'],
    hint:'Prata med ankan i öster.',friend:'🦆'
  };
  const [item,count]=Object.entries(job.cost)[0];
  const done=bag[item]>=count;
  return {speaker:job.id==='trade'?'Snickaren':morningName,item,count,progress:Math.min(bag[item],count),
    reward:job.reward,lines:job.id==='trade'?
      (done?['Tack för grenarna!','Här får du en yxa.']:['Samla '+count+' grenar åt mig.','Då får du en yxa.']):
      ['Jag behöver '+count+' stenar.','Sedan kan jag tända elden.']};
}

function morningCard(button,card,art,names={}){
  if(card.picture)return storyCard(button,card,art);
  const {speaker,lines,item,count,progress,reward,hint,friend}=card;
  const amount=progress==null?count:progress+'/'+count;
  button.className='dialogue';
  button.style.left=button.style.top='';
  button.setAttribute('lang','sv');
  const token=/\[(?:(\d+) )?([a-z]+)\]/g;
  const spoken=lines.map(line=>line.replace(token,(_,n,k)=>(n?n+' ':'')+(names[k]||k)));
  button.setAttribute('aria-label',[speaker,...spoken,hint,'Fortsätt'].filter(Boolean).join(' '));
  // Reserve the final line breaks from the start. Only reveal ink as time
  // passes, so the speaker tag and task stay still even on narrow screens.
  const lettersFor=line=>Array.from(line,c=>'<i>'+c+'</i>').join('');
  function text(line){
    let out='',start=0;
    for(const match of line.matchAll(token)){
      const [,number,key]=match;
      out+=lettersFor(line.slice(start,match.index))+'<i class="token">'+(number?'<b>'+number+'</b>':'')+art(key)+'</i>';
      start=match.index+match[0].length;
    }
    return out+lettersFor(line.slice(start));
  }
  button.innerHTML='<span class="speaker">'+speaker+'</span>'+
    lines.map(line=>'<span class="line">'+text(line)+'</span>').join('')+
    (card.inline?'':'<span class="task"><span class="item">'+art(item)+'<b>'+amount+'</b></span>'+
    (reward?' → '+art(reward):'')+(friend?'<span aria-hidden="true">'+friend+'</span>':'')+
    (hint?'<strong>'+text(hint)+'</strong>':'')+'</span>')+'<span class="next" aria-hidden="true">▾</span>';

  const letters=button.querySelectorAll('i');
  let elapsed=0,index=0,beat=0;
  function paint(dt){
    elapsed+=dt;
    while(index<letters.length&&elapsed>=0){
      const letter=letters[index++];
      letter.style.visibility='visible';
      const pause=/[.!?]/.test(letter.textContent);
      if(pause)beat++;
      elapsed-=pause?.19:letter.textContent===','?.09:.032;
    }
    button.classList.toggle('writing',index<letters.length);
  }
  paint(reduced?Infinity:0);
  return {paint,get beat(){return beat;},get speaking(){return index<letters.length&&elapsed>-.07;},finish(){
    if(index===letters.length)return false;
    paint(Infinity);return true;
  }};
}

// Orbit toward a side view of the pair, taking the shorter turn from the
// walking camera. Return to the live walking pose as the exchange closes.
function morningCamera(p,grass,film){
  let blend=0,shot=null;
  const eye=new T.Vector3(),target=new T.Vector3();
  return function frame(cam,talk,dt,aspect){
    const pos=talk?.job.actor&&talk.n.pos;
    if(pos&&shot?.talk!==talk){
      const dx=pos[0]-p.x,dz=pos[1]-p.z;
      const yaw=Math.atan2(dx,dz);
      const side=yaw>0?-1:1;
      const angle=yaw+side*Math.PI/2;
      // Look over long grass during a conversation without mowing it or exposing pickups.
      const lift=grass?smooth(.18,.75,Math.max(grass(p.x,p.z),grass(...pos),grass(p.x+dx/2,p.z+dz/2))):0;
      const greeting=film&&talk.job.actor==='host'&&talk.job.joke==='wobble';
      const mode=talk.solo?'casual':islandDirect(talk.job)?.mode;
      const limit=greeting?1.52:1.23;
      shot={talk,lift,greeting,side,mode,x:p.x+dx/2,z:p.z+dz/2,angle:clamp(angle-(greeting?.12*side:0),-limit,limit),span:Math.hypot(dx,dz)};
      if(talk.group){
        const [bx,bz]=talk.group;
        shot.x=(pos[0]+bx+p.x)/3;shot.z=(pos[1]+bz+p.z)/3;
        // Look across the hearth so the near listener leaves a gap for the flame.
        shot.angle=(p.x<shot.x?-1:1)*.44;shot.lift=.61;
        shot.span=Math.max(pos[0],bx,p.x)-Math.min(pos[0],bx,p.x);
      }
    }
    blend=reduced?+!!pos:clamp(blend+(pos?dt/.58:-dt/.38),0,1);
    if(!blend){shot=null;return;}
    const t=smooth(0,1,blend),{x,z,angle,span}=shot;
    if(shot.greeting&&pos){
      // Open the two silhouettes toward the lens without changing the walking target.
      pip.rotation.y=Math.atan2(pos[0]-p.x,pos[1]-p.z)+shot.side*.48*t;
    }
    const half=Math.tan(cam.fov*Math.PI/360);
    const distance=Math.max(shot.greeting?3.05:shot.mode==='group'?4.45:shot.mode==='close'?2.48:shot.mode==='casual'?3.18:shot.talk.job.scene?2.75:2.15,(span+(shot.mode==='group'?1.5:shot.greeting?2.26:1.18))/aspect)/(2*half);
    const radius=Math.hypot(cam.position.x-x,cam.position.z-z);
    const yaw=Math.atan2(cam.position.x-x,cam.position.z-z);
    const r=radius+(distance-radius)*t,a=yaw+(angle-yaw)*t;
    target.set(0,0,-radius).applyQuaternion(cam.quaternion).add(cam.position);
    eye.set(x,p.y+(shot.talk.job.scene ? .89 : .57+.14*smooth(.8,1.3,aspect)),z);
    if(shot.greeting){
      // Leave space behind Pip for the wagging tail on narrow screens.
      eye.x+=shot.side*.34*Math.cos(angle);
      eye.z-=shot.side*.34*Math.sin(angle);
    }
    target.lerp(eye,t);
    cam.position.set(x+r*Math.sin(a),cam.position.y+(p.y+1.28+distance*(.085+.54*shot.lift)-cam.position.y)*t,z+r*Math.cos(a));
    cam.lookAt(target);
  };
}
