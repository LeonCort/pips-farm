// The script describes handoffs. A work step stays live until every part
// of its request is met. Only the next speaker can collect those items.
function islandDay(day){
  const story=[];
  const say=(actor,lines,opts={})=>story.push({id:'speak',actor,lines,...opts});
  const mayor=(lines,opts)=>say('host',lines,opts);
  const work=(kind,cost,tip,tool)=>story.push({id:'work',kind,cost,tip,tool});
  const pitch=owner=>story.push({id:'pitch',owner});
  if(day===1){
    mayor(['Välkommen till ön, Pip! Båten gungar visst än. Eller är det mina ben?',
      'Här får du [tent]. Välj en fin plats och kom tillbaka när tältet står!'],{reward:'tent'});
    pitch('pip');
    mayor(['Snyggt jobbat! Nu har ön sitt första hem. Här får du [blade] för att röja gräs.',
      'Rut letar efter en tältplats i väster. Vill du hjälpa henne?'],{reward:'blade',pay:5});
    say('west',['Hej, jag heter Rut! Mina öron får precis plats i mitt [tent].',
      'Var skulle du sätta upp det? Jag gillar skugga. Kom och visa mig sen!'],{reward:'tent'});
    pitch('west');
    say('west',['Åh, här kan jag läsa i fred! Och båda öronen får plats.',
      'Hälsa borgmästaren att jag flyttat in!'],{pay:6});
    mayor(['Rut har redan packat upp sina böcker. Alla sjutton!',
      'Kan du hjälpa Tage också? Han är österut.']);
    say('east',['Kvack! Tage heter jag. Jag sover bäst till ljudet av vågor.',
      'Hittar du en plats för mitt [tent]? Vi ses vid dörren!'],{reward:'tent'});
    pitch('east');
    say('east',['Perfekt! Här ska jag öva på min morgonsång. Lite tyst, jag lovar.',
      'Säg till borgmästaren att alla har tak över huvudet.'],{pay:6});
    mayor(['Tre hem! Men var ska vi äta tillsammans?',
      'Röj gräs med [blade] och ge mig [5 wood] och [2 stone] till en brasa.']);
    work('supplies',{wood:5,stone:2},'Röj gräs och plocka upp det du hittar.','blade');
    mayor(['En hel famn med ved! Stenarna håller glöden på plats.',
      'Bygg vår brasa på torget, precis här framför mig.'],{take:{wood:5,stone:2},pay:8});
    work('fire',{fire:1},'Bygg brasan på torget.');
    mayor(['Nu knastrar det! Rut har bröd och Tage har med sig… en gaffel.',
      'Skaka träden och plocka [3 apple]. Vi ses vid brasan!'],{pay:5});
    work('apple',{apple:3},'Skaka äppelträd och plocka frukten.');
    work('dinner',{dinner:1},'Ät med dina vänner vid brasan.');
    mayor(['Varma äpplen och nybakat bröd. Vilken första kväll!',
      'I ditt [tent] kan du handla och sova. Vi ses i morgon!'],{pay:6});
  }else{
    const jobs={
      fish:['rod',2,'Fiska vid floden. Vänta på napp och tryck igen.',
        'Tage såg något blänka i ån. Han tror att det är hans sked.',
        'Kasta med [rod] vid ån. Tryck igen vid napp. Ta med [2 fish] hit!',
        'Två fiskar! Och titta, skeden låg i Tages ficka.'],
      fossil:['shovel',2,'Gräv där du ser en spricka.',
        'Rut undrar vem som bodde här före oss.',
        'Gräv med [shovel] vid sprickorna. Visa mig [2 fossil]!',
        'Ett gammalt hav! Tänk att vi står på havets botten.'],
      flower:['can',3,'Vattna de törstiga blommorna.',
        'Mina blommor hänger med huvudet. De sov nog också dåligt.',
        'Kan du ge [3 flower] lite vatten med [can] och komma tillbaka?',
        'Nu tittar de upp igen! Den minsta slog ut först.'],
      tree:['axe',2,'Hugg ner två märkta träd.',
        'Vi behöver virke till en brygga där Tage kan sjunga.',
        'Använd [axe] på [2 tree] med gula band. Kom sedan hit!',
        'Det räcker till en fin brygga. Och kanske en liten scen!'],
      seed:['seed',2,'Plantera i de två jordhögarna.',
        'Jag saknar redan de två träden. Gör du också det?',
        'Sätt [2 seed] i jorden där de stod. Visa mig sen!',
        'Två nya träd! En dag kan Rut läsa i deras skugga.'],
      rock:['pick',2,'Slå sönder stenblocken.',
        'Det ligger stora stenblock där vi brukar leka kull.',
        'Ta [pick] och slå sönder [2 rock]. Kom tillbaka sen!',
        'Nu kan vi springa igen. Du tar den som är sist!'],
      shell:[null,4,'Leta snäckor längs stranden i söder.',
        'Rut vill höra havet när hon läser.',
        'Kan du hitta [4 shell] på stranden och ta med dem hit?',
        'Lyssna! Jag hör… Tage som sjunger!'],
      apple:[null,3,'Skaka äppelträd och plocka frukten.',
        'Det doftar höst i dag. Ska vi baka en paj?',
        'Skaka träden och ta med [3 apple] hit.',
        'En bit till var och en. Du får den största!']
    };
    const rotation=[['shell','fish'],['apple','flower'],['fossil','rock'],['tree','seed'],['shell','apple'],['fish','flower'],['rock','shell']];
    const list=day===2?['fish','fossil','flower']:day===3?['tree','seed','rock']:rotation[(day-4)%rotation.length];
    let last='';
    for(const kind of list){
      const [tool,count,tip,first,ask,thanks]=jobs[kind];
      mayor([last||first,ask],{reward:tool, ...last&&{pay:9,take:story.at(-1).cost}});
      work(kind,{[kind]:count},tip,tool);
      last=thanks;
    }
    mayor([last,'Tack för i dag! Sov i ditt [tent] när du vill börja en ny dag.'],{take:story.at(-1).cost,pay:9});
  }
  story.push({id:'rest',tip:'Gå in i ditt tält och sov.'});
  return story;
}

function islandDayArt(art,names){
  Object.assign(names,{rod:'Fiskespö',fish:'Fiskar',apple:'Äpplen',fossil:'Fossil',flower:'Blommor',tree:'Träd',rock:'Stenblock',seed:'Trädfrön',shell:'Snäckor',coin:'Mynt',fire:'Brasa',dinner:'Middag',rest:'Sov',shake:'Skaka'});
  Object.assign(art,{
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
  art.dinner=art.apple;art.shake=art.tree;art.rest='<path d="M35 5A22 22 0 1 0 51 37Q18 41 35 5Z" fill="#ffda59"/>';
}

function dayCard(job){
  return {speaker:{west:'Rut',east:'Tage',host:'Borgmästaren'}[job.actor],lines:job.lines,inline:true};
}
