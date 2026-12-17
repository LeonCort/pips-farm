// Short, local effects. Use the same clock, compressor and mute bus as Island.
function brookSound(cue,variant=0){
  if(!state.sound || !Snd.k || document.hidden)return;
  const k=Snd.k,t=Snd.ctx.currentTime-Snd.base+.02;
  const pitch=1+.045*Math.sin(t*37+variant);
  const note=(f,dur,gain,delay=0,end=f)=>k.tone(t+delay,{
    f:[[0,f*pitch],[dur*.74,end*pitch]],dur,gain,a:.005,type:'sine'
  });
  const rustle=(f,end,dur,gain,delay=0,a=.006)=>k.noise(t+delay,{
    color:'white',filter:'bandpass',f:[[0,f*pitch],[dur*.85,end*pitch]],q:1.1,dur,gain,a
  });
  function splash(){
    rustle(950,3700,.19,.16,0,.022);
    note(380, .07,.036,.023,780);note(540,.07,.025,.069,980);
  }
  switch(cue){
    case 'grassStep':case 'sandStep':case 'floorStep':case 'wetStep':
      brookSole(k,t,cue,variant);break;
    case 'sickle':
      rustle(850,4400,.23,.27,0,.054);
      rustle(3650,620,.22,.21,.062);
      rustle(1500,780,.14,.12,.15);
      break;
    case 'chop':case 'hammer':
      rustle(1900,460,.1,.36);
      note(cue==='hammer'?410:232,.125,.18,0,135);
      note(112,.16,.12,.012,68);
      if(cue==='chop')rustle(3800,900,.15,.18,.043);
      break;
    case 'pick':
      rustle(2800,640,.15,.33);
      note(196,.11,.14,0,86);
      note(1380,.22,.067);note(2160,.13,.038,.006);
      break;
    case 'break':
      for(let i=0;i<4;i++)rustle(2600-i*450,470,.13,.2,i*.047);
      note(155,.24,.14,0,59);break;
    case 'dig':
      rustle(540,2500,.27,.32,0,.024);note(148,.115,.1,.015,68);
      rustle(1700,430,.19,.21,.11);break;
    case 'lift':
      rustle(1250,2600,.093,.13);note(390,.105,.093,0,690);note(784,.14,.065,.065);break;
    case 'coins':
      note(988,.17,.074);note(1480,.21,.066,.074);break;
    case 'basket':
      rustle(2100,550,.17,.22);note(350,.11,.11,0,207);note(470,.11,.084,.085,260);break;
    case 'fabric':
      rustle(450,1360,.36,.19,0,.067);rustle(1430,410,.23,.15,.12,.04);break;
    case 'water':splash();break;
    case 'soup':
      for(let i=0;i<4;i++)note(245+i*64,.1,.077,.085*i,510+i*78);
      break;
    case 'door':
      note(420,.094,.073,0,300);note(190,.16,.11,.08,96);rustle(1400,560,.15,.17,.06);break;
    case 'tired':
      note(440,.3,.085,0,392);note(330,.43,.075,.19,294);break;
    case 'chirp':
      note(1160+variant*165,.088,.058,0,1910);note(1530,.12,.043,.115,2110);break;
    case 'morning':
      note(587,.29,.08);note(740,.31,.12,.11);note(880,.49,.09,.23);break;
  }
}
// Keep the contact on the animation frame. A quiet cushioned impact and a
// separate toe brush vary independently, without changing the walking rhythm.
function brookSole(k,t,cue,side){
  const weight=.78+.28*Math.random(),length=.86+.27*Math.random();
  const shade=(side ? .985 : 1.015)*(.9+.2*Math.random());
  const slip=.012+.021*Math.random();
  function brush(color,start,end,dur,gain,delay,attack,q){
    dur*=length;
    k.noise(t+delay,{color,filter:'bandpass',q,dur,gain:gain*weight,a:attack*length,
      f:[[0,start*shade],[dur*.74,end*shade]]});
  }
  brush('pink',315,145,.088,.048,0,.009,.82);
  switch(cue){
    case 'floorStep':
      // Short, damped board resonance. No sustained pitched click.
      brush('pink',810,390,.071,.043,.004,.006,1.65);
      k.tone(t,{type:'sine',f:[[0,224*shade],[.039,169*shade]],dur:.069*length,a:.008,gain:.014*weight});
      break;
    case 'wetStep':
      brush('white',750,2070,.127,.068,slip,.021,.9);
      brush('pink',1390,570,.079,.031,slip*2,.013,1.3);
      break;
    case 'sandStep':
      brush('white',590,1470,.148,.064,slip,.026,.81);
      break;
    default:
      brush('white',1120,510,.108,.047,slip,.016,.95);
      if(Math.random()<.36)brush('white',2060,1150,.072,.019,slip+.022,.014,1.2);
  }
}
function brookFootsteps(){
  let phase=0,side=0,last=null,since=1;
  return function(dt,moving,surface,contact){
    since+=dt;
    if(!moving){phase=0;last=null;return;}
    if(contact!=null){
      // Tiny steering interruptions can report the same landing twice.
      if(contact!==last && since>=.11){brookSound(surface(),contact);since=0;}
      last=contact;return;
    }
    phase+=Math.min(.1,dt);
    if(phase<.16)return;
    phase-=Math.PI/11;
    side=1-side;
    brookSound(surface(),side);since=0;
  };
}
function brookActionSound(job,n,stroke,finished){
  if(job==='clear'||job==='salvage'){
    const hit=n.tool==='axe'||n.tool==='pick';
    brookSound(n.kind==='grass'||n.kind==='brush'?'sickle':hit?(n.tool==='pick'?'pick':'chop'):'lift');
    if(hit && finished)brookSound('break');
    return;
  }
  if(job==='build'||job==='construct'){
    if(n.arrival){brookSound(n.arrival==='pig'?'grassStep':'basket');return;}
    const label=n.label||'';
    brookSound(n.i===3 && stroke<9 || n.trail && n.i!==20 || /Gräv|Röj/.test(label)?'dig':
      /Vattna/.test(label)?'water':/duk|Rulla ut|Spänn/.test(label)?'fabric':
      /Så$|Plantera/.test(label)?'basket':'hammer');
    return;
  }
  const cue={prepare:'chop',fetch:'lift',unload:'basket',collect:'lift',deposit:'basket',harvest:'lift',grain:'sickle',lake:'water',fish:'water',
    sell:'coins',gift:'coins',deliver:'basket',visitor:'coins',egg:'basket',honey:'lift',soup:'soup',
    pot:'lift',paint:'fabric',colour:'fabric',sleep:'fabric'}[job];
  if(cue)brookSound(cue);
  if(job==='egg'||job==='honey'||job==='soup')Snd.play('tock',{gain:.28,f:990},.25);
}

