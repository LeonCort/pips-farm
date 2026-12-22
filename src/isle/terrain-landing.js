// The first boat. Keep authored positions here so the camp can move without
// moving the shoreline, traversal rules or the conversation sequence.
function landingFilm(){
  return islandFinish.lighting&&terrainRefine&&new URLSearchParams(location.search).get('film')!=='previous';
}
function landingIsland(lineup=false,days=false){
  const spawn=[0,24],host=[0,7],west=[-14,2],east=[19,4];
  if(lineup)spawn.splice(0,2,-.48,7.3);
  const river=[[-25,39],[-24,22],[-27,12],[-24,5],[-25,-8],[-17,-15],[-5,-14],[4,-17],[19,-13],[28,-16],[48,-14]];
  if(days)river.splice(4,7,[-24,-1],[-17,-8],[-5,-6],[4,-9],[19,-5],[28,-8],[48,-7]);
  function bank(x,z){
    let d=99;
    for(let i=1;i<river.length;i++)d=Math.min(d,segD(x,z,...river[i-1],...river[i]));
    return d-2.05-.18*Math.sin(.53*x+.47*z);
  }
  const edge=(x,z)=>31*(Math.pow((x/38)**4+(z/28)**4,.25)-1)+.67*Math.sin(.36*x+.25*z)+.48*Math.cos(.42*z-.12*x);
  const plaza=(x,z)=>Math.pow((x/6.1)**6+((z-6.5)/4.3)**6,1/6);
  const bare=(x,z)=>plaza(x,z)<1.02;
  const tide=brookTide(edge,bank);
  const trees=[[-7,18],[6,19],[10,14],[-11,14],[-18,16],[22,17],[28,14],[-19,7],[8,6],[-9,5],
    [-17,-5],[-7,-6],[2,-10],[12,-6],[25,-7],[29,1],[25,8],[14,9],[9,-1],[-3,0],[5,-3],[-19,11]];
  const wood=[[2,14],[-5,12],[-8,2],[-16,9],[11,8],[17,2],[8,-6],[24,5],[-13,-7],[0,19]];
  const stone=[[-3,15],[7,12],[-11,8],[14,1],[-18,-2],[3,-5],[21,12],[26,-4]];
  // Building centres on the shared tile grid, each with room for a whole plot.
  const sites=[[.55,-6.05],[-17.6,-1.65],[19.8,-1.65]];
  if(days){
    sites.splice(0,3,[.55,15.95],[-16.5,10.45],[19.8,11.55]);
    wood.splice(6,1,[8,1]);wood.splice(8,1,[-13,0]);
    stone.splice(5,1,[3,1]);stone.splice(7,1,[26,2]);
    for(const t of trees)if(t[1]<0&&bank(...t)<1.5)t[1]=0;
  }
  const plan={days,film:days&&!lineup&&landingFilm(),landing:true,lineup,opening:'landing',spawn,host,west,east,plaza,bare,bank,edge,trees,wood,stone,sites,
    paths:[],lane:[],signs:[],landings:[],homes:[],centres:{west:west.slice(),east:east.slice()}};
  if(days&&!lineup&&new URLSearchParams(location.search).get('heights')!=='previous')
    plan.ridge=morningHeadwaters(plan);
  const dev=new URLSearchParams(location.search);
  plan.travel=!!plan.ridge&&dev.get('practice')==='1'&&dev.get('travel')==='1';
  plan.workshop=plan.travel&&dev.get('workshop')==='1';
  plan.inclines=plan.travel&&(plan.workshop||dev.get('incline')==='1');
  plan.routes=plan.travel&&!plan.inclines&&dev.get('routes')==='1';
  if(plan.routes)spawn.splice(0,2,-15,-11.8);
  else if(plan.workshop)spawn.splice(0,2,-14.18,-1.18);
  else if(plan.inclines)spawn.splice(0,2,-13,-10.17);
  else if(plan.travel)spawn.splice(0,2,-13,-4.2);
  plan.festival=!!plan.ridge&&morningFestival();
  if(plan.ridge&&new URLSearchParams(location.search).get('meadow')!=='previous'){
    // Keep tree identities for saved stumps and jobs. Frame the water from
    // both sides of the old crossing without moving either fishing spot.
    sites[0]=[3.85,14.85];
    plan.treeMoves=[[9,-1,7.3,-1],[-7,0,-9,-1.2],[-3,0,-20,0],[2,0,20,0],[12,0,14.8,-1.8],[8,6,6.9,3.3]];
    for(const [a,b,x,z] of plan.treeMoves){
      const tree=trees.find(t=>t[0]===a&&t[1]===b);
      tree[0]=x;tree[1]=z;
    }
    if(new URLSearchParams(location.search).get('groves')!=='previous'){
      // Stagger the skyline across the camera axis. The near trees frame
      // neighbour approaches, leaving gaps behind the fishing spots.
      plan.groves=true;
      for(const [a,b,x,z] of [[-19,11,-12.6,18.3],[-17,0,-15,-2],
        [-11,14,-21.2,11.6],[10,14,12.8,17.4],[14,9,14.4,10.4],[5,-3,31,6.6],
        [7.3,-1,5.15,-3.1],[20,0,21.8,-1],[25,0,27.7,.3],[29,1,29,11.4],[28,14,27,17]]){
        const tree=trees.find(t=>t[0]===a&&t[1]===b);
        tree[0]=x;tree[1]=z;
        const old=plan.treeMoves.find(t=>t[2]===a&&t[3]===b);
        if(old){old[2]=x;old[3]=z;}
        plan.treeMoves.push([a,b,x,z]);
      }
      // Shared by wild grass, ferns and blossom beds, only at construction.
      plan.beds=[[-7.6,17,2.4,1.5],[-18,15,2.6,1.8],[-19,7,2,2.1],[-15,-.6,2.8,1.35],
        [12.6,17,2.8,1.7],[22,15.8,2.1,2.1],[21.9,2.5,1.8,1.15],[26,7,2.8,2.3],[28,1,2.3,1.2],
        [-30,7,1.6,2.5],[-30,-6,2,3],[-23,-15,2.6,2],[-16,-19,3.8,1.7],
        [-8,-11,1.45,1.4],[8,-20,2.7,1.6],[15,-15,3.4,1.7],[24,-14,3,2],[29,-8,2,2]];
    }
    const fork=[0,12.5],bends=[[-5,9.6],[-11,6.6],[5,9.6],[11,6.5]];
    const [w1,w2,e1,e2]=bends;
    plan.clearings={bends,loose:new Set([wood[9],wood[1],wood[4],stone[0]])};
    // Keep the routes fixed when the neighbours walk away.
    const [wx,wz]=west,[ex,ez]=east;
    plan.wear=(x,z)=>1-smooth(.65,1.96,Math.min(
      Math.abs(x-.48*Math.sin((z-12)*.54))+Math.max(0,11-z),
      segD(x,z,...fork,...w1),segD(x,z,...w1,...w2),segD(x,z,...w2,wx,wz),
      segD(x,z,...fork,...e1),segD(x,z,...e1,...e2),segD(x,z,...e2,ex,ez))+.14*Math.sin(x*3.1+z*2.7)+.09*Math.cos(z*5.2-x));
  }
  if(plan.ridge){
    // A westward ray crosses the river an odd number of times on the
    // starting side. Use the same bends for movement and old save positions.
    plan.startBank=(x,z)=>{
      let inside=false;
      for(let i=1;i<river.length;i++){
        const [a,b]=river[i-1],[u,v]=river[i];
        if((b>z)!==(v>z)&&a+(z-b)*(u-a)/(v-b)<x)inside=!inside;
      }
      return inside;
    };
    // Wading shelf, then the original swimming threshold beyond the breakers.
    const deep=tide.depth;
    tide.depth=d=>.26+.26*smooth(0,.84,d)+(deep(d)-.52)*smooth(tide.shallows-.42,tide.shallows,d);
  }
  const brook={lots:[],starts:{home:spawn,tide:[0,-22]},main:[],lane:[],links:[],inside:bare};
  return {harbour:true,brook,tide,yard:{study:plan,spawn,previous:false},mid:0,span:46,lo:-46,hi:46,large:true,
    bank,edge,path:()=>100,shore:(x,z)=>smooth(-5,-3,edge(x,z)),surface:()=>-.26,shallows:()=>0};
}

