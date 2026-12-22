// First Morning Phase 4. The rehearsal owns only a list of fitted sites.
// Recompute both landings on this terrain before restoring any structure.
const morningRails={
  wood:['Trästege','#824527','#dc9050','bark'],
  vine:['Klätterlian','#538536','#a0cc3a','leaf'],
  iron:['Järnstege','#365778','#a8e1eb','metal'],
  gold:['Guldstege','#ffb711','#ffe65b','satinEnamel']
};
function morningFixedLadder(craft,id){
  const [,dark,light,finish]=morningRails[id],vine=id==='vine',wood=id==='wood',gold=id==='gold';
  const model=craft((add,oval,limb)=>{
    const point=(s,i)=>new T.Vector3(s*(.345+(vine?.041*Math.sin(i*1.6+s):0)),i*.26,0);
    for(const s of [-1,1]){
      const x=s*.345;
      if(vine){
        for(let i=0;i<8;i++){
          const a=point(s,i);
          limb(a,point(s,i+1),.064,.065,dark,finish);
          if((i+s)%3===0)oval(a.x+s*.087,a.y,.012,.137,.073,.065,light,finish,i);
        }
      }else add(box(.118,2.1,.13).translate(x,1.05,0),dark,finish);
      if(gold){
        // Dark inset frame separates sunny gold from the ochre cliff.
        add(box(.19,2.1,.084).translate(x,1.05,.006),'#83411e',finish);
        // Crown the posts rather than crossing the step-off with a header.
        add(cyl(.023,.023,1.92,8).translate(x-.034,1.02,-.066),'#fff9c1','glaze');
        add(cyl(.018,.018,1.92,8).translate(x+.049,1.02,-.064),'#ffc033','brass');
        add(box(.253,.119,.182).translate(x,2.053,0),light,finish);
        for(let j=-1;j<=1;j++)add(cyl(.016,.064,j?.15:.25,6).translate(x+j*.096,2.15,0),light,finish);
        oval(x,2.053,-.096,.055,.057,.033,'#12bca4','glaze');
      }
      if(wood)for(const y of [.18,1.78]){
        for(const a of [-.61,.61])add(box(.168,.046,.16).rotateZ(a).translate(x,y,0),'#ffd38e','rope');
      }
      if(!wood)for(const y of [.15,1.88]){
        add(box(.15,.16,.17).translate(x,y,0),light,finish);
        add(cyl(.048,.048,.29,8).rotateX(1.57).translate(x,y,.035),gold?'#ffd145':'#805031','brass');
      }
    }
    for(let i=0;i<6;i++){
      const y=.19+i*.32;
      if(vine)limb(new T.Vector3(-.37,y,0),new T.Vector3(.37,y,0),.055,.052,'#c8d454',finish);
      else add(box(.68,.096,.137).translate(0,y,0),light,wood?'wood':finish);
      if(gold)add(box(.64,.157,.088).translate(0,y-.012,.012),'#83411e',finish);
      if(gold)add(box(.65,.022,.015).translate(0,y+.031,-.072),'#fff7bd','satinEnamel');
    }
  });
  model.name='Fixed ladder '+id;
  return model;
}
function morningRouteIcon(id){
  const [,dark,light]=morningRails[id];
  const art={wood:'<path d="M7 16h13M36 16h13" stroke="#ffe0a4"/>',
    vine:'<path d="M13 21Q1 20 3 8Q15 9 13 21M43 32Q55 28 54 18Q41 18 43 32" fill="#9bcc34" stroke-width="2"/>',
    iron:'<path d="M7 9h12M37 9h12M7 45h12M37 45h12" stroke="#bce6ed"/>',
    gold:'<path d="M18 10L20 1L27 6L34 1L37 10Z" fill="#ffd443" stroke-width="2"/>'};
  return '<svg viewBox="0 0 56 56" fill="none" stroke="#63422e" stroke-linecap="round" stroke-width="9"><path stroke="#63422e" stroke-width="9" d="M13 7V48M43 7V48M13 13H43M13 27H43M13 41H43"/><path stroke="'+dark+'" stroke-width="5" d="M13 7V48M43 7V48M13 13H43M13 27H43M13 41H43"/><path d="M17 13H39M17 27H39M17 41H39" stroke="'+light+'" stroke-width="4"/>'+'<g stroke-width="3">'+art[id]+'</g></svg>';
}
function morningRoutes(m,craft,place,blocks,pack,ready,go){
  const p=pip.position,at=m.field.at,key='pips-practice-ridge-v1';
  const deck=document.createElement('section'),sites=[],installed=new Set();
  deck.className='pipDeck fieldMoves routeDeck';document.body.append(deck);
  let saved=[];
  try{const data=JSON.parse(localStorage.getItem(key));if(Array.isArray(data))saved=data;}catch(e){}
  function install(site){
    if(site.model)return;
    const {up,id}=site;
    const model=site.model=place(morningFixedLadder(craft,id),[up.cx-up.dx*.61,up.cz-up.dz*.61]);
    model.position.y=site.bottom.y;
    model.rotation.set(.31,up.yaw,0,'YXZ');
    // Stop ordinary walking at the rails. Only the crossing moves Pip
    // through the cliff wall, so neighbouring paths keep their old support.
    for(const s of [-1,1])blocks.push([model.position.x+s*.345,model.position.z,.115]);
    m.world.yard.study.mow(model.position.x,model.position.z,.72);
    installed.add(id);site.button.dataset.fitted='1';
  }
  function finish(site){
    install(site);site.model.scale.setScalar(1);
    try{localStorage.setItem(key,JSON.stringify([...installed]));}catch(e){}
  }
  function nearby(site){
    for(const n of site.ends){
      const a=n.origin,dx=p.x-a.x,dz=p.z-a.z;
      if(Math.abs(p.y-a.y)<.2&&dx*dx+dz*dz<.85*.85&&
        Number.isFinite(m.support.step(p,a.x,a.z)))return n;
    }
  }
  function aim(){
    for(const site of sites){
      if(!site.model)continue;
      const n=nearby(site);
      if(n)return n;
    }
  }
  // These are practice shortcuts only. Map buttons lead to actual, validated
  // approaches. Once installed either end also works on foot with empty hands.
  for(const [id,x] of [['pole',-13],['ladder',-16.5],['wood',-18],['vine',-15],['iron',-12.5],['gold',-7]]){
    const fixed=!!morningRails[id],kind=fixed?'ladder':id,z=id==='pole'?-4.2:-11.8;
    const bottom=new T.Vector3(x,at(x,z),z);
    const up=morningCrossing(m,bottom,Math.PI,kind);
    if(!up||fixed&&(up.h<1||Math.abs(up.dx)>.001))continue;
    const top=new T.Vector3(up.pos[0],at(...up.pos),up.pos[1]);
    const back=morningCrossing(m,top,up.yaw+Math.PI,kind);
    if(!back)continue;
    const button=document.createElement('button');
    button.dataset.route=id;button.innerHTML=fixed?morningRouteIcon(id):pack.icons[id];
    button.setAttribute('aria-label',fixed?morningRails[id][0]:pack.names[id]);
    deck.appendChild(button);
    const down={...up,h:-up.h,yaw:up.yaw+Math.PI,dx:-up.dx,dz:-up.dz,mid:up.d-up.mid,
      pos:[x,z],side:-up.side,origin:top};
    up.origin=bottom;
    const site={id,button,up,down,bottom,top,ends:[up,down]};
    sites.push(site);
    if(fixed){
      up.fixed=down.fixed=site;
    }
    button.onclick=()=>{
      if(!ready())return;
      const n=p.distanceTo(top)<.72?down:up;
      for(const b of deck.children)b.setAttribute('aria-pressed',String(b===button));
      p.copy(n.origin);pip.rotation.y=n.yaw;
      dog.g.position.copy(p);dog.g.position.x+=n.dz*n.side;dog.g.position.z-=n.dx*n.side;
      dog.g.position.y=at(dog.g.position.x,dog.g.position.z);
      go(n);
    };
  }
  for(const site of sites)if(site.up.fixed&&saved.includes(site.id))install(site);
  return {aim,deck,sites,install,finish};
}
