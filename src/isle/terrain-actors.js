// One set of proportions for the new arrivals. Measurements are in world
// metres like Pip's dressed silhouette. Ears and hats sit above the crown.
function morningOutfit(body,id){
  const [height,coat,trim,fur,boots]={
    diver:[1.21,'#277c72','#ffc556',PAL.trunk,'#653a2b'],
    knitter:[1.01,'#cc5264','#ffcb92',PAL.paper,'#824536'],
    fisher:[.96,'#367ab4','#a8e8d1',PAL.ochre,'#ae512e'],
    mason:[1.03,'#576689','#e99d5c',PAL.trunk,'#593f35']
  }[id];
  const cream='#fff1ce',navy='#344158';
  const bulb=(x,y,z,w,h,d)=>p2Ball(1,w,h,d,14,10).translate(x,y,z);
  function paint(geo,color,kind='cloth'){
    geo.computeBoundingBox();
    geo.userData.coat=kind;
    return p2Paint(geo,p2G(color,geo.boundingBox.min.y,geo.boundingBox.max.y,.72,1.08));
  }
  const rings=(profile,z=.87)=>p2Lathe(profile,20,0).scale(1,1,z);
  const shirt=[
    paint(bulb(0,.448,0,.165,.112,.133),navy),
    paint(rings([[0,.436],[.167,.436],[.184,.454],[.184,.49],[.168,.645],[.161,.748],[.137,.793],[.082,.822],[0,.824]]),coat),
    paint(rings([[.183,.467],[.186,.47],[.186,.489],[.183,.49]]),trim),
    paint(rings([[.09,.77],[.148,.795],[.143,.824],[.104,.844],[0,.85]],1),cream),
    paint(bulb(0,.782,.148,.042,.041,.028),trim),
    paint(new T.TorusGeometry(.144,.022,7,24).rotateX(Math.PI/2).translate(0,.795,0),cream),
  ];
  if(id==='knitter'){
    for(const s of [-1,1])shirt.push(paint(bulb(.061*s,.775,.128,.064,.043,.027),trim));
  }else{
    for(let i=0;i<3;i++)shirt.push(paint(bulb(0,.69-.067*i,.147+.006*i,.013,.013,.009),cream));
  }
  if(id==='diver'){
    // A little sun badge ties the mayor to the flag at the landing.
    shirt.push(paint(bulb(-.086,.704,.124,.044,.044,.012),trim));
    shirt.push(paint(bulb(-.086,.704,.136,.022,.022,.007),cream));
  }
  p2Mesh(body,shirt,0,null,null,'cloth');
  const arms=[],legs=[];
  for(const s of [-1,1]){
    const arm=p2Mesh(body,[
      paint(rings([[0,-.224],[.058,-.221],[.068,-.193],[.074,-.028],[.06,.021],[.033,.04],[0,.044]],1),coat),
      paint(rings([[.058,-.224],[.068,-.218],[.07,-.19],[.068,-.186]],1),trim),
      paint(bulb(0,-.256,.012,.06,.073,.065),fur,'fur')
    ],0,null,null,'cloth');
    arm.position.set(s*.161,.737,0);
    arms.push(arm);
    const leg=p2Mesh(body,[
      paint(rings([[0,-.32],[.062,-.306],[.07,-.158],[.077,-.055],[.067,.01],[0,.027]],1),navy),
      paint(bulb(0,-.325,.027,.083,.094,.129),boots),
      paint(rings([[.067,-.299],[.076,-.286],[.076,-.237],[.066,-.226]],1),trim),
      paint(bulb(0,-.393,.034,.083,.028,.13),cream)
    ],0,null,null,'cloth');
    leg.position.set(s*.087,.421,0);
    legs.push(leg);
  }
  const width=id==='diver'?1.065:1;
  body.scale.set(width,height,width);
  return {arms,legs};
}

