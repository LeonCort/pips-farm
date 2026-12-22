// Pip's Blender meshes are authored at standing height. The stride rig works
// in uncompressed units, including the tool sockets on the two wrists.
function pipOutfit(buffer){
  const outfit=campModel(buffer,'Pip'),parts=outfit.parts;
  for(const name of ['Face','Beanie','Wrap','ScarfEnd','Jeans','Jacket','Hand.L','Hand.R','Leg.L','Leg.R'])
    if(!parts.has(name))throw Error('Missing Pip mesh '+name);
  if(!outfit.motion.Walk||!outfit.motion.Run||!parts.get('Face').material.map || !parts.get('Jacket').isSkinnedMesh)throw Error('Invalid Pip outfit');
  return outfit;
}

function dressCampPip({parts,bones,motion,skeleton}){
  const r=PIP2.refs;
  if(!r?.p2Style?.openSmile||r.campLook)return false;
  r.campLook=true;
  pb.scale.set(.9,.74,.88);
  r.hg.scale.setScalar(r.look.head*1.17);
  // Preserve all motion anchors, the pack and held props. Retire only the
  // meshes built for the classic avatar.
  r.hg.clear();
  r.torso.clear();
  r.torso.geometry.dispose();
  const hips=pb.children.find(o=>o.isMesh&&o!==r.torso);
  if(hips)pb.remove(hips);
  // Convert the exported bind pose once into the stride controller's units.
  for(const bone of skeleton.bones)bone.position.y/=pb.scale.y;
  bones.Hips.updateWorldMatrix(false,true);
  skeleton.calculateInverses();
  for(const mesh of parts.values())if(mesh.isSkinnedMesh){
    mesh.geometry.scale(1,1/pb.scale.y,1);
    pb.add(mesh);
  }
  pb.add(bones.Hips);
  for(const joint of [bones.Hips,bones.Spine]){
    joint.userData.closetScale=pb.scale.y;
    for(const child of joint.children)if(child.name.startsWith('closet-'))closetStride(child,joint);
  }
  const hip=bones.Hips.position.y;
  const wrap=parts.get('Wrap');
  wrap.parent.remove(wrap);
  wrap.geometry.translate(0,hip*pb.scale.y,0).scale(1,1/pb.scale.y,1);
  r.torso.geometry=wrap.geometry;
  r.torso.material=wrap.material;
  r.torso.add(bones.Spine);
  bones.Spine.position.y=hip;
  const head=bones.Skull;
  r.hg.add(head);
  head.position.set(0,0,0);
  head.scale.set(1/pb.scale.x,1/pb.scale.y,1/pb.scale.z).divideScalar(r.hg.scale.x);
  r.portrait=parts.get('Face').material.map;
  // The bind pose is compressed vertically. Rotating inside that scale shears
  // the skull and lengthens the spine on a bow. Rotate in metres instead.
  if(!morningPrevious){
    const inverse=new T.Matrix4().makeScale(1/pb.scale.x,1/pb.scale.y,1/pb.scale.z);
    function rigidMatrix(){
      this.matrix.makeRotationFromQuaternion(this.quaternion).scale(pb.scale)
        .premultiply(inverse).scale(this.scale).setPosition(this.position);
      this.matrixWorldNeedsUpdate=true;
    }
    r.hg.updateMatrix=r.torso.updateMatrix=r.pack.group.updateMatrix=rigidMatrix;
  }
  // Old comparison outfits have just the smile and blink in one row.
  const expressive=r.portrait.image?.height===1024;
  r.expression=frame=>r.portrait.offset.set((frame===1||frame===3&&expressive)?.5:0,
    expressive&&frame>=2?.5:0);
  r.scarf=(turn,lift)=>bones.Scarf.rotation.set(-.2*lift,0,.19*turn);
  for(const l of limbs){
    const side=l.arm?-l.s:l.s,key=side<0?'.L':'.R';
    const old=l.g.children[0];
    l.g.remove(old);
    old.geometry.dispose();
    const a=bones[(l.arm?'Arm':'Thigh')+key],b=a.children[0],c=b.children[0];
    l.g.add(a);
    a.position.set(0,0,0);
    if(l.arm)parts.get('Hand'+key).geometry.scale(1,1/pb.scale.y,1);
    l.bend=(upper,lower,end)=>{
      a.rotation.set(upper,0,0);
      b.rotation.set(lower-upper,0,0);
      c.rotation.set(end-lower,0,0);
    };
    l.chain=[a,b,c];
    if(l.arm)l.partner=limbs.find(o=>o.arm&&o!==l);
  }
  r.campStride=(cycle,w,run)=>{
    motion.Idle.apply(time/motion.Idle.duration%1,1);
    motion.Walk.apply(cycle,w);
    motion.Run.apply(cycle,run);
    bones.Hips.position.set(0,hip,0);
    head.rotation.x+=.095;
    return bones.Spine.rotation;
  };
  return true;
}

