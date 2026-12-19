// The camera bends the island. Sun depth and receiver coordinates stay in terrain space.
const islandStableSun=terrainMode==='northwest' && new URLSearchParams(location.search).get('projection')==='stable';
if(islandStableSun){
  const chunks=T.ShaderChunk,depth=T.ShaderLib.depth;
  depth.vertexShader=depth.vertexShader.replace('#include <project_vertex>',CURVE.flatProjection);
  chunks.shadowmap_vertex=chunks.shadowmap_vertex.replace('shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * directionalLightShadows','shadowWorldPosition = vec4( cwP, 1.0 ) + vec4( shadowWorldNormal * directionalLightShadows');
  const lookup=/getShadow\( directionalShadowMap\[ i \][^;]*?vDirectionalShadowCoord\[ i \] \)/;
  chunks.lights_fragment_begin=chunks.lights_fragment_begin.replace(lookup,'mix( $&, 1.0, smoothstep(0.9,1.0,max(abs(vDirectionalShadowCoord[ i ].x*2.0-1.0),abs(vDirectionalShadowCoord[ i ].y*2.0-1.0))) )');
}
// One render index per surface. Editable campaign triangles keep their live
// attributes and height envelope. Fixed terrain can use tighter bounds and
// indexed material groups. Neither path changes the raycast or simulation mesh.
function islandTiles(source, fixed=false, yOffset=0, split=false) {
  split=split && source.groups.length>0;
  const pos=source.attributes.position, ids=source.index && source.index.array;
  const count=ids ? ids.length : pos.count, size=fixed?6:10;
  const groups=source.groups.length ? source.groups : [{start:0,count,materialIndex:0}];
  const bins=new Map(), point=new T.Vector3();
  for(let j=0;j<groups.length;j++){
    const group=groups[j];
    for(let i=group.start;i<group.start+group.count;i+=3){
      const k=ids?ids[i]:i;
      const x=Math.floor(pos.getX(k)/size)*size, z=Math.floor(pos.getZ(k)/size)*size;
      const id=x*10000+z;
      let bin=bins.get(id);
      if(!bin){
        const box=fixed?new T.Box3():new T.Box3(new T.Vector3(x-2,-5,z-2),new T.Vector3(x+size+2,4,z+size+2));
        bin={box,parts:[],seen:false};bins.set(id,bin);
      }
      const part=bin.parts[j] || (bin.parts[j]=[]);
      for(let t=i;t<i+3;t++){
        const v=ids?ids[t]:t;
        part.push(v);
        if(fixed) bin.box.expandByPoint(point.fromBufferAttribute(pos,v));
      }
    }
  }
  const geo=new T.BufferGeometry(), Index=ids?ids.constructor:Uint32Array;
  const index=new T.BufferAttribute(new Index(count),1).setUsage(T.DynamicDrawUsage);
  geo.setIndex(index);geo.setDrawRange(0,0);
  for(const name in source.attributes) geo.setAttribute(name,source.attributes[name]);
  for(const g of source.groups) geo.addGroup(0,0,g.materialIndex);
  const tiles=Array.from(bins.values());
  for(const b of tiles){
    b.bottom=b.box.min.y+yOffset; b.top=b.box.max.y+yOffset;
    b.offsets=new Int32Array(groups.length).fill(-1);
    b.parts=b.parts.map(part=>new Index(part));
  }
  // Repack both passes together only when a required tile is missing.
  // Reserve a little extra ground at each edge to absorb small camera turns.
  const pad=split?new T.Box3():null;
  function classify(b,frustum,shadow,o,margin){
      const {min:a,max:c}=b.box;
      // The farthest vertex bounds the drop. The nearest point bounds the crest.
      a.y=b.bottom-Math.max(curveDrop(a.x,a.z),curveDrop(c.x,a.z),curveDrop(a.x,c.z),curveDrop(c.x,c.z));
      c.y=b.top-curveDrop(clamp(o.x,a.x,c.x),clamp(o.z,a.z,c.z));
      const visible=frustum.intersectsBox(margin?pad.copy(b.box).expandByScalar(margin):b.box);
      if(islandStableSun && shadow){a.y=b.bottom;c.y=b.top;}
      const casts=shadow && shadow.intersectsBox(margin?pad.copy(b.box).expandByScalar(margin):b.box);
      // Keep camera-only, shared and shadow-only tiles contiguous so each
      // pass needs a single range per finish and shared triangles live once.
      return split ? (visible?1:0)+(casts?2:0) : visible || !!casts;
  }
  return (frustum,shadow)=>{
    const o=CURVE.u.origin.value;
    let changed=false;
    const margin=split && frustum.planes?.length ? .55 : 0;
    if(margin){
      let missing=false;
      for(const b of tiles){
        if(classify(b,frustum,shadow,o,0)&~b.seen){missing=true;break;}
      }
      if(!missing)return geo;
    }
    for(const b of tiles){
      const seen=classify(b,frustum,shadow,o,margin);
      if(seen!==b.seen){b.seen=seen;changed=true;}
    }
    if(changed){
      // Retain unchanged spans. Include pending edits if a culled mesh has
      // not yet reached WebGLAttributes since the last change.
      let n=0,lo=count,hi=0;
      if(index.updateRange.count>0){lo=index.updateRange.offset;hi=lo+index.updateRange.count;}
      for(let j=0;j<groups.length;j++){
        const start=n;
        let firstShadow=start,endEye=start;
        for(let band=split?1:0;band<=(split?3:0);band++){
          const mask=band===2?3:band===3?2:band;
          for(const b of tiles){
            const part=b.parts[j];
            if(!part)continue;
            if(!b.seen){b.offsets[j]=-1;continue;}
            if(split && b.seen!==mask)continue;
            if(b.offsets[j]!==n){
              b.offsets[j]=n;index.array.set(part,n);
              lo=Math.min(lo,n);hi=n+part.length>hi?n+part.length:hi;
            }
            n+=part.length;
          }
          if(band===1)firstShadow=n;
          if(band===2)endEye=n;
        }
        if(split){
          const group=geo.groups[j];
          group.eyeStart=start;group.eyeCount=endEye-start;
          group.start=group.sunStart=firstShadow;group.count=group.sunCount=n-firstShadow;
        }else if(geo.groups.length){geo.groups[j].start=start;geo.groups[j].count=n-start;}
      }
      geo.setDrawRange(0,n);
      if(hi>lo){index.updateRange.offset=lo;index.updateRange.count=hi-lo;index.needsUpdate=true;}
    }
    return geo;
  };
}

