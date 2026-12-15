// Phase C, Leon 2026-12-15. Assemble local-space parts, then batch by motion.
// Facades use +Z outwards. All dimensions in metres, origin under the ridge.
function cottageKit(lod,recordTiles){
  const compact=[];
  const shell=[],door=[],glass=[],snow=[],root=new T.Group();
  let seed=410,turn=0,depth=0;
  function put(g,c,k,x,y,z,list=shell,simplify,pigment){
    const tint=tone(c,++seed,.42);
    function place(src,target){
      const part=fac(src,()=>tint).translate(x,y,z+depth);
      if(turn) part.rotateY(turn);
      if(recordTiles && pigment!==undefined) part.userData.shingle={seed,pigment};
      target.push(part);islandTag(target,target.length-1,k);
      return part;
    }
    const part=place(g,list);
    if(lod && list===shell){
      if(simplify) place(simplify(),compact);
      else compact.push(part);
    }
  }
  function block(x,y,z,w,h,d,c,k='wood',angle=0,list=shell){
    // Small trim sits against a solid facade. At distance its painted
    // front carries the pattern, while posts and lintels retain depth.
    const flat=depth && d<=.16 && (w<.16 || h<.16);
    put(box(w,h,d).rotateZ(angle),c,k,x,y,z,list,
      flat?()=>new T.PlaneGeometry(w,h).rotateZ(angle).translate(0,0,d/2):undefined);
  }
  function oval(x,y,z,w,h,d,c,k,list=shell){
    put(ico(1,0,seed,.065).scale(w,h,d),c,k,x,y,z,list,
      k==='moss'?()=>new T.OctahedronGeometry(1).scale(w,h,d):undefined);
  }
  function beam(x,y,u,v,z,w,d,c,k='wood'){
    block((x+u)/2,(y+v)/2,z,Math.hypot(u-x,v-y)+.025,w,d,c,k,Math.atan2(v-y,u-x));
  }
  function wall(angle,offset,fn){turn=angle;depth=offset;fn();turn=depth=0;}
  function finish(){
    const fixed=islandMix(shell,'wood',root);
    const leaf=islandMix(door,'boards',root);
    const panes=islandMix(glass,'glass',root);
    // Keep the shared finish untouched when the lamps come on.
    const m=panes.material,lit=m.clone();
    lit.onBeforeCompile=m.onBeforeCompile;lit.customProgramCacheKey=m.customProgramCacheKey;
    lit.userData={...m.userData};panes.material=lit;
    const cap=islandMix(snow,'snow',root);
    cap.visible=false;
    // Append closed door and unlit windows to the distant shell. At dusk
    // trim the glass tail and draw the original illuminated panes separately.
    let distant=null,opaque=0;
    if(lod){
      for(const part of door){
        const copy=part.clone().translate(-.492,1.375,1.66);
        copy.userData.coat=part.userData.coat;
        compact.push(copy);
      }
      opaque=compact.reduce((sum,g)=>sum+g.attributes.position.count,0);
      distant=islandMix(compact.concat(glass),'wood',root);
      distant.visible=false;
    }
    // Record tint ranges once, before batching loses the part boundaries.
    function tiles(parts){
      const ranges=[];
      let offset=0;
      for(const part of parts){
        const count=part.attributes.position.count;
        if(part.userData.shingle) ranges.push({...part.userData.shingle,offset,count});
        offset+=count;
      }
      return ranges;
    }
    const roof=recordTiles?{fixed:tiles(shell),distant:tiles(compact)}:null;
    return {root,leaf,lit,cap,fixed,panes,distant,opaque,roof};
  }
  return {put,block,oval,beam,wall,door,glass,snow,finish};
}