// First Morning acting beats. Phase, knee compression, lean, twist, gaze,
// upper arm, forearm, prop pitch, prop yaw, free arm spread. Angles in radians.
// Two-handed rows instead end in shoulder-relative grip X/Y/Z, pitch/yaw/roll and stride.
// Keep the cast and catch on the float's clock and the pour inside the splash.
const morningKeys={
  rock:[
    [0,0,.02,0,-.14,-.23,-1,-2.15,-.26,.18],
    [.31,.085,-.18,-.46,-.36,-1.42,-1.92,-2.32,-1.62,.75],
    [.54,0,-.34,-.53,-.42,-1.79,-2.26,-2.66,-1.87,1.08],
    [.745,.205,.69,.32,.49,-1.15,-1.39,-1.12,.24,1.34],
    [.81,.216,.74,.34,.51,-1.09,-1.32,-1.06,.24,1.15],
    [.91,.085,.29,.12,.19,-.86,-1.51,-1.52,.07,.63],
    [1,0,.02,0,-.14,-.23,-1,-2.15,-.26,.18]],
  // Pip faces local +Z, so +X is his left. Coil on that side and
  // plant before the shoulders unwind. The blade travels across the grain.
  tree:[
    [0,.025,.06,0,.03,-.12,-.17,.23,-2.14,-.22,0,0],
    [.11,.062,.105,.17,.04,.05,-.16,.31,-1.71,.32,0,.023],
    [.355,.106,.045,1.15,.025,.37,-.062,.025,-1.83,2.58,0,.16],
    [.59,.124,.28,-.24,.035,-.015,-.12,.375,-1.59,.55,0,.16],
    [.665,.166,.345,-.65,.21,-.117,-.145,.32,-1.535,.52,0,.16],
    [.803,.122,.215,-.57,.14,-.205,-.175,.235,-1.56,-.11,0,.151],
    [1,.025,.06,0,.03,-.12,-.17,.23,-2.14,-.22,0,0]],
  dig:[
    [0,.02,.08,0,.14,0,-.15,.25,-1.47,.15,0,0],
    [.17,.03,-.21,.34,.22,.11,.11,.24,-1.23,.52,0,.11],
    [.28,0,-.13,.24,.31,.07,.16,.29,-.73,.26,0,.18],
    [.43,.18,.61,-.08,.34,.055,-.16,.32,-.67,.02,0,.18],
    [.51,.19,.64,-.1,.32,.055,-.15,.31,-.67,.02,0,.18],
    [.63,.20,.71,-.19,.33,-.04,-.24,.21,-.96,.07,0,.18],
    [.76,.02,-.17,.23,-.27,.1,.07,.31,-1.95,.49,0,.17],
    [.83,0,-.25,.51,-.47,.12,.15,.25,-2.36,.98,0,.16],
    [.91,.045,-.06,.32,-.15,.06,.02,.26,-1.92,.55,0,.08],
    [1,.02,.08,0,.14,0,-.15,.25,-1.47,.15,0,0]],
  pitch:[
    [0,0,.02,0,-.14,.21,-.21,0,0,.18],
    [.14,.18,.62,-.2,.46,-.63,-.82,0,0,-.12],
    [.27,0,-.25,.04,-.51,-2.27,-2.61,0,0,.46],
    [.36,.19,.63,.24,.48,-.74,-.95,0,0,.1],
    [.52,.03,-.21,-.27,-.32,-1.72,-2.21,0,0,.61],
    [.66,.17,.55,-.4,.42,-.8,-1.04,0,0,.04],
    [.8,0,-.22,.16,-.46,-2.02,-2.42,0,0,.53],
    [.9,.14,.45,.27,.39,-.91,-1.25,0,0,.09],
    [1,0,.02,0,-.14,.21,-.21,0,0,.18]],
  seed:[
    [0,0,.02,0,-.14,.21,-.21,0,0,.18],
    [.23,.12,.22,-.47,.36,-.14,-1.72,0,-.63,.32],
    [.51,.19,.61,.18,.58,-1.02,-1.29,0,.08,.91],
    [.72,.09,.38,.72,.39,-1.15,-1.43,0,.99,1.18],
    [1,0,.02,0,-.14,.21,-.21,0,0,.18]],
  fish:[
    [0,.02,.06,0,.05,.04,-.13,.25,.89,.17,0,0],
    [.085,.09,-.29,.62,-.52,.14,.12,.23,-.33,.08,-.78,.09],
    [.13,.06,-.18,.54,-.38,.13,.18,.25,-.27,.09,-.73,.16],
    [.222,.17,.64,-.38,.23,.01,-.04,.36,1.51,-.06,-.03,.17],
    [.31,.065,.21,-.08,.03,.01,-.08,.28,.84,.15,-.13,.17],
    [.45,.06,.18,0,.18,0,-.12,.24,1.04,.14,0,.17],
    [.58,.08,.28,.06,.29,0,-.15,.24,1.18,.09,0,.17],
    [.65,.04,.13,.01,.04,0,-.08,.25,.96,.08,-.11,.17],
    [.733,.19,.68,-.22,.42,0,-.16,.31,1.55,0,0,.17],
    [.825,.02,-.39,.34,-.6,.09,.16,.29,-.06,.11,-.54,.17],
    [.865,0,-.35,.42,-.57,.12,.19,.24,-.12,.1,-.64,.15],
    [.928,.09,-.08,.16,-.28,.06,.05,.28,.46,.23,-.2,.07],
    [1,.02,.06,0,.05,.04,-.13,.25,.89,.17,0,0]],
  grow:[
    [0,0,.02,0,-.14,-.23,-1,0,-.26,.18],
    [.14,.047,-.08,-.24,.15,-.62,-1.54,-.22,-.34,.42],
    [.32,.17,.56,.27,.54,-1.42,-1.56,.72,.39,.98],
    [.53,.13,.39,.09,.41,-1.24,-1.62,.58,.17,.72],
    [.74,.17,.5,.24,.58,-1.4,-1.53,.81,.39,.92],
    [.9,.04,.05,-.1,.19,-.48,-1.32,-.14,-.2,.46],
    [1,0,.02,0,-.14,-.23,-1,0,-.26,.18]],
  bug:[
    [0,.04,.12,0,-.21,.035,-.14,.24,.93,.12,-.12,0],
    [.13,.14,.19,.12,-.43,.04,-.17,.22,.71,.22,-.23,.04],
    [.325,.01,-.24,-.24,-.58,.055,.175,.25,-.2,.17,-.43,.18],
    [.414,0,-.2,-.18,-.46,.06,.205,.26,-.12,.12,-.41,.2],
    [.58,.20,.69,.1,.44,.01,-.17,.28,1.907,0,0,.2],
    [.68,.21,.72,.09,.48,.01,-.18,.27,1.907,0,0,.2],
    [.79,.16,.53,0,.4,.015,-.115,.24,1.64,.07,-.04,.2],
    [.915,.025,-.12,-.12,-.31,.05,.06,.27,.87,.18,-.23,.09],
    [1,.04,.12,0,-.21,.035,-.14,.24,.93,.12,-.12,0]],
  // Two bites, a happy lean back and a big arms-up finish.
  dinner:[
    [0,0,.02,0,-.14,.21,-.21,0,0,.18],
    [.14,.08,.23,.08,.31,-.8,-1.62,0,0,-.26],
    [.26,.02,-.09,0,.17,-1.26,-2.61,0,0,-.33],
    [.39,.09,.19,-.08,.38,-.74,-1.56,0,0,-.25],
    [.53,.02,-.11,0,.14,-1.29,-2.65,0,0,-.34],
    [.68,.07,.17,.07,.31,-.79,-1.63,0,0,-.28],
    [.75,.16,.39,0,.35,-.32,-1.12,0,0,.28],
    [.83,0,-.17,0,-.5,-.15,-.36,0,0,2.38],
    [.93,.04,-.05,.12,-.31,-.1,-.38,0,0,2.12],
    [1,0,.02,0,-.14,.21,-.21,0,0,.18]],
  shake:[
    [0,0,.02,0,-.14,.21,-.21,0,0,.18],
    [.16,.08,.28,.05,-.45,-1.46,-1.82,0,0,.12],
    [.29,.13,-.13,-.26,-.65,-1.03,-2.12,0,0,.21],
    [.43,.095,.46,.18,-.34,-1.51,-1.64,0,0,.1],
    [.57,.12,-.15,-.18,-.66,-1.1,-2.1,0,0,.2],
    [.73,0,-.19,0,-.4,-.54,-.94,0,0,1.41],
    [.91,.09,.27,.08,.54,.15,-.31,0,0,.63],
    [1,0,.02,0,-.14,.21,-.21,0,0,.18]]
};
// The river catch holds the lift, then goes straight to rest. Replaying
// the old airborne swing here would whip the rod sideways through the fish.
const riverLanding=(()=>{
  const keys=morningKeys.fish,i=keys.findIndex(k=>k[0]>.785);
  const a=keys[i-1],b=keys[i],t=p2S(a[0],b[0],.785);
  return [[.968,...a.slice(1).map((v,j)=>v+(b[j+1]-v)*t)],keys[keys.length-1]];
})();
function morningAct(r,lead,tool,keys,u){
  let i=1;
  while(i<keys.length-1&&u>keys[i][0])i++;
  const a=keys[i-1],b=keys[i],t=p2S(a[0],b[0],u);
  const pose=morningChannels;
  for(let j=1;j<a.length;j++)pose[j]=a[j]+(b[j]-a[j])*t;
  // The head trails the shoulders, reaching peak speed at the bark.
  if(keys===morningKeys.tree&&b[0]===.59){
    const f=(u-a[0])/(b[0]-a[0]);
    pose[9]=a[9]+(b[9]-a[9])*f*f;
  }
  const [,dip,lean,turn,nod,upper,lower,pitch,yaw,spread]=pose;
  const hip=.624-dip,both=keys===morningKeys.shake||keys===morningKeys.dinner||keys===morningKeys.pitch;
  const dig=keys===morningKeys.dig,net=keys===morningKeys.bug,tree=keys===morningKeys.tree;
  const heavy=keys===morningKeys.rock||tree||dig;
  if(a.length===12&&lead.partner&&tool){
    // Shift off the back foot before the hands come through. The planted
    // foot stays fixed while the rear heel rolls up under the follow-through.
    const drive=tree?smooth(.345,.565,u)*(1-smooth(.68,.92,u)):0;
    const step=pose[11],shift=step*(.14+.52*lean)+.038*drive;
    const blink=dig?u>.397&&u<.484:net?u>.525&&u<.62:tree?u>.55&&u<.65:
      (u>.18&&u<.22||u>.745&&u<.79);
    const wow=dig?u>.715&&u<.91:net?u>.75&&u<.966:tree?false:
      (u>.62&&u<.702||u>.797&&u<.935);
    if(!reduced)r.expression?.(blink?1:wow?3:u>.055&&u<.8?2:0);
    strideBody(r,hip,lean,turn,-turn*.17,.014+turn*.09,nod,turn*(tree?.17:.42));
    pb.position.z=shift*pb.scale.z;
    morningHands(lead,lead.partner,tool,keys,pose,u);
    // Counter the hip translation at the ankles so the planted foot stays put.
    const lift=dig?.155:net?.22:.13,span=dig?.18:net?.2:tree?.16:.17;
    for(const l of limbs)if(!l.arm){
      const front=l.s<0;
      strideLeg(l,hip,l.s*.042+(front?step:-step*.28)-shift,
        front?lift*Math.sin(Math.PI*Math.min(1,step/span)):0,front?0:.26*drive);
    }
    r.pack.group.position.copy(r.torso.position);r.pack.group.rotation.copy(r.torso.rotation);
    return;
  }
  if(!reduced&&!morningPrevious&&r.expression){
    const meal=keys===morningKeys.dinner,rock=keys===morningKeys.rock;
    const blink=meal?(u>.23&&u<.31||u>.51&&u<.59):rock?u>.71&&u<.8:
      keys===morningKeys.pitch?u>.325&&u<.39:keys===morningKeys.seed&&u>.46&&u<.53;
    const wow=meal?u>.79&&u<.95:rock?u>.83&&u<.94:
      keys===morningKeys.grow?u>.78&&u<.9:keys===morningKeys.seed?u>.62&&u<.84:
      keys===morningKeys.pitch&&u>.82&&u<.93;
    if(blink||wow)r.expression(blink?1:3);
    else if(!meal&&u>.065&&u<(rock?.71:.52))r.expression(2);
  }
  strideBody(r,hip,lean,turn,-turn*.14,.014+.062*turn,nod,turn*.38);
  r.pack.group.position.copy(r.torso.position);
  r.pack.group.rotation.copy(r.torso.rotation);
  for(const l of limbs){
    if(!l.arm){strideLeg(l,hip,l.s*.042,0,0);continue;}
    if(l===lead||both){
      const flare=heavy?.14*Math.max(0,-yaw):keys===morningKeys.fish?.29*Math.max(0,-pitch+.6):0;
      l.g.rotation.z=-l.s*(both?spread:.31+.24*Math.abs(yaw)+flare);
      l.g.rotation.y=keys===morningKeys.grow?.59*p2S(0,.24,u)*(1-p2S(.78,1,u)):
        yaw*(keys===morningKeys.rock?.81:.45);
      l.bend(upper,lower,lower+.12);
      if(!both&&tool)strideGrip(l,tool,upper,lower,lower+.12,pitch,yaw,heavy?(keys===morningKeys.tree?Math.PI/2:Math.PI):0,keys===morningKeys.grow?0:.36);
    }else{
      l.g.rotation.z=-l.s*spread;
      l.bend(.21+turn,.21+turn-.48-dip,turn-.14);
    }
  }
}
const morningChannels=new Float32Array(12);

