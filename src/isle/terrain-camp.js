// Leon's campsite tutorial. The first three jobs teach picking, building,
// then tooling up. Save impacts individually so an interrupted log stays cut.
function brookCampPlan(plan){
  const [garden,pen,bench]=plan.plots;
  const jobs=[
    [plan.fire,3,2,'🔥','Tänd lägerelden'],
    [bench,5,2,'🛠️','Bygg arbetsbänken'],
    [bench,2,1,'🪓','Gör en enkel yxa'],
    [garden,9,2,'🥕','Anlägg trädgården'],
    [pen,12,5,'🐷','Bygg hagen'],
    [plan.tent,15,6,'⛺','Utöka lägret'],
    [bench,8,4,'🪓','Förstärk yxan'],
    [[28.5,9.55],10,3,'🎣','Bygg bryggan'],
    [plan.tent,0,0,'⛺','Res tältet'],
    [[35.5,1.5],4,1,'📦','Bygg förrådet']
  ].map(([[x,z],wood,stone,icon,label],i)=>({x,z,wood,stone,icon,label,i,job:'build'}));
  // Required stage, swings, effort per swing, yield, radius, seconds per stroke.
  const kinds={
    twig:[0,1,1,1,0,.47],stone:[0,1,1,1,0,.55],brush:[1,1,3,1,0,.9],
    grass:[0,1,4,0,0,1.12],
    sapling:[3,2,4,3,.24,.87],branch:[3,2,4,3,.33,.94],log:[3,4,6,7,.49,1.04],
    rock:[4,3,5,4,.43,1.13],stump:[4,4,5,6,.47,1.08],
    boulder:[5,5,5,7,.65,1.22],pine:[7,6,4,9,.48,1.05],oak:[7,7,4,11,.58,1.09]
  };
  const nodes=[];
  function group(kind,points,site=-1){
    const [stage,hits,effort,yieldCount,r,duration]=kinds[kind];
    const mineral=['stone','rock','boulder'].includes(kind);
    for(const [x,z,angle] of points){
      const id=nodes.length;
      nodes.push({id,x,z,kind,stage,hits,effort,yieldCount,r,duration,site,mineral,
        angle:angle??hash(id,77)*6.28,tool:hits===1?'hand':mineral?'pick':'axe'});
    }
  }
  // Kindling beside the sleeping spot, gravel along the trail. Keep the
  // first little loop within sight of the unlit pit.
  group('twig',[[30.78,5.53],[29.45,6.45],[30.55,6.87]]);
  group('stone',[[30.42,4.78],[31.59,6.18]]);
  group('twig',[[25.12,5.4],[24.64,4.35],[25.18,3.54],[26.22,3.16],[27.49,3.19],
    [28.1,1.24],[26.94,.53],[25.6,.94],[32.5,4.83],[33.1,5.95],[33.95,6.4]]);
  group('stone',[[32.7,3.94],[32.2,2.88],[32.68,1.95],[31.68,.78],
    [25.14,2.38],[24.35,1.75],[26.12,6.84],[24.82,7.36],[34.86,5.67]]);
  group('brush',[[29,3.64],[30.98,3.81]],3);
  group('branch',[[30.04,3.15,-.5]],3);
  group('log',[[29.46,2.06,.08]],3);
  group('sapling',[[31.1,2.09]],3);
  group('rock',[[34.56,3.72],[36.46,2.42]],4);
  group('stump',[[35.3,2.28]],4);
  group('brush',[[36.15,3.8],[34.23,2.22]],4);
  group('branch',[[32.52,.23,-.76],[24.1,3.36,.74],[37.99,5.3,-.93]]);
  group('brush',[[23.66,4.18],[23.52,5.09],[24.4,6.06],[23.11,6.42],[22.87,5.5],
    [30.74,-.45],[31.45,-1.23],[30.26,-1.65],[29.46,-.72],[28.82,-1.57],
    [37.94,1.09],[38.78,1.75],[38.46,2.7],[39.35,2.56],[38.54,3.45]]);
  group('log',[[26.2,-1.73,-.51],[34.7,-2.36,.47],[40.17,4.09,1.17]]);
  group('stump',[[24.48,-.41],[33.35,-3.39],[39.82,.38]]);
  group('rock',[[33.83,.04],[36.56,-.39],[37.17,-1.57],[37.98,-.84],[41.45,2.4]]);
  group('sapling',[[22.42,3.65],[27.74,-1.24],[30.11,-3.28],[39,-2.73],[40.11,5.74]]);
  group('boulder',[[36.02,-1.73],[40.68,1.59],[24.66,-3.93]]);
  // The woodland frames the first projects. Nothing on these sites
  // requires felling a mature tree, even for the final tent upgrade.
  // North-facing camera. Keep the two southern approach lanes open.
  // Preserve order so a felled tree stays felled on existing saves.
  group('oak',[[28.1,-9.6],[27.98,-3.62],[30.15,-4.76],[39.8,-1.5],[42.15,4.6],[22.13,7.35]]);
  group('pine',[[38.3,-11.6],[44.6,-11.9],[30.18,-7.7],[29.65,-11.6],[38.1,-8.7],[44.65,-4.1]]);
  // A swath stays down. A find has its own identity so the second
  // action and its plot obstruction survive a night or a reload.
  const grassAt=(x,z,find)=>{
    group('grass',[[x,z]]);
    const grass=nodes[nodes.length-1];
    if(find){
      if(typeof find==='string'){group(find,[[x,z]]);find=nodes[nodes.length-1];}
      find.cover=grass.id;grass.find=find.id;
    }
  };
  for(const id of [1,4,5,7,10,12,13,16,19,21,24]){
    const n=nodes[id];grassAt(n.x,n.z,n);
  }
  for(const [x,z,item] of [
    [28.65,5.65],[29.64,4.53],[31.68,5.18],[32.31,5.87,'twig'],
    [28.6,2.95,'stone'],[29.94,3.98,'twig'],[30.59,2.26],[31.5,3.15,'stone'],
    [29.37,1.22],[30.42,1.18,'twig'],[31.3,1.28],[32.27,1.04],
    [28.45,-.04,'twig'],[29.6,.21],[30.5,-1.15],[31.65,-.42,'stone'],
    [33.41,2.81],[34.34,2.97,'twig'],[35.41,3.65,'stone'],[35.96,2.95],
    [36.93,3.43,'stone'],[35.02,4.59],[36.09,4.86],[33.58,4.45],
    [24.29,5.09],[25.04,6.32,'twig'],[24.21,6.94],[23.43,5.67],
    [38.33,4.11],[39.22,4.26,'twig'],[39.92,3.39],[25.88,-.39],[26.85,-.55,'stone']
  ]) grassAt(x,z,item);
  group('grass',[[26.4,4.2],[27.5,4.15],[26.66,5.25],[27.68,5.25]],8);
  group('twig',[[26.14,4.8],[27.42,5.68]],8);
  group('stone',[[27.87,4.71]],8);
  for(let i=0;i<11;i++)for(let k=0;k<16;k++){
    const x=22+k*1.29+hash(i,k)*.53,z=-6+i*1.31+hash(k,i)*.56;
    if(nodes.every(n=>Math.hypot(n.x-x,n.z-z)>.86) && Math.hypot(x-27,z-5)>2.7) grassAt(x,z);
  }
  // Append, never reorder, so existing saved hit IDs remain valid.
  for(const j of farmSites.filter(j=>['grain','hens','bees','shed'].includes(j.id))){
    for(const a of [-1,1])for(const b of [-1,1])grassAt(j.x+a*.68,j.z+b*.57);
    group(j.id==='grain'?'stump':j.id==='hens'?'branch':'rock',[[j.x,j.z]]);
  }
  // Preserve the saved hit indices while moving the starter patch and two farm plots.
  for(const n of nodes){
    if(n.site===8){n.x+=2;n.z-=4.2;continue;}
    if(n.site===3 || n.site===4){
      n.x+=n.site===3?4.5:6.5;n.z-=n.site===3?11.5:11;continue;
    }
    if(n.x<27.7 && n.z<2.8 || n.stage>1 && n.x>33.7 && n.x<39.65 && n.z> -1.65 && n.z<2.75 ||
        Math.hypot(n.x-29,n.z-.5)<1.72 || n.stage>0 && Math.hypot(n.x-32,n.z-5.5)<1.2){
      const seed=n.cover??n.id;
      n.x=32.4+hash(seed,14)*11.5;n.z= -4.7-hash(seed,56)*1.3;
    }
  }
  for(const n of nodes)if(n.cover!==undefined){
    const grass=nodes[n.cover];grass.x=n.x;grass.z=n.z;
  }
  // Keep the approach clear. Move the grass and its buried finds together,
  // preserving IDs, yields and the pre-storage carrying budget.
  for(const n of nodes)if(Math.abs(n.x-35.5)<1.9 && n.z>2.65 && n.z<4.2)n.z+=1.72;
  // The late garden grows around the house. Leave clear room for its three gates.
  for(const [x,z] of [[19,4],[21,3.7],[22,6],[19,7],[20,5],[22,7.7],[27.2,-2.5],[29,-2.3],[30,-2],[28,4.1]])grassAt(x,z);
  // Append only. Existing saves address each plant by its position in nodes.
  // Fill the perimeter without adding more cargo before the store opens.
  for(const [i,dx,dz] of [
    [8,-1.16,-.87],[8,0,-1.12],[8,1.14,-.88],[8,-1.16,.33],
    [8,1.15,.28],[8,-1.1,1.21],[8,.1,1.19],[8,1.21,1.17],
    [0,-.7,-.58],[0,.69,-.38],[0,.51,.73],
    [9,-1.14,-.74],[9,.23,-.73],[9,1.25,-.65],[9,-.85,.85],[9,.64,.8],
    [1,-1.21,-.57],[1,.12,-.66],[1,1.23,-.58],[1,-.82,.66],[1,.86,.63]
  ]){
    const j=jobs[i],x=j.x+dx,z=j.z+dz;
    if(!nodes.some(n=>Math.hypot(n.x-x,n.z-z)<.44))group('grass',[[x,z]],i);
  }
  // Append so the saved identity of every existing resource is stable.
  for(let i=0;i<13;i++)for(let k=0;k<6;k++){
    const x=22.3+i*1.77+hash(i,k)*.62,z=-15.65+k*1.35+hash(k,i)*.56;
    if(nodes.some(n=>Math.hypot(n.x-x,n.z-z)<1.02) || Math.abs(x-32.5)<1.1)continue;
    const seed=hash(i+92,k);
    if(seed<.63)grassAt(x,z,seed<.12?'twig':seed<.22?'stone':null);
    else group(seed<.74?'brush':seed<.82?'stone':seed<.9?'twig':'branch',[[x,z]]);
  }
  jobs.push(...farmSites,...campLinks);
  return {jobs,nodes};
}

