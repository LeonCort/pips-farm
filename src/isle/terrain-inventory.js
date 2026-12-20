// The camp counters include carried goods. Only their deposited share belongs on the deck.
const campItems=[
  ['wood','Ved','log'],['stone','Sten','stone'],['crop','Morot','carrot'],['grain','Spannmål','hay'],
  ['mushroom','Svamp','capWest'],['berries','Bär','berry'],['shell','Snäcka','shellWest'],['glass','Havsglas','crystal'],['fish','Fisk','fishWest']
];
function campInventory(s){
  const carry={},stored={};
  campItems.forEach(([key],i)=>{
    const total=i<4?s[key]||0:s.market.bag[i-4];
    carry[key]=i<4?s.pack[key]||0:s.carriedFinds[i-4];
    stored[key]=total-carry[key];
  });
  return {carry,stored};
}
function brookStore(craft){
  // Reuse the original deck, sacks, stops and instanced piles. Leave the main island's counters alone.
  const g=storeG.g.clone(true),piles={};
  g.visible=true;g.scale.setScalar(1);
  for(const [key,t] of Object.entries({wood:'log',stone:'stone',berries:'berry',glass:'crystal',coins:'coin'})){
    const src=storeG.pile[t];
    const mesh=g.children[storeG.g.children.indexOf(src.m)];
    mesh.count=0;mesh.visible=true;
    piles[key]=[mesh];
  }
  const front=craft(add=>{
    for(let i=0;i<5;i++){
      const x=(i-2)*.48;
      add(box(.462,.24,.48).translate(x,.116,.94),'#b57b46','boards');
      add(box(.46,.104,.045).translate(x,.265,1.16),'#e0ad72','boards');
      add(box(.038,.1,.46).translate(x-.221,.265,.94),'#9d6336','boards');
    }
    add(box(.038,.1,.46).translate(1.19,.265,.94),'#9d6336','boards');
  });
  g.add(front);
  // One small instanced stack per produce bin, even for large inventories.
  ['crop','grain','mushroom','shell','fish'].forEach((key,i)=>{
    const model=craft((add,oval)=>{
      if(i===0){
        add(cyl(.071,.014,.28,8).rotateX(-1.25),'#f38b2f','clay');
        oval(0,.085,-.14,.074,.066,.059,'#75a442','leaf');
      }else if(i===1){
        add(cyl(.08,.08,.28,9).rotateZ(1.57),'#eeb64d','cloth');
        add(cyl(.086,.086,.04,9).rotateZ(1.57),'#98612e','cloth');
      }else if(i===2){
        oval(0,-.015,0,.048,.077,.048,'#fff0c1','wood');
        oval(0,.048,0,.099,.063,.099,'#c24a34','clay');
      }else if(i===3){
        for(let j=-2;j<=2;j++)oval(.032*j,0,0,.032,.04,.105,'#ffcab1','clay',j*.25);
      }else{
        oval(.02,0,0,.125,.067,.067,'#64a4b3','glass');
        add(new T.ConeGeometry(.076,.097,4).rotateZ(-1.57).translate(-.122,0,0),'#36758a','glass');
        oval(.091,.022,.055,.014,.014,.014,'#282c38','glass');
      }
    });
    piles[key]=[];
    model.traverse(o=>{
      if(!o.isMesh)return;
      const mesh=new T.InstancedMesh(o.geometry,o.material,9);
      mesh.castShadow=mesh.receiveShadow=true;mesh.frustumCulled=false;
      for(let k=0;k<9;k++){
        const pair=i===0||i===2||i===3;
        mesh.setMatrixAt(k,new T.Matrix4().makeTranslation((i-2)*.48+(pair?(k%2-.5)*.19:0),.34+Math.floor(k/2)*.156,.935+(pair?0:(k%2-.5)*.18)));
      }
      mesh.count=0;piles[key].push(mesh);g.add(mesh);
    });
  });
  function update(stock,coins){
    for(const [key,meshes] of Object.entries(piles)){
      const n=key==='coins'?coins:stock[key],max=meshes[0].instanceMatrix.count;
      const scale={wood:80,stone:40,coins:100}[key]||max;
      const count=Math.min(n,max,Math.ceil(max*Math.sqrt(n/scale)));
      for(const mesh of meshes)mesh.count=count;
    }
  }
  return {g,piles,update};
}