// Both mittens share a shaft. Choose the centre inside the intersection of
// the two reach spheres, then solve the elbows without stretching either arm.
const morningHands=(()=>{
  const v=()=>new T.Vector3(),axis=v(),centre=v(),half=v(),ray=v(),delta=v(),target=v(),
    upper=v(),fore=v(),elbow=v(),pole=v(),dir=v(),local=v(),q=new T.Quaternion();
  function solve(l,point){
    const [,b,c]=l.chain;
    l.g.rotation.set(0,0,0);l.bend(0,0,0);
    upper.copy(b.position);
    fore.set(-l.s*.054,-.056,.003).add(c.position);
    dir.subVectors(point,l.g.position);
    const d=dir.length(),a=upper.length(),f=fore.length(),along=(a*a+d*d-f*f)/(2*d);
    dir.divideScalar(d);
    pole.set(-l.s*.84,-1,-.28);
    pole.addScaledVector(dir,-pole.dot(dir)).normalize();
    elbow.copy(dir).multiplyScalar(along).addScaledVector(pole,Math.sqrt(Math.max(0,a*a-along*along)));
    l.g.quaternion.setFromUnitVectors(upper.normalize(),local.copy(elbow).normalize());
    local.subVectors(point,l.g.position).sub(elbow).normalize().applyQuaternion(q.copy(l.g.quaternion).invert());
    b.quaternion.setFromUnitVectors(fore.normalize(),local);
  }
  const paired=(lead,other,tool,keys,pose,u)=>{
    const heavy=keys===morningKeys.tree||keys===morningKeys.dig;
    tool.rotation.set(pose[8],pose[9],pose[10],'YXZ');
    // Roll the cutting edge from the carry grip to local -X for the
    // left-to-right pass, then lower it only after it clears the trunk.
    if(keys===morningKeys.tree){
      const roll=smooth(0,.19,u)*(1-smooth(.8,1,u));
      tool.rotateY(tool.userData.axe?Math.PI+roll*Math.PI/2:-Math.PI/2);
    }else if(heavy)tool.rotateY(Math.PI/2);
    axis.set(0,heavy?-1:1,0).applyQuaternion(tool.quaternion);
    half.copy(axis).multiplyScalar(.068);
    centre.addVectors(lead.g.position,other.g.position).multiplyScalar(.5);
    delta.subVectors(other.g.position,centre).sub(half);
    ray.set(pose[5],pose[6],pose[7]);
    const length=ray.length();
    ray.normalize();
    const dot=Math.abs(delta.dot(ray));
    const reach=Math.sqrt(Math.max(0,.398*.398-delta.lengthSq()+dot*dot))-dot;
    centre.addScaledVector(ray,Math.min(reach,length));
    solve(lead,target.copy(centre).sub(half));
    solve(other,target.copy(centre).add(half));
    tool.quaternion.premultiply(q.copy(lead.g.quaternion).invert());
    const grip=tool.userData.axe?.36-.068*smooth(.4,.59,u)*(1-smooth(.66,.84,u)):.36;
    tool.position.set(0,grip*tool.scale.y,0).applyQuaternion(tool.quaternion)
      .add(local.copy(centre).sub(half).sub(lead.g.position).applyQuaternion(q));
    tool.visible=true;
  };
  paired.reach=solve;return paired;
})();

