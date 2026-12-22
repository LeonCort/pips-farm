// Leon's partial apple example and live First Morning interactions.
const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const C=vm.createContext({URLSearchParams});
for(const name of ['story','voices','quests','days'])vm.runInContext(fs.readFileSync(__dirname+'/../src/isle/terrain-'+name+'.js','utf8'),C);
const wallet={lesson:1},bag={apple:1},t=C.islandTale(wallet,bag,new Set());
t.state.step=11;
const apples=t.stage();
assert.equal(apples.kind,'apple');
assert.equal(t.ready(),false);
bag.apple=0;
for(const actor of ['host','west','east']){
  assert.match(t.reply(actor),/3 äpplen/);
  assert.doesNotMatch(t.reply(actor),/äpplen till/);
}
bag.apple=1;
const replies=['host','west','east'].map(actor=>t.reply(actor));
assert.equal(new Set(replies).size,3);
for(const line of replies)assert.match(line,/2 äpplen/);
bag.apple=2;
assert.match(t.reply('west'),/1 äpple\b/);
bag.apple=5;
assert(t.ready());
assert.equal(t.stage(),apples);
t.advance();
assert.match(t.reply('east'),/brasan/);
t.event('fish');
assert(!t.ready());
t.event('dinner');
assert(t.ready());
wallet.lesson=4;
const give={kind:'apple',actor:'west',count:5,slot:0,pay:4,done:false};
const show={kind:'bug',actor:'east',count:2,slot:1,pay:8,progress:0,done:false};
t.state.offers=[give,show];t.state.pin=0;
bag.apple=3;
assert.equal(t.progress(give).left,2);
assert.match(t.reply('host'),/2 äpplen/);
assert.equal(t.claim(give),0);
t.event('apple');
assert.equal(t.progress(give).left,2);
t.event('bug');
assert.equal(t.progress(show).left,1);
bag.apple=5;
assert.equal(t.claim(give),4);
assert.equal(t.claim(give),0);
assert.equal(bag.apple,0);
const restored=C.islandTale(wallet,bag,new Set());
restored.load(t.state);
const saved=restored.state.offers[1];
assert.equal(restored.progress(saved).left,1);
restored.event('bug');
assert.equal(restored.claim(saved),8);
assert.equal(restored.claim(saved),0);
console.log('Story progress and resident replies passed');
wallet.lesson=1;t.state.step=9;
Object.assign(t.state.hearth,{wood:3,stone:2});
bag.wood=2;
assert.equal(t.missing(t.stage(),'wood'),0);
assert(!t.ready());
t.state.hearth.wood=5;
assert(t.ready());
assert.equal(t.reply('west'),undefined);
assert.equal(C.islandStoryReply('unknown','host',{}),undefined);
assert.equal(C.islandStoryReply('supperApples','west',{phase:'ready'}).includes('0'),false);

