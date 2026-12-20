// The camp cast shares shoulder, hip and neck pivots. Each silhouette is
// authored around those pivots so speech, steps and glances stay reusable.
function morningActor(id){
  const duck=id==='fisher',rabbit=id==='knitter',fox=id==='mason',bear=id==='diver';
  const [height,coat,trim,fur,light]={
    diver:[1.08,'#148660','#ffbf3e','#b87046','#ffce91'],
    knitter:[.79,'#ee4560','#ffbc47','#fff4da','#fc948c'],
    fisher:[.84,'#185ab6','#84dffa','#ffcb37','#fff0ad'],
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
  const size=duck?1.19:rabbit?1.18:1.21;
  head.position.y=neck;
  head.scale.set(size,size/height,size);
  function paint(g,color,kind='fur'){
    g.computeBoundingBox();
    g.userData.coat=kind;
    return p2Paint(g,p2G(color,g.boundingBox.min.y,g.boundingBox.max.y,.91,1.18));
  }
  const oval=(x,y,z,w,h,d,c,turn=0)=>paint(p2Ball(1,w,h,d,16,12).rotateZ(turn).translate(x,y,z),c);
  const form=(profile,depth,c,kind='cloth')=>paint(p2Lathe(profile,24,24).scale(1,1,depth),c,kind);
  const rim=(radius,tube,y,c,depth=1)=>paint(new T.TorusGeometry(radius,tube,8,24).rotateX(Math.PI/2).scale(1,1,depth).translate(0,y,0),c,'cloth');
  const mesh=(parent,parts)=>p2Mesh(parent,parts,0,null,null,'fur');
  const sides=[-1,1];
  // The fabric art follows the surface around the body. Bake it once
  // into vertex colours so the motifs share the jacket's material and draw.
  function fabric(profile,depth,pattern){
    const g=p2Lathe(profile,64,64).scale(1,1,depth);
    g.userData.coat='cloth';
    const base=new T.Color(coat),accent=new T.Color(trim),paper=new T.Color(cream);
    return p2Paint(g,(x,y,z,c)=>{
      const az=Math.atan2(x,z);
      c.copy(base);
      if(pattern==='sailor'&&y<.71&&Math.cos((y-.465)*67)>.35)c.copy(accent);
      if(pattern==='apron'){
        if(y<.372)c.copy(paper);
        if(y>.414&&y<.753&&Math.abs(az)<(y>.607?.58:1.04))c.copy(paper);
        if(y>.414&&y<.452&&Math.abs(az)<1.04)c.copy(accent);
      }
      if(pattern==='coat'){
        if(y<.408||Math.abs(az)<.065)c.multiplyScalar(.52);
        else if(y>.423&&y<.739){
          const check=(Math.cos(az*12)>0?1:0)+(Math.cos(y*46)>0?1:0);
          c.multiplyScalar(.84+.15*check);
        }
      }
      c.multiplyScalar(.9+.24*smooth(.35,.76,y));
    });
  }
  // Barrel jacket, flared tunic and short sailor top over a feathered rump.
  const radius=bear?.143:duck?.113:.103;
  const bridge=form([[0,.64],[radius*.84,.697],[radius,.782],[radius,.868],[0,.93]],.94,fur,'fur');
  const torso=[bridge];
  if(duck){
    torso.push(oval(0,.388,-.045,.233,.209,.266,light),
      oval(0,.43,-.241,.123,.092,.17,fur).rotateX(-.22).translate(0,.059,.093),
      fabric([[0,.414],[.22,.427],[.24,.519],[.213,.643],[.164,.738],[.103,.8],[0,.82]],1.07,'sailor'),
      form([[0,.704],[.157,.736],[.172,.76],[.113,.803],[0,.822]],1.08,cream),
      oval(0,.71,.195,.04,.043,.031,'#ed3a36'));
    for(const s of sides)torso.push(oval(s*.04,.65,.23,.025,.069,.021,'#ee3932',s*.47));
  }else if(rabbit||fox){
    torso.push(oval(0,.394,0,.149,.112,.129,fur),
      fabric([[0,.298],[.207,.304],[.222,.347],[.197,.477],[.14,.636],[.136,.741],[.098,.797],[0,.82]],.89,'apron'),
      rim(.134,.037,.783,trim,.94),oval(0,.774,.158,.036,.04,.027,trim),
      fox?oval(0,.42,-.273,.106,.106,.224,fur):oval(0,.406,-.19,.112,.109,.112,cream));
    if(fox)torso.push(oval(0,.427,-.448,.071,.071,.104,cream));
    for(const s of sides)torso.push(oval(s*.074,.724,.124,.065,.044,.024,cream,s*.34));
    for(let i=0;i<6;i++)torso.push(oval(.053+.034*Math.cos(i*Math.PI/3),.58+.04*Math.sin(i*Math.PI/3),.151,.025,.03,.013,'#fffdf4'));
    torso.push(oval(.053,.58,.166,.024,.029,.015,'#ffa719'));
  }else{
    torso.push(oval(0,.349,0,.251,.133,.207,navy),
      fabric([[0,.316],[.252,.337],[.29,.405],[.301,.518],[.277,.674],[.241,.74],[.121,.81],[0,.826]],.91,'coat'),
      rim(.185,.038,.752,coat),
      oval(0,.743,.206,.067,.041,.018,cream),
      oval(-.15,.664,.22,.055,.053,.018,trim),
      oval(-.15,.664,.239,.027,.027,.009,cream));
    for(const y of [.477,.626]){
      const z=y>.55?.266:.273;
      torso.push(oval(0,y,z,.097,.012,.014,'#814526'),oval(0,y,z+.016,.019,.041,.018,'#ffb447',-.52));
    }
  }
  // Bake a soft contact shadow into the upper folds, including on Low.
  // Use the rest position so sunlight and moving shadows remain independent.
  for(const geo of torso){
    const {position:p,color:c}=geo.attributes;
    for(let i=0;i<p.count;i++){
      const d=Math.hypot(p.getX(i),p.getZ(i));
      const shade=1-.32*smooth(neck-.105,neck+.012,p.getY(i))*(1-smooth(radius,.248,d));
      c.setXYZ(i,c.getX(i)*shade,c.getY(i)*shade,c.getZ(i)*shade);
    }
  }
  mesh(upper,torso);
  for(const s of sides){
    const arm=[],leg=[];
    if(duck){
      // A folded wing narrows toward the primary feathers behind the hip.
      arm.push(oval(0,-.128,-.049,.076,.181,.131,fur));
      for(let j=0;j<3;j++)arm.push(oval(s*.028,-.183+j*.044,-.111-j*.045,.052,.097,.097, j===0?light:fur));
      leg.push(oval(0,-.17,0,.041,.219,.045,orange),
        oval(0,-.367,.045,.089,.053,.121,orange));
      for(const toe of [-1,0,1]){
        leg.push(oval(0,-.39,.109,.067,.031,.104,orange).rotateY(toe*.31));
      }
    }else if(rabbit||fox){
      arm.push(form([[0,-.193],[.065,-.191],[.068,-.152],[.059,-.014],[.044,.027],[0,.04]],1,coat),
        rim(.061,.012,-.18,trim),oval(0,-.235,.018,.051,.097,.057,fur),
        oval(-s*.041,-.26,.051,.027,.039,.028,fur));
      leg.push(oval(0,-.139,-.023,.085,.179,.104,fur),
        oval(0,-.27,-.052,.059,.123,.067,fur),
        oval(0,-.342,.04,.08,.079,.132,fur));

    }else{
      arm.push(form([[0,-.172],[.09,-.182],[.099,-.145],[.095,-.046],[.078,.017],[0,.052]],.98,coat),
        rim(.088,.012,-.172,trim),oval(0,-.238,.016,.083,.112,.091,fur),
        oval(-s*.057,-.252,.077,.044,.058,.047,fur));
      leg.push(oval(0,-.13,0,.101,.18,.114,navy),oval(0,-.274,0,.088,.127,.09,fur),
        oval(0,-.334,.041,.112,.087,.139,fur));

    }
    const a=mesh(upper,arm),l=mesh(actor,leg);
    a.position.set(s*(bear?.258:duck?.206:.145),duck?.68:.732,0);
    l.position.set(s*(bear?.127:duck?.102:.091),.421,0);
    l.rotation.y=s*(duck?.31:.21);
    arms.push(a);legs.push(l);
  }

  // Model cheeks and brow in profile so the face still reads from the side.
  const face=[],eyeParts=[],jaw=[];
  function stroke(parts,points,r,color=ink){
    const curve=new T.CatmullRomCurve3(points.map(([x,y,z])=>new T.Vector3(x,y,z)));
    parts.push(paint(new T.TubeGeometry(curve,14,r,7,false),color));
  }
  // Wrap both halves of the smile around the muzzle instead of drawing
  // a flat dash across the nose. Keep it visible when the jaw opens.
  function smile(w,y,z){
    for(const s of sides)stroke(face,[[0,y+.004,z],[s*w*.49,y-.01,z-.007],[s*w,y+.016,z-.021]],.006);
    stroke(face,[[0,y,z],[0,y+.018,z+.003],[0,y+.042,z+.002]],.005);
  }
  function bill(g){
    const p=g.attributes.position;
    for(let i=0;i<p.count;i++)p.setY(i,p.getY(i)+.033*(p.getX(i)/.146)**2);
    g.computeVertexNormals();
    return g;
  }
  if(bear){
    face.push(form([[0,-.058],[.135,-.025],[.219,.031],[.254,.064],[.289,.198],[.269,.346],[.191,.434],[0,.473]],.88,fur,'fur'),
      oval(0,.115,.221,.143,.106,.112,light),oval(0,.149,.321,.072,.045,.039,ink));
    for(const s of sides)face.push(oval(.221*s,.39,0,.102,.107,.071,fur),oval(.221*s,.39,.052,.061,.064,.03,'#593735'),
      oval(.12*s,.328,.211,.05,.016,.018,'#61341f',-s*.055));
    smile(.087,.077,.329);
    jaw.push(oval(0,0,0,.034,.014,.008,ink));
  }else if(duck){
    face.push(form([[0,-.055],[.123,-.024],[.221,.067],[.24,.17],[.208,.304],[.143,.39],[0,.413]],.99,fur,'fur'),
      bill(oval(0,.118,.275,.146,.047,.142,orange)),bill(oval(0,.084,.294,.135,.035,.119,'#722738')));
    for(const s of sides)face.push(oval(s*.055,.152,.298,.012,.007,.022,'#a75223'));
    jaw.push(bill(oval(0,0,.094,.133,.027,.13,'#ff912a')));
    const straw=[form([[0,.328],[.298,.317],[.303,.342],[.173,.365],[.145,.453],[0,.471]],.97,'#e8b65b'),
      rim(.164,.019,.393,'#ff4a42',.97)];
    for(const g of straw)face.push(g.translate(0,-.335,0).rotateX(-.14).rotateZ(-.105).translate(0,.339,-.017));
    for(const s of sides)face.push(oval(.105*s,.301,.172,.044,.014,.016,'#905024',-s*.29),
      oval(s*.168,.149,.166,.049,.036,.014,'#ff8947'));
  }else{
    face.push(form([[0,-.055],[.132,-.023],[.203,.023],[.24,.072],[.251,.146],[.213,.262],[.17,.348],[.097,.391],[0,.405]],.9,fur,'fur'));
    for(const s of sides){
      face.push(oval(.049*s,.097,.203,.074,.061,.055,cream),oval(.165*s,.123,.164,.052,.034,.014,'#ff968d'),oval(.102*s,.303,.145,.039,.011,.014,'#b57650',-s*.24));
      if(fox){
        face.push(form([[.081,0],[.069,.085],[.014,.204],[0,.216]],.64,fur,'fur').rotateZ(-s*.23).translate(.131*s,.3,0));
        continue;
      }
      const ear=mesh(head,[
        oval(0,.117,0,.067,.172,.051,fur),oval(0,.13,.039,.039,.134,.02,light)
      ]);
      ear.position.set(.085*s,.352,0);ear.rotation.z=s<0?.39:-.1;
      ears.push(ear);
    }
    if(fox)face.push(oval(0,.118,.218,.088,.071,.106,cream),oval(0,.144,.316,.04,.027,.023,ink));
    else face.push(oval(0,.135,.251,.034,.022,.019,'#b85350'));
    smile(.065,.067,fox?.3:.255);
    if(rabbit)jaw.push(oval(0,-.002,.012,.017,.012,.009,'#fffdf1'));
    jaw.push(oval(0,0,0,.026,.012,.008,ink));
  }
  for(const geo of face){
    const {position:p,color:c}=geo.attributes;
    for(let i=0;i<p.count;i++){
      const shade=.83+.17*smooth(-.04,.092,p.getY(i));
      c.setXYZ(i,c.getX(i)*shade,c.getY(i)*shade,c.getZ(i)*shade);
    }
  }
  mesh(head,face);
  const ex=bear?.122:duck?.115:.105,ez=bear?.228:duck?.199:.188;
  for(const s of sides){
    const x=s*ex,dy=duck?.057:bear?.041:.051,w=bear?.045:duck?.041:.047;
    const pupil=rabbit?.038:duck?.027:.031;
    eyeParts.push(oval(x,0,ez,w,dy,.026,'#fffdf5'),
      oval(x-s*.006,-.003,ez+.014,pupil,dy*.84,.022,'#663529'),
      oval(x-s*.006,0,ez+.026,pupil*.82,dy*.71,.016,'#291c25'),
      oval(x-s*.003,.017,ez+.042,.009,.01,.005,'#fffdf3'));
    if(rabbit){
      stroke(eyeParts,[[x-s*.037,.023,ez+.018],[x,.05,ez+.007],[x+s*.042,.023,ez-.002],[x+s*.058,.041,ez-.012]],.006);
    }
    if(bear)stroke(eyeParts,[[x-s*.039,.013,ez+.021],[x,.04,ez+.009],[x+s*.038,.021,ez-.002]],.007,'#553123');
  }
  // Wrap the sclera, iris and lashes around the cheek together. Reducing
  // their depth keeps the distant eye inside the silhouette in profile.
  for(const geo of eyeParts){
    const p=geo.attributes.position;
    for(let i=0;i<p.count;i++){
      const d=Math.abs(p.getX(i))-ex;
      p.setZ(i,ez+.004+.65*(p.getZ(i)-ez)-d*(bear?.4:.54)-2*d*d);
    }
    geo.computeVertexNormals();
  }
  const eyes=mesh(head,eyeParts),mouth=mesh(head,jaw);
  eyes.position.y=bear?.243:duck?.21:.217;
  mouth.position.set(0,bear?.069:duck?.06:.045,bear?.32:duck?.193:fox?.283:.234);
  actor.name='Camp resident';
  actor.eyeHeight=height*neck+size*eyes.position.y;
  head.name='Camp speaker';
  mouth.name='Speaking mouth';
  const [left,right]=arms;
  const rest=duck?.35:bear?.31:.33;
  left.rotation.z=-rest;right.rotation.z=rest;
  if(reduced)return actor;
  const phase=rabbit?2.1:duck?4.7:id==='mason'?3.2:.3;
  const tempo=rabbit?1.18:duck?1.05:.86;
  let speech=0,attention=0;
  actor.express=(mood,age)=>islandGesture(head,right,mood,age);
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
    if(!duck)mouth.position.y=(bear?.069:.045)-.011*syllable;
    for(let i=0;i<ears.length;i++){
      const twitch=Math.pow(Math.max(0,Math.sin(2.2*u+i*1.6)),9);
      ears[i].rotation.z=(i?-1:1)*((i?.1:.39)+.08*tilt+.17*twitch);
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
function morningPip(){
  const r=PIP2.refs;
  if(!r?.p2Style?.openSmile||r.campLook)return;
  r.campLook=true;
  // Keep the arm and tool anchors in the same rig space.
  pb.scale.y=.74;
  r.hg.scale.setScalar(r.look.head*1.17);
  const ball=(parent,x,y,z,w,h,d,c)=>{
    const g=p2Ball(1,w,h,d,16,10).translate(x,y,z);
    p2Paint(g,p2G(c,y-h,y+h,.9,1.08));
    return p2Mesh(parent,[g],0,null,null,'glaze');
  };
  for(const eye of eyes){
    eye.scale.x=.94;
    ball(eye,0,0,-.012,.051,.046,.039,'#fff9ee');
    eye.position.z+=.006;
  }
  // Broad upturned corners sit flush on the cheek, even in profile.
  const grin=p2Ball(1,.062,.032,.009,24,14);
  const pos=grin.attributes.position;
  for(let i=0;i<pos.count;i++){
    const u=pos.getX(i)/.062,corner=u*u;
    const y=pos.getY(i)-.025+.027*corner;
    pos.setXYZ(i,pos.getX(i),y,pos.getZ(i)+.246+.34*(y+.025)-.008*corner);
  }
  grin.computeVertexNormals();
  p2Paint(grin,p2G('#762434',-.058,.01,.9,1.05));
  p2Mesh(r.hg,[grin],0,null,null,'skin');
  ball(r.hg,0,-.041,.252,.033,.011,.005,'#ff8678');
  // Lift only the warm jacket and skin colours on the camp model.
  for(const root of [r.hg,r.torso,...limbs.filter(l=>l.arm).map(l=>l.g)]){
    for(const child of root.children){
      const c=child.geometry?.attributes.color;
      if(!c)continue;
      for(let i=0;i<c.count;i++){
        const red=c.getX(i),green=c.getY(i),blue=c.getZ(i);
        if(red>.18&&red>green*1.4&&green>blue*1.15)
          c.setXYZ(i,red*1.36,green*1.46,blue*1.27);
      }
      c.needsUpdate=true;
    }
  }
}

function morningListener(outfit){
  if(!outfit||!dressCampPip(outfit))morningPip();
  let weight=0,nod=0,lastBeat=-1;
  return (dt,t,talk,rest,sightline)=>{
    if(reduced)return;
    const blink=morningBlink(t+1.63);
    if(PIP2.refs?.expression)PIP2.refs.expression(blink<.48?1:0);
    else for(const eye of eyes)eye.scale.y=1.17*blink;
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
    r.hg.rotation.x+=.054*breath-.07*glance+(.145+.76*sightline)*weight+(morningOldAttention?.125:.22)*dip;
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
    for(const limb of limbs){
      if(!limb.arm){limb.g.rotation.y=-limb.s*.18;continue;}
      limb.g.rotation.z-=limb.s*.136;
      limb.g.position.x+=.018*shift;
      limb.g.rotation.x=.11*breath-.085*weight+.08*limb.s*shift;
    }
  };
}
