// First Morning permanent tools. One backpack slot per family. Recipes and
// ownership stay separate so rehearsal can use the real models and actions.
const morningTools={rod:{
  twig:{icon:'rod',tip:1.14,reach:3.35,seconds:3.26},
  reel:{icon:'reelRod',tip:1.46,reach:4.65,seconds:3.26},
  gold:{icon:'goldRod',tip:1.72,reach:7,seconds:2.16}
}};
function morningRod(make,v,id){
  const spec=morningTools.rod[id],h=spec.tip,gold=id==='gold',twig=id==='twig';
  const rod=make((add,oval,limb)=>{
    const shaft=gold?'#ffcc32':'#147783',binding=gold?'#a82740':'#ec542c';
    const band=(y,r,len,c,coat)=>add(cyl(r,r,len,10).translate(0,y,0),c,coat);
    band(-.36,.056,.34,'#784128','leather');
    if(twig){
      const a=v(0,-.22,0),b=v(.042,.52,0),c=v(-.035,.93,0);
      limb(a,b,.049,.037,'#b76830','wood');
      limb(b,c,.038,.03,'#cd8144','wood');
      limb(c,v(0,h,0),.031,.021,'#df9751','wood');
      limb(c,v(-.17,1.04,0),.026,.018,'#935125','wood');
      limb(v(-.14,1.04,0),v(-.29,1.14,0),.074,.003,'#83ba31','leaf');
      for(const y of [-.21,-.16,h-.06])band(y,.05,.04,'#ffdc96','cloth');
      return;
    }
    limb(v(0,-.21,0),v(0,h,0),.052,.024,shaft,gold?'satinEnamel':'glaze');
    for(const y of [-.5,-.21,.56,h-.12]){
      band(y,.057,.086,binding,'cloth');
      band(y+.052,.059,.03,'#ffdb79','brass');
    }
    for(const y of [.51,h-.04])add(new T.TorusGeometry(.049,.014,5,12).rotateX(1.57).translate(0,y,.07),'#ffdf83','brass');
    add(cyl(.128,.128,.088,16).rotateX(1.57).translate(0,-.09,.078),shaft,'metal');
    add(new T.TorusGeometry(.102,.023,6,16).translate(0,-.09,.126),'#ffe398','brass');
    oval(.07,-.04,.17,.036,.036,.05,binding,'glaze');
    if(!gold){
      // A broad line guide reads above the hat even in the overhead cast.
      add(new T.TorusGeometry(.093,.024,6,14).translate(.084,h-.18,0),'#ffcb64','brass');
    }
    if(gold){
      for(const s of [-1,1])
        limb(v(0,h-.19,0),v(s*.19,h,0),.065,.012,'#ffcb36','satinEnamel');
      oval(0,h-.045,0,.042,.062,.045,'#16b6ad','glaze');
    }
  });
  rod.userData.rod=id;
  return rod;
}