// Simulate every legacy cursor and restore it from an intentionally wrong
// numeric position. A stable key must win, including the branching routes.
const legacy=vm.runInContext('islandLegacySteps',C);
for(const lesson of [1,2,3])for(const [step,key] of legacy[lesson].entries()){
  const run=C.islandTale({lesson},{},new Set());
  run.load({v:2,first:'east',step});
  assert.equal(run.save().key,key);
  run.load({...run.save(),step:99});
  assert.equal(run.index,step);
}
const picnic=vm.runInContext('islandQuestSamples.picnic',C);
const purse={coins:0},basket={},play=()=>C.islandTale(purse,basket,new Set(),picnic);
const game=play();
assert.equal(game.stage().actor,'host');
game.advance();
assert(!game.advance());
basket.apple=1;game.event('apple');
assert(!game.state.receipts.includes('basketFull'));
assert.match(game.reply('east'),/1 äpple/);
basket.apple++;game.event('apple');
assert(game.state.receipts.includes('basketFull'));
assert(game.advance());
const hand=game.stage();
assert.equal(hand.actor,'west');
basket.apple=1;assert(!game.advance(hand));
basket.apple=2;assert(game.advance(hand));assert(!game.advance(hand));
assert.equal(basket.apple,0);
const resumed=play();resumed.load(game.save());
assert.equal(resumed.stage().actor,'east');
const final=resumed.save();
resumed.load({...final,receipts:[]});assert(!resumed.advance());
resumed.load(final);assert(resumed.advance());
assert.equal(purse.coins,6);
assert.equal(resumed.stage().id,'free');
assert(!resumed.advance());
resumed.load({...resumed.save(),key:'picnic.sing'});
resumed.advance();assert.equal(purse.coins,6);
assert.throws(()=>C.islandTale({}, {},new Set(),{...picnic,steps:[hand,hand]}),/duplicate/);
console.log('Chapter keys, picnic simulation and reward replay passed');
assert.throws(()=>C.islandTale({}, {},new Set(),{...picnic,rules:[{id:'oops',on:'action:apple',when:{item:1}}]}),/condition/);
const rewardWallet={lesson:1,coins:0},rewardRun=C.islandTale(rewardWallet,{},new Set());
rewardRun.load({v:2,key:'feast',step:13});
rewardRun.advance();
assert.equal(rewardWallet.coins,12);
assert(rewardWallet.supper);
rewardRun.load({...rewardRun.save(),key:'feast'});
rewardRun.advance();
assert.equal(rewardWallet.coins,12);

// Narrative Pass. Memory is a consequence of play, never a guess about it.
const visitor=C.islandTale({lesson:1},{},new Set());
const voices=vm.runInContext('islandVoices',C);
assert.equal(visitor.visit('east',false,{rain:true}).text,voices.east.rain);
assert.notEqual(visitor.visit('east',false,{rain:true}).text,voices.east.rain);
assert.equal(visitor.visit('west',false,{evening:true}).text,voices.west.evening);
visitor.load({v:2,key:'feast',step:13});
const feast=visitor.stage();
assert.equal(C.dayCard(feast).direction.speakers.join(','),'west,east,west,west');
assert(!visitor.state.receipts.includes('supper'));
visitor.advance();
assert.notEqual(visitor.visit('host').text,voices.host.memories.supper);
const recall=C.islandTale({lesson:2,day:2},{},new Set());
recall.load(visitor.save());
assert.equal(recall.visit('host').text,voices.host.memories.supper);
const again=C.islandTale({lesson:2,day:2},{},new Set());
again.load(recall.save());
assert.notEqual(again.visit('host').text,voices.host.memories.supper);
assert.equal(resumed.visit('east').text,voices.east.memories.picnicPaid);
for(const [slot,offers] of vm.runInContext('islandFavours',C).entries())for(const f of offers){
  const lines=f.actors.map(actor=>visitor.line({actor,slot,kind:f.kind}));
  assert.equal(new Set(lines).size,f.actors.length,f.kind);
  assert(lines.every(line=>line&&line.length<150));
}
const directions=vm.runInContext('islandDirections',C);
for(const job of [feast,...picnic.steps.filter(s=>s.id==='speak')]){
  const dir=directions[job.key];
  assert.equal(dir.moods.length,job.lines.length);
  assert(dir.moods.every(m=>['show','grateful','proud','excited','happy','calm','curious'].includes(m)));
  if(dir.speakers)assert(dir.speakers.every(name=>voices[name])&&dir.speakers.length===job.lines.length);
}
console.log('Narrative memory, voices, weather and speaker cues passed');
const wet=C.islandTale({lesson:4,day:7},{},new Set());
const visits=Array.from({length:40},()=>wet.visit('east',false,{rain:true,evening:true}).text);
for(const line of vm.runInContext('islandSmallTalk.east[4]',C))assert(visits.includes(line));
for(const line of [voices.east.rain,voices.east.evening])assert.equal(visits.filter(x=>x===line).length,1);

