// First Morning phase 6. Soft furniture for resting, built in code. Each piece
// is one merged draw. A turn of 0 faces the open front of the room.

// A stuffed cushion. Low powers give a round pillow, high ones a firm block.
function hmPuff(w,h,d,power=4,n=6){
  const g=new T.BoxGeometry(2,2,2,n,Math.max(2,n-2),n),p=g.attributes.position;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    const k=Math.pow(Math.abs(x)**power+Math.abs(y)**power+Math.abs(z)**power,-1/power)/2;
    p.setXYZ(i,x*k*w,y*k*h,z*k*d);
  }
  return g;
}
// A board with a rounded top, standing on the floor and facing the front.
function hmArch(w,h,rise,depth){
  const s=new T.Shape();
  s.moveTo(-w/2,0);s.lineTo(w/2,0);s.lineTo(w/2,h-rise);
  s.bezierCurveTo(w/2,h-rise*.25,w*.29,h,0,h);
  s.bezierCurveTo(-w*.29,h,-w/2,h-rise*.25,-w/2,h-rise);
  return new T.ExtrudeGeometry(s,{depth,curveSegments:9,bevelEnabled:true,bevelThickness:.022,bevelSize:.022,bevelSegments:2}).translate(0,0,-depth/2);
}
function hmSplitLeaf(size){
  const half=[[.19,-.09],[.42,.02],[.53,.25],[.21,.31],[.53,.43],[.46,.61],[.17,.54],[.39,.74],[.27,.87],[.11,.74],[.13,.96]];
  const s=new T.Shape();
  s.moveTo(0,.05);
  for(const [x,y] of half)s.lineTo(x,y);
  s.lineTo(0,1.07);
  for(const [x,y] of half.slice().reverse())s.lineTo(-x,y);
  const g=new T.ExtrudeGeometry(s,{depth:.02,bevelEnabled:false}),p=g.attributes.position;
  // Fold along the rib and let the tip hang.
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i);
    p.setZ(i,p.getZ(i)+.34*Math.abs(x)-.42*y*y);
  }
  return g.scale(size,size,size);
}
const hmRestArt={
  quilt(add,oval,limb){
    const b=campJoinery(add,'sandedWood'),wood='#a7653a',light='#d69755',cream='#fff0cf';
    for(const x of [-.93,.93]){
      b(x,.27,.02,.12,.2,1.98,wood);
      for(const z of [-.93,.97])b(x,.15,z,.17,.3,.17,'#7e4428');
    }
    // A sun coming up over the sea is carved into both sides of the headboard,
    // so a bed that stands out in the room looks finished from behind too.
    add(hmArch(2.06,1.14,.42,.06).translate(0,.03,-1),wood,'sandedWood');
    for(const [z,to] of [[-.95,-.915],[-1.045,-1.07]]){
      add(hmArch(1.82,.98,.36,.01).translate(0,.06,z),light,'sandedWood');
      add(new T.CylinderGeometry(.2,.2,.05,24,1,false,Math.PI/2,Math.PI).rotateX(Math.PI/2).translate(0,.79,to),'#ffc84f','sandedWood');
      for(const x of [-.54,-.18,.18,.54])add(new T.TorusGeometry(.18,.027,6,12,Math.PI).translate(x,.75,to),'#fbe2ad','sandedWood');
    }
    // Pillows hide the rest in front. Behind, the sea goes on down to the floor.
    for(let row=0;row<2;row++)for(let i=0;i<4+row;i++)
      add(new T.TorusGeometry(.18,.024,6,10,Math.PI).translate((i-1.5-row/2)*.36,.5-row*.25,-1.07),'#fbe2ad','sandedWood');
    // The foot is low, with the quilt folded over it.
    add(hmArch(2.02,.35,.09,.05).translate(0,.03,1),wood,'sandedWood');
    add(hmArch(1.78,.22,.06,.01).translate(0,.07,1.045),light,'sandedWood');
    for(let i=0;i<5;i++)add(new T.TorusGeometry(.13,.02,6,10,Math.PI).translate((i-2)*.34,.12,1.07),'#fbe2ad','sandedWood');
    add(hmPuff(1.84,.3,1.96,9,8).translate(0,.42,0),cream,'cloth');
    // Patches are padded one by one, so the seams catch the light.
    const dyes=['#e4694f','#f6c25a','#fff0cf','#4f9f92','#ef9d86'],w=.392,d=.36;
    for(let i=0;i<5;i++)for(let j=0;j<4;j++)
      add(hmPuff(w+.014,.17,d+.014,5,4).translate((i-2)*w,.565,-.235+j*d),dyes[(i*2+j)%5],'cloth');
    // The quilt hangs over both long sides.
    for(const s of [-1,1])for(let j=0;j<4;j++)
      add(hmPuff(.1,.29,d+.012,4,4).translate(s*.985,.47,-.235+j*d),dyes[(j*2+(s>0?1:3))%5],'cloth');
    for(let i=0;i<5;i++)add(hmPuff(w+.012,.25,.1,4,4).translate((i-2)*w,.5,1.035),dyes[(i*2+4)%5],'cloth');
    add(hmPuff(2.04,.17,.24,3,6).translate(0,.6,-.45),cream,'cloth');
    for(const s of [-1,1]){
      add(hmPuff(.86,.27,.5,2.9,7).rotateX(.2).translate(s*.46,.655,-.72),'#fff9e8','cloth');
      add(hmPuff(.87,.055,.085,3,5).rotateX(.2).translate(s*.46,.655,-.47),s<0?'#4f9f92':'#e4694f','cloth');
    }
  },
  sofa(add,oval,limb){
    const b=campJoinery(add,'sandedWood'),wood='#9a5631',teal='#2f918b',pale='#55b0a4',cream='#ffe9bd';
    b(0,.24,-.02,1.98,.13,.84,wood);
    for(const x of [-.86,.86])for(const z of [-.33,.33])
      add(cyl(.062,.04,.2,12).translate(x,.1,z),'#7e4428','sandedWood');
    // Two shells side by side. Their ribs fan out from the seat. A padded
    // corner with a pearl closes the gap where they meet.
    b(0,.4,-.4,1.9,.24,.07,wood);
    add(hmPuff(.46,.56,.2,2.4,6).translate(0,.62,-.34),'#26766f','plush');
    oval(0,.73,-.2,.066,.066,.05,'#fff3d8','glaze');
    for(const s of [-1,1]){
      for(let i=-2;i<=2;i++){
        const a=i*.33,l=.66-.045*Math.abs(i);
        add(hmPuff(.25,l,.23,2.6,6).translate(0,l*.5,0).rotateZ(-a).rotateX(-.13)
          .translate(s*.475+i*.055,.42,-.27+.02*Math.abs(i)),i%2?pale:teal,'plush');
      }
      // From behind it is a wooden shell with carved ribs.
      add(hmArch(.9,.62,.42,.03).rotateX(-.1).translate(s*.475,.36,-.41),wood,'sandedWood');
      for(let i=-2;i<=2;i++){
        const a=i*.36,l=.5-.05*Math.abs(i);
        add(hmPuff(.09,l,.04,2.6,4).translate(0,l*.5,0).rotateZ(-a).rotateX(-.1).translate(s*.475+i*.045,.42,-.45),'#d08a4e','sandedWood');
      }
      add(hmPuff(.94,.27,.76,4.2,7).translate(s*.475,.44,.09),teal,'plush');
      add(hmPuff(.93,.04,.77,6,6).translate(s*.475,.4,.095),cream,'cloth');
      // Rolled arms with a wooden button at the end.
      add(hmPuff(.24,.5,.82,3.6,6).translate(s*.99,.44,.03),teal,'plush');
      add(cyl(.066,.066,.03,16).rotateX(Math.PI/2).translate(s*.99,.555,.43),'#e4a95a','sandedWood');
    }
  },
  monstera(add,oval,limb){
    const {disk}=houseKit(add,oval),v=(x,y,z)=>new T.Vector3(x,y,z);
    for(let i=0;i<3;i++)oval(.17*Math.cos(i*2.1+.5),.035,.17*Math.sin(i*2.1+.5),.055,.045,.055,'#8a4c2c','sandedWood');
    add(cyl(.27,.19,.34,20).translate(0,.22,0),'#fff0d0','glaze');
    add(cyl(.256,.237,.1,20).translate(0,.24,0).scale(1.02,1,1.02),'#e4694f','glaze');
    add(new T.TorusGeometry(.262,.03,8,24).rotateX(Math.PI/2).translate(0,.39,0),'#fff0d0','glaze');
    disk(0,.385,0,.24,.03,'#5c3a28','clay');
    // Leaves lean out all around. The front ones hang lower.
    [[.2,.87,.42,.44],[1.45,.72,.4,.4],[2.5,.98,.36,.43],[3.6,1.06,.24,.4],[4.7,.82,.41,.42],[5.65,.66,.42,.39],[.95,1.16,.1,.4]].forEach(([a,h,r,size],i)=>{
      const x=Math.sin(a)*r*.62,z=Math.cos(a)*r*.62,start=add.beginPlant?.();
      limb(v(x*.12,.37,z*.12),v(x*.62,h*.74,z*.62),.02,.016,'#5b8a3e','leaf');
      limb(v(x*.62,h*.74,z*.62),v(x,h,z),.016,.013,'#5b8a3e','leaf');
      add(hmSplitLeaf(size).rotateX(.92).rotateY(a).translate(x,h,z),['#3f8b4d','#5aa552','#2f7646'][i%3],'leaf');
      add.endPlant?.(start);
    });
  },
  bookcase(add,oval){
    const b=campJoinery(add,'sandedWood'),wood='#a7653a',light='#d69755',cream='#fff0cf',gold='#f0b54f';
    const dyes=['#e4694f','#f6c25a','#4f9f92',cream,'#5a8fb0','#ef9d86'];
    for(const x of [-.94,.94])for(const z of [-.14,.2])oval(x,.05,z,.075,.055,.075,'#7e4428','sandedWood');
    b(0,.12,.02,2.1,.09,.5,wood);
    // A sea-green back rises to a wave between two sturdy ends.
    add(hmArch(1.96,1.3,.2,.04).translate(0,.13,-.2),wood,'sandedWood');
    b(0,.63,-.165,1.86,.94,.03,'#2f8f86','satinEnamel');
    // Behind, the sea is carved from the crest down to the floor.
    add(hmArch(1.74,1.12,.17,.01).translate(0,.2,-.24),light,'sandedWood');
    for(let row=0;row<3;row++)for(let i=0;i<4+row%2;i++)
      add(new T.TorusGeometry(.17,.024,6,10,Math.PI).translate((i-1.5-row%2/2)*.37,.88-row*.25,-.262),'#fbe2ad','sandedWood');
    for(const x of [-.99,.99]){
      b(x,.64,.01,.09,1.02,.46,wood);oval(x,1.17,.01,.075,.06,.075,gold,'brass');
    }
    b(0,.63,.01,.06,.94,.42,wood);
    for(const y of [.63,1.13])b(0,y,.02,1.98,.065,.47,light);
    // A scallop is carved into the crest.
    for(let i=-2;i<=2;i++)
      add(hmPuff(.09,.21,.07,2.6,5).translate(0,.09,0).rotateZ(-i*.46).translate(i*.02,1.19,-.15),i%2?'#ffe3a3':'#f7b84d','satinEnamel');
    const book=(x,y,w,h,c,lean=0)=>{
      const place=g=>g.rotateZ(lean).translate(x,y,.03);
      add(place(hmPuff(w,h,.27,9,3).translate(0,h/2,0)),c,'leather');
      add(place(box(w*1.03,.022,.24).translate(0,h*.78,.022)),c===cream?'#e4694f':cream,'cloth');
    };
    // Rows of books leave room for something found on the beach.
    const row=(x,y,sizes,shift)=>sizes.forEach(([w,h],i)=>{book(x+w/2,y,w,h,dyes[(i*2+shift+(i>2?1:0))%6]);x+=w+.008;});
    row(-.92,.665,[[.1,.36],[.085,.31],[.12,.38],[.09,.33]],0);book(-.415,.67,.08,.33,'#e4694f',.2);
    row(.42,.665,[[.11,.34],[.09,.38],[.12,.32],[.09,.36]],3);
    row(-.42,.17,[[.12,.36],[.09,.32],[.1,.38]],5);
    row(.06,.17,[[.1,.33],[.13,.37],[.09,.35],[.1,.3]],2);book(.565,.175,.08,.32,'#f6c25a',.2);
    const scallop=(x,y,size,c)=>{
      for(let i=-3;i<=3;i++)add(hmPuff(.07,.26-.012*i*i,.08,2.4,4).translate(0,.12,0).rotateZ(-i*.33).scale(size,size,size).rotateX(-.16).translate(x,y,.08),i%2?cream:c,'glaze');
      oval(x,y+.02,.09,.06*size,.03,.05,c,'glaze');
    };
    scallop(.215,.67,1.15,'#ef9d86');scallop(-.7,.175,1.3,'#f6c25a');
    // A spiral shell and a small starfish.
    for(let i=0;i<5;i++)oval(.72+i*.045,.235+i*.012,.09,.05,.085-.014*i,.08-.013*i,i%2?cream:'#e8925a','glaze');
    oval(-.13,.73,.1,.035,.035,.03,'#e4694f','glaze');
    for(let i=0;i<5;i++)add(hmPuff(.05,.11,.04,2.4,4).translate(0,.045,0).rotateZ(i*Math.PI*.4).translate(-.13,.73,.1),'#e4694f','glaze');
    // On top, a lying pile and one more shell.
    [[.44,'#5a8fb0'],[.38,cream],[.32,'#e4694f']].forEach(([w,c],i)=>add(hmPuff(w,.062,.27,9,3).rotateY(.1*(i-1)).translate(-.55,1.195+i*.063,.05),c,'leather'));
    for(let i=0;i<5;i++)oval(.5+i*.05,1.225+i*.012,.08,.055,.062-.01*i,.075-.012*i,i%2?cream:'#ef9d86','glaze');
  },
  ember(add,oval){
    const {disk}=houseKit(add,oval),v=(a,r,y)=>[r*Math.sin(a),y,r*Math.cos(a)];
    // A wide glazed bowl on three stones, with a wave running round it.
    for(let i=0;i<3;i++){const [x,y,z]=v((i+.5)*2.094,.44,.09);add(hmPuff(.3,.2,.3,3,5).rotateY((i+.5)*2.094).translate(x,y,z),'#8d8791','stone');}
    add(new T.LatheGeometry([[0,.12],[.34,.13],[.56,.24],[.69,.42],[.71,.5],[.66,.52],[.62,.46],[.5,.37],[0,.33]].map(p=>new T.Vector2(...p)),36),'#2f8f86','glaze');
    add(new T.TorusGeometry(.685,.045,8,40).rotateX(Math.PI/2).translate(0,.505,0),'#fff0cf','glaze');
    for(let i=0;i<14;i++){const a=i*Math.PI/7;add(new T.TorusGeometry(.1,.02,6,10,Math.PI).rotateX(.62).translate(0,.3,.632).rotateY(a),'#fff0cf','glaze');}
    for(let i=0;i<7;i++){const a=i*Math.PI/3.5;add(hmPuff(.09,.05,.09,2.4,4).translate(0,.225,.575).rotateY(a),'#f6c25a','glaze');}
    disk(0,.38,0,.53,.06,'#4a3a3c','clay');
    // Beach stones keep the coals in, and two logs lean across.
    for(let i=0;i<9;i++){const [x,y,z]=v(i*.698+.2,.5,.44);oval(x,y,z,.105,.07+.01*(i%3),.095,['#a7a0a2','#8d8791','#c3b8ae'][i%3],'stone');}
    for(let i=0;i<14;i++){const [x,y,z]=v(i*2.4,.11+.022*i,.44+.02*(i%3));oval(x,y,z,.085,.06,.08,i%3?'#7a3a2a':'#b4502c','ore');}
    for(const [a,z] of [[.5,.07],[-.6,-.07]]){
      add(cyl(.062,.07,.66,10).rotateZ(Math.PI/2-.12).rotateY(a).translate(0,.52,z),'#8a5130','bark');
      for(const s of [-1,1])add(cyl(.05,.05,.012,10).rotateZ(Math.PI/2-.12).translate(s*.33,s*.04,0).rotateY(a).translate(0,.52,z),'#efc48b','sandedWood');
    }
  },
  hearth(add,oval){
    const b=campJoinery(add,'sandedWood'),teal='#2f8f86',pale='#5cb3a6',cream='#fff0cf',gold='#f0b54f',wood='#a7653a';
    // A broad stone step, a glazed body and an arch for the fire.
    b(0,.055,.02,2.14,.11,1.04,'#b9aea6','stone');
    // The arch is cut from the outline and opens on to the step.
    const front=new T.Shape();
    front.moveTo(-.97,0);front.lineTo(-.5,0);front.lineTo(-.5,.38);front.absarc(0,.38,.5,Math.PI,0,true);front.lineTo(.5,0);
    front.lineTo(.97,0);front.lineTo(.97,.98);front.lineTo(-.97,.98);front.lineTo(-.97,0);
    add(new T.ExtrudeGeometry(front,{depth:.7,bevelEnabled:false,curveSegments:14}).translate(0,.11,-.4),teal,'glaze');
    add(box(1.94,.98,.06).translate(0,.6,-.43),teal,'glaze');
    add(box(1.02,.9,.03).translate(0,.55,-.385),'#4a3330','clay');
    add(box(1,.02,.66).translate(0,.12,-.05),'#4a3330','clay');
    // Glazed tiles, cream and pale, set by hand all round the arch.
    const tile=(x,y,c,turn=0,size=.2)=>add(hmPuff(size,size,.05,8,3).rotateZ(turn).translate(x,y,.31),c,'glaze');
    for(const s of [-1,1]){
      for(let i=0;i<4;i++){tile(s*.86,.22+i*.215,i%2?cream:pale);if(i<3)tile(s*.645,.22+i*.215,i%2?pale:cream);}
      for(const x of [.645,.44])tile(s*x,.905,x>.5?pale:cream,0,.165);
      for(let i=0;i<4;i++)for(const z of [-.27,-.05,.17])add(hmPuff(.05,.2,.2,8,3).translate(s*.975,.22+i*.215,z),(i+(z>0))%2?cream:pale,'glaze');
      b(s*.53,.13,.34,.12,.06,.1,gold,'brass');
    }
    // A brass arch and a rising sun above it.
    add(new T.TorusGeometry(.515,.035,8,28,Math.PI).translate(0,.49,.315),gold,'brass');
    for(const s of [-1,1])add(cyl(.035,.035,.38,10).translate(s*.515,.3,.315),gold,'brass');
    for(let i=-2;i<=2;i++)add(hmPuff(.055,.13,.045,2.6,4).translate(0,.63,0).rotateZ(-i*.27).translate(0,.4,.325),i%2?cream:'#ffc84f','glaze');
    // The mantel holds what the child has found.
    b(0,1.05,-.03,2.04,.07,.84,'#c98650');b(0,1.13,-.03,2.16,.1,.94,wood);
    for(let i=0;i<7;i++)add(new T.TorusGeometry(.1,.02,6,10,Math.PI).translate((i-3)*.27,1.095,.455),'#fbe2ad','sandedWood');
    // From behind the sea goes on in carved wood.
    b(0,.6,-.475,1.84,.86,.04,'#d69755');
    for(let row=0;row<3;row++)for(let i=0;i<4+row%2;i++)
      add(new T.TorusGeometry(.17,.024,6,10,Math.PI).translate((i-1.5-row%2/2)*.37,.79-row*.25,-.5),'#fbe2ad','sandedWood');
    for(let i=0;i<12;i++)oval(.36*Math.sin(i*2.4)*(.4+.05*i),.17+.012*(i%3),.02+.24*Math.cos(i*2.4)*(.4+.05*i),.075,.05,.07,i%3?'#7a3a2a':'#b4502c','ore');
    for(const [a,z,y] of [[.22,.12,.23],[-.3,-.02,.25]]){
      add(cyl(.065,.07,.72,10).rotateZ(Math.PI/2).rotateY(a).translate(0,y,z),'#8a5130','bark');
      for(const s of [-1,1])add(cyl(.05,.05,.012,10).rotateZ(Math.PI/2).translate(s*.363,0,0).rotateY(a).translate(0,y,z),'#efc48b','sandedWood');
    }
  },
  chandelier(add,oval,limb){
    const v=(x,y,z)=>new T.Vector3(x,y,z),gold='#f0b54f',cream='#fff0cf',teal='#20897c',R=.86;
    // A ship's wheel hung on four ropes, with a lantern on every spoke.
    add(cyl(.11,.11,.05,24).translate(0,.69,0),'#264d4d','satinEnamel');
    oval(0,.6,0,.05,.05,.05,gold,'brass');
    for(let i=0;i<4;i++){const a=(i+.5)*Math.PI/2;limb(v(0,.59,0),v(R*Math.sin(a),.2,R*Math.cos(a)),.014,.014,'#c08a55','rope');}
    add(new T.TorusGeometry(R,.05,8,48).rotateX(Math.PI/2).translate(0,.17,0),'#a7653a','sandedWood');
    add(new T.TorusGeometry(R,.018,6,48).rotateX(Math.PI/2).translate(0,.222,0),gold,'brass');
    oval(0,.17,0,.13,.075,.13,teal,'satinEnamel');oval(0,.245,0,.06,.045,.06,gold,'brass');
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4,s=Math.sin(a),c=Math.cos(a);
      limb(v(s*.1,.17,c*.1),v(s*R,.17,c*R),.024,.024,'#c98650','sandedWood');
      if(i%2)oval(s*(R+.07),.17,c*(R+.07),.05,.045,.05,gold,'brass');
    }
    for(let i=0;i<8;i++){
      const a=(i+.5)*Math.PI/4,x=R*Math.sin(a),z=R*Math.cos(a);
      add(cyl(.105,.055,.08,14).translate(x,.255,z),teal,'satinEnamel');
      add(new T.TorusGeometry(.103,.014,6,16).rotateX(Math.PI/2).translate(x,.296,z),gold,'brass');
      oval(x,.385,z,.105,.118,.105,'#a37a3c','glass');oval(x,.507,z,.026,.03,.026,gold,'brass');
    }
  },
  cafe(add,oval,limb){
    const v=(x,y,z)=>new T.Vector3(x,y,z),wood='#a7653a',gold='#f0b54f',cream='#fff0cf',teal='#2f8f86';
    const disk=(r,h,y,c,f)=>add(cyl(r,r,h,48).translate(0,y,0),c,f);
    // Three bentwood legs sweep out from a turned column.
    add(new T.LatheGeometry([[0,.06],[.1,.07],[.13,.14],[.075,.22],[.06,.36],[.1,.47],[.21,.55],[.22,.57],[0,.57]].map(p=>new T.Vector2(...p)),20),teal,'satinEnamel');
    add(new T.TorusGeometry(.105,.022,8,24).rotateX(Math.PI/2).translate(0,.14,0),gold,'brass');
    for(let i=0;i<4;i++){
      const a=(i+.5)*Math.PI/2,s=Math.sin(a),c=Math.cos(a);
      limb(v(s*.05,.2,c*.05),v(s*.34,.15,c*.34),.05,.045,wood,'sandedWood');
      limb(v(s*.34,.15,c*.34),v(s*.58,.045,c*.58),.045,.035,wood,'sandedWood');
      oval(s*.59,.035,c*.59,.06,.035,.06,gold,'brass');
    }
    // A round top with a compass rose laid in glazed tile, flat for the cups.
    disk(.95,.05,.6,wood,'sandedWood');disk(.915,.03,.635,cream,'glaze');
    add(new T.TorusGeometry(.93,.026,8,56).rotateX(Math.PI/2).translate(0,.634,0),gold,'brass');
    add(new T.RingGeometry(.73,.8,56).rotateX(-Math.PI/2).translate(0,.6535,0),teal,'glaze');
    const point=(r,w,turn,c,y)=>{
      const s=new T.Shape();s.moveTo(0,r);s.lineTo(w,0);s.lineTo(-w,0);s.lineTo(0,r);
      add(new T.ShapeGeometry(s).rotateX(-Math.PI/2).rotateY(turn).translate(0,y,0),c,'glaze');
    };
    for(let i=0;i<4;i++)point(.44,.13,(i+.5)*Math.PI/2,'#8fd0bf',.6525);
    for(let i=0;i<4;i++)point(.66,.15,i*Math.PI/2,i%2?'#f6c25a':'#e4694f',.6545);
    add(new T.CircleGeometry(.12,24).rotateX(-Math.PI/2).translate(0,.6565,0),cream,'glaze');
    // Scallops hang under the rim all the way round.
    for(let i=0;i<20;i++){const a=i*Math.PI/10;add(new T.TorusGeometry(.12,.02,6,10,Math.PI).rotateX(Math.PI).translate(0,.585,.93).rotateY(a),'#fbe2ad','sandedWood');}
  },
  island(add,oval){
    const b=campJoinery(add,'sandedWood'),teal='#2f8f86',pale='#5cb3a6',cream='#fff0cf',gold='#f0b54f',wood='#a7653a',light='#d69755';
    // A painted cupboard on a wooden plinth.
    b(0,.05,0,1.56,.1,1.5,'#7e4428');b(0,.43,0,1.68,.68,1.62,teal,'satinEnamel',.05);
    for(const x of [-1,1])for(const z of [-1,1])add(cyl(.06,.06,.66,14).translate(x*.83,.43,z*.8),wood,'sandedWood');
    // Front: two doors with shells for handles, and an oven door between them.
    for(const s of [-1,1]){
      b(s*.55,.42,.82,.42,.54,.03,pale,'satinEnamel');b(s*.55,.42,.836,.3,.42,.02,cream,'satinEnamel');
      for(let i=-1;i<=1;i++)add(hmPuff(.05,.11,.035,2.6,4).translate(0,.04,0).rotateZ(-i*.5).translate(s*.41,.42,.858),gold,'brass');
    }
    b(0,.4,.83,.56,.5,.04,cream,'satinEnamel');b(0,.37,.852,.42,.27,.02,'#4a2c25','satinEnamel');
    add(hmPuff(.32,.12,.02,4,4).translate(0,.335,.866),'#e4694f','satinEnamel');add(hmPuff(.2,.07,.02,3,4).translate(0,.32,.876),'#ffc84f','satinEnamel');
    add(cyl(.018,.018,.42,10).rotateZ(Math.PI/2).translate(0,.555,.89),gold,'brass');
    for(const x of [-.17,0,.17])add(cyl(.032,.036,.03,14).rotateX(Math.PI/2).translate(x,.61,.86),x?teal:'#e4694f','satinEnamel');
    // Back: the sea in carved wood.
    b(0,.43,-.82,1.36,.54,.03,light);
    for(let row=0;row<3;row++)for(let i=0;i<4-row%2;i++)
      add(new T.TorusGeometry(.15,.022,6,10,Math.PI).translate((i-1.5+row%2/2)*.32,.55-row*.17,-.842),'#fbe2ad','sandedWood');
    // Open shelves with bowls on both ends.
    for(const s of [-1,1]){
      b(s*.835,.43,0,.03,.56,1.24,'#1d5f59','satinEnamel');b(s*.86,.4,0,.1,.035,1.24,light);b(s*.86,.16,0,.1,.035,1.24,light);
      for(let i=0;i<4;i++){
        const z=(i-1.5)*.29,c=['#e4694f',cream,'#f6c25a','#8fd0bf'][(i+(s>0?1:0))%4];
        add(new T.LatheGeometry([[0,0],[.05,.005],[.095,.09],[.085,.09],[0,.02]].map(p=>new T.Vector2(...p)),14).scale(.55,1,1).translate(s*.875,.418,z),c,'glaze');
        add(cyl(.05,.045,.13,12).scale(.8,1,1).translate(s*.875,.243,z),['#8fd0bf','#e4694f',cream,'#f6c25a'][i],'glaze');
      }
    }
    // A thick stone top. Its middle strip is for cooking, the corners stay free.
    b(0,.805,0,1.98,.11,1.9,'#efe6d6','satinEnamel',.04);b(0,.75,0,1.86,.03,1.78,gold,'brass');
    for(let i=0;i<46;i++){const x=.93*Math.sin(i*7.13),z=.88*Math.sin(i*4.57+1);oval(x,.8605,z,.026+.012*(i%3),.003,.02,['#c98f78','#7fb5a8','#d9b56a'][i%3],'glaze');}
    for(const x of [-.62,-.3]){add(cyl(.125,.125,.012,24).translate(x,.866,0),'#4b3540','satinEnamel');for(const r of [.05,.095])add(new T.TorusGeometry(r,.009,6,22).rotateX(Math.PI/2).translate(x,.874,0),gold,'brass');}
    b(.42,.877,0,.62,.035,.32,'#c98650');add(new T.TorusGeometry(.035,.012,6,14).rotateX(Math.PI/2).translate(.78,.877,0),'#c98650','sandedWood');
    add(hmPuff(.28,.13,.15,2.6,7).translate(.32,.945,0),'#d98f45','leather');
    for(let i=-1;i<=1;i++)add(hmPuff(.03,.02,.12,3,3).rotateY(.5).translate(.32+i*.07,1.004,0),'#fbe2ad','leather');
    for(const [x,z] of [[.56,.05],[.64,-.05]])oval(x,.935,z,.05,.042,.042,'#ffc84f','leather');
  },
  shower(add,oval,limb){
    const b=campJoinery(add,'satinEnamel'),v=(x,y,z)=>new T.Vector3(x,y,z),teal='#2f8f86',pale='#8fd0bf',cream='#fff0cf',gold='#f0b54f',coral='#e4694f';
    // A glazed tray with a low lip to step over, and a drain like a sand dollar.
    b(0,.028,0,1.56,.056,1.56,teal,'glaze',.02);
    for(let i=0;i<5;i++)for(let j=0;j<5;j++)add(hmPuff(.265,.03,.265,8,2).translate((i-2)*.275,.05,(j-2)*.275),(i+j)%2?cream:pale,'glaze');
    for(const [x,z,w,d] of [[0,.73,1.5,.08],[0,-.72,1.5,.1],[-.72,0,.1,1.5],[.72,0,.1,1.5]])b(x,.075,z,w,.09,d,teal,'glaze',.03);
    add(cyl(.09,.09,.012,20).translate(0,.068,0),gold,'satinEnamel');
    for(let i=0;i<5;i++){const a=i*Math.PI/2.5;add(cyl(.013,.013,.004,8).translate(.05*Math.sin(a),.075,.05*Math.cos(a)),'#4b3540','satinEnamel');}
    // Tiles up to Pip's knees on three sides, glass above them.
    for(const [turn,out] of [[0,-.71],[Math.PI/2,-.71],[-Math.PI/2,-.71]]){
      const put=g=>g.rotateY(turn);
      add(put(box(1.44,.44,.06).translate(0,.32,out)),teal,'glaze');
      for(let i=0;i<5;i++)for(let j=0;j<2;j++)for(const s of [-1,1])add(put(hmPuff(.255,.19,.035,8,2).translate((i-2)*.275,.22+j*.205,out+s*.032)),(i+j)%2?cream:pale,'glaze');
      add(put(box(1.46,.05,.1).translate(0,.545,out)),gold,'satinEnamel');
      add(put(cyl(.022,.022,1.44,10).rotateZ(Math.PI/2).translate(0,1.77,out)),gold,'satinEnamel');
    }
    for(const x of [-.71,.71])for(const z of [-.71,.71]){add(cyl(.036,.036,1.74,12).translate(x,.93,z),gold,'satinEnamel');oval(x,1.82,z,.05,.05,.05,cream,'glaze');}
    add(cyl(.026,.026,1.44,10).rotateZ(Math.PI/2).translate(0,1.77,.71),gold,'satinEnamel');
    // The curtain is drawn aside: striped folds on both sides of the opening.
    for(const s of [-1,1])for(let i=0;i<4;i++){
      const x=s*(.655-i*.055),h=1.5-.03*i;
      add(cyl(.036,.05,h*.45,8).translate(x,1.75-h*.225,.71+(i%2?.018:-.012)),i%2?cream:coral,'cloth');
      add(cyl(.05,.03,.12,8).translate(s*(.67-i*.035),1.75-h*.45-.05,.71),i%2?cream:coral,'cloth');
      add(cyl(.034,.062,h*.42,8).translate(s*(.675-i*.045),1.75-h*.45-.1-h*.21,.71+(i%2?.018:-.012)),i%2?cream:coral,'cloth');
      add(new T.TorusGeometry(.036,.008,4,8).rotateY(Math.PI/2).translate(x,1.765,.71),cream,'glaze');
    }
    for(const s of [-1,1])b(s*.62,1.03,.715,.2,.05,.13,gold,'cloth',.02);
    // The pipe comes up behind and ends in a scallop shell.
    limb(v(0,.5,-.64),v(0,1.79,-.64),.024,.024,gold,'satinEnamel');limb(v(0,1.79,-.64),v(0,1.79,-.08),.024,.024,gold,'satinEnamel');limb(v(0,1.79,-.08),v(0,1.7,-.02),.024,.024,gold,'satinEnamel');
    add(cyl(.06,.23,.1,24).translate(0,1.66,0),gold,'satinEnamel');add(cyl(.215,.215,.02,24).translate(0,1.61,0),'#8fd0bf','glaze');
    for(let i=0;i<9;i++){const a=i*Math.PI/4.5;add(hmPuff(.13,.1,.08,2.6,2).translate(0,1.635,.215).rotateY(a),i%2?cream:gold,'satinEnamel');}
    for(const s of [-1,1]){add(cyl(.05,.05,.04,16).rotateX(Math.PI/2).translate(s*.15,.86,-.64),s<0?coral:'#4f9fc0','satinEnamel');b(s*.15,.86,-.61,.09,.022,.02,cream,'glaze');}
    b(0,.86,-.655,.36,.05,.04,gold,'satinEnamel');
    // Soap and a small duck wait on the ledge.
    b(-.45,.585,-.69,.2,.05,.1,pale,'glaze');oval(-.45,.625,-.69,.06,.03,.04,'#ef9d86','leather');
    oval(.45,.625,-.69,.075,.055,.055,'#ffc84f','satinEnamel');oval(.5,.7,-.69,.042,.042,.042,'#ffc84f','satinEnamel');oval(.55,.695,-.69,.022,.012,.02,coral,'satinEnamel');
  },
  smallMat(add,oval){
    // A woven sunflower: padded petals, a thick braid and a flower in the middle.
    // Everything stays under four hundredths, so feet and legs never sink in.
    const spin=(n,r,part,color,finish='cloth',skip=0)=>{
      for(let i=0;i<n;i++)add(part().translate(0,0,r).rotateY((i+skip)*2*Math.PI/n),typeof color==='string'?color:color[i%color.length],finish);
    };
    const round=(r,h,c)=>add(cyl(r,r+.01,h,36).translate(0,h/2,0),c,'cloth');
    const braid=(r,y,n,c)=>spin(n,r,()=>new T.SphereGeometry(1,8,5).scale(2.5*r/n*1.6,.015,.03).rotateY(.42).translate(0,y,0),c,'rope');
    spin(16,.68,()=>hmPuff(.272,.026,.29,2.5,4).translate(0,.013,0),['#e4694f','#f6c25a']);
    spin(16,.71,()=>hmPuff(.1,.012,.15,2.2,4).translate(0,.025,0),'#fff0cf');
    round(.6,.018,'#2f918b');braid(.575,.02,30,['#f6d692','#fff0cf']);
    spin(12,.46,()=>hmPuff(.075,.016,.13,2.2,4).translate(0,.021,0),'#8fd0bf');
    round(.37,.021,'#fff0cf');braid(.355,.023,20,'#e8a13f');
    spin(8,.17,()=>hmPuff(.13,.02,.23,2.3,4).translate(0,.025,0),['#e4694f','#ef9d86']);
    oval(0,.026,0,.075,.012,.075,'#ffc84f','cloth');
  }
};
