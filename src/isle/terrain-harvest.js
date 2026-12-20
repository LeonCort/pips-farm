// Leon's workshop rehearsal. Each source remembers its own strikes so Pip
// can take the yield, switch tools and come back to clear the path later.
const travelRecipes={pole:{timber:1},ladder:{timber:2},incline:{timber:3,granite:2}};
const travelSources={
  tree:{tool:'axe',item:'timber',amount:3,dropAt:3,breakAt:5,contact:.59,duration:1.14},
  rock:{tool:'pick',item:'granite',amount:2,dropAt:3,breakAt:5,contact:.745,duration:1.62}
};
function morningHarvest(m,place,craft,stones,blocks,gear,arm,bag){
  const nodes=[],p=pip.position;
  function add(kind,pos,model,block,tree){
    const rule=travelSources[kind];
    bag[rule.item]??=0;
    nodes.push({kind,pos,model,block,tree,size:model.scale.x,rule,tool:rule.tool,hits:0,harvest:true});
  }
  for(const t of m.trees)if(t.g.userData.campTree&&!t.cut)add('tree',[t.x,t.z],t.g,t.block,t);
  for(const pos of [[-13.1,-2],[-7,-1.2]]){
    const model=place(stones(),pos,.7);model.scale.setScalar(3.2);
    add('rock',pos,model,blocks[blocks.length-1]);
  }
  const rewards={
    timber:craft((add,oval,limb)=>{
      for(const [y,z] of [[.1,-.11],[.1,.11],[.28,0]]){
        const at=x=>new T.Vector3(x,y,z);
        limb(at(-.32),at(.32),.11,.11);
        for(const s of [-1,1])limb(at(.32*s),at(.335*s),.091,.091,'#ffcd81','wood');
      }
    }),
    granite:craft((add,oval)=>{
      oval(-.13,.14,0,.19,.16,.17,'#657089','stone');
      oval(.12,.12,.06,.15,.13,.16,'#a4b8ce','stone');
    })
  };
  for(const g of Object.values(rewards)){place(g,[0,0]);g.visible=false;}
  function aim(active){
    let best,range=1.6;
    for(const n of nodes){
      if(n.tool!==active||n.hits>=n.rule.breakAt||Math.abs(n.model.position.y-p.y)>.38)continue;
      const d=Math.hypot(n.pos[0]-p.x,n.pos[1]-p.z);
      if(d<range){range=d;best=n;}
    }
    return best;
  }
  // Cache the small progress strip per source, outside the draw loop.
  function icon(n,icons){
    if(n.shown!==n.hits){
      n.shown=n.hits;
      let dots='';
      for(let i=1;i<=n.rule.breakAt;i++)dots+='<i class="'+(i===n.rule.dropAt?'yield ':'')+(i<=n.hits?'filled':'')+'"></i>';
      const paid=n.hits>=n.rule.dropAt;
      const receipt=paid?'<span class="hitReward">'+icons[n.rule.item]+'+'+n.rule.amount+'</span>':'';
      n.icon=icons[n.tool]+'<span class="hitCount'+(paid?' paid':'')+'" aria-hidden="true">'+receipt+dots+'</span>';
    }
    return n.icon;
  }
  function begin(n){
    return {id:'harvest',n,time:0,duration:reduced?.22:n.rule.duration};
  }
  function pose(b,u){
    const {n}=b,{model,rule,kind}=n;
    if(!reduced&&PIP2.refs?.active&&arm)morningAct(PIP2.refs,arm,gear[n.tool],morningKeys[kind],u);
    if(u<rule.contact)return false;
    if(!b.struck){
      b.struck=true;n.hits++;brookSound(kind==='tree'?'chop':'pick');
      if(n.hits===rule.dropAt)b.reward=rule.item;
    }
    const t=(u-rule.contact)/(1-rule.contact),last=n.hits===rule.breakAt;
    if(!reduced){
      model.rotation.z=last&&n.tree?1.38*t*t:.09*Math.sin(t*9)*(1-t);
      if(last)model.scale.setScalar(n.size*(n.tree?1-smooth(.56,1,t):1-t*t));
      if(b.reward){
        const g=rewards[b.reward],a=model.position;
        g.visible=true;g.rotation.y=pip.rotation.y+.53;
        // Fall to the camera-facing side of the source, clear of Pip's hat.
        g.position.lerpVectors(a,p,.14+.32*t);
        g.position.z+=.45+.53*t;
        g.position.x+=(a.x<p.x?-1:1)*.28*Math.sin(Math.PI*t);
        g.position.y+=(n.tree?.84:.43)*(1-t*t)+1.22*t*(1-t);
      }
    }
    if(u<1)return false;
    if(b.reward){rewards[b.reward].visible=false;bag[b.reward]+=rule.amount;brookSound('basket');}
    if(last){
      if(n.tree)n.tree.cut=true;
      model.parent?.remove(model);
      const i=blocks.indexOf(n.block);if(i>=0)blocks.splice(i,1);
    }
    return true;
  }
  return {aim,begin,pose,icon};
}
