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
      const header='uniform vec4 uSight; uniform vec2 uFacing; varying vec3 vBlock;\n';
      sh.vertexShader=header+sh.vertexShader.replace('#include <project_vertex>',`
        #include <project_vertex>
        vec3 relSight=(mvPosition.xyz-(viewMatrix*vec4(uSight.xyz,1.)).xyz)*mat3(viewMatrix);
        vBlock=vec3(dot(relSight.xz,uFacing),relSight.y,dot(relSight.xz,vec2(-uFacing.y,uFacing.x)));
      `);
      sh.fragmentShader=header+sh.fragmentShader.replace('#include <clipping_planes_fragment>',`
        #include <clipping_planes_fragment>
        float cutDist=min(vBlock.x-.56-.48*abs(vBlock.z),vBlock.y-.29-.23*vBlock.x);
        if(uSight.w>0. && cutDist>0.) discard;
      `).replace('#include <dithering_fragment>',`
        #include <dithering_fragment>
        // Feather the visible ramp into the unchanged view at the clip boundary.
        if(uSight.w>0.) gl_FragColor.a*=smoothstep(0.,.48,-cutDist);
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
        float edge=.65*dot(q,q)+.35*dot(q*q,q*q);
        float coverage=(1.-smoothstep(.12,.98,edge))*smoothstep(.05,.97,view.a);
        gl_FragColor=vec4(view.rgb,coverage*uMix);
      }`
  }));
  quad.frustumCulled=false;overlay.add(quad);
  let target=null;
  // Static cliff pieces are already in world space. Test their boxes before
  // touching any triangles. Ignore grass, markers, the waterfall and actors.
  const cliffs=[],ray=new T.Ray(),hit=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();
  function cliff(g){
    g.computeBoundingBox();
    if(g.boundingBox.max.y-g.boundingBox.min.y>.36) cliffs.push({box:g.boundingBox,pos:g.attributes.position});
  }
  function blocked(p,eye,height){
    ray.origin.copy(p).y+=height;
    ray.direction.subVectors(eye,ray.origin);
    const length=ray.direction.length();
    ray.direction.divideScalar(length);
    const far=length-cam.near;
    for(let d=.55;d<far;d+=.10){
      ray.at(d,hit);
      if(field.at(hit.x,hit.z)>hit.y) return true;
    }
    for(const g of cliffs){
      if(g.box.min.y>eye.y || g.box.max.y<ray.origin.y || !ray.intersectsBox(g.box)) continue;
      const pos=g.pos;
      for(let i=0;i<pos.count;i+=3){
        if(!ray.intersectTriangle(a.fromBufferAttribute(pos,i),b.fromBufferAttribute(pos,i+1),
          c.fromBufferAttribute(pos,i+2),false,hit)) continue;
        const d=hit.distanceTo(ray.origin);
        if(d>.55 && d<far) return true;
      }
    }
    return false;
  }
  // Measure from the unassisted preset so the lift cannot cancel its own trigger.
  function obstruction(p,eye){
    if(blocked(p,eye,.85)) return 1;
    return blocked(p,eye,.21) ? .55 : 0;
  }
  function update(p,dx,dz,enabled,dt){
    origin.value.set(p.x,p.y,p.z,0);
    axis.value.set(dx,dz);
    if(!enabled){mix.value=0;return;}
    // Only reveal what the raised camera still cannot see.
    const amount=obstruction(p,cam.position) ? .96 : 0;
    mix.value+=(amount-mix.value)*(reduced?1:1-Math.exp(-dt*(amount>mix.value?24:11)));
    if(mix.value<.003 && amount===0) mix.value=0;
  }
  function draw(){
    renderer.render(scene,cam);
    if(!mix.value) return;
    const o=origin.value;
    centre.set(o.x,o.y+.66,o.z).project(cam);
    const w=1.18/cam.aspect,h=.84;
    windowNdc.set(centre.x,centre.y,w,h);
    // Crop projection only. Never change the walking camera or its lens.
    crop.position.copy(cam.position);crop.quaternion.copy(cam.quaternion);
    const e=crop.projectionMatrix.copy(cam.projectionMatrix).elements;
    e[0]/=w;e[5]/=h;e[8]=(e[8]+centre.x)/w;e[9]=(e[9]+centre.y)/h;
    crop.projectionMatrixInverse.copy(crop.projectionMatrix).invert();
    if(!target){
      renderer.getDrawingBufferSize(size);
      const n=Math.min(gfxLow?384:gfxLv===2?1024:768,Math.max(256,size.y||512));
      target=new T.WebGLRenderTarget(Math.ceil(n*1.18),Math.ceil(n*h));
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
    const side=Math.abs((v.z-o.z)*a.x-(v.x-o.x)*a.y);
    if(!mix.value || d<=.56+.48*side || v.y-o.y<=.29+.23*d) return false;
    centre.copy(v).project(cam);
    const x=(centre.x-windowNdc.x)/windowNdc.z,y=(centre.y-windowNdc.y)/windowNdc.w;
    return mix.value*(1-smooth(.12,.98,.65*(x*x+y*y)+.35*(x**4+y**4)))>.5;
  }
  return {include,cliff,obstruction,update,obscures,weather,draw,mix};
}