// A tier changes what the tool can do. Each family keeps its original grip
// and action origin so the two-handed keyframes work for all three models.
Object.assign(morningTools,{
  shovel:[{hardness:1},{hardness:2},{hardness:3}],
  net:[{flight:1,rim:.32},{flight:1.55,rim:.39},{flight:2.2,rim:.46}],
  can:[{beds:1,radius:0},{beds:6,radius:1.62},{beds:9,radius:2.5}]
});
const morningOldGarden=new URLSearchParams(location.search).get('gardenTools')==='previous';
const morningFlatNet=new URLSearchParams(location.search).get('net')==='previous';
// The mouth lies in XY. Negative Z trails the swing, above the rim at
// contact. Interlaced threads share one cloth batch and meet at the knot.
function morningNetBag(make,v,r){
  const count=gfxLow?8:12,rows=gfxLow?5:8,depth=.55+1.02*r;
  const bag=make((add,oval)=>{
    for(let i=0;i<count;i++)for(const turn of [-1,1]){
      const points=[];
      for(let j=0;j<=rows;j++){
        const t=j/rows,a=(2*i+turn*j)*Math.PI/count;
        // The soft hem folds into a small gathered end. Each pair of
        // opposing strands meets at the same alternating diamond corners.
        const w=r*Math.pow(Math.cos(t*Math.PI/2),.83)*(1+.07*Math.sin(a*4)*Math.sin(t*Math.PI));
        points.push(v(w*Math.cos(a),w*Math.sin(a)+.21*t*t,-depth*t));
      }
      const curve=new T.CatmullRomCurve3(points);
      add(new T.TubeGeometry(curve,rows*2,gfxLow?.009:.0074,4,false),'#fff4ce','cloth');
    }
    oval(0,.21,-depth,.05,.05,.043,'#f3d9a1','rope');
    for(let i=0;i<count;i++){
      const a=i*Math.PI*2/count;
      add(new T.TorusGeometry(.045,.012,4,8).rotateY(Math.PI/2).translate(0,r,0).rotateZ(a),'#ffedc3','cloth');
    }
  });
  bag.name='Butterfly pouch';bag.position.y=.97;
  bag.matrixAutoUpdate=false;
  bag.matrix.set(1,0,0,0, 0,1,.82,.97, 0,0,.72,0, 0,0,0,1);
  return bag;
}
function morningGardenTool(make,v,key,level){
  const basic=!level,gold=level===2;
  const trim=gold?'#ffbf2c':basic?'#cc793a':'#6596a4',coat=gold?'satinEnamel':basic?'wood':'metal';
  const accent=gold?'#ad3741':basic?'#708d43':'#147b80',light=gold?'#ffe898':'#ffe2a6';
  const tool=make((add,oval,limb)=>{
    const band=(y,r,h,c,finish)=>add(cyl(r,r,h,12).translate(0,y,0),c,finish);
    const loop=(y,r,w,c,finish)=>add(new T.TorusGeometry(r,w,7,24).translate(0,y,0),c,finish);
    if(key==='can'){
      const r=.185+level*.022;
      band(-.225,r,.276,basic?'#d18a45':gold?'#f5ac27':'#2b9b9b',coat);
      for(const y of [-.35,-.11])band(y,r+.012,.039,basic?'#86512d':light,basic?'wood':'brass');
      band(-.086,r*.8,.014,'#384a49','metal');
      add(new T.TorusGeometry(.124,.026,7,18).rotateY(1.57).translate(0,-.116,0),accent,'leather');
      limb(v(0,-.29,.1),v(0,-.12,.4),.065,.038,trim,coat);
      limb(v(0,-.12,.4),v(0,-.085,.47),.038,.052+.032*level,light,basic?'wood':'brass');
      for(const side of [-1,1]){
        if(basic)for(const z of [-.105,0,.105])oval(side*Math.sqrt(r*r-z*z),-.23,z,.009,.098,.009,'#985127','wood');
        else{
          for(let j=0;j<(gold?8:5);j++){
            const t=j*Math.PI*2/(gold?8:5);
            oval(side*r,-.227+.062*Math.cos(t),.062*Math.sin(t),.015,.035,.034,gold?'#fff5b4':'#fff7dd','glaze');
          }
          oval(side*(r+.012),-.227,0,.018,.041,.041,gold?accent:'#ffbd36','glaze');
        }
      }
      return;
    }
    const net=key==='net';
    limb(v(0,net?-.52:-.27,0),v(0,net?.69:-1.04,0),.045,.036,basic?'#ad632e':'#95512d','wood');
    band(-.38,.053,.18,accent,'leather');
    for(const y of [-.49,-.28])band(y,.056,.034,light,basic?'rope':'brass');
    if(net){
      const r=morningTools.net[level].rim;
      loop(.97,r,.043,basic?'#d77135':gold?trim:accent,basic?'wood':coat);
      if(!basic)loop(.97,r-.041,.014,light,'brass');
      if(morningFlatNet)for(let j=-3;j<=3;j++){
        const d=r*j/4,h=Math.sqrt(r*r-d*d);
        for(const s of [-1,1])limb(v(d,.97+s*h,0),v(d,.97,.135),.009,.009,'#fff2cc','cloth');
        limb(v(-h,.97+d,0),v(h,.97+d,0),.009,.009,'#fff2cc','cloth');
      }
      // Wing-shaped loops break the outline above the grass. The brass
      // crest belongs only to the swiftest net.
      if(!basic)for(const side of [-1,1]){
        const x=side*r*.78,y=.97+r*.64;
        add(new T.TorusGeometry(.092,.025,5,12).scale(1,1.42,1).rotateZ(-side*.65).translate(x,y,0),light,'brass');
        if(gold)oval(x,y,0,.065,.074,.032,accent,'glaze');
      }
      if(gold)for(const i of [-1,0,1]){
        limb(v(i*.088,.93+r,0),v(i*.154,.97+r+(i?.103:.182),0),.052,.008,'#ffcb28','satinEnamel');
      }
      band(.97-r,.065,.132,accent,'cloth');
      if(gold)for(const s of [-1,1])limb(v(0,.52,0),v(s*.19,.68,0),.058,.012,light,'brass');
    }else{
      // Flared shoulders stay above the soil while the cutting edge bites.
      // Keep the handle on the two-handed axis and turn the blade only.
      const blade=(g,c,k)=>add(g.rotateY(.55),c,k);
      const w=.155+.034*level;
      band(-.876,.069,.154,accent,basic?'wood':'metal');
      blade(new T.IcosahedronGeometry(1,1).scale(.074,.224,w).translate(0,-1.121,0),trim,coat);
      if(!basic)blade(new T.IcosahedronGeometry(1,1).scale(.066,.145,w*.94).translate(0,-1.217,0),gold?'#ffde55':'#bce3e6',gold?'glaze':'metal');
      blade(box(.118,.147,2*w).translate(0,-1.042,0),trim,coat);
      blade(box(.138,.042,2*w+.035).translate(0,-.974,0),gold?'#ffdb3a':light,basic?'wood':'glaze');
      for(const side of [-1,1]){
        blade(cyl(.033,.009,.29,8).translate(side*.066,-1.083,0),light,basic?'wood':'brass');
        if(gold)blade(box(.024,.088,.088).rotateX(.785).translate(side*.084,-1.074,0),accent,'glaze');
      }
      if(!basic)add(new T.TorusGeometry(.109,.026,6,16).rotateY(1.57).translate(0,-.205,0),accent,'leather');
    }
  });
  if(key==='net'&&!morningFlatNet)tool.add(morningNetBag(make,v,morningTools.net[level].rim));
  tool.userData.gardenLevel=level;
  return tool;
}

// Match pictograms to the held finish. Dots remain readable without colour.
function morningGardenIcon(svg,level){
  let marks='';
  for(let i=0;i<=level;i++)marks+='<circle cx="'+(28+(i-level/2)*10)+'" cy="61" r="3.6" fill="#613e26" stroke="none"/>';
  return svg.replace('0 0 56 56','0 0 56 67')
    .replace(/#(?:4ab7ad|a5c4c6|e96a47|62c6b8|89adbb)/gi,['#cb8846','#259caa','#ffc335'][level])
    .replace('</svg>',marks+'</svg>');
}
