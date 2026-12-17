// West Bay dog locomotion at tablet and desktop frame rates.
const assert=require('node:assert/strict'),T=require('../three.min.js');
const pupStride=require('node:vm').runInNewContext(require('node:fs').readFileSync(__dirname+'/../src/isle/pup-stride.js','utf8')+'\npupStride');
function simulate(fps,speed){
  const d={g:new T.Group(),body:new T.Group(),head:new T.Group(),tail:new T.Group(),
    legs:Array.from({length:4},(_,i)=>{const l=new T.Group();l.position.set(i%2?.1:-.1,.3,i<2?.17:-.2);return l;})};
  const p=new T.Vector3(0,0,20),step=pupStride(d,p);
  let split=0,wag=0;
  for(let i=1;i<=2*fps;i++){
    d.g.position.z=speed*i/fps;
    step(1/fps,i/fps,false);
    const [a,b,c,e]=d.legs.map(l=>l.rotation.x);
    if(speed<1.85){assert(Math.abs(a-e)<.07 && Math.abs(b-c)<.07);}
    split=Math.max(split,Math.abs(a-c));wag=Math.max(wag,Math.abs(d.tail.rotation.y));
    for(const l of d.legs)assert(l.scale.y>=.76 && l.scale.y<=1.19);
  }
  assert(split>.6 && wag>.4);
  const angle=d.legs[0].rotation.x;
  for(let i=1;i<=5*fps;i++){
    step(1/fps,2+i/fps,false);
    if(i===fps)assert(Math.abs(d.legs[0].rotation.x)<.001 && d.head.rotation.x<-.1);
    if(i===3*fps)assert(d.head.rotation.x>.4);
    if(i===5*fps)assert(d.head.rotation.x<-.1);
  }
  d.g.position.x=80;step(1/fps,8,false);
  assert(Number.isFinite(d.g.rotation.y));
  return angle;
}
for(const speed of [1.4,4.5])assert(Math.abs(simulate(24,speed)-simulate(60,speed))<.001);
console.log('Dog trot, bound, stop, sniff and warp passed');
