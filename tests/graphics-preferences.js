// Run with node tests/graphics-preferences.js. Exercise the real preset and
// grass visibility logic without requiring a GPU or a player's saved game.
const fs = require('node:fs'), vm = require('node:vm'), assert = require('node:assert/strict');
const read = name => fs.readFileSync(__dirname + '/../src/engine/' + name + '.js', 'utf8');
const gfx = read('gfx'), rays = read('rays');
function boot(prefs) {
  const localStorage = { getItem: k => prefs[k] ?? null, setItem: (k,v) => prefs[k] = String(v) };
  const ctx = vm.createContext({localStorage, window:{}, document:{getElementById:()=>null, querySelector:()=>null},
    renderer:{setPixelRatio(){}}, resize(){}, skyFrag:'', sky:{material:{fragmentShader:''}}, sun:{castShadow:true},
    sc:{traverse(){}}, CURVE:{}, MIST:[], fpsCap:60, storeStep(){} });
  return vm.runInContext(gfx + '\n' + rays.slice(0,rays.indexOf('/* ----- post processing')) + `
    storeStep(1/60);
    ({
      set: lv=>gfxSet(lv,true),
      slow: ()=>{for(let i=0;i<130;i++)storeStep(.1)},
      state: ()=>[gfxLv,FX.hi,fxUse('grass'),fxUse('bloom')].join('/'),
      grass: (out,top)=>{${rays.match(/const grOn = [^;]+;/)[0]} return grOn}
    })`,ctx);
}
const ultra = {'pips-gfx':'ultra','pips-gfx-by':'hand'};
const clean = boot({...ultra});
assert.equal(clean.state(),'2/true/true/true');
assert.ok(clean.grass(true,false) && !clean.grass(true,true) && !clean.grass(false,false));
const prefs = {...ultra,'pips-q':'hi','pips-fx':'{"grass":false,"bloom":false}'};
const a = boot(prefs);
assert.equal(a.state(),'2/true/true/true');
a.set(1);
assert.equal(a.state(),'1/true/false/false');
a.set(2);
assert.equal(boot(prefs).state(),'2/true/true/true');
for (const hi of [true,false]) {
  const b = boot({...ultra,'pips-q':hi?'hi':'norm'});
  for(const lv of [0,1,2,1,0,2,0,1]) {
    b.set(lv);
    const on = lv===2 || (lv===1 && hi);
    assert.equal(b.state(),[lv,on,on,on].join('/'));
  }
}
const first = {};
const c = boot(first);
c.set(2); c.slow();
assert.equal(c.state(),'2/true/true/true');
assert.equal(first['pips-gfx-by'],'hand');
assert.equal(boot(first).state(),c.state());
const d = boot({}); d.slow();
assert.equal(d.state(),'0/false/false/false');
console.log('Graphics preferences passed');