// A gathering is an optional invitation. Only closing the final card records
// it, and showing an item never takes it away from a tracked favour.
for(const g of vm.runInContext('islandGatherings',C)){
  const w={lesson:3,day:4,coins:7},items={},tools=new Set(['blade','rod','shovel','can','seed']);
  const game=C.islandTale(w,items,tools);
  assert(!game.gathering('host',g.season));
  w.lesson=4;game.dawn();
  assert(!game.gathering(g.friend,g.season));
  items[g.item]=1;
  assert.equal(game.gathering('host',g.season).lines[1],g.found);
  items[g.item]=0;
  const invite=game.gathering('host',g.season);
  assert.equal(invite.gathering,g.id);
  assert(!game.save().gathering);
  game.settle(invite,g.season);
  for(const actor of ['west','east']){assert.equal(game.chat(actor),g.during[actor]);assert.notEqual(game.chat(actor),g.during[actor]);}
  assert(!game.gathering('host',g.season));
  const pinned=JSON.stringify(game.state.offers[game.state.pin]);
  w.day++;game.dawn();
  const next=C.islandTale(w,items,tools);
  next.load(game.save());
  assert.equal(JSON.stringify(next.state.offers[next.state.pin]),pinned);
  const reminder=next.gathering('host','other');
  assert.equal(reminder.lines[0],g.hint);
  next.settle(reminder,'other');
  items[g.item]=1;
  const finish=next.gathering('host','other');
  assert(finish.ready);
  items[g.item]=0;next.settle(finish,'other');
  assert(!next.state.receipts.includes(g.id));
  items[g.item]=1;next.settle(finish,'other');next.settle(finish,'other');
  assert.equal(items[g.item],1);assert.equal(w.coins,7);
  assert.equal(next.state.receipts.filter(id=>id===g.id).length,1);
  assert(!next.gathering('host',g.season));
  assert.notEqual(next.chat(g.friend),g.memory);
  w.day++;
  assert.equal(next.chat(g.friend),g.memory);
  const resumed=C.islandTale(w,items,tools);
  resumed.load({...next.save(),gathering:g.id});
  assert(!resumed.state.gathering);
  assert.notEqual(resumed.chat(g.friend),g.memory);
  resumed.load({...next.save(),gathering:'unknown'});
  assert(!resumed.state.gathering);
}
assert.throws(()=>C.islandGatheringRules([{season:'moon'}]));
console.log('Four seasonal gatherings, overnight progress and earned memories passed');

// Simulator and game share the final conversation selection. A fresh tale
// per speaker keeps the order of comparisons from changing the result.
for(const who of ['west','east','host']){
  const w={lesson:1,day:1},tale=C.islandTale(w,{apple:1},new Set());
  tale.load({key:'apples',step:0});
  const context={wallet:w,season:'summer',rain:true,evening:true,leadScene:()=>['apple']};
  const first=C.islandConversation(tale,who,context);
  assert.equal(first.opening,'rain');
  assert.equal(first.lines[1],tale.reply(who));
  assert.match(first.lines[1],/2 äpplen/);
  assert.equal(C.islandConversation(tale,who,context).opening,'evening');
  tale.load({key:'welcome',step:0});
  assert.equal(C.islandConversation(tale,'host',context),tale.stage());
}

