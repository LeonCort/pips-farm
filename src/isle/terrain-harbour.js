// The grass clock supplies direction, elapsed time and weather strength.
// Work in tree space so a randomly rotated tree still catches the same gust.
function harbourFoliage(source,pine,veins=false){
  const mat=source.clone();
  mat.customProgramCacheKey=()=>pine?'harbour-pine':veins?'harbour-veins':'harbour-linden';
  mat.onBeforeCompile=sh=>{
    source.onBeforeCompile(sh);
    sh.uniforms.uBreeze=meadowWind;
    const header=`
      uniform vec4 uBreeze;
      ${pine?'':'attribute vec2 leafFold; attribute vec3 leafPivot; attribute vec3 leafAxis;'}
      ${veins?'attribute vec2 leafSpot; varying vec2 vSpot;':''}
      // Apply the same small rotation to the surface normal and the blade.
      vec3 leafTurn(vec3 v,vec3 a){
        vec3 delta=cross(a,v);
        return v+delta+.5*cross(a,delta);
      }
    `;
    sh.vertexShader=header+islandPatch(sh.vertexShader,'#include <beginnormal_vertex>',`
      #include <beginnormal_vertex>
      vec3 spin=vec3(0.);
      float clockT=uBreeze.z;
      ${pine?'':'if(leafFold.y>0.)'}{
        vec3 air=normalize(vec3(uBreeze.x,0.,uBreeze.y)*mat3(modelMatrix)+vec3(.00001,0.,0.));
        vec3 anchor=${pine?'vec3(0.,floor(position.y*3.)/3.,0.)':'leafPivot'};
        vec3 site=(modelMatrix*vec4(anchor,1.)).xyz;
        // Gusts travel downwind. Vary their duration and soften the tail.
        float t=clockT-dot(site.xz,uBreeze.xy)*.34+site.y*.19;
        ${pine?'':'t-=.36*leafFold.y;'}
        float burst=fract(t*.24+.062*sin(1.63*t));
        float gust=smoothstep(.0,.08,burst)*(1.-smoothstep(.08,.38,burst));
        float force=clockT==0.?0.:.55+.72*uBreeze.w;
        ${pine?`
          spin=cross(vec3(0.,1.,0.),air)*(.006+.016*gust)*force*smoothstep(.35,2.4,position.y);
        `:`
          float seed=leafFold.y;
          // Turn each blade towards the air flow. Edge-on leaves yield
          // less, while a little twist about the midrib catches the light.
          vec3 hinge=cross(leafAxis,air);
          float rustle=sin(t*(7.+seed*5.)+seed*37.+1.2*sin(2.7*t+seed*19.));
          float flutter=sin(t*(10.+seed*4.)+seed*51.);
          float load=(.042+.135*gust)*(.48+.65*seed);
          float flex=load+(.029+.063*gust)*rustle;
          spin=force*(hinge*flex+leafAxis*(.052+.076*gust)*flutter);
        `}
        objectNormal=leafTurn(objectNormal,spin);
      }
    `);
    if(!pine){
      sh.vertexShader=islandPatch(sh.vertexShader,'#include <color_vertex>',`
        #include <color_vertex>
        vColor.rgb*=leafFold.x;
        ${veins?'vSpot=leafSpot;':''}
      `);
    }
    if(veins)sh.fragmentShader='varying vec2 vSpot;\n'+islandPatch(sh.fragmentShader,'#include <color_fragment>','#include <color_fragment>\n'+crownVeins);
    sh.vertexShader=islandPatch(sh.vertexShader,'vBud=position;',`
      vBud=position;
      ${pine?'transformed=leafTurn(position,spin);':`
        // The new balls carry their own shade, so the height tint stays gentle.
        vBud.y=${veins?'1.22+(position.y-1.42)*.44':'.64+(position.y-1.42)*.74'};
        transformed=leafPivot+leafTurn(position-leafPivot,spin);
      `}
    `);
  };
  return mat;
}

