// The same numbered homes are used by construction, saved games and the walkable study.
const homeLevels=['','Litet tält','Stort tält','Liten stuga','Stort hus','Kök','Rabatter','Inhägnad trädgård'];
const homeProjects=[0,0,0,1,8,9,10,11];
function homeLevel(s){
  if(!s.pitched)return 0;
  if(s.stage<6)return 1;
  for(let i=7;i>=3;i--)if(s.project>=homeProjects[i])return i;
  return 2;
}
// Clockwise runs. Keep clear openings toward the dock, kitchen and work yard.
function estateFence(x){
  const east=x+2.55,west=x-1.98;
  return [
    [[west,-3.85,x+3.75,-3.85],[x+3.75,-3.85,x+3.75,-2.8],[x+3.75,-1,x+3.75,-.53],[x+3.75,-.53,east,-.53],[east,-.53,east,2.52]],
    [[east,4.42,east,6.42],[east,6.42,x+.32,6.42],[x-1.6,6.42,24,6.42],[24,6.42,24,8.65],[24,8.65,17.55,8.65]],
    [[17.55,8.65,17.55,2.97],[17.55,2.97,x-4.1,2.97],[x-4.1,2.97,x-4.1,.08],[x-4.1,.08,west,-1.5],[west,-1.5,west,-3.85]]
  ];
}
function houseKit(add,oval){
  const cream='#ffe5af',oak='#a26136',umber='#573a30',pine='#286865',clay='#b95538';
  function board(x,y,z,w,h,d,c=oak,kind='boards',angle=0){
    add(box(w,h,d).rotateZ(angle).translate(x,y,z),c,kind);
  }
  function disk(x,y,z,r,h,c,kind='clay',bottom=r){
    add(cyl(r,bottom,h,12).translate(x,y,z),c,kind);
  }
  function ring(x,y,z,r,t,c,kind='brass'){
    add(new T.TorusGeometry(r,t,5,20).translate(x,y,z),c,kind);
  }
  function blossom(x,y,z,r,c){
    for(let n=0;n<5;n++){
      const a=n*Math.PI*.4;
      add(new T.IcosahedronGeometry(1,0).scale(r*.54,r*.72,r*.33).rotateZ(-a)
        .translate(x+r*.6*Math.sin(a),y+r*.6*Math.cos(a),z),c,'petal');
    }
    oval(x,y,z+r*.31,r*.41,r*.41,r*.32,'#f9b841','petal');
  }
  function bunch(x,y,z,n,r){
    for(let i=0;i<n;i++){
      const h=y+r*(1.1+.63*Math.sin(i*4)),u=x+(i-(n-1)/2)*r*1.72;
      oval(u,y,z,r*1.46,r*1.24,r*1.28,i%2?'#668435':'#397648','leaf');
      blossom(u,h,z+r*.77,r,['#ffe8b6','#e96655','#f29385','#fff2cf'][i%4]);
    }
  }
  function lantern(x,y,z,r){
    disk(x,y,z,.105*r,.26*r,'#ffb74b','glass');
    disk(x,y+.16*r,z,.063*r,.09*r,umber,'metal',.157*r);
    disk(x,y-.14*r,z,.132*r,.05*r,umber,'metal');
    ring(x,y+.235*r,z,.05*r,.014*r,umber,'metal');
    for(const a of [-1,1])board(x+a*.083*r,y,z+.05*r,.02*r,.25*r,.02*r,umber,'metal');
  }
  function gable(x,y,z,w,d,rise,color){
    const ang=Math.atan2(rise,w/2),len=Math.hypot(w/2,rise),rows=Math.ceil(len/.36);
    for(const a of [-1,1]){
      const mid=x+a*w/4;
      board(mid,y+rise/2,z,len+.04,.14,d,umber,'shingle',-a*ang);
      for(let i=0;i<rows;i++){
        const t=(i+.5)/rows;
        board(x+a*w*t/2,y+rise*(1-t)+.099,z,len/rows+.038,.074,d+.03,i%2?color:'#b55236','clay',-a*ang);
      }
      for(const b of [-1,1])board(mid,y+rise/2,z+b*(d/2+.033),len+.09,.145,.105,cream,'boards',-a*ang);
      board(x+a*w*.49,y-.07,z,.125,.135,d+.08,umber);
    }
    add(cyl(.11,.11,d+.21,10).rotateX(Math.PI/2).translate(x,y+rise+.12,z),'#8e3c30','clay');
  }
  function windowAt(x,y,z,w,h,lit=false){
    board(x,y,z,w+.14,h+.14,.12,cream);
    board(x,y,z+.065,w,h,.036,lit?'#ffbf6b':'#304a54','glass');
    board(x,y+.23*h,z+.085,w*.92,h*.42,.015,lit?'#ffdfa1':'#608392','glass');
    board(x,y,z+.107,.044,h,.04,cream);
    board(x,y,z+.107,w,.044,.04,cream);
    board(x,y-h/2-.078,z+.067,w+.25,.08,.23,oak);
  }
  return {board,disk,ring,blossom,bunch,lantern,gable,windowAt,cream,oak,umber,pine,clay};
}

