// Discovery Island, 14 Dec 2026. Combine the two-floor cave, beach and
// river prototypes in one walk without introducing campaign state.
function terrainDiscovery(world=null){
  if(world?.harbour)return terrainPicking(harbourTerrain(world),world);
  const m=terrainTerraces(true,world),bridge=terrainBridge(2.025),mid=2.79,half=2.31;
  const {dress,travel,tick,field}=m,brook=world && world.brook;
  // Share crossing approaches with the walking tour. Both directions must
  // enter a bridge at an end and stay inside the same movement guards.
  const westFord=[[-5,5.25],[-5,.18]], caveBridge=[[0,5.25],[0,.24]];
  const trail=[[0,11],[0,7.56],[4.8,7.56],[0,7.56],caveBridge[0],...westFord,
    [-5,-4.8],[-5,-8.25],[2,-8.25],[4.4,-7.7],[4.4,-4.85]];
  const passage=[caveBridge[1],[2,.24],[2,-3.6],[3.1,-5.7]];
  m.points=[...trail,...trail.slice(4,-1).reverse(),...passage,...passage.slice(0,-1).reverse(),[0,5.25]]
    .map(([x,z])=>new T.Vector3(x,0,z));
  m.world=world;
  if(world){
    m.crossings=[westFord,caveBridge,world.eastBridge,world.eastFord];
    const approach=world.trail.map(([x,z])=>new T.Vector3(x,0,z));
    const east=world.east.map(([x,z])=>new T.Vector3(x,0,z));
    m.points=brook?approach:[...approach,...m.points.slice(1),...approach.slice(5).reverse(),...east];
  }
  m.locked=brook?.mill?[caveBridge]:world?[caveBridge,world.eastBridge]:[caveBridge];
  // The summit and lower passage can have identical XZ. Assign heights
  // from the authored route before deduplicating, never infer from XZ.
  const outdoor=[...trail,...(world?[...world.trail,...world.east]:[])];
  // Landings on both sides let tap-to-walk approach a ford from dry land.
  for(const [x,z,across,length] of world?.crossings||[]){
    for(const d of [-(length||4),0,length||4])outdoor.push([x+(across?d:0),z+(across?0:d)]);
  }
  if(brook) for(const line of brook.links) outdoor.push(...line);
  const landings=outdoor.map(([x,z])=>[x,z,field.at(x,z)]);
  for(const [x,z] of passage) landings.push([x,z,m.passage(x,z)?m.floor(x,z):field.at(x,z)]);
  m.anchors=[...new Map(landings.map(a=>[a.join(','),a])).values()];
  m.discovery=true;
  const east=(x,z)=>world && Math.abs(x-world.mid)<=2.7 && Math.abs(z-28)<=bridge.rail;
  const pier=(x,z)=>world?.yard?.dock?.length>0 && Math.abs(x-28.5)<.84 && z>=9.3 && z<=9.55+world.yard.dock.length;
  m.onDeck=(x,z)=>pier(x,z) || (brook && brook.deck(x,z)) || (m.eastDeck?.visible && east(x,z)) || m.deck.visible && Math.abs(z-mid)<=half && Math.abs(x)<=bridge.rail;
  m.deckY=(z,x)=>pier(x,z)?2.29:brook && Math.abs(z-brook.cz)<=brook.half+.2?brook.height(z):east(x,z)?bridge.height((x-world.mid)*bridge.end/2.7):bridge.height((z-mid)*bridge.end/half);
  m.travel=(v,x,z)=>{
    if(pier(x,z))return 2.29;
    if(world?.tide && m.edge(x,z)>-1.48) return world.tide.step(x,z);
    const from=m.onDeck(v.x,v.z);
    if(brook && Math.abs(z-brook.cz)<=brook.half){
      if(brook.deck(x,z)) return from || Math.abs(v.z-brook.cz)>=brook.half?brook.height(z):NaN;
      if(Math.abs(x-brook.cx)<1.32) return NaN;
    }
    if(world && m.eastDeck.visible && Math.abs(x-world.mid)<2.7){
      if(east(x,z)) return from || Math.abs(v.x-world.mid)>=2.7?m.deckY(z,x):NaN;
      if(Math.abs(z-28)<1.29) return NaN;
    }
    if(m.onDeck(x,z)) return from || Math.abs(v.z-mid)>=half?m.deckY(z):NaN;
    if(m.deck.visible && Math.abs(z-mid)<half && Math.abs(x)<1.29) return NaN;
    return travel(v,x,z);
  };
  m.tick=(p,q,time,dt)=>{
    if(!m.deck.visible && p.y>4.7 && Math.hypot(p.x-4.4,p.z+4.85)<1.1){
      m.deck.visible=true;
      if(world) m.eastDeck.visible=true;
      m.pennant.material.color.set('#66ecac');
    }
    tick(p,q,time,dt);
  };
  m.dress=(scene,piece,place)=>{
    dress(scene,piece,place);
    if(world) world.dress(scene,piece,place,m);
    const deck=m.deck=bridge.build(scene).mesh;
    deck.rotation.y=-Math.PI/2;deck.scale.x=half/bridge.end;deck.position.z=mid;deck.visible=false;
    // The red pennants pair the missing span with the summit flag.
    for(const side of [-1,1]) for(const end of [-1,1]){
      const x=side*1.12,z=mid+end*half;
      piece(new T.CylinderGeometry(.085,.12,1,8).translate(x,2.4,z),'#885434','wood');
      piece(new T.CylinderGeometry(.113,.113,.09,8).translate(x,2.91,z),'#ecaf4f','brass');
      piece(new T.CylinderGeometry(.123,.123,.14,8).translate(x,2.73,z),'#dc432b','cloth');
    }
    for(const [x,z,k] of [[-4.3,10.4,1.15],[3.5,10.5,1.04],[-7.6,6.9,1.16],[-6.9,-8.4,1.3],world?[6.9,-12,1.2]:[7.3,-7,1.5],[-3.4,-10.7,1.12]]){
      if(brook && z>9) continue;
      if(world && (m.headwater(x,z) || world.village && world.village.inside(x,z,1.7))) continue;
      const tree=propTree(z>9 && !world?'palm':z<0?'pine':'tree',Math.round(441+z*12+x),1);
      tree.scale.setScalar(k);place(tree,x,z,.51);
    }
    // Framing only. The ridge lies beyond the coast and has no collision.
    // The full island has its own north ridge in this space.
    if(!world?.large) for(let i=0;i<8;i++){
      // Taper the eastern end beyond the northwest beach. The last cone
      // used to fill the corner of the play camera with a dark stone face.
      const end=world?smooth(4,7,i):0;
      const cx=-23+6.6*i-6*end,cz=-23-6*hash(i,8)-14*end,height=(5+7*hash(i,14))*(1-.38*end);
      const width=6.7+3.1*hash(i,23),lean=6*hash(i,84)-3;
      const g=new T.PlaneGeometry(1,1,24,10),p=g.attributes.position;
      for(let j=0;j<=10;j++) for(let k=0;k<=24;k++){
        const a=-k*Math.PI/12,t=j/10,r=width*Math.pow(t,.52)*(1+.09*Math.sin(5*a+i)+.06*Math.cos(3*a+4*t));
        p.setXYZ(j*25+k,cx+r*Math.cos(a)+lean*(1-t),height-(height+1.6)*t,cz+.72*r*Math.sin(a));
      }
      g.computeVertexNormals();
      piece(g,(x,y,z)=>new T.Color('#325b65').lerp(new T.Color('#779e9a'),smooth(0,height,y)),'stone');
    }
    for(let i=0;i<35;i++){
      const a=i*2.4,x=5.05+1.52*Math.cos(a),z=7.56+1.17*Math.sin(a);
      if(x<4.2 && Math.abs(z-7.56)<.55) continue;
      piece(stoneForm(.14+.24*hash(i,7),821+i,true).scale(1,.73,1).translate(x,field.at(x,z),z),'#a28567','stone');
    }
  };
  return terrainPicking(m,world);
}
function terrainPicking(m,world){
  // Sample the surface actually being followed, including the two separate
  // floors at the cave and the rendered curvature of the island.
  m.pick=(ray,p)=>{
    const hit=new T.Vector3();
    function gap(t){
      ray.at(t,hit);
      const {x,z}=hit;
      const y=m.support.visible(p,x,z);
      return hit.y+curveDrop(x,z)-y;
    }
    for(let t=.06;t<90;t+=.06){
      if(gap(t)>0) continue;
      let lo=t-.06,hi=t;
      for(let j=0;j<10;j++){
        const mid=(lo+hi)/2;
        if(gap(mid)>0) lo=mid;else hi=mid;
      }
      ray.at(hi,hit);
      hit.y=m.support.visible(p,hit.x,hit.z);
      return m.edge(hit.x,hit.z)<-.4 || world?.tide && Number.isFinite(world.tide.step(hit.x,hit.z))?hit:null;
    }
    return null;
  };
  return m;
}