function cottageWindow(kit,x,y,flowers){
  const {block,oval,glass}=kit;
  block(x,y,.012,1.08,1.13,.09,'#57332a');
  block(x,y,.07,.87,.94,.04,'#86b7bc','glass',0,glass);
  for(const s of [-1,1]){
    block(x+s*.46,y,.13,.09,1,.13,'#c4854a');
    block(x,y+s*.5,.13,1.12,.1,.16,'#91512e');
    block(x+s*.34,y+.19,.106,.12,.48,.026,'#ffe7bb','cloth',s*.19);
    block(x+s*.34,y-.28,.106,.13,.34,.026,'#fbd99d','cloth',-s*.25);
  }
  block(x,y,.15,.045,.93,.055,'#fff0bd');
  block(x,y+.04,.15,.87,.047,.055,'#fff0bd');
  if(!flowers) return;
  block(x,y-.56,.25,1.12,.23,.36,'#93502f','boards');
  block(x,y-.47,.25,1.2,.06,.41,'#cd7840','boards');
  for(let i=0;i<9;i++){
    const u=x-.47+i*.117, v=y-.37+.08*Math.sin(i*4);
    oval(u,v,.31,.14,.12,.15,i%2?'#659343':'#387350','leaf');
    if(!gfxLow || i%2) oval(u,v+.076,.395,.072,.077,.068,['#ff8469','#ffcf45','#fff2c2'][i%3],'petal');
  }
}

// Same geometry and finish, different pigments along the village street.
const cottageTiles=[
  ['#d97327','#ed9832','#e7862c','#f0a43b','#cb6023'],
  ['#24696b','#488c80','#377879','#45968b','#27626b'],
  ['#ad4835','#ce6443','#b75641','#d67456','#a44131'],
  ['#515378','#6c7095','#5f6387','#737698','#494d70'],
  ['#8e3f54','#bc5966','#a64a63','#c96475','#973d4a']
];
function cottageRoof(kit,paint){
  const {block,beam,put,snow}=kit;
  // A shallow kick at the eaves and a dipped ridge break the straight silhouette.
  const height=x=>4.55-1.08*x+.095*x*x;
  const rows=gfxLow?4:9, cols=gfxLow?5:12, step=2.57/rows, pitch=4.36/cols;
  for(const s of [-1,1]){
    for(let i=0;i<rows;i++){
      const a=i*step,b=a+step,y=height(a),v=height(b),angle=s*Math.atan2(v-y,step);
      const x=s*(a+b)/2,h=(y+v)/2,len=Math.hypot(step,v-y);
      block(x,h,0,len+.035,.15,4.27,'#693522','wood',angle);
      for(const z of [-2.16,2.16]) beam(s*a,y,s*b,v,z,.2,.16,'#aa582c');
      for(let j=0;j<=cols;j++){
        const left=Math.max(0,j-(i%2?.5:0)),right=Math.min(cols,j+1-(i%2?.5:0));
        if(right<=left) continue;
        const z=((left+right)/2-cols/2)*pitch,w=(right-left)*pitch;
        const lift=.021*z*z+.025*hash(i,j+64);
        const pigment=(j*3+i*7+Math.floor(hash(i,j)*5))%5,c=cottageTiles[paint][pigment];
        // Clip the two downhill corners of each exposed shingle.
        const g=box(len+.093,.087,w-.008,1,1,3),p=g.attributes.position;
        for(let n=0;n<p.count;n++) if(s*p.getX(n)>0 && Math.abs(p.getZ(n))>w*.4)
          p.setX(n,p.getX(n)-s*.058);
        // Preserve each tile's tint, slope and stagger. At distance only
        // the top, downhill lip and exposed verge need faces.
        put(g.rotateZ(angle-s*.095),c,'shingle',x,h+.17+lift,z,undefined,()=>{
          const tile=box(len+.093,.087,w-.008);
          const faces=Array.from(tile.index.array);
          const face=i=>faces.slice(i*6,i*6+6);
          // Keep the underside and uphill face at both gables so the
          // lifted edge remains solid when viewed from the street.
          if(left!==0 && right!==cols) tile.setIndex([...face(2),...face(s>0?0:1)]);
          return tile.rotateZ(angle-s*.095);
        },pigment);
      }
      block(x,h+.36,0,len+.075,.16,4.42,'#e5f4ff','snow',angle,snow);
    }
    block(s*2.39,height(2.4)-.14,0,.19,.2,4.39,'#723b2a');
    for(let i=-3;i<=3;i++) block(s*2.23,height(2.24)-.23,i*.61,.62,.14,.15,'#924b2b','wood',s*-.36);
  }
  for(let j=-5;j<=5;j++){
    const y=4.76+.003*j*j;
    put(cyl(.17,.18,.43,10).rotateX(Math.PI/2),'#ac4721','ceramic',0,y,j*.405,undefined,()=>new T.CylinderGeometry(.17,.18,.43,6,1,Math.abs(j)<5).rotateX(Math.PI/2));
  }
  for(let i=0;i<7;i++) block(1.26,3.54+i*.19,-.81,.59,.185,.64,i%2?'#ac5339':'#c56b45','clay');
  block(1.26,4.86,-.81,.76,.16,.79,'#71392c','stone');
  block(1.26,4.95,-.81,.46,.04,.5,'#362124','stone');
  block(1.26,5,-.81,.79,.13,.81,'#f3f9ff','snow',0,snow);
}

