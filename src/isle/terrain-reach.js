// One conversion at the authoring boundary. Water recesses and small surface
// detail stay in world units. The river plain is local map level zero.
function terrainLevelY(level){return .75*level;}

function terrainReach(){
  const rise=terrainLevelY(2),water=-.34;
  const edge=(x,z)=>Math.max(Math.abs(x)-12.8+.28*Math.sin(z),Math.abs(z)-13.5+.34*Math.cos(x));
  const bend=x=>smooth(.95,5,Math.abs(x))*(1.07*Math.sin(x*.52)+.23*Math.sin(x*1.35));
  const width=x=>1.87+.28*Math.sin(.69*x)*smooth(1,3,Math.abs(x));
  const bank=(x,z)=>Math.abs(z-bend(x))-width(x);
  const lip=x=>-6.58+.32*Math.sin(x*1.64)*smooth(1.2,2.4,Math.abs(x-1.6));
  const hill=(x,z)=>Math.min(lip(x)-z,x+.8-.28*Math.cos(z*1.25));
  const brook=(x,z)=>Math.hypot(x-6.55+.13*Math.sin(z*1.5),Math.max(0,-9.6-z))-.66;
  const points=[[0,3.8],[0,-3.23],[1.6,-4.35],[1.6,-9],[3.5,-9.6]].map(([x,z])=>new T.Vector3(x,0,z));
  const distance=(x,z)=>Math.min(segD(x,z,0,4.2,0,-3.23),segD(x,z,0,-3.23,1.6,-4.35),
    segD(x,z,1.6,-4.35,1.6,-9),segD(x,z,1.6,-9,3.5,-9.6));
  function sample(x,z){
    const d=hill(x,z),side=Math.abs(x-1.6),a=smooth(1,1.8,side);
    let y=rise*((1-a)*smooth(-2,2,d)+a*smooth(-.44,.44,d));
    y+=.09*Math.sin(x*1.23+z*.75)*smooth(1.25,2.65,distance(x,z))*smooth(.55,1.4,Math.abs(d));
    const b=bank(x,z);
    y+=(-1.28-y)*(1-smooth(-.43,.12,b));
    if(z<0) y-=.62*(1-smooth(-.21,.18,brook(x,z)))*smooth(-.33,.16,b);
    return y+(-1.36-y)*smooth(-1.22,.58,edge(x,z));
  }
  const field=terrainField(-14,-15,224,240,.125,sample);
  const bridge=terrainBridge(.028),length=2.62;
  let deck,open=false,flow;
  const onDeck=(x,z)=>open && Math.abs(z)<=length && Math.abs(x)<=bridge.rail;
  const deckY=z=>bridge.height(z*bridge.end/length);
  function wall(x,z){
    if(edge(x,z)>-1.45 || bank(x,z)<.31 || (z<0 && brook(x,z)<.29)) return true;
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
    if(b<.11 || (z<0 && brook(x,z)<.09)){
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
    const trees=[[-4.14,4.12,1.29],[4.68,5.45,1.18],[-2.25,7.53,1.03],[2.46,8.2,1.22],
      [-7,6,1.35],[7.6,4.7,1.2],[-8,-5.7,1.23],[-5.48,-6.8,1.66],[-3.24,-9.8,1.5],
      [-7.3,-10.65,1.24],[3.17,-3.51,1.39],[8.46,-3.88,1.1],[5.3,-11.2,1.16],[9.12,-9,1.31]];
    trees.forEach(([x,z,size],i)=>{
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
        if(wall(x,z)||distance(x,z)<1.48 || Math.sin(x*1.38+z*.87)<.1) continue;
        woodlandPlace(m,pose,x,field.at(x,z),z,i*2,.68+.58*hash(i,71));
      }
      scene.add(m);
    }
    // A continuous deep channel. The tributary is recessed at both levels.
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
    sheet(180,18,(u,v)=>{
      const x=24.6*u-12.3,a=v*2-1;
      return [x,water,bend(x)+a*(width(x)+.16),.045+.15*a*a+.034*Math.sin(4*a+x*.82)];
    },.89);
    for(const high of [false,true]) sheet(10,48,(u,v)=>{
      const z=high?-10.35+v*3.48:-5.86+v*4.86;
      const x=6.55-.13*Math.sin(1.5*z)+(u-.5)*1.57;
      const merge=high?0:1-smooth(-.015,.36,bank(x,z));
      return [x,water+(high?rise:.005-.025*merge),z,.055+.29*Math.abs(u-.5)];
    },.89);
    sheet(24,18,(u,v)=>[6.55+(u-.5)*1.18,water+rise+.02-(rise+.04)*v*v,-6.87+v*1.07,
      .45+.27*hash(Math.round(u*24),12)+.24*smooth(.74,1,v)],.94);
    const n=gfxLow?36:100,g=new T.BufferGeometry(),p=new T.BufferAttribute(new Float32Array(n*6),3);
    g.setAttribute('position',p);
    const sparkles=new T.LineSegments(g,new T.LineBasicMaterial({color:'#e4ffff',transparent:true,opacity:.7}));
    sparkles.frustumCulled=false;scene.add(sparkles);
    flow=time=>{
      for(let i=0;i<n;i++){
        const t=(hash(i,51)+(reduced?0:time)*(i%3?.035:1.04))%1;
        if(i%3){
          const x=22*t-11,z=bend(x)+(hash(i,5)*2-1)*width(x)*.9;
          p.setXYZ(i*2,x,water+.014,z);p.setXYZ(i*2+1,x+.04+.18*hash(i,13),water+.014,z+.017);
        }else{
          const x=6.55+1.12*(hash(i,3)-.5),y=water+rise*(1-t*t),z=-6.82+1.07*t;
          p.setXYZ(i*2,x,y,z);p.setXYZ(i*2+1,x,y-.14*t,z+.044);
        }
      }
      p.needsUpdate=true;
    };
    flow(0);
  }
  function unlock(){open=true;deck.visible=true;}
  return {reach:true,hybrid:true,field,points,edge,distance,wall,travel,paint,dress,onDeck,deckY,unlock,
    get deck(){return deck;},get open(){return open;},tick:t=>flow(t)};
}
