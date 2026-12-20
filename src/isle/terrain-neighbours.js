// Blend the cast's authored actions, then layer eye contact and syllables.
async function loadNeighbour(buffer,species){
  const model=neighbourGLB(buffer,species);
  await loadCampModel(model);
  return model.actor;
}
function neighbourGLB(buffer,species){
  const model=campModel(buffer,species);
  const {actor,parts,bones,motion}=model;
  const duck=species==='Duck',mayor=species==='Mayor';
  const face=parts.get(mayor?'Head':species+'Face').material.map;
  const head=bones.Skull,smile=parts.get('Smile'),daisy=parts.get('Daisy');
  if(!face||(!mayor&&!motion.Walk)||(duck&&(!bones.Beak||!smile)))throw Error('Missing resident rig');
  actor.name='Camp resident';
  actor.scale.setScalar(mayor?1.055:1);
  actor.eyeHeight=(mayor?1.201:duck?.933:.917)*actor.scale.y;
  head.name='Camp speaker';
  let attention=0,voice=0,walk=0,phase=0,clock=0,speechTime=0;
  function pose(){
    motion.Idle.apply(clock/motion.Idle.duration%1,1);
    if(walk)motion.Walk.apply(phase,walk);
    motion.Talk.apply(speechTime/motion.Talk.duration%1,voice);
  }
  // Layer a welcoming reach on the authored talk clip. Idle restores
  // both joints every frame, including when a player skips the line.
  if(mayor)actor.welcome=(u,side)=>{
    const arm=side>0?'L':'R',lift=smooth(.08,.51,u)*(1-smooth(2.5,3.15,u));
    const wave=Math.sin((u-.72)*8);
    const upper=bones['Arm.'+arm].rotation,lower=bones['Forearm.'+arm].rotation;
    // Open the elbow away from the muzzle even on a strong speech beat.
    upper.x+=(-.76-upper.x)*lift;
    upper.y*=1-lift;
    upper.z+=(-side*.33-upper.z)*lift;
    lower.x+=(-.52-.25*wave-lower.x)*lift;
    lower.y*=1-lift;
    lower.z+=(-side*.13-lower.z)*lift;
    head.rotation.z+=side*.105*lift;
  };
  // The mayor reaches with both paws, then brings the basket to his coat.
  if(mayor)actor.acceptBasket=(reach,nod)=>{
    for(const side of ['L','R']){
      const upper=bones['Arm.'+side].rotation,lower=bones['Forearm.'+side].rotation;
      upper.x+=(-.83-upper.x)*reach;
      upper.y*=1-reach;upper.z*=1-reach;
      lower.x+=(-.58-lower.x)*reach;
      lower.y*=1-reach;lower.z*=1-reach;
    }
    head.rotation.x+=.18*nod;
  };
  if(mayor)actor.basketHands=[bones['Wrist.L'],bones['Wrist.R']];
  actor.express=(mood,age)=>islandGesture(head,bones['Arm.R'],mood,age);
  actor.perform=(dt,t,addressed,speaking,sightline)=>{
    if(actor.workProp)actor.workProp.visible=false;
    if(daisy)daisy.visible=true;
    speechTime=speaking||voice>.01?speechTime+dt:0;
    clock=t+(mayor?.65:duck?2.7:.83);
    attention+=(+addressed-attention)*(1-Math.exp(-dt*8));
    voice+=(speaking-voice)*(1-Math.exp(-dt*16));
    pose();
    head.rotation.x-=.74*attention*sightline;
    head.rotation.y*=1-.85*attention;
    const syllable=.5+.5*Math.sin(20*clock+Math.sin(8*clock));
    face.offset.set(morningBlink(clock)<.48?.5:0,!duck&&speaking&&syllable>.45?.5:0);
    if(duck){
      const open=voice*(.04+.24*syllable);
      bones.Beak.rotation.x=open;
      smile.rotation.x=-.46*open;
      smile.scale.y=1+open*2.3;
    }
  };
  // Follow the animated wrist in actor space. The regular pose above
  // resets the shoulder and elbow before each new demonstration.
  if(!mayor)actor.demonstrate=(prop,cycle,tilt,swing,left=false)=>{
    if(daisy)daisy.visible=false;
    const shoulder=left?bones['Arm.L']:bones['Arm.R'],elbow=left?bones['Forearm.L']:bones['Forearm.R'];
    const hand=left?bones['Wrist.L']:bones['Wrist.R'];
    shoulder.rotation.x-=swing?1.32-.8*cycle:.54+.15*cycle;
    elbow.rotation.x-=.52;
    hand.getWorldPosition(prop.position);
    actor.worldToLocal(prop.position);
    prop.rotation.x=tilt;
  };
  if(!mayor)actor.step=(distance,dt)=>{
    const moving=distance!==null;
    if(moving)phase=(phase+distance/(duck?.31:.37))%1;
    walk+=(+moving-walk)*(1-Math.exp(-dt*16));
    if(walk<.001)walk=0;
  };
  return model;
}
