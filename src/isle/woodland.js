/* Island-only detail. Keep the distant world cheap by reusing nearby
   instances. None of these meshes become collision or interaction targets. */
function woodlandBatch(geometry,material,capacity,name) {
  const mesh=new T.InstancedMesh(geometry,material,capacity);
  mesh.name=name; mesh.count=0; mesh.frustumCulled=false; mesh.receiveShadow=true;
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage); sc.add(mesh);
  return mesh;
}
function woodlandPlant(type,meadow=false,bloom='summer') {
  const pieces=[];
  function leaf(x,y,z,length,width,a,tilt,col) {
    // Fold down the midrib. Render both sides in a single batch.
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute([
      0,0,0, -width,0,length*.4, 0,width*.46,length*.55,
      0,0,0, 0,width*.46,length*.55, width,0,length*.4,
      0,width*.46,length*.55, -width,0,length*.4, 0,0,length,
      width,0,length*.4, 0,width*.46,length*.55, 0,0,length
    ],3));
    g.rotateX(-tilt); g.rotateY(a); g.translate(x,y,z);
    pieces.push(fac(g,(u,v)=>new T.Color(col).multiplyScalar(.78+.85*v)));
  }
  if(type==='fern') {
    for(let i=0;i<5;i++) {
      const a=i*1.257, l=.31+.15*hash(i,8), h=.18+.24*hash(i,5);
      leaf(0,0,0,Math.hypot(l,h),.015,a,Math.atan2(h,l),'#638d3b');
      for(let j=1;j<=4;j++) for(const side of [-1,1]) {
        const t=j*.19;
        leaf(l*t*Math.sin(a),h*t,l*t*Math.cos(a),.175-.09*t,.038-.015*t,
          a+side*(1.12-.43*t),.41-.34*t,j%2?'#8fbd50':'#67a745');
      }
    }
  } else if(type==='moss') {
    for(let j=0;j<5;j++) {
      const a=j*2.4;
      pieces.push(fac(islandCrown(.09+.06*hash(j,8),j,true).scale(1,.51,1)
        .translate(.13*Math.sin(a),.01,.12*Math.cos(a)),j%2?'#819d49':'#689448',j));
    }
  } else {
    for(let j=0;j<3;j++) {
      const x=.135*Math.cos(2.1*j), z=.135*Math.sin(2.1*j), h=.08+.07*hash(j,89);
      for(let k=0;k<3;k++) {
        const a=k*2.094+j;
        if(meadow){leaf(x,h*.48,z,.14,.044,a,.41,'#579348');continue;}
        const q=new T.SphereGeometry(.062,6,4).scale(.84,.24,1.08).rotateX(-.32);
        q.translate(0,h,.05).rotateY(a).translate(x,0,z);
        pieces.push(fac(q,j%2?'#61aa52':'#76b950',j));
      }
      const top=type==='flower'?h+(meadow?.14+.036*j:.11):h;
      pieces.push(fac(new T.CylinderGeometry(.009,.012,top,4).translate(x,top/2,z),'#548438',j));
      if(type==='flower') {
        const cup=bloom==='spring',star=bloom==='autumn';
        const tint=cup?['#ff6376','#ffccda','#ffec93'][j]:star?['#ef5321','#ffae28','#c574de'][j]:meadow?['#fff8df','#8295ef','#fbd05b'][j]:j===1?'#b4a1f2':'#fff4d6';
        const petals=cup?4:star?6:5;
        for(let k=0;k<petals;k++)leaf(x,top,z,cup?.145:star?.123:meadow?.093:.068,cup?.078:meadow?.05:.03,k*6.283/petals,cup?.86:star?.16:.32,tint);
        pieces.push(fac((meadow?new T.IcosahedronGeometry(.034,0):new T.SphereGeometry(.024,6,4)).translate(x,top+.015,z),'#fbb23a',j));
      }
    }
  }
  return prJoin(pieces);
}
function woodlandInit() {
  const mat=MAT.clone(); mat.side=T.DoubleSide;
  const finish=name=>islandCoats ? islandScatterFinish(name==='moss'?'moss':name==='flower'?'petal':'leaf',T.DoubleSide) : mat;
  const beds={};
  for(const name of ['fern','moss','clover','flower'])
    beds[name]=woodlandBatch(woodlandPlant(name),finish(name),80,name);
  const slab=p2Lathe([[.94,-.5],[1,.2],[.86,.8],[.54,1],[0,1.08]],8).toNonIndexed();
  const stones=woodlandBatch(islandUV(fac(slab,(x,y)=>new T.Color('#dccaaa').multiplyScalar(.75+.21*y)),.45),
    islandMaterial('stone'),1500,'Street cobbles');
  return {beds,stones,pose:new T.Object3D(),groves:[],tick:0};
}
function woodlandPlace(mesh,pose,x,y,z,a,w,h=w,d=w) {
  if(mesh.count>=mesh.instanceMatrix.count) return;
  pose.position.set(x,y,z); pose.rotation.y=a; pose.scale.set(w,h,d); pose.updateMatrix();
  mesh.setMatrixAt(mesh.count++,pose.matrix);
}
function woodlandScatter(w,px,pz) {
  const {beds,stones,pose,groves}=w, reach=gfxLv===2?11:7;
  const batches=[...Object.values(beds),stones];
  for(const mesh of batches) mesh.count=0;
  groves.length=0;
  const near=(x,z)=>Math.abs(x-px)<reach && Math.abs(z-pz)<reach;
  const clear=(x,z)=>Math.hypot(x,z)>2.12 && !DECO.some(q=>Math.abs(q.x-x)<q.r+.1 && Math.hypot(q.x-x,q.z-z)<q.r+.1);
  const road=(x,z)=>GMASK.K[Math.floor(GZ(z,GMASK.H))*GMASK.W+Math.floor(GX(x,GMASK.W))];
  for(const n of nodes) {
    if(!near(n.x,n.z) || !n.g.visible || !n.g.parent || Math.abs(n.g.position.y)>.05) continue;
    if(!['tree','boulder','rock','bush'].includes(n.kind)) continue;
    if(!['home','wood','meadow','orchard','berry','rocks','stone','marsh','clay'].includes(areaAt(n.x,n.z)?.biome)) continue;
    const tree=n.kind==='tree';
    if(tree && n.st==='ready') groves.push(n);
    for(let j=0;j<(tree?4:2);j++) {
      const a=hash(n.seed,j+20)*6.283, r=(n.kind==='boulder'?.92:.45)+hash(n.seed,j+40)*.41;
      const x=n.x+r*Math.sin(a), z=n.z+r*Math.cos(a);
      if(road(x,z) || isleD(x,z)>.92 || !clear(x,z)) continue;
      const name=j===0?'moss':j===1 && tree?'fern':hash(n.seed,j)>.7?'flower':'clover';
      woodlandPlace(beds[name],pose,x,0,z,a,.76+.55*hash(n.seed,j+6));
    }
  }
  if(GU.pavers) for(const [id,[x,z,lx,lz,a,h]] of GU.pavers) {
    if(!near(x,z)) continue;
    if(gfxLv===2 && stones.count<stones.instanceMatrix.count) {
      woodlandPlace(stones,pose,x,.001,z,-a,lx*.94,.008+.016*h,lz*.94);
      stones.setColorAt(stones.count-1,new T.Color().setScalar(.85+.15*hash(id,25)));
    }
    if(id%4===0) {
      const b=hash(id,72)*6.283, u=x+.19*Math.sin(b), v=z+.19*Math.cos(b);
      if(!road(u,v) && isleD(u,v)<.9 && clear(u,v))
        woodlandPlace(beds.moss,pose,u,0,v,b,.48+.35*h);
    }
  }
  if(stones.instanceColor) stones.instanceColor.needsUpdate=true;
  for(const mesh of batches) mesh.instanceMatrix.needsUpdate=true;
}

