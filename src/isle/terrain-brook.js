// A hand-authored slice of the west bank. Coordinates are in metres.
// The footbridge is always open and independent of the summit unlock.
function brookScale(params){
  return params.get('homes')==='full'?1.07:params.get('homes')==='small'?.91:0;
}
function terrainBrook(scale){
  const cx=-3,cz=35,half=2.65,span=terrainBridge(2.12);
  const channel=x=>cz+smooth(1,6,Math.abs(x-cx))*(1.55*Math.sin(.43*x)+.67*Math.sin(.83*x));
  const bank=(x,z)=>Math.hypot(z-channel(x),Math.max(0,x-18))-
    (1.29+.48*smooth(1,5,Math.abs(x-cx))+.18*Math.cos(.92*x));
  const rise=terrainLevelY(2);
  // Two independent scarps. The longer west ascent swings round their noses.
  const ledges=[[25,2,-8],[16,5,-5]];
  const lip=(x,i)=>ledges[i][0]+smooth(1.25,4,Math.abs(x-ledges[i][1]))*
    (1.18*Math.sin(.56*x+i)+.48*Math.sin(x*1.14));
  // Same plots, paths and ground in both comparisons. Recess each building
  // into its own bank, leaving the two stair flights and west switchback intact.
  const lots=scale?[[6.95,24.45,-.04,2,0],[-1.42,18.05,.08,4,1],[8.93,12.32,-1.34,1,2]]
    .map(([x,z,turn,paint,level])=>({x,z,turn,paint,level,c:Math.cos(turn),s:Math.sin(turn)})):[];
  function distance(h,x,z){
    const u=x-h.x,v=z-h.z;
    return Math.max(Math.abs(u*h.c-v*h.s)-(h.level?2.36:3.26),Math.abs(u*h.s+v*h.c)-2.08);
  }
  const inside=(x,z,r)=>lots.some(h=>distance(h,x,z)<r);
  function grade(x,z,y){
    if(z<6 || z>41 || x>13 || x< -14) return y;
    const blend=smooth(-14,-10,x)*(1-smooth(9,13,x))*smooth(6,12,z)*(1-smooth(38,41,z));
    let h=2.12;
    for(let i=0;i<2;i++){
      const [,stair,bend]=ledges[i],d=lip(x,i)-z;
      const run=.53+1.53*(1-smooth(1.28,2.38,Math.abs(x-stair)))+
        2.46*(1-smooth(1.59,3.54,Math.abs(x-bend)));
      h+=rise*smooth(-run,run,d);
    }
    let ground=y+blend*(h-y);
    for(const lot of lots) ground+=(2.12+lot.level*rise-ground)*(1-smooth(.03,.94,distance(lot,x,z)));
    return ground;
  }
  const main=[[-3,39.4],[-3,38],[-3,32],[-2.4,30.9],[-.65,29.8],[1.5,29],[2,27.4],[2,22.6],
    [2.7,21.3],[4.5,19.8],[5,18.3],[5,13.7],[4.5,12.6],[2,12.1]];
  const lane=[main[4],[-3.6,29.1],[-6.3,29],[-8,28.2],[-8.75,26],[-8,23],[-7.3,21],
    [-5.7,19.6],[-4.7,17.4],[-5,14],[-4.2,12.6],[-2,12],main[main.length-1]];
  const links=[[main[8],[.8,20.9],[-2,21.6],lane[7]],
    [main[5],[4.8,29.1],[7,28.4],[10,27.9],[12,28]],
    [lane[11],[0,11],[0,9],[0,7.56]]];
  if(scale){
    links[1].splice(2,2,[7,29.3],[10.9,29.25]);
    links.push([[6.85,26.6],[6.75,29.3]]);
  }
  const tour=[...main,...lane.slice(0,-1).reverse(),...main.slice(0,4).reverse()];
  const segments=[];
  for(const [j,l] of [main,lane,...links].entries()) for(let k=1;k<l.length;k++)
    segments.push([...l[k-1],...l[k],j===0?.34:j===1?.01:.09]);
  function path(x,z){
    if(z<6 || z>41 || x< -12 || x>13) return 100;
    // The widened junction follows a diagonal rather than a plaza outline.
    let d=segD(x,z,-1.9,29.6,2.65,28.8)-1.04;
    for(const [a,b,c,e,w] of segments)
      if(Math.abs(x-a)<7 && Math.abs(z-b)<9) d=Math.min(d,segD(x,z,a,b,c,e)-w);
    return Math.max(0,d);
  }
  const deck=(x,z)=>Math.abs(x-cx)<=span.rail && Math.abs(z-cz)<=half;
  const height=z=>span.height((z-cz)*span.end/half);
  function dress(scene,piece,place,m){
    const at=m.field.at,mesh=span.build(scene).mesh;
    mesh.rotation.y=-Math.PI/2;mesh.scale.x=half/span.end;mesh.position.set(cx,0,cz);
    for(const [i,[z,x,bend]] of ledges.entries()){
      // Short dressed treads skim the walkable grade, keeping movement smooth.
      for(let j=0;j<12;j++){
        const v=z+1.98-j*.36,y=at(x,v-.15);
        for(const side of [-1,1]){
          const u=x+side*.51+.047*Math.sin(j*4);
          piece(new T.BoxGeometry(1.014,.226,.398).translate(u,y-.092,v),
            ()=>new T.Color(['#c5ac86','#b39874','#d2b88e'][(j+side+2)%3]),'stone');
        }
      }
      for(let j=0;j<32;j++){
        const u=-9.5+j*.61;
        if(Math.abs(u-x)<1.86 || Math.abs(u-bend)<3.05) continue;
        const v=lip(u,i);
        for(let k=0;k<3;k++){
          const r=.31+.126*hash(j,k);
          if(inside(u,v,.4)) continue;
        if(!k && hash(j,13)<.28) continue;
          piece(stoneForm(r,532+j+61*k,true).scale(1.23,.86,1)
            .translate(u+.27*(k%2),at(u,v-.57)-.25-.465*k,v-.2+.24*k+.14*hash(j,k)),
            ['#a78e70','#84765e','#b9a17c','#998264'][(j+k)%4],'stone');
        }
      }
    }
    // Worn stone clusters in the dirt. Keep the centre of the trail legible.
    const cobbles=[],slab=p2Lathe([[.94,-.5],[1,.2],[.86,.8],[.54,1],[0,1.08]],8);
    for(let j=0;j<230;j++){
      const x=-3.3+6.85*hash(j,17),z=29.4-.18*x+2.68*(hash(j,9)-.5);
      const r=.107+.184*hash(j,61);
      if(Math.min(Math.hypot(x+1.6,z-30),Math.hypot(x-.3,z-29.1),Math.hypot(x-2,z-28.6))>1.17 ||
        cobbles.some(([u,v,w])=>Math.hypot(x-u,(z-v)*1.24)<r+w)) continue;
      cobbles.push([x,z,r]);
      const color=new T.Color(['#dfb680','#d1ac7d','#e2c89b'][j%3]);
      piece(slab.clone().scale(r,.036,.79*r).rotateY(hash(j,8)).translate(x,at(x,z)-.009,z),
        ()=>color,'stone');
    }
    const pose=new T.Object3D();
    for(const [type,coat] of [['flower','petal'],['fern','leaf']]){
      const n=gfxLow?32:96;
      const plants=new T.InstancedMesh(woodlandPlant(type),islandScatterFinish(coat,T.DoubleSide),n);
      plants.count=0;plants.frustumCulled=false;plants.receiveShadow=true;
      for(let j=0;j<4*n && plants.count<n;j++){
        const a=j+type.length*37,x=-10+19*hash(a,67);
        const z=(j%3===0?channel(x)-2.15:lip(x,j%2)+(j%4<2?.83:-.86))+.74*(hash(a,6)-.5);
        if(inside(x,z,.32) || path(x,z)<.88 || bank(x,z)<.21 || !m.field.walkable(x,z,.85)) continue;
        woodlandPlace(plants,pose,x,at(x,z)-.015,z,a,1.06+.63*hash(j,7));
      }
      scene.add(plants);
    }
    for(let j=0;j<96;j++){
      const x=-11+21*hash(j,36),s=j%2?1:-1;
      if(Math.abs(x-cx)<1.6) continue;
      const z=channel(x)+s*(1.46+.76*hash(j,17));
      if(bank(x,z)>.64) continue;
      const r=.1+.26*hash(j,31);
      piece(stoneForm(r,j+130,true).scale(1.25,.84,1).translate(x,Math.max(1.78,at(x,z)),z),'#988674','stone');
      if(j%3===0) for(let k=0;k<5;k++) piece(new T.ConeGeometry(.047,.6+.18*hash(j,k),5)
        .rotateZ(.52-.26*k).translate(x+.065*k,2.19,z+s*.13),'#87a747','grass');
    }
    for(const [x,z] of [[-7,37.7],[2,38],[-9.9,30.6],[-5.8,23.5],[.1,23.2],[8,24],
        [-9.8,23.8],[-4.5,26.8],[5.3,25.9],[-8.9,18.3],[1.2,17.4],[9.4,21.3],[-1.8,18.2],[-8.6,16.3],[7.6,12.9]]){
      if(inside(x,z,1.12)) continue;
      const tree=propTree('tree',349+Math.round(z*7),1);
      tree.scale.setScalar(1.05+.6*hash(x,z));place(tree,x,z,.49);
    }
  }
  return {lots,scale,inside,cx,cz,half,deck,height,bank,grade,path,dress,main,lane,links,tour};
}

