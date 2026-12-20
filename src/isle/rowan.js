// Only the opt-in lab fetches this file. This reads the house meshes, garden and resource study
// from tools/rowan.py, not arbitrary glTF scenes or third-party assets.
function islandBinaryMesh(buffer,label){
  const view=new DataView(buffer);
  const u32=i=>view.getUint32(i,true);
  const check=ok=>{if(!ok) throw Error('Invalid '+label+' GLB');};
  check(u32(0)===0x46546c67 && u32(4)===2 && u32(8)===buffer.byteLength && u32(16)===0x4e4f534a);
  const doc=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,20,u32(12))));
  const start=28+u32(12);
  check(u32(start-4)===0x004e4942 && start+u32(start-8)===buffer.byteLength);
  function read(id,type,component,width){
    const a=doc.accessors[id],v=doc.bufferViews[a.bufferView];
    const ArrayType=component===5121?Uint8Array:component===5123?Uint16Array:Float32Array;
    check(a.type===type && a.componentType===component && !a.sparse && !v.byteStride && v.buffer===0);
    const offset=a.byteOffset||0;
    check(offset+width*a.count*ArrayType.BYTES_PER_ELEMENT<=v.byteLength);
    // Copy to independent buffers so the downloaded file can be released.
    return new ArrayType(buffer,start+(v.byteOffset||0)+offset,a.count*width).slice();
  }
  return {doc,start,check,read};
}
function rowanGeometry(buffer,forest=false,relief=null,grove=false){
  const {doc,check,read}=islandBinaryMesh(buffer,'Rowan');
  const parts={forest,relief,shutters:{}},names=grove?['','B','C'].flatMap(s=>['oak','fir','outcrop','bramble'].map(k=>k+s)):['fixed','distant','panes','cap','leaf'];
  for(const node of doc.nodes){
    const garden=forest && ['garden','blooms','bedSnow'].includes(node.name);
    check((garden || names.includes(node.name)) && !parts[node.name] && !node.scale && !node.rotation && !node.matrix);
    const mesh=doc.meshes[node.mesh],p=mesh.primitives[0],a=p.attributes;
    check(mesh.primitives.length===1 && (p.mode===undefined || p.mode===4));
    const pos=read(a.POSITION,'VEC3',5126,3),norm=read(a.NORMAL,'VEC3',5126,3);
    const rgba=read(a.COLOR_0,'VEC4',5123,4),coat=read(a._COAT,'SCALAR',5126,1);
    const ids=read(p.indices,'SCALAR',5123,1),n=coat.length;
    check(pos.length===3*n && norm.length===pos.length && rgba.length===4*n && ids.every(i=>i<n));
    const kinds=node.extras.finishes.split(','),uv=new Float32Array(2*n),color=new Float32Array(n*3);
    const groups=node.extras.shutters?JSON.parse(node.extras.shutters).map(axis=>{
      check(axis.length===3 && axis.every(Number.isFinite));
      return {axis,vertices:[]};
    }):[];
    const finishes=kinds.map(kind=>{
      const [name,tag]=kind.split('@');
      return {name,id:islandFinishIds.indexOf(name),panel:groups[tag]};
    });
    const authored=relief && a.TEXCOORD_0!==undefined ? read(a.TEXCOORD_0,'VEC2',5126,2):null;
    if(authored) check(authored.length===2*n);
    for(let i=0;i<n;i++){
      const {name,id,panel}=finishes[coat[i]];
      if(panel) panel.vertices.push(i);
      check(id>=0);
      coat[i]=id;
      const scale=islandProfiles[name].scale,j=i*3;
      const x=Math.abs(norm[j]),y=Math.abs(norm[j+1]),z=Math.abs(norm[j+2]);
      uv[2*i]=pos[j+(x>z && x>y?2:0)]*scale;
      uv[2*i+1]=pos[j+(y>=x && y>=z?2:1)]*scale;
      if(authored){
        uv[2*i]=authored[2*i]; uv[2*i+1]=authored[2*i+1];
      }
      for(let k=0;k<3;k++) color[j+k]=rgba[4*i+k]/65535;
      if(relief){
        // Keep the vertex occlusion and introduce a cool skylight gradient
        // in the panes. At night the separate emissive material takes over.
        // Leave the amber porch lantern at full brightness.
        if(name==='glass' && color[j+2]>color[j]){
          const h=clamp((pos[j+1]-(pos[j+1]>2.9?3.07:1.04))*.91,0,1);
          color[j]*=.27+.51*h;color[j+1]*=.34+.54*h;color[j+2]*=.39+.59*h;
        }else if(name==='glass' && color[j+1]>.4 && color[j+1]<.6){
          // The recessed kitchen looks into a warm room. Cool skylight at
          // the top fades into amber below the shelf. Keep the lamp separate.
          const sky=smooth(1.48,2.1,pos[j+1]);
          color[j]*=.56-.3*sky;color[j+1]*=.47+.12*sky;color[j+2]*=.39+.91*sky;
        }else if(name==='wood' || name==='boards'){
          color[j]*=.82;color[j+1]*=.73;color[j+2]*=.63;
        }else if(name==='stone'){
          color[j]*=.74;color[j+1]*=.78;color[j+2]*=.84;
        }
      }
    }
    const g=new T.BufferGeometry();
    g.setIndex(new T.BufferAttribute(ids,1));
    for(const [key,data,width] of [['position',pos,3],['normal',norm,3],['color',color,3],['uv',uv,2],['coat',coat,1]])
      g.setAttribute(key,new T.BufferAttribute(data,width));
    g.computeBoundingSphere();
    parts[node.name]=g;
    if(groups.length){
      check(groups.every(panel=>panel.vertices.length>0));
      for(const panel of groups) panel.vertices=Uint16Array.from(panel.vertices);
      parts.shutters[node.name]=groups;
    }
    if(node.name==='leaf') parts.hinge=new T.Vector3().fromArray(node.translation);
  }
  check(names.every(k=>parts[k]) && (grove || parts.hinge));
  if(grove) return parts;
  // Match the native daylight draw range and keep lit panes separate at dusk.
  const far=parts.distant,glass=parts.panes,base=far.attributes.position.count;
  check(base+glass.attributes.position.count<65536);
  parts.opaque=far.index.count;
  const ids=new Uint16Array(parts.opaque+glass.index.count);
  ids.set(far.index.array);
  ids.set(glass.index.array.map(i=>i+base),parts.opaque);
  far.setIndex(new T.BufferAttribute(ids,1));
  for(const key of Object.keys(far.attributes)){
    const a=far.attributes[key],b=glass.attributes[key];
    const joined=new Float32Array(a.array.length+b.array.length);
    joined.set(a.array);joined.set(b.array,a.array.length);
    far.setAttribute(key,new T.BufferAttribute(joined,a.itemSize));
  }
  far.computeBoundingSphere();
  return parts;
}

