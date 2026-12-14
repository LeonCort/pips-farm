/* ---------- snow drawn by shaders (Leon, 2026-11-25: "snow on the floor instead of grass ... deform when you walk ...
   shaders to affect even the assets we have") ----------
   Three parts, all cheap:
   1. A snow map: one small texture over the whole world that says where snow lies (the winter island). Its soft edges
      are the edge of the snow.
   2. Snow on everything: the standard material's shader is patched once, so every surface that faces up inside the
      snow map turns white (roofs, boughs, rock tops, the ground), with a noisy edge. Nothing is repainted or rebuilt.
   3. Deep snow: one local grid follows Pip and is lifted into a soft blanket with drifts. A second small
      texture remembers where Pip, the dog and the friends have walked; the sheet sinks there, so they plough trails.
      The trails slowly fill in again. Tall grass does not grow where the snow lies. */
const SNX = { W: 256, TW: 256, TS: 32, box: new T.Vector4(0, 0, 1, 1), map: null, tex: null, trail: null, ttex: null, dirty: false, live: false, lx: null, lz: null, fillT: 0, mapT: 0, key: '', mesh: null, H: 0.2,
  u: { uSnow: { value: 0 }, uSnowMap: { value: null }, uSnowBox: { value: null } }, u0: { uSnow: { value: 0 }, uSnowMap: { value: null }, uSnowBox: { value: null } } };
