// One conversion at the authoring boundary. Water recesses and small surface
// detail stay in world units. The river plain is local map level zero.
function terrainLevelY(level){return .75*level;}

// The brush runs along a centreline in plan view. Neither axis has to
// increase monotonically. Use a single distance query for soil and travel.
function terrainChannel(knots){
  const curve=new T.CatmullRomCurve3(knots.map(([x,z])=>new T.Vector3(x,0,z)));
  const line=curve.getSpacedPoints(104);
  const pieces=line.slice(1).map((v,i)=>{
    const a=line[i],dx=v.x-a.x,dz=v.z-a.z;
    return {x:a.x,z:a.z,dx,dz,inv:1/(dx*dx+dz*dz)};
  });
  const width=(x,z)=>1.87+smooth(1.45,3.8,Math.abs(x))*(.21*Math.sin(.93*x+.66*z)+.12*Math.cos(1.4*z));
  function bank(x,z){
    let best=Infinity;
    for(const s of pieces){
      const u=x-s.x,v=z-s.z;
      const t=clamp((u*s.dx+v*s.dz)*s.inv,0,1);
      const a=u-t*s.dx,b=v-t*s.dz;
      best=Math.min(best,a*a+b*b);
    }
    return Math.sqrt(best)-width(x,z);
  }
  function along(t,offset,out){
    const j=Math.min(pieces.length-1,Math.floor(t*pieces.length)),s=pieces[j];
    const l=offset*Math.sqrt(s.inv),a=t*pieces.length-j;
    return out.set(s.x+s.dx*a-s.dz*l,0,s.z+s.dz*a+s.dx*l);
  }
  return {bank,along,line};
}

// Use local differences so that raising an entire reach preserves its rule.
function terrainCanWade(bankY,surfaceY,bedY){
  return bankY-surfaceY<=.12 && surfaceY-bedY<=.2;
}