/* The colour texture already includes joint wear, dirt and moss. Derive
   the path normals from that same height signal on either side of each texel. */
{
  const gm=ground.material, base=gm.onBeforeCompile;
  gm.onBeforeCompile=(sh,r)=>{
    base(sh,r);
    sh.fragmentShader=sh.fragmentShader.replace('#include <normal_fragment_maps>',`
      if (uGV > 0. && gmk.g > .01) {
        vec2 dr = vec2(${1/GU.det.value.image.width},0.);
        vec2 ds = vec2(0.,${1/GU.det.value.image.height});
        float dx = texture2D(gDet,vGuv-dr).g-texture2D(gDet,vGuv+dr).g;
        float dz = texture2D(gDet,vGuv-ds).g-texture2D(gDet,vGuv+ds).g;
        normal = normalize(normal + mat3(viewMatrix)*vec3(dx,0.,dz)*gmk.g*.72);
        roughnessFactor *= 1.-.19*gmk.g;
        diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.32,.43,.17),
          .40*gmk.g*(1.-gmk.g)*4.*smoothstep(.42,.75,gvN(vGw*4.)));
      }
      #include <normal_fragment_maps>`);
  };
}

/* A low bank of mist under groups of trees. Integrate a quadratic density
   across the ray's chord through a unit sphere in local space. */
