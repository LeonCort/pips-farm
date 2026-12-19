// Decode the packed Blender outfits before attaching their character-specific rigs.
async function loadCampModel(model){
  const {images}=model;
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
  return model;
}

function campModel(buffer,label){
  const {doc,start,check,read}=islandBinaryMesh(buffer,label);
  const images=doc.images.map(image=>{
    const v=doc.bufferViews[image.bufferView],texture=new T.Texture();
    check(image.mimeType==='image/png' && v.buffer===0);
    texture.flipY=false;
    return {texture,bytes:new Uint8Array(buffer,start+v.byteOffset,v.byteLength)};
  });
  const materials=doc.materials.map(m=>{
    const id=m.pbrMetallicRoughness.baseColorTexture?.index;
    const map=id===undefined?null:images[doc.textures[id].source].texture;
    const finish={Portrait:label==='Pip'?'skin':'fur',Skin:'skin',Hair:'hair',Felt:'fur'};
    const material=islandTint(finish[m.name]||'cloth',{vertexColors:true,map});
    if(material.isMeshStandardMaterial){
      material.roughness=1;
      material.metalness=0;
    }
    return material;
  });
  const parts=new Map(),bones={},actor=new T.Group();
  // Blender's bone basis is Z-up. Absorb the root's quarter turn into the
  // local axes so tool sockets and gaze corrections still use game space.
  const skin=doc.skins[0],nodes=new Map();
  for(const id of skin.joints){
    const node=doc.nodes[id],b=new T.Bone();
    b.name=node.name;
    const [x,y,z]=node.translation||[0,0,0];
    if(node.name==='Hips')b.position.set(x,y,z);
    else b.position.set(x,z,-y);
    nodes.set(id,b);
    bones[b.name]=b;
  }
  for(const [id,b] of nodes)for(const child of doc.nodes[id].children||[])b.add(nodes.get(child));
  actor.add(bones.Hips);
  actor.updateMatrixWorld(true);
  const skeleton=new T.Skeleton([...nodes.values()]);
  const motion=campActions(doc,read,check,bones);
  const rigid=new Map(),finishes=new Map(),query=new URLSearchParams(location.search);
  // The models decode before terrainLab reads its quality override.
  const level=GFX_NAMES.indexOf(query.get('quality'));
  const detailed=islandCoats&&level!==0&&query.get('cast')!=='previous'&&query.get('pile')!=='off';
  for(const node of doc.nodes){
    if(node.mesh===undefined)continue;
    check(node.skin===0&&!parts.has(node.name)&&!node.rotation&&!node.scale&&!node.matrix);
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
    const indices=read(a.JOINTS_0,'VEC4',5121,4),weights=read(a.WEIGHTS_0,'VEC4',5126,4);
    check(indices.length===4*n && weights.length===4*n && indices.every(i=>i<skin.joints.length));
    const joint=skeleton.bones[indices[0]];
    let o;
    // Rigid islands such as glasses follow one bone without a skinning shader.
    if(weights.every((w,i)=>i%4?w===0:w===1&&indices[i]===indices[0])){
      const pivot=joint.getWorldPosition(new T.Vector3());
      g.translate(-pivot.x,-pivot.y,-pivot.z);
      if(!rigid.has(material))rigid.set(material,material.clone());
      o=new T.Mesh(g,rigid.get(material));
      joint.add(o);
    }else{
      g.setAttribute('skinIndex',new T.BufferAttribute(indices,4));
      g.setAttribute('skinWeight',new T.BufferAttribute(weights,4));
      material.skinning=true;
      o=new T.SkinnedMesh(g,material);
      actor.add(o);
      o.bind(skeleton,new T.Matrix4());
      o.frustumCulled=false;
    }
    const slot=doc.materials[p.material].name;
    const kind=detailed&&campFibreKind(label,node.name,slot);
    if(kind){
      // Three r128 drops shader hooks on clone. Install after rigid/skinned separation.
      const key=o.material.id+'-'+kind;
      if(!finishes.has(key)){
        const finish=o.material.clone();
        campFibres(finish,kind,slot==='Portrait'?label:'',label,slot);
        finishes.set(key,finish);
      }
      o.material=finishes.get(key);
      if(kind==='plush'&&level!==1&&!o.isSkinnedMesh&&(slot==='Portrait'||node.name.startsWith('Ear.')))
        campTufts(g,slot==='Portrait');
    }
    o.castShadow=o.receiveShadow=true;
    o.name=node.name;
    parts.set(o.name,o);
  }
  return {parts,images,actor,bones,motion,skeleton};
}

// Sample the baked Blender actions by normalized phase. The walk and run
// clips share contact frames even when distance, speed and clip length differ.
function campActions(doc,read,check,bones){
  const clips={};
  for(const action of doc.animations){
    const tracks=[],clip={duration:0};
    for(const channel of action.channels){
      const {node,path}=channel.target,key=doc.nodes[node].name;
      const root=key==='Hips';
      if(path!==(root?'translation':'rotation'))continue;
      const s=action.samplers[channel.sampler],times=read(s.input,'SCALAR',5126,1);
      const values=read(s.output,root?'VEC3':'VEC4',5126,root?3:4);
      check(bones[key]&&(!s.interpolation||s.interpolation==='LINEAR'||s.interpolation==='STEP')&&values.length===times.length*(root?3:4));
      if(!root)for(let i=0;i<values.length;i+=4){
        const y=values[i+1];values[i+1]=values[i+2];values[i+2]=-y;
      }
      const track=root?new T.VectorKeyframeTrack(key,times,values):new T.QuaternionKeyframeTrack(key,times,values);
      if(s.interpolation==='STEP')track.setInterpolation(T.InterpolateDiscrete);
      tracks.push([key,track.createInterpolant()]);
      clip.duration=Math.max(clip.duration,times[times.length-1]);
    }
    check(clip.duration>0);
    clip.apply=(phase,weight)=>{
      if(!weight)return;
      const t=phase*clip.duration;
      for(const [key,track] of tracks){
        const b=bones[key],v=track.evaluate(t);
        if(key==='Hips')b.position.lerp(delta.fromArray(v),weight);
        else b.quaternion.slerp(q.fromArray(v).normalize(),weight);
      }
    };
    clips[action.name]=clip;
  }
  const q=new T.Quaternion(),delta=new T.Vector3();
  check(clips.Idle&&clips.Talk);
  return clips;
}
