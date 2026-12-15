/* Phase B, 14 Dec 2026. A static water body owns its optical response.
   Pass signed bank distance (negative inside), water height, and impacts
   in unbent world coordinates. No scene capture or new lights. */
function terrainWaterLight(bank,level,impacts,backdrop,channel,split){
  if(gfxLow || !islandCinema || !islandCoats || !islandFinish.lighting ||
     new URLSearchParams(location.search).get('waterLight')==='previous') return null;
  const clock={value:0}, sky={value:backdrop}, rain={value:0};
  const crest=new T.Color('#83e1d7'), tint={value:crest};
  function splash(x,z){
    let s=0;
    for(let i=0;i<impacts.length;i++){
      const a=impacts[i],dx=(x-a.x)/a.radius,dz=(z-a.z)/a.radius;
      s=Math.max(s,1-smooth(.16,2.4,dx*dx+dz*dz));
    }
    return s;
  }
  // Body meshes are unique to this scene. Chain the existing transmission
  // mask on the curtain so the cave stays readable from either bank.
  function surface(mesh,kind){
    const m=mesh.material, old=m.onBeforeCompile, key=m.customProgramCacheKey();
    const sheet=kind==='sheet', river=kind==='river', pool=kind==='pool';
    const g=mesh.geometry,p=g.attributes.position;
    // Bake local tangents once. Blend the two axes near the confluence.
    const current=river && terrainRefine && channel;
    if(current){
      const vec=new Int8Array(p.count*2);
      for(let i=0;i<p.count;i++){
        const x=p.getX(i),z=p.getZ(i);
        const side=split?smooth(-1,1,Math.abs(z-channel(x))-Math.abs(x-split(z))):0;
        const along=(channel(x+.15)-channel(x-.15))/.3;
        const across=split?(split(z+.15)-split(z-.15))/.3:0;
        const a=(1-side)/Math.sqrt(1+along*along),b=side/Math.sqrt(1+across*across);
        vec[i*2]=Math.round(127*(a+b*across));
        vec[i*2+1]=Math.round(127*(a*along+b));
      }
      g.setAttribute('waterCurrent',new T.BufferAttribute(vec,2,true));
    }
    if(river || pool){
      const edge=new Uint8Array(p.count);
      for(let i=0;i<p.count;i++){
        const x=p.getX(i),z=p.getZ(i);
        edge[i]=255*(pool?splash(x,z):1-smooth(.02,.38,Math.abs(bank(x,z))));
      }
      g.setAttribute('waterRim',new T.BufferAttribute(edge,1,true));
    }
    m.customProgramCacheKey=()=>key+(current?'-flow':'')+'-water-'+kind;
    m.onBeforeCompile=function(sh,r){
      old.call(this,sh,r);
      Object.assign(sh.uniforms,{uWaterClock:clock,uWaterSky:sky,uWaterWeather:rain,
        uWaterPattern:cinema.pigment,uWaterTint:tint});
      const v='varying vec3 vWaterCoord;\n'+(current?'varying vec2 vCurrent;\n':''),begin='#include <begin_vertex>';
      sh.vertexShader=v+(current?'attribute vec2 waterCurrent;\n':'')+(river||pool?'attribute float waterRim;\n':'')+
        islandPatch(sh.vertexShader,begin,begin+(current?'\n vCurrent=waterCurrent;':'')+'\n vWaterCoord=vec3('+
          (sheet?'position.xy':'position.xz')+','+(river||pool?'waterRim':'0.')+');');
      const light='#include <aomap_fragment>';
      sh.fragmentShader=v+`uniform float uWaterClock;
        uniform float uWaterWeather;
        uniform vec3 uWaterSky,uWaterTint;
        uniform sampler2D uWaterPattern;
      `+islandPatch(sh.fragmentShader,light,light+`
        // Use the same two filtered noise reads at every camera distance.
        vec2 st=vWaterCoord.xy*${sheet?'vec2(.55,.085)':'vec2(.070,.31)'};
        float phase=uWaterClock;
        ${current?`
        // Two overlapping cycles advect the pigment downstream without
        // stretching around bends over time. Zero weight at either reset.
        float cycle=fract(phase*.21);
        vec2 shift=vCurrent*vec2(.11,.42);
        vec3 flow=texture2D(uWaterPattern,st-shift*cycle).rgb;
        vec3 wave=texture2D(uWaterPattern,st-shift*fract(cycle+.5)+.37).rgb;
        flow=mix(wave,flow,1.-abs(2.*cycle-1.));
        wave=flow;
        `:`vec3 flow=texture2D(uWaterPattern,st+${sheet?'vec2(0.,phase*.09)':'vec2(.013,-.028)*phase'}).rgb;
        vec3 wave=texture2D(uWaterPattern,st*1.41+flow.rg*.046+
          ${sheet?'vec2(0.,phase*.15)':'vec2(-.024,.016)*phase'}).rgb;`}
        float flicker=smoothstep(.62,.81,flow.g*.56+wave.g*.44);
        float skyAmount=1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.);
        float sunAmount=mix(.12,1.,uIslandLight.x)*(1.-.24*uWaterWeather);
        // Keep sky colour at grazing angles and preserve the deeper blue below.
        vec3 skyWash=uWaterSky*vec3(.46,.79,1.)*(.012+.14*skyAmount*skyAmount+.05*flow.r);
        float froth=${sheet?'smoothstep(.65,.92,flow.g)*.26':
          pool?'vWaterCoord.z*smoothstep(.29,.83,wave.g)*.68':
          river?'vWaterCoord.z*smoothstep(.39,.73,flow.g)*.45':'0.'};
        float waterShade=1.-.12*sunAmount+.57*(wave.r-.5)+.32*(flow.g-.5);
        reflectedLight.directDiffuse*=waterShade;
        reflectedLight.indirectDiffuse*=waterShade;
        reflectedLight.indirectSpecular+=skyWash*(.42+.58*sunAmount)
          +uWaterTint*(froth+flicker*${current?'.46':'.75'})*sunAmount;
      `);
    };
    return mesh;
  }
  // Bake contact and directional colour return into two bytes per vertex
  // for fixed terrain and world-space rock batches. Do not double-wet in rain.
  function receive(mesh,mixed){
    const g=mesh.geometry,p=g.attributes.position,n=g.attributes.normal;
    const mask=new Uint8Array(p.count*2),stone=islandFinishIds.indexOf('stone');
    for(let i=0;i<p.count;i++){
      if(mixed && g.attributes.coat.getX(i)!==stone) continue;
      const x=p.getX(i),z=p.getZ(i),h=p.getY(i)-level(x,z);
      if(h>1.8 || h<-.65) continue;
      const d=bank(x,z),s=splash(x,z);
      if(d>1.6 && !s) continue;
      const wet=Math.max((1-smooth(.02,.48,d))*(1-smooth(.04,.34,h)),s*(1-smooth(.1,1.08,h)));
      const dx=bank(x-.08,z)-bank(x+.08,z),dz=bank(x,z-.08)-bank(x,z+.08);
      const face=Math.max(0,(dx*n.getX(i)+dz*n.getZ(i))/.16-.32*n.getY(i));
      const reach=Math.max(s,1-smooth(.02,1.6,d))*(1-smooth(.08,1.8,h));
      mask[2*i]=255*wet;
      mask[2*i+1]=255*reach*(.15+.85*Math.min(1,face));
    }
    g.setAttribute('waterContact',new T.BufferAttribute(mask,2,true));
    if(mixed){
      const base=mesh.material,copy=base.clone();
      copy.onBeforeCompile=base.onBeforeCompile;copy.customProgramCacheKey=base.customProgramCacheKey;
      mesh.material=copy;
    }
    const list=mixed?[mesh.material]:mesh.material;
    for(const m of list){
      const old=m.onBeforeCompile,key=m.customProgramCacheKey();
      m.customProgramCacheKey=()=>key+'-shore';
      m.onBeforeCompile=function(sh,r){
        old.call(this,sh,r);
        sh.uniforms.uWaterTint=tint;
        const v='varying vec2 vWaterContact;\n',begin='#include <begin_vertex>';
        sh.vertexShader=v+'attribute vec2 waterContact;\n'+islandPatch(sh.vertexShader,begin,begin+'\n vWaterContact=waterContact;');
        const metal='#include <metalnessmap_fragment>',ao='#include <aomap_fragment>';
        sh.fragmentShader=v+'uniform vec3 uWaterTint;\n'+islandPatch(sh.fragmentShader,metal,metal+`
          float damp=vWaterContact.x*(1.-${mixed?'uFinishFilm':'uRainFilm'}.x);
          ${stoneFilm('damp',mixed?'vec3(1.-vAbsorb)':'vec3(1.-vBank.z)',
            mixed?'max(.14,roughnessFactor-vCoat.w)':'max(.14,roughnessFactor-vBank.y)')}
        `);
        sh.fragmentShader=islandPatch(sh.fragmentShader,ao,ao+`
          ${stoneBounce('uWaterTint','vWaterContact.y','.18+.62*uIslandLight.x','reflectedLight.indirectDiffuse')}
        `);
      };
    }
  }
  return {surface,receive,clock,tint,tick(time){rain.value=rainAmt;clock.value=reduced?0:time;}};
}
