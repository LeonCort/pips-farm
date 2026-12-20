// Written conversations with pictures, and the outdoor status, for First
// Morning (docs/FIRST-HOUR.md). Everything spoken is also visible Swedish.
// The CSS travels with the file because the page build has a fixed stylesheet
// list, and it is only added when an island with days opens.
function outdoorStyle(){
  const css=document.createElement('style');
  css.textContent=`
.outdoorVoice{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.dialogue.story svg{display:block;width:100%;height:100%;max-width:none;margin:0}
.brookUI.morning button.dialogue.story{border-radius:34px;padding:1.2em clamp(14px,3vw,26px) .8em;font-size:clamp(18px,min(4.8vw,3.4vh),25px)}
.dialogue.story .storyRow{display:flex;align-items:center;gap:clamp(10px,2.6vw,20px)}
.dialogue.story .face{flex:none;width:clamp(50px,14vw,84px);aspect-ratio:1}
.dialogue.story .line{flex:1;min-width:0}
.dialogue.story.ask .line{color:#125e53}
.dialogue.story .token{display:inline-block!important;width:1.5em;height:1.5em;padding:.08em!important;box-sizing:border-box;vertical-align:middle}
.dialogue.story .token svg{width:100%!important;height:100%!important}
.dialogue.story .storyEnd{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:.5em;min-height:40px}
.dialogue.story .storyPictures{display:flex;flex-wrap:wrap;align-items:center;gap:clamp(5px,1.4vw,12px);transition:opacity .2s}
.dialogue.story.writing .storyPictures{opacity:.25}
.dialogue.story .storyPictures>*{position:relative;width:clamp(32px,8.6vw,48px);aspect-ratio:1}
.dialogue.story .storyPictures>.go{width:clamp(13px,3vw,20px);color:#197a70}
.dialogue.story .storyPictures b{position:absolute;right:-6px;bottom:-5px;background:#197a70;color:white;border-radius:1em;padding:0 .4em;font-size:.72em;line-height:1.45}
.dialogue.story .tick{flex:none;display:flex;align-items:center;gap:6px;margin-left:auto;color:#197a70;font-weight:600}
.dialogue.story .tick svg{width:30px;height:30px}
.dialogue.story .tick.deal{background:#26895c;color:white;border-radius:30px;padding:6px 16px}
.dialogue.story.writing .tick{visibility:hidden}
@media(max-height:460px){.brookUI.morning button.dialogue.story{font-size:16px;padding-block:14px 8px}
  .dialogue.story .face{width:48px}.dialogue.story .storyEnd{margin-top:2px;min-height:32px}.dialogue.story .storyPictures>*{width:30px}}
.brookUI.morning .outdoorTop{position:absolute;left:max(12px,env(safe-area-inset-left));top:calc(16px + env(safe-area-inset-top));
  display:flex;flex-direction:column;align-items:flex-start;gap:8px;pointer-events:none}
.brookUI.morning .outdoorTop svg{display:block;width:30px;height:30px}
.brookUI.morning .dayStrip{display:flex;align-items:center;gap:5px;background:#fff2cfed;border-radius:22px;padding:6px 12px;box-shadow:var(--edge);font-size:20px;line-height:1}
.brookUI.morning .dayStrip .earned{color:#197a70;background:#ffdd79;border-radius:20px;padding:3px 7px}
.brookUI.morning .dayStrip i{width:8px}
.brookUI.morning .dayLead{display:flex;align-items:center;gap:6px;background:#fff2cfed;border-radius:22px;padding:6px 10px;box-shadow:var(--edge);max-width:min(400px,calc(100vw - 100px));box-sizing:border-box;flex-wrap:wrap}
.brookUI.morning .dayLead>.leadText{flex:1 1 170px;place-items:start;text-align:left;font-size:clamp(15px,2.4vw,18px);line-height:1.25;color:#533f30}
.brookUI.morning .landingPrize .prizeName{display:block;white-space:nowrap;font-size:18px;background:#fffbe9;color:#533f30;border-radius:20px;padding:4px 14px;box-shadow:var(--edge)}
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
  background:#fffbe9;border-radius:26px;padding:7px 13px;box-shadow:var(--edge);width:max-content;max-width:min(88vw,360px);box-sizing:border-box;color:#533f30;font-size:17px;line-height:1.25;text-align:left}
.brookUI.morning .outdoorShout>span{flex:none}.brookUI.morning .outdoorShout>.shoutText{flex:0 1 auto}
.brookUI.morning .outdoorShout svg{display:block;width:36px;height:36px}
.brookUI.morning .outdoorShout .go svg{width:14px;height:14px}
.brookUI.morning button.speech.greet.picture{display:flex;align-items:center;gap:6px;padding:6px 14px 6px 10px}
.brookUI.morning button.speech.greet.picture[hidden]{display:none}
.brookUI.morning button.speech.greet.picture svg{display:block;width:32px;height:32px}
.brookUI.morning button.landingGuide.picture{display:grid;place-items:center}
.brookUI.morning button.landingGuide.picture svg{width:30px;height:30px}
.brookUI.morning button.laterTrade{left:calc(50% + min(43vw,290px));bottom:calc(max(4vh,env(safe-area-inset-bottom)) + 100px);
  transform:translate(-50%,0);width:48px;height:48px;padding:0;border-radius:50%;z-index:2}
@media(prefers-reduced-motion:no-preference){
  .dialogue.story .joke-wobble svg{animation:jokeWobble .62s ease-in-out 4;transform-origin:50% 100%}
  .dialogue.story .joke-ears svg{animation:jokeEars .48s ease-in-out 4}
  .dialogue.story .joke-sing svg{animation:jokeEars .34s ease-in-out 6}
  .dialogue.story .joke-spoon svg,.dialogue.story .joke-fork svg{animation:jokeWobble .34s ease-in-out 5}
  .brookUI.morning button.favour.ready{animation:jokeReady 1.4s ease-in-out infinite}
  .brookUI.morning .outdoorShout{animation:pipThink .22s ease-out}
}
@keyframes jokeWobble{25%{transform:rotate(-9deg)}75%{transform:rotate(9deg)}}
@keyframes jokeEars{50%{transform:scaleY(1.12) translateY(-4%)}}
@keyframes jokeReady{50%{transform:scale(1.04)}}
`;
  document.head.appendChild(css);
}

