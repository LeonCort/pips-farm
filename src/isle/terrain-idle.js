// Small moments while Pip stands still, so nobody is ever a statue (Leon asked
// for a Pixar-like, animated Pip, 2026-12-21). They only pose the rig: any step,
// tap, tool or talk ends them on the same frame, and nothing waits for them.
const hmIdleActs={wave:2.2,stretch:2.8,look:2.7,hop:1.25};
let hmIdleAsk=null; // a test may ask for one by name
function hmIdlePose(r,free,name,u){
  const inn=smooth(.0,.2,u),out=1-smooth(.8,1,u),on=inn*out;
  const ready=Math.sin(Math.PI*Math.min(1,u/.16)),settle=Math.sin(Math.PI*clamp((u-.86)/.14,0,1));
  let hip=.624-.05*ready-.022*settle,lean=.022+.1*ready,twist=0,roll=0,nod=-.145+.12*ready,look=0,foot=0,lift=0,face=0;
  const arms=[]; // each arm swings up from the side, clear of Pip's big head
  if(name==='wave'){
    const swing=Math.sin(u*Math.PI*7)*on,s=free.s;
    roll=-s*.12*on;twist=-s*.2*on;look=.14*s*on;nod-=.05*on;hip+=.008*Math.abs(swing);
    face=u>.36&&u<.62?1:0;
    for(const l of limbs)if(l.arm)arms.push(l===free?[l,.2+2.02*on+.3*swing,.18-.22*on,-.21+.1*on,-.1-.1*on]:[l,.2,.2,-.2,-.06]);
  }else if(name==='stretch'){
    const up=smooth(.12,.42,u)*(1-smooth(.68,.86,u)),shake=Math.sin(u*Math.PI*18)*smooth(.8,.86,u)*(1-smooth(.92,1,u));
    hip+=.02*up;foot=.42*up;lean-=.2*up;nod-=.24*up;look=.16*shake;roll=.05*Math.sin(u*9)*up;
    face=u>.24&&u<.74?1:0;
    for(const l of limbs)if(l.arm)arms.push([l,.18+2.2*up,.18-.3*up,-.21-.15*up,-.1-.3*up]);
  }else if(name==='look'){
    const pan=Math.sin((u-.2)/.6*Math.PI*2)*on;
    lean+=.13*on;look=.78*pan;twist=.27*pan;roll=-.05*pan;nod+=.03*on;hip-=.014*on;
    face=u>.47&&u<.53?1:u>.6&&u<.8?3:2;
    for(const l of limbs)if(l.arm)arms.push(l===free?[l,.2+.5*on,.18-1.95*on,-.21-2.75*on,-.1-3.1*on]:[l,.24,.16+.2*on,-.2+.1*on,-.06]);
  }else{
    const beat=(u*2)%1,air=Math.sin(Math.PI*clamp((beat-.24)/.52,0,1)),squash=Math.max(0,Math.cos(Math.PI*2*beat));
    lift=.24*air*(u<.98?1:0);hip=.624-.06*squash;lean=.04+.08*squash;nod=-.2+.16*squash;roll=.05*(u<.5?1:-1)*air;foot=-.3*air;face=air>.1?1:0;
    for(const l of limbs)if(l.arm)arms.push([l,.3+1.35*air,.18-.3*air,-.3-.2*air,-.2-.2*air]);
  }
  strideBody(r,hip,lean,twist,roll,.014,nod,look);
  pb.position.y+=lift*pb.scale.y;
  for(const l of limbs)if(!l.arm)strideLeg(l,hip,l.s*.042,0,foot);
  for(const [l,out,a,b,c] of arms){l.g.rotation.z=-l.s*out;l.g.rotation.y=0;l.bend(a,b,c);}
  return face;
}
function hmMoments(){
  let still=0,next=5.5,turn=0,act=null,time=0;
  const held=[],q=new T.Quaternion();
  // Remember the breathing pose and blend, so a moment never starts with a snap.
  function joints(r){return [r.torso,r.hg,...limbs.flatMap(l=>[l.g,...(l.chain||[])])];}
  return (dt,rest,arm,eye,night)=>{
    const r=PIP2.refs;
    if(reduced||morningPrevious||!r?.campStride||!r.active||!rest){still=0;next=5.5;act=null;return;}
    still+=dt;
    if(!act){
      if(still<next&&!hmIdleAsk)return;
      turn++;time=0;
      // A wave is for the player, so only when Pip can be seen from the front.
      const facing=Math.cos(Math.atan2(eye.x-pip.position.x,eye.z-pip.position.z)-pip.rotation.y)>.2;
      const list=[...(night>.5?['stretch','stretch']:['hop','stretch']),'look',...(facing?['wave','wave']:[])];
      act=hmIdleAsk||list[Math.floor(hash(turn,37)*list.length)%list.length];hmIdleAsk=null;
    }
    time+=dt;
    const u=Math.min(1,time/hmIdleActs[act]),w=smooth(0,.12,u)*(1-smooth(.9,1,u));
    const all=joints(r),y=pb.position.y,x=pb.position.x;
    all.forEach((o,i)=>{const h=held[i]??={p:new T.Vector3(),q:new T.Quaternion()};h.p.copy(o.position);h.q.copy(o.quaternion);});
    const face=hmIdlePose(r,limbs.find(l=>l.arm&&l!==arm)||arm,act,u);
    all.forEach((o,i)=>{o.position.lerpVectors(held[i].p,o.position,w);q.copy(o.quaternion);o.quaternion.copy(held[i].q).slerp(q,w);});
    pb.position.set(x+(pb.position.x-x)*w,y+(pb.position.y-y)*w,0);
    r.pack.group.position.copy(r.torso.position);r.pack.group.rotation.copy(r.torso.rotation);
    if(face)r.expression?.(face);
    if(u===1){act=null;next=still+7+5*hash(turn,53);}
  };
}