// Keep the first reach at full speed. Give the return the extra time from
// Leon's 0.75x preview, including on the shorter shell and apple actions.
const morningPickupTime=.48/.75;
function morningPickupPhase(u){
  return u<.45?u/.75:.6+.4*(u-.45)/.55;
}

// Keep the spoken reply for the studio and future lines spoken by Pip.
const morningOldAttention=typeof location!=='undefined'&&new URLSearchParams(location.search).get('attention')==='previous';
function morningReply(r,u,side,look=0){
  if(!r?.campStride||reduced||morningPrevious)return;
  const beat=Math.sin(Math.PI*u),open=smooth(.08,.32,u)*(1-smooth(.61,.94,u));
  const dip=smooth(0,.15,u)*(1-smooth(.15,.31,u));
  const nod=smooth(.43,.58,u)*(1-smooth(.58,.8,u));
  const hip=.624-.083*dip-.045*nod;
  strideBody(r,hip,.022+.28*dip-.13*open+.17*nod,side*.26*open,
    -side*.1*beat,.014+side*.063*beat,-.145+look+.27*dip-.24*open+.32*nod,-side*.17*open);
  for(const l of limbs){
    if(!l.arm){strideLeg(l,hip,l.s*.042,0,0);continue;}
    const offer=l.s===side;
    l.g.rotation.z=-l.s*(.18+(offer?.91:.26)*open);
    l.g.rotation.y=l.s*.21*open;
    const a=.18-(offer?1.38:.75)*open,b=a-.39-(offer?.49:1.04)*open;
    l.bend(a,b,b+.26*open);
  }
  r.pack.group.position.copy(r.torso.position);r.pack.group.rotation.copy(r.torso.rotation);
  r.expression(dip>.84?1:u>.23&&u<.45||u>.55&&u<.68?3:0);
}
function morningConversation(r,card,dt,look){
  const writer=card?.writer;
  if(!writer||!r?.campStride||reduced||morningPrevious)return;
  if(writer.beat!==(card.heard||0)){
    card.heard=writer.beat;card.response=0;
  }
  if(card.response==null)return;
  card.response=Math.min(1,card.response+dt/.82);
  if(morningOldAttention||card.pipSpeaking)morningReply(r,card.response,card.heard%2?1:-1,look);
  else{
    // Outdoors morningListener already nods. Indoors the room owns the pose.
    const dip=Math.sin(Math.PI*Math.min(1,card.response*1.52))**2;
    r.hg.rotation.x+=.22*dip;
    r.hg.position.y-=.014*dip;
  }
  if(card.response===1)card.response=null;
}

