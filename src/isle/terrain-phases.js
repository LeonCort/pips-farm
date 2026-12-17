// Half extents include rails and eaves. Keep the centre lane clear for the cart.
function brookProjects(){
  return [
    ['cottage',29,.5,1.56,1.39,10,4,'🏡','Liten stuga',['Lägg grund','Res väggar','Lägg tak','Inred']],
    ['path',32.7,-4,.79,2.1,0,4,'🪨','Norrstig',['Röj','Lägg sten','Jämna ut']],
    ['grain',35,-14,2,1.8,5,1,'🌾','Spannmål',['Gräv','Kanta','Så']],
    ['hens',41,-14,1.85,1.65,8,2,'🐓','Hönsgård',['Hägna in','Bygg hus','Kläck äggen']],
    ['bees',27,-13,1.44,1.35,5,1,'🐝','Bigård',['Plantera','Bygg kupa','Sätt tak']],
    ['shed',23.4,-13,1.45,1.24,6,2,'🪴','Planteringsbod',['Bygg bänk','Res stolpar','Sätt tak']],
    ['cart',34.5,-3,1,.8,4,1,'🛒','Handkärra',['Montera hjul','Fäst flak','Sätt handtag']],
    ['house',29,.5,2.08,1.56,12,4,'🏠','Stort hus',['Förläng altanen','Bygg ut','Lägg tak','Inred']],
    ['kitchen',30.78,-1.8,1.42,.98,8,3,'🍲','Köksflygel',['Lägg grund','Bygg kök','Mura skorsten','Installera spis']],
    ['beds',28.18,4.06,2.88,.41,3,0,'🌷','Rabatter',['Kanta','Plantera','Vattna']],
    ['garden',20.5,6,2.9,2.6,10,2,'🌻','Trädgård',['Hägna in baksidan','Sätt staket mot sjön','Stäng västsidan','Lägg jord','Plantera']],
    ['gate',31.55,3.47,.18,.94,2,0,'🌷','Rosenbåge',['Sätt stolpar','Bygg båge','Plantera']],
    ['trim',29,2.02,1.92,.14,1,0,'🎨','Husfärg',['Förbered','Måla']],
    ['stall',38,6,1.38,.85,5,1,'🧺','Besöksbod',['Bygg disk','Sätt markis','Öppna']]
  ].map(([id,x,z,rx,rz,wood,stone,icon,label,steps],k)=>({
    id,x,z,rx,rz,wood,stone,icon,label,steps,i:k+10,job:'build',phase:k<1?1:k<8?2:3
  }));
}
const farmSites=brookProjects();
// Keep these IDs separate from the numbered house upgrades on older saves.
const campLinks=[
  {i:24,id:'campWalk',label:'Lägerstigen',x:32.95,z:3.72,steps:['Trampa upp','Jämna ut','Lägg grus'],open:s=>s.storage},
  {i:25,id:'fieldWalk',label:'Åkerstigen',x:32.48,z:-10.82,steps:['Trampa upp','Jämna ut','Lägg grus'],open:s=>s.project>=3}
].map(j=>({...j,link:true,job:'build',icon:'👣',wood:0,stone:0,rx:.62,rz:.62}));
function trackProgress(s){
  const progress=j=>s.links[j.id]?3:j.open(s)?s.work:0;
  return [s.project>1?3:s.project===1?s.work:0,...campLinks.map(progress)];
}
function brookExpansion(m,rules,craft,place,sites=farmSites){
  const {s}=rules,study=sites!==farmSites,house=sites[7],at=m.field.at;
  const housing=['cottage','house','kitchen','beds','garden'];
  const cream='#ffe9b7',oak='#9d6138',dark='#654630',teal='#357477',red='#ae503a';
  function piece(j,k){
    if(j.id==='hens' && k===2)return place(brookHatch(craft),j.x,j.z);
    if(housing.includes(j.id))return place(craft((add,oval)=>homePart(j.id,k,add,oval,house.x,at)),j.id==='kitchen'?j.x-.38:house.x,house.z);
    return place(craft((add,oval)=>{
      function beam(x,y,z,w,h,d,c=oak,a=0){
        add(box(w,h,d).rotateZ(a).translate(x,y,z),c,'driftwood');
      }
      const {board:b,gable,windowAt,bunch,blossom,disk,ring,lantern}=houseKit(add,oval);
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
        case 'path':
          northTrack(add,j,k,at);
          break;
        case 'grain':
          if(!k){
            b(0,.046,0,3.8,.09,3.34,'#73422a','soil');
            for(const a of [-1,1])beam(1.87*a,.11,0,.09,.19,3.46);
          }
          if(k===1)for(let i=-2;i<=2;i++)oval(i*.73,.106,0,.35,.117,1.66,'#905338','soil');
          if(k===2)for(let i=-4;i<=4;i++)for(let a=-4;a<=4;a++){
            const start=add.beginPlant();
            const h=.55+hash(i,a)*.3,u=i*.39+.085*Math.sin(a+i),v=a*.35+.058*Math.cos(a*4+i);
            b(u,h/2,v,.03,h,.03,'#a89538','leaf');
            for(const t of [-1,1]){
              add(new T.OctahedronGeometry(1).scale(.062,.21,.03).rotateZ(.69*t).translate(u-.1*t,h*.65,v),'#a6a442','leaf');
              oval(u+.039*t,h+.055*t,v,.059,.15,.062,t>0?'#ffd36a':'#d99b37','leaf');
            }
            add.endPlant(start);
          }break;
        case 'hens':
          if(!k)fence(1.76,1.58);
          if(k===1){
            beam(0,.67,-.44,1.63,1.02,1.1,red);
            for(const a of [-1,1]){
              beam(a*.77,.62,.13,.09,1.22,.11,cream);
              windowAt(a*.534,.79,.146,.215,.29);
            }
            gable(0,1.17,-.44,2.01,1.49,.5,'#91402e');
            b(0,.53,.127,.53,.72,.08,cream);b(0,.5,.18,.44,.66,.05,dark);
            for(let i=0;i<5;i++)beam(0,.21-i*.042,.31+i*.11,.45,.065,.114,oak);
            ring(0,1.32,.19,.073,.021,cream);
          }
          break;
        case 'bees':
          for(const a of [-1,1]){
            const u=.65*a;
            if(!k)bunch(u,.245,.79,6,.105);
            if(k===1){
              for(const t of [-1,1])beam(u+.31*t,.14,-.28,.101,.26,.74,dark);
              for(let i=0;i<3;i++){
                b(u,.35+i*.262,-.29,.87,.248,.84,i===1?cream:'#dfa43d');
                b(u,.36+i*.262,.14,.26,.041,.08,dark);
              }
              b(u,.226,.194,.76,.045,.244,oak);
            }
            if(k===2){
              b(u,1.04,-.29,.97,.103,.98,cream);
              for(const t of [-1,1])beam(u+t*.255,1.21,-.29,.591,.085,1.04,teal,-t*.47);
              b(u,1.355,-.29,.1,.049,1.07,dark);
              b(u,.289,.144,.49,.068,.018,dark);
            }
          }break;
        case 'shed':case 'stall':{
          const sell=j.id==='stall';
          if(!k){
            for(const a of [-1,1])for(const t of [-1,1])beam(.95*a,.43,t*.36,.116,.85,.115,dark);
            for(let i=-4;i<=4;i++)beam(i*.213,.47,.39,.2,.683,.08,i%2?oak:'#b17849');
            for(const h of [.164,.79])beam(0,h,.452,2.1,.089,.092,dark);
            beam(0,.9,0,2.32,.12,1,cream);
          }
          if(k===1)for(const a of [-1,1]){
            beam(a*1.07,1.02,-.26,.12,2.04,.12,dark);
            beam(a*.91,1.79,-.26,.093,.55,.09,oak,a*.75);
          }
          if(k===1&&sell)for(let i=-4;i<=4;i++){
            const c=i%2?cream:red;
            add(box(.289,.068,1.69).rotateX(.16).translate(i*.29,2.04,0),c,'cloth');
            oval(i*.29,1.9,.813,.148,.118,.053,c,'cloth');
          }
          if(k===2){
            if(!sell){gable(0,2,-.12,2.68,1.63,.57,'#ca6749');beam(0,1.43,-.41,2.2,.073,.25,oak);}
            for(let i=-1;i<=1;i++){
              const u=i*.638;
              if(sell){
                beam(u,1.035,0,.59,.16,.71,oak);
                for(let n=0;n<6;n++)oval(u+(n%3-1)*.162,1.16+.027*(n%2),.129*(n<3?-1:1),.101,.125,.11,
                  ['#d14e32','#eca02d','#96ac4c'][i+1],'fruit');
              }else{
                disk(u,1.116,0,.195,.32,'#b95538','clay',.126);
                disk(u,1.25,0,.215,.08,'#d6754c');
                bunch(u,1.31,0,3,.079);
              }
            }
            lantern(-1.04,1.53,.32,.91);
          }
          break;
        }
        case 'cart':
          for(const a of [-1,1]){
            if(!k){
              ring(.22,.37,.548*a,.33,.054,dark,'metal');
              for(let i=0;i<4;i++)beam(.22,.37,.548*a,.654,.044,.058,oak,i*.785);
              oval(.22,.37,.568*a,.098,.098,.082,cream,'brass');
            }
            if(k===1){
              for(const h of [.56,.745])beam(.23,h,.469*a,1.16,.167,.085,oak);
              for(const t of [-1,1])beam(.23+t*.49,.626,.499*a,.076,.523,.081,dark);
            }
            if(k===2)beam(-.48,.67,.35*a,1.14,.086,.086,cream,-.27);
          }
          if(k===1){beam(.23,.43,0,1.15,.12,1,oak);beam(.76,.625,0,.078,.42,.9,oak);}
          if(k===2)for(let i=-1;i<=1;i++)add(cyl(.119,.11,1.07,10).rotateZ(1.57).translate(.21,.778,i*.252),'#8f5838','bark');
          break;
        case 'gate':
          if(!k)for(const a of [-1,1]){
            beam(.55*a,.89,0,.093,1.78,.11,cream);
            beam(.55*a,.2,0,.14,.4,.17,oak);
          }
          if(k===1)add(new T.TorusGeometry(.555,.062,6,18,Math.PI).scale(1,.61,1).translate(0,1.762,0),cream,'boards');
          if(k===2)for(let i=0;i<13;i++){
            const start=add.beginPlant();
            const u=.56*Math.cos(i*.262),h=1.77+.34*Math.sin(i*.262);
            oval(u,h,.04,.113,.148,.113,'#41804a','leaf');
            for(const side of [-1,1])blossom(u,h+.025,.04+side*.119,.079,i%3?'#ee726a':'#ffe6b5');
            add.endPlant(start);
          }
          break;
        case 'trim':
          for(const u of [.035,1.22])beam(u,1.69,.13,.98,.08,.14,k?'#c86c43':cream);break;
      }
    }),j.x,j.z);
  }
  const trails=study?[]:campLinks.map(j=>j.steps.map((_,k)=>place(craft(add=>northTrack(add,j,k,at)),j.x,j.z)));
  const models=sites.map(j=>j.steps.map((_,k)=>piece(j,k)));
  for(const g of models[11]){g.rotation.y=Math.PI/2;g.scale.x=1.65;}
  for(const i of [0,7,8])for(const g of models[i]){
    const j=sites[i];
    m.trees.push({g,x:j.x,z:j.z,top:g.position.y+(i===0?2.9:4),radius:j.rx,alpha:1,parts:null});
  }
  const paint=[teal,red,'#607aa8'].map(color=>place(craft((add,oval)=>{
    const {board:b}=houseKit(add,oval);
    b(-1.21,.88,1.645,.71,1.39,.035,color);
    for(const u of [.035,1.22])for(const a of [-1,1])b(u+a*.49,1.18,1.63,.163,.83,.07,color);
  }),house.x,house.z));
  const blooms=place(craft((add,oval)=>{
    const {bunch}=houseKit(add,oval);
    for(const a of [-1,1])bunch(a*1.35,.2,.53,5,.12);
  }),sites[10].x,sites[10].z);
  const update=block=>{
    if(!study){
      const built=trackProgress(s);
      trails.forEach((pieces,i)=>pieces.forEach((g,k)=>g.visible=k<built[i+1]));
    }
    paint.forEach((g,i)=>g.visible=s.project>=13 && (s.colour||0)===i);
    blooms.visible=!!s.flowerDay;
    const expanded=s.project>=8 || s.project===7 && s.work>=2;
    sites.forEach((j,i)=>{
      models[i].forEach((g,k)=>{
        if(g===update.flock){
          const hatched=s.project>i,eggs=s.project===i && s.stage===8 && s.work===2;
          g.visible=hatched||eggs;
          g.rest(hatched);
          return;
        }
        g.visible=(s.project>i || s.project===i && s.work>k && s.stage===8) && !(i===0 && expanded);
        if(j.id==='grain' && k===2)g.scale.y=s.harvestDay===s.day?.24:1;
      });
      if(!study && s.project>i && ['shed','stall','hens','bees','cart'].includes(j.id)){
        for(const a of [-.64,0,.64])block(j.x+a,j.z,.64);
      }
    });
    function solid(x,z,rx,rz){
      for(let i=0;i<=10;i++)for(const a of [-1,1]){
        block(x+a*rx,z+rz*(i/5-1),.26);block(x+rx*(i/5-1),z+a*rz,.26);
      }
    }
    if(s.project>=1)solid(house.x,.5,expanded?1.98:1.23,expanded?1.43:.95);
    if(s.project>=9)solid(sites[8].x,-1.8,1.33,.92);
    if(s.project>=11)for(const run of estateFence(house.x))for(const [x,z,u,v] of run){
      const count=Math.ceil(Math.hypot(u-x,v-z)/.38);
      for(let k=0;k<=count;k++)block(x+(u-x)*k/count,z+(v-z)*k/count,.235);
    }
  };
  // Never send an animal through the construction mesh reveal.
  update.flock=models[sites.findIndex(j=>j.id==='hens')][2];
  update.pieces=[...models.flat().filter(g=>g!==update.flock),...trails.flat()];
  return update;
}

