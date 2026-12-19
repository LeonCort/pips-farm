// Picture-only conversations and outdoor status for First Morning
// (docs/FIRST-HOUR.md). Children follow portraits, objects and counts. Every
// written Swedish line here is a spoken label. The CSS travels with the file
// because the page build has a fixed stylesheet list, and it is only added
// when an island with days opens.
function outdoorStyle(){
  const css=document.createElement('style');
  const beats=Array.from({length:8},(_,i)=>'.dialogue.picture[data-beat="'+(i+1)+'"] .storyPictures>:nth-child(-n+'+(i+1)+')').join(',');
  css.textContent=`
.outdoorVoice{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.dialogue.picture svg{display:block;width:100%;height:100%;max-width:none}
.brookUI.morning button.dialogue.picture,.tentRoom button.dialogue.picture{
  display:flex;align-items:center;gap:clamp(8px,2.4vw,22px);font-size:clamp(17px,4.4vw,25px)}
.brookUI.morning button.dialogue.picture{width:max-content;max-width:min(94vw,660px);padding:12px 20px 12px 14px;border-radius:40px}
.dialogue.picture .face{flex:none;width:clamp(56px,17vw,92px);aspect-ratio:1}
.dialogue.picture .storyPictures{display:flex;flex-wrap:wrap;align-items:center;gap:clamp(4px,1.3vw,12px)}
.dialogue.picture .storyPictures>*{position:relative;opacity:0;transform:translateY(10px) scale(.7);width:clamp(38px,11vw,62px);aspect-ratio:1}
.dialogue.picture .storyPictures>.go{width:clamp(15px,3.6vw,24px);color:#197a70}
.dialogue.picture .storyPictures>.pay{background:#ffe9a7;border-radius:50%;padding:4px;box-sizing:border-box}
.dialogue.picture .storyPictures b{position:absolute;right:-6px;bottom:-5px;background:#197a70;color:white;border-radius:1em;padding:0 .4em;font-size:.78em;line-height:1.45}
${beats}{opacity:1;transform:none}
.dialogue.picture .tick{flex:none;width:34px;height:34px;color:#197a70}
.dialogue.picture .tick.deal{width:48px;height:48px;background:#26895c;color:white;border-radius:50%;padding:8px;box-sizing:border-box}
.dialogue.picture.writing .tick{visibility:hidden}
.brookUI.morning .outdoorTop{position:absolute;left:max(12px,env(safe-area-inset-left));top:calc(16px + env(safe-area-inset-top));
  display:flex;flex-direction:column;align-items:flex-start;gap:8px;pointer-events:none}
.brookUI.morning .outdoorTop svg{display:block;width:30px;height:30px}
.brookUI.morning .dayStrip{display:flex;align-items:center;gap:5px;background:#fff2cfed;border-radius:22px;padding:6px 12px;box-shadow:var(--edge);font-size:20px;line-height:1}
.brookUI.morning .dayStrip .earned{color:#197a70;background:#ffdd79;border-radius:20px;padding:3px 7px}
.brookUI.morning .dayStrip i{width:8px}
.brookUI.morning .dayLead{display:flex;align-items:center;gap:6px;background:#fff2cfed;border-radius:22px;padding:6px 10px;box-shadow:var(--edge);max-width:calc(100vw - 40px)}
.brookUI.morning .dayLead>span,.brookUI.morning .favour>span{position:relative;display:grid;place-items:center;font-size:17px;line-height:1}
.brookUI.morning .dayLead>.go,.brookUI.morning .favour>.go{width:13px;color:#197a70}
.brookUI.morning .dayLead>.go svg,.brookUI.morning .favour>.go svg{width:13px;height:13px}
.brookUI.morning .favourRow{display:flex;align-items:center;gap:6px}
.brookUI.morning .favourRow button{position:static;transform:none;pointer-events:auto;min-height:48px}
.brookUI.morning button.favour{display:flex;align-items:center;gap:5px;padding:5px 10px;border-radius:24px;border:3px solid #fff9db;background:#fff2cf;opacity:.88}
.brookUI.morning button.favour[aria-pressed=true]{border-color:#26a08e;background:#e2f7dd;opacity:1}
.brookUI.morning button.favour.ready{background:#ffe28a}
.brookUI.morning button.favour:disabled{opacity:.62;background:#e9e3cd}
.brookUI.morning button.favourSwap{width:48px;padding:0;display:grid;place-items:center;border-radius:50%}
.brookUI.morning button.favourSwap svg{width:25px;height:25px}
.brookUI.morning .outdoorShout{position:absolute;display:flex;align-items:center;gap:6px;transform:translate(-50%,-100%);
  background:#fffbe9;border-radius:26px;padding:7px 13px;box-shadow:var(--edge)}
.brookUI.morning .outdoorShout svg{display:block;width:36px;height:36px}
.brookUI.morning .outdoorShout .go svg{width:14px;height:14px}
.brookUI.morning button.speech.greet.picture{padding:6px 12px}
.brookUI.morning button.speech.greet.picture svg{display:block;width:32px;height:32px}
.brookUI.morning button.landingGuide.picture{display:grid;place-items:center}
.brookUI.morning button.landingGuide.picture svg{width:30px;height:30px}
.brookUI.morning button.laterTrade{left:calc(50% + min(43vw,290px));bottom:calc(max(4vh,env(safe-area-inset-bottom)) + 100px);
  transform:translate(-50%,0);width:48px;height:48px;padding:0;border-radius:50%;z-index:2}
@media(prefers-reduced-motion:no-preference){
  .dialogue.picture .storyPictures>*{transition:opacity .2s,transform .28s cubic-bezier(.3,1.6,.5,1)}
  .dialogue.picture .joke-wobble svg{animation:jokeWobble .62s ease-in-out 4;transform-origin:50% 100%}
  .dialogue.picture .joke-ears svg{animation:jokeEars .48s ease-in-out 4}
  .dialogue.picture .joke-sing svg{animation:jokeEars .34s ease-in-out 6}
  .dialogue.picture .joke-spoon svg,.dialogue.picture .joke-fork svg{animation:jokeWobble .34s ease-in-out 5}
  .dialogue.picture .boat svg{animation:jokeWobble .9s ease-in-out infinite;transform-origin:50% 90%}
  .dialogue.picture .deal .give{animation:jokeGive 1.1s ease-in-out infinite}
  .brookUI.morning button.favour.ready{animation:jokeReady 1.4s ease-in-out infinite}
  .brookUI.morning .outdoorShout{animation:pipThink .22s ease-out}
}
@keyframes jokeWobble{25%{transform:rotate(-9deg)}75%{transform:rotate(9deg)}}
@keyframes jokeEars{50%{transform:scaleY(1.12) translateY(-4%)}}
@keyframes jokeGive{50%{transform:translateX(12px)}}
@keyframes jokeReady{50%{transform:scale(1.04)}}
`;
  document.head.appendChild(css);
}

