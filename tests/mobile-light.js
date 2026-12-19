// Mobile lighting, Dec 19. Exercise the real composer with a recording
// renderer so disabled effects, custom Full and legacy paths stay independent.
const assert=require('node:assert/strict'),fs=require('fs');
const src=fs.readFileSync('src/engine/rays.js','utf8');
const compose=src.slice(src.indexOf('function fxCompose(')).split('\n}')[0]+'\n}';
const run=Function('compact','rays','bloom','grade','sun','debug','fxRayK',`
const calls=[],renderer={info:{reset(){}},setRenderTarget(){},render(){calls.push('world')}};
const FX={k:{sun,night:0,gold:0}},fxTargets=()=>{},fxUse=k=>({rays,bloom,grade})[k];
const vec={set(){},copy(){return this},lerp(){return this}},_fxc=vec,fxSize={x:1000,y:800};
const fxPass=(m,out)=>calls.push(m.name),fxSource=()=>{},smoothstep=(a,b,x)=>Number(x>b);
const mat=name=>({name,uniforms:new Proxy({uDbg:{value:debug}},{get(o,k){return o[k]||(o[k]={value:vec})}})});
const fxBright=mat('bright'),fxBlur=mat('blur'),fxComp=mat('compose'),fxRays=mat('rays');
const fxMain={},fxA={width:250,height:200},fxB={},fxR={},fxR2={},cam={};
${compose}
fxCompose({}, {}, {}, null, compact);
return {calls,gain:fxComp.uniforms.uRays.value};`);
for(const compact of [false,true]){
 for(const rays of [false,true])for(const bloom of [false,true])for(const grade of [false,true]){
   for(const sun of [0,.2,1])for(const debug of [0,1])for(const factor of [0,1]){
     const {calls:result,gain}=run(compact,rays,bloom,grade,sun,debug,factor);
     if(rays||bloom||grade)assert.equal(gain,rays&&sun===1?factor*2.2*.55:0);
     const visible=rays&&sun>0&&(!compact||(sun===1&&factor)||debug);
     const count=name=>result.filter(k=>k===name).length;
     assert.equal(count('world'),1);
     assert.equal(count('compose'),Number(rays||bloom||grade));
     assert.equal(count('bright'),Number(!!(visible||bloom)));
     assert.equal(count('rays'),Number(visible));
     assert.equal(count('blur'),(visible?2:0)+(bloom?(compact?2:4):0));
   }
 }
}
console.log('192 lighting combinations passed');

// A straight walk beside terrain barriers that aren't circular props.
// A moving dog can still be stuck if it zigzags without making progress.
const terrain=fs.readFileSync('src/isle/terrain-lab.js','utf8');
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
const follow=Function('clamp','smooth',terrain.slice(terrain.indexOf('function terrainPupStep('),terrain.indexOf('function terrainLab('))+'return terrainPupStep;')(clamp,smooth);
for(const hz of [60,120])for(const obstacle of ['wall','step','corner']){
  const m={edge:()=>-10,bank:()=>10,onDeck:()=>false,support:{
    water:()=>-Infinity,layer:()=>'ground',
    step(q,x,z){
      if(obstacle==='corner'&&x<=-.25&&z<=.6)return NaN;
      if(obstacle==='wall'&&x<-.35)return NaN;
      return obstacle==='step'&&x<-.4?1:0;
    }
  }};
  const q={x:0,y:0,z:4,set(x,y,z){Object.assign(this,{x,y,z})},copy(v){this.set(v.x,v.y,v.z)}};
  let tail=1,angle,flips=0,maxGap=0;
  for(let i=1;i<=hz*4;i++){
    const p={x:0,z:4-i*3.6/hz-.86},x=q.x,z=q.z;
    let budget=5.2/hz;
    while(tail<=i&&budget>1e-6){
      const used=follow(m,q,{x:0,y:0,z:4-tail*3.6/hz},p,budget/5.2,[]);
      if(used<0)break;
      budget-=used;tail++;
    }
    const distance=Math.hypot(q.x-x,q.z-z);
    assert.ok(distance<=5.21/hz&&q.y===0&&Number.isFinite(m.support.step(q,q.x,q.z)));
    if(distance>1e-5){
      const heading=Math.atan2(q.x-x,z-q.z);
      if(Math.cos(heading-angle)<Math.cos(.8))flips++;
      angle=heading;
    }
    maxGap=Math.max(maxGap,Math.hypot(q.x-p.x,q.z-p.z));
  }
  console.log(obstacle,hz,{flips,maxGap});
  assert.ok(flips<=6&&maxGap<2);
}
// A fast left turn can exceed the remaining budget after a partial step.
{
  const q={x:0,y:0,z:0,set(x,y,z){Object.assign(this,{x,y,z})}};
  const m={edge:()=>-10,bank:()=>10,onDeck:()=>false,support:{step:()=>0,water:()=>-Infinity,layer:()=>'ground'}};
  follow(m,q,{x:-.102,z:0},{x:-.102,z:-1},1/60,[]);
  assert.ok(Math.abs(q.x)<=5.2/60);
}