// Use the actual door, eaves and counter as rulers against Pip.
function brookHomes(b,scene,m,blocks,asset,sight){
  const library=rowanLibrary(asset.parts),at=m.field.at,scale=b.scale;
  const models=b.lots.map(h=>{
    const {x,z,c,s,level}=h,y=at(x,z),shop=level===0;
    const floor=(u,v)=>(at(x+scale*(c*u+s*v),z+scale*(c*v-s*u))-y)/scale;
    const model=(shop?rowanLibrary(asset.bakery):library).place(floor,h.paint);
    model.root.scale.setScalar(scale);model.root.position.set(x,y,z);model.root.rotation.y=h.turn;
    scene.add(model.root);
    if(sight) model.root.traverse(sight.include);
    blocks.push(...villageWalls(h,model,scale,m,shop,false).walls);
    return model;
  });
  const amber=new T.Color('#ff9f3c');
  return function(night,p,wide){
    for(const h of models){
      const far=wide || (gfxLow && h.root.position.distanceToSquared(p)>100);
      h.distant.visible=far;h.fixed.visible=h.leaf.visible=!far;
      h.panes.visible=!far || night>0;
      if(far) h.distant.geometry.setDrawRange(0,night>0?h.opaque:Infinity);
      h.cap.visible=season==='winter';
      h.panes.material.emissive.copy(amber).multiplyScalar(night);
    }
  };
}
