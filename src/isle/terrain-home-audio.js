// First Morning phase 6. Small instruments for the things that play at home.
// The shared sound kit plays each effect to its end. A tune has to stop the
// moment Pip leaves, so every note here can be cut short without a click.
// All tunes are written for the island.
const hmTimbres={
  // wave: strength of each overtone. a: attack. fade: how fast it dies away.
  // bright: where the tone starts and settles, in multiples of the note.
  piano:{wave:[1,.4,.19,.09,.045,.02],a:.007,fade:.62,rel:.13,bright:[7,2.4],gain:.2},
  pluck:{wave:[1,.1,.2,.03],a:.005,fade:.27,rel:.09,bright:[6,2.6],gain:.17},
  box:{wave:[1,.05,.03,.16],a:.004,fade:.42,rel:.12,bright:[6,3.5],gain:.12},
  bass:{wave:[1,.42,.16,.05],a:.012,fade:.5,rel:.1,bright:[5,2.5],gain:.17},
  pad:{wave:[1,.18,.08,.03],a:.45,fade:3,rel:.4,bright:[3,3],gain:.055}
};
// Noise: a low and a high edge, and how it swells and fades in seconds.
const hmNoises={
  tick:{band:[1250,1.3],a:.001,fade:.012,gain:.24,tone:[760,470]},
  tack:{band:[980,1.3],a:.001,fade:.014,gain:.24,tone:[590,370]},
  shake:{band:[3300,.9],a:.008,fade:.022,gain:.055},
  drop:{a:.002,fade:.03,gain:.06,tone:[640,980]},
  rain:{band:[2300,.35],a:.35,fade:2.6,gain:.05},
  wave:{band:[520,.5],a:1.3,fade:.75,gain:.12}
};
const hmHz=n=>440*2**(n.at(-1)-4+('C.D.EF.G.A.B'.indexOf(n[0])+(n[1]==='#'?1:n[1]==='b'?-1:0)-9)/12);
// Every tune gets its own set of voices, joined on one bus into the game's
// sound. Muting in the pause menu therefore reaches all of them.
function hmVoices(ctx,out){
  const bus=ctx.createGain(),voices=[],waves={};
  bus.connect(out);
  let hiss,rush=0,tapped=0;
  function noise(){
    if(!hiss){
      hiss=ctx.createBuffer(1,Math.round(ctx.sampleRate*1.5),ctx.sampleRate);
      const d=hiss.getChannelData(0);
      let seed=7411;
      for(let i=0;i<d.length;i++)d[i]=(seed=seed*16807%2147483647)/1073741823.5-1;
    }
    return hiss;
  }
  function cut(v,t){
    if(v.gone)return;
    v.gone=true;v.end=t+.04;
    v.mute.gain.setValueAtTime(1,t);v.mute.gain.linearRampToValueAtTime(0,t+.03);
    for(const s of v.sources)s.stop(t+.04);
  }
  // A few overlapping notes sound rich. More only gets loud and muddy.
  function room(t,id){
    for(let i=voices.length-1;i>=0;i--)if(voices[i].end<=ctx.currentTime)voices.splice(i,1);
    const ringing=voices.filter(v=>!v.gone&&v.end>t);
    for(const v of ringing)if(v.id===id)cut(v,Math.max(t,ctx.currentTime));
    const rest=ringing.filter(v=>!v.gone);
    if(rest.length>=6)cut(rest[0],Math.max(t,ctx.currentTime));
    return rest.length;
  }
  // Quick fingers strike more softly. Each new key takes its loudness from how
  // many came just before it, and a key already ringing is left alone. A single
  // note, or a calm row of them, keeps its full tone.
  function touch(t){
    rush*=Math.exp((tapped-t)/.3);tapped=t;
    const soft=Math.max(.36,1/(1+.8*Math.max(0,rush-.2)));
    rush++;
    return soft;
  }
  function play(name,at,note,dur=1,loud=1,finger=false){
    // Start on a whole sample. In between, Chrome can put a click on the note.
    const t=(Math.ceil(Math.max(at,ctx.currentTime)*ctx.sampleRate)+.25)/ctx.sampleRate,n=hmNoises[name],k=n||hmTimbres[name],id=name+(note||'');
    // Each note is a little softer the more there are, so quick hands stay mild.
    loud/=1+.07*room(t,id);
    if(finger)loud*=touch(t);
    const level=ctx.createGain(),mute=ctx.createGain(),sources=[];
    level.connect(mute);mute.connect(bus);
    let end;
    if(n){
      end=t+n.a+n.fade*8;
      if(n.band){
        const s=ctx.createBufferSource(),f=ctx.createBiquadFilter();
        s.buffer=noise();s.loop=true;f.type='bandpass';[f.frequency.value,f.Q.value]=n.band;
        s.connect(f);f.connect(level);s.start(t);sources.push(s);
      }
      if(n.tone){
        const s=ctx.createOscillator();
        s.frequency.setValueAtTime(n.tone[0],t);s.frequency.exponentialRampToValueAtTime(n.tone[1],t+n.fade*2);
        s.connect(level);s.start(t);sources.push(s);
      }
    }else{
      const f=hmHz(note),s=ctx.createOscillator(),soft=ctx.createBiquadFilter();
      waves[name]??=ctx.createPeriodicWave(new Float32Array(k.wave.length+1),new Float32Array([0,...k.wave]));
      s.setPeriodicWave(waves[name]);s.frequency.value=f;
      soft.type='lowpass';soft.Q.value=.3;
      soft.frequency.setValueAtTime(Math.min(4200,f*k.bright[0]),t);
      soft.frequency.setTargetAtTime(Math.min(3000,f*k.bright[1]),t,.16);
      s.connect(soft);soft.connect(level);s.start(t);sources.push(s);
      level.gain.setTargetAtTime(0,t+Math.max(dur,k.a),k.rel);
      end=t+Math.max(dur,k.a)+k.rel*7;
    }
    level.gain.setValueAtTime(0,t);
    level.gain.linearRampToValueAtTime(k.gain*loud,t+k.a);
    // High notes die away sooner, like short strings.
    level.gain.setTargetAtTime(0,t+k.a,n?k.fade:k.fade*Math.min(1.5,Math.sqrt(440/hmHz(note))));
    for(const s of sources)s.stop(end);
    sources[0].onended=()=>mute.disconnect();
    voices.push({id,mute,sources,end,gone:false});
  }
  function stop(cut){
    // A sleeping sound clock, or a page put away whole, would play the fade when
    // it wakes up again.
    if(cut||ctx.state!=='running'||document.hidden)bus.disconnect();
    else{
      const t=ctx.currentTime;
      bus.gain.setValueAtTime(1,t);bus.gain.linearRampToValueAtTime(0,t+.025);
      setTimeout(()=>bus.disconnect(),80);
    }
    for(const v of voices)if(v.end>ctx.currentTime)for(const s of v.sources)s.stop(ctx.currentTime+.03);
    voices.length=0;
  }
  return {play,stop,get count(){return voices.filter(v=>!v.gone&&v.end>ctx.currentTime).length;}};
}
// A tune is a few lines of notes on an even beat. A dash waits.
// [instrument, how long a note rings, loudness, notes]
function hmTune(name,step,lines,loop=true){
  const notes=[];
  let length=0;
  for(const [voice,ring,loud,text] of lines){
    const beats=text.trim().split(/\s+/);
    length=Math.max(length,beats.length);
    beats.forEach((n,i)=>{
      if(n==='-')return;
      for(const one of n.split('+'))notes.push({t:i*step,voice,note:hmNoises[voice]?'':one,ring,loud});
    });
  }
  return {name,loop,notes:notes.sort((a,b)=>a.t-b.t),length:length*step};
}
const hmPianoKeys=['G4','A4','B4','D5','E5'];
const hmPianoTune=hmTune('Pips visa',.3,[
  ['piano',1.5,.8,`B4 - - D5 G5 -  E5 - - - D5 C5  D5 - B4 - G4 -  A4 - - - - -
    G4 - - B4 E5 -  D5 - - - C5 B4  C5 - A4 - F#4 -  G4 - - B4 D5 -  G5 - - - - - - -`],
  ['piano',1.1,.42,`G3 - B3 - D4 -  C3 - G3 - E4 -  G3 - D4 - B3 -  D3 - A3 - F#3 -
    E3 - B3 - G3 -  C3 - G3 - E4 -  A3 - E3 - D3 -  G3 - D4 - B3 -  G3 - D4 - - - - -`]
],false);
// Humming in the shower: water, a small tune and the last drops.
const hmWashTune=hmTune('Duschvisa',.3,[
  ['rain',1,.7,'x'],
  ['pluck',.6,.8,'- - E5 - G5 - A5 G5 E5 - D5 G5 E5 -'],
  ['drop',1,.6,'- - - - - - - - - x - x - x']
],false);
const hmTapes=[
  hmTune('Havsbris',.357,[
    ['pluck',1.2,.8,`C5 - - A4 - C5 D5 -  F5 - - - D5 - A4 -  D5 - - Bb4 - D5 C5 -  G4 - - - - - - -
      A4 - - C5 - F5 G5 -  E5 - - - C5 - E5 -  D5 - F5 - D5 - Bb4 -  C5 - - - G4 - - -`],
    ['bass',1.1,.62,`F3 - - - C4 - - -  D3 - - - A3 - - -  Bb3 - - - F3 - - -  C3 - - - G3 - - -
      F3 - - - C4 - - -  A3 - - - E3 - - -  Bb3 - - - F3 - - -  C3 - - - G3 - - -`],
    ['pad',2.5,.7,`A3+C4 - - - - - - -  F3+A3 - - - - - - -  F3+Bb3 - - - - - - -  E3+G3 - - - - - - -
      A3+C4 - - - - - - -  C4+E4 - - - - - - -  F3+Bb3 - - - - - - -  E3+G3 - - - - - - -`]
  ]),
  hmTune('Regn på taket',.31,[
    ['box',1.6,.85,`E5 - C5 A4 - -  - C5 - D5 - C5  G4 - - E5 - -  D5 - B4 - - -
      A4 - C5 E5 - G5  A5 - - F5 - C5  D5 - F5 - E5 D5  C5 - A4 - - -`],
    ['pluck',.9,.4,`A3 - E4 - C4 -  F3 - C4 - A3 -  C4 - G3 - E4 -  G3 - D4 - B3 -
      A3 - E4 - C4 -  F3 - C4 - A3 -  D4 - A3 - G3 -  A3 - E4 - - -`],
    ['drop',0,.7,`- x - - - x  - - - x - -  - x x - - -  - - - - x -
      - - x - - -  - x - - - x  - - - x - -  - - x - x -`]
  ]),
  hmTune('Marknadsdag',.262,[
    ['pluck',.7,.8,`F#4 A4 - D5 - A4 B4 -  B4 - D5 - - B4 G4 -  A4 - F#4 A4 - D5 E5 -  C#5 - - E5 - - - -
      D5 - F#5 - D5 B4 - -  B4 D5 - G5 - F#5 D5 -  E5 - C#5 - A4 - B4 C#5  D5 - - A4 D5 - - -`],
    ['bass',.4,.6,`D3 - A3 - D3 - A3 -  G3 - D3 - G3 - D3 -  D3 - A3 - D3 - A3 -  A3 - E3 - A3 - E3 -
      B3 - F#3 - B3 - F#3 -  G3 - D3 - G3 - B3 -  A3 - E3 - A3 - E3 -  D3 - A3 - D3 - - -`],
    ['shake',0,.8,Array(8).fill('- x - x - x x x').join(' ')]
  ])
];
const hmSpeeds=[['Långsamt',60],['Lagom',88],['Snabbt',126]];
const hmTicks=hmSpeeds.map(([name,bpm])=>hmTune(name,60/bpm,[['tick',0,1,'x -'],['tack',0,1,'- x']]));
// The sound of each programme. The picture follows the same clock.
const hmShows=[
  hmTune('Soluppgång',.5,[
    ['wave',0,.8,'x - - - - - - - x - - - - - - - x - - - - - - -'],
    ['pad',3.5,.85,'C4+G4 - - - - - - - F3+C4 - - - - - - - G3+D4 - - - - - - -'],
    ['box',1.5,.55,'- - G4 - C5 - E5 - - - C5 - F5 - A4 - - - D5 - B4 - G4 -']]),
  hmTune('Krabbdans',.25,[
    ['pluck',.4,.7,`C5 - E5 - G4 - - G4 A4 - C5 - G4 - - -  F4 - A4 - C5 - - A4 B4 - D5 - G4 - - -`],
    ['bass',.25,.55,`C3 - G3 - C3 - G3 - A3 - E3 - C3 - G3 -  F3 - C4 - F3 - C4 - G3 - D3 - G3 - D3 -`],
    ['tack',0,.18,'- - x - - - x - - - x - - - x x  - - x - - - x - - - x - - - x x']]),
  hmTune('Blomman',.375,[
    ['drop',0,.9,'- x - x x - x - x x - x - x - - - - - - - - - - - - - - - - - -'],
    ['pluck',1,.6,'- - - - - - - - D4 - - F#4 - - A4 - - B4 - D5 - F#5 A5 - F#5 - D5 - A4 - B4 -'],
    ['pad',2.6,.75,'D4+F#4 - - - - - - - B3+D4 - - - - - - - G3+B3 - - - - - - - A3+C#4 - - - - - - -']]),
  hmTune('Fyren',.5,[
    ['wave',0,.6,'x - - - - - - - - - - - x - - - - - - - - - - -'],
    ['pad',5,.9,'A3+E4 - - - - - - - - - - - F3+C4 - - - - - - - - - - -'],
    ['box',2,.5,'- - E5 - - - C5 - - B4 - - - - A4 - - - C5 - - G4 - -']])
];
