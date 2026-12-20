let morningName='Pip';
// Three chapters and then ordinary mornings. The written design and the
// reasons are in docs/FIRST-HOUR.md. Conversations are visible Swedish for
// second grade. Every line is one card: first something fun, last the task
// with what, where and whom to come back to. [blade] draws the thing itself
// beside its name and is left out of the spoken label.
// hints.shopped tells whether Pip has bought anything in the mayor's shop and
// hints.owns which tools Pip already has, so nobody is asked to do it again.
function islandChapters(hints){
  const say=(actor,lines,scene,opts={})=>({id:'speak',actor,lines,scene,...opts});
  const work=(kind,count,tip,opts={})=>({id:'work',kind,count,cost:{[kind]:count},tip,...opts});
  const meet={
    west:say('west',['Hej, jag heter Rut! Jag har sjutton böcker, två långa öron och noll tält.',
      'Jag vill läsa i skuggan. Men får båda öronen plats? Det får vi prova!',
      'Här är mitt tält [tent]. Sätt upp det på en fin plats. Gå sedan till borgmästaren på torget!'],
      ['tent','>','host'],{reward:'tent',joke:'ears'}),
    east:say('east',['Kvack! Jag heter Tage. Jag övar på en sång. Den har bara ett ord: kvack!',
      'Jag sjunger högst på morgonen. Som tur är sover alla så tungt. Det tror jag i alla fall.',
      'Här är mitt tält [tent]. Sätt upp det på en fin plats. Gå sedan till borgmästaren på torget!'],
      ['tent','>','host'],{reward:'tent',joke:'sing'})
  };
  const pitch={
    west:{id:'pitch',owner:'west',tip:'Hitta en plats åt Rut. Tryck på tältet för att sätta upp det.',
      after:{actor:'west',line:'Jodå, båda öronen får plats!',scene:['heart']}},
    east:{id:'pitch',owner:'east',tip:'Hitta en plats åt Tage. Tryck på tältet för att sätta upp det.',
      after:{actor:'east',line:'Kvack! Här låter sången bäst!',scene:['heart']}}
  };
  const report={
    west:say('host',['Tack, Pip! Rut har redan packat upp sina böcker. Alla sjutton!',
      'Nu behöver Tage också ett tält. Gå till honom i öster, åt höger från torget.'],['east','>','tent']),
    east:say('host',['Tack, Pip! Tage sjunger redan. Jag tror att det är en sång. Eller så sitter han på något vasst.',
      'Nu behöver Rut också ett tält. Gå till henne i väster, åt vänster från torget.'],['west','>','tent'])
  };
  const step=(key,job)=>Object.assign(job,{key});
  const route=key=>({id:'route',key});
  return {meet,pitch,report,
    rest:{id:'rest',tip:'Gå in i ditt tält och sov när du vill.'},
    free:{id:'free',tip:'Utforska ön precis som du vill. Dina vänner finns vid sina tält.'},
    1:[
      step('welcome',say('host',['Välkommen till ön, Pip! Oj, vad det gungar. Nä, det är nog mina ben!',
        'Jag är borgmästare här. Hittills bestämmer jag över tre lådor och en flagga.',
        'Här får du ett eget tält [tent]. Sätt upp det där du vill bo. Kom sedan tillbaka till mig!'],
        ['tent','>','host'],{reward:'tent',joke:'wobble',tip:'Gå fram till borgmästaren på torget och prata.'})),
      step('pitchHome',{id:'pitch',owner:'pip',tip:'Hitta en plats där du vill bo. Tryck på tältet för att sätta upp det.'}),
      step('blade',say('host',['Öns allra första hem! Jag måste skriva det i min bok. Var är min bok? Jaha, jag sitter på den.',
        'Här får du en machete [blade]. Klipp gräset om du vill. Grenar och stenar kan du plocka upp direkt!',
        'Rut och Tage behöver också tält. Rut är i väster och Tage är i öster. Vem vill du hjälpa först?'],
        ['west','east'],{reward:'blade',tip:'Ditt tält är klart! Gå tillbaka till borgmästaren på torget.'})),
      route('meetFirst'),route('pitchFirst'),route('reportFirst'),route('meetSecond'),route('pitchSecond'),
      step('fireIntro',say('host',['Tre tält! Nu är vi nästan en stad. Vi saknar bara hus, gator och en glassbil.',
        'I kväll äter vi tillsammans på torget. Då behöver vi en varm brasa!',
        'Plocka upp fem grenar och två stenar. Lägg dem i eldstaden här på torget!'],
        ['5 wood','2 stone','>','fire'],{tip:'Alla har tält! Gå och berätta det för borgmästaren på torget.'})),
      step('fire',work('fire',1,'Lägg grenar och stenar i eldstaden på torget.',{source:'hearth',cost:{wood:5,stone:2}})),
      step('appleIntro',say('host',['Den brinner! Nu blir mina tassar varma. Och min ena strumpa. Oj, den var för nära!',
        'Skaka äppelträden och plocka '+islandSupperCount+' äpplen [apple]. Ta med dem till brasan, så bjuder vi alla på middag!'],
        [islandSupperCount+' apple','>','fire'],{tip:'Brasan brinner! Prata med borgmästaren på torget.'})),
      step('apples',work('apple',islandSupperCount,'Skaka träden med röda äpplen. Plocka '+islandSupperCount+' äpplen från marken.',{source:'inventory',beat:'supperApples'})),
      step('dinner',work('dinner',1,'Ta med äpplena till brasan på torget. Där väntar dina vänner.',{beat:'supperWalk'})),
      step('feast',say('west',islandOldVoices?['Jag tog med bröd. Borgmästaren tog med en filt. Tage tog med … en gaffel.',
        'Tack för att du hjälpte oss alla, Pip! Här är tolv mynt [coin] från oss. Spara dem till i morgon!',
        'Gå nu in i ditt tält. Ställ upp sängen [bed] där du vill ha den och sov gott!']:[
          'Jag tog med bröd. Tage, vad har du med dig?',
          'Min bästa gaffel [fork]! Jag tänkte att vi kunde dela på den.',
          'Nu hörs bara elden. Tack för i kväll, Pip.',
          'Här får du tolv mynt! Ställ fram sängen [bed] i ditt tält. Sov gott!'],
        ['tent','>','bed','>','rest'],{auto:true,feast:true,pay:12,joke:islandOldVoices?'fork':null,
          after:islandOldVoices&&{actor:'east',line:'Det är min bästa gaffel! Kvack!',scene:['fork']}}))
    ],
    2:[
      step('workshop',say('host',['God morgon, Pip! Titta, verkstaden är klar! Jag byggde hela natten. Taket sitter nästan rakt.',
        'Vid bänken bygger du verktyg. I Öboden köper du saker till ditt tält. Här kan du också se allt du hittar.',
        ...(new URLSearchParams(typeof location==='undefined'?'':location.search).get('basket')==='previous'?[]:['Ser du ogräs eller skräp? Plocka upp det! I Öboden får du ett mynt för varje sak.']),
        'Tage letar efter sin sked. Han står utanför på torget. Gå ut och fråga om han vill ha hjälp!'],
        ['east','>','spoon'],{tip:'God morgon! Borgmästaren väntar inne i verkstaden på torget.'})),
      step('rod',{...say('east',null,null,{joke:'spoon',tip:'Tage väntar utanför på torget. Prata med honom!'}),
        get scene(){return hints.owns?.('rod')?['rod','>','fish']:['2 wood','>','rod','>','fish'];},
        get lines(){return ['Kvack! Min sked är borta! Nu måste jag äta soppa med gaffel. Det tar hela dagen.',
          ...(hints.owns?.('rod')?['Jag såg något blänka i ån. Och du har redan byggt ett fiskespö [rod]! Så smart!',
            'Ta med spöet till ån norr om torget. Vi ses där och fiskar!']:
            ['Jag såg något blänka i ån. Vi kan fiska upp det! Men då behöver vi ett fiskespö [rod].',
            'Samla två grenar. Bygg spöet vid bänken i verkstaden. Kom sedan till mig vid ån och fiska!'])];}}),
      step('fish',work('fish',1,'Gå till ån norr om torget. Kasta där fisken simmar.',{tool:'rod'})),
      step('showFish',say('east',['En fisk! Vad fin den är! Men den ser inte ut som en sked.',
        'Vänta … vad är det som skramlar i min ficka? Min sked! Den har legat där hela tiden!',
        'Här får du fyra mynt [coin]. Spöet är ditt, så du kan fiska när du vill. Gå nu till Rut! Hon har hittat något konstigt i marken.'],
        ['west'],{pay:4,joke:'spoon',stay:true,tip:'Du fick en fisk! Visa den för Tage.'})),
      step('shovel',say('west',['Pip, titta! Marken har en spricka. Jag tror att någon gammal bor där nere.',
        'Här får du en spade [shovel]. Gräv där sprickan är. Visa mig sedan vad du hittar!'],
        ['shovel','>','fossil','>','west'],{reward:'shovel',tip:'Rut har hittat något i marken. Följ pilen och prata med henne!'})),
      step('fossil',work('fossil',1,'Gräv med spaden där marken har en spricka.',{tool:'shovel'})),
      step('showFossil',say('west',['Ett fossil! Det är en snäcka som är äldre än alla mina böcker. Till och med äldre än borgmästaren!',
        'Tänk, här var det hav en gång. Nu har vi en torr grop. Den passar bra till en blomma!',
        'Här får du frön [seed]. Så ett frö i gropen och kom sedan till mig!'],
        ['seed','>','dig','>','west'],{reward:'seed',stay:true,tip:'Du hittade ett fossil! Visa det för Rut.'})),
      step('sow',work('sow',1,'Så ett frö i gropen.',{tool:'seed'})),
      step('can',say('west',['Nu ligger fröet och sover. Schhh! Det behöver ett glas vatten när det vaknar.',
        'Här får du en vattenkanna [can]. Vattna fröet och kom sedan och berätta vad som händer!'],
        ['can','>','flower','>','west'],{reward:'can',stay:true,tip:'Fröet är sått! Prata med Rut.'})),
      step('grow',work('grow',1,'Vattna fröet i gropen med kannan.',{tool:'can'})),
      step('flower',say('west',['Titta, den slog ut! Jag blinkade bara en gång. Nästa gång ska jag blinka långsammare.',
        'Här får du fyra mynt [coin]. Spaden, fröna och kannan är dina, så du kan odla mer var du vill.',
        'Gå nu till borgmästaren i verkstaden. Han vill visa dig Öboden, där du kan handla!'],
        ['canvas','>','coin'],{pay:4,stay:true,tip:'Blomman slog ut! Prata med Rut.'})),
      step('shopIntro',{...say('host',null,['coin','>','plant','stool'],{tip:'Gå in till borgmästaren i verkstaden på torget.'}),
        get lines(){return hints.shopped?.()?
          ['Välkommen till Öboden! Men du har ju redan handlat, ser jag. Min allra första kund!',
            'Det du köpte finns i ditt tält. Gå dit och ställ det där du vill. Sov sedan när du är trött.']:
          ['Välkommen till Öboden! I dag är det ingen kö. Det var det inte i går heller.',
            'En blomkruka [plant] kostar åtta mynt. En pall [stool] kostar tolv mynt. Välj det du tycker bäst om!',
            'Tryck på Öboden här i verkstaden och köp en sak. Den hamnar i ditt tält!'];}}),
      step('shop',work('shop',1,'Gå in i verkstaden. Tryck på Öboden och köp en sak till ditt tält.',{source:'shop',cost:undefined}))
    ],
    3:[
      step('clearing',say('host',['God morgon, Pip! Jag drömde att jag var en tårta. Alla ville ha en bit av mig.',
        'I dag gör vi mer plats på ön. Gå till Rut! Hon väntar vid ett gammalt träd.'],
        ['west','>','tree'],{tip:'God morgon! Borgmästaren väntar inne i verkstaden på torget.'})),
      step('axe',say('west',['Hör du? Trädet knakar när det blåser. Det låter som Tages mage!',
        'Det är gammalt och kan ramla. Här får du en yxa [axe], så vi kan ta ner det. Sedan planterar vi ett nytt!',
        'Hugg ner trädet med det gula bandet. Plantera ett frö där det stod. Kom sedan till mig!'],
        ['axe','tree','>','seed','>','west'],{reward:'axe',tip:'Rut väntar vid det gamla trädet. Följ pilen!'})),
      step('tree',work('tree',1,'Hugg ner trädet med det gula bandet.',{tool:'axe'})),
      step('seed',work('seed',1,'Plantera ett frö i jorden där trädet stod.',{tool:'seed'})),
      step('planted',say('west',['Hej, lilla träd! En dag läser jag i din skugga. Jag väntar här. Hur lång tid kan det ta?',
        'Yxan är din nu, Pip. Gå till Tage! Han försöker flytta en sten genom att sjunga för den.'],
        ['east','>','rock'],{stay:true,tip:'Trädet är planterat! Prata med Rut.'})),
      step('pick',say('east',['Kvack! Jag har sjungit för stenen hela morgonen. Den rör sig inte. Den kanske inte gillar musik?',
        'Här får du en hacka [pick]. Slå sönder det stora stenblocket. Kom sedan till mig!'],
        ['pick','>','rock','>','east'],{reward:'pick',tip:'Tage väntar vid det stora stenblocket. Följ pilen!'})),
      step('breakRock',work('rock',1,'Slå sönder det stora stenblocket med hackan.',{tool:'pick'})),
      step('rockReport',say('east',['Så mycket plats! Nu kan jag dansa också. Akta tårna!',
        'Hackan är din. Gå till borgmästaren i verkstaden och berätta att stenen är borta!'],
        ['canvas','>','host'],{stay:true,tip:'Stenen är borta! Prata med Tage.'})),
      step('net',{...say('host',null,null,{tip:'Gå in till borgmästaren i verkstaden på torget.'}),
        get scene(){return hints.owns?.('net')?['net','>','bug','>','host']:['1 wood','1 stone','>','net','>','bug'];},
        get lines(){return ['Bra jobbat! Nu får en lampmonter plats här inne. Den finns i Öboden när du har tjugo mynt.',
          'Titta, där flög en fjäril! Den landade på min nos i morse. Jag nös och den blev jätterädd.',
          hints.owns?.('net')?'Du har ju redan byggt en håv [net]! Fånga en fjäril på ängen och visa mig!':
            'Samla en gren och en sten. Bygg en håv [net] vid bänken. Fånga en fjäril på ängen och visa mig!'];}}),
      step('bug',work('bug',1,'Fånga en fjäril på ängen med håven.',{tool:'net'})),
      step('finale',say('host',['Så fin! Den har prickar, precis som min finaste slips. Nu släpper vi ut den igen. Hej då!',
        'Nu har du alla verktyg, Pip. Du kan gå vart du vill och göra vad du vill på ön!',
        'Varje dag önskar sig Rut och Tage något. Hjälp dem om du vill ha fler mynt. Deras önskningar syns uppe till vänster.'],
        ['west','east','>','coin'],{tip:'Du fångade en fjäril! Visa den för borgmästaren i verkstaden.'}))
    ]
  };
}

