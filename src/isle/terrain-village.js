// Each doorstep has two one-off requests. Only renewable goods can be requested.
// The save stores tiers alone. The visible models and collisions follow them.
function brookVillage(b,s,blocks,place,craft){
  const families=[
    ['Alva','#ba5751',[{mushroom:2},{crop:2,grain:1}]],
    ['Bo','#45849b',[{berries:2},{fish:1,mushroom:2}]],
    ['Liv','#dc9939',[{shell:2},{grain:2,berries:1}]],
    ['Mio','#448574',[{berries:1},{mushroom:2,shell:1}]],
    ['Signe','#926b9f',[{mushroom:1,berries:1},{crop:2,fish:1}]]
  ];
  const homes=(b?.neighbours||[]).slice(0,families.length).map(({h,model,walls},i)=>{
    const [name,colour,requests]=families[i];
    const tents=[false,true].map(big=>{
      const g=new T.Group();
      propTent(g,big?1.42:1.04,.87,big?2:1.5,big,colour,'#ffe5ad');
      furnishTent(g,craft,big);
      g.rotation.y=h.turn;
      return place(g,h.x,h.z);
    });
    const layers=[...tents,model.root];
    const barriers=[[[h.x,h.z,1]],[[h.x,h.z,1.34]],walls];
    const reach=2.95*b.scale;
    return {i,name,requests,layers,barriers,tier:2,x:h.x+h.s*reach,z:h.z+h.c*reach};
  });
  function needs(h){
    const {carry,stored}=campInventory(s);
    return Object.entries(h.requests[s.village[h.i]]||{}).map(([key,q])=>{
      const index=campItems.findIndex(item=>item[0]===key);
      return {key,q,index,have:carry[key]+stored[key],icon:campItems[index][2]};
    });
  }
  function sync(offer){
    for(const h of homes){
      const tier=s.village[h.i];
      if(tier!==h.tier){
        for(const wall of h.barriers[h.tier]){
          const index=blocks.indexOf(wall);
          if(index>=0)blocks.splice(index,1);
        }
        blocks.push(...h.barriers[tier]);
        h.tier=tier;
      }
      h.layers.forEach((g,j)=>g.visible=j===tier);
      if(s.storage && tier<2 && needs(h).every(n=>n.have>=n.q))
        offer('deliver',h.x,h.z,'🎁','Ge till '+h.name,{house:h,tier,effort:0,radius:.82});
    }
  }
  function deliver({house:h,tier}){
    if(!s.storage||tier>=2||s.village[h.i]!==tier)return false;
    const items=needs(h);
    if(items.some(n=>n.have<n.q))return false;
    for(const {key,index,q} of items){
      if(index>=4){
        const i=index-4,held=Math.min(q,s.carriedFinds[i]);
        s.market.bag[i]-=q;s.carriedFinds[i]-=held;s.pack.goods-=held;
      }else{
        s[key]-=q;
        if(key==='crop')s.pack.crop=Math.max(0,s.pack.crop-q);
      }
    }
    s.market.coins+=tier?8:4;
    s.village[h.i]++;
    return true;
  }
  return {homes,needs,sync,deliver};
}
