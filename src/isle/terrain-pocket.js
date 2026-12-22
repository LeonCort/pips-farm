// First morning backpack. Stable slots double as number keys, even after
// pitching the tent. Empty slots are room to grow, never locked buttons.
const morningPocketPaper='<svg class="pocketPaper" preserveAspectRatio="none" viewBox="0 0 600 220" aria-hidden="true"><path fill="#fff9df" d="M3 107Q5 41 74 24Q292 -9 526 24Q595 36 597 108Q598 211 513 205Q304 179 87 205Q1 215 3 107Z"/></svg>';
function morningPocket(hud,button,tentIcon,choose,close,landing=false,days=false,travel=false,inclines=false,workshop=false,angling=false){
  const tools=days?['tent','blade','rod','shovel','can','axe','pick','seed','net']:landing?['tent','blade']:['tent','axe','pole','pick','shovel','can'];
  if(workshop)tools.push(...Object.keys(travelRecipes));
  else if(inclines)tools.push("incline");
  else if(travel)tools.push('pole','ladder');
  const keys=[...tools,...(workshop?['timber','granite']:[]),'wood','stone',...(days?['apple','fish','fossil','shell','bug','scrap']:[])];
  if(angling)keys.push('bait');
  const names={bait:'Fiskbete',blade:'Machete',tent:'Tält',axe:'Yxa',pole:'Stav',pick:'Hacka',shovel:'Spade',can:'Vattenkanna',wood:'Grenar',stone:'Stenar'};
  const handle='<path d="M10 45L38 15" stroke="#674229" stroke-width="9"/><path d="M10 45L38 15" stroke="#da9153" stroke-width="5"/>';
  const art={
    blade:'<path d="M17 33L42 6Q52 16 42 27L25 40Z" fill="#accdd0"/><path d="M26 35L41 23Q46 18 43 12" stroke="#f6fffe" stroke-width="4"/><path d="M6 45L17 32L25 40L12 52Z" fill="#ba6940"/><path d="M15 31L26 42" stroke="#ebac42" stroke-width="5"/>',
    axe:handle+'<path d="M27 8L35 4L51 20Q48 31 37 34L29 21L33 17Z" fill="#91b5bd"/><path d="M38 33Q48 30 51 20L47 16Q44 26 35 28Z" fill="#e1f3eb"/>',
    pole:'<path d="M7 48L48 7" stroke-width="8"/><path d="M7 48L48 7" stroke="#edb45f" stroke-width="4"/><path d="M11 44L15 40M39 16L43 12" stroke="#ee674a" stroke-width="7"/><path d="M6 29Q7 11 25 10M20 5L26 10L20 16" stroke="#28877c" stroke-width="4" fill="none"/>',
    pick:handle+'<path d="M10 7Q41 1 50 42L35 24L28 25L27 19Z" fill="#89adbb"/><path d="M18 9Q38 11 45 30" stroke="#e2f5ef" fill="none"/>',
    shovel:handle+'<path d="M6 50Q1 32 15 26L30 41Q25 54 6 50Z" fill="#a5c4c6"/><path d="M10 43L19 34" stroke="#668892"/><path d="M32 17Q31 10 40 4L51 15Q45 24 38 23Z" fill="#ef8551"/><path d="M39 15L41 11L45 15L41 17Z" fill="#fff6d8"/>',
    can:'<path d="M17 25Q-1 16 6 33Q8 38 18 39M18 21Q19 -1 33 12L37 22" fill="none" stroke-width="5"/><path d="M32 36L47 20L51 25L36 45Z" fill="#62c6b8"/><path d="M13 21Q23 17 38 21V45Q24 51 13 45Z" fill="#4ab7ad"/><path d="M19 26V41" stroke="#a2eee1" stroke-width="4"/><path d="M43 20L48 15L55 24L49 28Z" fill="#ffd06a"/>',
    ...islandFindArt
  };
  if(days){
    islandDayArt(art,names);
    if(angling)art.bait=art.bread;
    names.scrap='Ogräs och skräp';
    art.scrap='<path fill="#8fc957" d="M27 29Q5 29 6 6Q25 6 27 29M27 29Q26 6 46 8Q46 25 27 29"/><path fill="#f78452" d="M31 12L49 17L43 36L25 31Z"/><path fill="#ffe5ae" d="M5 25H51L45 48H11Z"/><path stroke="#b87738" stroke-width="4" d="M17 33L19 42M28 33V42M39 33L37 42"/>';
  }
  const fresh=days&&new URLSearchParams(location.search).get('ui')!=='previous';
  if(fresh)art.blade='<path d="M6 48Q9 32 4 22Q14 26 17 37Q18 19 29 13L24 45Z" fill="#99cc57"/><path d="M22 33Q50 28 45 4Q64 29 29 41Z" fill="#98cbd4"/><path d="M23 32L9 45Q6 51 14 53L30 40Z" fill="#e99a46"/><path d="M21 32L31 41" stroke="#ffd14f" stroke-width="4"/>';
  if(workshop){
    // A teal cutting mat, vise and wooden legs distinguish the bench from a held axe.
    art.bench='<path fill="#bb7137" d="M10 28H18V49H10ZM38 28H46V49H38Z"/><path fill="#ecaa54" d="M17 37H39V42H17Z"/><path fill="#f3b657" d="M4 23L11 12H45L52 23V31H4Z"/><path fill="#28b3a0" d="M4 23L11 12H45L52 23Z"/><path stroke="#baf7d5" stroke-width="2" d="M14 16H29M12 19H22"/><path fill="#ffdb7b" d="M35 6H42V17H35Z"/><path fill="#297c78" d="M9 24H23V34H9Z"/><circle fill="#ffda67" cx="16" cy="29" r="3.5"/>';
    names.timber='Stockar';names.granite='Granitbitar';
    art.timber='<g transform="rotate(-32 28 28)"><rect x="7" y="16" width="42" height="24" rx="8" fill="#ac6031"/><path stroke="#e19650" d="M17 21H40M14 30H30"/><ellipse cx="41" cy="28" rx="9" ry="12" fill="#ffda91"/><ellipse cx="41" cy="28" rx="4" ry="6" stroke="#b87741"/></g>';
    art.granite='<path fill="#7789a5" d="M4 35L13 16L32 10L47 20L52 38L34 47L12 44Z"/><path fill="#c6d9e7" d="M13 16L32 10L47 20L26 27Z"/><path fill="#98abc3" d="M26 27L34 47L12 44L4 35L13 16Z"/>';
  }
  if(travel){
    names.incline='Trappbyggsats';
    art.incline='<path fill="#d88342" d="M5 46V34H17V23H29V12H48V46Z"/><path stroke="#ffda86" stroke-width="6" d="M6 33H19M18 22H31M30 11H48"/><path stroke="#178f80" stroke-width="5" d="M39 14V44"/>';
    names.buildIncline='Bygg trappa';
    art.buildIncline=art.incline+'<circle cx="40" cy="39" r="14" fill="#14896d"/><path stroke="white" stroke-width="5" d="M33 39L38 44L47 34"/>';
  }
  if(days||travel){
    names.ladder='Stege';
    art.ladder='<g transform="rotate(32 28 28)" stroke-width="7"><path d="M17 7V49M39 7V49M17 15H39M17 28H39M17 41H39" stroke="#874526"/><path d="M17 7V49M39 7V49M17 15H39M17 28H39M17 41H39" stroke="#ffba59" stroke-width="4"/><path d="M17 9V13M39 9V13" stroke="#26a799"/></g>';
  }
  const icons={};
  for(const k in art)icons[k]='<svg viewBox="0 0 56 56" aria-hidden="true" fill="none" stroke="#61432f" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round">'+art[k]+'</svg>';
  if(days){
    for(const k of ['rod','can','net','shovel'])icons[k]=morningTierArt(k,0);
    icons.reelRod=morningTierArt('rod',1);icons.goldRod=morningTierArt('rod',2);
  }
  const shade=document.createElement('div');shade.className='pocketShade';shade.hidden=true;hud.appendChild(shade);
  shade.onclick=e=>{if(e.target===shade)close();};
  const panel=document.createElement('div');panel.className='pocketPanel';shade.appendChild(panel);
  panel.setAttribute('role','group');panel.setAttribute('aria-label','Ryggsäck');
  panel.innerHTML=morningPocketPaper;
  const grid=document.createElement('div');grid.className='pocketGrid';panel.appendChild(grid);
  const exit=button('Stäng ryggsäcken','✕','pocketClose',close);panel.appendChild(exit);
  let cursor=0,ring=[],dirty=true,width,height;
  const aim={x:0,y:0,face:.5};
  // Measure only on selection or resize, after layout has packed sparse slots.
  panel.onanimationend=()=>{dirty=true;};
  function target(key){
    if(key)point(keys.indexOf(key));
    if(shade.hidden)return aim;
    if(!dirty&&width===innerWidth&&height===innerHeight)return aim;
    dirty=false;width=innerWidth;height=innerHeight;
    const rect=panel.getBoundingClientRect(),slot=cells[cursor].getBoundingClientRect();
    aim.face=ring.length?(rect.top+rect.height*.44)/height:Math.min(.78,rect.bottom/height+.145);
    const dx=slot.left+slot.width/2-width/2,dy=slot.top+slot.height/2-height*aim.face;
    const span=Math.max(100,Math.hypot(dx,dy));
    aim.x=ring.length?.69*dx/span:.72*Math.tanh(dx/115);aim.y=.49*dy/span;
    return aim;
  }
  const cells=[];
  function point(i){
    cells[cursor].classList.remove('pocketCursor');
    dirty=true;cursor=i;
    if(!fresh||!slots[i]?.hidden)cells[i].classList.add('pocketCursor');
  }
  if(days)panel.classList.add('dayPack');
  const slots=Array.from({length:travel?keys.length:days?18:12},(_,i)=>{
    const k=keys[i],slot=document.createElement('div');grid.appendChild(slot);
    slot.className='pocketCell';cells.push(slot);
    if(!k){if(fresh)slot.style.order=2;return null;}
    const item=button(names[k],'','pocketItem',()=>choose(k));slot.appendChild(item);
    item.disabled=!tools.includes(k)&&k!=='bait';
    if(k==='bait')item.dataset.item=k;
    item.onfocus=item.onpointerenter=()=>point(i);
    return item;
  });
  function navigate(k){
    if(k==='enter'||k==='e'){
      if(document.activeElement===exit){close();return true;}
      const item=slots[cursor];
      if(item&&!item.hidden&&!item.disabled)choose(keys[cursor]);
      return true;
    }
    // Read the displayed row width, including after rotating a tablet.
    const cols=Number(getComputedStyle(grid).getPropertyValue('--cols'))||6;
    const step={arrowleft:-1,a:-1,arrowright:1,d:1,arrowup:-cols,w:-cols,arrowdown:cols,s:cols}[k];
    if(!step)return false;
    if(ring.length)point(ring[(ring.indexOf(cursor)+Math.sign(step)+ring.length)%ring.length]);
    else if(fresh){
      // A sparse bag should take one press to cross a row of empty pockets.
      const live=slots.map((b,i)=>b&&!b.hidden&&!b.disabled?i:-1).filter(i=>i>=0);
      if(!live.length)return true;
      const column=live.filter((i,j)=>j%cols===live.indexOf(cursor)%cols);
      const list=Math.abs(step)>1&&column.length>1?column:live;
      point(list[(list.indexOf(cursor)+Math.sign(step)+list.length)%list.length]);
    }else point((cursor+step+cells.length)%cells.length);
    const item=slots[cursor];
    if(item&&!item.hidden&&!item.disabled)item.focus({preventScroll:true});
    else grid.focus({preventScroll:true});
    return true;
  }
  grid.tabIndex=-1;
  function show(owned,active,bag,colour,needed,quick=false,bait=0){
    ring=quick?tools.map((k,i)=>owned.has(k)?i:-1).filter(i=>i>=0):[];
    if(quick&&angling&&bait)ring.push(keys.indexOf('bait'));
    if(ring.length<2)ring=[];
    shade.classList.toggle('wheel',!!ring.length);
    cells.forEach((cell,i)=>{
      const j=ring.indexOf(i);
      cell.hidden=!!ring.length&&j<0;
      if(j<0)return;
      const a=j*2*Math.PI/ring.length;
      cell.style.setProperty('--across',Math.sin(a));
      cell.style.setProperty('--down',-Math.cos(a));
    });
    icons.tent=tentIcon(colour);
    shade.hidden=false;
    keys.forEach((k,i)=>{
      const item=slots[i],count=k==='bait'?bait:bag[k]||0;
      item.hidden=!owned.has(k)&&!count;
      // Pack visible items to the left while retaining their permanent number bindings.
      if(fresh)cells[i].style.order=item.hidden?2:1;
      if(item.hidden)return;
      // The guide is clickable, but only tools have number shortcuts.
      if(tools.includes(k))item.dataset.number=i+1;
      item.innerHTML=icons[k]+(fresh&&tools.includes(k)&&i<9?'<span class="toolKey" aria-hidden="true">'+(i+1)+'</span>':'')+(count?'<b>'+count+'</b>':'');
      item.setAttribute('aria-label',names[k]+(count?' '+count:''));
      item.classList.toggle('pocketHint',k===needed);
      if(!item.disabled)item.setAttribute('aria-pressed',String(k===active));
    });
    const start=keys.indexOf(needed||active);
    point(start>=0&&(owned.has(keys[start])||keys[start]==='bait'&&bait)?start:Math.max(0,keys.findIndex(k=>owned.has(k))));
    if(fresh)(slots[cursor]?.hidden?exit:slots[cursor]).focus?.({preventScroll:true});
  }
  // Reuse the backpack layout and artwork without moving keyboard focus
  // into the hidden outdoor HUD or changing the equipped tool.
  function saleGrid(owned,bag){
    const copy=panel.cloneNode(true);
    copy.querySelector('.pocketClose').remove();
    const items={};
    copy.querySelectorAll('.pocketCell').forEach((cell,i)=>{
      const k=keys[i],b=cell.querySelector('button');
      cell.hidden=false;cell.classList.remove('pocketCursor');
      if(!b)return;
      b.hidden=!owned.has(k)&&!bag[k];
      cell.style.order=b.hidden?2:1;
      b.removeAttribute('aria-pressed');b.removeAttribute('data-number');
      b.className='pocketItem';b.disabled=true;
      b.innerHTML=(icons[k]||'')+(bag[k]?'<b>'+bag[k]+'</b>':'');
      b.setAttribute('aria-label',names[k]);items[k]=b;
    });
    return {copy,items};
  }
  return {panel,tools,icons,names,slots,fishSlot:slots[keys.indexOf('fish')],saleGrid,show,navigate,target,get cursor(){return cursor;},hide(){shade.hidden=true;}};
}