function landingStory(){
  return [
    {id:'hello',actor:'host',reward:'tent'},
    {id:'pitch',owner:'pip'},
    {id:'report',actor:'host',reward:'blade',next:'west'},
    {id:'help',actor:'west',reward:'tent'},
    {id:'pitch',owner:'west'},
    {id:'report',actor:'host',next:'east'},
    {id:'help',actor:'east',reward:'tent'},
    {id:'pitch',owner:'east'}
  ];
}

// The wild channel belongs to this island. It is also the authority for
// hidden pickups, so the low-detail blades and the GPU turf agree on cuts.
function landingGrass(plan){
  const n=384,data=new Uint8Array(n*n*4);
  const tex=new T.DataTexture(data,n,n,T.RGBAFormat);
  tex.magFilter=tex.minFilter=T.LinearFilter;
  const pixel=(x,z)=>4*(Math.floor((z+48)*4)*n+Math.floor((x+48)*4));
  // Authored pockets leave the walking field quiet. Both graphics paths
  // sample this mask, and the existing journal replays cuts over it.
  const pockets=plan.beds||[[-6,16,3.8,2.7],[8.2,16,2.8,2.65],[15.4,11.8,2.4,1.8],[-17,10,4,3.5],[22,12,4,3],
    [-15,.2,5,2.6],[17,.5,4,3],[27,5,3.8,4],[-20,18,4,3],[14,17,3.5,3.1]];
  for(let j=76;j<308;j++)for(let i=36;i<348;i++){
    const x=(i+.5)/4-48,z=(j+.5)/4-48;
    if(plan.ridge&&(plan.ridge.blocked(x,z)||Math.abs(x+5)<1.4&&z< -10||z< -10&&Math.abs(x)<1.25))continue;
    if(plan.edge(x,z)>-4.9||plan.bank(x,z)<.85||plan.bare(x,z))continue;
    const wave=Math.sin(x*.52+z*.27)+Math.cos(z*.73-x*.23);
    const k=4*(j*n+i);
    if(plan.groves||plan.clearings&&plan.startBank(x,z)){
      let wild=0;
      for(const [u,v,w,h] of pockets){
        if(Math.abs(x-u)>w*1.3||Math.abs(z-v)>h*1.3)continue;
        const r=((x-u)/w)**2+((z-v)/h)**2+.13*wave;
        // A high heart, a lower uneven skirt and a clipped edge use the
        // same two-channel mask on the GPU and in the Low grass batch.
        const drift=plan.groves?.56*(1-smooth(.12,.68,r))+.44*(1-smooth(.62,1.58,r)):1-smooth(.52,1.1,r);
        wild=Math.max(wild,drift);
      }
      const wear=plan.startBank(x,z)?plan.wear(x,z):0;
      data[k]=Math.round(235*wild*(1-wear));
      data[k+1]=Math.round(66*(1-wild)+175*wear);
      continue;
    }
    data[k]=Math.round(235*smooth(-1.65,-.86,wave));
    if(plan.film&&z>plan.host[1]&&z<plan.spawn[1]+1){
      const u=(z-plan.host[1])/(plan.spawn[1]-plan.host[1]);
      const offset=x-plan.host[0]-(plan.spawn[0]-plan.host[0])*u-.55*Math.sin(u*6);
      data[k+1]=Math.round(178*(1-smooth(.6,2.4,Math.abs(offset))));
    }
  }
  for(const pos of [...plan.wood,...plan.stone]){
    const [x,z]=pos;
    if(plan.clearings){
      // A low halo means pick up now. A parted tuft leaves the tip visible
      // while keeping the foot of the find inside the sweepable patch.
      const loose=plan.clearings.loose.has(pos);
      for(let a=-5;a<5;a++)for(let b=-5;b<5;b++){
        const k=pixel(x+a/4,z+b/4),d=(a+.5)**2+(b+.5)**2;
        const rim=1-smooth(8,25,d);
        const h=loose?0:plan.groves?118+smooth(1,8,d)*(b>=0?18:82):128+107*smooth(1,8,d);
        data[k]+=Math.round((h-data[k])*rim);
        // Part the front of a tuft without exposing its sweepable root.
        const trim=loose?210:plan.groves&&b>=0?145:72;
        data[k+1]+=Math.round((trim-data[k+1])*rim);
      }
      continue;
    }
    // Previous layout. A lower tuft frames the tip of a branch or a stone. Keep the centre
    // above the cut threshold, so Pip still needs to sweep to collect it.
    for(let a=-3;a<=3;a++)for(let b=-3;b<=3;b++){
      const k=pixel(x+a/4,z+b/4);
      if(!plan.days){data[k]=240;continue;}
      // Leave a shallow dip on the camera side of the object. The green
      // channel trims the base lawn independently of the wild blade mask.
      const d=(a+.5)**2+(b-.4)**2;
      data[k]=Math.round(54+186*smooth(plan.ridge?9:5,plan.ridge?23:15,d));
      data[k+1]=Math.round(163*(1-smooth(2,10,d)));
    }
  }
  tex.needsUpdate=true;
  // The blade moves from local -X to +X. Use the same projected distance
  // for the turf shader, low-detail clumps and the pickups underneath.
  const sweep=plan.sweep=new T.Vector4(0,0,0,0),edge=plan.cutEdge={value:-2};
  const radius=1.58;
  function fall(x,z){
    const dx=x-sweep.x,dz=z-sweep.y;
    if(dx*dx+dz*dz>=radius*radius)return 0;
    const across=(dx*sweep.z+dz*sweep.w)/radius;
    const forward=(dz*sweep.z-dx*sweep.w)/radius;
    return smooth(0,.52,edge.value-across*(1-.38*forward));
  }
  // Only cull roots in the permanent worn core. Tent previews also use
  // green, so snapshot this once before they can touch the texture.
  if(plan.clearings){
    const worn=new Uint8Array(n*n);
    for(let i=0;i<worn.length;i++)worn[i]=+(data[4*i+1]>215);
    plan.worn=(x,z)=>worn[pixel(x,z)>>2];
  }
  plan.height=(x,z)=>data[pixel(x,z)]/255*(edge.value===-2?1:1-fall(x,z));
  plan.beginSweep=(x,z,yaw)=>{
    sweep.set(x,z,Math.cos(yaw),-Math.sin(yaw));
    const bend=plan.gatherClumps?.(x,z,radius);
    return (u,contact)=>{
      // Leave a short wake for tips to lean before settling into stubble.
      const travel=sickleTravel(contact,u);
      edge.value=2.24*travel-1.12+Math.max(0,u-contact-.235)*4;
      if(edge.value<1.6){
        bend?.(fall,sweep.z,sweep.w);
        return;
      }
      bend?.(()=>1,0,0);
      edge.value=-2;
      plan.mow(x,z,radius);
      return true;
    };
  };
  // Hide both growth layers during setup. Keep the exact pre-build values
  // (including earlier machete strokes) until the player accepts the site.
  // The optional yard is only cut short, so lawn still frames the building.
  plan.clearSite=(x,z,contains,yard)=>{
    const saved=[];
    for(let i=-14;i<=14;i++)for(let j=-14;j<=14;j++){
      const u=x+(i+.5)/4,v=z+(j+.5)/4,bare=contains(u,v);
      if(!bare&&!yard?.(u,v))continue;
      const k=pixel(u,v);
      saved.push([k,data[k],data[k+1]]);
      data[k]=0;if(bare)data[k+1]=255;
    }
    tex.needsUpdate=true;
    return ()=>{
      for(const [k,h,mask] of saved){data[k]=h;data[k+1]=mask;}
      tex.needsUpdate=true;
    };
  };
  // While a plot is being drawn, its grass only looks shorter. The heights that
  // hide finds and hold earlier strokes stay exactly as they are.
  const drawn=plan.plotFade=new T.Vector4(0,0,0,0);
  plan.fadeGrass=plot=>{
    if(plot)drawn.set(plot.x-plot.w,plot.z-plot.back,plot.x+plot.w,plot.z+plot.front);
    else drawn.set(0,0,0,0);
    return plan.lowerTurf?.(plot?.contains);
  };
  plan.mow=(x,z,r)=>{
    for(let i=Math.floor((x-r)*4);i<=(x+r)*4;i++)for(let j=Math.floor((z-r)*4);j<=(z+r)*4;j++){
      const u=(i+.5)/4,v=(j+.5)/4;
      if(Math.hypot(u-x,v-z)<r)data[pixel(u,v)]=0;
    }
    tex.needsUpdate=true;
    plan.shorten?.(x,z,r);
  };
  return tex;
}

