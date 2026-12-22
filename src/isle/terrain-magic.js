// First Morning Phase 5. Reusable sky tools and wardrobe favourites.
// Only the rehearsal supplies balloons and lends equipment for free.
morningTools.sling={wood:{reach:2.79,assist:.16},gold:{reach:5,assist:.64}};
morningTools.wand={star:{colour:'#ffc932'},bamboo:{colour:'#86c536'}};

function morningSpark(r){
  const shape=new T.Shape();
  for(let i=0;i<10;i++){
    const a=i*Math.PI/5,d=i%2?r*.52:r;
    shape[i?'lineTo':'moveTo'](-Math.sin(a)*d,Math.cos(a)*d);
  }
  shape.closePath();
  return new T.ExtrudeGeometry(shape,{depth:r*.25,bevelSegments:1,bevelThickness:r*.1,bevelSize:r*.08}).translate(0,0,-r*.125);
}
function morningSkyTool(craft,v,id){
  const gold=id==='gold',wand=morningTools.wand[id],bamboo=id==='bamboo';
  const root=craft((add,oval,limb)=>{
    const shaft=(a,b,r,c,k)=>add(cyl(r,r,b-a,10).translate(0,(a+b)/2,0),c,k);
    shaft(-.51,-.22,.058,gold?'#17616b':wand?'#982f61':'#703b24','leather');
    for(const y of [-.51,-.24])shaft(y,y+.036,.065,'#ffd678','brass');
    if(wand){
      shaft(-.22,.43,.042,bamboo?'#8cbc39':'#7355bd',bamboo?'wood':'satinEnamel');
      for(const y of [-.12,.09,.3])shaft(y,y+.04,.055,bamboo?'#c2e663':'#ffb74b','wood');
      if(!bamboo){
        add(morningSpark(.265).translate(0,.51,0),wand.colour,'satinEnamel');
        oval(0,.51,.048,.077,.077,.045,'#fffcad','glaze');
      }else{
        for(const s of [-1,1]){
          // Broad paired blades keep the bud distinct from a plain staff at phone size.
          for(const j of [0,1]){
            const a=v(0,.32+j*.065,0),b=v(s*(.19-j*.07),.36+j*.15,s*.035);
            limb(a,b,.024,.082,j?'#8dcc26':'#18845c','leaf');
            limb(b,v(s*(.36-j*.15),.34+j*.34,.02),.082,.002,j?'#c9ef3a':'#5fbc32','leaf');
          }
        }
        oval(0,.59,0,.102,.164,.1,'#ffe160','glaze');
      }
      return;
    }
    const c=gold?'#ffb516':'#bb652e',coat=gold?'satinEnamel':'wood';
    shaft(-.23,-.09,.064,c,coat);
    for(const s of [-1,1]){
      const elbow=v(.17*s,.018,0),tip=v(.214*s,.245,0);
      limb(v(0,-.116,0),elbow,.074,.054,c,coat);
      limb(elbow,tip,.054,.047,c,coat);
      limb(v(.204*s,.18,0),tip,.061,.061,gold?'#098e99':'#e63839','cloth');
      oval(tip.x,.25,0,.058,.052,.059,'#ffda78',gold?'brass':'wood');
    }
    if(gold)add(morningSpark(.098).translate(0,-.09,.064),'#fff394','glaze');
  });
  root.userData.magic=id;
  if(!wand){
    const up=v(0,1,0),delta=v(),bands=[-1,1].map(s=>{
      const band=craft(add=>add(cyl(.017,.017,1,6).translate(0,.5,0),gold?'#0c6976':'#bf2f2c','cloth'));
      band.position.set(s*.214,.215,0);root.add(band);return band;
    });
    root.stretch=point=>{
      for(const band of bands){
        delta.subVectors(point,band.position);
        band.scale.y=delta.length();band.quaternion.setFromUnitVectors(up,delta.normalize());
      }
    };
    root.stretch(v(0,.215,0));
  }
  return root;
}

function morningFavourites(){
  const key='pips-practice-magic-v1',slots=guideSets.map(closetRead);
  for(let i=0;i<5;i++)slots.push(closetRead({coat:{id:'coat-'+i%3+'-'+i},hat:{id:'hat-'+i%3+'-'+i},
    legs:{id:'legs-0-'+i},shoes:{id:'shoes-1-'+i}}));
  try{
    const saved=JSON.parse(localStorage.getItem(key));
    slots.forEach((s,i)=>{const clothes=closetRead(saved?.[i]);if(Object.keys(clothes).length)slots[i]=clothes;});
  }catch(_){}
  return {slots,save(i){
    slots[i]=creatorMagic.read();
    try{localStorage.setItem(key,JSON.stringify(slots));}catch(_){}
  }};
}