// A small, optional tool lesson on the far bank. It never advances the story.
function morningBed(plan,place,craft,stones,v,arm){
  const pos=[plan.chest[0]+2.75,plan.chest[1]+.4];
  const rock=place(stones(),pos);rock.scale.setScalar(1.95);
  const earth=place(craft((add,oval)=>{
    oval(0,0,0,.68,.115,.54,'#986039','soil');
    for(let i=0;i<5;i++)oval(.4*Math.cos(i*2),.08,.32*Math.sin(i*2),.14,.065,.13,'#b5794e','soil');
  }),pos);
  const flowers=place(craft((add,oval,limb)=>{
    for(const [x,z,h] of [[-.31,.05,.38],[.03,-.21,.56],[.28,.13,.43]]){
      limb(v(x,0,z),v(x,h,z),.023,.018,'#578743','leaf');
      oval(x+.08,.18,z,.13,.04,.055,'#7eb441','leaf');
      for(let j=0;j<6;j++)oval(x+.094*Math.sin(j*1.047),h,z+.094*Math.cos(j*1.047),.076,.05,.078,'#fff5cf','petal');
      oval(x,h+.035,z,.073,.06,.073,'#ffb22e','petal');
    }
  }),pos);
  const can=craft((add,oval,limb)=>{
    add(cyl(.145,.155,.235,12).translate(0,-.224,0),'#52b5ac','metal');
    add(new T.TorusGeometry(.117,.022,6,14).rotateY(1.57).translate(0,-.111,0),'#377972','metal');
    limb(v(0,-.27,.09),v(0,-.12,.39),.057,.029,'#59bcb3','metal');
    limb(v(0,-.12,.39),v(0,-.10,.44),.034,.062,'#ffc056','brass');
  });
  const drops=place(craft((add,oval)=>{
    for(let i=0;i<9;i++)oval(.1*Math.sin(i*4),.15+i*.045,.085*Math.cos(i*5),.03,.05,.03,'#83deff','glaze');
  }),pos);
  if(arm)arm.g.add(TOOL.pick,TOOL.shovel,can);
  let step=0;
  earth.visible=flowers.visible=rock.visible=drops.visible=can.visible=false;
  const stages=['pick','shovel','can'];
  function pose(b,u){
    if(b.id==='can'){
      const pour=smooth(.08,.31,u)*(1-smooth(.71,.95,u));
      if(arm&&PIP2.refs?.active){
        arm.bend(-.7,-1.23,-1.11);
        strideGrip(arm,can,-.7,-1.23,-1.11,.8*pour,0,0,0);
      }
      drops.visible=pour>.66;drops.position.y=earth.position.y+.12*(1-(u*9%1));
      flowers.scale.setScalar(.32+.68*smooth(.4,.96,u));
    }
    if(b.id==='pick')rock.scale.setScalar(1.95*(1-smooth(.69,.94,u)));
    if(b.id==='shovel'){
      flowers.visible=u>.63;flowers.scale.setScalar(.32*smooth(.63,.97,u));
    }
  }
  return {pos,pose,can,get tool(){return stages[step];},open(){rock.visible=true;},
    finish(){
      step++;rock.visible=false;earth.visible=true;
      drops.visible=can.visible=TOOL.pick.visible=TOOL.shovel.visible=false;
      flowers.visible=step>=2;flowers.scale.setScalar(step===3?1:.32);
    }};
}