// Authored stories are data, isolated per practice run.
vm.runInContext(fs.readFileSync(__dirname+'/../src/isle/terrain-draft.js','utf8'),C);
{
 const cards=['east','host','west'].map(actor=>({actor,lines:['Hej, Pip!'],mood:'happy'}));
 const data={type:'quest',title:'Tre vänner',version:1,cards,after:2,item:'apple',count:5,pay:9,tip:'Hitta äpplen.',
   replies:{west:'Jag saknar {kvar}.',east:'Sjung för {kvar}!',host:'Vi behöver {kvar}.'}};
 const compile=x=>C.islandDraft(JSON.parse(JSON.stringify(x))).sample;
 // Phase 7D. Lock the existing phase boundaries and legacy replies before
 // adding variations. The bag can shrink while a collection is active.
 for(const [count,phases] of [[1,['start']],[2,['start','last']],[5,['start','partial','partial','partial','last']]]){
   const bag={},draft={...data,count},run=C.islandTale({},bag,new Set(),compile(draft));
   run.advance();run.advance();
   for(const have of [...phases.keys(),0]){
     bag.apple=have;
     assert.equal(run.progress(run.stage()).phase,phases[have]);
     const left=count-have;
     for(const [actor,line] of Object.entries(data.replies))
       assert.equal(run.reply(actor),line.replace('{kvar}',left+(left===1?' äpple':' äpplen')));
   }
   bag.apple=count;
   assert.equal(run.progress(run.stage()).phase,'ready');
   assert(run.advance());assert.equal(run.stage().actor,'west');
 }
 for(const item of ['apple','wood','stone','shell']){
   const count=item==='shell'?4:5,w={coins:0},inventory={[item]:count-2},run=C.islandTale(w,inventory,new Set(),compile({...data,item,count}));
   run.advance();run.advance();
   assert.match(run.reply('west'),/Jag saknar 2 /);
   assert.equal(run.advance(),false);
   assert.equal(C.islandDraftScene(run,run.stage())[0],(count-2)+'/'+count+' '+item);
   inventory[item]=count;run.advance();run.advance();run.advance();
   assert.equal(w.coins,9);assert.equal(inventory[item],0);run.dawn();assert.equal(run.stage().id,'free');
 }
 const phases={start:{west:'Start {kvar}'},partial:{west:'Mitt {kvar}'},last:{host:'Slut {kvar}'}};
 for(const count of [1,2,5]){
   const bag={},run=C.islandTale({},bag,new Set(),compile({...data,version:2,count,phases}));
   run.advance();run.advance();
   for(let n=0;n<count;n++){
     bag.apple=n;
     assert.equal(run.reply('west').split(' ')[0],!n?'Start':n===count-1?'Jag':'Mitt');
     assert.equal(run.reply('host').split(' ')[0],n&&n===count-1?'Slut':'Vi');
   }
   bag.apple=count;
   assert.equal(run.reply('west'),undefined);
 }
 for(const bad of [{ready:{}},{start:{other:'{kvar}'}},{last:{west:'{kvar}{kvar}'}},{partial:{host:'Hej'}},null,[]])
   assert.throws(()=>compile({...data,phases:bad}));
 for(const change of [{version:2},{item:'shell'},{item:'coin'},{count:-1},{after:3},{pay:999},{tip:'<b>'},{replies:{}},{cards:[]}]){
   assert.throws(()=>compile({...data,...change}));
 }
 const base=vm.runInContext('islandGatherings[0]',C);
 const e={...base,memory:'Titta på vår stig!'};
 const w={day:1},game=C.islandTale(w,{[e.item]:1},new Set(),compile({version:1,title:'Stigen',type:'event',event:e}));
 for(let i=0;i<2;i++)game.settle(game.gathering('host',e.season),e.season);
 assert.notEqual(game.chat(e.friend),e.memory);
 w.day++;game.dawn();assert.equal(game.chat(e.friend),e.memory);
 assert.notEqual(game.chat(e.friend),e.memory);
 assert.equal(vm.runInContext('islandVoices.west.memories.draftFest',C),undefined);
}
console.log('Story editor compilation, handoffs, memories and isolation passed');

