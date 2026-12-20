// Phase 9. Exercise the selector, not a second copy of the Swedish script.
const assert=require('node:assert/strict');
const {sources,transcript,changes}=require('../tools/narrative-review');
const files=sources(),rows=transcript(files);
assert.deepEqual(changes(rows,transcript(files.map(src=>src+'\n// unrelated'))),[]);
const swap=[...files];
swap.push("const cast=islandDirections.feast.speakers;cast[1]=cast[1]==='west'?'east':'west';");
assert.deepEqual(changes(rows,transcript(swap)),['1/feast/base']);
const rewrite=[...files];
rewrite.push("islandDeliveryLines.stone.giver.last.east+='!';");
assert.deepEqual(changes(rows,transcript(rewrite)),['wish/stone/east/1/east','wish/stone/east/1/east/inside']);
console.log(rows.size+' scenes, unrelated edit, targeted rewrite and speaker swap passed');