// Round, tapering bole and five buttress roots. Each fork carries a skirt
// of foliage, with two offset tiers above it. Still two draws per tree.
function harbourLinden(seed,fair){
  const g=new T.Group(),wood=[],leaves=[],folds={light:[],pivots:[],axes:[]},phase=hash(seed,4)*6.283;
  const spread=(fair?.69:.56)+.18*hash(seed,32),rise=(fair?.84:.92)+.18*hash(seed,33);
  const trunk=new T.CylinderGeometry(1,1,1,20,9,true),p=trunk.attributes.position;
  for(let i=0;i<p.count;i++){
    const t=p.getY(i)+.5,a=Math.atan2(p.getZ(i),p.getX(i));
    const rib=.5+.5*Math.cos(a*5+phase);
    const r=.218+.092*(1-t)+(.11+.26*rib**2)*(1-t)**8+.013*Math.sin(7*a+.8*t);
    p.setXYZ(i,Math.cos(a)*r+.09*t*t,1.98*t-.05,Math.sin(a)*r+.046*Math.sin(t*4));
  }
  wood.push(fac(trunk,(x,y,z)=>new T.Color('#b57b45').multiplyScalar(
    (.87+.11*Math.cos(5*Math.atan2(z,x)+phase))*(.78+.26*smooth(0,.35,y)-.38*smooth(1.12,1.85,y)))));
  for(let i=0;i<5;i++){
    const a=phase+i*1.257,dx=Math.cos(a),dz=Math.sin(a);
    const limb=new T.CylinderGeometry(.062,.144,.86,8).rotateZ(-.84).rotateY(-a);
    wood.push(fac(limb.translate(.31*dx,1.59,.31*dz),'#885533',seed+i));
    if(crownsBefore)layeredCrown(leaves,spread*dx,1.96+.26*hash(seed,i),spread*dz,.61+.09*hash(i,seed),seed+i,.87,folds);
  }
  if(crownsBefore)for(let i=0;i<3;i++){
    const a=phase+.8+i*2.094;
    layeredCrown(leaves,.62*spread*Math.cos(a),2+.55*rise+.16*hash(seed,i),.62*spread*Math.sin(a),.68,seed+i+5,.9,folds);
  }
  if(crownsBefore)layeredCrown(leaves,.21*Math.cos(phase),2+1.09*rise,.21*Math.sin(phase),.59,seed+8,.88,folds);
  if(fair)for(let k=0;k<5;k++){
    const a=phase+1.257*k;
    wood.push(fac(new T.CylinderGeometry(.087,.15,.45,6).rotateZ(.97).translate(.38,.112,0).rotateY(a),'#a86633'));
  }
  part(islandUV(prJoin(wood)),g).material=islandMaterial('wood');
  const base=['#81b64a','#70ac50','#8ebc50','#67a955'][seed%4],y0=1.36,y1=3.56;
  const crown=part(crownsBefore?fac(mergeGeos(leaves),(x,y,z,k)=>leafY(base,y,y0,y1,k)):
    crownMesh('linden',seed%4,seed,base,y0,y1,seed%8>3),g);
  if(crownsBefore)crown.geometry.setAttribute('leafFold',new T.Float32BufferAttribute(folds.light,2));
  if(crownsBefore)crown.geometry.setAttribute('leafPivot',new T.Float32BufferAttribute(folds.pivots,3));
  if(crownsBefore)crown.geometry.setAttribute('leafAxis',new T.Int8BufferAttribute(folds.axes,3,true));
  crown.userData={base,y0,y1};leafs.push(crown);
  return g;
}

