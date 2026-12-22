// Adjacent swatches are a pair. Swapping fabric keeps the owner's silhouette.
const campFabrics=['#e69b39','#428a85','#cf5364','#9664b9','#3867ab','#2898b1'];

function tentBundle(craft,colour){
  const cloth=campFabrics[colour],trim='#ffdf98',strap='#67412c';
  const roll=craft((add,oval,limb)=>{
    // The origin is the centre of the leather handle, on Pip's palm.
    function band(x,r,w,c,kind){
      add(cyl(r,r,w,24).rotateZ(Math.PI/2).translate(x,-.248,0),c,kind);
    }
    band(0,.15,.65,cloth,'cloth');
    for(const s of [-1,1]){
      band(.306*s,.154,.024,trim,'cloth');
      band(.197*s,.161,.064,strap,'leather');
      band(.327*s,.128,.012,trim,'cloth');
      band(.335*s,.101,.012,cloth,'cloth');
      band(.342*s,.063,.01,trim,'cloth');
      band(.348*s,.042,.009,cloth,'cloth');
      add(box(.085,.074,.028).translate(.197*s,-.22,.16),'#f8bc4e','brass');
      add(box(.045,.037,.031).translate(.197*s,-.22,.162),strap,'leather');
      limb(new T.Vector3(s*.197,-.107,0),new T.Vector3(s*.112,0,0),.021,.02,strap,'leather');
    }
    add(cyl(.024,.024,.244,10).rotateZ(Math.PI/2),strap,'leather');
    add(box(.32,.021,.048).translate(0,-.294,.134),cloth,'cloth');
  });
  roll.name='Rolled tent';
  roll.userData.colour=colour;
  return roll;
}

// The pitched tents, modelled in tools/home_stages.py. Pip has the triangle, the
// rabbit a plump dome with ears and the duck a sailor's tunnel with a mast. The
// swatch only changes the dye. ?tents=previous shows the earlier ones.
const hmTentsBefore=typeof location!=='undefined'&&new URLSearchParams(location.search).get('tents')==='previous';
const hmTentKinds=['ridge','dome','tunnel'];
// Canvas lets the lamp inside shine through, but seams, rope and poles do not,
// as in Leon's night picture (2026-12-21). One additive draw, only after dark.
function hmTentShine(shape,cool){
  // Opacity is the dimmer. The camera cutaway keeps resetting the colour.
  const mesh=new T.Mesh(shape,new T.MeshBasicMaterial({vertexColors:true,color:cool?'#c2d0bd':'#ffb765',opacity:0,transparent:true,depthWrite:false,fog:false,
    blending:T.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2}));
  mesh.name='Tent shine';mesh.visible=false;mesh.renderOrder=2;
  return mesh;
}
function hmTentGlow(name,paints){
  const pos=[],ink=[],c=new T.Color(),lamp=new T.Vector3(0,.8,0),q=new T.Vector3();
  for(const [key,,points,corners,light] of hmStageModels[name][0]){
    const k={cloth:1,pale:1,cream:.72,inside:1.1,room:1.5}[key];
    if(!k)continue;
    c.set(paints[key]);
    const p=hmBytes(points,Int16Array),order=hmBytes(corners,Uint16Array),dim=hmBytes(light,Uint8Array);
    order.forEach((n,i)=>{
      q.set(p[n*3],p[n*3+1],p[n*3+2]).multiplyScalar(.001);
      // Brightest beside the lamp, dim towards the ground and the crown.
      const near=k*Math.exp(-(q.distanceToSquared(lamp)-1)*.42)*smooth(-.25,.5,q.y);
      pos.push(q.x/1.5,q.y/1.5,q.z/1.5);ink.push(c.r*near,c.g*near,c.b*near);
    });
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(ink,3));
  return hmTentShine(g,paints.cool);
}
function hmTentPaints(colour){
  const dye=campFabrics[colour],mix=(to,k)=>'#'+new T.Color(dye).lerp(new T.Color(to),k).getHexString();
  // Cream thread turns a blue dye grey, so the cool ones fade towards sky.
  const cool=colour===1||colour>3;
  return {cool,cloth:dye,pale:mix(cool?colour===1?'#a5f2d2':'#9fe2ff':'#fff0c4',cool?.36:.3),deep:mix('#4a1f3c',.3),cream:'#ffedc6',inside:'#b9713f',room:'#eaa455'};
}
function hmTentModel(craft,colour){
  const name=hmTentKinds[colour>>1],paints=hmTentPaints(colour),g=new T.Group(),u=1/1.5;
  // The model is in metres of the island. The plot, the camera and the bag all
  // know a tent as one and a half times its own drawing.
  g.scale.setScalar(1.5);
  const body=craft(add=>hmStagePiece((shape,...more)=>add(shape.scale(u,u,u),...more),name,false,paints,.1));
  body.add(hmTentGlow(name,paints));g.add(body);
  const lamp=new T.BufferGeometry();
  lamp.setAttribute('position',new T.Float32BufferAttribute(hmStageModels[name][1].map(v=>v*.001*u),3));
  const light=new T.Mesh(lamp,new T.MeshBasicMaterial({color:0xffcb70}));
  light.name='Tent lamp';light.visible=false;body.add(light);
  const flaps=name==='ridge'?hmTentFlaps(craft,1.52*u,2.3*u,1.16*u,paints.pale,'canvas'):
    hmArchFlaps(craft,(name==='dome'?.54:.53)*u,(name==='dome'?.9:.92)*u,(name==='dome'?1.6:1.17)*u,paints.pale,'#fff1c9','canvas');
  const curtains=[];flaps.traverse(o=>{if(o.geometry?.hmPose)curtains.push(o);});
  for(const o of curtains)o.add(hmTentShine(o.geometry,paints.cool));
  g.add(flaps);
  return g;
}
// Every lamp on the island goes on at dusk. A tent still in the bag stays dark.
function hmTentLights(shelters,dark){
  for(const g of Object.values(shelters||{}))g.traverse(o=>{
    if(o.name==='Tent shine'){o.visible=dark>.02;o.material.opacity=.62*dark;}
    else if(o.name==='Tent lamp')o.visible=dark>.3;
  });
}