function homePart(id,k,add,oval,origin,at){
  const {board:b,disk,ring,bunch,blossom,lantern,gable,windowAt,cream,oak,umber,pine,clay}=houseKit(add,oval);
  const x=origin,base=at(x,.5);
  if(id==='cottage'||id==='house'){
    const big=id==='house',w=big?4:2.55,d=big?2.95:2,y=big?2.26:1.9,z=d/2,door=big?-1.21:-.56;
    if(k===0){
      const west=big?-3.85:-1.55,east=w/2+.08;
      for(let i=0;i<(big?11:6);i++)b((west+east)/2,.057,z+.098+i*.185,east-west,.114,.179,i%3?'#bd8554':'#c8915e','driftwood');
      b(0,.12,0,w+.12,.24,d+.09,'#786756','stone');
      if(big){
        for(let i=0;i<16;i++)b(-2.95,.055,-1.4+i*.184,1.81,.11,.179,'#c38b57','driftwood');
        for(const v of [-1.4,0,1.4]){
          b(-3.74,.44,v,.115,.85,.115,cream);b(-3.74,.89,v,.155,.1,.155,oak);
        }
        for(const h of [.37,.76])b(-3.74,h,0,.088,.078,2.89,oak);
      }
    }
    if(k===1){
      b(0,(y+.18)/2,0,w,y-.18,d,big?pine:'#9b673c');
      for(let i=0;i<10;i++)b(0,.26+i*(y-.21)/10,0,w+.022,.027,d+.028,big?'#38766d':'#b17a49','driftwood');
      for(const a of [-1,1])for(const side of [-1,1])b(a*(w/2-.04),y/2+.09,z*side,.125,y-.1,.13,cream);
      b(door,.88,z+.05,.86,1.53,.1,umber);
      b(door,.88,z+.119,.72,1.39,.075,'#e1a041');
      oval(door+.23,.86,z+.232,.056,.056,.056,'#f8cb6a','brass');
      b(door,1.29,z+.164,.47,.36,.032,cream);
      b(door,1.29,z+.184,.39,.28,.023,'#355361','glass');
      b(door,1.29,z+.2,.032,.29,.02,cream);
      for(const a of [-1,1])b(door+a*.415,.91,z+.14,.081,1.56,.105,cream);
      b(door,1.69,z+.14,.98,.12,.19,cream);
    }
    if(k===2){
      const rise=big?1.12:.84;
      add(new T.CylinderGeometry(1,1,d+.02,3).rotateX(-Math.PI/2).scale(w/Math.sqrt(3),rise/1.5,1).translate(0,y+rise/3,0),big?pine:oak,'boards');
      gable(0,y,0,w+.6,d+.64,rise,'#c86140');
      b(0,y-.06,z+.05,w+.27,.14,.12,cream);
      const h=y+rise*.355;
      add(cyl(.176,.176,.09,22).rotateX(Math.PI/2).translate(0,h,z+.095),'#294653','glass');
      ring(0,h,z+.15,.174,.035,cream,'boards');
      for(const a of [0,Math.PI/2])b(0,h,z+.16,.32,.029,.035,cream,'boards',a);
      if(big){
        b(1.47,2.89,-.62,.39,1.44,.43,clay,'clay');
        for(const h of [3.5,3.64])b(1.47,h,-.62,.5,.1,.54,h>3.6?umber:cream,'stone');
      }
    }
    if(k===3){
      for(const u of big?[.035,1.22]:[.56]){
        windowAt(u,1.14,z+.105,big?.72:.62,big?.8:.69);
        b(u,.56,z+.22,.94,.18,.27,oak);b(u,.651,z+.22,.99,.049,.31,umber);
        bunch(u,.72,z+.27,6,.078);
      }
      lantern(door+.57,1.51,z+.22,.79);
      b(door,.134,z+.4,.91,.032,.42,'#964838','cloth');
      for(const a of [-1,1])b(door+a*.34,.155,z+.4,.037,.014,.41,cream,'cloth');
    }
  }else if(id==='kitchen'){
    // A real north wing with an east serving hatch. The raised flue reads from the south.
    if(!k)b(.38,.14,-2.3,2.76,.28,1.94,'#826952','stone');
    if(k===1){
      b(.38,1.02,-2.3,2.65,1.88,1.88,'#b7683e');
      for(const a of [-1,1])b(.38+a*1.29,1,-3.22,.13,2,.13,cream);
      windowAt(1.19,1.2,-1.31,.72,.68,true);
      b(1.19,.67,-1.12,.96,.18,.28,oak);
      bunch(1.19,.81,-1.07,5,.084);
      b(1.73,1.18,-2.35,.1,.88,1.23,cream);
      b(1.79,1.18,-2.35,.08,.72,1.08,'#f8bb69','glass');
      b(1.83,.8,-2.35,.49,.11,1.39,oak);
    }
    if(k===2){
      add(new T.CylinderGeometry(1,1,1.9,3).rotateX(-Math.PI/2).scale(2.65/Math.sqrt(3),.79/1.5,1).translate(.38,1.93+.79/3,-2.3),oak,'boards');
      gable(.38,1.93,-2.36,3.12,2.28,.79,'#c56142');
      b(-.56,2.7,-2.62,.42,2.51,.45,'#a9573e','clay');
      for(const h of [3.8,3.98])b(-.56,h,-2.62,.57,.105,.59,umber,'stone');
    }
    if(k===3){
      disk(1.96,1,-2.44,.18,.24,'#ae5727','metal',.13);
      disk(1.96,1.13,-2.44,.195,.04,umber,'metal');
      disk(1.96,1.18,-2.44,.057,.07,'#e1b06b','brass');
      lantern(1.86,1.6,-1.71,.78);
      for(const z of [-2.89,-2.13])b(1.84,1.25,z,.07,.72,.05,cream);
    }
  }else if(id==='beds'||id==='garden'){
    const front=id==='beds',count=front?5:9;
    if(front&&k===1||!front&&k===4){
      for(const u of (front?[-2.62,.94]:[20.5-origin])){
        for(const v of (front?[3.56]:[3.18,7.23]))bunch(u,.29,v,count*2,.115);
      }
    }else if(front||k===3){
      for(const u of (front?[-2.62,.94]:[20.5-origin]))for(const v of (front?[3.56]:[3.18,7.23])){
        if(!k||!front){
          b(u,.104,v,count*.4,.206,.65,'#64442f','soil');
          for(const a of [-1,1]){
            b(u,.14,v+a*.34,count*.4,.24,.055,'#b07a4d');
            b(u+a*count*.2,.14,v,.065,.24,.72,oak);
          }
        }else for(let i=0;i<count;i++)blossom(u+(i-(count-1)/2)*.34,.58+.068*Math.sin(i*4),v,.126,['#ffb632','#f07768',cream][i%3]);
      }
    }else{
      for(const [a,c,end,f] of estateFence(x)[k]){
        const n=Math.ceil(Math.hypot(end-a,f-c)/1.36),angle=Math.atan2(f-c,end-a);
        for(let i=0;i<=n;i++){
          const u=a+(end-a)*i/n,v=c+(f-c)*i/n,h=at(u,v)-base;
          b(u-x,h+.365,v-.5,.112,.73,.112,cream);
          b(u-x,h+.751,v-.5,.146,.069,.146,oak);
          if(i===n)continue;
          const dx=(end-a)/n,dz=(f-c)/n,dy=at(u+dx,v+dz)-at(u,v);
          for(const t of [.245,.54])add(box(Math.hypot(dx,dz,dy)+.01,.094,.069).rotateZ(Math.atan2(dy,Math.hypot(dx,dz))).rotateY(-angle)
            .translate(u+dx/2-x,h+t+dy/2,v+dz/2-.5),cream,'boards');
        }
      }
    }
  }
}

