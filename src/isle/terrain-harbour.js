// One watershed for terrain, player support, trail painting and the pocket map.
// North is -Z. Distances are metres. The two river mouths continue past the
// coast, including the full width of the beach at their most exposed points.
function harbourIsland(params,scale){
  const opening=params.get('opening');
  if(params.get('start')!=='home'||!['cove','green'].includes(opening))return null;
  const green=opening==='green';
  const river=[[-9,40],[-9,26],[-6,21],[-7,15],green?[-4,9]:[-1,8],
    green?[-5,2]:[-2,4],[-8,-3],[-9,-10],[-5,-16],[0,-16],[11,-16],[16,-18],[26,-18]];
  const host=[2,24],smith=[10,15],spawn=[3,28],mill={x:1,z:-24};
  const sites=green?[[1,-8],[10,-7]]:[[0,-7],[12,-8]];
  const fires=sites.map(([x,z],i)=>[x+(i?-1.65:1.65),z+1.35]);
  const gate=[5,-10.6],chest=[6,-23],landings=[[5,-13],[5,-19]];
  const fork=[6,-2],lane=[host,[7,24],[7,18],[8,15],[5,12],[5,7],[8,3],fork];
  const paths=[lane,[smith,[8,15]],...fires.map(f=>[fork,f]),
    [fork,[5,-7],gate,landings[0]],[landings[1],chest,[1,-21]],[[5,7],[10,6],[15,7]]];
  const signs=[[4,24.5,1,3],[7.8,20,0,3],[4.2,9,0,3],[8.8,3,0,3],[5,-2,-1,1],[7,-2,1,2]];
  const wood=[[-2,26],[13,21],[1,14],[12,5],[2,1],[-3,-9],[11,-12]];
  const stone=[[13,8],[1,-4],[10,-2],[3,18]];
  const trees=[[-3,24],[-2,18],[0,16],[13,18],[12,24],[10,26],[3,9],[9,8],[13,3],
    [1,0],[4,-4],[-4,-6],[8,-9],[13,-11],[0,-12],[10,-21],[-4,-22],[12,-23]];
  const lots=[[2,20.5,0,2],[10,11.5,-.12,3]].map(([x,z,turn,paint])=>
    ({x,z,turn,paint,level:0,c:Math.cos(turn),s:Math.sin(turn)}));
  const inside=(x,z,r=0)=>lots.some(h=>Math.abs(x-h.x)<3.55+r&&Math.abs(z-h.z)<3.2+r);
  function nearLine(line,x,z){
    let d=100;
    for(let i=1;i<line.length;i++){
      const a=line[i-1],b=line[i];
      d=Math.min(d,segD(x,z,a[0],a[1],b[0],b[1]));
    }
    return d;
  }
  const bank=(x,z)=>nearLine(river,x,z)-2-.13*Math.sin(.63*x+.49*z);
  function edge(x,z){
    const u=(x+2)/21,v=z/33;
    return 21*(Math.pow(u**4+v**4,.25)-1)+.57*Math.sin(.46*x+.24*z)+.38*Math.cos(.49*z-.1*x)
      +(green?1.2:3.3)*Math.exp(-((x-18)**2+(z-4)**2)/35);
  }
  const path=(x,z)=>{
    let d=100;
    for(const line of paths)d=Math.min(d,nearLine(line,x,z));
    return d;
  };
  const clear=[...sites,...fires,host,smith,gate,chest,...landings,...wood,...stone];
  const plan={opening,paths,spawn,host,smith,gate,chest,sites,fires,landings,signs,mill,
    lane,wood,stone,trees,bank,edge,bare:(x,z)=>inside(x,z)||clear.some(([u,v])=>Math.hypot(x-u,z-v)<.84)};
  const brook={lots,scale,mill,inside,starts:{home:spawn},links:paths,main:lane,lane,
    roofLift:p=>Math.max(0,...lots.map(h=>p.z<h.z?0:1-smooth(2,7,Math.hypot(h.x-p.x,h.z-p.z))))};
  return {harbour:true,brook,yard:{study:plan,spawn,previous:false},mid:0,span:36,lo:-36,hi:36,
    large:true,bank,edge,path,shore:(x,z)=>smooth(-5,-3,edge(x,z)),surface:()=>-.26,shallows:()=>0};
}

