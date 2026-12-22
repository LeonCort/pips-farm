// Exercise recipe rewards, migration and the book/bench contract without WebGL.
const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm');
const ctx=vm.createContext({morningEquipment:()=>[],islandRecipes:{net:{wood:1,stone:1},rod:{wood:2}},travelRecipes:{pole:{timber:1}}});
vm.runInContext(fs.readFileSync(__dirname+'/../src/isle/terrain-recipes.js','utf8'),ctx);
const items={apple:2},owned=new Set(),owns=k=>owned.has(k);
const pie={id:'pie',output:'pie',cost:{apple:2},repeatable:true};
const improve={id:'rod.reel',output:'rod.reel',cost:{iron:1},requires:'rod'};
const book=ctx.islandRecipeCollection([pie,improve],items,owns);
assert(!book.learn('constructor'));assert.equal(book.inspect('pie'),null);
assert(book.learn('pie'));assert(!book.learn('pie'));assert.equal(book.pending,1);
assert(book.inspect('pie').ready);owned.add('pie');assert(book.inspect('pie').ready);
items.apple=1;assert(!book.inspect('pie').ready);assert.equal(items.apple,1);
book.read('pie');book.learn('rod.reel');items.iron=1;
assert(!book.inspect('rod.reel').ready);owned.add('rod');assert(book.inspect('rod.reel').ready);
owned.add('rod.reel');assert(book.inspect('rod.reel').made);assert(!book.inspect('rod.reel').ready);
const saved=JSON.parse(JSON.stringify(book.save()));saved.known.push('gone','pie');saved.fresh.push('gone');
const restored=ctx.islandRecipeCollection([improve,pie],items,owns);
restored.load(saved);assert.equal(restored.count,2);assert.equal(restored.pending,1);
assert(restored.unread('rod.reel'));assert(!restored.unread('pie'));
for(const data of [null,{},'bad',{known:5,fresh:['pie']}]){
  restored.load(data);assert(!restored.count&&!restored.pending);
}
for(const bad of [{...pie,id:'x',cost:{}},{...pie,id:'x',cost:{a:-1}},{...pie,id:'x',cost:{a:.5}},pie])
  assert.throws(()=>ctx.islandRecipeCollection([pie,bad],items,owns));
ctx.morningRecipePages=()=>({refresh(){}});
const game={wallet:{lesson:1},bag:{wood:2,stone:1},owned:new Set(),pack:{},plan:{}};
const live=ctx.morningRecipes(game);
assert(live.available('net'));assert(!live.available('rod'));assert(!live.collection.pending);
game.wallet.lesson=2;live.sync();assert(live.available('rod'));assert(live.collection.unread('rod'));
const copy=ctx.morningRecipes(game);copy.load(live.save());assert(copy.collection.unread('rod'));
copy.collection.read('rod');copy.sync();assert(!copy.collection.pending);
copy.load(undefined);assert(copy.available('rod')&&!copy.collection.pending);
assert(!copy.grant('pie'));assert(!copy.grant('net'));
const route=ctx.morningRecipes({...game,plan:{workshop:true}});
assert(route.available('pole'));assert(!route.available('rod'));
console.log('Recipe rewards, ingredients, upgrades, repeat items and migration passed');
// Different sources can share a reward. A repeated event must not replace
// the stamp, spend materials, revive a read card or enable a preview craft.
const sources=['quest','islander','mail','season','discovery','balloon'];
ctx.morningEquipment=()=>sources.map(id=>({id}));
const rules=sources.map(source=>({source,key:'a',id:source}));
rules.push({source:'quest',key:'a',id:'mail'},{source:'quest',key:'a',id:'bad'});
const options={...game,plan:{recipeRewards:rules}};
const gifts=ctx.morningRecipes(options);
assert.equal(gifts.receive('quest','b'),0);
assert.equal(gifts.receive('quest','a'),2);
assert.equal(gifts.receive('quest','a'),0);
for(const source of sources)gifts.receive(source,'a');
gifts.collection.read('mail');
const loaded=ctx.morningRecipes(options);
loaded.load(JSON.parse(JSON.stringify(gifts.save())));
for(const source of sources){
  assert.equal(loaded.receive(source,'a'),0);
  assert.equal(loaded.collection.source(source),source==='mail'?'quest':source);
  assert(!loaded.available(source));assert(!loaded.collection.inspect(source).ready);
}
assert(!loaded.collection.unread('mail'));
assert.deepEqual(game.bag,{wood:2,stone:1});assert.equal(game.owned.size,0);
console.log('Six delivery paths, first source, multiple rewards and read-only previews passed');