// Striped canvas, a noticeboard and cargo from the boat frame the mayor.
function landingSquare(plan,place,craft,v,blocks,m){
  const [x,z]=plan.host;
  const booth=craft((add,oval,limb)=>{
    for(const s of [-1,1]){
      for(const b of [-1,1])limb(v(s*2,0,b*1.25),v(s*2,2.24,b*1.25),.075,.068);
      for(let j=0;j<9;j++){
        const color=j%2?'#fff0c4':'#339883';
        // Match the cloth drop at stripe boundaries so daylight can't leak through.
        const panel=box(.53,.105,1.82,1,1,plan.film?5:1).rotateX(s*.48).translate((j-4)*.52,2.54,s*.78);
        const hem=box(.52,.27,.09,plan.film?4:1).translate((j-4)*.52,2.03,s*1.55);
        if(plan.film)for(const g of [panel,hem]){
          const a=g.attributes.position;
          for(let i=0;i<a.count;i++){
            const sag=.16*(1-(a.getX(i)/2.34)**2);
            const fold=g===panel?.085*Math.sin(Math.PI*Math.min(1,Math.abs(a.getZ(i))/1.56)):
              a.getY(i)<2.03?.09*Math.cos((a.getX(i)-(j-4)*.52)*Math.PI/.52):0;
            a.setY(i,a.getY(i)-sag-fold);
          }
          g.computeVertexNormals();
        }
        add(panel,color,'cloth');add(hem,color,'cloth');
      }
    }
    add(box(4.1,2.1,.08).translate(0,1.04,-1.23),'#358775','cloth');
    add(box(3.9,.86,.72).translate(0,.43,.69),'#bc7643','boards');
    add(box(4.12,.11,.9).translate(0,.9,.69),'#ffce87','wood');
    for(let i=0;i<3;i++)add(box(.44,.07,.35).translate(-1.3,.99+i*.07,.7),i===1?'#488f82':'#fff3d4','cloth');
    if(plan.film){
      // A pot and a cup for each guest at the mayor's welcome counter.
      add(cyl(.18,.19,.055,12).translate(.92,.98,.65),'#633c28','wood');
      oval(.92,1.16,.65,.25,.23,.22,'#ac4932','satinEnamel');
      add(cyl(.14,.18,.05,12).translate(.92,1.38,.65),'#ffc369','brass');
      oval(.92,1.44,.65,.055,.05,.055,'#713524','wood');
      limb(v(.73,1.16,.65),v(.53,1.32,.65),.082,.046,'#ac4932','satinEnamel');
      add(new T.TorusGeometry(.14,.03,6,12).translate(1.14,1.22,.65),'#78432e','wood');
      for(const x of [-.25,.17]){
        add(cyl(.115,.083,.16,12).translate(x,1.035,.85),'#fff2c9','ceramic');
        add(cyl(.102,.102,.008,12).translate(x,1.116,.85),'#7a391b','water');
        add(new T.TorusGeometry(.05,.016,5,9).translate(x+.113,1.05,.85),'#fff2c9','ceramic');
      }
    }
    const flag=plan.festival?3.74:3.98;
    limb(v(0,2.8,0),v(0,flag+.37,0),.052,.049);
    add(box(1,.54,.06).translate(.52,flag,0),'#ee7944','cloth');
    oval(.45,flag,.045,.155,.155,.025,'#fff2bf','cloth');
  });
  plan.booth=booth;place(booth,[x,z-2.85]);m.buildings.add(booth);
  if(plan.festival){fairCourt(plan,place);fairStage(plan,craft,booth);}
  for(let i=-2;i<=2;i++)blocks.push([x+i,z-2.85,1.48]);
  const board=craft((add,oval,limb)=>{
    for(const s of [-1,1])limb(v(s*.83,0,0),v(s*.83,2,0),.087,.078);
    add(box(2.15,1.26,.15).translate(0,1.28,0),'#a86836','boards');
    add(box(2.37,.17,.43).translate(0,1.99,0),'#286e66','boards');
    for(let i=0;i<3;i++){
      add(box(.48,.73,.032).rotateZ(.12-i*.1).translate((i-1)*.62,1.32,.1),i===1?'#ffd477':'#fff0bd','cloth');
      oval((i-1)*.62,1.6,.14,.05,.05,.04,'#d94c33','cloth');
    }
  });
  place(board,[x-4.2,z-1.6],1.05);
  for(const [dx,dz,h] of [[3.5,-1,0],[4.5,-1,0],[4,-1,.91],[4.5,0,0],[-4.7,.3,0]]){
    if(plan.film&&h)continue; // Keep the skyline clear behind Pip's hat.
    const crate=craft(add=>{
      add(box(.94,.9,.92).translate(0,h+.45,0),'#cb9153','boards');
      for(const a of [-.32,.32])add(box(.11,.94,.96).translate(a,h+.46,0),'#87532d','wood');
      add(box(.28,.22,.03).translate(0,h+.55,.46),'#fff3bf','cloth');
    });
    if(plan.film)crate.scale.y=.61;
    place(crate,[x+dx,z+dz],h?0:.68);
  }
}

