// Leon's guided First Morning mirror. One decision per step, with the
// whole choice visible. Mix the starter pieces until the third morning.
const guideSets=[
  ['top-0-0','legs-0-0','shoes-0-0'],
  ['blouse-0-4','legs-1-2','shoes-0-4'],
  ['top-2-0','legs-0-3','shoes-2-1']
].map(ids=>Object.fromEntries(ids.map(id=>[id.split('-')[0],{id}])));
const guideStarter={
  top:guideSets.map(s=>(s.top||s.blouse).id),
  legs:guideSets.map(s=>s.legs.id),
  shoes:guideSets.map(s=>s.shoes.id)
};
function guideMirror({dlg,look,setsOnly,fitted,acting,style,tint,paint,dress,draw,button,icon,pose,names,finish}){
  const nav=dlg.querySelector('nav'),panel=dlg.querySelector('.choices'),label=dlg.querySelector('label');
  const input=label.querySelector('input'),[back,next]=dlg.querySelectorAll('footer button');
  const steps=[
    ['skin','Hudton','<path d="M7 27C0 27 1 36 10 35Q24 47 38 35C47 36 48 27 41 27C42 0 6 0 7 27Z"/><path d="m13 17 6-5 5 5 5-5 6 5M16 25v2m16-2v2m-13 5q5 5 10 0"/>'],
    ['cut','Frisyr','<circle cx="13" cy="34" r="7"/><circle cx="35" cy="34" r="7"/><path d="M18 29 36 7M30 29 12 7"/>'],
    ['hair','Hårfärg','<path d="M16 27 33 7Q41 2 41 11L23 32ZM23 32Q22 43 6 41Q10 38 10 33Q10 27 16 27Z"/><path d="m24 18 7 6"/>'],
    ['eye','Ögon','<path d="M3 24Q22-6 45 24Q22 54 3 24Z"/><circle cx="24" cy="24" r="10"/><circle cx="24" cy="24" r="4" fill="currentColor"/>'],
    ['freckles','Fräknar','<circle cx="24" cy="24" r="20"/><path d="M16 17v3m16-3v3M18 31q6 6 12 0"/><path stroke-width="4" d="M11 26h.1m5-2h.1m-2 6h.1M37 26h.1m-5-2h.1m2 6h.1"/>'],
    ['name','Namn','<path d="M7 39 10 28 33 5 43 15 20 38 7 39ZM28 10 38 20M10 28 20 38M27 40H42"/>'],
    ['sets','Kläder','<path d="M16 6Q24 20 32 6L45 13 40 24 34 21V42H14V21L8 24 3 13Z"/><path d="M21 21h6m-3-3v6"/>']
  ];
  const full=look.wardrobe&&!setsOnly;
  const clothing=steps.length-1;
  if(!dress)steps.pop();
  else if(!setsOnly){
    steps.pop();
    for(const k of Object.keys(full?closetTypes:guideStarter))steps.push([k,closetTypes[k][0]]);
  }
  const legacyHat=closetItem(look,'hat');
  // Let a returning player remove a legacy hat before the wardrobe opens.
  if(fitted&&!full&&!setsOnly&&look.clothes.hat)steps.push(['hat',closetTypes.hat[0]]);
  // Clothing has its own ribbon. Leave room for fingers even on a phone.
  dlg.classList.add('guided');label.remove();
  back.setAttribute('aria-label','Tillbaka');
  const arrow=icon('<path d="M25 11 12 24 25 37M13 24H39"/>');
  let index=0,turn=.14,picked=-1;
  const tabs=steps.map(([key,title,path],i)=>{
    const b=button(nav,title,()=>show(i),false);
    b.innerHTML=path?icon(path):closetIcon(key,0,'currentColor');
    return b;
  });
  const forward=icon('<path stroke-width="5" d="M20 11 33 24 20 37M32 24H7"/>');
  const check=icon('<path stroke-width="6" d="M7 25 19 37 41 11"/>');
  function refresh(){
    style(look.cut);tint();paint();dress?.();
  }
  function show(i){
    index=i;turn=.14;picked=-1;
    acting?.start('');
    const [key,title]=steps[i],wear=i>=clothing&&!setsOnly,end=i===steps.length-1||wear&&full;
    dlg.classList.toggle('wear',wear);
    dlg.classList.toggle('collection',wear&&full);
    const empty=(full||key==='hat')&&({coat:'Ingen jacka',hat:'Ingen hatt',specs:'Inga glasögon'})[key];
    dlg.classList.toggle('optional',!!empty);
    dlg.classList.toggle('hatFits',key==='hat'&&full&&fitted);
    back.innerHTML=wear&&full?icon(steps[0][2]):arrow;
    back.setAttribute('aria-label',wear&&full?'Ändra figur':'Tillbaka');
    dlg.dataset.step=key;
    panel.replaceChildren();
    panel.setAttribute('role','group');panel.setAttribute('aria-label',title);
    tabs.forEach((b,j)=>{
      b.hidden=wear?j<clothing:(j>clothing||!look.cut&&steps[j][0]==='hair');
      b.setAttribute('aria-pressed',String(j===i));
      b.classList.toggle('done',j<i);
    });
    next.setAttribute('aria-label',end?'Klar':'Nästa');
    next.innerHTML=end?check:forward;
    back.hidden=!i;
    if(key==='name'){panel.appendChild(label);return;}
    const r=document.createElement('div');panel.appendChild(r);
    function choice(name,selected,change){
      const b=button(r,name,()=>{
        const selectedButton=change()||b;refresh();picked=performance.now();
        for(const child of r.children)child.setAttribute('aria-pressed',String(child===selectedButton));
        if(wear&&acting){
          const item=closetCatalog.find(entry=>entry.id===selectedButton.dataset.item);
          acting.start(selectedButton.dataset.item===closetBeanie.id?'hat':item?item.type:'off');
        }
        if(!wear)tabs[2].hidden=!look.cut;
      },selected);
      return b;
    }
    function portrait(b,w,h,zoom,y,angle){
      pose();draw(w,h,zoom,y,angle);
      const img=new Image();img.src=canvas.toDataURL();img.alt='';b.appendChild(img);
    }
    if(key==='skin'||key==='hair'){
      const colors=key==='skin'?creatorSkin:creatorHair;
      colors.forEach((color,j)=>{
        const b=choice(title+' '+(j+1),look[key]===j,()=>{look[key]=j;});
        b.style.backgroundColor='#'+color;
      });
    }else if(key==='cut'){
      const worn=look.clothes;
      look.clothes={...worn};delete look.clothes.hat;dress?.();
      names.forEach((name,j)=>{
        if(fitted&&!j)return;
        const b=choice(name,look.cut===j,()=>{look.cut=j;if(!fitted)delete look.clothes.hat;});
        style(j);portrait(b,168,168,.48,1.15,j===5?1.12:.25);
      });
      look.clothes=worn;style(look.cut);dress?.();
    }else if(key==='eye'){
      for(let lash=0;lash<2;lash++)creatorEye.forEach((color,j)=>{
        const b=choice('Ögon '+(j+1)+(lash?' med fransar':''),look.eye===j&&look.lashes===lash,()=>{
          look.eye=j;look.lashes=lash;
        });
        b.innerHTML=icon('<path fill="#fffdf5" d="M5 26Q22 1 43 26Q23 50 5 26Z"/><circle cx="24" cy="25" r="11" stroke-width="1.5" fill="#'+color+'"/><circle cx="24" cy="25" r="4" stroke="none" fill="#34232b"/><circle cx="21" cy="21" r="3" stroke="none" fill="white"/>'+(lash?'<path d="M32 17q6 0 7-7m-2 11q5 1 7-5"/>':''));
      });
    }else if(key==='freckles'){
      const saved=look.freckles;
      for(let j=0;j<2;j++){
        const b=choice('Fräknar '+(j+1),saved===j,()=>{look.freckles=j;});
        look.freckles=j;paint();portrait(b,204,204,.245,1.02,.37);
      }
      look.freckles=saved;paint();
    }else if(wear){
      const items=full?closetCatalog.filter(item=>item.type===key):
        key==='hat'?[legacyHat]:guideStarter[key].map(id=>closetCatalog.find(item=>item.id===id));
      if(key==='hat'&&full&&fitted)items.unshift(closetBeanie);
      let none;
      function clearLayer(){
        closetSelect(look,key,null);
        // The knitted cap is a hairstyle. Reveal the short cut beneath it.
        if(key==='hat'&&!look.cut)look.cut=1;
        return none;
      }
      if(empty){
        none=choice(empty,!look.clothes[key]&&(key!=='hat'||!!look.cut),clearLayer);
        none.className='nothing';
        none.innerHTML=closetIcon(key,0,'#afd1c2')+icon('<path stroke="#fffef3" stroke-width="9" d="M8 40 40 8"/><path stroke="#b94a36" stroke-width="5" d="M8 40 40 8"/>');
      }
      for(const item of items){
        const {type,cut,print}=item;
        const b=choice(item===closetBeanie?'Mössa':closetTypes[type][cut+1]+' '+(print+1),look.clothes[type]?.id===item.id,()=>{
          // Tapping a worn accessory again takes it off. A base outfit stays on.
          if(none&&look.clothes[type]?.id===item.id)return clearLayer();
          closetSelect(look,type,item);
        });
        closetSample(b,item);
      }
    }else{
      const current=look.clothes;
      guideSets.forEach((set,j)=>{
        const selected=Object.keys(current).length===Object.keys(set).length&&Object.keys(set).every(k=>current[k]?.id===set[k].id);
        const b=choice('Klädsel '+(j+1),selected,()=>{look.clothes=closetRead(set);});
        look.clothes=closetRead(set);dress();
        portrait(b,186,310,.86,.78,.2);
      });
      look.clothes=current;dress();
    }
  }
  function move(delta){
    if(full&&index>=clothing){
      if(delta>0)finish();else show(0);
      return;
    }
    let target=index+delta;
    if(!look.cut&&target===2)target+=delta;
    if(target===steps.length)finish();else if(target>=0)show(target);
  }
  back.onclick=()=>move(-1);next.onclick=()=>move(1);
  input.enterKeyHint='next';
  input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();move(1);}};
  show(full&&dress?clothing:0);
  return {get turn(){return turn;},set turn(a){turn=a;},get picked(){return picked;},
    get close(){return index>0&&index<5||steps[index][0]==='hat'||steps[index][0]==='specs';}};
}

