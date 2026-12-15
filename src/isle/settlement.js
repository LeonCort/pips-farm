// Phase C visual adapter. No progression, currency or save reads here.
// The three snapshots deliberately combine different household and civic levels.
function settlementPreview(stage){
  return {
    residents:[{lot:0,trade:'gardener',level:[1,3,4][stage-1]},
               {lot:1,trade:'baker',level:[1,2,4][stage-1]}],
    commons:{board:true,bench:stage>=2,well:stage===3,market:stage===3}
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
  if(count>=2 && state.commons.board) pieces.push({part:'board',x:-2.56,z:21.2,notices:state.residents.filter(r=>r.lot<count && r.level>1).length});
  if(count>=2 && state.commons.bench) pieces.push({part:'bench',x:-2.48,z:19.62});
  if(count>=2 && state.commons.well) pieces.push({part:'well',x:2.52,z:20.03});
  if(count>=2 && state.commons.market){
    pieces.push({part:'counter',x:-6.35,z:24.7},{part:'awning',x:-6.35,z:24.7},
                {part:'seedBox',x:-5.28,z:24.4});
  }
  return pieces;
}

// Local +Z points out of a frontage. Shared pieces use world coordinates.
// Merge by active street, with the same transforms for visuals and blockers.
function settlementBuild(scene,at,lots,pieces){
  const list=[],blocks=[];
  const oak='#773e23',cut='#bb7741',cream='#ffe4a0',iron='#423336';
  for(const {lot,part,x,z,notices} of pieces){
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
    // A pitched roof at two scales links the village furniture.
    function roof(ridge,w,d,tile){
      for(const side of [-1,1]){
        for(let i=0;i<3;i++){
          const a=w*(i+.5)/3;
          put(box(w*.45,.072,d).rotateZ(-side*.58),side*a,ridge-a*.66,0,i===1?'#8f4429':tile,'shingle');
        }
        put(box(w*1.25,.092,.078).rotateZ(-side*.58),side*w*.5,ridge-w*.33-.066,d*.5,oak,'wood');
      }
      plank(0,ridge+.029,0,.127,.1,d+.08,cut);
    }
    function border(u,v){
      for(let j=0;j<5;j++){
        const a=u+.155*Math.cos(j*2.4),b=v+.143*Math.sin(j*2.4);
        ball(a,.106,b,.163,.167,.154,j%2?'#57812b':'#34592f','leaf');
        if(!(j%2)) ball(a,.253,b,.073,.075,.075,j?'#f9b72a':'#ffeeb4','petal');
      }
    }
    if(part==='board'){
      // Low, broad shingles along the street-facing edge of the noticeboard.
      for(const side of [-1,1]) plank(side*.593,.823,0,.123,1.874,.116);
      plank(0,1.13,0,1.17,.91,.095,'#68402d');
      for(const y of [.68,1.58]) plank(0,y,.031,1.37,.094,.129,cut);
      for(const side of [-1,1]) put(box(1.616,.091,.421).rotateX(side*.46),0,1.801,side*.174,'#884426','shingle');
      plank(0,1.915,0,1.66,.089,.115,oak);
      for(let i=0;i<Math.min(4,notices*2);i++){
        const u=(i%2-.5)*.49+(i===2?.071:0),y=1.316-.365*Math.floor(i/2);
        put(box(.354,.295,.018).rotateZ(Math.sin(i+1)*.119),u,y,.065,[cream,'#b3cfa3','#efe2c8','#e7ab87'][i],'cloth');
        ball(u,y+.112,.087,.024,.024,.023,iron,'metal');
        for(let k=0;k<2;k++) plank(u,y+.017-k*.066,.078,.197-.042*k,.014,.009,oak,'cloth');
      }
      for(const side of [-1,1]) block(side*.37,0,.47);
      border(-.636,.16);
    }
    if(part==='well'){
      for(let row=0;row<3;row++) for(let i=0;i<10;i++){
        const a=(i+row*.5)*Math.PI/5;
        put(box(.357,.239,row===2?.242:.194).rotateY(a),.544*Math.sin(a),.07+row*.247,.544*Math.cos(a),
            ['#887664','#9e9485','#706b60','#afa48d'][(row+i)%4],'stone');
      }
      put(cyl(.473,.473,.048,16),0,.323,0,'#274747','glass');
      for(const side of [-1,1]){
        plank(side*.487,1.187,0,.113,2.025,.132);
        plank(side*.487,1.687,0,.15,.113,1.35,cut);
      }
      put(cyl(.077,.077,1.44,9).rotateZ(Math.PI/2),0,1.315,0,cut,'wood');
      put(cyl(.021,.021,.784,6),.065,.975,.069,'#e1ba76','rope');
      put(cyl(.171,.124,.235,9),.065,.71,.069,cut,'boards');
      for(const y of [.634,.788]) put(cyl(.17,.17,.028,9),.065,y,.069,iron,'metal');
      plank(.709,1.205,0,.066,.266,.071,iron,'metal');
      roof(2.248,.859,1.49,'#ac5934');
      border(-.531,.396);border(.55,.21);block(0,0,.93);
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
  // Only immutable street props. Profiles, UVs and positions stay at full
  // precision. Normalized bytes decode in hardware without a shader change.
  if(mesh){
    const g=mesh.geometry;
    for(const name of ['color','normal']){
      const a=g.attributes[name].array,rgb=name==='color';
      const packed=rgb?Uint8Array.from(a,x=>Math.round(clamp(x,0,1)*255)):
                       Int8Array.from(a,x=>Math.round(clamp(x,-1,1)*127));
      g.setAttribute(name,new T.BufferAttribute(packed,3,true));
    }
  }
  return {mesh,blocks,dispose(){if(mesh){scene.remove(mesh);mesh.geometry.dispose();}}};
}
