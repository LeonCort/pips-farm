// Disposable, save-free spatial mockup. Keep camera, curvature and walking identical to play.
function homeStudy(params){
  const mode=params.get('layout');
  if(!params.has('practice') || !['inlet','bay'].includes(mode))return null;
  const bay=mode==='bay', x=bay?29:28, garden=bay?[20.5,6]:[21.5,2];
  const spots={door:[x-(bay?1.23:0),3],corner:[x-2.65,3],approach:[x,7.6],garden:[garden[0],garden[1]],yard:[34,3.5],fields:[31.5,-6]};
  const spawn=Object.hasOwn(spots,params.get('spot'))?spots[params.get('spot')]:spots.door;
  function bank(u,v){
    const a=bay?(u-20.2)/6.7:(u-22)/7.6,b=bay?(v+3.9)/6.05:(v+7.25)/2.58;
    return (Math.hypot(a,b)-1)*(bay?6:2.58)+.14*Math.sin(.93*u+.68*v);
  }
  function grade(u,v,y,d){
    const fade=(1-smooth(0,3,Math.max(17-u,u-45,-16-v,v-9.25)))*smooth(.12,1,d);
    const terrace=2.43+1.02*smooth(3.2,5.5,-v);
    const rim=1-smooth(0,3.8,bank(u,v));
    const level=terrace+(2.1-terrace)*rim*(1-smooth(23.5,25,u))*smooth(0,2.9,-v);
    return y+fade*(level-y);
  }
  const bare=(u,v)=>u>x-(bay?4.1:3.3) && u<x+2.42 && v> -1.7 && v<4.26 ||
    Math.abs(u-38)<2.2 && Math.abs(v+1)<1.76 || Math.abs(u-35.5)<1.35 && Math.abs(v-1.5)<1.1;
  return {mode,bay,x,garden,spots,spawn,bank,grade,bare};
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
  const pos={garden,house:[x,.5],path:[31.7,-4],grain:[35,-14],hens:[41,-14],bees:[27,-13],
    shed:[21,-13],cart:[34.5,-3],gate:bay?[garden[0]+3,garden[1]]:[garden[0],garden[1]+3],trim:[x,1.96],stall:[38,6]};
  const sites=brookProjects().map(j=>({...j,x:pos[j.id][0],z:pos[j.id][1]}));
  const show=brookExpansion(m,{s:{project:11,stage:8,day:1}},craft,place,sites);
  show(()=>{});
  solid(x,.5,3.94,2.88);
  for(const [u,v,w,d] of [[38,-1,4,3],[35.5,1.5,2.2,1.7],[42,-8,3.4,2.7],[41,-14,3.4,2.8],[34.5,-3,1.6,1],[38,6,2.4,1.4],[21,-13,2.6,1.6],[27,-13,1.9,1.5]])solid(u,v,w,d);
  function fence(u,v){
    blocks.push([garden[0]+(bay?v:u),garden[1]+(bay?-u:v),.31]);
  }
  for(let i=-6;i<=6;i++){
    fence(-3,i*.5);fence(3,i*.5);fence(i*.5,-3);
    if(Math.abs(i)>2)fence(i*.5,3);
  }
  const props=brookYardProps(place,craft,[[35,-8.5],[42,-8],[38,.15]]);
  props.crops[0].visible=false;props.rails.forEach((g,i)=>g.visible=i===0);
  const fire=place(new T.Group(),32,5.5);propFire(fire);blocks.push([32,5.5,.57]);
  // The garden and cottage use the same models as the live game at their adult sizes.
  const west=bay?x-3.85:x-3;
  place(craft(add=>{
    for(let i=0;i<10;i++)add(box(x+2-west,.09,.19).translate(0,.045,i*.2-.9),'#bc8651','boards');
  }),(west+x+2)/2,3);
  if(bay){
    const side=pad(x-2.96,.5,1.82,3,.09,'#bc8651');
    side.position.y=at(x,3);
  }
  pad(35.5,1.5,2.2,1.7,1.05,'#ac7544');
  pad(35.5,1.5,2.3,1.8,.12,'#825438').position.y+=1.05;
  for(const a of [-1,1])pad(35.5+a*.63,2.38,.14,.08,1.16,'#65432e');
  pad(38,-1.45,3.8,2,1.88,'#9b6849');
  place(craft(add=>{
    for(const a of [-1,1])add(box(2.22,.16,3.3).rotateZ(-a*.36).translate(a,2.24,0),'#38625a','boards');
  }),38,-1);
  for(const [u,v] of [[38,-1],[35.5,1.5]]){
    // Leave room to pass the work yard without threading between the buildings.
    for(const a of [-1,1])pad(u+a*(u===38?1.8:.96),v+(u===38?1.38:.8),.13,.14,u===38?1.95:1.15,'#ffdea3');
  }
  // Low rail on the outer edge, with the path from the garden kept open.
  if(bay){
    for(const v of [-.9,.5,1.9]){
      pad(west+.1,v,.12,.12,.74,'#f9e3b2').position.y=at(x,3);

    }
    pad(west+.1,.5,.1,2.9,.09,'#824f35').position.y=at(x,3)+.67;
    for(let i=0;i<8;i++)blocks.push([west+.1,-.9+i*.4,.22]);
  }
  for(const [u,v,size] of [[18,-10.7,2.3],[19.4,-10.6,1.65],[24,-10.2,1.8],[29,-8,2.2],[40,3,1.7],[42,4,2.5],[30.5,7.7,1.2]]){
    const g=place(sapling(),u,v);g.scale.setScalar(size);
    blocks.push([u,v,.28]);m.trees.push({g,x:u,z:v,top:g.position.y+size*1.35,radius:size*.52,alpha:1,parts:null});
  }
  const dock=place(craft(add=>{
    for(let i=0;i<13;i++)add(box(1.6,.12,.246).translate(0,-.06,i*.25),'#b5834d','boards');
  }),28.5,9.3);
  dock.position.y=2.29;plan.dock.length=2.88;
  const ui=document.createElement('div');ui.id='homeStudy';
  ui.style.cssText='position:fixed;top:10px;left:50%;transform:translateX(-50%);z-index:90;max-width:76vw;display:flex;flex-wrap:wrap;justify-content:center;gap:3px;background:#233e39dd;padding:5px;border-radius:16px';
  const buttons=[];
  for(const [id,title] of Object.entries({door:'Porch',corner:'West edge',approach:'Approach',garden:'Garden',yard:'Storage',fields:'Fields'})){
    const b=document.createElement('button');b.textContent=title;
    b.style.cssText='font:bold 12px system-ui;padding:7px;border:0;border-radius:11px;color:#213d36;cursor:pointer';
    buttons.push(b);b.style.background=spots[id]===plan.spawn?'#ffdc8c':'#fff8df';
    b.onclick=()=>{home(...spots[id]);buttons.forEach(t=>t.style.background=t===b?'#ffdc8c':'#fff8df');};
    ui.appendChild(b);
  }
  document.body.appendChild(ui);
  return {frame(){},hold(){},tap(){return false;},spots};
}
