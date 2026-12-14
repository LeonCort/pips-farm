/* Leon, 14 Dec. A spring above the lower walk. Carve the bed before meshing
   so the bank, the walking guard and the water all follow the same bends. */
function terrainStream(config=null){
  const start=-4.1, mouth=17, lip=-3.95, drop=-3.04, top=3.54;
  const center=z=>1.87+.28*Math.sin((z+3)*.65)-.066*Math.max(0,z+3);
  const crossings=config?config.crossings:[];
  const shallows=crossings.filter(c=>c.type==='ford');
  function ford(z){
    let f=0;
    for(const c of shallows) f=Math.max(f,1-smooth(.83,1.54,Math.abs(z-c.z)));
    return f;
  }
  function width(z){
    const base=.62+.095*Math.cos(z*1.14)+.17*(1-smooth(-3.3,-1,z))+.36*smooth(11,16,z);
    if(!config) return base;
    const pool=config.mixed ? .62*(1-smooth(.3,2.4,Math.abs(z+1.65)))*smooth(-3.6,-2,z):0;
    const reach=config.mixed ? .94*smooth(4.4,8,z):0;
    const fan=1.38*smooth(11.2,17,z);
    return base+pool+reach+fan+(.56+(config.broad?1.31:0))*smooth(-2.2,1.8,z);
  }
  const level=z=>.51-.017*(z-start)-.21*smooth(12,mouth,z);
  function bank(x,z){
    return Math.hypot(x-center(z),Math.min(0,z-start-.85))-width(z);
  }
  function bed(x,z,y){
    if(z>mouth || z<start-.5) return y;
    const d=bank(x,z);
    const cut=level(z)-.22+.13*ford(z)+.46*smooth(-.32,.32,d);
    return y+(Math.min(y,cut)-y)*(1-smooth(.06,.33,d));
  }
  // The ledge behind the sheet is dry. Keep the floor guard independent of
  // the bridge above it. The near bank is also the natural end of a tap.
  function blocked(x,z){return z<mouth && bank(x,z)<.18 && ford(z)<1;}
  function build(scene,at,piece,cave){
    const x0=center(drop), pool=level(drop);
    const shelf=[];
    function cap(g,color,kind){
      const i=shelf.length;shelf.push(fac(g,color,450+i));islandTag(shelf,i,kind);
    }
    if(config){
      // A continuous stone throat connects the spring to the ridge on all
      // four sides. The opening below remains tall enough to walk through.
      for(let j=0;j<3;j++){
        const z=lip-.69-j*.79;
        cap(stoneForm(1.05,192+j,false).scale(1.56,.40,.96).translate(x0+.14,top-.38,z),'#98775c','stone');
        cap(new T.SphereGeometry(1,16,6).scale(.64,.094,.87).translate(x0+.08,top+.035,z),'#55bdd2','water');
        for(const side of [-1,1]){
          const x=x0+.15+side*(.98+.09*hash(j,8));
          cap(stoneForm(.67,390+j*2+side,false).scale(1,.58,1.14).translate(x,top-.055,z),'#987458','stone');
          cap(stoneForm(.56,701+j*2+side,false).scale(1,.33,1.1).translate(x,top+.19,z),'#81b64f','grass');
        }
      }
    }
    // The lip projects from the east wall, leaving a pocket beneath it.
    for(let i=0;i<5;i++){
      const x=1.46+i*.5;
      cap(stoneForm(.67,814+i,false).scale(1.05,.48,.94).translate(x,top-.44,lip-.49),
        i%2?'#845a46':'#97664b','stone');
      cap(stoneForm(.45,524+i,false).scale(1.18,.32,1).translate(x,top-.08,lip-.55),'#78a949','grass');
    }
    // A spring pool connects the curtain to the rock face.
    cap(new T.SphereGeometry(1,20,8).scale(1.14,.11,.59)
      .translate(x0+.39,top-.04,lip-.305),'#5dccdc','water');
    for(let i=0;!config && i<7;i++){
      const x=1.19+i*.35;
      cap(stoneForm(.32+.1*hash(i,44),701+i,false).scale(1,.93,1.12)
        .translate(x,top+.035,lip-.65),'#756347','stone');
    }
    // Fade only the stone lip, never the main terrain's cached material.
    const roof=islandMix(shelf,'stone',scene),solid=roof.material,ghost=solid.clone();
    ghost.onBeforeCompile=solid.onBeforeCompile;ghost.customProgramCacheKey=solid.customProgramCacheKey;
    ghost.transparent=true;ghost.depthWrite=false;
    roof.castShadow=roof.receiveShadow=!gfxLow;
    let cover=1;
    for(let i=0;i<64;i++){
      const z=drop+.45+i*.276+.16*hash(i,94),side=i%2?1:-1;
      // Break up the stone border with clumps, gaps and reeds on both banks.
      if(config && hash(i,84)<.29) continue;
      const offset=config ? .025+.13*hash(i,148):.055;
      const x=center(z)+side*(width(z)+offset);
      if(crossings.some(c=>Math.abs(z-c.z)<1.25)) continue;
      if(z>14 || (side<0 && z<-.6 && z>-2)) continue;
      const r=.075+.147*hash(i,223), y=at(x,z);
      piece(stoneForm(r,854+i,true).scale(1,.75,1.3).translate(x,y,z),i%3?'#8f8372':'#b89f75','stone');
      if(config && i%3===0){
        const b=z+.19,a=center(b)+side*(width(b)+.03);
        piece(stoneForm(r*.59,451+i,true).scale(1,.64,1.08).translate(a,at(a,b),b),'#a79277','stone');
      }
      if(!gfxLow && (config ? i%5<2:i%4===0)) for(let j=0;j<3;j++){
        const a=x+side*(.14+j*.047),b=z+j*.055,h=.32+hash(i+j,92)*.27;
        piece(new T.ConeGeometry(.055,h,4).rotateZ(.33-j*.3).translate(a,at(a,b)+h*.4,b),'#699a44','grass');
      }
    }
    // A ribbon with a pale rim and a deeper centre. The sloping surface
    // terminates just below sea level, avoiding coplanar water at the mouth.
    function ribbon(rows,cols,fall){
      const geo=new T.PlaneGeometry(1,1,cols,rows), pos=geo.attributes.position;
      const colors=new T.BufferAttribute(new Float32Array(pos.count*3),3);
      const depth=new T.BufferAttribute(new Float32Array(pos.count),1);
      const c=new T.Color(),foam=new T.Color('#cff9ec');
      for(let j=0;j<=rows;j++) for(let i=0;i<=cols;i++){
        const a=i/cols*2-1,t=j/rows,k=j*(cols+1)+i;
        if(fall){
          const z=lip+(drop-lip)*t;
          pos.setXYZ(k,x0+a*(.57+.07*t)+.026*Math.sin(13*t+4*a),
            top+.045-(top-pool+.08)*t*t+.035*Math.cos(23*a),z+.04*Math.sin(18*a));
          c.set('#55cce2').lerp(foam,.18+.38*hash(i,7)+.4*smooth(.82,1,t));
        } else {
          const z=start+t*(mouth-start);
          pos.setXYZ(k,center(z)+a*(width(z)+.11),level(z),z);
          c.set(config?'#076685':'#168eaa').lerp(foam,.12+.53*Math.pow(Math.abs(a),3)+.09*Math.sin(z+4*a));
          // Only transmittance changes at the ford. Keep the stream hue continuous.
          const f=ford(z+.1*Math.sin(a*5+z));
          // Let the sea take over before the sloped ribbon intersects it.
          const estuary=smooth(.008,.1,level(z));
          depth.setX(k,(1-.48*f)*estuary);
        }
        colors.setXYZ(k,c.r,c.g,c.b);
      }
      geo.setAttribute('color',colors);geo.computeVertexNormals();
      const m=islandTint('water',{vertexColors:true,side:T.DoubleSide,transparent:fall,opacity:fall ? .86:1,depthWrite:!fall});
      if(!fall && config){
        geo.setAttribute('waterOpacity',depth);
        m.transparent=true;
        m.onBeforeCompile=sh=>{
          sh.vertexShader='attribute float waterOpacity; varying float vWaterOpacity;\n'+sh.vertexShader
            .replace('#include <begin_vertex>','#include <begin_vertex>\nvWaterOpacity=waterOpacity;');
          sh.fragmentShader='varying float vWaterOpacity;\n'+sh.fragmentShader
            .replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.a*=vWaterOpacity;');
        };
      }
      const mesh=new T.Mesh(geo,m);mesh.receiveShadow=!gfxLow;scene.add(mesh);return mesh;
    }
    const river=ribbon(config?160:100,8,false), sheet=ribbon(14,18,true);
    // One dynamic batch for streaks, foam and spray. Low keeps just the flow.
    const n=gfxLow?34:gfxLv===2?128:76;
    const geo=new T.BufferGeometry(),buf=new T.BufferAttribute(new Float32Array(n*18),3);
    geo.setAttribute('position',buf);
    const glints=new T.Mesh(geo,new T.MeshBasicMaterial({color:'#e4ffff',side:T.DoubleSide,transparent:true,opacity:.8,depthWrite:false}));
    glints.frustumCulled=false;glints.renderOrder=2;scene.add(glints);
    function flow(time){
      for(let i=0;i<n;i++){
        const a=hash(i,56)*2-1,t=(hash(i,39)+time*(i%3===0 ? .092:1.04))%1;
        let x,y,z,w,h,d;
        if(i%3===0){
          z=drop+t*18;x=center(z)+width(z)*a*.79;y=level(z)+.025;
          w=.014;h=-.004;d=.12+.21*hash(i,88);
        } else if(i%3===1){
          x=x0+a*.53;y=top-(top-pool)*t*t+.045;z=lip+(drop-lip)*t+.09;
          w=.007+.012*hash(i,15);h=-.065-.19*t;d=.043;
        } else {
          x=x0+a*.55;z=drop+.43*t;y=pool+.065+(gfxLow?0:1.34*t*(1-t)*hash(i,4));
          w=.038+.053*(1-t);h=.052;d=.04;
        }
        const k=i*6;
        buf.setXYZ(k,x-w,y,z);buf.setXYZ(k+1,x+w,y,z);buf.setXYZ(k+2,x+w,y+h,z+d);
        buf.setXYZ(k+3,x-w,y,z);buf.setXYZ(k+4,x+w,y+h,z+d);buf.setXYZ(k+5,x-w,y+h,z+d);
      }
      buf.needsUpdate=true;
    }
    flow(0);
    // A preview-only find. The regular reward manager belongs to the main
    // scene and writes campaign progress, so keep this discovery local.
    const gem=new T.Mesh(new T.OctahedronGeometry(.24),islandTint('gemstone',{color:'#ffb53c',emissive:0x874400}));
    scene.add(gem);
    const gx=cave?1.64:1.96,gz=cave?-9.63:lip-1.11,gy=at(gx,gz);
    let found=false,age=0;
    const steps=shallows.length && !reduced ? terrainWakes(scene,level,(z,x)=>bank(x,z)<0?ford(z):0):null;
    function tick(p,time,dt,dogFoot){
      if(steps) steps.tick(p,dogFoot,dt);
      const within=cave && cave.inside(p.x,p.z);
      const behind=within || p.z<lip+.32 && p.z>lip-4.9 && Math.abs(p.x-x0)<1.62 && p.y<2;
      const target=behind ? .025:1;
      cover+=(target-cover)*(reduced?1:1-Math.exp(-dt*15));
      if(Math.abs(target-cover)<.005) cover=target;
      ghost.opacity=cover; roof.material=cover===1?solid:ghost;
      const alpha=behind ? .17:.86;
      if(cave) gem.visible=age<1 && (within || (cave.approach(p.x,p.z) && Math.abs(p.x-x0)<1.1));
      sheet.material.opacity+=(alpha-sheet.material.opacity)*(reduced?1:1-Math.exp(-dt*12));
      glints.material.opacity=.62*sheet.material.opacity;
      if(!reduced) flow(time);
      if(!found && Math.hypot(p.x-gx,p.z-gz)<.68 && p.y<2){
        found=true;Snd.play('secret');
      }
      if(found) age=Math.min(1,age+dt);
      const rise=reduced?0:Math.sin(age*Math.PI);
      gem.position.set(gx,gy+.63+1.1*rise+(reduced?0:.095*Math.sin(3*time)),gz);
      gem.scale.setScalar(1+rise*.75);
      if(!reduced) gem.rotation.y=time*1.5;
    }
    return {tick,sheet,river,roof,steps,found:()=>found};
  }
  return {bank,bed,blocked,build,center,level,width,ford};
}