function morningActor(id){
  const parts={neck:[],face:[],eyes:[],mouth:[]};
  const head=new T.Group();
  head.position.y=.81;
  const duck=id==='fisher',rabbit=id==='knitter';
  let eyes,mouth,arms,legs;
  const actor=guestModel2(LOOP_FOLK[id].kind,{
    part(geo,y,o){
      if(o.eye)parts.eyes.push(geo);
      else if(o.mouth||o.bill)parts.mouth.push(geo);
      else if(y>.6)parts[o.x?'face':'neck'].push(geo);
    },
    attach(body,line){
      ({arms,legs}=morningOutfit(body,id));
      body.add(head);
      head.scale.set(1.11,1.1/body.scale.y,1.07);
      if(rabbit)for(const geo of [...parts.neck,...parts.face]){
        geo.computeBoundingBox();
        if(geo.boundingBox.min.y>.86)geo.translate(0,-.91,0).scale(1,.72,1).translate(0,.91,0);
      }
      const joint=(shapes,x,y,z,outline=0,detail=[])=>{
        const mesh=p2Mesh(head,shapes,outline,null,detail,'fur');
        mesh.geometry.translate(-x,-y,-z);
        for(const child of mesh.children)child.geometry.translate(-x,-y,-z);
        mesh.position.set(x,y-.6,z);
        return mesh;
      };
      joint(parts.neck,0,.6,0,line,parts.face);
      eyes=joint(parts.eyes,0,.845,.203);
      mouth=joint(parts.mouth,0,duck?.755:.704,duck?.2:.255);
      if(duck){
        const cap=p2Lathe([[0,.938],[.257,.938],[.267,.951],[.257,.969],[.156,.967],[.144,1.056],[.108,1.078],[0,1.08]],22,0);
        const band=cyl(.153,.16,.036,22).translate(0,.994,0);
        p2Paint(cap,p2G('#e8b65b',.94,1.08,.82,1.06));
        p2Paint(band,p2G('#d4513a',.97,1.02,.76,1));
        p2Mesh(head,[cap,band],0,null,null,'cloth').position.y=-.6;
      }
    }
  });
  head.name='Camp speaker';
  mouth.name='Speaking mouth';
  const [left,right]=arms;
  const height=actor.scale.y;
  left.rotation.z=-.165;right.rotation.z=.165;
  if(reduced)return actor;
  const phase=rabbit?2.1:duck?4.7:id==='mason'?3.2:.3;
  const tempo=rabbit?1.18:duck?1.05:.86;
  let speech=0,attention=0;
  actor.perform=(dt,t,addressed,voice)=>{
    const u=t*tempo+phase;
    const breath=Math.sin(2.42*u+.24*Math.sin(u)),shift=Math.sin(u*1.17);
    attention+=(+addressed-attention)*(1-Math.exp(-dt*8));
    speech+=(voice-speech)*(1-Math.exp(-dt*14));
    const beat=Math.sin(u*9+.45*Math.sin(u*5));
    const gesture=speech*(.5+.5*Math.sin(u*4.3));
    const tilt=Math.pow(Math.max(0,Math.sin(.86*u)),5);
    // Raise the chest and shoulders while the soles stay at ground level.
    actor.scale.y=height*(1+.009*breath);
    head.position.y=.81+.006*breath+.005*speech*beat;
    head.rotation.set(-.065+.033*breath+.076*speech*beat-.06*attention,
      .16*shift*(1-.83*attention),(.05+.09*tilt)*shift+.052*gesture);
    eyes.scale.y=morningBlink(u);
    const syllable=speech*(.5+.5*Math.sin(t*23+1.4*beat));
    mouth.scale.y=duck?1+.54*syllable:.43+1.5*syllable;
    mouth.rotation.x=duck?.16*syllable:0;
    left.rotation.set(-.08+.11*shift-.73*gesture,0,-.165-.045*breath-.44*gesture);
    const answer=speech-gesture;
    right.rotation.set(-.08-.09*shift-.64*answer,0,.165+.05*breath+.31*answer);
  };
  actor.step=phase=>{
    const swing=phase==null?0:.45*Math.sin(phase);
    for(let i=0;i<2;i++){
      const angle=i?swing:-swing;
      legs[i].rotation.x=angle;
      arms[i].rotation.x-=angle*.72;
    }
  };
  return actor;
}

function morningBlink(t){
  const cycle=(t+.23*Math.sin(t*1.37))%3.87;
  return 1-.92*smooth(0,.068,cycle)*(1-smooth(.068,.175,cycle));
}

// Add a listening pose over Pip's locomotion rig. strideBody restores the
// base pose next frame, including before placement and equipment poses.
function morningListener(){
  let weight=0,nod=0,lastBeat=-1;
  return (dt,t,talk,rest)=>{
    if(reduced)return;
    for(const eye of eyes)eye.scale.y=1.15*morningBlink(t+1.63);
    const r=PIP2.refs;
    if(!r?.active||!rest){weight=nod=0;lastBeat=-1;return;}
    const listening=!!talk?.job.actor;
    weight+=(+listening-weight)*(1-Math.exp(-dt*8));
    if(listening&&talk.writer&&talk.writer.beat!==lastBeat){
      lastBeat=talk.writer.beat;
      nod=.54;
    }
    if(!listening)lastBeat=-1;
    nod=Math.max(0,nod-dt);
    const dip=Math.pow(Math.sin(Math.PI*nod/.54),2)*weight;
    const breath=Math.sin(2.65*t),shift=Math.sin(1.33*t+.4*Math.sin(t));
    const glance=(1-weight)*Math.pow(Math.max(0,Math.sin(.89*t)),4);
    r.hg.rotation.x+=.054*breath-.07*glance+.2*weight+.14*dip;
    r.hg.rotation.y=r.hg.rotation.y*(1-weight)+(.19*shift+.21*glance)*(1-.9*weight);
    r.hg.rotation.z+=.046*shift+.048*weight*Math.sin(2.1*t);
    r.hg.position.y+=.016*breath-.018*dip;
    r.hg.position.x+=.04*shift;
    r.torso.rotation.z-=.046*shift;
    r.torso.position.x-=.03*shift;
    r.pack.group.rotation.copy(r.torso.rotation);
    r.pack.group.position.copy(r.torso.position);
    for(const limb of limbs)if(limb.arm){
      limb.g.position.x+=.018*shift;
      limb.g.rotation.x=.11*breath-.085*weight+.08*limb.s*shift;
    }
  };
}