// Fixed surfaces must be world-aligned. Only a vertical offset is supported.
// A shadow pass can still need ground behind the camera. Include those tiles.
function islandTilePass(meshes,draw,fixed=false){
  const tiles=new WeakMap(), frustum=new T.Frustum(), vp=new T.Matrix4(), originals=[];
  return function render(dt,light){
    cam.updateMatrixWorld();
    frustum.setFromProjectionMatrix(vp.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
    let shadow=null;
    if(light && light.castShadow){
      light.updateMatrixWorld();light.target.updateMatrixWorld();
      light.shadow.updateMatrices(light);shadow=light.shadow.getFrustum();
    }
    try {
      for(let i=0;i<meshes.length;i++){
        const mesh=meshes[i], g=mesh.geometry;
        originals[i]=g;
        if(!fixed && (g.index || g.attributes.position.count<60000)) continue;
        if((!g.index || g.index.array instanceof Uint32Array) && !renderer.capabilities.isWebGL2 &&
           !renderer.extensions.has('OES_element_index_uint')) continue;
        if(!tiles.has(g)) tiles.set(g,islandTiles(g,fixed,mesh.position.y,!!mesh.userData.splitTerrain));
        mesh.geometry=tiles.get(g)(frustum,mesh.castShadow?shadow:null);
      }
      draw(dt,frustum);
    } finally {
      for(let i=0;i<originals.length;i++) meshes[i].geometry=originals[i];
      originals.length=0;
    }
  };
}
function islandRenderSetup() {
  const draw=fxFrame;
  fxFrame=islandTilePass([ground,water],(dt,frustum)=>{
    // Use this frame's camera, including look-ahead. Keep snowy roofs and the bent shore in bounds.
    const a=snxBounds.min, b=snxBounds.max;
    if(a.x<=b.x) {
      a.y=-8-Math.max(curveDrop(a.x,a.z),curveDrop(a.x,b.z),curveDrop(b.x,a.z),curveDrop(b.x,b.z));
      b.y=32;
    }
    SNX.u.uSnow.value=(!inCave && a.x<=b.x && frustum.intersectsBox(snxBounds)) ? 1 : 0;
    draw(dt);
  });
  // Render the most expensive opaque backgrounds after the depth buffer
  // contains the props. Keep transparency and the HUD in their normal pass.
  ground.renderOrder=10; water.renderOrder=11; sky.renderOrder=12;
  FX.retinaLimit=1.5;
  fxRays.fragmentShader=fxRays.fragmentShader.replace(/40\.0/g,'20.0').replace('i < 40','i < 20')
    .replace('il *= uDecay','il *= uDecay*uDecay');
}

// One small repeatable pigment texture replaces the repeated procedural
// noise evaluation in the ground shader. The last channel stores fine grain.
function islandPigment() {
  const N=256, data=new Uint8Array(N*N*4);
  function layer(x,z,n) {
    const a=Math.floor(x), b=Math.floor(z), u=smoothstep(0,1,x-a), v=smoothstep(0,1,z-b);
    const h=(i,j)=>hash(i%n+19,j%n+41);
    return (h(a,b)*(1-u)+h(a+1,b)*u)*(1-v)+(h(a,b+1)*(1-u)+h(a+1,b+1)*u)*v;
  }
  for(let i=0;i<N*N;i++) {
    const x=(i%N)/N, z=Math.floor(i/N)/N;
    for(let k=0;k<3;k++) {
      const f=4<<(k*2);
      data[4*i+k]=255*(.67*layer(x*f,z*f,f)+.33*layer(x*f*2,z*f*2,f*2));
    }
    data[4*i+3]=255*hash(i,337);
  }
  const tex=new T.DataTexture(data,N,N,T.RGBAFormat);
  tex.wrapS=tex.wrapT=T.RepeatWrapping; tex.generateMipmaps=true;
  tex.minFilter=T.LinearMipmapLinearFilter; tex.magFilter=T.LinearFilter; tex.needsUpdate=true;
  return tex;
}
const cinema={light:{value:new T.Vector4()}, pigment:{value:null}, air:new T.Color('#83bcff'),
  bounce:new T.Color('#ffbb78'), haze:new T.Color('#76c5de')};
// Calculate the same crest at each ground vertex and each blade root.
// Interpolation keeps the Low tier free of per-pixel trigonometry.
const meadowWind={value:new T.Vector4()};
const meadowWave=`
  uniform vec4 uMeadowWind;
  float meadowCrest(vec2 p) {
    vec2 d=uMeadowWind.xy;
    float phase=dot(p,d)*1.32-uMeadowWind.z*2.15;
    float ripple=dot(p,vec2(-d.y,d.x))*.12;
    return uMeadowWind.w*smoothstep(.15,.98,sin(phase+.85*ripple));
  }
`;
// The two passes sample the same world coordinates, even as the grass
// instances wrap around Pip. One patch defines colour, growth and path wear.
function meadowSurface() {
  return `
    uniform sampler2D uPigment;
    vec2 meadowUV(vec2 uv,vec3 paint) {
      return uv+(paint.gb-.5)*vec2(${.31/GRW},${.31/GRH});
    }
    float meadowGrowth(vec3 paint) {
      return smoothstep(.29,.72,dot(paint,vec3(.39,.48,.13)));
    }
    vec3 meadowTint(float growth) {
      return mix(vec3(1.09,.94,.68),vec3(.54,.84,.91),growth);
    }
    float meadowTrail(vec2 mask) {
      return smoothstep(.025,.73,max(mask.x,mask.y));
    }
  `;
}
// Ground-level brushwork remains visible even when the 3D grass pass is off.
// Wrap each stroke across the tile edges before filtering the mip chain.
function islandTurf() {
  const tile=document.createElement('canvas'), n=512;
  tile.width=tile.height=n;
  const c=tile.getContext('2d');
  c.fillStyle='#808080'; c.fillRect(0,0,n,n);
  for(let i=0;i<980;i++) {
    const x=n*hash(i,311), y=n*hash(i,312), size=5+10*hash(i,313);
    const lean=5*Math.sin(y*Math.PI*4/n)+6*hash(i,314)-3;
    const dx=x<24?n:x>n-24?-n:0, dy=y<24?n:y>n-24?-n:0;
    for(const a of dx?[0,dx]:[0]) for(const b of dy?[0,dy]:[0]) {
      c.save(); c.translate(x+a,y+b);
      c.fillStyle='rgba(12,128,128,.42)';
      c.beginPath(); c.ellipse(0,0,size*.55,size*.21,0,0,Math.PI*2); c.fill();
      for(let j=-1;j<=1;j++) {
        const h=size*(1-.33*Math.abs(j)), tip=lean+j*size*.48;
        c.fillStyle=j===0?'#dc8044':j<0?'#60269c':'#acda96';
        c.beginPath(); c.moveTo(j*3-2,0); c.quadraticCurveTo(j*4-2,-h*.5,tip,-h);
        c.quadraticCurveTo(j*4+3,-h*.48,j*3+2,0); c.fill();
      }
      c.restore();
    }
  }
  // Small colonies share the existing mipmapped tile and never add draws.
  for(let i=0;i<32;i++) for(let j=0;j<7;j++) {
    const a=hash(i,j+340)*Math.PI*2, r=4+j*3.4;
    const x=(n+n*hash(i,335)+Math.cos(a)*r)%n;
    const y=(n+n*hash(i,336)+Math.sin(a)*r)%n;
    const size=2.6+hash(i,j+350)*3.2;
    for(const dx of x<16?[0,n]:x>n-16?[0,-n]:[0])
      for(const dy of y<16?[0,n]:y>n-16?[0,-n]:[0]) {
        c.save(); c.translate(x+dx,y+dy); c.rotate(a);
        for(let l=0;l<3;l++) {
          c.rotate(Math.PI*2/3);
          c.fillStyle='#418080';
          c.beginPath(); c.arc(0,size,size,0,Math.PI*2); c.fill();
          c.fillStyle=['#bc5187','#989ad2','#d4bb45'][l];
          c.beginPath(); c.arc(0,size*1.25,size*.82,0,Math.PI*2); c.fill();
        }
        c.restore();
      }
  }
  const tex=new T.CanvasTexture(tile);
  tex.wrapS=tex.wrapT=T.RepeatWrapping;
  return tex;
}
// Keep the number of lights stable so entering caves never recompiles every material.
// Leave the shadow block inside the guard and other light types untouched.
function islandPointLights(chunk) {
  const src=chunk.lights_fragment_begin;
  const start='getPointDirectLightIrradiance( pointLight, geometry, directLight );';
  const end='RE_Direct( directLight, geometry, material, reflectedLight );';
  const i=src.indexOf(start), j=src.indexOf(end,i), limit=src.indexOf('#pragma unroll_loop_end',i);
  if(i<0 || j<i || j>=limit) throw Error('Island: r128 point light loop changed');
  chunk.lights_fragment_begin=src.slice(0,i)+'if ( pointLight.color != vec3( 0.0 ) ) {\n'+
    src.slice(i,j)+'if ( directLight.visible ) { '+end+' }\n}'+src.slice(j+end.length);
}
function islandShaders() {
  islandPointLights(T.ShaderChunk);
  const turf=cinema.turf={value:islandTurf()};
  cinema.pigment.value=islandPigment();
  const chunk=T.ShaderChunk, build=T.Material.prototype.onBuild;
  // Reuse the prefiltered pigment octaves for moving cloud shade.
  chunk.lights_pars_begin='uniform sampler2D uCloudField;\n'+chunk.lights_pars_begin.replace(
    /float n = 0\.57 \* cldN.*?; return 1\.0 - uCloudK/,
    'float n = texture2D(uCloudField,p*.25).r; return 1.0 - uCloudK');

  T.Material.prototype.onBuild=function(p,r) {
    build.call(this,p,r); Object.assign(p.uniforms,islandStudio); p.uniforms.uIslandLight=cinema.light; p.uniforms.uCloudField=cinema.pigment;
  };
  chunk.lights_pars_begin+=islandSkyGLSL+'\nuniform vec4 uIslandLight;\n';
  // Shared diffuse bounce and a local fire pool. World position is recovered
  // in view space, so instanced plants and walking characters receive it too.
  chunk.aomap_fragment+=`
    #ifdef STANDARD
    if(uIslandLight.w>0.) {
      vec3 wp=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
      vec3 wn=(vec4(normal,0.)*viewMatrix).xyz;
      float low=1.-smoothstep(.0,1.8,wp.y);
      float yard=1.-smoothstep(1.7,3.8,length(wp.xz));
      vec3 bounce=mix(vec3(.32,.54,.27),vec3(.98,.56,.27),yard);
      reflectedLight.indirectDiffuse+=diffuseColor.rgb*bounce*(.05+.19*low)*(1.-max(0.,wn.y))*uIslandLight.x;
      vec3 flame=uCampFlame-wp;
      float d2=dot(flame,flame);
      float fire=(.23+.77*max(dot(flame,wn)*inversesqrt(d2+.001),0.))*(1.-smoothstep(.15,14.,d2))/(.86+.44*d2);
      reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.,.42,.105)*fire*uIslandLight.y;
      ${islandFinish.lighting ? islandBounceGLSL : 'reflectedLight.indirectSpecular+=vec3(.18,.31,.43)*(1.-roughnessFactor)*(.35+.65*wn.y*wn.y)*uIslandLight.x;'}
    }
    #endif
  `;
  // A soft highlight shoulder before the 8-bit target clips, including Low.
  chunk.tonemapping_fragment+=`
    #ifdef STANDARD
    if(uIslandLight.w>0.) {
      vec3 hi=max(gl_FragColor.rgb-.72,vec3(0.));
      gl_FragColor.rgb+=hi/(1.+hi*2.85)-hi;
    }
    #endif
  `;
  const gm=ground.material, old=gm.onBeforeCompile;
  gm.onBeforeCompile=(sh,r)=>{
    old(sh,r); sh.uniforms.uPigment=cinema.pigment;
    sh.uniforms.uTurf=turf;
    sh.uniforms.uMeadowWind=meadowWind;
    sh.vertexShader=meadowWave+'varying float vCrest;\n'+sh.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\nvCrest=meadowCrest(position.xz);');
    sh.fragmentShader=meadowSurface()+'varying float vCrest; uniform sampler2D uTurf;\n'+sh.fragmentShader
      .replace('vec4 gmk = texture2D(gMask, vGuv);',`
        vec4 paint=texture2D(uPigment,vGw*.076);
        vec4 gmk=texture2D(gMask,meadowUV(vGuv,paint.rgb));
      `)
      .replace('gvF(vGw * 0.32)','paint.r').replace('gvF(vGw * 1.15 + 11.0)','paint.g')
      .replace('gvN(vGw * 7.0)','paint.b')
      .replace('#include <roughnessmap_fragment>',`
        float grassMask=smoothstep(.025,.16,vColor.g-vColor.r);
        float growth=meadowGrowth(paint.rgb);
        float worn=meadowTrail(gmk.rg);
        float turf=grassMask*(1.-worn);
        float tuft=texture2D(uTurf,vGw*.16+.027*(paint.rg-.5)).r-.502;
        vec3 tint=meadowTint(growth);
        tint*=1.+tuft*vec3(.86,.64,.34)*(1.12-.45*growth);
        tint*=1.+vCrest*vec3(.32,.19,.055)*(.45+paint.g);
        // Richer shade beneath long blades, ochre flecks on the worn verge.
        tint*=1.-.11*growth;
        diffuseColor.rgb*=mix(vec3(1.),tint,turf);
        float verge=4.*worn*(1.-worn)*grassMask;
        diffuseColor.rgb*=mix(vec3(1.),vec3(1.08,.79,.53),verge*(.62+.38*paint.b));
        float fleck=smoothstep(.62,.85,paint.a+.42*tuft);
        diffuseColor.rgb*=1.+(.32*fleck-.13)*verge-.14*(1.-paint.a)*gmk.r;
        #include <roughnessmap_fragment>
      `);
  };
  const sea=islandSpecial(water.material,'water'), ocean=sea.onBeforeCompile;
  sea.onBeforeCompile=(sh,r)=>{
    ocean(sh,r); sh.uniforms.uPigment=cinema.pigment;
    sh.fragmentShader='uniform sampler2D uPigment;\n'+sh.fragmentShader.replace('/* shallows */',`
      vec3 pool=texture2D(uPigment,p*.047).rgb;
      float depth=smoothstep(0.,6.5,d+1.6*(pool.g-.5));
      vec3 reef=mix(vec3(.10,.81,.76),vec3(.035,.31,.58),depth);
      float lens=abs(texture2D(uPigment,p*.105+vec2(w1,w2)*.012).g-.51);
      reef+=vec3(.26,.26,.14)*(1.-smoothstep(.0,.075,lens))*(1.-depth)*(.4+pool.b);
      diffuseColor.rgb=mix(diffuseColor.rgb,reef,.84*(1.-lag));
    `).replace('foam * 0.9','foam * .96');
  };
  sea.customProgramCacheKey=()=> 'islandReef';
}
function cinemaStep() {
  const outside=!inCave && !inHouse && !inBarn && !inStore && !ED.on;
  const day=(1-nightAmt)*(1-.68*rainAmt-.5*snowAmt);
  const t=reduced?0:time;
  // The light follows the actual flame and disappears with the unbuilt camp.
  const source=campFlame.f;
  islandStudio.uCampFlame.value.copy(campFlame.g.position).add(source.position);
  islandStudio.uCampFlame.value.y+=.31;
  const dusk=smoothstep(.43,.62,dayFrac())*(1-smoothstep(.88,.97,dayFrac()));
  const strength=islandFinish.lighting ? .34+.85*dusk+1.37*nightAmt : .29+1.65*nightAmt;
  const pulse=1+.048*Math.sin(t*7)+.025*Math.sin(t*11);
  cinema.light.value.set(day,campLit()?strength*pulse:0,t,+outside);
  meadowWind.value.set(WIND.x,WIND.z,t,reduced || !outside || season==='winter' ? 0 : .3+.7*WIND.g);
  cinema.bank(outside); cinema.lamps(outside);
  islandLightStep(day,outside);
  if(!outside) return;
  if(!cinema.check || time>=cinema.check) { cinema.contacts(); cinema.check=time+.25; }
  cinemaAir(sc,sun,hemi,day);
}
function cinemaAir(sc,sun,hemi,day,overview=false){
  hemi.color.lerp(cinema.air,.58*day);
  hemi.groundColor.lerp(cinema.bounce,.55*day);
  hemi.intensity*=1-.19*day;
  sun.intensity*=1+.17*day;
  sc.fog.color.lerp(cinema.haze,.48*day);
  if(islandFinish.lighting) sc.fog.color.lerp(islandStudio.uHorizon.value,.22);
  if(overview) return;
  sc.fog.near=Math.min(sc.fog.near,aspect<1?18:12.5);
  sc.fog.far=Math.min(sc.fog.far,49);
}


// Keep the original world-locked distribution and push/wind shader. Compact
// instances against the same bilinear grass mask used on the GPU. The torus
// only wraps in the outer fade zone, beyond the half-metre update margin.
function islandGrassSetup() {
  GR.W=248; GR.H=280;
  // Reserve a fifth of clumps for the full selected distance. The others
  // have staggered endpoints, with the same fade in the shader and CPU.
  const build=grBuild;
  grBuild=function(density) {
    build(density);
    const mat=islandSpecial(GR.mesh.material,'grass'), compile=mat.onBeforeCompile;
    // Taper and arc the existing three blades, keeping their seeds and indices.
    const pos=GR.mesh.geometry.attributes.position;
    if(pos && pos.count===15) for(let blade=0;blade<3;blade++) {
      const start=blade*5, tip=start+4;
      for(let j=start;j<tip;j++) {
        const width=j<start+2?1.02:.68;
        pos.setX(j,pos.getX(tip)+(pos.getX(j)-pos.getX(tip))*width);
        pos.setZ(j,pos.getZ(tip)+(pos.getZ(j)-pos.getZ(tip))*width);
      }
    }
    mat.onBeforeCompile=sh=>{
      compile(sh);
      sh.uniforms.uMeadowWind=meadowWind;
      sh.uniforms.uPigment=cinema.pigment;
      sh.vertexShader=meadowWave+meadowSurface()+sh.vertexShader
        .replace('vec4 gmk = texture2D(gMask, guv);',`
          vec3 patchPaint=texture2D(uPigment,groot*.076).rgb;
          vec4 gmk=texture2D(gMask,meadowUV(guv,patchPaint));
          float growth=meadowGrowth(patchPaint);
        `)
        .replace('smoothstep(0.15, 0.6, gmk.r + gmk.g)','meadowTrail(gmk.rg)')
        .replace('float gh = uGH',`
        float endDist=min(uGFade.y,5.8+12.8*fract(aI.z*17.));
        float gh = uGH`).replace('smoothstep(uGFade.x, uGFade.y, length(groot - gc))',
          'smoothstep(min(uGFade.x,endDist-2.2),endDist,length(groot-gc))')
        .replace(/float patchHeight = [^;]+;[\s\S]*?\.5\+\.5\*patchHeight\);/,`
          gh*=mix(.56,1.46,growth)*(.76+.48*fract(aI.z*7.));
          vColor.rgb*=meadowTint(growth);
        `)
        .replace('float gt = position.y;',`
          float gt=position.y;
          gp+=gr*vec2(.074,-.056)*gt*gt*min(1.,gh*5.);
          vColor.rgb*=mix(vec3(.97,.98,.93),vec3(1.29,1.16,.94),gt);
        `)
        .replace('vec2 gb = uGWind',`
          float crest=meadowCrest(groot);
          vec2 gb = uGWind`)
        .replace('0.45 + 0.55 * sin(dot(groot, gw) * 0.75 - uGT * 2.3 + aI.z * 1.5)', '0.24 + 1.08*crest')
        .replace('float gbl = length(gb);',`
          vColor.rgb*=1.+vec3(.4,.25,.08)*crest*gt;
          float gbl = length(gb);`);
    };
    mat.customProgramCacheKey=()=>'islandTurf';
  };
  const world=fxWorld;
  const update=islandGrassWindow();
  fxWorld=function(dt){world(dt);update();};
}

