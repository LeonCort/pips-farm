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
  const parts=new Map();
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
      if(label==='Pip'){
        // Split each sleeve between the upper arm and forearm.
        for(let i=0;i<n;i++){
          const elbow=smooth(.132,.252,1.042-pos[3*i+1]/.74);
          joints[4*i+2]=joints[4*i+1]+2;
          weights[4*i+2]=weights[4*i+1]*elbow;
          weights[4*i+1]*=1-elbow;
        }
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

  }
  return {parts,images};
}
