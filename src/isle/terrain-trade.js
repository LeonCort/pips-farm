// Merge the outdoor jobs into the same proximity, action and save loop as camp.
function brookTrade(scene,m,rules,place,craft,model){
  const {s,load}=rules,market=s.market,deck=m.world.retreat,shore=islandShorePlan(deck);
  const icons=['🍄','🫐','🐚','💎','🐟'],prices=[2,2,3,5,4];
  const locs=[[30,8.52],[31.9,10],[30.7,11.44],[33.2,17.9],[31,19.5],[32.6,22.9],[30.7,25],[26,26.8],[22,30],[35,31],[37.4,36],[32,39],[39,46],[41,49],[35,57],[39,-10],[34,-15],[27,-16],[29,-23],[35,-25],[28,-34],[-6,13],[-8,21],[-6,28],[-4,39],[-8,44]];
  const finds=locs.map(([x,z],i)=>({x,z,type:i%2})).concat(
    (m.world.tide?.shells||[]).map(({x,z,obj})=>({x,z,obj,type:2})),
    [[49,-28,2],[52,-27.9,2],[58.5,-19.5,2],[50.5,-28.4,3],[60,-18.5,3]].map(([x,z,type])=>({x,z,type})));
  finds.forEach((f,i)=>{
    f.key='find'+i;
    f.obj??=place(craft((add,oval)=>{
      if(f.type===0)oval(0,.12,0,.07,.15,.07,'#ffe7b3','wood');
      if(f.type===1)oval(0,.1,0,.27,.15,.21,'#528851','leaf');
      for(let j=0;j<(f.type===1?4:1);j++)oval(.12*Math.sin(j*2),.24,.1*Math.cos(j*2),f.type===1?.085:.19,.11,.14,
        ['#cc5937','#51427d','#ffcdac','#38a8ae'][f.type],'stone');
    }),f.x,f.z);
  });
  const crates=place(craft(add=>{
    for(let i=0;i<4;i++)add(box(1,.15,.71).translate(0,.09+.16*i,0),'#a16941','driftwood');
    add(box(1.09,.12,.8).translate(0,.72,0),'#dfa867','driftwood');
    for(const a of [-1,1])add(box(.085,.76,.82).translate(.36*a,.39,0),'#535762','stone');
  }),26.12,6.84);
  const gifts=[0,1].map(i=>place(craft((add,oval)=>{
    add(box(.085,1,.085).translate(0,.5,0),i?'#854431':'#679437','wood');
    if(i)add(box(.34,.43,.34).translate(0,1,0),'#ffd980','glass');
    else for(let j=0;j<9;j++)oval(.2*Math.sin(j*.7),1+.2*Math.cos(j*.7),0,.1,.1,.06,'#ffb719','petal');
    if(!i)oval(0,1,.04,.16,.16,.09,'#814523','wood');
  }),25.6+i*2.85,5.6));
  const pier=Array.from({length:9},(_,i)=>{
    const g=craft(add=>{
      const k=i%3;
      if(k===0)for(const a of [-1,1])add(box(.12,2.1,.12).translate(.78*a,-.86,.34),'#795039','driftwood');
      if(k===1)add(box(1.62,.12,.17).translate(0,-.16,.33),'#885834','driftwood');
      if(k===2)for(let j=0;j<4;j++)add(box(1.65,.12,.23).translate(0,-.06,j*.24-.36),'#be8957','driftwood');
    });g.position.set(28.5,2.29,10.03+.96*Math.floor(i/3));scene.add(g);return g;
  });
  const debris=shore.debris.map(group=>group.map(([kind,x,z],id)=>place(model({kind,id,r:.45}),x,z)));
  let house,extras=[];
  function sync(){
    extras=[];
    function offer(job,x,z,icon,label,props={}){
      extras.push({job,x,z,icon,label,tool:'hand',duration:.87,effort:1,...props});
    }
    crates.visible=s.storage;
    gifts.forEach((g,i)=>g.visible=market.gifts>i);
    const count=s.stage>=8?9:s.stage===7?s.work:0;
    m.world.yard.dock.length=.96*Math.floor(count/3);
    pier.forEach((g,i)=>g.visible=i<count);
    if(s.storage && load())offer('deposit',26.12,6.84,'📦','Lägg i förrådet',{effort:0});
    for(const f of finds){
      f.obj.visible=(market.dates[f.key]||0)<=s.day;
      if(s.storage && f.obj.visible && load()<12)offer('collect',f.x,f.z,icons[f.type],'Plocka',f);
    }
    if(market.bag.some(Boolean))offer('sell',29.25,28.26,'🪙','Sälj fynd',{effort:0});
    else if(market.gifts<2 && market.coins>=[6,14][market.gifts])
      offer('gift',29.25,28.26,market.gifts?'🏮':'🌻','Köp dekoration',{effort:0});
    if(s.stage===8 && market.lake!==s.day && load()<12)offer('lake',28.93,12.1,'🎣','Fiska',{duration:2,effort:3});
    const a=s.shore;
    if(deck.level!==a.level){
      deck.setLevel(a.level);if(house)scene.remove(house);
      house=craft(add=>deck.build(scene,add,m));scene.add(house);
    }
    debris.forEach((group,i)=>group.forEach(g=>g.visible=false));
    if(s.stage<8)return;
    for(const n of shore.jobs(a,s.day)){
      if(n.job==='salvage'){
        n.obj=debris[a.level][Number(n.key.split('-')[1])];n.obj.visible=true;
        n.obj.scale.y=1-.45*n.hits/n.total;
      }
      if(n.job==='fish' && load()===12)continue;
      const price=n.kit?[0,6,10][a.level]:0;
      if(price>market.coins)continue;
      offer(n.job,n.x,n.z,n.job==='fish'?'🎣':n.job==='construct'?'🔨':'🪵',n.label||'Rensa stranden',{...n,price,effort:2});
    }
  }
  function finish(n){
    if(!extras.includes(n)||s.energy<n.effort)return false;
    s.energy-=n.effort;
    if(n.job==='collect'||n.job==='lake'||n.job==='fish'){
      s.pack.goods++;market.bag[n.type??4]++;
      if(n.job==='collect')market.dates[n.key]=s.day+(n.type===3?4:2);
      if(n.job==='lake')market.lake=s.day;
    }
    if(n.job==='sell'){
      market.coins+=market.bag.reduce((sum,q,i)=>sum+q*prices[i],0);
      market.bag.fill(0);s.pack.goods=0;
    }
    if(n.job==='gift')market.coins-=[6,14][market.gifts++];
    if(['salvage','construct','fish'].includes(n.job)){
      market.coins-=n.price;shore.finish(s.shore,n,s.day);
    }
    return true;
  }
  return {sync,finish,get extras(){return extras;}};
}
