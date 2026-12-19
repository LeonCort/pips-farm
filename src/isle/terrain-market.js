// One live rig changes scenes with Pip. Cloning the group can leave the
// skinned coat bound to the outdoor skeleton while the face walks indoors.
function islandMarket({craft,hud,bar,wallet,pack,stage,dawn,people,gear,bag,owned,complete,equip,mail}){
  const panel=document.createElement('div');
  panel.className='tentRoom';panel.hidden=true;document.body.appendChild(panel);
  const rack=document.createElement('div'),nav=document.createElement('div');
  panel.appendChild(rack);panel.appendChild(nav);
  const rooms={},keys=new Set(),furniture=new Map(),goods=new Set(['bed']);
  const shop={plant:['Blomkruka',8],stool:['Pall',12],light:['Golvlampa',16],goldRod:['Guldspö · snabbare fisk',24]};
  const recipes={rod:{wood:2},net:{wood:1,stone:1}};
  let room,visit,dialog,edit,visitor,pointer,target,clock=0,last='',current;
  const pos=pip.position;
  function button(parent,text,click){
    const b=document.createElement('button');parent.appendChild(b);
    b.innerHTML=text;b.onclick=click;return b;
  }
  function close(){
    rack.innerHTML='';dialog=null;last='';nav.hidden=false;
  }
  function menu(title){
    close();keys.clear();pointer=target=null;nav.hidden=true;
    const label=document.createElement('strong');label.innerHTML=title;rack.appendChild(label);
    dialog={};
  }
  function note(text){menu(text);button(rack,'Okej',close);dialog.ok=close;}
  function speak(){
    const job=stage();
    if(job.actor!=='host'){
      note(job.tip||'Vilken dag! Titta gärna på våra fynd.');return;
    }
    menu('');
    const next=()=>{
      if(dialog.writer.finish())return;
      close();complete(job);
      if(job.reward&&owned.has(job.reward))note((pack.icons[job.reward]||'')+' '+pack.names[job.reward]+' ligger i ryggsäcken!');
    };
    const card=button(rack,'',next);
    dialog.writer=morningCard(card,dayCard(job),k=>pack.icons[k],pack.names);
    dialog.ok=next;
  }
  function buy(k){
    if(visit?.owner!=='host'||!shop[k]||goods.has(k)||wallet.coins<shop[k][1])return;
    wallet.coins-=shop[k][1];goods.add(k);
    if(k==='goldRod')wallet.goldRod=true;
    brookSound('basket');note(k==='goldRod'?'Nu nappar fisken snabbare!':'Din nya möbel väntar i ditt tält!');
  }
  function craftTool(k){
    const cost=recipes[k];
    if(visit?.owner!=='host'||!cost||owned.has(k)||k==='rod'&&stage().kind!=='fish')return;
    if(!Object.entries(cost).every(([item,num])=>bag[item]>=num))return;
    for(const [item,num] of Object.entries(cost))bag[item]-=num;
    equip(k);brookSound('morning');note(pack.icons[k]+' '+pack.names[k]+' är klar!');
  }
  function store(mode){
    const build=mode==='craft',home=mode==='home';
    menu(home?'Möblera':build?'Verkstaden':'Öboden · '+pack.icons.coin+wallet.coins);
    const grid=document.createElement('section');rack.appendChild(grid);
    const buttons=[];
    for(const k of home?goods:Object.keys(build?recipes:shop)){
      if(home&&k==='goldRod')continue;
      const name=k==='bed'?'Fältsäng':build?pack.names[k]:shop[k][0];
      const done=build?owned.has(k):!home&&goods.has(k);
      const cost=build?Object.entries(recipes[k]):[];
      const locked=build&&k==='rod'&&stage().kind!=='fish'&&!done;
      const info=home?(furniture.has(k)?'Flytta':'Placera'):done?'✓':locked?'Fråga björnen':build?
        cost.map(([item,num])=>pack.icons[item]+bag[item]+'/'+num).join(' '):pack.icons.coin+shop[k][1];
      const tile=button(grid,pack.icons[k]+'<span>'+name+'</span><small>'+info+'</small>',()=>home?decorate(k):build?craftTool(k):buy(k));
      tile.disabled=locked||done||!home&&(build?cost.some(([item,num])=>bag[item]<num):wallet.coins<shop[k][1]);
      buttons.push(tile);
    }
    buttons.push(button(rack,'Stäng',close));
    let index=buttons.findIndex(b=>!b.disabled);
    const highlight=()=>{
      buttons.forEach((b,i)=>b.className=i===index?'campSelected':'');
      buttons[index].scrollIntoView?.({block:'nearest'});
    };
    dialog.move=step=>{
      index=(index+step+buttons.length)%buttons.length;
      highlight();
    };
    dialog.ok=()=>buttons[index].click();
    highlight();
  }
  function resize(o,constrain=false){
    const long=o.key==='bed';
    o.a=long?(o.turn%2?1.06:.59):.36;o.b=long?(o.turn%2?.59:1.06):.36;
    if(constrain){
      const limitX=room.w-o.a-.22,limitZ=room.d-o.b-.09;
      o.x=clamp(o.x,-limitX,limitX);o.z=clamp(o.z,-limitZ,limitZ);
    }
    o.mesh.rotation.y=o.turn*Math.PI/2;
    o.mesh.position.set(o.x,0,o.z);
  }
  const overlap=(x,z,a,b,o)=>Math.abs(x-o.x)<a+o.a&&Math.abs(z-o.z)<b+o.b;
  function valid(o){
    return Math.abs(o.x)+o.a<room.w-.21&&Math.abs(o.z)+o.b<room.d-.08&&
      !(o.z+o.b>room.d-1.6&&Math.abs(o.x)<.95+o.a)&&
      !overlap(pos.x,pos.z,.25,.25,o)&&!room.obstacles.some(b=>overlap(o.x,o.z,o.a,o.b,b));
  }
  function decorate(k){
    if(visit.owner!=='pip'||!goods.has(k)||edit)return;
    close();keys.clear();pointer=target=null;
    const old=furniture.get(k);
    if(old){room.obstacles.splice(room.obstacles.indexOf(old),1);old.mesh.visible=false;}
    edit={key:k,x:old?.x??(k==='bed'?-.875:-1.5),z:old?.z??-1.125,turn:old?.turn||0,mesh:campFurnishing(craft,k)};
    room.scene.add(edit.mesh);
    for(const o of edit.mesh.children)if(o.material){
      o.material=o.material.clone();o.material.transparent=true;o.material.opacity=.72;
    }
    adjust();
  }
  function adjust(dx=0,dz=0,spin=0){
    edit.turn=(edit.turn+spin)%4;
    edit.x+=dx;edit.z+=dz;
    resize(edit,true);last='';
  }
  function confirm(cancel=false){
    if(!edit||!cancel&&!valid(edit))return;
    const old=furniture.get(edit.key);
    if(cancel&&old){old.mesh.visible=true;room.obstacles.push(old);}
    if(!cancel){
      if(edit.key==='light'){
        const i=room.obstacles.findIndex(o=>o.portable);
        if(i>=0)room.obstacles.splice(i,1);
      }
      if(old)room.scene.remove(old.mesh);
      const entry={...edit,mesh:campFurnishing(craft,edit.key)};
      resize(entry);room.scene.add(entry.mesh);room.obstacles.push(entry);furniture.set(edit.key,entry);
      brookSound('fabric');
    }
    room.scene.remove(edit.mesh);edit=null;last='';
  }
  function sleep(){
    if(visit?.owner!=='pip'||stage().id!=='rest'||!furniture.has('bed')||dialog||edit)return;
    visit.phase='settle';visit.time=0;visit.from=pos.clone();nav.hidden=true;
  }
  function options(){
    if(dialog||visit.phase!=='inside')return;
    const owner=visit.owner;
    const choices=[];
    if(visit.tour){
      const names={pip:'Pip',host:'Borgmästaren',west:'Rut',east:'Tage'};
      for(const key of Object.keys(names))if(key!==owner){
        choices.push([names[key],()=>{leave();tour(key);}]);
      }
    }else if(edit){
      choices.push(['←',()=>adjust(-.25)],['↑',()=>adjust(0,-.25)],['↓',()=>adjust(0,.25)],['→',()=>adjust(.25)],
        ['↻ 90°',()=>adjust(0,0,1)],[valid(edit)?'✓ Placera':'Flytta lite',()=>confirm()],['✕',()=>confirm(true)]);
    }else if(owner==='host'){
      choices.push(['Prata',speak],['Tillverka',()=>store('craft')],['Butik',()=>store('shop')],
        ['Forskning',()=>note('Fynd på ön<br>'+['fish','fossil','bug','shell'].map(k=>pack.icons[k]+' '+(wallet.found?.[k]||0)).join(' '))]);
    }else if(owner==='pip'){
      if(stage().id==='rest'&&furniture.has('bed'))choices.push(['Sov',sleep]);
      choices.push(furniture.has('bed')?['Möblera',()=>store('home')]:['Placera fältsäng',()=>decorate('bed')]);
    }
    if(!edit&&!visit.tour)choices.push(['Brev',()=>note(mail(owner))]);
    current=edit?choices[5]:choices.find(c=>c[0].includes('Placera')||c[0]==='Tillverka'&&stage().kind==='fish'&&!owned.has('rod'))||choices[0];
    const label=choices.map(c=>c[0]).join();
    if(label===last)return;
    last=label;nav.innerHTML='';
    nav.className=edit?'':'sill';
    for(const [title,fn] of choices)button(nav,title,fn);
  }
  // Optional practice tour. Borrow live actors, without advancing the story,
  // granting furniture or changing anyone's outdoor position.
  function tour(owner){
    enter({owner,pos:[pos.x,pos.z],tour:true});
    if(owner==='pip'){
      const bed=visit.sample={key:'bed',mesh:campFurnishing(craft,'bed'),x:-.875,z:-1.125,turn:1};
      resize(bed);room.scene.add(bed.mesh);room.obstacles.push(bed);
    }
  }
  function enter(n){
    if(visit)return;
    const owner=n.owner;
    room=rooms[owner]??=campCanvas(craft,owner);
    if(owner!=='pip'){
      const g=people[owner];
      visitor={g,visible:g.visible,parent:g.parent,pos:g.position.clone(),yaw:g.rotation.y};
      room.scene.add(g);g.visible=true;g.position.set(room.resident[0],.03,room.resident[1]);g.rotation.y=0;
      if(owner!=='host'&&!room.bed){
        room.bed={key:'bed',mesh:campFurnishing(craft,'bed',owner),x:-1.38,z:-1.125,turn:0};
        resize(room.bed);room.scene.add(room.bed.mesh);room.obstacles.push(room.bed);
      }
    }
    visit={owner,tour:n.tour,phase:'inside',time:0,parent:pip.parent,out:pos.clone(),x:n.pos[0],z:n.pos[1],entry:true};
    for(const tool of Object.values(gear))tool.visible=false;
    room.resetView();room.scene.add(pip);pos.set(0,.04,room.d+room.porch.exit);pip.rotation.set(0,Math.PI,0);
    panel.hidden=false;hud.hidden=bar.hidden=true;close();options();
  }
  function leave(){
    if(!visit)return;
    if(dialog){close();return;}
    if(edit){confirm(true);return;}
    if(visitor){
      const {g,parent,pos,yaw}=visitor;parent.add(g);g.position.copy(pos);g.rotation.y=yaw;
      g.visible=visitor.visible;visitor=null;
    }
    if(visit.sample){
      room.scene.remove(visit.sample.mesh);
      room.obstacles.splice(room.obstacles.indexOf(visit.sample),1);
    }
    visit.parent.add(pip);pos.copy(visit.out);pip.rotation.set(0,0,0);
    visit=null;keys.clear();target=pointer=null;panel.hidden=true;hud.hidden=bar.hidden=false;
  }
  function key(k,down){
    if(!down){keys.delete(k);return;}
    if(visit.phase!=='inside')return;
    if(k==='escape'){leave();return;}
    if(dialog?.move){
      const step={a:-1,d:1,w:-2,s:2,arrowleft:-1,arrowright:1,arrowup:-2,arrowdown:2}[k];
      if(step){dialog.move(step);return;}
    }
    if(!visit.tour&&!dialog&&!edit&&k==='q'&&['host','pip'].includes(visit.owner)){
      store(visit.owner==='host'?'craft':'home');return;
    }
    if(k==='e'||k==='enter'){if(dialog)dialog.ok?.();else current?.[1]();return;}
    if(!dialog&&!edit&&/^[1-5]$/.test(k)){nav.children[Number(k)-1]?.click();return;}
    if(dialog)return;
    if(edit){
      const delta={a:[-.25],d:[.25],w:[0,-.25],s:[0,.25],r:[0,0,1]}[k.replace('arrowleft','a').replace('arrowright','d').replace('arrowup','w').replace('arrowdown','s')];
      if(delta)adjust(...delta);return;
    }
    keys.add(k);
  }
  const ray=new T.Raycaster(),floor=new T.Plane(new T.Vector3(0,1,0),0);
  const hitBox=new T.Box3();
  function point(e){
    ray.setFromCamera({x:e.clientX/innerWidth*2-1,y:1-e.clientY/innerHeight*2},room.camera);
    const t=ray.ray.intersectPlane(floor,new T.Vector3());
    if(!t)return;
    if(!visit.tour&&visit.owner==='host'&&e.type==='pointerdown'){
      // Include the fronts of the stations and the mayor's coat. A single
      // horizontal plane misses taps below the worktop or the mayor's face.
      for(const o of room.obstacles){
        if(o.action===undefined)continue;
        hitBox.min.set(o.x-o.a-.14,.18,o.z-o.b-.17);
        hitBox.max.set(o.x+o.a+.14,o.height,o.z+o.b+.17);
        if(ray.ray.intersectsBox(hitBox)){
          nav.children[o.action]?.click();return;
        }
      }
    }
    if(edit){
      edit.x=Math.round(t.x*4)/4;edit.z=Math.round(t.z*4)/4;adjust();
    }else{
      // A tap anywhere on the fabric flap walks through the centre of the opening.
      if(t.z>=room.d&&t.z<=room.d+room.porch.length&&Math.abs(t.x)<room.porch.half)
        t.set(0,0,room.d+room.porch.length);
      target=t;
    }
  }
  panel.onpointerdown=e=>{
    if(dialog||e.target!==panel)return;
    panel.setPointerCapture(e.pointerId);pointer=e.pointerId;point(e);
  };
  panel.onpointermove=e=>{if(pointer===e.pointerId)point(e);};
  panel.onpointerup=panel.onpointercancel=()=>{pointer=null;};
  function frame(dt){
    clock+=dt;visit.time+=dt;dialog?.writer?.paint(dt);
    const u=visit.time,lying=visit.phase==='settle';
    let moving=false;
    if(lying){
      const bed=furniture.get('bed'),a=bed.mesh.rotation.y,f=smooth(0,1.14,u),lie=smooth(1.05,1.74,u);
      pos.copy(visit.from).lerp(new T.Vector3(bed.x+.7*Math.sin(a),.69,bed.z+.7*Math.cos(a)),f);
      pos.y+=.19*Math.sin(Math.PI*f);
      pip.rotation.set(-1.57*lie,a,0,'YXZ');
    }else if(visit.entry){
      pos.z=room.d+room.porch.exit-(room.porch.exit+1.16)*smooth(0,.68,u);moving=true;
      if(u>.68)visit.entry=false;
    }else if(!dialog&&!edit){
      const axis=(a,b)=>Number(keys.has(a)||keys.has(b));
      let dx=axis('d','arrowright')-axis('a','arrowleft'),dz=axis('s','arrowdown')-axis('w','arrowup');
      if(dx||dz)target=null;
      if(target){dx=target.x-pos.x;dz=target.z-pos.z;}
      const length=Math.hypot(dx,dz),step=Math.min(3.4*dt,length);
      if(length>.045){
        const free=(x,z)=>Math.abs(x)<room.w-.42&&z> -room.d+.33&&(z<room.d-.23||Math.abs(x)<room.porch.half-.23)&&!room.obstacles.some(o=>overlap(x,z,.23,.23,o));
        const x=pos.x+dx*step/length,z=pos.z+dz*step/length;
        if(free(x,pos.z))pos.x=x;
        if(free(pos.x,z))pos.z=z;
        pip.rotation.y=Math.atan2(dx,dz);moving=true;
        if(pos.z>=room.d+room.porch.exit){leave();return true;}
      }
    }
    if(visitor){
      visitor.g.rotation.y=Math.atan2(pos.x-room.resident[0],pos.z-room.resident[1]);
      visitor.g.perform?.(dt,clock,!!dialog?.writer,dialog?.writer?.speaking?1:0,0);
    }
    strideStep(dt,moving,false,false);options();room.draw(dt,edit);
    if(lying&&u>2.42){leave();dawn();}
    return true;
  }
  return {tour,enter,frame,key,leave,buy,craftTool,furniture,decorate,adjust,confirm,sleep,speak,
    get visit(){return visit;},get editing(){return edit;},get dialog(){return dialog;}};
}
