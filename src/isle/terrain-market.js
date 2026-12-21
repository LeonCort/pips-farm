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
  // The one action for the piece of furniture next to Pip. It has a fixed spot
  // of its own, so it never covers the room or moves another button.
  const useButton=document.createElement('button'),beside={o:null,seat:0,mark:''};
  useButton.type='button';useButton.className='hmUse';useButton.hidden=true;
  // Five big keys while Pip sits at the piano, and one plain notice, with the
  // way back, whenever something plays without a sound.
  const keyboard=document.createElement('div'),hushed=document.createElement('button');
  keyboard.className='hmKeys';keyboard.hidden=true;keyboard.setAttribute('role','group');keyboard.setAttribute('aria-label','Flygelns tangenter');
  hushed.type='button';hushed.className='hmHush';hushed.hidden=true;
  for(const el of [rack,veil,hint,flash,dream,useButton,keyboard,hushed,nav])panel.appendChild(el);
  flash.className='tentFlash';flash.hidden=true;flash.setAttribute('role','status');
  hint.className='tentHint';hint.hidden=true;
  veil.className='tentVeil';veil.setAttribute('aria-hidden','true');
  dream.className='tentNight';dream.hidden=true;dream.setAttribute('role','status');
  nav.setAttribute('role','toolbar');
  const rooms={},keys=new Set(),stale=new Set(),furniture=new Map(),goods=new Set(['bed']);
  // Plant and stool are plain goods. The lamp and the golden rod come bundled
  // with a display that changes the workshop: one picture, one price.
  const shop={plant:['Blomkruka',8],stool:['Pall',12],light:['Lampmonter med golvlampa',20],goldRod:['Fiskemonter med guldspö, snabbare napp',32]};
  const recipes=plan.workshop?travelRecipes:islandRecipes;
  const materials=[...new Set(Object.values(recipes).flatMap(cost=>Object.keys(cost)))];
  const madeTool=k=>owned.has(k)||k==='incline'&&plan.inclineBuilt;
  const affordable=k=>Object.entries(recipes[k]).every(([item,num])=>bag[item]>=num);
  const canBuild=()=>Object.keys(recipes).some(k=>!madeTool(k)&&affordable(k));
  // Short shop names and one reason to want each thing.
  const shopWords={plant:['Blomkruka','Fin vid sängen.'],stool:['Pall','Skön att sitta på.'],light:['Golvlampa','Lampa och ny hylla.'],goldRod:['Guldspö','Spö och ny hylla.']};
  const benchWords={pole:'Hoppa över ån.',ladder:'Klättra upp och ner.',incline:'Bygg en trappa som står kvar.',rod:'Fånga fisk i ån.',net:'Fånga fjärilar.'};
  const titles={bed:'Fältsäng',plant:'Blomkruka',stool:'Pall',light:'Golvlampa'};
  // Turned on and changed with a tap where they stand, like a lamp.
  const playable=kind=>['beat','tape','tv'].includes(kind);
  const player=hmPlayer(key=>furniture.get(key)),hands=hmPlayingHands(player);
  let room,visit,dialog,edit,visitor,pointer,target,clock=0,last='',current,flashTime=0;
  // Seconds for each part of the night, and the hours it covers (0 sunrise,
  // .62 sunset, .7 to .94 night). The outdoor morning keeps its clock at .26.
  const nightBeats=reduced?{evening:1,night:1.3,morning:1.7,wake:.5}:{evening:2.8,night:3.4,morning:3.8,wake:1.3};
  const nightHours={evening:[.585,.665],night:[.665,.975],morning:[.975,1.26]};
  const dawnHour=1.07,settleTime=reduced||morningPrevious?2.42:morningBedTime;
  const cast={get pip(){return morningName;},host:'Borgmästaren',west:'Rut',east:'Tage'};
  const pos=pip.position;
  let house=hmHouse();
  const homeEditor=new URLSearchParams(location.search).get('home')==='previous'&&new URLSearchParams(location.search).has('practice')?null:hmEditor(craft,furniture,pos);
  Object.assign(titles,{mat:'Vävd matta',table:'Litet bord',mug:'Mugg',mug2:'Mugg 2'});


  // Local pictures in the backpack's ink style, for controls the pack has no art for.
  const svg=inner=>'<svg viewBox="0 0 56 56" aria-hidden="true" fill="none" stroke="#61432f" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round">'+inner+'</svg>';
  const arrow='<path d="M10 28H44M30 13L45 28L30 43" stroke-width="7"/>';
  const art={
    quilt:'<path fill="#a7653a" d="M7 27V16Q28 1 49 16V27Z"/><path d="M8 44V50M48 44V50" stroke-width="6"/><rect x="11" y="18" width="15" height="10" rx="4" fill="#fff9e8"/><rect x="30" y="18" width="15" height="10" rx="4" fill="#fff9e8"/><path fill="#f6c25a" d="M5 27H51V45H5Z"/><path fill="#e4694f" d="M5 27H20V36H5ZM36 27H51V36H36ZM20 36H36V45H20Z"/><path fill="#4f9f92" d="M20 27H36V36H20Z"/>',
    sofa:'<path d="M13 46V51M43 46V51" stroke-width="5"/><path fill="#55b0a4" d="M8 34Q5 9 18 8Q28 9 28 18Q28 9 38 8Q51 9 48 34Z"/><path d="M18 30V14M12 29L11 18M24 29L25 18M38 30V14M32 29L31 18M44 29L45 18" stroke-width="2"/><rect x="10" y="29" width="36" height="13" rx="5" fill="#2f918b"/><path d="M28 30V41"/><rect x="3" y="24" width="10" height="22" rx="5" fill="#2f918b"/><rect x="43" y="24" width="10" height="22" rx="5" fill="#2f918b"/>',
    monstera:'<path d="M28 38Q27 26 17 18M28 38Q30 26 40 14M28 38Q34 30 45 30" stroke="#3f7a43" stroke-width="3"/><path fill="#5aa552" d="M4 22Q3 8 17 7L15 12L22 9L20 15L27 15Q25 28 11 28L12 22L7 25Z"/><path fill="#3f8b4d" d="M30 17Q28 4 42 2L41 8L48 5L46 11L53 13Q49 24 37 23L38 17L33 20Z"/><path fill="#5aa552" d="M38 34Q39 25 48 25L53 30Q50 38 42 38Z"/><path fill="#fff0d0" d="M16 37H40L36 53H20Z"/><path d="M18 45H38" stroke="#e4694f" stroke-width="4"/>',
    smallMat:'<g fill="none" stroke-linecap="round" transform="matrix(1 0 0 .86 0 4)"><g stroke-width="10.5"><circle cx="28" cy="28" r="19.5" stroke="#e4694f" stroke-dasharray="0 20.42"/><circle cx="28" cy="28" r="19.5" stroke="#f6c25a" stroke-dasharray="0 20.42" stroke-dashoffset="10.21"/></g><circle cx="28" cy="28" r="17" fill="#2f918b"/><circle cx="28" cy="28" r="14.2" stroke="#8fd0bf" stroke-width="2.4" stroke-dasharray="0 7.44"/><circle cx="28" cy="28" r="11.4" fill="#fff0cf"/><circle cx="28" cy="28" r="5.7" stroke="#e4694f" stroke-width="6" stroke-dasharray="0 5.97"/><circle cx="28" cy="28" r="2.9" fill="#ffc84f"/></g>',
    piano:'<path d="M12 44V52M42 40V52" stroke-width="5"/><path fill="#1f706c" d="M8 27L18 5Q34 3 41 10Q50 16 52 27Z"/><path fill="#ffc84f" stroke-width="2" d="M22 25A9 9 0 0 1 40 25Z"/><path fill="#2f8f86" d="M5 27H52V39Q44 44 34 41H5Z"/><path fill="#fff3d8" d="M5 31H28V39H5Z"/><path d="M11 31V36M17 31V36M23 31V36" stroke-width="3"/>',
    metronome:'<path fill="#2f8f86" d="M20 6H36L47 50H9Z"/><path fill="#fff0cf" d="M23 13H33L39 40H17Z"/><path d="M28 39L41 9" stroke="#4b2f2a" stroke-width="4"/><circle cx="37" cy="18" r="6" fill="#e4694f"/><path d="M8 50H48" stroke-width="6"/>',
    tape:'<path d="M14 15V7H42V15" stroke="#2f8f86" stroke-width="5"/><rect x="4" y="15" width="48" height="34" rx="8" fill="#e4694f"/><rect x="9" y="20" width="38" height="20" rx="4" fill="#fff0cf"/><circle cx="19" cy="30" r="7" fill="#7a4a35"/><circle cx="37" cy="30" r="7" fill="#7a4a35"/><path d="M19 30v.1M37 30v.1" stroke="#ffc84f" stroke-width="6"/><path d="M17 45H39" stroke="#ffc84f" stroke-width="4"/>',
    tv:'<path d="M20 8Q28 0 36 8" fill="#f0b54f"/><rect x="3" y="8" width="50" height="38" rx="7" fill="#a7653a"/><rect x="8" y="13" width="40" height="25" rx="3" fill="#7fd2dc"/><path fill="#ffc84f" d="M20 33A8 8 0 0 1 36 33Z"/><path fill="#2f8f86" d="M8 32Q18 27 28 32T48 32V38H8Z" stroke-width="2"/><path d="M14 42H30M40 42h1" stroke="#ffe0a2" stroke-width="3"/>',
    note:'<path d="M22 42V12L42 8V36" stroke-width="5"/><ellipse cx="16" cy="43" rx="8" ry="6" fill="#e4694f"/><ellipse cx="36" cy="38" rx="8" ry="6" fill="#e4694f"/>',
    halt:'<rect x="12" y="12" width="32" height="32" rx="6" fill="#e4694f"/>',
    hush:'<path fill="#fff6e4" d="M6 21H15L28 10V46L15 35H6Z"/><path d="M36 20L51 36M51 20L36 36" stroke="#c5523a" stroke-width="6"/>',
    velvet:'<path d="M14 26L11 48M42 26L45 48M28 27V43" stroke-width="6"/><ellipse cx="28" cy="24" rx="22" ry="12" fill="#fdaf56"/><ellipse cx="28" cy="19" rx="22" ry="12" fill="#db495e"/><path d="M17 18H39" stroke-dasharray="2 7" stroke="#ffe0a2"/>',
    tide:'<circle cx="28" cy="28" r="24" fill="#177974"/><circle cx="28" cy="28" r="19" fill="#fff3c6" stroke="#edb642" stroke-width="4"/><path d="M28 15V28L38 33" stroke-width="4"/>',
    reading:'<ellipse cx="28" cy="46" rx="12" ry="4" fill="#f3b84f"/><circle cx="28" cy="37" r="10" fill="#299c9b"/><path fill="#ffc34c" d="M17 7H39L48 29H8Z"/><path d="M22 11L19 24" stroke="#fff4c4" stroke-width="4"/>',
    pendant:'<path d="M20 5H36M28 5V24" stroke-width="5"/><circle cx="28" cy="39" r="10" fill="#ffdf78"/><path fill="#249d8a" d="M6 36L21 19H35L50 36Z"/><path d="M8 36H48" stroke="#ee9c3e" stroke-width="4"/>',
    cottage:'<path fill="#ffe5ae" d="M8 24L28 6L48 24V50H8Z"/><path d="M4 26L28 4L52 26" stroke="#df6947" stroke-width="7"/><path fill="#399187" d="M20 50V29H36V50Z"/><circle cx="28" cy="19" r="5" fill="#ffb940"/>',
    mat:'<path fill="#d6924a" d="M4 38L17 11H39L52 38Z"/><path fill="#fff1bc" d="M17 28L28 17L39 28L28 35Z"/><path d="M9 39v5m8-5v5m8-5v5m8-5v5m8-5v5m7-5v5"/>',
    table:'<path d="M12 21L11 46M44 21L45 46" stroke-width="6"/><path fill="#31958b" d="M9 18H47V33H9Z"/><ellipse cx="28" cy="17" rx="23" ry="9" fill="#edb870"/><circle cx="28" cy="29" r="2" fill="#ffdb74"/>',
    mug:'<path d="M38 20Q56 16 48 32L39 36" stroke-width="5"/><path fill="#208781" d="M7 16Q8 51 24 46Q40 51 41 16Z"/><ellipse cx="24" cy="16" rx="17" ry="6" fill="#fff2cb"/><path d="M21 31h6" stroke="#ffd779" stroke-width="6"/>',
    undo:'<path d="M6 22H30Q50 22 45 38Q42 47 23 45M18 10L6 22L18 33" stroke-width="6"/>',
    host:'<circle cx="13" cy="17" r="8" fill="#a8693d"/><circle cx="43" cy="17" r="8" fill="#a8693d"/><circle cx="28" cy="31" r="21" fill="#c58550"/><ellipse cx="28" cy="38" rx="11" ry="8" fill="#ffe6b8"/><path d="M24 35H32L28 39Z" fill="#61432f"/><circle cx="19" cy="27" r="2" fill="#61432f"/><circle cx="37" cy="27" r="2" fill="#61432f"/><path d="M14 13H42L38 3H18Z" fill="#2c877b"/>',
    west:'<path d="M17 26Q6 0 16 3Q26 6 25 24M31 24Q30 6 40 3Q50 0 39 26" fill="#fff0dc"/><path d="M17 20Q13 9 17 8M39 20Q43 9 39 8" stroke="#f49a9a" stroke-width="4"/><ellipse cx="28" cy="36" rx="19" ry="16" fill="#fff0dc"/><circle cx="20" cy="33" r="2" fill="#61432f"/><circle cx="36" cy="33" r="2" fill="#61432f"/><path d="M25 39H31L28 42Z" fill="#f49a9a"/>',
    east:'<circle cx="26" cy="27" r="20" fill="#ffd95e"/><path d="M26 7Q28 1 34 3" stroke-width="4"/><path d="M34 30Q54 26 53 35Q48 43 34 39Z" fill="#f58a35"/><circle cx="22" cy="23" r="2.4" fill="#61432f"/>',
    talk:'<path d="M6 10H50V38H27L15 50V38H6Z" fill="#fff6d2"/><circle cx="18" cy="24" r="3" fill="#61432f"/><circle cx="28" cy="24" r="3" fill="#61432f"/><circle cx="38" cy="24" r="3" fill="#61432f"/>',
    stall:'<path d="M6 22L11 6H45L50 22Z" fill="#e8674a"/><path d="M19 6L17 22M28 6V22M37 6L39 22" stroke="#fff6d2" stroke-width="4"/><path d="M10 22V50H46V22" fill="#fff0c9"/><circle cx="28" cy="36" r="9" fill="#ffdc61"/><path d="M23 39Q22 31 33 31Q32 41 23 39Z" fill="#f4a323"/>',
    furnish:'<path d="M17 21H39V37H17Z" fill="#60c5aa"/><path d="M28 4V14M23 9L28 4L33 9M28 52V42M23 47L28 52L33 47M4 29H12M8 24L4 29L8 34M52 29H44M48 24L52 29L48 34" stroke-width="4"/>',
    put:'<path d="M28 5V34M17 24L28 35L39 24" stroke-width="7"/><path d="M8 48H48" stroke-width="7" stroke="#2c877b"/>',
    stepsDown:'<path d="M5 50V13H17V24H28V35H39V46H51V50Z" fill="#ffc863"/><path d="M32 8L47 23M47 9V23H33" stroke-width="6"/>',
    stepsUp:'<path d="M51 50V13H39V24H28V35H17V46H5V50Z" fill="#ffc863"/><path d="M9 27L23 12M9 12H23V26" stroke-width="6"/>',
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
  art.mug2=art.mug;
  const icon=id=>{const k=String(id).split('#')[0];return pack.icons[k]||(art[k]?svg(art[k]):'');};
  const face=owner=>owner==='pip'?icon('door'):icon(owner||'mail');
  const then='<span class="tentThen">'+svg(arrow)+'</span>';
  // Serial IDs identify purchases. Display numbers count only matching pieces.
  const copyNames=new Map();
  function labelCopies(stock){
    const counts=new Map();
    copyNames.clear();
    for(const id of stock){
      const k=hmKind(id);
      counts.set(k,(counts.get(k)||0)+1);
    }
    const seen=new Map();
    for(const id of stock){
      const k=hmKind(id),n=(seen.get(k)||0)+1;
      seen.set(k,n);
      if(id.includes('#'))copyNames.set(id,hmCatalog[k].name+(counts.get(k)>1?' '+n:''));
    }
  }
  const names=k=>copyNames.get(k)||titles[k]||pack.names[k]||k;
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
  const singular={timber:'stock',granite:'granitbit',wood:'gren',stone:'sten',fish:'fisk',fossil:'fossil',bug:'fjäril',shell:'snäcka'};
  const counted=(k,n)=>n===1?singular[k]:names(k).toLowerCase();
  const definite={mat:'mattan',table:'bordet',mug:'muggen',mug2:'muggen',bed:'sängen',plant:'blomkrukan',stool:'pallen',light:'lampan'};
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
    flash.classList.remove('hmWelcome','hmSwitch');flash.innerHTML=html+'<span>'+label+'</span>';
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
    const job=chat?.(owner)||(stage()?.actor===owner?stage():{actor:owner,lines:[guidance?.()||stage()?.tip||'Hej '+morningName+'!'],tipOnly:true});
    const story=!job.tipOnly&&job===stage();
    menu(cast[owner]);
    // A conversation sits along the bottom edge, clear of both faces.
    rack.className='tentTalk';
    const next=()=>{
      if(dialog.writer.finish())return;
      close();
      if(!story&&!job.gathering&&!job.sideInvite)return;
      const coins=wallet.coins;
      complete(job);
      if(job.reward&&owned.has(job.reward))
        note(icon(job.reward)+then+icon('pack'),pack.names[job.reward]+' ligger i ryggsäcken!','En gåva!',job.reward);
      else if(job.pay||wallet.coins>coins)visit.reward=morningReceipt('coin');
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
      owner==='pip'&&!bedHere()?icon('bed')+icon('turn')+then+icon('put'):lead(stage()));
    const [from,...body]=text.split(' · ');
    note('<span class="tentStamp">'+icon('mail')+'</span>'+pictures,body.join(' · ')||from,!body.length?'Brev':from.startsWith('Till ')?'Brev till '+morningName:'Brev från '+from);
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
    if(house.level&&k!=='goldRod'&&hmStock(house,goods).length-furniture.size-away.length>=hmCapacity(house))
      return note(icon('shelf'),'Förvaringen är full.');
    homeEditor?.clear();wallet.coins-=shop[k][1];goods.add(k);
    if(k==='goldRod')wallet.goldRod=true;
    showcase();brookSound('basket');
    if(k==='goldRod')note(icon('goldRod')+then+icon('fast'),'Du köpte guldspöt! Nu nappar fisken fortare.','Tack för köpet!',k);
    else note((k==='light'?icon('shelf'):'')+icon(k)+then+icon('door'),
      k==='light'?'Du köpte en golvlampa! Den väntar hemma.':'Du köpte en '+shopWords[k][0].toLowerCase()+'! Den väntar hemma.','Tack för köpet!');
  }
  let bench;
  function craftTool(k){
    if(!Object.prototype.hasOwnProperty.call(recipes,k))return;
    const cost=recipes[k];
    if(visit?.owner!=='host'||visit.phase!=='inside'||!cost||madeTool(k)||k==='rod'&&lesson()<2)return;
    if(!affordable(k))return;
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
    note(Object.keys(cost).map(icon).join('')+then+icon(k),plan.workshop?names(k)+' · '+benchWords[k]:(k==='rod'?'Ditt fiskespö är klart! ':'Din håv är klar! ')+(k==='rod'?'Kasta där fisken simmar.':'Fånga fjärilar med den.'),'Bra byggt!',shown?null:k);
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
  // The editor owns just one room. Other rooms keep plain placement records,
  // never cloned inventory. Cached room shells have no furniture while away.
  let wing='',away=[];
  const homeFinish=()=>wing?house.rooms[wing]:house;
  const bedHere=()=>furniture.get('bed')||[...furniture.values()].find(hmIsBed);
  function layout(){
    const here=homeEditor.snapshot();
    return away.concat(wing?here.map(o=>({...o,room:wing})):here);
  }
  function loadRoom(id,all,packed){
    wing=id;
    away=all.filter(o=>(o.room||'')!==id);
    homeEditor.restore(all.filter(o=>(o.room||'')===id),hmWidth(id,house.level),packed,id?6:hmStages[house.level].size);
  }
  function changeRoom(id){
    if(visit?.owner!=='pip'||visit.phase!=='inside'||edit||dialog||visit.seat||visit.tour||id===wing)return;
    const door=(wing?rooms.pip:room).doors.find(o=>o.id===(id||wing));
    if(!door||wing&&id)return;
    player.stop();
    if(id){
      house.rooms??={};
      house.rooms[id]??={wall:door.turn===1?1:2,floor:id==='cellar'?2:door.turn%2,dim:false};
    }
    loadRoom(id,layout(),homeEditor.packed);
    room=rooms[id||'pip']??=campCanvas(craft,'pip',homeFinish(),id);
    room.scene.add(pip);room.furnished=true;homeEditor.sync(room);room.resetView();
    if(id)pos.set(0,.04,room.d-.65);
    else if(door.landing)pos.set(door.landing.x,.04,door.landing.z);
    else pos.set(door.x*.9,.04,door.z*.9);
    pip.rotation.y=id?Math.PI:Math.atan2(-door.x,-door.z);
    panel.setAttribute('aria-label',id?door.name:'Stora rummet');
    // A key still held from the last room must be released before it walks
    // here, or its repeats would carry Pip straight back.
    for(const k of keys)stale.add(k);
    visit.entry=false;visit.walk=null;keys.clear();pointer=press=target=null;last='';flash.hidden=true;
    brookSound('fabric');options();
  }
  function rebuildHome(){
    const all=layout(),packed=homeEditor.packed;
    const main=all.filter(o=>!o.room);
    const planMove=house.level>=2?hmReflow(main,house.level):{pieces:main,packed:[],moved:0};
    if(!planMove)throw Error('Missing safe bed position');
    loadRoom(wing,all.filter(o=>o.room).concat(planMove.pieces),packed.concat(planMove.packed));
    hmExterior(plan,craft,house);
    rooms.pip=campCanvas(craft,'pip',house);
    room=wing?rooms[wing]:rooms.pip;
    homeEditor.sync(room);room.furnished=true;
    // Pip may have fallen asleep where last night's builders put a door.
    const fresh=room.doors.find(d=>d.level===house.level);
    // Get up beside the bed as it stands now, never inside a moved piece.
    const cot=visit.cot,bed=cot&&(furniture.get(cot.key)||bedHere());
    if(!wing&&(planMove.moved||fresh&&hmOverlap({x:visit.from.x,z:visit.from.z,a:.24,b:.24},fresh))){
      visit.from.set(0,.04,room.d-.65);
      const side=bed&&hmPath(solids().concat(room.doors),room,visit.from,bed)?.at(-1);
      if(side){visit.from.x=side.x;visit.from.z=side.z;}
    }
    if(bed)visit.cot=berth(bed,visit.from);
  }
  function styleHome(){
    menu('Husets utsida');words('Husets utsida','tentTitle');
    const choices=[],draft={...house};
    rack.className='tentStore hmFacade';
    const card=document.createElement('canvas');
    card.width=480;card.height=344;rack.appendChild(card);
    const preview=()=>hmPostcard(card,plan,craft,draft);
    preview();
    const grid=document.createElement('section');rack.appendChild(grid);
    for(const [id,min,label] of hmStyles){
      const options=hmStyleOptions(house,id);
      if(house.level<min)continue;
      const paint=()=>{
        const i=draft[id]||0,c=options[i]||campFabrics[plan.homes.find(o=>o.owner==='pip').colour];
        tile.innerHTML=(id==='side'?icon(c):'<i style="background:'+c+'"></i>')+'<strong>'+label+'</strong><small>'+(i+1)+' / '+options.length+'</small>';
      };
      const tile=button(grid,'',()=>{i=choices.indexOf(tile);dialog.move(0);draft[id]=((draft[id]||0)+1)%options.length;paint();preview();},label);
      paint();choices.push(tile);
    }
    const row=strip('','marketExtras');row.removeAttribute('aria-hidden');
    const back=()=>store('home');
    choices.push(button(row,icon('no')+word('Avbryt'),back,'Avbryt'));
    choices.push(button(row,icon('ok')+word('Klar'),()=>{
      Object.assign(house,draft);hmExterior(plan,craft,house);close();brookSound('fabric');
    },'Spara utsidan'));
    let i=0;
    dialog.move=d=>{i=(i+d+choices.length)%choices.length;choices.forEach((v,n)=>v.classList.toggle('campSelected',n===i));choices[i].scrollIntoView?.({block:'nearest'});};
    dialog.back=back;dialog.ok=()=>choices[i].click();dialog.move(0);
  }
  function project(){
    const next=hmStages[house.level+1],pay=house.balance>0;
    if(house.order)return note(icon('bed')+then+icon('cottage'),'Stugan är klar när du vaknar!','I morgon');
    if(!pay&&!next&&hmNextStorage(house)){
      const [slots,cost]=hmNextStorage(house);
      menu('Mer förvaring');words('Mer förvaring','tentTitle');
      strip(icon('shelf')+'<b>'+hmCapacity(house)+'</b>'+then+icon('shelf')+'<b>'+slots+'</b>','tentStrip tentCard hmStorageCard');
      words('Betala '+cost+' mynt nu. Du har '+wallet.coins+'.');
      const row=strip('','marketExtras');row.removeAttribute('aria-hidden');
      const back=button(row,icon('no')+word('Tillbaka'),()=>store('shop'),'Tillbaka');
      const buy=button(row,icon('shelf')+coins(cost),()=>{
        if(!buy.isConnected||!hmProject(house,wallet,'storage'))return;
        brookSound('basket');note(icon('shelf')+'<b>'+slots+'</b>','Nu får fler saker plats!','Mer förvaring');
      },'Köp förvaring');
      buy.className='hmBuyStore';buy.disabled=wallet.coins<cost;
      let selected=back;
      const pick=b=>{selected=b;for(const v of [back,buy])v.classList.toggle('campSelected',v===b);};
      for(const b of [back,buy])b.onfocus=()=>pick(b);
      dialog.move=()=>pick(selected===back&&!buy.disabled?buy:back);pick(back);dialog.ok=()=>selected.click();dialog.back=back.onclick;return;
    }
    if(!pay&&!next)return note(icon('cottage')+icon('ok'),'Allt är betalt!','Din stuga');
    const amount=pay?Math.min(wallet.coins,house.balance,house.level>1?24:4):next.price;
    const preview=!pay&&house.level?hmReflow(homeEditor.snapshot(),house.level+1):null;
    menu('Din stuga');words(pay?'Din stuga':next.name,'tentTitle');
    strip((!pay&&house.level?hmPlanIcon(house.level+1):icon('cottage'))+then+coins(pay?house.balance:amount),'tentStrip tentCard');
    words(pay?house.balance+' mynt kvar. Du har '+wallet.coins+'.':(house.level>=5?'10 × 6':house.level===1?'8 × 8':'6 × 6')+' rutor och '+next.slots+' förvaringsplatser. Sov en natt, betala sedan i din takt.');
    if(preview?.moved)words('Vi flyttar '+preview.moved+(preview.moved===1?' sak':' saker')+' för att göra plats.');
    const row=strip('','marketExtras');row.removeAttribute('aria-hidden');
    const back=button(row,icon('no')+word('Tillbaka'),()=>store('shop'),'Tillbaka');
    const label=pay?(amount?'Betala '+amount:'Spara först'):'Bygg';
    const yes=button(row,icon(amount?'ok':'lock')+word(label),()=>{
      if(!yes.isConnected||!hmProject(house,wallet,pay?'pay':'order'))return;
      brookSound('basket');
      if(pay&&house.balance)note(coins(amount)+then+icon('cottage'),house.balance+' mynt kvar.','Tack!');
      else note(icon('cottage')+icon('ok'),pay?(house.level===7?'Nya färger till huset! Byt gratis när du vill.':'Hela stugan är betald!'):'Sov i din säng så bygger vi stugan.','Din stuga');
    },pay?label:'Beställ stuga');
    yes.className='hmAccept';yes.disabled=pay&&!amount;
    let selected=back;
    function select(b){
      selected=b;
      for(const choice of [back,yes])choice.classList.toggle('campSelected',b===choice);
    }
    for(const choice of [back,yes])choice.onfocus=()=>select(choice);
    select(back);
    dialog.move=()=>select(selected===back&&!yes.disabled?yes:back);
    dialog.ok=()=>selected.click();dialog.back=back.onclick;
  }
  function decorShop(build,confirm){
    const from=()=>store(build?'craft':'shop'),title=build?'Bygg möbler':'Köp möbler';
    const reason={full:'Förvaringen är full.',short:'Samla mer först.',reserved:'Spara till uppdraget.',coins:'Spara fler mynt.'};
    const acquire=(k,commit)=>hmAcquire(house,goods,{size:furniture.size+away.length},wallet,bag,reserve,k,commit);
    const price=k=>build?Object.entries(hmCatalog[k].cost).map(([m,n])=>icon(m)+'<b>'+n+'</b>').join(' '):coins(hmCatalog[k].price);
    menu(title);words(confirm?hmCatalog[confirm].name:title,'tentTitle');
    const choices=[];
    if(confirm){
      strip(icon(confirm)+then+price(confirm),'tentStrip tentCard');
      const row=strip('','marketExtras');row.removeAttribute('aria-hidden');
      choices.push(button(row,icon('no')+word('Tillbaka'),()=>decorShop(build),'Tillbaka'));
      const yes=button(row,icon('ok')+word(build?'Bygg':'Köp'),()=>{
        if(!yes.isConnected)return;
        const fail=acquire(confirm,true);
        if(fail)return note(icon('lock'),reason[fail]);
        homeEditor.clear();brookSound(build?'fabric':'basket');
        note(icon(confirm)+then+icon('shelf'),'Finns hemma under Möblera.',hmCatalog[confirm].name);
      },(build?'Bygg ':'Köp ')+hmCatalog[confirm].name);
      yes.className='hmAccept';choices.push(yes);
    }else{
      rack.className='tentStore hmShelf hmCatalog';
      strip(build?['wood','stone'].map(m=>icon(m)+'<b>'+Math.max(0,(bag[m]||0)-reserve(m))+'</b>').join(' '):coins(wallet.coins));
      const grid=document.createElement('section');rack.appendChild(grid);
      for(const [k,item] of Object.entries(hmCatalog)){
        if(!!item.cost!==build||house.level<item.min)continue;
        const fail=acquire(k,false);
        const tile=button(grid,icon(k)+'<strong>'+item.name+'</strong><small>'+price(k)+'</small>'+(fail?'<em>'+reason[fail]+'</em>':''),()=>decorShop(build,k),item.name);
        tile.disabled=!!fail;choices.push(tile);
      }
      choices.push(button(rack,icon('no')+word('Tillbaka'),from,'Tillbaka'));
      choices.at(-1).className='tentOk';
    }
    let i=choices.findIndex(b=>!b.disabled);
    const mark=()=>{choices.forEach((b,n)=>b.classList.toggle('campSelected',i===n));choices[i].scrollIntoView?.({block:'nearest'});};
    dialog.move=step=>{
      const cards=choices.length-1,row=!confirm&&Math.abs(step)>1&&rack.querySelector('section');
      if(!row)i=(i+Math.sign(step)+choices.length)%choices.length;
      else if(cards){
        // Up and down follow the columns on screen. The way back comes last.
        const wide=getComputedStyle(row).gridTemplateColumns.split(' ').length,next=i+Math.sign(step)*wide;
        i=i===cards?step<0?cards-1:0:next<0||next>=cards&&Math.floor(i/wide)===Math.floor((cards-1)/wide)?cards:Math.min(next,cards-1);
      }
      while(choices[i].disabled)i=(i+Math.sign(step)+choices.length)%choices.length;
      mark();
    };
    dialog.back=confirm?()=>decorShop(build):from;dialog.ok=()=>choices[i].click();mark();
  }
  function store(mode){
    flash.hidden=true;flashTime=0;
    const build=mode==='craft',packUp=mode==='pack',home=mode==='home'||packUp;
    const elsewhere=new Set(away.map(o=>o.key)),finish=homeFinish();
    const stock=hmStock(house,goods).filter(k=>!elsewhere.has(k)),used=stock.length-furniture.size;
    const copies=new Map();
    if(home){
      labelCopies(hmStock(house,goods));
      // Stack interchangeable unused copies only. Never hide a packed pair.
      if(stock.length>60&&!packUp){
        const grouped=new Map(),first=new Map(),sets=new Map();
        for(const child of homeEditor.packed)sets.set(child.on,(sets.get(child.on)||[]).concat(child));
        for(const [base,tops] of sets){
          const set=hmKind(base)+'/'+tops.map(o=>[o.slot||0,hmKind(o.key),o.turn,!!o.off].join()).sort().join(';');
          grouped.set(base,'base/'+set);
          for(const o of tops)grouped.set(o.key,'top/'+set+'/'+(o.slot||0));
        }
        let write=0;
        for(const k of stock){
          if(!furniture.has(k)&&k.includes('#')){
            const kind=grouped.get(k)||hmKind(k),id=first.get(kind);
            if(id){copies.set(id,(copies.get(id)||1)+1);continue;}
            first.set(kind,k);
          }
          stock[write++]=k;
        }
        stock.length=write;
      }
    }
    const capacity=hmCapacity(house);
    menu(home?'Möblera':build?'Verkstaden':'Öboden, du har '+wallet.coins+' mynt');
    rack.className=build&&plan.workshop?'tentStore hmShelf travelBench':'tentStore hmShelf';
    const head=strip(home?icon('furnish'):build?icon('bench')+materials.map(k=>'<span class="tentCount">'+icon(k)+'<b>'+(bag[k]||0)+'</b>'+(plan.workshop?'':word(counted(k,bag[k])))+'</span>').join(''):
      icon('stall')+'<span class="tentCount tentPurse">'+coins(wallet.coins)+word('mynt')+'</span>','tentStrip tentHead');
    // The room's name leads the row, written. The counts stay as pictures.
    head.removeAttribute('aria-hidden');
    const title=document.createElement('strong');title.textContent=packUp?'Lägg undan':home?'Möblera':build?'Bänken':'Öboden';
    head.insertBefore(title,head.firstChild);
    const grid=document.createElement('section');rack.appendChild(grid);
    const buttons=[];
    if(home&&capacity){
      const line=strip('','marketExtras hmDecor');line.removeAttribute('aria-hidden');rack.insertBefore(line,grid);
      const add=(html,fn,label)=>buttons.push(button(line,html,fn,label));
      if(capacity>=800){
        const counter=document.createElement('b');counter.textContent=used+'/'+capacity;head.querySelector('svg').outerHTML=icon('shelf');head.appendChild(counter);
      }
      add(icon(packUp?'furnish':'shelf')+(capacity>=800?'':word(used+'/'+capacity)),()=>store(packUp?'home':'pack'),packUp?'Möblera igen':'Förvaring');
      for(const [k,colors,title] of [['wall',hmWalls,'Tapet'],['accent',hmWalls,'Fond'],['floor',hmFloors,'Golv']])
        add('<i style="background:'+colors[((finish[k]??finish.wall)+1)%colors.length]+'"></i>'+word(title),()=>{finish[k]=((finish[k]??finish.wall)+1)%colors.length;room.refresh();close();},title);
      add(icon(finish.dim?'sun':'light'),()=>{finish.dim=!finish.dim;close();},'Byt ljus');
    }
    let first=-1;
    for(const k of home?(homeEditor?stock:goods):Object.keys(build?recipes:shop)){
      if(home&&(k==='goldRod'||packUp&&(!furniture.has(k)||homeEditor.keeps(room,k))))continue;
      let html=icon(k),info,label=names(k),off=false,name=names(k),why='';
      if(home){
        const placed=furniture.has(k);
        info=icon(placed?'furnish':'put')+(placed?'Flytta':'Ställ ut');label+=placed?', flytta':', placera';
        if(copies.has(k)){name=hmCatalog[hmKind(k)].name;html+='<b class="hmCount">× '+copies.get(k)+'</b>';}
        if(packUp){info=icon('shelf')+'Lägg undan';label=name+', lägg undan';}
      }else if(build){
        const cost=Object.entries(recipes[k]);
        why=benchWords[k];
        if(madeTool(k)){info=icon('ok')+'Klar';label+=', klar';off=true;}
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
        ()=>packUp?((player.stop(k),homeEditor.stow(room,k,capacity-used))?store('home'):note(icon('shelf'),'Förvaringen är full.')):home?decorate(k):build?craftTool(k):seaside?checkout(k):buy(k),label);
      tile.disabled=off;
      if(seaside&&off&&!home&&!build&&!goods.has(k)&&!blocked(k))tile.dataset.short='1';
      buttons.push(tile);
    }
    if(!home&&house.level){
      const line=strip('','marketExtras');line.removeAttribute('aria-hidden');
      const title=build?'Bygg möbler':'Köp möbler';
      buttons.push(button(line,icon(build?'table':'velvet')+word(title),()=>decorShop(build),title));
      rack.insertBefore(line,grid);
    }
    if(packUp&&!grid.children.length)words('Allt utom sängen är undanlagt.');
    if(!build&&!home&&basketMode&&wallet.day>=2){
      const line=document.createElement('div');line.className='marketExtras';rack.appendChild(line);
      const daily=button(line,icon('sun')+word('Idag')+'<span class="dailyPair">'+dailyPair().map(icon).join('')+'</span>'+(wallet.bundleDay===wallet.day?icon('ok'):coins(3)),bundle,'Dagens byggpaket');
      daily.disabled=wallet.bundleDay===wallet.day;
      const sell=button(line,icon('scrap')+word('Sälj'),sale,'Sälj');
      buttons.push(daily,sell);
    }
    if(!home&&!build&&homeEditor&&wallet.lesson===4&&(goods.size>1||house.level||house.order)){
      const line=strip('','marketExtras');line.removeAttribute('aria-hidden');
      buttons.push(button(line,icon('cottage')+word('Din stuga')+(house.order?icon('sun'):house.balance?coins(house.balance):hmNextStorage(house)?icon('shelf'):hmStages[house.level+1]?icon('right'):icon('ok')),project,'Din stuga'));
      if(house.level&&!house.balance)buttons.at(-1).className='hmAccept';
    }
    if(home&&house.level>=2&&!packUp){
      buttons.push(button(rack,icon('cottage')+word('Utsida'),styleHome,'Husets utsida'));
    }
    if(home&&homeEditor?.canUndo){
      buttons.push(button(rack,icon('undo')+word('Ångra'),()=>{player.stop();homeEditor.undo(room);close();options();},'Ångra flytt'));
    }
    buttons.push(button(rack,icon('no')+word('Stäng'),close,'Stäng'));
    buttons.at(-1).className='tentOk';
    let index=first>=0?first:buttons.findIndex(b=>!b.disabled);
    const highlight=(scroll=true)=>{
      buttons.forEach((b,i)=>b.classList.toggle('campSelected',i===index));
      if(scroll)buttons[index].scrollIntoView?.({block:'nearest'});
    };
    // The rows as they stand on this screen. The cards may be scrolled in under
    // the title, so they are counted by columns and the rest by height.
    const lines=()=>{
      const cards=Array.from(grid.children,b=>buttons.indexOf(b)),cols=getComputedStyle(grid).gridTemplateColumns.split(' ').length;
      const from=grid.getBoundingClientRect().top,above=[],below=[],middle=[];
      buttons.map((b,i)=>({i,box:b.getBoundingClientRect()})).filter(o=>!cards.includes(o.i)).sort((a,b)=>a.box.top-b.box.top).forEach(({i,box})=>{
        const part=box.top<from?above:below,last=part.at(-1);
        if(last&&box.top<last.mid)last.push({i,x:box.left});else (part[part.length]=[{i,x:box.left}]).mid=box.top+box.height/2;
      });
      const flat=part=>part.map(line=>line.sort((a,b)=>a.x-b.x).map(o=>o.i));
      for(let n=0;n<cards.length;n+=cols)middle.push(cards.slice(n,n+cols));
      return flat(above).concat(middle,flat(below));
    };
    if(seaside)buttons.forEach((b,i)=>{
      b.onfocus=()=>{if(!b.disabled&&index!==i){index=i;highlight();}};
      // Never move the list just as a finger lands on it.
      b.onpointerenter=()=>{if(!b.disabled&&index!==i){index=i;highlight(false);}};
    });
    dialog.move=step=>{
      if(Math.abs(step)===1)index=(index+step+buttons.length)%buttons.length;
      else{
        const rows=lines();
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
    if(homeEditor)return homeEditor.valid(o);
    return Math.abs(o.x)+o.a<room.w-.21&&Math.abs(o.z)+o.b<room.d-.08&&
      !(o.z+o.b>room.d-1.6&&Math.abs(o.x)<.95+o.a)&&
      !overlap(pos.x,pos.z,.25,.25,o)&&!room.obstacles.some(b=>overlap(o.x,o.z,o.a,o.b,b));
  }
  function decorate(k){
    if(visit?.owner!=='pip'||visit.seat||visit.tour||away.some(o=>o.key===k)||(!goods.has(k)&&!(homeEditor&&(hmKit.includes(k)||house.decor?.includes(k))))||k==='goldRod'||edit)return;
    close();keys.clear();pointer=target=null;
    player.stop(k);
    if(homeEditor){flash.hidden=true;flashTime=0;edit=homeEditor.begin(k,room);last='';return;}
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
    if(homeEditor){
      homeEditor.adjust(edit,room,edit.x+(Math.abs(dx)===.25?Math.sign(dx)*hmStep:dx),edit.z+(Math.abs(dz)===.25?Math.sign(dz)*hmStep:dz),spin);
      last='';return;
    }
    edit.turn=(edit.turn+spin+4)%4;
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
    if(homeEditor){
      homeEditor.finish(edit,room,cancel);
      if(!cancel)brookSound('fabric');
      edit=null;last='';return;
    }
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
    if(visit?.owner!=='pip'||visit.tour||visit.phase!=='inside'||visit.woke||!rested()||!bedHere()||dialog||edit)return;
    const seat=visit.seat;
    if(seat&&(!seat.cot||seat.up))return;
    player.stop();
    if(seat){
      // Already in bed. Carry on from there into the night.
      settleDown(furniture.get(seat.key));
      visit.from=seat.from;visit.cot=seat.cot;visit.seat=null;visit.time=Math.min(morningBedRest(seat.time),settleTime-.8);
      return;
    }
    keys.clear();pointer=press=target=null;
    let bed=bedHere();
    const far=o=>Math.hypot(o.x-pos.x,o.z-pos.z);
    for(const o of furniture.values())if(hmIsBed(o)&&far(o)<far(bed))bed=o;
    // An old home may have walled in its bed. Pip can always go to sleep.
    if(!approach(bed,0,()=>settleDown(bed)))settleDown(bed);
  }
  function settleDown(bed){
    visit.phase='settle';visit.time=0;visit.from=pos.clone();visit.dawned=false;visit.walk=null;
    visit.cot=berth(bed,pos);visit.cot.yaw=pip.rotation.y;
    nav.hidden=hint.hidden=flash.hidden=true;flashTime=0;last='';
  }
  const outdoors=()=>!!visit&&visit.phase in nightHours;
  function caption(phase){
    const [picture,text]={evening:['dusk','God natt, '+morningName+'!'],night:['moon','Natten går. Alla sover …'],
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
    homeEditor?.clear();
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
      visit.dawned=true;tuck(false);dawn();
      if(hmProject(house,wallet,'dawn')){
        visit.newHome=true;rebuildHome();
        panel.setAttribute('aria-label',wing?hmWings.find(w=>w.id===wing).name:'Din stuga');
      }
      tuck(true);tell();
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
      add('turn',icon('turn'),edit.wall?'Nästa vägg':'Vrid ett kvarts varv',()=>adjust(0,0,1),'',edit.wall?'Vägg':'Vrid');
      add('ok'+fits,icon(fits?'ok':'lock'),fits?'Placera här':'Får inte plats här, flytta lite',()=>confirm(),fits?'tentYes':'tentBad','Klar');
      add('no',icon('no'),'Avbryt',()=>confirm(true),'','Avbryt');
    }else if(visit.seat){
      if(visit.seat.cot&&rested()&&!visit.woke)add('sleep',icon('rest'),'Sov till nästa morgon',sleep,'','Sov');
      add('stand',icon('up'),'Res dig',()=>stand(),'','Res dig');
    }else if(owner==='host'){
      add('talk',icon('talk'),'Prata med borgmästaren',speak,'','Prata');add('craft',icon('bench'),'Tillverka verktyg',()=>store('craft'),'','Bygg');
      add('shop',icon(seaside?'kiosk':'stall'),'Öboden',()=>store('shop'),'','Öboden');add('finds',icon('lens'),'Fynd på ön',finds,'','Fynd');
    }else if(owner==='pip'){
      if(rested()&&bedHere()&&!visit.woke)add('sleep',icon('rest'),'Sov till nästa morgon',sleep,'','Sov');
      if(wing||bedHere())add('home',icon('furnish'),'Möblera',()=>store('home'));
      else add('bed',icon('bed')+icon('put'),'Placera fältsäng',()=>decorate('bed'),'','Ställ ut sängen');
    }else add('talk',icon('talk'),'Prata med '+cast[owner],()=>converse(owner),'','Prata');
    if(!visit.seat&&!edit&&!visit.tour)add('mail',icon(seaside&&owner==='host'?'chest':'mail'),'Läs brev',()=>letter(owner),'','Brev');
    const by=id=>choices.find(c=>c.id===id);
    // One pictured lead at once: the next useful thing in this room.
    const needs=!plan.workshop&&['rod','net'].includes(job?.tool)&&!owned.has(job.tool)&&(job.tool!=='rod'||lesson()>=2);
    const bought=!islandOldVoices&&job?.kind==='shop'&&goods.size>1;
    current=edit?choices[5]:by('bed')||by('sleep')||(owner==='host'&&(needs?by('craft'):job?.kind==='shop'&&!bought?by('shop'):job?.actor==='host'?by('talk'):null))||choices[0];
    // One written hint for the room, about the same thing the lead button shows.
    // The day's own instruction is guidance(), shared with the outdoor lead.
    const day=guidance?.()||job?.tip||'';
    const made=needs&&Object.entries(recipes[job.tool]).every(([k,n])=>bag[k]>=n);
    const tip=visit.seat?(visit.seat.cot?rested()&&!visit.woke?'Tryck på Sov och sov gott!':'Skönt att vila! Tryck för att gå upp.':visit.seat.play?'Tryck på tangenterna och spela!':'Tryck för att resa dig.'):visit.tour?'Titta runt! Tryck på en vän för att hälsa på.':
      edit?(valid(edit)?'Flytta '+(definite[edit.key]||hmCatalog[hmKind(edit.key)]?.object||'saken')+' dit du vill. Tryck sedan på Klar!':'Här får den inte plats. Flytta lite till!'):
      owner==='pip'&&wing&&!bedHere()?'Möblera eller gå tillbaka till stora rummet.':owner==='pip'?(!bedHere()?'Ställ ut din säng. Sedan kan du sova här.':
        visit.woke?('Dag '+wallet.day+'. Gå ut när du vill. '+day.replace(/^God morgon[^.!]*[.!]\s*/,'')).trim():
        rested()?'Nu är du trött. Tryck på Sov och sov gott!':day||'Här bor du. Kom hit och sov när dagen är slut.'):
      owner==='host'?(job?.actor==='host'?'Borgmästaren vill prata med dig. Tryck på Prata!':
        bought?day:job?.kind==='shop'?'Tryck på Öboden och välj en sak till ditt tält.':made?'Nu kan du bygga '+(job.tool==='rod'?'ett fiskespö':'en håv')+'. Tryck på Bygg!':day||'Här kan du prata, bygga och handla.'):
      job?.actor===owner?cast[owner]+' vill prata med dig. Tryck på Prata!':cast[owner]+' är hemma. Tryck på Prata och säg hej!';
    const state=choices.map(c=>c.id).join()+'|'+current?.id+'|'+tip;
    if(state===last)return;
    last=state;clear(nav);
    panel.classList.toggle('hmInside',owner==='pip'&&!!homeEditor&&!visit.tour);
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
    if((pins||seaside)&&!edit&&!visit.tour){
      button(nav,icon(wing==='loft'?'stepsDown':wing==='cellar'?'stepsUp':'door')+(pins?'':word(wing?'Tillbaka':'Ut')),leave,wing?'Till stora rummet':'Gå ut').setAttribute('aria-keyshortcuts','Esc');
      if(owner==='pip'&&!visit.seat)for(const d of room.doors||[]){
        const b=button(nav,icon(d.stairs?d.stairs>0?'up':'down':d.turn===0?'up':d.turn===1?'left':'right'),()=>changeRoom(d.id),d.name);
        b.className='hmPassage';b.portal=d;
      }
    }
  }
  // Optional practice tour. Borrow live actors, without advancing the story,
  // granting furniture or changing anyone's outdoor position.
  function tour(owner){
    enter({owner,pos:[pos.x,pos.z],tour:true});
    if(owner==='pip'&&!bedHere()){
      const bed=visit.sample={key:'bed',mesh:campFurnishing(craft,'bed'),x:-.875,z:-1.125,turn:1};
      resize(bed);room.scene.add(bed.mesh);room.obstacles.push(bed);
    }
  }
  function enter(n){
    if(visit)return;
    const owner=n.owner;
    room=rooms[owner]??=campCanvas(craft,owner,owner==='pip'&&house.level?house:null);
    if(owner==='pip'&&!room.furnished){
      // Restored furniture waits here until the room first exists.
      room.furnished=true;
      if(homeEditor)homeEditor.sync(room);else for(const entry of furniture.values())settle(entry,room);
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
    panel.setAttribute('aria-label',{pip:house.level?'Din stuga':'Ditt tält',host:'Verkstaden',west:'Ruts tält',east:'Tages tält'}[owner]);
    panel.classList.remove('tentAsleep');veil.style.opacity=0;dream.hidden=true;
    panel.hidden=false;hud.hidden=bar.hidden=true;flash.hidden=true;flashTime=0;close();options();
  }
  // One way to use every piece. Lamps answer at once. For a chair or a bed Pip
  // first walks to a free spot beside it, and gets up on that same spot, so
  // nobody ever stands up inside the furniture.
  const solids=()=>room.obstacles.concat(hmThresholds(room));
  // Pip rests on the side of a wide bed that is nearest.
  function berth(o,from){
    const wide=hmKinds[hmKind(o.key)].berth||0,side=hmTurned({x:0,z:0,turn:(4-o.turn)%4},from.x-o.x,from.z-o.z);
    return {key:o.key,mesh:o.mesh,...hmTurned(o,side.x<0?-wide:wide,0),yaw:null,
      near:!!house.level&&hmBeside(o,from.x,from.z,0)!==undefined,leap:side.z<-1?.95:.2};
  }
  function approach(o,seat,then){
    const points=homeEditor&&hmPath(solids(),room,pos,o,seat);
    if(!points)return false;
    visit.walk={points,then,still:0,x:pos.x,z:pos.z};target=points[0];
    return true;
  }
  function sit(o,index){
    const kind=hmKinds[hmKind(o.key)],rest=kind.use==='rest',spot=rest?null:hmTurned(o,...kind.seats[index]);
    // Hop higher when the way to the seat goes over an arm or the back.
    const way=hmTurned({x:0,z:0,turn:(4-o.turn)%4},pos.x-o.x,pos.z-o.z);
    const leap=kind.face||way.z>kind.seats?.[index][1]+.2||kind.tall<.7?.2:way.z<-.2?.78:.5;
    visit.seat={key:o.key,index,from:pos.clone(),yaw:pip.rotation.y,time:0,up:false,then:null,
      ...(rest?{cot:berth(o,pos)}:{spot,leap,turn:(o.turn+(kind.face||0))*Math.PI/2,play:kind.use==='piano'})};
    if(rest)visit.seat.cot.yaw=pip.rotation.y;
    keys.clear();target=press=pointer=null;last='';brookSound('fabric');
  }
  function use(o,index=0){
    const kind=hmKinds[hmKind(o.key)].use;
    if(kind==='lamp'){
      o.off=!o.off;brookSound('fabric');target=visit.walk=null;
      toast(icon(o.off?'moon':'sun'),o.off?'Släckt':'Tänd');flash.classList.add('hmSwitch');flashTime=1.1;
    }else if(playable(kind)){
      const name=player.press(o);
      target=visit.walk=null;
      toast(icon(name?o.kind:'halt'),name||'Av');flash.classList.add('hmSwitch');flashTime=1.4;
    }else if(!approach(o,index,()=>sit(o,index))){
      brookSound('fabric');toast(icon('furnish'),'Pip når inte fram. Flytta en möbel.');
    }
  }
  // Get up again. At once when leaving, otherwise with a small hop.
  function stand(now=false){
    const s=visit?.seat;
    if(!s)return;
    if(s.play)player.stop(s.key);
    if(!now){
      // Still turning on the floor beside the bed: just stop there.
      if(!s.up&&s.cot&&s.time<.42)s.hold=pip.rotation.y;
      if(!s.up){s.up=true;s.time=s.cot?morningBedRest(s.time):Math.min(s.time,sitTime);last='';}
      return;
    }
    // Keep looking away from the seat. Turning back would only be a jolt.
    pos.copy(s.from);pip.rotation.set(0,pip.rotation.y,0);
    visit.seat=null;last='';target=null;s.then?.();
  }
  // Pose for one frame of sitting down, resting or getting up.
  // Turn round on the spot, then hop backwards up on the seat.
  const sitTime=.66,sitFold=t=>smooth(.18,.44,t);
  function seated(dt){
    const s=visit.seat;
    if(s.up&&s.cot?.yaw!=null&&s.hold===undefined){
      // Asked to get up halfway through. Land first, then go back down.
      s.time+=dt;
      if(s.time>=1.13)s.cot.yaw=null;
    }else s.time+=s.up?-dt*(s.cot?s.time<1.13?1.35:1.95:1.15):dt;
    if(reduced)s.time=s.up?0:s.cot?settleTime:sitTime;
    if(s.up&&s.time<=0){stand(true);return;}
    if(s.cot){lieDown(s.cot,s.from,s.time,s.up);if(s.hold!==undefined)pip.rotation.y=s.hold;return;}
    const k=smooth(.24,sitTime-.04,s.time),turn=s.turn-s.yaw;
    pos.set(s.from.x+(s.spot.x-s.from.x)*k,s.from.y+s.leap*Math.sin(Math.PI*smooth(.2,sitTime,s.time)),s.from.z+(s.spot.z-s.from.z)*k);
    if(!s.up)pip.rotation.y=s.yaw+Math.atan2(Math.sin(turn),Math.cos(turn))*smooth(0,.27,s.time);
  }
  function lieDown(bed,from,u,up){
    if(!reduced&&!morningPrevious&&PIP2.refs?.campStride){morningBedPlace(pip,from,bed,u,up);return;}
    const a=bed.mesh.rotation.y,f=smooth(0,1.14,u),lie=smooth(1.05,1.74,u);
    pos.set(from.x+(bed.x+.7*Math.sin(a)-from.x)*f,from.y+(.69-from.y)*f+.19*Math.sin(Math.PI*f),from.z+(bed.z+.7*Math.cos(a)-from.z)*f);
    pip.rotation.set(-1.57*lie,a,0,'YXZ');
  }
  // What did the finger land on? The piece nearest the camera wins. The way out
  // and the stairs always come first.
  // A glow is no thing to tap: it would take the taps of its neighbours.
  const spot3=new T.Vector3(),struck=o=>ray.intersectObject(o.mesh,true).find(h=>!h.object.isSprite);
  function tapped(t){
    if(!house.level||visit.owner!=='pip'||visit.tour||visit.entry||edit)return null;
    if(t&&t.z>=room.d&&Math.abs(t.x)<room.porch.half)return null;
    for(const {solid} of room.doors||[])if(solid){
      hitBox.min.set(solid.x-solid.a,0,solid.z-solid.b);hitBox.max.set(solid.x+solid.a,.9,solid.z+solid.b);
      if(ray.ray.intersectsBox(hitBox))return null;
    }
    let best=null,near=Infinity;
    for(const o of furniture.values()){
      const k=hmKinds[hmKind(o.key)];
      if(!o.mesh.visible||o.rug||o.wall&&!k.use||k.top)continue;
      let far=Infinity;
      if(k.use){
        // Small things get a finger-sized box, even where the shape is thin.
        const h=o.mesh.position.y,small=k.use==='lamp'||!k.w;
        const a=small?.45:o.a,b=small?.45:o.b;
        hitBox.min.set(o.x-a,h-(small?.11:0),o.z-b);hitBox.max.set(o.x+a,h+(small?.66:.52),o.z+b);
        // A screen is big enough to hit by its own shape. A box around it, turned
        // out from a side wall, would also catch what stands next to it.
        if(!o.wall&&ray.ray.intersectBox(hitBox,spot3))far=spot3.distanceTo(ray.ray.origin);
        if(!small){
          const hit=struck(o);
          if(hit&&hit.distance<far){far=hit.distance;spot3.copy(hit.point);}
        }
      }else far=struck(o)?.distance??Infinity;
      if(far>=near)continue;
      near=far;best=k.use?{o,seat:nearSeat(o,spot3)}:null;
    }
    return best;
  }
  function nearSeat(o,p){
    const seats=hmKinds[hmKind(o.key)].seats;
    if(!seats||seats.length<2)return 0;
    const x=hmTurned({x:0,z:0,turn:(4-o.turn)%4},p.x-o.x,p.z-o.z).x;
    let best=0;
    for(let i=1;i<seats.length;i++)if(Math.abs(seats[i][0]-x)<Math.abs(seats[best][0]-x))best=i;
    return best;
  }
  // Offer the closest piece while Pip stands still beside it.
  function offerUse(moving){
    let best=null,score=Infinity;
    if(house.level&&visit.owner==='pip'&&visit.phase==='inside'&&!visit.tour&&!visit.entry&&!visit.seat&&!visit.walk&&!moving&&!dialog&&!edit){
      const bedtime=rested()&&!visit.woke;
      for(const o of furniture.values()){
        const kind=hmKinds[hmKind(o.key)].use;
        if(!kind||kind==='rest'&&bedtime)continue;
        // A wall piece keeps its height in z. Measure to the wall itself.
        const p=o.wall?{x:o.mesh.position.x,z:o.mesh.position.z,a:o.turn%2?.1:o.a,b:o.turn%2?o.a:.1}:o.on&&furniture.get(o.on)||o;
        const gap=Math.max(Math.abs(pos.x-p.x)-p.a,Math.abs(pos.z-p.z)-p.b,0);
        if(gap>(o.ceiling?.1:o.wall?1.05:.55))continue;
        const n=gap+(o.ceiling?.4:o.wall?.15:0)+.06*Math.hypot(pos.x-p.x,pos.z-p.z)-(o===beside.o?.08:0);
        if(n<score){score=n;best=o;}
      }
    }
    beside.o=best;
    if(useButton.hidden===!!best)useButton.hidden=!best;
    if(!best)return;
    const kind=hmKinds[hmKind(best.key)].use;
    beside.seat=kind==='sit'?nearSeat(best,pos):0;
    const step=playable(kind)?player.now?.key===best.key?player.now.step:-1:'',mark=best.key+kind+!!best.off+step;
    if(mark!==beside.mark){
      beside.mark=mark;
      const verb=kind==='sit'?'Sitt':kind==='rest'?'Vila':kind==='piano'?'Spela':kind==='lamp'?best.off?'Tänd':'Släck':
        step===(kind==='tv'?hmShows:kind==='tape'?hmTapes:hmTicks).length-1?'Stäng av':step<0?kind==='tape'?'Spela':'Sätt på':kind==='beat'?'Snabbare':'Nästa';
      useButton.innerHTML=icon(kind==='lamp'?best.off?'sun':'moon':hmKind(best.key))+word(verb);
      useButton.setAttribute('aria-label',verb+', '+names(best.key));
    }
  }
  // The keyboard on the screen. A finger may slide from key to key.
  const digits=new Set(),atPiano=()=>visit?.seat?.play&&!visit.seat.up?furniture.get(visit.seat.key):null;
  function strike(i){
    const o=atPiano(),b=keyboard.children[i];
    if(!o)return;
    player.key(o,i);b.classList.remove('hit');void b.offsetWidth;b.classList.add('hit');
  }
  hmPianoKeys.forEach((n,i)=>{
    const b=button(keyboard,'<b>'+(i+1)+'</b>',e=>{if(!e.detail)strike(i);},'Ton '+(i+1));
  });
  // Ask the screen which key each finger is on. A touch stays tied to the key
  // where it began, so the keys themselves never hear a finger slide in.
  const fingers=new Map();
  function finger(e){
    if(e.type==='pointerdown'){
      if(e.button||songButton.contains(e.target))return;
      e.stopPropagation();fingers.set(e.pointerId,-1);
    }else if(!fingers.has(e.pointerId))return;
    const b=document.elementFromPoint(e.clientX,e.clientY)?.closest('.hmKeys button');
    const i=b&&b!==songButton?[...keyboard.children].indexOf(b):-1;
    if(i===fingers.get(e.pointerId))return;
    fingers.set(e.pointerId,i);
    if(i>=0)strike(i);
  }
  keyboard.onpointerdown=keyboard.onpointermove=finger;
  for(const n of ['pointerup','pointercancel'])addEventListener(n,e=>fingers.delete(e.pointerId),true);
  const songButton=button(keyboard,'',()=>{const o=atPiano();if(o){player.song(o);tune();}},'Spela en låt');
  let tuneMark='';
  function tune(){
    const on=player.playing,mark=String(on);
    if(mark===tuneMark)return;
    tuneMark=mark;songButton.innerHTML=icon(on?'halt':'note')+word(on?'Stopp':'Spela');
    songButton.setAttribute('aria-label',on?'Stoppa låten':'Spela en låt');
  }
  // The same switch as in the pause menu, so the choice is remembered there.
  hushed.onclick=()=>{
    if(!state.sound){$('soundBtn').click();M2.mode?.save();}
    player.unlock();
  };
  let hushMark='';
  function soundRow(){
    const piano=!!atPiano()&&!dialog&&!edit,quiet=player.silent&&!dialog&&!edit;
    if(keyboard.hidden===piano){keyboard.hidden=!piano;panel.classList.toggle('hmPlaying',piano);digits.clear();fingers.clear();}
    if(piano)tune();
    if(hushed.hidden===quiet)hushed.hidden=!quiet;
    if(!quiet)return;
    const mark=state.sound?'wait':'off';
    if(mark!==hushMark){
      hushMark=mark;
      const [say,act]=state.sound?['Ljudet pausades','Fortsätt']:['Ljudet är av','Slå på'];
      hushed.innerHTML=icon('hush')+'<span>'+say+'</span><b>'+act+'</b>';hushed.setAttribute('aria-label',say+'. '+act);
    }
  }
  // Safari on a phone opens the sound when the finger lifts, not when it lands.
  for(const n of ['touchend','click'])panel.addEventListener(n,()=>player.unlock(),true);
  useButton.onclick=()=>{if(beside.o&&!useButton.hidden)use(beside.o,beside.seat);};
  function leave(){
    if(visit?.seat){visit.seat.then=null;stand(true);}
    if(!visit||visit.phase!=='inside')return;
    if(dialog){close();return;}
    if(edit){confirm(true);return;}
    if(wing){changeRoom('');return;}
    player.stop();awards.hide();
    if(visitor){
      const {g,parent,pos,yaw}=visitor;parent.add(g);g.position.copy(pos);g.rotation.y=yaw;
      g.visible=visitor.visible;visitor=null;
    }
    if(visit.sample){
      room.scene.remove(visit.sample.mesh);
      room.obstacles.splice(room.obstacles.indexOf(visit.sample),1);
    }
    homeEditor?.clear();
    visit.parent.add(pip);pos.copy(visit.out);pip.rotation.set(0,0,0);
    visit=null;keys.clear();stale.clear();target=pointer=null;panel.hidden=true;hud.hidden=bar.hidden=false;
  }
  // A key let go in another window never reports it.
  addEventListener('blur',()=>{keys.clear();stale.clear();});
  function key(k,down){
    if(!down){keys.delete(k);stale.delete(k);digits.delete(k);return;}
    if(stale.has(k))return;
    if(!visit||visit.phase!=='inside')return;
    if(visit.seat){
      const focus=document.activeElement;
      if(atPiano()&&/^[1-5]$/.test(k)){if(!digits.has(k)){digits.add(k);strike(Number(k)-1);}return;}
      if(atPiano()&&(k==='enter'||k===' ')&&!nav.contains(focus)&&focus!==hushed){if(!digits.has(k)){digits.add(k);(keyboard.contains(focus)?focus:songButton).click();}return;}
      if(k==='e'||k==='enter'||k===' '){if(k!=='e'&&focus?.tagName==='BUTTON'&&(nav.contains(focus)||focus===hushed))focus.click();else current?.fn();}
      else stand();
      return;
    }
    if(k==='escape'){if(dialog?.back)dialog.back();else leave();return;}
    if(dialog?.move){
      const step={a:-1,d:1,w:-2,s:2,arrowleft:-1,arrowright:1,arrowup:-2,arrowdown:2}[k];
      if(step){dialog.move(step);return;}
    }
    if(!visit.tour&&!dialog&&!edit&&k==='q'&&['host','pip'].includes(visit.owner)){
      if(visit.owner==='host')store('craft');
      else if(wing||bedHere())store('home');
      else decorate('bed');
      return;
    }
    if(k==='e'||k==='enter'||k===' '){
      // The terrain input handler prevents the native Enter and Space clicks.
      const focus=document.activeElement;
      if(!dialog?.move&&k!=='e'&&focus?.tagName==='BUTTON'&&panel.contains(focus)){focus.click();return;}
      if(dialog)dialog.ok?.();else if(!useButton.hidden&&current?.id!=='sleep')useButton.click();else current?.fn();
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
  // How much of each edge the phone keeps for itself, read once per screen size.
  const edges={mark:'',top:0,right:0,bottom:0,left:0};
  function safeEdges(){
    const mark=innerWidth+'x'+innerHeight;
    if(edges.mark!==mark){
      const style=getComputedStyle(panel);
      for(const k of ['top','right','bottom','left'])edges[k]=parseFloat(style.getPropertyValue('--safe-'+k))||0;
      edges.mark=mark;
    }
    return edges;
  }
  function pinActions(){
    if(nav.className!=='sill pins'||nav.hidden)return;
    const safe=safeEdges(),w=innerWidth,h=innerHeight,r=Math.min(32,Math.max(23,h*.039));
    for(const b of nav.children){
      const o=b.anchor;
      if(!o)continue;
      projected.set(o.x,o.height,o.z).project(room.camera);
      const px=(1+projected.x)*w/2,edge=px<0?'left':px>w?'right':'here';
      if(b.dataset.edge!==edge)b.dataset.edge=edge;
      const x=Math.round(clamp(px,safe.left+r+19,w-safe.right-r-19));
      let y=Math.round(clamp((1-projected.y)*h/2-r-10,safe.top+r+10,h-safe.bottom-r-12));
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
  let grab,press=null;
  // Walk to a point on the floor, getting up first if need be.
  function walkTo(t){
    visit.walk=null;
    if(!visit.seat){target=t;return;}
    stand();visit.seat.then=()=>{target=t;};
  }
  // A tap anywhere on the fabric flap walks out through the middle of it.
  function flap(t){
    const out=t&&t.z>=room.d&&t.z<=room.d+room.porch.length&&Math.abs(t.x)<room.porch.half;
    if(out)t.set(0,0,room.d+room.porch.length);
    return out;
  }
  // Lift without having moved: that was a tap on the piece under the finger.
  function release(){
    const {hit,t}=press;
    press=null;
    if(!visit||visit.phase!=='inside'||dialog||edit)return;
    if(!hit){if(visit.seat)walkTo(flap(t)||t&&hmInside(room,t.x,t.z)&&!visit.seat.cot?t:null);return;}
    const kind=hmKinds[hmKind(hit.o.key)].use;
    if(!visit.seat||kind==='lamp'||playable(kind)){use(hit.o,hit.seat);return;}
    const {key,index}=visit.seat;
    stand();
    // The same seat again means get up. Another one means move over. The last
    // tap counts, also when Pip is already on the way up.
    visit.seat.then=key!==hit.o.key||index!==hit.seat?()=>use(hit.o,hit.seat):null;
  }
  function point(e){
    ray.setFromCamera({x:e.clientX/innerWidth*2-1,y:1-e.clientY/innerHeight*2},room.camera);
    let t;
    if(edit?.wall){
      t=ray.ray.origin.clone().applyAxisAngle(hmAxis,-edit.turn*Math.PI/2);
      t.z=1.375-t.y;
    }else if(edit?.ceiling)t=ray.ray.intersectPlane(new T.Plane(hmAxis,-2.16),new T.Vector3());
    else t=ray.ray.intersectPlane(floor,new T.Vector3());
    if(!edit&&visit.owner==='pip'){
      if(e.type==='pointerdown'){
        const hit=tapped(t);
        // Wait for the finger to lift. It may still turn into a walk.
        if(hit||visit.seat){press={hit,t,x:e.clientX,y:e.clientY};return;}
      }else if(press){
        if(Math.hypot(e.clientX-press.x,e.clientY-press.y)<10)return;
        press=null;
      }
    }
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
      if(homeEditor){
        // Keep the grab point even when the child touches the foot of the cot.
        // On bare floor, anchor to the snapped cell so a wobble can't change rows.
        if(e.type==='pointerdown'){
          // Only what can be touched. A glow is wider than its piece.
          hitBox.makeEmpty();edit.mesh.traverse(m=>{if(m.isMesh)hitBox.union(new T.Box3().setFromObject(m));});
          const over=Math.abs(t.x-edit.x)<=edit.a&&Math.abs(t.z-edit.z)<=edit.b;
          if(!over&&!ray.ray.intersectsBox(hitBox))homeEditor.adjust(edit,room,t.x,t.z);
          grab={x:edit.x-t.x,z:edit.z-t.z};
        }else if(grab)homeEditor.adjust(edit,room,t.x+grab.x,t.z+grab.z);
        return;
      }
      edit.x=Math.round(t.x*4)/4;edit.z=Math.round(t.z*4)/4;adjust();
    }else{
      flap(t);walkTo(t);
    }
  }
  panel.onpointerdown=e=>{
    if(pointer!=null||dialog||e.target!==panel||visit?.phase!=='inside')return;
    panel.setPointerCapture(e.pointerId);pointer=e.pointerId;point(e);
  };
  panel.onpointermove=e=>{if(pointer===e.pointerId&&visit?.phase==='inside')point(e);};
  panel.onpointercancel=panel.onlostpointercapture=panel.onpointerup=e=>{
    if(pointer!==e.pointerId)return;
    pointer=grab=null;
    if(press&&e.type==='pointerup')release();
    press=null;
  };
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
      if(visit.newHome)toast(house.level===1?icon('cottage'):hmPlanIcon(house.level),house.level===1?'Din stuga är klar!':hmStages[house.level].name+(house.level>5?' är klar!':' är klart!'));
      else toast(icon('sun'),'God morgon, '+morningName+'!');
      flash.classList.toggle('hmWelcome',!!visit.newHome);
    }
    const lying=visit.phase==='settle'||visit.phase==='wake';
    // Waking plays lying down backwards, back to where Pip stood.
    const u=waking?settleTime*(1-visit.time/nightBeats.wake):visit.time;
    let moving=false;
    if(lying){
      if(waking)visit.cot.yaw=Math.atan2(-visit.from.x,room.d-visit.from.z);
      lieDown(visit.cot,visit.from,u,waking);
      veil.style.opacity=reduced?0:waking?1-smooth(0,.45,visit.time):smooth(settleTime-.45,settleTime,visit.time);
    }else if(visit.entry){
      pos.z=room.d+room.porch.exit-(room.porch.exit+1.16)*smooth(0,.68,u);moving=true;
      if(u>.68){
        visit.entry=false;
        if(visit.demo&&!dialog)craftTool(visit.demo);
      }
    }else if(visit.seat){
      seated(dt);
    }else if(dialog||edit){
      visit.walk=null;
    }else{
      const axis=(a,b)=>Number(keys.has(a)||keys.has(b));
      let dx=axis('d','arrowright')-axis('a','arrowleft'),dz=axis('s','arrowdown')-axis('w','arrowup');
      if(dx||dz)target=visit.walk=null;
      const walk=visit.walk;
      if(walk){
        if(Math.hypot(walk.points[0].x-pos.x,walk.points[0].z-pos.z)<=.045)walk.points.shift();
        // Something in the way after all. Stop rather than march on the spot.
        walk.still=Math.hypot(pos.x-walk.x,pos.z-walk.z)<.4*dt?walk.still+dt:0;
        walk.x=pos.x;walk.z=pos.z;
        target=walk.points[0]||null;
        if(!target||walk.still>.6){target=visit.walk=null;if(walk.still<=.6)walk.then();}
      }
      if(target){dx=target.x-pos.x;dz=target.z-pos.z;}
      const length=Math.hypot(dx,dz),step=Math.min(3.4*dt,length);
      if(length>.045){
        const free=(x,z)=>hmInside(room,x,z)&&!room.obstacles.some(o=>overlap(x,z,.23,.23,o))&&
          !room.doors?.some(d=>d.block&&overlap(x,z,.23,.23,d.block));
        const x=pos.x+dx*step/length,z=pos.z+dz*step/length;
        if(free(x,pos.z))pos.x=x;
        if(free(pos.x,z))pos.z=z;
        pip.rotation.y=Math.atan2(dx,dz);moving=true;
        if(room.porch.rise)pos.y=.04+room.porch.rise*clamp((pos.z-room.d-.05)/.82,0,1);
        if(pos.z>=room.d+room.porch.exit){leave();return true;}
        if(visit.owner==='pip'&&!visit.tour)for(const d of room.doors||[]){
          if(d.block?overlap(x,z,.23,.23,d.block)&&hmClimbs(d.block,dx,dz,target):hmAtDoor(d,pos.x,pos.z)){
            changeRoom(d.id);return true;
          }
        }
      }
    }
    if(visitor){
      visitor.g.rotation.y=Math.atan2(pos.x-room.resident[0],pos.z-room.resident[1]);
      visitor.g.perform?.(dt,clock,!!dialog?.writer,dialog?.writer?.speaking?1:0,0);
      if(dialog?.writer?.mood)visitor.g.express?.(dialog.writer.mood,dialog.writer.age);
    }
    strideStep(dt,moving,false,false);
    const r=PIP2.refs;
    if(r?.campStride&&!reduced&&!morningPrevious){
      r.expression(morningBlink(clock+1.63)<.48?1:0);
      const seat=visit.seat;
      if(seat?.cot){
        morningBedPose(r,seat.time,seat.up,seat.cot.near);
        // Awake and content. Sleeping has its own button.
        if(seat.time>1.8&&!seat.up)r.expression(morningBlink(clock+1.63)<.48?1:0);
      }else if(seat){
        const k=sitFold(seat.time),dip=Math.sin(Math.PI*smooth(.06,.32,seat.time))-.4*Math.sin(Math.PI*smooth(.5,sitTime,seat.time));
        strideBody(r,.624+.166*k-.045*dip,.095*k+.13*Math.max(0,dip),0,0,0,-.045*k,0);
        r.pack.group.position.copy(r.torso.position);r.pack.group.rotation.copy(r.torso.rotation);
        for(const l of limbs){
          if(l.arm&&seat.play)hands.reach(l,k,dt);
          else if(l.arm){l.g.rotation.z=-l.s*.18;l.bend(-.37*k,-.84*k,-.73*k);}
          else{
            const crouch=Math.acos(Math.min(1,(.498-.045*dip)/.516))*(1-k);
            l.bend(-1.54*k-crouch,-.22*k+crouch,-.23*k);
          }
        }
      }else if(lying)morningBedPose(r,u,waking,visit.cot.near);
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
    if(visit.owner==='pip'&&house.level)hmTickDecor(room,furniture,edit,homeFinish().dim);
    player.tick(dt,room,!edit);
    offerUse(moving);soundRow();
    options();room.draw(dt,edit,roomPins&&rack.className==='tentTalk',visitor?.g);
    pinActions();
    if(visit.owner==='pip'&&room.doors?.length&&!edit&&!dialog)for(const b of nav.children){
      const d=b.portal;if(!d)continue;
      // A stair's arrow sits at its foot, leaving the steps and Pip in view.
      if(d.solid)projected.set(d.solid.x,0,room.d+.72);
      else projected.set(d.x*1.16,2.12,d.z*1.14);
      projected.project(room.camera);
      const safe=safeEdges();
      const x=Math.round(clamp((1+projected.x)*innerWidth/2,safe.left+27,innerWidth-safe.right-27));
      const y=Math.round(clamp((1-projected.y)*innerHeight/2,safe.top+27,innerHeight-safe.bottom-27));
      if(x!==b.pinX||y!==b.pinY){
        b.style.left=x+'px';b.style.top=y+'px';b.pinX=x;b.pinY=y;
      }
    }
    return true;
  }
  // Plain JSON for the landing save: what Pip bought, where it stands and
  // which displays changed the workshop. Coins stay with the wallet's owner.
  function exportState(){
    const packed=homeEditor?.packed;
    return {v:1,...(packed?.length?{packed}:{}),house:{...house,...(house.rooms?{rooms:JSON.parse(JSON.stringify(house.rooms))}:{}),...(house.decor?{decor:[...house.decor]}:{})},goods:[...goods],
      furniture:homeEditor?layout():[...furniture.values()].map(({key,x,z,turn})=>({key,x,z,turn})),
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
    for(const w of hmWings)delete rooms[w.id];
    house=hmHouse(data.house);if(house.rooms)house.rooms=JSON.parse(JSON.stringify(house.rooms));if(house.decor)house.decor=[...house.decor];hmExterior(plan,craft,house);
    if(homeEditor)loadRoom('',(Array.isArray(data.furniture)?data.furniture:[]).filter(o=>o&&o.key!=='goldRod'&&(goods.has(o.key)||hmKit.includes(o.key)||house.decor?.includes(o.key))),data.packed||[]);
    else for(const item of Array.isArray(data.furniture)?data.furniture:[]){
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
      x:home?home[0]:visit.x,z:home?home[1]:visit.z-2,dawned:!!visit.dawned,still:reduced};
  }
  return {player,canBuild,saleBasket,tour,enter,frame,key,leave,buy,craftTool,furniture,use,get hasBed(){return !!bedHere();},decorate,adjust,confirm,sleep,speak,converse,exportState,restoreState,
    get homeCamera(){return room?.camera;},get workshop(){return rooms.host;},get sleepView(){return sleepView();},
    get visit(){return visit;},get editing(){return edit;},get dialog(){return dialog;},get goods(){return [...goods];}};
}
