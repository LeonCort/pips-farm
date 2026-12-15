// Phase C visual adapter. No progression, currency or save reads here.
// The three snapshots deliberately combine different household and civic levels.
function settlementPreview(stage){
  return {
    residents:[{lot:0,trade:'gardener',level:[1,3,4][stage-1]},
               {lot:1,trade:'baker',level:[1,2,4][stage-1]}],
    commons:{bench:stage>=2,market:stage===3}
  };
}

function settlementPlan(state,count){
  const pieces=[];
  for(const {lot,trade,level} of state.residents){
    if(lot>=count || level<1) continue;
    const add=(part,x,z)=>pieces.push({lot,part,x,z});
    if(trade==='gardener'){
      if(level<2) add('seedBox',-1.6,2.52);
      else add('garden',0,0);
      if(level>=4) add('trellis',-1.68,2.14);
    }
    if(trade==='baker'){
      if(level<2) add('logs',-1.6,2.48);
      else add('oven',-1.58,2.51);
      if(level>=3) add('counter',1.64,2.76);
      if(level>=4) add('awning',1.64,2.76);
    }
  }
  if(count>=2 && state.commons.bench) pieces.push({part:'bench',x:-2.36,z:20.55});
  if(count>=2 && state.commons.market){
    pieces.push({part:'counter',x:2.36,z:20.55},{part:'awning',x:2.36,z:20.55},
                {part:'seedBox',x:-2.4,z:19.2});
  }
  return pieces;
}

