// Run after tools/build.py. Real Island models, stubbed DOM and renderer.
// No saves, network, GPU or elapsed animation frames required.
const fs = require('fs'),
  assert = require('node:assert/strict'),
  T = require('../three.min.js');
function element() {
  const E = {
    toDataURL: () => '',
    parentNode: null,
    parentElement: null,
    width: 512,
    height: 512,
    style: {},
    dataset: {},
    children: [],
    appendChild(i) {
      this.children.push(i);
      return i;
    },
    removeChild(i) {
      this.children.splice(this.children.indexOf(i), 1);
    },
    get lastChild() {
      return this.children.at(-1);
    },
    get firstChild() {
      return this.children[0];
    },
    classList: {
      add() {},
      remove() {},
      toggle() {},
      contains() {
        return false;
      },
    },
    getContext() {
      return this;
    },
    querySelectorAll: () => [],
    getBoundingClientRect: () => ({ width: 512, height: 512, left: 0, top: 0 }),
    measureText: () => ({ width: 40 }),
    getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
    createImageData(w, h) {
      return this.getImageData(0, 0, w, h);
    },
  };
  return new Proxy(E, { get: (o, k) => (k in o ? o[k] : () => element()) });
}
const dom = element(),
  nodes = new Map();
dom.createElement = element;
dom.head = element();
dom.body = element();
dom.documentElement = element();
dom.getElementById = (k) => {
  if (!nodes.has(k))
    nodes.set(k, Object.assign(element(), { parentNode: element(), parentElement: element() }));
  return nodes.get(k);
};
const C = {
  Path2D: class {
    constructor() {
      return element();
    }
  },
  THREE: {
    ...T,
    WebGLRenderer: class {
      constructor() {
        return Object.assign(element(), {
          shadowMap: {},
          capabilities: { getMaxAnisotropy: () => 4 },
          domElement: element(),
          getPixelRatio: () => 1,
        });
      }
    },
  },
  document: dom,
  performance,
  console,
  navigator: { userAgent: '' },
  innerWidth: 1024,
  innerHeight: 768,
  devicePixelRatio: 1,
  location: { search: '?open=1', pathname: '/isle.html' },
  matchMedia: () => ({ matches: false }),
  URLSearchParams,
  localStorage: {
    getItem(k) {
      return this[k] || null;
    },
    setItem(k, v) {
      this[k] = v;
    },
  },
  sessionStorage: { getItem: () => null, setItem() {} },
  addEventListener() {},
  setTimeout() {},
  clearTimeout() {},
  setInterval() {},
  requestAnimationFrame() {},
  getComputedStyle: () => element(),
  Image: class {
    constructor() {
      return element();
    }
  },
  __farmTest: 1,
};
C.window = C;
const level = process.argv[2] || 'ultra';
assert(['low', 'full', 'ultra'].includes(level), 'Expected low, full or ultra');
C.localStorage.setItem('pips-gfx', level);
C.localStorage.setItem('pips-fps', '60');
const src = fs
  .readFileSync(__dirname + '/../isle.html', 'utf8')
  .split('<script>')
  .pop()
  .split('</script>')[0];
// Exercise the shipping bundle inside its existing closure. Only this test
// unlocks hidden areas directly and injects deliberately broken meshes.
const test = `
while(jobBusy())jobRun(JOBS.q.shift());
assert(started);
assert.equal(GFX_NAMES[gfxLv], requestedLevel);
assert(islandCoats, 'Material profiles must be enabled during coverage');
const check=()=>{
 const {counts,gaps,effects}=isleTest().finishes();
 assert.deepEqual(gaps,[]);
 assert(counts.actor>0 && counts.mixed>0 && effects>0);
 console.log('Profiled material slots',Object.values(counts).reduce((a,b)=>a+b,0),'effects',effects);
 return counts;
};
check();
for(const a of AREAS) if(a.secret && !HAS[a.id]){
 HAS[a.id]=true;
 areaFill(a,false);
}
while(jobBusy())jobRun(JOBS.q.shift());
const counts=check();
for(const name of ['ice','water','glass','gemstone','petal','snow','shell','gold','fur','grass'])assert(counts[name]>0,name);
// Test the production builders even if a future map has no pines or palms.
for(const kind of ['pine','palm']) for(const tier of [1,2,3]){
 const before=leafs.length, tree=propTree(kind,37,tier);
 assert.deepEqual(islandFinishAudit(tree).gaps,[]);
 const crown=leafs[before];
 assert.equal(crown.material.userData.islandFinish,'leaf');
 const a=crown.geometry.attributes;
 assert(a.position.count>0 && a.position.count%3===0);
 for(const key of ['position','normal','color']){
   assert.equal(a[key].count,a.position.count);
   assert(a[key].array.every(Number.isFinite));
 }
 assert(!!(kind==='pine' ? crown.userData.pine : crown.userData.keep));
 leafs.length=before;
 tree.traverse(o=>{if(o.isMesh)o.geometry.dispose()});
}
const sample = new T.Mesh(new T.BoxGeometry(),MAT);
assert.equal(islandFinishAudit(sample).gaps.length,1);
sample.material=islandMixed();
assert.equal(islandFinishAudit(sample).gaps[0].reason,'missing mixed data');
const partA=new T.BoxGeometry(), partB=new T.SphereGeometry();
partB.userData.coat='gold';
const mergedActor=p2Merge([partA,partB]);
p2Mesh.finish(mergedActor,[partA],[partB],'fur');
const attr=mergedActor.attributes.actor;
assert.equal(attr.count,partA.index.count+partB.index.count);
assert.equal(attr.array[0],Math.round(255*islandProfiles.fur.rough));
assert.equal(attr.array[4*partA.index.count+1],Math.round(255*islandProfiles.gold.metal));
const rain={parts:[],hair:[]};
assert(pip2Rain(rain));
assert(rain.parts.some(m=>m.geometry.attributes.actor.array[0]===Math.round(255*islandProfiles.rubber.rough)));
check();
`;
const end = /\}\)\(\);\s*$/;
assert(end.test(src));
new Function(
  ...Object.keys(C),
  'assert',
  'requestedLevel',
  src.replace(end, () => test + '})();'),
)(...Object.values(C), assert, level);
