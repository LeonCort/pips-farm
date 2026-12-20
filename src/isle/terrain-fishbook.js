// Leon's river guide. Stable IDs survive catalogue edits. The bag and errands
// still see a single fish item even after the player gives the catch away.
const riverSpecies=[
  ['char','Röding','#387e97','#ff7442',.85,35],
  ['trout','Öring','#be8449','#e64c32',.72,47],
  ['salmon','Lax','#6f91b8','#ff9286',.68,72],
  ['perch','Abborre','#699a53','#ff7839',1,27],
  ['bream','Braxen','#9981b3','#ffc965',1.31,36],
  ['carp','Karp','#e59331','#c64934',1.13,52],
  ['roach','Mört','#66afbd','#ec5b49',.91,22],
  ['tench','Sutare','#598859','#f5b838',1.08,38],
  ['pike','Gädda','#437f77','#e9c953',.57,81]
].map(([id,name,body,fin,depth,length],i)=>({id,name,body,fin,depth,length,bank:Math.floor(i/3),marks:i%3}));
function riverCatch(wallet,x){
  const list=riverSpecies.filter(f=>f.bank===(x<0?0:x>1?2:1)),book=wallet.riverBook||{};
  // Give each bank three discoveries before repeats. Bread draws its largest visitor first.
  if(wallet.fed?.includes(x))list.reverse();
  const count=f=>book[f.id]?.count||0;
  return list.reduce((a,b)=>count(b)<count(a)?b:a);
}
function riverRecord(wallet,f,roll=Math.random(),fed=false){
  const book=wallet.riverBook??={},entry=book[f.id]??={count:0,best:0};
  const size=Math.round(f.length*(fed?1+.3*roll:.7+.6*roll));
  wallet.lastFish={id:f.id,size,record:size>entry.best};
  entry.count++;entry.best=Math.max(entry.best,size);
}
function riverModel(craft,f){
  const model=craft((add,oval)=>{
    const h=.14*f.depth;
    oval(0,0,0,.26,h,.107,f.body,'glaze');
    oval(.014,-h*.5,0,.211,h*.56,.099,'#fff0c8','glaze');
    if(f.id==='pike')oval(.232,0,0,.127,.046,.069,f.body,'glaze');
    if(f.id==='perch')for(let j=0;j<4;j++)oval(-.13+j*.05,h,.0,.022,.068,.025,f.fin,'petal');
    oval(f.id==='pike'?-.15:-.06,h*.85,0,.105,.057,.032,f.fin,'petal');
    oval(-.19,0,0,.078,.052,.044,f.body,'glaze');
    for(const s of [-1,1]){
      if(f.id==='carp')oval(.227,-.06,s*.046,.016,.047,.012,f.fin,'petal');
      oval(.163,.022,s*.083,.041,.043,.019,'#fff5de','shell');
      oval(.172,.027,s*.1,.024,.027,.014,'#282337','stone');
      oval(.032,-.03,s*.104,.059,.03,.019,f.fin,'petal',s*.4);
      for(let j=0;j<4;j++)oval(-.165+.059*j,h*(j%2?.28:.12),s*(.084+j*.007),f.id==='pike'?.032:.018,h*(f.id==='perch'?.45:.14),.015,({perch:'#234852',trout:'#932f2d',char:'#ffd495',salmon:'#ffd7c7',roach:'#b8f6fa'})[f.id]||'#ffec92','glaze');
    }
  });
  const tail=craft((add,oval)=>{
    if(f.id==='tench')oval(-.08,0,0,.092,.094,.027,f.fin,'petal');
    else for(const s of [-1,1]){
      const spread=f.id==='bream'||f.id==='roach'?.85:.57;
      add(new T.IcosahedronGeometry(1,1).scale(.103,.047,.03).rotateZ(-s*spread).translate(-.077,s*.048,0),f.fin,'petal');
    }
  });
  tail.position.x=-.222;model.add(tail);model.userData.tail=tail;
  return model;
}
// Backpack convention: round brown ink, a cream belly, one bead eye and a
// short highlight. Each silhouette still works without its colour or markings.
const riverShapes={
 char:['M9 29Q17 12 31 18L41 25V32Q22 45 9 29Z','M39 26Q44 19 52 17L49 28L52 39Q44 37 39 31Z','M22 18Q25 9 31 12L33 21M34 22L39 18L38 25','M12 31Q22 37 36 31','#459fb5','#ff875b'],
 trout:['M7 29Q15 16 28 19Q35 20 42 25V31Q16 41 7 29Z','M40 26Q53 12 52 24L51 29Q56 43 40 31Z','M18 20Q19 11 26 12L31 21','M11 31Q21 35 36 30','#d9a561','#f68049'],
 salmon:['M5 29Q10 19 19 17Q26 16 41 26V31Q15 42 5 29Z','M39 25L52 20L47 28L52 37L39 31Z','M25 21L31 11Q34 13 34 24M30 33L36 39L36 31','M9 31Q21 36 36 30','#719ec6','#ff8876'],
 perch:['M6 29Q14 13 30 18L42 25V32Q18 47 6 29Z','M39 25L49 20L53 29L49 37L39 32Z','M16 19L19 10L23 14L27 9L30 15L35 12L37 23','M10 31Q19 39 36 32','#8dc559','#ff8246'],
 bream:['M7 29Q22 2 41 27V32Q22 53 7 29Z','M40 27L50 15L47 28L52 43L40 32Z','M21 17Q24 8 30 6L31 20M20 39L35 45L33 36','M11 31Q22 43 36 32','#b194d0','#ffc969'],
 carp:['M6 31Q7 17 20 16Q35 14 42 26V32Q17 46 6 31Z','M40 26Q53 11 51 24L48 29Q53 40 48 39L40 32Z','M15 17Q23 6 38 20L39 25','M10 32Q24 39 37 31','#ffb43e','#f5753f'],
 roach:['M6 28Q24 8 41 28V31Q22 46 6 28Z','M39 27L51 15L46 29L51 41L39 31Z','M17 21L21 11L29 21M24 36L31 42L30 35','M11 31Q21 38 36 30','#69cfd1','#fa694a'],
 tench:['M6 29Q8 16 23 17Q36 17 42 26V32Q31 41 14 38Q7 36 6 29Z','M39 26C57 9 57 47 39 32Z','M21 19C21 7 37 9 35 21M24 37Q35 49 34 35','M10 32Q19 39 36 31','#82ad65','#f4bd46'],
 pike:['M4 28Q10 28 13 24Q22 18 42 25V32Q18 37 6 33Q4 32 4 28Z','M40 25Q45 20 52 18L49 28L52 39Q45 37 40 32Z','M27 23Q30 15 41 15Q38 20 38 25M30 33Q34 39 41 41L38 31','M6 31Q22 34 37 30','#48af96','#ffcd57']
};
const riverMarks={
 char:'<path d="M24 23h.1M30 27h.1M35 26h.1" stroke="#ffe494" stroke-width="3.3"/>',
 trout:'<path d="M23 23h.1M28 27h.1M33 24h.1M37 28h.1" stroke="#ae4d31" stroke-width="3"/>',
 salmon:'<path d="M21 23Q27 26 37 27" stroke="#ffa394" stroke-width="4"/>',
 perch:'<path d="M22 18L23 26M28 18L29 27M34 21L35 26" stroke="#47764b" stroke-width="3.2"/>',
 bream:'<path d="M21 20Q26 15 30 21M29 24Q32 29 35 25" stroke="#dfcdf4"/>',
 carp:'<path d="M21 21q3 6 6 0q3 6 6 0M26 26q3 6 6 0" stroke="#ffdf77"/><path d="M8 32q-5 5 -1 8" stroke-width="1.8"/>',
 roach:'<path d="M19 24Q24 20 32 25" stroke="#bbffff" stroke-width="3"/>',
 tench:'<path d="M22 22Q27 20 32 24M33 28h.1" stroke="#cae987" stroke-width="3"/>',
 pike:'<path d="M23 26l2 2M29 26l2 2M35 27l1 1" stroke="#ffed91" stroke-width="2.6"/>'
};
const riverBookIcon='<svg viewBox="0 0 48 48" stroke="#63391f" stroke-width="3" stroke-linejoin="round"><path fill="#fdf1c8" d="M3 9Q14 5 24 12Q34 5 45 9V39Q35 35 24 42Q13 35 3 39ZM24 12V42"/><path fill="#5bbec2" d="M8 21L13 24Q19 17 21 25Q18 32 13 27L8 30Z"/></svg>';
// The larger plate keeps the pocket silhouette but gives each species its own
// field marks. Keep highlights, fin rays and the gill cover out of the tiny slots.
const riverDetail={
 char:'M24 13L26 17M28 13L30 18M43 26L48 22M43 31L48 35',
 trout:'M21 16L24 19M25 14L27 19M43 26L48 23M43 30L48 34',
 salmon:'M28 20L31 15M43 26L47 24M42 31L46 33M32 34L34 36',
 perch:'M21 15L22 18M27 13L27 17M33 16L32 19M43 26L49 25M43 31L49 33',
 bream:'M25 16L28 11M29 17L29 13M26 40L30 42M43 26L47 21M43 32L47 37',
 carp:'M20 16L21 14M25 16L26 13M29 17L31 15M43 26L48 22M43 31L47 34',
 roach:'M21 16L22 19M25 17L26 20M43 26L47 22M43 31L47 35',
 tench:'M25 15L26 17M30 14L30 17M43 26L48 24M44 29L49 29M43 32L48 33',
 pike:'M33 21L36 18M36 22L39 18M43 26L49 23M43 31L49 34'
};
function riverSpecimen(f,known){
  const [body,tail,fin,belly,c,accent]=riverShapes[f.id],long=f.id==='pike';
  const scale=f.length<30?.88:f.length<50?.94:1;
  let art='<circle cx="28" cy="26" r="21.5" fill="#b9e8df"/><path d="M12 17Q18 7 28 8M18 42Q28 48 39 40" stroke="#edf9ea" stroke-width="1.6"/><g stroke="white" stroke-width=".8"><circle cx="8" cy="20" r="1.5"/><circle cx="11" cy="15" r="1"/><circle cx="43" cy="38" r="1.8"/></g>';
  const silhouette=long?'M29 23Q34 16 41 16L39 25M34 33Q37 36 40 36L39 31':fin;
  const ink=known?'#61432f':'#658780';
  art+='<g transform="translate(28 27) scale('+scale+') translate(-28 -27)" stroke="'+ink+'" stroke-width="1.55"><path d="'+tail+' '+silhouette+'" fill="'+(known?accent:ink)+'"/>';
  if(known)art+='<path d="'+riverDetail[f.id]+'" stroke="#894f27" stroke-width=".65" opacity=".8"/>';
  art+='<path d="'+body+'" fill="'+(known?c:ink)+'"/>';
  if(known){
    const x=long?17:15,y=long?27:25;
    art+='<path d="'+belly+'" fill="#fff3cd" stroke="#fff3cd" stroke-width="1.8"/>'+riverMarks[f.id];
    art+='<path d="'+(long?'M21 24Q23 27 21 30M5 31L11 31':'M19 22Q22 26 19 31')+'" stroke-width=".9"/>';
    if(!long){
      art+='<path d="M21 29Q27 28 29 33Q21 36 21 29Z" fill="'+accent+'" stroke-width="1.15"/><path d="M23 30L26 32" stroke="#fff0bc" stroke-width=".8"/>';
      art+='<path d="M14 21L17 20" stroke="#fff9cd" stroke-width="1.05"/>';
    }
    if(f.id==='salmon'||f.id==='char'||f.id==='trout')art+='<path d="M24 20h.1M28 22h.1M32 23h.1" stroke-width="1.15"/>';
    if(f.id==='carp'||f.id==='bream'||f.id==='tench')art+='<path d="M24 25q1.6 2 3.2 0m3 4q1.6 2 3.2 0" stroke="#fff2b3" stroke-width=".9"/>';
    art+='<g transform="translate('+x+' '+y+') scale('+(long?.76:1)+')" stroke="none"><circle r="3.6" fill="'+(f.id==='roach'?'#ff8b42':'#fff6d8')+'"/><circle cx="-.4" r="2.85" fill="#543729"/><circle cx="-1.3" cy="-1.1" r=".86" fill="white"/></g>';
  }
  return '<svg viewBox="0 3 56 46" aria-hidden="true" fill="none" stroke-linecap="round" stroke-linejoin="round">'+art+'</g></svg>';
}
function riverPortrait(f,known){
  const [body,tail,fin,belly,c,accent]=riverShapes[f.id],long=f.id==='pike';
  const ink=known?'#61432f':'#a39776';
  let art='<path d="'+tail+' '+fin+'" fill="'+(known?accent:ink)+'"/><path d="'+body+'" fill="'+(known?c:ink)+'"/>';
  if(known){
    art+='<path d="'+belly+'" fill="#fff3cd" stroke="#fff3cd" stroke-width="1.7"/>'+riverMarks[f.id];
    if(!long)art+='<path d="M21 29q4 0 7 4q-7 3 -7 -4Z" fill="'+accent+'" stroke-width="1.7"/>';
    art+='<circle cx="'+(long?17:15)+'" cy="'+(long?27:25)+'" r="'+(long?2.45:3)+'" fill="#593b24" stroke="none"/>';
  }
  return '<svg viewBox="0 0 56 56" aria-hidden="true" fill="none" stroke="'+ink+'" stroke-width="2.45" stroke-linejoin="round" stroke-linecap="round">'+art+'</svg>';
}
function riverMap(f){
  return '<svg class="riverMap" viewBox="0 0 150 66" role="img" aria-label="'+['Västra ån vid vattenfallet','Mitt i ån','Östra ån'][f.bank]+'"><rect width="150" height="66" rx="13" fill="#a2c478"/><path d="M0 26Q49 12 75 30T150 27V48Q106 68 75 51T0 48" fill="#54b4cf"/><path d="M7 1H43L35 25H8Z" fill="#997757"/><path d="M15 1H32L31 28H12Z" fill="#caf7fc"/><path d="M10 28H34" stroke="white" stroke-width="5"/>'+
    [35,75,129].map((x,i)=>'<circle cx="'+x+'" cy="'+[34,41,43][i]+'" r="7" fill="none" stroke="#fff9e3" stroke-width="3"/>').join('')+
    '<g transform="translate('+[35,75,129][f.bank]+' '+[34,41,43][f.bank]+')"><path d="M0 0C-42 -46 42 -46 0 0Z" fill="#ff7541" stroke="#783722" stroke-width="3"/><circle cy="-22" r="6" fill="white"/></g></svg>';
}
const riverRuler='<svg viewBox="0 0 40 24"><path d="M2 3H38V21H2Z" fill="#ffce59" stroke="#643d27" stroke-width="2"/><path d="M8 3V12M14 3V8M20 3V12M26 3V8M32 3V12" stroke="#643d27" stroke-width="2"/></svg>';
function riverGuide(wallet,icons,hud){
  const book=document.createElement('dialog');book.className='riverGuide';
  book.setAttribute('aria-label','Fiskbok');hud.append(book);
  book.onpointerdown=e=>e.stopPropagation();
  book.onclick=e=>{if(e.target===book)book.close();};
  function show(f){
    const records=wallet.riverBook||{},r=records[f.id];

    book.innerHTML='<div class="pocketPanel riverPage">'+morningPocketPaper+
      '<section class="riverPlate"><header>'+riverBookIcon+riverSpecies.filter(o=>records[o.id]).length+' / 9</header>'+
      '<div class="riverSpecimen">'+riverSpecimen(f,r)+'</div>'+
      '<div class="riverStats"><span aria-label="Antal">'+icons.fish+(r?.count||0)+'</span><span aria-label="Längsta fisk i centimeter">'+riverRuler+(r?.best||'–')+'</span></div>'+
      '<div class="riverWhere">'+riverMap(f)+(f.marks===2?'<span aria-label="Bröd lockar den största fisken">'+icons.bread+' → '+riverPortrait(f,r)+'</span>':'')+'</div></section>'+
      '<div class="pocketGrid">'+riverSpecies.map(o=>{
        const found=records[o.id],picked=o===f;
        return '<div class="pocketCell'+(picked?' pocketCursor':'')+'"><button class="pocketItem'+(found?'':' missing')+'" data-fish="'+o.id+'" aria-label="'+(found?o.name+' '+found.count:'Okänd fisk')+'" aria-pressed="'+picked+'">'+riverPortrait(o,found)+(found?'<b>'+found.count+'</b>':'')+'</button></div>';
      }).join('')+'</div><button class="pocketClose" aria-label="Stäng fiskboken" data-close>✕</button></div>';
    book.querySelector('[data-close]').onclick=()=>book.close();
    book.querySelectorAll('[data-fish]').forEach((el,i)=>el.onclick=()=>show(riverSpecies[i]));
    if(!book.open)book.showModal();
    book.querySelector('[aria-pressed=true]').focus({preventScroll:true});
  }
  return ()=>show(riverSpecies.find(f=>f.id===wallet.lastFish?.id)||riverSpecies[0]);
}