// Small favours use gear Pip already owns. Give spends inventory at the
// handoff. Show counts fresh actions, so the bag stays untouched.
// line is the wish, how says what to do and where.
const islandFavours=[
  [{kind:'apple',where:'Skaka ett äppelträd.',count:2,actors:['west'],line:'Jag bakar paj! Den smakar bara luft än så länge. Får jag två äpplen?',how:'Skaka ett äppelträd och plocka två äpplen.'},
    {kind:'wood',where:'Leta på marken.',count:3,actors:['east','west'],line:'Min brasa är så liten att den fryser. Har du tre grenar?',how:'Plocka upp tre grenar.'},
    {kind:'shell',where:'Leta på stranden i söder.',count:2,actors:['west','east'],line:'Jag vill höra havet när jag ska sova. Får jag två snäckor? En till varje öra!',how:'Leta efter två snäckor på stranden i söder.'},
    {kind:'stone',where:'Leta på marken.',count:2,actors:['east','west'],line:'Mitt tält fladdrar! Det försöker nog flyga. Har du två stenar?',how:'Plocka upp två stenar.'}],
  [{kind:'fish',count:1,actors:['east'],needs:['rod'],line:'Jag vill sjunga för en fisk. Får jag se en som du har fångat i dag?',how:'Gå till ån och fånga en fisk med spöet.'},
    {kind:'fossil',count:1,actors:['west','east'],needs:['shovel'],line:'Vad gömmer sig i marken i dag? Får jag se ett fossil som du har grävt upp?',how:'Gräv med spaden där marken har en spricka.'},
    {kind:'bug',where:'Använd håven på ängen.',count:2,actors:['west','east'],needs:['net'],line:'Jag vill räkna prickar! Får jag se två fjärilar? Vi släpper dem sedan.',how:'Fånga två fjärilar på ängen med håven.'},
    {kind:'grow',count:1,actors:['west','east'],needs:['shovel','seed','can'],line:'Ön kan aldrig få för många blommor. Vill du odla en ny?',how:'Gräv en grop, så ett frö och vattna det.'},
    {kind:'seed',count:1,actors:['west','east'],needs:['axe','seed'],line:'Ett gammalt träd knakar så att jag inte kan sova. Vill du byta det mot ett nytt?',how:'Hugg ner trädet med gult band. Plantera ett frö där.'},
    {kind:'rock',count:1,actors:['east','west'],needs:['pick'],line:'Jag slog i tån i ett stenblock. Aj! Kan du slå sönder det?',how:'Slå sönder stenblocket med hackan.'}]
];
const islandFavourTools={fish:'rod',fossil:'shovel',bug:'net',grow:'can',seed:'axe',rock:'pick'};

