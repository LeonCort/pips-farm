// The shop lives in Pip's tent. Buying a decoration places it immediately.
// Moving to an occupied spot swaps the two pieces without charging again.
function islandMarket(craft,hud,bar,wallet,pack,canSleep,dawn){
  const panel=document.createElement('div');
  panel.className='tentRoom';panel.hidden=true;document.body.appendChild(panel);
  const rack=document.createElement('div');panel.appendChild(rack);
  let room,visit,selection;
  const slots=[[1.24,-1.34],[1.37,-.25],[-1.28,1.52]];
  const furniture=new Map();
  const catalogue={
    plant:['Blomkruka',8],stool:['Pall',12],light:['Golvlampa',16],goldRod:['Guldspö · längre napp',24]
  };
  function piece(k){
    return craft((add,oval)=>{
      const {bunch,board}=houseKit(add,oval);
      if(k==='plant'){
        add(cyl(.25,.17,.33,16).translate(0,.17,0),'#da6643','clay');
        add(cyl(.27,.27,.07,16).translate(0,.31,0),'#ffda88','clay');
        bunch(0,.34,0,5,.15);
      }else if(k==='stool'){
        for(const x of [-.18,.18])for(const z of [-.18,.18])board(x,.21,z,.078,.42,.078,'#86442a');
        add(cyl(.34,.34,.1,18).translate(0,.42,0),'#cb8348','wood');
        oval(0,.49,0,.32,.077,.32,'#49b1a1','cloth');
      }else{
        add(cyl(.22,.25,.07,16).translate(0,.04,0),'#935434','wood');
        add(cyl(.035,.05,1,10).translate(0,.55,0),'#c78c42','brass');
        add(cyl(.19,.32,.39,18).translate(0,1.06,0),'#ffd877','cloth');
      }
    });
  }
  function button(parent,text,click){
    const b=document.createElement('button');parent.appendChild(b);
    b.innerHTML=text;b.onclick=click;return b;
  }
  function place(k,i){
    const entry=furniture.get(k),[x,z]=slots[i];
    entry.slot=i;entry.mesh.position.set(x,0,z);
  }
  function buy(k,i){
    if(!visit||visit.phase!=='inside'||!catalogue[k])return;
    if(!furniture.has(k)){
      const price=catalogue[k][1];
      if(wallet.coins<price||k==='goldRod'&&wallet.goldRod)return;
      if(k==='goldRod')wallet.goldRod=true;
      else{
        const mesh=piece(k);room.room.add(mesh);room.obstacles.push(mesh.position);
        furniture.set(k,{mesh,slot:slots.findIndex((_,j)=>![...furniture.values()].some(e=>e.slot===j))});
      }
      wallet.coins-=price;brookSound('basket');
    }
    if(k!=='goldRod'){
      const old=furniture.get(k).slot;
      if(!slots[i])i=old;
      for(const [key,e] of furniture)if(e.slot===i)place(key,old);
      place(k,i);
    }
    menu();
  }
  function menu(k){
    selection=k;rack.innerHTML='';
    if(!k)return;
    const label=document.createElement('strong');rack.appendChild(label);
    label.innerHTML=pack.icons.coin+wallet.coins+' · '+(k==='shop'?'Tältbutiken':'Välj plats');
    if(k==='shop'){
      for(const [key,[name,price]] of Object.entries(catalogue)){
        const have=furniture.has(key),rod=key==='goldRod';
        const b=button(rack,name+' · '+(have?'Flytta':rod&&wallet.goldRod?'Köpt':price+' mynt'),()=>rod?buy(key):menu(key));
        b.disabled=rod&&wallet.goldRod||!have&&wallet.coins<price;
      }
    }else ['Vid väggen','Till höger','Vid sängen'].forEach((name,i)=>button(rack,name,()=>buy(k,i)));
    button(rack,'Stäng',()=>menu());
  }
  const nav=document.createElement('div');panel.appendChild(nav);
  const exit=button(nav,'Gå ut',()=>{
    if(selection){menu();return;}
    if(visit?.phase==='inside')leave();
  });
  button(nav,'Butik',()=>{if(visit?.phase==='inside')menu('shop');});
  const bed=button(nav,'Sov',()=>{
    if(!canSleep()||selection||visit?.phase!=='inside')return;
    room.stop();visit.phase='settle';nav.hidden=true;
  });
  function enter(){
    if(!room)room=brookBedroom(craft,1,false);
    visit={phase:'inside',time:0};panel.hidden=nav.hidden=false;
    hud.hidden=bar.hidden=true;bed.hidden=!canSleep();
    for(const ev of ['pointerdown','pointermove','pointerup','pointercancel'])panel['on'+ev]=e=>{
      if(!selection&&visit.phase==='inside'&&e.target===panel)room.touch(e);
    };
  }
  function leave(){
    room.stop();visit=null;panel.hidden=true;hud.hidden=bar.hidden=false;
  }
  function frame(dt){
    if(visit.phase==='inside'&&!selection)room.move(dt);
    if(visit.phase==='settle')visit.time+=dt;
    room.draw(Math.min(1,visit.time/1.82),bed);
    if(visit.time>2.42){leave();dawn();}
    return true;
  }
  return {enter,frame,bed,exit,buy,furniture,get visit(){return visit;},key:(k,down)=>room.key(k,down)};
}
