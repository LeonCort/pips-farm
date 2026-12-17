// Phase C (Leon, December 2026). A repeatable village on the west bank.
// Keep roads, scenery, lighting and camera identical across house counts.
function villagePlan(params=new URLSearchParams(location.search)){
  const raw=params.get('village');
  const study=raw==='6' && ['A','B','C','D'].includes(params.get('angles'))?params.get('angles'):null;
  if(!['0','1','6','12'].includes(raw)) return null;
  const half=Math.PI/2;
  // Grow in neighbourhoods. The first six face the northern market.
  // Use one six-home site for the art study. A–C move only the yaw.
  // Local +Z faces the street. Positive yaw turns a north-row door east.
  const degrees=study && {A:[0,0,0,0,0,0],B:[8,-6,-7,9,6,-8],
    C:[19,-15,-14,18,12,-16],D:[14,-9,-11,16,8,-13]}[study];
  const composed=study==='D';
  const site=composed?[
    [-4.65,12.7,0,0],[4.12,13.32,0,1],[-9.2,21,half,2],[8.65,22.2,-half,3],
    [-8.7,32.2,half,4],[9.1,30.9,-half,0]
  ]:[
    [-4.35,13,0,0],[4.35,13,0,1],[-9,21.5,half,2],[9,21.5,-half,3],
    [-9,31.5,half,4],[9,31.5,-half,0]
  ];
  const lots=(study?site:[
    [-3.45,13.4,0,0],[3.45,13.1,0,1],[-8.3,21,half,2],[8.3,21,-half,3],
    [-9.55,13,0,4],[9.55,13.6,0,0],
    [-8,32,half,1],[8,32,-half,4],[-3.45,38.8,Math.PI,3],[3.45,38.6,Math.PI,2],
    [-9.55,38.5,Math.PI,0],[9.55,38.6,Math.PI,1]
  ]).map(([x,z,base,paint],i)=>{
    const turn=base+(study?degrees[i]*Math.PI/180:0);
    const c=Math.cos(turn),s=Math.sin(turn);
    return {x,z,turn,paint,c:study?c:Math.round(c),s:study?s:Math.round(s)};
  });
  const route=[[0,29],[0,24],[0,17.4],[-4.3,17.4],[-4.3,26.8],[0,27.8],[4.3,26.8],[4.3,34.8],[0,34.8],[0,29]];
  const walks=[];
  if(study){
    route[0]=[0,25.5];route[route.length-1]=route[0];
    for(const [i,h] of lots.entries()){
      // Start on the steps. Bend the last section towards a fixed street.
      const along=t=>[h.x+t*h.s,h.z+t*h.c];
      const a=along(2.85),b=along(3.85);
      const end=i<2?[composed?h.x*.91:along((17.4-h.z)/h.c)[0],17.4]:
        [Math.sign(h.x)*4.3,composed?h.z+(i<4?1:-1):along((Math.sign(h.x)*4.3-h.x)/h.s)[1]];
      const line=[along(1.6),a];
      if(composed) for(let j=1;j<6;j++){
        const t=j/6,u=1-t;
        line.push(a.map((v,k)=>u*u*v+2*u*t*b[k]+t*t*end[k]));
      }
      line.push(end);walks.push(line);
    }
  }
  function path(x,z){
    if(z<9 || z>44 || Math.abs(x)>13) return 100;
    let d=Math.min(Math.abs(x)-.54,Math.hypot(x,(z-25)*1.12)-3.5,
      segD(x,z,-10,17.4,10,17.4)-.21,segD(x,z,-10,34.8,10,34.8)-.21,
      segD(x,z,-10,27.9,12,27.9)-.38);
    for(const k of [-1,1]){
      d=Math.min(d,segD(x,z,4.3*k,17.4,4.3*k,34.8)-.08);
    }
    if(study){
      for(const line of walks){
        if(Math.abs(x-line[0][0])>5 || Math.abs(z-line[0][1])>5) continue;
        for(let i=1;i<line.length;i++){
          const a=line[i-1],b=line[i];
          d=Math.min(d,segD(x,z,a[0],a[1],b[0],b[1]));
        }
      }
    }else for(const h of lots){
      const u=x-h.x,v=z-h.z,f=u*h.s+v*h.c;
      if(f>=1.55 && f<=4.2) d=Math.min(d,Math.abs(u*h.c-v*h.s));
    }
    return Math.max(0,d);
  }
  function inside(x,z,pad=0){
    for(const h of lots){
      const u=x-h.x,v=z-h.z;
      if(Math.abs(u*h.c-v*h.s)<2.33+pad && Math.abs(u*h.s+v*h.c)<1.9+pad) return true;
    }
    return false;
  }
  return {lots,route,path,inside,count:Number(raw),study,walks};
}