// Bed-local coordinates. Sit on the foot of the cot before reclining about
// the hips. The same key poses run in reverse for a short wake-up stretch.
// At home Pip already stands beside the bed ("near"), so Pip hops up instead
// of walking: turn, tuck the legs, up and over the edge.
const morningBedTime=3.65;
function morningBedPose(r,t,wake=false,near=false){
  const sit=near?smooth(.42,.68,t):smooth(.68,1.13,t),lie=smooth(1.69,2.52,t);
  const reach=smooth(.79,1.34,t)*(1-smooth(1.52,2.14,t));
  const rest=smooth(2.07,2.67,t),breath=.5-.5*Math.cos((t-2.5)*5);
  const travel=smooth(0,.82,t),walk=Math.sin(Math.PI*(near?smooth(.2,.58,t):travel));
  const step=near?0:Math.sin(4*Math.PI*travel)*(wake?-1:1)*walk;
  const curl=.19*rest,hip=.624-(near?0:.081*sit*(1-lie))-.039*walk;
  strideBody(r,hip,.025+.31*sit*(1-lie)-.37*reach+.046*rest*breath,0,
    .048*rest,0,-.12+.32*sit-.62*reach-.15*lie+.045*rest*breath,-.4*rest);
  for(const l of limbs){
    if(!l.arm){
      const knee=sit*(1-lie),bend=curl*(l.s>0?1:.52);
      if(near){
        const crouch=Math.acos(Math.min(1,(hip-.126)/.516))*(1-sit);
        // Legs straight out on the covers. Only the back goes down from here.
        l.bend(-1.48*knee-bend-crouch,-1.43*knee+bend+crouch,.1*rest-1.35*knee);
      }else if(t<.68)strideLeg(l,hip,l.s*(.042+.22*step),.12*Math.max(0,step*l.s),0);
      else l.bend(-1.43*knee-bend,.11*knee+bend,.1*rest);
    }else{
      l.g.rotation.z=-l.s*(.18+1.93*reach+.22*sit*(1-lie)-.28*rest);
      const a=.17-.46*sit+.29*rest-.29*reach+.47*l.s*step;
      l.bend(a,a-.34-.17*rest-.34*reach,a-.41-.15*rest);
    }
  }
  r.pack.group.position.copy(r.torso.position);r.pack.group.rotation.copy(r.torso.rotation);
  r.expression(t>(wake?2.54:1.82)?1:reach>.52?3:t>.56&&t<.77?1:0);
}
function morningBedPlace(root,from,bed,t,wake){
  if(bed.near){morningBedHop(root,from,bed,t);return;}
  const f=smooth(0,1.11,t),lie=smooth(1.69,2.52,t),a=bed.mesh.rotation.y;
  const z=.79-.22*lie;
  const x=bed.x+z*Math.sin(a),back=bed.z+z*Math.cos(a),hop=smooth(.66,1.11,t);
  const heading=Math.atan2(x-from.x,back-from.z)+(wake?Math.PI:0);
  const turn=Math.atan2(Math.sin(heading-a),Math.cos(heading-a));
  root.position.set(x,0,back).lerp(from,1-f);
  root.position.y=from.y+(.3-from.y)*hop+.414*lie+.13*Math.sin(Math.PI*hop);
  root.rotation.set(-1.48*lie,a+turn*(1-smooth(.48,1,t)),0,'YXZ');
}