function landingBlade(craft){
  const blade=craft(add=>{
    add(cyl(.043,.047,.29,9).translate(0,-.37,0),'#8e4a25','wood');
    for(const y of [-.25,-.51])add(cyl(.055,.055,.046,9).translate(0,y,0),'#ffbf50','brass');
    const shape=new T.Shape();
    shape.moveTo(-.04,-.52);shape.lineTo(-.075,-1.06);
    shape.quadraticCurveTo(.12,-1.02,.067,-.52);shape.closePath();
    add(new T.ExtrudeGeometry(shape,{depth:.025,bevelEnabled:false,curveSegments:5}).translate(0,0,-.012),'#bbd4d7','metal');
  });
  blade.name='Camp machete';
  blade.visible=false;return blade;
}

// Both campers scout a small loop. Reserve that loop until their own tent
// is up, then they settle at the door instead of walking through canvas.
// Plan a route when the job or campsite changes. A direct steer can pin
// Tage against the long workshop wall. Never drop collision after a timeout.
function landingRoutes(plan,blocks,walkers){
  const w=157,h=117,mid=58*w+78,from=new Int32Array(w*h),queue=new Int32Array(w*h);
  const x=i=>(i%w-78)*.5,z=i=>((i/w|0)-58)*.5;
  const dirs=[1,-1,w,-w,w+1,w-1,-w+1,-w-1];
  function route(pos,dest,avoid){
    from.fill(-1);
    // Rasterise the actual collision volumes once per trip. Leave the two
    // moving residents off this map, so neither can seal a narrow passage.
    for(const block of blocks){
      if(block===walkers[0].block||block===walkers[1].block)continue;
      const [u,v,r]=block,d=r+.48;
      for(let j=Math.ceil(2*(v-d));j<=2*(v+d);j++)
        for(let i=Math.ceil(2*(u-d));i<=2*(u+d);i++)
          if((i*.5-u)**2+(j*.5-v)**2<d*d)from[mid+j*w+i]=-2;
    }
    for(const home of plan.homes){
      // Friends may cross the open front row, never the building area.
      const [u,v]=home.pos,half=hmPlot(home.owner,home.pos).w;
      for(let j=Math.ceil(2*(v-1.65));j<=2*(v+1.65);j++)
        for(let i=Math.ceil(2*(u-half));i<=2*(u+half);i++)from[mid+j*w+i]=-2;
    }
    if(avoid){
      for(let j=Math.ceil(2*(avoid.z-1));j<=2*(avoid.z+1);j++)
        for(let i=Math.ceil(2*(avoid.x-1));i<=2*(avoid.x+1);i++)
          if((i*.5-avoid.x)**2+(j*.5-avoid.z)**2<1)from[mid+j*w+i]=-2;
    }
    const start=mid+Math.round(pos[1]*2)*w+Math.round(pos[0]*2);
    let best=start,score=Infinity,end=1;
    queue[0]=start;from[start]=start;
    for(let k=0;k<end;k++){
      const i=queue[k],dist=(x(i)-dest[0])**2+(z(i)-dest[1])**2;
      if(dist<score){score=dist;best=i;}
      if(score<=.13)break;
      for(const d of dirs){
        const j=i+d;
        if(from[j]!==-1)continue;
        if(Math.abs(d)!==1&&Math.abs(d)!==w){
          const a=d>0?w:-w;
          if(from[i+a]===-2||from[j-a]===-2)continue;
        }
        const u=x(j),v=z(j);
        if(plan.edge(u,v)>-1||plan.bank(u,v)<.68){from[j]=-2;continue;}
        from[j]=i;queue[end++]=j;
      }
    }
    const path=[];
    let lastDir=0;
    for(let i=best;i!==start;i=from[i]){
      const d=i-from[i];
      if(d!==lastDir)path.push(i);
      lastDir=d;
    }
    return path;
  }
  return (walker,dt,p,paused,home)=>{
    const pos=plan[walker.key],goal=plan.help?.[walker.key];
    const [u,v]=goal||hmIdle(plan,home),count=blocks.length+1000*(plan.built||0);
    if(walker.u!==u||walker.v!==v||walker.count!==count){
      walker.u=u;walker.v=v;walker.count=count;
      walker.path=route(pos,[u,v]);walker.wait=0;
    }
    const path=walker.path;
    if(!path.length||paused||!dt)return 0;
    const i=path.at(-1),dx=x(i)-pos[0],dz=z(i)-pos[1],left=Math.hypot(dx,dz);
    const step=Math.min(left,2.7*dt);
    if(left<.001){path.pop();return 0;}
    const nx=pos[0]+dx/left*step,nz=pos[1]+dz/left*step;
    const gap=Math.hypot(nx-p.x,nz-p.z);
    if(gap<.92&&gap<Math.hypot(pos[0]-p.x,pos[1]-p.z)){
      // Give Pip time to walk by before choosing a way around a standing player.
      walker.wait+=dt;
      if(walker.wait>.6&&Math.hypot(u-p.x,v-p.z)>1.4){
        const detour=route(pos,[u,v],p);
        if(detour.length)walker.path=detour;
        walker.wait=0;
      }
      return 0;
    }
    walker.wait=0;
    pos[0]=nx;pos[1]=nz;
    walker.g.rotation.y=Math.atan2(dx,dz);
    if(step===left)path.pop();
    return step;
  };
}