// Phase 8A. Same delivery contract for both wishes, both givers and all listeners.
for(const [kind,count,nouns] of [['wood',3,['gren','grenar']],['stone',2,['sten','stenar']]]){
  for(const actor of ['west','east']){
    const wallet={lesson:4,day:9},bag={},run=C.islandTale(wallet,bag,new Set());
    const offer={slot:0,kind,count,actor,pay:4,done:false,progress:0};
    run.state.offers=[offer];run.state.pin=0;
    const context={wallet,leadScene:()=>[],favourScene:()=>[],toolHint:()=>'',guidance:()=>'fallback'};
    const name=actor==='west'?'Rut':'Tage';
    for(const n of [0,...Array.from({length:count},(_,i)=>i+1),1,0,count]){
      bag[kind]=n;
      const lines=new Set(),left=count-n;
      for(const who of ['west','east','host']){
        const card=C.islandConversation(run,who,{...context,offer:run.offerFor(who)});
        const line=card.lines.at(-1);
        assert.doesNotMatch(line,/undefined|[{}]|0 (gren|sten)|fallback/);
        if(left)assert(line.includes(left+' '+nouns[left===1?0:1]),line);
        if(who===actor){
          assert.equal(card.claim,offer);assert.equal(card.ready,!left);
          if(left)assert.match(line,/4 mynt/);
          const inside=C.islandConversation(run,who,context);
          assert.equal(inside.claim,undefined);
          if(!left)assert.match(inside.lines.at(-1),/utanför/);
        }else assert(line.includes(name),line);
        lines.add(line);
      }
      assert.equal(lines.size,3);assert.equal(bag[kind],n);assert(!offer.done);
    }
    assert.equal(run.claim(offer),4);assert.equal(run.claim(offer),0);
    assert.equal(bag[kind],0);
    const restored=C.islandTale(wallet,bag,new Set());
    restored.load(run.save());assert.equal(restored.claim(restored.state.offers[0]),0);
  }
}
console.log('Delivery voices, indoor guidance and one-time handoff passed');

// A practice delivery stays isolated even if a future route permits sleep.
{
  const bag={},sample=vm.runInContext('islandQuestSamples.branches',C);
  const run=C.islandTale({},bag,new Set(),sample);
  const wish=run.offerFor('west');
  run.dawn();
  assert.equal(run.offerFor('west'),wish);
  assert.match(run.reply('west'),/2 grenar/);
  bag.wood=3;
  assert.equal(run.claim(wish),4);
  run.dawn();
  assert.equal(run.offerFor('west'),undefined);
  assert.equal(run.claim(wish),0);
}

