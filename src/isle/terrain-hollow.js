// North-facing valley experiment. All distances below are local to the threshold.
// The walkable grid continues through the throat. A separate cap restores the ridge.
function terrainHollow(cx,front){
  const u=x=>x-cx, d=z=>front-z;
  const room=(x,z)=>Math.hypot((u(x)-.27)/2.86,(d(z)-3.46)/2.38);
  const pool=(x,z)=>Math.hypot((u(x)-1.51)/.94,(d(z)-3.52)/.97);
  const neck=(x,z)=>Math.max(Math.abs(u(x))/1.06, (d(z)-1.6)/.65);
  const edge=(x,z)=>Math.min(neck(x,z),room(x,z));
  const inside=(x,z)=>d(z)>0 && edge(x,z)<1.02;
  const approach=(x,z)=>d(z)>-.99 && d(z)<.15 && Math.abs(u(x))<1.46;
  function travel(v,x,z){
    // Crossing the mountain boundary is only possible through the mouth.
    if(!inside(v.x,v.z) && !inside(x,z)) return null;
    if(!inside(v.x,v.z) && !approach(v.x,v.z)) return NaN;
    if(!inside(x,z)) return approach(x,z) ? null : NaN;
    return edge(x,z)<.86 && pool(x,z)>1.09;
  }
  function carve(x,z,y){
    if(d(z)<-.1 || edge(x,z)>1.32) return y;
    const floor=.72-.36*smooth(0,2.7,d(z))+.035*Math.sin(x*3+z)
      -.49*(1-smooth(.62,1.05,pool(x,z)));
    return y+(floor-y)*smooth(-.1,.38,d(z))*(1-smooth(.97,1.32,edge(x,z)));
  }
  function build(scene,at){
    const walls=[],lid=[],gems=[];
    function add(list,g,color,kind='stone'){
      list.push(fac(g,color,812+list.length));islandTag(list,list.length-1,kind);
    }
    function rock(list,x,y,z,w,h,b,color,kind){
      add(list,stoneForm(1,831+list.length,false).scale(w,h,b).translate(cx+x,y,front-z),color,kind);
    }
    // Overlapping slate slabs, with a continuous moss crown above the entrance.
    for(let i=0;i<8;i++){
      const depth=.97+i*.77, width=i===0?1.69:3.58;
      rock(lid,.22,3.54,depth,width,.81,1.15,'#79605b');
      rock(lid,.22,4.03,depth,width,.48,1.12,'#8eaf4c','grass');
    }
    for(const sign of [-1,1]){
      for(let j=0;j<3;j++)
        rock(walls,sign*1.52,.85+j*.76,.69,.52,.65,.82,['#604956','#785767','#936e58'][j]);
      for(let j=0;j<4;j++)
        rock(walls,sign*1.14,.73+j*.19,1.58,.26,.45,.53,'#56475e');
    }
    for(let i=0;i<26;i++){
      const angle=i*Math.PI*2/26, x=.27+2.94*Math.cos(angle),z=3.46+2.47*Math.sin(angle);
      if(z<1.98 && Math.abs(x)<1.42) continue;
      const h=z<2.1?.53:.87+.36*hash(i,6);
      for(let j=0;j<3;j++)
        rock(walls,x+.16*Math.sin(i+j*4),.45+j*h,z+.19*hash(i,8+j),.47+.31*hash(i,j),h*(.69+.28*hash(i,j+1)),.58,['#393552','#524566','#776077'][j]);
      if(z>3.9){
        rock(walls,x,2.7+.21*Math.sin(i*4),z,.92,.44,.84,'#403651');
        const len=.31+.76*hash(i,6);
        add(walls,new T.ConeGeometry(.16,len,6).rotateX(Math.PI)
          .translate(cx+x*.86,2.75-len*.5,front-z+.36),'#695772');
      }
    }
    // A trail of warm pebbles turns behind the water.
    for(let i=0;i<11;i++){
      const x=-1.98+Math.min(i,5)*.37+.09*Math.sin(i*7), z=-.57+.068*i+.28*Math.max(0,i-5);
      rock(walls,x,at(cx+x,front-z)+.015,z,.21,.048,.15,i%2?'#d59d68':'#edd29b');
    }
    for(let i=0;i<31;i++){
      const angle=i*2.39,x=.27+2.42*Math.cos(angle),z=3.46+1.93*Math.sin(angle);
      if(z<2.22 || x>.51 && z<4.7) continue;
      const r=.055+.21*hash(i,46);
      rock(walls,x,.37,z,r,.79*r,r*1.14,i%3?'#443954':'#58627c');
    }
    for(let i=0;i<18;i++){
      const a=i*Math.PI/9;
      rock(walls,1.51+.96*Math.cos(a),.34,3.52+.99*Math.sin(a),.15,.095,.15,'#508590');
    }
    for(const [x,z] of [[-.83,.37],[-1.88,3.36],[1.84,4.83],[-.96,5.08],[2.46,2.55]]){
      for(let i=-1;i<=1;i++){
        const h=(i===0?.73:.45)*(z<1?.56:1);
        add(gems,new T.OctahedronGeometry(1).scale(.115,h,.13).rotateZ(-i*.37)
          .translate(cx+x+i*.15,at(cx+x,front-z)+.07,front-z),'#62f9ed','gemstone');
      }
    }
    islandMix(walls,'stone',scene);
    const crystals=islandMix(gems,'gemstone',scene);
    crystals.material=islandTint('gemstone',{vertexColors:true,emissive:0x146e78});
    const roof=islandMix(lid,'stone',scene),solid=roof.material,fade=solid.clone();
    fade.onBeforeCompile=solid.onBeforeCompile;fade.customProgramCacheKey=solid.customProgramCacheKey;
    fade.transparent=true;fade.depthWrite=false;
    const pond=new T.Mesh(new T.CircleGeometry(1,44).rotateX(-Math.PI/2).scale(.95,1,.98),
      islandTint('water',{color:'#1096aa',transparent:true,opacity:.81}));
    pond.position.set(cx+1.51,.279,front-3.52);scene.add(pond);
    const light=new T.PointLight(0x61edff,0,4.7,2);
    light.position.set(cx+.63,1.7,front-3.68);
    if(!gfxLow) scene.add(light);
    let open=0;
    const dusk=new T.Color('#211c3e'),blue=new T.Color('#a9c8ff');
    function shade(p,cam,light,fill,rain){
      const amount= open*smooth(-.04,2.5,d(p.z));
      const daylight=rain ? .47:1.22;
      light.intensity=daylight*(1-.83*amount);
      fill.intensity=(rain ? .96:.87)*(1-.36*amount);
      fill.color.set(rain?'#c2dbfe':'#fffaff').lerp(blue,amount);
      scene.fog.color.set(rain?'#a1c0cc':'#d4efeb').lerp(dusk,amount);
      scene.background.copy(scene.fog.color);
      const distance=cam.position.distanceTo(p);
      scene.fog.near+=(distance+.6-scene.fog.near)*amount;
      scene.fog.far+=(distance+5.25-scene.fog.far)*amount;
    }
    function tick(p,dt){
      const target=inside(p.x,p.z)?1:approach(p.x,p.z)?smooth(-.81,-.12,d(p.z))*(1-smooth(.87,1.4,Math.abs(u(p.x)))):0;
      open+=(target-open)*(reduced?1:1-Math.exp(-dt*11));
      if(Math.abs(target-open)<.005) open=target;
      roof.visible=open<1;roof.material=open===0?solid:fade;fade.opacity=1-open;
      light.intensity=open*2.35;
    }
    return {tick,shade,roof,pond,crystals};
  }
  return {inside,approach,edge,pool,carve,travel,build};
}
