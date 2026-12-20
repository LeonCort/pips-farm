// Leon's fishing prototype, stage three. The gold rod speeds the search,
// never the child's response. All routes finish through the existing errand.
function riverCast(f,gold,fed){
  return {phase:'cast',elapsed:0,pose:0,ready:false,pulled:false,
    search:(gold?.73:1.41)*(fed?.63:1),weight:f.length/81};
}
function riverPull(q){
  if(!q||!q.ready||q.pulled)return;
  q.pulled=true;
}
function riverAdvance(q,dt){
  q.elapsed+=dt;
  const t=q.elapsed;
  switch(q.phase){
    case 'cast':
      q.pose=.28*Math.min(1,t/.91);
      if(t>=.91){q.phase='watch';q.elapsed=0;brookSound('water');}
      break;
    case 'watch':
      q.pose=.28+.38*Math.min(1,t/q.search);
      if(t>=q.search){q.phase='bite';q.ready=true;q.elapsed=0;brookSound('chirp');}
      break;
    case 'bite':
      q.pose=.66+.05*Math.min(1,t/.36);
      if((q.pulled&&t>=.21)||t>=2.45){
        q.phase='pull';q.ready=false;q.elapsed=0;brookSound('lift');
      }
      break;
    case 'pull':
      q.pose=.71+.13*Math.min(1,t/(.48+.38*q.weight));
      if(t>=.48+.38*q.weight){q.phase='show';q.elapsed=0;}
      break;
    case 'show':
      q.pose=.84+.1*Math.min(1,t/2.1);
      if(t>=2.1){q.phase='land';q.elapsed=0;}
      break;
    case 'land':q.pose=.94+.06*Math.min(1,t/.48);break;
  }
  return q.pose;
}
// Keep the hook point on the moving mouth. The tail has its own joint so
// the whole fish doesn't have to rotate for every flick.
function riverLift(b,u,fish,float,string,tip,line){
  const q=b.fishing,n=b.n,w=q.weight,flight=smooth(.14,.28,u);
  const dive=q.ready&&!reduced?.5+.5*Math.sin(13*q.elapsed):0;
  float.visible=string.visible=u>.11;
  float.position.copy(tip).lerp(n.water,flight);
  float.position.y+=.105+(reduced?0:Math.sin(flight*Math.PI)*.68+.037*Math.sin(28*u)-.155*dive);
  const approach=smooth(.31,.67,u);
  n.shadow.position.copy(b.from).lerp(n.water,approach);
  n.shadow.position.y=n.water.y+.024;
  const heading=Math.atan2(b.from.z-n.water.z,n.water.x-b.from.x);
  // Turn along the shortest arc before the surface breaks.
  n.shadow.rotation.y=heading+((heading<0?-Math.PI:Math.PI)-heading)*smooth(.49,.69,u);
  n.shadow.visible=u<.756;
  if(q.ready){
    float.scale.setScalar(reduced?1.32:1.36+.2*dive);
    n.model.scale.setScalar(reduced?1.65:1.46+.47*dive);
  }else{
    float.scale.setScalar(1);n.model.scale.setScalar(1.48);
  }
  if(u>=.756){
    if(!b.caught){b.caught=true;brookSound('water');}
    const rise=smooth(.756,.862,u),settle=smooth(.94,1,u);
    const flick=reduced?0:Math.sin(b.time*(19-w*8))*(1-settle);
    const travel=.77*rise+.23*settle;
    fish.visible=true;
    fish.position.copy(n.water).lerp(pip.position,travel);
    fish.position.x+=rise*(1-settle)*.24;
    fish.position.y+=rise*(1.20-.35*settle)+(reduced?0:.65*Math.sin(Math.PI*rise)+.038*flick);
    fish.rotation.set(-.56,Math.PI,.52*(1-rise)+.13*flick);
    fish.userData.tail.rotation.y=flick*.72;
    fish.scale.setScalar((1.38+.56*w)*(1-.85*settle));
    float.position.set(b.species.id==='pike'?.34:.24,0,0);
    fish.localToWorld(float.position);
    float.visible=false;
    string.visible=u<.975;
  }
  line.setXYZ(0,tip.x,tip.y,tip.z);line.setXYZ(1,float.position.x,float.position.y,float.position.z);line.needsUpdate=true;
}

// Pip turns with the catch. Both palms follow the same chest-height grip,
// leaving the eyes and the fish's markings clear of one another.
function riverPresent(b,u,fish,rod,line){
  const turn=reduced?1:smooth(.858,.891,u),up=reduced?1:smooth(.875,.901,u);
  const down=reduced?0:smooth(.94,.987,u),r=PIP2.refs;
  rod.visible=line.visible=false;
  pip.rotation.y=(1-turn)*b.yaw;
  const step=Math.sin(turn*Math.PI),hip=.624-.07*step;
  if(!reduced&&r?.active&&!morningPrevious){
    strideBody(r,hip,.12*step-.06*up,0,0,0,.24*step-.14*up,0);
    for(const l of limbs)if(!l.arm)strideLeg(l,hip,l.s*.05,.10*Math.max(0,l.s*Math.sin(turn*2*Math.PI)),0);
    r.pack.group.position.copy(r.torso.position);r.pack.group.rotation.copy(r.torso.rotation);
    r.expression?.(turn<.42?1:u<.91?3:0);
  }
  const y=.78+.15*up-.23*down-.03*Math.max(0,b.species.depth-1),z=.32-.18*down;
  for(const l of limbs)if(l.arm&&l.chain){
    morningHands.reach(l,b.palm.set(-l.s*.205,y-.07-.035*b.species.depth,z+.069));
  }
  pb.updateWorldMatrix(true,false);
  pb.localToWorld(b.palm.set(.064,y,z+.025));
  fish.position.lerp(b.palm,reduced?1:smooth(.858,.875,u));
  fish.rotation.set(-.56*(1-turn)-.08*turn,Math.PI,.05*up);
  fish.scale.setScalar((1.38+.56*b.fishing.weight)*(1-.26*up)*(1-.93*down));
  if(reduced&&u===1)for(const l of limbs)if(l.arm){l.g.rotation.set(0,0,0);l.bend?.(0,0,0);}
}
