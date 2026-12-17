/* A continuous walk across the river, lake shelf, high bridge and dry gorge.
   All Y coordinates use ocean level as zero, including the two inland basins. */
function terrainValley(params){
  const cx=-10,base=2.38,span=terrainBridge(base),ledge={x:cx-3.85,z:3,end:cx-.92};
  const cave=terrainHollow(1.86,-5.42);
  const lakeY=.43,lx=9,lz=4.5;
  // Keep the walkable western shelf broad. Vary the opposite shore and
  // carry its outline through the bed, reeds, gravel and depth guard.
  function shore(a){
    return 1+smooth(-.7,.7,Math.cos(a))*(.13*Math.sin(3*a+.4)+.065*Math.cos(5*a));
  }
  function radius(x,z){
    const u=(x-lx)/4,v=(z-lz)/3.48;
    return Math.hypot(u,v)/shore(Math.atan2(v,u));
  }
  const wall=(x,z)=>Math.abs(x-cx)-3.08-.18*Math.sin(z*1.35);
  const end=z=>1-smooth(4.6,8.65,z);
  function shape(x,z,y){
    if(z< -2 && x>=-4.5 && x<=12) return cave.mountain(x,z,y);
    const r=radius(x,z);
    if(r<1.17){
      const bed=-1.42+1.73*smooth(.37,.68,r)+.23*smooth(.91,1.08,r);
      return bed+(y-bed)*smooth(1,1.17,r);
    }
    const a=Math.abs(x-cx);
    const ridge=(1-smooth(5.5,7.55,a))*(1-smooth(3.2,7.8,Math.abs(z)));
    const plateau=y+(base-y)*ridge;
    const floor=-2.7+.12*Math.sin(z*1.3)+.08*Math.sin(x*1.4);
    const cut=(1-smooth(-.86,.48,wall(x,z)))*smooth(-7.1,-4.9,z)*end(z);
    return plateau+(floor-plateau)*cut;
  }
  // The cutouts terminate under dry land. A separate local sheet fills the lake.
  function sea(){
    // Match the land grid and its diagonal so the ocean stays underneath
    // the foreground bank even when the camera is inside a deep hollow.
    const geo=new T.PlaneGeometry(44,44,field.nx,field.nz).rotateX(-Math.PI/2);
    const pos=geo.attributes.position,ix=geo.index.array,out=[];
    for(let i=0;i<ix.length;i+=3){
      const x=(pos.getX(ix[i])+pos.getX(ix[i+1])+pos.getX(ix[i+2]))/3;
      const z=(pos.getZ(ix[i])+pos.getZ(ix[i+1])+pos.getZ(ix[i+2]))/3;
      // Only retain ocean triangles in contact with the coast or river
      // mouth. An inland surface can otherwise occlude a cutaway camera.
      if(terrainEdge(x,z)<-2 && !(z>12 && Math.abs(x)<6)) continue;
      out.push(ix[i],ix[i+1],ix[i+2]);
    }
    // Stretch just the outer skirt to the horizon.
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i),z=pos.getZ(i);
      if(Math.abs(x)>21.9) pos.setX(i,Math.sign(x)*100);
      if(Math.abs(z)>21.9) pos.setZ(i,Math.sign(z)*100);
    }
    geo.setIndex(out);return geo;
  }
  const route=[[-.6,-.7],[-.87,3],[3.75,3],[6.36,3],[5.84,4.5],[6.42,6.1],[6,8.94],
    [4,9],[-3.4,9],[-4.3,5],[-4.32,0],[-15.72,0],[-15.72,1.8],[-14.2,5],
    [-13.84,8],[-13.84,8.84],[-10,9.14],[-10,5],[-10,0],[-10,-3.45]];
  const mountainRoute=[[-.32,-3.35],[-.32,-4.92],[1.86,-4.92],[1.86,-9.6],
    [-.42,-10.65],[1.86,-12.1],[1.86,-9.6],[1.86,-4.92],[-.32,-4.92],[-.32,-3.35],
    [-.87,3],[4,3],[6,1],[9.5,-2.5],[9.5,-10],[1.86,-9.6]];
  const points=(params.get('start')==='mountain'?mountainRoute:route).map(([x,z])=>new T.Vector3(x,0,z));
  function distance(x,z){
    let d=Infinity;
    for(let i=1;i<route.length;i++){
      if(i===11 && Math.abs(x-cx)<3) continue;
      d=Math.min(d,segD(x,z,...route[i-1],...route[i]));
    }
    return Math.min(d,segD(x,z,4,3,6,1),segD(x,z,6,1,9.5,-2.5));
  }
  const config=new URLSearchParams('crossing=mixed');
  config.set('side',params.get('side')||'north');
  const basin=terrainRiver(config,shape),{field,river,clear}=basin;
  const local=new T.Vector3();
  const above=v=>span.above(local.copy(v).setX(v.x-cx));
  const inside=(x,z)=>Math.abs(x-cx)<=span.end && Math.abs(z)<=span.rail;
  const blocked=(x,z)=> (wall(x,z)>-.92 && wall(x,z)<.57 && z<8.45 && z>-7.1) ||
    (Math.abs(x-cx)<3.7 && z< -4.65 && z> -7.2);
  let equipped=false;
  const deep=(x,z)=>radius(x,z)<.69;
  function travel(v,x,z){
    const upper=cave.traverse(v,x,z);
    if(upper!==null) return upper;
    const passage=cave.travel(v,x,z);
    if(passage!==null) return passage===true ? field.at(x,z) : NaN;
    if(above(v)){
      if(Math.abs(z)>span.rail) return NaN;
      return inside(x,z)?span.height(x-cx):field.at(x,z);
    }
    if(inside(x,z) && Math.abs(v.x-cx)>span.end && Math.abs(v.z)<=span.rail)
      return span.height(x-cx);
    if(Math.abs(x-cx)<=span.end && Math.abs(x-cx)>2.35 && Math.abs(z)<1.36) return NaN;
    if(blocked(x,z) || (!equipped && deep(x,z)) || !clear(v.x,v.z,x,z)) return NaN;
    if(equipped && radius(x,z)<1) return Math.max(lakeY-.08,field.at(x,z));
    return river.surface(x,z);
  }
  const start=params.get('start');
  function spawn(p){
    const spot={summit:[1.86,-9.6],climb:[9.5,-2.5],mountain:[-.32,-3.35],cave:[-.32,-3.35],mouth:[1.86,-4.96],hollow:[1.86,-8.7],falls:[.18,-4.75],ramp:[cx,5.08],lake:[4.85,3],depth:[cx,-2.1],ridge:[cx+5.68,0],jump:[ledge.x,ledge.z]}[start];
    if(spot) p.set(spot[0],start==='summit'?cave.top.at(...spot):field.at(...spot),spot[1]);
  }
  function dress(piece,place){
    for(const side of [-1,1]) for(let i=0;i<28;i++){
      const z=-5.15+i*.48;
      if(Math.abs(z)<1.36 || (side<0 && Math.abs(z-ledge.z)<1)) continue;
      const x=cx+side*(3.08+.18*Math.sin(z*1.35)),lo=field.at(x-side,z),hi=field.at(x+side*.55,z);
      if(hi-lo<.44) continue;
      for(let j=0;j<4;j++){
        const h=(hi-lo)/4;
        piece(stoneForm(.51,140+i*4+j,false).scale(.94,h*1.49,1.21)
          .translate(x-side*.1,lo+(j+.53)*h,z),['#795446','#935c45','#b57751','#cc9565'][j],'stone');
      }
      piece(stoneForm(.24,811+i,false).translate(x+side*.53,hi,z),'#b28763','stone');
    }
    for(const [x,z] of [[-15,-4],[-14.7,-2.5],[-16,3],[-15.7,5],[-5.7,4.5],[-5.5,-3],[-8,10],[-7,11],[11,-1],[13,1],[14,5],[11,9],[8,10]]){
      const tree=propTree('pine',Math.floor(600+x*2+z),1);
      tree.scale.setScalar(.68+.33*hash(x,z));place(tree,x,z,.55);
    }
    // Trail markers continue around the turn above the eastern climb.
    for(const [x,z] of [[7.68,-2.18],[10.45,-4.3],[8.49,-7.3],[10.39,-10.64]]){
      const y=field.at(x,z);
      for(let j=0;j<3;j++) piece(stoneForm(.29-.055*j,962+j,false)
        .scale(1,.52,1).translate(x,y+.09+j*.205,z),j===2?'#f2ba57':'#9a7354','stone');
    }
    // Three cairns lead back up the walkable gradient.
    for(const [x,z] of [[-11.4,5],[-11.4,7],[-11.4,8.85]]){
      for(let k=0;k<3;k++) piece(stoneForm(.31-k*.063,444+k,false).scale(1,.51,1)
        .translate(x,field.at(x,z)+.1+k*.22,z),k===2?'#f2ba57':'#af9073','stone');
    }
    for(let i=0;i<80;i++){
      const a=i*2.4,r=shore(a)*(.7+.28*hash(i,6)),x=lx+4*r*Math.cos(a),z=lz+3.48*r*Math.sin(a);
      piece(stoneForm(.05+.09*hash(i,7),450+i,true).scale(1,.54,1).translate(x,field.at(x,z),z),
        i%2?'#8f8271':'#c4ab80','stone');
    }
    for(let i=0;i<17;i++){
      const a=i*.32-2.2,x=lx+4.24*shore(a)*Math.cos(a),z=lz+3.75*shore(a)*Math.sin(a);
      for(let j=0;j<5;j++) piece(new T.ConeGeometry(.052,.51+.29*hash(i,j),5)
        .rotateZ(.35-.17*j).translate(x+j*.065,field.at(x,z)+.23,z),'#548846','grass');
    }
  }
  function build(scene){
    const chamber=cave.build(scene,field.at);
    const high=span.build(scene);high.mesh.position.x=cx;
    const geo=new T.CircleGeometry(1,80,0,Math.PI*2).rotateX(-Math.PI/2).scale(4.95,1,4.35);
    const water=new T.Mesh(geo,islandTint('water',{color:'#258896',transparent:true,opacity:.57}));
    water.position.set(lx,lakeY,lz);water.receiveShadow=true;scene.add(water);
    // The shallow shelf shows through the same surface as the dark lake bed.
    const wakes=reduced?null:terrainWakes(scene,()=>lakeY,(z,x)=>radius(x,z)<1?1:0);
    const treasure=document.createElement('div');
    treasure.id='valleyGems';treasure.setAttribute('role','status');
    document.body.appendChild(treasure);
    const pearls=[];
    let collected=0;
    function tally(){
      treasure.textContent='◆  '+collected+' / 4';
      treasure.setAttribute('aria-label',collected+' av 4 sjökristaller');
    }
    tally();
    for(const [x,z] of [[6.36,3],[5.84,4.5],[6.42,6.1],[9,4.5]]){
      const pearl=new T.Mesh(new T.OctahedronGeometry(.2),islandTint('gemstone',{color:'#ffc13a',emissive:0x9a4105}));
      pearl.position.set(x,lakeY+.26,z);scene.add(pearl);pearls.push(pearl);
    }
    const rings=terrainSwimRings(scene);
    function tick(p,q,cam,t,dt){
      chamber.tick(p,dt);
      high.reveal(local.copy(p).setX(p.x-cx),cam,dt);
      if(wakes) wakes.tick(p,q,dt);
      for(let i=0;i<2;i++){
        const v=i?q:p;
        rings[i].visible=equipped && radius(v.x,v.z)<.97;
        const bob=reduced?0:.026*Math.sin(3*t+i);
        rings[i].position.set(v.x,lakeY+.13+bob,v.z);
        if(!i && rings[i].visible){
          const buoyancy=1-smooth(.62,.95,radius(v.x,v.z));
          pb.position.y=bob-.33*buoyancy;
          for(const limb of limbs) if(!limb.arm) limb.g.rotation.x=-.76*buoyancy;
        }
      }
      for(const m of pearls){
        if(!m.visible) continue;
        if(!reduced){m.rotation.y=t*1.7;m.position.y=lakeY+.29+.045*Math.sin(t*3+m.position.z);}
        if(Math.hypot(p.x-m.position.x,p.z-m.position.z)<.57){
          m.visible=false;collected++;tally();
        }
      }
    }
    return {chamber,high,tick,pearls,rings,water};
  }
  function toggle(p,q){
    if(equipped && (deep(p.x,p.z)||deep(q.x,q.z))) return true;
    equipped=!equipped;return equipped;
  }
  const valley={cave,sea,spawn,travel,above,inside,radius,blocked,dress,build,toggle,cx,span,lakeY};
  return {...basin,points,distance,valley,ledge,face:blocked};
}

// Both water studies use the same visible swimming gear.
function terrainSwimRings(scene){
  return [.46,.39].map(r=>{
    const g=new T.TorusGeometry(r,.135,9,32).rotateX(-Math.PI/2);
    const pos=g.attributes.position,colors=[],c=new T.Color();
    for(let j=0;j<pos.count;j++){
      const a=Math.atan2(pos.getZ(j),pos.getX(j));
      c.set(Math.cos(4*a)>.66?'#fff5ce':'#ff6826');
      colors.push(c.r,c.g,c.b);
    }
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    const ring=new T.Mesh(g,islandTint('cloth',{vertexColors:true}));
    ring.visible=false;scene.add(ring);return ring;
  });
}