// Small talk for anyone who isn't the current goal. Chapter 0 is a friend
// who still has no tent. Each visit takes the next comment.
const islandSmallTalk={
  host:{
    1:['Jag har räknat alla på ön. Vi är fyra. Jag räknade två gånger, för säkerhets skull.',
      'En borgmästare ska ha en hatt. Min blåste bort. Nu har en fisk den.',
      'Jag övar på mitt tal. Det börjar med hej. Sedan har jag inte kommit längre.'],
    2:['Jag har hängt upp en skylt där det står öppet. Nu vågar jag inte stänga.',
      'Den här bänken har jag byggt själv. Den tredje foten kommer snart.',
      'Min karta blåste bort tre gånger i natt. Nu sover jag på den.'],
    3:['Det knakar i taket. Det ska det göra. Tror jag.',
      'Jag har städat! Allt ligger nu i en enda stor hög.',
      'Tage vill ha konsert i verkstaden. Jag har köpt vadd till öronen.'],
    4:['I natt räknade jag stjärnorna. Jag kom till elva, sedan somnade jag.',
      'Jag har skrivit en lag. Alla måste äta paj på fredagar. Vilken dag är det i dag?',
      'Någon har ätit av min smörgås. Jag misstänker mig själv.',
      'Jag är stolt över dig, Pip. Ön har aldrig varit så här fin!']
  },
  west:{
    0:['Hej! Jag hörde när din båt kom. Och när du gäspade!', 'Jag undrar om det finns fler stigar under gräset.', 'Ska vi leta efter en riktigt bra läsplats?'],
    1:['Jag läser om en drake som är rädd för möss. Säg inte hur det slutar!',
      'Mitt ena öra sover. Det andra lyssnar på dig.',
      'Vill du sitta här en stund? Det är så skönt i skuggan.'],
    2:['Vet du att snäckor bär sitt hus på ryggen? Tänk att slippa tälta!',
      'Jag letade efter mitt bokmärke hela morgonen. Det var en morot. Jag åt upp den.',
      'Tages sång fastnade i mitt huvud. Det finns bara ett ord i den!'],
    3:['Jag har läst att träd växer långsamt. Jag tar med en tjock bok.',
      'Degen växer när ingen tittar. Jag har försökt smygtitta.',
      'En myra läste över min axel i dag. Den ville inte vända blad.'],
    4:['Jag hittade ett spår i sanden. Sedan satte jag foten i det. Det passade precis.',
      'En fjäril satte sig på min bok. Hon tyckte om bilderna.',
      'Jag skriver en egen bok. Den handlar om någon med gul mössa!',
      'Lyssna! Hör du havet? Eller är det Tage som gurglar?']
  },
  east:{
    0:['Jag har sjungit för vågorna. De klappade!', 'Jag kan hoppa på ett ben. Fast bara en gång.', 'Hör du vinden i gräset? Så börjar min nya sång.'],
    1:['Min sång har fått en vers till. Den går så här: kvack, kvack!',
      'Jag åt frukost, och sedan en frukost till. Man vet aldrig när det blir lunch.',
      'Mitt tält ekar så fint. Kvack! Hör du?'],
    2:['Nu har jag knutit fast skeden i ett snöre. Och snöret i mig.',
      'Jag tävlade mot en fisk. Den vann. Den hade tränat.',
      'Soppa med gaffel är inte mat. Det är gymnastik.'],
    3:['Jag kan stå på ett ben! Nästan. Titta inte nu.',
      'En sten är en bra publik. Den går aldrig hem.',
      'Jag har lärt mig ett nytt ord. Det är kvick. Nej, kvack!'],
    4:['I kväll blir det konsert! Det blir det varje kväll. Förlåt.',
      'Jag har döpt en våg till Berit. Sedan försvann hon.',
      'Min gaffel och min sked har blivit bästa vänner.',
      'Jag simmade till andra sidan ån. Sedan glömde jag varför.']
  }
};