function harbourTerrain(world){
  const {edge,bank,path}=world,plan=world.yard.study,sea=-.26;
  // Flat turf, then one soft step down to the sand. The sea itself fills
  // the estuary, so it remains continuous even at the two outlets.
  const field=terrainField(-26,-36,260,360,.2,(x,z)=>{
    const e=edge(x,z),d=bank(x,z);
    const land=.08+.49*(1-smooth(-5.3,-3.3,e));
    return -1.32+(land+1.32)*(1-smooth(-1.5,.1,e))*smooth(-.94,.52,d);
  });
  const wall=(x,z)=>edge(x,z)>-1.42||bank(x,z)<.51;
  const travel=(v,x,z)=>wall(x,z)?NaN:field.at(x,z);
  const gold=new T.Color('#f5d399'),earth=new T.Color('#ce9353'),rim=new T.Color('#946744');
  function paint(c,pos,i,x,z,e,n){
    const d=bank(x,z),sand=smooth(-4.86,-3.86,e+.08*n);
    const trail=1-smooth(.39,.89,path(x,z)+.08*Math.sin(z*3+x)+.09*n);
    c.set('#87bc52').multiplyScalar(.98+.055*Math.sin(x*1.41+z)+.065*Math.cos(z*1.3-x*.4))
      .lerp(earth,trail).lerp(gold,sand).lerp(rim,(1-sand)*(1-smooth(.05,.46,d))).multiplyScalar(.91+.14*n);
    return sand>.5?2:d<.22||trail>.5?1:0;
  }
  function dress(scene,piece,place){
    for(let i=0;i<145;i++){
      const x=hash(i,52)*44-24,z=hash(i,39)*60-30;
      if(x> -4&&z> -19||bank(x,z)<1.1||edge(x,z)>-5||path(x,z)<2||
        Math.hypot(x-plan.mill.x,z-plan.mill.z)<4||plan.bare(x,z))continue;
      const tree=propTree(i%3?'pine':'tree',510+i,1);
      tree.scale.setScalar(.78+.54*hash(i,81));place(tree,x,z,.45);
    }
    const pose=new T.Object3D(),beds=[];
    plan.clearPlants=contains=>{
      for(const plants of beds){
        const matrix=new T.Matrix4();
        for(let i=0;i<plants.count;i++){
          plants.getMatrixAt(i,matrix);
          if(contains(matrix.elements[12],matrix.elements[14])){
            matrix.elements[13]=-2;plants.setMatrixAt(i,matrix);
          }
        }
        plants.instanceMatrix.needsUpdate=true;
      }
    };
    for(const [type,coat] of [['flower','petal'],['fern','leaf']]){
      const plants=new T.InstancedMesh(woodlandPlant(type),islandScatterFinish(coat,T.DoubleSide),160);
      plants.count=0;plants.frustumCulled=false;plants.receiveShadow=true;
      for(let j=0;j<620&&plants.count<160;j++){
        const k=j+(type==='fern'?720:0),x=hash(k,7)*32-15,z=hash(k,23)*54-27;
        if(bank(x,z)<.54||edge(x,z)>-5||path(x,z)<.94||plan.bare(x,z))continue;
        woodlandPlace(plants,pose,x,field.at(x,z)-.015,z,k,.97+.4*hash(k,6));
      }
      beds.push(plants);scene.add(plants);
    }
    for(let i=0;i<950;i++){
      const x=hash(i,13)*42-24,z=hash(i,77)*62-31,d=bank(x,z);
      if(edge(x,z)>-2||d<-.26||d>.54||plan.bare(x,z))continue;
      const r=.1+.18*hash(i,62);
      piece(stoneForm(r,1200+i,true).scale(1,.75,1).translate(x,Math.max(-.35,field.at(x,z)),z),'#a2967d','stone');
    }
  }
  const points=plan.lane.map(([x,z])=>new T.Vector3(x,field.at(x,z),z));
  const anchors=plan.paths.flat().map(([x,z])=>[x,z,field.at(x,z)]);
  const no=()=>false;
  return {world,terraces:true,discovery:true,hybrid:true,headwater:no,bank,field,points,edge,distance:path,
    paint,wall,travel,below:no,passage:no,onDeck:no,anchors,locked:[],deck:{visible:false},dress,
    install(){},tick(){},sea,water:sea};
}
