// West Bay companion, Dec 17. Route points can be stationary for several
// frames on stairs. Animate the distance the paws travelled, never the gap.
function pupStride(d,p) {
  const q=d.g.position, body=d.body, head=d.head, tail=d.tail;
  const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
  const unit=x=>Math.min(1,Math.max(0,x));
  const ease=x=>{x=unit(x);return x*x*(3-2*x);};
  const tailRest=tail.rotation.x;
  let x=q.x,z=q.z,yaw=d.g.rotation.y,cycle=0,pace=0,idle=0,wag=0,bank=0;
  return function step(dt,t,working,speaker,greeting=false) {
    const dx=q.x-x,dz=q.z-z,dist=Math.hypot(dx,dz);
    x=q.x;z=q.z;
    // A respawn or practice warp must not launch a catch-up gallop.
    if(dist>Math.max(.55,dt*9)){pace=idle=bank=0;yaw=d.g.rotation.y;return;}
    if(dt<=0)return;
    const speed=Math.min(6,dist/dt), moving=speed>.07;
    pace+=(speed-pace)*(1-Math.exp(-dt*(moving?15:21)));
    idle=moving?0:idle+dt;
    const go=ease(pace/.95), run=ease((pace-1.85)/1.85);
    const length=.68+.12*speed+.47*ease((speed-1.85)/1.85);
    cycle=(cycle+dist/length)%1;
    const a=cycle*Math.PI*2;
    const toPip=Math.atan2(p.x-x,p.z-z);
    const turn=wrap((moving?Math.atan2(dx,dz):toPip)-yaw);
    // Let the nose lead the chest. Only turn the whole dog at rest if
    // Pip is too far around for a comfortable glance.
    yaw+=turn*(1-Math.exp(-dt*(moving?16:4*ease((Math.abs(turn)-.45)/.65))));
    d.g.rotation.y=yaw;
    bank+=(go*Math.sin(turn)-bank)*(1-Math.exp(-dt*11));
    const settle=ease((idle-.12)/.52);
    const sniff=working||speaker?0:settle*ease((idle-2.1)/.55)*ease((4.15-idle)/.53);
    const tilt=settle*(1-sniff)*(.5+.5*Math.cos(idle*2.7));
    const spring=go*((1-run)*.024*Math.sin(a*2-.9)+run*.047*Math.sin(a-.55));
    const lift=spring+go*(.021+.019*run)+.005*Math.sin(t*3.7)-.034*sniff;
    const pitch=go*(.034*Math.cos(a*2)+run*.14*Math.cos(a))+.29*sniff;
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
      const up=go*(.083+.045*run)*Math.sin(Math.PI*swing);
      const height=.269+lift-h.z*Math.sin(pitch)+h.x*Math.sin(roll)-up;
      leg.rotation.set(-Math.atan2(reach,height)-pitch,0,-roll);
      leg.scale.y=Math.max(.76,Math.min(1.19,Math.hypot(height,reach)/.275));
    }
    const follow=1-Math.exp(-dt*9);
    // Glance between the two voices without turning the planted paws.
    const look=speaker?Math.atan2(speaker[0]-x,speaker[1]-z):toPip;
    const interest=greeting?1:speaker?ease(.5+.85*Math.sin(t*1.76)):0;
    const glance=Math.max(-.84,Math.min(.84,wrap(toPip+interest*wrap(look-toPip)-yaw)));
    head.rotation.y+=((1-go)*glance+.32*bank+.24*sniff*Math.sin(t*6)-head.rotation.y)*follow;
    head.rotation.x+=(-pitch*.65-.23*settle+.94*sniff+.06*go*Math.sin(a-.7)+.055*sniff*Math.sin(t*15)-head.rotation.x)*follow;
    head.rotation.z+=((greeting?.19*settle+.36*tilt:.24*tilt)-.5*roll-head.rotation.z)*follow;
    head.position.y=.6-.085*sniff+.008*settle*Math.sin(t*3.7-.35);
    wag+=dt*((greeting?10:6)+go*6+5*Math.exp(-idle*1.6));
    tail.rotation.x=tailRest+.32-.24*run+.085*Math.sin(wag*2-.6);
    tail.rotation.y=(.27+.32*go+.36*Math.exp(-idle*1.6))*Math.sin(wag)-.38*bank;
    tail.rotation.z=.32*Math.sin(wag-.38);
  };
}