// Coalesce snow, footprints, terrain and seasonal paint changes before the next grass pass.
GR.eventMask = true;
ISLAND.snowFx = true; ISLAND.paintSeason = (s) => (s === 'winter' ? 'summer' : s); /* the world is not repainted white any more: the shader does the snow */
{
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; AREAS.forEach((A) => { x0 = Math.min(x0, A.cx - 7); x1 = Math.max(x1, A.cx + 7); z0 = Math.min(z0, A.cz - 7); z1 = Math.max(z1, A.cz + 7); });
  SNX.box.set(x0, z0, x1 - x0, z1 - z0);
  SNX.map = new Uint8Array(SNX.W * SNX.W * 4); SNX.tex = new T.DataTexture(SNX.map, SNX.W, SNX.W, T.RGBAFormat); SNX.tex.magFilter = SNX.tex.minFilter = T.LinearFilter; SNX.tex.needsUpdate = true;
  SNX.trail = new Uint8Array(SNX.TW * SNX.TW); SNX.ttex = new T.DataTexture(SNX.trail, SNX.TW, SNX.TW, T.LuminanceFormat); SNX.ttex.magFilter = SNX.ttex.minFilter = T.LinearFilter; SNX.ttex.wrapS = SNX.ttex.wrapT = T.RepeatWrapping; SNX.ttex.needsUpdate = true;
  SNX.u.uSnowMap.value = SNX.u0.uSnowMap.value = SNX.tex; SNX.u.uSnowBox.value = SNX.u0.uSnowBox.value = SNX.box;
  /* part 2: every standard material */
  const SC = T.ShaderChunk;
  SC.normalmap_pars_fragment = '#ifdef STANDARD\nuniform float uSnow; uniform sampler2D uSnowMap; uniform vec4 uSnowBox;\nfloat snH(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }\nfloat snNz(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(snH(i), snH(i + vec2(1.0, 0.0)), f.x), mix(snH(i + vec2(0.0, 1.0)), snH(i + vec2(1.0, 1.0)), f.x), f.y); }\n#endif\n' + SC.normalmap_pars_fragment;
  SC.normal_fragment_maps += `
#ifdef STANDARD
if (uSnow > 0.003) {
  vec3 snW = cameraPosition + (vec4(-vViewPosition, 0.0) * viewMatrix).xyz;
  float snZ = texture2D(uSnowMap, (snW.xz - uSnowBox.xy) / uSnowBox.zw).r * uSnow;
  if (snZ > 0.003) {
    vec3 snN = normalize((vec4(normal, 0.0) * viewMatrix).xyz);
    float snA = snNz(snW.xz * 0.8), snB = snNz(snW.xz * 4.7 + 7.0);
    float snAmt = smoothstep(0.5, 0.82, snN.y + (snB - 0.5) * 0.3 + (snA - 0.5) * 0.16 + (snZ - 0.8) * 1.2) * smoothstep(0.0, 0.3, snZ);
    vec3 snC = mix(vec3(0.66, 0.75, 0.92), vec3(0.88, 0.91, 0.96), clamp(snA * 0.55 + snN.y * 0.5, 0.0, 1.0));
    snC += step(0.992, snH(floor(snW.xz * 55.0))) * 0.16 * (1.0 - smoothstep(5.0, 13.0, length(vViewPosition)));
    diffuseColor.rgb = mix(diffuseColor.rgb, snC, snAmt);
    roughnessFactor = mix(roughnessFactor, ${islandCoats ? islandProfiles.snow.rough : .82}, snAmt);
  }
}
#endif
`;
  const ob = T.Material.prototype.onBuild; T.Material.prototype.onBuild = function (p, r) { if (ob) ob.call(this, p, r); Object.assign(p.uniforms, this.userData && this.userData.noSnow ? SNX.u0 : SNX.u); };
  /* part 3: the blanket of deep snow that follows Pip */
  const m = islandSpecial(new T.MeshStandardMaterial({color:'#ffffff'}),'snow');
  m.userData.noSnow=1;
  SNX.lu={uSlTrail:{value:SNX.ttex},uSlC:{value:new T.Vector3()},uSlRange:{value:14}};
  m.onBeforeCompile=sh=>{
    if(!cinema.pigment.value) cinema.pigment.value=islandPigment();
    Object.assign(sh.uniforms,SNX.lu,{uSnowPaint:cinema.pigment,uSnowLight:cinema.light});
    const vary='varying vec3 vPack; varying vec2 vIce;\n';
    sh.vertexShader=vary+`attribute vec3 snowPack;
      uniform sampler2D uSlTrail;
      uniform vec3 uSlC;
      uniform float uSlRange;
    `+islandPatch(sh.vertexShader,'#include <begin_vertex>',`
      #include <begin_vertex>
      vIce=(modelMatrix*vec4(position,1.)).xz;
      float edge=1.-smoothstep(uSlRange-2.5,uSlRange,length(vIce-uSlC.xz));
      float press=texture2D(uSlTrail,vIce/32.).r;
      vPack=vec3(snowPack.xy*edge,edge);
      // Leave a compressed layer over the ground, including the campaign's
      // 2 cm surface variation. Thin borders still taper into the soil.
      float lift=vPack.x-.012;
      transformed.y+=mix(lift,min(lift,.032),press);`);
    sh.fragmentShader=vary+'uniform sampler2D uSlTrail, uSnowPaint; uniform vec4 uSnowLight;\n'+sh.fragmentShader
      .replace('#include <color_fragment>',`#include <color_fragment>
        if(vPack.x<.011) discard;
        vec2 uvIce=vIce/32.;
        float slT=texture2D(uSlTrail,uvIce).r;
        vec2 du=vec2(1./256.,0.);
        vec2 rim=vec2(texture2D(uSlTrail,uvIce+du).r-texture2D(uSlTrail,uvIce-du).r,
                      texture2D(uSlTrail,uvIce+du.yx).r-texture2D(uSlTrail,uvIce-du.yx).r);
        // Reuse the prefiltered pigment octaves from grass and sand. Wind
        // streaks, fine grains and crystal positions stay fixed in world space.
        vec4 paint=texture2D(uSnowPaint,vIce*.076);
        vec4 frost=texture2D(uSnowPaint,vec2(vIce.x+.38*vIce.y,vIce.y)*vec2(.11,.29));
        float high=smoothstep(.04,.33,vPack.x+.095*(paint.g-.5));
        vec3 snowTint=mix(vec3(.52,.67,.86),vec3(.94,.96,1.),high);
        snowTint*=.99+.19*(paint.b-.5)+.13*(frost.b-.5)+.09*(frost.a-.5)-.14*vPack.y;
        snowTint=mix(snowTint,vec3(.40,.55,.76),slT*.78);
        float closeUp=1.-smoothstep(6.,15.,length(vViewPosition));
        float phase=paint.r*43.+frost.g*17.+${reduced?'0.':'uSnowLight.z*2.4'};
        float glint=smoothstep(.78,.97,frost.a)*smoothstep(.38,1.,sin(phase));
        snowTint+=glint*.65*closeUp*(1.-slT)*uSnowLight.x;
        diffuseColor.rgb=mix(vec3(.84,.88,.95),snowTint,smoothstep(.02,.85,vPack.z));`)
      .replace('#include <normal_fragment_begin>',`#include <normal_fragment_begin>
        vec2 powder=(frost.gb-.5)*.24*closeUp*(1.-slT);
        normal=normalize(normal+(viewMatrix*vec4(powder.x,0.,powder.y,0.)).xyz+(viewMatrix*vec4(rim.x,0.,rim.y,0.)).xyz*min(1.25,4.*vPack.x));`);
  };
  m.customProgramCacheKey=()=> 'island-snow-relief';
  SNX.mesh=new T.Mesh(new T.PlaneGeometry(0,0),m);
  SNX.mesh.geometry.setAttribute('snowPack',new T.BufferAttribute(new Float32Array(12),3));
  SNX.mesh.name='Snow blanket';
  SNX.mesh.frustumCulled=false;SNX.mesh.receiveShadow=true;SNX.mesh.visible=false;
  sc.add(SNX.mesh);
}