function landingPeople(plan,place,blocks){
  const people={host:place(plan.mayor||morningActor('diver'),plan.host,.45)};
  const walkers=['west','east'].map((key,i)=>{
    const g=people[key]=place(plan.neighbours?.[key]||morningActor(i?'fisher':'knitter'),plan[key],.34);
    return {key,g,block:blocks[blocks.length-1],phase:i*3};
  });
  const follow=plan.days&&landingRoutes(plan,blocks,walkers);
  plan.walk=(dt,p,paused)=>{
    plan.welcomeFair?.(dt,p);
    for(const walker of walkers){
      const {key,g,block}=walker,pos=plan[key],base=plan.centres[key];
      const home=plan.homes.find(h=>h.owner===key);
      const stroll=!home&&!paused&&Math.hypot(pos[0]-p.x,pos[1]-p.z)>2.35;
      let walked=null;
      if(home&&plan.days){
        walked=follow(walker,dt,p,paused,home);
        walker.walking=walked>0;
      }else if(home&&plan.help?.[key]){
        const dest=plan.help[key];
        for(let i=0;i<2;i++)pos[i]=dest[i]+.23*Math.sin(walker.phase+i*1.6);
        if(!paused)walker.phase+=dt*.85;
      }else if(home){
        [pos[0],pos[1]]=hmIdle(plan,home);
      }else if(stroll){
        walker.phase+=dt*.67;
        pos[0]=base[0]+1.13*Math.sin(walker.phase);
        pos[1]=base[1]+.63*Math.sin(2*walker.phase);
        g.rotation.y=Math.atan2(1.13*Math.cos(walker.phase),1.26*Math.cos(2*walker.phase));
      }
      const travel=Math.hypot(pos[0]-g.position.x,pos[1]-g.position.z);
      block[0]=g.position.x=pos[0];block[1]=g.position.z=pos[1];
      g.position.y=.57;
      g.step?.(walked!==null?walked||null:stroll||plan.help?.[key]&&!paused?travel:null,dt);

    }
  };
  plan.walking=key=>!!walkers.find(w=>w.key===key)?.walking;
  return people;
}

