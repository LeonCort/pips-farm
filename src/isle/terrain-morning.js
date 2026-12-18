// Opening studies. Coordinates are island metres, with north along negative Z.
// Paths, collision, scenery, prompts and interaction share the same anchors.
function morningPlan(params){
  const opening=params.get('opening');
  if(!['green','cove'].includes(opening))return null;
  const green=opening==='green';
  // The host and carpenter live at existing cottage doors on the south
  // bank. Both trails share the ford, then split on the far shore.
  const host=[29.5,38.2],smith=[34,28.6],spawn=[30.4,42.4];
  const ford=[[32,22],[32,8]],fork=[32,4];
  const map=green?{
    sites:[[26,-2],[39,-4]],gate:[32,-10],pond:[19,-3,4.7],
    trees:[[25,2],[24,-5],[28,-6],[36,-4],[42,-6],[39,1],[35,5],[29,7]]
  }:{
    sites:[[28,-4],[41,-2]],gate:[35,-10],pond:[20,-4,6.1],
    trees:[[25,2],[28,-8],[31,-5],[38,-5],[43,-6],[41,2],[36,5],[29,7]]
  };
  const {sites,gate,trees}=map,chest=[gate[0],gate[1]-3];
  const fires=sites.map(([x,z],i)=>[x+(i?-1.65:1.65),z+1.35]);
  const wood=[[24,36],[40,31],[29,22],[26,5],[40,5],[33,-3],[43,-8]];
  const stone=[[29,8],[37,2],[25,0],[36,-7]];
  const [a,b]=map.pond,bank=(x,z)=>Math.hypot(x-a,z-b)-map.pond[2]+.16*Math.sin(x+z*.55);
  const grade=(x,z,y,d)=>{
    const blend=smooth(.12,1,d)*(1-smooth(0,3,Math.max(18-x,x-44,-15-z,z-8)));
    const level=2.43+1.02*smooth(green?7.6:4,green?10:6.4,-z);
    return y+(level-y)*blend;
  };
  const paths=[[ford[1],fork],...fires.map(([x,z],i)=>[fork,[i?36:29,2],[x,z]]),
    [[32,4],[33,0],[34,-6],gate,chest]];
  const clear=[...sites,...fires,host,smith,gate,chest];
  return {opening,paths,spawn,host,smith,gate,chest,sites,fires,bank,grade,ford,fork,
    wood,stone,trees,bare:(x,z)=>clear.some(([u,v])=>Math.hypot(x-u,z-v)<1.17)};
}

// A request has a giver, a cost and a reward. Only resources actually
// handed over are consumed. Stockpiling doesn't skip the conversation.
function morningStory(){
  return [
    {id:'hello',actor:'host',reward:'tent'},
    {id:'choose'},{id:'pitch'},
    {id:'light',cost:{stone:2},reward:'fire'},
    {id:'trade',actor:'smith',cost:{wood:5},reward:'axe'},
    {id:'fell'},{id:'find'},{id:'home'}
  ];
}