// A worn approach from the kitchen gate to the west edge of the first plot.
// Both the grass mask and the paving use the same irregular cross-sections.
function northSection(t,id){
  if(id==='campWalk')return {x:32+1.24*Math.sin(t*2.35),z:8-9.45*t,w:.57+.067*Math.sin(24*t)};
  if(id==='fieldWalk')return {x:32.51-.38*Math.sin(t*4.4)+.43*t,z:-8.8-4.1*t,w:.53+.055*Math.sin(21*t)};
  const x=32.82+.58*Math.sin(t*5.7-.58)+.21*Math.sin(t*7.7);
  const w=(.59+.08*Math.sin(13*t)+.042*Math.cos(37*t))*(.44+.56*smooth(0,.1,Math.min(t,1-t)));
  return {x,z:-1.45-7.35*t,w};
}
function northTrack(add,j,k,at){
  const base=at(j.x,j.z);
  function drape(g,y){
    const p=g.attributes.position;
    for(let i=0;i<p.count;i++)p.setY(i,p.getY(i)+y+at(j.x+p.getX(i),j.z+p.getZ(i))-base);
    return g;
  }
  const geo=new T.PlaneGeometry(1,1,6,20).rotateX(-Math.PI/2),p=geo.attributes.position;
  for(let i=0;i<p.count;i++){
    const {x,z,w}=northSection((20*k+Math.floor(i/7))/60,j.id),a=i%7/3-1;
    p.setXYZ(i,x-j.x+a*w,.018-.04*Math.pow(a,6),z-j.z);
  }
  // The rows run north, reversing the plane's winding.
  const index=geo.index.array;
  for(let i=0;i<index.length;i+=3)[index[i],index[i+1]]=[index[i+1],index[i]];
  add(drape(geo,.014),'#c69b68','soil');
  for(let i=0;i<15;i++){
    const n=k*15+i,stone=i%4===1,t=(n+.5)/45,{x,z,w}=northSection(t,j.id);
    const a=stone?.58*hash(n,13)-.29:(n%2?1:-1)*(.73+.32*hash(n,17));
    const r=stone?.18+.12*hash(n,10):.037+.05*hash(n,4);
    const g=cyl(r*.89,r,.066,6+n%3).scale(1,1,.6+.23*hash(n,8)).rotateY(hash(n,9))
      .translate(x-j.x+w*a,0,z-j.z);
    add(drape(g,stone?.034:.02),['#b89472','#e1bf90','#cca780'][n%3],'stone');
  }
}