function cottageFooting(at){
  const bases=[];
  for(let i=0;i<4;i++){
    const a=i*Math.PI/2,z=i%2?2:1.6,half=i%2?1.6:2,count=i%2?6:8;
    for(let j=0;j<count;j++){
      const x=-half+2*half/count*(j+.5);
      bases.push(at(x*Math.cos(a)+z*Math.sin(a),z*Math.cos(a)-x*Math.sin(a))-.12);
    }
  }
  return bases;
}

function cottageBuild(at,paint=0,lod=false,profile=null){
  const bases=profile || cottageFooting(at);
  let stoneIndex=0;
  const kit=cottageKit(lod,!!profile),{put,block,oval,beam,wall,door,glass}=kit;
  const dark='#643322', oak='#8d4929', plaster='#ffe4ad';
  for(let i=0;i<4;i++){
    const a=i*Math.PI/2, z=i%2?2:1.6, half=i%2?1.6:2;
    wall(a,z,()=>{
      const count=i%2?6:8, width=2*half/count;
      for(let j=0;j<count;j++){
        const x=-half+width*(j+.5);
        const base=bases[stoneIndex++];
        const rock=jit(box(width-.012,.45-base,.34,2,2,2),.034,j+28);
        put(rock,['#938777','#b2a18c','#817a77'][j%3],'stone',x,(base+.45)/2,-.048,undefined,()=>{
          const stone=jit(box(width-.012,.45-base,.34),.034,j+28);
          // Keep the outside, ends and top. The terrace covers the base.
          const faces=Array.from(stone.index.array);
          return stone.setIndex(faces.slice(0,18).concat(faces.slice(24,30)));
        });
        if(!gfxLow && j%3!==1) oval(x,base+.15,.138,.26,.13,.14,'#738e39','moss');
      }
      block(0,.49,0,half*2+.18,.15,.2,dark);
      block(0,2.55,0,half*2+.16,.18,.21,oak);
      if(i) block(0,1.51,-.09,2*half,2.03,.16,plaster,'clay');
      else for(const s of [-1,1]) block(s*1.265,1.51,-.09,1.47,2.03,.16,plaster,'clay');
      for(const s of [-1,1]){
        block(s*(half-.04),1.51,0,.17,2.13,.2,oak);
        beam(s*(half-.07),1.98,s*(half-.54),2.52,.04,.115,.1,oak);
      }
      if(i%2===0){
        const shape=new T.Shape();
        shape.moveTo(-2,2.55);shape.lineTo(2,2.55);shape.lineTo(2,2.78);
        shape.lineTo(0,4.55);shape.lineTo(-2,2.78);shape.closePath();
        put(new T.ExtrudeGeometry(shape,{depth:.15,bevelEnabled:false}),plaster,'clay',0,0,-.17);
        for(const s of [-1,1]){
          block(s*.82,3.08,.005,.12,1.06,.14,oak);
          beam(s*.82,2.59,s*1.57,3.05,.014,.1,.14,oak);
          cottageWindow(kit,s*1.21,1.48,!i);
        }
        put(cyl(.44,.44,.17,24).rotateX(Math.PI/2),dark,'wood',0,3.34,.04,undefined,()=>cyl(.44,.44,.17,12).rotateX(Math.PI/2));
        put(cyl(.345,.345,.04,24).rotateX(Math.PI/2),'#83b1c0','glass',0,3.34,.14,glass);
        for(const r of [0,Math.PI/2]) block(0,3.34,.18,.71,.054,.06,'#df9f60','wood',r);
      } else cottageWindow(kit,0,1.48,true);
    });
  }
  block(0,.38,0,4,.21,3.2,dark,'boards');
  block(0,2.57,0,4,.15,3.2,dark);
  block(0,2.39,1.57,1.16,.22,.21,oak);
  for(const s of [-1,1]) block(s*.556,1.39,1.64,.122,1.89,.22,oak);
  for(let j=0;j<6;j++) block(.082+j*.164,0,0,.161,1.75,.104,j%2?'#257b74':'#318d81','boards',0,door);
  for(const s of [-1,1]){
    block(.49,s*.65,.06,.94,.12,.05,'#185653','boards',0,door);
    block(.15,s*.65,.1,.33,.069,.041,'#473531','metal',0,door);
    put(cyl(.039,.039,.2),dark,'metal',0,s*.65,.094,door);
  }
  oval(.846,-.07,.124,.08,.08,.08,'#ffb733','brass',door);
  put(cyl(.18,.18,.05,12).rotateX(Math.PI/2),'#ffc565','brass',.49,.29,.066,door);
  put(cyl(.124,.124,.04,12).rotateX(Math.PI/2),'#305460','glass',.49,.29,.095,door);
  for(let j=0;j<3;j++) block(0,.38-j*.15,1.9+j*.35,1.34+.16*j,.18,.42,'#b5a68e','stone');
  cottageRoof(kit,paint);
  const model=kit.finish();
  model.leaf.position.set(-.492,1.375,1.66);
  return model;
}

