// North-west playtest, 14 Dec 2026. A grid is a ruler for authoring.
// Progress is a crossing that connects entire regions, never a tile mask.
// One monotone cross-section through the waterline. The old raised lip
// was narrower than a grid diagonal and aliased into a row of teeth.
function riverBankHeight(y,d,shallow,level){
  const deep=1-shallow;
  const bed=level-.16-.91*deep*(1-smooth(-1.04,.12,d));
  const shoulder=.065*deep*smooth(-.2,.45,d)*(1-smooth(.45,1.05,d));
  return bed+(y+shoulder-bed)*smooth(-.24,.57,d);
}
function northwestMap(scale=0){
  const brook=new URLSearchParams(location.search).get('brook')==='1'?terrainBrook(scale,new URLSearchParams(location.search).has('mill')):null;
  const village=brook?null:villagePlan();
  // Keep the mill, bridge and falls in metres. Only the watershed grows.
  // 8 × 8 means 64 dry areas on this island. The sampling bounds include
  // water and are independent of the coast. Keep the two old map studies.
  const size=new URLSearchParams(location.search).get('size');
  const large=!!brook?.mill && size!=='64', island=large && size!=='96';
  const span=(island?16:large?12:8)*GS,mid=4*GS,lo=mid-span,hi=mid+span;
  // Extend the east and west headlands, leaving the retreat, north shell
  // bed and southern walking beaches in their original positions.
  const radius=island?61.8:span;
  const headland=(x,z)=>island?2.1*smooth(22,43,Math.abs(x-mid))*(1-smooth(24,41,Math.abs(z-mid))):0;
  const coast=(x,z)=>Math.hypot(x-mid,z-mid)-headland(x,z)-radius*(.949+.033*Math.sin(.21*x+.09*z)+.045*Math.cos(.18*z-.06*x))
    +5.3*Math.exp(-((x-3)**2+(z-59)**2)/88)+4.8*Math.exp(-((x-58)**2+(z-4)**2)/105);
  const edge=(x,z)=>large?Math.max(coast(x,z),Math.abs(x-mid)-span+1.6,Math.abs(z-mid)-span+1.6):Math.max(Math.abs(x-mid)-span+1.6+.64*Math.cos(.53*z),
    Math.abs(z-mid)-span+1.6+.73*Math.sin(.63*x),Math.hypot(x-mid,z-mid)-span*1.215);
  const channel=x=>2.79+.26*Math.sin(.94*x)+smooth(6,23,x)*(11.6+2.35*Math.sin(x*.39));
  function split(z){
    const natural=mid+smooth(4,11,Math.abs(z-28))*(2.5*Math.sin(.34*z)+1.4*Math.cos(.65*z));
    return layout?natural+(14.1-natural)*(1-smooth(9,14,Math.abs(z))):natural;
  }
  const width=x=>1.15+.68*smooth(0,6,x)+.24*Math.cos(x*.91);
  // Each basin joins a live channel. The signed distance drives the
  // water mesh, sandy littoral shelf, terrain, collision and picking.
  const lakes=island?[
    {name:'camp',x:28.6,z:14.65,rx:7.45,rz:5.12,across:false,offset:4.7},
    {name:'pines',x:16.5,z:-22,rx:5.9,rz:7.4,across:true,offset:-3.8},
    {name:'meadow',x:16,z:52,rx:6.55,rz:7.75,across:true,offset:3.9}
  ]:[];
  function lakeBank(x,z){
    for(const l of lakes){
      const u=x-l.x,v=z-l.z;
      if(Math.abs(u)>l.rx+6 || Math.abs(v)>l.rz+6)continue;
      const bend=.68*Math.sin(v*.68)+.34*Math.sin(v*1.14);
      const bay=.36*Math.sin(.82*u)+.25*Math.cos(.53*u+.62*v);
      const d=(Math.hypot((u-bend)/l.rx,(v-bay)/l.rz)-1)*Math.min(l.rx,l.rz);
      // Protect the raised cottage and its garden south of the fishing dock.
      return l.name==='camp'?Math.max(d,z-15.15-5.3*smooth(26,32,x)):d;
    }
    return 100;
  }
  const bank=(x,z)=>Math.min(layout?layout.bank(x,z):100,lakeBank(x,z),brook?brook.bank(x,z):100,Math.abs(z-channel(x))-width(x),Math.abs(x-split(z))-1.86);
  const study=new URLSearchParams(location.search);
  const yard=island && study.get('start')==='home'?brookYardPlan():null;
  const layout=yard && !yard.previous && (morningPlan(study)||homeStudy(study));
  if(layout){
    yard.study=layout;if(layout.preview||layout.opening)yard.spawn=layout.spawn;
    yard.clearing=(x,z)=>x>15 && x<47 && z> -18 && z<11;
  }
  if(yard) brook.starts.home=yard.spawn;
  const retreat=yard && !yard.previous?brookBeachHouse(false,0):
    island && study.get('start')==='retreat'?brookBeachHouse(study.get('tilt')==='east',({1:1,2:2})[study.get('level')]||3):null;
  const tide=island?brookTide(edge,bank):null;
  if(tide){
    Object.assign(brook.starts,{tide:[29,-36],resources:[-11.65,62.9]});
    tide.unlocked=study.get('swim')==='1';
  }
  const ford=x=>Math.min(Math.abs(x+5),Math.abs(x-32));
  // Temporary routes across the watershed, including all five outlets.
  // Switch back to the original gates with &fords=original.
  const crossings=[];
  if(island && study.get('fords')!=='original'){
    for(const z of [-33,layout?-18:-15,layout?10.75:0,45,63]) crossings.push([split(z),z,true]);
    for(const x of [-28,-15,46,64]) crossings.push([x,channel(x),false]);
    for(const x of [-26,-13,7]) crossings.push([x,35+1.55*Math.sin(.43*x)+.67*Math.sin(.83*x),false]);
    for(const l of lakes)crossings.push([l.x+(l.across?0:l.offset),l.z+(l.across?l.offset:0),l.across,l.across?10:6]);
  }
  function shallows(x,z){
    const lake=lakeBank(x,z);
    let depth=lake<4?smooth(-2.2,-1.27,lake)*(1-smooth(.65,2.38,lake))*smooth(-2,-.92,bank(x,z)):0;
    for(let i=0;i<crossings.length;i++){
      const c=crossings[i],dx=Math.abs(x-c[0]),dz=Math.abs(z-c[1]);
      // The northern approach climbs the pine ridge. Spread its rise
      // along the trail instead of leaving a step at the water's edge.
      const reach=c[3]||4.5,end=reach+(c[3] && c[1]<0?11:3.5);
      if(dx>end || dz>end) continue;
      const w=c[3]?1.03:1.65;
      depth=Math.max(depth,(1-smooth(w,w+2.15,c[2]?dz:dx))*(1-smooth(reach,end,c[2]?dx:dz)));
    }
    return depth;
  }
  // Level shelves below the bluffs. Widen them at the two southern coves
  // and taper back to the original bank at river mouths to keep fords intact.
  function shelf(x,z,e){
    if(!island || e< -17) return 0;
    const cove=smooth(47,60,z)*Math.max(1-smooth(10,21,Math.abs(x+10)),1-smooth(9,19,Math.abs(x-34)));
    const width=3.9+.55*Math.sin(.18*x+.14*z)+4*cove;
    return smooth(-width-8,-width,e)*smooth(1,5,bank(x,z));
  }
  const shore=(x,z)=>smooth(brook?.mill && x<0?-4.3:-6,-1.7,edge(x,z));
  const trail=brook?brook.tour:village?[[0,43],[0,28],[0,9]]:[[0,43],[-1,39],[-5,35],[-5,30],[0,28],[2,22],[0,16],[0,9]];
  const eastBridge=[[12,28],[20,28]],eastFord=[[32,22],[32,8]];
  const east=brook?.mill?[...eastBridge,[22,27],[25.5,25.5],[29,25.8],[32,27.6],[31.5,25],...eastFord,[35,4],[36,-4]]:[...(brook?[]:[[0,28]]),...eastBridge,[26,25],...eastFord,[35,4],[36,-4]];
  const routes=brook?[east]:[trail,east];
  // Three spurs and a loop leave the through path at existing gates. Keep both
  // northern trails on their own side of the deep river.
  const walks=large?[
    [[-5,-8.25],[-5,-10],[-9,-10],[-12,-11],[-11,-13],[-8,-14],[-4,-15]],
    [[35,-4],[38,-7],[39,-11],[37,-14],[33,-16],[28,-15],[25,-12]],
    [[-3,39.4],[-5,42],[-8,43],[-12,42],[-15,40]],
    [[36,35],[39,36],[42,40],[42,44],[39,47],[34,49],[29,48],[25,45],[25,41],[27,38]]
  ]:[];
  if(island){
    walks[0].push([-6,-20],[-11,-23],[-16,-22]);
    walks[1].push([24,-17],[28,-23],[35,-26],[40,-24]);
    walks[2].push([-17,44],[-14,48],[-8,51],[-2,50]);
    walks[3].splice(5,2,[43,50],[40,55],[33,58],[27,56],[24,51]);
  }
  // Keep the walk along the sand unpaved. Only the approaches wear a path.
  const beaches=island?[
    [[-19,64],[-15,65],[-10,65],[-6,66],[-2,69],[0,71]],
    [[25,69],[30,69],[33,68],[37,66],[41,64],[45,61]]
  ]:[];
  if(island){
    walks.push([[-8,51],[-11,55],[-12,60],beaches[0][2]],
      [[33,58],[36,61],[36,64],beaches[1][3]]);
    Object.assign(brook.starts,{lake:[28.5,8.5],pinesLake:[24,-25.8],meadowLake:[24,55.9]});
    Object.assign(brook.starts,{strand:beaches[0][2],cove:beaches[1][3]});
  }
  if(layout){
    east.splice(-2,2,[33,4],[33,0],[32,-4]);
    walks[1].splice(0,6,[32,-4],[31.6,-7],[31.5,-11],[30,-15],[28,-16],[25,-16]);
    routes.push([[31.5,-11],[37.5,-11.4],[42,-11.4]],[[33,3.5],[37.7,3.5],[38,1]],
      [[33,4],[30.5,4.7],[27.5,5],[25.5,6],layout.bay?[23.5,6]:[21.5,5]],
      [[27.5,5],[28.5,7.4],[28.5,9.3]]);
  }
  if(layout&&!layout.preview){
    // Public trail stops at camp. West Bay builds the internal links.
    east.splice(east.findIndex(a=>a[0]===32&&a[1]===8)+1);
    routes.length=1;
    routes.push(...walks.filter((_,i)=>i!==1),walks[1].slice(6));
    if(layout.opening)routes.push(...layout.paths);
  }else routes.push(...walks);
  if(large) Object.assign(brook.starts,{pines:[-8,-14],upland:[37,-14],coastline:[39,47],south:[-8,43]});
  function path(x,z){
    let d=brook?brook.path(x,z):village?village.path(x,z):100;
    for(const line of routes) for(let i=1;i<line.length;i++){
      const a=line[i-1],b=line[i];
      d=Math.min(d,segD(x,z,a[0],a[1],b[0],b[1]));
    }
    return d;
  }
  // Beyond the falls the river bends east and joins a second channel.
  // Lower both the bed and water at the beaches to meet the sea.
  const surface=(x,z)=>1.91-2.19*shore(x,z);
  const spring=x=>-5.63+.52*Math.sin(1.43*x);
  function source(x,z){
    const u=clamp(x,-7.12,-2);
    return Math.min(Math.hypot(x-u,z-spring(u))-.58,Math.hypot(x+7.12,z-spring(-7.12))-.94);
  }
  function shape(x,z,y){
    const d=bank(x,z),s=shore(x,z);
    if(large){
      // Ease the high plateau down before the sand. The two lobes west
      // of the steps carry the silhouette of the mill ridge inland.
      const rise=(cx,cz,w,h)=>1-smooth(.16,1,Math.hypot((x-cx)/w,(z-cz)/h));
      y+=2.35*rise(-4,-20,14,9)+2.6*rise(27,-13,13,12)+1.4*rise(45,-2,10,9)
        +2.1*rise(-16,14,9,10)+1.15*rise(-18,26,8,11)+1.1*rise(46,27,10,13)
        +.72*rise(29,48,13,10)+.67*rise(-7,45,10,7);
      if(island) y+=1.8*rise(-23,-10,14,12)+1.4*rise(37,-25,14,10)
        +1.25*rise(-30,20,11,15)+1.7*rise(59,33,12,16)
        +.83*rise(-5,52,10,9)+.9*rise(35,59,15,10);
      y+=(2-y)*smooth(-9,-3,edge(x,z));
    }
    if(x>9 || z>5.4 || x< -9 || island && z< -12 && x>0){
      const hill=Math.hypot((x-36)/9,(z+4)/9);
      const knoll=Math.hypot((x-32)/7,(z-33)/6);
      const high=1.5*(1-smooth(.34,1,hill))+.83*(1-smooth(.3,1,knoll));
      y+=high+.072*Math.sin(x*.92+z*.48)*smooth(.45,1.3,d);
      if(brook) y=brook.grade(x,z,y);
      const wade=brook && z>30?0:1-smooth(.8,1.36,ford(x));
      const cut=shallows(x,z)*(x>20 && z>15 && z<26?1-smooth(.62,2.1,d):1);
      y=riverBankHeight(y+(2.02-y)*cut,d,Math.max(cut,wade),1.91);
    }
    // Grade the village terrace only. Preserve the existing riverbanks.
    if(village && z>9 && z<44 && Math.abs(x)<13){
      const blend=smooth(9,10.6,z)*(1-smooth(41.5,44,z))*(1-smooth(11.9,13,Math.abs(x)))*smooth(.15,.83,d);
      y+=(2.08+.22*(1-smooth(16,23,z))+.12*smooth(30,36,z)-y)*blend;
      return y+(Math.min(y-2.17,.03)-y)*s*(1-blend);
    }
    if(layout)y=layout.grade(x,z,y,d);
    else if(yard) y=yard.grade(x,z,y);
    const grade=y+(Math.min(y-2.17,.03)-y)*s;
    const ground=grade+(.12-grade)*shelf(x,z,edge(x,z));
    return retreat?retreat.grade(x,z,ground,edge(x,z)):ground;
  }
  function dress(scene,piece,place,m){
    const at=m.field.at;
    // One trimmed surface avoids a double layer where the streams meet.
    const n=span*8,row=n+1,g=new T.PlaneGeometry(1,1,n,n),p=g.attributes.position,colors=[],ix=[];
    for(let j=0;j<=n;j++) for(let i=0;i<=n;i++){
      const x=lo+i*.25,z=lo+j*.25,k=j*row+i,d=bank(x,z);
      p.setXYZ(k,x,surface(x,z),z);
      const c=new T.Color('#115a78').lerp(new T.Color('#8ddcd0'),.1+.36*smooth(-1.3,.12,d)+.47*shallows(x,z));
      colors.push(c.r,c.g,c.b);
      if(i<n && j<n && bank(x+.125,z+.125)<.38 && edge(x,z)<.2)
        ix.push(k,k+row,k+1,k+row,k+row+1,k+1);
    }
    g.setIndex(ix);g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals();
    const river=new T.Mesh(g,islandTint('water',{vertexColors:true,transparent:true,opacity:.72,side:T.DoubleSide}));
    river.material.userData.noSnow=1;
    if(m.optics) m.optics.surface(river,'river');
    river.receiveShadow=!gfxLow;river.renderOrder=1;scene.add(river);m.riverMesh=river;
    const bridge=terrainBridge(2.025),deck=bridge.build(scene).mesh;
    deck.scale.x=2.7/bridge.end;deck.position.set(mid,0,28);deck.visible=!!brook?.mill;
    m.eastDeck=deck;
    if(!brook?.mill) for(const x of [13.3,18.7]) for(const z of [26.88,29.12]){
      piece(new T.CylinderGeometry(.085,.12,1,8).translate(x,2.4,z),'#885434','wood');
      piece(new T.CylinderGeometry(.13,.13,.14,8).translate(x,2.73,z),'#dc432b','cloth');
    }
    for(let i=0;i<42;i++){
      const x=32+1.42*(hash(i,6)-.5),z=channel(x)+(hash(i,43)-.5)*width(x)*2;
      piece(stoneForm(.067+.073*hash(i,1),211+i,true).scale(1,.51,1).translate(x,at(x,z),z),'#c6aa81','stone');
    }
    for(let i=0;i<38;i++){
      const x=-5.72+1.44*hash(i,8),z=spring(x)+.94*(hash(i,3)-.5);
      piece(stoneForm(.05+.065*hash(i,4),114+i,true).scale(1,.51,1).translate(x,at(x,z),z),'#be9c72','stone');
    }
    // Broken outcrops just beyond the lip. Follow the measured contour,
    // leaving gaps and keeping the high side clear for feet and shadows.
    const summit=m.pennant.parent.position;
    for(let j=0;j<12;j++){
      const z=summit.z-2.8+j*.47+.12*hash(j,12);
      for(let x=summit.x;x<mid;x+=.12){
        if(m.wall(x,z) || at(x,z)<3) break;
        if(m.field.walkable(x,z)) continue;
        const r=.18+.19*hash(j,31);
        piece(stoneForm(r,850+j,false).scale(1.13,.77,1.24).translate(x+.12,at(x+.12,z)-.045,z),
          j%3?'#ae8863':'#d2ad81','stone');
        break;
      }
    }
    if(brook) brook.dress(scene,piece,place,m);
    if(retreat?.level) retreat.build(scene,piece,m);
    const used=[];
    for(let i=0;i<(island?810:large?530:165) && used.length<(island?(gfxLow?124:196):large?(gfxLow?92:136):64);i++){
      const x=lo+span*2*hash(i,33),z=lo+span*2*hash(i,57);
      if(shallows(x,z)>.5 || retreat?.clear(x,z) || yard?.clearing(x,z) || island && shelf(x,z,edge(x,z))>.88) continue;
      if((large && (!m.field.walkable(x,z,.65) || m.headwater(x,z))) || (x<10 && z<11 && (!large || x> -10 && z> -13)) || edge(x,z)>-2.1 || bank(x,z)<1.18 || path(x,z)<1.9 ||
         used.some(([a,b])=>Math.hypot(a-x,b-z)<3.1)) continue;
      if(brook && z>10 && z<40 && x> -11 && x<10) continue;
      if((brook || village)?.inside(x,z,1.9)) continue;
      used.push([x,z]);
      if(lot && Math.hypot(x-lot.x,z-lot.z)<4.4) continue;
      const tree=propTree(shore(x,z)>.52?'palm':z<6?'pine':'tree',559+i,1);
      tree.scale.setScalar(.85+.6*hash(i,24));place(tree,x,z,.55);
    }
    for(let i=0;i<(island?550:large?370:210);i++){
      const x=lo+span*2*hash(i,42),z=lo+span*2*hash(i,19);
      if(shallows(x,z)>.5 || retreat?.clear(x,z) || yard?.clearing(x,z) || island && shelf(x,z,edge(x,z))>.88) continue;
      if((large && (!m.field.walkable(x,z,.65) || m.headwater(x,z))) || (x<10 && z<11 && (!large || x> -10 && z> -13)) || edge(x,z)>-.92 || bank(x,z)<.36 || path(x,z)<1.35) continue;
      if((brook || village)?.inside(x,z,.85)) continue;
      if(lot && Math.hypot(x-lot.x,z-lot.z)<3.35) continue;
      const r=.13+hash(i,22)*.39;
      piece(stoneForm(r,333+i,true).scale(1,.8,1).translate(x,at(x,z),z),'#978572','stone');
    }
  }
  const lot=!brook && !village && cottageCompare?{x:6,z:24.6}:null;
  return {lakes,lakeBank,crossings,shallows,yard,retreat,tide,large,walks,beaches,brook,village,lot,span,mid,lo,hi,spring,source,edge,channel,split,bank,ford,shape,surface,shore,path,dress,trail,east,eastBridge,eastFord};
}
