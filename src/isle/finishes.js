/* Mixed Island props (Leon, Dec 2026). A plank, nail and sail can keep
   different finishes without splitting their merged mesh or guessing by colour.
   Mark the pieces before merging. Existing dedicated shaders stay independent. */
function islandTag(list,start,kind) {
  if(islandCoats) for(let i=start;i<list.length;i++) list[i].userData.coat=kind;
  return list;
}
// One float per vertex indexes the palette. Keeping the two rows per finish
// in the vertex shader saves 28 bytes per corner in both source and batch buffers.
const islandFinishIds=Object.keys(islandProfiles);
const islandPalette=[];
for(const name of islandFinishIds) {
  const p=islandProfiles[name];
  islandPalette.push(new T.Vector4(p.rough,p.metal,p.depth,p.gloss),
                     new T.Vector4(p.grain,p.contrast,p.absorb,0));
}
let islandMixedMat;
function islandMixed() {
  if(islandMixedMat) return islandMixedMat;
  // Four seamless height fields in one mipmapped tile, one sample per fragment.
  const n=128, data=new Uint8Array(n*n*4);
  ['wood','stone','cloth','metal'].forEach((kind,c)=>{
    const h=islandGrain(kind,n);
    for(let i=0;i<h.length;i++) data[i*4+c]=clamp(128+118*h[i],0,255);
  });
  const tile=new T.DataTexture(data,n,n,T.RGBAFormat);
  tile.wrapS=tile.wrapT=T.RepeatWrapping;
  tile.magFilter=T.LinearFilter; tile.minFilter=T.LinearMipmapLinearFilter;
  tile.generateMipmaps=true; tile.needsUpdate=true;
  const m=MAT.clone();
  m.bumpMap=tile; m.userData.islandFinish='mixed';
  m.customProgramCacheKey=()=> 'island-mixed';
  m.onBeforeCompile=sh=>{
    sh.uniforms.uFinishFilm=islandFilm;
    const vary='varying vec4 vCoat, vGrain; varying float vAbsorb;\n';
    sh.uniforms.uFinishes={value:islandPalette};
    sh.vertexShader=vary+`attribute float coat;
      uniform vec4 uFinishes[${islandPalette.length}];
      `+islandPatch(sh.vertexShader,'#include <begin_vertex>',`
      #include <begin_vertex>
      int fi=int(coat)*2;
      vCoat=uFinishes[fi];
      vec4 fInfo=uFinishes[fi+1];
      vGrain=fInfo.y*(1.-step(.5,abs(vec4(0.,1.,2.,3.)-fInfo.x)));
      vAbsorb=fInfo.z;`);
    const rm='#include <roughnessmap_fragment>', mm='#include <metalnessmap_fragment>';
    sh.fragmentShader=vary+'uniform vec2 uFinishFilm;\n'+islandPatch(sh.fragmentShader,rm,rm+`
      float reliefH=0.;
      if(uFinishFilm.y>.5) {
        reliefH=dot(texture2D(bumpMap,vUv)-.5,vGrain);
        diffuseColor.rgb*=1.+.27*reliefH-uFinishFilm.x*vAbsorb;
      }
      roughnessFactor=clamp(vCoat.x-.24*reliefH-uFinishFilm.x*vCoat.w,.14,1.);`);
    sh.fragmentShader=islandPatch(sh.fragmentShader,mm,mm+'\n metalnessFactor=vCoat.y;');
    // Keep snowfx's appended snow shading when replacing Three's default bump sample.
    const maps=islandPatch(T.ShaderChunk.normal_fragment_maps,
      'normal = perturbNormalArb( -vViewPosition, normal, dHdxy_fwd(), faceDirection );',`
      if(uFinishFilm.y>.5) {
        vec2 slope=vec2(dFdx(reliefH),dFdy(reliefH));
        normal=perturbNormalArb(-vViewPosition,normal,.012*slope*vCoat.z,faceDirection);
      }`);
    sh.fragmentShader=islandPatch(sh.fragmentShader,'#include <normal_fragment_maps>',maps);
  };
  return (islandMixedMat=m);
}
// Bake before batching. Both attributes are plain floats so batch.js retains them.
function islandDress(g,parts,kind,scale=1) {
  if(!islandCoats || g.attributes.coat) return g;
  if(g.index) throw Error('Island finishes need expanded triangles');
  const count=g.attributes.position.count, coat=new Float32Array(count);
  const uv=islandUV(g,scale).attributes.uv.array;
  let i=0;
  for(const part of parts) {
    const name=part.userData.coat || kind, p=islandProfiles[name], id=islandFinishIds.indexOf(name);
    if(id<0) throw Error('Unknown Island finish '+name);
    const end=i+(part.index ? part.index.count : part.attributes.position.count);
    for(;i<end;i++) {
      coat[i]=id;
      uv[2*i]*=p.scale; uv[2*i+1]*=p.scale;
    }
  }
  if(i!==count) throw Error('Island finish and geometry lengths differ');
  g.setAttribute('coat',new T.BufferAttribute(coat,1));
  return g;
}
function islandMix(parts,kind,parent,scale) {
  if(parts.some(p=>p.index)) parts=parts.map(p=>{ if(!p.index) return p; const q=p.toNonIndexed(); q.userData.coat=p.userData.coat; return q; });
  const mesh=merged(parts,islandCoats ? islandMixed() : MAT,parent);
  islandDress(mesh.geometry,parts,kind,scale);
  return mesh;
}
function islandSkin(g,kind) {
  if(!islandCoats) return MAT;
  if(!g.attributes.coat) islandDress(g,[g],kind);
  return islandMixed();
}
function islandPiece(g,kind) { return new T.Mesh(g,islandSkin(g,kind)); }
const islandItems={log:'bark',stone:'stone',hay:'rope',clay:'clay',ore:'ore',coin:'gold',crystal:'gemstone',gem:'gemstone',berry:'fruit'};
function islandItemMat(t) { return islandSkin(itemGeo(t),islandItems[t]||'paint'); }

