// Indoor play for the First Morning camp: Pip's tent, the neighbours' tents and
// the mayor's canvas workshop (docs/FIRST-HOUR.md).
//
// First Morning explicitly overrides the Voices rule "No visible prose" for
// these rooms. Every picture keeps its place, and beside it stands short
// Swedish for a second grader: one idea per sentence, everyday words, the
// price or the count written out. Hints, mail, the shop, the bench and the
// neighbours all talk. The aria-labels stay, with the same wording.
//
// Sleeping is a short film without controls: Pip lies down, the camera steps
// outside to the pitched tent (sleepView, drawn by the lab with the real sky),
// evening turns to night and to morning, dawn() runs in morning light and Pip
// wakes in bed. The player then walks out when they want to.
//
// One live rig changes scenes with Pip. Cloning the group can leave the
// skinned coat bound to the outdoor skeleton while the face walks indoors.
//
// Read from the outdoor game (never written here): wallet.supper (bed opens
// after the meal), wallet.cleared (boulder gone, room for the lamp display)
// and wallet.lesson (1-4, the rod bench opens at 2). Written here:
// wallet.coins and wallet.goldRod. exportState/restoreState carry purchases,
// furniture and upgrades for the landing save.
function islandMarket({wares,basketMode,earn,reserve,awards,craft,hud,bar,wallet,pack,stage,dawn,people,gear,bag,owned,complete,equip,mail,plan,chat,guidance}){
  const panel=document.createElement('div');
  panel.className='tentRoom';panel.hidden=true;panel.setAttribute('lang','sv');document.body.appendChild(panel);
  const roomPins=new URLSearchParams(location.search).get('room')!=='previous';
  const seaside=new URLSearchParams(location.search).get('ui')!=='previous';
  if(seaside)panel.classList.add('seaside');
  const rack=document.createElement('div'),flash=document.createElement('p'),nav=document.createElement('div');
  const hint=document.createElement('p'),veil=document.createElement('i'),dream=document.createElement('p');
  // The style sheet finds the card first and the toolbar last.
  for(const el of [rack,veil,hint,flash,dream,nav])panel.appendChild(el);
  flash.className='tentFlash';flash.hidden=true;flash.setAttribute('role','status');
  hint.className='tentHint';hint.hidden=true;
  veil.className='tentVeil';veil.setAttribute('aria-hidden','true');
  dream.className='tentNight';dream.hidden=true;dream.setAttribute('role','status');
  nav.setAttribute('role','toolbar');
  const rooms={},keys=new Set(),furniture=new Map(),goods=new Set(['bed']);
  // Plant and stool are plain goods. The lamp and the golden rod come bundled
  // with a display that changes the workshop: one picture, one price.
  const shop={plant:['Blomkruka',8],stool:['Pall',12],light:['Lampmonter med golvlampa',20],goldRod:['Fiskemonter med guldspö, snabbare napp',32]};
  const recipes={rod:{wood:2},net:{wood:1,stone:1}};
  // Short shop names and one reason to want each thing.
  const shopWords={plant:['Blomkruka','Fin i ditt tält.'],stool:['Pall','Skön att sitta på.'],light:['Golvlampa','Lampa och ny hylla.'],goldRod:['Guldspö','Spö och ny hylla.']};
  const benchWords={rod:'Fånga fisk i ån.',net:'Fånga fjärilar.'};
  const titles={bed:'Fältsäng',plant:'Blomkruka',stool:'Pall',light:'Golvlampa'};
  let room,visit,dialog,edit,visitor,pointer,target,clock=0,last='',current,flashTime=0;
  // Seconds for each part of the night, and the hours it covers (0 sunrise,
  // .62 sunset, .7 to .94 night). The outdoor morning keeps its clock at .26.
  const nightBeats=reduced?{evening:1,night:1.3,morning:1.7,wake:.5}:{evening:2.8,night:3.4,morning:3.8,wake:1.3};
  const nightHours={evening:[.585,.665],night:[.665,.975],morning:[.975,1.26]};
  const dawnHour=1.07,settleTime=reduced||morningPrevious?2.42:morningBedTime;
  const cast={pip:'Pip',host:'Borgmästaren',west:'Rut',east:'Tage'};
  const pos=pip.position;

  // Local pictures in the backpack's ink style, for controls the pack has no art for.
  const svg=inner=>'<svg viewBox="0 0 56 56" aria-hidden="true" fill="none" stroke="#61432f" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round">'+inner+'</svg>';
  const arrow='<path d="M10 28H44M30 13L45 28L30 43" stroke-width="7"/>';
  const art={
    host:'<circle cx="13" cy="17" r="8" fill="#a8693d"/><circle cx="43" cy="17" r="8" fill="#a8693d"/><circle cx="28" cy="31" r="21" fill="#c58550"/><ellipse cx="28" cy="38" rx="11" ry="8" fill="#ffe6b8"/><path d="M24 35H32L28 39Z" fill="#61432f"/><circle cx="19" cy="27" r="2" fill="#61432f"/><circle cx="37" cy="27" r="2" fill="#61432f"/><path d="M14 13H42L38 3H18Z" fill="#2c877b"/>',
    west:'<path d="M17 26Q6 0 16 3Q26 6 25 24M31 24Q30 6 40 3Q50 0 39 26" fill="#fff0dc"/><path d="M17 20Q13 9 17 8M39 20Q43 9 39 8" stroke="#f49a9a" stroke-width="4"/><ellipse cx="28" cy="36" rx="19" ry="16" fill="#fff0dc"/><circle cx="20" cy="33" r="2" fill="#61432f"/><circle cx="36" cy="33" r="2" fill="#61432f"/><path d="M25 39H31L28 42Z" fill="#f49a9a"/>',
    east:'<circle cx="26" cy="27" r="20" fill="#ffd95e"/><path d="M26 7Q28 1 34 3" stroke-width="4"/><path d="M34 30Q54 26 53 35Q48 43 34 39Z" fill="#f58a35"/><circle cx="22" cy="23" r="2.4" fill="#61432f"/>',
    talk:'<path d="M6 10H50V38H27L15 50V38H6Z" fill="#fff6d2"/><circle cx="18" cy="24" r="3" fill="#61432f"/><circle cx="28" cy="24" r="3" fill="#61432f"/><circle cx="38" cy="24" r="3" fill="#61432f"/>',
    stall:'<path d="M6 22L11 6H45L50 22Z" fill="#e8674a"/><path d="M19 6L17 22M28 6V22M37 6L39 22" stroke="#fff6d2" stroke-width="4"/><path d="M10 22V50H46V22" fill="#fff0c9"/><circle cx="28" cy="36" r="9" fill="#ffdc61"/><path d="M23 39Q22 31 33 31Q32 41 23 39Z" fill="#f4a323"/>',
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
    moon:'<path d="M37 6A23 23 0 1 0 50 38A18 18 0 0 1 37 6Z" fill="#ffe9a7"/><path d="M10 12V20M6 16H14M45 44V50M42 47H48" stroke="#f0ad43" stroke-width="3"/>',
    dusk:'<path d="M4 40H52" stroke-width="5" stroke="#2c877b"/><path d="M12 40A16 16 0 0 1 44 40Z" fill="#f58a35"/><path d="M28 10V16M8 22L13 26M48 22L43 26" stroke="#f0ad43" stroke-width="4"/>',
    sun:'<circle cx="28" cy="28" r="12" fill="#ffdc61"/><path d="M28 4V11M28 45V52M4 28H11M45 28H52M11 11L16 16M40 40L45 45M45 11L40 16M16 40L11 45" stroke="#f0ad43" stroke-width="4"/>',
    fast:'<path d="M6 16H24M3 28H20M6 40H24" stroke-width="5" stroke="#2c877b"/><path d="M26 28Q34 14 46 24L53 19V37L46 32Q34 42 26 28Z" fill="#50bec7"/>'
  };
  const icon=k=>pack.icons[k]||(art[k]?svg(art[k]):'');
  const face=owner=>owner==='pip'?icon('door'):icon(owner||'mail');
  const then='<span class="tentThen">'+svg(arrow)+'</span>';
  const names=k=>titles[k]||pack.names[k]||k;
  const coins=n=>icon('coin')+'<b>'+n+'</b>';
  // Lesson 4 starts ordinary mornings. Older saves fall back on the calendar.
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
    if(visit&&dialog?.reward)visit.reward=morningReceipt(dialog.reward);
    clear(rack);rack.removeAttribute('role');rack.removeAttribute('aria-label');rack.className='';
    dialog=null;last='';nav.hidden=false;
  }
  function menu(label){
    close();keys.clear();pointer=target=null;nav.hidden=hint.hidden=true;
    rack.setAttribute('role','dialog');rack.setAttribute('aria-label',label);
    dialog={};
  }
  function strip(html,cls='tentStrip'){
    const row=document.createElement('div');row.className=cls;row.innerHTML=html;
    row.setAttribute('aria-hidden','true');rack.appendChild(row);return row;
  }
  function words(text,cls='tentSay',parent=rack){
    const p=document.createElement('p');p.className=cls;p.textContent=text;parent.appendChild(p);return p;
  }
  const word=text=>'<small>'+text+'</small>';
  const singular={wood:'gren',stone:'sten',fish:'fisk',fossil:'fossil',bug:'fjäril',shell:'snäcka'};
  const counted=(k,n)=>n===1?singular[k]:names(k).toLowerCase();
  const definite={bed:'sängen',plant:'blomkrukan',stool:'pallen',light:'lampan'};
  // A picture card with the same sentence written underneath and one tick.
  function note(html,label,title,reward){
    menu(label);
    if(seaside)rack.className='islandNotice';
    if(title)words(title,'tentTitle');
    strip(html,'tentStrip tentCard');words(label);
    button(rack,icon('ok')+word('Okej'),close,'Okej').className='tentOk campSelected';
    dialog.ok=close;dialog.reward=reward;
  }
  // A passing badge for results that must never block walking or the exit.
  function toast(html,label){
    flash.innerHTML=html+'<span>'+label+'</span>';
    flash.hidden=false;flashTime=3.2;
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
  // Residents talk on the same written cards as outdoors. chat(owner) comes
  // from the outdoor game: the story step when this resident has one for
  // Pip, otherwise something of their own and then guidance() for the day.
  function converse(owner){
    if(!visit||visit.tour||visit.owner!==owner||visit.phase!=='inside'||edit)return;
    const job=chat?.(owner)||(stage()?.actor===owner?stage():{actor:owner,lines:[guidance?.()||stage()?.tip||'Hej Pip!'],tipOnly:true});
    const story=!job.tipOnly&&job===stage();
    menu(cast[owner]);
    // A conversation sits along the bottom edge, clear of both faces.
    rack.className='tentTalk';
    const next=()=>{
      if(dialog.writer.finish())return;
      close();
      if(!story)return;
      complete(job);
      if(job.reward&&owned.has(job.reward))
        note(icon(job.reward)+then+icon('pack'),pack.names[job.reward]+' ligger i ryggsäcken!','En gåva!',job.reward);
      else if(job.pay)visit.reward=morningReceipt('coin');
    };
    const card=button(rack,'',next);
    dialog.writer=morningCard(card,dayCard(job),icon,pack.names);
    dialog.ok=next;
  }
  const speak=()=>converse('host');
  // Mail shows the neighbour's portrait and favourite thing, or the current goal.
  function letter(owner){
    const sent=mail(owner),text=typeof sent==='string'?sent:sent?.label||'Brev';
    const pictures=sent?.html||(owner==='west'?face('west')+icon('book'):owner==='east'?face('east')+icon('spoon'):
      owner==='pip'&&!furniture.has('bed')?icon('bed')+icon('turn')+then+icon('put'):lead(stage()));
    const [from,...body]=text.split(' · ');
    note('<span class="tentStamp">'+icon('mail')+'</span>'+pictures,body.join(' · ')||from,!body.length?'Brev':from.startsWith('Till ')?'Brev till Pip':'Brev från '+from);
  }
  function finds(){
    const kinds=['fish','fossil','bug','shell'],count=k=>wallet.found?.[k]||0;
    const total=kinds.reduce((sum,k)=>sum+count(k),0);
    note(icon('lens')+kinds.map(k=>'<span class="tentCount">'+icon(k)+'<b>'+count(k)+'</b>'+word(counted(k,count(k)))+'</span>').join(''),
      total?'Du har hittat '+total+(total===1?' sak':' saker')+' på ön. Bra letat!':'Du har inte hittat något än. Fiska, gräv och leta!','Dina fynd');
  }
  function blocked(k){
    return k==='light'&&!wallet.cleared?'rock':k==='goldRod'&&!goods.has('light')?'light':null;
  }
  function buy(k){
    if(visit?.owner!=='host'||!shop[k]||goods.has(k)||blocked(k)||wallet.coins<shop[k][1])return;
    wallet.coins-=shop[k][1];goods.add(k);
    if(k==='goldRod')wallet.goldRod=true;
    showcase();brookSound('basket');
    if(k==='goldRod')note(icon('goldRod')+then+icon('fast'),'Du köpte guldspöt! Nu nappar fisken fortare.','Tack för köpet!',k);
    else note((k==='light'?icon('shelf'):'')+icon(k)+then+icon('door'),
      k==='light'?'Du köpte en golvlampa! Den väntar i ditt tält.':'Du köpte en '+shopWords[k][0].toLowerCase()+'! Den väntar i ditt tält.','Tack för köpet!');
  }
  let bench;
  function craftTool(k){
    const cost=recipes[k];
    if(visit?.owner!=='host'||visit.phase!=='inside'||!cost||owned.has(k)||k==='rod'&&lesson()<2)return;
    if(!Object.entries(cost).every(([item,num])=>bag[item]>=num))return;
    for(const [item,num] of Object.entries(cost))bag[item]-=num;
    equip(k);
    if(reduced||morningPrevious||!PIP2.refs?.campStride)return crafted(k);
    bench??=morningBench(craft,false);
    close();visit.from=pos.clone();visit.phase='craft';visit.item=k;visit.time=0;visit.entry=false;
    visit.reward=null;awards.hide();nav.hidden=hint.hidden=true;
    keys.clear();target=pointer=null;
  }
  function crafted(k,shown=false){
    const cost=recipes[k];
    if(!shown)brookSound('morning');
    note(Object.keys(cost).map(icon).join('')+then+icon(k),(k==='rod'?'Ditt fiskespö är klart! ':'Din håv är klar! ')+(k==='rod'?'Kasta där fisken simmar.':'Fånga fjärilar med den.'),'Bra byggt!',shown?null:k);
  }
  // Inspect the item and its price before a second, deliberate tap spends coins.
  function checkout(k){
    menu(shop[k][0]);
    words(shopWords[k][0]+' · '+shop[k][1]+' mynt','tentTitle');
    strip(icon(k)+'<span class="tentCount tentPurse">'+coins(wallet.coins)+'</span>'+then+'<span class="tentCount">'+coins(wallet.coins-shop[k][1])+'</span>');
    rack.className='checkout';
    const row=document.createElement('section');rack.appendChild(row);
    const back=button(row,'✕ '+word('Ångra'),()=>store('shop')),yes=button(row,'✓ '+word('Köp'),()=>buy(k));
    back.setAttribute('aria-label','Tillbaka');yes.setAttribute('aria-label','Köp '+shop[k][0]);
    let selected=yes;
    const select=b=>{selected=b;yes.className=b===yes?'campSelected':'';back.className=b===back?'campSelected':'';};
    select(yes);
    dialog.move=()=>select(selected===yes?back:yes);
    dialog.ok=()=>selected.click();
    dialog.back=back.onclick;
  }
  // The permanent displays never rotate out. A cheap daily bundle helps
  // Pip finish a recipe, and cannot be sold back to the mayor.
  const dailyPair=()=>wallet.day%3===2?['wood','wood']:wallet.day%3===0?['wood','stone']:['stone','stone'];
  function bundle(){
    const pair=dailyPair();
    menu('Dagens byggpaket');rack.className='checkout dailyOffer';
    words('Dagens byggpaket','tentTitle');
    strip('<span class="tentCount">'+coins(3)+'</span>'+then+'<span class="bundlePair">'+pair.map(icon).join('')+'</span>');
    const row=document.createElement('section');rack.appendChild(row);
    const back=button(row,'✕ '+word('Ångra'),()=>store('shop'));
    const buyNow=button(row,'✓ '+word('Köp'),()=>{
      if(!buyNow.isConnected||wallet.bundleDay===wallet.day||wallet.coins<3)return;
      wallet.coins-=3;wallet.bundleDay=wallet.day;
      for(const k of pair)bag[k]=(bag[k]||0)+1;
      brookSound('basket');note(pair.map(icon).join('')+then+icon('satchel'),'Nu kan du bygga vid bänken!','I ryggsäcken');
    });
    buyNow.disabled=wallet.coins<3;
    if(buyNow.disabled)words('Du saknar '+(3-wallet.coins)+' mynt.');
    let focus=buyNow.disabled?back:buyNow;
    dialog.move=()=>{focus=focus===back&&!buyNow.disabled?buyNow:back;focus.focus();};
    dialog.ok=()=>focus.click();dialog.back=back.onclick;focus.focus();
  }
  let parcel;
  const handPoint=new T.Vector3(),endPoint=new T.Vector3();
  // Called after the two-shot has posed the characters, before render.
  function handoff(){
    const t=visit.time,p=parcel.position;
    p.set(0,0,0);
    for(const l of limbs)if(l.arm){
      const wrist=l.chain?.[2]||l.g;
      p.add(wrist.localToWorld(handPoint.set(0,-.045,.012)));
    }
    p.multiplyScalar(.5);p.y+=.036;
    const paws=visitor.g.basketHands;
    if(paws){
      paws[0].getWorldPosition(endPoint);
      endPoint.add(paws[1].getWorldPosition(handPoint)).multiplyScalar(.5);
      endPoint.y+=.018;
    }else endPoint.copy(visitor.g.position).add(handPoint.set(.45,.72,.36));
    // Both grips meet at chest height. Linger until the mayor has closed his paws.
    p.lerp(endPoint,.45*smooth(1.04,1.20,t)+.55*smooth(1.35,1.58,t));
  }
  function saleBasket(){
    if(!parcel){
      parcel=new T.Group();parcel.add(craft(add=>{
        // Low willow tray. The bound rim and bands share a draw call.
        add(cyl(.32,.255,.19,20).translate(0,-.02,0),'#d9954e','wood');
        for(let i=0;i<4;i++){
          const r=.27+i*.019;
          add(cyl(r+.011,r,.024,20).translate(0,i*.05-.09,0),i===3?'#995126':'#ffc779','wood');
        }
      }));
      for(const [k,model] of Object.entries(wares)){
        const sample=k==='scrap'?craft(add=>{
          // A loose weed tuft beside the same striped can found on the shore.
          for(let i=-1;i<=1;i++)add(new T.IcosahedronGeometry(1,1).scale(.05,.14,.037)
            .rotateZ(.69*i).translate(-.11-.064*i,.092,0),i?'#86b932':'#b2d845','leaf');
          const band=(r,h,y,c)=>add(cyl(r,r,h,14).translate(0,y,0).rotateZ(-.45).translate(.121,.087,0),c,'metal');
          band(.083,.194,0,'#31b8cf');band(.086,.048,.014,'#ff6948');
          band(.09,.021,.098,'#e1ebea');band(.048,.008,.111,'#355864');
        }):model.clone();
        sample.name=k;sample.scale.setScalar(k==='shell'?.86:1);
        sample.position.y=.076;parcel.add(sample);
      }
      parcel.visible=false;room.scene.add(parcel);
    }
    return parcel;
  }
  function sale(){
    menu('Sälj från ryggsäcken');rack.className='saleRack';
    const wrap=document.createElement('div');wrap.className='brookUI morning seaside selling';rack.appendChild(wrap);
    const {copy,items}=pack.saleGrid(owned,bag);
    wrap.appendChild(copy);
    const selected=new Set(),buttons=[];
    const available=k=>k==='scrap'?bag[k]||0:Math.min(1,Math.max(0,(bag[k]||0)-reserve(k)));
    const value=()=>Array.from(selected).reduce((n,k)=>n+available(k),0);
    const caption=words('','saleTitle',wrap);
    const row=document.createElement('div');row.className='saleRow';wrap.appendChild(row);
    const back=button(row,icon('no'),()=>store('shop'),'Tillbaka');
    const sell=button(row,'',()=>{
      if(!sell.isConnected||!value()||visit?.phase!=='inside')return;
      const amount=value();
      for(const k of selected)bag[k]-=available(k);
      close();nav.hidden=hint.hidden=true;
      visit.phase='sale';visit.time=0;visit.amount=amount;visit.from=pos.clone();
      saleBasket();
      parcel.rotation.y=-.54;
      let slot=0;
      for(const sample of parcel.children)if(wares[sample.name]){
        sample.visible=selected.has(sample.name);
        if(sample.visible){
          sample.position.x=.176*(slot++-(selected.size-1)/2);
          sample.scale.setScalar((sample.name==='shell'?.86:1)*(selected.size>1?.66:1));
        }
      }
      brookSound('basket');
    });
    function update(){
      caption.textContent=!buttons.length?'Plocka ogräs, skräp, äpplen eller snäckor.':selected.size?
        [...selected].map(k=>names(k)+' × '+available(k)).join(' · '):'Vad vill du sälja?';
      sell.disabled=!value();sell.innerHTML='Sälj '+coins(value());
      sell.setAttribute('aria-label','Sälj för '+value()+' mynt');
    }
    for(const k of ['scrap','apple','shell']){
      if(!available(k))continue;
      const b=items[k];b.disabled=false;buttons.push(b);
      b.setAttribute('aria-pressed','false');
      b.setAttribute('aria-label',names(k)+', sälj '+available(k));
      b.onclick=()=>{
        if(selected.has(k))selected.delete(k);else selected.add(k);
        b.setAttribute('aria-pressed',String(selected.has(k)));update();
      };
    }
    update();buttons.push(back,sell);
    let i=0;
    dialog.move=step=>{
      do{i=(i+buttons.length+Math.sign(step))%buttons.length;}while(buttons[i].disabled);
      buttons[i].focus();
    };
    dialog.ok=()=>buttons[i].click();dialog.back=back.onclick;
    buttons.forEach((b,j)=>b.onfocus=()=>{i=j;});buttons[0].focus();
  }
  // Leon's full-screen workshop. Keep the shelf and scroll position when a child returns.
  const recipeBook=seaside&&new URLSearchParams(location.search).get('recipes')!=='previous';
  const shelves={all:'Alla',bench:'Kan byggas',pack:'Saknas',ok:'Klara'};
  const shelfArt={all:svg([12,32].map(x=>[12,32].map(y=>'<rect x="'+x+'" y="'+y+'" width="14" height="14" rx="4" fill="currentColor" stroke="none"/>').join('')).join('')),bench:icon('bench'),pack:icon('pack'),ok:icon('ok')};
  // Illustrated field guides. A full-size drawing stays crisp without another renderer.
  function drawing(k){
    if(k!=='rod'&&k!=='net')return icon(k);
    const id='pattern'+k;
    return '<svg viewBox="0 0 240 220" aria-hidden="true" fill="none" stroke="#613b28" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">'+
      '<defs><pattern id="'+id+'" width="13" height="13" patternUnits="userSpaceOnUse"><path d="M0 0L13 13M13 0L0 13" stroke="#aa8050" stroke-width="3"/><path d="M0 0L13 13M13 0L0 13" stroke="#fff4cc" stroke-width="2"/></pattern></defs>'+
      (k==='rod'?
        '<path d="M70 154Q119 58 194 24L186 144" stroke="#744428" stroke-width="2"/>'+
        '<path d="M58 156Q106 56 193 21Q199 20 196 26Q121 63 71 163Z" fill="#e69c45"/>'+
        '<path d="M68 147Q116 57 191 25" stroke="#ffda83" stroke-width="3"/>'+
        '<path d="M87 108l10 7m22-44 7 8m25-33 5 7m31-29 3 6" stroke="#136f70" stroke-width="7"/>'+
        '<g transform="rotate(32 58 156)"><rect x="47" y="126" width="22" height="83" rx="10" fill="#9c5232"/><path d="M53 142v52" stroke="#d68952" stroke-width="5"/><path d="M48 154l20-8m-20 21 20-8m-20 21 20-8m-20 21 20-8" stroke="#76402b"/><rect x="46" y="126" width="24" height="11" rx="4" fill="#ffca59"/><rect x="46" y="198" width="24" height="10" rx="4" fill="#247d79"/></g>'+
        '<circle cx="87" cy="158" r="20" fill="#b46b30"/><circle cx="89" cy="155" r="18" fill="#ffca54"/><circle cx="89" cy="155" r="11" fill="#378e87"/><path d="M89 155l14 11" stroke-width="5"/><circle cx="105" cy="168" r="6" fill="#78452f"/>'+
        '<path d="M187 120v45" stroke-width="6"/><path d="M169 140Q169 123 187 123Q205 123 205 140Z" fill="#fa6649"/><path d="M169 140Q171 159 187 159Q203 159 205 140Z" fill="#fffae5"/><path d="M166 140h42" stroke-width="6"/><path d="M176 134l5-4" stroke="#fff4cf" stroke-width="4"/>':
        '<g transform="rotate(42 120 110)"><rect x="113" y="80" width="14" height="155" rx="6" fill="#d88b49"/><path d="M117 102v118" stroke="#ffcc72"/><rect x="110" y="176" width="20" height="61" rx="8" fill="#248f84"/><path d="M112 185h16m-16 9h16m-16 9h16m-16 9h16m-16 9h16" stroke="#85d2b1"/>'+
        '<path d="M66 54Q46 164 129 116Q176 93 176 50Z" fill="#edd7a8"/><path d="M66 54Q46 164 129 116Q176 93 176 50Z" fill="url(#'+id+')"/><ellipse cx="120" cy="51" rx="57" ry="48" fill="#bde1d6"/><ellipse cx="120" cy="51" rx="57" ry="48" fill="url(#'+id+')"/><ellipse cx="120" cy="51" rx="57" ry="48" stroke-width="15"/><ellipse cx="120" cy="51" rx="57" ry="48" stroke="#ef6544" stroke-width="10"/><path d="M67 36Q82 0 128 1" stroke="#ffa478" stroke-width="4"/><rect x="108" y="95" width="24" height="18" rx="5" fill="#ffcb58"/><path d="M110 104h20"/></g>')+'</svg>';
  }
  function workshop(key,confirm=false,preferred,filter='all',scroll=0){
    const cards=Object.keys(recipes),buttons=[];
    const state=k=>owned.has(k)?'ok':k==='rod'&&lesson()<2?'talk':
      Object.entries(recipes[k]).every(([item,n])=>bag[item]>=n)?'bench':'pack';
    const onShelf=(k,f)=>f==='all'||state(k)===f||f==='pack'&&state(k)==='talk';
    const counts=k=>Object.entries(recipes[k]).map(([item,n])=>
      (bag[item]||0)+' av '+n+' '+counted(item,n)).join(', ');
    const status={ok:'Klar',talk:'Fråga borgmästaren',bench:'Kan byggas',pack:'Saknar material'};
    const under=confirm?Array.from(rack.children):[];
    menu(key?names(key)+', '+counts(key)+', '+status[state(key)]:'Verkstaden');
    rack.className='recipeBook '+(key?'recipePage':'recipeShelf');
    function block(cls,html='',parent=rack){
      const el=document.createElement('div');el.className=cls;el.innerHTML=html;parent.appendChild(el);return el;
    }
    function action(parent,id,html,label,fn,disabled=false){
      const b=button(parent,html,fn,label);
      b.dataset.recipe=id;b.disabled=disabled;
      if(!disabled)buttons.push(b);
      return b;
    }
    const back=()=>confirm?workshop(key,false,null,filter,scroll):key?workshop(null,false,key,filter,scroll):close();
    if(!key){
      const head=block('recipeHead','<strong>'+icon('bench')+'Verkstaden</strong>');
      action(head,'close',icon('no'),'Stäng',back);
      const tabs=block('recipeTabs');
      for(const f of Object.keys(shelves)){
        const n=cards.filter(k=>onShelf(k,f)).length;
        const b=action(tabs,f,shelfArt[f]+'<span>'+shelves[f]+'</span><b>'+n+'</b>',shelves[f]+', '+n,()=>workshop(null,false,f,f));
        b.setAttribute('aria-pressed',String(filter===f));
      }
      const grid=block('recipeGrid'),visible=cards.filter(k=>onShelf(k,filter));
      for(const k of visible){
        const s=state(k),cost=Object.entries(recipes[k]);
        const price=cost.map(([item,n])=>'<span class="'+((bag[item]||0)<n?'short':'')+'">'+icon(item)+n+'</span>').join('');
        action(grid,k,'<strong>'+names(k)+'</strong>'+drawing(k)+'<div class="recipePrice">'+price+'</div><span class="stamp" data-state="'+s+'">'+icon(s==='pack'?'no':s==='talk'?'lock':s)+status[s]+'</span>',names(k)+', '+status[s]+', '+counts(k),()=>workshop(k,false,null,filter,grid.scrollTop));
      }
      if(!visible.length){
        const empty=block('recipeEmpty',icon('book')+(filter==='ok'?'Du har inte byggt något än.':filter==='bench'?'Inget att bygga just nu.':'Inget saknas.'),grid);
        action(empty,'reset','Visa alla','Visa alla',()=>workshop());
      }
      grid.scrollTop=scroll;
      preferred=preferred||visible.find(k=>stage()?.tool===k&&state(k)==='bench')||visible.find(k=>state(k)==='bench')||visible[0]||'reset';
    }else{
      const s=state(key),cost=Object.entries(recipes[key]);
      if(confirm){
        for(const el of under){el.inert=true;el.setAttribute('aria-hidden','true');rack.appendChild(el);}
        const veil=block('recipeShade');
        const bubble=block('recipeAsk','<strong>Bygg '+names(key).toLowerCase()+'?</strong><div class="recipeSum">'+cost.map(([item,n])=>icon(item)+'<b>'+n+'</b>').join('')+icon('right')+icon(key)+'</div>',veil);
        action(bubble,'cancel',icon('no')+'Ångra','Ångra',back);
        action(bubble,'yes',icon('ok')+'Ja, bygg!','Tillverka '+names(key),()=>craftTool(key));
        preferred='yes';
      }else{
        const sheet=block('recipeSheet');
        const model=gear[key].clone(true);
        model.position.set(0,0,0);model.rotation.set(0,0,0);model.scale.setScalar(1);
        const length=Math.round(new T.Box3().setFromObject(model).getSize(new T.Vector3()).y*100);
        const ruler=svg('<g transform="rotate(-35 28 28)"><rect x="4" y="18" width="48" height="20" rx="4" fill="#ffcc67"/><path d="M12 18v10m8-10v6m8-6v10m8-10v6m8-6v10"/></g>');
        block('recipeTitle','<strong>'+names(key)+'</strong><span>'+ruler+length+' cm</span>',sheet);
        block('recipeArt',drawing(key)+'<span>'+icon(key==='rod'?'fish':'bug')+benchWords[key]+'</span>',sheet);
        const list=block('recipeList','<div><strong>Material</strong><span>Har / behöver</span></div>',sheet);
        for(const [item,n] of cost){
          const have=bag[item]||0;
          block(have>=n?'met':'short',icon(item)+counted(item,n)+'<b>'+have+'</b> / '+n+icon(have>=n?'ok':'no'),list);
        }
        // The camp teaches both finds in tall grass. Show just the shortfall.
        const missing=cost.filter(([item,n])=>(bag[item]||0)<n);
        const grass=svg('<path d="M12 49Q14 32 4 17Q18 20 23 33Q26 11 36 5L33 32Q41 21 52 21Q43 30 42 49Z" fill="#86c35a"/><path d="M20 49Q20 38 14 33Q24 35 28 43Q34 34 41 33Q36 39 35 49Z" fill="#c6de66"/>');
        if(s==='pack')block('recipeTip',grass+'<span>Klipp högt gräs.</span>'+missing.map(([item,n])=>icon(item)+'<b>+'+(n-(bag[item]||0))+'</b>').join(''),list);
        else if(s==='bench')block('recipeTip ready',icon('ok')+'Du har allt du behöver!',list);
        else if(s==='talk')block('recipeTip',face('host')+'Prata med borgmästaren först.',list);
        action(sheet,'back',icon('left')+'Tillbaka','Tillbaka',back);
        action(sheet,'make',icon(s==='bench'?'bench':s==='ok'?'ok':'lock')+(s==='bench'?'Bygg':status[s]),s==='bench'?'Tillverka':status[s],()=>workshop(key,true,null,filter,scroll),s!=='bench');
        preferred=s==='bench'?'make':'back';
      }
    }
    let index=Math.max(0,buttons.findIndex(b=>b.dataset.recipe===preferred));
    const mark=()=>buttons.forEach((b,i)=>b.classList.toggle('campSelected',i===index));
    buttons.forEach((b,i)=>{b.onfocus=()=>{index=i;mark();};});
    dialog.move=d=>{
      const b=buttons[index],cols=b.parentNode?.className==='recipeGrid'?getComputedStyle(b.parentNode).gridTemplateColumns.split(' ').length:1;
      const next=index+Math.sign(d)*(Math.abs(d)===2?cols:1);
      index=next<0?buttons.length-1:next>=buttons.length?0:next;
      mark();buttons[index].scrollIntoView?.({block:'nearest'});
    };
    dialog.ok=()=>buttons[index].click();dialog.back=back;mark();
  }
  function store(mode){
    if(mode==='craft'&&recipeBook)return workshop();
    const build=mode==='craft',home=mode==='home';
    menu(home?'Möblera':build?'Verkstaden':'Öboden, du har '+wallet.coins+' mynt');
    rack.className='tentStore';
    const head=strip(home?icon('furnish'):build?icon('bench')+['wood','stone'].map(k=>'<span class="tentCount">'+icon(k)+'<b>'+(bag[k]||0)+'</b>'+word(counted(k,bag[k]))+'</span>').join(''):
      icon('stall')+'<span class="tentCount tentPurse">'+coins(wallet.coins)+word('mynt')+'</span>','tentStrip tentHead');
    // The room's name leads the row, written. The counts stay as pictures.
    head.removeAttribute('aria-hidden');
    const title=document.createElement('strong');title.textContent=home?'Möblera':build?'Bänken':'Öboden';
    head.insertBefore(title,head.firstChild);
    const grid=document.createElement('section');rack.appendChild(grid);
    const buttons=[],rows=[];
    let first=-1,row=null;
    for(const k of home?goods:Object.keys(build?recipes:shop)){
      if(home&&k==='goldRod')continue;
      let html=icon(k),info,label=names(k),off=false,name=names(k),why='';
      if(home){
        const placed=furniture.has(k);
        info=icon(placed?'furnish':'put')+(placed?'Flytta':'Ställ ut');label+=placed?', flytta':', placera';
      }else if(build){
        const cost=Object.entries(recipes[k]);
        why=benchWords[k];
        if(owned.has(k)){info=icon('ok')+'Klar';label+=', klar';off=true;}
        else if(k==='rod'&&lesson()<2){info=face('host')+icon('talk')+'Fråga först';label+=', fråga borgmästaren först';off=true;}
        else{
          info=cost.map(([item,num])=>'<span class="ingredient">'+icon(item)+'<b class="'+((bag[item]||0)<num?'short':'met')+'">'+Math.min(bag[item]||0,num)+'/'+num+'</b> '+counted(item,num)+'</span>').join(' ');
          label+=', '+cost.map(([item,num])=>(bag[item]||0)+' av '+num+' '+counted(item,num)).join(', ');
          off=cost.some(([item,num])=>!(bag[item]>=num));
          if(off)why='Samla mer först.';
          if(!off&&stage()?.tool===k)first=buttons.length;
        }
      }else{
        const [title,price]=shop[k],wait=blocked(k);
        label=title;[name,why]=shopWords[k];
        if(k==='light'||k==='goldRod')html='<span class="tentPair">'+icon('shelf')+icon(k)+'</span>';
        if(goods.has(k)){info=icon('ok')+'Köpt';label+=', köpt';off=true;}
        else if(wait){
          info=icon('lock')+icon(wait)+(wait==='rock'?icon('pick'):'');off=true;
          why=wait==='rock'?'Röj stenen först.':'Köp lampan först.';
          label+=wait==='rock'?', röj stenblocket först':', köp lampmontern först';
        }else if(wallet.coins<price){
          info=coins(wallet.coins+'/'+price)+' mynt';why='Spara '+(price-wallet.coins)+' mynt till.';
          label+=', du har '+wallet.coins+' av '+price+' mynt';off=true;
        }else{info=coins(price)+' mynt';label+=', '+price+' mynt';}
      }
      const tile=button(grid,html+'<strong>'+name+'</strong>'+(why?'<em>'+why+'</em>':'')+'<small>'+info+'</small>',
        ()=>home?decorate(k):build?craftTool(k):seaside?checkout(k):buy(k),label);
      tile.disabled=off;
      if(seaside&&off&&!home&&!build&&!goods.has(k)&&!blocked(k))tile.dataset.short='1';
      // Two by two. Track rows so the arrow keys follow the picture layout.
      if(!row||row.length===2)rows.push(row=[]);
      row.push(buttons.length);
      buttons.push(tile);
    }
    if(!build&&!home&&basketMode&&wallet.day>=2){
      const line=document.createElement('div');line.className='marketExtras';rack.appendChild(line);
      const daily=button(line,icon('sun')+word('Idag')+'<span class="dailyPair">'+dailyPair().map(icon).join('')+'</span>'+(wallet.bundleDay===wallet.day?icon('ok'):coins(3)),bundle,'Dagens byggpaket');
      daily.disabled=wallet.bundleDay===wallet.day;
      const sell=button(line,icon('scrap')+word('Sälj'),sale,'Sälj');
      rows.push([buttons.length,buttons.length+1]);buttons.push(daily,sell);
    }
    rows.push([buttons.length]);
    buttons.push(button(rack,icon('no')+word('Stäng'),close,'Stäng'));
    buttons.at(-1).className='tentOk';
    let index=first>=0?first:buttons.findIndex(b=>!b.disabled);
    const highlight=()=>{
      buttons.forEach((b,i)=>b.classList.toggle('campSelected',i===index));
      buttons[index].scrollIntoView?.({block:'nearest'});
    };
    if(seaside)buttons.forEach((b,i)=>{
      b.onfocus=b.onpointerenter=()=>{if(!b.disabled&&index!==i){index=i;highlight();}};
    });
    dialog.move=step=>{
      if(Math.abs(step)===1)index=(index+step+buttons.length)%buttons.length;
      else{
        const r=rows.findIndex(list=>list.includes(index)),col=rows[r].indexOf(index);
        const line=rows[(r+Math.sign(step)+rows.length)%rows.length];
        index=line[Math.min(col,line.length-1)];
      }
      while(seaside&&buttons[index].disabled)index=(index+Math.sign(step)+buttons.length)%buttons.length;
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
  // From here until Pip stands up again nothing answers: no keys, taps or exit.
  function sleep(){
    if(visit?.owner!=='pip'||visit.tour||visit.phase!=='inside'||visit.woke||!rested()||!furniture.has('bed')||dialog||edit)return;
    keys.clear();pointer=target=null;
    visit.phase='settle';visit.time=0;visit.from=pos.clone();visit.dawned=false;
    nav.hidden=hint.hidden=flash.hidden=true;flashTime=0;last='';
  }
  const outdoors=()=>!!visit&&visit.phase in nightHours;
  function caption(phase){
    const [picture,text]={evening:['dusk','God natt, Pip!'],night:['moon','Natten går. Alla sover …'],
      morning:['sun',visit.dawned?'En ny dag börjar!':'Solen går upp …']}[phase];
    const key=phase+visit.dawned;
    if(dream.dataset.key===key)return;
    dream.dataset.key=key;dream.innerHTML=icon(picture)+'<span>'+text+'</span>';
  }
  // Everybody sleeps: the friends are in their tents while the camera is
  // outside. Their real visibility comes back for dawn() and when Pip wakes.
  function tuck(hide){
    if(hide)visit.awake=Object.values(people).map(g=>[g,g.visible]);
    for(const [g,shown] of visit.awake||[])g.visible=hide?false:shown;
    if(!hide)visit.awake=null;
  }
  function stepOutside(){
    visit.asleep={pos:pos.clone(),yaw:pip.rotation.y,shown:pip.visible};
    visit.parent.add(pip);pos.copy(visit.out);pip.rotation.set(0,0,0);pip.visible=false;
    visit.phase='evening';visit.time=0;tuck(true);
    panel.classList.add('tentAsleep');dream.hidden=false;caption('evening');
  }
  function stepInside(){
    const {pos:bed,yaw,shown}=visit.asleep;
    tuck(false);room.scene.add(pip);pip.visible=shown;pos.copy(bed);
    // dawn() may hand Pip the day's tool. Indoors the hands stay empty.
    for(const tool of Object.values(gear))tool.visible=false;pip.rotation.set(-1.57,yaw,0,'YXZ');
    panel.classList.remove('tentAsleep');dream.hidden=true;dream.dataset.key='';
    visit.phase='wake';visit.time=0;room.resetView();
  }
  // Turn the real clock. The lab lights the island from it on the same frame.
  function hours(dt){
    const phase=visit.phase,[a,b]=nightHours[phase],length=nightBeats[phase];
    const u=Math.min(1,visit.time/length),f=a+(b-a)*u;
    const tell=()=>{timeHold=true;state.clock=(f%1)*DAY;isNight=f%1>.68&&f%1<.95;};
    tell();
    if(phase==='morning'&&!visit.dawned&&f>=dawnHour){
      // Morning light is on the camp: the new day starts while we watch.
      visit.dawned=true;tuck(false);dawn();tuck(true);tell();
    }
    caption(phase);
    const fade=reduced?0:phase==='evening'?1-smooth(0,.5,visit.time):phase==='morning'?smooth(length-.45,length,visit.time):0;
    veil.style.opacity=fade;
    if(u<1)return false;
    if(phase==='morning'){stepInside();return true;}
    visit.phase=phase==='evening'?'night':'morning';visit.time=0;
    return false;
  }
  // Drop a night in progress, for a restore. No dawn is owed.
  function rouse(){
    if(!visit||visit.phase==='inside')return;
    if(visit.phase==='sale'){parcel.visible=false;visit.purse?.remove();visit.phase='inside';return;}
    if(visit.phase==='craft'){bench.rig.visible=false;awards.hide();}
    if(outdoors())stepInside();
    pos.copy(visit.from);pip.rotation.set(0,Math.PI,0);
    visit.phase='inside';veil.style.opacity=0;nav.hidden=false;last='';
  }
  // Workshop displays. An empty stand shows the room the clearing made, and
  // the next one appears as soon as the lamps are in. Stock means bought.
  const spots={goods:[1.6,2.5],light:[-1.6,2.5],goldRod:[2.4,.15]};
  function showcase(){
    const hall=rooms.host;
    if(!hall)return;
    const shows=hall.displays??={};
    const want={goods:true,light:!!wallet.cleared||goods.has('light'),goldRod:goods.has('light')||goods.has('goldRod')};
    for(const k of Object.keys(spots)){
      let d=shows[k];
      if(want[k]&&!d){
        const [x,z]=spots[k];
        d=shows[k]=campDisplay(craft,k);
        d.g.position.set(x,0,z);
        d.block={x,z,a:d.a,b:d.b,action:2,height:d.height};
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
    const add=(id,html,label,fn,cls='',text=label)=>choices.push({id,html,label,fn,cls,text});
    if(visit.tour){
      for(const key of Object.keys(cast))if(key!==owner)add(key,face(key),cast[key],()=>{leave();tour(key);});
    }else if(edit){
      const fits=valid(edit);
      add('left',icon('left'),'Flytta åt vänster',()=>adjust(-.25),'','');add('up',icon('up'),'Flytta bakåt',()=>adjust(0,-.25),'','');
      add('down',icon('down'),'Flytta framåt',()=>adjust(0,.25),'','');add('right',icon('right'),'Flytta åt höger',()=>adjust(.25),'','');
      add('turn',icon('turn'),'Vrid ett kvarts varv',()=>adjust(0,0,1),'','Vrid');
      add('ok'+fits,icon('ok'),fits?'Placera här':'Får inte plats här, flytta lite',()=>confirm(),fits?'tentYes':'tentBad','Klar');
      add('no',icon('no'),'Avbryt',()=>confirm(true),'','Ångra');
    }else if(owner==='host'){
      add('talk',icon('talk'),'Prata med borgmästaren',speak,'','Prata');add('craft',icon('bench'),'Tillverka verktyg',()=>store('craft'),'','Bygg');
      add('shop',icon(seaside?'kiosk':'stall'),'Öboden',()=>store('shop'),'','Öboden');add('finds',icon('lens'),'Fynd på ön',finds,'','Fynd');
    }else if(owner==='pip'){
      if(rested()&&furniture.has('bed')&&!visit.woke)add('sleep',icon('rest'),'Sov till nästa morgon',sleep,'','Sov');
      if(furniture.has('bed'))add('home',icon('furnish'),'Möblera',()=>store('home'));
      else add('bed',icon('bed')+icon('put'),'Placera fältsäng',()=>decorate('bed'),'','Ställ ut sängen');
    }else add('talk',icon('talk'),'Prata med '+cast[owner],()=>converse(owner),'','Prata');
    if(!edit&&!visit.tour)add('mail',icon(seaside&&owner==='host'?'chest':'mail'),'Läs brev',()=>letter(owner),'','Brev');
    const by=id=>choices.find(c=>c.id===id);
    // One pictured lead at once: the next useful thing in this room.
    const needs=['rod','net'].includes(job?.tool)&&!owned.has(job.tool)&&(job.tool!=='rod'||lesson()>=2);
    current=edit?choices[5]:by('bed')||by('sleep')||(owner==='host'&&(needs?by('craft'):job?.kind==='shop'?by('shop'):job?.actor==='host'?by('talk'):null))||choices[0];
    // One written hint for the room, about the same thing the lead button shows.
    // The day's own instruction is guidance(), shared with the outdoor lead.
    const day=guidance?.()||job?.tip||'';
    const made=needs&&Object.entries(recipes[job.tool]).every(([k,n])=>bag[k]>=n);
    const tip=visit.tour?'Titta runt! Tryck på en vän för att hälsa på.':
      edit?(valid(edit)?'Flytta '+definite[edit.key]+' dit du vill. Tryck sedan på Klar!':'Här får den inte plats. Flytta lite till!'):
      owner==='pip'?(!furniture.has('bed')?'Ställ ut din säng. Sedan kan du sova här.':
        visit.woke?('Dag '+wallet.day+'. Gå ut när du vill. '+day.replace(/^God morgon[^.!]*[.!]\s*/,'')).trim():
        rested()?'Nu är du trött. Tryck på Sov och sov gott!':day||'Här bor du. Kom hit och sov när dagen är slut.'):
      owner==='host'?(job?.actor==='host'?'Borgmästaren vill prata med dig. Tryck på Prata!':
        job?.kind==='shop'?'Tryck på Öboden och välj en sak till ditt tält.':made?'Nu kan du bygga '+(job.tool==='rod'?'ett fiskespö':'en håv')+'. Tryck på Bygg!':day||'Här kan du prata, bygga och handla.'):
      job?.actor===owner?cast[owner]+' vill prata med dig. Tryck på Prata!':cast[owner]+' är hemma. Tryck på Prata och säg hej!';
    const state=choices.map(c=>c.id).join()+'|'+current?.id+'|'+tip;
    if(state===last)return;
    last=state;clear(nav);
    hint.textContent=tip;hint.hidden=false;
    nav.className=edit?'tentEdit':'sill';
    nav.setAttribute('aria-label',edit?'Placera '+names(edit.key):'Val');
    const pins=!edit&&!visit.tour&&owner!=='pip'&&roomPins;
    if(pins)nav.className='sill pins';
    panel.classList.toggle('pinnedRoom',pins);
    if(pins)hint.innerHTML=tip.replace(/Prata|Bygg|Öboden/g,name=>'<span class="pinWord">'+icon({Prata:'talk',Bygg:'bench',Öboden:'kiosk'}[name])+' '+name+'</span>');
    for(const c of choices){
      const b=button(nav,c.html+(!pins&&c.text?word(c.text):''),c.fn,c.label);
      if(pins){
        // Cancel a gesture that began on a disc once it becomes a walk.
        let start;
        b.onpointerdown=e=>{
          start={x:e.clientX,y:e.clientY,id:e.pointerId};
          b.setPointerCapture(e.pointerId);
        };
        b.onpointermove=e=>{
          if(start?.id!==e.pointerId||Math.hypot(e.clientX-start.x,e.clientY-start.y)<10)return;
          start=null;panel.setPointerCapture(e.pointerId);pointer=e.pointerId;point(e);
        };
        b.onclick=e=>{if(!e.detail||start)c.fn();};
        b.onpointercancel=()=>{start=null;};
        b.anchor=owner==='host'?room.obstacles.find(o=>o.action===choices.indexOf(c)):
          c.id==='talk'?{x:room.resident[0],z:room.resident[1],height:1.55}:null;
        if(c.id==='talk')b.anchor={...b.anchor,height:owner==='host'?1.72:1.55};
        if(c.id==='finds')b.anchor={...b.anchor,height:1.55};
        if(!b.anchor)b.dataset.mail='1';
      }
      if(seaside&&!pins&&!edit&&!visit.tour)b.dataset.number=choices.indexOf(c)+1;
      b.className=(c.cls+(c===current&&!visit.tour?' tentLead':'')).trim();
    }
    if((pins||seaside)&&!edit&&!visit.tour)button(nav,icon('door')+(pins?'':word('Ut')),leave,'Gå ut').setAttribute('aria-keyshortcuts','Esc');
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
        room.bed={key:'bed',mesh:campFurnishing(craft,'bed',owner),x:-1.38,z:-1.125,turn:0};
        resize(room.bed);room.scene.add(room.bed.mesh);room.obstacles.push(room.bed);
      }
    }
    // visit.out is where Pip stands outdoors again. The journal saves it.
    visit={owner,tour:n.tour,phase:'inside',time:0,parent:pip.parent,out:pos.clone(),x:n.pos[0],z:n.pos[1],entry:true};
    for(const tool of Object.values(gear))tool.visible=false;
    room.resetView();room.scene.add(pip);pos.set(0,.04,room.d+room.porch.exit);pip.rotation.set(0,Math.PI,0);
    if(owner==='host')showcase();
    panel.setAttribute('aria-label',{pip:'Ditt tält',host:'Verkstaden',west:'Ruts tält',east:'Tages tält'}[owner]);
    panel.classList.remove('tentAsleep');veil.style.opacity=0;dream.hidden=true;
    panel.hidden=false;hud.hidden=bar.hidden=true;flash.hidden=true;flashTime=0;close();options();
  }
  function leave(){
    if(!visit||visit.phase!=='inside')return;
    if(dialog){close();return;}
    if(edit){confirm(true);return;}
    awards.hide();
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
    if(k==='escape'){if(dialog?.back)dialog.back();else leave();return;}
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
      // The terrain input handler prevents the native Enter and Space clicks.
      const focus=document.activeElement;
      if(!dialog?.move&&k!=='e'&&focus?.tagName==='BUTTON'&&panel.contains(focus)){focus.click();return;}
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
  // Project a single button per action. Keep distant stations reachable at
  // the screen edge on phones. Only the button itself accepts a tap.
  const projected=new T.Vector3();
  function pinActions(){
    if(nav.className!=='sill pins'||nav.hidden)return;
    const w=innerWidth,h=innerHeight,r=Math.min(32,Math.max(23,h*.039));
    for(const b of nav.children){
      const o=b.anchor;
      if(!o)continue;
      projected.set(o.x,o.height,o.z).project(room.camera);
      const px=(1+projected.x)*w/2,edge=px<0?'left':px>w?'right':'here';
      if(b.dataset.edge!==edge)b.dataset.edge=edge;
      const x=Math.round(clamp(px,r+19,w-r-19));
      let y=Math.round(clamp((1-projected.y)*h/2-r-10,r+10,h-r-12));
      // When two destinations scroll off the same edge, stack their pins.
      for(let prev=b.previousElementSibling;prev;prev=prev.previousElementSibling){
        if(Math.abs(x-prev.pinX)<2*r+7&&Math.abs(y-prev.pinY)<2*r+7)
          y=Math.ceil(prev.pinY+2*r+7);
      }
      if(x!==b.pinX||y!==b.pinY){
        b.style.transform='translate('+x+'px,'+y+'px) translate(-50%,-50%)';
        b.pinX=x;b.pinY=y;
      }
    }
  }
  const hitBox=new T.Box3();
  function point(e){
    ray.setFromCamera({x:e.clientX/innerWidth*2-1,y:1-e.clientY/innerHeight*2},room.camera);
    const t=ray.ray.intersectPlane(floor,new T.Vector3());
    if(!t)return;
    if(!roomPins&&!visit.tour&&e.type==='pointerdown'&&['west','east'].includes(visit.owner)){
      // A tap on the neighbour starts a chat.
      const body=ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),-.6),new T.Vector3());
      if(body&&Math.hypot(body.x-room.resident[0],body.z-room.resident[1])<.5){converse(visit.owner);return;}
    }
    if(!roomPins&&!visit.tour&&visit.owner==='host'&&e.type==='pointerdown'){
      // Include the fronts of the stations and the mayor's coat. A single
      // horizontal plane misses taps below the worktop or the mayor's face.
      for(const o of room.obstacles){
        if(o.action===undefined)continue;
        hitBox.min.set(o.x-o.a-.14,.18,o.z-o.b-.17);
        hitBox.max.set(o.x+o.a+.14,o.height,o.z+o.b+.17);
        if(ray.ray.intersectsBox(hitBox)){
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
    if(pointer!=null||dialog||e.target!==panel||visit?.phase!=='inside')return;
    panel.setPointerCapture(e.pointerId);pointer=e.pointerId;point(e);
  };
  panel.onpointermove=e=>{if(pointer===e.pointerId&&visit?.phase==='inside')point(e);};
  panel.onpointerup=panel.onpointercancel=e=>{if(pointer===e.pointerId)pointer=null;};
  function frame(dt){
    clock+=dt;visit.time+=dt;dialog?.writer?.paint(dt);
    if(visit.phase==='sale'){
      // Reuse the conversation camera. Pip lifts the basket, reaches out,
      // and lets go as the mayor nods. Return control at the original spot.
      const t=reduced?3.5:visit.time;
      const lift=smooth(.52,.92,t),pass=smooth(.92,1.17,t),hold=lift*(1-smooth(1.36,1.72,t));
      strideStep(dt,false,false,false);
      for(const l of limbs)if(l.arm&&l.chain){
        l.g.rotation.z=-l.s*(.16-.37*hold);
        l.bend(-hold*(.62+.69*pass),-1.58*hold,-1.47*hold);
      }
      const host=visitor.g;
      host.perform?.(dt,clock,true,0,.08*hold);
      host.acceptBasket?.(smooth(.85,1.16,t)*(1-smooth(1.78,2.25,t)),Math.sin(Math.PI*smooth(1.5,2.13,t)));
      parcel.visible=t<1.99;
      parcel.scale.setScalar(.81*lift*(1-smooth(1.71,1.99,t)));
      room.draw(dt,null,true,host,-1,handoff);
      if(t>=1.8&&!visit.purse){
        const purse=visit.purse=document.createElement('aside');
        purse.className='handoffPurse';purse.innerHTML=coins(wallet.coins)+'<span>+'+visit.amount+'</span>';
        panel.insertBefore(purse,nav);
        handPoint.copy(parcel.position).project(room.camera);
        earn(visit.amount,{x:innerWidth*(1+handPoint.x)/2,y:innerHeight*(1-handPoint.y)/2,target:purse.querySelector('b')});
        wallet.flash=0;
      }
      if(t>=3.13){
        room.resetView();
        visit.purse.remove();visit.purse=null;visit.phase='inside';visit.time=0;
        store('shop');
      }
      return true;
    }
    if(visit.phase==='craft'){
      const t=visit.time-.24,end=morningCraftTime+morningPrizeTime;
      veil.style.opacity=1-smooth(0,.16,Math.min(Math.abs(t),Math.abs(t-end)));
      if(t>=end){
        bench.rig.visible=false;awards.hide();pos.copy(visit.from);
        visit.phase='inside';visit.time=0;pip.rotation.y=0;veil.style.opacity=0;
        strideStep(dt,false,false,false);crafted(visit.item,true);
      }else if(t>=0){
        const top=room.obstacles.find(o=>o.action===1);
        pos.set(top.x-.61,.35,top.z+top.b+.255);
        strideStep(dt,false,false,false);bench.rig.visible=true;
        bench.play(PIP2.refs,t,awards,visit.item,Math.PI-.34);
        // Follow the work first, then cheer just after Pip takes off.
        if(visitor){
          const host=visitor.g,cheer=t-morningCraftTime;
          host.rotation.y=Math.atan2(pos.x-room.resident[0],pos.z-room.resident[1]);
          host.perform?.(dt,clock,true,0,.32*smooth(.28,.76,cheer)-.13*smooth(.8,1.12,cheer));
          host.welcome?.((cheer-.37)*2.12,-1);
        }
        for(const beat of morningKnocks)if(t-dt<beat*morningCraftTime&&t>=beat*morningCraftTime)brookSound('hammer');
        if(t-dt<morningCraftTime&&t>=morningCraftTime)brookSound('morning');
      }
      room.draw(dt,null,false,null,bench.rig.visible?t:-1);return true;
    }
    if(flashTime>0&&(flashTime-=dt)<=0)flash.hidden=true;
    // Outdoors the lab draws the island. false hands the frame back to it.
    if(visit.phase==='settle'&&visit.time>=settleTime)stepOutside();
    if(outdoors()&&!hours(dt))return false;
    const waking=visit.phase==='wake';
    if(waking&&visit.time>=nightBeats.wake){
      visit.phase='inside';visit.woke=true;visit.time=0;keys.clear();pointer=target=null;
      pos.copy(visit.from);pip.rotation.set(0,Math.atan2(-pos.x,room.d-pos.z),0);
      veil.style.opacity=0;nav.hidden=false;last='';
      for(const tool of Object.values(gear))tool.visible=false;
      toast(icon('sun'),'God morgon, Pip!');
    }
    const lying=visit.phase==='settle'||visit.phase==='wake';
    // Waking plays lying down backwards, back to where Pip stood.
    const u=waking?settleTime*(1-visit.time/nightBeats.wake):visit.time;
    let moving=false;
    if(lying){
      const bed=furniture.get('bed'),a=bed.mesh.rotation.y,f=smooth(0,1.14,u),lie=smooth(1.05,1.74,u);
      if(!reduced&&!morningPrevious&&PIP2.refs?.campStride)morningBedPlace(pip,visit.from,bed,u,waking);
      else{
        pos.copy(visit.from).lerp(new T.Vector3(bed.x+.7*Math.sin(a),.69,bed.z+.7*Math.cos(a)),f);
        pos.y+=.19*Math.sin(Math.PI*f);
        pip.rotation.set(-1.57*lie,a,0,'YXZ');
      }
      veil.style.opacity=reduced?0:waking?1-smooth(0,.45,visit.time):smooth(settleTime-.45,settleTime,visit.time);
    }else if(visit.entry){
      pos.z=room.d+room.porch.exit-(room.porch.exit+1.16)*smooth(0,.68,u);moving=true;
      if(u>.68){
        visit.entry=false;
        if(visit.demo&&!dialog){if(visit.demo==='book')store('craft');else craftTool(visit.demo);}
      }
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
    strideStep(dt,moving,false,false);
    const r=PIP2.refs;
    if(r?.campStride&&!reduced&&!morningPrevious){
      r.expression(morningBlink(clock+1.63)<.48?1:0);
      if(lying)morningBedPose(r,u,waking);
      else if(dialog?.writer&&visitor){
        pip.rotation.y=Math.atan2(room.resident[0]-pos.x,room.resident[1]-pos.z);
        morningConversation(r,dialog,dt,0);
      }
    }
    const b=visit.reward;
    if(b){
      awards.hide();
      b.time+=dt;
      if(moving||dialog||edit||lying||b.time>=b.duration){
        if(!moving&&!lying)pip.rotation.y=b.yaw;
        visit.reward=null;
      }else awards.show(b.item,landingPose(b,b.time/b.duration));
    }
    options();room.draw(dt,edit,roomPins&&rack.className==='tentTalk',visitor?.g);
    pinActions();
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
    rouse();
    for(let i=0;visit&&i<4;i++)leave();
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
  // The pitched tent the lab films while Pip sleeps, or null. u runs 0 to 1
  // over the whole night, for one unbroken camera move.
  function sleepView(){
    if(!outdoors())return null;
    const home=plan?.homes?.find(h=>h.owner==='pip')?.pos,order=Object.keys(nightHours),i=order.indexOf(visit.phase);
    const total=order.reduce((sum,k)=>sum+nightBeats[k],0);
    let before=0;
    for(let j=0;j<i;j++)before+=nightBeats[order[j]];
    return {phase:visit.phase,time:visit.time,u:Math.min(1,(before+visit.time)/total),
      x:home?home[0]:visit.x,z:home?home[1]:visit.z-1.78,dawned:!!visit.dawned,still:reduced};
  }
  return {saleBasket,tour,enter,frame,key,leave,buy,craftTool,furniture,decorate,adjust,confirm,sleep,speak,converse,exportState,restoreState,
    get workshop(){return rooms.host;},get sleepView(){return sleepView();},
    get visit(){return visit;},get editing(){return edit;},get dialog(){return dialog;},get goods(){return [...goods];}};
}
