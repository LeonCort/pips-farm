// A hand-authored slice of the west bank. Coordinates are in metres.
// The footbridge is always open and independent of the summit unlock.
function brookScale(params){
  return params.get('homes')==='full'?1.07:(params.get('homes')==='small'||params.has('mill'))?.91:0;
}
function terrainBrook(scale,expanded=false){
  const mill=expanded && scale?{x:-4.6,z:10.1}:null;
  const starts=mill?{mill:[-5.8,12.85],orchard:[25,26],green:[31,30],meadow:[29,39]}:{};
  const cx=-3,cz=35,half=2.65,span=terrainBridge(2.12);
  const channel=x=>cz+smooth(1,6,Math.abs(x-cx))*(1.55*Math.sin(.43*x)+.67*Math.sin(.83*x));
  const bank=(x,z)=>Math.hypot(z-channel(x),Math.max(0,x-18))-
    (1.29+.48*smooth(1,5,Math.abs(x-cx))+.18*Math.cos(.92*x));
  const rise=terrainLevelY(2);
  // Two independent scarps. The longer west ascent swings round their noses.
  const ledges=mill?[[25,2,-9],[15,2,-9]]:[[25,2,-8],[16,5,-5]];
  const lip=(x,i)=>ledges[i][0]+(mill?smooth(1,3,Math.abs(x+9)):1)*smooth(1.25,4,Math.abs(x-ledges[i][1]))*
    (1.18*Math.sin(.56*x+i)+.48*Math.sin(x*1.14));
  // Same plots, paths and ground in both comparisons. Recess each building
  // into its own bank, leaving the two stair flights and west switchback intact.
  // The east loop wraps around a grassy common. Each entry has a front
  // landing and a level, unplanted margin outside the garden furniture.
  const plan=mill?[[7.1,24.8,-.08,2,0],[-3.4,18.75,.12,4,1],[7,16.9,-.12,1,1],
    [24.7,21.1,.19,0,1],[35.8,24.3,-.48,3,0],[30,34.4,-.14,2,0]]:[[6.95,24.45,-.04,2,0],[-1.42,18.05,.08,4,1],[8.93,12.32,-1.34,1,2]];
  const lots=scale?plan
    .map(([x,z,turn,paint,level])=>({x,z,turn,paint,level,c:Math.cos(turn),s:Math.sin(turn)})):[];
  function distance(h,x,z){
    const u=x-h.x,v=z-h.z;
    if(mill) return Math.max(Math.abs(u*h.c-v*h.s)-3.58,Math.abs(u*h.s+v*h.c-.48)-2.87);
    return Math.max(Math.abs(u*h.c-v*h.s)-(h.level?2.36:3.26),Math.abs(u*h.s+v*h.c)-2.08);
  }
  const inside=(x,z,r)=>!!(mill && Math.hypot(x-mill.x,z-mill.z)<2.7+r) || lots.some(h=>distance(h,x,z)<r);
  function grade(x,z,y){
    if(mill && x>18){
      const hill=1-smooth(.48,1,Math.hypot((x-25)/8,(z-21)/6.7));
      const target=2.12+.78*rise*hill+.11*Math.sin(.53*x+.28*z);
      let ground=y+(target-y)*smooth(18,21,x)*smooth(15,19,z)*(1-smooth(39,44,z))*(1-smooth(40,44,x));
      for(const h of lots) if(h.x>18) ground+=(2.12+h.level*rise-ground)*(1-smooth(.08,3.55,distance(h,x,z)));
      return ground;
    }
    if(z<6 || z>41 || x>13 || x< -14) return y;
    const blend=smooth(-14,-10,x)*(1-smooth(9,13,x))*smooth(6,mill?8+4*smooth(-3.1,-.8,x):12,z)*(1-smooth(38,41,z));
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
  const main=mill?[[-3,39.4],[-3,38],[-3,32],[-2.4,30.9],[-.65,29.8],[1.5,29],[2,27.4],[2,22.6],
    [2,21.5],[2,19],[2,17],[2,13],[1,12],[-1.3,12.6],[-4.5,13]]:[[-3,39.4],[-3,38],[-3,32],[-2.4,30.9],[-.65,29.8],[1.5,29],[2,27.4],[2,22.6],
    [2.7,21.3],[4.5,19.8],[5,18.3],[5,13.7],[4.5,12.6],[2,12.1]];
  const lane=mill?[main[4],[-4,29],[-7.5,28.6],[-9,27],[-9,23],[-9.5,21],[-9,18],[-9,11.8],[-7,12],main[14]]:[main[4],[-3.6,29.1],[-6.3,29],[-8,28.2],[-8.75,26],[-8,23],[-7.3,21],
    [-5.7,19.6],[-4.7,17.4],[-5,14],[-4.2,12.6],[-2,12],main[main.length-1]];
  const links=mill?[
    [main[7],[-2.9,22.9],[-6.3,22.6],lane[4]],
    [main[5],[4.8,29.1],[6.8,29.4],[10,29.1],[12,28],[20,28],[22,27],[25.5,25.5],[29,25.8],[32,27.6],[34,28.3]],
    [[6.8,29.4],[6.9,27]], [[2,20.55],[4.5,20.55],[6.55,20.83],[9.65,20.96]],
    [[-4.5,13],[-4.6,12]], [[-1.3,12.6],[0,11],[0,7.56]],
    [[34,28.3],[36,31],[36,35],[34,38],[31,39],[27,38],[24,35],[22,31],[22,27]],
    [[29.4,38.6],[29.6,36.8]], [[32,27.6],[31,30],[28,30.5],[22,31]],
    [[32,27.6],[31.5,25],[32,22]]
  ]:[[main[8],[.8,20.9],[-2,21.6],lane[7]],
    [main[5],[4.8,29.1],[7,28.4],[10,27.9],[12,28]],
    [lane[11],[0,11],[0,9],[0,7.56]]];
  if(scale && !mill){
    links[1].splice(2,2,[7,29.3],[10.9,29.25]);
    links.push([[6.85,26.6],[6.75,29.3]]);
  }
  // Walk the common on the outward journey. Rejoin the steps at the
  // bakery, so the existing return leg still descends by the coast.
  const tour=[...main,...lane.slice(0,-1).reverse(),...main.slice(0,4).reverse()];
  if(mill){
    const road=links[1],loop=links[6];
    tour.splice(6,0,...road.slice(1),...loop.slice(1),...road.slice(0,6).reverse());
    const gates=[links[0][1],links[3][2],road[7],road[10],links[7][0]];
    lots.slice(1).forEach(({x,z,c,s},i)=>links.push([gates[i],[x+s*2.35,z+c*2.35]]));
  }
  const segments=[];
  for(const [j,l] of [main,lane,...links].entries()) for(let k=1;k<l.length;k++)
    segments.push([...l[k-1],...l[k],j===0?.34:j===1?.01:.09]);
  function path(x,z){
    if(z<6 || z>41 || x< -12 || x>(mill?42:13)) return 100;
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
      const n=(gfxLow?32:96)*(mill?2:1);
      const plants=new T.InstancedMesh(woodlandPlant(type),islandScatterFinish(coat,T.DoubleSide),n);
      plants.count=0;plants.frustumCulled=false;plants.receiveShadow=true;
      for(let j=0;j<4*n && plants.count<n;j++){
        const a=j+type.length*37,east=mill && j%2===1;
        const x=east?20+20*hash(a,67):-10+19*hash(a,67);
        const z=east?19+20*hash(a,6):(j%3===0?channel(x)-2.15:lip(x,j%2)+(j%4<2?.83:-.86))+.74*(hash(a,6)-.5);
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
    const grove=mill?[[21,23],[29.6,20],[32.6,20.8],[39.8,30],[24.6,30],[22.4,34],[34.3,34.8],
        [27,40],[33.5,39.6],[-8,9.3],[6,10.6],[-6.4,26.8]]:[];
    for(const [x,z] of [...grove,[-7,37.7],[2,38],[-9.9,30.6],[-5.8,23.5],[.1,23.2],[8,24],
        [-9.8,23.8],[-4.5,26.8],[5.3,25.9],[-8.9,18.3],[1.2,17.4],[9.4,21.3],[-1.8,18.2],[-8.6,16.3],[7.6,12.9]]){
      if(inside(x,z,1.12) || mill && path(x,z)<1.36) continue;
      const tree=propTree('tree',349+Math.round(z*7),1);
      tree.scale.setScalar(1.05+.6*hash(x,z));place(tree,x,z,.49);
    }
  }
  // With the north-facing camera a cottage downhill can fill the whole
  // portrait view. Ease up before its eaves cross the walking line.
  const roofs=mill?[...lots,mill]:[];
  function roofLift(p){
    let lift=0;
    for(const roof of roofs){
      const dz=roof.z-p.z,dx=Math.abs(roof.x-p.x);
      if(dz<0 || dz>11 || dx>5) continue;
      const width=roof===mill?1.65:roof===lots[0]?3.45:2.7;
      const side=1-smooth(width-.25,width+1.55,dx);
      const near=smooth(.2,1.8,dz)*(1-smooth(3.2,roof===mill?11:9,dz));
      lift=Math.max(lift,near*side);
    }
    return lift;
  }
  return {roofLift,mill,starts,lots,scale,inside,cx,cz,half,deck,height,bank,grade,path,dress,main,lane,links,tour};
}

// Use the actual door, eaves and counter as rulers against Pip.
function brookHomes(b,scene,m,blocks,asset,sight){
  const library=rowanLibrary(asset.parts),at=m.field.at,scale=b.scale;
  b.neighbours=[];
  const models=b.lots.map(h=>{
    const {x,z,c,s,level}=h,y=at(x,z),shop=h===b.lots[0];
    const floor=(u,v)=>(at(x+scale*(c*u+s*v),z+scale*(c*v-s*u))-y)/scale;
    const model=(shop?rowanLibrary(asset.bakery):library).place(floor,h.paint,!!b.mill && !shop);
    model.root.scale.setScalar(scale);model.root.position.set(x,y,z);model.root.rotation.y=h.turn;
    scene.add(model.root);
    if(sight) model.root.traverse(sight.include);
    const walls=villageWalls(h,model,scale,m,shop,false).walls;
    blocks.push(...walls);
    if(!shop)b.neighbours.push({h,model,walls});
    return model;
  });
  const amber=new T.Color('#ff9f3c');
  const sails=b.mill && brookMill(b.mill,scene,at,blocks,sight);
  return function(night,p,wide,dt){
    if(sails) sails.rotation.z-=dt*.34;
    for(const h of models){
      const far=wide || (gfxLow && h.root.position.distanceToSquared(p)>100);
      h.distant.visible=far;h.fixed.visible=h.leaf.visible=!far;
      h.panes.visible=!far || night>0;
      if(far) h.distant.geometry.setDrawRange(0,night>0?h.opaque:Infinity);
      h.cap.visible=season==='winter';
      if(h.garden){
        h.garden.visible=!far;
        h.blooms.visible=!far && !h.cap.visible;
        h.bedSnow.visible=!far && h.cap.visible;
      }
      h.panes.material.emissive.copy(amber).multiplyScalar(night);
    }
  };
}

// Ridge mill for the two-bank study. Only the cloth sails and their spars
// rotate. Keep the hub high enough for Pip to pass under the sweep.
function brookMill({x,z},scene,at,blocks,sight){
  const root=new T.Group(),sails=new T.Group(),wall=[],arms=[];
  root.position.set(x,at(x,z),z);root.rotation.y=.16;scene.add(root);
  blocks.push([x,z,1.56]);
  function add(list,g,color,coat){
    list.push(fac(g,()=>new T.Color(color),615+list.length));
    islandTag(list,list.length-1,coat);
  }
  const beam='#72432d',trim='#aa6539',tile='#a6462c';
  const drum=(a,b,h,y,color,coat)=>add(wall,new T.CylinderGeometry(a,b,h,16).translate(0,y,0),color,coat);
  drum(1.02,1.45,5.25,2.52,'#f1d7a1','clay');
  for(let i=0;i<3;i++) for(let j=0;j<20;j++){
    const g=new T.BoxGeometry(.46,.25,.23).translate(0,.1+i*.25,1.4-i*.023).rotateY((j+i*.5)*Math.PI/10);
    add(wall,g,['#857360','#a99880','#b49a7e'][(j+2*i)%3],'stone');
  }
  for(const y of [.8,2.4,4.55,5.05]) drum(1.5-y*.08,1.51-y*.08,.14,y,beam,'wood');
  for(let j=0;j<8;j++){
    const angle=Math.PI*j/4;
    add(wall,new T.BoxGeometry(.105,4.32,.11).rotateX(-.082).translate(0,2.94,1.22).rotateY(angle+.393),trim,'boards');
    for(const [w,h,y,r] of [[.55,.8,3.38,1.2],...(j?[]:[[.93,1.84,.92,1.49]])]){
      for(const [k,d,color,coat] of [[1.18,0,beam,'wood'],[1,.06,y<2?'#376762':'#365164',y<2?'boards':'glass']]){
        add(wall,new T.BoxGeometry(w*k,h*k,.13).rotateX(-.08).translate(0,y,r+d).rotateY(angle),color,coat);
      }
      for(const u of [-1,0,1]) add(wall,new T.BoxGeometry(.035,h,.048).rotateX(-.08).translate(u*w*.25,y,r+.139).rotateY(angle),trim,'wood');
      add(wall,new T.BoxGeometry(w*1.1,.07,.07).translate(0,y,r+.15).rotateY(angle),trim,'wood');
    }
  }
  for(let j=0;j<6;j++) drum(1.12-.21*j,1.43-.21*j,.34,5.22+j*.276,j%2?'#bd5633':tile,'shingle');
  drum(.015,.16,.53,7.04,beam,'wood');
  add(wall,new T.CylinderGeometry(.13,.13,1,12).rotateX(Math.PI/2).translate(0,4.83,1.34),beam,'wood');
  sails.position.set(0,4.83,1.84);root.add(sails);
  for(let i=0;i<4;i++){
    const slat=(u,v,w,h,d,color,coat)=>add(arms,new T.BoxGeometry(w,h,.062).translate(u,v,d).rotateZ(i*Math.PI/2),color,coat);
    slat(0,1.56,.125,3.2,0,beam,'wood');
    slat(.69,1.94,.054,2.43,0,trim,'wood');
    slat(.346,1.94,.65,2.36,-.04,'#fff0c8','cloth');
    for(let j=0;j<8;j++) slat(.35,.76+j*.337,.82,.048,.03,trim,'wood');
    slat(.35,2.95,.64,.19,.004,tile,'cloth');
  }
  add(arms,new T.CylinderGeometry(.22,.26,.38,12).rotateX(Math.PI/2),'#db923f','brass');
  islandMix(wall,'wood',root);islandMix(arms,'wood',sails);
  if(sight) root.traverse(sight.include);
  return sails;
}