// Both scenes wrap the same seeds. Terraces supply height and colour per root
// instead of using the campaign's flat road and building mask.
function islandGrassWindow(root){
  let previous, seeds, cx, cz, version, range;
  updateGrass.invalidate=()=>{cx=undefined;};
  return updateGrass;
  function updateGrass() {
    if(!GR.mesh || !GR.mesh.visible) return;
    const g=GR.mesh.geometry, a=g.attributes.aI, focus=GR.u.uGFocus.value;
    const x=Math.round(focus.x*2)*.5, z=Math.round(focus.z*2)*.5;
    if(previous!==g) {
      previous=g; seeds=a.array.slice(); a.setUsage(T.DynamicDrawUsage); version=-1;
    }
    if(cx===x && cz===z && version===GR.tex.version && range===GR.u.uGFade.value.y) return;
    range=GR.u.uGFade.value.y; cx=x; cz=z; version=GR.tex.version;
    const L=GR.L, W=GR.W, H=GR.H, data=GR.tex.image.data, reach=GR.u.uGFade.value.y+.42;
    let count=0;
    for(let i=0;i<seeds.length;i+=4) {
      const dx=seeds[i]-x-L*Math.round((seeds[i]-x)/L);
      const dz=seeds[i+1]-z-L*Math.round((seeds[i+1]-z)/L);
      const rank=seeds[i+2]*17;
      const limit=Math.min(reach,6.22+12.8*(rank-Math.floor(rank)));
      if(dx*dx+dz*dz>limit*limit) continue;
      const wx=x+dx, wz=z+dz;
      if(root){
        if(!root(wx,wz,count,i)) continue;
      }else{
        const u=Math.floor((wx-GRX0)*W/GRW-.5), v=Math.floor((wz-GRZ0)*H/GRH-.5);
        if(u<0 || v<0 || u>=W-1 || v>=H-1) continue;
        const k=(u+v*W)*4+3;
        if(!(data[k] || data[k+4] || data[k+4*W] || data[k+4*W+4])) continue;
        if(wx*wx+wz*wz<3.86) continue;
      }
      const j=4*count++;
      for(let b=0;b<4;b++) a.array[j+b]=seeds[i+b];
    }
    g.instanceCount=count;
    if(root && count){
      const attr=g.attributes.aRoot;
      attr.updateRange.count=count*4;attr.needsUpdate=true;
    }
    if(count) { a.updateRange.count=count*4; a.needsUpdate=true; }
  };
}