function terrainReach(){
  const rise=terrainLevelY(2),water=-.51;
  const edge=(x,z)=>Math.max(Math.abs(x)-12.8+.28*Math.sin(z),Math.abs(z)-13.5+.34*Math.cos(x));
  const {bank,along,line}=terrainChannel([[-6,16],[-6.9,11],[-5.65,7],[-6.08,4.2],
    [-4.25,1.18],[-1.45,.04],[0,0],[1.45,-.03],[4.62,-1.23],[7.9,.45],[10.45,1.29],[15,-.8]]);
  // Level the short spillway and let the rest of the cliff meander.
  const crest=-7.16,upper=rise-.065,footZ=crest+.94;
  const lip=x=>{
    const natural=-6.58+.32*Math.sin(x*1.64)*smooth(1.2,2.4,Math.abs(x-1.6));
    return crest+.44+(natural-crest-.44)*smooth(.85,1.7,Math.abs(x-6.55));
  };
  const hill=(x,z)=>Math.min(lip(x)-z,x+.8-.28*Math.cos(z*1.25));
  const center=z=>6.55-.13*Math.sin(z*1.5)*smooth(0,1,Math.max(crest-z,z-footZ));
  const brook=(x,z)=>Math.hypot(x-center(z),Math.max(0,-9.6-z))-.66;
  const wetBank=(x,z)=>z<0 && brook(x,z)<.29;
  const fallY=t=>upper-(upper-water+.025)*smooth(0,1,t);
  const fallZ=t=>crest+(footZ-crest)*t;
  const points=[[0,3.8],[0,-3.23],[1.6,-4.35],[1.6,-9],[3.5,-9.6]].map(([x,z])=>new T.Vector3(x,0,z));
  const distance=(x,z)=>Math.min(segD(x,z,0,4.2,0,-3.23),segD(x,z,0,-3.23,1.6,-4.35),
    segD(x,z,1.6,-4.35,1.6,-9),segD(x,z,1.6,-9,3.5,-9.6));
  function sample(x,z){
    const d=hill(x,z),side=Math.abs(x-1.6),a=smooth(1,1.8,side);
    let y=rise*((1-a)*smooth(-2,2,d)+a*smooth(-.44,.44,d));
    const noise=.09*Math.sin(x*1.23+z*.75)*smooth(1.25,2.65,distance(x,z))*smooth(.55,1.4,Math.abs(d));
    y+=noise*(z<0?smooth(.2,.6,brook(x,z)):1);
    const b=bank(x,z);
    // A flat grassy shoulder, rolled turf lip and a short exposed bank.
    const turf=.092*(1-smooth(.11,.35,b));
    y=(y+turf)*smooth(-.04,.105,b)-.65*(1-smooth(-.18,.075,b))-.63*(1-smooth(-.68,-.14,b));
    if(z<0){
      const r=brook(x,z),drop=smooth(crest,crest+.88,z);
      // A gently sloped ford, then a deeper pool below the drop.
      const depth=.215*(1-smooth(-.32,.19,r))*(1-drop)+.74*(1-smooth(-.21,.18,r))*drop;
      y-=depth*smooth(-.33,.16,b);
    }
    return y+(-1.36-y)*smooth(-1.22,.58,edge(x,z));
  }
  const field=terrainField(-14,-15,224,240,.125,sample);
  const bridge=terrainBridge(.028),length=2.62;
  let deck,open=false,flow;
  const onDeck=(x,z)=>open && Math.abs(z)<=length && Math.abs(x)<=bridge.rail;
  const deckY=z=>bridge.height(z*bridge.end/length);
  function wall(x,z){
    if(edge(x,z)>-1.45) return true;
    if(bank(x,z)<.31 && !terrainCanWade(0,water,field.at(x,z))) return true;
    if(wetBank(x,z)){
      // Reserve a body radius before the lip even in ankle-deep water.
      if(z>crest-.28 && z<footZ) return true;
      const top=z<=crest;
      if(!terrainCanWade(top?rise:0,top?upper:water,field.at(x,z))) return true;
    }
    const side=Math.abs(x-1.6);
    return side>1 && Math.abs(hill(x,z))<(side<1.84?2.03:.64);
  }
  function travel(v,x,z){
    if(onDeck(x,z)) return onDeck(v.x,v.z) || Math.abs(v.z)>=length ? deckY(z):NaN;
    // If unlocked beside a bridge post, let the player back away.
    if(open && Math.abs(z)<length && Math.abs(x)<1.36 &&
       (onDeck(v.x,v.z) || Math.abs(z)<=Math.abs(v.z) && Math.abs(x)<=Math.abs(v.x))) return NaN;
    return wall(x,z)?NaN:field.at(x,z);
  }
  function paint(c,pos,i,x,z,e,n){
    const b=bank(x,z),d=hill(x,z),y=pos.getY(i);
    const path=(1-smooth(.31,.82,distance(x,z)+.08*Math.sin(z*4)+.065*n))*smooth(3.55,5.25,-z);
    c.set('#75ae40').lerp(new T.Color('#acc74f'),.46+.22*Math.sin(1.34*x+z*.73)+.16*Math.cos(z*1.61-x*.9))
      .lerp(new T.Color('#b57a40'),path).multiplyScalar(.92+.09*n);
    if(b<.37){
      // A darker root line behind a sunlit crest stays visible from upstream.
      c.lerp(new T.Color('#44672b'),.76*(1-smooth(.04,.17,Math.abs(b-.22))));
      c.lerp(new T.Color('#afd94b'),.74*(1-smooth(.025,.105,Math.abs(b-.105))));
      const clay=new T.Color('#df8851').multiplyScalar(.92+.18*n+.09*Math.sin(x*5+z*2));
      c.lerp(clay,1-smooth(.005,.095,b));
      if(b<-.26) c.set('#153e50');
      return b<0?1:0;
    }
    if(z<=crest && brook(x,z)<.19){
      const gravel=smooth(.008,.095,rise-y);
      c.lerp(new T.Color('#af895e').multiplyScalar(.82+.24*n),gravel);
      return gravel>.5?2:0;
    }
    if(z>crest && z<footZ && brook(x,z)<.25){
      c.lerp(new T.Color('#a86e4e').multiplyScalar(.96+.15*n),smooth(.02,.24,rise-y));
      return y<rise-.14?3:0;
    }
    if(z<0 && brook(x,z)<.09){
      c.lerp(new T.Color(y<-.63?'#175370':'#c48455'),1-smooth(-.13,-.008,y));
      return y<-.63?2:1;
    }
    const h=y/rise;
    if(Math.abs(d)<.62 && Math.abs(x-1.6)>1.05){
      const rock=smooth(.008,.1,h)*(1-smooth(.82,.95,h))*smooth(1.04,1.5,Math.abs(x-1.6));
      c.lerp(new T.Color('#bc7248').multiplyScalar(.63+.27*h+.13*Math.sin(x*5+z)+.11*n),rock);
      if(rock>.45) return 3;
    }
    return path>.5?1:0;
  }
  function dress(scene,piece,place){
    deck=bridge.build(scene).mesh;
    deck.rotation.y=-Math.PI/2;deck.scale.x=length/bridge.end;deck.visible=false;
    const trees=[[-1.85,4.95,1.04],[4.5,5.45,1.16],[-.72,9.9,1.06],[2.8,8.2,1.22],
      [-9.65,5.2,1.38],[7.6,4.7,1.2],[-9.5,1.1,1.5],[-10,9,1.15],[-8,-5.7,1.23],[-5.48,-6.8,1.66],[-3.24,-9.8,1.5],
      [-7.3,-10.65,1.24],[3.17,-3.51,1.39],[8.46,-3.88,1.1],[5.3,-11.2,1.16],[9.12,-9,1.31]];
    trees.forEach(([x,z,size],i)=>{
      if(bank(x,z)<.65) return;
      const t=propTree('tree',861+i,1);t.scale.setScalar(size);
      place(t,x,z,.49*size).rotation.y=i*1.41;
    });
    const pose=new T.Object3D();
    for(const [name,coat] of [['flower','petal'],['fern','leaf'],['clover','leaf']]){
      const n=gfxLow?24:gfxLv===2?125:65;
      const m=new T.InstancedMesh(woodlandPlant(name),islandScatterFinish(coat,T.DoubleSide),n);
      m.count=0;m.frustumCulled=false;m.receiveShadow=true;
      for(let i=0;i<5*n && m.count<n;i++){
        const x=hash(i,name.length)*21-10.5,z=hash(i,name.charCodeAt(1))*20-11;
        if(wall(x,z)||wetBank(x,z)||distance(x,z)<1.48 || Math.sin(x*1.38+z*.87)<.1) continue;
        woodlandPlace(m,pose,x,field.at(x,z),z,i*2,.68+.58*hash(i,71));
      }
      scene.add(m);
    }
    // Frame the drop with larger stones, leaving the ford unobstructed.
    for(const side of [-1,1]) for(let i=0;i<3;i++){
      const x=6.55+side*(.66+i*.21),z=crest-.11-.085*i;
      piece(stoneForm(.235-i*.04,431+i+side*7,true).scale(1,.79,1.12).translate(x,field.at(x,z),z),
        i===1?'#9c795c':'#bb9975','stone');
    }
    // Submerged pebbles show the bottom through the same blue water.
    for(let i=0;i<39;i++){
      const z=crest-.36-2.23*hash(i,29),x=center(z)+.98*(hash(i,17)-.5);
      piece(stoneForm(.045+.078*hash(i,27),240+i,true).scale(1.2,.53,1).translate(x,field.at(x,z),z),
        i%2?'#a58264':'#e0c596','stone');
    }
    function sheet(cols,rows,sample,opacity){
      const g=new T.PlaneGeometry(1,1,cols,rows),p=g.attributes.position,colors=[];
      for(let j=0;j<=rows;j++) for(let i=0;i<=cols;i++){
        const [x,y,z,tint]=sample(i/cols,j/rows);
        p.setXYZ(j*(cols+1)+i,x,y,z);
        const c=new T.Color('#164766').lerp(new T.Color('#bfebe1'),tint);
        colors.push(c.r,c.g,c.b);
      }
      g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals();
      const material=islandTint('water',{vertexColors:true,transparent:true,opacity,side:T.DoubleSide});
      const mesh=new T.Mesh(g,material);
      mesh.receiveShadow=!gfxLow;scene.add(mesh);
    }
    // A gridded sheet follows the same bend shader as the banks. This
    // avoids overlapping ribbon triangles at the inside of a tight turn.
    sheet(128,136,(u,v)=>{
      const x=27*u-13.5,z=29*v-14.5;
      const b=Math.min(bank(x,z),z<0?brook(x,z):10);
      return [x,water,z,.018+.16*smooth(-1.65,-.04,b)+.025*Math.cos(x*1.1-z*.8)];
    },.94);
    sheet(20,40,(u,v)=>{
      const z=-10.56+v*(crest+10.56);
      return [center(z)+(u-.5)*1.92,upper,z,.045+.18*Math.abs(u-.5)];
    },.56);
    // Share the surface height and seam with the ford. Tuck the sides
    // of the cascade into the cut so no daylight shows behind the water.
    sheet(24,22,(u,v)=>[6.55+(u-.5)*(1.42-.39*smooth(0,.35,v)),fallY(v),fallZ(v),
      .045+smooth(0,.35,v)*(.35+.27*hash(Math.round(u*24),12)+.24*smooth(.74,1,v))],.89);
    const n=gfxLow?36:100,g=new T.BufferGeometry(),p=new T.BufferAttribute(new Float32Array(n*6),3);
    g.setAttribute('position',p);
    const sparkles=new T.LineSegments(g,new T.LineBasicMaterial({color:'#e4ffff',transparent:true,opacity:.7}));
    sparkles.frustumCulled=false;scene.add(sparkles);
    const a=new T.Vector3(),b=new T.Vector3();
    flow=time=>{
      for(let i=0;i<n;i++){
        const t=(hash(i,51)+(reduced?0:time)*(i%3?.035:1.04))%1;
        if(i%3){
          const offset=(hash(i,5)*2-1)*1.36;
          along(t*.98,offset,a);along(t*.98+.004,offset,b);
          p.setXYZ(i*2,a.x,water+.014,a.z);p.setXYZ(i*2+1,b.x,water+.014,b.z);
        }else{
          if(i%6===0){
            const z=-9.82+2.56*t,x=center(z)+.86*(hash(i,3)-.5);
            p.setXYZ(i*2,x,upper+.012,z);p.setXYZ(i*2+1,x+.064,upper+.012,z+.026);
            continue;
          }
          const x=6.55+.96*(hash(i,3)-.5),y=fallY(t)+.01,z=fallZ(t)+.012;
          p.setXYZ(i*2,x,y,z);p.setXYZ(i*2+1,x,y-.14*t,z+.044);
        }
      }
      p.needsUpdate=true;
    };
    flow(0);
  }
  // Intersect the actual visible height at the tap, including the rendered
  // curve. The flat-world camera helper alone cannot pick a raised plateau.
  function pick(ray){
    const hit=new T.Vector3();
    function gap(t){
      ray.at(t,hit);
      const {x,z}=hit;
      const y=onDeck(x,z)?deckY(z):Math.max(z<=crest && wetBank(x,z)?upper:water,field.at(x,z));
      return hit.y+curveDrop(x,z)-y;
    }
    for(let t=.05;t<90;t+=.05){
      if(gap(t)>0) continue;
      let lo=t-.05,hi=t;
      for(let j=0;j<10;j++){
        const mid=(lo+hi)/2;
        if(gap(mid)>0) lo=mid;else hi=mid;
      }
      ray.at(hi,hit);
      if(onDeck(hit.x,hit.z)) hit.x=0;
      return edge(hit.x,hit.z)<-.4?hit:null;
    }
    return null;
  }
  function unlock(){open=true;deck.visible=true;}
  return {reach:true,hybrid:true,wetBank,upper,bank,line,pick,field,points,edge,distance,wall,travel,paint,dress,onDeck,deckY,unlock,
    get deck(){return deck;},get open(){return open;},tick:t=>flow(t)};
}
