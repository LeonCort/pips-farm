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
  tree:[
    [0,0,.02,0,-.14,-.23,-1,-2.15,-.26,.18],
    [.32,.09,-.17,-1.03,-.21,-.84,-1.75,-1.92,-1.46,1.02],
    [.59,.14,.37,.45,.13,-1.42,-1.57,-1.64,.26,.92],
    [.7,.15,.41,.69,.21,-1.35,-1.49,-1.51,.59,1.24],
    [.86,.05,.14,.21,.03,-.88,-1.53,-1.82,.15,.54],
    [1,0,.02,0,-.14,-.23,-1,-2.15,-.26,.18]],
  dig:[
    [0,0,.02,0,-.14,-.23,-1,-2.15,-.26,.18],
    [.16,.025,.08,-.14,.29,-.95,-1.58,-1.23,.17,.43],
    [.29,.015,.05,-.16,.33,-1.18,-1.62,-.91,.24,.63],
    [.43,.112,.44,.11,.4,-.79,-1.01,-.81,.22,.85],
    [.52,.12,.48,.12,.4,-.77,-1,-.8,.22,.84],
    [.64,.095,.33,-.01,.26,-.98,-1.33,-1.12,.14,.7],
    [.79,.015,-.09,.21,-.12,-1.25,-1.85,-1.77,.57,.89],
    [.88,.015,-.05,.17,-.06,-1.12,-1.68,-1.69,.53,.7],
    [1,0,.02,0,-.14,-.23,-1,-2.15,-.26,.18]],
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
    [0,0,.02,0,-.14,-.23,-1,.62,-.26,.18],
    [.075,.09,-.19,-.46,-.32,-1.7,-2.62,-.84,1.08,.67],
    [.225,.14,.48,.44,.28,-1.24,-1.45,1.26,.04,1.04],
    [.34,.045,.13,.09,.16,-.63,-1.19,.93,0,.32],
    [.66,.07,.25,.12,.33,-.74,-1.25,1.04,0,.25],
    [.735,.15,.46,.24,.39,-1,-1.36,1.31,0,.5],
    [.84,0,-.26,-.32,-.54,-1.52,-2.26,-.17,-1.02,1.65],
    [.92,.05,-.09,-.14,-.42,-.97,-1.69,.13,-.29,1.26],
    [1,0,.02,0,-.14,-.23,-1,.62,-.26,.18]],
  grow:[
    [0,0,.02,0,-.14,-.23,-1,0,-.26,.18],
    [.14,.047,-.08,-.24,.15,-.62,-1.54,-.22,-.34,.42],
    [.32,.17,.56,.27,.54,-1.42,-1.56,.72,.39,.98],
    [.53,.13,.39,.09,.41,-1.24,-1.62,.58,.17,.72],
    [.74,.17,.5,.24,.58,-1.4,-1.53,.81,.39,.92],
    [.9,.04,.05,-.1,.19,-.48,-1.32,-.14,-.2,.46],
    [1,0,.02,0,-.14,-.23,-1,0,-.26,.18]],
  bug:[
    [0,0,.02,0,-.14,-.23,-1,.62,-.26,.18],
    [.18,.035,-.04,-.29,-.31,-.88,-1.8,.92,-1.18,.52],
    [.32,.065,-.08,-.49,-.25,-1.09,-1.94,1.04,-1.52,.83],
    [.61,.095,.32,.46,.12,-1.32,-1.52,1.46,.63,1.02],
    [.69,.091,.31,.52,.14,-1.28,-1.47,1.49,.74,.96],
    [.84,.025,.06,.22,-.27,-1.08,-1.72,.95,.42,.55],
    [.88,.015,.02,.15,-.31,-.91,-1.57,.84,.34,.43],
    [1,0,.02,0,-.14,-.23,-1,.62,-.26,.18]],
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
function morningAct(r,lead,tool,keys,u){
  let i=1;
  while(i<keys.length-1&&u>keys[i][0])i++;
  const a=keys[i-1],b=keys[i],t=p2S(a[0],b[0],u);
  const pose=morningChannels;
  for(let j=1;j<a.length;j++)pose[j]=a[j]+(b[j]-a[j])*t;
  const [,dip,lean,turn,nod,upper,lower,pitch,yaw,spread]=pose;
  const hip=.624-dip,both=keys===morningKeys.shake||keys===morningKeys.dinner||keys===morningKeys.pitch;
  const heavy=keys===morningKeys.rock||keys===morningKeys.tree||keys===morningKeys.dig;
  const dig=keys===morningKeys.dig,net=keys===morningKeys.bug;
  const press=dig?p2S(.08,.27,u)*(1-p2S(.27,.43,u)):0;
  // Eyes find the target before the implement moves. Blink on effort,
  // then look up at the catch or the lifted soil before settling.
  if(!reduced&&!morningPrevious&&r.expression){
    const squeeze=dig&&u>=.395&&u<.468||net&&u>=.53&&u<.61;
    const reveal=dig&&u>=.71&&u<.84||net&&u>=.69&&u<.885;
    if(squeeze||reveal)r.expression(squeeze?1:3);
    else if(u>.065&&u<(dig?.67:net?.66:.52)&&keys!==morningKeys.dinner)r.expression(2);
  }
  strideBody(r,hip,lean,turn,-turn*.14,.014+.062*turn,nod,turn*.38);
  if(net)r.hg.rotation.y=.36*p2S(.04,.31,u)*(1-p2S(.7,1,u));
  r.pack.group.position.copy(r.torso.position);
  r.pack.group.rotation.copy(r.torso.rotation);
  for(const l of limbs){
    if(!l.arm){strideLeg(l,hip,l.s*.042+(l.s<0?.17*press:0),l.s<0?.105*press:0,0);continue;}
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
const morningChannels=new Float32Array(10);