const outdoorGo='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3L19 12L5 21Z" fill="currentColor"/></svg>';
const outdoorTick='<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M6 21L16 31L34 9" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></svg>';
// Scenes are short lists: 'tent', '3 apple', '2/5 wood' or '>' for an arrow.
function outdoorScene(scene,art){
  return scene.map(part=>{
    if(part==='>')return '<span class="go">'+outdoorGo+'</span>';
    const [count,item]=part.includes(' ')?part.split(' '):['',part];
    return '<span class="'+item+'">'+(art(item)||'')+(count?'<b>'+count+'</b>':'')+'</span>';
  }).join('');
}

// Pictures stay in the text as decoration, so labels leave them out.
const outdoorPlain=text=>text.replace(/\s*\[[a-z]+\]/g,'');

// Same contract as the older written card in terrain-dialogue.js, so the
// camera, listening poses and lip movement work without change. finish()
// first completes the current text, then turns to the next card, and is only
// false once everything is read.
function storyCard(button,card,art){
  const {actor,scene,joke,pay,claim}=card.picture,lines=card.lines;
  let speaker=actor,age=0;
  let page=0,letters=[],elapsed=0,index=0,beat=0;
  button.dataset.voice=actor;
  // The creator accepts letters, marks, spaces, apostrophes and hyphens only.
  const speakers=new RegExp('((?:'+morningName+'|Rut|Tage)(?![\\p{L}\\p{M}]))','gu');
  const ink=text=>text.split(speakers).map((part,i,all)=>{
    const run=Array.from(part,c=>'<i>'+c+'</i>').join('');
    return i%2&&!/[\p{L}\p{M}]$/u.test(all[i-1])?'<strong>'+run+'</strong>':run;
  }).join('');
  function paint(dt){
    age+=dt;elapsed+=dt;
    while(index<letters.length&&elapsed>=0){
      const letter=letters[index++];
      letter.style.visibility='visible';
      const pause=/[.!?…]/.test(letter.textContent);
      if(pause)beat++;
      elapsed-=pause?.19:letter.textContent===','?.09:.032;
    }
    button.classList.toggle('writing',index<letters.length);
  }
  function show(){
    age=0;
    speaker=card.direction?.speakers?.[page]||actor;
    button.dataset.voice=speaker;
    const name=card.direction?.speakers?islandVoices[speaker].name:card.speaker;
    const last=page===lines.length-1,text=lines[page];
    const gag=card.direction?.speakers&&speaker==='east'&&text.includes('[fork]')?'fork':!page&&joke;
    const extra=pay?[...(scene.length?['>']:[]),'+'+pay+' coin']:[];
    button.className='dialogue story'+(last&&lines.length>1?' ask':'');
    button.setAttribute('aria-label',name+'. '+outdoorPlain(text)+(last&&pay&&!text.includes('mynt')?' '+pay+' mynt.':'')+(last&&claim?' '+claim+'.':' Fortsätt.'));
    // Split keeps the token names at the odd places.
    // Keep the spoken Swedish intact while pairing place names with the
    // same pictures that open them in the workshop.
    const places={bänken:'bench',arbetsbänken:'bench',verktygsbänken:'bench',öboden:'kiosk','dina fynd':'lens','allt du hittar':'lens'};
    const previous=new URLSearchParams(location.search).get('room')==='previous';
    function illustrated(copy){
      if(previous)return ink(copy);
      return copy.split(/(\b(?:bänken|arbetsbänken|verktygsbänken)\b|Öboden|Dina fynd|allt du hittar)/gi).map((part,i)=>{
        if(!(i%2))return ink(part);
        const first=part.split(' ')[0],picture=art(places[part.toLowerCase()]);
        return '<span style="white-space:nowrap"><i class="token">'+picture+'</i> '+ink(first)+'</span>'+ink(part.slice(first.length));
      }).join('');
    }
    // Keep trailing punctuation with its picture at narrow line breaks.
    const html=text.split(/(\[[a-z]+\][.!?,…]?)/).map((part,i)=>{
      if(!(i%2))return illustrated(part);
      const end=part.indexOf(']');
      return '<span style="white-space:nowrap"><i class="token">'+(art(part.slice(1,end))||'')+'</i>'+ink(part.slice(end+1))+'</span>';
    }).join('');
    button.innerHTML='<span class="speaker">'+name+'</span><span class="storyRow"><span class="face'+(gag&&!reduced?' joke-'+gag:'')+'">'+(art(speaker)||'')+'</span>'+
      '<span class="line">'+html+'</span></span><span class="storyEnd"><span class="storyPictures">'+(last?outdoorScene([...scene,...extra],art):'')+'</span>'+
      '<span class="tick'+(last&&claim?' deal':'')+'">'+(last&&claim?claim:'')+(last?outdoorTick:outdoorGo)+'</span></span>';
    letters=button.querySelectorAll('i');elapsed=index=0;
    paint(reduced?Infinity:0);
  }
  button.style.left=button.style.top='';
  button.setAttribute('lang','sv');
  show();
  return {paint,get page(){return page;},get actor(){return speaker;},get mood(){return card.direction?.moods?.[page];},get age(){return age;},get reply(){return page===lines.length-1&&index===letters.length&&claim;},get beat(){return beat;},get speaking(){return index<letters.length&&elapsed>-.07;},finish(){
    if(index<letters.length){paint(Infinity);return true;}
    if(page<lines.length-1){page++;show();return true;}
    return false;
  }};
}

