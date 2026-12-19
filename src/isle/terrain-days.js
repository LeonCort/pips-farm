// Three chapters and then ordinary mornings. The written design and the
// reasons are in docs/FIRST-HOUR.md. Players see the scene pictures only.
// The Swedish lines are spoken labels for screen readers.
function islandChapters(){
  const say=(actor,line,scene,opts={})=>({id:'speak',actor,lines:[line],scene,...opts});
  const work=(kind,count,tip,opts={})=>({id:'work',kind,count,cost:{[kind]:count},tip,...opts});
  const meet={
    west:say('west','Jag vill läsa i skuggan. Får båda öronen plats?',['ears','tent'],{reward:'tent',joke:'ears'}),
    east:say('east','Kvack! Jag övar på en sång. Vill du höra?',['note','tent'],{reward:'tent',joke:'sing'})
  };
  const pitch={
    west:{id:'pitch',owner:'west',tip:'Välj en plats åt Ruts tält.',after:{actor:'west',line:'Jodå. Båda två!',scene:['ears','tent','heart']}},
    east:{id:'pitch',owner:'east',tip:'Välj en plats åt Tages tält.',after:{actor:'east',line:'Kvack! Här låter sången bäst!',scene:['tent','note','heart']}}
  };
  return {meet,pitch,
    rest:{id:'rest',tip:'Gå in i ditt tält och sov när du vill.'},
    free:{id:'free',tip:'Utforska ön. Dina vänner finns vid sina tält.'},
    1:[
      say('host','Gungar ön, Pip? Nä, det är nog mina ben!',['boat','tent'],{reward:'tent',joke:'wobble'}),
      {id:'pitch',owner:'pip',reward:'blade',tip:'Välj en plats åt ditt tält.'},
      null,null,null,null,
      work('fire',1,'Lägg fem grenar och två stenar i eldstaden på torget.',{cost:{wood:5,stone:2}}),
      work('apple',3,'Skaka äppelträd och plocka tre äpplen.'),
      work('dinner',1,'Ta med äpplena till brasan. Alla är bjudna!'),
      say('west','Jag tog med bröd. Tage tog med … en gaffel.',['bread','fork'],{auto:true,feast:true,pay:12,joke:'fork'})
    ],
    2:[
      say('host','Pip! Ta tag i det andra hörnet!',['canvas'],{joke:'wobble'}),
      work('canvas',1,'Res samlingstältet på torget.',{fast:true}),
      say('east','Min sked! Jag såg den blänka i ån!',['spoon','water','rod'],{joke:'spoon'}),
      work('fish',1,'Bygg ett spö av två grenar vid bänken. Kasta sedan där fisken simmar i ån.',{tool:'rod',pay:4,
        after:{actor:'east',line:'En fisk! Men vad skramlar i min ficka?',scene:['fish','>','spoon']}}),
      say('west','Tänk att det var hav här en gång.',['water','shovel','fossil'],{reward:'shovel'}),
      work('fossil',1,'Gräv med spaden där marken har sprickor.',{tool:'shovel',reward:'seed'}),
      work('sow',1,'Så ett frö i gropen.',{tool:'seed',reward:'can'}),
      work('grow',1,'Vattna fröet med kannan.',{tool:'can',pay:4,
        after:{actor:'west',line:'Titta, den slog ut!',scene:['flower','heart']}})
    ],
    3:[
      say('west','Trädet är gammalt och trött. Vi planterar ett nytt!',['axe','tree','>','seed'],{reward:'axe'}),
      work('tree',1,'Hugg ner trädet med det gula bandet.',{tool:'axe'}),
      work('seed',1,'Plantera ett nytt träd i jorden.',{tool:'seed',
        after:{actor:'west',line:'En dag läser jag i din skugga!',scene:['seed','>','tree','heart']}}),
      say('east','Kvack! Flyttar vi stenen får verkstaden växa.',['pick','rock','>','canvas'],{reward:'pick'}),
      work('rock',1,'Slå sönder stenblocket med hackan.',{tool:'pick',
        after:{actor:'east',line:'Så mycket plats!',scene:['canvas','light','heart']}})
    ]
  };
}

