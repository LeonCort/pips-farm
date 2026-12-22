// Select a complete look at startup. No settings or saves are changed.
// Baseline retains the hybrid meadow. Classic bypasses the cinema pass too.
function islandLook(mode) {
  const full=!['classic','baseline','light','materials','combined'].includes(mode);
  return {lighting:full || mode==='light' || mode==='combined',
    surfaces:full || mode==='materials' || mode==='combined', grade:full};
}
const islandFinish=islandLook(new URLSearchParams(location.search).get('render'));
const islandStudio={
  uKeyDir:{value:new T.Vector3()}, uHorizon:{value:new T.Color()},
  uZenith:{value:new T.Color()}, uKeyTint:{value:new T.Color()},
  uCampFlame:{value:new T.Vector3()},
  uEvening:{value:new T.Vector4()}
};
function islandSkyInputs(direction,tint,zenith,horizon){
  islandStudio.uKeyDir.value.copy(direction).normalize();
  islandStudio.uKeyTint.value.copy(tint);
  islandStudio.uZenith.value.copy(zenith);
  islandStudio.uHorizon.value.copy(horizon);
}
function islandLightStep(day,outside) {
  if(!islandFinish.lighting && !islandFinish.surfaces) return;
  if(islandCoats) islandWeather(outside && !gfxLow ? wet : 0, !gfxLow);

  islandSkyInputs(SUN_OFF,sun.color,sky.material.uniforms.top.value,sky.material.uniforms.hor.value);
  islandKeyFill(sun,hemi,day,dayFrac(),nightAmt,outside,campLit()?gfxLv:0);
}
function islandKeyFill(sun,hemi,day,f,nightAmt,outside,lanterns){
  const dusk=smoothstep(.43,.62,f)*(1.-smoothstep(.88,.97,f));
  islandStudio.uEvening.value.set(dusk,nightAmt,lanterns,+outside); /* z: the lantern strings' glow, off until they hang (camp.js) */
  if(!islandFinish.lighting || !outside) return;
  // A warm key with cooler fill. Weather already attenuates day.
  sun.color.lerp(islandWarm,.16*day);
  sun.intensity*=1+.09*day;
  hemi.color.lerp(islandBlue,.48*day);
  hemi.intensity*=1-.19*day;

}
const islandWarm=new T.Color('#ffcd8b'),rainAir=new T.Color('#6f8799');
const islandBlue=new T.Color('#8aaff4');
const islandSkyGLSL=`
  uniform vec3 uKeyDir,uHorizon,uZenith,uKeyTint,uCampFlame;
  uniform vec4 uEvening;
`;
// Analytic sky reflection. Broader lobes on rough surfaces, a narrow sun
// glint on polished trim. No screen grab or per-frame environment capture.
const islandBounceGLSL=`
  vec3 eyeDir=normalize(cameraPosition-wp);
  vec3 ray=reflect(-eyeDir,wn);
  float polish=1.-clamp(roughnessFactor,0.,1.);
  float rim=1.-clamp(dot(eyeDir,wn),0.,1.);
  vec3 skyFill=mix(uHorizon,uZenith,smoothstep(.0,.82,ray.y));
  vec3 env=mix(bounce*.43,skyFill,smoothstep(-.32,.19,ray.y));
  float glint=max(0.,dot(ray,uKeyDir));
  glint*=glint; glint*=glint; glint*=glint;
  vec3 specTint=mix(vec3(1.),diffuseColor.rgb,metalnessFactor);
  float exposure=.26+.74*uIslandLight.x;
  reflectedLight.indirectSpecular+=specTint*polish*exposure*(
    env*(.13+.48*metalnessFactor+.23*rim*rim)+uKeyTint*glint*glint*polish*.47);
  // Cool open shade under overhangs, with earth light near the ground.
  float shade=1.-smoothstep(-.3,.65,dot(wn,uKeyDir));
  reflectedLight.indirectDiffuse+=diffuseColor.rgb*uIslandLight.x*shade*
    mix(bounce*.13,vec3(.042,.089,.16),smoothstep(.0,1.6,wp.y));
  // Approximate the two lantern strings as warm line sources near camp.
  if(uEvening.x>.001 && uEvening.z>.5 && abs(wp.x)<7. && abs(wp.z)<7.) {
    vec2 nearest=vec2(clamp(wp.x,-4.55,4.42),-4.58);
    nearest.y+=max(0.,-.81-wp.x)*.565+max(0.,wp.x+.81)*.142;
    vec3 lamp=vec3(nearest.x,2.03,nearest.y)-wp;
    float ld=dot(lamp,lamp);
    float facing=max(0.,dot(wn,lamp)*inversesqrt(ld+.03));
    float glow=(.25+.75*facing)*(1.-smoothstep(1.,13.,ld))/(1.+.55*ld);
    reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.,.51,.17)*glow*uEvening.x*1.02;
  }
`;
// Layer the grade into the existing composite so the HUD keeps its colours.
function islandGrade() {
  fxComp.uniforms.uEvening=islandStudio.uEvening;
  fxComp.fragmentShader='uniform vec4 uEvening;\n'+fxComp.fragmentShader.replace(
    'if (uDbg > 0.5)',`
    if (uGrade>0. && uEvening.w>.5) {
      float y=clamp(lum(c),0.,1.);
      float mid=4.*y*(1.-y);
      vec3 cool=vec3(-.021,.009,.041)*(1.-smoothstep(.10,.56,y));
      vec3 honey=vec3(.046,.015,-.028)*smoothstep(.31,.85,y);
      c=mix(vec3(y),c,.95)+mid*(cool+honey+vec3(.008,.006,.003));
      c+=mid*(y-.42)*.135*(1.-uEvening.y);
      c+=mid*uEvening.y*vec3(.01,.014,.04);
      c=mix(c,vec3(1.),smoothstep(.82,1.,y)*.055);
    }
    if (uDbg > 0.5)`);
}