// Depth-only outline shared by distant lots. Preserve the chimney, curved
// eaves and gable overhangs. The visible roof and snow never use this mesh.
function villageCaster(winter,forest){
  const parts=[box(4.1,2.85,3.32).translate(0,1.25,0),
    box(.63,1.57,.68).translate(1.26,4.14,-.81),
    box(.76,winter?.29:.16,.79).translate(1.26,winter?4.94:4.86,-.81),
    box(1.58,.36,.95).translate(0,.18,2.08)];
  const y=x=>forest?4.876-1.6*x+.28*x*x:4.55-1.08*x+.095*x*x;
  const gable=new T.Shape();
  gable.moveTo(-2,2.55);gable.lineTo(-2,2.77);gable.lineTo(0,y(0));
  gable.lineTo(2,2.77);gable.lineTo(2,2.55);gable.closePath();
  parts.push(new T.ExtrudeGeometry(gable,{depth:3.26,bevelEnabled:false}).translate(0,0,-1.63));
  for(const s of [-1,1]) for(let i=0;i<4;i++){
    const step=2.57/4,a=i*step,b=a+step,dy=y(b)-y(a);
    parts.push(box(Math.hypot(step,dy)+.1,winter?.53:.35,4.4,1,1,3)
      .rotateZ(s*Math.atan2(dy,step)).translate(s*(a+b)/2,(y(a)+y(b))/2+(winter?.17:.09),0));
  }
  parts.push(box(.31,.28,4.46,1,1,3).translate(0,y(0)+(winter?.34:.25),0));
  return mergeGeos(parts);
}

// Three r128 builds its colour list before drawing shadows. Scope the
// depth-only instances and counters to the village's shadow pass, restoring
// the renderer even if a draw fails. Never pause or cache the shadow map.
function villageShadowPass(scene,models,forest){
  const stats={calls:0,tris:0,passes:0};
  const geometry=gfxLow?[]:[villageCaster(false,forest)];
  const batch=gfxLow?null:new T.InstancedMesh(geometry[0],new T.MeshBasicMaterial(),models.length);
  if(batch){
    batch.count=0;batch.visible=false;batch.castShadow=true;batch.frustumCulled=false;
    scene.add(batch);
  }
  // Twelve stationary lots. Upload matrices only when the set changes.
  let previousMask=-1;
  function sync(enabled){
    if(!batch) return;
    let mask=0;
    for(let i=0;i<models.length;i++){
      const h=models[i].model,proxy=enabled && h.root.visible && models[i].proxy;
      h.fixed.castShadow=h.leaf.castShadow=h.distant.castShadow=h.cap.castShadow=h.panes.castShadow=!proxy;
      if(proxy) mask|=1<<i;
    }
    const idx=+(season==='winter');
    if(!geometry[idx]) geometry[idx]=villageCaster(true,forest);
    batch.geometry=geometry[idx];
    if(previousMask===mask) return;
    previousMask=mask;batch.count=0;
    for(let i=0;i<models.length;i++) if(mask & (1<<i)){
      const root=models[i].model.root;
      root.updateMatrix();
      batch.setMatrixAt(batch.count++,root.matrix);
    }
    batch.instanceMatrix.needsUpdate=true;
  }
  let original;
  function shadow(lights,world,camera){
    if(world!==scene || !lights.length) return original.call(this,lights,world,camera);
    const info=renderer.info.render,calls=info.calls,tris=info.triangles;
    batch.visible=batch.count>0;
    try {return original.call(this,lights,world,camera);}
    finally {
      batch.visible=false;
      stats.calls+=info.calls-calls;stats.tris+=info.triangles-tris;
      if(info.calls>calls) stats.passes++;
    }
  }
  function draw(render){
    stats.calls=stats.tris=stats.passes=0;
    const map=renderer.shadowMap;
    if(!batch || !map.enabled || !map.render) return render();
    original=map.render;map.render=shadow;
    try {return render();} finally {map.render=original;}
  }
  return {draw,sync,stats,batch};
}

