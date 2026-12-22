// Twin Falls. The beach is zero. Both tributaries empty into the same river.
// The lower passage and the summit deliberately share a horizontal footprint.
function terrainTerraces(discovery=false,world=null){
  const tier=discovery?terrainLevelY(2):2;
  const sea=-.26,water=discovery?1.91:1.84,front=-2.35;
  const falls=[{x:-2,h:tier,w:.72},{x:2,h:2*tier,w:1.04}];
  const route=[[0,11],[0,5],[0,.24],[2,.24],[2,-3.6],[3.1,-5.7],[2,-3.6],[2,.24],[0,.24],
    [0,5.25],[-5,5.25],[-5,.18],[-5,-4.8],[-5,-8.25],[2,-8.25],[4.4,-7.7],[4.4,-4.85]];
  const points=route.map(([x,z])=>new T.Vector3(x,0,z));
  const edge=world?world.edge:(x,z)=>Math.max(Math.abs(x)-10.7+.35*Math.sin(1.7*z),Math.abs(z)-13.5+.34*Math.cos(1.4*x),Math.hypot(x,.77*z)-12);
  const channel=world?world.channel:x=>2.79+.26*Math.sin(.94*x);
  const width=x=>1.15+.68*smooth(0,6,x)+.24*Math.cos(x*.91);
  const bank=world?world.bank:(x,z)=>Math.hypot(z-channel(x),Math.max(0,Math.abs(x)-6.68))-width(x);
  const ford=world?world.ford:x=>discovery?Math.abs(x+5):Math.min(Math.abs(x),Math.abs(x+5));
  const rim=x=>front+.26*Math.sin(1.7*x)*smooth(1,2.1,Math.min(Math.abs(x+5),Math.abs(x+2),Math.abs(x-2)));
  const divide=z=>.15+.23*Math.cos(z*1.6)*smooth(1,2.1,Math.abs(z+8.25));
  function feeder(f,x,z){
    const d=Math.hypot(x-f.x,Math.max(0,-5-z))-(f.w+.12*Math.sin(2*(z-front)));
    return world && f===falls[0]?Math.min(d,world.source(x,z)):d;
  }
  const headwater=(x,z)=>z<front && feeder(falls[+(x>0)],x,z)<.24;
  function distance(x,z){
    return Math.min(world?world.path(x,z):100,discovery?segD(x,z,0,7.56,4.8,7.56):100,segD(x,z,0,10,0,.24),segD(x,z,0,5.25,-5,5.25),segD(x,z,-5,5.25,-5,-8.25),
      segD(x,z,-5,-8.25,2,-8.25),segD(x,z,2,-8.25,4.4,-7.7),segD(x,z,4.4,-7.7,4.4,-4.85),
      segD(x,z,0,.24,2,.24));
  }
  const ramp=(a,b)=>smooth(-2,2,a)+(smooth(-.54,.54,a)-smooth(-2,2,a))*smooth(1,1.8,Math.abs(b));
  function sample(x,z){
    const e=edge(x,z),a=rim(x)-z,b=x-divide(z),f=falls[+(x>0)];
    const apron=.24*Math.sin(x*.88);
    let y=world?2:2-smooth(8.35,10.45,z-apron)-smooth(5.43,7.53,z-apron);
    if(discovery){
      // The meadow sits above sea level, so the hollow can drop one
      // complete tier without the ocean intersecting its floor.
      const hollow=Math.hypot((x-4.8)/3.65,(z-7.56)/2.16);
      const rim=.74*(1-smooth(.78,1.14,hollow))*smooth(.4,.78,hollow)*smooth(3.1,4.7,x);
      y+=rim+(2-tier-y)*(1-smooth(.34,1,hollow));
    }
    y+=ramp(a,x+5)*tier*(1+ramp(b,z+8.25))*(world?1-smooth(7,11,x):1);
    y+=(discovery?.075:.15)*Math.sin(.91*x+1.23*z)*smooth(.9,2.5,distance(x,z))*smooth(.55,1.5,Math.abs(a))*smooth(.6,1.4,Math.abs(b));
    const stream=feeder(f,x,z);
    if(world && x<0 && z<front-.92 && stream<.48)
      y+=(2+tier-y)*(1-smooth(.22,.48,stream));
    if(z<front+.56 && stream<.38){
      // Carve the headwater into the plateau and let the sheet meet its lip.
      y-=(discovery?.25:.52)*(1-smooth(-.21,.33,stream))*smooth(-.27,.39,a);
    }
    if(z>=front+.42 && z<5.4 && (!world || Math.abs(x)<=9)){
      const pool=Math.hypot((x-f.x)/(f.w+.35),(z-front-1.11)/1.02);
      const side=Math.abs(x-f.x)-(.58*f.w+.11*Math.cos(3*z));
      const d=Math.min(bank(x,z),z<channel(x)?Math.min(pool-1,side):100);
      const shallow=Math.max(1-smooth(.79,1.65,ford(x)+.13*Math.sin(5*z+x)+.09*Math.sin(8*x-3*z)),x>0?1-smooth(.5,1.2,z):0);
      const bed=water-.16-.87*(1-shallow)*(1-smooth(-.59,0,d));
      const cut=discovery ? riverBankHeight(y,d,shallow,water) : y+(bed-y)*(1-smooth(-.14,.36,d));
      y+=(cut-y)*smooth(front+.42,front+.76,z);
    }
    if(world) y=world.shape(x,z,y);
    if(world?.tide && e> -1.48 && bank(x,z)>=2){
      const d=e+.8;
      return d<0?.12-.38*smooth(-.68,0,d):-world.tide.depth(d)-.5*smooth(world.tide.shallows,world.tide.shallows+1.8,d);
    }
    return y+(-1.28-y)*smooth(-1.3,.5,e);
  }
  // Include the submerged shelf beyond the square survey boundary.
  const pad=world?.tide?.clear?3.2:0,side=world && (world.span+pad)*10;
  const field=world?terrainField(world.lo-pad,world.lo-pad,side,side,.2,sample):terrainField(-12,-16,192,256,.125,sample),at=field.at;
  const chamber=(x,z)=>Math.min(Math.hypot((x-2.85)/2.32,(z+5.25)/2.16),
    Math.max(Math.abs(x-2)/.87,Math.abs(z+2.86)/1.78));
  const passage=(x,z)=>z< -1.32 && chamber(x,z)<1.02;
  const below=v=>v.y<2.6 && passage(v.x,v.z);
  const floor=(x,z)=>1.68+.32*smooth(1.32,2.94,-z);
  function wall(x,z){
    if(!world && Math.abs(x)>7.64 && Math.abs(z-channel(x))<.84) return true;
    if(edge(x,z)>-1.48 || (bank(x,z)<.06 && ford(x)>.87 && !(world && world.shallows(x,z)>.89))) return true;
    if(discovery && bank(x,z)<.06 && !terrainCanWade(2,water,at(x,z))) return true;
    if(world && x>=11) return false;
    const a=rim(x)-z,b=x-divide(z),f=falls[+(x>0)];
    if(Math.abs(x+5)>1 && Math.abs(a)<(Math.abs(x+5)<1.82?2.04:.68)) return true;
    if(a>0 && Math.abs(z+8.25)>1 && Math.abs(b)<(Math.abs(z+8.25)<1.82?2.04:.7)) return true;
    if(a>0 && feeder(f,x,z)<.21){
      if(!discovery || a<.94 || !terrainCanWade(2+f.h,water+f.h,at(x,z))) return true;
    }
    if(a<0 && (x<0 || z>.56) && z<channel(x) && (Math.abs(x-f.x)<.58*f.w+.22 ||
      Math.hypot((x-f.x)/(f.w+.4),(z-front-1.11)/1.08)<1)) return true;
    return false;
  }
  function travel(v,x,z){
    if(below(v)){
      if(chamber(x,z)>.98) return NaN;
      if(z< -1.32) return floor(x,z);
    }else if(v.y<2.6 && v.z>=-1.32 && z< -1.32 && Math.abs(x-2)<.83) return floor(x,z);
    // Decks and the lower passage have their own support. Only test the
    // exposed mesh here, so the slope of a roof never traps Pip below it.
    if(wall(x,z) || (world && !field.walkable(x,z))) return NaN;
    return at(x,z);
  }
  function paint(c,pos,i,x,z,e,n){
    const y=pos.getY(i),a=rim(x)-z,b=x-divide(z),f=falls[+(x>0)];
    const track=1-smooth(.38,.86,distance(x,z)+.066*Math.cos(z*3+x)+.08*n);
    const beach=world?smooth(-5.4,-3.15,e):Math.max(smooth(-2.2,-1.34,e),smooth(8.89,9.86,z-.29*Math.sin(x)));
    c.set('#66a840').lerp(new T.Color('#98bc48'),.45+.22*Math.sin(1.33*x+z)+.19*Math.cos(z*2.15-x*.8))
      .lerp(new T.Color('#c39053'),track).lerp(new T.Color('#e6c594'),beach).multiplyScalar(.88+.14*n);
    if(world?.tide?.clear && e>-.8 && bank(x,z)>=2){
      const ridge=Math.sin(10*z+2*Math.sin(2*x+z)+.7*Math.sin(4*x-z));
      c.set('#ffe0a6').multiplyScalar(.89+.13*n+.075*ridge+.06*Math.cos(3*x+z));
      return 2;
    }
    if(world && bank(x,z)<.51){
      const d=bank(x,z);
      if(ford(x)<1.02 || world.shallows(x,z)>.65){
        c.lerp(new T.Color('#bda274'),1-smooth(-.2,.35,d));
        return 2;
      }
      c.lerp(new T.Color('#ae8758'),1-smooth(-.14,.48,d))
        .lerp(new T.Color('#245d67'),1-smooth(-.86,-.04,d));
      return d<.12?1:0;
    }
    if(((!world || Math.abs(x)<9 && e< -5) && z<5.2 && z>front+.45 && y<1.96) || (a>.4 && feeder(f,x,z)<.14)){
      c.set('#195567').lerp(new T.Color('#967f59'),smooth(1,1.76,y)).multiplyScalar(.84+.23*n);
      return 2;
    }
    // Give exposed shoulders a warm stone face right at the walking limit.
    // Keep the banks, fords and authored ramps on their existing finishes.
    if(world && y>2.25 && track<.1 && !field.walkable(x,z,.85)){
      const cliff=!field.walkable(x,z);
      c.lerp(new T.Color(cliff?'#ae7958':'#d7ad71').multiplyScalar(.92+.16*n),cliff?.94:.62);
      return 3;
    }
    const face=(!world || x<10) && Math.abs(a)<.62 && Math.abs(x+5)>1.1,side=a>.36 && Math.abs(b)<.63 && Math.abs(z+8.25)>1.12;
    if((face || side) && e< -1.32){
      const h=face?(y-2)/(tier*(1+ramp(b,z+8.25))):(y-2-tier)/tier;
      const weight=smooth(.01,.12,h)*(1-smooth(.82,.96,h))*smooth(1.08,1.56,face?Math.abs(x+5):Math.abs(z+8.25));
      const shade=.8+.1*Math.sin(x*6+z)+.12*n+.2*h-.23*smooth(.68,.88,h);
      c.lerp(new T.Color('#b87950').multiplyScalar(shade),weight);
      if(weight>.41) return 3;
    }
    return beach>.5?2:track>.5?1:0;
  }
  const cut={value:0};
  let interior,upper,steps,clock,pennant,mouth,optics;
  function dress(scene,piece,place){
    upper=new T.Group();scene.add(upper);
    for(const [x,z] of [[-8,8],[6,8.2],[8,6],[-7,5.9],[5,-.4],[-8,-1],[-7,-6],world?[5.7,-10.8]:[7,-5],[-3,-10],[3,-10],[7,-9],[-7,-9]]){
      if(world && headwater(x,z)) continue;
      const t=propTree(x>0?'pine':'tree',Math.floor(745+x*4+z),1);
      t.scale.setScalar(.78+.27*hash(x,z));place(t,x,z,.56);
    }
    // End the river in rocky springs so the two beaches cannot bypass the fords.
    if(!world) for(const sign of [-1,1]) for(let i=0;i<10;i++){
      const x=sign*(8.07+.22*i),z=channel(x)+.34*Math.sin(1.7*i);
      const r=.62+.37*hash(i,6);
      piece(stoneForm(r,621+i,false).scale(1,1.18,1).translate(x,1.86,z),i%2?'#8f7970':'#a2937f','stone');
    }
    for(let i=0;i<140;i++){
      const x=hash(i,8)*17-8.5,z=channel(x)+(i%2?1:-1)*(width(x)+.09+.19*hash(i,42));
      if(ford(x)<1.11 || at(x,z)<1.8) continue;
      if(discovery && Math.abs(x)<1.35) continue;
      const r=.068+.17*hash(i,6);
      if(i%3) piece(stoneForm(r,910+i,true).scale(1.3,.74,1).translate(x,at(x,z)-.02,z),i%2?'#948271':'#bcaa87','stone');
      else for(let j=0;j<4;j++) piece(new T.ConeGeometry(.041,.44+.29*hash(i,j),5).rotateZ(.45-j*.26)
        .translate(x+.06*j,at(x,z)+.2,z),'#709835','grass');
    }
    for(const x of (discovery?[-5]:[0,-5])) for(let i=0;i<31;i++){
      const u=x+1.52*(hash(i,9)-.5),v=channel(u)+width(u)*(hash(i,31)*2-1);
      piece(stoneForm(.053+.099*hash(i,23),301+i,true).scale(1.2,.51,1).translate(u,at(u,v),v),'#c3a887','stone');
    }
    const pose=new T.Object3D();
    for(const [type,coat] of [['flower','petal'],['fern','leaf'],['clover','leaf']]){
      const n=gfxLow?35:gfxLv===2?150:76;
      const plants=new T.InstancedMesh(woodlandPlant(type),islandScatterFinish(coat,T.DoubleSide),n);
      plants.count=0;plants.frustumCulled=false;plants.receiveShadow=true;
      for(let i=0;i<n*4 && plants.count<n;i++){
        const x=18*hash(i,type.length)-9,z=20*hash(i,type.charCodeAt(1))-11;
        if(wall(x,z)|| (world && !field.walkable(x,z,.85)) || (discovery && headwater(x,z)) || (x>0 && z<1 && z>front && Math.abs(x-2)<1.56) ||distance(x,z)<.96||at(x,z)<.75|| (x>-.5 && x<6 && z<front && z>-8)) continue;
        woodlandPlace(plants,pose,x,at(x,z)-.02,z,i*2,.76+.57*hash(i,3));
      }
      plants.userData.staticBed=true;scene.add(plants);
    }
    const flag=new T.Group();flag.position.set(5.25,at(5.25,-5.22),-5.22);
    const pole=new T.Mesh(new T.CylinderGeometry(.04,.068,2,8),islandTint('wood',{color:'#865536'}));
    pole.position.y=1;flag.add(pole);
    const cloth=new T.Mesh(new T.ConeGeometry(.42,.93,3).rotateZ(-Math.PI/2),islandTint('cloth',{color:'#ef472e'}));
    cloth.position.set(.45,1.72,0);flag.add(cloth);pennant=cloth;upper.add(flag);
    interior=new T.Group();scene.add(interior);
    const caveBed=new T.PlaneGeometry(6.6,6.8,24,32).rotateX(-Math.PI/2).translate(2.83,0,-4.64);
    const cp=caveBed.attributes.position;
    for(let i=0;i<cp.count;i++){
      const z=cp.getZ(i),x=cp.getX(i),neck=smooth(-3.23,-1.7,z);
      const u=x+neck*(2+(x-2.83)*.31-x);
      cp.setXYZ(i,u,floor(u,z)-.008,z-.07*Math.sin(5*x)*neck);
    }
    caveBed.computeVertexNormals();
    interior.add(new T.Mesh(caveBed,islandTint('stone',{color:'#392d4b'})));
    const rocks=[];
    for(let i=0;i<19;i++){
      const x=1.93+1.23*(hash(i,7)-.5),z=.42-i*.088;
      piece(stoneForm(.07+.068*hash(i,21),830+i,true).scale(1,.62,1).translate(x,at(x,z),z),'#b2a581','stone');
    }
    // Line the entire cut with a continuous rock shell. The upper rim
    // overlaps the plateau so the sky cannot leak through the back wall.
    const shell=new T.PlaneGeometry(1,1,60,8),p=shell.attributes.position;
    for(let i=0;i<=60;i++){
      const a=clamp((i-12)/36,0,1)*Math.PI;
      const side=Math.max(12-i,i-48,0)/12;
      for(let j=0;j<=8;j++){
        const t=j/8, r=1.03-.115*Math.sin(t*Math.PI)+.027*Math.sin(i*1.35+t*3);
        const x=2.85-2.68*Math.cos(a)*r,z=-5.25-2.5*Math.sin(a)*r+side*3.54;
        p.setXYZ(i+j*61,x,1.76+(2*tier+.63-(2*tier+.34)*smooth(.68,1,side))*(1-t),z);
      }
    }
    shell.computeVertexNormals();
    rocks.push(fac(shell,(x,y,z)=>new T.Color('#352943').lerp(new T.Color('#75607b'),smooth(2,6,y))
      .multiplyScalar(.73+.15*Math.sin(5*y+z)+.11*Math.cos(8*x+z)),96));
    for(let i=0;i<38;i++){
      const a=i*Math.PI/19,x=2.85+2.52*Math.cos(a),z=-5.25+2.33*Math.sin(a);
      if(z>-3.85 && x>1 && x<3.12) continue;
      const h=.55+hash(i,31)*.72;
      rocks.push(fac(stoneForm(.61,811+i,false).scale(1,h*1.8,1).translate(x,2+h*.37,z),i%2?'#74617a':'#534964',i));
    }
    for(const sign of [-1,1]) for(let i=0;i<6;i++){
      const x=2+sign*(1.22+.14*i),z=-1.85-.24*i;
      rocks.push(fac(stoneForm(.52,740+i,false).scale(1,1.3,1).translate(x,2.02,z),'#594662',i));
    }
    for(let i=0;i<64;i++){
      const x=.3+hash(i,8)*5.1,z=-7.55+hash(i,9)*5.58;
      if(chamber(x,z)<.94) continue;
      const r=.18+.35*hash(i,52);
      rocks.push(fac(stoneForm(r,360+i,false).scale(1.3,1.23,1).translate(x,1.98,z),'#503f62',i));
    }
    islandMix(rocks,'stone',interior);
    for(let i=0;i<14;i++){
      const a=i*2.4,x=2.85+1.93*Math.cos(a),z=-5.25+1.71*Math.sin(a);
      if(z>-4.3 && x<3.28) continue;
      const gem=new T.Mesh(new T.OctahedronGeometry(.17),islandTint('gemstone',{color:'#6cedfc',emissive:0x16859e}));
      gem.scale.y=1.6+hash(i,43);gem.position.set(x,2.19,z);interior.add(gem);
    }
    const glow=new T.PointLight(0x7aeaff,.85,5);glow.position.set(3,3.55,-5.3);interior.add(glow);
    interior.visible=false;
    if(discovery){
      // The cliff itself frames a shaded recess. Keep the mouth visible
      // from the far bank, without a separate arch or exterior gem markers.
      const recess=new T.PlaneGeometry(2.94,3.04,12,12);
      const points=recess.attributes.position;
      const shades=[];
      for(let i=0;i<points.count;i++){
        const light=smooth(.2,1.6,Math.hypot(points.getX(i),points.getY(i)));
        const c=new T.Color('#302333').lerp(new T.Color('#815540'),light*.73);
        shades.push(c.r,c.g,c.b);
      }
      recess.setAttribute('color',new T.Float32BufferAttribute(shades,3));
      mouth=new T.Mesh(recess,islandTint('stone',{vertexColors:true}));
      mouth.position.set(2,2.46,-3.18);scene.add(mouth);
    }
    const impacts=falls.map(f=>({x:f.x,z:front+1.18,radius:f.w+.48}));
    optics=terrainWaterLight(bank,world?world.surface:()=>water,impacts,scene.background,channel,world && world.split);
    const stream=terraceWater(scene,upper,falls,front,channel,width,water,ford,discovery,world,optics);
    clock=stream.tick;
    steps=reduced?null:terrainWakes(scene,()=>water,(z,x)=>bank(x,z)<0 && (ford(x)<.9 || world?.shallows(x,z)>.89)?1:0);
  }
  function install(ground,grass){
    // Instanced roots use world positions and are hidden on cave entry.
    const materials=ground.material.slice();
    if(!grass.geometry.isInstancedBufferGeometry) materials.push(grass.material);
    for(const m of materials){
      const original=m.onBeforeCompile,key=m.customProgramCacheKey();
      m.customProgramCacheKey=()=>key+(discovery?'-portal':'-cave');
      m.onBeforeCompile=sh=>{
        original.call(m,sh);sh.uniforms.uChamber=cut;
        sh.vertexShader='varying vec3 vTerrace;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vTerrace=position;');
        sh.fragmentShader='varying vec3 vTerrace; uniform float uChamber;\n'+sh.fragmentShader.replace('#include <clipping_planes_fragment>',`
          #include <clipping_planes_fragment>
          ${discovery?`
          vec2 arch=(vTerrace.xy-vec2(2.,2.72))/vec2(.99,1.03);
          arch.y=max(0.,arch.y);
          float rim=1.+.046*sin(6.*vTerrace.x+vTerrace.y)+.034*cos(8.*vTerrace.y-vTerrace.x);
          if(length(arch)<rim && vTerrace.y>1.82 && vTerrace.z> -3.72 && vTerrace.z< -1.65) discard;`:''}
          vec2 chamber=(vTerrace.xz-vec2(2.85,-5.25))/vec2(2.68,2.5);
          vec2 throat=abs(vTerrace.xz-vec2(2.,-2.78))/vec2(1.12,1.62);
          if(uChamber>.5 && vTerrace.y>1.99 && (length(chamber)<1. || max(throat.x,throat.y)<1. || (abs(vTerrace.x-mix(2.85,2.,smoothstep(-3.23,-1.7,vTerrace.z)))<mix(2.68,.96,smoothstep(-3.23,-1.7,vTerrace.z)) && vTerrace.z> -5.3 && vTerrace.z< -1.76))) discard;
        `);
      };
    }
  }
  function tick(p,q,time,dt){
    const open=below(p) || (p.y<2.6 && Math.abs(p.x-2)<1 && p.z<-.66);
    if(mouth) mouth.visible=!open;
    cut.value=+open;interior.visible=open;upper.visible=!open;
    if(steps) steps.tick(p,q,dt);
    clock(time,open);
  }
  return {terraces:true,hybrid:true,headwater,bank,field,points,edge,distance,paint,wall,travel,below,passage,floor,dress,install,tick,
    get optics(){return optics;},get mouth(){return mouth;},get interior(){return interior;},get pennant(){return pennant;},sea,water};
}

