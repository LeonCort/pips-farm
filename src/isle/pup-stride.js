// West Bay companion, Dec 17. Route points can be stationary for several
// frames on stairs. Animate the distance the paws travelled, never the gap.
function pupStride(d,p,smoothHeading=false) {
  const q=d.g.position, body=d.body, head=d.head, tail=d.tail;
  const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
  const unit=x=>Math.min(1,Math.max(0,x));
  const ease=x=>{x=unit(x);return x*x*(3-2*x);};
  const tailRest=tail.rotation.x;
  let vx=0,vz=0,spin=0;
  let x=q.x,z=q.z,yaw=d.g.rotation.y,cycle=0,pace=0,idle=0,wag=0,bank=0;
  return function step(dt,t,working,speaker,greeting=false,action=null) {
    const dx=q.x-x,dz=q.z-z,dist=Math.hypot(dx,dz);
    x=q.x;z=q.z;
    // A respawn or practice warp must not launch a catch-up gallop.
    if(dist>Math.max(.55,dt*9)){spin=vx=vz=pace=idle=bank=0;yaw=d.g.rotation.y;return;}
    if(dt<=0)return;
    const speed=Math.min(6,dist/dt), moving=speed>.07;
    pace+=(speed-pace)*(1-Math.exp(-dt*(moving?15:21)));
    idle=moving?0:idle+dt;
    const go=ease(pace/.95), run=ease((pace-1.85)/1.85);
    const length=.68+.12*speed+.47*ease((speed-1.85)/1.85);
    cycle=(cycle+dist/length)%1;
    const a=cycle*Math.PI*2;
    const toPip=Math.atan2(p.x-x,p.z-z);
    // Steer the chest from recent travel, so a partial step after a
    // dropped frame cannot jerk the nose sideways. Paws still track distance.
    if(smoothHeading){
      const blend=1-Math.exp(-dt*12);
      vx+=(dx/dt-vx)*blend;vz+=(dz/dt-vz)*blend;
    }
    const heading=smoothHeading?Math.atan2(vx,vz):Math.atan2(dx,dz);
    const turn=wrap((moving?heading:toPip)-yaw);
    // Let the nose lead the chest. Only turn the whole dog at rest if
    // Pip is too far around for a comfortable glance.
    const rate=moving?(smoothHeading?10:16):smoothHeading&&idle<.14?0:4*ease((Math.abs(turn)-.45)/.65);
    const delta=turn*(1-Math.exp(-dt*rate));
    if(smoothHeading){
      // A missed display frame should not reverse the chest in one tick.
      spin+=(delta/dt-spin)*(1-Math.exp(-dt*40));
      yaw+=spin*dt;
    }else yaw+=delta;
    d.g.rotation.y=yaw;
    bank+=(go*Math.sin(turn)-bank)*(1-Math.exp(-dt*11));
    const settle=ease((idle-.12)/.52);
    const sniff=working||speaker?0:settle*ease((idle-2.1)/.55)*ease((4.15-idle)/.53);
    const tilt=settle*(1-sniff)*(.5+.5*Math.cos(idle*2.7));
    // A planted pup watches the same target as Pip. Let the nose fall first,
    // then lift the chest and wag on the catch. Running always takes priority.
    const u=action?action.time/action.duration:0,prize=action?.id==='receive';
    const weight=(1-go)*ease(u/.18)*ease((1-u)/.12);
    // The fishing camera tilts down. Keep the muzzle above the collar.
    const fishing=action?.n?.kind==='fish';
    const bow=(fishing?.14:1)*weight*(prize?0:ease((u-.1)/.32)*ease((.8-u)/.16));
    const perk=(fishing?.44:1)*weight*(prize?ease((u-.16)/.23):ease((u-.7)/.13));
    const spring=go*((1-run)*.024*Math.sin(a*2-.9)+run*.047*Math.sin(a-.55));
    const lift=spring+go*(.021+.019*run)+.005*Math.sin(t*3.7)-.034*sniff-.015*bow+.029*perk;
    const pitch=go*(.034*Math.cos(a*2)+run*.14*Math.cos(a))+.29*sniff+.176*bow-.13*perk;
    const roll=-.19*bank+.043*go*Math.sin(a);
    body.rotation.set(pitch,0,roll);
    // Rotate around the chest instead of orbiting the ground origin.
    body.position.set(.36*Math.sin(roll),lift,-.36*Math.sin(pitch));
    for(let i=0;i<4;i++){
      const leg=d.legs[i],h=leg.position;
      // Diagonal pairs at a trot. At speed the second diagonal slips
      // forward into a staggered pair of forefeet, then hind feet.
      const offset=(i===1||i===2 ? .5 : 0)-(i%2)*.41*run;
      const u=(cycle+offset+1)%1;
      const stance=.49-.25*run, swing=unit((u-stance)/(1-stance));
      const reach=go*Math.min(.185,length*stance*.5)*(u<stance?1-2*u/stance:2*ease(swing)-1);
      const up=(h.z>0?.054*perk:0)+go*(.083+.045*run)*Math.sin(Math.PI*swing);
      const height=.269+lift-h.z*Math.sin(pitch)+h.x*Math.sin(roll)-up;
      leg.rotation.set(-Math.atan2(reach,height)-pitch,0,-roll);
      leg.scale.y=Math.max(.76,Math.min(1.19,Math.hypot(height,reach)/.275));
    }
    const follow=1-Math.exp(-dt*9);
    // Glance between the two voices without turning the planted paws.
    const target=action?.watch;
    const look=target?Math.atan2(target.x-x,target.z-z):speaker?Math.atan2(speaker[0]-x,speaker[1]-z):toPip;
    const interest=action?weight*(fishing?.46:1):greeting?1:speaker?ease(.5+.85*Math.sin(t*1.76)):0;
    const glance=Math.max(-.84,Math.min(.84,wrap(toPip+interest*wrap(look-toPip)-yaw)));
    head.rotation.y+=((1-go)*glance+.32*bank+.24*sniff*Math.sin(t*6)-head.rotation.y)*follow;
    const aim=fishing?-.23:target?Math.atan2(q.y+.6-target.y,Math.max(.4,Math.hypot(target.x-x,target.z-z))):-.51;
    head.rotation.x+=(-pitch*.65-.23*settle*(1-weight)+weight*aim-.22*perk+.94*sniff+.06*go*Math.sin(a-.7)+.055*sniff*Math.sin(t*15)-head.rotation.x)*follow;
    head.rotation.z+=((greeting?.19*settle+.36*tilt:.24*tilt)+.18*perk-.5*roll-head.rotation.z)*follow;
    head.position.y=.6-.085*sniff+.008*settle*Math.sin(t*3.7-.35);
    wag+=dt*((greeting?10:6)+8*perk+go*6+5*Math.exp(-idle*1.6));
    tail.rotation.x=tailRest+.32-.24*run+.085*Math.sin(wag*2-.6);
    tail.rotation.y=(.27+.29*perk+.32*go+.36*Math.exp(-idle*1.6))*Math.sin(wag)-.38*bank;
    tail.rotation.z=.32*Math.sin(wag-.38);
  };
}
