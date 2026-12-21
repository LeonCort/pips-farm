// First Morning home growth. Doors share the same half-tile clearance map in
// the workshop preview, at dawn, in the editor and when Pip comes back through.
const hmWings=[
  {id:'rear',name:'Bakre rummet',turn:0,level:3,ink:'#37776e'},
  {id:'left',name:'Vänstra rummet',turn:1,level:4,ink:'#a04d36'},
  {id:'right',name:'Högra rummet',turn:3,level:5,ink:'#52619c'},
  {id:'loft',name:'Övervåningen',turn:1,level:6,stairs:1,ink:'#26796b'},
  {id:'cellar',name:'Källaren',turn:3,level:7,stairs:-1,ink:'#775392'}
];
const hmStyles=[
  ['roof',2,'Tak',['#d15b3b','#387e84','#655b98']],
  ['mailbox',2,'Brevlåda',['#bd3c35','#459588','#4273a8']],
  ['door',3,'Dörr',['','#467b92','#aa4537']],
  ['siding',4,'Fasad',['#ffefcf','#b7d5bb','#e7b5a3']],
  ['style',4,'Husstil',['#c17a42','#6f3d2c']],
  ['side',5,'Flytta lådan',['left','right']]
];
function hmStyleOptions(s,key){
  const options=hmStyles.find(o=>o[0]===key)[3];
  const bonus={roof:'#46704b',door:'#7c4481',siding:'#a7c8e3'};
  return s.level===7&&!s.balance&&bonus[key]?[...options,bonus[key]]:options;
}
function hmWingValid(s){
  if(!hmStyles.every(([k,min,,choices])=>s[k]===undefined||s.level>=min&&Number.isInteger(s[k])&&s[k]>=0&&s[k]<hmStyleOptions(s,k).length))return false;
  if(s.rooms===undefined)return true;
  return !!s.rooms&&typeof s.rooms==='object'&&!Array.isArray(s.rooms)&&Object.entries(s.rooms).every(([id,o])=>
    hmWings.some(w=>w.id===id&&s.level>=w.level)&&o&&Number.isInteger(o.wall)&&!!hmWalls[o.wall]&&
    Number.isInteger(o.floor)&&!!hmFloors[o.floor]&&typeof o.dim==='boolean'&&
    (o.accent===undefined||Number.isInteger(o.accent)&&!!hmWalls[o.accent]));
}
function hmWidth(id,level){return !id?hmStages[level].size:id==='loft'||id==='cellar'?10:6;}
// The rooms to the left and right lie beside the main one. Their only door is on
// the wall they share with it. It has no id: that is the way home.
const hmBesideMain=id=>id==='left'||id==='right';
function hmDoors(level,tiles,wing){
  const reach=tiles*hmStep-.825,own=hmWings.find(w=>w.id===wing);
  const list=!wing?hmWings.filter(w=>level>=w.level):hmBesideMain(wing)?[{...own,id:'',name:'Stora rummet',turn:4-own.turn}]:[];
  return list.map(w=>{
    const sign=w.turn===1?-1:w.turn===3?1:0;
    // The reserved bay holds the steps and, behind them, one clear half-tile
    // row. That landing is the walking goal and where Pip steps off again.
    // solid is what is drawn. block also fills the sliver out to the side wall,
    // so nobody can walk in behind the railing.
    const inner=1.75,wall=tiles*hmStep+.08;
    if(w.stairs)return {...w,x:sign*2.75,z:reach,a:1.1,b:.825,
      solid:{x:sign*2.75,z:reach+.275,a:1,b:.55},
      block:{x:sign*(inner+wall)/2,z:reach+.275,a:(wall-inner)/2,b:.55},landing:{x:sign*2.2,z:reach-.55}};
    return {...w,x:sign*reach,z:sign?0:-reach,a:sign?.825:1.1,b:sign?1.1:.825};
  });
}
// One list places the window art, its daylight and the wall space to keep free.
// Every new pane stays inside the area the first windows already kept free, so
// no placed clock can end up behind one.
// A room behind the back wall leaves no view there, so its windows go.
const hmRear=hmWings.find(w=>w.id==='rear').level;
function hmWindows(w,wing,level=0){
  if(!wing&&level>=hmRear)return [];
  const size=wing==='cellar'?{y:2.42,a:.5,b:.27}:{y:1.8,a:.77,b:.84};
  return [-1,1].map(s=>({x:s*w*.6,...size}));
}
// The open front, for a room that is entered from there.
function hmPorch(wing){
  return hmBesideMain(wing)?{half:0,length:0,exit:9,rise:0}:{half:1.04,length:1.48,exit:.87,rise:wing==='loft'?-.47:0};
}
// Brushing past the steps is not a wish to climb them. A tap has to land on
// them. Keys have to push straight in, or forward and toward the stair's side.
// Anything else slides along the edge.
function hmClimbs(s,dx,dz,target){
  return target?Math.sign(s.x)*target.x>Math.abs(s.x)-s.a-.23&&target.z>s.z-s.b-.23:
    !dx||!dz||Math.sign(s.x)*dx>0&&dz>0;
}
// Fieldstone up to the window line, laid in broken courses on three walls.
function hmStoneWall(b,w,d){
  const tones=['#9c8d86','#b3a398','#87797a','#a7978c','#93827c'];
  const top=1.12,rows=4,h=top/rows;
  const course=(length,put)=>{
    for(let j=0;j<rows;j++){
      const n=Math.round(length/.74),size=length/n;
      for(let i=j%2?-1:0;i<n;i++){
        const from=Math.max(0,(i+(j%2?.5:0))*size),to=Math.min(length,(i+(j%2?1.5:1))*size);
        const cut=((i+2)*7+j*5)%5;
        put((from+to)/2-length/2,(j+.5)*h,to-from-.028,h-.026,.012*(cut%3),tones[cut]);
      }
    }
  };
  b(0,top/2,-d+.012,w*2,top,.09,'#5f5352','stone');
  course(w*2,(u,y,l,t,out,c)=>b(u,y,-d+.052+out/2,l,t,.06+out,c,'stone'));
  for(const a of [-1,1]){
    b(a*(w-.06),top/2,0,.045,top,2*d,'#5f5352','stone');
    course(d*2,(u,y,l,t,out,c)=>b(a*(w-.09-out/2),y,u,.04+out,t,l,c,'stone'));
  }
}
// One heavy beam above everything a child can hang, with cut joist ends.
function hmCellarBeam(b,w,d){
  const wood='#7a4a30',dark='#573a30';
  b(0,3.05,-d+.13,w*2+.3,.25,.3,wood);
  for(let x=-w+.56;x<w;x+=1.1)b(x,3.08,-d+.32,.17,.17,.13,dark);
  for(const a of [-1,1]){
    b(a*w,3.03,0,.27,.29,2*d+.24,wood);
    b(a*(w-.04),1.45,d-.02,.2,2.9,.17,wood);
  }
}
// The back wall climbs into a gable. Its roof only leans outward and upward,
// so neither the floor grid nor a wall item is ever behind a rafter.
function hmAttic(add,b,w,d){
  const base=2.9,rise=1.2,ang=Math.atan2(rise,w),len=Math.hypot(w,rise),dark='#80492c',oak='#a86238';
  const gable=new T.Shape();gable.moveTo(-w,0);gable.lineTo(w,0);gable.lineTo(0,rise);
  add(new T.ExtrudeGeometry(gable,{depth:.09,bevelEnabled:false}).translate(0,base,-d-.05),'#f0cd97','boards');
  for(let i=1;i<5;i++)b(0,base+i*.23,-d+.045,2*w*(1-i*.23/rise)-.1,.022,.012,'#d3a26c');
  for(const a of [-1,1]){
    const slope=(x,y,z,l,h,t,c,kind)=>b(a*x,y,z,l,h,t,c,kind,-a*ang);
    slope(w/2+.12,base+rise/2+.09,-d+.05,len+.42,.15,.32,dark);
    slope(w/2+.14,base+rise/2+.205,-d+.03,len+.52,.075,.42,'#c4583a','clay');
    b(a*w*.3,base+rise*.33,-d+.1,.13,rise*.66,.1,oak);
    // Sawn rafter ends continue the same pitch along both side walls.
    for(let z=-d+.62;z<d;z+=.98)slope(w+.12,2.96,z,.62,.13,.13,oak);
    b(a*w,2.86,0,.2,.12,2*d+.2,dark);
  }
  b(0,base+rise*.32,-d+.11,w*1.18,.12,.12,oak);
  b(0,base+rise*.5,-d+.1,.16,rise*.95,.1,oak);
}
// Arrival from the stairs. Upstairs the steps sink away from the floor and Pip
// follows them (porch.rise). Steps climbing toward the camera would hide their
// own treads, so the cellar has a flat landing with its flight in profile.
function hmArrival(add,oval,b,d,down){
  const umber='#573a30',post=(x,y,z)=>{
    b(x,y+.17,z,.1,.72,.1,umber);oval(x,y+.58,z,.088,.088,.088,'#ffb74c','brass');
  };
  if(down){
    const run=.24,rise=.14;
    for(let i=0;i<5;i++){
      const z=d+.1+run*(i+.5),y=-rise*(i+1);
      b(0,y,z,2.02,.075,run+.04,['#ffe5af','#efca93','#cfa67d','#a57f68','#7b5c55'][i]);
      b(0,y+rise/2+.02,z-run/2,2.02,rise,.03,'#8a5236');
    }
    // A small edge closes the gap between the boards and the first step.
    b(0,-.03,d+.09,2.02,.07,.07,umber);
    for(const a of [-1,1]){post(a*1.09,0,d+.12);post(a*1.09,-.6,d+1.22);}
    return;
  }
  b(0,-.13,d+.62,2.08,.22,1.14,'#8f8280','stone');
  for(const x of [-.69,0,.69])for(const v of [0,1])b(x,-.005,d+.35+v*.54,.67,.05,.52,(x>0)===!!v?'#c0b0a1':'#ad9e93','stone');
  for(let i=0;i<5;i++){
    const x=-1.2-.31*i,h=.13*(i+1);
    b(x,(h-.24)/2,d+.72,.31,h+.24,.9,['#7f7371','#877b77','#8f827d','#978a84','#9f928a'][i],'stone');
    b(x,h,d+.72,.325,.055,.94,'#ecd8b8','stone');
    if(i%2===0)post(x,h,d+1.16);
  }
}
// The way down is a real opening. Everything laid on the floor goes around it.
function hmWell(doors){
  const s=doors?.find(d=>d.stairs<0)?.solid;
  return s&&{left:s.x-s.a+.05,right:s.x+s.a-.05,back:s.z-s.b+.05,front:s.z+s.b-.05};
}
function hmAround(x1,x2,z1,z2,hole){
  if(!hole||x2<=hole.left||x1>=hole.right||z2<=hole.back||z1>=hole.front)return [[x1,x2,z1,z2]];
  const back=Math.max(z1,hole.back),front=Math.min(z2,hole.front);
  return [[x1,x2,z1,back],[x1,x2,front,z2],[x1,hole.left,back,front],[hole.right,x2,back,front]]
    .filter(([a,b,c,d])=>b-a>.004&&d-c>.004);
}
function hmStairwell(craft,room,door){
  const h=hmWell([door]),w=h.right-h.left,d=h.front-h.back,x=(h.left+h.right)/2,z=(h.back+h.front)/2,deep=1.04;
  room.scene.add(craft((add,oval)=>{
    const {board:b,umber}=houseKit(add,oval);
    // Steps start level with the floor by the entrance and sink into shadow.
    ['#ffe5af','#cf9f5f','#80562f','#33251c','#15100e'].forEach((c,i)=>{
      const y=-.09-.19*i,run=w/5;
      b(h.left+run*(i+.5),(y-deep)/2,z,run,y+deep,d,c);
      b(h.left+run*(i+1)-.03,y+.006,z,.06,.02,d,['#573a30','#573a30','#ecc68f','#b08d69','#2a1f1a'][i]);
    });
    // The camera sees only the upper half, so the dark has to start there.
    for(let i=0;i<5;i++)b(x,-.13-.2*i,h.back+.012,w,.19,.024,['#6a5445','#382a23','#1c1512','#120d0c','#0d0a09'][i],'stone');
    for(let i=0;i<5;i++)b(h.right-.012,-.13-.2*i,z,.024,.19,d,['#5c493d','#30241e','#181210','#100c0b','#0b0808'][i],'stone');
    // A painted rim marks the edge. The far side stays open to the landing.
    for(const [px,pz,pw,pd] of [[x,h.back-.03,w+.12,.06],[x,h.front+.03,w+.12,.06],[h.right+.03,z,.06,d]])
      b(px,.022,pz,pw,.052,pd,umber);
    // Guard the deep end only, so the sinking steps stay in plain view.
    for(const pz of [h.back,h.front]){
      b(h.right+.03,.27,pz,.08,.54,.08,umber);oval(h.right+.03,.57,pz,.078,.078,.078,'#ffb74c','brass');
    }
    b(h.right+.03,.44,z,.055,.065,d,'#ffe5af');
  }));
  // Below the cut-away front the shaft would hang in the dark. This sheet only
  // writes depth, before the shaft draws, so the backdrop shows through.
  const veil=new T.Mesh(new T.PlaneGeometry(w+.3,deep+.2).translate(x,-deep/2-.13,h.front+.02),
    new T.MeshBasicMaterial({colorWrite:false}));
  veil.renderOrder=-1;room.scene.add(veil);
}
function hmDoorArt(craft,room){
  for(const door of room.doors){
    if(door.stairs<0){hmStairwell(craft,room,door);continue;}
    if(door.stairs){
      const stair=craft((add,oval)=>{
        const {board:b,cream,umber}=houseKit(add,oval);
        b(0,.044,0,1.99,.082,1.1,umber);
        for(let i=0;i<5;i++){
          const h=.14+.127*(4-i),x=(i-2)*.38;
          b(x,h/2,0,.38,h,1.01,door.ink);
          b(x,h,0,.385,.063,1.05,cream);
          // Rail on the near side only, open toward the landing.
          b(x,(h+.43)/2,.495,.085,h+.43,.085,umber);
          oval(x,h+.46,.495,.078,.078,.078,'#ffb74c','brass');
        }
      });
      stair.position.set(door.solid.x,0,door.solid.z);room.scene.add(stair);continue;
    }
    // A pair of panelled doors, as between two rooms. Planks, a porthole or a
    // doorstep would say that it leads outside.
    const frame=craft((add,oval)=>{
      const {board:b}=houseKit(add,oval),z=-room.d+.14,cream='#ffe8bb',wood='#e3b27a',light='#f2cb98';
      b(0,1.05,z,1.74,2.1,.06,'#6d4632');
      b(0,.016,z+.09,1.74,.032,.16,'#a4673f');
      for(const s of [-1,1]){
        b(s*.415,1.05,z+.05,.8,2.04,.07,wood,'sandedWood');
        for(const [y,h] of [[1.62,.68],[.99,.36],[.43,.54]]){
          b(s*.415,y,z+.085,.56,h,.03,'#c48e58','sandedWood');
          b(s*.415,y,z+.1,.48,h-.09,.036,light,'sandedWood');
        }
        // One coloured tile per leaf tells the rooms apart.
        b(s*.415,1.62,z+.123,.2,.2,.02,door.ink,'satinEnamel',.785);
        oval(s*.09,1.02,z+.135,.048,.048,.045,'#ffb74c','brass');
        b(s*.93,1.1,z+.05,.17,2.2,.12,cream);
      }
      b(0,2.25,z+.05,2.05,.17,.12,cream);
      b(0,2.35,z+.06,2.14,.045,.16,'#e9c48c');
    });
    frame.rotation.y=door.turn*Math.PI/2;room.scene.add(frame);
  }
}
// Expand by replaying the committed groups against the new room. Keep every
// unaffected placement. If a packed layout walls off a door, reserve a central
// path and retry. Each expansion adds more slots than this floor can displace.
function hmReflow(data,level,bedFirst=false,wing=''){
  const tiles=hmWidth(wing,level),doors=hmDoors(level,tiles,wing),w=tiles*hmStep+.08;
  const room={tiles,doors,w,d:tiles*hmStep+.12,porch:hmPorch(wing),windows:hmWindows(w,wing,level)};
  const entry=room.porch.half?{x:0,z:room.d-.5}:hmEntry(room);
  const source=data.filter(o=>!o.on).map(o=>hmSnap({...o},o.x,o.z,tiles,tiles));
  // Beds choose first, and the child's own first bed before any other.
  const rank=o=>hmIsBed(o)?o.key in hmFirst?2:1:0;
  const floor=source.filter(hmSolid).sort((a,b)=>rank(b)-rank(a));
  let placed=[],pending=[],packed=[];
  function clear(o){
    return !(room.porch.half&&o.z+o.b>(tiles-2)*hmStep+.001&&Math.abs(o.x)<.55+o.a-.001)&&
      !doors.some(d=>hmOverlap(o,d))&&!placed.some(v=>hmSolid(v)&&hmOverlap(v,o));
  }
  for(const o of floor)(!bedFirst&&clear(o)?placed:pending).push(o);
  if(!hmRoute(placed,entry,room)){
    placed=[];pending=[];
    for(const o of floor)(clear(o)&&hmRoute([...placed,o],entry,room)?placed:pending).push(o);
  }
  // Lamps in the ceiling never move. A wide screen has to keep clear of them.
  placed.push(...source.filter(o=>o.ceiling));
  for(const o of source.filter(o=>o.wall)){
    if(hmWallFits(o,room)&&!placed.some(v=>hmClash(o,v,room)))placed.push(o);else pending.push(o);
  }
  for(const [n,o] of pending.entries()){
    const spots=[];
    for(const turn of o.wall?[o.turn,...[0,1,3].filter(t=>t!==o.turn)]:[o.turn]){
      for(let x=1-tiles;x<tiles;x++)for(let z=o.wall?-1.5:1-tiles;z<(o.wall?2:tiles);z++){
        const p=hmSnap({...o,turn},x*hmStep,z*hmStep,tiles,tiles);
        p.dist=(p.x-o.x)**2+(p.z-o.z)**2+(turn===o.turn?0:1000);
        spots.push(p);
      }
    }
    const match=spots.sort((a,b)=>a.dist-b.dist).find(p=>p.wall?
      hmWallFits(p,room)&&!placed.some(v=>hmClash(p,v,room)||v.wall&&v.turn===p.turn&&hmOverlap(p,v)):
      !placed.some(v=>hmClash(p,v,room))&&clear(p)&&hmRoute([...placed.filter(hmSolid),p],entry,room));
    if(match)placed.push(match);
    else if(!wing&&hmIsBed(o)&&!placed.some(hmIsBed)&&!pending.slice(n+1).some(hmIsBed))return bedFirst?null:hmReflow(data,level,true);
    else packed.push(...data.filter(v=>v.on===o.key));
  }
  // Slide a rug off a new opening. With no free floor left it goes to storage.
  const rugs=source.filter(o=>o.rug),off=rugs.filter(o=>hmOverHole(o,doors));
  const laid=rugs.filter(o=>!off.includes(o));
  for(const o of off){
    let best;
    for(let x=1-tiles;x<tiles;x++)for(let z=1-tiles;z<tiles;z++){
      const p=hmSnap({...o},x*hmStep,z*hmStep,tiles,tiles);
      p.dist=(p.x-o.x)**2+(p.z-o.z)**2;
      if((!best||p.dist<best.dist)&&!hmOverHole(p,doors)&&!laid.some(v=>hmOverlap(p,v)))best=p;
    }
    if(best)laid.push(best);
  }
  placed.push(...laid);
  const byKey=new Map(placed.map(o=>[o.key,o]));
  const pieces=[];
  for(const item of data){
    const host=byKey.get(item.on||item.key);
    if(host)pieces.push({...item,...(item.on?hmSlotPos(host,item.slot):{x:host.x,z:host.z,turn:host.turn})});
  }
  return {pieces,packed,moved:pending.length+off.length};
}
// Use the same layout in the mayor's proposal and at home. Gold
// marks the addition, teal marks the rooms the child already owns.
function hmPlanIcon(level){
  let map='<svg viewBox="0 0 96 76" aria-hidden="true" fill="#68b8a7" stroke="#674231" stroke-width="3">';
  if(level>=6)return map+'<rect x="10" y="13" width="76" height="48" rx="8" fill="#ffcc5e"/><path transform="rotate('+(level===6?0:180)+' 48 37)" d="M48 53V21M33 36L48 21L63 36" stroke-linejoin="round" stroke-width="7" fill="none"/></svg>';
  for(const [min,x,y,w] of [[2,31,34,34],[3,34,3,28],[4,1.5,37,26],[5,68.5,37,26]]){
    if(level<min)continue;
    map+='<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+w+'" rx="5" '+(level===min?'fill="#ffcc5e"':'')+'/>';
    if(level===min)map+='<path stroke-linecap="round" d="M'+(x+w/2-6)+' '+(y+w/2)+'h12m-6 -6v12"/>';
  }
  return map+'<path d="M42 70h12" stroke-width="5" stroke-linecap="round"/></svg>';
}
// Homes from before the side doors keep everything. What stands in the new way
// in, or hangs on its wall, moves over. Without a free spot it goes to storage.
function hmFitSides(list,packed,level){
  for(const {id} of hmWings.filter(w=>hmBesideMain(w.id)&&level>=w.level)){
    const mine=list.filter(o=>o.room===id);
    if(!mine.length)continue;
    const plan=hmReflow(mine.map(({room,...o})=>o),level,false,id);
    if(!plan.moved)continue;
    list=list.filter(o=>o.room!==id).concat(plan.pieces.map(o=>({...o,room:id})));packed=packed.concat(plan.packed);
  }
  return [list,packed];
}