// One watershed for terrain, player support, trail painting and the pocket map.
// North is -Z. Distances are metres. The two river mouths continue past the
// coast, including the full width of the beach at their most exposed points.
function harbourIsland(params,scale){
  const opening=params.get('opening');
  if(opening==='landing'&&params.get('start')==='home')return landingIsland(params.get('lineup')==='1',params.get('days')==='1');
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
  const trees=[[-3.4,23.6],[-2,18],[0,16],[12.8,18.6],[12.4,22.2],[9.6,17.4],[3,9],[8.6,8],[11.7,3.9],
    [-.55,24.6],[8.8,23.5],[9.1,20.5],[4.4,15.1],[12.5,15.4],[2.7,5.7],[10.7,1.3],
    [3.7,-1.3],[13.2,-4.7],[2.6,-10.5],[7.7,-19.5],
    [1,0],[-4,-6],[8,-9],[13,-11],[0,-12],[10,-21],[-4,-22],[-2.7,-19.2]];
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
  const brook={lots,scale,mill,inside,starts:{home:spawn},links:paths,main:lane,lane};
  return {harbour:true,brook,yard:{study:plan,spawn,previous:false},mid:0,span:36,lo:-36,hi:36,
    large:true,bank,edge,path,shore:(x,z)=>smooth(-5,-3,edge(x,z)),surface:()=>-.26,shallows:()=>0};
}