function neighbourTent(craft,colour){
  const round=colour<4,cloth=campFabrics[colour],cream='#ffedc6',wood='#925634';
  const g=new T.Group();
  g.scale.setScalar(1.5);
  const v=(x,y,z)=>new T.Vector3(x,y,z);
  // Canvas rings share their seams. Four corners give the sailor a high
  // pavilion, while the rabbit's curved roof rolls down into a valance.
  const sides=round?12:4,angle=2*Math.PI/sides;
  function panel(add,y,h,r,top,i,tint){
    const scale=round?1:Math.SQRT2;
    const q=new T.CylinderGeometry(top*scale,r*scale,h,round?4:1,1,true,(i-.5)*angle,angle);
    add(q.scale(1,1,round?.91:.86).translate(0,y+h/2,0),tint,'cloth');
  }
  g.add(craft((add,oval,limb)=>{
    for(let i=0;i<sides;i++){
      panel(add,0,.81,.94,.86,i,round?cream:cloth);
      panel(add,.035,.092,.948,.94,i,round?cloth:cream);
      const a=(i-.5)*angle,r=round?.945:1.34;
      limb(v(r*Math.sin(a),0,r*Math.cos(a)*(round?.91:.86)),v(r*.92*Math.sin(a),.84,r*.92*Math.cos(a)*(round?.91:.86)),.021,.016,round?cloth:wood,round?'cloth':'wood');
    }
  }));
  g.add(craft((add,oval)=>{
    for(let i=0;i<sides;i++){
      if(round){
        const c=i%2?cloth:'#f9a78e';
        panel(add,.79,.292,.999,.87,i,c);
        panel(add,1.082,.238,.87,.566,i,c);
        panel(add,1.32,.132,.566,.023,i,c);
        const a=i*angle;
        oval(.966*Math.sin(a),.79,.88*Math.cos(a),.259,.107,.04,c,'cloth',a);
      }else{
        panel(add,.776,.098,1,1,i,cream);
        panel(add,.874,.58,1,.28,i,cloth);
        panel(add,1.454,.088,.28,.002,i,cream);
      }
    }
    if(round){
      oval(0,1.47,0,.088,.087,.088,'#ffc347','brass');
    }else{
      add(cyl(.016,.022,.31,8).translate(0,1.638,0),wood,'wood');
      const flag=new T.Shape();
      flag.moveTo(0,0);flag.lineTo(.38,.095);flag.lineTo(0,.19);flag.closePath();
      add(new T.ExtrudeGeometry(flag,{depth:.014,bevelEnabled:false}).translate(0,1.58,0),'#ef5744','cloth');
    }
  }));
  g.children[1].userData.eaves=.78;
  g.add(craft((add,oval)=>{
    const z=round?.87:.818;
    // Arched doorway with contrasting rolled canvas and a small doorstep.
    for(const [w,depth,c] of [[.364,0,round?cloth:cream],[.303,.016,'#482b2c']]){
      const door=new T.Shape();
      door.moveTo(-w,0);door.lineTo(-w,.42);door.absarc(0,.42,w,Math.PI,0,true);door.lineTo(w,0);door.closePath();
      add(new T.ExtrudeGeometry(door,{depth:.028,bevelEnabled:false,curveSegments:10}).translate(0,0,z+depth),c,'cloth');
    }
    add(box(.74,.026,.29).translate(0,.023,z+.101),round?cloth:'#d8513b','cloth');
    for(const s of [-1,1]){
      if(round){
        for(let i=0;i<6;i++)oval(.52*s+.064*Math.sin(i*Math.PI/3),.47+.064*Math.cos(i*Math.PI/3),.698,.049,.048,.045,cloth,'cloth');
        oval(.52*s,.47,.735,.047,.047,.034,'#ecad39','brass');
      }else{
        add(cyl(.124,.124,.025,20).rotateX(Math.PI/2).translate(.586*s,.471,.793),'#234156','glass');
        add(new T.TorusGeometry(.124,.023,6,24).translate(.586*s,.471,.811),cream,'cloth');
      }
    }
  }));
  g.add(hmArchFlaps(craft,.303,.42,(round?.87:.818)+.046,round?'#f9a78e':cloth,cream));
  furnishTent(g,craft,false);
  return g;
}
