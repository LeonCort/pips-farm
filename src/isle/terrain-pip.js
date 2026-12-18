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