function harbourTerrain(world){
  const {edge,bank,path}=world,plan=world.yard.study,sea=-.26;
  const ridge=plan.ridge;
  // Flat turf, then one soft step down to the sand. The sea itself fills
  // the estuary, so it remains continuous even at the two outlets.
  const field=terrainField(...(plan.landing?[-46,-36,460,360]:[-26,-36,260,360]),.2,(x,z)=>{
    const e=edge(x,z),d=bank(x,z);
    if(world.tide&&e> -1.48){
      const shelf=world.tide.step(x,z);
      if(Number.isFinite(shelf))return shelf;
      return -world.tide.depth(e+.8);
    }
    const lip=plan.clearings?smooth(-5.04,-4.02,e):smooth(-4.73,-4.32,e);
    const land=ridge?.12+.45*(1-lip)+ridge.height(x,z):.08+.49*(1-smooth(-5.3,-3.3,e));
    return -1.32+(land+1.32)*(1-smooth(-1.5,.1,e))*smooth(-.94,.52,d);
  });
  const terrainWall=(x,z)=>ridge?.blocked(x,z)?true:world.tide&&edge(x,z)>-1.48?!Number.isFinite(world.tide.step(x,z)):edge(x,z)>-1.42||bank(x,z)<.51;
  // Keep the slopes dressed across the river even while travel is closed.
  const wall=ridge&&!plan.travel?(x,z)=>!plan.startBank(x,z)||terrainWall(x,z):terrainWall;
  const travel=(v,x,z)=>wall(x,z)?NaN:ridge?ridge.floor(x,z,field.at):field.at(x,z);
  const gold=new T.Color(ridge?'#ffe5ac':'#f5d399'),earth=new T.Color('#ce9353'),rim=new T.Color('#946744');
  function paint(c,pos,i,x,z,e,n){
    const d=bank(x,z),sand=smooth(-4.86,-3.86,e+.08*n);
    const trail=plan.landing?1-smooth(.95,1.04,plan.plaza(x,z)+.02*n):1-smooth(.39,.89,path(x,z)+.08*Math.sin(z*3+x)+.09*n);
    c.set('#87bc52').multiplyScalar(.98+.055*Math.sin(x*1.41+z)+.065*Math.cos(z*1.3-x*.4))
      .lerp(earth,trail).lerp(gold,sand).lerp(rim,(1-sand)*(1-smooth(.05,.46,d))).multiplyScalar(.91+.14*n);
    if(plan.clearings&&z>0&&e< -4.86&&d>.52&&trail===0){
      const wear=plan.wear(x,z);
      // Broken patches of straw at the fork, baked once into turf and roots.
      const grit=.82+.13*Math.sin(5*x+3*z)+.12*n;
      c.lerp(gold,(.78-.43*smooth(12.5,15,z))*wear*grit);
    }
    if(plan.clearings&&e> -5.32&&e< -3.72&&d>.52){
      const lip=e+.07*Math.sin(3*x+z)+.035*n;
      c.lerp(earth,.58*smooth(-5.28,-4.62,lip)*(1-smooth(-4.62,-3.78,lip)));
      if(e> -4.81)return 2;
    }else if(ridge&&e> -4.66&&e< -4.32&&d>.52){
      c.set('#eda85e').multiplyScalar(.92+.12*n);
      return 1;
    }
    if(ridge?.paint(c,x,z,n))return 1;
    return sand>.5?2:d<.22||trail>.5?1:0;
  }
  function dress(scene,piece,place){
    ridge?.dress(scene,piece);
    // Share geometry across rotations and sizes. Register the prototypes
    // once for seasonal repainting, while every tree can fade independently.
    const models=new Map(),planted=[];
    const lindenMat=harbourFoliage(layeredMaterial(),false,!crownsBefore),
      pineMat=crownsBefore?harbourFoliage(crownMaterial(),true):harbourFoliage(crownMaterial(),false,true);
    function tree(x,z,seed,pine=false){
      const id=pine?100+seed%3:seed%8;
      if(!models.has(id)){
        const model=pine?propTree('pine',510+id,2):harbourLinden(380+id,plan.festival);
        if(pine&&!crownsBefore){
          const crown=model.children[1],{base}=crown.userData;
          crown.geometry.dispose();
          crown.geometry=crownMesh('pine',id%2,510+id,base,.5,3,id===102);
          Object.assign(crown.userData,{y0:.5,y1:3});
        }
        model.children[1].material=pine?pineMat:lindenMat;
        if(plan.festival&&!pine)model.children[1].userData.keep=1;
        models.set(id,model);
      }
      const g=models.get(id).clone(),size=.91+.21*hash(seed,81);
      g.name=pine?'High pine':'Cove linden';
      g.userData.crownMargin=.24;g.userData.campTree=true;
      g.rotation.y=hash(seed,62)*6.283;
      g.scale.setScalar(size*(pine?1.36:1));
      place(g,x,z,size*(pine?.39:.46));
      planted.push([x,z]);
    }
    plan.trees.forEach(([x,z],i)=>tree(x,z,380+i));
    if(ridge)for(const [x,z,id] of [[-7.9,-15.8,2],[-2.8,-20.4,1],[7.5,-19.6,4],[12,-15.1,3],[plan.groves?-16.6:-13.8,-15.2,0]])
      tree(x,z,520+id,id%2===0);
    // Keep an open meadow around the two camps. Only the deep west woods
    // and the stand above the mill carry conifers.
    for(let i=0;i<(plan.landing?390:230);i++){
      const x=plan.landing?hash(i,52)*70-35:hash(i,52)*44-24,z=hash(i,39)*60-30;
      const grove=plan.landing?x< -27||z< -18:x< -12||z< -20;
      if(ridge&&(planted.some(([a,b])=>plan.groves?Math.hypot(a-x,(b-z)*.81)<5.35:Math.hypot(a-x,b-z)<3.6)||!field.walkable(x,z)||ridge.blocked(x,z)||ridge.brook(x,z)<.85||Math.abs(x)<1.5&&z>-20))continue;
      if(!grove||bank(x,z)<1.2||edge(x,z)>-5||path(x,z)<2||
        plan.mill&&Math.hypot(x-plan.mill.x,z-plan.mill.z)<4||plan.bare(x,z)||
        planted.some(([u,v])=>Math.hypot(x-u,z-v)<2.75))continue;
      tree(x,z,510+i,(x< -14||z< -23)&&i%3!==0);
    }
    const pose=new T.Object3D(),beds=[];
    function setPlant(plants,i,matrix){
      const bed=plants.plantSource;
      if(bed){matrix.toArray(bed.array,i*16);bed.dirty=true;}
      else {plants.setMatrixAt(i,matrix);plants.instanceMatrix.needsUpdate=true;}
    }
    plan.clearPlants=contains=>{
      const saved=[];
      for(const plants of beds){
        const matrix=new T.Matrix4(),bed=plants.plantSource;
        for(let i=0;i<(bed||plants).count;i++){
          if(bed)matrix.fromArray(bed.array,i*16);
          else plants.getMatrixAt(i,matrix);
          if(contains(matrix.elements[12],matrix.elements[14])){
            saved.push([plants,i,matrix.clone()]);
            matrix.elements[13]=-2;setPlant(plants,i,matrix);
          }
        }
      }
      return ()=>{
        for(const [plants,i,matrix] of saved)setPlant(plants,i,matrix);
      };
    };
    // Loose drifts, with room for single flowers along the outside edge.
    // Reuse the shoreline blooms and clear them with the same camp footprint.
    const open=(x,z)=>(!ridge||!ridge.blocked(x,z)&&Math.abs(x)>1.05&&Math.abs(x+5)>1.05||z> -2)&&bank(x,z)>.85&&edge(x,z)<-4.95&&path(x,z)>1.04&&!plan.bare(x,z)&&
      !planted.some(([u,v])=>Math.hypot(u-x,v-z)<.86)&&(!plan.mill||Math.hypot(x-plan.mill.x,z-plan.mill.z)>2);
    const patches=plan.festival?[[2.1,11.3],[-2.8,11.2],[1,12.3],[6.8,7.3],[-6.8,7.3]]:plan.landing?[]:[[5.65,22.5],[.62,24.6],[8.6,17],[5.3,18.3],[2.5,12],[3.5,10.8],[5.9,6.1],[6.4,4],[1.8,-2.5],[10,-5],[3,-19]];
    if(plan.groves){
      // Low accents at the turns and in the shade, in pairs of uneven size.
      patches.push([-5,17.4],[-5.8,18.3],[6.3,17.4],[7.3,17.8],[-13.5,12],[-14.5,12.4],
        [13.7,10.7],[14.5,11.8],[-18,4.7],[-17.2,5.3],[22.4,4],[23.3,3.3],
        [-8.8,6],[-9.5,7.2],[7.8,4.5],[8.6,4.2],[-7.6,-1],[-6.9,-1.7],[5.8,-2.5],[6.2,-1.7]);
      // Follow the shoulders of the grass drifts, away from exposed finds.
      for(const [x,z,w,h] of plan.beds)patches.push([x-.76*w,z+.52*h],[x+.87*w,z-.34*h]);
    }
    else for(let i=0;i<220;i++){
      const x=plan.landing?hash(i,432)*68-34:hash(i,432)*39-22,z=hash(i,533)*53-26;
      if(open(x,z)&&!patches.some(([u,v])=>Math.hypot(x-u,z-v)<2.6))patches.push([x,z]);
    }
    const quiet=(x,z)=>plan.groves&&(plan.wear(x,z)>.25||
      plan.wood.some(([u,v])=>Math.hypot(x-u,z-v)<1.36)||plan.stone.some(([u,v])=>Math.hypot(x-u,z-v)<1.36));
    const flowers=new T.InstancedMesh(woodlandPlant('flower',true),islandScatterFinish('petal',T.DoubleSide),patches.length*5);
    flowers.name='Wildflowers';flowers.count=0;flowers.receiveShadow=true;flowers.frustumCulled=false;
    patches.forEach(([u,v],i)=>{
      const count=plan.groves?3+i%3:2+Math.floor(hash(i,78)*(gfxLow?2:4));
      for(let j=0;j<count;j++){
        const k=i*7+j,a=2.4*j+hash(i,80)*6.28,d=.48*Math.sqrt(j);
        const x=u+d*Math.cos(a),z=v+d*Math.sin(a);
        if(open(x,z)&&!quiet(x,z)&&(!plan.clearings||z<0||plan.wear(x,z)<.8))woodlandPlace(flowers,pose,x,field.at(x,z)-.014,z,a,1.02+.47*hash(k,63));
      }
    });
    beds.push(flowers);flowers.userData.staticBed=true;scene.add(flowers);
    const blooms={summer:flowers.geometry};
    plan.plantSeason=s=>{
      for(const bed of beds)bed.visible=s!=='winter';
      if(!plan.festival)return;
      if(s!=='winter'){
        if(!blooms[s])blooms[s]=woodlandPlant('flower',true,s);
        flowers.geometry=blooms[s];
      }
      plan.setFair?.(s);plan.pave?.(s);
      lindenMat.color.setScalar(1);
      const palette={
        spring:['#ffa0af','#94ca58','#ffbbcc','#77b94c'],
        summer:['#6cad39','#479644','#8dbd37','#319252'],
        autumn:['#ed652b','#f7a425','#d63724','#ff8832'],
        winter:['#73a8a2','#558d81','#6f9298','#7ba295']
      }[s];
      for(const [id,tree] of models)if(id<8){
        const crown=tree.children[1],fold=crown.geometry.attributes.leafFold;
        const {position,color}=crown.geometry.attributes;
        const base=new T.Color(palette[id%4]),tip=new T.Color(s==='winter'?'#f0fcff':s==='autumn'?'#ffd548':s==='spring'&&id%2===0?'#fff5ed':'#cff86a');
        const c=new T.Color();
        for(let i=0;i<position.count;i++){
          const h=clamp((position.getY(i)-1.34)/2.25,0,1),t=fold.getY(i);
          c.copy(base).lerp(tip,s==='winter'?smooth(.18,.84,h+t*.23):.26*h*h+(t>.84?crownsBefore?.34:.13:0)).multiplyScalar(crownsBefore?.69+.32*h+.09*t:.86+.12*h+.08*t);
          color.setXYZ(i,c.r,c.g,c.b);
        }
        color.needsUpdate=true;
      }
    };
    const plants=new T.InstancedMesh(woodlandPlant('fern'),islandScatterFinish('leaf',T.DoubleSide),plan.groves?planted.length*3:90);
    plants.count=0;plants.frustumCulled=false;plants.receiveShadow=true;
    // Tiny groups on the far shoulder of trunks keep the camera side
    // clear. Sample all banks directly instead of scattering over the centre.
    if(plan.groves)planted.forEach(([u,v],i)=>{
      const side=i%2?1:-1;
      for(let j=0;j<3;j++){
        const x=u+side*(.72+.35*j),z=v-.8+.34*j+.18*hash(i,j);
        if(quiet(x,z)||!open(x,z)||patches.some(([a,b])=>Math.hypot(x-a,z-b)<.64))continue;
        woodlandPlace(plants,pose,x,field.at(x,z)-.015,z,i+j*2.4,1.35-.19*j);
      }
    });
    else for(let j=0;j<620&&plants.count<plants.instanceMatrix.count;j++){
      const k=j+720,x=hash(k,7)*32-15,z=hash(k,23)*54-27;
      if(!open(x,z)||patches.some(([u,v])=>Math.hypot(x-u,z-v)<1))continue;
      woodlandPlace(plants,pose,x,field.at(x,z)-.015,z,k,.97+.4*hash(k,6));
    }
    beds.push(plants);plants.userData.staticBed=true;scene.add(plants);
    for(let i=0;i<950;i++){
      const x=hash(i,13)*42-24,z=hash(i,77)*62-31,d=bank(x,z);
      if(ridge&&(ridge.brook(x,z)<1.76||d<.16))continue;
      if(edge(x,z)>-2||d<-.26||d>.54||plan.bare(x,z))continue;
      const r=.1+.18*hash(i,62);
      piece(stoneForm(r,1200+i,true).scale(1,.75,1).translate(x,Math.max(-.35,field.at(x,z)),z),'#a2967d','stone');
    }
  }
  const points=(plan.landing?[plan.spawn,plan.host,...plan.sites]:plan.lane).map(([x,z])=>new T.Vector3(x,field.at(x,z),z));
  const anchors=(plan.landing?[plan.spawn,...plan.sites,...(plan.clearings?.bends||[]),[-8,10],[8,10],[-8,2],[8,2]]:plan.paths.flat()).map(([x,z])=>[x,z,field.at(x,z)]);
  if(plan.landing)world.yard.wild=landingGrass(plan);
  const no=()=>false;
  return {world,terraces:true,discovery:true,hybrid:true,headwater:no,bank,field,points,edge,distance:path,
    paint,wall,terrainWall,travel,below:no,passage:no,onDeck:no,deckY:()=>.64,anchors,locked:[],deck:{visible:false},dress,
    install(){},tick:ridge?.tick||no,sea,water:sea};
}
