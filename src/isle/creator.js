// Leon's First Morning creator. Fit the actual travelling actor before the
// stride controller takes ownership of its bones. No second WebGL context.

const creatorSkin=['ffe1c6','ffcea7','efad7d','ce865d','a66448','754333'];
const creatorHair=['352634','683a26','ae512c','e7a540','f9d782','be6799','8064ac','428c91'];
const creatorEye=['75462d','378373','406bad','53386b'];
function creatorClean(v){
  return typeof v==='string'?Array.from(v.normalize().replace(/[^\p{L}\p{M} ’-]/gu,'').trim()).slice(0,12).join(''):'';
}
function creatorGeometry(data){
  const [p,index]=data,g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  g.scale(.0001,.0001,.0001);g.setIndex(index);g.computeVertexNormals();
  const uv=[],shade=[];
  for(let i=0;i<p.length;i+=3){
    const x=p[i]*.0001,y=p[i+1]*.0001,z=p[i+2]*.0001;
    uv.push(.5+Math.atan2(x,z)/(2*Math.PI),y+.5);
    const v=.76+.22*Math.min(1,Math.max(0,(y+.05)*2))+.035*Math.sin(x*118+y*16+z*79);
    shade.push(v,v,v);
  }
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setAttribute('color',new T.Float32BufferAttribute(shade,3));
  return g;
}
function creatorLocks(){
  const hair=new T.Mesh(new T.BufferGeometry(),islandTint('hair',{vertexColors:true}));
  hair.castShadow=hair.receiveShadow=true;
  return hair;
}
let creatorMagic=null,creatorReopen=null,creatorDawn=null,creatorHatCuts=null;
async function morningCreator(model,q,draft){
  if(q.get('creator')==='previous'||q.get('cast')==='previous')return;
  const slot=q.get('slot'),key='morning-look-v2-'+(q.has('practice')?'practice':/^[2-9]$/.test(slot)?slot:'1');
  const fitting=q.get('practice')==='1'&&q.get('fitting')==='1';
  let saved;
  try{saved=JSON.parse(localStorage.getItem(key));}catch(_){}
  if(fitting)saved={wardrobe:true,clothes:guideSets[0]};
  const magic=q.get('practice')==='1'&&q.get('magic')==='1';
  if(magic)saved={...saved,wardrobe:true,clothes:saved?.clothes||guideSets[0]};
  if(draft)saved=draft;
  const edit=fitting||!!draft||q.get('creator')==='1'||(!saved&&(!q.has('practice')||q.get('creator')==='auto')&&!q.has('interior'));
  if(!edit&&!saved)return;
  const look={name:creatorClean(saved?.name),cut:3,skin:1,hair:1,eye:0,freckles:0,lashes:0};
  for(const [k,n] of Object.entries({cut:6,skin:6,hair:8,eye:4,freckles:2,lashes:2}))
    if(Number.isInteger(saved?.[k])&&saved[k]>=0&&saved[k]<n)look[k]=saved[k];
  look.clothes=closetRead(saved?.clothes);
  // Practice has no journal. Keep the earned wardrobe with this character
  // so going back through the picker doesn't take the reward away.
  look.wardrobe=!!saved?.wardrobe;
  look.newCloset=look.wardrobe&&!!saved.newCloset;
  const announce=()=>document.body.classList.toggle('newCloset',look.newCloset);
  announce();
  const guided=q.get('mirror')!=='previous';
  if(!saved&&guided&&q.get('wardrobe')!=='previous')look.clothes=closetRead(guideSets[0]);
  const {parts,bones}=model,face=parts.get('Face').material.map;
  const wardrobe=q.get('wardrobe')!=='previous';
  const fitted=guided&&wardrobe&&q.get('hatHair')!=='previous';
  // Old saves used cut zero for the knitted hat, even under another hat.
  if(fitted&&!look.cut){
    look.cut=1;
    if(!look.clothes.hat)look.clothes.hat={id:closetBeanie.id};
  }
  const cuts=await (await fetch('assets/isle/hair.json')).json();
  // A new player pays only for the five bare styles. The mirror and
  // travelling actor share the fitted data after the wardrobe opens.
  if(fitted&&!creatorHatCuts&&(magic||look.clothes.hat||edit&&look.wardrobe))
    creatorHatCuts=await (await fetch('assets/isle/hat-hair.json')).json();
  const hair=creatorLocks();
  bones.Skull.add(hair);
  const old=[...parts.values()].filter(o=>/^(Hair|Beanie|Pompom|Fringe)/.test(o.name));
  const skin=parts.get('Ear.L').material;
  const atlas=document.createElement('canvas'),ctx=atlas.getContext('2d',{willReadFrequently:true});
  atlas.width=face.image.width;atlas.height=face.image.height;
  const original=face.image;
  const cheek=parts.get('Face').geometry.attributes,ao=cheek.color.array.slice();
  const shapes=new Map();
  function clearHatShadow(custom){
    for(let i=0;i<cheek.position.count;i++){
      const side=cheek.position.getZ(i)<.15||cheek.position.getY(i)>.185;
      for(let j=3*i;j<3*i+3;j++)cheek.color.array[j]=custom&&side?.83+.17*ao[j]:ao[j];
    }
    cheek.color.needsUpdate=true;
  }
  // Preserve the artist's shadows, whites, brows and highlights in every
  // expression. The four tiles share the same face coordinates (tools/pip.py).
  function paint(){
    const rgb=h=>h.match(/../g).map(s=>parseInt(s,16));
    const tone=rgb(creatorSkin[look.skin]),iris=rgb(creatorEye[look.eye]);
    const brow=rgb(creatorHair[look.cut?look.hair:1]);
    skin.color.setRGB(tone[0]/255,tone[1]/206,tone[2]/167);
    ctx.drawImage(original,0,0);
    for(let row=0;row<2;row++)for(let col=0;col<2;col++){
      const left=col*1024,top=row*512;
      const tile=ctx.getImageData(left,top,1024,512),d=tile.data;
      for(let y=0,i=0;y<512;y++)for(let x=0;x<1024;x++,i+=4){
        const a=Math.abs(x-512),r=d[i],g=d[i+1],b=d[i+2];
        if(a>41&&a<124&&y>176&&y<249&&r<131&&g<86){
          for(let k=0;k<3;k++)d[i+k]=.46*d[i+k]+.39*brow[k];
        }else if(a<52&&y>367&&r<160&&look.skin>=4){
          d[i]*=.48;d[i+1]*=.52;d[i+2]*=.5;
        }else if(r>165&&r>g+26&&!(a<40&&y>393&&g<150)){
          const t=Math.min(1,(r-165)/50);
          d[i]+=t*r*(tone[0]/255-1);d[i+1]+=t*g*(tone[1]/206-1);d[i+2]+=t*b*(tone[2]/167-1);
        }else if(look.eye&&!(col&&!row)&&Math.abs(a-72)<32&&Math.abs(y-291)<52&&r<160&&r>58&&g>35){
          const t=Math.min(1,(g-35)/48);
          for(let k=0;k<3;k++)d[i+k]=d[i+k]*(1-t)+iris[k]*t;
        }
      }
      ctx.putImageData(tile,left,top);
      if(look.lashes){
        ctx.strokeStyle='#492e2b';ctx.lineCap='round';ctx.lineWidth=5;
        for(const s of [-1,1]){
          const blink=col&&!row,cy=top+291+(row&&!col?9:0),cx=left+512+s*76;
          for(let j=0;j<2;j++){
            const x=cx+s*(blink?23+j*4:27+j*6),y=cy+(blink?2+j*4:(row&&!col?-27:-36)+j*12);
            ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+s*9,y+1,x+s*14,y-10);ctx.stroke();
          }
        }
      }
      if(look.freckles){
        ctx.fillStyle=look.skin>=4?'#ffd19bc9':'#8c4127ad';
        for(const s of [-1,1])for(const [x,y] of [[104,351],[118,343],[128,356],[111,365]]){
          ctx.beginPath();ctx.arc(left+512+s*x,top+y,3.8,0,Math.PI*2);ctx.fill();
        }
      }
    }
    face.image=atlas;face.needsUpdate=true;
    for(const id of ['Hand.L','Hand.R'])parts.get(id).material.color.copy(skin.color);
  }
  function style(i,hat){
    for(const o of old)o.visible=!i||hat===closetBeanie&&/^(Beanie|Pompom)/.test(o.name);
    clearHatShadow(!!i);hair.visible=!!i;
    if(!i)return;
    const key=hat?i+5*(hat.cut+1):i;
    if(!shapes.has(key))shapes.set(key,creatorGeometry(hat?creatorHatCuts[i-1][hat.cut]:cuts[i-1]));
    hair.geometry=shapes.get(key);
  }
  function tint(){hair.material.color.set('#'+creatorHair[look.hair]);}
  const dress=wardrobe?closetFit(model,look,hair,fitted?style:null):null;
  paint();tint();style(look.cut);dress?.();
  if(edit){
    await creatorMirror(model,look,style,tint,paint,dress,guided,q.get('starter')==='previous',fitted);
    if(guided&&wardrobe&&q.get('starter')!=='previous'){look.newCloset=false;announce();}
    if(!fitting&&!magic)try{localStorage.setItem(key,JSON.stringify(look));}catch(_){}
  }
  morningName=look.name||'Pip';
  for(const [id,g] of shapes)if(g!==hair.geometry){g.dispose();shapes.delete(id);}
  if(draft)return look;
  // The travelling rig keeps its face, hair and name. Only change garments.
  if(magic&&dress)creatorMagic={
    read:()=>closetRead(look.clothes),
    wear(clothes){look.clothes=closetRead(clothes);dress();}
  };
  // The travelling rig has already been split over stride's sockets by
  // the time the pause sign opens. Pose a disposable copy for the mirror.
  creatorDawn=day=>{
    if(day<3||look.wardrobe)return;
    look.wardrobe=look.newCloset=true;announce();
    if(!fitting&&!magic)try{localStorage.setItem(key,JSON.stringify(look));}catch(_){}
  };
  creatorReopen=async()=>{
    const bytes=await (await fetch('assets/isle/pip.glb')).arrayBuffer();
    const mirror=await loadCampModel(pipOutfit(bytes));
    try{
      const changed=await morningCreator(mirror,q,look);
      Object.assign(look,changed);
      paint();tint();style(look.cut);dress?.();
    }finally{
      mirror.actor.traverse(o=>{
        if(!o.isMesh)return;
        if(o.name.startsWith('closet-'))o.material.map?.dispose();
        o.geometry.dispose();o.material.dispose();
      });
      for(const image of mirror.images)image.texture.dispose();
      mirror.skeleton.boneTexture?.dispose();
    }
  };
}
function creatorMirror({actor,motion,parts,bones},look,style,tint,paint,dress,guided,setsOnly,fitted){
  return new Promise(resolve=>{
    const dlg=document.createElement('dialog');
    dlg.id='morningMirror';
    dlg.innerHTML='<div class="mirror"><div class="stand"></div><label><svg viewBox="0 0 32 32" width="30" height="30" fill="#ffca65" stroke="#30595a" stroke-width="2.5" stroke-linejoin="round" aria-hidden="true"><path d="M4 28 6 19 22 3 29 10 13 26Z"/><path d="m6 19 7 7m5-19 7 7M4 28l4-1-3-3Z"/></svg><input maxlength="12" placeholder="Ditt namn" aria-label="Ditt namn" autocomplete="off" spellcheck="false"></label></div><section><nav></nav><div class="choices"></div><footer><button aria-label="Slumpa">⚄</button><button aria-label="Klar">✓</button></footer></section>';
    dlg.className='islandMenu';
    dlg.onkeydown=e=>e.stopPropagation();
    document.body.appendChild(dlg);dlg.showModal();
    dlg.oncancel=e=>e.preventDefault();
    const get=s=>dlg.querySelector(s),stand=get('.stand'),input=get('input'),panel=get('.choices');
    input.value=look.name;
    const parent=canvas.parentNode,next=canvas.nextSibling,ratio=renderer.getPixelRatio(),curve=CURVE.u.strength.value;
    CURVE.u.strength.value=0;
    stand.appendChild(canvas);
    renderer.setPixelRatio(1);
    const scene=new T.Scene(),lens=new T.OrthographicCamera(-1,1,1,-1,.1,20);
    const sun=new T.DirectionalLight(0xfff4e3,.83),rim=new T.DirectionalLight(0xffdeb1,.65);
    sun.position.set(-3,4,4);rim.position.set(1,2,-3);
    scene.add(actor,sun,rim,new T.HemisphereLight(0xfff9ef,0xffdbcd,.76));
    const contact=new T.Mesh(new T.PlaneGeometry(1.3,.74).rotateX(-Math.PI/2),
      new T.MeshBasicMaterial({map:campTextiles().spot,color:0x9d5734,transparent:true,opacity:.52,depthWrite:false}));
    scene.add(contact);
    const paper=guided?guidePaper():null,plain=new T.Color(guided?'#fffef3':'#ffe6ae');
    scene.background=plain;
    let angle=.2,tab=0,frame,drag=null;
    function draw(w,h,zoom,y,turn){
      const x=zoom*w/h;
      lens.left=-x;lens.right=x;lens.top=zoom;lens.bottom=-zoom;lens.updateProjectionMatrix();
      lens.position.set(0,y+.42,7);lens.lookAt(0,y,0);
      if(canvas.width!==w||canvas.height!==h)renderer.setSize(w,h,false);
      actor.rotation.y=turn;renderer.render(scene,lens);
    }
    function button(container,label,fn,selected){
      const b=document.createElement('button');b.type='button';b.setAttribute('aria-label',label);
      b.setAttribute('aria-pressed',String(selected));b.onclick=fn;container.appendChild(b);return b;
    }
    const icon=body=>'<svg viewBox="0 0 48 48" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">'+body+'</svg>';
    const cheeks=dots=>icon('<circle cx="24" cy="24" r="20" fill="#ffbf8b"/><path d="M16 19v3m16-3v3M19 30q5 6 10 0"/>'+(dots?'<path d="M10 26h.2m4 3h.2m1-4h.2M38 26h-.2m-4 3h-.2m-1-4h-.2" stroke="#984d35"/>':''));
    const icons=[icon('<circle cx="12" cy="35" r="6"/><circle cx="36" cy="35" r="6"/><path d="M16 31 39 6 32 21M32 31 9 6 16 21"/>'),
      icon('<circle cx="24" cy="24" r="20" fill="#dc895c"/><path d="M24 4a20 20 0 0 0 0 40" fill="#ffdea9" stroke="none"/><path d="M16 19v3m16-3v3M17 29q7 9 14 0"/>'),
      icon('<path fill="#fffbed" d="M3 25Q23-7 45 25Q23 54 3 25Z"/><circle cx="24" cy="24" r="11" fill="#59b9ac"/><circle cx="24" cy="24" r="5" fill="#2c3b42"/><circle cx="21" cy="20" r="3" stroke="none" fill="white"/>')];
    get('footer button').innerHTML=icon('<rect x="6" y="6" width="36" height="36" rx="9" fill="#fff9e7"/><path stroke-width="6" d="M16 16h.1M32 16h.1M24 24h.1M16 32h.1M32 32h.1"/>');
    const rack={category:null,shelf:0};
    if(dress&&new URLSearchParams(location.search).get('wardrobe')==='1')tab=3;
    const dice=get('footer button'),diceIcon=dice.innerHTML;
    if(dress)icons.push(closetIcon('top'));
    const titles=['Frisyr','Hudton','Ögon och fräknar','Kläder'];
    const names=['Mössa','Kort','Page','Två knutar','Lockar','Hästsvans'];
    let picked=-1;
    const eyeStyle=lash=>icon('<path d="M5 26Q22 1 43 26Q23 50 5 26Z" fill="#fffbed"/><circle cx="24" cy="25" r="9" fill="#73503e"/><circle cx="21" cy="22" r="3" fill="white" stroke="none"/>'+(lash?'<path d="M33 18q6 0 7-7m-2 11q5 1 7-5"/>':''));
    function pictures(){
      const worn=parts.get('Face').parent.children.find(o=>o.name==='closet-hat');
      if(worn)worn.visible=false;
      const images=names.map((name,i)=>{
      style(i);draw(144,144,.49,1.14,i===5?1.12:.35);
      const img=new Image();img.src=canvas.toDataURL();img.alt='';return img;
      });
      if(worn)worn.visible=true;
      return images;
    }
    const face=parts.get('Face').material.map;
    const acting=guided&&!reduced&&new URLSearchParams(location.search).get('fittingMotion')!=='previous'
      ?mirrorActing(bones,face,look):null;
    let guide;
    if(guided)guide=guideMirror({dlg,look,setsOnly,fitted,acting,style,tint,paint,dress,draw,button,icon,names,finish,
      pose(){
        // A live blink or the selection hop must never stick in a portrait.
        actor.position.y=actor.rotation.z=0;
        motion.Idle.apply(0,1);face.offset.set(0,0);
      }});
    else{
      let thumbs=pictures();
      style(look.cut);dress?.();
      function options(){
        dlg.classList.toggle('closet',tab===3);
        dice.innerHTML=tab===3?icon('<path d="M21 11 8 24 21 37M8 24H40"/>'):diceIcon;
        dice.setAttribute('aria-label',tab===3?'Tillbaka':'Slumpa');
        if(dress)get('nav').style.gridTemplateColumns='repeat(4,1fr)';
        panel.replaceChildren();
        [...get('nav').children].forEach((b,i)=>b.setAttribute('aria-pressed',String(tab===i)));
        function row(k,list,title,apply){
          const r=document.createElement('div');panel.appendChild(r);
          r.style.gridTemplateColumns='repeat('+(list.length===6?3:list.length===8?4:list.length)+',1fr)';
          list.forEach((v,i)=>{
            const b=button(r,k==='cut'?names[i]:title+' '+(i+1),()=>{look[k]=i;apply(i);picked=performance.now();
              if(k==='hair'||k==='cut')paint();
              if(!tab){if(k==='cut')delete look.clothes.hat;thumbs=pictures();style(look.cut);}
              dress?.();
              options();},look[k]===i);
            if(k==='cut')b.appendChild(v);
            else if(k==='lashes')b.innerHTML=eyeStyle(i);
            else if(k==='freckles')b.innerHTML=cheeks(i);
            else b.style.background='#'+v;
          });
        }
        if(tab===3){
          closetPanel(panel,look,rack,button,changed=>{
            if(changed){dress();picked=performance.now();}
            options();
          });
        }else if(!tab){
          row('cut',thumbs,'',style);
          if(look.cut)row('hair',creatorHair,'Hårfärg',tint);
        }else if(tab===1)row('skin',creatorSkin,'Hudton',paint);
        else{row('lashes',[false,true],'Ögonform',paint);row('eye',creatorEye,'Ögonfärg',paint);row('freckles',[false,true],'Fräknar',paint);}
      }
      icons.forEach((v,i)=>button(get('nav'),titles[i],()=>{tab=i;rack.category=null;angle=0;if(!i){thumbs=pictures();style(look.cut);dress?.();}options();},!i).innerHTML=v);
      options();
      get('footer button').onclick=()=>{
        if(tab===3){
          if(!rack.category)tab=0;
          rack.category=null;options();return;
        }
        for(const [k,n] of Object.entries({cut:6,skin:6,hair:8,eye:4,freckles:2,lashes:2}))look[k]=Math.floor(Math.random()*n);
        paint();tint();thumbs=pictures();style(look.cut);dress?.();options();
      };
      get('footer button:last-child').onclick=finish;
    }
    stand.onpointerdown=e=>{drag=[e.clientX,guide?guide.turn:angle];stand.setPointerCapture(e.pointerId);};
    stand.onpointermove=e=>{if(drag){angle=drag[1]+(e.clientX-drag[0])*6/stand.clientWidth;if(guide)guide.turn=angle;}};
    stand.onlostpointercapture=()=>drag=null;
    function finish(){
      acting?.start('');
      look.name=creatorClean(input.value);
      cancelAnimationFrame(frame);actor.rotation.set(0,0,0);actor.position.y=0;scene.remove(actor);
      motion.Idle.apply(0,1);face.offset.set(0,0);
      parent.insertBefore(canvas,next);renderer.setPixelRatio(ratio);CURVE.u.strength.value=curve;resize();
      paper?.texture.dispose();contact.geometry.dispose();contact.material.dispose();dlg.close();dlg.remove();resolve();
    };
    function tick(now){
      if(guide){angle=guide.turn;picked=guide.picked;}
      const t=now*.001;
      motion.Idle.apply(t/motion.Idle.duration%1,1);
      face.offset.set(morningBlink(t)<.48?.5:0,0);
      const elapsed=Math.max(0,now-picked);
      const performing=acting?.apply(elapsed);
      const u=picked<0||reduced||performing?1:Math.min(1,elapsed/460);
      actor.position.y=.044*Math.sin(Math.PI*u);
      actor.rotation.z=.048*Math.sin(Math.PI*2*u)*(1-u);
      const w=Math.max(1,stand.clientWidth),h=Math.max(1,stand.clientHeight);
      const close=guide?guide.close:tab===1||tab===2||tab===3&&['hat','specs'].includes(rack.category);
      if(paper){paper.resize(Math.round(w*1.5),Math.round(h*1.5));scene.background=paper.texture;}
      // Accessory fitting needs a little more room above the brow for hats.
      const fit=guide&&dlg.dataset.step,hat=fit==='hat',eyes=fit==='specs';
      const zoom=eyes?.395:hat?.495:close?.53:.88;
      const room=acting&&dlg.classList.contains('wear');
      const width=room&&(hat||eyes)?.545:eyes?.465:hat?.5:guide&&close?.505:room?(fit==='shoes'?.647:.69):.51;
      const center=eyes?1.1:hat?1.11:close?(guide?1.04:1.124):.78;
      draw(Math.round(w*1.5),Math.round(h*1.5),Math.max(zoom,width*h/w),center,angle);
      scene.background=plain;
      frame=requestAnimationFrame(tick);
    }
    tick(0);
  });
}