function landingPose(b,u){
  const t=reduced?1:smooth(0,.27,u),raise=reduced?1:smooth(.14,.43,u)*(1-smooth(.83,1,u));
  pip.rotation.y=(1-t)*b.yaw;
  const r=PIP2.refs;
  if(!morningPrevious&&!reduced&&r?.active){
    if(u>.08&&u<.2)r.expression?.(1);
    else if(u>.24&&u<.87)r.expression?.(3);
    // Squat, spring, tuck and absorb the landing while the prize stays up.
    const prep=smooth(0,.15,u)*(1-smooth(.15,.26,u));
    const jump=Math.sin(Math.PI*smooth(.22,.58,u));
    const land=smooth(.52,.61,u)*(1-smooth(.61,.77,u));
    const hip=.624-.17*prep-.135*land;
    strideBody(r,hip,.022+.42*prep-.19*jump+.31*land,0,.1*jump,.014,
      -.12+.3*prep-.48*raise+.26*land,.17*jump);
    pb.position.y+=.31*jump;
    for(const l of limbs)if(!l.arm)strideLeg(l,hip,l.s*(.042+.14*jump),.105*jump,.39*jump);
    r.pack.group.position.copy(r.torso.position);
    r.pack.group.rotation.copy(r.torso.rotation);
  }else if(pb.userData.head)pb.userData.head.rotation.set(-.12-.33*raise,0,0);
  for(const l of limbs)if(l.arm){
    l.g.rotation.set(0,0,-l.s*(.18+2.35*raise));
    l.bend?.(-.17,-.28,-.16);
  }
  if(morningPrevious&&!reduced)pb.position.y+=.13*Math.sin(Math.PI*smooth(.25,.55,u));
  return raise;
}