function brookCampRules(plan,saved){
  const {jobs,nodes}=brookCampPlan(plan),capacity=120;
  const s=saved||{day:1,energy:capacity,stage:0,wood:0,stone:0,crop:0,ripe:false,paint:0,hits:{},sites:{}};
  s.pitched??=!!saved;s.storage??=s.stage>=2;s.work??=0;
  s.pack??={wood:0,stone:0,crop:0,goods:0};
  s.village??=[0,0,0,0,0];
  s.market??={bag:[0,0,0,0,0],dates:{},coins:0,gifts:0,lake:0};
  // Old saves only tracked a combined bag count. Allocate it in market order once.
  if(!s.carriedFinds){
    let rest=s.pack.goods;
    s.carriedFinds=s.market.bag.map(n=>{const held=Math.min(rest,n);rest-=held;return held;});
  }
  s.shore??={level:0,work:0,hits:{},caught:0};
  s.earlyShore??=!!(s.shore.level || s.shore.work || Object.keys(s.shore.hits).length);
  s.project??=0;
  if(!s.housingVersion){
    if(saved){
      // Preserve the old gate and shore unlocks. Earlier gardens now come later.
      const prior=s.project;
      s.project=[0,0,1,2,3,4,5,6,7,12,13,14][prior]??0;
      if(s.stage===8 && (prior<=1 || prior===8))s.work=0;
      if(prior>=1 && prior<=8){
        // Refund the old garden and any difference in the cottage bill.
        s.wood+=prior===1?7:12;
        s.stone+=prior===1?2:4;
      }
      s.sites={};
    }
    s.housingVersion=1;
  }
  const limit=()=>s.project>=7?20:12;
  s.links??=Object.fromEntries(campLinks.map(j=>[j.id,j.open(s)]));
  // Keep the five saved strokes and one material delivery, but work locally
  // around the perimeter before moving to the two beds in the southwest.
  const garden=farmSites.find(j=>j.id==='garden'),fence=estateFence(farmSites[7].x);
  const sections=[[32.92,-2],[28.8,5.7],[24,4],[20.5,6.65],[20.5,4.7]].map(([x,z],k)=>({
    ...garden,x,z,section:k,icon:k<3?'🪵':'🌷',label:garden.steps[k],
    run:fence[k],rx:2,rz:2.41
  }));
  function active(){
    const j=campLinks.find(j=>j.open(s)&&!s.links[j.id])||(!s.pitched?jobs[8]:s.stage===1&&!s.storage?jobs[9]:s.stage<8?jobs[s.stage]:farmSites[s.project]||null);
    return j===garden?sections[s.work]:j;
  }
  const onSite=(n,j)=>n.site===j.i && (j.id!=='garden'||n.section===j.section);
  const load=()=>Object.values(s.pack).reduce((a,b)=>a+b,0);
  const free=new URLSearchParams(location.search).get('placement')==='free';
  if(!free)for(const i of [3,4])s.sites[i]??=plan.plots[i-3].slice();
  // The original hit IDs stay exhausted on older saves. Only new cuts leave piles.
  s.piles??={};
  const pile=n=>s.piles[n.id];
  const loose=n=>pile(n) && !pile(n).cuts;
  const left=n=>pile(n)?pile(n).cuts||pile(n).qty:n.hits-(s.hits[n.id]||0);
  const cost=n=>loose(n)?0:pile(n)?1:!s.stage && s.energy<=12?0:Math.max(1,n.effort-(s.stage>n.stage && n.tool!=='hand'?2:0));
  const exposed=n=>n.cover===undefined || !left(nodes[n.cover]);
  const eligible=n=>(s.pitched || n.site===8) && (s.storage || n.site===active()?.i || n.site===8 || n.kind==='grass' ||
    (n.mineral?s.stone<active().stone:s.wood<active().wood)) && (load()<limit() || (!loose(n) && n.yieldCount!==1)) && left(n)>0 && s.stage>=n.stage && exposed(n);
  const needsPlan=()=>free && (s.stage===3 || s.stage===4);
  const planned=()=>!needsPlan() || !!s.sites[s.stage];
  const overlaps=(x,z,u,v,rx,rz)=>Math.abs(x-u)<rx && Math.abs(z-v)<rz;
  function inside(n,x,z){
    let rx=n.r || (n.kind==='grass'?.43:.19),rz=rx;
    if(n.kind==='log'||n.kind==='branch'){
      const length=n.kind==='log'?.87:.65;
      rx=.16+Math.abs(Math.cos(n.angle))*length;rz=.16+Math.abs(Math.sin(n.angle))*length;
    }
    return overlaps(x,z,n.x,n.z,1.75+rx,1.42+rz);
  }
  function inspect(x,z){
    const hits=nodes.filter(n=>left(n) && inside(n,x,z));
    const lock=hits.find(n=>n.stage>s.stage);
    const garden=s.sites[3];
    const valid=needsPlan() && Number.isFinite(x+z) && x>=33.5 && x<=43 && z>=-9.5 && z<=-7.25 &&
      !overlaps(x,z,...plan.tent,3.3,2.81) && !overlaps(x,z,...plan.fire,2.48,2.18) &&
      !overlaps(x,z,...plan.plots[2],3.02,2.32) &&
      !(s.stage===4 && overlaps(x,z,...plan.spawn,2.1,1.9)) &&
      !(s.stage===4 && garden && overlaps(x,z,...garden,3.98,3.32));
    return {hits,lock,ok:valid && !lock};
  }
  function assign(i,x,z){
    jobs[i].x=x;jobs[i].z=z;
    plan.plots[i-3]=[x,z];
    for(const n of nodes){
      if(n.site===i) n.site=-1;
      if(n.site!==8 && inside(n,x,z)) n.site=i;
    }
  }
  for(const n of nodes){
    if(n.site===8){if(s.pitched)s.hits[n.id]=1;continue;}
    const patch=n.site;
    n.site=-1;
    if(Math.abs(n.x-35.5)<1.62 && Math.abs(n.z-1.66)<1.12)n.site=9;
    if(Math.hypot(n.x-32,n.z-5.5)<.55)n.site=0;
    if(Math.hypot(n.x-38,n.z-.15)<1.42)n.site=1;
    if(n.kind==='grass' && [0,1,9].includes(patch))n.site=patch;
    if(n.site===9 && s.storage || n.site>=0 && n.site<s.stage)s.hits[n.id]=n.hits;
  }
  for(const i of [3,4]) if(s.sites[i]) assign(i,...s.sites[i]);
  for(const n of nodes)if(n.site>=0 && n.site<s.stage)s.hits[n.id]=n.hits;
  for(const n of nodes)if(n.site===-1){
    const j=farmSites.find(j=>Math.abs(n.x-j.x)<j.rx+n.r+.14 && Math.abs(n.z-j.z)<j.rz+n.r+.14);
    if(j){
      n.site=j.i;
      if(j.i-10<s.project)s.hits[n.id]=n.hits;
    }
  }
  // A corner belongs to the first run that reaches it. The lawn between
  // the flower beds stays wild. Never ask for a cut under the finished house.
  for(const n of nodes)if(n.site===-1 || n.site===garden.i){
    if(n.site===garden.i)n.site=-1;
    if(overlaps(n.x,n.z,29,.5,2.12,1.58)||overlaps(n.x,n.z,30.78,-1.8,1.43,1))continue;
    const run=fence.findIndex(lines=>lines.some(([x,z,u,v])=>{
      const a=u-x,b=v-z,t=Math.max(0,Math.min(1,((n.x-x)*a+(n.z-z)*b)/(a*a+b*b)));
      return Math.hypot(n.x-x-t*a,n.z-z-t*b)<.24+n.r;
    }));
    if(run<0 && ![3.68,7.73].some(z=>overlaps(n.x,n.z,garden.x,z,2+n.r,.56+n.r)))continue;
    n.site=garden.i;n.section=run<0?3:run;
    if(s.project>=11 || s.project===10 && n.section<s.work)s.hits[n.id]=n.hits;
  }
  function confirm(x,z){
    if(!inspect(x,z).ok) return false;
    s.sites[s.stage]=[x,z];assign(s.stage,x,z);return true;
  }
  // Paid once, in one project-sized crate. Old builds already underway
  // keep their original final-stroke payment.
  const supplied=()=>s.crate?.site===active()?.i && !!s.crate;
  // Only new completions start an outing. Never interrupt an old delivery or
  // a half-built home. Stored goods alone cannot complete a fresh activity.
  const outing=()=>s.outing===s.project && s.stage===8 && !s.work && !s.crate;
  function activity(job){
    if(outing() && ['grain','egg','honey','soup','pot','lake','fish','deliver','harvest','sell','prepare'].includes(job)){
      delete s.outing;
    }
  }
  const ready=()=>{
    const j=active();
    return !!j && !outing() && planned() && (supplied() || s.wood>=j.wood && s.stone>=j.stone) && !nodes.some(n=>onSite(n,j) && left(n));
  };
  function shipment(){
    const j=active();
    if(!s.storage || s.work || !j || !(j.wood||j.stone) || outing())return null;
    // Take the crate on the way out instead of sending Pip back after clearing.
    if(j.id==='garden' ? !supplied() && (s.wood<j.wood || s.stone<j.stone) : !ready())return null;
    return !supplied()?'fetch':s.crate.placed?null:'unload';
  }
  function pay(j){
    for(const k of ['wood','stone']){s[k]-=j[k];s.pack[k]=Math.max(0,s.pack[k]-j[k]);}
  }
  function doWork(job,n){
    if(job==='fetch'||job==='unload'){
      if(shipment()!==job)return false;
      if(job==='fetch'){
        doWork('deposit');
        pay(active());
        s.crate={site:active().i,placed:false};
      }else s.crate.placed=true;
      return true;
    }
    if(job==='deposit'){
      if(!s.storage || !load())return false;
      for(const k in s.pack)s.pack[k]=0;
      s.carriedFinds.fill(0);
    }else if(job==='sleep'){
      if(!s.stage)return false;
      s.day++;s.energy=capacity;s.ripe=s.stage>=4;
    }else if(job==='clear'){
      if(!n || nodes[n.id]!==n || !eligible(n) || s.energy<cost(n)) return false;
      s.energy-=cost(n);
      const bundle=pile(n);
      if(bundle){
        if(bundle.cuts)bundle.cuts--;
        else{
          const take=Math.min(3,bundle.qty,limit()-load()),k=n.mineral?'stone':'wood';
          bundle.qty-=take;s[k]+=take;s.pack[k]+=take;
          if(!bundle.qty)delete s.piles[n.id];
        }
        return true;
      }
      s.hits[n.id]=(s.hits[n.id]||0)+1;
      if(n.kind==='grass'){
        // One broad cut takes the edge off the neighbouring clumps.
        for(const other of nodes) if(other.kind==='grass' && Math.hypot(other.x-n.x,other.z-n.z)<1.18) s.hits[other.id]=1;
      }
      if(!left(n) && n.yieldCount>1){
        s.piles[n.id]={qty:n.yieldCount,cuts:['pine','oak'].includes(n.kind)?2:0};
      }else if(!left(n)){
        const k=n.mineral?'stone':'wood';s[k]+=n.yieldCount;s.pack[k]+=n.yieldCount;
      }
    }else if(job==='build'){
      if(!ready() || shipment() || active()!==n || (s.stage && s.energy<1)) return false;
      if(s.stage)s.energy--;
      if(++s.work<brookStrokes(n.i).length)return true;
      s.work=0;
      if(supplied())delete s.crate;else pay(n);
      if(n.i===8)s.pitched=true;
      else if(n.i===9)s.storage=true;
      else if(n.link)s.links[n.id]=true;
      else if(n.i>=10){
        s.project++;
        if(['house','kitchen','beds','garden','gate'].includes(n.id))s.outing=s.project;
      }
      else s.stage++;
    }else if(job==='harvest'){
      if(load()>=limit() || !s.ripe || s.energy<1) return false;
      s.ripe=false;s.pack.crop++;s.crop++;activity(job);s.energy--;
    }else if(job==='paint'){
      if(s.stage<5 || (!s.paint && !s.crop)) return false;
      if(!s.paint){s.crop--;s.pack.crop=Math.max(0,s.pack.crop-1);}
      s.paint=s.paint%3+1;
    }else return false;
    return true;
  }
  return {shipment,outing,activity,onSite,active,load,limit,pile,loose,s,jobs,nodes,capacity,doWork,cost,eligible,left,ready,inspect,confirm,needsPlan,planned,exposed};
}

