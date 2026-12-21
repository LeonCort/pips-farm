// Check resume, suspension mid-animation, and isolation from practice and campaign saves.
const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm');
const store=new Map(),events={};
const doc={addEventListener(k,f){events[k]=f;}};
const C=vm.createContext({URLSearchParams,window:doc,document:doc,localStorage:{
  getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)
}});
vm.runInContext(fs.readFileSync(__dirname+'/../src/isle/terrain-keepsake.js','utf8'),C);
const state={wallet:{day:3,lesson:3,coins:20},position:[0,12],clock:10,colour:0,story:{step:1,hearth:{},offers:[]},bag:{wood:2},owned:['blade'],index:1,
  homes:[{owner:'pip',pos:[0,16],colour:0}],drops:[],cuts:[],market:{},errands:{}};
let restored=null,busy=false;
const start=query=>C.morningJournal(new URLSearchParams(query),()=>busy?null:state,s=>restored=s);
assert.equal(start('practice=1'),undefined);
store.set('pips-first-morning-v1',JSON.stringify(state));
const tick=start('');
assert.equal(restored,null);
assert.equal(store.delete('pips-first-morning-v1'),true);
tick(.76);
assert.equal(store.size,1);
busy=true;state.wallet.coins=0;events.pagehide();start('');
assert.equal(restored.wallet.coins,20);
busy=false;doc.hidden=true;events.visibilitychange();start('');
assert.equal(restored.wallet.coins,0);
restored=null;start('slot=2');assert.equal(restored,null);
const key='pips-first-morning-v2';
const other=store.get(key);
assert.equal(C.morningJournal(new URLSearchParams(),()=>state,()=>false),undefined);
store.set(key,'{');const fresh=start('');assert.equal(restored,null);
assert([...store].some(([k,v])=>k.startsWith(key+'-recovery-')&&v==='{'));
state.wallet.coins=31;tick(1);assert.equal(store.get(key),'{');fresh(1);
assert.equal(JSON.parse(store.get(key)).wallet.coins,31);
for(const errands of [{pits:[null]},{apples:[{pos:[1,2]}]},{marked:[null]},{trees:{}},{rocks:[{pos:42}]}]){
  assert(!C.morningValidSave({...state,errands}));
}
const broken=JSON.stringify({...state,errands:{pits:[null]}});
store.set(key+'-2',broken);
const recover=start('slot=2');
assert.equal(restored,null);recover(1);
assert([...store].some(([k,v])=>k.startsWith(key+'-2-recovery-')&&v===broken));
start('slot=2');assert.equal(restored.wallet.coins,31);
store.set(key,other);
const second=start('');state.wallet.coins=45;second(1);
state.wallet.coins=2;tick(1);assert.equal(JSON.parse(store.get(key)).wallet.coins,45);
state.homes[0].colour=99;assert(!C.morningValidSave(state));
console.log('First Morning journal checks passed');

// A delivery uses real inventory. Demonstrations use today's actions and
// never take items, even if a player reloads with the reward card open.
vm.runInContext(fs.readFileSync(__dirname+'/../src/isle/terrain-story.js','utf8'),C);
vm.runInContext(fs.readFileSync(__dirname+'/../src/isle/terrain-voices.js','utf8'),C);
vm.runInContext(fs.readFileSync(__dirname+'/../src/isle/terrain-quests.js','utf8'),C);
vm.runInContext(fs.readFileSync(__dirname+'/../src/isle/terrain-days.js','utf8'),C);
// Check both orders, including the report between visits.
for(const [first,second] of [['west','east'],['east','west']]){
  const intro=C.islandTale({lesson:1},{},new Set());
  const walk=[];
  for(let i=0;i<9;i++){
    if(intro.meeting())intro.choose(first);
    const s=intro.stage();
    walk.push(s.actor||s.owner);
    if(s.actor)assert(s.lines.length>=2);
    intro.advance();
  }
  assert.deepEqual(walk,['host','pip','host',first,first,'host',second,second,'host']);
  assert.equal(intro.stage().kind,'fire');
}
const wallet={lesson:2},bag={shell:3,fish:5},tools=new Set(['rod','can','shovel','seed','axe','pick']);
const tale=C.islandTale(wallet,bag,tools);
tale.advance();
tools.delete('rod');assert(tale.stage().scene.includes('2 wood'));
tools.add('rod');
assert(!tale.stage().scene.includes('2 wood'));
assert(tale.stage().lines.join(' ').includes('redan'));
tale.advance();tale.dawn();
assert.equal(wallet.lesson,2);assert.equal(tale.stage().kind,'fish');
assert.equal(tale.stage().tool,'rod');
assert.notEqual(tale.chat('east'),tale.chat('east'));
const earlier=C.islandTale({lesson:2},{},tools);
earlier.load({step:3});
assert.equal(earlier.stage().kind,'fish');
assert.equal(earlier.state.v,2);
wallet.lesson=4;tale.dawn();
const [give,show]=tale.state.offers;
assert.equal(give.kind,'shell');assert.equal(tale.claim(give),4);
assert.equal(bag.shell,1);assert.equal(tale.claim(give),0);
assert(!tale.offerReady(show));assert.notEqual(show.kind,'bug');
tale.event(show.kind);
assert(tale.offerReady(show));
const loaded=C.islandTale(wallet,bag,tools);
loaded.load(tale.state);
assert.equal(loaded.claim(loaded.state.offers[0]),0);
assert.equal(loaded.claim(loaded.state.offers[1]),8);
assert.equal(bag.fish,5);
loaded.dawn();const pinned=loaded.state.offers[0];
loaded.dawn();assert.equal(loaded.state.offers[0],pinned);
assert(loaded.swap(0));assert.notEqual(loaded.state.offers[0].kind,pinned.kind);
console.log('First Morning favour checks passed');

// An optional activity must leave the player's tracked work intact, even
// when the untracked favour rotates and the journal is reopened.
const overnight=C.islandTale(wallet,bag,tools);
overnight.load(JSON.parse(JSON.stringify(loaded.save())));
const tracked=overnight.state.offers[overnight.state.pin];
const prior=JSON.stringify(tracked);
overnight.dawn();
assert.equal(JSON.stringify(overnight.state.offers[overnight.state.pin]),prior);
assert.equal(overnight.stage().giver,tracked.actor);
assert.equal(overnight.stage().kind,tracked.kind);
assert.equal(overnight.state.offers.filter(o=>o.actor===tracked.actor).length,1);

// A full store can recover on the next checkpoint without touching slot one.
const mainRecord=store.get(key),write=C.localStorage.setItem;
state.homes[0].colour=0;
const ninth=start('slot=9');
C.localStorage.setItem=()=>{throw Error('quota');};
ninth(1);assert(!store.has(key+'-9'));
C.localStorage.setItem=write;
ninth(1);assert.equal(JSON.parse(store.get(key+'-9')).wallet.coins,2);
assert.equal(store.get(key),mainRecord);
assert.equal(start('interior=pip'),undefined);
assert.equal(start('lineup=all'),undefined);
console.log('First Morning quota recovery and slot isolation passed');
const damagedKey=key+'-3';
store.set(damagedKey,'{');
C.localStorage.setItem=()=>{throw Error('quota');};
assert.equal(start('slot=3'),undefined);
assert.equal(store.get(damagedKey),'{');
C.localStorage.setItem=write;
for(const patch of [{pin:3},{seen:null},{today:'day'},{chats:null}]){
  assert(!C.morningValidSave({...state,story:{...state.story,...patch}}));
}
assert(!C.morningValidSave({...state,wallet:{...state.wallet,riverBook:1}}));