function groveAir(w) {
  const mist=new T.ShaderMaterial({
    transparent:true, depthWrite:false,
    uniforms:{tint:{value:new T.Color()},density:{value:.1}},
    vertexShader:`
      #include <logdepthbuf_pars_vertex>
      varying vec3 localP, ray;
      void main(){
        localP=position;
        vec4 pt=instanceMatrix*vec4(position,1.);
        pt.y-=worldCurveDrop(pt.xyz);
        ray=(pt.xyz-cameraPosition)/vec3(instanceMatrix[0].x,instanceMatrix[1].y,instanceMatrix[2].z);
        gl_Position=projectionMatrix*modelViewMatrix*pt;
      }`,
    fragmentShader:`
      uniform vec3 tint;
      uniform float density;
      varying vec3 localP,ray;
      void main(){
        vec3 dir=normalize(ray);
        vec3 closest=localP-dir*dot(localP,dir);
        float q=max(0.,1.-dot(closest,closest));
        gl_FragColor=vec4(tint,density*q*sqrt(q));
      }`
  });
  w.mist=woodlandBatch(new T.SphereGeometry(1,14,8),mist,8,'Understory mist');
  w.mist.receiveShadow=false;
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.BufferAttribute(new Float32Array(24*3),3));
  g.setAttribute('color',new T.BufferAttribute(new Float32Array(24*3),3));
  const m=new T.PointsMaterial({vertexColors:true,transparent:true,depthWrite:false,
    size:.27,blending:T.AdditiveBlending});
  m.onBeforeCompile=sh=>{
    sh.fragmentShader=sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      float rad=length(gl_PointCoord-.5);
      diffuseColor.a*=.78*(1.-smoothstep(.02,.135,rad))+.22*(1.-smoothstep(.06,.5,rad));`);
  };
  w.lights=new T.Points(g,m); w.lights.frustumCulled=false; w.lights.renderOrder=5;
  sc.add(w.lights);
}
function groveStep(w) {
  const t=reduced?0:time, mist=w.mist, dots=w.lights, a=dots.geometry.attributes;
  const u=mist.material.uniforms;
  u.tint.value.copy(sc.fog.color).lerp(hemi.color,.25);
  u.density.value=.065+.05*mistAmt+.03*nightAmt;
  mist.count=0; let count=0;
  for(const n of w.groves) {
    if(n.st!=='ready' || !n.main.visible || !w.groves.some(o=>o!==n && o.st==='ready' && Math.hypot(n.x-o.x,n.z-o.z)<3.7)) continue;
    const k=n.seed;
    woodlandPlace(mist,w.pose,n.x,.48+.11*Math.sin(t*.38+k),n.z,0,1.84,.58,1.45);
    for(let i=0;i<3;i++) {
      const ph=k+i*2.094, b=ph+.29*t;
      a.position.setXYZ(count,n.x+.91*Math.cos(b),.52+.22*Math.sin(1.34*t+ph),n.z+.87*Math.sin(b));
      const l=(.64+.35*Math.sin(2.07*t+ph))*(.55+.72*nightAmt);
      a.color.setXYZ(count++,l,l*.92,l*.35);
    }
    if(mist.count>=8) break;
  }
  mist.instanceMatrix.needsUpdate=true;
  dots.geometry.setDrawRange(0,count);
  a.position.needsUpdate=a.color.needsUpdate=true;
  dots.visible=count>0 && fxUse('motes'); mist.visible=count>0;
}

// Keep the engine's curved horizon and weather fade. Layer in two shorter
// distance bands to separate the far bank from buildings behind the player.
T.ShaderChunk.fog_fragment=T.ShaderChunk.fog_fragment.replace('gl_FragColor.rgb = mix(',`
  #ifndef FOG_EXP2
    float bank = .16*smoothstep(0.,10.,fogDepth-fogNear)
               + .35*smoothstep(6.,31.,fogDepth-fogNear);
    fogFactor += (1.-fogFactor)*bank;
  #endif
  gl_FragColor.rgb = mix(`);
const islandLight={sun:new T.Color('#ffcc8d'),air:new T.Color('#8ddadf'),rim:{value:new T.Color()},fill:{value:0}};
{
  const m=p2Felt(), prev=m.onBeforeCompile;
  if(islandCoats) m.userData.islandFinish='actor';
  m.onBeforeCompile=sh=>{
    prev(sh);
    if(islandCoats) {
      sh.uniforms.actorRain=islandFilm;
      sh.vertexShader='attribute vec4 actor; varying vec4 vActor;\n'+islandPatch(sh.vertexShader,
        '#include <begin_vertex>', '#include <begin_vertex>\n vActor=actor;');
      const mm='#include <metalnessmap_fragment>';
      sh.fragmentShader='varying vec4 vActor; uniform vec2 actorRain;\n'+islandPatch(sh.fragmentShader,mm,
        mm+'\n metalnessFactor=vActor.y; diffuseColor.rgb*=1.-actorRain.x*vActor.z;');
    }
    sh.uniforms.islandRim=islandLight.rim;
    sh.uniforms.actorFill=islandLight.fill;
    for(const token of ['#include <common>','#include <roughnessmap_fragment>','gl_FragColor = vec4( outgoingLight, diffuseColor.a );']) {
      if(!sh.fragmentShader.includes(token)) throw Error('Island felt shader missing '+token);
    }
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform vec3 islandRim; uniform float actorFill;')
      .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
        roughnessFactor=${islandCoats ? 'max(.14,vActor.x-actorRain.x*vActor.w)' : 'mix(.48,.94,smoothstep(.04,.9,vFeltA))'};`)
      .replace('gl_FragColor = vec4( outgoingLight, diffuseColor.a );',`
        float edge=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
        // Lift the shadow side in the garment's own colour. Keep sunlit fabric and dark eyes intact.
        float value=dot(outgoingLight,vec3(.2126,.7152,.0722));
        float shade=actorFill*(1.-smoothstep(.06,.48,value));
        outgoingLight+=diffuseColor.rgb*vec3(.17,.20,.245)*shade*(1.-.52*edge);
        float wrap=smoothstep(-.46,.60,normal.y-normal.x*.44);
        outgoingLight+=(islandRim+vec3(.12,.15,.19)*shade)*edge*edge*edge*wrap;
        gl_FragColor = vec4( outgoingLight, diffuseColor.a );`);
  };
  m.needsUpdate=true;
}
let woodland=null;
function islandOutdoorLight(sun,hemi,horizon,open,nightAmt,rainAmt,snowAmt) {
  const day=open?clamp(1-nightAmt*1.6,0,1)*(1-.8*rainAmt-.5*snowAmt):0;
  sun.color.lerp(islandLight.sun,.48*day);
  sun.intensity*=1+.19*day;
  hemi.intensity*=1-.15*day;
  islandLight.fill.value=open && islandFinish.lighting ? .92-.36*nightAmt : 0;
  islandLight.rim.value.copy(sun.color).multiplyScalar(open?.36*sun.intensity:0);
  // A cool edge keeps Pip and the animals readable by moonlight.
  if(open){const k=nightAmt*(1-.5*rainAmt);islandLight.rim.value.r+=.10*k;islandLight.rim.value.g+=.15*k;islandLight.rim.value.b+=.27*k;}
  if(open) horizon.lerp(islandLight.air,.48*day);
}
function woodlandStep() {
  const open=!inHouse && !inBarn && !inStore && !inCave;
  islandOutdoorLight(sun,hemi,sky.material.uniforms.hor.value,open,nightAmt,rainAmt,snowAmt);
  if(open) islandAir(sc,sky.material.uniforms.hor.value,fogAmt);
  const enabled=open && gfxLv>0;
  if(!woodland && !enabled) return;
  if(!woodland) { woodland=woodlandInit(); groveAir(woodland); }
  const w=woodland;
  w.stones.visible=enabled && gfxLv===2;
  for(const bed of Object.values(w.beds)) bed.visible=enabled;
  if(!enabled) { w.lights.visible=w.mist.visible=false; w.level=-1; return; }
  const x=Math.round(pip.position.x), z=Math.round(pip.position.z);
  if(x!==w.x || z!==w.z || w.level!==gfxLv || w.rev!==GU.pavingRevision || w.length!==nodes.length || ++w.tick>120) {
    woodlandScatter(w,x,z);
    Object.assign(w,{x,z,level:gfxLv,rev:GU.pavingRevision,length:nodes.length,tick:0});
  }
  if(gfxLv===2) groveStep(w);
  else w.lights.visible=w.mist.visible=false;
}
function islandAir(sc,horizon,fogAmt,overview=false) {
  sc.background.copy(horizon);
  sc.fog.color.copy(sc.background);
  if(overview) return;
  sc.fog.near=Math.min(sc.fog.near,(aspect<1?21:15)*(1-.35*fogAmt));
  sc.fog.far=Math.min(sc.fog.far,72-21*fogAmt);
}