// Pure progress, without any scene objects. wallet.lesson is the chapter
// (4 is ordinary mornings) and can trail behind wallet.day. Everything else
// lives in state, a plain object that can be saved and assigned back.
function islandTale(wallet,bag,owned,sample,earn=n=>wallet.coins=(wallet.coins||0)+n,deliver=()=>{}){
  wallet.lesson??=1;
  const hints={owns:k=>owned.has(k)},book=islandChapters(hints),jobs=new Map();
  if(sample)book[1]=sample.steps;
  const sides=sample&&!sample.sidePreview?[]:islandSideQuests;
  if(sample?.sidePreview)wallet.lesson=4;
  islandQuestBook(book,sides);
  const state={v:2,receipts:[],step:0,first:null,lead:'west',seen:{},today:{},hearth:{wood:0,stone:0},offers:[],pin:null,last:[],turn:0,used:{},chats:{}};
  const other=k=>k==='west'?'east':'west';
  const done=offer=>!offer||offer.done;
  function favour(offer){
    const key=offer.kind+offer.actor+offer.slot;
    if(!jobs.has(key)){
      const f=islandFavours[offer.slot].find(f=>f.kind===offer.kind);
      jobs.set(key,{id:'favour',kind:f.kind,count:f.count,cost:{[f.kind]:f.count},giver:offer.actor,tip:f.how,tool:islandFavourTools[f.kind]});
    }
    return jobs.get(key);
  }
  // The saved key stays on collection until the actual handoff. Spending
  // or finding items changes the visible step, never a permanent receipt.
  const sideSteps=new Map(),sideItems=new Map();
  for(const q of sides){
    const items=new Set();
    sideItems.set(q.id,items);
    q.steps.forEach((s,i)=>{
      sideSteps.set(s.key,{q,i,invite:i===0?{...s,sideInvite:true}:null});
      if(s.id==='work')items.add(s.kind);
    });
  }
  function sideStage(){
    if(!state.side)return;
    const {q,i}=sideSteps.get(state.side.key),s=q.steps[i];
    return s.id==='work'&&objectives.have(s)>=s.count?q.steps[i+1]:s;
  }
  function reserve(kind){
    const job=sideStage();
    return job?.take?.[kind]??(job?.kind===kind?job.count:0);
  }
  function invitation(actor){
    if(wallet.lesson<4||state.side||!done(state.offers[state.pin]))return;
    const q=sides.find(q=>q.steps[0].actor===actor&&events.matches(q.steps[0].when)&&!state.receipts.includes(q.done)&&
      !state.offers.some(o=>!done(o)&&!o.slot&&sideItems.get(q.id).has(o.kind)));
    return q&&sideSteps.get(q.steps[0].key).invite;
  }
  function stage(){
    const {step,first,lead,offers,pin}=state;
    if(wallet.lesson>=4){
      if(state.side&&done(offers[pin]))return sideStage();
      if(!done(offers[pin]))return favour(offers[pin]);
      return !sample?.sidePreview&&offers.every(done)?book.rest:book.free;
    }
    const row=book[wallet.lesson][step];
    if(!row)return sample?book.free:book.rest;
    if(row.id!=='route')return row;
    if(row.key==='reportFirst')return book.report[first];
    const who=row.key.endsWith('First')?first||lead:other(first);
    return (row.key.startsWith('pitch')?book.pitch:book.meet)[who];
  }
  const current=()=>book[wallet.lesson]?.[state.step];
  const meeting=()=>current()?.key==='meetFirst';
  function choose(actor){
    if(meeting()&&book.meet[actor])state.lead=actor;
  }
  const objectives=islandStory(state,bag,hints);
  const fairs=sample?.fairs||islandGatherings;
  const events=islandQuestEvents(state,bag,owned,wallet,objectives.record,earn,[...(sample?sample.rules:islandChapterRules),...sides.flatMap(q=>q.rules.map(r=>({...r,quest:q.id}))),...(sample?.fairs?islandGatheringRules(fairs):islandGatheringEvents)]);
  function gathering(actor,season){
    if(actor!=='host'||(sample?!sample.gatherings:wallet.lesson<4))return;
    const g=fairs.find(row=>state.gathering?row.id===state.gathering:row.season===season);
    if(!g||state.receipts.includes(g.id))return;
    const ready=!!state.gathering&&bag[g.item]>0;
    // A second visit without the find still reaches normal guidance.
    if(!ready&&state.gathering&&state.remindedDay===(wallet.day||1))return;
    const lines=ready?[g.finish]:state.gathering?[g.hint]:[g.invite,bag[g.item]>0?g.found:g.hint];
    return {actor,gathering:g.id,ready,lines,scene:[g.item,'eye'],
      direction:{mode:'casual',moods:[ready?'happy':'curious','proud']}};
  }
  // Listen at the same completion boundary as receipts. Route jobs may
  // have a generic action ID but the chapter row always has a stable key.
  function completed(key,job){
    events.emit('complete:'+key);
    deliver('quest',key);
    if(job.actor)deliver('islander',job.actor);
  }
  function settle(card,season){
    const live=gathering(card.actor,season);
    if(!live||live.gathering!==card.gathering||live.ready!==card.ready)return;
    if(!live.ready){
      state.gathering=live.gathering;
      state.remindedDay=wallet.day||1;
      return;
    }
    completed('gathering.'+live.gathering,live);
    delete state.remindedDay;
    delete state.gathering;
  }
  function accept(job){
    if(!job?.sideInvite||invitation(job.actor)!==job)return false;
    const {q}=sideSteps.get(job.key);
    state.side={id:q.id,key:q.steps[1].key};
    completed(job.key,job);
    return true;
  }
  function canFinish(job){
    if(job!==stage()||!events.matches(job.when))return false;
    for(const k in job.take)if((bag[k]||0)<job.take[k])return false;
    return true;
  }
  function ready(){
    const job=stage();
    return job.id==='work'&&events.matches(job.when)&&objectives.have(job)>=job.count;
  }
  function next(job=stage()){return islandNextAction(job,bag,hints,objectives.missing);}
  function locationHint(f){
    return f.kind==='shell'&&hints.beachEmpty?.()?'I morgon finns det nya snäckor på stranden i söder.':f.where;
  }
  function reply(actor,offer){
    const job=stage();
    if(!offer&&job.id==='favour')offer=state.offers[state.pin];
    if(offer){
      const f=islandFavours[offer.slot].find(f=>f.kind===offer.kind);
      if(!islandOldVoices&&islandWishLines[f.kind])return islandWishReply(actor,offer,{...objectives.progress(offer),where:locationHint(f)},next(offer));
      if(!f.where||!islandStoryNouns[offer.kind])return;
      const p={...objectives.progress(offer),where:f.where};
      return islandDeliveryReply(actor,offer,p)||islandStoryReply('favour',actor,p);
    }
    if(job.replies){
      const p=objectives.progress(job);
      if(p.phase!=='ready')return islandStoryPick(job.replies,actor,p).replace('{kvar}',islandStoryAmount(p));
      return;
    }
    if(job.beat)return islandStoryReply(job.beat,actor,objectives.progress(job));
    if(!islandOldVoices&&job.id==='work'&&(job.kind==='shop'||!ready())){
      const action=next(job);
      if(action)return action.say(actor)+' '+action.tip;
    }
  }
  function advance(job=stage()){
    if(state.side&&job===sideStage()){
      if(job.id!=='speak'||!canFinish(job))return false;
      const {q,i}=sideSteps.get(job.key);
      for(const k in job.take)bag[k]-=job.take[k];
      completed(job.key,job);
      if(q.steps[i+1])state.side.key=q.steps[i+1].key;
      else delete state.side;
      return true;
    }
    const row=current();
    if(!row||!canFinish(job)||(job.id==='work'&&!ready()))return false;
    if(meeting())state.first=state.lead;
    for(const k in job.take)bag[k]-=job.take[k];
    if(job.pay)events.pay(row.key,job.pay);
    completed(row.key,job);
    state.step++;
    if(wallet.lesson===3&&state.step>=book[3].length){
      wallet.cleared=true;wallet.lesson=4;
      state.offers=[offer(0,islandFavours[0][0],'west'),offer(1,islandFavours[1][0],'east')];
      state.pin=0;state.used={apple:++state.turn,fish:++state.turn};
    }
    return true;
  }
  function offer(slot,f,actor){
    return {slot,kind:f.kind,count:f.count,actor,pay:slot?8:4,done:false,
      progress:slot?Math.min(f.count,state.today[f.kind]||0):0};
  }
  // Registered practice samples only. Use the normal delivery and claim path.
  if(sample?.delivery){
    const {kind,actor,have}=sample.delivery;
    wallet.lesson=4;
    bag[kind]=have;
    state.offers=[offer(0,islandFavours[0].find(f=>f.kind===kind),actor)];
    state.pin=0;
  }
  function roll(slot,actor,avoid){
    const able=islandFavours[slot].filter(f=>(slot||!sideItems.get(state.side?.id)?.has(f.kind))&&(f.needs||[]).every(k=>owned.has(k))&&(!actor||f.actors.includes(actor)));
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
    // Practice deliveries lack the tools needed to roll a second daily offer.
    if(sample?.draft||sample?.delivery||sample?.sidePreview)return;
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
    state.offers=next;state.pin=keep?keep.slot:state.side?null:0;
  }
  function swap(slot){
    const old=state.offers[slot];
    if(wallet.lesson<4||done(old))return false;
    const next=roll(slot,old.actor,state.offers.map(o=>o.kind));
    if(!next)return false;
    state.offers[slot]=next;return true;
  }
  const offerReady=o=>!!o&&!o.done&&objectives.have(o)>=o.count;
  function claim(o){
    if(!state.offers.includes(o)||!offerReady(o))return 0;
    if(!o.slot)bag[o.kind]-=o.count;
    o.done=true;deliver('islander',o.actor);
    if(state.offers[state.pin]===o){
      const left=state.offers.findIndex(q=>!q.done);
      state.pin=state.side||left<0?null:left;
    }
    return o.pay;
  }
  // Where each step of the first, picture-only script continues now. Nobody
  // repeats a job, misses a tool or gets paid twice. The wallet comes first.
  const moved={1:[0,1,3,4,6,7,9,11,12,13,14],2:[0,0,1,2,4,5,7,9,11],3:[0,2,3,5,6]};
  // Keep the hearth object, the outdoor props share it.
  function load(saved){
    const {hearth,...rest}=JSON.parse(JSON.stringify(saved||{}));
    if(saved&&!rest.v){
      rest.v=2;
      rest.step=moved[wallet.lesson]?.[rest.step]??rest.step;
    }
    const rows=book[wallet.lesson];
    if(rows&&!rest.key&&!sample)rest.key=islandLegacySteps[wallet.lesson][rest.step]||'rest';
    if(rows&&rest.key){
      const index=rows.findIndex(row=>row.key===rest.key);
      if(index>=0)rest.step=index;
      else if(rest.key==='rest')rest.step=rows.length;
    }
    delete rest.key;
    if(!Array.isArray(rest.receipts))rest.receipts=[];
    delete state.side;
    delete state.earnedDay;
    delete state.recalled;
    const entry=sideSteps.get(rest.side?.key);
    if(wallet.lesson<4||!entry||!entry.i||entry.q.id!==rest.side.id||rest.receipts.includes(entry.q.done))delete rest.side;
    else if(entry.q.steps[entry.i].when&&!rest.receipts.includes(entry.q.steps[entry.i].when.fact))delete rest.side;
    else if(entry.q.steps[entry.i-1].id==='work')rest.side.key=entry.q.steps[entry.i-1].key;
    delete state.remindedDay;
    delete state.gathering;
    if(!islandGatherings.some(g=>g.id===rest.gathering&&!rest.receipts.includes(g.id)))delete rest.gathering;
    Object.assign(state,rest);Object.assign(state.hearth,hearth);
  }
  // The next comment from a resident, in the mood of the current chapter.
  const visit=(actor,homeless,context)=>islandVisit(state,wallet,actor,homeless,{...context,encore:!!sample},sample?.voices);
  const chat=(actor,homeless)=>visit(actor,homeless).text;
  return {state,hints,next,locationHint,load,invitation,accept,reserve,gathering,settle,chat,visit,stage,choose,ready,advance,canFinish,event:events.action,save:()=>({...state,key:current()?.key||stage().id}),visiting:()=>current()?.id==='route',reply,progress:objectives.progress,have:objectives.have,missing:objectives.missing,dawn,swap,claim,offerReady,
    pin(slot){
      if(done(state.offers[slot]))return;
      state.pin=state.pin===slot?null:slot;
    },
    meeting,
    offerFor:actor=>{
      const mine=state.offers.filter(o=>!o.done&&o.actor===actor);
      return mine.find(offerReady)||mine[0];
    },
    line:o=>(!islandOldVoices&&islandVoices[o.actor]?.asks?.[o.kind])||islandFavours[o.slot].find(f=>f.kind===o.kind).line,
    how:o=>islandFavours[o.slot].find(f=>f.kind===o.kind).how,
    get index(){return state.step;},get fresh(){return wallet.lesson===1&&state.step===0;}};
}

