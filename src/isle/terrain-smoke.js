// A home that is lived in: soft round puffs drift from Pip's chimney. The pot
// is the highest point of every cottage, so the smoke finds it at each level.
// One draw. It burns brighter in the evening and in winter.
function hmChimneySmoke(scene){
  const n=11,at=new Float32Array(n*3),puff=new Float32Array(n);
  for(let i=0;i<n;i++)puff[i]=i/n;
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.BufferAttribute(at,3));g.setAttribute('puff',new T.BufferAttribute(puff,1));
  const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,fog:false,
    uniforms:{pot:{value:new T.Vector3()},wind:{value:new T.Vector2()},t:{value:0},much:{value:0},size:{value:400},lit:{value:new T.Color('#ffffff')},shade:{value:new T.Color('#b9c3d6')}},
    vertexShader:CURVE_GLSL+`uniform vec3 pot;uniform vec2 wind;uniform float t,size,much;attribute float puff;varying float a;
      void main(){
        float u=fract(puff+t*.085),k=puff*41.;
        vec3 w=pot+vec3(.10*sin(k+t*.5)*u+wind.x*u*u,.06+1.75*u-.35*u*u,.08*cos(k*1.7+t*.4)*u+wind.y*u*u);
        w.y-=worldCurveDrop(w);
        vec4 mv=viewMatrix*vec4(w,1.);
        a=much*smoothstep(0.,.10,u)*pow(1.-u,1.3)*(1.-smoothstep(20.,34.,-mv.z))*smoothstep(6.,10.5,-mv.z);
        gl_PointSize=(.34+.86*pow(u,.7))*(.85+.3*fract(k))*size/-mv.z;
        gl_Position=projectionMatrix*mv;
      }`,
    // A ball of cotton: a round edge, lit from above, cool underneath.
    fragmentShader:`uniform vec3 lit,shade;varying float a;
      void main(){
        vec2 p=gl_PointCoord*2.-1.;float r=length(p);
        float edge=1.-smoothstep(.70,1.,r);
        if(edge*a<.004)discard;
        gl_FragColor=vec4(mix(shade,lit,smoothstep(.75,-.6,p.y+.25*p.x)),edge*a);
      }`});
  const mesh=new T.Points(g,mat);mesh.name='Chimney smoke';mesh.frustumCulled=false;mesh.visible=false;mesh.renderOrder=3;scene.add(mesh);
  const dusk=new T.Color('#56608c'),v=new T.Vector3(),top=new T.Vector3();let key='';
  function pot(model){
    top.set(0,-9,0);model.updateMatrixWorld(true);
    model.traverseVisible(o=>{
      const p=o.isMesh&&!o.isInstancedMesh&&o.geometry.attributes.position;
      if(p)for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);if(v.y>top.y)top.copy(v);}
    });
    return top;
  }
  return (model,house,dt,night,cold)=>{
    const on=!!model&&house.level>0&&!hmBefore;
    mesh.visible=on;if(!on)return;
    const u=mat.uniforms,now=[house.level,house.side||0,model.position.x.toFixed(2),model.position.z.toFixed(2),model.children.length].join();
    if(now!==key){key=now;u.pot.value.copy(pot(model));}
    // With reduced motion the puffs hang still.
    if(!reduced){
      u.t.value+=dt;
      const blow=typeof WIND==='undefined'?0:.35+.5*WIND.g;
      u.wind.value.set(.5+(blow?WIND.x*blow:0),blow?WIND.z*blow:0);
    }
    u.much.value=cold?1:.8;
    u.size.value=renderer.domElement.height*.5/Math.tan(cam.fov*Math.PI/360);
    u.lit.value.set('#ffffff').lerp(dusk,night*.82);u.shade.value.set('#c3cbdc').lerp(dusk,night*.9);
  };
}