// Read the original pieces before their metadata is lost during expansion.
// Four normalised bytes per vertex keep the existing felt shader and draw count.
if(islandCoats && typeof p2Mesh==='function') p2Mesh.finish=(g,parts,detail,kind='fur')=>{
  const felt=g.attributes.felt.array, data=new Uint8Array(4*felt.length);
  let i=0;
  for(const part of detail ? parts.concat(detail) : parts) {
    const {coat,felt:weight}=part.userData;
    const name=coat || (weight===0 ? 'glaze' : weight===.12 && kind!=='rubber' ? 'skin' : kind);
    const p=islandProfiles[name], end=i+(part.index||part.attributes.position).count;
    const values=[p.rough,p.metal,p.absorb,p.gloss].map(x=>Math.round(x*255));
    felt.fill(p.fibre ?? p.depth,i,end);
    for(;i<end;i++) data.set(values,4*i);
  }
  if(i!==felt.length) throw Error('Island actor geometry length mismatch');
  g.setAttribute('actor',new T.BufferAttribute(data,4,true));
};

// Models provided by the shared engine, including the low-detail pet variants.
// Only replace plain paint. Keep eyes, outlines and custom shaders intact.
function islandSharedFinishes() {
  if(!islandCoats) return;
  const dress=(root,name)=>root.traverse(o=>{
    if(o.isMesh && o.material===MAT) o.material=islandScatterFinish(name);
  });
  for(const pet of Object.values(PETS)) dress(pet.g,'fur');
  dress(PCORNER.mesh,'cloth');
  dress(arrow,'glaze');
  dress(snowman,'snow');
  islandSpecial(capMat,'snow');
  islandSpecial(ground.material,'grass');
}

// On demand only. Include hidden models and report material slots, not instances.
// Unlit sprites, outlines and independent shader effects have no physical finish.
function islandFinishAudit(root) {
  const counts={}, gaps=[], checked=new Set();
  let effects=0;
  root.traverse(o=>{
    if(!o.isMesh) return;
    for(const m of [].concat(o.material)) {
      if(m && (m.isMeshBasicMaterial || m.isShaderMaterial || m.isShadowMaterial)) {
        effects++; continue;
      }
      const k=m?.userData.islandFinish, a=o.geometry.attributes;
      let reason;
      if(k==='mixed' || k==='actor') {
        const attr=k==='mixed' ? a.coat : a.actor;
        if(!attr || !a.position || attr.count!==a.position.count ||
           (k==='mixed' ? attr.itemSize!==1 : attr.itemSize!==4 || !attr.normalized) ||
           (k==='mixed' ? !a.uv || a.uv.count!==attr.count : !a.felt || a.felt.count!==attr.count))
          reason='missing '+k+' data';
        else if(k==='mixed' && !checked.has(attr)) {
          checked.add(attr);
          for(const id of attr.array) {
            const name=islandFinishIds[id];
            if(!name || name==='paint') { reason='unassigned piece'; break; }
          }
        }
      } else if(!k || k==='paint' || !Object.prototype.hasOwnProperty.call(islandProfiles,k)) reason=k || 'unassigned';
      if(reason) gaps.push({mesh:o.name || o.parent?.name || o.geometry.type,id:o.id,reason});
      else counts[k]=(counts[k]||0)+1;
    }
  });
  return {counts,gaps,effects};
}