const outdoorGo='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3L19 12L5 21Z" fill="currentColor"/></svg>';
const outdoorTick='<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M6 21L16 31L34 9" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></svg>';
// Scenes are short lists: 'tent', '3 apple', '2/5 wood' or '>' for an arrow.
function outdoorScene(scene,art,give=false){
  return scene.map(part=>{
    if(part==='>')return '<span class="go">'+outdoorGo+'</span>';
    const [count,item]=part.includes(' ')?part.split(' '):['',part];
    return '<span class="'+item+(give&&count?' give':'')+'">'+(art(item)||'')+(count?'<b>'+count+'</b>':'')+'</span>';
  }).join('');
}

// Same contract as the older written card in terrain-dialogue.js, so the
// camera, listening poses and lip movement work without change.
function pictureCard(button,card,art){
  const {actor,scene,joke,pay,claim}=card.picture;
  const extra=pay?['>','+'+pay+' coin']:[];
  const all=[...scene,...extra],spoken=card.lines.join(' ');
  button.className='dialogue picture';
  button.style.left=button.style.top='';
  button.setAttribute('lang','sv');
  button.setAttribute('aria-label',card.speaker+'. '+spoken+(pay?' '+pay+' mynt.':'')+(claim?' Ge.':' Fortsätt.'));
  button.innerHTML='<span class="face'+(joke?' joke-'+joke:'')+'">'+(art(actor)||'')+'</span>'+
    '<span class="storyPictures'+(claim?' deal':'')+'">'+outdoorScene(all,art,claim)+'</span>'+
    '<span class="tick'+(claim?' deal':'')+'">'+(claim?outdoorTick:outdoorGo)+'</span>';
  // Mouths move for about as long as the line would take to say.
  const pace=.34,length=Math.max(all.length*pace,Math.min(2.6,spoken.length*.04));
  let elapsed=0,beat=0;
  function paint(dt){
    elapsed+=dt;
    beat=Math.min(all.length,1+Math.floor(elapsed/pace));
    button.dataset.beat=String(beat);
    button.classList.toggle('writing',elapsed<length);
  }
  paint(reduced?Infinity:0);
  return {paint,get beat(){return beat;},get speaking(){return elapsed<length;},finish(){
    if(elapsed>=length)return false;
    paint(Infinity);return true;
  }};
}