function terraceWater(scene,upper,falls,front,channel,width,water,ford,discovery,world,optics){
  const bow=(f,t)=>discovery && f===falls[1]?.55*Math.sin(Math.PI*t):0;
  const sheets=[],foam=new T.Color('#d5fff2');
  function ribbon(parent,n,m,sample,kind='source'){
    const fall=kind==='sheet';
    const g=new T.PlaneGeometry(1,1,n,m),p=g.attributes.position;
    const colors=[],alpha=[];
    for(let j=0;j<=m;j++) for(let i=0;i<=n;i++){
      const [x,y,z,c,a]=sample(i/n,j/m);
      p.setXYZ(i+j*(n+1),x,y,z);colors.push(c.r,c.g,c.b);alpha.push(a);
    }
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    g.setAttribute('transmissionMask',new T.Float32BufferAttribute(alpha,1));g.computeVertexNormals();
    const material=islandTint('water',{transparent:true,side:T.DoubleSide,vertexColors:true,depthWrite:false});
    material.onBeforeCompile=sh=>{
      sh.vertexShader='attribute float transmissionMask; varying float vAlpha;\n'+sh.vertexShader
        .replace('#include <begin_vertex>','#include <begin_vertex>\n vAlpha=transmissionMask;');
      sh.fragmentShader='varying float vAlpha;\n'+sh.fragmentShader
        .replace('#include <color_fragment>','#include <color_fragment>\n diffuseColor.a*=vAlpha;');
    };
    const mesh=new T.Mesh(g,material);mesh.receiveShadow=!gfxLow;mesh.renderOrder=fall?2:1;
    material.userData.noSnow=1;
    if(optics) optics.surface(mesh,kind);
    // Falling water scatters light. A mirror finish drew one hard bar along the lip.
    if(fall)material.roughness=Math.max(material.roughness,.46);
    parent.add(mesh);return mesh;
  }
  if(!world) ribbon(scene,132,18,(u,v)=>{
    const x=(u-.5)*17.74,a=v*2-1,w=width(x);
    const c=new T.Color('#086784').lerp(foam,.065+.43*Math.pow(Math.abs(a),4)+.04*Math.sin(3*x+4*a));
    return [x,water,channel(x)+a*(w+.32),c,.55+.37*smooth(.63,1.76,ford(x)+.19*Math.sin(7*a+x))];
  },'river');
  for(const f of falls){
    const top=water+f.h,lip=front-.51,drop=front+1.18;
    if(world && f===falls[0]){
      ribbon(scene,70,42,(u,v)=>{
        const x=-8.57+u*7.69,z=-7.55+(lip+7.55)*v;
        const d=Math.min(world.source(x,z),Math.hypot(x-f.x,Math.max(0,-5-z))-f.w);
        return [x,top,z,new T.Color('#247d93'),.51*(1-smooth(.16,.33,d))];
      });
    }else ribbon(f===falls[1]?upper:scene,14,32,(u,v)=>{
      const z=-6.32+(lip+6.32)*v,a=2*u-1;
      return [f.x+a*(f.w+.21+.12*Math.sin(2*(z-front))),top,z,
        new T.Color('#1987a2').lerp(foam,.44*Math.pow(Math.abs(a),4)),.86];
    });
    ribbon(scene,20,34,(u,v)=>{
      const a=2*u-1,z=front+.49+(channel(f.x)-width(f.x)-.53-front)*v;
      const span=Math.max(.58*f.w+.11*Math.cos(3*z), (f.w+.35)*Math.sqrt(Math.max(0,1-Math.pow((z-front-1.11)/1.02,2))));
      return [f.x+a*(span+.24),water+.002,z,new T.Color('#208ba1').lerp(foam,.4*Math.pow(Math.abs(a),4)+.3*(1-v)),world?.68*(1-smooth(.97,1,v)):.68];
    },'pool');
    const sheet=ribbon(scene,32,28,(u,t)=>{
      const a=2*u-1,x=f.x+a*(f.w-.08+.09*t);
      const c=new T.Color('#4abed8').lerp(foam,.22+.38*hash(Math.round(u*32),11)+.34*smooth(.78,1,t));
      const veil=discovery && f===falls[1]?.43+.46*smooth(.4,.96,Math.abs(a)):.91;
      return [x,top+.018-(f.h+.04)*t*t,lip+(drop-lip)*t+bow(f,t)+.023*Math.sin(21*a),c,veil];
    },'sheet');
    sheets.push(sheet);
  }
  const n=gfxLow?72:216,geo=new T.BufferGeometry(),buf=new T.BufferAttribute(new Float32Array(n*18),3);
  geo.setAttribute('position',buf.setUsage(T.DynamicDrawUsage));
  // Round, soft drops. Bare corners read as splinters in the pool.
  const dot=[0,0,1,0,1,1,0,0,1,1,0,1],round=new Float32Array(n*12),d8=new Uint8Array(32*32*4).fill(255);
  for(let i=0;i<round.length;i++)round[i]=dot[i%12];
  for(let i=0;i<1024;i++)d8[i*4+3]=255*(1-smooth(.45,1,Math.hypot(i%32-15.5,(i>>5)-15.5)/15.5));
  geo.setAttribute('uv',new T.BufferAttribute(round,2));
  const soft=new T.DataTexture(d8,32,32,T.RGBAFormat);soft.magFilter=soft.minFilter=T.LinearFilter;soft.needsUpdate=true;
  const flecks=new T.Mesh(geo,new T.MeshBasicMaterial({map:soft,color:'#e4ffff',side:T.DoubleSide,transparent:true,opacity:.79,depthWrite:false}));
  flecks.frustumCulled=false;flecks.renderOrder=3;scene.add(flecks);
  function tick(time,open){
    if(optics) optics.tick(time);
    sheets[1].material.opacity=open?.12:.94;
    for(let i=0;i<n;i++){
      const f=falls[i%2],a=hash(i,8)*2-1,mode=Math.floor(i/2)%3;
      const t=(hash(i,12)+(reduced?0:time)*(mode===0?.045:1.55/Math.sqrt(f.h)))%1;
      let x,y,z,w,h,d;
      if(mode===0){
        x=t*15.3-7.65;z=channel(x)+a*width(x)*.85;y=water+.018;
        w=.05+.13*hash(i,11);d=.05;h=0;
      }else if(mode===1){
        x=f.x+a*(f.w-.1);y=water+f.h*(1-t*t)+.014;z=front-.45+1.69*t+bow(f,t);
        w=open && f===falls[1]?0:.02;h=-.06-.3*t;d=.05;
      }else{
        x=f.x+a*f.w;z=front+1.12+.55*t;y=water+.036+1.44*t*(1-t)*hash(i,34);
        w=.05+.075*(1-t);h=.11;d=.05;
      }
      const k=i*6;
      buf.setXYZ(k,x-w,y,z);buf.setXYZ(k+1,x+w,y,z);buf.setXYZ(k+2,x+w,y+h,z+d);
      buf.setXYZ(k+3,x-w,y,z);buf.setXYZ(k+4,x+w,y+h,z+d);buf.setXYZ(k+5,x-w,y+h,z+d);
    }
    buf.needsUpdate=true;
  }
  return {tick};
}