// Local +Z points out of a frontage. Shared pieces use world coordinates.
// Merge by active street, with the same transforms for visuals and blockers.
function settlementBuild(scene,at,lots,pieces){
  const list=[],blocks=[];
  const oak='#773e23',cut='#bb7741',cream='#ffe4a0',iron='#423336';
  for(const {lot,part,x,z} of pieces){
    if(part==='garden') continue; // Existing terrain-fitted Blender attachment.
    const h=lots[lot],angle=h?h.turn:0,c=Math.cos(angle),s=Math.sin(angle);
    const ox=h?h.x+c*x+s*z:x,oz=h?h.z+c*z-s*x:z,oy=at(ox,oz);
    const common=!h,paint=common?'#247879':'#bb4032';
    function put(g,u,y,v,color,finish){
      list.push(fac(g.translate(u,y,v).rotateY(angle).translate(ox,oy,oz),color,91+list.length));
      islandTag(list,list.length-1,finish);
    }
    function plank(u,y,v,w,t,d,color=oak,finish='boards'){
      put(box(w,t,d),u,y,v,color,finish);
    }
    function ball(u,y,v,w,t,d,color,finish){
      put(ico(1,0,list.length,.035).scale(w,t,d),u,y,v,color,finish);
    }
    function block(u,v,r){blocks.push([ox+c*u+s*v,oz+c*v-s*u,r]);}
    function logStack(y){
      for(let j=0;j<2;j++) for(let i=0;i<5-j;i++){
        const a=(i-2+j*.5)*.212,b=y+j*.185,d=.33+.036*Math.cos(i*4+j);
        put(cyl(.109,.103,d*2,8).rotateX(Math.PI/2),a,b,0,oak,'bark');
        put(cyl(.083,.083,.012,8).rotateX(Math.PI/2),a,b,d,cut,'wood');
      }
    }
    function harvest(u,y,v,bread){
      for(let j=0;j<2;j++) for(let i=0;i<3;i++){
        const a=u+(i-1)*.177,b=v+(j-.5)*.2;
        if(bread){
          ball(a,y,b,.098,.103,.155,'#d57c2c','clay');
          for(const k of [-1,1]) put(box(.105,.014,.025).rotateY(.4),a,y+.089,b+k*.045,cream,'clay');
        }else{
          ball(a,y,b,.104,.115,.106,i===1?'#e49524':'#bd3621','fruit');
          ball(a+.036,y+.112,b,.073,.023,.042,'#558639','leaf');
        }
      }
    }
    if(part==='logs'){logStack(.104);block(0,0,.68);}
    if(part==='seedBox'){
      plank(0,.098,0,.81,.24,.56,oak);
      for(const side of [-1,1]){
        for(let i=0;i<3;i++) plank(0,.063+i*.108,side*.286,.88,.086,.051,cut);
        plank(side*.412,.143,0,.055,.39,.61,cut);
      }
      harvest(0,.304,0,false);block(0,0,.56);
    }
    if(part==='trellis'){
      for(const side of [-1,1]) plank(side*.563,1.04,0,.082,2.26,.092);
      for(let j=0;j<4;j++) plank(0,1.48+j*.206,0,1.24,.052,.065,cut);
      for(let j=0;j<21;j++){
        const a=-.58+Math.max(0,j-10)*.121+.065*Math.sin(j),b=.57+Math.min(j,10)*.154+.06*Math.cos(j);
        ball(a,b,.071,.151,.184,.128,j%2?'#437036':'#689238','leaf');
        if(!(j%3)) ball(a,b,.189,.084,.093,.069,'#f39165','petal');
      }
    }
    if(part==='oven'){
      for(const side of [-1,1]) plank(side*.573,.302,0,.204,.79,.92,'#847365','stone');
      logStack(.128);
      plank(0,.737,0,1.47,.155,1.12,'#a3947c','stone');
      put(new T.SphereGeometry(.667,14,7,0,2*Math.PI,0,Math.PI/2),0,.809,0,'#c4673d','clay');
      plank(.223,1.54,-.174,.326,.918,.34,'#994b31','clay');
      plank(.223,1.974,-.174,.424,.123,.435,iron,'stone');
      plank(0,.956,.644,.641,.294,.155,'#2f1e20','metal');
      put(cyl(.32,.32,.155,16).rotateX(Math.PI/2),0,1.062,.644,'#2f1e20','metal');
      for(let j=0;j<11;j++){
        const t=Math.PI*j/10;
        put(box(.117,.136,.205).rotateZ(t),.362*Math.cos(t),1.04+.362*Math.sin(t),.637,j%2?'#b78461':'#deaa75','stone');
      }
      for(let j=-2;j<=2;j++) ball(j*.091,.89,.73,.079,.13+.06*Math.cos(j*3),.038,j%2?'#f77120':'#ffb32a','clay');
      plank(0,.807,.604,.966,.083,.53,'#79624f','stone');
      block(0,.1,.869);
    }
    if(part==='bench' || part==='counter'){
      const bench=part==='bench',y=bench?.469:.828;
      for(const side of [-1,1]){
        for(const v of [-.25,.25]) plank(side*.641,y*.5-.05,v,.106,y+.11,.108);
        block(side*.44,0,.586);
        if(bench) plank(side*.641,.715,-.301,.102,.724,.092);
      }
      for(let j=-1;j<=1;j++) plank(0,y,j*.229,1.59,.091,.224,cut);
      if(bench){
        for(let j=0;j<2;j++) plank(0,.799+j*.185,-.305,1.55,.139,.081,paint);
      }else{
        for(let i=0;i<9;i++) plank((i-4)*.154,.409,.263,.148,.748,.064,i%2?oak:cut);
        for(const side of [-1,1]){
          plank(side*.346,y+.085,0,.64,.094,.52,cream,'cloth');
          harvest(side*.346,y+.21,0,!common || side===1);
        }
      }
    }
    if(part==='awning'){
      for(const side of [-1,1]){
        plank(side*.73,1.069,-.26,.071,2.312,.078);
        put(box(.063,.078,1.55).rotateX(.295),side*.73,2.087,-.121,oak,'wood');
      }
      for(let j=0;j<9;j++){
        const a=(j-4)*.206,tint=j%2?cream:paint;
        put(box(.208,.039,1.621).rotateX(.295),a,2.14,-.121,tint,'cloth');
        plank(a,1.856,.651,.207,.142,.043,tint,'cloth');
        put(cyl(.103,.103,.044,10).rotateX(Math.PI/2),a,1.79,.651,tint,'cloth');
      }
    }
  }
  const mesh=list.length?islandMix(list,'wood',scene):null;
  return {mesh,blocks,dispose(){if(mesh){scene.remove(mesh);mesh.geometry.dispose();}}};
}