// Up first and then across, so the feet clear the edge. Runs backwards to get
// up again. bed.yaw is where Pip looks while standing, or none to keep facing
// the foot of the bed.
function morningBedHop(root,from,bed,t){
  const a=bed.mesh.rotation.y,tilt=1.48*smooth(1.69,2.52,t);
  // Turn about the hips, so they and the legs stay put on the mattress.
  const z=.494*Math.sin(tilt)+.078,y=.759-.494*Math.cos(tilt);
  const rise=smooth(.42,.82,t),over=smooth(.54,1.08,t),turn=(bed.yaw??a)-a;
  root.position.set(from.x+(bed.x+z*Math.sin(a)-from.x)*over,
    from.y+(y-from.y)*rise+bed.leap*Math.sin(Math.PI*smooth(.42,1.12,t)),
    from.z+(bed.z+z*Math.cos(a)-from.z)*over);
  root.rotation.set(-tilt,a+Math.atan2(Math.sin(turn),Math.cos(turn))*(1-smooth(0,.4,t)),0,'YXZ');
}
// Breathing repeats. The earliest moment in bed that looks just like t.
function morningBedRest(t){
  const beat=(t-2.5)*5%(2*Math.PI);
  return t<=2.7?t:Math.max(2.7,2.5+Math.min(beat,2*Math.PI-beat)/5);
}