// A slow swing past a corner can evade the frame-to-frame jitter counter.
// Exercise the actual stride with a straight approach, turn and run-out.
const stride=Function(fs.readFileSync('src/isle/pup-stride.js','utf8')+';return pupStride')();
const part=()=>({position:{x:0,y:0,z:0,set(x,y,z){Object.assign(this,{x,y,z})},copy(v){this.set(v.x,v.y,v.z)}},rotation:{x:0,y:0,z:0,set(){}},scale:{}});
for(const hz of [60,120])for(const direction of [-Math.PI/2,Math.PI/2,0,-3*Math.PI/4]){
  const dog={g:part(),body:part(),head:part(),tail:part(),legs:Array.from({length:4},part)};
  const q=dog.g.position,p={x:0,y:0,z:0},advance=stride(dog,p,true),trail=[];
  const m={edge:()=>-10,bank:()=>10,onDeck:()=>false,support:{step:()=>0,water:()=>-Infinity,layer:()=>'ground'}};
  const turnFrame=hz*1.5;
  let previous,overshoot=0,crossed=false;
  q.z=.9;
  for(let i=0;i<turnFrame+2*hz;i++){
    const angle=i<turnFrame?Math.PI:direction;
    p.x+=3.6*Math.sin(angle)/hz;p.z+=3.6*Math.cos(angle)/hz;
    trail.push({...p});
    let budget=5.2/hz;
    while((trail.length-1)*3.6/hz>.86&&budget>1e-6){
      const used=follow(m,q,trail[0],p,budget/5.2,[]);
      if(used<0)break;
      trail.shift();budget-=used;
    }
    advance(1/hz,i/hz,false,null);
    if(i<turnFrame)continue;
    const a=dog.g.rotation.y-direction,error=Math.atan2(Math.sin(a),Math.cos(a));
    if(Math.abs(error)<1&&error*previous<0)crossed=true;
    if(crossed)overshoot=Math.max(overshoot,Math.abs(error));
    if(i>=turnFrame+.8*hz)assert.ok(Math.abs(error)<Math.PI/36,'Turn failed to settle');
    previous=error;
  }
  assert.ok(overshoot<Math.PI/36,'Chest overshot by '+overshoot*180/Math.PI+' degrees');
}
console.log('Eight turns settled within five degrees');
// Approach the sea, stop at the edge of the shallows, and turn around.
// Use the actual tide profile so the test catches stepping beyond the shelf.
const makeTide=Function('location','SEA','smooth',fs.readFileSync('src/isle/terrain-tide.js','utf8')+';return brookTide;')({search:''},{far:8},smooth);
for(const hz of [60,120])for(const diagonal of [false,true])for(const drop of [false,true]){
  const edge=(x,z)=>z-.8,bank=()=>10,tide=makeTide(edge,bank);
  const height=(x,z)=>z<-.68?.12:tide.step(x,z);
  const m={world:{harbour:true,yard:{study:{landing:true}},tide},field:{walkable:true,at:height},
    edge,bank,onDeck:()=>false,travel:(v,x,z)=>height(x,z),
    support:{layer:()=>'ground',water:(x,z)=>z<-.68?-Infinity:-.26,step:(v,x,z)=>height(x,z)}};
  const q={x:-.84,y:.12,z:-4,set(x,y,z){Object.assign(this,{x,y,z})},copy(v){this.set(v.x,v.y,v.z)}};
  let beside=0,wet=0;
  for(let i=1,t=0;t<4.4;i++){
    const dt=(drop&&i%17===0?2:1)/hz;
    t+=dt;
    const z=3.92-Math.abs(t-2.2)*3.6,x=diagonal?.2*z:0;
    const next={x,y:height(x,z),z},p={x:x+(diagonal?.17:0),z:z+.85};
    const a=q.x,b=q.z,c=q.y;
    follow(m,q,next,p,dt,[]);
    if(q.z>0)q.y=Math.max(q.y,-.52);
    assert.ok(Math.hypot(q.x-a,q.z-b)<=5.2*dt+1e-6);
    assert.ok(Math.abs(q.y-c)<.15&&Number.isFinite(height(q.x,q.z)));
    assert.ok(Math.abs(q.z-z)<.35);
    if(z>0&&z<2.8){wet++;if(x-q.x>.5)beside++;}
  }
  assert.ok(beside>.9*wet,'Pup hidden on the shallow shelf');
  assert.ok(q.z< -3.8&&q.y===.12);
}
console.log('Eight shallow-water entries and returns passed');
