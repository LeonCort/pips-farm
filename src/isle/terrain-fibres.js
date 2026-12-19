// Leon's plush cast pass. A combed pile tile follows the bind pose, independent
// of the expression atlas, so blinking and bending never slide the fibres.
let campNapMap;
function campPileTexture(){
  if(campNapMap)return campNapMap;
  const n=256,data=new Uint8Array(n*n*4),height=new Float32Array(n*n);
  let seed=9421;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  // Overlap tapered fibres at two lengths. Bend neighbouring tufts together.
  for(let i=0;i<19000;i++){
    const x=random()*n,y=random()*n,length=i<3400?16+random()*19:4+random()*11;
    const dx=.55*Math.sin(x*.098+y*.049)+.35*Math.cos(y*.147-x*.049)+random()-.5;
    const shade=(random()-.5)*(i<3400?.56:.78);
    for(let j=0;j<length;j++){
      const u=j/length,v=x+j*(dx+.18*u),a=Math.floor(v),f=v-a;
      const row=((y+j)&255)*n,w=shade*(1-Math.abs(2*u-1));
      height[row+(a&255)]+=w*(1-f);
      height[row+((a+1)&255)]+=w*f;
    }
  }
  for(let i=0;i<height.length;i++){
    const x=i%n,y=i>>8;
    data[4*i]=clamp(128+Math.round(177*height[i]),0,255);
    data[4*i+1]=clamp(128+Math.round(148*height[(i+17057)&65535]),0,255);
    // A crossing warp and weft for clothing, separate from the longer guard hairs.
    data[4*i+2]=clamp(128+45*Math.cos(x*Math.PI/4)*Math.cos(y*Math.PI/4)+
      32*Math.sin((x+y)*Math.PI/2)+80*(random()-.5),0,255);
    data[4*i+3]=255;
  }
  const map=new T.DataTexture(data,n,n,T.RGBAFormat);
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;
  map.generateMipmaps=true;map.needsUpdate=true;
  return campNapMap=map;
}

function campFibreKind(label,name,slot){
  if(slot==='Portrait')return label==='Pip'?null:label==='Duck'?'down':'plush';
  if(name==='Pompom')return 'plush';
  if(/^(Ear\.|Paw\.|Foot\.|Tail|Lock\.|Leg\.)/.test(name)&&
    (label==='Rabbit'||label==='Mayor'))return 'plush';
  if(label==='Duck'&&/^(Bill|Jaw|Foot\.)/.test(name))return 'bill';
  if(label==='Duck'&&/^(Wing\.|Tuft|Belly|Neck)/.test(name))return 'down';
  if(label==='Pip'&&slot==='Knit')return 'puffer';
  if(/^(Knit|Beanie|Scarf|Rib|Denim|Straw|Trim|Twill)$/.test(slot))return 'castKnit';
  return null;
}