// Outdoor furniture uses the same dimensions in play and in the site study.
function campChest(craft){
  return craft((add,oval)=>{
    const {board:b,ring,umber,oak}=houseKit(add,oval);
    for(let i=0;i<4;i++)b(0,.09+.16*i,0,1,.153,.71,i%2?oak:'#ab7243','driftwood');
    for(let i=-2;i<=2;i++)b(0,.73-i*i*.015,i*.154,1.1,.12,.15,'#d99d57','driftwood');
    for(const a of [-1,1]){
      b(.36*a,.39,0,.074,.77,.82,'#425052','metal');
      for(const h of [.14,.59])oval(.36*a,h,.414,.022,.022,.015,'#efbb63','brass');
      b(0,.06,.36*a,1.09,.09,.08,umber);
    }
    b(0,.61,.41,.16,.22,.05,'#e3ac48','brass');
    ring(0,.54,.456,.063,.017,umber,'metal');
  });
}
function benchShelter(craft){
  return craft((add,oval)=>{
    const {board:b,lantern,cream,oak,umber}=houseKit(add,oval);
    for(const a of [-1,1])for(const v of [-1.46,.32]){
      b(a*1.35,1,v,.14,2,.14,oak);
      b(a*1.35,.17,v,.22,.34,.22,'#867969','stone');
      b(a*1.14,1.75,v,.12,.66,.12,cream,'boards',a*-.73);
    }
    for(let i=0;i<10;i++)b(0,.135+i*.19,-1.47,2.7,.185,.09,'#895837');
    for(const v of [-1.46,.32])b(0,1.97,v,3.05,.17,.17,umber);
    for(let i=0;i<9;i++)add(box(3.2,.12,.302).rotateX(.16).translate(0,2.29-.044*i,i*.28-1.72),i%2?'#356965':'#3e756e','shingle');
    b(0,1.93,.7,3.25,.13,.09,cream);
    lantern(1.13,1.64,.44,.88);
    for(let i=0;i<5;i++){
      const u=-.88+i*.39;
      b(u,1.38,-1.31,.062,.61,.08,'#dbad6c');
      b(u,1.63,-1.29,.265,.118,.12,'#586365','metal');
    }
  });
}
function furnishTent(g,craft,big){
  g.add(craft((add,oval)=>{
    const {board:b,lantern,cream,oak}=houseKit(add,oval);
    const x=big?1.09:.86,z=big?1.05:.86;
    b(x,.38,z,.062,.76,.062,oak);
    b(x-.08,.77,z,.25,.055,.062,oak);
    lantern(x-.15,.55,z,.76);
    if(!big)return;
    b(0,.026,1.26,1.14,.043,.6,'#ad593e','cloth');
    for(const a of [-1,1])b(.44*a,.052,1.26,.044,.014,.58,cream,'cloth');
    add(cyl(.163,.163,.76,12).rotateZ(Math.PI/2).translate(-1,.175,1.12),'#48847b','cloth');
    for(const a of [-1,1])add(cyl(.175,.175,.064,12).rotateZ(Math.PI/2).translate(-1+.23*a,.175,1.12),oak,'leather');
  }));
}
