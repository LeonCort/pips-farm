// Pip's Blender meshes are authored at standing height. The stride rig works
// in uncompressed units, including the tool sockets on the two wrists.
function pipOutfit(buffer){
  const outfit=campModel(buffer,'Pip'),parts=outfit.parts;
  for(const name of ['Face','Beanie','Wrap','ScarfEnd','Jeans','Jacket','Hand.L','Hand.R','Leg.L','Leg.R'])
    if(!parts.has(name))throw Error('Missing Pip mesh '+name);
  if(!parts.get('Face').material.map || !parts.get('Jacket').isSkinnedMesh)throw Error('Invalid Pip outfit');
  return outfit;
}

function dressCampPip({parts}){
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
  const take=name=>{
    const mesh=parts.get(name);
    parts.delete(name);
    mesh.geometry.scale(1,1/pb.scale.y,1);
    mesh.position.set(0,0,0);
    return mesh;
  };
  pb.add(take('Jeans'));
  const jacket=take('Jacket');
  pb.add(jacket);
  const spine=new T.Bone(),bones=[spine],inverse=[new T.Matrix4()];
  r.torso.add(spine);
  for(const l of limbs){
    const side=l.arm?-l.s:l.s,key=side<0?'L':'R';
    const old=l.g.children[0];
    if(!l.arm){
      const leg=take('Leg.'+key);
      old.geometry.dispose();
      old.geometry=leg.geometry;
      old.material=leg.material;
      strideRig(l);
      continue;
    }
    l.g.remove(old);
    old.geometry.dispose();
    const shoulder=new T.Bone(),elbow=new T.Bone(),wrist=new T.Bone();
    l.g.add(shoulder);
    shoulder.add(elbow);
    elbow.add(wrist);
    elbow.position.y=-.192;
    wrist.position.y=-.158;
    wrist.add(take('Hand.'+key));
    const i=side<0?1:2;
    bones[i]=shoulder;bones[i+2]=elbow;
    inverse[i]=new T.Matrix4().makeTranslation(-side*.211,-1.042,0);
    inverse[i+2]=new T.Matrix4().makeTranslation(-side*.211,-.85,0);
    l.bend=(upper,lower,hand)=>{
      shoulder.rotation.x=upper;
      elbow.rotation.x=lower-upper;
      wrist.rotation.x=hand-lower;
    };
  }
  jacket.bind(new T.Skeleton(bones,inverse),new T.Matrix4());
  jacket.frustumCulled=false;
  const wrap=take('Wrap');
  r.torso.geometry=wrap.geometry;
  r.torso.material=wrap.material;
  const tail=new T.Group();
  tail.position.copy(parts.get('ScarfEnd').position);
  tail.position.y/=pb.scale.y;
  r.torso.add(tail);
  for(const name of parts.keys())if(name==='ScarfEnd'||name.startsWith('Tassel'))tail.add(take(name));
  r.scarf=(turn,lift)=>tail.rotation.set(-.2*lift,0,.19*turn);
  const head=new T.Group();
  head.scale.set(1/pb.scale.x,1/pb.scale.y,1/pb.scale.z).divideScalar(r.hg.scale.x);
  head.rotation.x=.095;
  r.hg.add(head);
  r.portrait=parts.get('Face').material.map;
  for(const mesh of parts.values()){
    mesh.position.set(0,0,0);
    head.add(mesh);
  }
  return true;
}