function campFibres(material,kind,face,label,slot){
  const p=islandProfiles[kind],base=material.onBeforeCompile;
  islandSpecial(material,kind);
  // Keep the cream fur and straw away from white clipping in the lantern pool.
  if(kind==='plush'&&label==='Rabbit')material.color.setRGB(.965,.95,.936);
  if(kind==='down')material.color.setRGB(.97,.935,.96);
  if(slot==='Knit'&&label==='Rabbit')material.color.setRGB(.944,.954,.957);
  if(slot==='Knit'&&label==='Pip')material.color.setRGB(.94,.95,.97);
  if(kind==='puffer')return;
  if(kind==='bill'){
    material.color.setRGB(.96,.91,.92);
    return;
  }
  material.customProgramCacheKey=()=> 'camp-fibres-'+kind+'-'+face;
  material.onBeforeCompile=sh=>{
    base.call(material,sh);
    sh.uniforms.uCampPile={value:campPileTexture()};
    sh.uniforms.uCampWet=islandFilm;
    sh.uniforms.uCampThread={value:new T.Vector4(p.scale,p.contrast,p.depth,p.fibre)};
    const vary='varying vec3 vPilePoint,vPileBlend;\n';
    sh.vertexShader=vary+islandPatch(sh.vertexShader,'#include <begin_vertex>',`
      #include <begin_vertex>
      vPilePoint=position;
      vec3 weights=normal*normal;
      weights*=weights;
      vPileBlend=weights/max(dot(weights,vec3(1.)),.001);`);
    // Protect the painted features using unshifted atlas coordinates. Over the
    // muzzle the nap is shorter. The blink and speech frames share this mask.
    const mask=face?`
      vec2 portrait=abs(vec2((vPileUV.x-.25)*${face==='Mayor'?'4.235':'3.456'},vPileUV.y*${face==='Duck'?'.56':face==='Mayor'?'1.34':'1.12'}));
      float eye=length((portrait-vec2(.145,${face==='Mayor'?'.314':face==='Rabbit'?'.273':'.257'}))/vec2(.076,.077));
      pileMask*=smoothstep(.94,1.24,eye);
      ${face==='Duck'?'':`pileMask*=mix(.04,1.,smoothstep(.8,1.3,length((portrait-vec2(0.,${face==='Mayor'?'.44':'.36'}))/vec2(.109,.079))));`}`:'';
    if(face)sh.vertexShader='varying vec2 vPileUV;\n'+islandPatch(sh.vertexShader,'#include <uv_vertex>','#include <uv_vertex>\n vPileUV=uv;');
    sh.fragmentShader=vary+(face?'varying vec2 vPileUV;\n':'')+`
      uniform sampler2D uCampPile;
      uniform vec4 uCampThread;
      uniform vec2 uCampWet;
    `+islandPatch(sh.fragmentShader,'#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      vec3 q=vPilePoint*uCampThread.x;
      vec3 strands=texture2D(uCampPile,q.zy).rgb*vPileBlend.x+
                   texture2D(uCampPile,q.xz).rgb*vPileBlend.y+
                   texture2D(uCampPile,q.xy).rgb*vPileBlend.z;
      float pileMask=1.;
      ${mask}
      float pile=(${kind==='castKnit'?'strands.b':'strands.r'}-.5)*pileMask;
      vec2 nap=vec2(pile,(strands.g-.5)*pileMask);
      vec3 fibreNormal=vec3(nap,0.);
      normal=normalize(normal+uCampThread.z*(fibreNormal-normal*dot(fibreNormal,normal)));
      diffuseColor.rgb*=1.+pile*uCampThread.y-uCampWet.x*${p.absorb.toFixed(3)};
      roughnessFactor-=uCampWet.x*${p.gloss.toFixed(3)};
    `);
    sh.fragmentShader=islandPatch(sh.fragmentShader,'#include <aomap_fragment>',`
      #include <aomap_fragment>
      float grazing=1.-abs(dot(normal,isOrthographic?vec3(0.,0.,1.):normalize(vViewPosition)));
      float loft=grazing*grazing*uCampThread.w*pileMask*(1.-.52*uCampWet.x);
      reflectedLight.directSpecular*=.15;
      reflectedLight.indirectSpecular*=.18;
      reflectedLight.indirectDiffuse+=sqrt(max(diffuseColor.rgb,vec3(0.)))*loft*(.17+.12*pile);
    `);
  };
}

// Short tapered tips on the outer cheeks and ears break up the moulded outline.
// Extend the rigid mesh in place, keeping one draw and the original face atlas.
function campTufts(g,head){
  const {position,normal,uv,color}=g.attributes,n=position.count;
  let seed=547;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const roots=[];
  for(let i=0;i<n;i++){
    if(head&&normal.getZ(i)>.57)continue;
    if(random()<(head?.38:.58))roots.push(i);
  }
  const count=roots.length;
  if(n+2*count>=65536)return;
  const index=new Uint16Array(g.index.count+count*6);
  index.set(g.index.array);
  const pos=new Float32Array((n+count*2)*3);
  pos.set(position.array);
  const axis=new T.Vector3(),tangent=new T.Vector3();
  for(let j=0;j<count;j++){
    const i=roots[j],b=n+2*j,c=b+1;
    axis.fromBufferAttribute(normal,i);
    tangent.set(random()-.5,random()-.5,random()-.5).cross(axis).normalize();
    const length=.0015+random()*.0045;
    for(let k=0;k<3;k++){
      const origin=position.array[3*i+k],t=tangent.getComponent(k);
      pos[b*3+k]=origin+t*.003;
      pos[c*3+k]=origin+axis.getComponent(k)*length+t*.002-(k===1?.003:0);
    }
    const a=g.index.count+6*j;
    index[a]=index[a+3]=i;index[a+1]=index[a+5]=b;index[a+2]=index[a+4]=c;
  }
  for(const attr of [normal,uv,color]){
    const width=attr.itemSize,copy=new Float32Array((n+count*2)*width);
    copy.set(attr.array);
    for(let j=0;j<count;j++)for(let k=0;k<width;k++){
      const a=(n+j*2)*width+k;
      copy[a]=copy[a+width]=attr.array[roots[j]*width+k];
    }
    g.setAttribute(attr===uv?'uv':attr===color?'color':'normal',new T.BufferAttribute(copy,width));
  }
  g.setAttribute('position',new T.BufferAttribute(pos,3));
  g.setIndex(new T.BufferAttribute(index,1));
}