// A side quest never replaces the chapter cursor, even for an older journal.
{
 const w={lesson:4,day:7,coins:12},bag={apple:2},owned=new Set(['rod','net','shovel']);
 const open=()=>C.islandTale(w,bag,owned);
 let run=open();
 run.load({step:11,offers:[],receipts:[]});
 const ask=()=>run.invitation('host');
 run.event('apple');assert(!run.state.receipts.includes('basketFull'));
 const apple={slot:0,kind:'apple',actor:'west',count:2,pay:4,done:false};
 run.state.offers=[apple];assert(!ask());
 assert.equal(run.claim(apple),4);
 const wood={...apple,kind:'wood',count:3,done:false};
 run.state.offers=[wood];run.pin(0);assert(!ask());run.pin(0);
 const ctx={wallet:w,season:'summer',leadScene:()=>[],guidance:()=>''};
 const greet=C.islandConversation(run,'host',ctx);
 assert(greet.gathering);run.settle(greet,'summer');
 const invite=C.islandConversation(run,'host',ctx);
 assert(!run.state.side);assert(run.accept(invite));assert(!run.accept(invite));
 assert.equal(run.stage().key,'picnic.pick');
 bag.apple=2;run.event('apple');const hand=run.stage();
 assert.equal(hand.key,'picnic.bake');assert.equal(run.reserve('apple'),2);
 bag.apple=1;assert(!run.advance(hand));assert.equal(run.stage().key,'picnic.pick');
 assert.match(run.reply('host'),/1 äpple/);
 run.pin(0);assert.equal(run.stage().kind,'wood');
 assert.equal(run.reserve('apple'),2);w.day++;run.dawn();
 const saved=JSON.parse(JSON.stringify(run.save()));
 run=open();run.load(saved);assert.equal(run.stage().kind,'wood');
 run.pin(0);assert.equal(run.stage().key,'picnic.pick');
 for(let i=0;i<8;i++){
   run.swap(0);assert.notEqual(run.state.offers[0].kind,'apple');
   const previous=run.state.offers[0];
   w.day++;run.dawn();assert.notEqual(run.state.offers[0].kind,'apple');
   assert.equal(run.state.pin,null);assert.notEqual(run.state.offers[0],previous);
   assert.equal(run.stage().key,'picnic.pick');
 }
 const delivery=run.state.offers[0];
 run.pin(0);bag[delivery.kind]=delivery.count;
 assert.equal(run.claim(delivery),4);
 assert.equal(run.state.pin,null);assert.equal(run.stage().key,'picnic.pick');
 bag.shell=1;run.settle(run.gathering('host','summer'),'summer');
 assert(run.state.receipts.includes('summerSea'));assert.equal(run.stage().key,'picnic.pick');
 bag.apple=3;assert.equal(C.islandConversation(run,'west',{...ctx,offer:wood}),hand);
 assert(run.advance(hand));assert(!run.advance(hand));assert.equal(bag.apple,1);
 const baked=JSON.parse(JSON.stringify(run.save()));run=open();run.load(baked);
 const song=run.stage();assert.equal(song.key,'picnic.sing');
 assert(run.advance(song));assert(!run.advance(song));assert.equal(w.coins,18);
 assert.equal(run.state.step,11);assert(!run.state.side);assert.equal(run.stage().id,'free');
 assert.notEqual(run.visit('east').text,voices.east.memories.picnicPaid);
 w.day++;run.dawn();assert.equal(run.visit('east').text,voices.east.memories.picnicPaid);
 const completed=JSON.parse(JSON.stringify(run.save()));
 run=open();run.load({...completed,side:baked.side});
 assert(!run.state.side);assert(!ask());assert.equal(w.coins,18);
 assert.notEqual(run.visit('east').text,voices.east.memories.picnicPaid);
 run.load({...saved,side:{id:'gone',key:'picnic.pick'}});assert(!run.state.side);
 assert(!C.islandTale({lesson:3},{},owned).invitation('host'));
 assert(!C.islandTale({lesson:4},{},owned,picnic).invitation('host'));
}
console.log('Saved side quest, competing favours, overnight tracking and delayed memory passed');

// A second definition exercises registration without adding a game-specific branch.
{
 const registry=vm.runInContext('islandSideQuests',C);
 const q={id:'echo',done:'echoDone',steps:[
   {key:'echo.ask',id:'speak',actor:'east',lines:['Hör du havet?']},
   {key:'echo.find',id:'work',source:'inventory',kind:'shell',count:1,target:'east',tip:'Hitta en snäcka.'},
   {key:'echo.give',id:'speak',actor:'east',take:{shell:1},lines:['Nu hör jag!']}
 ],rules:[{id:'echoDone',on:'complete:echo.give',coins:2}]};
 registry.push(q);
 try{
   const w={lesson:4,day:5,coins:0},bag={shell:1},run=C.islandTale(w,bag,new Set());
   assert(run.accept(run.invitation('east')));
   assert(!run.invitation('host'));assert.equal(run.stage().key,'echo.give');
   assert(run.advance());assert.equal(w.coins,2);assert.equal(bag.shell,0);
   assert(!run.invitation('east'));assert(run.invitation('host'));
   q.steps[2].take.shell=2;assert.throws(()=>C.islandTale(w,bag,new Set()),/Invalid side step/);
 }finally{registry.pop()}
}

