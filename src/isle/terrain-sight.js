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
        float cutDist=${field?'min(vBlock.x-.56-.48*abs(vBlock.z),vBlock.y-.29-.23*vBlock.x)':'min(vBlock.x+.12,vBlock.y-.08)'};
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
  if(field)scene.traverse(include);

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
  function update(p,dx,dz,enabled,dt,blockedView){
    origin.value.set(p.x,p.y,p.z,0);
    axis.value.set(dx,dz);
    if(!enabled){mix.value=0;return;}
    // Only reveal what the raised camera still cannot see.
    const amount=(blockedView ?? obstruction(p,cam.position)) ? .96 : 0;
    mix.value+=(amount-mix.value)*(reduced?1:1-Math.exp(-dt*(amount>mix.value?24:11)));
    if(mix.value<.003 && amount===0) mix.value=0;
  }
  function draw(){
    renderer.render(scene,cam);
    if(!mix.value) return;
    const o=origin.value;
    centre.set(o.x,o.y+.66,o.z).project(cam);
    // A ridge hides a trail. A roof only needs a small opening around Pip.
    const width=field?1.18:.25,w=width/cam.aspect,h=field?.84:.29;
    windowNdc.set(centre.x,centre.y,w,h);
    // Crop projection only. Never change the walking camera or its lens.
    crop.position.copy(cam.position);crop.quaternion.copy(cam.quaternion);
    const e=crop.projectionMatrix.copy(cam.projectionMatrix).elements;
    e[0]/=w;e[5]/=h;e[8]=(e[8]+centre.x)/w;e[9]=(e[9]+centre.y)/h;
    crop.projectionMatrixInverse.copy(crop.projectionMatrix).invert();
    if(!target){
      renderer.getDrawingBufferSize(size);
      const n=Math.min(gfxLow?384:gfxLv===2?1024:768,Math.max(256,size.y||512));
      target=new T.WebGLRenderTarget(Math.ceil(n*width),Math.ceil(n*h));
      texture.value=target.texture;
    }
    const destination=renderer.getRenderTarget();
    const bg=scene.background,alpha=renderer.getClearAlpha(),auto=renderer.autoClear;
    const shadows=renderer.shadowMap.autoUpdate;
    try{
      renderer.shadowMap.autoUpdate=false;
      scene.background=null;renderer.setClearAlpha(0);
      renderer.setRenderTarget(target);o.w=1;
      renderer.render(scene,crop);
      renderer.setRenderTarget(destination);renderer.autoClear=false;
      renderer.render(overlay,screen);
    }finally{
      o.w=0;scene.background=bg;renderer.setClearAlpha(alpha);
      renderer.autoClear=auto;renderer.shadowMap.autoUpdate=shadows;
      renderer.setRenderTarget(destination);
    }
  }
  // Match the composited view when selecting ground through a ridge.
  function obscures(v){
    const o=origin.value,a=axis.value,d=(v.x-o.x)*a.x+(v.z-o.z)*a.y;
    const side=Math.abs((v.z-o.z)*a.x-(v.x-o.x)*a.y);
    if(!mix.value || (field ? d<=.56+.48*side || v.y-o.y<=.29+.23*d : d<=-.12 || v.y-o.y<=.08)) return false;
    centre.copy(v).project(cam);
    const x=(centre.x-windowNdc.x)/windowNdc.z,y=(centre.y-windowNdc.y)/windowNdc.w;
    return mix.value*(1-smooth(.12,.98,.65*(x*x+y*y)+.35*(x**4+y**4)))>.5;
  }
  return {include,cliff,obstruction,update,obscures,weather,draw,mix};
}
// North-facing walking camera. Bake the roof surface once, independently of
// lighting, collision circles and LOD changes. Translation stays live.
function buildingView(scene){
  const reveal=terrainSight(scene,null),buildings=[],step=.125;
  function profile(root,shape){
    root.updateWorldMatrix(true,true);
    const origin=root.position,columns=new Map(),a=new T.Vector3(),b=new T.Vector3();
    function edge(i,j,pos,matrix){
      a.fromBufferAttribute(pos,i).applyMatrix4(matrix).sub(origin);
      b.fromBufferAttribute(pos,j).applyMatrix4(matrix).sub(origin);
      const n=Math.max(1,Math.ceil(Math.max(Math.abs(a.x-b.x),Math.abs(a.z-b.z))/step));
      for(let k=0;k<=n;k++){
        const t=k/n,x=Math.round((a.x+(b.x-a.x)*t)/step),z=Math.round((a.z+(b.z-a.z)*t)/step);
        const y=a.y+(b.y-a.y)*t;
        if(!columns.has(x))columns.set(x,new Map());
        const row=columns.get(x);
        if(!row.has(z)||row.get(z)<y)row.set(z,y);
      }
    }
    // A triangle's steepest sightline at a given X lies on an edge.
    // A separate roof shape stays hidden. A home hides the forms it outgrew.
    shape[shape===root?'traverseVisible':'traverse'](o=>{
      if(!o.isMesh)return;
      const {index,attributes}=o.geometry,pos=attributes.position;
      for(let i=0;i<(index||pos).count;i+=3){
        const u=index?index.getX(i):i,v=index?index.getX(i+1):i+1,w=index?index.getX(i+2):i+2;
        edge(u,v,pos,o.matrixWorld);edge(v,w,pos,o.matrixWorld);edge(w,u,pos,o.matrixWorld);
      }
    });
    return columns;
  }
  function add(root,shape=root){
    root.traverse(o=>{o.userData.sight=true;reveal.include(o);});
    buildings.push({root,shape,columns:profile(root,shape),rotation:root.quaternion.clone(),scale:root.scale.clone()});
  }
  // A home changed shape inside the same root. New meshes need the cutaway too.
  function refresh(root){
    const entry=buildings.find(b=>b.root===root);
    if(!entry)return;
    root.traverse(o=>{if(!o.isInstancedMesh&&!o.userData.sight){o.userData.sight=true;reveal.include(o);}});
    entry.columns=profile(root,entry.shape);entry.scale.copy(root.scale);
  }
  // Sample a narrow band around Pip. The extra shoulder margin eases the
  // camera in at corners, without lifting anywhere along a clear side wall.
  function lift(p,eye,pitch,margin=.32){
    const far=eye.z-p.z;
    if(far<=0)return 0;
    const drift=(eye.x-p.x)/far,base=p.y+.32,slope=(eye.y-base)/far;
    let need=0;
    for(const entry of buildings){
      const {root,shape,rotation,scale}=entry;
      if(!root.visible||root.parent!==scene)continue;
      if(!rotation.equals(root.quaternion)||!scale.equals(root.scale)){
        entry.columns=profile(root,shape);rotation.copy(root.quaternion);scale.copy(root.scale);
      }
      const dx=p.x-root.position.x,dz=root.position.z-p.z;
      const end=eye.x-root.position.x;
      for(let i=Math.ceil((Math.min(dx,end)-margin)/step);i*step<=Math.max(dx,end)+margin;i++){
        const row=entry.columns.get(i);
        if(!row)continue;
        for(const [z,y] of row){
          const d=dz+z*step;
          if(d<=.03||d>=far)continue;
          const h=root.position.y+y-base;
          if(h<=slope*d)continue;
          const side=Math.abs(i*step-dx-drift*d);
          if(side>=margin)continue;
          // Stop at 72 degrees. Use the cutaway for overhanging eaves.
          const angle=Math.min(1.26,Math.atan2(h+.32,d));
          need=Math.max(need,(angle-pitch)*(1-smooth(.16,margin,side)));
        }
      }
    }
    return need;
  }
  return {add,refresh,lift,reveal};
}