// Pack root occlusion, soil, canopy and structural contact in RGBA.
// The border stays empty for clamped lookups beyond the campsite.
function islandContacts() {
  const size=192, data=new Uint8Array(size*size*4);
  const tex=new T.DataTexture(data,size,size,T.RGBAFormat);
  tex.minFilter=tex.magFilter=T.LinearFilter;
  const mat=ground.material, base=mat.onBeforeCompile;
  mat.onBeforeCompile=(sh,r)=>{
    base(sh,r); sh.uniforms.uShelter={value:tex};
    sh.fragmentShader='uniform sampler2D uShelter;\n'+sh.fragmentShader.replace('float grassMask=',`
      vec2 uvYard=vGw/16.+.5;
      vec4 shelter=texture2D(uShelter,uvYard);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.43,.285,.15)*gdt,shelter.g*(.38+.52*paint.b));
      diffuseColor.rgb*=mix(vec3(1.),vec3(.48,.62,.75),shelter.r*(.7+.3*paint.g));
      ${islandFinish.lighting ? `
        float canopy=shelter.b*(.66+.34*smoothstep(.22,.73,paint.b))*uIslandLight.x;
        diffuseColor.rgb*=mix(vec3(1.),vec3(.50,.69,.91),canopy);
        diffuseColor.rgb*=mix(vec3(1.),vec3(.45,.49,.59),shelter.a);
      ` : ''}
      float grassMask=`);
  };
  let key='';
  function stamp(x,z,rx,rz,k,soil,crown=0,baseShade=0) {
    const ix=96+12*x, iz=96+12*z;
    for(let j=Math.max(1,Math.floor(iz-rz*12));j<Math.min(191,iz+rz*12);j++)
    for(let i=Math.max(1,Math.floor(ix-rx*12));i<Math.min(191,ix+rx*12);i++) {
      const r=((i+.5-ix)/(12*rx))**2+((j+.5-iz)/(12*rz))**2;
      if(r>=1) continue;
      const o=4*(i+size*j);
      data[o]=Math.max(data[o],255*k*(1-r)**2);
      data[o+2]=Math.max(data[o+2],255*crown*(1-smoothstep(.04,1,r)));
      data[o+3]=Math.max(data[o+3],255*baseShade*(1-smoothstep(.16,1,r)));
      data[o+1]=Math.max(data[o+1],255*soil*(1-smoothstep(.04,.66,r)));
    }
  }
  return ()=>{
    const nearby=nodes.filter(n=>Math.abs(n.x)<6 && Math.abs(n.z)<6 && LOOK_R[n.kind]);
    const tent=campShow('tent'), kennel=campShow('kennel') && !!HAS.h5, crate=campShow('crate');
    const next=[tent,kennel,crate,campLit(),...nearby.map(n=>n.st==='ready'?n.seed:'-')].join(',');
    if(next===key) return;
    key=next; data.fill(0);
    for(const n of nearby) if(n.st==='ready') {
      const r=LOOK_R[n.kind];
      stamp(n.x,n.z,1.66*r,1.56*r,.82,0);
      stamp(n.x,n.z,.83*r,.79*r,1,1);
      if(islandFinish.lighting && n.kind==='tree') stamp(n.x,n.z,2.4*r,2.22*r,0,0,.96);
    }
    if(tent) stamp(TENT.x,TENT.z,1.85,1.53,.81,.74);
    if(kennel) stamp(KENNEL.x,KENNEL.z,1,.93,.87,.7);
    if(crate) stamp(STORE.x,STORE.z,1.83,.87,.87,.58);
    if(islandFinish.lighting) {
      if(tent) stamp(TENT.x,TENT.z,2.32,1.96,0,0,0,.94);
      if(kennel) stamp(KENNEL.x,KENNEL.z,1.48,1.31,0,0,0,.91);
      if(crate) stamp(STORE.x,STORE.z,2.28,1.43,0,0,0,.91);
      if(campLit()) for(const [x,z] of [[-4.74,-2.36],[-.81,-4.58],[4.62,-3.81]]) stamp(x,z,.43,.38,0,0,0,.95);
    }
    tex.needsUpdate=true;
  };
}

