// A hand-authored slice of the west bank. Coordinates are in metres.
// The footbridge is always open and independent of the summit unlock.
function terrainBrook(){
  const cx=-3,cz=35,half=2.65,span=terrainBridge(2.12);
  const channel=x=>cz+smooth(1,6,Math.abs(x-cx))*(1.55*Math.sin(.43*x)+.67*Math.sin(.83*x));
  const bank=(x,z)=>Math.hypot(z-channel(x),Math.max(0,x-18))-
    (1.29+.48*smooth(1,5,Math.abs(x-cx))+.18*Math.cos(.92*x));
  const rise=terrainLevelY(2);
  // Two independent scarps. The longer west ascent swings round their noses.
  const ledges=[[25,2,-8],[16,5,-5]];
  const lip=(x,i)=>ledges[i][0]+smooth(1.25,4,Math.abs(x-ledges[i][1]))*
    (1.18*Math.sin(.56*x+i)+.48*Math.sin(x*1.14));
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
    return y+blend*(h-y);
  }
  const main=[[-3,39.4],[-3,38],[-3,32],[-2.4,30.9],[-.65,29.8],[1.5,29],[2,27.4],[2,22.6],
    [2.7,21.3],[4.5,19.8],[5,18.3],[5,13.7],[4.5,12.6],[2,12.1]];
  const lane=[main[4],[-3.6,29.1],[-6.3,29],[-8,28.2],[-8.75,26],[-8,23],[-7.3,21],
    [-5.7,19.6],[-4.7,17.4],[-5,14],[-4.2,12.6],[-2,12],main[main.length-1]];
  const links=[[main[8],[.8,20.9],[-2,21.6],lane[7]],
    [main[5],[4.8,29.1],[7,28.4],[10,27.9],[12,28]],
    [lane[11],[0,11],[0,9],[0,7.56]]];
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
          const u=x+side*.51;
          piece(new T.BoxGeometry(1.014,.226,.398).translate(u,y-.092,v),
            ['#c5ac86','#b39874','#d2b88e'][(j+side+2)%3],'stone');
        }
      }
      for(let j=0;j<32;j++){
        const u=-9.5+j*.61;
        if(Math.abs(u-x)<1.86 || Math.abs(u-bend)<3.05) continue;
        const v=lip(u,i);
        for(let k=0;k<3;k++){
          const r=.32+.08*hash(j,k);
          piece(stoneForm(r,532+j+61*k,true).scale(1.23,.86,1)
            .translate(u+.11*(k%2),at(u,v-.57)-.25-.465*k,v-.2+.24*k),
            ['#a78e70','#84765e','#b9a17c','#998264'][(j+k)%4],'stone');
        }
      }
    }
    // A few patches of old paving, worn away on the approach.
    for(let j=0;j<110;j++){
      const x=-3.65+(j%14)*.55+.18*(j%2),z=27.8+Math.floor(j/14)*.398-.15*x;
      if(segD(x,z,-1.9,29.6,2.65,28.8)>1.43 || hash(j,42)<.27) continue;
      piece(new T.CylinderGeometry(.244,.262,.074,6).scale(1,.99,.79)
        .rotateY(.31*hash(j,3)).translate(x,at(x,z)-.013,z),
        ['#ceaa7e','#c29c71','#dabc90'][j%3],'stone');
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
        [9.4,21.3],[-1.8,18.2],[-8.6,16.3],[7.6,12.9]]){
      const tree=propTree('tree',349+Math.round(z*7),1);
      tree.scale.setScalar(.85+.33*hash(x,z));place(tree,x,z,.49);
    }
  }
  return {cx,cz,half,deck,height,bank,grade,path,dress,main,lane,links,tour};
}