// One shared data texture, sampled in place of the general prop tile.
// Keep uniforms private to Hazel, including when a second lab uses Rowan.
function hazelMaterial(bytes){
  const tile=new T.DataTexture(bytes,256,256,T.RGBAFormat);
  tile.wrapS=tile.wrapT=T.RepeatWrapping;
  tile.magFilter=T.LinearFilter;tile.minFilter=T.LinearMipmapLinearFilter;
  tile.generateMipmaps=true;tile.needsUpdate=true;
  const base=islandMixed(),mat=base.clone(),palette=islandPalette.map(v=>v.clone());
  const finishes={
    wood:[0,2.25,.48,.68],boards:[0,2.05,.42,.55],
    stone:[1,1.58,.59,.86],shingle:[2,2.2,.53,.78],clay:[3,1.6,.37,.93]
  };
  islandFinishIds.forEach((name,i)=>{
    const row=finishes[name],grain=palette[2*i+1],coat=palette[2*i];
    if(row){
      [grain.x,grain.y,coat.z,coat.x]=row;
    }else{
      // The packed channels are architectural materials, never metal or cloth.
      grain.y=0;
    }
  });
  mat.userData={...base.userData};
  mat.bumpMap=tile;
  mat.customProgramCacheKey=()=> 'island-hazel';
  mat.onBeforeCompile=shader=>{
    base.onBeforeCompile(shader);
    shader.uniforms.uFinishes.value=palette;
    shader.uniforms.uHazelDay=cinema.light;
    shader.fragmentShader='uniform vec4 uHazelDay;\n'+islandPatch(shader.fragmentShader,
      '1.+.27*reliefH','1.+.42*reliefH');
    // Simulate diffuse bounce under deep eaves. Follow the live sun and
    // weather. Keep night, direct light and specular highlights untouched.
    shader.fragmentShader=islandPatch(shader.fragmentShader,'#include <aomap_fragment>',`
      #include <aomap_fragment>
      float shade=1.-smoothstep(.01,.17,dot(reflectedLight.directDiffuse,vec3(.3333)));
      reflectedLight.indirectDiffuse*=1.+shade*.88*clamp(uHazelDay.x,0.,1.);`);
  };
  return mat;
}

