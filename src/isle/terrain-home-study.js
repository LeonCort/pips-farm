// Disposable, save-free spatial mockup. Keep camera, curvature and walking identical to play.
function homeStudy(params){
  const mode=params.get('layout');
  const preview=params.has('practice') && ['inlet','bay'].includes(mode);
  const bay=!preview||mode==='bay', x=bay?29:28, garden=[20.5,6];
  const spots={door:[x-(bay?1.23:0),3],corner:[x-2.65,3],approach:[x,7.6],garden:[garden[0],garden[1]],kitchen:[x+4.25,-2.25],yard:[34,3.5],fields:[31.5,-6]};
  const spawn=Object.hasOwn(spots,params.get('spot'))?spots[params.get('spot')]:spots.door;
  function bank(u,v){
    const a=bay?(u-20.2)/6.05:(u-22)/7.6,b=bay?(v+3.9)/6.05:(v+7.25)/2.58;
    return (Math.hypot(a,b)-1)*(bay?6:2.58)+.14*Math.sin(.93*u+.68*v);
  }
  function grade(u,v,y,d){
    const fade=(1-smooth(0,3,Math.max(17-u,u-45,-16-v,v-9.25)))*smooth(.12,1,d);
    const terrace=2.43+1.02*smooth(4.25,6.1,-v);
    const rim=(1-smooth(0,3.8,bank(u,v)))*smooth(-11.45,-9.6,v);
    const level=terrace+(2.1-terrace)*rim*(1-smooth(23.5,25,u))*smooth(0,2.9,-v);
    const landing=Math.max(smooth(-17.5,-14.7,v),smooth(21.3,25,u));
    return y+fade*landing*(1-smooth(8.65,10.35,v))*(level-y);
  }
  const bare=(u,v)=>u>x-(bay?4.1:3.3) && u<x+2.42 && v> -1.7 && v<4.26 ||
    Math.abs(u-38)<2.2 && Math.abs(v+1)<1.76 || Math.abs(u-35.5)<1.57 && Math.abs(v-1.92)<1.38;
  return {mode,preview,bay,x,garden,spots,spawn,bank,grade,bare};
}

function walkHomeStudy(scene,m,blocks,home){
  const plan=m.world.yard,{x,garden,spots,bay}=plan.study,at=m.field.at;
  const {craft,sapling}=brookResourceKit();
  function place(g,u,v){
    g.position.set(u,at(u,v),v);scene.add(g);return g;
  }
  function pad(u,v,w,d,h,c,finish='boards'){
    return place(craft(add=>add(box(w,h,d).translate(0,h/2,0),c,finish)),u,v);
  }
  function solid(u,v,w,d){
    const nx=Math.ceil(w/.46),nz=Math.ceil(d/.46);
    for(let i=0;i<=nx;i++)for(let j=0;j<=nz;j++)
      if(!i||!j||i===nx||j===nz)blocks.push([u+w*(i/nx-.5),v+d*(j/nz-.5),.31]);
  }
  const sites=brookProjects().map(j=>({...j,x:['house','cottage','kitchen','beds','trim','gate'].includes(j.id)?j.x+x-29:j.x}));
  const state={project:14,stage:8,day:1};
  const show=brookExpansion(m,{s:state},craft,place,sites);
  const tents=[false,true].map(big=>{
    const g=new T.Group();propTent(g,big?1.42:1.04,.87,big?2:1.5,big);
    furnishTent(g,craft,big);return place(g,x,.5);
  });
  for(const [u,v,w,d] of [[38,-.4,2.7,1.8],[35.5,1.75,2.4,1.85],[42,-8,3.4,2.7],[41,-14,3.4,2.8],[34.5,-3,1.6,1],[38,6,2.4,1.4],[23.4,-13,2.6,1.6],[27,-13,1.9,1.5]])solid(u,v,w,d);
  const props=brookYardProps(place,craft,[[35,-8.5],[42,-8],[38,.15]]);
  props.crops[0].visible=false;props.rails.forEach((g,i)=>g.visible=i===0);
  const fire=place(new T.Group(),32,5.5);propFire(fire);blocks.push([32,5.5,.57]);
  const stock=brookStore(craft);
  stock.update({wood:37,stone:19,berries:4,glass:2,crop:6,grain:4,mushroom:2,shell:3,fish:2},18);
  place(stock.g,35.5,1.5);
  place(benchShelter(craft),38,.15);
  for(const [u,v,size] of [[18,-10.7,2.3],[19.4,-10.6,1.65],[24,-10.2,1.8],[29,-8,2.2],[40,3,1.7],[42,4,2.5],[30.5,7.7,1.2]]){
    const g=place(sapling(),u,v);g.scale.setScalar(size);
    blocks.push([u,v,.28]);m.trees.push({g,x:u,z:v,top:g.position.y+size*1.35,radius:size*.52,alpha:1,parts:null});
  }
  const dock=place(craft(add=>{
    for(let i=0;i<13;i++)add(box(1.6,.12,.246).translate(0,-.06,i*.25),'#b5834d','boards');
  }),28.5,9.3);
  dock.position.y=2.29;plan.dock.length=2.88;
  const ui=document.createElement('div');ui.id='homeStudy';
  ui.style.cssText='position:fixed;top:10px;left:50%;transform:translateX(-50%);z-index:90;width:max-content;max-width:82vw;display:flex;flex-wrap:wrap;justify-content:center;gap:3px;background:#233e39dd;padding:5px;border-radius:16px';
  const fixedBlocks=blocks.length;
  let owned=0;
  const levels=document.createElement('select');levels.setAttribute('aria-label','Home stage');
  levels.style.cssText='font:bold 13px system-ui;color:#25483d;background:#fff2c9;border-radius:12px;padding:5px';
  homeLevels.slice(1).forEach((name,i)=>{
    const option=document.createElement('option');option.value=String(i+1);option.textContent=(i+1)+' · '+name;levels.appendChild(option);
  });
  const switchTo=level=>{
    levels.value=String(level);state.project=level===7?14:homeProjects[level];
    tents.forEach((g,i)=>g.visible=level===i+1);
    blocks.splice(fixedBlocks,owned);
    const dynamic=[];
    if(level<3)dynamic.push([x,.5,level===1?.92:1.25]);
    show((...b)=>dynamic.push(b));
    blocks.splice(fixedBlocks,0,...dynamic);owned=dynamic.length;
  };
  const initial=Number(new URLSearchParams(location.search).get('homeLevel'));
  switchTo(homeLevels[initial]?initial:7);
  levels.onchange=()=>{switchTo(+levels.value);home(...spots.door);};
  ui.appendChild(levels);
  const buttons=[];
  for(const [id,title] of Object.entries({door:'Porch',corner:'West edge',approach:'Approach',garden:'Garden',kitchen:'Kitchen',yard:'Storage',fields:'Fields'})){
    const b=document.createElement('button');b.textContent=title;
    b.style.cssText='font:bold 12px system-ui;padding:7px;border:0;border-radius:11px;color:#213d36;cursor:pointer';
    buttons.push(b);b.style.background=spots[id]===plan.spawn?'#ffdc8c':'#fff8df';
    b.onclick=()=>{home(...spots[id]);buttons.forEach(t=>t.style.background=t===b?'#ffdc8c':'#fff8df');};
    ui.appendChild(b);
  }
  document.body.appendChild(ui);
  return {frame(){},hold(){},tap(){return false;},spots,switchTo};
}