// The hint is independent of the action button. Never take control away.
function brookFatigue(scene,s,capacity){
  const rest=isleSprite(isleBubble('tent'),.87);
  rest.material.depthTest=false;rest.renderOrder=31;
  const c=document.createElement('canvas');c.width=c.height=64;
  const q=c.getContext('2d');
  q.beginPath();q.moveTo(32,4);q.bezierCurveTo(26,16,10,26,10,39);
  q.bezierCurveTo(10,66,54,66,54,39);q.bezierCurveTo(54,26,38,16,32,4);
  q.fillStyle='#56d7ff';q.fill();q.lineWidth=4;q.strokeStyle='#174762';q.stroke();
  q.beginPath();q.arc(24,36,5,0,7);q.fillStyle='white';q.fill();
  const texture=new T.CanvasTexture(c);
  const drops=[0,1,2].map(()=>{
    const sp=isleSprite(texture,.24);
    sp.material.depthTest=false;sp.renderOrder=30;return sp;
  });
  scene.add(rest,...drops);
  let previous=0;
  function update(p,t,moving,working,hide){
    const level=!s.stage?0:s.energy<1?3:s.energy<=capacity*.08?2:s.energy<=capacity*.2?1:0;
    if(level>previous && (level===1||level===3) && !hide)brookSound('tired');
    previous=level;
    rest.visible=!hide && (level===3 || level===2 && !moving && !working);
    if(rest.visible)rest.position.set(p.x,p.y+2.28,p.z);
    drops.forEach((sp,i)=>{
      sp.visible=!hide && level>0 && (i<2||level>1);
      if(!sp.visible)return;
      const u=reduced?.42:(t*(level===1?.84:1.18)+i*.37)%1;
      const side=i===1?-1:1;
      sp.position.set(p.x+side*(.4+.16*u),p.y+1.77-.54*u*u-(i===2?.29:0),p.z);
      sp.material.rotation=-side*.38;
      sp.material.opacity=reduced?1:Math.min(1,u*7,(1-u)*5);
    });
    if(!hide && level && !working && !moving){
      pb.rotation.x=.06*level+(reduced?0:.026*Math.sin(t*4.4));
    }
  }
  return {update,rest,drops};
}