function rowanLibrary(parts){
  const shapes=new Map(),colors=new Map();
  const mat=parts.relief?hazelMaterial(parts.relief):islandCoats?islandMixed():MAT,lit=mat.clone();
  lit.onBeforeCompile=mat.onBeforeCompile;lit.customProgramCacheKey=mat.customProgramCacheKey;
  lit.userData={...mat.userData};
  function pigment(key,paint){
    const id=key+paint;
    if(!colors.has(id)){
      const a=parts[key].attributes,c=a.color.clone();
      for(let i=0;i<c.count;i++) if(a.coat.getX(i)===islandFinishIds.indexOf('shingle')){
        if(parts.forest){
          // Keep the baked contact shading while varying local wood stains.
          const stains=[[.52,.40,.32],[.27,.46,.48],[.66,.35,.27],[.32,.37,.45],[.42,.44,.28]];
          const [r,g,b]=stains[paint];
          c.setXYZ(i,r*a.color.getX(i),g*a.color.getY(i),b*a.color.getZ(i));
          continue;
        }
        const shade=Math.round((a.color.getX(i)*255-187)/12);
        const tint=new T.Color(cottageTiles[paint][[4,0,2,1,3][clamp(shade,0,4)]]);
        c.setXYZ(i,tint.r,tint.g,tint.b);
      }
      if(parts.shutters[key]){
        // Sage, marine blue, oxblood, ochre, pine. Reuse the roof variant.
        const [r,g,b]=[[.74,1.08,.94],[.7,.91,1.46],[2.12,.42,.42],[2.36,1.04,.42],[.54,.74,.75]][paint];
        for(const panel of parts.shutters[key]) for(const i of panel.vertices){
          if(a.coat.getX(i)===islandFinishIds.indexOf('metal') || a.coat.getX(i)===islandFinishIds.indexOf('brass')) continue;
          c.setXYZ(i,r*a.color.getX(i),g*a.color.getY(i),b*a.color.getZ(i));
        }
      }
      colors.set(id,c);
    }
    return colors.get(id);
  }
  function place(at,paint,withGarden=false){
    const id=cottageFooting(at).map(y=>Math.round(y*1e6)).join(',');
    if(!shapes.has(id)){
      const positions={};
      for(const key of ['fixed','distant']){
        const a=parts[key].attributes,pos=a.position.clone();
        for(let i=0;i<pos.count;i++) if(pos.getY(i)<0 && a.coat.getX(i)===islandFinishIds.indexOf('stone')){
          const floor=at(pos.getX(i),pos.getZ(i));
          pos.setY(i,pos.getY(i)+Math.min(0,floor));
        }
        positions[key]=pos;
      }
      shapes.set(id,{positions,variants:new Map()});
    }
    const {positions,variants}=shapes.get(id);
    if(!variants.has(paint)){
      const variant={};
      for(const key of ['fixed','distant']){
        const src=parts[key],g=new T.BufferGeometry();
        g.setIndex(src.index);
        for(const [name,attr] of Object.entries(src.attributes)) g.setAttribute(name,attr);
        g.setAttribute('position',positions[key]);g.setAttribute('color',pigment(key,paint));
        g.computeBoundingSphere();variant[key]=g;
      }
      variants.set(paint,variant);
    }
    const variant=variants.get(paint),root=new T.Group();
    function mesh(key){
      const o=new T.Mesh(variant[key]||parts[key],key==='panes'?lit:mat);
      o.castShadow=o.receiveShadow=true;
      root.add(o);return o;
    }
    const h={root,lit,opaque:parts.opaque,fixed:mesh('fixed'),leaf:mesh('leaf'),panes:mesh('panes'),cap:mesh('cap'),distant:mesh('distant')};
    if(withGarden && parts.garden && parts.blooms && parts.bedSnow){
      // A garden follows its own lot, never the first house sharing its floor.
      for(const key of ['garden','blooms','bedSnow']){
        const src=parts[key],g=new T.BufferGeometry(),pos=src.attributes.position.clone();
        g.setIndex(src.index);
        for(const [name,attr] of Object.entries(src.attributes)) g.setAttribute(name,attr);
        for(let i=0;i<pos.count;i++) pos.setY(i,pos.getY(i)+at(pos.getX(i),pos.getZ(i)));
        g.setAttribute('position',pos);g.computeBoundingSphere();
        h[key]=mesh(key);h[key].geometry=g;
        h[key].visible=key!=='bedSnow';
      }
    }
    h.leaf.position.copy(parts.hinge);h.cap.visible=h.distant.visible=false;
    return h;
  }
  return {place,get shapes(){return shapes.size;}};
}

