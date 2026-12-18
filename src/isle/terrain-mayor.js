// The Blender mayor uses the origins in tools/mayor.py as animation pivots.
// Only the landing camp requests this GLB. The classic actor covers load errors.
async function loadMayor(buffer){
  const {actor}=await loadCampModel(mayorGLB(buffer));
  return actor;
}

function mayorGLB(buffer){
  const {parts,images}=campModel(buffer,'Mayor');
  const actor=new T.Group();
  actor.name='Camp resident';
  for(const o of parts.values())actor.add(o);
  function joint(...names){
    const group=new T.Group();
    group.position.copy(parts.get(names[0]).position);
    actor.add(group);
    for(const name of names){
      const o=parts.get(name);
      o.position.sub(group.position);
      group.add(o);
    }
    return group;
  }
  const chest=joint('Jacket','Shawl'),head=joint('Head','Spectacles','Lock.L','Lock.R','Ear.L','Ear.R');
  head.position.sub(chest.position);
  chest.add(head);
  const jacket=parts.get('Jacket'),spine=new T.Bone();
  jacket.add(spine);
  const [left,right]=['L','R'].map(side=>{
    const arm=new T.Bone(),paw=parts.get('Paw.'+side);
    arm.position.copy(paw.position).sub(chest.position);
    spine.add(arm);
    paw.position.set(0,0,0);
    arm.add(paw);
    return arm;
  });
  jacket.bind(new T.Skeleton([spine,left,right]));
  head.name='Camp speaker';
  const face=parts.get('Head').material.map;
  if(!face || images.length!==2)throw Error('Missing mayor portrait');
  actor.scale.setScalar(1.055);
  actor.eyeHeight=1.201*actor.scale.y;
  let attention=0,speech=0;
  actor.perform=(dt,t,addressed,voice,sightline)=>{
    attention+=(+addressed-attention)*(1-Math.exp(-dt*8));
    speech+=(voice-speech)*(1-Math.exp(-dt*14));
    const breath=Math.sin(2.15*t),shift=Math.sin(1.14*t+.4);
    const nod=Math.sin(8*t+.44*Math.sin(5*t)),wave=speech*(.5+.5*Math.sin(4.3*t));
    chest.scale.y=1+.02*breath;
    chest.rotation.set(.012*breath+.03*wave,.049*shift*(1-.7*attention),.028*shift+.018*wave);
    head.rotation.set(-.024+.016*breath+.055*speech*nod+attention*(.024-.72*sightline),
      .098*shift*(1-.85*attention),.03*shift+.028*wave);
    left.rotation.set(-.08-.04*shift-.61*wave,0,-.023*breath-.24*wave);
    right.rotation.set(-.05+.037*shift-.09*wave,0,.023*breath);
    // Two independent axes of a single atlas. No material swaps while speaking.
    face.offset.set(morningBlink(t+.65)<.46?.5:0,voice&&Math.sin(t*21+nod)>.02?.5:0);
  };
  return {actor,images};
}