// A bite has three beats: offer the fruit to the mouth, bite, then chew
// with the apple lowered. Never shrink it on the way up.
const morningAppleHand=new T.Vector3();
function morningEat(r,arm,apple,u,seated=false){
  const sit=seated?smooth(0,.13,u)*(1-smooth(.86,1,u)):0;
  const start=u<.33?0:u<.59?.26:.52;
  const t=u-start;
  const lift=smooth(.073,.172,t)*(1-smooth(.215,.314,t));
  const bite=smooth(.166,.196,t)*(1-smooth(.208,.248,t));
  const chew=smooth(.214,.246,t)*(1-smooth(.305,.33,t))*(.5+.5*Math.cos(t*126));
  const yum=smooth(.773,.842,u)*(1-smooth(.88,.965,u));
  const size=.72-.17*smooth(.191,.21,u)-.16*smooth(.451,.47,u)-.39*smooth(.711,.736,u);
  const hip=.624-.4*sit-.045*bite-.025*chew;
  strideBody(r,hip,.04+.15*lift+.15*sit-.24*yum,-.18*lift,.08*lift,.012,
    .08-.19*lift+.21*bite+.1*chew-.42*yum,-.18-.08*lift);
  r.pack.group.position.copy(r.torso.position);r.pack.group.rotation.copy(r.torso.rotation);
  for(const l of limbs){
    if(!l.arm){
      if(sit)l.bend(-1.62*sit,-.93*sit,-1.07*sit);
      else strideLeg(l,hip,l.s*.042,0,0);
    }else if(l!==arm){
      l.g.rotation.z=-l.s*(.24+.16*lift+.35*yum);
      l.bend(.19-.68*sit-.9*yum,-.27-.62*sit-1.42*yum,-.2-.7*sit-1.47*yum);
    }
  }
  const palm=morningAppleHand;
  palm.set(-.088+.197*lift,-.21+(.347-.072*size)*lift+.065*sit*(1-lift),.246+.086*lift).add(arm.g.position);
  morningHands.reach(arm,palm);
  arm.chain[2].updateWorldMatrix(true,false);
  arm.chain[2].localToWorld(palm.set(-.054,-.056,.003));
  apple.parent.worldToLocal(palm);
  apple.position.copy(palm);
  // Tip the stem away from the eyes as Pip turns the fruit for each bite.
  apple.rotation.z=(.39+.36*start)*lift;
  apple.position.x+=.12*size*Math.sin(apple.rotation.z);
  apple.position.y-=size*.01;
  apple.scale.setScalar(size);
  r.expression(bite>.53||yum>.45?1:lift>.65&&t<.19?3:0);
}