// Batch only identical, non-shadow-casting parts of distant cottages.
// Test each original bounding sphere so an off-camera street costs no extra
// triangles. The full-detail and original shadow paths keep normal culling.
function villageInstances(scene,models){
  const groups=[],frustum=new T.Frustum(),vp=new T.Matrix4(),sphere=new T.Sphere();
  for(const key of ['distant','panes','cap']){
    const byGeometry=new Map();
    for(const {model} of models){
      const g=model[key].geometry;
      if(!byGeometry.has(g)) byGeometry.set(g,[]);
      byGeometry.get(g).push(model);
    }
    for(const [g,lots] of byGeometry){
      if(lots.length<2) continue;
      const mesh=new T.InstancedMesh(g,lots[0][key].material,lots.length);
      mesh.frustumCulled=false;mesh.visible=false;mesh.receiveShadow=true;
      scene.add(mesh);
      groups.push({mesh,lots,key,mask:0});
    }
  }
  function draw(render){
    cam.updateMatrixWorld();
    frustum.setFromProjectionMatrix(vp.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
    try {
      for(const group of groups){
        const {mesh,lots,key}=group;
        let mask=0;
        for(let i=0;i<lots.length;i++){
          const h=lots[i],part=h[key];
          if(!h.root.visible || !part.visible || part.castShadow) continue;
          h.root.updateMatrixWorld();
          sphere.copy(part.geometry.boundingSphere).applyMatrix4(part.matrixWorld);
          if(frustum.intersectsSphere(sphere)) mask|=1<<i;
        }
        if(mask!==group.mask){
          group.mask=mask;mesh.count=0;
          for(let i=0;i<lots.length;i++) if(mask & (1<<i)) mesh.setMatrixAt(mesh.count++,lots[i][key].matrixWorld);
          mesh.instanceMatrix.needsUpdate=true;
        }
        mesh.visible=mask!==0;
        for(let i=0;i<lots.length;i++) if(mask & (1<<i)) lots[i][key].visible=false;
      }
      return render();
    } finally {
      for(const {mesh,lots,key,mask} of groups){
        mesh.visible=false;
        for(let i=0;i<lots.length;i++) if(mask & (1<<i)) lots[i][key].visible=true;
      }
    }
  }
  return {groups,draw};
}

// Count backing stores once, including instance matrices. Excludes texture,
// JS object and driver allocation overhead. Both LODs are resident.
// Compress shared static attributes once, after shaping and tinting. Preserve
// floating-point UVs, positions and any colours with HDR highlights.
function villagePack(models){
  const packed=new Map();
  for(const {model} of models) model.root.traverse(o=>{
    if(!o.isMesh)return;
    for(const name of ['normal','coat','color']){
      const a=o.geometry.attributes[name];
      if(!a || !(a.array instanceof Float32Array))continue;
      if(!packed.has(a)){
        const n=name==='normal',id=name==='coat',scale=n?127:id?1:255;
        const valid=a.array.every(v=>id?Number.isInteger(v)&&v>=0&&v<=255:v>=(n?-1:0)&&v<=1);
        const Type=n?Int8Array:Uint8Array;
        packed.set(a,valid?new T.BufferAttribute(Type.from(a.array,v=>Math.round(v*scale)),a.itemSize,!id):a);
      }
      o.geometry.setAttribute(name,packed.get(a));
    }
  });
}

function villageBytes(models,instances){
  const buffers=new Set();
  for(const {model} of models) model.root.traverse(o=>{
    if(!o.isMesh) return;
    for(const attr of Object.values(o.geometry.attributes)) buffers.add(attr.array.buffer);
    if(o.geometry.index) buffers.add(o.geometry.index.array.buffer);
  });
  if(instances) for(const {mesh} of instances.groups) buffers.add(mesh.instanceMatrix.array.buffer);
  let bytes=0;
  for(const buffer of buffers) bytes+=buffer.byteLength;
  return bytes;
}

function villageBuild(plan,scene,m,blocks,asset,params=new URLSearchParams(location.search)){
  const preview=asset?.parts.garden && ['1','2','3'].includes(params.get('settlement'));
  let phase=preview?Number(params.get('settlement')):0,street=null;
  const at=m.field.at,models=[],amber=new T.Color('#ff9f3c');
  const decor=[];
  function piece(g,c,k){
    decor.push(fac(g,c,decor.length+247));islandTag(decor,decor.length-1,k);
  }
  // Compass rose flush with the central plaza. Follow every rise in the turf.
  function paving(g,c){
    const p=g.attributes.position;
    for(let i=0;i<p.count;i++) p.setY(i,at(p.getX(i),p.getZ(i))+.022);
    piece(g,c,'stone');
  }
  for(let i=0;i<36;i++){
    const a=i*Math.PI/18;
    paving(new T.RingGeometry(2.28,2.63,3,1,a,.165).rotateX(-Math.PI/2).translate(0,0,25),i%3?'#d7c19a':'#ab8968');
  }
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4;
    for(const s of [-1,1]){
      const g=new T.BufferGeometry(),v=[0,0,0,s*.34,0,.39,0,0,i%2?1.33:2.08];
      g.setAttribute('position',new T.Float32BufferAttribute(v,3));
      g.setIndex(s>0?[0,2,1]:[0,1,2]);
      paving(g.rotateY(a).translate(0,0,25),s>0?'#f3d9a1':'#997358');
    }
  }
  const compareShop=plan.study && preview && phase===3 && params.has('bakery');
  const pennants=[];
  // Roadside lanterns and two lines of bunting mark the ends of the square.
  for(const z of [18.5,30.2]){
    // Keep the oven visible from the street in both sides of the comparison.
    const end=compareShop && z===18.5?1.45:3.1, count=end===3.1?18:13;
    for(const x of [-3.1,end]){
      const y=at(x,z);
      piece(cyl(.067,.105,3.38,8).translate(x,y+1.66,z),'#854626','wood');
      piece(cyl(.19,.24,.46,8).translate(x,y+.22,z),'#927a67','stone');
      piece(cyl(.16,.14,.31,6).translate(x,y+3.46,z),'#ffce69','glass');
      piece(cyl(.035,.25,.19,6).translate(x,y+3.71,z),'#466762','metal');
      blocks.push([x,z,.48]);
    }
    const firstFlag=decor.length;
    for(let i=0;i<count;i++){
      const t=2*(i+.5)/count-1,x=-3.1+(end+3.1)*(t+1)/2,y=at(-3.1,z)+(at(end,z)-at(-3.1,z))*(t+1)/2+2.69+.51*t*t;
      piece(box(.354,.027,.025).rotateZ(.33*t).translate(x,y,z),'#82502f','rope');
      piece(cyl(.14,.012,.31,3).rotateZ(.33*t).translate(x,y-.15,z),['#df6041','#ffcf59','#f5e4bd','#318b80'][i%4],'cloth');
    }
    if(preview) pennants.push(...decor.splice(firstFlag));
  }
  islandMix(decor,'stone',scene);
  const flags=preview?islandMix(pennants,'cloth',scene):null;
  const started=performance.now(),shared=!!asset || params.get('share')!=='0';
  let library=asset?rowanLibrary(asset.parts):shared?cottageLibrary():null;
  const bakery=plan.study && preview && phase===3 && asset.bakery;
  const keep=blocks.length;
  for(const h of plan.lots){
    const {x,z,c,s}=h,y=at(x,z),scale=1.07;
    const floor=(u,v)=>(at(x+scale*(c*u+s*v),z+scale*(c*v-s*u))-y)/scale;
    const garden=!!asset?.parts.garden && !models.length && params.get('garden')!=='0';
    const finish=preview && models.length<2?[4,0][models.length]:h.paint;
    const shop=!!bakery && models.length===1;
    const model=shop?rowanLibrary(bakery).place(floor,2):shared?library.place(floor,finish,garden):cottageBuild(floor,h.paint,true);
    model.root.scale.setScalar(scale);model.root.position.set(x,y,z);model.root.rotation.y=h.turn;
    scene.add(model.root);
    const {walls,frontage}=villageWalls(h,model,scale,m,shop,preview);
    models.push({model,walls,frontage,shop});
  }
  if(compareShop) villagePack(models);
  const instances=shared && !gfxLow?villageInstances(scene,models):null;
  const transfer=asset?'GLB '+Math.round(asset.load)+' + '+Math.round(asset.decode)+' ms':'';
  const profile={ms:performance.now()-started,bytes:villageBytes(models,instances),shapes:shared?library.shapes+Number(!!bakery):models.length};
  library=null; // Release the construction templates and temporary tint ranges.
  m.points=plan.route.map(([x,z])=>new T.Vector3(x,at(x,z),z));
  const controls=document.createElement('div'),out=document.createElement('output');
  controls.style.cssText='display:flex!important;position:fixed;top:max(12px,env(safe-area-inset-top));left:50%;transform:translateX(-50%);z-index:42;padding:4px;gap:3px;border-radius:26px;background:#213439dd';
  out.style.cssText='display:block!important;position:fixed;top:calc(68px + env(safe-area-inset-top));left:50%;transform:translateX(-50%);z-index:42;background:#182e35db;color:#fff9de;border-radius:12px;padding:6px 12px;white-space:pre;font:600 11px/1.45 ui-monospace,monospace;text-align:center;pointer-events:none';
  out.hidden=false;
  document.body.appendChild(controls);document.body.appendChild(out);
  // Terrain paint and vegetation are baked on load. Rebuild on every change.
  const keys=plan.study?[]:[0,1,6,12],buttons=[];
  if(plan.study){
    for(const letter of 'ABCD'){
      const b=document.createElement('button'),active=letter===plan.study;
      b.type='button';b.textContent=letter;
      b.setAttribute('aria-label','Bylayout '+letter);b.setAttribute('aria-pressed',String(active));
      b.style.cssText='border:0;border-radius:50%;width:44px;height:44px;font:800 17px system-ui;touch-action:manipulation;color:'+(active?'#432b18;background:#ffcd61':'#fff8df;background:transparent');
      b.onclick=()=>{
        if(active)return;
        const url=new URL(location.href);url.searchParams.set('angles',letter);
        if(phase)url.searchParams.set('settlement',phase);
        location.assign(url.href);
      };
      controls.appendChild(b);
    }
    if(!params.has('profile')) out.style.cssText='display:none!important';
  }
  for(const n of keys){
    const b=document.createElement('button');b.type='button';b.textContent=String(n);
    b.setAttribute('aria-label',n+' hus');
    b.style.cssText='border:0;border-radius:50%;width:44px;height:44px;font:800 17px system-ui;touch-action:manipulation';
    controls.appendChild(b);buttons.push(b);
  }
  const detail=document.createElement('button');
  const shadow=villageShadowPass(scene,models,asset?.parts.forest);
  let automatic=params.get('lod')!=='0',simple=params.get('caster')!=='full';
  const caster=document.createElement('button');
  caster.style.cssText='border:0;border-radius:22px;padding:0 7px;background:#fff8df;color:#432b18;font:700 12px system-ui;touch-action:manipulation';
  function shadowLabel(){
    caster.textContent=simple?'S↓':'S1:1';
    caster.title=simple?'Förenklade skuggor':'Detaljerade skuggor';
    caster.setAttribute('aria-label','Förenklade skuggor');
    caster.setAttribute('aria-pressed',String(simple));
  }
  caster.onclick=()=>{simple=!simple;shadowLabel();reset();};
  detail.style.cssText='border:0;border-radius:22px;padding:0 10px;background:#fff8df;color:#432b18;font:700 14px system-ui;touch-action:manipulation';
  function label(){
    detail.textContent=automatic?'Auto':'Full';
    detail.setAttribute('aria-label','Automatisk detaljnivå');
    detail.setAttribute('aria-pressed',String(automatic));
  }
  label();controls.appendChild(detail);
  if(!gfxLow){shadowLabel();controls.appendChild(caster);}
  detail.onclick=()=>{automatic=!automatic;label();reset();};
  const stageButton=preview?document.createElement('button'):null;
  if(stageButton){
    stageButton.type='button';
    stageButton.style.cssText='display:block!important;position:fixed;left:12px;bottom:calc(132px + env(safe-area-inset-bottom));z-index:42;border:2px solid #fff9dd;border-radius:22px;padding:0 15px;height:44px;background:#254e46;color:#fff9dd;font:700 14px system-ui;touch-action:manipulation';
    stageButton.onclick=compareShop?()=>{
      const url=new URL(location.href);
      url.searchParams.set('bakery',bakery?'0':'1');
      location.assign(url.href);
    }:()=>{phase=phase%3+1;select(count);};
    document.body.appendChild(stageButton);
  }
  const times=new Float32Array(4096);
  let count=0,last=0,start=0,frames=0,draws=0,tris=0,walking=false,finished=false;
  let depthCalls=0,depthTris=0,passes=0;
  function reset(){
    last=start=frames=draws=tris=0;walking=finished=false;out.textContent='';
  }
  function select(n){
    blocks.length=keep;count=n;
    models.forEach(({model,walls},i)=>{
      model.root.visible=i<n;
      if(i<n) blocks.push(...walls);
    });
    if(preview){
      const state=settlementPreview(phase);
      // The oven and serving counter are part of the building in this version.
      const pieces=settlementPlan(state,count).filter(p=>!bakery || p.lot!==1);
      if(street) street.dispose();
      street=settlementBuild(scene,at,plan.lots,pieces);
      blocks.push(...street.blocks);
      flags.visible=count>=2 && state.commons.market;
      for(const [i,{model,frontage}] of models.entries()) if(model.garden){
        model.garden.visible=pieces.some(a=>a.lot===i && a.part==='garden');
        if(model.garden.visible) blocks.push(...frontage);
      }
      profile.bytes=villageBytes(models,instances);
      for(const mesh of [flags,street.mesh]) if(mesh){
        for(const a of Object.values(mesh.geometry.attributes)) profile.bytes+=a.array.byteLength;
      }
      stageButton.textContent=phase+' / 3  ·  '+['Nystart','Grannar','Torgdag'][phase-1]+'  ›';
      stageButton.setAttribute('aria-label','Byt bystadium');
      if(compareShop){
        stageButton.textContent=bakery?'Visa gamla huset':'Visa bageriet';
        stageButton.setAttribute('aria-label',stageButton.textContent);
      }
    }
    buttons.forEach((b,i)=>{
      const active=keys[i]===n;
      b.setAttribute('aria-pressed',String(active));b.style.background=active?'#ffcd61':'transparent';b.style.color=active?'#432b18':'#fff8df';
    });
    reset();
  }
  function frame(night,p=pip.position,overview=false){
    // On Ultra, keep the same visible mesh for the entire walk. Three still
    // frustum-culls each mesh, and distant shadows remain instanced.
    const ultra=GFX_NAMES[gfxLv]==='ultra';
    for(let i=0;i<count;i++){
      const h=models[i].model;
      // Both meshes are resident. The village cameras face -Z. Reach down
      // the street without paying for the same distance behind the player.
      const dx=p.x-h.root.position.x,dz=p.z-h.root.position.z;
      const exit=!h.distant.visible;
      const width=exit?9.5:8,depth=dz>0?(exit?20:18):(exit?7:6);
      const far=automatic && (overview || (!ultra && dx*dx/(width*width)+dz*dz/(depth*depth)>1));
      // Keep the original shadow budget independent of the visible mesh.
      const radius=models[i].proxy?6:7;
      // The Hazel proxy has no cross gable. Use the actual shop silhouette.
      models[i].proxy=!models[i].shop && (overview || dx*dx+dz*dz>radius*radius);
      h.distant.visible=far;
      h.fixed.visible=h.leaf.visible=!far;
      h.panes.visible=!far || night>0;
      if(far) h.distant.geometry.setDrawRange(0,night>0?h.opaque:Infinity);
      if(h.blooms) { h.bedSnow.visible=h.garden.visible && season==='winter'; h.blooms.visible=h.garden.visible && !h.bedSnow.visible; }
      h.cap.visible=season==='winter';h.lit.emissive.copy(amber).multiplyScalar(night);
    }
    shadow.sync(simple && automatic);
  }
  function report(now,summary){
    if(!frames) return;
    const sample=times.slice(0,Math.min(frames,times.length)).sort();
    const p95=sample[Math.ceil(sample.length*.95)-1];
    out.textContent=(summary?'✓ ':'')+Math.round(1000*frames/(now-start))+' fps  ·  p95 '+p95.toFixed(1)+' ms\n'+Math.round(draws/frames)+' draws  ·  '+Math.round(tris/frames/1000)+'k tris';
    const minutes=Math.floor((360+dayFrac()*1440)%1440);
    out.textContent+='\n'+String(Math.floor(minutes/60)).padStart(2,'0')+':'+String(minutes%60).padStart(2,'0')+(timeHold?' Ⅱ':' ▶')+
      (gfxLow?' · skugga av':' · S '+Math.round(depthCalls/frames)+' / '+Math.round(depthTris/frames/1000)+'k · '+(passes/frames).toFixed(1)+'×');
    if(params.has('profile')) out.textContent+='\n'+profile.shapes+' mallar · '+(profile.bytes/1048576).toFixed(2)+' MiB · '+Math.round(profile.ms)+' ms';
    if(transfer && params.has('profile')) out.textContent+='\n'+transfer;
  }
  function measure(now,onTour){
    if(onTour&&!walking){reset();walking=true;}
    if(finished) return;
    if(!last || now-last>1000){last=start=now;frames=draws=tris=0;return;}
    if(!frames) depthCalls=depthTris=passes=0;
    depthCalls+=shadow.stats.calls;depthTris+=shadow.stats.tris;passes+=shadow.stats.passes;
    times[frames%times.length]=now-last;last=now;frames++;
    draws+=renderer.info.render.calls;tris+=renderer.info.render.triangles;
    if(walking&&!onTour){report(now,true);finished=true;return;}
    if(now-start>=1500 && !walking){report(now,false);last=start=now;frames=draws=tris=0;}
    else if(walking && frames%30===0) report(now,false);
  }
  select(plan.count);
  return {select,models,stageButton,buttons,keys,detail,caster,shadow,instances,profile,frame,measure,reset,out};
}

