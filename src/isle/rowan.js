// Only the opt-in lab fetches this file. This reads the five fixed meshes
// from tools/rowan.py, not arbitrary glTF scenes or third-party assets.
function rowanGeometry(buffer,forest=false){
  const view=new DataView(buffer);
  const u32=i=>view.getUint32(i,true);
  const check=ok=>{if(!ok) throw Error('Invalid Rowan GLB');};
  check(u32(0)===0x46546c67 && u32(4)===2 && u32(8)===buffer.byteLength && u32(16)===0x4e4f534a);
  const doc=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,20,u32(12))));
  const start=28+u32(12);
  check(u32(start-4)===0x004e4942 && start+u32(start-8)===buffer.byteLength);
  function read(id,type,component,width){
    const a=doc.accessors[id],v=doc.bufferViews[a.bufferView];
    const ArrayType=component===5123?Uint16Array:Float32Array;
    check(a.type===type && a.componentType===component && !a.sparse && !v.byteStride && v.buffer===0);
    const offset=a.byteOffset||0;
    check(offset+width*a.count*ArrayType.BYTES_PER_ELEMENT<=v.byteLength);
    // Copy to independent buffers so the downloaded file can be released.
    return new ArrayType(buffer,start+(v.byteOffset||0)+offset,a.count*width).slice();
  }
  const parts={forest},names=['fixed','distant','panes','cap','leaf'];
  for(const node of doc.nodes){
    check(names.includes(node.name) && !parts[node.name] && !node.scale && !node.rotation && !node.matrix);
    const mesh=doc.meshes[node.mesh],p=mesh.primitives[0],a=p.attributes;
    check(mesh.primitives.length===1 && (p.mode===undefined || p.mode===4));
    const pos=read(a.POSITION,'VEC3',5126,3),norm=read(a.NORMAL,'VEC3',5126,3);
    const rgba=read(a.COLOR_0,'VEC4',5123,4),coat=read(a._COAT,'SCALAR',5126,1);
    const ids=read(p.indices,'SCALAR',5123,1),n=coat.length;
    check(pos.length===3*n && norm.length===pos.length && rgba.length===4*n && ids.every(i=>i<n));
    const kinds=node.extras.finishes.split(','),uv=new Float32Array(2*n),color=new Float32Array(n*3);
    for(let i=0;i<n;i++){
      const name=kinds[coat[i]],id=islandFinishIds.indexOf(name);
      check(id>=0);
      coat[i]=id;
      const scale=islandProfiles[name].scale,j=i*3;
      const x=Math.abs(norm[j]),y=Math.abs(norm[j+1]),z=Math.abs(norm[j+2]);
      uv[2*i]=pos[j+(x>z && x>y?2:0)]*scale;
      uv[2*i+1]=pos[j+(y>=x && y>=z?2:1)]*scale;
      for(let k=0;k<3;k++) color[j+k]=rgba[4*i+k]/65535;
    }
    const g=new T.BufferGeometry();
    g.setIndex(new T.BufferAttribute(ids,1));
    for(const [key,data,width] of [['position',pos,3],['normal',norm,3],['color',color,3],['uv',uv,2],['coat',coat,1]])
      g.setAttribute(key,new T.BufferAttribute(data,width));
    g.computeBoundingSphere();
    parts[node.name]=g;
    if(node.name==='leaf') parts.hinge=new T.Vector3().fromArray(node.translation);
  }
  check(names.every(k=>parts[k]) && parts.hinge);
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

function rowanLibrary(parts){
  const shapes=new Map(),colors=new Map();
  const mat=islandCoats?islandMixed():MAT,lit=mat.clone();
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
      colors.set(id,c);
    }
    return colors.get(id);
  }
  function place(at,paint){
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
    const response=await fetch(forest?'assets/isle/hazel.glb':'assets/isle/rowan.glb');
    if(!response.ok) throw Error('Rowan HTTP '+response.status);
    const data=await response.arrayBuffer(),loaded=performance.now();
    asset={parts:rowanGeometry(data,forest),load:loaded-start,decode:performance.now()-loaded};
  } catch(error){
    console.error(error);
    const warning=document.createElement('div');
    warning.style.cssText='position:fixed;left:8px;bottom:8px;background:#fff;color:#712;padding:8px;z-index:90';
    warning.textContent='GLB saknas · visar standardhuset';
    document.body.appendChild(warning);
  }
  terrainLab(asset);
}
