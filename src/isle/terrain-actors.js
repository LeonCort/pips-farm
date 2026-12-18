// The camp cast shares shoulder, hip and neck pivots. Each silhouette is
// authored around those pivots so speech, steps and glances stay reusable.
function morningActor(id){
  const duck=id==='fisher',rabbit=id==='knitter',fox=id==='mason',bear=id==='diver';
  const [height,coat,trim,fur,light]={
    diver:[1.18,'#247970','#ffbd49','#965b39','#f1bc82'],
    knitter:[.96,'#ce5266','#ffce8b','#fff5dc','#f3ab99'],
    fisher:[.97,'#276899','#9be6d6','#f4bd46','#fff1b7'],
    mason:[1.04,'#536289','#e99d5c','#d76032','#fff1dc']
  }[id];
  const actor=new T.Group(),head=new T.Group(),arms=[],legs=[],ears=[];
  const navy='#344158',ink='#352331',cream='#fff1ce',orange='#ea7425';
  // The chest pivots at the hips. The neck and shoulder sockets travel
  // together, with a much smaller independent rotation at the jaw.
  const neck=duck?.785:rabbit?.793:.801;
  const chest=new T.Group(),upper=new T.Group();
  actor.add(chest);chest.position.y=.43;
  chest.add(upper);upper.position.y=-.43;
  upper.add(head);actor.scale.y=height;
  head.position.y=neck;head.scale.y=1/height;
  function paint(g,color,kind='fur'){
    g.computeBoundingBox();
    g.userData.coat=kind;
    return p2Paint(g,p2G(color,g.boundingBox.min.y,g.boundingBox.max.y,.74,1.08));
  }
  const oval=(x,y,z,w,h,d,c,turn=0)=>paint(p2Ball(1,w,h,d,16,12).rotateZ(turn).translate(x,y,z),c);
  const form=(profile,depth,c,kind='cloth')=>paint(p2Lathe(profile,24,24).scale(1,1,depth),c,kind);
  const rim=(radius,tube,y,c,depth=1)=>paint(new T.TorusGeometry(radius,tube,8,24).rotateX(Math.PI/2).scale(1,1,depth).translate(0,y,0),c,'cloth');
  const mesh=(parent,parts)=>p2Mesh(parent,parts,0,null,null,'fur');
  const sides=[-1,1];
  // Barrel jacket, flared tunic and short sailor top over a feathered rump.
  const radius=bear?.143:duck?.113:.103;
  const bridge=form([[0,.64],[radius*.84,.697],[radius,.782],[radius,.868],[0,.93]],.94,fur,'fur');
  const torso=[bridge];
  if(duck){
    torso.push(oval(0,.388,-.045,.233,.209,.266,light),
      oval(0,.43,-.241,.123,.092,.17,fur).rotateX(-.22).translate(0,.059,.093),
      form([[0,.431],[.215,.442],[.24,.519],[.213,.643],[.154,.738],[.103,.8],[0,.82]],1.07,coat),
      rim(.234,.013,.484,trim,1.085),rim(.227,.008,.568,cream,1.09),
      form([[0,.704],[.157,.736],[.172,.76],[.113,.803],[0,.822]],1.08,cream),
      oval(0,.713,.181,.036,.053,.027,'#e5593d'));
  }else if(rabbit||fox){
    torso.push(oval(0,.394,0,.149,.112,.129,fur),
      form([[0,.339],[.182,.337],[.198,.37],[.174,.481],[.144,.636],[.146,.741],[.096,.797],[0,.82]],.89,coat),
      rim(.192,.011,.363,trim,.89),rim(.179,.006,.452,cream,.89),
      rim(.134,.037,.783,trim,.94),oval(0,.774,.158,.036,.04,.027,trim),
      fox?oval(0,.42,-.273,.106,.106,.224,fur):oval(0,.406,-.19,.112,.109,.112,cream));
    if(fox)torso.push(oval(0,.427,-.448,.071,.071,.104,cream));
    for(const s of sides)torso.push(oval(s*.065,.777,.144,.059,.043,.029,trim,s*.34));
  }else{
    torso.push(oval(0,.349,0,.212,.133,.178,navy),
      form([[0,.33],[.207,.342],[.238,.413],[.244,.584],[.229,.688],[.201,.765],[.105,.815],[0,.826]],.92,coat),
      rim(.232,.012,.402,trim,.93),rim(.155,.036,.79,cream),
      oval(0,.757,.182,.04,.042,.022,trim),
      oval(-.118,.665,.19,.043,.043,.014,trim),
      oval(-.118,.665,.204,.022,.022,.009,cream));
    for(const y of [.48,.566,.652])torso.push(oval(0,y,.222,.015,.015,.012,cream));
  }
  // Bake a soft contact shadow into the upper folds, including on Low.
  // Use the rest position so sunlight and moving shadows remain independent.
  for(const geo of torso){
    const {position:p,color:c}=geo.attributes;
    for(let i=0;i<p.count;i++){
      const d=Math.hypot(p.getX(i),p.getZ(i));
      const shade=1-.43*smooth(neck-.105,neck+.012,p.getY(i))*(1-smooth(radius,.248,d));
      c.setXYZ(i,c.getX(i)*shade,c.getY(i)*shade,c.getZ(i)*shade);
    }
  }
  mesh(upper,torso);
  for(const s of sides){
    const arm=[],leg=[];
    if(duck){
      // A folded wing narrows toward the primary feathers behind the hip.
      arm.push(oval(0,-.114,-.049,.079,.155,.137,fur));
      for(let j=0;j<3;j++)arm.push(oval(s*.028,-.183+j*.044,-.111-j*.045,.052,.097,.097, j===0?light:fur));
      leg.push(oval(0,-.17,0,.041,.219,.045,orange),
        oval(0,-.365,.04,.083,.05,.11,orange));
      for(const toe of [-1,0,1]){
        leg.push(oval(0,-.391,.13,.052,.03,.107,orange).rotateY(toe*.37));
      }
    }else if(rabbit||fox){
      arm.push(form([[0,-.193],[.065,-.191],[.068,-.152],[.059,-.014],[.044,.027],[0,.04]],1,coat),
        rim(.061,.012,-.18,trim),oval(0,-.235,.018,.051,.097,.057,fur),
        oval(-s*.041,-.26,.051,.027,.039,.028,fur));
      leg.push(oval(0,-.139,-.023,.085,.179,.104,fur),
        oval(0,-.27,-.052,.059,.123,.067,fur),
        oval(0,-.352,.058,.081,.069,.17,fur));
      for(const toe of [-1,0,1])leg.push(oval(.041*toe,-.366,.169,.036,.044,.065,fur));
    }else{
      arm.push(form([[0,-.172],[.09,-.182],[.099,-.145],[.095,-.046],[.078,.017],[0,.052]],.98,coat),
        rim(.088,.012,-.172,trim),oval(0,-.238,.016,.083,.112,.091,fur),
        oval(-s*.057,-.252,.077,.044,.058,.047,fur));
      leg.push(oval(0,-.13,0,.101,.18,.114,navy),oval(0,-.274,0,.088,.127,.09,fur),
        oval(0,-.338,.037,.106,.083,.147,fur));
      for(const toe of [-1,0,1])leg.push(oval(.056*toe,-.356,.142,.043,.046,.048,light));
    }
    const a=mesh(upper,arm),l=mesh(actor,leg);
    a.position.set(s*(bear?.22:duck?.212:.149),duck?.68:.732,0);
    l.position.set(s*(bear?.112:duck?.102:.091),.421,0);
    l.rotation.y=s*(duck?.18:.085);
    arms.push(a);legs.push(l);
  }

  // Model cheeks and brow in profile so the face still reads from the side.
  const face=[],eyeParts=[],jaw=[];
  // A curved lip stays in the muzzle as the jaw opens below it.
  function smile(w,y,z){
    const curve=new T.QuadraticBezierCurve3(
      new T.Vector3(-w,y+.012,z-.008),new T.Vector3(0,y-.012,z+.008),new T.Vector3(w,y+.012,z-.008));
    face.push(paint(new T.TubeGeometry(curve,12,.006,6,false),ink));
  }
  if(bear){
    face.push(form([[0,-.058],[.135,-.025],[.219,.031],[.254,.064],[.289,.198],[.269,.346],[.191,.434],[0,.473]],.88,fur,'fur'),
      oval(0,.115,.221,.143,.106,.112,light),oval(0,.149,.321,.072,.045,.039,ink));
    for(const s of sides)face.push(oval(.221*s,.39,0,.102,.107,.071,fur),oval(.221*s,.39,.052,.061,.064,.03,'#593735'),
      oval(.123*s,.309,.209,.048,.014,.014,light,-s*.2));
    smile(.047,.079,.324);
    jaw.push(oval(0,0,0,.034,.014,.008,ink));
  }else if(duck){
    face.push(form([[0,-.055],[.123,-.024],[.221,.067],[.24,.17],[.208,.304],[.143,.39],[0,.413]],.99,fur,'fur'),
      oval(0,.116,.281,.146,.044,.151,orange),oval(0,.092,.299,.135,.019,.124,'#893c25'));
    for(const s of sides)face.push(oval(s*.055,.152,.298,.012,.007,.022,'#a75223'));
    jaw.push(oval(0,0,.094,.133,.026,.13,'#ff912a'));
    face.push(form([[0,.328],[.298,.317],[.303,.342],[.173,.365],[.145,.453],[0,.471]],.97,'#e8b65b'),
      rim(.164,.019,.393,'#d4513a',.97));
  }else{
    face.push(form([[0,-.055],[.132,-.023],[.203,.023],[.24,.072],[.251,.146],[.213,.262],[.173,.359],[0,.424]],.9,fur,'fur'));
    for(const s of sides){
      face.push(oval(.049*s,.097,.203,.074,.061,.055,cream),oval(.166*s,.126,.163,.043,.023,.013,'#ef9989'));
      if(fox){
        face.push(form([[.081,0],[.069,.085],[.014,.204],[0,.216]],.64,fur,'fur').rotateZ(-s*.23).translate(.131*s,.3,0));
        continue;
      }
      const ear=mesh(head,[
        oval(0,.141,0,.063,.193,.049,fur),oval(0,.151,.039,.035,.149,.018,light)
      ]);
      ear.position.set(.085*s,.352,0);ear.rotation.z=-s*.21;
      ears.push(ear);
    }
    if(fox)face.push(oval(0,.118,.218,.088,.071,.106,cream),oval(0,.144,.316,.04,.027,.023,ink));
    else face.push(oval(0,.135,.251,.034,.022,.019,'#b85350'));
    smile(.034,.06,fox?.293:.241);
    jaw.push(oval(0,0,0,.026,.012,.008,ink));
  }
  for(const geo of face){
    const {position:p,color:c}=geo.attributes;
    for(let i=0;i<p.count;i++){
      const shade=.64+.36*smooth(-.04,.092,p.getY(i));
      c.setXYZ(i,c.getX(i)*shade,c.getY(i)*shade,c.getZ(i)*shade);
    }
  }
  mesh(head,face);
  const ex=bear?.122:duck?.115:.105,ez=bear?.228:duck?.199:.188;
  for(const s of sides)eyeParts.push(oval(s*ex,0,ez,.029,.039,.026,ink),oval(s*ex+.006,.014,ez+.022,.009,.011,.007,'#fffdf3'));
  const eyes=mesh(head,eyeParts),mouth=mesh(head,jaw);
  eyes.position.y=bear?.243:duck?.21:.217;
  mouth.position.set(0,bear?.077:duck?.076:.059,bear?.321:duck?.193:fox?.289:.237);
  actor.name='Camp resident';
  actor.eyeHeight=height*neck+eyes.position.y;
  head.name='Camp speaker';
  mouth.name='Speaking mouth';
  const [left,right]=arms;
  const rest=duck?.065:bear?.13:.18;
  left.rotation.z=-rest;right.rotation.z=rest;
  if(reduced)return actor;
  const phase=rabbit?2.1:duck?4.7:id==='mason'?3.2:.3;
  const tempo=rabbit?1.18:duck?1.05:.86;
  let speech=0,attention=0;
  actor.perform=(dt,t,addressed,voice,sightline)=>{
    const u=t*tempo+phase;
    const breath=Math.sin(2.42*u+.24*Math.sin(u)),shift=Math.sin(u*1.17);
    attention+=(+addressed-attention)*(1-Math.exp(-dt*8));
    speech+=(voice-speech)*(1-Math.exp(-dt*14));
    const beat=Math.sin(u*9+.45*Math.sin(u*5));
    const gesture=speech*(.5+.5*Math.sin(u*4.3));
    const tilt=Math.pow(Math.max(0,Math.sin(.86*u)),5);
    // Raise the chest and shoulders while the soles stay at ground level.
    chest.scale.y=1+.022*breath;
    chest.rotation.set(.014*breath+.042*gesture,.057*shift*(1-.7*attention),(.034+.025*tilt)*shift+.031*gesture);
    head.rotation.set(-.038+.014*breath+.069*speech*beat+attention*(.038-.72*sightline),
      .11*shift*(1-.83*attention),(.026+.05*tilt)*shift+.024*gesture);
    eyes.scale.y=morningBlink(u);
    const syllable=speech*(.5+.5*Math.sin(t*23+1.4*beat));
    mouth.scale.y=duck?1:.43+1.5*syllable;
    if(!duck)mouth.position.y=(bear?.077:.059)-.011*syllable;
    for(let i=0;i<ears.length;i++){
      const twitch=Math.pow(Math.max(0,Math.sin(2.2*u+i*1.6)),9);
      ears[i].rotation.z=(i?-1:1)*(.21+.08*tilt+.17*twitch);
      ears[i].rotation.x=-.11+.056*breath-.18*twitch-.06*speech*beat;
    }
    mouth.rotation.x=duck?.215*syllable:0;
    left.rotation.set(-.08+.11*shift-.73*gesture,0,-rest-.042*breath-(duck?.92:.44)*gesture);
    const answer=speech-gesture;
    right.rotation.set(-.08-.09*shift-.64*answer,0,rest+.04*breath+(duck?.74:.31)*answer);
  };
  actor.step=phase=>{
    const moving=phase!=null;
    const stride=moving?Math.sin(phase):0;
    const hop=rabbit?Math.max(0,stride):0;
    actor.position.y+=rabbit?.115*hop*(2-hop):.015*Math.abs(stride);
    actor.rotation.z=duck?.103*stride:.023*stride;
    head.rotation.z-=actor.rotation.z*.48;
    if(rabbit)for(const ear of ears)ear.rotation.x-=.21*hop;
    for(let i=0;i<2;i++){
      const side=i?1:-1;
      const angle=rabbit?.26*stride+side*.12*stride:side*.31*stride;
      legs[i].position.y=.421+(duck&&moving?.052*Math.max(0,side*Math.cos(phase)):0);
      arms[i].rotation.z+=side*.16*hop;
      legs[i].rotation.x=angle;
      arms[i].rotation.x-=angle*.72;
    }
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
  return (dt,t,talk,rest,sightline)=>{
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
    const glance=(1-weight)*Math.pow(Math.max(0,Math.sin(.89*t)),4);
    r.hg.rotation.x+=.054*breath-.07*glance+(.145+.76*sightline)*weight+.125*dip;
    r.hg.rotation.y=r.hg.rotation.y*(1-weight)+(.19*shift+.21*glance)*(1-.9*weight);
    r.hg.rotation.z+=.046*shift+.048*weight*Math.sin(2.1*t);
    // Keep Pip's jaw nestled in the scarf even at the top of an inhale.
    r.hg.position.y+=.009*breath-.014*dip-.008;
    r.torso.position.y+=.007*breath;
    r.hg.position.x+=.034*shift;
    r.torso.rotation.z-=.046*shift;
    r.torso.position.x-=.03*shift;
    r.pack.group.rotation.copy(r.torso.rotation);
    r.pack.group.position.copy(r.torso.position);
    for(const limb of limbs)if(limb.arm){
      limb.g.position.x+=.018*shift;
      limb.g.rotation.x=.11*breath-.085*weight+.08*limb.s*shift;
    }
  };
}
