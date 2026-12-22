// First Morning phase 6. A grand piano, a metronome, a tape player and a wide
// screen for the wall. One of them plays at a time, and only after a tap.
const hmLidTilt=.87;
// The piano seen from above. The keys are on the left, the long bass side at
// the back, and the lid opens toward the room.
function hmPianoShape(grow=0){
  const s=new T.Shape(),g=grow;
  s.moveTo(-.34-g,-.62-g);s.lineTo(-.34-g,.62+g);s.lineTo(.72,.62+g);
  s.bezierCurveTo(1.02+g,.62+g,1.08+g,.2,.92+g,.08);
  s.bezierCurveTo(.7+g,-.08-g,.62,-.12-g,.5,-.36-g);
  s.bezierCurveTo(.4+g,-.6-g,.3,-.62-g,.12,-.62-g);
  s.lineTo(-.34-g,-.62-g);
  return s;
}
const hmSlab=(shape,h,bevel=.02)=>new T.ExtrudeGeometry(shape,{depth:h,curveSegments:9,bevelEnabled:bevel>0,bevelThickness:bevel,bevelSize:bevel,bevelSegments:2}).rotateX(-Math.PI/2);
const hmSoundArt={
  piano(add,oval,limb){
    const b=campJoinery(add,'sandedWood'),v=(x,y,z)=>new T.Vector3(x,y,z);
    const coat='#1f706c',dark='#155450',wood='#b9743f',gold='#f0b54f',cream='#fff3d8';
    // Three turned legs in brass shoes, and a lyre for the pedals.
    for(const [x,z] of [[-.2,-.47],[-.2,.47],[.78,-.36]]){
      add(cyl(.085,.055,.54,14).translate(x,.31,z),coat,'satinEnamel');
      add(cyl(.105,.105,.05,14).translate(x,.55,z),gold,'brass');
      add(cyl(.06,.07,.06,12).translate(x,.03,z),gold,'brass');
    }
    for(const s of [-1,1])limb(v(-.12,.1,s*.09),v(-.12,.58,s*.055),.018,.018,gold,'brass');
    b(-.13,.09,0,.12,.05,.27,dark);
    for(const s of [-1,0,1])oval(-.23,.075,s*.075,.07,.016,.024,gold,'brass');
    // A closed case, then a raised rim around the golden soundboard.
    add(hmSlab(hmPianoShape(),.2).translate(0,.58,0),coat,'satinEnamel');
    const rim=hmPianoShape(.012);rim.holes.push(hmPianoShape(-.055));
    add(hmSlab(rim,.13,.012).translate(0,.79,0),coat,'satinEnamel');
    add(hmSlab(hmPianoShape(-.05),.012,0).translate(0,.81,0),wood,'sandedWood');
    add(hmSlab(hmPianoShape(-.018),.018,.006).translate(0,.625,0),gold,'brass');
    for(let i=0;i<11;i++){
      const z=-.5+i*.095,end=z<.02?.86-.14*Math.max(0,-.3-z):.86-(z-.02)*1.02;
      if(end>-.05)limb(v(-.1,.85,z),v(end-.09,.85,z*.96-.012),.0055,.0055,i%2?'#ffe6b0':gold,'brass');
    }
    b(-.13,.85,0,.05,.05,1.1,gold,'brass');
    // The lid, hinged along the back, with a sunrise laid into the wood.
    const lid=g=>g.rotateX(-hmLidTilt).translate(0,.95,-.6);
    const flat=(x,z,r,c)=>add(lid(cyl(r,r,.012,28).translate(x,-.022,z)),c,'sandedWood');
    const top=hmSlab(hmPianoShape(.025),.03,.012);
    add(lid(top.clone().translate(0,0,.62)),coat,'satinEnamel');
    add(lid(hmSlab(hmPianoShape(-.045),.008,0).translate(0,-.022,.62)),'#d8954f','sandedWood');
    for(let i=0;i<9;i++){
      const a=-1.32+i*.33;
      add(lid(box(.045,.012,.17).translate(0,-.027,.35).rotateY(a).translate(.06,0,.36)),i%2?'#fbe2ad':'#ffc84f','sandedWood');
    }
    flat(.06,.36,.215,'#ffc84f');flat(.06,.36,.165,'#ffdc83');
    for(let i=0;i<3;i++)for(let j=0;j<4-i;j++)
      add(lid(new T.TorusGeometry(.105,.02,6,12,Math.PI).rotateX(Math.PI/2).translate(-.18+j*.21+i*.105,-.026,.23-i*.085)),['#4f9f92','#8fd0bf',cream][i],'sandedWood');
    // The same sun on the outside, for a piano that shows its back.
    add(lid(cyl(.19,.19,.012,28).translate(.1,.046,.6)),'#ffc84f','sandedWood');
    add(lid(new T.TorusGeometry(.26,.018,6,30).rotateX(Math.PI/2).translate(.1,.045,.6)),'#fbe2ad','sandedWood');
    limb(v(.44,.9,.28),v(.44,1.62,-.02),.016,.016,gold,'brass');
    // Keys, their bed and two cheeks.
    b(-.45,.665,0,.25,.055,1.22,coat,'satinEnamel');
    for(const s of [-1,1])b(-.44,.73,s*.585,.25,.12,.07,coat,'satinEnamel');
    b(-.325,.79,0,.05,.12,1.1,dark,'satinEnamel');
    b(-.35,.745,0,.02,.03,1.09,'#c5523a','cloth');
    for(let i=0;i<11;i++)b(-.46,.712,(i-5)*.098,.21,.05,.092,cream,'glaze',.012);
    for(const i of [0,1,3,4,5,7,8])b(-.41,.748,(i-4.5)*.098,.12,.034,.05,'#3a2b33','satinEnamel',.01);
    // A desk with one page of music. The notes are only painted dots.
    b(-.235,1.02,0,.03,.24,.62,coat,'satinEnamel');
    b(-.262,1.03,0,.014,.21,.4,cream,'kraftPaper');
    for(let i=0;i<3;i++)b(-.272,1.09-i*.05,0,.006,.008,.34,'#8a6a55','cloth');
    for(let i=0;i<5;i++)oval(-.274,1.085-.05*(i%3),-.13+i*.065,.006,.017,.02,'#c5523a','cloth');
    // The stool stays in place, so Pip always has a seat at the keys.
    add(hmPuff(.4,.1,.62,4,6).translate(-.8,.515,0),'#db5c45','plush');
    b(-.8,.45,0,.37,.06,.58,coat,'satinEnamel');
    for(const x of [-.94,-.66])for(const s of [-1,1])add(cyl(.032,.024,.43,10).translate(x,.215,s*.23),wood,'sandedWood');
    oval(-.8,.565,0,.022,.012,.022,gold,'brass');
  },
  metronome(add,oval){
    const teal='#287f78',b=campJoinery(add,'sandedWood');
    // A slender sea-green house with a pale face, so the dark arm and its coral
    // weight read from across the room.
    const house=(a,c,y,h,inset)=>{
      const g=new T.CylinderGeometry(a*Math.SQRT1_2,c*Math.SQRT1_2,h,4,1).rotateY(Math.PI/4);
      return g.toNonIndexed().translate(0,y+h/2,inset);
    };
    b(0,.035,0,.42,.07,.38,'#7e4428');b(0,.085,0,.4,.05,.36,'#f0b54f','brass');
    const body=house(.2,.38,.1,.62,0);body.computeVertexNormals();add(body,teal,'satinEnamel');
    const face=new T.Shape();
    face.moveTo(-.158,0);face.lineTo(.158,0);face.lineTo(.082,.535);face.lineTo(-.082,.535);
    add(new T.ExtrudeGeometry(face,{depth:.012,bevelEnabled:false}).rotateX(-.144).translate(0,.14,.183),'#fff3d6','satinEnamel');
    for(let i=0;i<4;i++)b(0,.29+i*.085,.176-i*.0124,.13-.018*i,.016,.012,'#e0a94f','brass');
    b(0,.735,0,.25,.045,.25,'#7e4428');oval(0,.79,0,.058,.055,.058,'#f0b54f','brass');
    for(const s of [-1,1])for(const z of [-1,1])oval(s*.17,.012,z*.15,.03,.024,.03,'#5a321f','sandedWood');
  },
  tape(add,oval){
    const b=campJoinery(add,'satinEnamel'),coral='#e4694f',cream='#fff0cf',teal='#2f8f86',gold='#f0b54f';
    const disk=(x,y,r,z,h,c,finish)=>add(cyl(r,r,h,24).rotateX(Math.PI/2).translate(x,y,z),c,finish);
    b(0,.3,0,.8,.46,.27,coral,'satinEnamel',.075);
    b(0,.085,0,.84,.06,.3,'#a7653a','sandedWood');
    b(0,.345,.135,.72,.33,.02,cream,'satinEnamel');
    for(const s of [-1,1]){
      disk(s*.185,.355,.145,.147,.014,'#4b3540','satinEnamel');
      for(const z of [-1,1])oval(s*.34,.03,z*.1,.035,.032,.035,'#5a321f','rubber');
      add(cyl(.02,.02,.16,10).translate(s*.31,.6,0),gold,'brass');
    }
    // The loop of tape runs under a little shell between the reels.
    b(0,.232,.15,.36,.012,.012,'#6b4a3f','leather');
    oval(0,.265,.15,.045,.035,.014,gold,'brass');
    add(cyl(.024,.024,.62,12).rotateZ(Math.PI/2).translate(0,.68,0),teal,'leather');
    // Keys below, in the island's five colours.
    ['#4f9f92','#f6c25a','#e4694f','#8fd0bf','#a7653a'].forEach((c,i)=>b(-.2+i*.1,.152,.147,.076,.045,.045,c,'satinEnamel',.014));
    b(0,.31,-.139,.6,.26,.02,'#b84d38','satinEnamel');
    for(let i=0;i<5;i++)b(0,.22+i*.045,-.152,.48,.014,.01,'#8d3829','satinEnamel');
  },
  reel(add,oval){
    const disk=(r,h,z,c,f='satinEnamel')=>add(cyl(r,r,h,24).rotateX(Math.PI/2).translate(0,0,z),c,f);
    disk(.108,.014,0,'#7a4a35','leather');
    for(let i=0;i<3;i++){
      const a=i*Math.PI*2/3;
      add(cyl(.043,.043,.016,14).rotateX(Math.PI/2).translate(Math.sin(a)*.082,Math.cos(a)*.082,.012),i?'#fff0cf':'#ffc84f','satinEnamel');
      add(box(.034,.1,.014).translate(0,.05,.012).rotateZ(-a),'#fff0cf','satinEnamel');
    }
    disk(.04,.022,.014,'#f0b54f','brass');oval(0,0,.028,.016,.016,.01,'#7e4428','brass');
  },
  mount(add){
    const b=campJoinery(add,'sandedWood');
    b(0,0,-.105,.24,.44,.08,'#5a3527','sandedWood');b(0,0,0,.1,.3,.2,'#f0b54f','brass');
  },
  arm(add,oval){
    add(cyl(.018,.022,.6,8).translate(0,.29,0),'#4b2f2a','satinEnamel');
    oval(0,.41,.008,.092,.068,.036,'#e4573d','satinEnamel');oval(0,0,0,.036,.036,.024,'#f0b54f','brass');
  },
  tv(add,oval){
    const b=campJoinery(add,'sandedWood'),wood='#a7653a',cream='#fff0cf',teal='#2f8f86',gold='#f0b54f';
    b(0,0,.02,1.88,1.06,.2,wood,'sandedWood',.09);
    b(-.17,0,.115,1.4,.86,.03,cream,'satinEnamel');b(-.17,0,.125,1.33,.78,.03,'#4a2c25','sandedWood');
    // The speaker and two knobs share a panel beside the screen.
    b(.715,0,.115,.27,.86,.03,cream,'satinEnamel');
    for(let i=0;i<6;i++)b(.715,.33-i*.066,.132,.19,.034,.016,teal,'cloth');
    for(const y of [-.15,-.31]){add(cyl(.057,.062,.04,18).rotateX(Math.PI/2).translate(.715,y,.145),gold,'satinEnamel');b(.715,y+.018,.169,.012,.045,.01,'#7e4428','satinEnamel');}
    // A small scallop on top.
    for(let i=-2;i<=2;i++){
      const a=i*.42;
      add(hmPuff(.085,.2,.09,2.6,5).translate(0,.1,0).rotateZ(-a).translate(i*.025,.5,.02),i%2?'#ffe3a3':'#f7b84d','satinEnamel');
    }
  }
};
const hmReels=[-.185,.185];
// The moving picture is one shared canvas, because only one screen can be on.
function hmScreen(){
  if(hmScreen.now)return hmScreen.now;
  const c=document.createElement('canvas');c.width=hmClips.width;c.height=hmClips.height;
  const map=new T.CanvasTexture(c);
  map.minFilter=T.LinearFilter;map.generateMipmaps=false;
  return hmScreen.now={g:c.getContext('2d'),map,frame:-1,material:new T.MeshBasicMaterial({map})};
}
// What each playing use does, whichever piece has it. Notes rise from a point on
// the piece: across and along before it is turned, then height and spread.
const hmUses={
  piano:{song:hmPianoTune,hands:true,sings:true,notes:[.2,.35,1.2,.42]},
  beat:{tunes:hmTicks},
  tape:{tunes:hmTapes,sings:true},
  tv:{tunes:hmShows,paint:hmClips.paint},
  wash:{song:hmWashTune,sings:true,notes:[0,.2,1.75,.4]}
};
// What only one piece has: its own moving parts, tunes or picture. Any field of
// hmUses can be given here too, and then goes before it.
// build(craft,mesh) adds parts to the finished model, and may return a new root.
// pose(mesh,score,t) moves them. Without t everything stands still.
const hmActs={
  metronome:{
    build(craft,mesh){
      const arm=craft(hmSoundArt.arm),lean=new T.Group();
      arm.name='arm';lean.position.set(0,.16,.206);lean.rotation.x=-.144;lean.add(arm);mesh.add(lean);
    },
    pose(mesh,score,t){mesh.getObjectByName('arm').rotation.z=t===undefined?0:.44*Math.cos(Math.PI*t/(score.length/2));}
  },
  tape:{
    build(craft,mesh){
      for(const x of hmReels){
        const reel=craft(hmSoundArt.reel);
        reel.name='reel';reel.position.set(x,.355,.16);mesh.add(reel);
      }
    },
    pose(mesh,score,t){for(const m of mesh.children)if(m.name==='reel')m.rotation.z=t===undefined?0:-t*2.2;}
  },
  tv:{
    // On a side wall the set swings out on its arm, so the picture faces the room.
    build(craft,mesh){
      const root=new T.Group(),swing=new T.Group();
      const mount=craft(hmSoundArt.mount);mount.name='mount';
      swing.name='swing';swing.add(mesh);root.add(mount,swing);
      const glass=new T.PlaneGeometry(1.28,.72).translate(-.17,0,.143);
      const blank=new T.Mesh(glass,islandTint('glass',{color:0x35585f})),picture=new T.Mesh(glass,hmScreen().material);
      // A dark screen still shows the light of the window across it.
      const gleam=new T.Shape();
      gleam.moveTo(-.6,.36);gleam.lineTo(-.32,.36);gleam.lineTo(-.68,-.36);gleam.lineTo(-.81,-.36);gleam.lineTo(-.81,-.06);
      const shine=new T.Mesh(new T.ShapeGeometry(gleam).translate(0,0,.145),new T.MeshBasicMaterial({color:0xcfeee6,transparent:true,opacity:.17,depthWrite:false}));
      const halo=new T.Sprite(new T.SpriteMaterial({map:campTextiles().spot,color:0x9fdcff,opacity:.24,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
      // Behind the set, so it lights the wall and never fogs the picture.
      halo.scale.set(3.1,2.1,1);halo.position.set(-.1,0,-.08);
      blank.name=shine.name='blank';picture.name=halo.name='picture';picture.visible=halo.visible=false;
      swing.add(blank,shine,picture,halo);
      return root;
    },
    pose(mesh,score,t){
      for(const m of mesh.getObjectByName('swing').children)
        if(m.name)m.visible=(t!==undefined)===(m.name==='picture');
    }
  }
};
// A shower: glass above the tiles, and water that only runs while it is used.
// The rain is one mesh. It slides down by one gap and starts over, so nothing
// is made or thrown away.
const hmRain={gap:.24,rows:5};
hmActs.shower={
  build(craft,mesh){
    const clear=o=>islandTint('glass',{color:0xc9f0ec,transparent:true,opacity:.2,depthWrite:false,side:T.DoubleSide,...o});
    const pane=(w,h,x,y,z,turn)=>new T.PlaneGeometry(w,h).rotateY(turn).translate(x,y,z);
    const glass=new T.Mesh(hmJoin([pane(1.36,1.2,0,1.16,-.7,0),pane(1.36,1.2,-.7,1.16,0,Math.PI/2),pane(1.36,1.2,.7,1.16,0,Math.PI/2)]),clear());
    const drops=[];
    for(let i=0;i<30;i++){
      const a=i*2.4,r=.066*Math.sqrt(i+.5),shift=hmRain.gap*(i*.618%1);
      for(let j=0;j<hmRain.rows;j++)drops.push(new T.SphereGeometry(.0135,5,3).scale(1,5.4,1).translate(r*Math.sin(a),1.53-shift-j*hmRain.gap,r*Math.cos(a)));
    }
    const water=new T.Mesh(hmJoin(drops),new T.MeshBasicMaterial({color:0xbfeefb,transparent:true,opacity:.9}));
    const splash=[];
    for(let i=0;i<18;i++){const a=i*2.4,r=.14+.024*i;splash.push(new T.SphereGeometry(.028+.011*(i%3),6,4).translate(r*Math.sin(a),.03,r*Math.cos(a)));}
    const foam=new T.Mesh(hmJoin(splash),new T.MeshBasicMaterial({color:0xf2fdff,transparent:true,opacity:.9}));
    // Two slanting gleams on every pane, or the glass could not be seen.
    const gleams=[];
    for(const [turn,x,z] of [[0,0,-.69],[Math.PI/2,-.69,0],[Math.PI/2,.69,0]])for(const [u,w] of [[-.28,.13],[-.09,.05]]){
      const s=new T.Shape();s.moveTo(u,.6);s.lineTo(u+w,.6);s.lineTo(u+w-.34,-.5);s.lineTo(u-.34,-.5);s.lineTo(u,.6);
      gleams.push(new T.ShapeGeometry(s).rotateY(turn).translate(x,1.14,z));
    }
    const gleam=new T.Mesh(hmJoin(gleams),new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.2,depthWrite:false,side:T.DoubleSide}));
    mesh.add(gleam);
    glass.name='glass';water.name='water';foam.name='foam';foam.position.y=.06;mesh.add(glass,water,foam);
    for(let i=0;i<3;i++){
      const steam=new T.Sprite(new T.SpriteMaterial({map:campTextiles().spot,color:0xf4fbff,opacity:.4,transparent:true,depthWrite:false}));
      steam.name='steam';mesh.add(steam);
    }
    this.pose(mesh);
  },
  pose(mesh,score,t){
    const on=t!==undefined,at=on&&!reduced?t:.8;
    let i=0;
    for(const m of mesh.children){
      if(m.name==='water'){m.visible=on;m.position.y=-(at*2.6%hmRain.gap);}
      else if(m.name==='foam'){m.visible=on;m.scale.y=1+.7*Math.abs(Math.sin(at*13));}
      else if(m.name==='steam'){
        const u=(at*.42+i/3)%1;
        m.visible=on;m.position.set(.34*Math.sin(i*2.1+at*.5),.45+1.45*u,.3*Math.cos(i*2.4));
        m.scale.setScalar(.7+.7*u);m.material.opacity=.6*Math.sin(Math.PI*u)*Math.min(1,at*1.2);i++;
      }
    }
  }
};
const hmNotesUp=[0,0,.8,.26];
const hmHow=(o,what)=>hmActs[o.kind]?.[what]??hmUses[hmKinds[o.kind].use]?.[what];
// One geometry out of many small ones that share a material.
function hmJoin(list){
  const flat=list.map(g=>g.index?g.toNonIndexed():g),out=new T.BufferGeometry();
  for(const [name,size] of [['position',3],['normal',3],['uv',2]]){
    const all=new Float32Array(flat.reduce((n,g)=>n+g.attributes[name].array.length,0));
    let at=0;
    for(const g of flat){all.set(g.attributes[name].array,at);at+=g.attributes[name].array.length;}
    out.setAttribute(name,new T.BufferAttribute(all,size));
  }
  return out;
}
function hmSwing(o){
  const swing=o.mesh.getObjectByName('swing'),mount=o.mesh.getObjectByName('mount');
  if(!swing)return;
  const w=hmSwung(o);
  swing.rotation.y=w.a;swing.position.set(w.x,0,w.z);
  // The hinge stays on the wall, at the edge the screen turns on.
  if(mount)mount.position.x=w.edge*.84;
}
// Still, or as it stands t seconds into its tune.
function hmPlayPose(o,score,t){hmActs[o.kind]?.pose?.(o.mesh,score,t);}
// Notes drift up from whatever plays. With the sound off they are grey and
// crossed out, so a silent piece never looks broken.
function hmNotes(){
  const paint=off=>{
    const c=document.createElement('canvas');c.width=c.height=64;
    const g=c.getContext('2d');g.lineCap='round';
    for(const [ink,w] of [['#fffaf0',15],[off?'#8d8a8c':'#e2573d',6]]){
      g.strokeStyle=g.fillStyle=ink;g.lineWidth=w;
      g.beginPath();g.ellipse(24,45,8,6,-.4,0,Math.PI*2);g.fill();g.stroke();
      g.beginPath();g.moveTo(31,44);g.lineTo(31,17);g.quadraticCurveTo(43,19,42,30);g.stroke();
      if(off){g.beginPath();g.moveTo(12,14);g.lineTo(52,54);g.stroke();}
    }
    return new T.CanvasTexture(c);
  };
  const maps=[paint(false),paint(true)],list=[];
  for(let i=0;i<4;i++){
    const s=new T.Sprite(new T.SpriteMaterial({map:maps[0],transparent:true,depthWrite:false}));
    s.visible=false;list.push({s,age:9,x:0,y:0,z:0});
  }
  // Neighbours take turns left and right, so a busy tune never makes a heap.
  const lanes=[-1,.34,-.34,1];
  let next=0;
  return {
    add(scene,x,y,z,off,wide){
      const n=list[next%list.length];
      if(n.age<1.1)return;
      const lane=lanes[next++%lanes.length];
      if(n.s.parent!==scene)scene.add(n.s);
      Object.assign(n,{age:0,x:x+lane*wide,y:y+.05*Math.abs(lane),z,out:lane*wide*.45});n.s.material.map=maps[Number(off)];
    },
    tick(dt){
      for(const n of list){
        if(n.age>1.5){n.s.visible=false;continue;}
        n.age+=dt;
        const u=Math.min(1,n.age/1.4);
        n.s.visible=u<1;n.s.material.opacity=Math.min(1,u*7)*(1-smooth(.6,1,u));
        n.s.position.set(n.x+n.out*u+.035*Math.sin(u*6+n.x*9),n.y+.72*u,n.z);n.s.scale.setScalar(.3+.06*Math.min(1,u*5));
      }
    },
    clear(){for(const n of list){n.age=9;n.s.visible=false;}}
  };
}
// The one player of the house. Nothing runs while it is idle: no timers, no
// scheduled notes and no painting. It is never saved, so a room loads silent.
function hmPlayer(find){
  let now=null,floating;
  const ready=()=>state.sound&&Snd.ctx?.state==='running';
  // Browsers only open the sound from inside a tap or a key press.
  const unlock=()=>{if(state.sound)Snd.init();};
  const kind=()=>now&&hmKind(now.key);
  function stop(key,cut){
    if(!now||key!==undefined&&now.key!==key&&now.under!==key)return;
    const o=find(now.key);
    if(o)hmPlayPose(o);
    now.voices?.stop(cut);now=null;floating?.clear();
  }
  function start(o,step,score){
    stop();unlock();
    now={key:o.key,under:o.on,step,score,clock:0,next:0,seen:0,lap:0,heard:false,at:0,voices:null,hits:[],wait:null,mute:0};
  }
  // Tap through the settings and back to off. Returns the name of the new one.
  function press(o){
    const list=hmHow(o,'tunes');
    const step=now?.key===o.key?now.step+1:0;
    if(step>=list.length){stop();return null;}
    start(o,step,list[step]);
    return list[step].name;
  }
  function voices(){
    if(now.voices&&now.ctx!==Snd.ctx)now.voices=null;
    now.ctx=Snd.ctx;
    return now.voices??=hmVoices(Snd.ctx,Snd.out);
  }
  function hit(note){now.hits.push({note,at:now.clock});if(now.hits.length>6)now.hits.shift();}
  // One key under the child's finger. It answers at once.
  function key(o,i){
    if(now?.key!==o.key)start(o,0,null);else unlock();
    if(ready())voices().play('piano',Snd.ctx.currentTime,hmPianoKeys[i],1.3,1,true);
    else if(state.sound)now.wait=i;
    hit(hmPianoKeys[i]);now.drift=true;now.idle=0;
  }
  function song(o){
    if(now?.key===o.key&&now.score){stop();return false;}
    start(o,0,hmHow(o,'song'));return true;
  }
  function tick(dt,room,shown){
    if(!now)return;
    const o=find(now.key);
    if(!o||document.hidden===true){stop();return;}
    const live=ready();
    // Follow the sound clock while there is one, so the beat never wobbles.
    if(live&&now.heard)now.clock+=Math.max(0,Snd.ctx.currentTime-now.at);else now.clock+=dt;
    now.heard=live;if(live)now.at=Snd.ctx.currentTime;
    now.mute=live?0:now.mute+dt;
    if(live&&now.wait!==null){voices().play('piano',Snd.ctx.currentTime,hmPianoKeys[now.wait],1.3,1,true);now.wait=null;}
    const {score}=now;
    let beat=!!now.drift;
    now.drift=false;
    if(score){
      const time=i=>score.notes[i%score.notes.length].t+score.length*Math.floor(i/score.notes.length);
      const end=score.loop?Infinity:score.notes.length;
      // Reach only a moment ahead. Late notes are dropped, never piled up.
      while(now.next<end&&time(now.next)<now.clock+.2){
        const n=score.notes[now.next%score.notes.length],late=time(now.next)-now.clock;
        if(live&&late>-.06)voices().play(n.voice,Snd.ctx.currentTime+Math.max(0,late),n.note,n.ring,n.loud);
        now.next++;
      }
      while(now.seen<end&&time(now.seen)<=now.clock){
        const n=score.notes[now.seen%score.notes.length];
        if(hmHow(o,'hands'))hit(n.note);
        if(n.loud>=.8&&hmHow(o,'sings'))beat=true;
        now.seen++;
      }
      if(!score.loop&&now.clock>score.length+1){now.score=null;now.idle=0;}
    }else if((now.idle+=dt)>2.4){stop();return;}
    hmPlayPose(o,score,now.clock);
    const paint=hmHow(o,'paint');
    if(paint&&score&&shown&&o.mesh.visible){
      const screen=hmScreen(),frame=Math.floor(now.clock*10);
      if(screen.frame!==frame||screen.score!==score){
        screen.frame=frame;screen.score=score;
        paint(screen.g,now.step,frame/10/score.length);screen.map.needsUpdate=true;
      }
    }
    if(beat&&!reduced&&o.mesh.visible){
      const p=o.mesh.position,[x,z,up,wide]=hmHow(o,'notes')||hmNotesUp,at=hmTurned(o,x,z);
      (floating??=hmNotes()).add(room.scene,at.x,p.y+up,at.z+.1,!live,wide);
    }
    floating?.tick(dt);
  }
  const hide=()=>{if(document.hidden)stop();};
  document.addEventListener('visibilitychange',hide);addEventListener('pagehide',()=>stop(undefined,true));
  return {press,key,song,stop,tick,unlock,get now(){return now;},get kind(){return kind();},
    get playing(){return !!now?.score;},
    // Something is moving without a sound. Say so, and offer the way back.
    get silent(){return !!now&&(!state.sound||now.mute>.7);}};
}
// Pip's mittens on the keys. The left one takes the two low notes and the
// accompaniment, the right one the rest, and each lifts between notes.
function hmPlayingHands(player){
  const at=new T.Vector3(),rest=new T.Vector3(),sides={};
  const low=hmPianoKeys.map(hmHz)[1]+1;
  return {reach(l,k,dt){
    const side=-l.s,left=side>0,h=sides[side]??={x:0,press:9};
    let hit=null;
    // The left of a figure that looks along +z is at +x.
    for(const n of player.now?.hits||[])if(hmHz(n.note)<low===left)hit=n;
    if(hit&&hit!==h.last){h.last=hit;h.press=0;h.to=(left?-1:1)*(.07+.045*(Math.round(hmHz(hit.note))%4));}
    if(!player.now){h.last=null;h.to=undefined;}
    h.press+=dt;h.x+=((h.to??(left?-.13:.13))-h.x)*Math.min(1,dt*16);
    const down=h.press<.3?Math.sin(Math.PI*Math.min(1,h.press/.3)):0;
    const {x,y,z}=l.g.position,sx=.9,sy=.74,sz=.88;
    rest.set(x+side*.07,y-.36,z+.05);
    // Keys lie .3 in front of the hips and .77 above the floor.
    at.set(-h.x/sx,(.795-.035*down+(player.playing||player.now?.02:0))/sy,.315/sz);
    at.lerp(rest,1-k);
    const reach=at.sub(l.g.position).length();
    at.multiplyScalar(Math.min(1,.352/reach)).add(l.g.position);
    morningHands.reach(l,at);
  }};
}
// Both mittens up beside the hair, rubbing in small circles.
function hmLather(l,k,t){
  const at=hmLather.at??=new T.Vector3(),{x,y,z}=l.g.position,out=-l.s,a=t*8.5+l.s*.8;
  at.set(x+out*(.02+.13*k+.025*Math.cos(a)*k),y-.36+(.62+.04*Math.sin(a))*k,z+.05+.13*k);
  const reach=at.sub(l.g.position).length();
  at.multiplyScalar(Math.min(1,.352/reach)).add(l.g.position);
  morningHands.reach(l,at);
}