// Draw the print behind the actor once per layout. Fading its edges to
// the page colour avoids tinting skin or clothing with a CSS overlay.
function guidePaper(){
  const paper=document.createElement('canvas'),ctx=paper.getContext('2d');
  const texture=new T.CanvasTexture(paper);
  texture.generateMipmaps=false;texture.minFilter=T.LinearFilter;
  const leaf=new Path2D('M12 43Q15 23 38 6M22 22Q7 24 6 10Q19 8 22 22M17 33Q26 19 41 28Q33 41 17 33M30 13Q29 3 42 3Q44 13 30 13Z');
  const flower=new Path2D('M24 18C7-4 0 24 16 24C-7 32 17 47 21 31C27 53 46 36 31 27C53 24 36 6 29 18C39-2 13-1 24 18Z');
  function resize(w,h){
    if(w===paper.width&&h===paper.height)return;
    paper.width=w;paper.height=h;
    const glow=ctx.createRadialGradient(w/2,h/2,0,w/2,h/2,Math.min(w,h)*.5);
    glow.addColorStop(0,'#ffecb4');glow.addColorStop(1,'#f8f6df');
    ctx.fillStyle=glow;ctx.fillRect(0,0,w,h);
    ctx.strokeStyle='#88ae60';ctx.lineWidth=2.7;ctx.lineJoin=ctx.lineCap='round';
    const spacing=Math.min(w/4.5,h/4.5,145);
    for(let i=0;i<w/spacing;i++)for(let j=0;j<h/spacing;j++){
      const x=(i+.5)*spacing,y=(j+.5)*spacing;
      ctx.save();ctx.translate(x,y);ctx.rotate(.34*Math.sin(i+3*j));
      ctx.globalAlpha=.19*Math.max(0,Math.min(1,Math.min(w-x,h-y)/spacing*2));
      ctx.scale(spacing/97,spacing/97);ctx.translate(-24,-24);
      ctx.stroke((i+j)%2?leaf:flower);ctx.restore();
    }
    texture.needsUpdate=true;
  }
  return {texture,resize};
}
