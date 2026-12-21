// First Morning home growth. Doors share the same half-tile clearance map in
// the workshop preview, at dawn, in the editor and when Pip comes back through.
const hmWings=[
  {id:'rear',name:'Bakre rummet',turn:0,level:3,ink:'#37776e'},
  {id:'left',name:'Vänstra rummet',turn:1,level:4,ink:'#a04d36'},
  {id:'right',name:'Högra rummet',turn:3,level:5,ink:'#52619c'}
];
const hmStyles=[
  ['roof',2,'Tak',['#d15b3b','#387e84','#655b98']],
  ['mailbox',2,'Brevlåda',['#bd3c35','#459588','#4273a8']],
  ['door',3,'Dörr',['','#467b92','#aa4537']],
  ['siding',4,'Fasad',['#f3d091','#b7d5bb','#e7b5a3']],
  ['style',4,'Husstil',['#ffdfaa','#814531']],
  ['side',5,'Flytta lådan',['left','right']]
];
function hmWingValid(s){
  if(!hmStyles.every(([k,min,,choices])=>s[k]===undefined||s.level>=min&&Number.isInteger(s[k])&&s[k]>=0&&s[k]<choices.length))return false;
  if(s.rooms===undefined)return true;
  return !!s.rooms&&typeof s.rooms==='object'&&!Array.isArray(s.rooms)&&Object.entries(s.rooms).every(([id,o])=>
    hmWings.some(w=>w.id===id&&s.level>=w.level)&&o&&Number.isInteger(o.wall)&&!!hmWalls[o.wall]&&
    Number.isInteger(o.floor)&&!!hmFloors[o.floor]&&typeof o.dim==='boolean'&&
    (o.accent===undefined||Number.isInteger(o.accent)&&!!hmWalls[o.accent]));
}
function hmDoors(level,tiles){
  const reach=tiles*hmStep-.825;
  return hmWings.filter(w=>level>=w.level).map(w=>{
    const sign=w.turn===1?-1:w.turn===3?1:0;
    return {...w,x:sign*reach,z:sign?0:-reach,a:sign?.825:1.1,b:sign?1.1:.825};
  });
}
function hmDoorArt(craft,room){
  for(const door of room.doors){
    const frame=craft((add,oval)=>{
      const {board:b}=houseKit(add,oval),z=-room.d+.21;
      b(0,1.07,z,1.83,2.14,.11,'#4c302d');
      for(let i=-3;i<=3;i++)b(i*.228,1.03,z+.07,.219,2.04,.06,door.ink);
      for(const s of [-1,1]){
        b(s*.91,1.13,z+.09,.15,2.26,.14,'#ffe5ae');
        b(s*.9,.14,z+.12,.21,.28,.18,'#935134');
        b(0,1.02+s*.72,z+.13,1.57,.097,.06,'#774732');
      }
      b(0,2.21,z+.1,2.05,.17,.17,'#ffe5ae');
      b(0,2.34,z+.09,2.17,.1,.22,'#86452a');
      b(0,.044,z+.19,1.85,.074,.44,'#c38b50');
      oval(.54,.91,z+.22,.094,.094,.08,'#ffb74c','brass');
      oval(0,1.4,z+.14,.3,.3,.04,'#ffd989','brass');
      oval(0,1.4,z+.17,.236,.236,.038,'#8dccd5','glass');
      b(0,1.4,z+.22,.036,.46,.03,'#fff0c8');
      b(0,1.4,z+.22,.46,.036,.03,'#fff0c8');
    });
    frame.rotation.y=door.turn*Math.PI/2;room.scene.add(frame);
  }
}
// Expand by replaying the committed groups against the new room. Keep every
// unaffected placement. If a packed layout walls off a door, reserve a central
// path and retry. Each expansion adds more slots than this floor can displace.
function hmReflow(data,level,bedFirst=false){
  const tiles=hmStages[level].size,doors=hmDoors(level,tiles);
  const room={tiles,doors,w:tiles*hmStep+.08,d:tiles*hmStep+.12,porch:{half:1.04}};
  const entry={x:0,z:room.d-.5};
  const source=data.filter(o=>!o.on).map(o=>hmSnap({...o},o.x,o.z,tiles,tiles));
  const floor=source.filter(hmSolid).sort((a,b)=>Number(b.key==='bed')-Number(a.key==='bed'));
  let placed=[],pending=[],packed=[];
  function clear(o){
    return !(o.z+o.b>(tiles-2)*hmStep+.001&&Math.abs(o.x)<.55+o.a-.001)&&
      !doors.some(d=>hmOverlap(o,d))&&!placed.some(v=>hmSolid(v)&&hmOverlap(v,o));
  }
  for(const o of floor)(!bedFirst&&clear(o)?placed:pending).push(o);
  if(!hmRoute(placed,entry,room)){
    placed=[];pending=[];
    for(const o of floor)(clear(o)&&hmRoute([...placed,o],entry,room)?placed:pending).push(o);
  }
  for(const o of source.filter(o=>o.wall)){
    if(hmWallFits(o,room))placed.push(o);else pending.push(o);
  }
  for(const o of pending){
    const spots=[];
    for(const turn of o.wall?[o.turn,...[0,1,3].filter(t=>t!==o.turn)]:[o.turn]){
      for(let x=1-tiles;x<tiles;x++)for(let z=o.wall?-1.5:1-tiles;z<(o.wall?2:tiles);z++){
        const p=hmSnap({...o,turn},x*hmStep,z*hmStep,tiles,tiles);
        p.dist=(p.x-o.x)**2+(p.z-o.z)**2+(turn===o.turn?0:1000);
        spots.push(p);
      }
    }
    const match=spots.sort((a,b)=>a.dist-b.dist).find(p=>p.wall?
      hmWallFits(p,room)&&!placed.some(v=>v.wall&&v.turn===p.turn&&hmOverlap(p,v)):
      clear(p)&&hmRoute([...placed.filter(hmSolid),p],entry,room));
    if(match)placed.push(match);
    else if(o.key==='bed')return bedFirst?null:hmReflow(data,level,true);
    else packed.push(...data.filter(v=>v.on===o.key));
  }
  placed.push(...source.filter(o=>o.rug||o.ceiling));
  const byKey=new Map(placed.map(o=>[o.key,o]));
  const pieces=[];
  for(const item of data){
    const host=byKey.get(item.on||item.key);
    if(host)pieces.push({...item,x:host.x,z:host.z,turn:item.on?item.turn:host.turn});
  }
  return {pieces,packed,moved:pending.length};
}
// Use the same layout in the mayor's proposal and at home. Gold
// marks the addition, teal marks the rooms the child already owns.
function hmPlanIcon(level){
  let map='<svg viewBox="0 0 96 76" aria-hidden="true" fill="#68b8a7" stroke="#674231" stroke-width="3">';
  for(const [min,x,y,w] of [[2,31,34,34],[3,34,3,28],[4,1.5,37,26],[5,68.5,37,26]]){
    if(level<min)continue;
    map+='<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+w+'" rx="5" '+(level===min?'fill="#ffcc5e"':'')+'/>';
    if(level===min)map+='<path stroke-linecap="round" d="M'+(x+w/2-6)+' '+(y+w/2)+'h12m-6 -6v12"/>';
  }
  return map+'<path d="M42 70h12" stroke-width="5" stroke-linecap="round"/></svg>';
}