// Small favours use gear Pip already owns. Give spends inventory at the
// handoff. Show counts fresh actions, so the bag stays untouched.
const islandFavours=[
  [{kind:'apple',count:2,actors:['west'],line:'Får jag två äpplen till pajen?'},
    {kind:'wood',count:3,actors:['east','west'],line:'Har du tre grenar till brasan?'},
    {kind:'shell',count:2,actors:['west','east'],line:'Får jag två snäckor? Jag vill höra havet.'},
    {kind:'stone',count:2,actors:['east','west'],line:'Har du två stenar? Mitt tält fladdrar.'}],
  [{kind:'fish',count:1,actors:['east'],needs:['rod'],line:'Får jag se en fisk som du fångat i dag?'},
    {kind:'fossil',count:1,actors:['west','east'],needs:['shovel'],line:'Får jag se ett fossil som du grävt fram?'},
    {kind:'bug',count:2,actors:['west','east'],needs:['net'],line:'Får jag se två fjärilar? Vi släpper dem sen.'},
    {kind:'grow',count:1,actors:['west','east'],needs:['shovel','seed','can'],line:'Vill du odla en ny blomma på ön?'},
    {kind:'seed',count:1,actors:['west','east'],needs:['axe','seed'],line:'Vill du byta ett gammalt träd mot ett nytt?'},
    {kind:'rock',count:1,actors:['east','west'],needs:['pick'],line:'Kan du slå sönder ett stenblock?'}]
];
const islandFavourTools={fish:'rod',fossil:'shovel',bug:'net',grow:'can',seed:'axe',rock:'pick'};

