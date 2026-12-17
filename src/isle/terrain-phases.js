// Half extents include rails and eaves. Keep the centre lane clear for the cart.
function brookProjects(){
  return [
    ['garden',23.8,4.8,1.52,1.55,7,2,'🌻','Trädgård',['Rama in','Sätt staket','Plantera']],
    ['house',27,4.7,1.44,1.38,15,6,'🏡','Stuga',['Bygg altan','Res väggar','Lägg tak','Inred']],
    ['path',30.5,-3,.96,2.1,0,4,'🪨','Norrstig',['Röj','Lägg sten','Jämna ut']],
    ['grain',34,-9,2,1.8,5,1,'🌾','Spannmål',['Gräv','Kanta','Så']],
    ['hens',27,-11,1.85,1.65,8,2,'🐓','Hönsgård',['Hägna in','Bygg hus','Flytta in']],
    ['bees',38,-13,1.44,1.35,5,1,'🐝','Bigård',['Plantera','Bygg kupa','Sätt tak']],
    ['shed',27,-7.55,1.45,1.24,6,2,'🪴','Planteringsbod',['Bygg bänk','Res stolpar','Sätt tak']],
    ['cart',28,-2.5,1,.8,4,1,'🛒','Handkärra',['Montera hjul','Fäst flak','Sätt handtag']],
    ['gate',23.8,6.35,.61,.18,2,0,'🌷','Rosenbåge',['Sätt stolpar','Bygg båge','Plantera']],
    ['trim',27,5.55,1.27,.14,1,0,'🎨','Husfärg',['Förbered','Måla']],
    ['stall',34.8,6.85,1.38,.85,5,1,'🧺','Besöksbod',['Bygg disk','Sätt markis','Öppna']]
  ].map(([id,x,z,rx,rz,wood,stone,icon,label,steps],k)=>({
    id,x,z,rx,rz,wood,stone,icon,label,steps,i:k+10,job:'build',phase:k<2?1:k<8?2:3
  }));
}
const farmSites=brookProjects();
function brookExpansion(m,rules,craft,place,sites=farmSites){
  const {s}=rules,study=sites!==farmSites,door=study && m.world.yard.study.bay?-.75:0;
  const windows=door?[0,1]:[-1,1];
  const cream='#ffe9b7',oak='#9d6138',dark='#654630',teal='#357477',red='#ae503a';
  function piece(j,k){
    return place(craft((add,oval)=>{
      function beam(x,y,z,w,h,d,c=oak,a=0){
        add(box(w,h,d).rotateZ(a).translate(x,y,z),c,'driftwood');
      }
      function roof(y,w,d,c){
        for(const a of [-1,1])beam(a*w/4,y,0,w*.565,.14,d,c,-a*.45);
      }
      function flowers(x,z){
        for(let i=0;i<5;i++){
          const size=study && j.id==='garden'?.44:1;
          const a=x+size*.32*Math.sin(i*2),b=z+size*.26*Math.cos(i*2);
          oval(a,.22,b,.14*size,.25,.12*size,'#529152','leaf');
          oval(a,.44,b,.109*size,.095,.11*size,[cream,'#f8ad39','#dc7067'][i%3],'petal');
        }
      }
      function fence(w,d){
        for(const a of [-1,1]){
          for(const b of [-1,1])beam(a*w,.37,b*d,.11,.74,.11,cream);
          for(const h of [.23,.52]){
            beam(a*w,h,0,.08,.105,d*2,cream);
            beam(a*(w+.55)/2,h,d,w-.55,.105,.08,cream);
          }
          beam(a*.55,.36,d,.11,.72,.11,cream);
        }
        for(const h of [.23,.52])beam(0,h,-d,w*2,.105,.08,cream);
      }
      switch(j.id){
        case 'garden':
          if(!k)for(const a of [-1,1])beam(a*.98,.045,0,.78,.09,2.58,dark);
          if(k===1)fence(1.46,1.49);
          if(k===2){
            if(study){
              for(const a of [-1,1])for(let i=-4;i<=4;i++)flowers(a*(.93+.09*Math.sin(i*3)),i*.26);
            }else for(const a of [-1,1])for(const z of [-.87,0,.87])flowers(a*.98,z);
          }
          break;
        case 'house':
          if(!k)for(let i=0;i<11;i++)beam(0,.068,-1.06+i*.23,2.7,.136,.219,'#c18a52');
          if(k===1){
            beam(0,.93,-.2,2.43,1.65,1.74,teal);
            for(let i=0;i<10;i++)beam(0,1.76+i*.06,-.2,2.5-i*.25,.064,1.76,teal);
            for(const a of [-1,1])beam(1.19*a,.95,.69,.1,1.72,.1,cream);
          }
          if(k===2){roof(2.07,2.83,2.25,red);beam(.81,2.26,-.53,.32,.88,.34,dark);}
          if(k===3){
            beam(door,.78,.71,.64,1.32,.11,'#e1a441');
            if(study)for(const a of [-1,1])beam(door+.335*a,.78,.78,.045,1.37,.06,cream);
            oval(door+.2,.8,.79,.052,.052,.052,cream,'brass');
            for(const a of windows){
              beam(.75*a,1.04,.71,.59,.65,.1,cream);
              beam(.75*a,1.04,.77,.48,.54,.04,'#394e5a');
              beam(.75*a,1.04,.8,.045,.56,.035,cream);
              beam(.75*a,1.04,.8,.51,.045,.035,cream);
              beam(.75*a,.65,.8,.65,.15,.23,oak);
            }
          }break;
        case 'path':
          for(let i=0;i<4;i++){
            const dz=-1.83+k*1.35+i*.32;
            beam(.21*(i%2?1:-1),.04+m.field.at(j.x,j.z+dz)-m.field.at(j.x,j.z),dz,1.14,.08,.31,'#c5ab86');
          }
          break;
        case 'grain':
          if(!k)beam(0,.045,0,3.8,.09,3.34,dark);
          if(k===1)for(let i=-2;i<=2;i++)beam(i*.76,.11,0,.6,.1,3.23,'#ae653c');
          if(k===2)for(let i=-4;i<=4;i++)for(let a=-4;a<=4;a++){
            const h=.52+hash(i,a)*.29;
            beam(i*.39,h/2,a*.35,.044,h,.044,'#b99b32');
            oval(i*.39,h,a*.35,.075,.19,.076,'#f3cc5b','leaf');
          }break;
        case 'hens':
          if(!k)fence(1.76,1.58);
          if(k===1){beam(0,.56,-.44,1.56,1.12,1.1,red);roof(1.22,1.92,1.56,dark);beam(0,.32,.13,.46,.64,.06,dark);}
          if(k===2)for(const a of [-1,1]){
            oval(a*.81,.24,.82,.29,.26,.33,cream,'cloth');
            oval(a*.81,.52,.98,.18,.19,.18,cream,'cloth');
            oval(a*.81,.72,.98,.085,.11,.125,red,'cloth');
            oval(a*.81,.5,1.16,.08,.06,.09,'#f69d25','clay');
            for(const b of [-1,1])oval(a*.81+b*.098,.57,1.11,.025,.025,.025,dark,'stone');
          }break;
        case 'bees':
          for(const a of [-1,1]){
            if(!k)flowers(a*.86,.8);
            if(k===1)for(let i=0;i<4;i++)beam(.65*a,.15+i*.29,-.29,.87,.27,.87,i%2?cream:'#e7ae37');
            if(k===2){beam(.65*a,1.2,-.29,1,.13,1,teal);beam(.65*a,.2,.16,.29,.074,.05,dark);}
          }break;
        case 'shed':case 'stall':
          if(!k){beam(0,.43,0,2,.86,.91,oak);beam(0,.9,0,2.32,.12,1,cream);}
          if(k===(j.id==='stall'?1:2))for(let i=-4;i<=4;i++)
            beam(i*.29,2.02,0,.29,.14,1.6,i%2?cream:j.id==='stall'?red:teal);
          if(k===1)for(const a of [-1,1])beam(a*1.07,1,0,.12,2,.12,dark);
          if(k===2)for(let i=-1;i<=1;i++){
            beam(i*.62,1.06,0,.4,.26,.4,red);
            oval(i*.62,1.31,0,.26,.21,.23,j.id==='stall'?'#fda232':'#679a4e','leaf');
          }break;
        case 'cart':
          for(const a of [-1,1]){
            if(!k)oval(.22,.35,.55*a,.36,.36,.1,dark,'wood');
            if(k===1)beam(.23,.59,.48*a,1.16,.38,.09,oak);
            if(k===2)beam(-.48,.53,.35*a,1.14,.086,.086,cream,-.27);
          }
          if(k===1)beam(.23,.43,0,1.15,.12,1,oak);
          break;
        case 'gate':
          if(!k)for(const a of [-1,1])beam(.55*a,1,0,.1,2,.11,cream);
          if(k===1)beam(0,2,0,1.46,.11,.21,cream);
          if(k===2)for(let i=-2;i<=2;i++)oval(.29*i,2,.1,.16,.15,.15,'#ed7976','petal');
          break;
        case 'trim':
          beam(0,k?1.64:1.55,0,2.54,.085,.15,k?'#efa935':cream);break;
      }
    }),j.x,j.z);
  }
  const models=sites.map(j=>j.steps.map((_,k)=>piece(j,k)));
  const [,house]=sites;
  if(study){
    for(const g of models[0])g.scale.set(3/1.46,1,3/1.49);
    for(const g of models[1])g.scale.set(4/2.43,1.18,3/1.74);
    for(const g of models[8])g.scale.x=2;
    if(m.world.yard.study.bay){
      for(const g of [...models[0],...models[8]])g.rotation.y=Math.PI/2;
    }
    for(const g of models[9])g.scale.set(4/2.43,1.18,1);
  }
  for(const g of models[1])m.trees.push({g,x:house.x,z:house.z,top:g.position.y+(study?3.4:2.8),radius:study?2.3:1.42,alpha:1,parts:null});
  const paint=[teal,red,'#607aa8'].map(color=>place(craft(add=>{
    for(const a of windows)add(box(.64,.23,.09).translate(a*.75,1.48,.76),color,'boards');
    add(box(.58,1.18,.05).translate(door,.76,.781),color,'boards');
  }),house.x,house.z));
  if(study)for(const g of paint)g.scale.set(4/2.43,1.18,3/1.74);
  const blooms=place(craft((add,oval)=>{
    for(let i=0;i<12;i++){
      const x=(i%2?1:-1)*.92,z=Math.floor(i/2)*.34-.84;
      oval(x,.59,z,.13,.14,.12,'#bc8ad7','petal');
    }
  }),sites[0].x,sites[0].z);
  return block=>{
    paint.forEach((g,i)=>g.visible=!study && s.project>=10 && (s.colour||0)===i);
    blooms.visible=!!s.flowerDay;
    sites.forEach((j,i)=>{
      models[i].forEach((g,k)=>{
        g.visible=s.project>i || s.project===i && s.work>k && s.stage===8;
        if(j.id==='grain' && k===2)g.scale.y=s.harvestDay===s.day?.24:1;
      });
      if(study || s.project<=i)return;
      if(['shed','stall','hens','house','bees','cart'].includes(j.id)){
        for(const a of [-.64,0,.64])block(j.x+a,j.z,j.id==='house'?.91:.64);
      }
      if(j.id==='garden')for(const a of [-1,1])for(let t=-3;t<=3;t++){
        block(j.x+a*1.46,j.z+t*.49,.27);block(j.x+t*.48,j.z-1.49,.27);
        if(Math.abs(t)>1)block(j.x+t*.48,j.z+1.49,.27);
      }
    });
  };
}