// A shore follows the current land boundary. Keep decorations out of the
// four crossings and refresh after expansion, never during the rise itself.
function islandBank() {
  const pose=new T.Object3D();
  const rock=woodlandBatch(fac(prChisel(1,723,1,.84,.86,7,1),(x,y,z)=>new T.Color('#667882')
    .lerp(new T.Color('#ffe2bb'),smoothstep(-.25,.92,y)*.72)),islandScatterFinish('stone'),140,'Tide stones');
  const green=islandCoats ? islandScatterFinish('leaf',T.DoubleSide) : MAT.clone(); green.side=T.DoubleSide;
  const sedge=woodlandBatch(woodlandPlant('fern'),green,55,'Bank fronds');
  const wild=woodlandBatch(woodlandPlant('flower'),islandCoats ? islandScatterFinish('petal',T.DoubleSide) : green,80,'Wild borders');
  let last=-1;
  return open=>{
    const near=open && Math.abs(camFocus.x)<22 && Math.abs(camFocus.z)<24;
    rock.visible=near; wild.visible=sedge.visible=near && season!=='winter';
    if(!near || rising) return;
    const rev=SEA.shore.value?.version||0;
    if(last===rev) return;
    last=rev;
    rock.count=0; wild.count=0; sedge.count=0;
    for(let i=0;i<116;i++) {
      const a=i*6.283/116, x=Math.cos(a), z=Math.sin(a);
      if(Math.min(Math.abs(x),Math.abs(z))<.17) continue;
      let lo=3, hi=8.7;
      if(drawSdf(x*hi,z*hi)<0) continue;
      for(let j=0;j<8;j++) {
        const r=(lo+hi)*.5;
        if(drawSdf(x*r,z*r)<0) lo=r; else hi=r;
      }
      const patch=Math.sin(9*a+.8)+.53*Math.cos(17*a);
      if(patch>-.28) {
        const w=.13+.33*hash(i,29), r=hi+.21+hash(i,38)*.33;
        woodlandPlace(rock,pose,x*r,-.42,z*r,-a,w,w*1.14,w*1.32);
        woodlandPlace(rock,pose,x*r+.36*z,-.42,z*r-.36*x,-a,.14,.18,.23);
      }
      const r=lo-.51-.42*hash(i,61), u=x*r,v=z*r;
      if(roadKind(u,v) || DECO.some(d=>Math.hypot(u-d.x,v-d.z)<d.r)) continue;
      if(patch>.13) woodlandPlace(sedge,pose,u,.01,v,a,.87+.66*hash(i,84));
      if(patch<.17) woodlandPlace(wild,pose,u,.012,v,a,.8+.56*hash(i,75));
    }
    for(const m of [rock,sedge,wild]) m.instanceMatrix.needsUpdate=true;
  };
}

