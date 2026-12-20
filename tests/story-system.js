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
