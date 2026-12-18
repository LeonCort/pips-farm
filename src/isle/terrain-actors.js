// Articulate only the close-up cast. Partition the original painted pieces
// once, before merging, so there is no vertex work during a conversation.
function morningActor(id){
  if(reduced)return loopFolkModel(id);
  const parts={neck:[],face:[],eyes:[],mouth:[],left:[],right:[]};
  const head=new T.Group();
  head.position.y=.6;
  const duck=id==='fisher',rabbit=id==='knitter';
  let eyes,mouth,left,right;
  const actor=loopFolkModel(id,{
    head,
    part(geo,x,y,o){
      if(o.eye)parts.eyes.push(geo);
      else if(o.arm)parts[o.arm<0?'left':'right'].push(geo);
      else if(o.mouth||o.bill)parts.mouth.push(geo);
      else if(y>.6)parts[o.x?'face':'neck'].push(geo);
      else return false;
      return true;
    },
    attach(body,line){
      body.add(head);
      const joint=(parent,shapes,x,y,z,outline=0,detail=[])=>{
        const mesh=p2Mesh(parent,shapes,outline,null,detail,'fur');
        mesh.geometry.translate(-x,-y,-z);
        for(const child of mesh.children)child.geometry.translate(-x,-y,-z);
        mesh.position.set(x,y-(parent===head?.6:0),z);
        return mesh;
      };
      joint(head,parts.neck,0,.6,0,line,parts.face);
      eyes=joint(head,parts.eyes,0,.845,.203);
      mouth=joint(head,parts.mouth,0,duck?.755:.704,duck?.2:.255);
      left=joint(body,parts.left,-.225,.509,.03,line);
      right=joint(body,parts.right,.225,.509,.03,line);
    }
  });
  head.name='Camp speaker';
  mouth.name='Speaking mouth';
  const phase=rabbit?2.1:duck?4.7:id==='mason'?3.2:.3;
  const tempo=rabbit?1.18:duck?1.05:.86;
  let speech=0,attention=0;
  actor.perform=(dt,t,addressed,voice)=>{
    const u=t*tempo+phase;
    const breath=Math.sin(2.42*u+.24*Math.sin(u)),shift=Math.sin(u*1.17);
    attention+=(+addressed-attention)*(1-Math.exp(-dt*8));
    speech+=(voice-speech)*(1-Math.exp(-dt*14));
    const beat=Math.sin(u*9+.45*Math.sin(u*5));
    const gesture=speech*(.5+.5*Math.sin(u*4.3));
    const tilt=Math.pow(Math.max(0,Math.sin(.86*u)),5);
    // Raise the chest and shoulders while the soles stay at ground level.
    actor.scale.y=1+.009*breath;
    head.position.y=.6+.006*breath+.005*speech*beat;
    head.rotation.set(-.065+.033*breath+.076*speech*beat-.06*attention,
      .16*shift*(1-.83*attention),(.05+.09*tilt)*shift+.052*gesture);
    eyes.scale.y=morningBlink(u);
    const syllable=speech*(.5+.5*Math.sin(t*23+1.4*beat));
    mouth.scale.y=duck?1+.54*syllable:.43+1.5*syllable;
    mouth.rotation.x=duck?.16*syllable:0;
    left.rotation.set(-.08+.11*shift-.73*gesture,0,-.045*breath-.44*gesture);
    const answer=speech-gesture;
    right.rotation.set(-.08-.09*shift-.64*answer,0,.05*breath+.31*answer);
  };
  return actor;
}

function morningBlink(t){
  const cycle=(t+.23*Math.sin(t*1.37))%3.87;
  return 1-.92*smooth(0,.068,cycle)*(1-smooth(.068,.175,cycle));
}

// Add a listening pose over Pip's locomotion rig. strideBody restores the
// base pose next frame, including before placement and equipment poses.
function morningListener(){
  let weight=0,nod=0,lastBeat=-1;
  return (dt,t,talk,rest)=>{
    if(reduced)return;
    for(const eye of eyes)eye.scale.y=1.15*morningBlink(t+1.63);
    const r=PIP2.refs;
    if(!r?.active||!rest){weight=nod=0;lastBeat=-1;return;}
    const listening=!!talk?.job.actor;
    weight+=(+listening-weight)*(1-Math.exp(-dt*8));
    if(listening&&talk.writer&&talk.writer.beat!==lastBeat){
      lastBeat=talk.writer.beat;
      nod=.54;
    }
    if(!listening)lastBeat=-1;
    nod=Math.max(0,nod-dt);
    const dip=Math.pow(Math.sin(Math.PI*nod/.54),2)*weight;
    const breath=Math.sin(2.65*t),shift=Math.sin(1.33*t+.4*Math.sin(t));
    r.hg.rotation.x+=.028*breath+.2*weight+.14*dip;
    r.hg.rotation.y=r.hg.rotation.y*(1-weight)+.12*shift*(1-.85*weight);
    r.hg.rotation.z+=.046*shift+.048*weight*Math.sin(2.1*t);
    r.hg.position.y+=.009*breath-.018*dip;
    r.hg.position.x+=.024*shift;
    r.torso.rotation.z-=.026*shift;
    r.torso.position.x-=.017*shift;
    r.pack.group.rotation.copy(r.torso.rotation);
    r.pack.group.position.copy(r.torso.position);
    for(const limb of limbs)if(limb.arm){
      limb.g.position.x+=.01*shift;
      limb.g.rotation.x=.06*breath-.085*weight;
    }
  };
}