// Small broken rings follow actual foot travel. Each actor has a distance
// counter and the whole ford shares a fixed pool and one dynamic draw.
function terrainWakes(scene,level,ford){
  const count=gfxLow?4:8, segments=gfxLow?12:22;
  const rings=Array.from({length:count},()=>({age:1}));
  const walkers=[0,1].map(()=>({last:new T.Vector3(),distance:0,wet:false}));
  const geo=new T.BufferGeometry();
  const pos=new T.BufferAttribute(new Float32Array(count*segments*6),3);
  geo.setAttribute('position',pos.setUsage(T.DynamicDrawUsage));
  const mesh=new T.LineSegments(geo,new T.LineBasicMaterial({
    color:'#dbfff5',transparent:true,opacity:.76,depthWrite:false
  }));
  mesh.name='Ford ripples';mesh.frustumCulled=false;mesh.visible=false;
  mesh.renderOrder=3;scene.add(mesh);
  let next=0;
  function reset(){
    for(const ring of rings) ring.age=1;
    for(const w of walkers) w.wet=false;
    mesh.visible=false;
  }
  function tick(p,q,dt){
    for(let i=0;i<2;i++){
      const v=i?q:p,w=walkers[i],d=w.last.distanceTo(v);
      const wet=ford(v.z,v.x)===1 && v.y<level(v.z)-.012;
      if(!wet || !w.wet || d>.5) w.distance=0;
      else w.distance+=d;
      if(wet && (!w.wet || w.distance>.53)){
        const ring=rings[next];
        next=(next+1)%count;
        ring.x=v.x;ring.z=v.z;ring.age=0;ring.size=i ? .31:.44;
        w.distance=0;
      }
      w.last.copy(v);w.wet=wet;
    }
    let n=0;
    for(const ring of rings){
      if(ring.age>=1) continue;
      const t=ring.age,r=.09+ring.size*t;
      ring.age+=dt/.48;
      for(let j=0;j<segments;j++){
        if(j%5===0) continue;
        for(let k=0;k<2;k++){
          const a=(j+k*(1-t*t))*Math.PI*2/segments;
          const z=ring.z+.1*t+Math.sin(a)*r*.82;
          pos.setXYZ(n++,ring.x+Math.cos(a)*r,level(z)+.018,z);
        }
      }
    }
    mesh.visible=n>0;
    if(n){geo.setDrawRange(0,n);pos.needsUpdate=true;}
  }
  return {tick,mesh,reset};
}
