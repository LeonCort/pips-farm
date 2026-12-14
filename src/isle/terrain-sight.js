/* Fixed camera, static terrain. Draw the normal view first, then composite
   a cropped view through the near ridge. A transparent pixel in the second
   view always leaves the original scenery intact, including at the coast. */
function terrainSight(scene,field){
  const origin={value:new T.Vector4()},axis={value:new T.Vector2()};
  const variants=new Map();
  function attach(source){
    if(variants.has(source)) return variants.get(source);
    // Keep actors and decks on their original, shared finishes.
    const m=source.clone();
    variants.set(source,m);
    const compile=source.onBeforeCompile,key=source.customProgramCacheKey();
    m.customProgramCacheKey=()=>key+'-sight-reveal';
    m.onBeforeCompile=function(sh,renderer){
      compile.call(this,sh,renderer);
      sh.uniforms.uSight=origin;
      sh.uniforms.uFacing=axis;
      const header='uniform vec4 uSight; uniform vec2 uFacing; varying vec2 vBlock;\n';
      sh.vertexShader=header+sh.vertexShader.replace('#include <project_vertex>',`
        #include <project_vertex>
        vec3 relSight=(mvPosition.xyz-(viewMatrix*vec4(uSight.xyz,1.)).xyz)*mat3(viewMatrix);
        vBlock=vec2(dot(relSight.xz,uFacing),relSight.y);
      `);
      sh.fragmentShader=header+sh.fragmentShader.replace('#include <clipping_planes_fragment>',`
        #include <clipping_planes_fragment>
        if(uSight.w>0. && vBlock.x>.38 && vBlock.y>.22+.18*vBlock.x) discard;
      `);
    };
    return m;
  }
  function weather(){
    for(const [src,m] of variants){
      if(src.color) m.color.copy(src.color);
      m.roughness=src.roughness;
    }
  }
  function include(o){
    if(!o.isMesh) return;
    o.material=Array.isArray(o.material)?o.material.map(attach):attach(o.material);
  }
  scene.traverse(include);

  const crop=new T.PerspectiveCamera(),centre=new T.Vector3(),size=new T.Vector2();
  const windowNdc=new T.Vector4(),mix={value:0};
  const overlay=new T.Scene(),screen=new T.OrthographicCamera(-1,1,1,-1,0,1);
  const texture={value:null};
  const quad=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms:{uWindow:{value:windowNdc},uView:texture,uMix:mix},
    transparent:true,depthTest:false,depthWrite:false,
    vertexShader:`
      uniform vec4 uWindow;
      varying vec2 vUV;
      void main(){
        vUV=uv;
        gl_Position=vec4(uWindow.xy+position.xy*uWindow.zw,0.,1.);
      }`,
    fragmentShader:`
      uniform sampler2D uView;
      uniform float uMix;
      varying vec2 vUV;
      void main(){
        vec4 view=texture2D(uView,vUV);
        // Wide, softly feathered opening. Avoid a hard circular silhouette.
        vec2 q=abs(vUV*2.-1.);
        float edge=dot(q*q,q*q);
        float coverage=(1.-smoothstep(.085,.97,edge))*smoothstep(.05,.97,view.a);
        gl_FragColor=vec4(view.rgb,coverage*uMix);
      }`
  }));
  quad.frustumCulled=false;overlay.add(quad);
  let target=null;
  function update(p,dx,dz,enabled,dt){
    origin.value.set(p.x,p.y,p.z,0);
    axis.value.set(dx,dz);
    if(!enabled){mix.value=0;return;}
    // Only spend a second pass near a rising bank. Include margin for the
    // stones on its crest, and blend before the sightline reaches Pip.
    let rise=0;
    for(let d=.6;d<8;d+=.3) for(let lane=-1;lane<=1;lane++){
      const h=field.at(p.x+d*dx+lane*dz,p.z+d*dz-lane*dx);
      rise=Math.max(rise,h-p.y-.46*d);
    }
    const amount=.96*smooth(.06,.68,rise);
    mix.value+=(amount-mix.value)*(reduced?1:1-Math.exp(-dt*(amount>mix.value?24:11)));
    if(mix.value<.003 && amount===0) mix.value=0;
  }
  function draw(){
    renderer.render(scene,cam);
    if(!mix.value) return;
    const o=origin.value;
    centre.set(o.x,o.y+.66,o.z).project(cam);
    const w=1.04/cam.aspect,h=.84;
    windowNdc.set(centre.x,centre.y,w,h);
    // Crop projection only. Never change the walking camera or its lens.
    crop.position.copy(cam.position);crop.quaternion.copy(cam.quaternion);
    const e=crop.projectionMatrix.copy(cam.projectionMatrix).elements;
    e[0]/=w;e[5]/=h;e[8]=(e[8]+centre.x)/w;e[9]=(e[9]+centre.y)/h;
    crop.projectionMatrixInverse.copy(crop.projectionMatrix).invert();
    if(!target){
      renderer.getDrawingBufferSize(size);
      const n=Math.min(gfxLow?384:gfxLv===2?1024:768,Math.max(256,size.y||512));
      target=new T.WebGLRenderTarget(Math.ceil(n*1.04),Math.ceil(n*h));
      texture.value=target.texture;
    }
    const bg=scene.background,alpha=renderer.getClearAlpha(),auto=renderer.autoClear;
    const shadows=renderer.shadowMap.autoUpdate;
    try{
      renderer.shadowMap.autoUpdate=false;
      scene.background=null;renderer.setClearAlpha(0);
      renderer.setRenderTarget(target);o.w=1;
      renderer.render(scene,crop);
      renderer.setRenderTarget(null);renderer.autoClear=false;
      renderer.render(overlay,screen);
    }finally{
      o.w=0;scene.background=bg;renderer.setClearAlpha(alpha);
      renderer.autoClear=auto;renderer.shadowMap.autoUpdate=shadows;
      renderer.setRenderTarget(null);
    }
  }
  // Match the composited view when selecting ground through a ridge.
  function obscures(v){
    const o=origin.value,a=axis.value,d=(v.x-o.x)*a.x+(v.z-o.z)*a.y;
    if(!mix.value || d<=.38 || v.y-o.y<=.22+.18*d) return false;
    centre.copy(v).project(cam);
    const x=(centre.x-windowNdc.x)/windowNdc.z,y=(centre.y-windowNdc.y)/windowNdc.w;
    return mix.value*(1-smooth(.085,.97,x**4+y**4))>.5;
  }
  return {include,update,obscures,weather,draw,mix};
}