async function rowanPreview(model){
  const forest=model==='hazel';
  const start=performance.now();
  let asset;
  try {
    const detailed=forest && islandCoats && !gfxLow && new URLSearchParams(location.search).get('surface')!=='v2';
    async function binary(file){
      const response=await fetch('assets/isle/'+file);
      if(!response.ok) throw Error(file+' HTTP '+response.status);
      return response.arrayBuffer();
    }
    const query=new URLSearchParams(location.search);
    const bakery=forest && terrainMode==='northwest' && (query.get('brook')==='1' && brookScale(query) || query.get('bakery')==='1' && query.get('settlement')==='3' &&
      villagePlan(query)?.study);
    const landing=bakery && query.get('opening')==='landing';
    const houses=!(landing && query.get('start')==='home' && query.get('brook')==='1');
    const scout=species=>landing && query.get('neighbours')!=='classic'
      ?binary(campModelPath(query,species)).then(b=>loadNeighbour(b,species)).catch(e=>{console.warn(e);return null;}):null;
    const [data,relief,shop,resources,mayor,outfit,rabbit,duck]=await Promise.all([
      houses?binary(forest?'hazel.glb':'rowan.glb'):null,
      houses && detailed?binary('hazel-relief.bin').then(buffer=>{
        if(buffer.byteLength!==256*256*4) throw Error('Bad Hazel relief map');
        return new Uint8Array(buffer);
      }).catch(error=>{console.warn(error);return null;}):null,
      houses && bakery?binary('bakehouse.glb'):null,
      bakery && query.has('grove')?binary('grove.glb').then(b=>rowanGeometry(b,false,null,true)).catch(e=>{console.warn(e);return null;}):null,
      landing && query.get('mayor')!=='classic'
        ?binary(campModelPath(query,'Mayor')).then(loadMayor).catch(e=>{console.warn(e);return null;}):null,
      landing && query.get('outfit')!=='classic'
        ?binary(campModelPath(query,'Pip')).then(pipOutfit).then(loadCampModel).catch(e=>{console.warn(e);return null;}):null,
      scout('Rabbit'),scout('Duck')
    ]);
    const loaded=performance.now();
    asset={neighbours:{west:rabbit,east:duck},outfit,mayor,resources,parts:data?rowanGeometry(data,forest,relief):null,bakery:shop?rowanGeometry(shop,true,relief):null,load:loaded-start,decode:performance.now()-loaded};
  } catch(error){
    console.error(error);
    const warning=document.createElement('div');
    warning.style.cssText='position:fixed;left:8px;bottom:8px;background:#fff;color:#712;padding:8px;z-index:90';
    warning.textContent='GLB saknas · visar standardhuset';
    document.body.appendChild(warning);
  }
  if(asset?.outfit&&new URLSearchParams(location.search).get("opening")==="landing"){
    try{await morningCreator(asset.outfit,new URLSearchParams(location.search));}catch(e){console.error(e);}
  }
  terrainLab(asset);
}
