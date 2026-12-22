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
// as in Leon's night picture (2026-12-21). One additive draw for the canvas with
// its lamps and one for each flap, only after dark.
function hmTentShine(shape){
  // Opacity is the dimmer. The camera cutaway keeps resetting the colour.
  const mesh=new T.Mesh(shape,new T.MeshBasicMaterial({vertexColors:true,color:'#ffcf94',opacity:0,transparent:true,depthWrite:false,fog:false,
    blending:T.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2}));
  mesh.name='Tent shine';mesh.visible=false;mesh.renderOrder=2;
  return mesh;
}
// Brightest beside the lamp, dim towards the ground and the crown. Metres.
function hmTentNear(x,y,z){return Math.exp(-(x*x+(y-.8)**2+z*z-1)*.42)*smooth(-.35,.6,y);}
// Both dyes of a tent share the points, the corners and the falloff.
const hmTentPoints={};
function hmTentGlow(name,paints){
  const shared=hmTentPoints[name]??=(()=>{
    const pos=[],near=[],inks=[],index=[];
    const point=(x,y,z,k)=>{pos.push(x/1.5,y/1.5,z/1.5);near.push(k<0?-k:k*hmTentNear(x,y,z));};
    for(const [key,,points,corners] of hmStageModels[name][0]){
      const k={cloth:1,pale:1,cream:.72,inside:1.1,room:1.5}[key];
      if(!k)continue;
      const p=hmBytes(points,Int16Array),first=near.length;
      for(let i=0;i<p.length;i+=3)point(p[i]*.001,p[i+1]*.001,p[i+2]*.001,k);
      for(const n of hmBytes(corners,Uint16Array))index.push(first+n);
      inks.push([key,p.length/3]);
    }
    const panes=hmStageModels[name][1];
    for(let i=0;i<panes.length;i+=3){index.push(near.length);point(panes[i]*.001,panes[i+1]*.001,panes[i+2]*.001,-1.6);}
    inks.push(['lamp',panes.length/3]);
    return {pos:new T.Float32BufferAttribute(pos,3),index:new T.Uint16BufferAttribute(index,1),near,inks};
  })();
  const ink=new Float32Array(shared.near.length*3),c=new T.Color();
  let i=0;
  for(const [key,count] of shared.inks){
    c.set(key==='lamp'?'#ffcb70':paints[key]);
    for(let n=0;n<count;n++,i++)c.clone().multiplyScalar(shared.near[i]).toArray(ink,i*3);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',shared.pos);g.setAttribute('color',new T.BufferAttribute(ink,3));g.setIndex(shared.index);
  return hmTentShine(g);
}
// A flap glows like the wall beside it. Its sewn edges are dimmer, and the shine
// moves along because it borrows the points of the flap.
function hmFlapGlow(flap,pale){
  const {position}=flap.attributes,ink=new Float32Array(position.count*3),c=new T.Color(pale);
  for(let i=0;i<position.count;i++){
    const edge=1.25*(.62+.38*smooth(.02,.2,flap.hmParam[i*2]))*(.55+.45*smooth(.02,.22,flap.hmParam[i*2+1]));
    c.clone().multiplyScalar(edge*hmTentNear(position.getX(i)*1.5,position.getY(i)*1.5,position.getZ(i)*1.5)).toArray(ink,i*3);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',position);g.setAttribute('color',new T.BufferAttribute(ink,3));g.boundingSphere=flap.boundingSphere;
  return hmTentShine(g);
}
function hmTentPaints(colour){
  const dye=campFabrics[colour],mix=(to,k)=>'#'+new T.Color(dye).lerp(new T.Color(to),k).getHexString();
  // Cream thread turns a blue dye grey, so the cool ones fade towards sky.
  const cool=colour===1||colour>3;
  return {cloth:dye,pale:mix(cool?colour===1?'#a5f2d2':'#9fe2ff':'#fff0c4',cool?.36:.3),deep:mix('#4a1f3c',.3),cream:'#ffedc6',inside:'#b9713f',room:'#eaa455'};
}
function hmTentModel(craft,colour){
  const name=hmTentKinds[colour>>1],paints=hmTentPaints(colour),g=new T.Group(),u=1/1.5;
  // The model is in metres of the island. The plot, the camera and the bag all
  // know a tent as one and a half times its own drawing.
  g.scale.setScalar(1.5);
  const body=craft(add=>hmStagePiece((shape,...more)=>add(shape.scale(u,u,u),...more),name,false,paints,.1));
  body.add(hmTentGlow(name,paints));g.add(body);
  const flaps=name==='ridge'?hmTentFlaps(craft,1.52*u,2.3*u,1.16*u,paints.pale,'canvas'):
    name==='dome'?hmArchFlaps(craft,.54*u,.9*u,1.37*u,paints.pale,'#fff1c9','canvas',.98):
    hmArchFlaps(craft,.54*u,.92*u,1.17*u,paints.pale,'#fff1c9','canvas');
  const curtains=[];flaps.traverse(o=>{if(o.geometry?.hmPose)curtains.push(o);});
  for(const o of curtains)o.add(hmFlapGlow(o.geometry,paints.pale));
  g.add(flaps);
  return g;
}
// Every lamp on the island goes on at dusk. A tent still in the bag stays dark.
function hmTentLights(shelters,dark){
  for(const g of Object.values(shelters||{})){
    const lights=g.userData.lights??=(()=>{const l=[];g.traverse(o=>{if(o.name==='Tent shine')l.push(o);});return l;})();
    for(const o of lights){o.visible=dark>.02;o.material.opacity=.62*dark;}
  }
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