// A pocket map of landmarks only. Both sites and the player use the same
// projection. The ford stays clear of symbols so the crossing reads.
function morningChart(plan,p,site,job){
  const X=x=>115+(x-32)*7,Y=z=>45+z*3.35;
  const path=ps=>ps.map(([x,z])=>X(x)+','+Y(z)).join(' ');
  const siteIcon=([x,z],i)=>site>=0&&site!==i?'':`<g transform="translate(${X(x)} ${Y(z)})">
    <ellipse cy="9" rx="23" ry="5" fill="#748951" opacity=".32"/>
    <path d="M-19 9L-6-15H7L21 9Z" fill="${i?'#309783':'#eca435'}" stroke="#75522f" stroke-width="2"/>
    <path d="M-19 9L-6-15 7 9Z" fill="#fff1cb" stroke="#805733" stroke-width="2"/>
    <path d="M-12 9L-6-3 0 9Z" fill="#754933"/>
    </g>`;
  const dot=(x,z,icon)=>`<text x="${X(x)}" y="${Y(z)+7}" text-anchor="middle" font-size="21">${icon}</text>`;
  return `<svg viewBox="0 0 230 202" width="230" aria-hidden="true">
    <rect width="230" height="202" rx="23" fill="#dbe9ae"/>
    <path fill="#79c9c6" d="M0 25Q50 11 47 39T0 61M0 85Q36 89 58 81T106 85Q116 92 144 87T230 83V100Q188 92 151 99T106 105Q81 128 49 102L0 99Z"/>
    <g fill="none" stroke="#fff4cc" stroke-width="8" stroke-linejoin="round" stroke-linecap="round">
      <polyline points="${path([plan.host,[36,38],[36,31],plan.smith,[32,26],...plan.ford,plan.fork])}"/>
      ${plan.sites.map(s=>`<polyline points="${path([plan.fork,s])}"/>`).join('')}
    </g>
    <path d="M115 87V104" fill="none" stroke="#497d81" stroke-width="6" stroke-dasharray="2 4"/>
    ${plan.sites.map(siteIcon).join('')}
    ${dot(...plan.host,'🏡')}${dot(...plan.smith,'🛠️')}${dot(25,30,'🌳')}${dot(42,24,'🌳')}${dot(22,4,'🌲')}
    ${job==='fell'?dot(...plan.gate,'🪵'):''}
    <circle cx="${clamp(X(p.x),7,223)}" cy="${clamp(Y(p.z),7,195)}" r="5.6" fill="#d34f3e" stroke="white" stroke-width="2.6"/>
  </svg>`;
}