// Pure progress, without any scene objects. wallet.lesson is the chapter
// (4 is ordinary mornings) and can trail behind wallet.day. Everything else
// lives in state, a plain object that can be saved and assigned back.
function islandTale(wallet,bag,owned){
  wallet.lesson??=1;
  const book=islandChapters(),jobs=new Map();
  const state={step:0,first:null,lead:'west',seen:{},today:{},hearth:{wood:0,stone:0},offers:[],pin:null,last:[],turn:0,used:{}};
  const other=k=>k==='west'?'east':'west';
  const done=offer=>!offer||offer.done;
  function favour(offer){
    const key=offer.kind+offer.actor+offer.slot;
    if(!jobs.has(key)){
      const f=islandFavours[offer.slot].find(f=>f.kind===offer.kind);
      jobs.set(key,{id:'favour',kind:f.kind,count:f.count,cost:{[f.kind]:f.count},giver:offer.actor,tip:f.line,tool:islandFavourTools[f.kind]});
    }
    return jobs.get(key);
  }
  function stage(){
    const {step,first,lead,offers,pin}=state;
    if(wallet.lesson>=4){
      if(!done(offers[pin]))return favour(offers[pin]);
      return offers.every(done)?book.rest:book.free;
    }
    if(wallet.lesson===1&&step>1&&step<6){
      const who=step<4?first||lead:other(first);
      return (step%2?book.pitch:book.meet)[who];
    }
    return book[wallet.lesson][step]||book.rest;
  }
  // The two friends can be approached in either order.
  function choose(actor){
    if(wallet.lesson===1&&state.step===2&&book.meet[actor])state.lead=actor;
  }
  function ready(){
    const job=stage();
    if(job.id!=='work')return false;
    if(job.kind==='fire')return Object.entries(job.cost).every(([k,n])=>state.hearth[k]>=n);
    if(job.kind==='apple')return (bag.apple||0)>=job.count;
    return (state.seen[job.kind]||0)>=job.count;
  }
  function advance(){
    const job=stage();
    if(wallet.lesson>=4||job.id==='rest')return;
    if(wallet.lesson===1&&state.step===2)state.first=state.lead;
    if(job.feast)wallet.supper=true;
    state.step++;
    if(wallet.lesson===3&&state.step>=book[3].length){
      wallet.cleared=true;wallet.lesson=4;
      state.offers=[offer(0,islandFavours[0][0],'west'),offer(1,islandFavours[1][0],'east')];
      state.pin=0;state.used={apple:++state.turn,fish:++state.turn};
    }
  }
  function event(kind){
    for(const o of [state.seen,state.today])o[kind]=(o[kind]||0)+1;
    for(const o of state.offers)if(o.slot===1&&!o.done&&o.kind===kind)o.progress=Math.min(o.count,o.progress+1);
  }
  function offer(slot,f,actor){
    return {slot,kind:f.kind,count:f.count,actor,pay:slot?8:4,done:false,
      progress:slot?Math.min(f.count,state.today[f.kind]||0):0};
  }
  function roll(slot,actor,avoid){
    const able=islandFavours[slot].filter(f=>(f.needs||[]).every(k=>owned.has(k))&&(!actor||f.actors.includes(actor)));
    const fresh=able.filter(f=>!avoid.includes(f.kind)&&!state.last.includes(f.kind));
    const list=fresh.length?fresh:able.filter(f=>!avoid.includes(f.kind));
    if(!list.length)return null;
    // Give a ready delivery a two-morning head start, but still let less
    // familiar activities come around even when the bag stays stocked.
    const rank=f=>(state.used[f.kind]||0)-(slot===0&&(bag[f.kind]||0)>=f.count?4:0);
    const f=list.reduce((a,b)=>rank(b)<rank(a)?b:a);
    state.used[f.kind]=++state.turn;
    return offer(slot,f,actor||f.actors[state.turn%f.actors.length]);
  }
  function dawn(){
    state.today={};
    if(wallet.lesson<4){
      if(state.step>=book[wallet.lesson].length){wallet.lesson++;state.step=0;state.seen={};}
      return;
    }
    // Only the remembered favour survives the night. The other one is
    // replaced without a penalty.
    const keep=done(state.offers[state.pin])?null:state.offers[state.pin];
    state.last=state.offers.map(o=>o.kind);
    const next=[null,null];
    if(keep)next[keep.slot]=keep;
    for(const slot of [0,1])if(!next[slot]){
      const friend=next[1-slot];
      next[slot]=roll(slot,friend?other(friend.actor):null,friend?[friend.kind]:[]);
    }
    state.offers=next;state.pin=keep?keep.slot:0;
  }
  function swap(slot){
    const old=state.offers[slot];
    if(wallet.lesson<4||done(old))return false;
    const next=roll(slot,old.actor,state.offers.map(o=>o.kind));
    if(!next)return false;
    state.offers[slot]=next;return true;
  }
  const offerReady=o=>!!o&&!o.done&&(o.slot?o.progress:bag[o.kind]||0)>=o.count;
  function claim(o){
    if(!state.offers.includes(o)||!offerReady(o))return 0;
    if(!o.slot)bag[o.kind]-=o.count;
    o.done=true;
    if(state.offers[state.pin]===o){
      const left=state.offers.findIndex(q=>!q.done);
      state.pin=left<0?null:left;
    }
    return o.pay;
  }
  // Keep the hearth object, the outdoor props share it.
  function load(saved){
    const {hearth,...rest}=JSON.parse(JSON.stringify(saved||{}));
    Object.assign(state,rest);Object.assign(state.hearth,hearth);
  }
  return {state,load,stage,choose,ready,advance,event,dawn,swap,claim,offerReady,
    pin(slot){if(!done(state.offers[slot]))state.pin=state.pin===slot?null:slot;},
    meeting:()=>wallet.lesson===1&&state.step===2,
    offerFor:actor=>{
      const mine=state.offers.filter(o=>!o.done&&o.actor===actor);
      return mine.find(offerReady)||mine[0];
    },
    line:o=>islandFavours[o.slot].find(f=>f.kind===o.kind).line,
    get index(){return state.step;},get fresh(){return wallet.lesson===1&&state.step===0;}};
}