// Keep the service counter and doorway clearances proportional in scale studies.
function villageWalls({x,z,c,s},model,scale,m,shop,preview){
  const at=m.field.at,k=scale/1.07;
  const walls=[];
  if(model.garden){
    // Leave the central stair and the path at z=17.4 free.
    for(const sign of [-1,1]) for(const u of [1.32,1.98])
      walls.push([x+scale*(c*sign*u+s*2.59),z+scale*(c*2.59-s*sign*u),.69]);
    for(const v of [.72,1.43])
      walls.push([x+scale*(c*2.42+s*v),z+scale*(c*v-s*2.42),.46]);
  }
  const frontage=preview?walls.splice(0):[];
  for(const u of [-1.76,-.88,0,.88,1.76]) for(const v of [-1.33,-.44,.44,1.33])
    walls.push([x+k*(c*u+s*v),z+k*(c*v-s*u),.73*k]);
  for(const u of [-2.8,2.8]) for(const v of [-2.42,2.42]){
    const a=x+k*(c*u+s*v),b=z+k*(c*v-s*u);
    m.anchors.push([a,b,at(a,b)]);
  }
  if(shop){
    // The service window projects south and east. Keep the centre steps open.
    for(const u of [1.25,2.07,2.89,3.32]) for(const v of [.55,1.31,2.08,2.57])
      walls.push([x+scale*(c*u+s*v),z+scale*(c*v-s*u),.58*k]);
    // Kindling bin, paddle handles and flour pallet rotate with the shop.
    for(const [u,v,r] of [[-2.51,1.93,.48],[1.14,2.95,.32],[2.15,2.98,.39],[2.74,2.98,.39]])
      walls.push([x+scale*(c*u+s*v),z+scale*(c*v-s*u),r*k]);
    // The bake room now runs the full width behind the counter.
    for(const u of [2.34,3.08]) for(const v of [-1.23,-.36])
      walls.push([x+scale*(c*u+s*v),z+scale*(c*v-s*u),.58*k]);
    for(const u of [-1.83,-1.09])
      walls.push([x+scale*(c*u+s*2.08),z+scale*(c*2.08-s*u),.55*k]);
  }
  return {walls,frontage};
}
