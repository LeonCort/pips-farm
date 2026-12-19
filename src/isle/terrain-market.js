// Indoor play for the First Morning camp: Pip's tent, the neighbours' tents and
// the mayor's canvas workshop (docs/FIRST-HOUR.md). Everything on screen is a
// picture with counts. Swedish lives only in aria-labels, as the Voices
// section asks: "No visible prose, no required audio."
//
// One live rig changes scenes with Pip. Cloning the group can leave the
// skinned coat bound to the outdoor skeleton while the face walks indoors.
//
// Read from the outdoor game (never written here): wallet.supper (bed opens
// after the meal), wallet.cleared (boulder gone, room for the lamp display)
// and wallet.lesson (1-4, the rod bench opens at 2). Written here:
// wallet.coins and wallet.goldRod. exportState/restoreState carry purchases,
// furniture and upgrades for the landing save.
function islandMarket({craft,hud,bar,wallet,pack,stage,dawn,people,gear,bag,owned,complete,equip,mail}){
  const panel=document.createElement('div');
  panel.className='tentRoom';panel.hidden=true;panel.setAttribute('lang','sv');document.body.appendChild(panel);
  const rack=document.createElement('div'),flash=document.createElement('p'),nav=document.createElement('div');
  panel.appendChild(rack);panel.appendChild(flash);panel.appendChild(nav);
  flash.className='tentFlash';flash.hidden=true;flash.setAttribute('role','status');
  nav.setAttribute('role','toolbar');
  const rooms={},keys=new Set(),furniture=new Map(),goods=new Set(['bed']);
  // Plant and stool are plain goods. The lamp and the golden rod come bundled
  // with a display that changes the workshop: one picture, one price.
  const shop={plant:['Blomkruka',8],stool:['Pall',12],light:['Lampmonter med golvlampa',20],goldRod:['Fiskemonter med guldspö, snabbare napp',32]};
  const recipes={rod:{wood:2},net:{wood:1,stone:1}};
  const titles={bed:'Fältsäng',plant:'Blomkruka',stool:'Pall',light:'Golvlampa'};
  let room,visit,dialog,edit,visitor,pointer,target,clock=0,last='',current,flashTime=0;
  const pos=pip.position;

  // Local pictures in the backpack's ink style, for controls the pack has no art for.
  const svg=inner=>'<svg viewBox="0 0 56 56" aria-hidden="true" fill="none" stroke="#61432f" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round">'+inner+'</svg>';
  const arrow='<path d="M10 28H44M30 13L45 28L30 43" stroke-width="7"/>';
  const art={
    host:'<circle cx="13" cy="17" r="8" fill="#a8693d"/><circle cx="43" cy="17" r="8" fill="#a8693d"/><circle cx="28" cy="31" r="21" fill="#c58550"/><ellipse cx="28" cy="38" rx="11" ry="8" fill="#ffe6b8"/><path d="M24 35H32L28 39Z" fill="#61432f"/><circle cx="19" cy="27" r="2" fill="#61432f"/><circle cx="37" cy="27" r="2" fill="#61432f"/><path d="M14 13H42L38 3H18Z" fill="#2c877b"/>',
    west:'<path d="M17 26Q6 0 16 3Q26 6 25 24M31 24Q30 6 40 3Q50 0 39 26" fill="#fff0dc"/><path d="M17 20Q13 9 17 8M39 20Q43 9 39 8" stroke="#f49a9a" stroke-width="4"/><ellipse cx="28" cy="36" rx="19" ry="16" fill="#fff0dc"/><circle cx="20" cy="33" r="2" fill="#61432f"/><circle cx="36" cy="33" r="2" fill="#61432f"/><path d="M25 39H31L28 42Z" fill="#f49a9a"/>',
    east:'<circle cx="26" cy="27" r="20" fill="#ffd95e"/><path d="M26 7Q28 1 34 3" stroke-width="4"/><path d="M34 30Q54 26 53 35Q48 43 34 39Z" fill="#f58a35"/><circle cx="22" cy="23" r="2.4" fill="#61432f"/>',
    talk:'<path d="M6 10H50V38H27L15 50V38H6Z" fill="#fff6d2"/><circle cx="18" cy="24" r="3" fill="#61432f"/><circle cx="28" cy="24" r="3" fill="#61432f"/><circle cx="38" cy="24" r="3" fill="#61432f"/>',
    bench:'<path d="M12 46L36 20" stroke="#674229" stroke-width="9"/><path d="M12 46L36 20" stroke="#da9153" stroke-width="5"/><path d="M26 10L40 4L52 18L44 30Z" fill="#91b5bd"/>',
    stall:'<path d="M6 22L11 6H45L50 22Z" fill="#e8674a"/><path d="M19 6L17 22M28 6V22M37 6L39 22" stroke="#fff6d2" stroke-width="4"/><path d="M10 22V50H46V22" fill="#fff0c9"/><circle cx="28" cy="36" r="9" fill="#ffdc61"/><path d="M23 39Q22 31 33 31Q32 41 23 39Z" fill="#f4a323"/>',
    lens:'<circle cx="23" cy="22" r="15" fill="#c9eef0"/><path d="M34 33L49 49" stroke-width="8"/><path d="M15 20Q17 13 24 12" stroke="#ffffff" stroke-width="4"/>',
    furnish:'<path d="M17 21H39V37H17Z" fill="#60c5aa"/><path d="M28 4V14M23 9L28 4L33 9M28 52V42M23 47L28 52L33 47M4 29H12M8 24L4 29L8 34M52 29H44M48 24L52 29L48 34" stroke-width="4"/>',
    put:'<path d="M28 5V34M17 24L28 35L39 24" stroke-width="7"/><path d="M8 48H48" stroke-width="7" stroke="#2c877b"/>',
    left:'<g transform="rotate(180 28 28)">'+arrow+'</g>',up:'<g transform="rotate(-90 28 28)">'+arrow+'</g>',
    down:'<g transform="rotate(90 28 28)">'+arrow+'</g>',right:arrow,
    turn:'<path d="M44 30A16 16 0 1 1 33 13" stroke-width="7"/><path d="M27 4L38 13L28 22" stroke-width="6"/>',
    ok:'<path d="M9 30L22 43L47 13" stroke="#23806f" stroke-width="9"/>',
    no:'<path d="M13 13L43 43M43 13L13 43" stroke="#c5523a" stroke-width="8"/>',
    shelf:'<path d="M7 50V8H49V50M7 22H49M7 36H49" stroke-width="5" stroke="#98532f"/>',
    lock:'<path d="M17 25V17A11 11 0 0 1 39 17V25" stroke-width="6"/><path d="M11 25H45V50H11Z" fill="#f0ad43"/><circle cx="28" cy="37" r="4" fill="#61432f"/>',
    book:'<path d="M28 14Q16 6 5 10V44Q16 40 28 48Q40 40 51 44V10Q40 6 28 14Z" fill="#fff6d2"/><path d="M28 14V48M12 20Q18 19 22 22M12 29Q18 28 22 31M34 22Q38 19 44 20M34 31Q38 28 44 29"/>',
    spoon:'<ellipse cx="38" cy="16" rx="11" ry="13" transform="rotate(40 38 16)" fill="#e6f1f1"/><path d="M30 25L8 49" stroke-width="7" stroke="#a9bcc0"/><path d="M35 10Q41 8 44 13" stroke="#ffffff" stroke-width="3"/>',
    pack:'<path d="M12 22Q12 10 28 10Q44 10 44 22V46Q28 52 12 46Z" fill="#e8674a"/><path d="M20 12Q20 3 28 3Q36 3 36 12" stroke-width="5"/><path d="M18 30H38V42H18Z" fill="#ffdc61"/>',
    fast:'<path d="M6 16H24M3 28H20M6 40H24" stroke-width="5" stroke="#2c877b"/><path d="M26 28Q34 14 46 24L53 19V37L46 32Q34 42 26 28Z" fill="#50bec7"/>'
  };
  const icon=k=>pack.icons[k]||(art[k]?svg(art[k]):'');
  const face=owner=>owner==='pip'?icon('door'):icon(owner||'mail');
  const then='<span class="tentThen">'+svg(arrow)+'</span>';
  const names=k=>titles[k]||pack.names[k]||k;
  const coins=n=>icon('coin')+'<b>'+n+'</b>';
  // Opus sets wallet.lesson (4 = ordinary days). Older saves fall back on the calendar.
  const lesson=()=>wallet.lesson??(wallet.day>1?4:1);
  const rested=()=>!!wallet.supper||stage()?.id==='rest';

  function clear(el){while(el.firstChild)el.removeChild(el.firstChild);el.innerHTML='';}
  function button(parent,html,click,label){
    const b=document.createElement('button');parent.appendChild(b);
    b.type='button';b.disabled=false;b.innerHTML=html;b.onclick=click;
    if(label)b.setAttribute('aria-label',label);
    return b;
  }
  function close(){
    clear(rack);rack.removeAttribute('role');rack.removeAttribute('aria-label');
    dialog=null;last='';nav.hidden=false;
  }
  function menu(label){
    close();keys.clear();pointer=target=null;nav.hidden=true;
    rack.setAttribute('role','dialog');rack.setAttribute('aria-label',label);
    dialog={};
  }
  function strip(html,cls='tentStrip'){
    const row=document.createElement('div');row.className=cls;row.innerHTML=html;
    row.setAttribute('aria-hidden','true');rack.appendChild(row);return row;
  }
  // A picture card with one tick. The label is what a screen reader hears.
  function note(html,label){
    menu(label);strip(html,'tentStrip tentCard');
    button(rack,icon('ok'),close,'Okej').className='tentOk campSelected';
    dialog.ok=close;
  }
  // A passing badge for results that must never block walking or the exit.
  function toast(html,label){
    flash.innerHTML=html+'<span class="tentSr">'+label+'</span>';
    flash.hidden=false;flashTime=2.6;
  }
  // The current goal as pictures: who to see, or what to gather with which tool.
  function lead(job){
    if(!job||job.id==='rest')return icon('bed')+then+icon('rest');
    if(job.id==='pitch')return icon('tent')+then+face(job.owner);
    if(job.cost){
      const need=Object.entries(job.cost).map(([k,n])=>'<span class="tentCount">'+icon(k)+'<b>'+
        (bag[k]==null?n:Math.min(bag[k],n)+'/'+n)+'</b></span>').join('');
      return (job.tool?icon(job.tool)+then:'')+need;
    }
    return job.actor?face(job.actor)+icon('talk'):icon('door');
  }
  function speak(){
    const job=stage();
    if(job?.actor!=='host'){
      note(face('host')+then+lead(job),job?.tip||'Vilken dag! Titta gärna på våra fynd.');return;
    }
    menu('Borgmästaren');
    const next=()=>{
      if(dialog.writer.finish())return;
      close();complete(job);
      if(job.reward&&owned.has(job.reward))
        note(icon(job.reward)+then+icon('pack'),pack.names[job.reward]+' ligger i ryggsäcken!');
    };
    const card=button(rack,'',next);
    dialog.writer=morningCard(card,dayCard(job),icon,pack.names);
    dialog.ok=next;
  }
  // Mail shows the neighbour's portrait and favourite thing, or the current goal.
  function letter(owner){
    const sent=mail(owner),text=typeof sent==='string'?sent:sent?.label||'Brev';
    const pictures=sent?.html||(owner==='west'?face('west')+icon('book'):owner==='east'?face('east')+icon('spoon'):
      owner==='pip'&&!furniture.has('bed')?icon('bed')+icon('turn')+then+icon('put'):lead(stage()));
    note('<span class="tentStamp">'+icon('mail')+'</span>'+pictures,text);
  }
  function finds(){
    const kinds=['fish','fossil','bug','shell'],count=k=>wallet.found?.[k]||0;
    note(icon('lens')+kinds.map(k=>'<span class="tentCount">'+icon(k)+'<b>'+count(k)+'</b></span>').join(''),
      'Fynd på ön: '+kinds.map(k=>count(k)+' '+pack.names[k]).join(', '));
  }
  function blocked(k){
    return k==='light'&&!wallet.cleared?'rock':k==='goldRod'&&!goods.has('light')?'light':null;
  }
  function buy(k){
    if(visit?.owner!=='host'||!shop[k]||goods.has(k)||blocked(k)||wallet.coins<shop[k][1])return;
    wallet.coins-=shop[k][1];goods.add(k);
    if(k==='goldRod')wallet.goldRod=true;
    showcase();brookSound('basket');
    if(k==='goldRod')note(icon('goldRod')+then+icon('fast'),'Fiskemontern är på plats. Nu nappar fisken snabbare!');
    else note((k==='light'?icon('shelf'):'')+icon(k)+then+icon('door'),
      k==='light'?'Lampmontern lyser i verkstaden. Din golvlampa väntar i ditt tält!':'Din nya möbel väntar i ditt tält!');
  }
  function craftTool(k){
    const cost=recipes[k];
    if(visit?.owner!=='host'||!cost||owned.has(k)||k==='rod'&&lesson()<2)return;
    if(!Object.entries(cost).every(([item,num])=>bag[item]>=num))return;
    for(const [item,num] of Object.entries(cost))bag[item]-=num;
    equip(k);brookSound('morning');
    note(Object.keys(cost).map(icon).join('')+then+icon(k),pack.names[k]+' är klar!');
  }
  function store(mode){
    const build=mode==='craft',home=mode==='home';
    menu(home?'Möblera':build?'Verkstaden':'Öboden, du har '+wallet.coins+' mynt');
    strip(home?icon('furnish'):build?icon('bench')+['wood','stone'].map(k=>'<span class="tentCount">'+icon(k)+'<b>'+(bag[k]||0)+'</b></span>').join(''):
      icon('stall')+'<span class="tentCount tentPurse">'+coins(wallet.coins)+'</span>','tentStrip tentHead');
    const grid=document.createElement('section');rack.appendChild(grid);
    const buttons=[],rows=[];
    let first=-1,row=null;
    for(const k of home?goods:Object.keys(build?recipes:shop)){
      if(home&&k==='goldRod')continue;
      let html=icon(k),info,label=names(k),off=false;
      if(home){
        const placed=furniture.has(k);
        info=icon(placed?'furnish':'put');label+=placed?', flytta':', placera';
      }else if(build){
        const cost=Object.entries(recipes[k]);
        if(owned.has(k)){info=icon('ok');label+=', klar';off=true;}
        else if(k==='rod'&&lesson()<2){info=face('host')+icon('talk');label+=', fråga borgmästaren först';off=true;}
        else{
          info=cost.map(([item,num])=>icon(item)+'<b>'+Math.min(bag[item]||0,num)+'/'+num+'</b>').join('');
          label+=', '+cost.map(([item,num])=>(bag[item]||0)+' av '+num+' '+pack.names[item]).join(', ');
          off=cost.some(([item,num])=>!(bag[item]>=num));
          if(!off&&stage()?.tool===k)first=buttons.length;
        }
      }else{
        const [title,price]=shop[k],wait=blocked(k);
        label=title;
        if(k==='light'||k==='goldRod')html='<span class="tentPair">'+icon('shelf')+icon(k)+'</span>';
        if(goods.has(k)){info=icon('ok');label+=', köpt';off=true;}
        else if(wait){
          info=icon('lock')+icon(wait)+(wait==='rock'?icon('pick'):'');off=true;
          label+=wait==='rock'?', röj stenblocket först':', köp lampmontern först';
        }else if(wallet.coins<price){info=coins(wallet.coins+'/'+price);label+=', du har '+wallet.coins+' av '+price+' mynt';off=true;}
        else{info=coins(price);label+=', '+price+' mynt';}
      }
      const tile=button(grid,html+'<small>'+info+'</small>',()=>home?decorate(k):build?craftTool(k):buy(k),label);
      tile.disabled=off;
      // Bundles span the grid. Track rows so the arrow keys follow the picture layout.
      if(!build&&!home&&(k==='light'||k==='goldRod')){tile.classList.add('tentWide');rows.push([buttons.length]);row=null;}
      else{if(!row||row.length===2)rows.push(row=[]);row.push(buttons.length);}
      buttons.push(tile);
    }
    rows.push([buttons.length]);
    buttons.push(button(rack,icon('no'),close,'Stäng'));
    buttons.at(-1).className='tentOk';
    let index=first>=0?first:buttons.findIndex(b=>!b.disabled);
    const highlight=()=>{
      buttons.forEach((b,i)=>b.classList.toggle('campSelected',i===index));
      buttons[index].scrollIntoView?.({block:'nearest'});
    };
    dialog.move=step=>{
      if(Math.abs(step)===1)index=(index+step+buttons.length)%buttons.length;
      else{
        const r=rows.findIndex(list=>list.includes(index)),col=rows[r].indexOf(index);
        const line=rows[(r+Math.sign(step)+rows.length)%rows.length];
        index=line[Math.min(col,line.length-1)];
      }
      highlight();
    };
    dialog.ok=()=>buttons[index].click();
    highlight();
  }
  function size(o){
    const long=o.key==='bed';
    o.a=long?(o.turn%2?1.06:.59):.36;o.b=long?(o.turn%2?.59:1.06):.36;
  }
  function resize(o,constrain=false,box=room){
    size(o);
    if(constrain){
      const limitX=box.w-o.a-.22,limitZ=box.d-o.b-.09;
      o.x=clamp(o.x,-limitX,limitX);o.z=clamp(o.z,-limitZ,limitZ);
    }
    o.mesh.rotation.y=o.turn*Math.PI/2;
    o.mesh.position.set(o.x,0,o.z);
  }
  const overlap=(x,z,a,b,o)=>Math.abs(x-o.x)<a+o.a&&Math.abs(z-o.z)<b+o.b;
  function valid(o){
    return Math.abs(o.x)+o.a<room.w-.21&&Math.abs(o.z)+o.b<room.d-.08&&
      !(o.z+o.b>room.d-1.6&&Math.abs(o.x)<.95+o.a)&&
      !overlap(pos.x,pos.z,.25,.25,o)&&!room.obstacles.some(b=>overlap(o.x,o.z,o.a,o.b,b));
  }
  function decorate(k){
    if(visit?.owner!=='pip'||visit.tour||!goods.has(k)||k==='goldRod'||edit)return;
    close();keys.clear();pointer=target=null;
    const old=furniture.get(k);
    if(old){room.obstacles.splice(room.obstacles.indexOf(old),1);old.mesh.visible=false;}
    edit={key:k,x:old?.x??(k==='bed'?-.875:-1.5),z:old?.z??-1.125,turn:old?.turn||0,mesh:campFurnishing(craft,k)};
    room.scene.add(edit.mesh);
    for(const o of edit.mesh.children)if(o.material){
      o.material=o.material.clone();o.material.transparent=true;o.material.opacity=.72;
    }
    adjust();
  }
  function adjust(dx=0,dz=0,spin=0){
    edit.turn=(edit.turn+spin)%4;
    edit.x+=dx;edit.z+=dz;
    resize(edit,true);last='';
    // The ghost fades where it cannot stand, matching the greyed tick.
    const fits=valid(edit);
    for(const o of edit.mesh.children)if(o.material)o.material.opacity=fits?.76:.36;
  }
  function settle(entry,box){
    box.scene.add(entry.mesh);box.obstacles.push(entry);
    if(entry.key==='light'){
      const i=box.obstacles.findIndex(o=>o.portable);
      if(i>=0)box.obstacles.splice(i,1);
    }
  }
  function confirm(cancel=false){
    if(!edit||!cancel&&!valid(edit))return;
    const old=furniture.get(edit.key);
    if(cancel&&old){old.mesh.visible=true;room.obstacles.push(old);}
    if(!cancel){
      if(old)room.scene.remove(old.mesh);
      const entry={...edit,mesh:campFurnishing(craft,edit.key)};
      resize(entry);settle(entry,room);furniture.set(edit.key,entry);
      brookSound('fabric');
      toast(icon(edit.key)+icon('ok'),edit.key==='bed'?'Sängen står på plats!':names(edit.key)+' står på plats!');
    }
    room.scene.remove(edit.mesh);edit=null;last='';
  }
  function sleep(){
    if(visit?.owner!=='pip'||visit.tour||!rested()||!furniture.has('bed')||dialog||edit)return;
    visit.phase='settle';visit.time=0;visit.from=pos.clone();nav.hidden=true;
  }
  // Workshop displays. An empty stand shows the room the clearing made, and
  // the next one appears as soon as the lamps are in. Stock means bought.
  const spots={goods:[1.6,2.5,0],light:[-1.6,2.5,0],goldRod:[2.78,-.77,0]};
  function showcase(){
    const hall=rooms.host;
    if(!hall)return;
    const shows=hall.displays??={};
    const want={goods:true,light:!!wallet.cleared||goods.has('light'),goldRod:goods.has('light')||goods.has('goldRod')};
    for(const k of Object.keys(spots)){
      let d=shows[k];
      if(want[k]&&!d){
        const [x,z,yaw]=spots[k];
        d=shows[k]=campDisplay(craft,k);
        d.g.position.set(x,0,z);d.g.rotation.y=yaw;
        d.block={x,z,a:yaw?d.b:d.a,b:yaw?d.a:d.b,action:2,height:d.height};
        if(k==='goods')d.samples=[['plant',-.36,.54,-.12],['stool',.34,.26,.06]].map(([key,sx,sy,sz])=>{
          const mesh=campFurnishing(craft,key);
          mesh.position.set(sx,sy,sz);mesh.scale.setScalar(.82);d.g.add(mesh);return {key,mesh};
        });
      }
      if(!d)continue;
      const shown=!!want[k];
      if(shown!==!!d.on){
        d.on=shown;
        if(shown){
          hall.scene.add(d.g);hall.obstacles.push(d.block);
          // A stand never traps Pip: step him clear toward the middle of the floor.
          if(visit?.owner==='host'&&overlap(pos.x,pos.z,.25,.25,d.block))
            pos.x=d.block.x-Math.sign(d.block.x||1)*(d.block.a+.27);
        }else{
          hall.scene.remove(d.g);hall.obstacles.splice(hall.obstacles.indexOf(d.block),1);
        }
      }
      if(d.stock)d.stock.visible=goods.has(k);
      for(const s of d.samples||[])s.mesh.visible=!goods.has(s.key);
    }
  }
  function options(){
    if(dialog||visit.phase!=='inside')return;
    const owner=visit.owner,job=stage();
    const choices=[];
    const add=(id,html,label,fn,cls='')=>choices.push({id,html,label,fn,cls});
    if(visit.tour){
      const cast={pip:'Pip',host:'Borgmästaren',west:'Rut',east:'Tage'};
      for(const key of Object.keys(cast))if(key!==owner)add(key,face(key),cast[key],()=>{leave();tour(key);});
    }else if(edit){
      const fits=valid(edit);
      add('left',icon('left'),'Flytta åt vänster',()=>adjust(-.25));add('up',icon('up'),'Flytta bakåt',()=>adjust(0,-.25));
      add('down',icon('down'),'Flytta framåt',()=>adjust(0,.25));add('right',icon('right'),'Flytta åt höger',()=>adjust(.25));
      add('turn',icon('turn'),'Vrid ett kvarts varv',()=>adjust(0,0,1));
      add('ok'+fits,icon('ok'),fits?'Placera här':'Får inte plats här, flytta lite',()=>confirm(),fits?'tentYes':'tentBad');
      add('no',icon('no'),'Avbryt',()=>confirm(true));
    }else if(owner==='host'){
      add('talk',icon('talk'),'Prata med borgmästaren',speak);add('craft',icon('bench'),'Tillverka verktyg',()=>store('craft'));
      add('shop',icon('stall'),'Öboden',()=>store('shop'));add('finds',icon('lens'),'Fynd på ön',finds);
    }else if(owner==='pip'){
      if(rested()&&furniture.has('bed'))add('sleep',icon('rest'),'Sov till nästa morgon',sleep);
      if(furniture.has('bed'))add('home',icon('furnish'),'Möblera',()=>store('home'));
      else add('bed',icon('bed')+icon('put'),'Placera fältsäng',()=>decorate('bed'));
    }
    if(!edit&&!visit.tour)add('mail',icon('mail'),'Läs brev',()=>letter(owner));
    const by=id=>choices.find(c=>c.id===id);
    // One pictured lead at once: the next useful thing in this room.
    const needs=['rod','net'].includes(job?.tool)&&!owned.has(job.tool)&&(job.tool!=='rod'||lesson()>=2);
    current=edit?choices[5]:by('bed')||by('sleep')||(owner==='host'&&(needs?by('craft'):job?.actor==='host'?by('talk'):null))||choices[0];
    const state=choices.map(c=>c.id).join()+'|'+current?.id;
    if(state===last)return;
    last=state;clear(nav);
    nav.className=edit?'tentEdit':'sill';
    nav.setAttribute('aria-label',edit?'Placera '+names(edit.key):'Val');
    for(const c of choices){
      const b=button(nav,c.html,c.fn,c.label);
      b.className=(c.cls+(c===current&&!visit.tour?' tentLead':'')).trim();
    }
  }
  // Optional practice tour. Borrow live actors, without advancing the story,
  // granting furniture or changing anyone's outdoor position.
  function tour(owner){
    enter({owner,pos:[pos.x,pos.z],tour:true});
    if(owner==='pip'&&!furniture.has('bed')){
      const bed=visit.sample={key:'bed',mesh:campFurnishing(craft,'bed'),x:-.875,z:-1.125,turn:1};
      resize(bed);room.scene.add(bed.mesh);room.obstacles.push(bed);
    }
  }
  function enter(n){
    if(visit)return;
    const owner=n.owner;
    room=rooms[owner]??=campCanvas(craft,owner);
    if(owner==='pip'&&!room.furnished){
      // Restored furniture waits here until the room first exists.
      room.furnished=true;
      for(const entry of furniture.values())settle(entry,room);
    }
    if(owner!=='pip'){
      const g=people[owner];
      visitor={g,visible:g.visible,parent:g.parent,pos:g.position.clone(),yaw:g.rotation.y};
      room.scene.add(g);g.visible=true;g.position.set(room.resident[0],.03,room.resident[1]);g.rotation.y=0;
      if(owner!=='host'&&!room.bed){
        room.bed={key:'bed',mesh:campFurnishing(craft,'bed'),x:-1.38,z:-1.125,turn:0};
        resize(room.bed);room.scene.add(room.bed.mesh);room.obstacles.push(room.bed);
      }
    }
    visit={owner,tour:n.tour,phase:'inside',time:0,parent:pip.parent,out:pos.clone(),x:n.pos[0],z:n.pos[1],entry:true};
    for(const tool of Object.values(gear))tool.visible=false;
    room.resetView();room.scene.add(pip);pos.set(0,.04,room.d+room.porch.exit);pip.rotation.set(0,Math.PI,0);
    if(owner==='host')showcase();
    panel.setAttribute('aria-label',{pip:'Ditt tält',host:'Verkstaden',west:'Ruts tält',east:'Tages tält'}[owner]);
    panel.hidden=false;hud.hidden=bar.hidden=true;flash.hidden=true;flashTime=0;close();options();
  }
  function leave(){
    if(!visit)return;
    if(dialog){close();return;}
    if(edit){confirm(true);return;}
    if(visitor){
      const {g,parent,pos,yaw}=visitor;parent.add(g);g.position.copy(pos);g.rotation.y=yaw;
      g.visible=visitor.visible;visitor=null;
    }
    if(visit.sample){
      room.scene.remove(visit.sample.mesh);
      room.obstacles.splice(room.obstacles.indexOf(visit.sample),1);
    }
    visit.parent.add(pip);pos.copy(visit.out);pip.rotation.set(0,0,0);
    visit=null;keys.clear();target=pointer=null;panel.hidden=true;hud.hidden=bar.hidden=false;
  }
  function key(k,down){
    if(!down){keys.delete(k);return;}
    if(!visit||visit.phase!=='inside')return;
    if(k==='escape'){leave();return;}
    if(dialog?.move){
      const step={a:-1,d:1,w:-2,s:2,arrowleft:-1,arrowright:1,arrowup:-2,arrowdown:2}[k];
      if(step){dialog.move(step);return;}
    }
    if(!visit.tour&&!dialog&&!edit&&k==='q'&&['host','pip'].includes(visit.owner)){
      if(visit.owner==='host')store('craft');
      else if(furniture.has('bed'))store('home');
      else decorate('bed');
      return;
    }
    if(k==='e'||k==='enter'||k===' '){
      // A focused picture button already answers Enter and Space with its own click.
      const focus=document.activeElement;
      if(k!=='e'&&focus?.tagName==='BUTTON'&&panel.contains(focus))return;
      if(dialog)dialog.ok?.();else current?.fn();
      return;
    }
    if(!dialog&&!edit&&/^[1-5]$/.test(k)){nav.children[Number(k)-1]?.click();return;}
    if(dialog)return;
    if(edit){
      const delta={a:[-.25],d:[.25],w:[0,-.25],s:[0,.25],r:[0,0,1]}[k.replace('arrowleft','a').replace('arrowright','d').replace('arrowup','w').replace('arrowdown','s')];
      if(delta)adjust(...delta);return;
    }
    keys.add(k);
  }
  const ray=new T.Raycaster(),floor=new T.Plane(new T.Vector3(0,1,0),0);
  function point(e){
    ray.setFromCamera({x:e.clientX/innerWidth*2-1,y:1-e.clientY/innerHeight*2},room.camera);
    const t=ray.ray.intersectPlane(floor,new T.Vector3());
    if(!t)return;
    if(!visit.tour&&visit.owner==='host'&&e.type==='pointerdown'){
      // Project taps onto the worktops and displays, above the floor.
      for(const o of room.obstacles){
        if(o.action===undefined)continue;
        const top=ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),-o.height),new T.Vector3());
        if(top&&overlap(top.x,top.z,.14,.17,o)){
          nav.children[o.action]?.click();return;
        }
      }
    }
    if(edit){
      edit.x=Math.round(t.x*4)/4;edit.z=Math.round(t.z*4)/4;adjust();
    }else{
      // A tap anywhere on the fabric flap walks through the centre of the opening.
      if(t.z>=room.d&&t.z<=room.d+room.porch.length&&Math.abs(t.x)<room.porch.half)
        t.set(0,0,room.d+room.porch.length);
      target=t;
    }
  }
  panel.onpointerdown=e=>{
    if(dialog||e.target!==panel)return;
    panel.setPointerCapture(e.pointerId);pointer=e.pointerId;point(e);
  };
  panel.onpointermove=e=>{if(pointer===e.pointerId)point(e);};
  panel.onpointerup=panel.onpointercancel=()=>{pointer=null;};
  function frame(dt){
    clock+=dt;visit.time+=dt;dialog?.writer?.paint(dt);
    if(flashTime>0&&(flashTime-=dt)<=0)flash.hidden=true;
    const u=visit.time,lying=visit.phase==='settle';
    let moving=false;
    if(lying){
      const bed=furniture.get('bed'),a=bed.mesh.rotation.y,f=smooth(0,1.14,u),lie=smooth(1.05,1.74,u);
      pos.copy(visit.from).lerp(new T.Vector3(bed.x+.7*Math.sin(a),.69,bed.z+.7*Math.cos(a)),f);
      pos.y+=.19*Math.sin(Math.PI*f);
      pip.rotation.set(-1.57*lie,a,0,'YXZ');
    }else if(visit.entry){
      pos.z=room.d+room.porch.exit-(room.porch.exit+1.16)*smooth(0,.68,u);moving=true;
      if(u>.68)visit.entry=false;
    }else if(!dialog&&!edit){
      const axis=(a,b)=>Number(keys.has(a)||keys.has(b));
      let dx=axis('d','arrowright')-axis('a','arrowleft'),dz=axis('s','arrowdown')-axis('w','arrowup');
      if(dx||dz)target=null;
      if(target){dx=target.x-pos.x;dz=target.z-pos.z;}
      const length=Math.hypot(dx,dz),step=Math.min(3.4*dt,length);
      if(length>.045){
        const free=(x,z)=>Math.abs(x)<room.w-.42&&z> -room.d+.33&&(z<room.d-.23||Math.abs(x)<room.porch.half-.23)&&!room.obstacles.some(o=>overlap(x,z,.23,.23,o));
        const x=pos.x+dx*step/length,z=pos.z+dz*step/length;
        if(free(x,pos.z))pos.x=x;
        if(free(pos.x,z))pos.z=z;
        pip.rotation.y=Math.atan2(dx,dz);moving=true;
        if(pos.z>=room.d+room.porch.exit){leave();return true;}
      }
    }
    if(visitor){
      visitor.g.rotation.y=Math.atan2(pos.x-room.resident[0],pos.z-room.resident[1]);
      visitor.g.perform?.(dt,clock,!!dialog?.writer,dialog?.writer?.speaking?1:0,0);
    }
    strideStep(dt,moving,false,false);options();room.draw(dt,edit);
    if(lying&&u>2.42){leave();dawn();}
    return true;
  }
  // Plain JSON for the landing save: what Pip bought, where it stands and
  // which displays changed the workshop. Coins stay with the wallet's owner.
  function exportState(){
    return {v:1,goods:[...goods],
      furniture:[...furniture.values()].map(({key,x,z,turn})=>({key,x,z,turn})),
      upgrades:{light:goods.has('light'),goldRod:goods.has('goldRod')||!!wallet.goldRod}};
  }
  function restoreState(data){
    if(!data||typeof data!=='object')return false;
    // Step outside first. A dialogue and a held piece each take one leave().
    for(let i=0;visit&&i<4;i++){if(visit.phase!=='inside')visit.phase='inside';leave();}
    goods.clear();goods.add('bed');
    for(const k of Array.isArray(data.goods)?data.goods:[])if(shop[k])goods.add(k);
    for(const k of ['light','goldRod'])if(data.upgrades?.[k])goods.add(k);
    // The fishing display stands on the lamp display's purchase.
    if(goods.has('goldRod'))goods.add('light');
    wallet.goldRod=goods.has('goldRod');
    // Rebuild Pip's room on the next visit, portable lantern included.
    furniture.clear();delete rooms.pip;
    for(const item of Array.isArray(data.furniture)?data.furniture:[]){
      const k=item?.key;
      if(!goods.has(k)||k==='goldRod'||furniture.has(k)||!Number.isFinite(item.x)||!Number.isFinite(item.z))continue;
      const entry={key:k,x:item.x,z:item.z,turn:((Math.round(item.turn)||0)%4+4)%4,mesh:campFurnishing(craft,k)};
      resize(entry,true,campHome);furniture.set(k,entry);
    }
    showcase();last='';
    return true;
  }
  return {tour,enter,frame,key,leave,buy,craftTool,furniture,decorate,adjust,confirm,sleep,speak,exportState,restoreState,
    get visit(){return visit;},get editing(){return edit;},get dialog(){return dialog;},get goods(){return [...goods];}};
}