// Coins, the single guided step and the two favours. Only touch the DOM when
// something visible changes.
function outdoorHud({hud,pack,tale,wallet,art,choose}){
  outdoorStyle();
  const el=(tag,name,parent)=>{const e=document.createElement(tag);e.className=name;parent.appendChild(e);return e;};
  const voice=el('div','outdoorVoice',hud);
  voice.setAttribute('role','status');voice.setAttribute('aria-live','polite');voice.setAttribute('lang','sv');
  const top=el('div','outdoorTop',hud),strip=el('div','dayStrip',top),lead=el('div','dayLead',top);
  strip.setAttribute('role','img');lead.setAttribute('role','img');
  for(const e of [strip,lead])e.setAttribute('lang','sv');
  const rows=[0,1].map(slot=>{
    const row=el('div','favourRow',top),card=el('button','favour',row),change=el('button','favourSwap',row);
    for(const b of [card,change]){b.type='button';b.setAttribute('lang','sv');}
    card.onclick=()=>choose('pin',slot);
    change.onclick=()=>choose('swap',slot);
    change.innerHTML=pack.icons.swap;change.setAttribute('aria-label','Byt till en annan önskan');
    return {row,card,change};
  });
  const balloon=el('div','outdoorShout',hud);balloon.hidden=true;
  let shout=null,last='';
  function set(node,key,html,label){
    if(node.dataset.key===key)return;
    node.dataset.key=key;node.innerHTML=html;
    if(label)node.setAttribute('aria-label',label);
  }
  function say(text){
    // Repeating the same line should still be read again.
    voice.textContent=voice.textContent===text?text+' ':text;
  }
  function status(hidden,scene,tip,bag){
    top.hidden=hidden;
    if(hidden)return;
    const earned=wallet.flash>0?wallet.paid:0;
    set(strip,[wallet.day,wallet.coins,earned].join(),
      pack.icons.sun+wallet.day+'<i></i>'+pack.icons.coin+wallet.coins+(earned?'<span class="earned">+'+earned+'</span>':''),
      'Dag '+wallet.day+'. '+wallet.coins+' mynt.'+(earned?' Du fick '+earned+' mynt.':''));
    const key=scene.join();
    lead.hidden=!scene.length;
    if(scene.length)set(lead,key+tip,outdoorScene(scene,art),tip);
    if(scene.length&&key+tip!==last){
      if(last.split('|')[0]!==tip)say(tip);
      last=key+tip;
    }
    rows.forEach(({row,card,change},slot)=>{
      const o=wallet.lesson>=4?tale.state.offers[slot]:null;
      row.hidden=!o;
      if(!o)return;
      const have=Math.min(o.count,o.slot?o.progress:bag[o.kind]||0),ready=tale.offerReady(o),pinned=tale.state.pin===slot&&!o.done;
      set(card,[o.kind,o.actor,have,ready,o.done,pinned].join(),
        '<span>'+pack.icons[o.actor]+'</span><span>'+pack.icons[o.kind]+'</span><span>'+have+'/'+o.count+'</span>'+
        (o.done?'<span class="go">'+outdoorTick+'</span>':'<span class="go">'+outdoorGo+'</span><span>'+pack.icons.coin+'</span><span>'+o.pay+'</span>'),
        pack.names[o.actor]+': '+tale.line(o)+' '+have+' av '+o.count+'. '+(o.done?'Klart.':o.pay+' mynt.'+(ready?' Redo att lämna.':'')));
      card.className=ready?'favour ready':'favour';
      card.disabled=o.done;
      card.setAttribute('aria-pressed',String(pinned));
      change.hidden=!pinned||ready;
    });
  }
  return {status,say,art,shout(actor,line,scene){
    shout={actor,time:3.8};say(line);
    balloon.innerHTML=outdoorScene([actor,...scene],art);
  },tick(dt){
    if(shout&&(shout.time-=dt)<=0)shout=null;
  },project(hidden,head){
    balloon.hidden=hidden||!shout;
    if(balloon.hidden)return;
    // Keep a cheer from a distant friend at the edge of the view.
    const [x,y]=head(shout.actor),w=balloon.offsetWidth/2+10;
    balloon.style.left=clamp(x,w,Math.max(w,innerWidth-w))+'px';
    balloon.style.top=clamp(y,balloon.offsetHeight+84,innerHeight-120)+'px';
  },get shouting(){return shout?.actor;}};
}
