// The Blender mayor uses the origins in tools/mayor.py as animation pivots.
// Only the landing camp requests this GLB. The classic actor covers load errors.
async function loadMayor(buffer){
  const {actor,images}=mayorGLB(buffer);
  await Promise.all(images.map(async ({texture,bytes})=>{
    const url=URL.createObjectURL(new Blob([bytes],{type:'image/png'}));
    try{
      const img=new Image();
      img.src=url;
      await img.decode();
      texture.image=img;
      texture.needsUpdate=true;
    }finally{URL.revokeObjectURL(url);}
  }));
  return actor;
}

function mayorGLB(buffer){
  const {doc,start,check,read}=islandBinaryMesh(buffer,'Mayor');
  const images=doc.images.map(image=>{
    const v=doc.bufferViews[image.bufferView],texture=new T.Texture();
    check(image.mimeType==='image/png' && v.buffer===0);
    texture.flipY=false;
    return {texture,bytes:new Uint8Array(buffer,start+v.byteOffset,v.byteLength)};
  });
  const materials=doc.materials.map(m=>{
    const id=m.pbrMetallicRoughness.baseColorTexture?.index;
    const map=id===undefined?null:images[doc.textures[id].source].texture;
    const material=islandTint(['Portrait','Felt'].includes(m.name)?'fur':'cloth',{vertexColors:true,map});
    if(material.isMeshStandardMaterial){
      material.roughness=1;
      material.metalness=0;
    }
    return material;
  });
  const actor=new T.Group(),parts=new Map();
  actor.name='Camp resident';
  for(const node of doc.nodes){
    check(!parts.has(node.name)&&!node.rotation&&!node.scale&&!node.matrix);
    const mesh=doc.meshes[node.mesh],p=mesh.primitives[0],a=p.attributes;
    check(mesh.primitives.length===1 && (p.mode===undefined||p.mode===4));
    const pos=read(a.POSITION,'VEC3',5126,3),norm=read(a.NORMAL,'VEC3',5126,3);
    const uv=read(a.TEXCOORD_0,'VEC2',5126,2),rgba=read(a.COLOR_0,'VEC4',5123,4);
    const ids=read(p.indices,'SCALAR',5123,1),n=pos.length/3;
    check(norm.length===pos.length && rgba.length===4*n && uv.length===2*n && ids.every(i=>i<n));
    const colors=new Float32Array(pos.length);
    // Match the island's display-space palette while keeping occlusion linear.
    const gamma=materials[p.material].map?1:1/2.2;
    for(let i=0;i<n;i++)for(let k=0;k<3;k++)colors[3*i+k]=(rgba[4*i+k]/65535)**gamma;
    const g=new T.BufferGeometry();
    for(const [key,data,size] of [['position',pos,3],['normal',norm,3],['color',colors,3],['uv',uv,2]])
      g.setAttribute(key,new T.BufferAttribute(data,size));
    g.setIndex(new T.BufferAttribute(ids,1));
    const material=materials[p.material];
    let o;
    if(node.name==='Jacket'){
      // The knit is continuous across the shoulders. Blend the cuff motion
      // back to the chest using the weight field subdivided with the mesh.
      const flex=read(a._SLEEVE,'SCALAR',5126,1);
      check(flex.length===n && flex.every(w=>w>=-.001 && w<=1.001));
      const joints=new Uint16Array(4*n),weights=new Float32Array(4*n);
      for(let i=0;i<n;i++){
        joints[4*i+1]=pos[i*3]<0?1:2;
        weights[4*i+1]=clamp(flex[i],0,1);
        weights[4*i]=1-weights[4*i+1];
      }
      g.setAttribute('skinIndex',new T.BufferAttribute(joints,4));
      g.setAttribute('skinWeight',new T.BufferAttribute(weights,4));
      material.skinning=true;
      o=new T.SkinnedMesh(g,material);
    }else o=new T.Mesh(g,material);
    o.castShadow=o.receiveShadow=true;
    o.name=node.name;
    if(node.translation)o.position.fromArray(node.translation);
    parts.set(o.name,o);
    actor.add(o);
  }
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
  check(face && images.length===2);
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