// Coins, the single guided step and the two favours. Only touch the DOM when
// something visible changes.
function outdoorHud({hud,pack,tale,wallet,balance,art,choose}){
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
  let shout=null,last='',bottom=null,width=0,height=0;
  // Measure only on content or viewport changes. The observer also catches
  // wrapping after late font loads and safe-area changes.
  if(window.ResizeObserver)new ResizeObserver(()=>{bottom=null;}).observe(top);
  function show(node,hidden){
    if(node.hidden!==hidden){node.hidden=hidden;bottom=null;}
  }
  function set(node,key,html,label){
    if(node.dataset.key===key)return;
    bottom=null;node.dataset.key=key;node.innerHTML=html;
    if(label)node.setAttribute('aria-label',label);
  }
  function say(text){
    text=outdoorPlain(text);
    // Repeating the same line should still be read again.
    voice.textContent=voice.textContent===text?text+' ':text;
  }
  function status(hidden,scene,tip,bag){
    show(top,!!hidden);
    if(hidden)return;
    const total=balance(),earned=wallet.flash>0?wallet.paid:0;
    set(strip,[wallet.day,total,earned].join(),
      pack.icons.sun+wallet.day+'<i></i>'+pack.icons.coin+'<b class="coinTotal">'+total+'</b>'+(earned?'<span class="earned">+'+earned+'</span>':''),
      'Dag '+wallet.day+'. '+wallet.coins+' mynt.'+(earned?' Du fick '+earned+' mynt.':''));
    const key=scene.join();
    show(lead,!tip);
    if(tip){
      set(lead,key+tip,outdoorScene(scene,art)+'<span class="leadText">'+tip+'</span>',tip);
      if(last!==tip){say(tip);last=tip;}
    }
    rows.forEach(({row,card,change},slot)=>{
      const o=wallet.lesson>=4?tale.state.offers[slot]:null;
      // A thank-you needs the room on a narrow screen.
      show(row,!o||!!shout&&innerWidth<600);
      if(!o)return;
      const have=o.done?o.count:tale.have(o),ready=tale.offerReady(o),pinned=tale.state.pin===slot&&!o.done;
      set(card,[o.kind,o.actor,have,ready,o.done,pinned].join(),
        '<span>'+pack.icons[o.actor]+'</span><span>'+pack.icons[o.kind]+'</span><span>'+have+'/'+o.count+'</span>'+
        (o.done?'<span class="go">'+outdoorTick+'</span>':'<span class="go">'+outdoorGo+'</span><span>'+pack.icons.coin+'</span><span>'+o.pay+'</span>'),
        pack.names[o.actor]+': '+tale.line(o)+' '+have+' av '+o.count+'. '+(o.done?'Klart.':o.pay+' mynt.'+(ready?' Redo att lämna.':'')));
      card.className=ready?'favour ready':'favour';
      card.disabled=o.done;
      card.setAttribute('aria-pressed',String(pinned));
      show(change,!pinned||ready);
    });
  }
  return {status,say,art,shout(actor,line,scene){
    shout={actor,time:3.8};say(line);
    balloon.innerHTML=outdoorScene([actor],art)+'<span class="shoutText">'+outdoorPlain(line)+'</span>'+outdoorScene(scene,art);
  },tick(dt){
    if(shout&&(shout.time-=dt)<=0)shout=null;
  },project(hidden,head){
    balloon.hidden=hidden||!shout;
    if(balloon.hidden)return;
    // Keep a cheer from a distant friend at the edge of the view.
    const [x,y]=head(shout.actor),w=balloon.offsetWidth/2+10,h=balloon.offsetHeight;
    balloon.style.left=clamp(x,w,Math.max(w,innerWidth-w))+'px';
    balloon.style.top=clamp(y,h+84,innerHeight-120)+'px';
  },get bottom(){
    if(bottom===null||width!==innerWidth||height!==innerHeight){
      width=innerWidth;height=innerHeight;bottom=top.offsetTop+top.offsetHeight;
    }
    return bottom;
  },get shouting(){return shout?.actor;}};
}