// The pocket and writing desk use the same illustrations for loose finds.
const islandFindArt={
    wood:'<path d="M7 43L44 20M22 33L17 17" stroke-width="8"/><path d="M7 43L44 20M22 33L17 17" stroke="#c5894a" stroke-width="4"/><path d="M29 25Q26 4 46 7Q44 23 29 25Z" fill="#87c955"/>',
    stone:'<path d="M5 36L13 18L32 10L48 23L51 37L33 45L14 44Z" fill="#849aaa"/><path d="M13 18L32 10L45 22L24 28Z" fill="#cadbdb"/><path d="M24 28L33 45" fill="none"/>'
};
function islandDayArt(art,names){
  Object.assign(art,islandFindArt);
  Object.assign(names,{rod:'Fiskespö',fish:'Fiskar',apple:'Äpplen',fossil:'Fossil',flower:'Blommor',tree:'Träd',rock:'Stenblock',seed:'Frö',shell:'Snäckor',coin:'Mynt',fire:'Brasa',dinner:'Middag',rest:'Sov',shake:'Skaka'});
  Object.assign(names,{canvas:'Samlingstält',net:'Håv',bug:'Fjärilar',grow:'Blomma',fill:'Fyll igen',door:'Gå in',mail:'Läs brev',bed:'Fältsäng'});
  Object.assign(names,{dig:'Gräv en grop',sow:'Så ett frö',light:'Lampa',pip:morningName,host:'Borgmästaren',west:'Rut',east:'Tage'});
  Object.assign(art,{
    bench:'<path d="M12 46L36 20" stroke="#674229" stroke-width="9"/><path d="M12 46L36 20" stroke="#da9153" stroke-width="5"/><path d="M26 10L40 4L52 18L44 30Z" fill="#91b5bd"/>',
    lens:'<circle cx="23" cy="22" r="15" fill="#c9eef0"/><path d="M34 33L49 49" stroke-width="8"/><path d="M15 20Q17 13 24 12" stroke="#ffffff" stroke-width="4"/>',
    kiosk:'<path d="M9 49V16L17 5H42L48 17V49Z" fill="#489584"/><rect x="14" y="12" width="29" height="19" rx="4" fill="#324c54"/><path d="M18 16L38 27" stroke="#739ea8" stroke-width="3"/><path d="M14 37H43" stroke="#eee6c2" stroke-width="5"/><path d="M20 44H36"/>',
    chest:'<rect x="5" y="14" width="46" height="33" rx="6" fill="#689987"/><rect x="5" y="10" width="46" height="13" rx="5" fill="#ffbe54"/><path d="M15 10V47M41 10V47" stroke-width="5"/><rect x="24" y="20" width="8" height="10" rx="2" fill="#ffe18b"/>',
    toolRing:'<circle cx="28" cy="28" r="20" stroke="#358c80" stroke-width="6"/><g fill="#ffca59"><circle cx="28" cy="8" r="6"/><circle cx="28" cy="48" r="6"/><circle cx="8" cy="28" r="6"/><circle cx="48" cy="28" r="6"/></g><path d="M22 28L27 33L35 23" stroke-width="4"/>',
    satchel:'<path d="M20 14V9Q28 -1 36 9V14" stroke-width="5"/><rect x="7" y="11" width="42" height="41" rx="13" fill="#db643a"/><rect x="12" y="29" width="32" height="19" rx="7" fill="#ffb452"/><path d="M7 23Q28 35 49 23V19Q49 10 38 10H18Q7 10 7 19Z" fill="#ff9550"/><rect x="24" y="23" width="8" height="11" rx="3" fill="#ffe483"/><path d="M18 39H38" stroke="#fff1bc"/>',
    atlas:'<path d="M4 13L20 6L36 12L52 6V43L36 50L20 44L4 51Z" fill="#96dfd9"/><path d="M8 26L18 15L37 19L47 13V32L34 42L19 35L8 40Z" stroke="#ffe59e" stroke-width="4" fill="#8ec966"/><path d="M20 7V43M36 13V49" opacity=".32"/><path d="M30 33C5 4 55 4 30 33Z" fill="#ee623d"/><circle cx="30" cy="20" r="3" fill="white" stroke="none"/>',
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
    pip:'<path d="M12 24Q5 50 28 51Q51 50 44 24Z" fill="#ffe1b8"/><path d="M8 27Q8 5 28 6Q48 5 48 27Q28 18 8 27Z" fill="#efa834"/><circle cx="28" cy="7" r="5" fill="#fff5d8"/><path d="M19 33V36M37 33V36" stroke-width="5"/><path d="M22 43Q28 47 34 43"/>',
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
  art.dig=art.shovel;art.sow=art.seed;art.reelRod=art.rod.replace('#ae6436','#147783')+'<circle cx="19" cy="38" r="7" fill="#ffd675"/>';
  art.goldRod=art.reelRod.replace('#147783','#ffc533')+'<path d="M29 12L27 3L35 7L41 1L41 10Z" fill="#ffce39"/>';art.fill=art.shovel;art.canvas=art.door;art.grow=art.flower;
  art.dinner=art.apple;art.shake=art.tree;art.rest='<path d="M35 5A22 22 0 1 0 51 37Q18 41 35 5Z" fill="#ffda59"/>';
}

// Shared by the outdoor conversations and the mayor's workshop. Each line is
// its own card. The pictures and the pay belong to the last one.
function dayCard(job){
  const names={west:'Rut',east:'Tage',host:'Borgmästaren',pip:morningName};
  return {direction:islandDirect(job),speaker:job.title||names[job.actor]||'Brev',lines:job.lines.map(line=>line.replace(/\bPip\b/g,morningName)),picture:{actor:job.face||job.actor||'mail',joke:job.joke,
    scene:job.scene||[],pay:job.pay,claim:job.claim&&job.ready?job.claim.slot?'Visa':'Ge':''}};
}
