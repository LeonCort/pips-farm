/* A foreground cutaway for fixed views. Work in metres relative to Pip's
   feet. Keep the floor, the far bank and anything outside the sightline.
   Only the scenery colour pass is affected, never collision or shadow maps. */
function terrainSight(scene){
  const origin={value:new T.Vector4()},axis={value:new T.Vector3()};
  const variants=new Map();
  function attach(source){
    if(variants.has(source)) return variants.get(source);
    // Rocks share a finish with bridge planks. Only the scenery gets the mask.
    const m=source.clone();
    variants.set(source,m);
    const compile=source.onBeforeCompile,key=source.customProgramCacheKey();
    m.customProgramCacheKey=()=>key+'-valley-sight';
    m.onBeforeCompile=function(sh,renderer){
      compile.call(this,sh,renderer);
      sh.uniforms.uSight=origin;
      sh.uniforms.uFacing=axis;
      const header='uniform vec4 uSight; uniform vec3 uFacing; varying vec3 vSight;\n';
      // mvPosition already includes the instance matrix and any blade sway.
      sh.vertexShader=header+sh.vertexShader.replace('#include <project_vertex>',`
        #include <project_vertex>
        vec3 deltaSight=(mvPosition.xyz-(viewMatrix*vec4(uSight.xyz,1.)).xyz)*mat3(viewMatrix);
        float frontSight=dot(deltaSight.xz,uFacing.xy);
        vSight=vec3(dot(deltaSight.xz,vec2(-uFacing.y,uFacing.x)),deltaSight.y,frontSight);
      `);
      sh.fragmentShader=header+sh.fragmentShader.replace('#include <clipping_planes_fragment>',`
        #include <clipping_planes_fragment>
        if(uSight.w>0. && vSight.z>.08 && vSight.y>.06){
          float hSight=vSight.y-vSight.z*uFacing.z;
          float edgeSight=length(vec2(vSight.x*.35,(hSight-.62)*.42));
          float openSight=(1.-smoothstep(.76,1.15,edgeSight))
            *smoothstep(.06,.32,vSight.y)*smoothstep(.08,.38,vSight.z);
          // A stable screen-door edge avoids sorting or a second scene pass.
          float grainSight=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
          if(openSight>grainSight) discard;
        }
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
    if(!o.isMesh || o.name==='Ocean') return;
    o.material=Array.isArray(o.material)?o.material.map(attach):attach(o.material);
  }
  scene.traverse(include);
  function update(p,cam,dx,dz,enabled){
    const distance=(cam.position.x-p.x)*dx+(cam.position.z-p.z)*dz;
    origin.value.set(p.x,p.y,p.z,+enabled);
    axis.value.set(dx,dz,(cam.position.y-p.y)/Math.max(.5,distance));
  }
  // Match the centre of the visual feather when picking through the near rim.
  function obscures(v){
    const o=origin.value,a=axis.value;
    const x=v.x-o.x,y=v.y-o.y,z=v.z-o.z,d=x*a.x+z*a.y;
    if(!o.w || d<=.08 || y<=.06) return false;
    const edge=Math.hypot((z*a.x-x*a.y)*.35,(y-d*a.z-.62)*.42);
    return (1-smooth(.76,1.15,edge))*smooth(.06,.32,y)*smooth(.08,.38,d)>.5;
  }
  return {include,update,obscures,weather};
}
