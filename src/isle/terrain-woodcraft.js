// First Morning woodcraft (Leon, December 2026). Permanent tools. Only
// the practice grove spends strikes or counts materials pending recipes.
const morningOldAxes=new URLSearchParams(location.search).get('axeArt')==='previous';
morningTools.axe={
  twig:{tint:'#d89146',label:'Kvistyxa',yield:['softwood']},
  stone:{tint:'#768098',label:'Stenyxa',yield:['wood','hardwood']},
  iron:{tint:'#24a2ab',label:'Järnyxa',yield:['wood','hardwood','wood'],fell:3},
  gold:{tint:'#ffc42e',label:'Guldyxa',amount:2,yield:['vine','hardwood'],fell:2}
};
function morningAxe(make,v,id){
  const twig=id==='twig',stone=id==='stone',gold=id==='gold',raw=twig||stone;
  const tool=make((add,oval,limb)=>{
    const y=twig?-1.01:stone?-1.04:-1.06,band=(at,r,h,c,k)=>add(cyl(r,r,h,10).translate(0,at,0),c,k);
    const grip=gold?'#b32b45':raw?'#86401d':'#127580',rim=gold?'#ffde6e':raw?'#ffda8d':'#ffd468';
    limb(v(0,-.17,0),v(0,y-.15,0),.052,.064,twig?'#a55b26':'#cd7530',twig?'bark':'wood');
    band(-.354,.064,.34,grip,'leather');
    for(const a of [-.19,-.52,y+.15])band(a,.068,.046,rim,raw?'cloth':'brass');
    // Broad, flared edges show the difference between a hatchet and a mallet.
    const shape=new T.Shape(),heel=raw?-.083:-.145,w=twig?.28:stone?.323:.352;
    shape.moveTo(heel,-.097);shape.lineTo(.11,-.115);shape.lineTo(w,-.24);
    shape.quadraticCurveTo(w+.117,0,w,.224);shape.lineTo(.065,.102);shape.lineTo(heel,.097);
    const blade=new T.ExtrudeGeometry(shape,{depth:.115,bevelSegments:1,bevelSize:.014,bevelThickness:.012,curveSegments:6});
    add(blade.translate(0,0,-.0575).rotateY(-Math.PI/2).translate(0,y,0),
      twig?'#d58833':stone?'#647082':gold?'#ffbf19':'#49869c',twig?'wood':stone?'stone':gold?'satinEnamel':'metal');
    oval(0,y,w+.018,.081,.224,.067,twig?'#ffdf89':stone?'#bec9d0':gold?'#fff39b':'#e0f6ff',
      twig?'wood':stone?'stone':gold?'satinEnamel':'metal');
    if(twig){
      limb(v(0,y,0),v(0,y-.15,-.13),.067,.038);
      oval(0,y-.18,-.18,.065,.044,.125,'#80bf26','leaf');
    }
    if(stone)add(new T.DodecahedronGeometry(.119).translate(0,y,-.066),'#6b7380','stone');
    if(gold)for(const s of [-1,1])oval(.082*s,y,.13,.038,.084,.084,'#00bca3','glaze');
    if(raw)for(const s of [-1,1])add(cyl(.082,.081,.048,10).rotateX(s*.58).translate(0,y,0),rim,'cloth');
    else band(y,.095,.257,grip,'glaze');
  });
  tool.userData.axe=id;return tool;
}
const woodcraftSamples=['branch','softwood','wood','hardwood','stone','iron','gold','vine','star'];
function morningMaterial(make,v,id){
  if(id==='branch')return brookResourceKit(true).wood(false);
  if(id==='stone')return brookResourceKit(true).stones();
  return make((add,oval,limb)=>{
    if(id.endsWith('wood')){
      const [bark,cut]={wood:['#96502b','#ffb652'],hardwood:['#552b28','#d3784e'],softwood:['#e69b45','#fff0ad']}[id];
      const at=x=>v(x,.158,x*.55);
      limb(at(-.29),at(.29),.158,.158,bark,'bark');
      for(const s of [-1,1]){
        limb(at(.29*s),at(.31*s),.135,.135,cut,'wood');
        limb(at(.31*s),at(.318*s),.057,.057,bark,'wood');
      }
      limb(at(-.11),v(-.05,.34,-.03),.064,.052,bark,'bark');
    }else if(id==='vine'){
      for(let i=0;i<3;i++)add(new T.TorusGeometry(.193,.041,6,14).rotateX(1.38).translate(0,.086+i*.064,0),'#518828','leaf');
      oval(.18,.18,.16,.133,.055,.086,'#a4d931','leaf');
    }else if(id==='star'){
      for(let i=0;i<5;i++)add(cyl(.018,.114,.234,5).translate(0,.134,0).rotateZ(i*2*Math.PI/5).translate(0,.224,0),'#ffcb36','brass');
      oval(0,.224,.036,.13,.13,.109,'#fff291','glaze');
    }else{
      const gold=id==='gold';
      for(const s of [-1,1])add(new T.DodecahedronGeometry(1).scale(.176,s<0?.145:.193,.166).rotateY(s).translate(s*.11,.145,0),
        gold?'#ffbf1e':'#546d8a',gold?'satinEnamel':'metal');
    }
  });
}
function morningAxeIcon(id){
  const paths={
    twig:'<path d="M19 11L26 5L41 17L31 27L27 17Z"/><path fill="#90be30" d="M26 8Q29 0 43 2Q40 15 26 8"/>',
    stone:'<path d="M16 12L19 5L30 4L44 14L41 24L33 29L25 18Z"/><path stroke="#ffe8b3" d="M21 7L28 17M25 6L23 16"/>',
    iron:'<path d="M16 11L24 2Q35 13 45 12Q46 25 32 32L29 19Z"/><path stroke="#e4faff" d="M42 16Q41 24 33 27"/>',
    gold:'<path d="M14 13L23 2L30 7L40 4L38 11L46 13Q45 27 31 32L29 19Z"/><path fill="#25dbc2" d="M25 12L32 10L35 17L28 19Z"/>'
  };
  return '<svg viewBox="0 0 48 48" stroke="#573523" stroke-width="2.4" stroke-linejoin="round" fill="'+morningTools.axe[id].tint+'"><path fill="#d78a42" d="M5 38L29 5L35 10L11 44Z"/>'+paths[id]+'</svg>';
}
function morningGrove(place,make,v,gear,arm,linden,stump,ready,start){
  // Reuse the planted linden's seasonal geometry and materials. Only its
  // transform belongs to this rehearsal, so the real grove stays intact.
  const pos=[-.086,16.22],tree=place(linden.clone(),pos,.32),base=place(stump(1),pos);
  tree.rotation.set(0,0,0);tree.visible=true;tree.scale.set(1,1.28,1);
  base.visible=false;
  const chips=reduced?null:place(campWoodChips(make),pos);
  if(chips)chips.visible=false;
  // Position the exposed wood on the camera-facing arc, above the roots.
  const notch=make((add,oval)=>{
    oval(0,0,0,.224,.106,.064,'#ffcb73','wood');
    oval(-.018,0,.031,.19,.042,.044,'#8e3f20','bark');
  });
  notch.position.set(-.227,.454,.211);notch.rotation.y=-.83;notch.visible=false;tree.add(notch);
  const vine=make((add,oval,limb)=>{
    const point=i=>v(.325*Math.sin(.53*i),.66+i*.054,.325*Math.cos(.53*i));
    for(let i=0;i<17;i++){
      limb(point(i),point(i+1),.033,.033,'#659833','leaf');
      if(i%4===0){
        const {x,y,z}=point(i);
        oval(x*1.29,y,z*1.32,.109,.066,.074,'#a4d834','leaf',i);
      }
    }
  });
  tree.add(vine);
  const samples={},stock={},models={},deck=document.createElement('section');
  deck.className='pipDeck fieldMoves gardenDeck axeDeck';document.body.append(deck);
  const previous=gear.axe;
  let selected,hits=0,sample;
  function show(id){
    if(sample)sample.visible=false;
    sample=samples[id]??=place(morningMaterial(make,v,id),[.22,17.04]);
    if(sample.userData.floor===undefined)sample.userData.floor=sample.position.y;
    sample.visible=true;
    browse.dataset.material=id;
    browse.innerHTML=morningSupplyArt(id)+'<b>'+(stock[id]||0)+'</b>';
  }
  function select(id){
    if(selected!==id||!tree.visible){hits=0;notch.visible=false;}
    vine.visible=id==='gold'&&!hits;
    selected=id;tree.visible=true;base.visible=false;
    gear.axe.visible=false;
    gear.axe.parent?.remove(gear.axe);
    gear.axe=morningOldAxes?previous:models[id]??=morningAxe(make,v,id);
    arm?.g.add(gear.axe);
    for(const b of deck.children)b.setAttribute('aria-pressed',String(b.dataset.axe===id));
  }
  for(const [id,spec] of Object.entries(morningTools.axe)){
    const button=document.createElement('button');
    button.dataset.axe=id;button.setAttribute('aria-label',spec.label);
    button.innerHTML=morningAxeIcon(id);
    button.onclick=()=>{
      if(!ready())return;
      select(id);start({id:'grove',time:0,duration:reduced?.2:1.14,spec});
    };
    deck.appendChild(button);
  }
  const browse=document.createElement('button');
  browse.setAttribute('aria-label','Visa nästa material');
  browse.onclick=()=>{if(ready())show(woodcraftSamples[(woodcraftSamples.indexOf(browse.dataset.material)+1)%woodcraftSamples.length]);};
  deck.appendChild(browse);show('branch');select('twig');
  function pose(b,u){
    if(!reduced&&PIP2.refs?.active&&arm)morningAct(PIP2.refs,arm,gear.axe,morningKeys.tree,u);
    if(u<.59)return false;
    const spec=b.spec;
    if(!b.reward){
      b.reward=spec.yield[hits%spec.yield.length];hits++;
      stock[b.reward]=(stock[b.reward]||0)+(spec.amount||1);
      vine.visible=false;
      notch.visible=!!spec.fell;
      if(spec.fell)notch.scale.set(.55+.45*hits/spec.fell,.18+1.3*hits/spec.fell,1);
      show(b.reward);brookSound('chop');
    }
    const last=hits===spec.fell,t=reduced?1:(u-.59)/.41;
    base.visible=last;
    if(chips){
      const f=Math.min(1,t*1.65);
      chips.visible=f<1;
      chips.position.set(tree.position.x-.21+.12*f,tree.position.y+.56+f*(1.12-1.42*f),tree.position.z+.24+.31*f);
      chips.scale.setScalar((.29+1.12*f)*(1-smooth(.6,1,f)));
      chips.rotation.y=1.8*f;
    }
    tree.rotation.z=last?-1.27*t*t:-.094*Math.sin(t*9)*(1-t);
    tree.scale.set(1,1.28,1).multiplyScalar(last?1-smooth(.62,1,t):1);
    // A small chip at contact grows into a readable sample as it lands.
    sample.scale.setScalar(.23+.77*smooth(0,.55,t));
    sample.position.x=-.19+.41*t+.16*Math.sin(Math.PI*t);
    sample.position.z=16.52+.52*t+.26*Math.sin(Math.PI*t);
    sample.position.y=sample.userData.floor+.55*(1-t)+1.85*t*(1-t);
    if(u<1)return false;
    tree.visible=!last;tree.rotation.z=0;tree.scale.set(1,1.28,1);
    return true;
  }
  return {pose,stock,tree,deck,get hits(){return hits;}};
}