// Phase 8C. Re-evaluate the next action after spending or changing sites.
{
  const w={lesson:1},bag={wood:1},owned=new Set(),game=C.islandTale(w,bag,owned);
  const book=C.islandChapters(game.hints);
  for(const lesson of [1,2,3])for(const [step,j] of book[lesson].entries()){
    if(j.id!=='work'||j.beat||!['fire','fish','fossil','sow','grow','shop','tree','seed','rock','bug'].includes(j.kind))continue;
    w.lesson=lesson;game.state.step=step;
    const replies=['host','west','east'].map(a=>game.reply(a));
    assert.equal(new Set(replies).size,3);
    for(const text of replies)assert.doesNotMatch(text,/undefined|[{}]|\b0\b/);
    if(j.kind==='shop'){
      assert(!game.advance());game.hints.shopped=()=>true;
      assert.match(game.reply('host'),/Gå ut/);assert(game.advance());
    }
    if(j.kind==='fire'){
      assert.match(replies[0],/4 grenar och 2 stenar/);
      Object.assign(game.state.hearth,{wood:4,stone:2});
      assert.match(game.reply('east'),/eldstaden/);
      bag.wood=0;assert.match(game.reply('west'),/1 gren från/);bag.wood=1;
    }
    if(j.kind==='fish'||j.kind==='bug'){
      assert.match(replies[1],j.kind==='fish'?/1 gren från/:/1 sten från/);
      const full={...bag};Object.assign(bag,{wood:2,stone:1});
      assert.match(game.reply('east'),/verkstaden/);
      owned.add(j.tool);assert.match(game.reply('east'),j.kind==='fish'?/ån norr/:/ängen/);
      Object.assign(bag,full,{stone:0});
    }
    if(j.kind==='grow')for(const [site,word] of [['dig',/Gräv/],['sow',/Så ett/],['grow',/Vattna/]]){
      game.hints.site=()=>site;assert.match(game.reply('host'),word);delete game.hints.site;
    }
  }
}
for(const [slot,list] of vm.runInContext('islandFavours',C).entries())for(const f of list)for(const actor of f.actors){
  const wallet={lesson:4},bag={},run=C.islandTale(wallet,bag,new Set(f.needs));
  const offer={slot,kind:f.kind,actor,count:f.count,pay:slot?8:4,done:false,progress:0};
  if(slot)run.state.offers.push({done:true});
  run.state.offers[slot]=offer;run.state.pin=slot;
  for(let n=0;n<=f.count;n++){
    if(slot)offer.progress=n;
    bag[f.kind]=slot?9:n;
    for(const who of ['west','east','host']){
      const text=run.reply(who);
      assert(text);assert.doesNotMatch(text,/undefined|[{}]|\b0\b/);
      if(f.count>1&&n<f.count)assert(text.includes(String(f.count-n)),text);
      if(n===f.count&&actor!==who)assert(text.includes(voices[actor].name),text);
    }
    if(f.kind==='shell'&&n<f.count){
      run.hints.beachEmpty=()=>true;assert.match(run.reply(actor),/I morgon/);
      run.hints.beachEmpty=()=>false;assert.match(run.reply(actor),/Leta/);
    }
    assert.equal(run.offerReady(offer),n===f.count);
  }
  assert.equal(run.claim(offer),offer.pay);assert.equal(run.claim(offer),0);
  assert.equal(bag[f.kind],slot?9:0);
}
console.log('Adventure actions and all daily wish handoffs passed');

// A finished flower is a handoff, even with no remaining pits.
for(const actor of ['west','east']){
  const wallet={lesson:4},run=C.islandTale(wallet,{},new Set(['shovel','can','seed']));
  run.state.offers=[{done:true},{slot:1,kind:'grow',actor,count:1,pay:8,progress:1,done:false}];
  run.state.pin=1;
  for(const who of ['west','east','host'].filter(w=>w!==actor)){
    const card=C.islandConversation(run,who,{wallet,leadScene:()=>[],favourScene:()=>[],toolHint:()=>assert.fail('Tool prompt after watering')});
    assert(card.lines.at(-1).includes('Visa '+voices[actor].name));
  }
}
// Recipe sources follow completed story keys, never a generic "work" ID.
{
  const log=[],stock={apple:1};
  const story=C.islandTale({lesson:1},stock,new Set(),undefined,undefined,(source,key)=>log.push([source,key]));
  story.state.step=11;
  const key=story.stage().key;
  assert(key);assert(!story.advance());assert(!log.length);
  stock.apple=3;assert(story.advance());assert.deepEqual(log,[['quest',key]]);
}