function brookCamp(scene,m,blocks,control,bar,home){
  const plan=m.world.yard,p=pip.position,at=m.field.at;
  const params=new URLSearchParams(location.search);
  const slot=['2','3','4'].includes(params.get('slot'))?params.get('slot'):'1';
  const key=params.has('practice')?null:'pip-brook-homestead-v5'+(slot==='1'?'':'-'+slot);
  let saved=null;
  try {if(key) saved=JSON.parse(localStorage.getItem(key)||(slot==='1'?localStorage.getItem('pip-brook-homestead-v4'):null));}catch(_){}
  const rules=brookCampRules(plan,saved),{s,jobs,nodes,capacity,left,eligible,cost,ready}=rules;
  if(!key && ['shore','garden','dock','phase'].some(k=>params.has(k))){
    s.project=params.has('shore')?farmSites.length:({1:0,2:1,3:8,4:14})[params.get('phase')]||0;
    s.stage=params.has('shore')||params.has('phase')?8:params.has('dock')?7:3;
    if(params.get('spot')==='hatch' && s.stage===8)s.project=3;
    s.storage=s.pitched=true;
    for(const j of campLinks)s.links[j.id]=j.open(s);
    s.wood=110;s.stone=45;s.crop=3;
    for(const n of nodes)if(n.site===8||n.site===9||n.site>=0&&n.site<s.stage || n.site>=10&&n.site<10+s.project)s.hits[n.id]=n.hits;
    if(params.get('spot')==='hatch' && s.stage===8){
      s.work=2;s.crate={site:13,placed:true};
      for(const n of nodes)if(n.site===13)s.hits[n.id]=n.hits;
    }
    if(params.get('spot')==='fence' && s.stage===8)s.project=10;
    if(params.get('spot')==='outing' && s.project===8)s.outing=8;
    if(params.get('spot')==='village'){
      s.market.bag=[7,5,3,0,2];s.grain=3;s.crop=4;
    }
    if(params.get('spot')==='storage'){
      // A disposable transfer demo. Six items in the bag, several piles on the deck.
      s.wood=30;s.stone=14;s.grain=3;s.crop=6;
      s.market.bag=[3,4,3,2,2];s.carriedFinds=[1,0,1,0,0];
      s.pack={wood:2,stone:1,crop:1,goods:2};
    }
    s.shore.level=Math.max(0,Math.min(3,Number(params.get('shore'))-1||0));
  }
  if(!key && params.has('energy') && Number.isFinite(+params.get('energy')))s.energy=clamp(+params.get('energy'),0,capacity);
  // Disposable work samples start after delivery, without changing a save.
  const sample=!key && ((s.stage===3 && ['seeds','till'].includes(params.get('spot'))) ||
    (s.stage===7 && params.get('spot')==='boards'));
  if(sample){
    const j=rules.active();
    if(s.stage===3){
      for(let x=35;x<=42 && !rules.planned();x+=.5)
        for(let z=-6;z>=-9 && !rules.planned();z-=.5)rules.confirm(x,z);
    }
    for(const n of nodes)if(n.site===j.i)s.hits[n.id]=n.hits;
    s.crate={site:j.i,placed:true};
    s.work=s.stage===7?2:params.get('spot')==='seeds'?13:0;
  }
  const demoKind=({wood:'oak',stone:'boulder',gather:'twig',cut:'grass'})[params.get('spot')];
  const gatherSample=!key && s.storage && demoKind && nodes.find(n=>n.kind===demoKind &&
    (demoKind==='oak'?n.x===39.8:demoKind==='boulder'?n.x===40.68:n.site===-1 && n.cover===undefined));
  if(gatherSample){
    if(demoKind==='oak')s.pack.wood=rules.limit()-1;
    for(const n of nodes)if(n!==gatherSample && Math.hypot(n.x-gatherSample.x,n.z-gatherSample.z)<2.95)s.hits[n.id]=n.hits;
    s.hits[gatherSample.id]=0;
  }
  if(s.storage && rules.load()>=rules.limit())rules.doWork('deposit');
  const {craft,stones,sapling,wood,stump,v}=brookResourceKit();
  const plots=plan.plots,solid=[];
  function place(obj,x,z,r=0){
    obj.position.set(x,at(x,z),z);scene.add(obj);
    if(r) blocks.push([x,z,r]);
    return obj;
  }
  function tent(big){
    const t=new T.Group();
    propTent(t,big?1.42:1.04,.87,big?2:1.5,big);
    furnishTent(t,craft,big);return place(t,...plan.tent);
  }
  const tents=[tent(false),tent(true)],fire=place(new T.Group(),...plan.fire);
  for(const t of tents)m.buildings.add(t);
  propFire(fire);
  const flames=[];
  for(let i=0;i<3;i++){
    const flame=new T.Mesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({color:[0xff7932,0xffbb33,0xffef88][i]}));
    flame.position.set((i-1)*.11,.26,.055*i);fire.add(flame);flames.push(flame);
  }
  const glow=gfxLow?null:new T.PointLight(0xff9f40,1.2,3.4);
  if(glow){glow.position.y=.6;fire.add(glow);}
  const {garden,crops,rails,pig,bench}=brookYardProps(place,craft,plots);
  // Use the woodland sightline fade for the two places where a player
  // can stand behind canvas or behind the worktop.
  const shelter=place(benchShelter(craft),...plots[2]);
  for(const g of [...tents,bench,shelter]){
    const bounds=new T.Box3().setFromObject(g);
    m.trees.push({g,x:g.position.x,z:g.position.z,top:bounds.max.y,radius:1.26,alpha:1,parts:null});
  }
  const boundary=brookYardBoundary(scene,m,plan,at);
  const pit=place(craft((add,oval)=>{
    oval(0,.01,0,.62,.053,.59,'#a97b46','soil');
    for(let i=0;i<5;i++){
      const a=i*1.28;
      oval(.48*Math.cos(a),.04,.48*Math.sin(a),.064,.05,.067,'#c7af88','stone');
    }
  }),...plan.fire);
  const loose=wood(false),pebbles=stones();
  const shrubs=[0,1,2].map(k=>craft((add,oval,limb)=>{
    for(let i=0;i<7;i++){
      const a=2.4*i,r=i?.24+.13*hash(k,i):0,x=r*Math.cos(a),z=r*Math.sin(a),h=.26+.36*hash(i+3,k+2);
      limb(v(x*.48,-.035,z*.48),v(x,h,z),.036,.016,'#84842b','leaf');
      const leaf=new T.IcosahedronGeometry(1,0).scale(.115,.27,.112).rotateZ(-.83).rotateY(-a);
      add(leaf.translate(x,h*.75,z),['#619642','#86ad32','#447936'][(k+i)%3],'leaf');
      if(i%3===k) oval(x,h+.056,z,.06,.062,.06,k?'#ffcd56':'#fff4c2','fruit');
    }
  }));
  function model(n){
    // Only the interaction anchor lives here. The meadow owns every blade.
    if(n.kind==='grass')return new T.Group();
    const {kind,id}=n;
    if(kind==='twig') return loose.clone();
    if(kind==='stone') return pebbles.clone();
    if(kind==='brush') return shrubs[id%3].clone();
    if(kind==='branch') return wood(true);
    if(kind==='sapling') return sapling();
    if(kind==='stump') return stump(2);
    if(kind==='pine'||kind==='oak') return propTree(kind==='pine'?'pine':'tree',180+id,2);
    if(kind==='log') return craft((add,oval,limb)=>{
      limb(v(-.96,.21,0),v(.96,.22,0),.245,.19);
      for(const a of [-1,1]){
        for(let i=0;i<3;i++) add(cyl(.17-.044*i,.17-.044*i,.018,12).rotateZ(1.57)
          .translate(a*(.964+i*.013),.215,0),i===1?'#b87842':'#edb974','wood');
        limb(v(a*.46,.22,0),v(a*.61,.54,.11*a),.094,.071);
        oval(a*.44,.415,-.05,.26,.055,.12,'#8eac45','leaf');
      }
    });
    const large=kind==='boulder',r=large?.69:.38;
    return craft((add,oval)=>{
      add(stoneForm(r,916+id,true).scale(1.17,1,1).translate(0,.35*r,0),'#8992a1','stone');
      oval(-r*.76,.1,r*.48,.18,.16,.17,'#afac9d','stone');
      if(large) for(let j=0;j<4;j++) oval(.1*j-.16,.52+.053*j,.33,.095,.105,.083,'#ef9954','ore');
    });
  }
  for(const n of nodes){
    n.obj=place(model(n),n.x,n.z);n.obj.rotation.y=n.angle;
    n.tree=n.kind==='oak'||n.kind==='pine';
    n.obj.scale.setScalar(n.tree?1.38+hash(n.id,66)*.42:n.r?1:.87+.32*hash(n.id,71));
    n.base=n.obj.scale.y;
    if(n.tree){
      const bounds=new T.Box3().setFromObject(n.obj);
      m.trees.push({g:n.obj,x:n.x,z:n.z,top:bounds.max.y,radius:Math.min(1.7,(bounds.max.x-bounds.min.x)*.42),alpha:1,parts:null});
    }
  }
  // Low skips the meadow shader. Keep cuts visible in a single instanced draw.
  let tufts=null;
  if(gfxLow){
    const blade=craft(add=>{
      for(let i=0;i<11;i++){
        const angle=i*2.4,r=.09+.026*i;
        add(new T.ConeGeometry(.093,.47+.14*Math.sin(i),4).rotateZ(.33).rotateY(angle)
          .translate(-r*Math.cos(angle),.21,r*Math.sin(angle)),i%2?'#7aa437':'#a1bd49','grass');
      }
    }).children[0];
    tufts=new T.InstancedMesh(blade.geometry,blade.material,nodes.filter(n=>n.kind==='grass').length);
    scene.add(tufts);
  }
  // Build just the visible stock. Reuse geometry as bundles shrink.
  const billet=craft((add,oval,limb)=>{
    limb(v(-.35,0,0),v(.35,0,0),.089,.079);
    for(const a of [-1,1])limb(v(.35*a,0,0),v(.36*a,0,0),.074,.074,'#f3bf7b','wood');
  });
  const trunk=model({kind:'log'});
  function showPile(n){
    const pile=rules.pile(n);
    if(!pile){if(n.stock)n.stock.visible=false;return;}
    if(!n.stock){
      const stock=n.stock=place(new T.Group(),n.x,n.z);
      stock.rotation.y=n.angle;
      for(let i=0;i<2;i++){
        const log=trunk.clone();log.scale.set(.73,.88,.88);
        log.position.z=(i-.5)*.49;stock.add(log);
      }
      for(let i=0;i<n.yieldCount;i++){
        const piece=(n.mineral?pebbles:billet).clone();
        const row=Math.floor(i/3);
        if(n.mineral)piece.scale.setScalar(.68);
        piece.position.set(.085*Math.sin(5*i),.1+.156*row,(i%3-1)*.233);
        piece.rotation.y=.17*Math.cos(i*3);stock.add(piece);
      }
    }
    n.stock.visible=n!==fall;
    n.stock.children.forEach((g,i)=>g.visible=i<2?i<pile.cuts:i-2<pile.qty && !pile.cuts);
  }
  const stakes=plots.slice(0,2).map(([x,z],i)=>place(craft(add=>{
    for(const a of [-1,1]) for(const b of [-1,1]){
      add(cyl(.044,.064,.39,7).translate(a*1.72,.18,b*1.42),'#a56535','wood');
      add(cyl(.054,.058,.065,7).translate(a*1.72,.35,b*1.42),i?'#70b8b2':'#ffcc57','boards');
    }
  }),x,z));
  // Bright caps and rails remain after all the grass is gone.
  stakes.forEach((g,i)=>g.add(craft(add=>{
    for(const a of [-1,1]){
      const color=i?'#80e4db':'#ffce4d';
      add(box(3.43,.04,.038).translate(0,.27,a*1.42),color,'rope');
      add(box(.038,.04,2.83).translate(a*1.72,.27,0),color,'rope');
      for(const b of [-1,1]){
        add(cyl(.048,.05,.48,6).translate(a*1.72,.56,b*1.42),'#945a2c','wood');
        add(box(.29,.2,.04).translate(a*1.72+.14,.71,b*1.42),color,'cloth');
      }
    }
  })));
  const stock=[0,1].map(side=>Array.from({length:3},(_,i)=>place(side?pebbles.clone():loose.clone(),...plan.fire)));
  const marker=new T.Mesh(new T.RingGeometry(.9,1,36).rotateX(-Math.PI/2),
    new T.MeshBasicMaterial({color:0xffe26e,transparent:true,opacity:.94,depthWrite:false}));
  scene.add(marker);
  const star=place(craft(add=>add(new T.OctahedronGeometry(.125).scale(1,1.42,1),'#ffbd33','brass')),...plan.fire);
  const arms=limbs.filter(l=>l.arm),arm=arms.find(l=>l.g.position.x<0)||arms[0];
  if(arm) arm.g.add(TOOL.axe,TOOL.pick,TOOL.sickle);
  const mallet=craft(add=>{
    add(cyl(.025,.034,.46,10).translate(0,-.52,0),'#a56132','wood');
    add(cyl(.036,.039,.08,10).translate(0,-.326,0),'#744024','wood');
    add(cyl(.088,.088,.28,10).rotateX(Math.PI/2).translate(0,-.721,0),'#845134','wood');
    for(const z of [-.105,.105])add(cyl(.092,.092,.032,10).rotateX(Math.PI/2).translate(0,-.721,z),'#e9ad5e','brass');
  });
  mallet.visible=false;
  if(arm)arm.g.add(mallet);
  const award=TOOL.axe.clone();
  award.visible=false;scene.add(award);
  const reveals=[[fire],[],[award],[crops[0]],[pig],[tents[1]],[award]];
  let reveal=null;
  function showBuild(dt){
    if(!reveal) return;
    const r=reveal,u=Math.min(1,r.time+=dt/1.12);
    const lift=smooth(0,.68,u)+.075*Math.sin(Math.PI*smooth(.68,1,u));
    for(const obj of reveals[r.i]){
      if(obj===pig){
        obj.position.z=plots[1][1]+.78*(1-smooth(.06,.98,u));
        obj.rotation.z=.066*Math.sin(6*Math.PI*u)*(1-u);
      }else if(obj===award){
        obj.visible=u<1;
        obj.position.set(bench.position.x,bench.position.y+2.06+.55*lift,bench.position.z);
        obj.rotation.set(-.42,u*5,-.88);
      }else obj.scale.y=lift+.001*(1-lift);
    }
    if(u===1) reveal=null;
  }
  const chips=campWoodChips(craft);
  scene.add(chips);chips.visible=false;
  const target=document.createElement('div');target.id='yardTarget';
  const action=control('Plocka upp','',act);action.className='yardAction';
  const sleep=control('Sov i tältet','',()=>enterRoom());sleep.textContent='🌙';
  const harvest={x:plots[0][0],z:plots[0][1],job:'harvest',duration:.72,tool:'hand',icon:'🥕',label:'Skörda'};
  const paint={x:plots[1][0]-2.55,z:plots[1][1],job:'paint',icon:'🎨',label:'Måla staketet'};
  let current=null,busy=null,held=false,flash=0,spray=0,fall=null,showTime=0;
  // Plan freely before committing. A second visit can move the stakes
  // without resetting cut grass or charging for supplies.
  const layout=control('Välj byggplats','',openPlan);
  layout.className='campPlan';
  const cancel=control('Avbryt placering','',()=>closePlan(false));
  const accept=control('Bekräfta plats','',()=>closePlan(true));
  cancel.textContent='✕';accept.textContent='✓';
  cancel.className='campCancel';accept.className='campAccept';
  cancel.style.display=accept.style.display='none';
  const preview=new T.Group();scene.add(preview);preview.visible=false;
  const wash=new T.MeshBasicMaterial({transparent:true,opacity:.26,depthTest:false,depthWrite:false});
  const border=wash.clone();border.opacity=.98;
  function stripe(x,z,w,d,mat){
    const piece=new T.Mesh(new T.PlaneGeometry(w,d).rotateX(-Math.PI/2),mat);
    piece.position.set(x,0,z);piece.renderOrder=mat===wash?92:93;preview.add(piece);
  }
  stripe(0,0,3.5,2.84,wash);
  for(const a of [-1,1]){
    stripe(0,a*1.42,3.55,.069,border);
    stripe(a*1.75,0,.069,2.84,border);
    for(const b of [-1,1]) stripe(a*1.75,b*1.42,.24,.24,border);
  }
  const dots=new T.InstancedMesh(new T.CircleGeometry(.052,8).rotateX(-Math.PI/2),
    new T.MeshBasicMaterial({color:0xfff8d2,transparent:true,opacity:.78,depthTest:false,depthWrite:false}),17*17);
  dots.frustumCulled=false;dots.visible=false;dots.renderOrder=91;scene.add(dots);
  let planning=false,cx=0,cz=0;
  function locate(x,z){
    if(!planning) return;
    cx=Math.round(x*2)/2;cz=Math.round(z*2)/2;
    const {ok,hits,lock}=rules.inspect(cx,cz);
    preview.position.set(cx,at(cx,cz)+.07,cz);
    wash.color.set(ok?'#93ffaf':'#ff5847');border.color.set(ok?'#cbff99':'#ff6149');
    accept.disabled=!ok;
    const j=jobs[s.stage];
    target.textContent=ok?j.icon+'　🌿 '+hits.length+'　🪵 '+j.wood+'　🪨 '+j.stone:
      lock?'🔒  '+(lock.mineral?'🪨':'🌳')+' → '+(lock.mineral?'⛏️':'🪓'):'🚫　'+j.icon;
  }
  function openPlan(){
    if(s.crate || s.work || dawn || !rules.needsPlan() || planning || busy || fall || reveal) return;
    const j=jobs[s.stage],matrix=new T.Matrix4();
    ui.menu(false);held=false;planning=preview.visible=dots.visible=true;flash=0;
    marker.visible=star.visible=false;
    bar.classList.add('campPlanning');action.style.display='none';
    cancel.style.display=accept.style.display='grid';
    let start=null;
    dots.count=0;
    for(let i=0;i<17;i++) for(let k=0;k<17;k++){
      const x=34+i*.5,z=-9.5+k*.5;
      if(!rules.inspect(x,z).ok) continue;
      dots.setMatrixAt(dots.count++,matrix.makeTranslation(x,at(x,z)+.04,z));
      if(!start || Math.hypot(x-j.x,z-j.z)<Math.hypot(start.x-j.x,start.z-j.z)) start={x,z};
    }
    dots.instanceMatrix.needsUpdate=true;
    locate(start?.x??j.x,start?.z??j.z);
  }
  function closePlan(commit){
    if(!planning) return;
    if(commit){
      if(!rules.confirm(cx,cz)) return;
      const i=s.stage-3,items=i?[pig,...rails]:[garden,...crops];
      for(const obj of [...items,stakes[i]]) obj.position.set(cx,at(cx,cz),cz);
      const spot=i?paint:harvest;spot.x=cx;spot.z=cz;
      saveCamp();Snd.play('tock',{gain:.33});
    }
    planning=preview.visible=dots.visible=false;
    bar.classList.remove('campPlanning');cancel.style.display=accept.style.display='none';
    current=null;sync();draw();seek();
  }
  function planKey(k){
    if(k==='escape') closePlan(false);
    else if(k==='enter'||k==='e') closePlan(true);
    else {
      const delta={a:[-1,0],d:[1,0],w:[0,-1],s:[0,1],arrowleft:[-1,0],arrowright:[1,0],arrowup:[0,-1],arrowdown:[0,1]}[k];
      if(delta) locate(cx+.5*delta[0],cz+.5*delta[1]);
    }
  }
  function saveCamp(){
    try {if(key)localStorage.setItem(key,JSON.stringify(s));}
    catch(_){message('Kunde inte spara på den här enheten',5);}
  }
  if(params.get('mode')==='westbay')document.title='West Bay · Pip';
  state.sound=s.sound!==false;
  const fatigue=brookFatigue(scene,s,capacity),steps=brookFootsteps();
  function surface(){
    if(m.support.layer(p)==='deck')return 'floorStep';
    if(m.support.water(p.x,p.z)>p.y+.02)return 'wetStep';
    return m.edge(p.x,p.z)>-2.4?'sandStep':'grassStep';
  }
  state.ctrl=s.ctrl==='tap'?'tap':'drag';
  Snd.set(state.sound);
  function saveSettings(){
    s.sound=state.sound;s.ctrl=state.ctrl;
    saveCamp();
  }
  window.addEventListener('pagehide',saveCamp);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)saveCamp();});

  const walkRate=new URLSearchParams(location.search).get('pace')==='work'?0:capacity/(30*60);
  let walked=0,dawn=null,visit=null,room=null;
  const panel=document.createElement('div');
  panel.className='brookUI brookBedtime';document.body.appendChild(panel);
  function roomButton(label,icon,click){
    const b=document.createElement('button');b.setAttribute('aria-label',label);
    b.textContent=icon;b.onclick=click;panel.appendChild(b);return b;
  }
  const hint=document.createElement('span');
  hint.className='brookBedHint';hint.textContent='👣 🛏️';panel.appendChild(hint);
  for(const type of ['pointerdown','pointermove','pointerup','pointercancel','lostpointercapture']){
    panel.addEventListener(type,e=>{
      if(visit?.phase==='inside' && e.target===panel)room.touch(e);
    });
  }
  const roomKey=(k,down)=>{if(visit?.phase==='inside')room.key(k,down);};
  window.addEventListener('blur',()=>room?.stop());
  const bed=roomButton('Sov i sängen','🌙 Sov',()=>{
    if(visit?.phase!=='inside'||!s.stage||!room.near())return;
    room.stop();hint.hidden=true;brookSound('fabric');
    visit.phase='settle';visit.time=0;bed.hidden=exit.hidden=true;
    Snd.play('tock',{gain:.25});
  });
  bed.className='yardAction';
  const exit=roomButton('Gå ut','🚪',()=>{if(visit?.phase==='inside')leaveRoom();});
  exit.className='brookExit';
  function doorway(){
    const level=homeLevel(s),coast=s.shore.level>0&&Math.hypot(p.x-53,p.z+23)<11;
    const dx=level>=4?1.21:level===3?.56:0;
    const dz=level>=4?1.69:[0,.89,1.14,1.15][level];
    const [x,z]=coast?m.world.retreat.point(0,1.9):[plan.tent[0]-dx,plan.tent[1]+dz];
    return {x,z,coast};
  }
  const entrance={job:'enter',label:'Gå in',icon:'🚪',radius:1.28};
  function enterRoom(){
    if(!s.pitched||visit||busy||planning||fall||reveal||ui.dialog.open||gamePaused()||dressing)return;
    const level=homeLevel(s),{x,z,coast}=doorway();
    held=false;ui.menu(false);
    Snd.init();brookSound('door');
    room=brookBedroom(craft,level,coast);
    visit={phase:'inside',time:0,x,z,coast};
    bed.hidden=true;hint.hidden=!s.stage;exit.hidden=false;
    document.body.classList.add('atHome');
    marker.visible=star.visible=false;
  }
  function leaveRoom(){
    brookSound(dawn?'morning':'door');
    home(visit.x,visit.z);
    room.dispose();room=null;
    visit.phase='exit';visit.time=0;pip.rotation.y=0;pip.visible=true;
    exit.hidden=bed.hidden=hint.hidden=true;
  }
  function roomFrame(dt){
    if(visit.phase==='settle'){
      visit.time+=dt;
      if(visit.time>=(reduced?.35:1.55)){
        visit.phase='night';visit.time=0;
        perform('sleep');
        pip.visible=false;
        return false;
      }
    }
    if(visit.phase==='inside'){
      room.move(dt);
      bed.hidden=!s.stage||!room.near();
      hint.hidden=!s.stage||!bed.hidden;
    }
    room.draw(visit.phase==='inside'?0:reduced?1:Math.min(1,visit.time/1.12),hint);
    return true;
  }
  function outside(dt){
    if(dawn){
      dawn.u=Math.min(1,dawn.u+dt/(reduced?1.65:5.6));
      if(dawn.u>=1){leaveRoom();dawn=null;}
    }else{
      visit.time+=dt;
      const t=Math.min(1,visit.time/(reduced?.25:1.45));
      p.z=visit.z+(visit.coast?.88:1.15)*smooth(0,1,t);
      p.y=visit.coast?1.05:at(p.x,p.z);
      pip.rotation.y=0;
      if(!reduced)for(const l of limbs)l.g.rotation.x=.39*Math.sin(6*Math.PI*t)*l.s*(l.arm?-.6:1);
      if(t===1){
        visit=null;current=null;
        document.body.classList.remove('atHome');
        draw();seek();
      }
    }
    setTime();
  }

  let lastPercent=-1;
  function setTime(){
    // Display the cost as part of the motion. The inventory commits at
    // impact, but the sun uses the entire stroke, including recovery.
    timeHold=true;
    const daylight=busy?busy.start-busy.spend*ease(busy.progress||0):s.energy;
    const spent=1-daylight/capacity;
    const f=dawn?dawn.from+(1.11-dawn.from)*ease(dawn.u):.11+.53*spent+.06*smooth(.74,1,spent);
    isNight=f>.68 && f<.95;
    state.clock=(f%1)*DAY;
    const percent=Math.round(1000*daylight/capacity)/10;
    if(lastPercent!==percent){
      lastPercent=percent;ui.energy(percent);
    }
  }
  const expansion=brookExpansion(m,rules,craft,place);
  const trade=brookTrade(scene,m,rules,place,craft,model,blocks);
  scene.add(hpBar.sp);
  const ui=brookInterface({rules,trade,bar,target,walk,at,action,sleep,control,hold,perform,primary:()=>current,choose:n=>act(n),locked:()=>busy||dawn||reveal||planning});
  const marks=Array.from({length:4},()=>place(craft(add=>{
    add(box(.09,.68,.09).translate(0,.34,0),'#945a35','wood');
    add(box(.26,.17,.05).translate(.1,.6,0),'#ffce65','cloth');
  }),...plan.tent));
  const parts=Array.from({length:19},(_,i)=>place(craft((add,oval)=>{
    if(i<9){
      for(let k=-1;k<=1;k++)add(box(.32,.095,.8).translate(k*.323,.05,0),k?'#8e5637':'#985d3b','soil');
    }
    else if(i<13)add(box(i<11?3.2:.11,.18,i<11?.11:2.73).translate(0,.1,0),'#c99a62','wood');
    else for(let j=-1;j<=1;j++){
      const x=j*.92;
      if(i<16){
        oval(x,.12,0,.47,.091,.285,'#ad6841','soil');
        oval(x,.22,0,.077,.061,.064,'#ffda88','fruit');
      }else oval(x,.145,0,.48,.115,.297,'#633b29','soil');
    }
  }),...plots[0]));
  const timber=Array.from({length:6},()=>place(craft(add=>add(box(1.15,.095,.17).translate(0,.06,0),'#bf8551','driftwood')),...plan.tent));
  function stroke(j,i){
    let x=j.x,z=j.z;
    if(j.i===3){
      if(i<9){x+=i%3-1;z+=.84*(Math.floor(i/3)-1);}
      else if(i<11)z+=i===9?-1.31:1.31;
      else if(i<13)x+=i===11?-1.55:1.55;
      else z+=(i-13)%3*.84-.84;
    }else if(j.i===7)z+=Math.floor(i/3)*.96;
    if(j.link||j.id==='path'){
      const point=northSection((i+.5)/3,j.id);
      x=point.x;z=point.z;
    }else if(j.i>=10)z+=Math.min(.95,j.rz*.8);
    if(j.id==='house'||j.id==='cottage'){x=27.8;z=2.65;}
    if(j.id==='kitchen'){x=32.92;z=-2;}
    if(j.id==='garden'){
      z=j.z;
      // Build from the last cleared spot if Pip is already beside this run.
      if(j.run && !rules.shipment() && ready() && nodes.some(n=>rules.onSite(n,j) && distance(n)<2)){
        x=p.x;z=p.z;
      }
    }
    if(j.id==='trim'){x=28;z=2.55;}
    // Work from the same clear side throughout an upgrade. Only ground
    // work and dock planks use positions on the footprint itself.
    const offset=({0:1.55,1:1.68,2:1.68,4:2.55,5:2.24,6:1.68,8:2.24,9:2.15})[j.i];
    if(j.i===4)x=j.x-offset;
    else if(offset)z=j.z+offset;
    const front=['hens','bees','shed','cart','stall'].includes(j.id);
    if(front)z=j.z+j.rz+1;
    const edge=!!offset||front||['house','kitchen','cottage','trim','gate'].includes(j.id);
    if(j.id==='gate'){x=j.x+1.25;z=j.z;}
    const arrival=j.id==='hens' && i===2?'hatch':j.i===4 && i===5?'pig':null;
    return {x,z,edge,arrival,trail:j.link||j.id==='path'||j.id==='garden',job:'build',i:j.i,icon:arrival==='hatch'?'🥚':arrival?'🐷':j.i!==3?'🔨':i<9?'⛏️':i<13?'🔨':i<16?'🌱':'💧',label:brookStrokes(j.i)[i],
      duration:reduced?1.02:j.i===3&&i<9?2.1:2.65,tool:j.i===3&&i<9?'pick':'hand',effort:s.stage?1:0};
  }
  // The first strokes lay canvas and raise the poles before the ropes go on.
  const canvas=place(craft(add=>{
    add(box(1.81,.046,1.5).translate(0,.035,0),'#e1a34b','cloth');
    for(const x of [-.68,.68])add(box(.085,.012,1.5).translate(x,.065,0),'#fff1c4','cloth');
  }),...plan.tent);
  const poles=place(craft(add=>{
    for(const z of [-.78,.78])for(const a of [-1,1])
      add(cyl(.028,.039,1.92,7).rotateZ(.57*a).translate(.39*a,.78,z),'#95653e','wood');
  }),...plan.tent);
  const hearth=place(craft((add,oval)=>{
    for(let i=0;i<9;i++)oval(.44*Math.cos(i*.698),.09,.44*Math.sin(i*.698),.16,.13,.14,'#96897c','stone');
  }),...plan.fire);
  const kindling=place(craft(add=>{
    for(let i=0;i<4;i++)add(cyl(.066,.075,.68,8).rotateZ(1.12).rotateY(i*1.57).translate(0,.19,0),'#926342','wood');
  }),...plan.fire);
  // Animate only newly placed pieces after a paid stroke. Never replay a
  // saved building, change a collision shape, or scale around a distant origin.
  const pieces=[...expansion.pieces,...trade.pieces,...parts,...timber,tents[0],shelter,canvas,poles,hearth,kindling];
  const placing=[];
  // Draw only the paid legs, surface, posts and rails, also on reload.
  const stages=[[bench,1,[0,0,4,7,10]],[rails[0],4,[0,0,6,10,12,14,14]]];
  function stageParts(g,index,counts){
    const count=s.stage>index?counts[counts.length-1]:rules.active()?.i===index?counts[s.work]:0;
    g.visible=!!count && (index!==4 || !s.paint);
    const geo=g.children[0].geometry;
    geo.setDrawRange(0,count?geo.userData.ends[count-1]:0);
    g.userData.built=count;
  }
  // Reveal complete components only. Lift each incoming group independently,
  // leaving the boards and seeds already in place completely still.
  function lay(a,t){
    const {geo,ends,original}=a,attr=geo.attributes.position;
    const groups=a.groups,cursor=t*groups;
    const start=Math.floor(cursor);
    const boundary=i=>i?ends[Math.ceil(i*ends.length/groups)-1]:a.base;
    const from=boundary(start),to=boundary(Math.min(groups,start+1));
    geo.setDrawRange(0,to);
    if(a.from!==from){
      if(a.from!=null)attr.array.set(original.subarray(a.from*3,a.to*3),a.from*3);
      a.from=from;a.to=to;
      a.sounded=false;
      if(a.grows){
        a.root=Infinity;
        for(let i=from*3+1;i<to*3;i+=3)a.root=Math.min(a.root,original[i]);
      }
    }
    const phase=cursor-start;
    if(!a.grows && !a.sounded && phase>=.68 && (groups<=6 || a.planks) && (!a.seed || start%2)){
      brookSound(a.cue,start);a.sounded=true;
    }
    const lift=(a.seed && !(start%2)?.07:a.lift)*(1-smooth(0,.8,phase));
    if(a.grows){
      const size=.08+.92*smooth(0,.94,phase);
      for(let i=from*3+1;i<to*3;i+=3)attr.array[i]=a.root+(original[i]-a.root)*size;
    }else for(let i=from*3+1;i<to*3;i+=3)attr.array[i]=original[i]+lift;
    attr.needsUpdate=true;
    if(t===1)geo.setDrawRange(0,ends[ends.length-1]);
  }
  function settlePieces(dt){
    for(let i=placing.length-1;i>=0;i--){
      const a=placing[i],g=a.g;
      const t=clamp((a.time+=dt)/a.duration,0,1);
      if(a.hatching){
        expansion.flock.hatch(a.time);
        if(t===1){expansion.flock.rest(true);placing.splice(i,1);}
        continue;
      }
      if(a.ends){
        lay(a,t);
        if(t===1)placing.splice(i,1);
        continue;
      }
      if(a.board){
        // A sawn board arrives at full length. Lower the near end first.
        g.children[0].visible=a.time>=0;
        const drop=1-smooth(.06,.70,t);
        g.position.copy(a.pos);
        g.position.y+=.39*drop+.026*Math.sin(Math.PI*smooth(.70,1,t));
        g.position.z-=.21*drop;
        g.rotation.z=a.roll+.16*drop;
        if(!a.struck && t>=.70){a.struck=true;brookSound('hammer',i);}
        if(t===1){g.position.copy(a.pos);g.rotation.z=a.roll;placing.splice(i,1);}
        continue;
      }
      const pop=plankSettle(t,.046),drop=1-smooth(0,.72,t);
      g.scale.copy(a.scale);
      g.scale.y*=.02+.98*pop;
      if(a.flat){g.scale.x*=.02+.98*pop;g.scale.z*=.02+.98*pop;}
      g.position.copy(a.pos);
      g.position.y+=a.lift*drop-.032*Math.sin(Math.PI*smooth(.72,1,t));
      if(!a.struck && t>=.7){
        a.struck=true;Snd.play('tock',{gain:.23,f:320+i*19});
      }
      if(t===1){g.position.copy(a.pos);g.scale.copy(a.scale);placing.splice(i,1);}
    }
  }
  function assemble(previous){
    if(!previous)return;
    if(busy?.n.arrival==='hatch'){
      const duration=3.12;
      expansion.flock.rest(false);
      placing.push({hatching:true,g:expansion.flock,time:0,duration});
      busy.tail=duration+.16;busy.period=duration;busy.beats=1;
      return;
    }
    const added=pieces.filter(g=>g.visible&&!previous.has(g));
    if(trade.retreat&&!previous.has(trade.retreat))added.push(trade.retreat);
    for(const [g] of stages)if(g.userData.built>previous.get(g))added.push(g);
    added.forEach((g,i)=>{
      const flat=g===canvas||g===hearth||parts.includes(g)||timber.includes(g)||added.length===4;
      const geo=g.children[0]?.geometry,all=geo?.userData.ends;
      const first=previous.get(g)||0,base=first?all[first-1]:0;
      const ends=g.userData.built?all.slice(first,g.userData.built):all;
      const row=parts.indexOf(g),seed=row>=13&&row<16,soil=row>=0;
      // Give each deck board a beat. Group fine decorative details on large props.
      const planks=g.userData.planks,groups=ends?(planks?ends.length:Math.min(12,ends.length)):1;
      const dock=busy?.n.i===7 && added.length===4;
      const delay=dock?.54:added.length>1?Math.min(.33,.96/(added.length-1)):0;
      const duration=seed?2.16:planks?groups*.36:dock?.56:added.length>1?.58:
        ends?Math.max(1.38,groups*.27):1.04;
      const cue=row>=16?'water':seed?'lift':row>=0&&row<9?'dig':'hammer';
      const board=!stridePrevious && (dock||timber.includes(g)||row>=9&&row<13);
      placing.push({g,flat,board,grows:g.userData.grows,roll:g.rotation.z,scale:g.scale.clone(),pos:g.position.clone(),time:-delay*i,
        duration,lift:seed?.62:soil?.105:flat?.32:.19,groups,base,planks,cue,
        geo,ends,seed,soil,original:ends && geo.attributes.position.array.slice()});
      if(busy){
        busy.tail=Math.max(busy.tail||0,delay*i+duration+.17);
        const beats=dock?4:seed?3:groups;
        if(!busy.beats || beats>busy.beats){
          busy.beats=beats;busy.period=dock?delay:duration/beats;
        }
      }
    });
    settlePieces(0);
  }
  // Same box travels with Pip, then stays beside the work until completion.
  const crate=craft(add=>{
    for(const side of [-1,1]){
      for(let i=0;i<3;i++)add(box(.63,.105,.05).translate(0,.07+i*.115,side*.21),'#c88748','wood');
      add(box(.06,.36,.46).translate(side*.29,.18,0),'#875537','wood');
      add(box(.52,.09,.13).translate(0,.36,side*.09),'#edbb75','wood');
      add(box(.052,.41,.49).translate(side*.18,.205,0),'#614636','rope');
    }
  });
  let nextStroke,delivery,outingGoal;
  function showCrate(site){
    crate.visible=!!s.crate;
    if(!s.crate)return;
    if(!s.crate.placed){
      pip.add(crate);crate.position.set(0,.64,.48);
    }else{
      const first=site.id==='garden'?site:stroke(site,0);
      let x=first.x+.78,z=first.z;
      if(site.i===3){x=site.x-2;z=site.z+.9;}
      if(site.i===4){x=first.x;z+=.86;}
      if(site.i===7){x=site.x-1.23;z=8.53;}
      if(site.id==='grain'||site.id==='beds'){x=site.x-site.rx-.5;z=site.z;}
      if(site.id==='kitchen'){x=first.x;z+=.87;}
      if(site.id==='garden'){x=33.42;z=-1.24;}
      scene.add(crate);crate.position.set(x,at(x,z),z);
    }
  }
  function sync(){
    plan.cutMask?.(nodes,left,trackProgress(s),s.stage>3?9:s.stage===3?Math.min(9,s.work):0);
    trade.sync();
    const site=rules.active();
    outingGoal=null;
    if(rules.outing()){
      // Prefer a different destination each time. If crops are spent and
      // every daily job is done, the workbench is always available.
      const preferred=['honey','soup','pot','egg','lake'][s.project-8];
      for(const job of [preferred,'grain','honey','egg','pot','lake','soup','deliver','sell','prepare']){
        outingGoal=trade.extras.find(n=>n.job===job);
        if(outingGoal)break;
      }
      outingGoal.trail=true;
    }
    nextStroke=site && !outingGoal?stroke(site,s.work):null;
    showCrate(site);
    const route=rules.shipment();
    delivery=route && {job:route,trail:true,tool:'hand',duration:.66,effort:0,icon:'📦',
      ...(route==='fetch'?{x:35.5,z:3.26,radius:1.55,label:'Hämta bygglådan'}:
        {x:nextStroke.x,z:nextStroke.z,radius:1.35,label:'Ställ ner lådan'})};
    marks.forEach((g,i)=>{
      g.visible=!!site && !outingGoal && ![2,3,4,6].includes(site.i);
      if(g.visible && site.run){
        const [x,z]=site.run[Math.round(i*(site.run.length-1)/3)];
        g.position.set(x,at(x,z),z);return;
      }
      if(g.visible && site.id==='garden'){
        const x=farmSites[10].x+(i%2?2:-2),z=farmSites[10].z-.3+(i<2?-2.41:2.41);
        g.position.set(x,at(x,z),z);return;
      }
      if(g.visible){
        const d=site.i===8||site.i===5?1.32:.77,rx=site.rx||d,rz=site.rz||d;
        const x=site.x+(i%2?rx:-rx),z=site.z+(i<2?-rz:rz);
        g.position.set(x,at(x,z),z);
      }
    });
    parts.forEach((g,i)=>{
      g.visible=site?.i===3 && i<s.work;
      if(g.visible){const {x,z}=stroke(site,i);g.position.set(x,at(x,z)+(i>=16?.025:0),z);}
    });
    canvas.visible=site?.i===8 && s.work>=1;
    poles.visible=site?.i===8 && s.work>=2;
    hearth.visible=site?.i===0 && s.work>=1;
    kindling.visible=site?.i===0 && s.work>=2;
    timber.forEach((g,i)=>{
      g.visible=!!site && site.i<10 && ![0,1,3,4,7,8].includes(site.i) && i<s.work;
      if(g.visible){
        const x=site.x+(site.i===5?-1.86:[2,6].includes(site.i)?-1.6:0);
        const z=site.z+([2,6].includes(site.i)?1.05:.2);
        g.position.set(x,at(x,z)+i*.11,z);
      }
    });
    for(const b of solid) blocks.splice(blocks.indexOf(b),1);
    solid.length=0;
    function block(...b){solid.push(b);blocks.push(b);}
    if(tufts)tufts.count=0;
    for(const n of nodes){
      showPile(n);
      if(rules.pile(n)){
        n.obj.visible=fall===n;
        if(rules.pile(n).cuts)block(n.x,n.z,.52);
        continue;
      }
      n.obj.visible=!!left(n) && rules.exposed(n) || fall===n;
      if(!left(n)) continue;
      if(n.r) block(n.x,n.z,n.r);
      if(n.kind==='log') for(const a of [-.68,.68]) block(n.x+a*Math.cos(n.angle),n.z-a*Math.sin(n.angle),.37);
      if(!n.tree) n.obj.scale.y=n.base*(.72+.28*left(n)/n.hits);
    }
    if(tufts){
      for(const n of nodes)if(n.kind==='grass' && n.obj.visible){
        n.obj.updateMatrix();tufts.setMatrixAt(tufts.count++,n.obj.matrix);
      }
      tufts.instanceMatrix.needsUpdate=true;
    }
    expansion(block);
    if(s.pitched)block(...plan.tent,1.04);
    if(s.storage)for(const u of [-.88,0,.88])for(const v of [-.24,.67])block(35.5+u,1.5+v,.53);
    pit.visible=s.pitched&&!s.stage;fire.visible=s.stage>=1;
    if(fire.visible) block(...plan.fire,.46);
    shelter.visible=s.stage>=7;
    if(shelter.visible){
      const [x,z]=plots[2];
      for(let i=-2;i<=2;i++)block(x+i*.61,z-1.46,.34);
      for(const a of [-1,1])block(x+a*1.35,z+.32,.2);
    }
    bench.visible=s.stage>=2;
    if(bench.visible) for(const dx of [-.65,0,.65]) block(plots[2][0]+dx,plots[2][1],.58);
    garden.visible=s.stage>=4;crops.forEach((g,i)=>g.visible=garden.visible && i===+s.ripe);
    pig.visible=s.stage>=5;rails.forEach((g,i)=>g.visible=pig.visible && i===s.paint);
    if(pig.visible) for(let i=-1;i<=1;i++) for(let j=-1;j<=1;j++) block(plots[1][0]+i*1.12,plots[1][1]+j*.87,.68);
    tents[0].visible=s.pitched&&s.stage<6;tents[1].visible=s.stage>=6 && s.project===0 && !(s.stage===8 && s.work>=2);
    for(const stage of stages)stageParts(...stage);
    stakes.forEach((g,i)=>g.visible=s.stage===3+i && rules.planned());
    const job=rules.active();
    stock.forEach((stack,side)=>stack.forEach((obj,i)=>{
      obj.visible=!!job && job.i<10 && job.i!==8 && rules.planned() && s.stage!==2 && s.stage!==6 && (side?s.stone:s.wood)>=Math.ceil((i+1)*(side?job.stone:job.wood)/3);
      if(!obj.visible) return;
      const x=job.x+(side?1:-1)*(s.stage===0?.37:.76),z=job.z+(job.i===5?1.95:s.stage===0?.1:s.stage===1?.4:1.41);
      obj.position.set(x,at(x,z)+.09*i,z);obj.rotation.y=i*.4;
    }));
    setTime();
  }
  function recipe(){
    const j=rules.active();
    if(!j && s.market.bag.some(Boolean) && Math.hypot(p.x-29.25,p.z-28.26)<8)return '🧺 → 🪙';
    if(!j && !s.shore.work && [0,6,10][s.shore.level]>s.market.coins && !trade.extras.some(n=>n.job==='salvage'))
      return '🧺 → 🪙 '+[0,6,10][s.shore.level]+' → 🏝️';
    if(!j)return s.shore.level===3?'🎣　🌊':('🏝️ '+(s.shore.level+1)+'　🪙 '+[0,6,10][s.shore.level]+'　↗');
    if(outingGoal)return outingGoal.icon+' → '+j.icon;
    if(!rules.planned()) return '📐 → '+j.icon;
    if(delivery)return (delivery.job==='fetch'?'📦 Hämta':'📦 →')+' '+j.icon+' '+j.label;
    if(j.id==='garden' && ready())return j.icon+' '+j.label;
    if(ready())return j.icon+' '+j.label+' · '+nextStroke.label+' '+s.work+'/'+brookStrokes(j.i).length;
    const site=nodes.filter(n=>rules.onSite(n,j) && left(n)).length;
    if(j.id==='garden' && site)return j.icon+' '+j.label+' · 🌿 '+site;
    return [j.icon+' '+j.label,site?'🌿 '+site:'',j.wood?'🪵 '+Math.min(j.wood,s.wood)+'/'+j.wood:'',
      j.stone?'🪨 '+Math.min(j.stone,s.stone)+'/'+j.stone:''].filter(Boolean).join(' · ');
  }
  function draw(){
    ui.draw(nextStroke,outingGoal);
    sleep.setAttribute('aria-label','Gå in · '+homeLevels[homeLevel(s)]);
    sleep.style.display=s.pitched?'grid':'none';
    layout.style.display=rules.needsPlan()?'grid':'none';
    layout.textContent=rules.planned()?'📐':jobs[s.stage].icon;
    layout.className=rules.planned()?'campPlan':'campPlan yardRest';
    if(flash<=0) target.textContent=recipe();
    sleep.className=s.energy>=1?'':'yardRest';
  }
  function message(str,d){flash=d;target.textContent=str;}
  function distance(n){return Math.hypot(n.x-p.x,n.z-p.z);}
  const range=n=>n.radius || (n.edge ? .65 : n.job ? 2.35 : n.tool==='hand' ? 1.53 : 1.75);
  // A tap on the footprints walks Pip over. It never performs the job.
  const guide=n=>n && !n.near && (n.edge || !s.pitched || n.trail);
  let bearing=-1;
  function seek(){
    const j=rules.active();
    let best=Infinity,next=null;
    if(planning) return;
    if(ready() && (s.energy>=1||!s.stage)) next=nextStroke;
    const section=j?.id==='garden' && !outingGoal;
    const distantBuild=next && distance(next)>3 && !section;
    if(!next||distantBuild)for(const n of nodes){
      if(!eligible(n) || s.energy<cost(n)) continue;
      if(distantBuild && distance(n)>range(n))continue;
      const d=distance(n),needed=j && (n.mineral?s.stone<j.stone:s.wood<j.wood);
      // Guide through the first recipe. Later, prefer the nearby things
      // Pip can actually reach, with the current footprint breaking ties.
      if(!s.stage && n.kind==='grass' && n.site!==j.i && n.find===undefined)continue;
      if(s.stage<3 && n.site!==j.i && !needed && !(n.kind==='grass' && n.find!==undefined && (nodes[n.find].mineral?s.stone<j.stone:s.wood<j.wood))) continue;
      const local=section && rules.onSite(n,j);
      const score=d-(local?100:0)-(rules.pile(n)&&d<=range(n)?24:0)+(d>range(n)?30:0)+(j && rules.onSite(n,j)?0:j?.phase && !needed?19:needed && n.kind!=='grass'?2:6);
      if(score<best){best=score;next=n;}
    }
    if(next?.site===20)next.trail=!!section && rules.onSite(next,j);
    if(!next || (!next.edge && distance(next)>range(next))){
      if(rules.load()<rules.limit() && s.ripe && s.energy>=1 && distance(harvest)<2.16) next=harvest;
      if(s.stage>=5 && (s.crop || s.paint) && distance(paint)<2.32) next=paint;
    }
    for(const n of trade.extras){
      if(next?.job==='build' && (distance(next)<=range(next) || next.edge && distance(next)<3))break;
      if(s.energy<n.effort)continue;
      const d=distance(n),shoreJob=n.job==='salvage'||n.job==='construct';
      if(n.job==='deliver'){
        if(d<=range(n)){next=n;break;}
        continue;
      }
      if(n.job==='deposit' && d<=2.35 && (!next||distance(next)>1.1||rules.load()>=rules.limit()-2)){next=n;continue;}
      if(d<=(shoreJob?2.35:1.42) && (!next||d<distance(next)||n.job==='deposit'&&rules.load()>=rules.limit()-2) ||
          shoreJob && (!next || distance(next)>range(next) && !next.job)) next=n;
    }
    if(!j && s.stage===8 && !s.shore.work && [0,6,10][s.shore.level]>s.market.coins &&
       !trade.extras.some(n=>n.job==='salvage') && (!next||distance(next)>range(next))){
      next=trade.extras.find(n=>n.job==='sell')||next;
    }
    if(s.pitched && !(next?.job==='build' && distance(next)<3)){
      Object.assign(entrance,doorway());
      const gap=distance(entrance);
      if(gap<=entrance.radius && (!next||distance(next)>range(next)||gap<distance(next)))next=entrance;
    }
    if(delivery && (delivery.job==='unload' && Math.hypot(p.x-35.5,p.z-3.26)<=1.55 || distance(delivery)<=range(delivery) || !next || next===nextStroke ||
        distance(next)>range(next) || delivery.job==='fetch' && next.job==='deposit'))next=delivery;
    if(section && delivery && next?.job!=='enter')next=delivery;
    if(outingGoal && s.energy>=outingGoal.effort &&
       (distance(outingGoal)<=range(outingGoal) || !next || !next.job || distance(next)>range(next)))next=outingGoal;
    const near=next && distance(next)<=range(next);
    // A compact compass keeps the next site findable in portrait.
    const direction=!next || near?-1:(Math.round(Math.atan2(next.x-p.x,p.z-next.z)*4/Math.PI)+8)%8;
    if(next===current && next && near===next.near && direction===bearing){
      const disabled=!!dawn || !!reveal || (!near && !held);
      if(action.disabled!==disabled) action.disabled=disabled;
      return;
    }
    bearing=direction;
    current=next;
    marker.visible=star.visible=!!next;
    action.style.display=near?'flex':'none';
    ui.direction(direction);
    if(!next){
      if(flash<=0){
        const hint=s.energy<1?'🌙 → ⚡':s.storage && rules.load()?'🎒 → 🐶 → 📦':recipe();
        if(target.textContent!==hint)target.textContent=hint;
      }
      sleep.className='yardRest';return;
    }
    next.near=near;
    const icon=next.icon || (next.kind==='grass'?'🌾':next.tool==='axe'?'🪓':next.tool==='pick'?'⛏️':'✋');
    const label=rules.loose(next)?'Plocka upp':rules.pile(next)?'Klyv':next.label || (next.kind==='grass'?'Slå gräset':next.tool==='axe'?'Hugg':next.tool==='pick'?'Hacka':next.kind==='brush'?'Dra upp':'Plocka upp');
    const hits=next.job?0:left(next);
    ui.setAction(next,label,icon,hits);
    action.setAttribute('aria-label',label+(hits>1?' '+hits:''));
    action.disabled=!!dawn || !!reveal || (!near && !held);
    marker.position.set(next.x,(m.onDeck?.(next.x,next.z)?m.deckY(next.z,next.x):at(next.x,next.z))+.053,next.z);
    marker.scale.setScalar(next.edge?range(next):next.job?1:Math.max(.43,next.r+.13));
    star.position.x=next.x;star.position.z=next.z;
  }
  function perform(job,n){
    if(job==='sleep' && (busy || dawn || planning || visit?.phase!=='night')) return false;
    const work=job==='build',j=rules.active();
    const stroke=s.work,picking=job==='clear' && rules.loose(n),wasPile=job==='clear' && !!rules.pile(n);
    const beforeLoad=rules.load(),lastHit=job==='clear' && !wasPile && left(n)===1;
    const previous=!reduced && (work||job==='construct')?
      new Map([...pieces.filter(g=>g.visible),trade.retreat,...stages.map(a=>a[0])].map(g=>[g,g?.userData.built||0])):null;
    if(trade.extras.includes(n) && job!=='deposit'){
      if(!trade.finish(n))return false;
      rules.activity(job);
    }else if(!rules.doWork(job,work?j:n)) return false;
    if(picking)brookSound('lift');
    else brookActionSound(job,n||{},stroke,lastHit || job==='salvage' && n.hits+1===n.total);
    const autoSend=s.storage && rules.load()>=rules.limit();
    if(autoSend){
      rules.doWork('deposit');
      ui.arrived(true);
    }
    if(work && s.work){
      sync();assemble(previous);saveCamp();draw();current=null;seek();return true;
    }
    if(work){held=false;n=j;}
    // Keep the planted bed intact until the last three patches darken.
    const watering=busy && previous && work && j.i===3;
    if(job==='build'){
      if(!watering && !reduced && reveals[n.i]){reveal={i:n.i,time:0};showBuild(0);}
      const celebrate=()=>{
        message(n.icon+' ✨'+(n.i===3?' ⛏️':''),1.25);
        Snd.play('success',{gain:.46});
      };
      if(busy && !reduced)busy.celebrate=celebrate;
      else celebrate();
    }else if(job==='deliver'){
      message((n.tier?'🏡 +8':'⛺ +4')+' 🪙',1.5);
      Snd.play('success',{gain:.46});
    }else if(job==='sleep'){
      lastPercent=-1; // Refresh the day label even when resting at full energy.
      dawn={from:state.clock/DAY,u:0};
      showBuild(2);busy=null;held=false;home(visit.x,visit.z);
      message('🌅 '+s.day,1.35);
    }else if(job==='clear'){
      const gained=(autoSend?rules.limit():rules.load())-beforeLoad;
      if(n.hits>1&&!wasPile)hpShow(n,lastHit?0:left(n)/n.hits,n.obj.position.y+(n.tree?3.2:1.08));
      if(gained && !reduced)invPickup(n.mineral?'stone':'log',n.obj.position);
      if(n.tree && lastHit && !reduced){fall=n;showTime=0;}
      if(n.kind==='grass')message(n.find===undefined?'🌾 ✓':'🌾 → '+(nodes[n.find].mineral?'🪨':'🪵'),.8);
      else if(gained)message('+'+gained+(n.mineral?' 🪨':' 🪵'),.55);
      else if(rules.pile(n))message(rules.loose(n)?'✋ '+left(n)+(n.mineral?' 🪨':' 🪵'):'🪓 → 🪵',.78);
      if(!picking && !gfxLow && !reduced && n.tool==='axe'){
        spray=.32;chips.visible=true;chips.position.copy(n.obj.position);
      }
    }else message(job==='harvest'?'+1 🥕':(n?.icon||'🎨')+' ✓',.65);
    if(autoSend)message('🎒 → 🐶 → 📦 ✓',1.45);
    sync();
    if(watering){
      garden.visible=crops[0].visible=crops[1].visible=false;
      parts.forEach(g=>g.visible=true);
      const last=parts[18];
      last.position.set(j.x,at(j.x,j.z+.84)+.025,j.z+.84);
      busy.sprout=()=>{
        parts.forEach(g=>g.visible=false);
        garden.visible=crops[0].visible=true;
        reveal={i:3,time:0};showBuild(0);
      };
    }
    assemble(previous);
    saveCamp();
    draw();current=null;seek();return true;
  }
  function walk(){
    if(!guide(current)||busy||fall||planning||dawn||reveal)return;
    held=false;
    m.walkToCampMark?.(current.x,current.z);
  }
  function gatherPose(b){
    if(reduced || stridePrevious || !PIP2.refs?.p2Style)return;
    const n=b.n;
    b.gather=b.pickup?'hand':n.kind==='grass'||n.job==='grain'?'sickle':n.tool||'hand';
    b.low=(!n.tree && n.kind!=='sapling') || !!rules.pile(n);
    b.distance=distance(n);
    b.contact=b.gather==='hand'||b.gather==='sickle'?.60:.72;
  }
  function act(choice){
    if(visit || dawn || fall || reveal || planning) return;
    if(busy){
      if(busy.n.job==='build'||busy.n.job==='construct')return;
      // A quick tap after impact refers to the new prompt. Buffer only
      // that target and drop it if the child has moved away.
      if(busy.hit && !choice && current && current!==busy.n)busy.follow=current;
      return;
    }
    seek();
    if(choice && (!trade.extras.includes(choice)||distance(choice)>range(choice)||choice.effort>s.energy))return;
    const n=choice||current;
    if(!n || (!choice&&!n.near)) return;
    Snd.init();
    if(n.job==='enter'){enterRoom();return;}
    const face=n.edge?(n.job==='construct'?{x:52.5,z:-23.5}:rules.active()):n;
    pip.rotation.y=Math.atan2(face.x-p.x,face.z-p.z);
    if(n.job && n.duration && n.job!=='harvest'){
      busy={n,time:0,hit:false,start:s.energy,spend:n.effort};
      if(['salvage','collect','grain','egg','honey'].includes(n.job))gatherPose(busy);
      else if(n.arrival && !reduced)busy.gesture='welcome';
      else if(!stridePrevious && !reduced && (n.job==='build'||n.job==='construct')){
        busy.gesture=/Så$|Plantera/.test(n.label)?'seed':/Vattna/.test(n.label)?'water':
          /duk|Rulla ut|Spänn|Inred|Måla|Tänd|Flytta in/.test(n.label)?'cloth':
          n.tool==='pick'||/Gräv|Röj|Jämna|Trampa|Lägg jord/.test(n.label)?'dig':'hammer';
      }
      return;
    }
    if(n.job && n.job!=='harvest'){held=false;perform(n.job,n);return;}
    if(n.job==='harvest'){held=false;busy={n,time:0,hit:false,start:s.energy,spend:1};gatherPose(busy);return;}
    busy={n,time:0,hit:false,start:s.energy,spend:cost(n),
      pickup:rules.loose(n),duration:rules.loose(n)?.44:rules.pile(n)?.78:n.duration};
    gatherPose(busy);
  }
  // Keep the original kind of work under one finger. Never carry a hold
  // into a purchase, sale, new project, or a walk to another site.
  function repeatGroup(n){
    if(!n?.near)return false;
    if(!n.job || n.job==='collect')return 'gather';
    if(n.arrival)return false;
    if(n.job==='build')return n.i===20?'garden'+s.work:'build';
    if(n.job==='salvage'||n.job==='construct')return n.job+s.shore.level;
    return false;
  }
  function hold(down){
    held=down && !dawn && !reveal && repeatGroup(current);
    if(down) act();
    else if(current) action.disabled=!!dawn || !!reveal || (!current.near);
  }
  let handled=false;
  action.onpointerdown=e=>{
    handled=!!repeatGroup(current);
    if(!handled) return;
    action.setPointerCapture(e.pointerId);hold(true);
  };
  action.onpointerup=action.onlostpointercapture=action.onpointercancel=()=>hold(false);
  action.onclick=e=>{if(!e || !e.detail || !handled) act();};
  window.addEventListener('blur',()=>hold(false));
  function tap(hit){
    if(planning){locate(hit.x,hit.z);return true;}
    const door=doorway();
    if(s.pitched && (Math.hypot(hit.x-door.x,hit.z-door.z)<.84 ||
       !door.coast && Math.hypot(hit.x-plan.tent[0],hit.z-plan.tent[1])<1.04) &&
       !(current?.job==='build'&&current.near)){enterRoom();return true;}
    if(guide(current) && Math.hypot(hit.x-current.x,hit.z-current.z)<.72){walk();return true;}
    for(const n of nodes){
      if(left(n) && rules.exposed(n) && !eligible(n) && Math.hypot(n.x-hit.x,n.z-hit.z)<Math.max(.49,n.r)){
        if(s.storage && rules.load()>=rules.limit() && s.stage>=n.stage){
          message('🎒 → 🐶 → 📦',1.3);return true;
        }
        message('🔒　'+(jobs[n.stage-1]?.icon||'📦')+' → '+(n.mineral?'⛏️':n.kind==='brush'?'✋':'🪓'),1.3);
        return true;
      }
    }
    if(!current?.near || Math.hypot(hit.x-current.x,hit.z-current.z)>(current.job?1.35:.66)) return false;
    act();return true;
  }
  const dogRest=[0,0];
  function dogTarget(){
    const [x,z]=plots[0];
    if(s.stage>=3 && Math.abs(p.x-x)<2.35 && Math.abs(p.z-z)<2.15){
      const side=dog.g.position.x<x?-1:1;
      dogRest[0]=x+side*2.18;dogRest[1]=z+1.6;return dogRest;
    }
    if(s.project>=10 && Math.abs(p.x-20.5)<3 && Math.abs(p.z-5.7)<3){dogRest[0]=23.14;dogRest[1]=5.58;return dogRest;}
  }
  function frame(dt,wide,t,moving=false){
    // A town errand barely changes the sky. Only actual displacement
    // counts. No second charge for moving during a swing.
    h2Counters(dt);invFlyStep(dt);hpStep(dt);
    steps(dt,moving&&!wide&&!visit&&!planning,surface,PIP2.refs?.contact);
    mallet.visible=false;
    pb.rotation.x=0;
    fatigue.update(p,t,moving,busy||fall,wide||planning||!!visit);
    if(visit){outside(dt);return;}
    layout.disabled=!!(busy || fall || reveal || dawn);
    sleep.disabled=!!(busy || dawn || planning || fall || reveal);
    if(planning) return;
    if(!dawn && moving && walkRate && !wide && !busy && !reveal && s.energy>0){
      const before=s.energy;
      s.energy=Math.max(s.stage?0:Math.min(34,s.energy),s.energy-dt*walkRate);
      if(before>=1 && s.energy<1) draw();
      walked+=dt;
      if(walked>=5 || !s.energy){walked=0;saveCamp();}
    }
    boundary.visible=wide;showBuild(dt);settlePieces(dt);
    if(flash>0){flash-=dt;if(flash<=0) draw();}
    TOOL.axe.visible=TOOL.pick.visible=TOOL.sickle.visible=false;pb.rotation.y=0;
    if(fall){
      showTime=Math.min(1,showTime+dt/1.03);
      fall.obj.rotation.z=showTime*showTime*1.52;
      if(showTime===1){fall.obj.visible=false;fall.stock.visible=true;fall=null;Snd.play('thud',{gain:.4});}
    }
    if(spray>0){
      spray=Math.max(0,spray-dt);
      const u=1-spray/.32;
      chips.position.y=at(chips.position.x,chips.position.z)+.25+.49*Math.sin(u*Math.PI);
      chips.scale.setScalar(.3+u);chips.rotation.y=u*1.73;chips.visible=spray>0;
    }
    let follow,link;
    if(busy){
      const b=busy,n=b.n,duration=b.duration||n.duration;
      b.time+=dt;
      // Stretch only recovery so payment and the energy gauge never rewind.
      const u=b.progress=b.tail?Math.min(1,.36+.64*(b.time-b.impact)/b.tail):Math.min(1,b.time/duration);
      const building=!reduced && (n.job==='build'||n.job==='construct');
      const hand=b.pickup||n.tool==='hand',pick=n.tool==='pick';
      {
        if(b.gather && PIP2.refs?.active && arm && !moving){
          // Keep the tool in hand between consecutive hits on the same target.
          if(u>=.81 && b.link==null)b.link=!!(held && current===n && !n.job &&
            (b.gather==='axe'||b.gather==='pick') && eligible(n) && !rules.loose(n) && !fall && s.energy>=cost(n));
          strideGather(PIP2.refs,b,u,arm,TOOL[b.gather]);
          if(n.kind==='grass' && !b.hit)n.obj.scale.y=n.base*(1-.83*smooth(.28,b.contact,u));
          if(n.obj?.visible && n!==fall){
            const after=Math.max(0,(u-b.contact)/(1-b.contact));
            n.obj.rotation.z=(hand?.038:.084)*Math.sin(Math.PI*after)*(1-after);
          }
        }else if(n.arrival && !reduced){
          if(PIP2.refs?.active && !moving)strideWork(PIP2.refs,b,u,mallet,arm);
        }else if(b.gesture && PIP2.refs?.active && arm && !moving){
          strideWork(PIP2.refs,b,u,mallet,arm,TOOL.pick);
        }else if(!reduced){
          const fallback=n.kind==='grass'?TOOL.sickle:!hand&&TOOL[n.tool];
          if(fallback){fallback.position.set(0,.12,0);fallback.rotation.set(0,0,0);}
          const cycle=b.tail?1+(u-.36)/.64*b.beats:u/.36;
          const wave=building?Math.sqrt(Math.sin(u*Math.PI))*(.66+.34*Math.cos(cycle*2*Math.PI)):Math.sin(u*Math.PI);
          const motion=hand?{a:-1.22*wave,lean:.48*wave}:pick?toolHeavy(u,3,1):toolChop(u,2.95,1);
          if(n.kind==='grass'){
            TOOL.sickle.visible=true;motion.a=-1.24*wave;motion.lean=.32*wave;
            pb.rotation.y=.96*Math.sin(u*2*Math.PI);
            if(!b.hit) n.obj.scale.y=n.base*(1-.83*smooth(.28,.6,u));
          }else if(!hand) TOOL[n.tool].visible=true;
          for(const l of arms) l.g.rotation.x=motion.a;
          pb.rotation.x=motion.lean;pb.position.y+=hand?-.17*wave:motion.hop||0;
          if(n.obj?.visible && n!==fall) n.obj.rotation.z=u>.7?.09*Math.sin((u-.7)*Math.PI/.3):0;
        }
        if(!b.hit && u>=(b.contact??(building?.36:hand?.6:.72))){
          b.hit=true;b.impact=b.time;perform(n.job||'clear',n);
          if(b.tail){b.tail=Math.max(duration*.64,b.tail);b.progress=.36;}
        }
        if(u===1 && !placing.length && (!b.tail || b.time>b.impact)){b.sprout?.();b.celebrate?.();if(n.obj && n!==fall)n.obj.rotation.z=0;follow=b.follow;if(b.link)link=n;busy=null;}
      }
    }
    action.classList.toggle('working',!!busy);
    setTime();seek();
    if(follow && follow===current && !wide && follow.near)act();
    if(held && (wide||moving||dawn||reveal||!busy && (held!==repeatGroup(current)||current?.price>0)))held=false;
    if(held && !busy && !fall){
      act();
      if(link && busy?.n===link)busy.linked=true;
    }
    const a=reduced?0:t;
    star.rotation.y=a*2.7;
    star.position.y=marker.position.y+(current?.tree&&!rules.pile(current)?3.9:current?.job?1.53:1)+.09*Math.sin(a*3);
    if(pig.visible){pig.position.x=plots[1][0]+.65*Math.sin(a*.67);pig.rotation.y=.72*Math.cos(a*.67);}
    for(let i=0;i<3;i++) flames[i].scale.set(.13,.21+.06*Math.sin(8*a+i*3),.12);
  }
  sync();draw();seek();
  if(!key && params.get('spot')==='hatch' && nextStroke?.arrival)home(nextStroke.x+.48,nextStroke.z+.16);
  else if(sample)home(nextStroke.x+1.29,nextStroke.z+(s.stage===7?-.65:.6));
  else if(gatherSample)home(gatherSample.x+.78,gatherSample.z+(gatherSample.tool==='hand'?.28:.78));
  else if(!key && params.get('spot')==='village' && s.storage){
    const door=trade.village.homes[3];
    if(door)home(door.x,door.z);
  }
  else if(!key && params.get('spot')==='storage' && s.storage)home(34.4,3.46);
  else if(!key && (params.has('shore') || params.get('phase')==='4'))home(51.5,-23);
  else if(!key && params.get('phase')==='2')home(31.95,-2);
  else if(!key && params.get('phase')==='3')home(33.25,-2);
  else if(!key && params.has('garden'))home(35,-6.5);
  else if(!key && params.has('dock'))home(28.5,8.4);
  return {tufts,dogTarget,mallet,flock:expansion.flock,get carrying(){return !!s.crate && !s.crate.placed;},
    get building(){return !!(busy?.gesture||busy?.gather);},get outingGoal(){return outingGoal;},get delivery(){return delivery;},fatigue,placing,bed,exit,roomKey,roomFrame,get visit(){return visit;},ui,saveSettings,village:trade.village,store:trade.store,rules,nodes,hold,frame,act,tap,perform,action,sleep,marker,star,pig,tents,garden,bench,fire,layout,locate,planKey,accept,cancel,stakes,get finishing(){return !!busy?.n.edge;},get planning(){return planning;},get current(){return current;}};
}

// The workshop and felling rehearsal share the same batched wood flakes.
function campWoodChips(craft){
  return craft(add=>{
    for(let i=0;i<7;i++) add(box(.105,.048,.045).rotateY(i).translate(.38*Math.sin(i),.21*hash(i,8),.4*Math.cos(i)),'#ffd991','wood');
  });
}