function landingMarkers(plan,job,X,Y,art){
  if(art){
    // Use the same faces on the paper map, compass and conversation button.
    const pin=([x,z],k,r)=>'<g transform="translate('+X(x)+' '+Y(z)+')"><circle r="'+r+'" fill="'+(job.actor===k?'#ffcd49':'#fffae4')+'" stroke="white" stroke-width="1.5"/><g transform="scale('+r/31+') translate(-28 -28)">'+art[k].replace(/^<svg[^>]*>/,'<g stroke="#61432f" stroke-width="2.6" stroke-linecap="round" fill="none">').replace('</svg>','</g>')+'</g></g>';
    return plan.trees.map(([x,z])=>'<circle cx="'+X(x)+'" cy="'+Y(z)+'" r="4" fill="#548e59" stroke="#79b963" stroke-width="2"/>').join('')+
      plan.homes.map(h=>pin(h.pos,'door',8)).join('')+
      (plan.dayMarks||[]).map(([x,z])=>'<circle cx="'+X(x)+'" cy="'+Y(z)+'" r="4" fill="#ffbd36" stroke="white" stroke-width="2"/>').join('')+
      ['host','west','east'].map(k=>pin(plan[k],k,job.actor===k?15:10)).join('');
  }
  const target=job?.actor&&plan[job.actor];
  const mark=([x,z],icon)=>'<text x="'+X(x)+'" y="'+(Y(z)+5)+'" text-anchor="middle" font-size="15">'+icon+'</text>';
  return (target?'<circle cx="'+X(target[0])+'" cy="'+Y(target[1])+'" r="13" fill="#ffda59" stroke="white" stroke-width="2"/>':'')+
    (plan.dayMarks||[]).map(([x,z])=>mark([x,z],'✦')).join('')+mark(plan.host,'⭐')+mark(plan.west,'🐰')+mark(plan.east,'🦆')+
    plan.homes.map(h=>mark(h.pos,'⛺')).join('');
}

