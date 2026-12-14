/* A foreground cutaway for fixed views. Work in metres relative to Pip's
   feet. Keep the floor, the far bank and anything outside the sightline.
   Only the scenery colour pass is affected, never collision or shadow maps. */
function terrainSight(scene,ground){
  const origin={value:new T.Vector4()},axis={value:new T.Vector3()};
  const variants=new Map();
  function attach(source,floor){
    if(variants.has(source)) return variants.get(source);
    // Rocks share a finish with bridge planks. Only the scenery gets the mask.
    const m=source.clone();
    variants.set(source,m);
    const compile=source.onBeforeCompile,key=source.customProgramCacheKey();
    m.customProgramCacheKey=()=>key+(floor?'-sight-floor':'-sight-screen');
    m.onBeforeCompile=function(sh,renderer){
      compile.call(this,sh,renderer);
      sh.uniforms.uSight=origin;
      sh.uniforms.uFacing=axis;
      const header='uniform vec4 uSight; uniform vec3 uFacing; varying vec3 vSight;\n';
      // Compress the near bank in the vertex pass. Discarding the ground
      // itself would expose sky or the ocean through the side of the ramp.
      if(floor){
        sh.vertexShader=header+sh.vertexShader.replace('#include <project_vertex>',`
          vec3 relSight=transformed-uSight.xyz;
          float dSight=dot(relSight.xz,uFacing.xy);
          float sideSight=abs(dot(relSight.xz,vec2(-uFacing.y,uFacing.x)));
          float capSight=.10+.14*dSight+.28*sideSight;
          float cutSight=smoothstep(.04,.84,dSight)*(1.-smoothstep(2.4,4.7,sideSight))*uSight.w;
          float dropSight=max(0.,relSight.y-capSight)*cutSight;
          transformed.y-=dropSight*.94;
          vSight=vec3(dropSight,0.,0.);
          #include <project_vertex>
        `);
        sh.fragmentShader=header+sh.fragmentShader.replace('#include <color_fragment>',`
          #include <color_fragment>
          diffuseColor.rgb*=1.-.42*smoothstep(.12,1.6,vSight.x);
        `);
        return;
      }
      sh.vertexShader=header+sh.vertexShader.replace('#include <project_vertex>',`
        #include <project_vertex>
        vec3 deltaSight=(mvPosition.xyz-(viewMatrix*vec4(uSight.xyz,1.)).xyz)*mat3(viewMatrix);
        float frontSight=dot(deltaSight.xz,uFacing.xy);
        vSight=vec3(dot(deltaSight.xz,vec2(-uFacing.y,uFacing.x)),deltaSight.y,frontSight);
      `);
      sh.fragmentShader=header+sh.fragmentShader.replace('#include <clipping_planes_fragment>',`
        #include <clipping_planes_fragment>
        if(uSight.w>0. && vSight.z>.08 && vSight.y>.11){
          float sideSight=abs(vSight.x);
          float hSight=vSight.y-.14*vSight.z-.28*sideSight;
          float openSight=(1.-smoothstep(2.25,3.8,sideSight))
            *smoothstep(.11,.42,hSight)*smoothstep(.08,.38,vSight.z);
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
    if(!o.isMesh) return;
    const floor=o===ground || o.name==='Ocean';
    o.material=Array.isArray(o.material)?o.material.map(m=>attach(m,floor)):attach(o.material,floor);
  }
  scene.traverse(include);
  function update(p,dx,dz,enabled){
    origin.value.set(p.x,p.y,p.z,+enabled);
    axis.value.set(dx,dz,0);
  }
  // Match the centre of the visual feather when picking through the near rim.
  function obscures(v){
    const o=origin.value,a=axis.value;
    const x=v.x-o.x,y=v.y-o.y,z=v.z-o.z,d=x*a.x+z*a.y;
    if(!o.w || d<=.08 || y<=.06) return false;
    const side=Math.abs(z*a.x-x*a.y);
    return side<3.6 && y>.18+.14*d+.28*side;
  }
  return {include,update,obscures,weather};
}
