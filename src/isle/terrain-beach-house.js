// Northeast retreat. Local +v faces Pip's camera, +u runs out to sea.
function brookBeachHouse(east=false,level=3){
  let veranda,pier,end,refresh;
  function setLevel(value){
    level=value;veranda=level>=2;pier=level>=3;end=veranda?5.4:4.2;
    refresh?.();
  }
  setLevel(level);
  const angle=(east?1:-1)*Math.PI/9,c=Math.cos(angle),s=Math.sin(angle);
  const cx=55.6,cz=-25.75,landing=.65,y=landing+.4;
  function grade(x,z,base,edge){
    const d=Math.max(48.5-x,x-54,-26.4-z,z+20.4);
    const [u,v]=local(x,z);
    const lip=Math.max(-2.6-u,u-1.6,1.56-v,v-4.9);
    const lawn=landing+.31*(1-smooth(0,1.65,lip))*(1-smooth(-5.3,-4.4,edge));
    return base+(lawn-base)*(1-smooth(0,4.2,d))*(1-smooth(-5,-2,edge));
  }
  const point=(u,v)=>[cx+c*u+s*v,cz-s*u+c*v];
  function local(x,z){return [(x-cx)*c-(z-cz)*s,(x-cx)*s+(z-cz)*c]}
  function clear(x,z){
    const [u,v]=local(x,z);
    return u>=-6&&u<=9&&v>=-4.7&&v<=5.4 || (x>=48&&x<=54&&z>=-27&&z<=-20);
  }
  function floor(x,z){
    if(!level)return NaN;
    const [u,v]=local(x,z);
    if(u>=-2.2&&u<=end-.18&&v>=1.68&&v<=(u>2.22?4.3:4.55) ||
       veranda&&u>=2.36&&u<=5.22&&v>=-3.85&&v<=2 ||
       pier&&u>=5&&u<=8.2&&Math.abs(v)<=1.03)return y;
    return NaN;
  }
  function bare(x,z){
    const [u,v]=local(x,z);
    return u>=-2.32 && u<=5.4 && v>=-1.65 && v<=4.68;
  }
  function install(m){
    const {travel,onDeck,deckY}=m,anchors=[];
    refresh=()=>{
      for(const a of anchors)if(m.anchors.includes(a))m.anchors.splice(m.anchors.indexOf(a),1);
      anchors.length=0;
      for(const [u,v] of [[-2,2.54],[3.2,2.54],[3.2,0],[4.4,-2.8],[5.65,0]]){
        const [x,z]=point(u,v),height=floor(x,z);
        if(Number.isFinite(height))anchors.push([x,z,height]);
      }
      m.anchors.push(...anchors);
    };
    refresh();
    m.onDeck=(x,z)=>Number.isFinite(floor(x,z))||onDeck(x,z);
    m.deckY=(z,x)=>Number.isFinite(floor(x,z))?floor(x,z):deckY(z,x);
    m.travel=(p,x,z)=>{
      if(!level)return travel(p,x,z);
      const [u,v]=local(x,z);
      if(Math.abs(u)<2.33 && Math.abs(v)<1.66)return NaN;
      if(pier && u>6.4 && v>.05 && v<1.04 && Number.isFinite(floor(p.x,p.z)))return NaN;
      const next=floor(x,z),prev=floor(p.x,p.z);
      if(Number.isFinite(next)||Number.isFinite(prev)){
        if(!Number.isFinite(next)||!Number.isFinite(prev)){
          const entering=Number.isFinite(next);
          const ax=entering?p.x:x,az=entering?p.z:z;
          const [a,b]=local(ax,az);
          const open=(a< -2.2 && b>=1.68 && b<=4.6) || (b>4.55 && a>=-2.25 && a<2.22);
          if(!open || Math.abs(m.field.at(ax,az)-y)>.16)return NaN;
        }
        return Number.isFinite(next)?next:m.field.at(x,z);
      }
      return travel(p,x,z);
    };
  }
  function build(scene,piece,m){
    if(!level)return;
    const cream='#fff0c8',blue='#387975',oak='#955230',dark='#653928',gold='#ffbb56';
    function board(u,h,v,w,t,d,color,tilt=0,kind='boards'){
      const geo=new T.BoxGeometry(w,t,d).rotateZ(tilt).translate(u,h+y,v).rotateY(angle).translate(cx,0,cz);
      piece(geo,color,color===oak||color===dark?'driftwood':kind);
    }
    function pile(u,v,top=-.09){
      const bottom=m.field.at(...point(u,v))-y-.22;
      board(u,(bottom+top)/2,v,.16,top-bottom,.16,dark);
    }
    for(const u of (veranda?[-2,0,2.1,3.65,5.22]:[-2,0,2.1,4])){
      for(const v of [-1.42,1.42,4.36])if(veranda||u<=2.1||v>0)pile(u,v);
      if(veranda&&u>=2.1)pile(u,-3.85);
    }
    if(pier)for(const v of [-1,1])pile(8.16,v);
    function planks(u,v,w,d,n){
      for(let j=0;j<n;j++)board(u,-.069,v-d/2+(j+.5)*d/n,w,.136,d/n-.012,['#cc965f','#d39e69','#d19b66','#c99361','#d39d65'][(j*7+Math.floor(j/3))%5],0,'driftwood');
      for(const side of [-1,1])board(u,-.21,v+side*(d/2-.08),w,.17,.14,oak);
    }
    planks((end-2.2)/2,3.05,end+2.2,3,15);
    if(veranda)planks(3.8,-1.25,3.2,5.6,28);
    if(pier)planks(6.9,0,3,2.4,12);
    board(end-.12,-.225,3.05,.18,.18,3,oak);
    if(veranda)board(5.28,-.225,-1.25,.18,.18,5.6,oak);
    if(pier)board(8.27,-.225,0,.18,.18,2.32,oak);
    board(0,-.12,0,4.42,.26,3.12,oak);
    for(let i=0;i<13;i++)board(0,.085+i*.17,0,4.4,.175,3.1+(i%2)*.025,i%2?blue:'#498982');
    for(let i=0;i<12;i++)board(0,2.23+i*.09,0,4.44-i*.37,.1,3.1,blue);
    for(const a of [-1,1]){
      for(const b of [-1,1])board(2.16*a,1.12,1.53*b,.15,2.25,.16,cream);
      board(1.23*a,2.7,0,2.84,.16,3.83,'#b34e34',-.46*a,'clay');
      for(let i=0;i<10;i++)board(1.23*a,2.79,-1.71+i*.38,2.84,.038,.045,'#be6041',-.46*a,'clay');
      board(1.23*a,2.69,1.93,2.9,.15,.13,cream,-.46*a);
      const u=a*1.27;
      board(u,1.18,1.6,1.07,1.04,.1,cream);board(u,1.18,1.67,.88,.86,.06,'#39596b',0,'glass');
      board(u,1.18,1.71,.06,.87,.04,cream);board(u,1.18,1.71,.9,.06,.04,cream);
      if(!veranda)continue;
      board(u,.58,1.76,1.22,.23,.33,oak);
      for(let i=-3;i<=3;i++){
        const a=u+i*.156,b=.71+.039*Math.cos(i*3);
        piece(new T.IcosahedronGeometry(.133,1).scale(1,1.13,1).translate(a,y+b,1.79).rotateY(angle).translate(cx,0,cz),'#52884b','leaf');
        piece(new T.IcosahedronGeometry(.066,1).translate(a,y+b+.107,1.89).rotateY(angle).translate(cx,0,cz),i%2?'#ff8b79':'#ffeba0','petal');
      }
    }
    if(pier){
      for(const [r,v,color] of [[.34,1.59,cream],[.262,1.65,'#355568']]){
        piece(new T.CylinderGeometry(r,r,.1,32).rotateX(Math.PI/2).translate(0,y+2.62,v).rotateY(angle).translate(cx,0,cz),color,v>1.6?'glass':'boards');
      }
      board(0,2.62,1.71,.035,.52,.035,cream);
      board(0,2.62,1.71,.52,.035,.035,cream);
      board(1.42,3.12,-.88,.45,1.35,.49,'#b36049',0,'clay');
      board(1.42,3.79,-.88,.58,.13,.62,cream,0,'stone');
      board(1.42,3.9,-.88,.42,.12,.46,'#564441',0,'metal');
    }else board(0,2.65,1.62,.105,1.07,.1,cream);
    board(0,.94,1.59,1.01,1.9,.13,cream);board(0,.89,1.68,.82,1.78,.09,gold);
    board(.26,.86,1.75,.1,.1,.1,'#633917',0,'brass');
    board(0,3.34,0,.19,.15,3.98,'#8e3d2c',0,'clay');
    if(veranda){
      for(const u of [-2.06,2.06]){
        board(u,1.01,3.43,.12,2.02,.12,cream);
        board(u,1.88,3.44,.18,.14,.18,oak);
      }
      for(let i=-4;i<=4;i++){
        const canvas=new T.BoxGeometry(.508,.072,1.96).rotateX(.105);
        piece(canvas.translate(i*.508,y+2.11,2.61).rotateY(angle).translate(cx,0,cz),i%2?cream:'#e7b888','cloth');
      }
      board(0,1.96,3.56,4.58,.12,.065,cream);
    }
    function rail(u,v,endU,endV){
      const length=Math.hypot(endU-u,endV-v),n=Math.ceil(length/1.94);
      for(let i=0;i<=n;i++){
        const a=u+(endU-u)*i/n,b=v+(endV-v)*i/n;
        board(a,.35,b,.13,.7,.13,cream);
        board(a,.74,b,.17,.08,.17,oak);
      }
      for(const h of [.3,.64])board((u+endU)/2,h,(v+endV)/2,Math.abs(endU-u)||.1,.075,Math.abs(endV-v)||.1,oak);
    }
    rail(2.42,4.46,end-.12,4.46);
    if(veranda){
      rail(5.28,4.46,5.28,1.12);
      rail(5.28,-1.12,5.28,-3.95);
      rail(2.32,-3.95,5.28,-3.95);
      rail(2.32,-3.95,2.32,-1.65);
      if(pier)for(const v of [-1.12,1.12])rail(5.28,v,8.26,v);
      else rail(5.28,-1.12,5.28,1.12);
    }else{
      rail(4.08,4.46,4.08,1.65);rail(2.32,1.65,4.08,1.65);
    }
    board(2.24,1.21,0,.12,1.14,1.46,cream);
    for(const v of [-.32,.32])board(2.315,1.21,v,.055,.92,.55,'#47677a',0,'glass');
    board(2.35,1.21,0,.06,.055,1.38,cream);
    board(2.36,.62,0,.27,.12,1.6,oak);
    if(pier)for(const u of [6.9,7.88]){
      board(u,.31,.52,.67,.1,.66,cream,0,'cloth');
      board(u,.57,.83,.68,.59,.09,blue,0,'cloth');
      for(const a of [-1,1])for(const b of [-1,1])board(u+.26*a,.15,.52+b*.24,.08,.32,.08,oak);
    }
  }
  return {setLevel,get level(){return level;},point,clear,bare,floor,build,install,angle,cx,cz,grade};
}