function brookInterface({rules,trade,bar,target,walk,at,action,sleep,control,hold,perform,locked,primary,choose}){
  // Use the island icon atlas so shelves and action chips share their artwork.
  function shape(c,d,fill){
    const path=new Path2D(d);c.fillStyle=fill;c.fill(path);c.stroke(path);
  }
  ISLE_ICON.capWest=c=>{
    shape(c,'M-6 2 Q-15 22 0 20 Q15 22 6 2Z','#ffe8b7');
    shape(c,'M-19 0 Q-13 -21 0 -19 Q13 -21 19 0 Q21 9 0 7 Q-21 9 -19 0','#e7613d');
    for(const [x,y] of [[-10,-2],[0,-11],[8,-1]]){c.beginPath();c.arc(x,y,3,0,7);c.fillStyle='#ffefb9';c.fill();}
  };
  ISLE_ICON.shellWest=c=>{
    shape(c,'M-6 17 Q-28 -6 -15 -10 Q-10 -19 -5 -15 Q0 -22 6 -15 Q14 -18 15 -10 Q28 -6 6 17Z','#ffb497');
    shape(c,'M-10 -7L-3 10 M0 -11V10 M10 -7L3 10','transparent');
  };
  ISLE_ICON.fishWest=c=>{
    shape(c,'M-12 -4 L-21 -12 L-21 12 L-12 5 Q6 21 21 0 Q8 -20 -12 -4Z','#71c3bf');
    shape(c,'M6 -9 Q0 0 6 9','transparent');
    c.beginPath();c.arc(12,-2,2,0,7);c.fillStyle='#523721';c.fill();
  };
  const {s,left,nodes,load,limit}=rules,p=pip.position;
  function el(tag,cls,parent){
    const e=document.createElement(tag);e.className=cls;parent.appendChild(e);return e;
  }
  const root=el('div','brookUI',document.body);
  root.appendChild(target);
  bar.classList.add('brookBar');
  const icons=new Map();
  function pic(t){
    if(!/^[a-z]/.test(t))return t;
    if(!icons.has(t))icons.set(t,'<img alt="" src="'+packPic(t,false)+'">');
    return icons.get(t);
  }
  // Island owns both rows, eye, pickup popups, vine and day-ring backpack.
  // The totals include the store. Only the capacity badge counts carried items.
  const main=['log','stone','berry','coin'];
  invBuild(main,campItems.map(item=>item[2]).filter(t=>!main.includes(t)));
  h2Build({openBag:toggle,preference:'westbay-counters-'+(new URLSearchParams(location.search).get('slot')||'1')});
  // Special finds wrap on portrait tablets. Follow the actual row height.
  if(typeof ResizeObserver!=='undefined'){
    const fit=new ResizeObserver(()=>{
      const bottom=Math.max(...[INV.el,INV.fd].map(row=>row.offsetHeight?row.getBoundingClientRect().bottom:0));
      target.style.setProperty('--belowInventory',Math.ceil(bottom+10)+'px');
    });
    fit.observe(INV.el);fit.observe(INV.fd);
  }
  const bag=H2.dock,badge=el('b','brookCapacity',bag);
  const courier=el('button','brookCourier',root);
  const dogLabel='🐶 '+pic('crate');
  courier.innerHTML=dogLabel;
  courier.setAttribute('aria-label','Skicka hem med hunden');
  const parcel=el('div','brookParcel',root);
  parcel.hidden=true;
  parcel.innerHTML='🐾 '+pic('crate')+' ✓';
  let arrivedUntil=0;
  function sendHome(){
    if(locked()||!s.storage||!load()||!perform('deposit'))return;
    arrived(false);
    if(dialog.open)dialog.close();
  }
  function arrived(auto){
    parcel.innerHTML=(auto?pic('packBtn')+' → ':'')+'🐾 '+pic('crate')+' ✓';
    arrivedUntil=performance.now()+1700;
    Snd.animal('dog',{gain:auto?.19:.26,gap:auto?6000:1800});
    Snd.play('sparkle',{gain:.24},.14);
  }
  courier.onclick=sendHome;
  const site=el('div','brookFlag',root),stock=el('div','brookFlag stock',root);
  const leftovers=Array.from({length:3},()=>el('div','brookLeft',root));
  let lastFew=[];
  const cue=el('button','brookCue',root);
  cue.setAttribute('aria-label','Gå hit');
  cue.onclick=()=>{if(!locked() && primary() && !primary().near)walk();};
  const dialog=el('dialog','brookBoard',root);
  dialog.setAttribute('aria-label','Ryggsäck och förråd');
  const close=el('button','brookClose',dialog);
  close.textContent='×';close.setAttribute('aria-label','Stäng ryggsäcken');
  const deposit=el('button','brookDeposit',dialog),shelves=el('div','',dialog);
  const nearStore=()=>s.storage&&Math.hypot(p.x-35.5,p.z-1.5)<=2.35;
  const more=control('Fler åtgärder','<circle cx="7" cy="16" r="2"/><circle cx="16" cy="16" r="2"/><circle cx="25" cy="16" r="2"/>',()=>menu(!expanded));
  more.className='brookMore';
  const choices=el('div','brookChoices',bar);
  let expanded=false,choiceKey='';
  function options(){
    const available=trade.extras.filter(n=>n!==primary()&&s.energy>=n.effort&&Math.hypot(n.x-p.x,n.z-p.z)<=(n.radius||2.35));
    const key=available.map(n=>n.job+n.x+','+n.z).join('|');
    if(choiceKey===key)return;
    choiceKey=key;choices.textContent='';
    for(const n of available){
      const b=el('button','brookOption',choices);
      b.innerHTML=pic(({deposit:'crate',sell:'coin',grain:'hay',construct:'hammer',salvage:'axe'})[n.job]||
        (n.job==='collect'?campItems[n.type+4][2]:n.icon))+' '+n.label;
      b.onclick=()=>{menu(false);choose(n);};
    }
  }
  function menu(on){
    expanded=on;if(on)options();bar.classList.toggle('expanded',on);
    more.setAttribute('aria-expanded',String(on));
  }
  root.appendChild(sleep);
  sleep.innerHTML=pic('moon');
  sleep.setAttribute('data-rest','');
  function shelf(title,items){
    return '<h3>'+title+'</h3><div class="brookShelf">'+campItems.map(([k,label,icon])=>
      '<div class="brookSlot'+(items[k]?'':' empty')+'"><i>'+pic(icon)+'</i><b>'+items[k]+'</b>'+label+'</div>').join('')+'</div>';
  }
  function inventory(){
    const {carry,stored}=campInventory(s);
    deposit.innerHTML=nearStore()?pic('packBtn')+' → '+pic('crate')+' Lägg allt i förrådet':dogLabel+' Skicka hem med hunden';
    shelves.innerHTML='<h2>'+pic('packBtn')+' Ryggsäck</h2>'+shelf('Med '+morningName+' · '+load()+' / '+limit(),carry)+
      (s.storage?shelf('I förrådet',stored):'<p>Bygg förrådet efter lägerelden.</p>')+
      '<p>'+(s.storage?'Byggen använder material från båda platserna.':'')+'</p>';
    deposit.hidden=!s.storage||!load();
  }
  const town=el('button','brookTown',root),requests=el('section','brookRequests',dialog);
  const {homes,needs}=trade.village;
  const flags=homes.map(()=>el('div','brookFlag',root));
  let destination=null;
  function order(h){
    const costs=needs(h).map(({icon,have,q})=>'<span>'+pic(icon)+Math.min(have,q)+'/'+q+(have>=q?' ✓':'')+'</span>');
    return costs.join(' ');
  }
  function townMap(){
    requests.textContent='';
    el('h2','',requests).textContent='🏘️ Hjälp byn';
    el('p','',requests).textContent='Välj ett hem och följ pilen. Ge gåvan vid tältet.';
    for(const h of homes){
      const row=el('button','',requests);
      row.disabled=h.tier===2;
      row.innerHTML='<b>'+(row.disabled?'🏡':'⛺')+' '+h.name+'</b>'+order(h)+
        (row.disabled?'✓':('<span>→ '+(h.tier?'🏡':'⛺')+' +'+(h.tier?8:4)+pic('coin')+'</span>'));
      row.onclick=()=>{destination=h;dialog.close();};
    }
  }
  town.onclick=()=>toggle(true);
  function toggle(showTown=false){
    if(dialog.open===true){dialog.close();return;}
    if(locked())return;
    hold(false);menu(false);inventory();
    requests.hidden=showTown!==true;
    shelves.hidden=!requests.hidden;
    dialog.setAttribute('aria-label',requests.hidden?'Ryggsäck och förråd':'Hjälp byn');
    if(!requests.hidden){deposit.hidden=true;townMap();}
    dialog.showModal();h2Dock(true);
  }
  close.onclick=toggle;
  dialog.onclose=()=>h2Dock(false);
  dialog.onclick=e=>{if(e.target===dialog)dialog.close();};
  deposit.onclick=()=>{
    if(!nearStore())sendHome();
    else if(!locked()&&perform('deposit'))inventory();
  };
  const pos=new T.Vector3();
  let buildPoint=null;
  function energy(percent){
    h2Vine(6,percent/100);
    H2.el.setAttribute('aria-label','Dag '+s.day+' · Energi');
    H2.el.setAttribute('aria-valuemax','100');
    H2.el.setAttribute('aria-valuenow',String(Math.round(percent)));
    H2.el.classList.toggle('h2low',percent<=20);
    h2Ring();
  }
  function draw(stroke,goal){
    town.hidden=!s.storage||!homes.length;
    if(destination?.tier===2)destination=null;
    homes.forEach((h,i)=>{
      flags[i].hidden=true;
      flags[i].innerHTML='<strong>'+h.name+'</strong><div>'+order(h)+'</div>';
    });
    choiceKey=null;
    h2Number(s.day);
    invCount('coin',s.market.coins,true,true);
    ISL.stride.packFill=load()/limit();
    bag.style.setProperty('--cargo',100*ISL.stride.packFill+'%');
    const full=load()>=limit();
    courier.hidden=!s.storage||!load();
    courier.innerHTML=full?pic('packBtn')+' <b>Full!</b> → '+dogLabel:dogLabel;
    courier.classList.toggle('packed',full);
    courier.setAttribute('aria-label',(full?'Full ryggsäck. ':'')+'Skicka hem med hunden');
    courier.classList.toggle('urgent',load()>=limit()*.75);
    badge.textContent=load()+'/'+limit();
    bag.classList.toggle('full',load()>=limit());
    bag.setAttribute('aria-label','Ryggsäck '+load()+' av '+limit());
    const {carry,stored}=campInventory(s);
    for(const [key,label,t] of campItems){
      const total=carry[key]+stored[key];
      invCount(t,total,main.includes(t)||total>0,true);
      INV['p'+t].setAttribute('aria-label',label+' '+total);
    }
    const entries=campItems.filter(([k])=>stored[k]);
    stock.setAttribute('aria-label','Förråd · '+(entries.map(([key,label])=>label+' '+stored[key]).join(', ')||'Tomt'));
    stock.innerHTML='<strong>Förråd</strong><div>'+(entries.length?entries.map(([key,,icon])=>'<span>'+pic(icon)+stored[key]+'</span>').join(''):'Tomt')+'</div>';
    const j=rules.active();
    buildPoint=null;lastFew=[];
    if(rules.outing()){
      buildPoint=goal;
      site.textContent=goal.icon+' → '+j.icon;
    }else if(j&&rules.planned()){
      const patch=nodes.filter(n=>rules.onSite(n,j)),remaining=patch.filter(n=>left(n)>0).length;
      if(remaining&&remaining<=3){
        lastFew=patch.filter(n=>left(n)&&rules.exposed(n));
        lastFew.forEach((n,i)=>leftovers[i].innerHTML=pic(rules.loose(n)?(n.mineral?'stone':'log'):n.kind==='grass'?'sickle':n.tool==='axe'?'axe':n.tool==='pick'?'pick':n.kind==='stone'?'stone':n.kind==='twig'?'log':'✋'));
      }
      const progress=remaining?1-remaining/patch.length:s.work/brookStrokes(j.i).length;
      const done=rules.ready(),steps=brookStrokes(j.i).length;
      buildPoint=done?stroke:j;
      if(j.id==='garden'){
        if(rules.shipment()){
          buildPoint=rules.shipment()==='fetch'?null:stroke;
          site.textContent='📦 → '+j.icon;return;
        }
        const obstacle=patch.find(n=>left(n) && rules.exposed(n));
        buildPoint=obstacle||stroke;
        site.innerHTML='<strong>'+j.icon+' '+j.label+'</strong><div>'+
          (remaining?pic('sickle')+' '+remaining:done?(rules.shipment()?pic('crate'):pic('hammer')):
           pic('log')+Math.min(s.wood,j.wood)+'/'+j.wood+' '+pic('stone')+Math.min(s.stone,j.stone)+'/'+j.stone)+'</div>';
        return;
      }
      const cost=(key,t)=>j[key]?'<span class="brookCost" style="--have:'+Math.min(100,s[key]*100/j[key])+'%">'+pic(t)+Math.min(s[key],j[key])+'/'+j[key]+'</span>':'';
      site.innerHTML='<strong>'+j.icon+' '+j.label+'</strong><div>'+(done?
        rules.shipment()?pic('crate')+' → '+j.icon:(stroke.edge?'👣 ':'')+(stroke.arrival?stroke.icon:pic('hammer'))+stroke.label+' · '+s.work+'/'+steps:
        (remaining?'<span>'+pic('sickle')+remaining+' kvar</span>':'')+cost('wood','log')+cost('stone','stone'))+'</div>'+
        (remaining||done?'<i class="brookProgress" style="--done:'+100*progress+'%" aria-hidden="true"></i>':'');
    }else if(!j&&s.shore.level<3){
      const a=s.shore,work=trade.shore.jobs(a,s.day),n=work[0];
      buildPoint=n;
      site.innerHTML='<strong>'+['Strandstuga','Veranda','Brygga'][a.level]+'</strong><div>'+
        (n.job==='salvage'?pic('axe')+work.length+' kvar':pic('hammer')+n.label+' · '+a.work+'/'+trade.shore.steps[a.level].length+
        (n.kit&&a.level?' '+pic('coin')+[0,6,10][a.level]:''))+'</div>';
    }
  }
  function pin(e,point,height,hide){
    if(hide||!point){e.hidden=true;return null;}
    const {x,z}=point,dx=x-p.x,dz=z-p.z,u=CURVE.u;
    if(dx*dx+dz*dz>126){e.hidden=true;return null;}
    pos.set(x,at(x,z)+height-u.strength.value*(u.side.value*dx*dx+dz*dz),z).project(cam);
    const cx=(pos.x+1)*innerWidth/2,cy=(1-pos.y)*innerHeight/2;
    e.hidden=pos.z>1||pos.z< -1||cx<0||cx>innerWidth||cy<54||cy>innerHeight-90;
    if(e.hidden)return null;
    const edge=Math.min(innerWidth/2,e.offsetWidth/2+6);
    const X=clamp(cx,edge,innerWidth-edge),Y=Math.max(68+e.offsetHeight,cy);
    e.style.transform='translate('+Math.round(X)+'px,'+Math.round(Y)+'px) translate(-50%,-100%)';
    return [X,Y];
  }
  function project(hide){
    if(!town.hidden){
      let nearest=null,best=Infinity;
      for(const h of homes){
        pin(flags[h.i],h,1.98,hide||h.tier===2);
        if(h.tier===2)continue;
        const d=Math.hypot(h.x-p.x,h.z-p.z);
        if(d<best){best=d;nearest=h;}
      }
      const aim=destination||nearest;
      let text='🏘️  '+homes.reduce((sum,h)=>sum+h.tier,0)+'/'+homes.length*2;
      if(aim){
        const i=(Math.round(Math.atan2(aim.x-p.x,p.z-aim.z)*4/Math.PI)+8)%8;
        text+='  '+(Math.hypot(aim.x-p.x,aim.z-p.z)<.82?'📍':['↑','↗','→','↘','↓','↙','←','↖'][i]);
      }
      if(town.textContent!==text)town.textContent=text;
    }
    if(expanded)options();
    const n=primary();
    leftovers.forEach((e,i)=>pin(e,lastFew[i],.78,hide||!s.pitched));
    pin(cue,n,.18,hide||!n||locked()||n.near||(!n.edge&&!n.trail&&s.pitched));
    const a=pin(site,buildPoint,1.49,hide||!!locked()),b=pin(stock,{x:35.5,z:1.5},1.34,hide||!s.storage);
    if(a&&b&&Math.abs(a[0]-b[0])<(site.offsetWidth+stock.offsetWidth)/2+4&&Math.abs(a[1]-b[1])<80){
      if(nearStore())site.hidden=true;else stock.hidden=true;
    }
    target.hidden=hide;
    courier.disabled=hide||!!locked();
    if(arrivedUntil>performance.now())pin(parcel,dog.g.position,1.05,hide);
    else parcel.hidden=true;
  }
  function direction(i){
    target.dataset.arrow=i<0?'':['↑','↗','→','↘','↓','↙','←','↖'][i];
  }
  function setAction(next,label,icon,hits){
    const t=next.arrival?next.icon:next.job==='build'&&next.i===3&&next.icon!=='🔨'?next.icon:rules.loose(next)?(next.mineral?'stone':'log'):({fetch:'crate',unload:'crate',build:'hammer',construct:'hammer',deposit:'crate',sell:'coin',harvest:'carrot',grain:'hay'})[next.job]||
      (next.kind==='grass'?'sickle':next.tool==='axe'?(s.stage>=7?'axe2':'axe'):next.tool==='pick'?'pick':
      next.kind==='stone'?'stone':next.kind==='twig'?'log':icon);
    cue.innerHTML=next.edge||next.trail?'👣':pic(t);
    action.innerHTML=pic(next.job==='collect'?campItems[next.type+4][2]:t)+'<span>'+label+'</span>'+(hits>1?'<small>×'+hits+'</small>':'');
  }
  return {arrived,draw,energy,project,direction,cue,target,courier,setAction,bag,dialog,town,menu,toggle,site,stock,deposit};
}