// Two intact birds. Shells part at a jagged seam, then each bird hops out.
// Saved games restore either the eggs or the flock, never an intermediate pose.
function brookHatch(craft){
  const root=new T.Group();
  function half(top){
    return craft(add=>{
      const g=new T.SphereGeometry(1,16,6,0,2*Math.PI,top?0:Math.PI/2,Math.PI/2);
      const pos=g.attributes.position;
      for(let i=0;i<pos.count;i++){
        const y=pos.getY(i),r=.193*(1-.14*y);
        const seam=Math.abs(y)<.001?(i%17%2?-.032:.032):0;
        pos.setXYZ(i,r*pos.getX(i),.267*y+seam,r*pos.getZ(i));
      }
      g.computeVertexNormals();add(g,'#fff1c8','shell');
    });
  }
  const cap=half(true),cup=half(false);
  const pairs=[-1,1].map((a,i)=>{
    const bird=craft((add,oval)=>{
      const body=a===1?'#ffe9b7':'#d5843c',u=0;
      oval(u,.3,.82,.29,.26,.33,body,'fur');
      oval(u,.54,.98,.18,.19,.18,body,'fur');
      for(const t of [-1,1]){
        oval(u+t*.24,.31,.8,.108,.151,.208,a===1?'#e1ba7c':'#a4492f','fur');
        oval(u+t*.088,.72,.98,.071,.092,.084,'#ae503a','skin');
        oval(u+t*.095,.588,1.112,.03,.03,.03,'#35201d','stone');
        oval(u+t*.107,.078,.88,.054,.074,.09,'#f69d25','skin');
      }
      oval(u,.75,.98,.073,.106,.08,'#ae503a','skin');
      oval(u,.52,1.16,.08,.056,.104,'#f69d25','skin');
      oval(u,.42,1.128,.058,.081,.05,'#ae503a','skin');
      oval(u,.487,.56,.14,.208,.098,'#654630','fur');
    });
    bird.children[0].position.z=-.82;
    const egg=new T.Group(),top=i?cap.clone():cap,bottom=i?cup.clone():cup;
    egg.add(top,bottom);root.add(egg,bird);
    egg.position.set(a*.81,.27,.82);
    return {a,egg,top,bottom,bird};
  });
  root.pairs=pairs;
  root.rest=hatched=>{
    for(const {a,egg,bird} of pairs){
      egg.visible=!hatched;bird.visible=hatched;
      bird.position.set(a*.81,0,.82);bird.rotation.set(0,-a*.17,0);bird.scale.setScalar(1);
    }
  };
  root.hatch=time=>{
    pairs.forEach(({a,egg,top,bottom,bird},i)=>{
      const t=Math.max(0,time-i*.68),open=smooth(.82,1.22,t);
      egg.visible=t<1.88;
      egg.rotation.z=.22*Math.sin(19*t)*smooth(.05,.52,t)*(1-open);
      top.position.set(a*.37*open,.49*Math.sin(Math.PI*open)-.19*open,0);
      top.rotation.z=-a*open*2.35;
      bottom.position.y=-.12*open;
      egg.scale.setScalar(1-smooth(1.43,1.88,t));
      const hop=smooth(.91,1.56,t),grown=smooth(1.38,2.38,t);
      if(t>=.91 && !bird.visible)brookSound('chirp',i);
      bird.visible=t>=.91;
      bird.scale.setScalar(.48+.52*grown);
      bird.position.set(a*.81,.135*(1-hop)+.33*Math.sin(Math.PI*hop),.82+.13*Math.sin(Math.PI*hop));
      bird.rotation.x=-.19*Math.sin(Math.PI*2*hop)+.12*Math.sin(Math.PI*2*grown);
      bird.rotation.y=-a*(.17+.29*Math.sin(Math.PI*grown));
    });
  };
  return root;
}