function morningGame(scene,m,blocks,control,bar){
  const plan=m.world.yard.study,p=pip.position,at=m.field.at;
  const {craft,wood,stones,v}=brookResourceKit(),steps=brookFootsteps();
  const story=morningStory(),bag={wood:0,stone:0};
  const trade=story.find(job=>job.id==='trade');
  let talk=null,index=0,accepted=false,site=-1,busy=null,held=false,hits=0;
  const stage=()=>story[index];
  let quiet=0,approaching=null,chartOpen=false;
  const icons={host:'💬',smith:'💬',wood:'🪵',stone:'🪨',fire:'🔥',tent:'⛺',axe:'🪓',find:'🎁',home:'🏮'};
  const names={host:'Prata med stickaren',smith:'Prata med snickaren',wood:'Samla en gren',stone:'Samla sten',fire:'Tänd elden',tent:'Res tältet',axe:'Hugg stocken',find:'Öppna kistan',home:'Häng upp lyktan'};
  function place(g,[x,z],radius=0){
    g.position.set(x,at(x,z),z);scene.add(g);
    if(radius)blocks.push([x,z,radius]);
    return g;
  }
  function tree(pos,i){
    const g=place(propTree(i%3?'tree':'pine',380+i,1),pos,.46);
    g.scale.setScalar(.85+.12*(i%4));
    m.trees.push({g,x:pos[0],z:pos[1],top:new T.Box3().setFromObject(g).max.y,radius:1.4,alpha:1,parts:null});
  }
  plan.trees.forEach(tree);
  const people={host:place(loopFolkModel('knitter'),plan.host,.33),smith:place(loopFolkModel('mason'),plan.smith,.34)};
  // Trail ribbons repeat the colours of the two pitches. The short
  // crossbars point along the path, including the turn behind the house.
  for(const [x,z,dir,colors] of [[31.7,38.8,1,3],[35.2,32,0,3],[32.9,24,0,3],
    [31,8,0,3],[30.4,3.8,-1,1],[33.6,3.8,1,2]]){
    place(craft(add=>{
      add(cyl(.048,.065,1.27,8).translate(0,.61,0),'#84512e','wood');
      for(const i of [0,1])if(colors&(1<<i)){
        const sign=dir||1,y=1.1-.24*i;
        add(box(.53,.18,.065).translate(sign*.2,y,0),i?'#358e81':'#f9a632','boards');
        if(dir)add(box(.14,.14,.065).rotateZ(.785).translate(sign*.46,y,0),'#ffe3a2','boards');
      }
    }),[x,z]);
  }
  function tent(pos,color){
    const g=place(new T.Group(),pos);
    propTent(g,1.04,.87,1.5,false,color,'#ffe5ad');furnishTent(g,craft,false);
    return g;
  }
  const camps=plan.sites.map((pos,i)=>{
    const g=tent(pos,i?'#428a85':'#e69b39');g.visible=false;
    const stakes=place(craft(add=>{
      for(const x of [-.9,.9])for(const z of [-.72,.72]){
        add(cyl(.043,.052,.44,8).translate(x,.2,z),'#88552d','wood');
        add(box(.23,.115,.03).translate(x+.09,.35,z),i?'#428a85':'#ffb233','cloth');
      }
    }),pos);
    const brush=place(wood(true),pos);
    return {g,stakes,brush};
  });
  const drops=['wood','stone'].flatMap(kind=>plan[kind].map((pos,i)=>{
    const g=place(kind==='wood'?wood(false):stones(),pos);
    g.rotation.y=i*1.74;g.scale.setScalar(kind==='wood'?1.48:1.25);
    return {kind,pos,g};
  }));
  const [gx,gz]=plan.gate;
  const log=place(craft((add,oval,limb)=>{
    limb(v(-1.6,.33,0),v(1.6,.3,0),.33,.29);
    for(const s of [-1,1])limb(v(s*1.6,.31,0),v(s*1.64,.31,0),.265,.26,'#edb974','wood');
    limb(v(-.85,.4,0),v(-1.2,.92,.28),.13,.08);
  }),plan.gate);
  const barrier=[];
  for(let i=-6;i<=6;i++){
    const block=[gx+i*.67,gz,.42];blocks.push(block);
    if(Math.abs(i)<3)barrier.push(block);
    else place(craft((add,oval)=>{
      oval(0,.52,0,.68,.68,.66,i%2?'#699345':'#487a45','leaf');
      oval(.2,.82,.29,.45,.46,.39,'#87b64b','leaf');
    }),block);
  }
  for(const s of [-1,1])tree([gx+s*4.4,gz-1.1],s+13);
  const chest=place(new T.Group(),plan.chest,.4),lid=new T.Group();
  lid.position.set(0,.42,-.24);chest.add(lid);propChest(chest,lid);
  const lamp=craft((add,oval)=>{
    add(cyl(.045,.065,1.65,8).translate(0,.8,0),'#865536','wood');
    add(box(.54,.075,.08).translate(.17,1.57,0),'#865536','wood');
    add(box(.24,.34,.24).translate(.31,1.31,0),'#ffdf76','brass');
    for(const y of [1.12,1.5])add(box(.32,.058,.32).translate(.31,y,0),'#496b64','boards');
  });
  const fire=new T.Group(),flame=new T.Group();propFire(fire);fire.add(flame);
  for(let i=0;i<5;i++){
    const f=new T.Mesh(new T.OctahedronGeometry(.15),new T.MeshBasicMaterial({color:i%2?0xffde55:0xff7926}));
    f.position.set(.13*Math.sin(i*3),.28,.13*Math.cos(i*3));flame.add(f);
  }
  const arm=limbs.find(l=>l.arm&&l.g.position.x<0),award=TOOL.axe.clone();
  if(arm)arm.g.add(TOOL.axe);
  scene.add(award);award.visible=TOOL.axe.visible=false;
  const distance=([x,z])=>Math.hypot(x-p.x,z-p.z);
  const ready=job=>Object.entries(job.cost||{}).every(([k,count])=>bag[k]>=count);
  function targets(){
    const job=stage();
    if(!job)return [];
    if(job.actor)return [{kind:job.actor,pos:plan[job.actor]}];
    switch(job.id){
      case 'choose':return camps.map((_,i)=>({pos:plan.sites[i],kind:'tent',i})).sort((a,b)=>distance(a.pos)-distance(b.pos));
      case 'pitch':return [{pos:plan.sites[site],kind:'tent'}];
      case 'light':return [{pos:plan.fires[site],kind:'fire'}];
      case 'fell':return [{pos:plan.gate,kind:'axe'}];
      case 'find':return [{pos:plan.chest,kind:'find'}];
      case 'home':return [{pos:plan.sites[site],kind:'home'}];
    }
  }
  // The carpenter can ask for branches on the outward journey. There is
  // no need to visit twice just to accept a request, or collect in order.
  function localAction(list){
    const first=list[0];
    if(!first)return null;
    if(distance(first.pos)<=1.65)return first;
    if(stage().id!=='hello'&&story.indexOf(trade)>=index&&distance(plan.smith)<=1.65)return {kind:'smith',pos:plan.smith};
    return drops.find(d=>d.g.visible&&distance(d.pos)<1.23&&
      story.slice(index).some(job=>job.cost?.[d.kind]>bag[d.kind]));
  }
  function finish(b){
    const job=b.gift?trade:stage(),n=b.n;
    if(n.g){
      n.g.visible=false;bag[n.kind]++;brookSound('basket');return;
    }
    if(job.cost){
      for(const k of Object.keys(job.cost))bag[k]-=job.cost[k];
    }
    switch(job.id){
      case 'choose':
        site=n.i;camps[site].brush.visible=false;
        camps.forEach(c=>c.stakes.visible=false);
        break;
      case 'pitch':blocks.push([...n.pos,.91]);place(fire,plan.fires[site],.42);flame.visible=false;break;
      case 'light':flame.visible=true;break;
      case 'fell':
        if(++hits<3)return;
        log.visible=false;
        for(const block of barrier)blocks.splice(blocks.indexOf(block),1);
        break;
      case 'home':lamp.visible=true;lamp.scale.setScalar(1);place(lamp,[n.pos[0]-1.12,n.pos[1]+.84]);break;
    }
    quiet=job.reward||job.id==='light'||job.id==='pitch'?1.65:.35;
    if(job===trade)accepted=false;
    // A player who explores first may already have the axe before pitching.
    if(job!==stage())story.splice(story.indexOf(job),1);
    else index++;
    brookSound(job.reward||!stage()?'morning':'lift');
  }
  function hold(down){
    held=down;
    if(!down||busy)return;
    if(state.sound&&window.navigator?.userActivation?.isActive)Snd.init();
    approaching=null;
    if(chartOpen){chart.onclick();return;}
    if(talk){
      const {job,n}=talk;
      talk=null;
      if(job===trade){
        accepted=true;
        if(!ready(trade)){brookSound('chirp');return;}
        busy={id:'trade',n,time:0,duration:2.45,gift:true};
      }else if(job.id==='hello')finish({n});
      return;
    }
    const n=localAction(targets());
    if(!n)return;
    const d=distance(n.pos);
    const [x,z]=n.pos;
    pip.rotation.y=Math.atan2(x-p.x,z-p.z);
    const job=stage(),id=n.g?'pickup':job.id,axe=id==='fell';
    if(people[n.kind]||(!n.g&&job.cost&&!ready(job))){
      talk={job:n.kind==='smith'?trade:job,n};
      brookSound('chirp');return;
    }
    const gather=axe?'axe':n.g||id==='choose'?'hand':null;
    const duration=axe?1.14:gather?.96:id==='pitch'?5.4:id==='light'?2.4:1.45;
    busy={id,n,time:0,duration,distance:d,gather,contact:axe?.71:.6,low:true,
      gesture:'cloth',impact:duration*.36,beats:4,period:duration*.16};
  }
  function animate(dt){
    const b=busy,id=b.id,u=Math.min(1,(b.time+=dt)/b.duration);
    if(!b.hit&&u>=(b.gather?b.contact:.36)){
      b.hit=true;brookSound(b.gather==='axe'?'chop':b.gather?'lift':id==='pitch'?'fabric':'chirp');
    }
    if(!b.gift&&!reduced&&PIP2.refs?.active&&arm){
      if(b.gather)strideGather(PIP2.refs,b,u,arm,TOOL[b.gather]);
      else strideWork(PIP2.refs,b,u,null,arm);
    }
    if(id==='light'&&u>.55){
      flame.visible=true;flame.scale.setScalar(smooth(.55,.93,u));
    }
    if(id==='pitch'){
      const g=camps[site].g;g.visible=true;
      g.children.forEach((part,i)=>{
        const start=i/g.children.length;
        const t=smooth(start,start+1/g.children.length,u);
        part.visible=t>0;part.scale.y=Math.max(.001,t);
      });
    }
    if(b.gift){
      const a=people.smith.position,k=smooth(.12,.84,u);
      award.visible=u<1;
      award.position.set(a.x+(p.x-a.x)*k,a.y+1.4+Math.sin(k*Math.PI)*.89,a.z+(p.z-a.z)*k);
      award.rotation.set(-.42,k*Math.PI*2,-.92);
    }
    if(id==='find'){
      lid.rotation.x=-1.9*smooth(.12,.59,u);
      if(!lamp.parent)scene.add(lamp);
      lamp.scale.setScalar(.52);
      const k=smooth(.4,.94,u);
      lamp.visible=k>0&&u<1;
      lamp.position.copy(chest.position);lamp.position.y+=.36+k*.78;
      lamp.rotation.y=k*Math.PI*2;
    }
    if(id==='fell'&&b.hit)log.rotation.z=.045*Math.sin((u-b.contact)*Math.PI/(1-b.contact));
    if(u===1){
      finish(b);busy=null;TOOL.axe.visible=false;
      if(held&&id==='fell'&&hits<3)hold(true);
    }
  }

  bar.classList.add('morningBar');
  const action=control('Håll inne','',()=>{});action.className='yardAction';
  action.onpointerdown=e=>{
    e.preventDefault();action.setPointerCapture(e.pointerId);
    hold(true);
  };
  action.onlostpointercapture=action.onpointerup=action.onpointercancel=()=>hold(false);
  const hud=document.createElement('div');hud.className='brookUI morning';document.body.appendChild(hud);
  const bubble=document.createElement('button');hud.appendChild(bubble);
  bubble.className='speech';bubble.hidden=true;
  const chart=document.createElement('button');hud.appendChild(chart);
  chart.className='trailMap';chart.textContent='🗺️';chart.setAttribute('aria-label','Visa stigen');
  chart.onclick=()=>{
    chartOpen=!chartOpen;
    approaching=null;
    chart.innerHTML=chartOpen?morningChart(plan,p,site,stage()?.id):'🗺️';
    chart.className=chartOpen?'trailMap expanded':'trailMap';
    chart.setAttribute('aria-label',chartOpen?'Stäng kartan':'Visa stigen');
  };
  bubble.onclick=()=>{
    if(talk){hold(true);hold(false);return;}
    const pos=bubble.destination;
    if(distance(pos)>1.65){
      approaching=pos;
      m.walkToCampMark(pos[0]+1.02,pos[1]+1.06);
    }else {hold(true);hold(false);}
  };
  const branch='<svg width="1.55em" height="1em" viewBox="0 0 60 40" aria-hidden="true"><path d="M6 32L49 10M23 23L21 10" stroke="#94532d" stroke-width="7" stroke-linecap="round"/><path d="M36 17Q48 18 51 31Q39 31 36 17M36 17Q28 5 41 2Z" fill="#739938"/></svg>';
  const memory=document.createElement('div');hud.appendChild(memory);
  memory.className='request';memory.hidden=true;
  const point=new T.Vector3();
  function draw(){
    const job=stage(),n=localAction(targets());
    chart.hidden=!!talk||!!busy||index===0;
    action.hidden=!n||!!talk||chartOpen;
    const icon=n?icons[n.kind]:'';
    if(action.dataset.icon!==icon){
      action.dataset.icon=icon;action.innerHTML=n?.kind==='wood'?branch:icon;action.setAttribute('aria-label',n?names[n.kind]:'Klar');
    }
    action.style.setProperty('--done',(busy?busy.time/busy.duration:0)*360+'deg');
    const cost=j=>Object.entries(j.cost).map(([k,count])=>(k==='wood'?branch:icons[k])+' '+bag[k]+'/'+count).join(' ');
    const request=job?.id==='light'?job:accepted?trade:null;
    memory.hidden=!!talk||!request||!!busy;
    if(!memory.hidden){
      const label=cost(request);
      if(memory.dataset.label!==label){memory.innerHTML=label;memory.dataset.label=label;}
      memory.setAttribute('aria-label',request===trade?'Grenar till snickaren':'Stenar till eldstaden');
    }
    // A small invitation belongs to the speaker. Only a deliberate tap
    // opens the full exchange. Never point to a particular collectible.
    const actor=job?.actor||(job?.id==='choose'&&story.includes(trade)&&(!accepted||ready(trade))?'smith':null);
    const pos=talk?.n.pos||(actor&&plan[actor]);
    bubble.hidden=chartOpen||!!busy||!pos||(!talk&&(quiet>0||distance(pos)>6));
    if(bubble.hidden)return;
    const [x,z]=pos,c=CURVE.u,dx=x-p.x,dz=z-p.z;
    point.set(x,at(x,z)+1.85-c.strength.value*(c.side.value*dx*dx+dz*dz),z).project(cam);
    const left=(1+point.x)*innerWidth/2,top=(1-point.y)*innerHeight/2;
    if(!talk&&(left<0||left>innerWidth||top<20||top>innerHeight-90)){bubble.hidden=true;return;}
    const j=talk?.job;
    const welcome=j?.id==='hello';
    const key=j?.id||'invite';
    if(bubble.dataset.card!==key){
      bubble.dataset.card=key;
      bubble.className=talk?'speech open':'speech';
      bubble.innerHTML=!talk?'💬':welcome?morningChart(plan,p,site):cost(j)+' → '+icons[j.reward];
    }
    bubble.destination=pos;
    bubble.setAttribute('aria-label',!talk?names[actor]:j.id==='hello'?'Ta tältet och följ färgerna norrut över vattnet':j===trade?'Fem grenar till snickaren för en yxa':'Två stenar till eldstaden');
    const w=bubble.offsetWidth/2+8;
    bubble.style.left=clamp(left,w,innerWidth-w)+'px';
    bubble.style.top=clamp(top,bubble.offsetHeight+22,innerHeight-110)+'px';
  }
  function frame(dt,wide,t,moving){
    if(approaching){
      const [x,z]=approaching;
      if(Math.hypot(p.x-x-1.02,p.z-z-1.06)<.12){hold(true);hold(false);}
      else if(!moving)approaching=null;
    }
    quiet=Math.max(0,quiet-dt);
    steps(dt,moving,()=>'grassStep',PIP2.refs?.contact);
    for(const actor of Object.values(people)){
      const a=actor.position;
      actor.rotation.y=Math.atan2(p.x-a.x,p.z-a.z);
      if(!reduced)actor.scale.y=1+.012*Math.sin(t*3+a.x);
    }
    if(flame.visible)flame.children.forEach((f,i)=>f.scale.y=1.5+.45*Math.sin(t*7+i*2));
    if(busy)animate(dt);
  }
  return {frame,project:draw,hold,tap(){approaching=null;return !!talk||chartOpen;},get building(){return !!busy&&!busy.gift;},get finishing(){return !!busy||!!talk||chartOpen;},
    get morning(){return {plan,talking:!!talk,job:stage()?.id,targets:targets(),bag,site,accepted,hits};}};
}
