// The two scouts use their own Blender pivots and a shared camp interface.
async function loadNeighbour(buffer,species){
  const model=neighbourGLB(buffer,species);
  await loadCampModel(model);
  return model.actor;
}

function neighbourGLB(buffer,species){
  const {parts,images}=campModel(buffer,species),duck=species==='Duck';
  const actor=new T.Group(),body=new T.Group(),chest=new T.Group(),head=new T.Group();
  actor.name='Camp resident';
  actor.eyeHeight=duck?.933:.917;
  head.name='Camp speaker';
  actor.add(body);
  body.add(chest);
  chest.add(head);
  const jacket=parts.get('Jacket'),portrait=parts.get(species+'Face');
  const face=portrait.material.map;
  if(!face||!jacket.isSkinnedMesh)throw Error('Missing neighbour outfit');
  chest.position.copy(jacket.position);
  const neck=portrait.position.clone();
  head.position.copy(neck).sub(chest.position);
  const spine=new T.Bone(),arms=[],feet=[],ears=[];
  jacket.add(spine);
  for(const [name,mesh] of parts){
    if(name.startsWith('Foot.')){
      body.add(mesh);
      feet.push(mesh);
    }else if(name.startsWith(duck?'Wing.':'Paw.')){
      const bone=new T.Bone();
      bone.position.copy(mesh.position).sub(chest.position);
      spine.add(bone);
      bone.add(mesh);
      mesh.position.set(0,0,0);
      arms[name.endsWith('.L')?0:1]=bone;
    }else if(mesh.position.y===chest.position.y){
      chest.add(mesh);
      mesh.position.set(0,0,0);
    }else{
      head.add(mesh);
      mesh.position.sub(neck);
      if(name.startsWith('Ear.'))ears.push(mesh);
    }
  }
  if(arms.length!==2||feet.length!==2||(duck?(!parts.has('Jaw')||!parts.has('Smile')):ears.length!==2))throw Error('Incomplete neighbour rig');
  jacket.bind(new T.Skeleton([spine,...arms]));
  const jaw=parts.get('Jaw'),smile=parts.get('Smile');
  const footHeight=feet[0].position.y;
  let attention=0,voice=0;
  actor.perform=(dt,t,addressed,speaking,sightline)=>{
    attention+=(+addressed-attention)*(1-Math.exp(-dt*8));
    voice+=(speaking-voice)*(1-Math.exp(-dt*16));
    const u=duck?t*1.12+2.7:t+.83,shift=Math.sin(u*1.24),breath=Math.sin(u*2.7);
    const beat=Math.sin(u*9+.5*shift),gesture=voice*(.56+.44*Math.sin(u*5));
    const syllable=.5+.5*Math.sin(20*u+beat);
    face.offset.set(morningBlink(u)<.48?.5:0,!duck&&speaking&&syllable>.45?.5:0);
    chest.scale.y=1+.026*breath;
    chest.rotation.set(.019*breath+.043*gesture,.06*shift*(1-attention),.035*shift);
    head.rotation.set(-.04+.02*breath+.062*voice*beat-.74*attention*sightline,
      .13*shift*(1-.91*attention),.054*shift+(duck?-.04:.04)*gesture);
    arms[0].rotation.set(-.053-.046*shift-.68*gesture,0,-.04*breath-(duck?.72:.24)*gesture);
    arms[1].rotation.set(-.047+.05*shift-(duck?.26:.6)*gesture,0,.03*breath+(duck?.29:-.27)*gesture);
    if(duck){
      const open=voice*(.04+.24*syllable);
      jaw.rotation.x=open;
      smile.rotation.x=.54*open;
      smile.scale.y=1+open*2.3;
    }else{
      const flick=Math.max(0,Math.sin(1.7*u))**12;
      ears[0].rotation.z=.041*breath+.15*flick;
      ears[1].rotation.z=-.036*shift-.08*gesture;
    }
  };
  actor.step=phase=>{
    const swing=phase===null?0:Math.sin(phase),lift=Math.abs(swing);
    body.position.y=lift*(duck?.009:.027);
    chest.rotation.z+=swing*(duck?.082:.021);
    for(const foot of feet){
      const side=Math.sign(foot.position.x),stride=side*swing;
      const step=phase===null?0:Math.max(0,side*Math.cos(phase));
      foot.rotation.x=stride*(duck?.39:.35);
      // Counter the body bounce on the planted foot. Lift the other on its return.
      foot.position.y=footHeight-body.position.y+step*(duck?.061:.049)+Math.max(0,stride)*.037;
    }
    arms[0].rotation.x+=.22*swing;
    arms[1].rotation.x-=.22*swing;
    if(!duck)for(const ear of ears)ear.rotation.x=.13*swing;
  };
  return {actor,images};
}
