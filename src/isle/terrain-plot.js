// Reserved home plots. home.pos is the centre of the building area, the back
// three rows. The front row stays open for the step, the door and the mailbox.
// Preview, construction, saves, spawns and paths all read these numbers.
// Only functions here: earlier files call them once the island is running.
function hmPlot(owner,[x,z]){
  // Pip has 5 x 4 tiles and each neighbour 4 x 4. One tile is 1.1 units.
  const w=owner==='pip'?2.75:2.2,back=1.65,front=2.75;
  return {x,z,w,back,front,row:1.65,door:[x,z+2],stand:[x,z+3.3],
    corners:[[x-w,z-back],[x+w,z-back],[x-w,z+front],[x+w,z+front]],
    contains:(u,v,pad=0)=>Math.abs(u-x)<w+pad&&v>z-back-pad&&v<z+front+pad,
    touches:(u,v,r)=>Math.max(0,Math.abs(u-x)-w)**2+Math.max(0,z-back-v,v-z-front)**2<r*r,
    // Bare ground under the building and up to its step. The rest is short grass.
    soil:(u,v)=>Math.abs(u-x)<(owner==='pip'?2.2:1.76)&&Math.abs(v-z)<1.57||Math.abs(u-x)<.62&&v>z&&v<z+2.75};
}
// One island-wide tile grid. Every plot edge falls on the same lines, so rows,
// doorsteps and the gaps between homes always come out in whole tiles.
function hmPlotSnap(owner,x,z){
  const odd=owner==='pip'?.55:0,on=(v,o)=>Math.round((Math.round((v-o)/1.1)*1.1+o)*100)/100;
  return [on(x,odd),on(z,.55)];
}
function hmPlotGap(a,b){
  return Math.max(Math.abs(a.x-b.x)-a.w-b.w,Math.abs(a.z-b.z)-a.back-a.front);
}
// A friend waits beside the door, on the side away from their own mailbox.
function hmIdle(plan,{owner,pos:[x,z]}){
  return [x+(plan.posts?.[owner]?.[0]>x?-1.4:1.4),z+2.2];
}
function hmPlots(plan){return plan.homes.map(h=>hmPlot(h.owner,h.pos));}
function hmOnPlot(plan,x,z,pad=0){return hmPlots(plan).some(p=>p.contains(x,z,pad));}
// Search outward for the nearest open patch, always the same one for a save.
function hmNearest(x,z,clear,reach=620){
  for(let i=0;i<reach;i++){
    const u=x+.4*Math.sqrt(i)*Math.cos(i*2.4),v=z+.4*Math.sqrt(i)*Math.sin(i*2.4);
    if(clear(u,v))return [u,v];
  }
}
// Walls only. Circles include Pip's body and end where the open row begins.
function hmPlotBlocks({x,z},level,turned=false){
  if(!level)return [-.89,0,.89].map(dx=>[x+dx,z,1.23]);
  // The house grows sideways: a room behind, then the left wing and the right.
  const sides=[[-1.6,level>3],[1.6,level>4]].flatMap(([dx,built])=>built?[[dx,-.65,.9],[dx,.55,.9]]:
    [[Math.sign(dx)*1.85,.95,.62],...(level>2?[[dx,-.7,.95]]:[])]);
  return [[-.5,-.05,.9],[.5,-.05,.9],[-.5,.75,.9],[.5,.75,.9],...(level>2?[[-.5,-.65,.9],[.5,-.65,.9]]:[]),...sides,...(level>6?[[(turned?-1:1)*1.7,1.05,.64]]:[])]
    .map(([dx,dz,r])=>[x+dx,z+dz,r]);
}
// One ball of a clipped hedge: small pointed leaves, folded along the middle,
// so it belongs with the tree crowns.
function hmClipped(r,seed){
  const v=[],n=gfxLow?22:46,at=new T.Vector3(),down=new T.Vector3(),side=new T.Vector3(),up=new T.Vector3(0,1,0);
  for(let i=0;i<n;i++){
    const h=1-1.55*(i+.5)/n,a=i*2.39996+seed,d=Math.sqrt(1-h*h);
    at.set(Math.cos(a)*d,h,Math.sin(a)*d);side.crossVectors(up,at).normalize();down.crossVectors(at,side).normalize().negate();
    if(h>.86)down.set(Math.cos(a),0,Math.sin(a)); // the top leaves fan outwards
    const l=r*(.62+.2*hash(i,seed)),w=l*.36,p=(f,s,o)=>{
      const q=at.clone().multiplyScalar(r*(.9+o)).addScaledVector(down,f*l).addScaledVector(side,s*w);
      return [q.x,q.y*.9,q.z*.92];
    };
    const base=p(-.45,0,.02),left=p(.02,-1,.04),right=p(.02,1,.04),mid=p(.05,0,.13),tip=p(.62,0,.16);
    v.push(...base,...left,...mid,...left,...tip,...mid,...tip,...right,...mid,...right,...base,...mid);
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.computeVertexNormals();return g;
}
// Stepping stones to the door and a clipped hedge in both front corners. All
// flat or evergreen, so nothing here looks like a find to pick up.
function hmEntrance(add,oval,plot,open){
  for(const [x,z,r] of [[-.15,1.97,.33],[.15,2.29,.35],[-.13,2.61,.33]])
    add(cyl(r,r+.03,.09,10).scale(1.2,1,.37).rotateY(x).translate(x,.03,z),x>0?'#f0cf97':'#e6bd83','clay');
  for(const s of [-1,1]){
    for(const [x,z,r] of [[.24,2.5,.2],[.56,2.55,.17],[.84,2.57,.135],[.2,2.2,.15]]){
      const u=s*(plot.w-x);
      if(open(plot.x+u,plot.z+z)){
        oval(u,r*.72,z,r*.9,r*.82,r*.84,'#2f5f33','leaf',x*9);
        add(hmClipped(r,x*9+s).translate(u,r*.72,z),(a,b,c,i)=>new T.Color(x<.3?'#4d8442':'#639a4b').multiplyScalar(.8+.4*clamp(b/(r*1.7),0,1)+.14*hash(i>>2,31)),'leaf');
      }
    }
  }
}
// A home and its front garden are one drawing. Meshes that already share a
// finish become a single piece, in the model's own space.
function hmFuse(model){
  const sets=new Map(),back=new T.Matrix4();
  model.updateMatrixWorld(true);back.copy(model.matrixWorld).invert();
  model.traverse(o=>{
    if(!o.isMesh||o.isInstancedMesh||o.geometry.index||o.geometry.hmPose||o.name==='Tent shine')return;
    const id=o.material.uuid+Object.keys(o.geometry.attributes);
    if(!sets.has(id))sets.set(id,[]);
    sets.get(id).push(o);
  });
  for(const list of sets.values()){
    if(list.length<2)continue;
    const whole=new T.BufferGeometry(),parts=list.map(o=>o.geometry.clone().applyMatrix4(back.clone().multiply(o.matrixWorld)));
    for(const [name,{array,itemSize,normalized}] of Object.entries(parts[0].attributes)){
      const all=new array.constructor(parts.reduce((n,g)=>n+g.attributes[name].array.length,0));
      let n=0;
      for(const g of parts){all.set(g.attributes[name].array,n);n+=g.attributes[name].array.length;}
      whole.setAttribute(name,new T.BufferAttribute(all,itemSize,normalized));
    }
    const mesh=new T.Mesh(whole,list[0].material);
    mesh.castShadow=list[0].castShadow;mesh.receiveShadow=list[0].receiveShadow;
    Object.assign(mesh.userData,list[0].userData);delete mesh.userData.eaves;
    for(const o of list){let g=o.parent;g.remove(o);while(g!==model&&!g.children.length){const up=g.parent;up.remove(g);g=up;}}
    for(const g of parts)g.dispose();
    model.add(mesh);
  }
}
// A tree Pip planted moves off a reserved plot to the nearest good ground. It
// keeps its size and saved history, because home remembers where it first grew.
function hmMoveTree({plan,m,blocks},t,homes,avoid){
  const at=m.field.at,[,,r]=t.block,plots=homes.map(h=>hmPlot(h.owner,h.pos));
  if(homes.length<3)plots.push(...plan.sites.map(pos=>hmPlot('west',pos)));
  const side=plan.startBank?.(t.x,t.z);
  const clear=(u,v,strict)=>!m.wall(u,v)&&plan.startBank?.(u,v)===side&&plan.edge(u,v)<-5&&plan.bank(u,v)>2.2&&!(plan.ridge&&v< -8)&&
    Math.abs(at(u,v)-at(t.x,t.z))<(strict?.5:3)&&(!plan.plaza||plan.plaza(u,v)>1.3)&&
    segD(u,v,...plan.spawn,...plan.host)>1.7&&
    plots.every(p=>!p.contains(u,v,1.25)&&!(strict&&Math.abs(u-p.x)<p.w+.6&&v>p.z&&v<p.z+9))&&
    blocks.every(b=>b===t.block||Math.hypot(u-b[0],v-b[1])>b[2]+r+1.15)&&
    m.trees.every(o=>o===t||Math.hypot(u-o.x,v-o.z)>3.2)&&
    avoid.every(([x,z])=>Math.hypot(u-x,v-z)>r+1.1);
  const pos=hmNearest(t.x,t.z,(u,v)=>clear(u,v,true))||hmNearest(t.x,t.z,(u,v)=>clear(u,v),7000);
  if(!pos)return false;
  hmSetTree(m,t,pos);plan.built=(plan.built||0)+1;
  return true;
}
// Saves name a tree by where it stood. Later layouts and plots may have moved it.
function hmTreeAt(plan,m,pos){
  const same=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])<.01;
  const moved=plan.treeMoves?.find(t=>same(t,pos)),target=moved?moved.slice(2):pos;
  return m.trees.find(t=>same([t.x,t.z],target))||m.trees.find(t=>t.home&&same(t.home,target));
}
function hmSetTree(m,t,[x,z]){
  const lift=m.field.at(x,z)-m.field.at(t.x,t.z);
  t.home??=[t.x,t.z];
  t.x=t.block[0]=x;t.z=t.block[1]=z;t.top+=lift;
  t.g.position.set(x,t.g.position.y+lift,z);
}
// Accepting a site and loading a journal must leave exactly the same world.
function hmSettlePlot({plan,m,blocks,craft,place,scene},home,model,{homes=[...plan.homes,home],avoid=[],keep=t=>t.cut||t.planted,post=true}={}){
  const plot=hmPlot(home.owner,home.pos);
  for(const t of hmPlotTrees(m,plot)){
    if(!t.cut)t.g.visible=true;
    if(keep(t)&&hmMoveTree({plan,m,blocks},t,homes,avoid))continue;
    scene.remove(t.g);m.trees.splice(m.trees.indexOf(t),1);
    const i=blocks.indexOf(t.block);
    if(i>=0)blocks.splice(i,1);
  }
  plan.homes.push(home);
  m.buildings.add(model);(plan.shelters??={})[home.owner]=model;
  let solid=hmPlotBlocks(plot,0),built=0,flip=false,shape='';
  blocks.push(...solid);
  if(home.owner==='pip'){
    plan.pipShelter=model;
    // The cottage replaces the tent's collision and camera profile with its own.
    plan.refreshShelter=house=>{
      const step=hmBefore&&house.level?7:house.level,turned=house.side===1;
      if(built!==step||flip!==turned){
        built=step;flip=turned;
        for(const b of solid)blocks.splice(blocks.indexOf(b),1);
        solid=hmPlotBlocks(plot,built,turned);blocks.push(...solid);
        plan.built=(plan.built||0)+1;
      }
      const now=house.level?plan.cottageVersion:'';
      if(now!==shape){shape=now;m.buildings.refresh(model);}
    };
  }
  if(plan.days&&post)hmPlacePost(plan,home,craft,place,m,blocks);
  for(const s of [-1,1])plan.mow(plot.x+s*(plot.w-1.3),plot.z+.55,2.6);
  return plot;
}
function hmPlotTrees(m,plot){
  return m.trees.filter(t=>t.g.userData.campTree&&plot.touches(t.block[0],t.block[1],t.block[2]+.24));
}
// Flat pieces of the placement drawing, merged so each colour is one draw.
function hmPlotSheet(rects,material){
  const pos=[],index=[];
  for(const [x,z,w,d] of rects){
    const n=pos.length/3;
    pos.push(x-w/2,0,z-d/2,x+w/2,0,z-d/2,x-w/2,0,z+d/2,x+w/2,0,z+d/2);
    index.push(n,n+2,n+1,n+1,n+2,n+3);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(index);
  const mesh=new T.Mesh(g,material);mesh.renderOrder=4;
  return mesh;
}
function hmPlotDrawing(owner,paint){
  const {w,back,front,row}=hmPlot(owner,[0,0]),g=new T.Group(),t=1.1;
  const dash=(x,z,length,along)=>{
    const n=Math.round(length/.55),list=[];
    for(let i=0;i<n;i++){const s=(i+.5)*length/n-length/2;list.push(along?[x+s,z,.36,.085]:[x,z+s,.085,.36]);}
    return list;
  };
  // The building tiles are filled. The entrance row is an open, golden strip.
  const tiles=[],yard=[];
  for(let i=0;i<Math.round(2*w/t);i++){
    for(let j=0;j<3;j++)tiles.push([-w+(i+.5)*t,-back+(j+.5)*t,t-.07,t-.07]);
    yard.push([-w+(i+.5)*t,row+t/2,t-.07,t-.07]);
  }
  g.add(hmPlotSheet(tiles,paint.fill),hmPlotSheet(yard,paint.open));
  const edge=[...dash(0,-back,2*w,true),...dash(0,front,2*w,true),...dash(0,row,2*w,true),
    ...dash(-w,.55,back+front,false),...dash(w,.55,back+front,false)];
  const line=hmPlotSheet(edge,paint.line);line.position.y=.02;g.add(line);
  // A doormat, and arrows on both sides of Pip, show the way to the door.
  const mark=[[0,1.86,.98,.3]];
  for(const s of [-1,1])for(let i=0;i<6;i++)mark.push([s*(w>2.5?1.1:1.65),1.96+i*.085,.1+i*.12,.086]);
  const door=hmPlotSheet(mark,paint.door);door.position.y=.026;g.add(door);
  return g;
}