// One moving, world-aligned grid. Sculpt groups of overlapping domes into
// the same surface as the footprints. No separate objects or extra passes.
function snxWindow(pp,field){
  const step=field?field.step:(gfxLv===2 ? .25 : 1/3);
  const radius=field?(gfxLv===2?10:7):(gfxLv===2?12:15);
  const half=Math.floor(radius/step),side=half*2+1;
  const stride=Math.round(1.6/step);
  const cx=Math.round(pp.x/(step*stride))*stride,cz=Math.round(pp.z/(step*stride))*stride;
  SNX.lu.uSlC.value.copy(pp);SNX.lu.uSlRange.value=radius-1;
  let g=SNX.mesh.geometry;
  if(g.attributes.position?.count!==side*side){
    g.dispose();
    g=SNX.mesh.geometry=new T.PlaneGeometry(1,1,half*2,half*2);
    g.setAttribute('snowPack',new T.BufferAttribute(new Float32Array(side*side*3),3));
  } else if(SNX.cx===cx && SNX.cz===cz && SNX.maskVersion===SNX.tex.version) return;
  SNX.cx=cx;SNX.cz=cz;SNX.maskVersion=SNX.tex.version;
  const x0=(cx-half)*step,z0=(cz-half)*step;
  const p=g.attributes.position,pack=g.attributes.snowPack,b=SNX.box,W=SNX.W;
  for(let j=0,k=0;j<side;j++) for(let i=0;i<side;i++,k++){
    const x=x0+i*step,z=z0+j*step,y=field?field.at(x,z):0;
    // Match the GPU's linear filter at texel centres. Clip again at the
    // actual drawn shore so interpolation never bridges an inlet.
    const u=(x-b.x)*W/b.z-.5,v=(z-b.y)*W/b.w-.5;
    const a=Math.floor(u),c=Math.floor(v),du=u-a,dv=v-c,o=4*(c*W+a)+1,D=SNX.map;
    let depth=0;
    if(a>=0 && c>=0 && a<W-1 && c<W-1){
      depth=((D[o]*(1-du)+D[o+4]*du)*(1-dv)+(D[o+4*W]*(1-du)+D[o+4*W+4]*du)*dv)/255;
      if(depth && !field) depth*=smooth(.32,.89,-drawSdf(x,z));
    }
    const roll=.83+.17*Math.sin(x*1.93+z*.87)+.12*Math.sin(z*2.7-x*.52);
    pack.setXYZ(k,depth*SNX.H*roll,0,depth);
    p.setXYZ(k,x,y,z);
  }
  // The halo at the base of each mound shades the seams between lobes.
  function dome(x,z,rx,rz,h){
    const u=(x-x0)/step,v=(z-z0)/step,a=rx/step,b=rz/step;
    for(let j=Math.max(0,Math.floor(v-b*1.25));j<=Math.min(side-1,v+b*1.25);j++)
      for(let i=Math.max(0,Math.floor(u-a*1.25));i<=Math.min(side-1,u+a*1.25);i++){
        const d=((i-u)/a)**2+((j-v)/b)**2;
        if(d>1.55) continue;
        const k=i+j*side, depth=pack.getZ(k);
        const lift=h*Math.pow(Math.max(0,1-d),1.45);
        pack.setX(k,Math.max(pack.getX(k),depth*(.15+lift)));
        const seam=smooth(.3,.96,d)*(1-smooth(.96,1.55,d));
        pack.setY(k,Math.max(pack.getY(k),seam*depth));
      }
  }
  for(let j=Math.floor((z0-2)/2);j<=(z0+radius*2+2)/2;j++)
    for(let i=Math.floor((x0-2)/2);i<=(x0+radius*2+2)/2;i++){
      const x=2*i+hash(i,j,3)*1.6,z=2*j+hash(i,j,4)*1.6,r=.49+.47*hash(i,j,5);
      dome(x,z,r,r*.79,.12+.17*hash(i,j,6));
      dome(x+.77*r,z+.27*r,r*.63,r*.55,.16);
      if(gfxLv===2) dome(x-.26*r,z+.69*r,.42,.35,.11);
    }
  // Compute smooth normals on the raised surface. Keep the base elevations
  // in position so the vertex shader can compress the full layer underfoot.
  for(let k=0;k<p.count;k++) p.setY(k,p.getY(k)+pack.getX(k));
  g.computeVertexNormals();
  for(let k=0;k<p.count;k++) p.setY(k,p.getY(k)-pack.getX(k));
  pack.needsUpdate=p.needsUpdate=true;
}
/* where the snow lies (red: on everything; green: where the deep blanket may lie, kept off floors and doorsteps) */
// Bound the actual nonzero map, including the bilinear filter footprint.
const snxBounds = new T.Box3();
function snxMap() {
  snxBounds.makeEmpty();
  const W = SNX.W, d = SNX.map, b = SNX.box, feet = LOOK.all.concat(LOOK.feet).filter((f) => !f[5]);
  const winter=AREAS.filter(a=>HAS[a.id] && a.biome==='snow' && !a.cave);
  for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) { const x = b.x + (i + 0.5) / W * b.z, z = b.y + (j + 0.5) / W * b.w, A = areaAt(x, z), o = (j * W + i) * 4;
    // The coast can extend beyond the last grid cell. Only extend into
    // unassigned space, never onto a neighbouring biome.
    const icy=A ? HAS[A.id] && A.biome==='snow' && !A.cave :
      winter.some(a=>Math.abs(x-a.cx)<7 && Math.abs(z-a.cz)<7);
    const on=icy && drawSdf(x,z)<0;
    let deep = on && !mons().tower; /* the star tower's warmth has melted the deep snow (wonders.js) */ if (deep) for (const f of feet) { const u = (x - f[0]) / (f[2] + 0.25), v = (z - f[1]) / (f[3] + 0.25); if (u * u + v * v < 1) { deep = false; break; } }
    const warm = on ? hollowWarm(x, z) : 0; /* the Summer Hollow, and what it thaws (hollow.js) */
    d[o] = on ? Math.round(255 * (1 - warm)) : 0; d[o + 1] = deep && warm < 0.06 ? 255 : 0; d[o + 2] = 0; d[o + 3] = 255;
    if (d[o]) {
      const a = snxBounds.min, c = snxBounds.max;
      a.x = Math.min(a.x, x - b.z/W); c.x = Math.max(c.x, x + b.z/W);
      a.z = Math.min(a.z, z - b.w/W); c.z = Math.max(c.z, z + b.w/W);
    }
  }
  SNX.tex.needsUpdate = true; GR.t = 0;
}
function snxAt(x, z) { const b = SNX.box, W = SNX.W, i = Math.floor((x - b.x) / b.z * W), j = Math.floor((z - b.y) / b.w * W); return i >= 0 && j >= 0 && i < W && j < W && SNX.map[(j * W + i) * 4] > 127; }
function snxGrass(x, z) {
  // The grass mask is coarse on the world map. Pad clearances by half a texel.
  if (Math.abs(x)<6 && Math.abs(z)<6) {
    if (Math.abs(x-STORE.x)<1.9 && Math.abs(z-STORE.z)<1.45) return 0;
    if (Math.hypot(x,z)<2.55 || Math.hypot(x-KENNEL.x,z-KENNEL.z-1)<1.28 ||
        Math.hypot(x-TENT_RING.x,z-TENT_RING.z)<1.35 || Math.hypot(x-TENT.x,z-TENT.z)<1.5) return 0;
    return .49;
  }
  const A = areaAt(x, z); return snxAt(x, z) || (A && (A.biome === 'coral' || A.biome === 'lagoon' || A.biome === 'pools' || A.biome === 'ember' || A.biome === 'ash')) ? 0 : 1; } /* nor on the coral beach's sand (the Mangroves' green islet does grow it, Leon 2026-12-13) */ /* no tall grass in the snow (engine rays.js asks) */