function islandDayArt(art,names){
  Object.assign(names,{rod:'Fiskespö',fish:'Fiskar',apple:'Äpplen',fossil:'Fossil',flower:'Blommor',tree:'Träd',rock:'Stenblock',seed:'Frö',shell:'Snäckor',coin:'Mynt',fire:'Brasa',dinner:'Middag',rest:'Sov',shake:'Skaka'});
  Object.assign(names,{canvas:'Samlingstält',net:'Håv',bug:'Fjärilar',grow:'Blomma',fill:'Fyll igen',door:'Gå in',mail:'Läs brev',bed:'Fältsäng'});
  Object.assign(names,{dig:'Gräv en grop',sow:'Så ett frö',light:'Lampa',pip:'Pip',host:'Borgmästaren',west:'Rut',east:'Tage'});
  Object.assign(art,{
    net:'<path d="M7 50L34 22" stroke="#98532f" stroke-width="6"/><path d="M23 15L50 20Q51 46 27 35Z" fill="#c5e1d9"/><ellipse cx="36" cy="17" rx="15" ry="10" fill="#578294" stroke="#e96a47" stroke-width="5"/>',
    bug:'<path d="M28 25Q-2-10 6 25L14 30Q4 51 27 39Q50 51 42 30L50 25Q58-10 28 25" fill="#fdab42"/><path d="M28 18V40" stroke-width="5"/>',
    door:'<path d="M4 48V19L27 5L52 19V48Z" fill="#69b399"/><path d="M18 48V29A10 10 0 0 1 38 29V48" fill="#593b24"/>',
    mail:'<path d="M5 11H51V44H5Z" fill="#fff6d2"/><path d="M5 11L28 32L51 11" fill="#f1bf6d"/>',
    plant:'<path d="M13 29H43L38 50H18Z" fill="#da6849"/><path d="M27 29V12M27 27Q4 25 7 11Q26 10 27 27M28 26Q30 8 48 10Q46 25 28 26" fill="#74bf6a"/>',
    stool:'<path d="M14 24L10 50M42 24L46 50" stroke-width="7"/><ellipse cx="28" cy="20" rx="22" ry="12" fill="#60c5aa"/>',
    light:'<path d="M28 22V47M14 49H42" stroke-width="6"/><path d="M8 29L15 6H41L48 29Z" fill="#ffca56"/>',
    bed:'<path d="M8 38L46 51M46 38L8 51" stroke-width="4"/><path d="M6 38L16 7H49L42 38Z" fill="#52b2a1"/><path d="M12 19L16 7H49L47 19Z" fill="#fff7d6"/>',
    rod:'<path d="M8 49Q19 11 42 5L47 36" stroke-width="2"/><path d="M8 49Q19 11 42 5" stroke="#ae6436" stroke-width="6"/><ellipse cx="46" cy="36" rx="6" ry="9" fill="#ffefbc"/><path d="M40 36H52" stroke="#ed5941" stroke-width="6"/>',
    fish:'<path d="M4 28Q17 5 39 22L52 15V41L39 34Q18 51 4 28Z" fill="#50bec7"/><path d="M11 33Q26 45 39 30" fill="#fff3cd"/><circle cx="16" cy="25" r="3" fill="#593b24"/>',
    apple:'<path d="M28 17C1 3 2 50 21 50L28 48C49 59 59 5 28 17Z" fill="#f35a42"/><path d="M27 21L25 6M28 15Q30 2 46 5Q43 17 28 15Z" fill="#87c657"/><path d="M14 29L17 24" stroke="white" stroke-width="4"/>',
    fossil:'<path d="M5 32L13 12 35 5 50 22 45 43 23 51 7 44Z" fill="#966548"/><path d="M37 39C5 45 11 10 32 16C47 21 32 38 25 29L28 24" stroke="#ffe8be" stroke-width="5"/>',
    flower:'<path d="M27 50V25M27 49Q6 48 7 35Q20 34 27 49Z" fill="#76b655"/>'+Array.from({length:6},(_,i)=>'<ellipse transform="rotate('+60*i+' 28 22)" cx="28" cy="11" rx="7" ry="9" fill="#fff6d8"/>').join('')+'<circle cx="28" cy="22" r="8" fill="#ffc545"/>',
    tree:'<path d="M22 29L17 51H39L34 29" fill="#b07541"/><path d="M12 37Q-4 30 10 18Q10 1 28 6Q45 0 46 19Q61 38 34 38Z" fill="#76bf57"/><path d="M22 41L36 38" stroke="#ffce3c" stroke-width="6"/>',
    rock:'<path d="M3 42L11 18 27 7 44 14 53 39 32 49Z" fill="#8597a8"/><path d="M11 18L32 24 44 14 27 7Z" fill="#d2dfde"/><path d="M32 24L27 32 35 36 31 48"/>',
    seed:'<ellipse cx="27" cy="41" rx="14" ry="10" fill="#be8448"/><path d="M27 38Q25 23 31 13M28 32Q8 31 6 16Q24 12 28 32ZM29 20Q30 4 50 6Q47 23 29 20Z" fill="#76c35c"/>',
    shell:'<path d="M21 48L4 25Q0 14 12 14Q14 5 23 10Q28 1 35 10Q44 6 46 16Q57 17 51 28L35 48Z" fill="#ffb693"/><path d="M14 18L25 41M29 12V41M43 18L33 41" stroke="#fff4d8" stroke-width="4"/>',
    coin:'<circle cx="28" cy="29" r="22" fill="#e69d25"/><circle cx="28" cy="26" r="20" fill="#ffdc61"/><path d="M17 33Q15 16 39 15Q37 37 17 33L29 24" fill="#f4a323"/>',
    fire:'<path d="M8 48L48 39M9 39L47 48" stroke-width="8"/><path d="M26 40Q4 35 18 15L22 22L31 3Q58 39 26 40Z" fill="#ff7439"/><path d="M27 37Q19 33 29 23Q39 35 27 37Z" fill="#ffe873"/>'
  });
  Object.assign(art,{
    pip:'<path d="M12 24Q5 50 28 51Q51 50 44 24Z" fill="#ffe1b8"/><path d="M8 27Q8 5 28 6Q48 5 48 27Q28 18 8 27Z" fill="#e8624a"/><circle cx="28" cy="7" r="5" fill="#fff5d8"/><path d="M19 33V36M37 33V36" stroke-width="5"/><path d="M22 43Q28 47 34 43"/>',
    host:'<circle cx="11" cy="15" r="8" fill="#a9693f"/><circle cx="45" cy="15" r="8" fill="#a9693f"/><circle cx="28" cy="30" r="21" fill="#bd7c4c"/><ellipse cx="28" cy="38" rx="11" ry="9" fill="#f8ddb2"/><ellipse cx="28" cy="34" rx="5" ry="3.5" fill="#593b24" stroke="none"/><path d="M18 27V29M38 27V29" stroke-width="5"/><path d="M24 41Q28 44 32 41"/>',
    west:'<path d="M20 25Q8 4 17 3Q25 4 26 23M36 25Q48 4 39 3Q31 4 30 23" fill="#f3d9c0"/><path d="M19 8Q21 14 22 20M37 8Q35 14 34 20" stroke="#f1958b" stroke-width="4"/><circle cx="28" cy="36" r="17" fill="#fbe9d3"/><path d="M21 34V36M35 34V36" stroke-width="5"/><path d="M26 41H30L28 43Z" fill="#ef8279"/><path d="M28 43V46"/>',
    east:'<circle cx="28" cy="28" r="22" fill="#ffd65a"/><path d="M27 7Q25 0 33 2" /><path d="M19 23V26M37 23V26" stroke-width="5"/><path d="M15 36Q28 24 41 36Q28 49 15 36Z" fill="#f08a36"/><path d="M16 36Q28 39 40 36"/>',
    boat:'<path d="M6 34H50L42 47H14Z" fill="#c67a44"/><path d="M27 32V6L45 29H27Z" fill="#fff4d3"/><path d="M24 30V11L11 30Z" fill="#ef6f4e"/><path d="M3 51Q9 46 15 51T28 51T41 51T53 51" stroke="#3aa7b5" stroke-width="4"/>',
    ears:'<path d="M23 50Q5 10 14 5Q26 5 27 49M33 50Q51 10 42 5Q30 5 29 49" fill="#fbe9d3"/><path d="M17 13Q22 27 23 39M39 13Q34 27 33 39" stroke="#f1958b" stroke-width="5"/>',
    note:'<path d="M21 43V12L45 7V37" stroke-width="5"/><ellipse cx="15" cy="43" rx="9" ry="7" fill="#ef6f4e"/><ellipse cx="39" cy="38" rx="9" ry="7" fill="#ef6f4e"/>',
    heart:'<path d="M28 49Q-2 28 8 13Q19 2 28 16Q37 2 48 13Q58 28 28 49Z" fill="#f2685c"/>',
    bread:'<path d="M5 40Q1 18 28 15Q55 18 51 40Q28 48 5 40Z" fill="#dc9448"/><path d="M17 20L22 29M28 18L32 28M39 20L42 28" stroke="#ffe9b8" stroke-width="4"/>',
    fork:'<path d="M28 27V51" stroke="#61432f" stroke-width="9"/><path d="M28 27V51" stroke="#cfdfe2" stroke-width="5"/><path d="M14 5V15Q15 28 28 28Q41 28 42 15V5H37V17H31V5H25V17H19V5Z" fill="#cfdfe2"/>',
    spoon:'<path d="M28 28V51" stroke="#61432f" stroke-width="9"/><path d="M28 28V51" stroke="#cfdfe2" stroke-width="5"/><ellipse cx="28" cy="17" rx="11" ry="14" fill="#dceaec"/><path d="M23 12Q24 8 28 8" stroke="white" stroke-width="4"/><path d="M47 5V15M42 10H52" stroke="#f3a72e" stroke-width="4"/>',
    water:'<path d="M3 17Q11 8 19 17T35 17T52 17V49H3Z" fill="#67c9d5"/><path d="M9 31Q15 25 21 31T33 31T46 31M13 41Q19 36 25 41T38 41" stroke="#e9fcfb" stroke-width="4"/>',
    book:'<path d="M28 15Q17 6 4 11V45Q18 41 28 49Q38 41 52 45V11Q39 6 28 15Z" fill="#fff3cf"/><path d="M28 15V48M11 20L21 22M11 29L21 31M35 22L45 20M35 31L45 29"/>',
    eye:'<path d="M3 29Q28 2 53 29Q28 54 3 29Z" fill="#fffdf0"/><circle cx="28" cy="28" r="11" fill="#4ba99b"/><circle cx="28" cy="28" r="5" fill="#3b2a1e" stroke="none"/>',
    sun:'<path d="M28 2V9M28 47V54M2 28H9M47 28H54M10 10L15 15M41 41L46 46M46 10L41 15M15 41L10 46" stroke="#e59a2d" stroke-width="5"/><circle cx="28" cy="28" r="14" fill="#ffd451"/>',
    swap:'<path d="M9 23Q15 8 31 10Q40 11 45 19M47 33Q41 48 25 46Q16 45 11 37" stroke-width="5"/><path d="M47 8L46 21L34 17M9 48L10 35L22 39" stroke-width="5"/>',
    talk:'<path d="M28 6Q52 6 52 24Q52 42 28 42L14 51L16 39Q4 34 4 24Q4 6 28 6Z" fill="#fffdf0"/><path d="M17 24H17.2M28 24H28.2M39 24H39.2" stroke-width="7"/>',
    hand:'<path d="M4 38Q15 27 25 33H37Q42 34 38 39H27H41L50 32Q55 34 51 39L40 49H4Z" fill="#ffe1b8"/><path d="M28 4V22M20 15L28 23L36 15" stroke="#2c8b7c" stroke-width="5"/>'
  });
  art.dig=art.shovel;art.sow=art.seed;art.goldRod=art.rod.replace('#ae6436','#ffc533');art.fill=art.shovel;art.canvas=art.door;art.grow=art.flower;
  art.dinner=art.apple;art.shake=art.tree;art.rest='<path d="M35 5A22 22 0 1 0 51 37Q18 41 35 5Z" fill="#ffda59"/>';
}

// Shared by the outdoor conversations and the mayor's workshop.
function dayCard(job){
  const speaker={west:'Rut',east:'Tage',host:'Borgmästaren'}[job.actor]||'Post';
  return {speaker,lines:job.lines,inline:true,picture:{actor:job.face||job.actor||'mail',joke:job.joke,
    scene:job.scene||[],pay:job.pay,claim:job.claim&&job.ready}};
}