// Roughness, metalness, normal strength and pigment contrast. Shared UVs
// and packed relief keep each family to a single reusable texture.
// Island finishes (Leon, December 2026). Every painted mesh inherits a dry
// base. Specialist shaders (felt, sea, crystals, etc.) keep their own response.
const islandCoats = islandFinish.surfaces && new URLSearchParams(location.search).get('finish') !== 'previous';
const islandPaint = Object.freeze({rough:.84,metal:0,depth:.25,contrast:.55,absorb:.08,gloss:.12,grain:1,scale:1});
const islandProfile = (base,values)=>Object.freeze({...base,...values});
const islandFinishes={
  cloth:islandProfile(islandPaint,{rough:.91,fibre:1,depth:.39,contrast:.68,grain:2,absorb:.23,gloss:.06}),
  wood:islandProfile(islandPaint,{rough:.63,depth:.57,contrast:1.75,grain:0,absorb:.22,gloss:.24}),
  metal:islandProfile(islandPaint,{rough:.28,metal:.67,depth:.32,contrast:.64,grain:3,absorb:.02,gloss:.09}),
  stone:islandProfile(islandPaint,{rough:.8,depth:.61,contrast:1.32,grain:1,absorb:.26,gloss:.46,saturatedRough:.19})
};
const islandProfiles={...islandFinishes,paint:islandPaint,
  bark:islandProfile(islandFinishes.wood,{rough:.86,depth:.84,scale:.71,gloss:.19}),
  satinEnamel:islandProfile(islandFinishes.metal,{rough:.58,metal:.23,contrast:.22,depth:.12}),
  sandedWood:islandProfile(islandFinishes.wood,{rough:.67,contrast:.44,depth:.2}),
  kraftPaper:islandProfile(islandFinishes.cloth,{rough:.88,fibre:.1,contrast:.21,depth:.12}),
  boards:islandProfile(islandFinishes.wood,{rough:.52,contrast:1.12,depth:.38}),
  shingle:islandProfile(islandFinishes.wood,{rough:.74,scale:1.54,absorb:.16}),
  rope:islandProfile(islandFinishes.cloth,{depth:.65,scale:1.9}),
  driftwood:islandProfile(islandFinishes.wood,{rough:.68,depth:.11,contrast:.22}),
  plaster:islandProfile(islandPaint,{rough:.92,depth:.16,contrast:.3,absorb:.14,gloss:.1}),
  clay:islandProfile(islandFinishes.stone,{rough:.94,depth:.28,contrast:.62,gloss:.32}),
  ore:islandProfile(islandFinishes.stone,{rough:.49,metal:.31}),
  brass:islandProfile(islandFinishes.metal,{rough:.23,metal:.76}),
  leaf:islandProfile(islandPaint,{rough:.67,depth:.12,contrast:.29,gloss:.34}),
  crust:islandProfile(islandPaint,{rough:.87,depth:.19,contrast:.35,gloss:.05}),
  fruit:islandProfile(islandPaint,{rough:.41,depth:.08,contrast:.16,gloss:.15}),
  plush:islandProfile(islandFinishes.cloth,{rough:1,depth:.61,contrast:.5,fibre:.89,scale:1.43,absorb:.14,gloss:.06}),
  bill:islandProfile(islandPaint,{rough:.97,depth:.06,absorb:.03,gloss:.04}),
  down:islandProfile(islandFinishes.cloth,{rough:1,depth:.48,contrast:.34,fibre:.66,scale:1.56,absorb:.12,gloss:.06}),
  puffer:islandProfile(islandFinishes.cloth,{rough:.86,depth:.05,contrast:.04,fibre:.1,scale:1.65,absorb:.05,gloss:.08}),
  // Taut tent canvas: smooth from the play camera, a fine weave close by.
  canvas:islandProfile(islandFinishes.cloth,{rough:.9,depth:.07,contrast:.06,fibre:.12,scale:1.65,absorb:.16,gloss:.1}),
  castKnit:islandProfile(islandFinishes.cloth,{rough:.98,depth:.29,contrast:.22,fibre:.38,scale:1.65,absorb:.15,gloss:.06}),
  fur:islandProfile(islandFinishes.cloth,{rough:.93,fibre:.88,depth:.88,absorb:.19,gloss:.18}),
  hair:islandProfile(islandFinishes.cloth,{rough:.62,fibre:.68,depth:.68,absorb:.14,gloss:.23}),
  wool:islandProfile(islandFinishes.cloth,{rough:.96,depth:1,absorb:.29}),
  skin:islandProfile(islandPaint,{rough:.68,depth:.12,absorb:.03}),
  leather:islandProfile(islandFinishes.cloth,{rough:.52,fibre:.28,depth:.28,gloss:.21}),
  rubber:islandProfile(islandPaint,{rough:.38,depth:.07,absorb:.02}),
  cloud:islandProfile(islandPaint,{rough:1,depth:0,absorb:0,gloss:0}),
  grass:islandProfile(islandPaint,{rough:.98,depth:.17,gloss:.29}),
  moss:islandProfile(islandFinishes.stone,{rough:.97,depth:.74,absorb:.32,gloss:.13}),
  petal:islandProfile(islandPaint,{rough:.72,depth:.08,contrast:.18,gloss:.22}),
  soil:islandProfile(islandFinishes.stone,{rough:.96,depth:.76,absorb:.36,gloss:.37}),
  sand:islandProfile(islandFinishes.stone,{rough:.95,depth:.25,scale:2,gloss:.39}),
  gemstone:islandProfile(islandPaint,{rough:.21,metal:.09,grain:3,depth:.04,contrast:.08,gloss:.04}),
  gold:islandProfile(islandFinishes.metal,{rough:.26,metal:.62}),
  glass:islandProfile(islandPaint,{rough:.14,metal:.06,depth:0,contrast:0,gloss:.02}),
  ceramic:islandProfile(islandPaint,{rough:.33,depth:.09,contrast:.22}),
  shell:islandProfile(islandPaint,{rough:.36,depth:.15,contrast:.32}),
  snow:islandProfile(islandPaint,{rough:.86,depth:.21,gloss:.24}),
  ice:islandProfile(islandPaint,{rough:.16,metal:.09,absorb:0,gloss:.04}),
  water:islandProfile(islandPaint,{rough:.11,metal:.12,depth:0,contrast:0,absorb:0,gloss:0}),
  glaze:islandProfile(islandPaint,{rough:.22,depth:.035,contrast:.09,gloss:.04})
};
const islandFilm={value:new T.Vector2(0,1)};
if(islandCoats) {
  MAT.roughness=islandPaint.rough;
  MAT.userData.islandFinish='paint';
}
const islandScatterMats=[];
// Custom effects retain their own maps, opacity, emissive colour and shader hooks.
function islandSpecial(m,name) {
  if(islandCoats) {
    const p=islandProfiles[name];
    m.roughness=p.rough; m.metalness=p.metal; m.userData.islandFinish=name;
  }
  return m;
}
function islandTint(name,options) {
  return islandCoats ? islandSpecial(new T.MeshStandardMaterial(options),name) : new T.MeshLambertMaterial(options);
}
function islandScatterFinish(name,side=T.FrontSide) {
  if(!islandCoats) return MAT;
  for(const entry of islandScatterMats) if(entry.name===name && entry.m.side===side) return entry.m;
  const m=MAT.clone(), p=islandProfiles[name];
  islandSpecial(m,name); m.side=side;
  islandScatterMats.push({m,p,name});
  return m;
}
function islandWeather(amount,detail) {
  // The same wetness accumulator as the ground, including drying between showers.
  islandFilm.value.set(amount,+detail);
  MAT.roughness=islandPaint.rough-amount*islandPaint.gloss;
  for(let i=0;i<islandScatterMats.length;i++) {
    const {m,p}=islandScatterMats[i];
    m.roughness=p.rough-amount*p.gloss;
    m.color.setScalar(1-amount*p.absorb);
  }
}
function islandPatch(src,token,body) {
  if(!src.includes(token)) throw Error('Island material missing '+token);
  return src.replace(token,body);
}
function islandSurfaceFinish(m,kind) {
  const profile=islandFinishes[kind], base=m.onBeforeCompile;
  m.roughness=profile.rough; m.metalness=profile.metal;
  m.normalScale.setScalar(profile.depth);
  m.customProgramCacheKey=()=> 'island-finish-'+kind;
  m.onBeforeCompile=sh=>{
    base(sh);
    sh.fragmentShader=islandPatch(sh.fragmentShader,
      'diffuseColor.rgb *= 1.0 + (roughness - tooth)*.82;',`
      float relief=(roughness-tooth)*${profile.contrast.toFixed(2)};
      diffuseColor.rgb*=1.+relief;
      ${kind==='wood' ? 'diffuseColor.rgb*=vec3(1.05,.94,.82)+relief*vec3(.0,.21,.38);' : ''}
      ${kind==='stone' ? 'diffuseColor.rgb*=mix(vec3(.86,.92,1.02),vec3(1.09,1.03,.94),smoothstep(-.12,.14,relief));' : ''}
      `);
    if(islandCoats) {
      sh.uniforms.uFinishFilm=islandFilm;
      sh.fragmentShader='uniform vec2 uFinishFilm;\n'+islandPatch(sh.fragmentShader,'roughnessFactor = tooth;',`
        roughnessFactor=max(.14,tooth-uFinishFilm.x*${profile.gloss.toFixed(2)});
        diffuseColor.rgb*=1.-uFinishFilm.x*${profile.absorb.toFixed(2)};`);
    }
    sh.fragmentShader=islandPatch(sh.fragmentShader,'#include <aomap_fragment>',`
        #include <aomap_fragment>
        float edge=1.-abs(dot(normal,normalize(vViewPosition)));
        ${kind==='cloth' ? 'reflectedLight.indirectDiffuse+=sqrt(max(diffuseColor.rgb,vec3(0.)))*edge*edge*(.045+.21*uIslandLight.x);' : ''}
        ${kind==='metal' ? 'reflectedLight.indirectSpecular+=diffuseColor.rgb*(.07+.24*edge*edge)*(.28+.72*uIslandLight.x);' : ''}
      `);
  };
}
const islandLeafFinish=`
  vec3 worldN=(vec4(normal,0.)*viewMatrix).xyz;
  float throughLeaf=max(0.,dot(-worldN,uKeyDir));
  float thinEdge=leafHeight*(.14+.86*wrap);
  vec3 sap=mix(diffuseColor.rgb,sqrt(max(diffuseColor.rgb,vec3(0.))),.37);
  reflectedLight.indirectDiffuse+=sap*vec3(1.12,.83,.26)*uIslandLight.x*
    thinEdge*(.24+.84*throughLeaf)*leafGreen;
`;
