// North-facing valley experiment. All distances below are local to the threshold.
// The walkable grid continues through the throat. A separate cap restores the ridge.
function terrainHollow(cx,front){
  const u=x=>x-cx, d=z=>front-z;
  const room=(x,z)=>Math.hypot((u(x)-.27)/4.15,(d(z)-4.62)/3.62);
  const pool=(x,z)=>Math.hypot((u(x)-1.51)/.94,(d(z)-3.52)/.97);
  const neck=(x,z)=>Math.max(Math.abs(u(x))/1.06, (d(z)-1.94)/.78);
  const edge=(x,z)=>Math.min(neck(x,z),room(x,z));
  const inside=(x,z)=>d(z)>0 && edge(x,z)<1.02;
  const approach=(x,z)=>d(z)>-.99 && d(z)<.15 && Math.abs(u(x))<1.46;
  // The climb is the only link between valley and summit. Both height grids
  // use the island's quarter-metre diagonal, including where they meet.
  const top=terrainField(-4.5,-16,66,56,.25,()=>0);
  const ramp=(x,z)=>(z<=-2.25 && z>=-10.95 && Math.abs(x-9.5)<.93) ||
    (x>7.5 && x<9.5 && Math.abs(z+10)<.74);
  const summit=(x,z)=>Math.hypot((u(x)-.27)/3.94,(d(z)-4.62)/3.23);
  const upper=(x,z)=>summit(x,z)<.94 ||
    (x>4.1 && x<9.5 && Math.abs(z+10)<1.02) ||
    (Math.abs(x-9.5)<1.08 && z<=-3 && z> -11.02);
  const onTop=v=>upper(v.x,v.z) && Math.abs(v.y-top.at(v.x,v.z))<.24;
  const below=v=>inside(v.x,v.z) && !onTop(v);
  function traverse(v,x,z){
    const from=onTop(v),to=upper(x,z);
    if(!from && !to){
      if(z< -3 && x>7.3 && x<11.95 && z> -13.6 && top.at(x,z)>1.08) return NaN;
      return null;
    }
    if(!from && below(v)) return null;
    if(from && to) return top.at(x,z);
    if(Math.abs(x-9.5)<1.09 && Math.abs(z+3)<.24 && Math.abs(v.z+3)<.24)
      return to?top.at(x,z):null;
    return NaN;
  }
  function mountain(x,z,y){
    // Ease up the eastern shoulder, then follow the contour west to the crest.
    const blend=smooth(-4.5,-2.86,x)*(1-smooth(10.68,12,x))*smooth(-16,-14,z);
    const climb=smooth(2.85,10,-z);
    const west=1-smooth(6,8.35,x);
    const height=4.88+1.63*(1-smooth(1.7,9.5,x))+.12*Math.sin(z*1.7+x*.91);
    const amount=blend*((1-west)*climb+west*smooth(5.65,7.77,-z));
    const surface=y+(height-y)*amount;
    if(z>=-16) top.values[Math.round((z+16)*4)*(top.nx+1)+Math.round((x+4.5)*4)]=surface;
    return carve(x,z,surface);
  }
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
    // Cover the carved triangles with an independently pickable upper surface.
    const geo=new T.PlaneGeometry(16.5,14,top.nx,top.nz).rotateX(-Math.PI/2);
    const pos=geo.attributes.position,colors=[],ix=geo.index.array,faces=[];
    const paint=new T.Color(),soil=new T.Color('#e6b76d');
    for(let i=0;i<pos.count;i++){
      const x=top.x0+i%(top.nx+1)*top.step,z=top.z0+Math.floor(i/(top.nx+1))*top.step;
      pos.setXYZ(i,x,top.values[i]+.009,z);
      const path=segD(x,z,1.86,-9.6,9.5,-10);
      paint.set('#8bc550').lerp(soil,1-smooth(.39,.89,path))
        .multiplyScalar(.86+.09*Math.sin(x*2+z)+.18*hash(i,55));
      colors.push(paint.r,paint.g,paint.b);
    }
    // Keep both triangles of each boundary cell, including the front row.
    for(let i=0;i<ix.length;i+=6){
      const x=pos.getX(ix[i]),z=pos.getZ(ix[i]);
      if(z<=-6.75 && z>=-15.5 && x>=-4 && x<8.25)
        for(let j=0;j<6;j++) faces.push(ix[i+j]);
    }
    geo.setIndex(faces);geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals();
    const roof=new T.Mesh(geo,islandTint('grass',{vertexColors:true}));scene.add(roof);
    roof.castShadow=roof.receiveShadow=!gfxLow;
    // Split the grass lip with a gap where the approach reaches the summit.
    for(let i=0;i<52;i++){
      const a=i*Math.PI/26,x=.27+3.99*Math.cos(a),z=4.62+3.38*Math.sin(a);
      if(x>2.65 && Math.abs(front-z+10)<1.36) continue;
      const h=top.at(cx+x,front-z),r=.22+.26*hash(i,32);
      rock(lid,x,h-.05,z,r,.79*r,r*1.2,i%3?'#a4816c':'#896652');
      if(i%3===0) rock(lid,x,h+r*.55,z,r*.82,.095,r,'#92ba47','grass');
    }
    for(let i=0;i<76;i++){
      const a=i*2.4,r=.42+.42*hash(i,33),x=.27+3.8*r*Math.cos(a),z=4.62+3.16*r*Math.sin(a);
      if(x>-.6 && Math.abs(z-4.4)<.94) continue;
      const h=top.at(cx+x,front-z);
      for(let j=0;j<3;j++)
        add(lid,new T.ConeGeometry(.056,.18+.14*hash(i,j),4).rotateZ(j*.45-.45)
          .translate(cx+x+.06*j,h+.084,front-z),'#589940','grass');
      if(i%3===1) rock(lid,x,h+.19,z,.086,.07,.085,i%2?'#fff5b4':'#ffd36a','petal');
    }
    // A small pennant marks the point directly over the crystal trail.
    const flagY=top.at(cx,-10.65);
    add(lid,new T.CylinderGeometry(.047,.064,1.94,8).translate(cx,flagY+.96,-10.65),'#885334','wood');
    add(lid,new T.SphereGeometry(.09,8,6).translate(cx,flagY+1.94,-10.65),'#f8bb43','brass');
    const pennant=new T.PlaneGeometry(1,1,16,1),cloth=pennant.attributes.position;
    for(let i=0;i<cloth.count;i++){
      const t=cloth.getX(i)+.5;
      cloth.setXYZ(i,cx+.85*t,flagY+1.53+cloth.getY(i)*.56*(1-t)+.053*Math.sin(t*5),
        -10.65+.08*Math.sin(t*6));
    }
    add(lid,pennant,'#f25931','cloth');
    add(lid,new T.BoxGeometry(.115,.54,.04).translate(cx+.067,flagY+1.55,-10.62),'#ffcd55','cloth');
    // Seal the front edge to the lintel without cutting into the walkway.
    // The full skirt fades with the roof, leaving the passage clear inside.
    const skirt=new T.PlaneGeometry(8,1,32,1),rim=skirt.attributes.position;
    for(let i=0;i<rim.count;i++){
      const x=2+rim.getX(i);
      rim.setXYZ(i,x,rim.getY(i)>0?top.at(x,-6.5)+.01:2.87,-6.5);
    }
    add(lid,skirt,'#92624b');
    for(let i=-4;i<=4;i++){
      const x=i*.86;
      rock(lid,x,3.54,.95,.89,.73,.68,i%2?'#966b52':'#a77b54');
      rock(lid,x,4.01,1.08,.72,.24,.63,i%2?'#90b549':'#85ab43','grass');
    }
    rock(lid,.08,3.38,.67,1.93,.62,.94,'#826153');
    for(const sign of [-1,1]){
      for(let j=0;j<3;j++)
        rock(walls,sign*1.52,.85+j*.76,.69,.52,.65,.82,['#604956','#785767','#936e58'][j]);
      for(let j=0;j<4;j++)
        rock(walls,sign*1.14,.73+j*.19,1.58,.26,.45,.53,'#56475e');
    }
    for(let i=0;i<40;i++){
      const angle=i*Math.PI*2/40, x=.27+4.29*Math.cos(angle),z=4.62+3.76*Math.sin(angle);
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
      const angle=i*2.39,x=.27+3.65*Math.cos(angle),z=4.62+3.08*Math.sin(angle);
      if(z<2.22 || x>.51 && z<4.7) continue;
      const r=.055+.21*hash(i,46);
      rock(walls,x,.37,z,r,.79*r,r*1.14,i%3?'#443954':'#58627c');
    }
    for(let i=0;i<18;i++){
      const a=i*Math.PI/9;
      rock(walls,1.51+.96*Math.cos(a),.34,3.52+.99*Math.sin(a),.15,.095,.15,'#508590');
    }
    for(const [x,z] of [[-.83,.37],[-3.13,4.15],[2.82,6.52],[-1.32,7.29],[3.57,3.42],[-2.25,2.7],[.37,7.66]]){
      for(let i=-1;i<=1;i++){
        const h=(i===0?.73:.45)*(z<1?.56:1);
        add(gems,new T.OctahedronGeometry(1).scale(.115,h,.13).rotateZ(-i*.37)
          .translate(cx+x+i*.15,at(cx+x,front-z)+.07,front-z),'#62f9ed','gemstone');
      }
    }
    islandMix(walls,'stone',scene);
    const crystals=islandMix(gems,'gemstone',scene);
    crystals.material=islandTint('gemstone',{vertexColors:true,emissive:0x146e78});
    const trim=islandMix(lid,'stone',scene);
    const cover=[roof,trim].map(mesh=>{
      const solid=mesh.material,fade=solid.clone();
      fade.onBeforeCompile=solid.onBeforeCompile;fade.customProgramCacheKey=solid.customProgramCacheKey;
      fade.transparent=true;fade.depthWrite=false;
      return {mesh,solid,fade};
    });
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
      const target=below(p)?1:approach(p.x,p.z)?smooth(-.81,-.12,d(p.z))*(1-smooth(.87,1.4,Math.abs(u(p.x)))):0;
      open+=(target-open)*(reduced?1:1-Math.exp(-dt*11));
      if(Math.abs(target-open)<.005) open=target;
      for(const {mesh,solid,fade} of cover){
        mesh.visible=open<1;mesh.material=open===0?solid:fade;fade.opacity=1-open;
      }
      light.intensity=open*2.35;
    }
    return {tick,shade,roof,pond,crystals};
  }
  return {top,onTop,below,ramp,traverse,mountain,inside,approach,edge,pool,carve,travel,build};
}