// One cache per district and quality level. Only pigments vary with paint.
// Keep the two LODs separate and reuse each colour buffer across slopes.
function cottageLibrary(){
  const shapes=new Map(),palettes=new Map();
  let common;
  function painted(template,key,paint){
    const src=template[key].geometry,g=new T.BufferGeometry();
    for(const [name,attr] of Object.entries(src.attributes)) g.setAttribute(name,attr);
    const id=key+':'+paint;
    if(!palettes.has(id)){
      const color=paint===0?src.attributes.color:src.attributes.color.clone();
      if(paint) for(const {offset,count,pigment,seed} of template.roof[key]){
        const tint=tone(cottageTiles[paint][pigment],seed,.42);
        for(let i=offset;i<offset+count;i++) color.setXYZ(i,tint.r,tint.g,tint.b);
      }
      palettes.set(id,color);
    }
    g.setAttribute('color',palettes.get(id));
    // Finish ids follow the same part order on every foundation profile.
    if(common[key].geometry.attributes.coat) g.setAttribute('coat',common[key].geometry.attributes.coat);
    g.boundingSphere=src.boundingSphere;
    return g;
  }
  function place(at,paint){
    const bases=cottageFooting(at);
    // Ignore floating point noise on level terraces, retaining sub-mm changes.
    const key=bases.map(y=>Math.round(y*1e6)).join(',');
    if(!shapes.has(key)){
      const template=cottageBuild(at,0,true,bases);
      if(!common) common=template;
      shapes.set(key,{template,variants:new Map()});
    }
    const {template,variants}=shapes.get(key);
    if(!variants.has(paint)) variants.set(paint,{
      fixed:painted(template,'fixed',paint),distant:painted(template,'distant',paint)
    });
    const variant=variants.get(paint),root=new T.Group();
    function copy(name){
      const mesh=common[name].clone();
      if(variant[name]) mesh.geometry=variant[name];
      root.add(mesh);return mesh;
    }
    return {root,leaf:copy('leaf'),panes:copy('panes'),cap:copy('cap'),fixed:copy('fixed'),
      distant:copy('distant'),lit:common.lit,opaque:common.opaque};
  }
  return {place,get shapes(){return shapes.size;}};
}