// Both tools start with a wooden handle. Set the brass collar with two
// light taps, hold the wind-up, then drive it home with a third knock.
const morningPrizeTime=1.87,morningCraftTime=2.16,morningKnocks=[.23,.42,.76];
function morningBench(craft,studio){
  const rig=new T.Group(),arm=limbs.find(l=>l.arm&&l.g.position.x<0);
  rig.name='Workshop action';rig.visible=false;pip.add(rig);
  const piece=craft(add=>{
    const b=campJoinery(add,'sandedWood');
    // A child's step brings Pip up to the adult worktop.
    b(0,.15,0,.78,.28,.54,'#986239');
    b(0,.28,0,.81,.065,.56,'#de9a4f');
    if(studio){
      b(0,.92,.79,1.66,.18,.91,'#d69959');
      for(const x of [-.68,.68])for(const z of [.48,1.1])b(x,.41,z,.13,.84,.13,'#85482a');
    }
  });
  const handle=craft(add=>{
    add(cyl(.049,.049,.89,12).rotateZ(Math.PI/2).translate(-.055,1.06,.525),'#ad673a','wood');
    add(cyl(.063,.063,.14,12).rotateZ(Math.PI/2).translate(-.32,1.06,.525),'#edaf42','brass');
  });
  piece.position.y=handle.position.y=-.31;
  const hammer=craft(add=>{
    add(cyl(.032,.039,.49,10).rotateX(.79).translate(0,.117,.117),'#99512c','wood');
    const b=campJoinery(add,'wood');
    b(0,.30,.30,.19,.24,.18,'#945130');
    for(const y of [.191,.409])b(0,y,.30,.2,.043,.19,'#ffb949','brass',.012);
  });
  hammer.name='Bench mallet';rig.add(piece,handle,hammer);
  const palm=new T.Vector3();
  function grip(l,x,y,z){
    palm.set(x,y,z).sub(pb.position).divide(pb.scale);
    morningHands.reach(l,palm);
  }
  function pose(r,u){
    const high=smooth(0,.15,u)-smooth(.155,.23,u)+.69*(smooth(.23,.34,u)-smooth(.34,.42,u))+
      1.33*(smooth(.42,.61,u)-smooth(.67,.76,u))+.36*(smooth(.76,.85,u)-smooth(.86,1,u));
    let hit=0;
    for(const beat of morningKnocks)hit+=smooth(beat-.05,beat,u)*(1-smooth(beat,beat+.09,u));
    const grin=smooth(.79,.91,u),hip=.624-.028*hit+.015*high;
    strideBody(r,hip,.16-.14*high+.05*hit,-.12*high,.045*high,0,-.06-.06*high+.025*hit-.29*grin,-.21);
    r.pack.group.position.copy(r.torso.position);r.pack.group.rotation.copy(r.torso.rotation);
    pb.position.z=.125;
    for(const l of limbs)if(!l.arm)strideLeg(l,hip,l.s*.042-.115,0,0);
    grip(arm.partner,.19,.796,.462);
    grip(arm,-.32-.094*high,.644+.187*high,.225-.014*high);
    arm.chain[2].updateWorldMatrix(true,false);
    arm.chain[2].localToWorld(hammer.position.set(-.054,-.056,.003));
    pip.worldToLocal(hammer.position);
    hammer.rotation.x=-.62*high;
    r.expression(hit>.7?1:grin>.45?3:2);
  }
  const prize={yaw:0},offset=new T.Vector3(),up=new T.Vector3(0,1,0);
  const shade=studio?null:new T.Mesh(new T.PlaneGeometry(1.09,.73).rotateX(-Math.PI/2),
    new T.MeshBasicMaterial({map:campTextiles().spot,color:0x263e48,transparent:true,opacity:.37,depthWrite:false}));
  if(shade)rig.add(shade);
  function play(r,t,awards,item,yaw){
    const working=t<morningCraftTime;
    hammer.visible=handle.visible=working;
    pip.rotation.y=yaw;rig.rotation.y=0;rig.position.set(0,0,0);
    if(shade)shade.visible=!working;
    if(working){pose(r,t/morningCraftTime);return;}
    // Turn Pip toward the player but leave the bench and step planted.
    prize.yaw=yaw;r.expression(0);
    const progress=(t-morningCraftTime)/morningPrizeTime;
    const raise=landingPose(prize,progress);
    rig.rotation.y=yaw-pip.rotation.y;
    if(!studio){
      // Hop down onto the rug during the turn. Counter the motion on the
      // fixture so the step stays fixed as Pip leaves it.
      const hop=smooth(0,.255,progress);
      offset.set(-.65*hop,.27*Math.sin(Math.PI*hop)-.31*hop,1.24*hop);
      pip.position.add(offset);
      rig.position.copy(offset).negate().applyAxisAngle(up,-pip.rotation.y);
      shade.position.copy(offset).applyAxisAngle(up,-yaw);shade.position.y=-.328;
      shade.material.opacity=.19*hop;
    }
    const reveal=smooth(.294,.39,progress)*(1-smooth(.81,.925,progress));
    if(reveal>0)awards.show(item,raise,reveal,progress);
    else awards.hide();
  }
  return {rig,play};
}
