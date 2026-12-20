// Leon's fishing prototype. Each bank keeps its own bait until a catch there.
function morningAngling({openFishBook,arm,icons,hud,wallet,errands,scene,craft,cast,available,distance,baitReady,choose,restoreRod}){
  wallet.bait??=1;
  // Older journals stored just one bank's x coordinate.
  if(Number.isFinite(wallet.fed))wallet.fed=[wallet.fed];
  const fed=n=>!!n&&!!wallet.fed?.includes(n.pos[0]);
  const tray=document.createElement('nav');
  tray.className='riverKit';tray.hidden=true;hud.append(tray);
  const reel=document.createElement('button');
  reel.className='riverReel';reel.hidden=true;reel.dataset.angler='reel';
  reel.setAttribute('aria-label','Dra upp fisken');
  reel.innerHTML=icons.rod+'<svg viewBox="0 0 42 48" aria-hidden="true"><path d="M21 41V9M7 23L21 8L35 23" fill="none" stroke="#226f64" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  reel.onpointerdown=e=>e.stopPropagation();
  let current;
  reel.onclick=()=>riverPull(current);
  hud.append(reel);
  const revealFish=document.createElement('div');
  revealFish.className='riverReveal';revealFish.hidden=true;
  revealFish.setAttribute('role','status');hud.append(revealFish);
  const result=document.createElement('button');
  result.className='riverPrize';result.hidden=true;result.dataset.angler='prize';
  result.onpointerdown=e=>e.stopPropagation();
  result.onclick=()=>{if(available())openFishBook();};
  hud.append(result);
  let latest=wallet.lastFish,linger=0;
  const controls={};
  function button(key,label,icon,fn){
    const b=controls[key]=document.createElement('button');
    b.dataset.angler=key;b.setAttribute('aria-label',label);
    b.innerHTML=icon;tray.append(b);
    b.onpointerdown=e=>e.stopPropagation();
    b.onclick=()=>{if(key==='book'&&available()){fn();return;}if(bank&&available()&&distance(bank.pos)<1.6)fn(bank);};
    return b;
  }
  let bank,flight=null;
  const buy=button('buy','Köp tre beten för två mynt',icons.coin+'2 › '+icons.bread+'3',()=>{
    if(wallet.coins<2)return;
    wallet.coins-=2;wallet.bait+=3;brookSound('basket');paint();
  });
  const select=button('bait','Välj fiskbete i ryggsäcken',icons.bread+'<b></b>',()=>choose('bait'));
  const toss=button('throw','Kasta bete',icons.bread+'<svg viewBox="0 0 36 36" aria-hidden="true" fill="none" stroke="#674229" stroke-width="3" stroke-linecap="round"><path d="M2 14Q16 -5 26 19M17 16L26 20L30 11"/><path d="M5 27Q10 22 15 27T25 27T35 27" stroke="#167f96"/></svg><b></b>',use);
  function use(n){
    if(!baitReady()||!available()||!bank||n!==bank)return false;
    if(flight)return true;
    if(!wallet.bait||fed(n)){choose('rod');return true;}
    flight={n,start:pip.position.clone(),time:0};
    pip.rotation.y=Math.atan2(n.water.x-pip.position.x,n.water.z-pip.position.z);
    paint();return true;
  }
  const rod=button('cast','Fiska',icons.rod,n=>{if(!flight){if(baitReady())choose('rod');else cast(n);}});
  const guide=button('book','Fiskbok',riverBookIcon,openFishBook);
  let equipped;
  function paint(){
    equipped=baitReady();
    select.hidden=equipped;select.disabled=!wallet.bait||fed(bank);
    select.lastChild.textContent=wallet.bait;
    toss.hidden=!equipped;
    rod.classList.toggle('chooseRod',equipped);
    rod.setAttribute('aria-label',equipped?'Välj fiskespö i ryggsäcken':'Fiska');
    guide.disabled=!!flight;
    buy.disabled=wallet.coins<2;
    toss.disabled=!wallet.bait||!!flight||fed(bank);
    toss.lastChild.textContent=wallet.bait-(flight?1:0);
    rod.classList.toggle('feeding',fed(bank));
    rod.disabled=!!flight;
  }
  const bread=craft((add,oval)=>{
    // Match the three slashes on the bread in the backpack.
    oval(0,0,0,.195,.116,.135,'#d98937','crust');
    oval(0,-.038,0,.188,.079,.13,'#fbd077','crust');
    for(const x of [-.082,0,.082])oval(x,.091,0,.018,.026,.076,'#fff0af','crust',.32);
  });
  // Three small clusters share a mesh. The outside two vanish at the matching bite.
  const centre=craft((add,oval)=>{
    for(let i=0;i<3;i++)oval(.12*Math.sin(i*2),0,.12*Math.cos(i*2),.069,.048,.062,'#ffd166','crust');
  });
  const pools=[];
  let restore=wallet.fed?.length>0;
  const target=craft(add=>{
    for(const r of [.49,.75])add(new T.TorusGeometry(r,.018,5,28).rotateX(-Math.PI/2),'#dcffff','glaze');
  });
  const splash=craft((add,oval)=>{
    for(let i=0;i<11;i++)oval(.39*Math.sin(i*2.4),.09+.19*(i%3),.39*Math.cos(i*2.4),.041,.092,.041,'#edffff','glaze');
  });
  scene.add(bread);scene.add(target);bread.visible=target.visible=false;
  // Share geometries across banks. Only build a school's meshes on its first use.
  function feed(spot,age){
    let pool=pools.find(p=>p.spot===spot);
    if(!pool){
      const school=[spot.shadow.clone(),spot.shadow.clone()];
      const crumbs=[centre.clone(),centre.clone(),centre.clone()];
      const crown=splash.clone(),ripple=target.clone(),effects=[crown,ripple,...school,...crumbs];
      for(const g of effects){scene.add(g);g.visible=false;}
      pool={spot,school,crumbs,crown,ripple,effects};pools.push(pool);
    }
    pool.age=age;
  }
  // The water ring is a second touch target for the same bank action.
  riverFrame.throwing=()=>!!flight;
  riverFrame.use=use;
  riverFrame.water=ray=>!!bank&&baitReady()&&available()&&ray.distanceSqToPoint(bank.water)<1.44&&use(bank);
  return riverFrame;
  function riverFrame(dt,t,fishing){
    current=fishing;
    const shown=fishing?.pose>=.914;
    if(shown&&revealFish.hidden){
      const f=fishing.species;
      revealFish.innerHTML=riverSpecimen(f,true)+'<strong>'+f.name+'</strong>';
      revealFish.setAttribute('aria-label',f.name);
      brookSound('basket');
    }
    if(shown===revealFish.hidden)revealFish.hidden=!shown;
    const prompt=!!fishing?.ready&&!fishing.pulled;
    if(reel.hidden===prompt)reel.hidden=!prompt;
    if(wallet.lastFish&&wallet.lastFish!==latest){
      latest=wallet.lastFish;linger=3.4;
      const f=riverSpecies.find(o=>o.id===latest.id);
      result.innerHTML=riverSpecimen(f,true)+'<strong>'+f.name+'</strong>'+riverRuler+latest.size+(latest.record?'<svg viewBox="0 0 42 42" aria-hidden="true"><path d="M21 2L27 14L40 16L30 26L33 40L21 33L9 40L12 26L2 16L15 14Z" fill="#ffcc43" stroke="#925724" stroke-width="3" stroke-linejoin="round"/></svg>':'');
      result.setAttribute('aria-label',f.name+', '+latest.size+' centimeter'+(latest.record?', nytt rekord':'')+'. Visa i fiskboken');
    }
    if(linger>0)linger-=dt;
    const reveal=linger>0&&available();
    if(result.hidden===reveal)result.hidden=!reveal;
    const before=bank;
    bank=available()?errands.sites.find(n=>n.water&&!n.done&&distance(n.pos)<1.6):null;
    if(wallet.lastFish&&guide.dataset.last!==wallet.lastFish.id){
      guide.dataset.last=wallet.lastFish.id;
      guide.querySelector('svg+svg')?.remove();
      guide.insertAdjacentHTML('beforeend',riverPortrait(riverSpecies.find(f=>f.id===wallet.lastFish.id),true));
    }
    const resting=!bank&&available()&&errands.sites.some(n=>n.water&&n.done&&distance(n.pos)<1.6);
    if(equipped!==baitReady()||bank!==before||resting!==tray.classList.contains('riverRest')){
      tray.hidden=!bank&&!resting;tray.classList.toggle('riverRest',resting);
      if(bank)paint();
    }
    if(!flight){
      const hand=arm?.partner;
      bread.visible=!!hand?.chain&&baitReady()&&available(true)&&wallet.bait>0;
      if(bread.visible){
        if(!reduced){hand.g.rotation.z=1.38;hand.bend(.04,-.32,-.4);}
        hand.chain[2].localToWorld(bread.position.set(.092,-.088,.015));
      }
    }
    if(flight){
      const {n,start}=flight,phase=Math.min(1,(flight.time+=dt)/(reduced?.14:1.04));
      const hand=arm?.partner,u=reduced?phase:clamp((phase-.38)/.62,0,1);
      if(!reduced&&hand?.chain&&available()){
        const back=smooth(0,.19,phase),swing=smooth(.19,.42,phase),ease=1-smooth(.48,.84,phase);
        hand.g.rotation.z=(1.38-.46*back)*ease;
        hand.bend((.04+.88*back-2.65*swing)*ease,(-.32+.75*back-2.52*swing)*ease,(-.4+.4*back-1.7*swing)*ease);
        if(!flight.released)hand.chain[2].localToWorld(start.set(.092,-.088,.015));
      }else if(!flight.released)start.y=pip.position.y+1;
      if(u>0)flight.released=true;
      bread.visible=u<1;bread.position.copy(start).lerp(n.water,u);
      if(!reduced)bread.position.y+=4.4*u*(1-u);
      if(u===1){
        if(!n.casting&&!n.done){
          wallet.bait--;(wallet.fed??=[]).push(n.pos[0]);
          feed(n,0);restoreRod();brookSound('water');
        }
        flight=null;paint();
      }
    }
    target.visible=!!bank&&!fed(bank)&&baitReady()&&!flight;
    if(target.visible){
      target.position.copy(bank.water);target.position.y+=.055;
      target.scale.setScalar(reduced?1.24:1.24+.07*Math.sin(4*t));
    }
    // Sites can be created after the journal loads. Restored bait has already splashed.
    if(restore&&errands.sites.some(n=>n.water)){
      for(const n of errands.sites)if(n.water&&fed(n))feed(n,3);
      restore=false;
    }
    for(const pool of pools){
      const spot=pool.spot;
      if(!fed(spot)){
        if(pool.age!=null)for(const g of pool.effects)g.visible=false;
        pool.age=null;continue;
      }
      animatePool(spot,pool,dt,t,spot.casting?fishing:null);
    }
  }
  function animatePool(spot,pool,dt,t,fishing){
    const {school,crumbs,crown,ripple}=pool,age=pool.age+=dt;
    const spread=reduced?1:smooth(0,.54,age),burst=age/.52;
    crown.visible=!reduced&&!gfxLow&&burst<1;
    if(crown.visible){
      crown.position.copy(spot.water);crown.position.y+=.05+.28*Math.sin(Math.PI*burst);
      crown.scale.setScalar(.6+.65*burst);crown.scale.y=Math.sin(Math.PI*burst);
    }
    ripple.visible=false;
    const wash=!reduced&&age<.73;
    if(wash){
      ripple.visible=true;ripple.position.copy(spot.water);ripple.position.y+=.05;
      ripple.scale.setScalar(.24+1.9*age);
    }
    for(let i=0;i<3;i++){
      const side=i===0?-1:1,hit=age-(1.04+.83*i),food=crumbs[i];
      food.visible=i===2?!spot.casting:hit<0;
      food.position.copy(spot.water);
      if(i!==2){food.position.x+=side*.37*spread;food.position.z-=side*.27*spread;}
      food.position.y+=.072+(reduced?0:.026*Math.sin(5*t+i));
      food.scale.setScalar(.55+.45*spread);
      if(i===2)break;
      const g=school[i],a=t*1.6+i*1.81;
      const near=reduced?1:smooth(-.91,0,hit),retreat=reduced?1:smooth(.04,.65,hit);
      g.scale.setScalar((.81+i*.12)*(fishing&&!reduced?1-smooth(.675,.72,fishing.pose):1));
      g.visible=(!fishing||fishing.pose<.72)&&(reduced||hit>-.98);g.position.copy(food.position);
      g.position.x+=side*((fishing&&!reduced?2*smooth(.64,.72,fishing.pose):0)+.31+2.35*(1-near)+retreat*(.36+.14*Math.cos(a)));
      g.position.z-=side*(.06+.19*retreat);
      g.position.y=spot.water.y+.026;
      g.rotation.y=(side>0?Math.PI:0)+.18+.31*retreat*Math.sin(a);
      if(!reduced&&hit>=0&&hit<.44){
        ripple.visible=true;ripple.position.copy(food.position);ripple.scale.setScalar(.11+.83*hit);
      }
    }
  };
}