function campLanterns() {
  const timber=[], bulbs=[], pools=[];
  const ends=[[-4.74,-2.36,2.38],[-.81,-4.58,2.68],[4.62,-3.81,2.32]];
  function piece(list,g,c,x,y,z) { list.push(fac(g.translate(x,y,z),c,list.length+297)); }
  for(const [x,z,h] of ends) {
    piece(timber,new T.CylinderGeometry(.052,.085,h,8),'#854229',x,h/2,z);
    for(const dy of [0,.16]) piece(timber,new T.CylinderGeometry(.079,.081,.068,8),'#f4b253',x,h-dy,z);
    piece(timber,new T.SphereGeometry(.089,8,6),'#4f938a',x,h+.07,z);
  }
  for(let j=0;j<2;j++) {
    const [x,z,h]=ends[j], [u,v,k]=ends[j+1];
    const pt=t=>new T.Vector3(x+(u-x)*t,h-.09+(k-h)*t-.46*Math.sin(t*Math.PI),z+(v-z)*t);
    const rope=new T.CatmullRomCurve3(Array.from({length:9},(_,i)=>pt(i/8)));
    piece(timber,new T.TubeGeometry(rope,16,.014,5,false),'#65432e',0,0,0);
    for(let i=0;i<9;i++) {
      const p=pt((i+.5)/9), r=i%3===1 ? .108 : .062;
      piece(timber,new T.CylinderGeometry(.032,.039,.079,6),'#5f4331',p.x,p.y-.035,p.z);
      piece(bulbs,new T.SphereGeometry(r,9,6).scale(1,1.27,1),i%3===1?'#ffb850':'#fff4aa',p.x,p.y-.068-r,p.z);
      if(i%3===1) pools.push(p);
    }
  }
  const pole=islandMerge(timber,'wood',sc,1);
  const gold=new T.MeshBasicMaterial({vertexColors:true});
  const bulb=merged(bulbs,gold); bulb.castShadow=false;
  const lights=new T.Group(); sc.add(lights);
  const mat=haloMat.clone(); mat.color.set('#ffa841');
  for(const p of pools.concat([new T.Vector3(0,.69,0)])) {
    const glow=new T.Sprite(mat);
    glow.position.copy(p); glow.position.y-=.14;
    glow.scale.setScalar(p.x===0?2.45:1.04);
    lights.add(glow);
  }
  // The main flame bends from a wide foot to a hooked tip.
  for(const [i,f] of [campFlame.f,campFlame.f2].entries()) {
    const shape=p2Lathe([[0,-.19],[.17,-.11],[.16,.045],[.085,.17],[.04,.28],[0,.4]],12,12);
    const p=shape.attributes.position;
    for(let j=0;j<p.count;j++) {
      const h=p.getY(j);
      p.setX(j,p.getX(j)+Math.sin(h*12)*(.03+h*.15));
    }
    if(i) shape.scale(.66,.65,.64).translate(.028,0,.098);
    f.geometry.dispose(); f.geometry=shape;
    f.material.color.set(i?'#fff592':'#ff751b');
  }
  return open=>{
    const dusk=smoothstep(.42,.61,dayFrac())*(1-smoothstep(.9,1,dayFrac()));
    const hung=campLit(); pole.visible=bulb.visible=hung; /* a new island hangs the lantern strings with the campfire (camp.js) */
    lights.visible=hung && open && gfxLv>0 && Math.abs(camFocus.x)<18 && Math.abs(camFocus.z)<18;
    mat.opacity=.09+.82*dusk;
    gold.color.setScalar(.85+.48*dusk);
  };
}
if(islandCinema) {
  if(islandFinish.grade) islandGrade();
  islandRenderSetup(); islandShaders(); islandGrassSetup();
  cinema.contacts=islandContacts();
  cinema.bank=islandBank();
  cinema.lamps=campLanterns();
}