function morningMagic({scene,craft,v,arm,gear,at,reduced,receive,ready,use}){
  const {slots,save}=morningFavourites(),other=limbs.find(l=>l.arm&&l!==arm);
  const deck=document.createElement('section'),rail=document.createElement('section');
  deck.className='pipDeck fieldMoves routeDeck magicDeck';rail.className='pipDeck magicRail';rail.hidden=true;
  document.body.append(deck,rail);
  const balloon=craft((add,oval,limb)=>{
    add(new T.SphereGeometry(.4,18,14).scale(1,1.19,1),'#f23a53','glaze');
    oval(-.145,.205,.317,.066,.102,.034,'#ffdfbf','glaze');
    add(cyl(.035,.081,.106,9).translate(0,-.49,0),'#cb233d','cloth');
    for(const s of [-1,1])limb(v(0,-.5,0),v(s*.17,-.87,0),.01,.01,'#fff6cd','cloth');
  });
  const box=craft((add,oval)=>{
    add(new T.BoxGeometry(.47,.38,.42),'#fff0bd','cloth');
    add(new T.BoxGeometry(.49,.09,.44).translate(0,.15,0),'#ffbd50','cloth');
    for(const s of [-1,1]){
      add(new T.BoxGeometry(.105,.4,.46).rotateY(s>0?Math.PI/2:0),'#cf233d','cloth');
      add(new T.TorusGeometry(.085,.028,5,12).scale(1,.65,1).rotateZ(s*.54).translate(s*.09,.24,0),'#e43343','cloth');
    }
  });
  const seed=craft((add,oval)=>oval(0,0,0,.078,.078,.078,'#ffe16a','glaze'));
  const burst=craft(add=>{
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6;
      add(morningSpark(.055+.025*(i%3)).rotateZ(a).translate(.85*Math.cos(a),.84*Math.sin(a),.38*Math.cos(3*a)),
        i%2?'#fff5b3':'#ffbf2c','satinEnamel');
    }
  });
  scene.add(balloon,box,seed,burst);seed.visible=burst.visible=false;
  // The travelling light uses the same soft sprite as the shop lamps.
  const glow=gfxLow||reduced?null:new T.Sprite(new T.SpriteMaterial({map:campTextiles().spot,
    color:0xffe48b,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
  if(glow){glow.visible=false;scene.add(glow);}
  const leaves=craft(add=>{
    for(let i=0;i<14;i++){
      const a=i*Math.PI/7;
      add(new T.OctahedronGeometry(1,0).scale(.048,.165,.025).rotateZ(a+.78)
        .translate(.88*Math.cos(a),.84*Math.sin(a),.38*Math.cos(3*a)),i%2?'#b9ed34':'#48d5a5','leaf');
    }
  });
  scene.add(leaves);leaves.visible=false;
  let portrait=0;
  const models={},hand=v(),anchor=v(),origin=v(),aim=v(),rest=v(0,.215,0);
  let current,high=false,saving=false,landed=false;
  function float(t){
    const x=(high?1.55:.77)+(reduced?0:.22*Math.sin(1.7*t)),z=15.3;
    balloon.position.set(x,at(-1.35,16)+(high?2.89:2.06)+(reduced?0:.09*Math.cos(2*t)),z);
    box.position.copy(balloon.position);box.position.y-=1.05;
  }
  function idle(t,b){
    if(b?.id==='magic'||!current||morningTools.wand[current])return;
    if(!landed)float(t);
  }
  function button(parent,key,label,html,click){
    const b=document.createElement('button');b.dataset.magic=key;b.setAttribute('aria-label',label);
    b.innerHTML=html;b.onclick=()=>{if(ready())click(b);};parent.appendChild(b);return b;
  }
  const swatch=i=>{
    const c=slots[i],item=closetCatalog.find(x=>(c.coat||c.top||c.blouse||c.legs)?.id===x.id);
    return closetIcon(item?.type||'top',item?.cut,item?.color);
  };
  function choose(id,btn,fire){
    const wand=!!morningTools.wand[id],key=wand?'wand':'sling';
    if(gear[key])gear[key].visible=false;
    const tool=gear[key]=models[id]||(models[id]=morningSkyTool(craft,v,id));
    if(!tool.parent)arm.g.add(tool);
    if(wand)tool.scale.setScalar(innerWidth<540?1.18:1);
    current=id;rail.hidden=!wand;saving=false;heart.setAttribute('aria-pressed','false');
    for(const b of deck.children)b.setAttribute('aria-pressed',String(b===btn));
    balloon.visible=box.visible=!wand;
    if(!wand&&landed){high=!high;landed=false;float(0);}
    buttons.gold.classList.toggle('magicHint',!wand&&high&&id==='wood');
    const b=fire?{id:'magic',fromView:portrait,time:0,duration:reduced?.24:wand?1.22:1.75,tool,wand}:null;
    if(b&&!wand){
      const spec=morningTools.sling[id];
      aim.copy(balloon.position);
      const distance=aim.distanceTo(origin.set(-1.35,at(-1.35,16)+1.16,16));
      // Allow the moving balloon to drift while the band draws.
      b.hit=distance<=spec.reach;
      b.start=aim.clone();b.assist=spec.assist;
      if(!b.hit)aim.lerp(origin,1-spec.reach/distance);
    }
    use(key,btn.innerHTML,b);
  }
  const buttons={};
  for(const [id,name] of Object.entries({wood:'Träslunga',gold:'Guldslunga',star:'Stjärnstav',bamboo:'Bambustav'}))
    buttons[id]=button(deck,id,name,morningSkyArt(id),btn=>choose(id,btn,true));
  for(let i=0;i<8;i++)button(rail,'look'+i,'Favorit '+(i+1),swatch(i),btn=>{
    if(saving){
      save(i);btn.innerHTML=swatch(i);saving=false;heart.setAttribute('aria-pressed','false');brookSound('basket');
    }else{
      choose(current,buttons[current],true);
      pending=i;
    }
    for(const b of rail.children)if(b!==heart)b.setAttribute('aria-pressed',String(b===btn));
  });
  const heart=button(rail,'save','Spara kläder som favorit','♥<sup>+</sup>',btn=>{
    saving=!saving;btn.setAttribute('aria-pressed',String(saving));
  });
  let pending=null;
  float(0);choose('wood',buttons.wood,false);
  function pose(b,u){
    const {tool,wand}=b,r=PIP2.refs;
    portrait=b.fromView+((wand?1:0)-b.fromView)*(reduced?1:smooth(0,.34,u));
    const lift=smooth(0,.29,u)*(1-smooth(.62,.98,u)),draw=smooth(.15,.42,u)*(1-smooth(.43,.49,u));
    if(arm.chain&&r?.active&&!reduced){
      strideBody(r,.64-.048*draw,.04-.12*lift,wand?.32*lift:.66*lift,wand?.09*lift:0,0,-.26*lift,0);
      morningHands.reach(arm,hand.set(wand?-.32-.22*lift:-.32+.28*lift,.71+(wand?.5:.28)*lift,.18+(wand?.23:.39)*lift));
      morningHands.reach(other,hand.set(.32-.25*lift,.69+(wand?.08:.51)*lift,.07+.35*lift-.19*draw));
      strideGrip(arm,tool,0,0,0,wand?.28-.48*lift:.28-.13*lift,0,wand?0:-.58);
    }else tool.visible=true;
    if(wand){
      if(u>=.48&&!b.cast){
        if(pending!==null)creatorMagic?.wear(slots[pending]);
        pending=null;b.cast=true;brookSound('chirp');
      }
      tool.updateWorldMatrix(true,false);
      tool.localToWorld(anchor.set(0,current==='star'?.51:.59,.1));
      const sweep=smooth(.23,.57,u);
      burst.position.copy(anchor).lerp(hand.set(-1.35,at(-1.35,16)+.92,16),sweep);
      burst.position.y+=.36*Math.sin(Math.PI*sweep);
      if(glow){
        glow.visible=u>.13&&u<.79;
        glow.position.copy(anchor);glow.position.z+=.12;
        glow.scale.setScalar(.92*lift);glow.material.opacity=.45*lift;
      }
    }else{
      if(!landed){
        const drift=reduced?0:(high?.51:.14)*smooth(.12,.65,u)*(b.hit?1:1-smooth(.65,1,u));
        balloon.position.x=b.start.x-drift;box.position.x=balloon.position.x;
        if(b.hit)aim.x=b.start.x-Math.min(b.assist,drift);
      }
      tool.updateWorldMatrix(true,false);
      if(other.chain&&draw){
        other.g.updateWorldMatrix(true,true);
        other.chain[2].localToWorld(hand.set(-other.s*.054,-.056,.003));
        tool.worldToLocal(hand);anchor.copy(rest).lerp(hand,draw);
      }else anchor.copy(rest);
      tool.stretch(anchor);
      if(u<.49||!b.shot){
        tool.localToWorld(origin.copy(anchor));
        if(u>=.49){b.shot=true;brookSound('lift');}
      }
      seed.visible=u>.24&&u<.65;
      seed.position.copy(origin).lerp(aim,smooth(.49,.65,u));
      burst.position.copy(aim);
      if(b.hit&&u>=.65){
        if(!landed){landed=true;receive('balloon',high?'high':'low');brookSound('basket');}
        balloon.visible=false;
        const f=Math.min(1,(u-.65)/.22),bounce=Math.sin(Math.PI*smooth(.87,1,u));
        box.position.y=(aim.y-1.05)*(1-f*f)+(at(aim.x,aim.z)+.2)*f+(reduced?0:.14*bounce);
        box.rotation.z=reduced?0:.13*bounce;
      }
    }
    const f=smooth(wand?.18:.64,wand?.94:.9,u),ring=current==='bamboo'?leaves:burst;
    ring.visible=!reduced&&(wand||b.hit)&&f>0&&f<1;
    if(ring===leaves)ring.position.copy(burst.position);
    ring.scale.setScalar(Math.sin(Math.PI*f)*(wand?1.16:.82));
    ring.rotation.z=f*(wand?3.5:1.35);
    return u===1;
  }
  return {deck,rail,slots,pose,idle,get portrait(){return portrait;},balloon,box,get high(){return high;}};
}