/* press the snow down at a spot */
function snxStamp(x, z, r, amt) {
  const W = SNX.TW, c = SNX.TS / W, n = Math.ceil(r / c), ix = Math.floor(x / c), iz = Math.floor(z / c), d = SNX.trail;
  for (let dz = -n; dz <= n; dz++) for (let dx = -n; dx <= n; dx++) { const q = 1 - Math.hypot((ix + dx + 0.5) * c - x, (iz + dz + 0.5) * c - z) / r; if (q <= 0) continue;
    const o = (((iz + dz) % W + W) % W) * W + ((ix + dx) % W + W) % W, qq = Math.min(1, q * 1.5), v = Math.round(255 * amt * qq * qq * (3 - 2 * qq)); if (v > d[o]) { d[o] = v; SNX.dirty = SNX.live = true; } }
}
/* Pip, the dog and the friends keep their own colours: they get a copy of the shared material that the snow leaves alone */
const SNX_MAT = MAT.clone(); SNX_MAT.userData = { noSnow: 1 }; SNX_MAT.onBeforeCompile = function (sh, r) { return MAT.onBeforeCompile.call(MAT, sh, r); };
function snxKeep(g) { if (g && !g.userData.snx) { g.userData.snx = 1; g.traverse((o) => { if (o.isMesh && o.material === MAT) o.material = SNX_MAT; else if (o.isMesh && o.material && o.material.isMeshStandardMaterial && !o.material.userData.noSnow) { const base=o.material; o.material = base.clone(); if(base.userData.islandFinish) { o.material.onBeforeCompile=base.onBeforeCompile; o.material.customProgramCacheKey=base.customProgramCacheKey; } o.material.userData = Object.assign({}, o.material.userData, { noSnow: 1 }); } }); } }
function snxStep(dt) {
  const pp = pip.position;
  SNX.u.uSnow.value = inCave ? 0 : 1;
  SNX.mapT -= dt; if (SNX.mapT <= 0) { SNX.mapT = 1.5; const k = Object.keys(HAS).length + ':' + (LOOK.all.length + LOOK.feet.length) + (mons().tower ? 't' : ''); if (k !== SNX.key) { SNX.key = k; snxMap(); } }
  const near = !inCave && (snxAt(pp.x, pp.z) || snxAt(pp.x + 13, pp.z) || snxAt(pp.x - 13, pp.z) || snxAt(pp.x, pp.z + 13) || snxAt(pp.x, pp.z - 13) || snxAt(pp.x + 9, pp.z + 9) || snxAt(pp.x - 9, pp.z - 9) || snxAt(pp.x + 9, pp.z - 9) || snxAt(pp.x - 9, pp.z + 9));
  SNX.mesh.visible = near; if (!near) return;
  snxWindow(pp);
  snxTracks(dt,pp);
}
function snxTracks(dt,pp,field){
  const W=SNX.TW,c=SNX.TS/W,d=SNX.trail;
  /* the trail texture wraps round Pip: wipe the far column or row as it comes round again */
  const cx = Math.floor(pp.x / c), cz = Math.floor(pp.z / c);
  if (SNX.lx == null || Math.abs(cx - SNX.lx) > 64 || Math.abs(cz - SNX.lz) > 64) { d.fill(0); SNX.dirty = true; SNX.live = false; }
  else { for (let k = SNX.lx; k !== cx; k += Math.sign(cx - SNX.lx)) { const col = ((k + W / 2) % W + W) % W; for (let j = 0; j < W; j++) d[j * W + col] = 0; SNX.dirty = true; }
    for (let k = SNX.lz; k !== cz; k += Math.sign(cz - SNX.lz)) { const row = ((k + W / 2) % W + W) % W; d.fill(0, row * W, row * W + W); SNX.dirty = true; } }
  SNX.lx = cx; SNX.lz = cz;
  /* stamp along the whole step since last frame, so a slow frame still leaves an unbroken trail */
  const walk = (g, r, amt) => { snxKeep(g); if (!g || !g.visible || Math.abs(g.position.x - pp.x) > 14 || Math.abs(g.position.z - pp.z) > 14) { if (g) g.userData.snP = null; return; }
    const x = g.position.x, z = g.position.z, l = g.userData.snP, d0 = l ? Math.hypot(x - l[0], z - l[1]) : 0, n = l && d0 < 3 ? Math.max(1, Math.ceil(d0 / 0.1)) : 1;
    if (l && d0 < 0.01) return; for (let k = 1; k <= n; k++) snxStamp(l && n > 1 ? l[0] + (x - l[0]) * k / n : x, l && n > 1 ? l[1] + (z - l[1]) * k / n : z, r, amt); g.userData.snP = [x, z]; };
  if(field){
    for(const g of [pip,dog.g]){
      const v=g.position;
      if(Math.abs(v.y-field.at(v.x,v.z))<.17 && snxAt(v.x,v.z))
        walk(g,g===pip ? .43 : .26,g===pip?1:.86);
      else g.userData.snP=null;
    }
  } else {
  if (!enSleep && pp.y < 0.3) walk(pip, 0.44, 1); else snxKeep(pip);
  if (typeof dog !== 'undefined' && dog) walk(dog.g, 0.24, 0.85); if (typeof SM !== 'undefined') walk(SM.g, 0.34, 0.85); if (typeof BK !== 'undefined') walk(BK.g, 0.34, 0.85); if (typeof LP !== 'undefined') Object.values(LP.folk).forEach((P) => walk(P.g, 0.34, 0.85));
  }
  /* fresh snow fills the trails in again */
  SNX.fillT -= dt; if (SNX.fillT <= 0 && SNX.live) { SNX.fillT = 0.5; let any = false; for (let i = 0; i < d.length; i++) if (d[i]) { d[i] = d[i] > 2 ? d[i] - 2 : 0; any = true; } SNX.live = any; SNX.dirty = true; }
  if (SNX.dirty) { SNX.dirty = false; SNX.ttex.needsUpdate = true; }
}