// One celebration in the workshop and outside. The award is independent of
// the equipped tool so lifting it never changes the next working grip.
function morningAwards(gear,arm,craft,fair=false){
  const models=new Map();
  let shown=null,cheer=null;
  function hide(){
    if(shown)shown.visible=false;
    if(cheer)cheer.visible=false;
    shown=null;
  }
  function show(item,raise,reveal=null,progress=0){
    if(!arm)return;
    const key=item==='goldRod'?'rod':item;
    const variant=key==='rod'?gear.rod?.userData.rod||key:key+(gear[key]?.userData.gardenLevel||'');
    if(!models.has(variant)){
      if(!gear[key]&&key!=='coin')return;
      const model=key==='coin'?craft(add=>{
        add(cyl(.18,.18,.05,24).rotateX(Math.PI/2),'#ffbd30','brass');
        add(new T.TorusGeometry(.14,.014,6,24).translate(0,0,.026),'#ffe98c','brass');
      }):gear[key].clone(true);
      model.visible=true;model.position.set(0,0,0);
      model.rotation.set(0,key==='can'?1.57:0,
        key==='can'||key==='seed'||key==='coin'?0:-1.38);
      if(key==='axe'||key==='shovel'||key==='pick')model.rotateY(Math.PI/2);
      const box=new T.Box3().setFromObject(model);
      model.position.sub(box.getCenter(new T.Vector3()));
      const group=new T.Group();
      group.name='Raised gift';group.userData.item=key;
      group.userData.size=Math.min(1.35,1.3/box.getSize(new T.Vector3()).length());
      group.add(model);pip.add(group);models.set(variant,group);
    }
    shown=models.get(variant);shown.visible=true;
    shown.scale.setScalar(shown.userData.size*(reveal??1));
    const p=shown.position,hand=arm.chain?.[2]||arm.g;
    if(!reduced){
      arm.g.rotation.z-=.34*(1-raise);
      arm.bend(-.12-.05*raise,-.65+.37*raise,-.54+.38*raise);
    }
    hand.updateWorldMatrix(true,false);
    hand.localToWorld(p.set(-.054,-.056,.003));pip.worldToLocal(p);
    p.x*=1-raise;
    p.y+=(2.24-p.y)*raise;
    p.z=Math.max(.51,p.z)*(1-raise)+.24*raise+.48*Math.sin(Math.PI*raise);
    // Give the prize the same rise and landing as Pip's mittens.
    shown.rotation.z=0;
    if(reveal!==null){
      const jump=Math.sin(Math.PI*smooth(.22,.58,progress));
      const settle=smooth(.45,.61,progress)*(1-smooth(.61,.74,progress));
      p.x+=.145*raise;p.y+=.13*jump-.08*settle-.015;p.z-=.16*raise;
      shown.rotation.z=.12+.12*jump-.07*settle;
    }
    shown.rotation.y=-.24*raise;
    if(fair&&!reduced){
      if(!cheer){
        // A single burst of light, clear of the face and the raised tool.
        const sparks=[];
        for(const s of [-1,1])for(let i=0;i<3;i++){
          const x=s*(.69-.17*i),y=.16+.18*i;
          for(let j=-2;j<=2;j++){
            const strip=new T.PlaneGeometry(.032,[.032,.094,.21][2-Math.abs(j)]);
            sparks.push(fac(strip.translate(j*.032,0,0).rotateZ(.23*s).translate(x,y,0),i===1?'#fffbd5':'#ffd041'));
          }
        }
        cheer=new T.Mesh(prJoin(sparks),new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));
        pip.add(cheer);
      }
      const f=reveal===null?raise:progress;
      cheer.visible=f>.32&&f<.83;
      cheer.position.copy(p);
      cheer.scale.setScalar(.68+.56*smooth(.32,.68,f));
      cheer.scale.y*=1-smooth(.71,.83,f);
    }
  }
  return {hide,show};
}
function morningReceipt(item){
  return {id:'receive',item,yaw:pip.rotation.y,time:0,duration:reduced?.85:1.87};
}
