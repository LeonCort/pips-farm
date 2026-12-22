// The main island uses a flat road mask. Here the height mesh already
// separates trail and lawn, so sample its meadow paint directly in world space.
function terrainMeadowFinish(blade){
  const m=islandScatterFinish('grass',blade?T.DoubleSide:T.FrontSide);
  if(!islandCinema || !islandCoats) return m;
  m.customProgramCacheKey=()=>blade?'valley-blades':'valley-turf';
  m.onBeforeCompile=sh=>{
    sh.uniforms.uPigment=cinema.pigment;
    sh.uniforms.uTurf=cinema.turf;
    sh.uniforms.uMeadowWind=meadowWind;
    sh.vertexShader=meadowWave+'varying vec2 vPatch; varying float vBreeze;\n'+sh.vertexShader
      .replace('#include <begin_vertex>',`
        #include <begin_vertex>
        vPatch=position.xz;
        vBreeze=meadowCrest(vPatch);
        ${blade?'transformed.x+=.09*vBreeze*color.b;':''}
      `);
    sh.fragmentShader=meadowSurface()+'uniform sampler2D uTurf; varying vec2 vPatch; varying float vBreeze;\n'+sh.fragmentShader
      .replace('#include <color_fragment>',`
        #include <color_fragment>
        vec3 paint=texture2D(uPigment,vPatch*.076).rgb;
        float growth=meadowGrowth(paint);
        float tuft=texture2D(uTurf,vPatch*.16+.027*(paint.rg-.5)).r-.502;
        vec3 tint=meadowTint(growth)*(1.-.11*growth);
        tint*=1.+tuft*vec3(.86,.64,.34)*(1.12-.45*growth);
        float lawn=smoothstep(.01,.17,vColor.g-vColor.r);
        diffuseColor.rgb*=mix(vec3(1.),tint*(1.+vBreeze*vec3(.32,.19,.055)*(.45+paint.g)),lawn);
      `);
  };
  return m;
}

function terrainPlants(scene,meadow){
  const pose=new T.Object3D(), count=gfxLv===2?90:40;
  for(const [name,finish] of [['flower','petal'],['fern','leaf'],['moss','moss'],['clover','leaf']]){
    const mesh=new T.InstancedMesh(woodlandPlant(name),islandScatterFinish(finish,T.DoubleSide),count);
    mesh.name=name;mesh.count=0;mesh.receiveShadow=true;mesh.frustumCulled=false;
    const seed=name.charCodeAt(1)+name.length;
    for(let i=0;i<count*3 && mesh.count<count;i++){
      const z=hash(i,seed)*17-4;
      const x=meadow.stream.center(z)+(i%2?1:-1)*(meadow.stream.width(z)+.54+5*Math.pow(hash(i,seed+20),2));
      if(meadow.valley && (meadow.valley.radius(x,z)<1.07 || meadow.face(x,z))) continue;
      if(meadow.river.approach(x,z) || meadow.distance(x,z)<1.07 || meadow.edge(x,z)>-3 || meadow.stream.bank(x,z)<.49) continue;
      woodlandPlace(mesh,pose,x,meadow.field.at(x,z),z,hash(i,54)*6.28,.68+.69*hash(i,89));
    }
    scene.add(mesh);
  }
}

/* Leon, 2026-12-14. An isolated walk from a meadow camp to a summit.
   Reuse Island actors and finishes, but no unlocks, game clock or save handlers. */
const terrainRefine=new URLSearchParams(location.search).get('polish')!=='previous';
function terrainTreeView(trees,p,eye,overview,dt){
  const dx=eye.x-p.x,dz=eye.z-p.z,len2=dx*dx+dz*dz,rate=1-Math.exp(-dt*14);
  for(const tree of trees){
    // Project onto the real sightline, including side and reverse views.
    const tx=tree.x-p.x,tz=tree.z-p.z;
    const t=terrainRefine?(len2>.0001?(tx*dx+tz*dz)/len2:0):(dz>.01?tz/dz:0);
    let target=1;
    if(!overview && t>0 && t<1){
      const y=p.y+.65+(eye.y-p.y-.65)*t;
      const d=terrainRefine?Math.sqrt((tx-dx*t)**2+(tz-dz*t)**2):Math.abs(tx-dx*t);
      if(y>tree.g.position.y-.42 && y<tree.top+.24)
        target=smooth(tree.radius*.6,tree.radius+.21,d-(tree.g.userData.crownMargin||0));
    }
    if(tree.tentPreview||tree.plotVeil)target=0;
    if(target===1 && tree.alpha===1) continue;
    if(!tree.parts){
      tree.parts=[];
      tree.g.traverse(o=>{
        if(!o.isMesh) return;
        const base=o.material, veil=base.clone();
        veil.onBeforeCompile=base.onBeforeCompile;
        veil.customProgramCacheKey=base.customProgramCacheKey;
        veil.transparent=true;veil.depthWrite=true;
        tree.parts.push({o,base,veil,crown:o.userData.y0!==undefined});
      });
    }
    tree.alpha+=(target-tree.alpha)*rate;
    if(target===1 && tree.alpha>.995) tree.alpha=1;
    if(target===0 && tree.alpha<.01) tree.alpha=0;
    for(const part of tree.parts){
      // Many overlapping leaf layers stay opaque even at low alpha.
      // Clear those layers fully, but keep the collision trunk visible.
      part.o.visible=!part.crown || tree.alpha>0;
      part.veil.opacity=(part.crown?tree.alpha:.34+.66*tree.alpha)*part.base.opacity;
      part.o.material=tree.alpha===1?part.base:part.veil;
    }
  }
}

// The lab has its own loop. Feed the campaign clump shader roots from the
// height mesh. No global road texture, flat plaza exclusion or second grass pass.
// A seed cannot cross its circular fade boundary before Pip has travelled
// the distance to that boundary. Keep interior slots and their sampled roots.
// A cut, recolour, teleport or radius change invalidates all certificates.
function islandMovingGrass(root){
  const g=GR.mesh.geometry,a=g.attributes.aI,r=g.attributes.aRoot,L=GR.L;
  const seeds=a.array.slice(),n=seeds.length/4;
  const slot=new Int32Array(n),owner=new Int32Array(n),until=new Float32Array(n),limit=new Float32Array(n);
  for(let i=0;i<n;i++){
    const rank=seeds[4*i+2]*17;
    limit[i]=6.22+12.8*(rank-Math.floor(rank));
  }
  let cx,cz,range,travel=0,count=0;
  a.setUsage(T.DynamicDrawUsage);
  update.invalidate=()=>{cx=undefined;};
  return update;
  function update(){
    const focus=GR.u.uGFocus.value,x=Math.round(focus.x*2)*.5,z=Math.round(focus.z*2)*.5;
    const reach=GR.u.uGFade.value.y+.42;
    if(cx===x && cz===z && range===reach)return;
    const step=Math.hypot(x-cx,z-cz);
    // Even at maximum range, a normal step cannot wrap a visible seed
    // directly into the opposite edge of the 34 m repeat.
    const reset=cx===undefined || step>1 || range!==reach || travel>1024;
    if(reset){slot.fill(-1);until.fill(0);count=travel=0;}
    else travel+=step;
    cx=x;cz=z;range=reach;
    let dirty=reset;
    for(let i=0;i<n;i++){
      if(until[i]>travel)continue;
      const k=i*4,dx=seeds[k]-x,dz=seeds[k+1]-z;
      const wx=seeds[k]-L*Math.round(dx/L),wz=seeds[k+1]-L*Math.round(dz/L);
      const distance=Math.sqrt((wx-x)**2+(wz-z)**2),radius=Math.min(reach,limit[i]);
      until[i]=travel+Math.abs(distance-radius)-.001;
      const j=slot[i];
      if(distance<=radius){
        if(j>=0 || !root(wx,wz,count,k))continue;
        slot[i]=count;owner[count]=i;
        for(let b=0;b<4;b++)a.array[count*4+b]=seeds[k+b];
        count++;dirty=true;
      }else if(j>=0){
        count--;slot[i]=-1;
        if(j!==count){
          owner[j]=owner[count];slot[owner[j]]=j;
          a.array.copyWithin(j*4,count*4,count*4+4);
          r.array.copyWithin(j*4,count*4,count*4+4);
          dirty=true;
        }
      }
    }
    g.instanceCount=count;
    if(dirty && count){
      a.updateRange.count=r.updateRange.count=count*4;
      a.needsUpdate=r.needsUpdate=true;
    }
  }
}

function terrainGrass(scene,meadow,layer,col) {
  const f=meadow.field, stride=f.nx+1, mask=new Uint8Array(layer.length);
  for(let i=0;i<layer.length;i++){
    if(layer[i]!==0 || col.getY(i)-col.getX(i)<.07) continue;
    const x=f.x0+i%stride*f.step,z=f.z0+Math.floor(i/stride)*f.step;
    if(meadow.world?.yard?.study?.bare(x,z) || meadow.world?.retreat?.bare(x,z) || meadow.world?.yard?.previous && meadow.world.yard.bare(x,z)) continue;
    if(meadow.edge(x,z)>-2 || meadow.distance(x,z)<.69 || (meadow.terrainWall||meadow.wall)(x,z) ||
       meadow.headwater(x,z) || !f.walkable(x,z,.72)) continue;
    if(meadow.world && meadow.world.village && meadow.world.village.inside(x,z)) continue;
    if(meadow.world?.brook?.mill && meadow.world.brook.inside(x,z,-.48)) continue;
    if(meadow.world && meadow.world.lot && Math.abs(x-meadow.world.lot.x)<2.35 && Math.abs(z-meadow.world.lot.z)<2.1) continue;
    if(meadow.world && (meadow.world.bank(x,z)<.23 || meadow.world.shore(x,z)>.13)) continue;
    if(!meadow.world && z<5.4 && f.values[i]<1.96) continue;
    mask[i]=1;
  }
  // The cut mask lives in yard space. Only update after a swing, never on a camera move.
  const yard=meadow.world?.yard;
  if(yard && !yard.previous && !yard.study?.landing){
    // RGBA keeps the growth and path channels readable on WebGL 1 as well.
    // Red grows wild grass, green cuts the lawn under finished path sections.
    const data=new Uint8Array(128*128*4);
    const tex=new T.DataTexture(data,128,128,T.RGBAFormat);
    tex.magFilter=tex.minFilter=T.LinearFilter;
    yard.wild=tex;
    yard.cutMask=(nodes,left,progress,tilled=0)=>{
      data.fill(0);
      for(const n of nodes)if(n.kind==='grass' && left(n)){
        const a=(n.x-16)*4,b=(n.z+16)*4;
        for(let x=Math.floor(a)-4;x<=a+4;x++)for(let y=Math.floor(b)-4;y<=b+4;y++){
          if(x<0||y<0||x>=128||y>=128)continue;
          const i=(y*128+x)*4;
          data[i]=Math.max(data[i],255*(1-smooth(1.6,4,Math.hypot(x+.5-a,y+.5-b))));
        }
      }
      // Each completed square displaces the turf beneath it.
      for(let i=0;i<tilled;i++){
        const [gx,gz]=yard.plots[0],a=(gx+i%3-1-16)*4,b=(gz+.84*(Math.floor(i/3)-1)+16)*4;
        for(let x=Math.floor(a)-2;x<=a+2;x++)for(let y=Math.floor(b)-2;y<=b+2;y++)
          data[(y*128+x)*4+1]=255;
      }
      progress.forEach((steps,i)=>{
        if(!steps)return;
        const id=i?campLinks[i-1].id:'path',a=northSection(0,id),b=northSection(1,id);
        for(let y=0;y<128;y++){
          const t=((y+.5)/4-16-a.z)/(b.z-a.z);
          if(t<0||t>steps/3)continue;
          const row=northSection(t,id);
          for(let x=60;x<76;x++){
            const d=Math.abs(16+(x+.5)/4-row.x);
            data[(y*128+x)*4+1]=255*(1-smooth(row.w-.02,row.w+.13,d));
          }
        }
      });
      tex.needsUpdate=true;
    };
  }
  // Allocate the largest window once. Range changes only compact its seeds.
  GR.L=34;
  grBuild(gfxLv===2?32:16);
  const mesh=GR.mesh,g=mesh.geometry,u=GR.u,mat=mesh.material;
  const roots=new T.InstancedBufferAttribute(new Float32Array(GR.N*4),4);
  g.setAttribute('aRoot',roots.setUsage(T.DynamicDrawUsage));
  const base=mat.onBeforeCompile;
  mat.customProgramCacheKey=()=>yard?.study?.landing?'landingSweep':yard?.wild?'islandTurfWild':'islandTurfSlope';
  mat.onBeforeCompile=sh=>{
    base(sh);
    const src=sh.vertexShader, start=src.indexOf('vec2 guv ='),end=src.indexOf('float endDist=',start);
    if(start<0 || end<0) throw Error('Terrain grass root shader changed');
    sh.vertexShader='attribute vec4 aRoot;\n'+src.slice(0,start)+`
      vec3 patchPaint=texture2D(uPigment,groot*.076).rgb;
      float growth=meadowGrowth(patchPaint),gd=1.;
      `+src.slice(end);
    if(yard?.wild){
      sh.uniforms.uWild={value:yard.wild};
      sh.vertexShader='uniform sampler2D uWild;\n'+islandPatch(sh.vertexShader,'float gh = uGH',
        `vec2 yardUV=${yard.study?.landing?'(groot+vec2(48.))/96.':'(groot-vec2(16.,-16.))/32.'};
        vec2 yardMask=texture2D(uWild,yardUV).rg;
        if(any(lessThan(yardUV,vec2(0.)))||any(greaterThan(yardUV,vec2(1.))))yardMask=vec2(0.);
        float wild=yardMask.r*smoothstep(.22,.92,length(groot-uGPush[0].xy));
        float gh = (uGH + .74*wild)*(1.-yardMask.g)`);
      // Keep the meadow's tint and gusts. Keep tall tips from folding flat in strong wind.
      sh.vertexShader=islandPatch(sh.vertexShader,'float gbl = length(gb);',
        `gb*=1.-.32*wild;
         vColor.rgb*=mix(vec3(1.),vec3(.94,1.,.88),wild*gt);
         float gbl = length(gb);`);
    }
    if(yard?.study?.landing){
      sh.uniforms.uSweep={value:yard.study.sweep};
      sh.uniforms.uCutEdge=yard.study.cutEdge;
      sh.uniforms.uPlot={value:yard.study.plotFade};
      sh.vertexShader='uniform vec4 uSweep,uPlot; uniform float uCutEdge;\n'+islandPatch(sh.vertexShader,'float wild=yardMask.r',
        `float bow=0.;
         if(uCutEdge>-2.){
           vec2 rel=(groot-uSweep.xy)/1.58;
           if(dot(rel,rel)<1.){
             float across=dot(rel,uSweep.zw);
             float ahead=dot(rel,vec2(-uSweep.w,uSweep.z));
             float fall=smoothstep(0.,.52,uCutEdge-across*(1.-.38*ahead));
             bow=4.*fall*(1.-fall)*yardMask.r;
             yardMask.r*=1.-fall;
           }
         }
         if(all(greaterThan(groot,uPlot.xy))&&all(lessThan(groot,uPlot.zw)))
           yardMask=vec2(yardMask.r*.1,max(yardMask.g,.65));
         float wild=yardMask.r`);
      sh.vertexShader=islandPatch(sh.vertexShader,'float gbl = length(gb);',
        'gb+=uSweep.zw*bow*1.14; float gbl = length(gb);');
    }
    sh.vertexShader=islandPatch(sh.vertexShader,'gt * gh * (1.0 -','aRoot.w + gt * gh * (1.0 -');
    sh.vertexShader=islandPatch(sh.vertexShader,'gtx.rgb * texture2D(gDet, guv).rgb','aRoot.rgb');
  };
  mesh.name='Meadow';scene.add(mesh);
  // Each seed has one stable root per 34 m repeat. Cache rejected cells too.
  // The field is immutable. Seasonal repainting invalidates colour and height together.
  const tile=terrainRefine?new Int32Array(GR.N):null;
  const cached=tile?new Float32Array(GR.N*4):null;
  let revision=-1,wildVersion=-1;
  function sample(x,z,k){
    const i=Math.floor((x-f.x0)/f.step),j=Math.floor((z-f.z0)/f.step);
    if(i<0 || j<0 || i>=f.nx || j>=f.nz) return false;
    const n=i+j*stride;
    if(!(mask[n] && mask[n+1] && mask[n+stride] && mask[n+stride+1])){
      // Planned buildings exclude ordinary turf. Their uncleared grass still
      // needs real blade roots until the sickle clears this patch.
      if(!yard?.wild || yard.study?.landing || x<16 || x>=48 || z< -16 || z>=16)return false;
      const pixel=128*Math.floor((z+16)*4)+Math.floor((x-16)*4);
      if(!yard.wild.image.data[pixel*4])return false;
    }
    if(yard?.study?.worn?.(x,z))return false;
    roots.setXYZW(k,col.getX(n),col.getY(n),col.getZ(n),f.at(x,z)-.018);
    return true;
  }
  const windowFn=mobileIsland?islandMovingGrass:islandGrassWindow;
  const update=windowFn(!tile?sample:(x,z,k,i)=>{
    const id=i>>2, key=(Math.floor(x/GR.L)+32768)*65536+Math.floor(z/GR.L)+32768;
    if(tile[id]!==(key|0)){
      tile[id]=key;
      if(!sample(x,z,k)){cached[i+3]=NaN;return false;}
      for(let b=0;b<4;b++) cached[i+b]=roots.array[4*k+b];
    }else{
      if(Number.isNaN(cached[i+3])) return false;
      roots.setXYZW(k,cached[i],cached[i+1],cached[i+2],cached[i+3]);
    }
    return true;
  });
  if(meadow.world?.harbour)meadow.clearTurf=contains=>{
    const saved=[];
    for(let i=0;i<mask.length;i++)if(mask[i]&&contains(f.x0+i%stride*f.step,f.z0+Math.floor(i/stride)*f.step)){
      saved.push(i);mask[i]=0;
    }
    tile?.fill(0);update.invalidate();
    return ()=>{
      for(const i of saved)mask[i]=1;
      tile?.fill(0);update.invalidate();
    };
  };
  const sizes=Object.keys(GR_SIZES).map(Number);
  let size=grSize;
  function select(n){
    size=n;
    u.uGFade.value.fromArray(GR_SIZES[n]);
  }
  select(size);
  function frame(p,q,elapsed,hidden){
    mesh.visible=!hidden;
    if(hidden) return;
    if(yard?.wild && !yard.study?.landing && wildVersion!==yard.wild.version){
      wildVersion=yard.wild.version;
      tile?.fill(0);
      update.invalidate();
    }
    if(revision!==col.version){tile?.fill(0);revision=col.version;update.invalidate();}
    u.uGFocus.value.copy(p);
    u.uGH.value=.27;
    u.uGT.value=reduced?0:elapsed;
    u.uGWind.value.set(WIND.x,WIND.z).normalize().multiplyScalar(reduced?0:.25+.55*(.25+.75*WIND.g));
    GR.push[0].set(p.x,p.z,.55,1);GR.push[1].set(q.x,q.z,.4,1);
    update();
  }
  return {mesh,frame,get size(){return size;},next(){select(sizes[(sizes.indexOf(size)+1)%sizes.length]);}};
}

// The beach descends over [-1.3, .5] in terrainTerraces. Its zero-height
// sand meets the sea about .8 m inside the contour. Keep both passes aligned.
function terrainShore(meadow,x,z){
  return meadow.edge(x,z)+.8;
}

// The campaign owns the wave shader. Only coast data and time belong to this map.
function terrainOcean(mesh,meadow){
  // Sample just the map and its shallow shelf. Outside it clamped texels
  // are deep water. The campaign shore map also includes all future regions.
  const f=meadow.field,span=Math.max(f.nx,f.nz)*f.step+2*(SEA.far+2);
  const cx=f.x0+f.nx*f.step*.5,cz=f.z0+f.nz*f.step*.5;
  const n=Math.ceil(span*4), pixels=new Uint8Array(n*n*4);
  function outlet(x,z,d){
    return meadow.world && d<2 ? (1-smooth(-.2,.7,meadow.world.bank(x,z)))*(1-smooth(0,2,d)) : 0;
  }
  for(let j=0;j<n;j++) for(let i=0;i<n;i++){
    const x=cx+((i+.5)/n-.5)*span,z=cz+((j+.5)/n-.5)*span;
    const d=terrainShore(meadow,x,z),k=4*(j*n+i);
    pixels[k]=Math.round(255*clamp(d/SEA.far,0,1));
    pixels[k+1]=Math.round(255*clamp(1+d*.65,0,1)*(1-outlet(x,z,d)));
  }
  // Fade the offshore displacement before it can poke through a ford.
  const pos=mesh.geometry.attributes.position,swell=new Float32Array(pos.count);
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),z=pos.getZ(i),d=terrainShore(meadow,x,z);
    swell[i]=smooth(-1.3,1.9,d)*(1-outlet(x,z,d));
  }
  mesh.geometry.setAttribute('swell',new T.BufferAttribute(swell,1));
  const map=new T.DataTexture(pixels,n,n,T.RGBAFormat);
  map.minFilter=map.magFilter=T.LinearFilter;map.needsUpdate=true;
  const uniforms={uShore:{value:map},uSeaT:{value:0},uSeaAmp:{value:1},uSeaChop:{value:0},
    uSeaLag:{value:0},uSeaHole:{value:new T.Vector4()},uSeaFoam:{value:1},uSeaSpec:{value:1}};
  const m=mesh.material;
  const clear=meadow.world?.tide?.clear,coast=!!meadow.world?.yard?.study?.ridge;
  if(clear) m.transparent=true;
  m.customProgramCacheKey=()=> coast?'morningShelf':clear?'terrainGlassShelf':'terrainReef';
  m.onBeforeCompile=(sh,r)=>{
    water.material.onBeforeCompile(sh,r);
    if(!sh.uniforms.uShore || !sh.uniforms.uSeaT) throw Error('Campaign waves unavailable');
    Object.assign(sh.uniforms,uniforms);
    sh.uniforms.uSurfBox={value:new T.Vector3(cx,cz,span)};
    sh.vertexShader='attribute float swell;\n'+islandPatch(sh.vertexShader,
      'vec4 seaAmp = vec4(', 'vec4 seaAmp = swell * vec4(');
    sh.fragmentShader='uniform vec3 uSurfBox;\n'+islandPatch(sh.fragmentShader,
      'p / '+SEAW.toFixed(1)+' + 0.5','(p-uSurfBox.xy)/uSurfBox.z + .5');
    const tide=meadow.world?.tide;
    if(clear) sh.fragmentShader=islandPatch(sh.fragmentShader,'/* ripples:',`
      // Draw the opaque sand, shells and legs first. Foam stays white.
      float shelfFade=smoothstep(${(tide.shallows-.65).toFixed(2)},${(tide.shallows+.22).toFixed(2)},d);
      // A net of sunlight on the sand, stretched by the slow waves.
      float netA=sin(p.x*3.1+1.25*sin(p.y*2.3+uSeaT*.42)+uSeaT*.21),netB=sin(p.y*3.6-1.2*sin(p.x*2.7-uSeaT*.36));
      float lace=(1.-smoothstep(.05,.05+.13+fwidth(netA)*.5,abs(netA*netB)))*(.45+.55*smoothstep(-.6,.7,w1));
      vec3 tidalTint=mix(vec3(.39,.92,.79),vec3(.06,.73,.77),smoothstep(.2,3.9,d));
      diffuseColor.rgb=mix(tidalTint+lace*vec3(.23,.24,.18),diffuseColor.rgb,shelfFade);
      diffuseColor.a=mix(.28+.27*smoothstep(.15,4.,d)+.08*lace,1.,shelfFade);
      /* ripples:`);
    if(clear) sh.fragmentShader=islandPatch(sh.fragmentShader,'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.97',
      'diffuseColor.a=mix(diffuseColor.a,1.,foam); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.97');
    if(clear&&coast)sh.fragmentShader=islandPatch(sh.fragmentShader,'/* ripples:',`
      float wash=1.-smoothstep(.05,.17,abs(d-.23-.12*w1-.08*w2));
      float shoal=1.-smoothstep(2.6,4.15,d);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.23,.88,.84)+.11*lace,.61*shoal);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.93,1.,.98),wash*.85);
      diffuseColor.a=max(diffuseColor.a,.67*shoal+.32*wash);
      /* ripples:`);
    if(tide) sh.fragmentShader=islandPatch(sh.fragmentShader,'/* ripples:',`
      float shelfEnd=${tide.shallows.toFixed(2)}, surfEnd=${tide.breakers.toFixed(2)};
      float shelfRim=shelfEnd+.10*w1+.07*w2;
      float oceanBand=smoothstep(shelfRim-.55-.2*w2,shelfRim+.75+.3*w1,d);
      float whitewater=surfEnd+.17*w1+.11*w2;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.035,.49,.59),oceanBand*(1.-smoothstep(surfEnd-.7,surfEnd,d))*.68);
      // A thin bright lip where the shelf drops, seen through the water.
      diffuseColor.rgb+=vec3(.03,.10,.09)*(1.-smoothstep(.0,.30,abs(d-shelfRim)));
      diffuseColor.rgb*=1.-.27*smoothstep(whitewater-.2,whitewater+1.1,d);
      // The breaker: a crisp front towards the beach and torn lace behind it.
      // The front never breaks, since it also marks how far out Pip can wade.
      float surf=d-whitewater,tear=sin(p.x*4.6+1.3*sin(p.y*3.1+uSeaT*.5))*sin(p.y*5.2-1.2*sin(p.x*3.7-uSeaT*.4));
      float soften=fwidth(surf)+.02;
      float front=smoothstep(-.20-soften,-.20+soften,surf)*(1.-smoothstep(-.03-soften,-.03+soften,surf-.05*w2));
      float lacework=smoothstep(-.20,-.12,surf)*(1.-smoothstep(.15,.75,surf+.12*w1))*(1.-smoothstep(${(SEA.far-.5).toFixed(2)},${(SEA.far-.1).toFixed(2)},d));
      lacework*=.82+.18*w1;
      lacework*=1.-smoothstep(.06,.24+2.*soften,abs(tear)-.42*(1.-smoothstep(.0,.6,surf)));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.90,.98,.97),clamp(front*.94+lacework*.5,0.,.95));
      /* ripples:`);
    sh.fragmentShader=islandPatch(sh.fragmentShader,'* uSeaFoam *','* uSeaFoam * sht.g *');
  };
  mesh.receiveShadow=true;
  return dt=>{
    if(!reduced) uniforms.uSeaT.value+=dt;
    const day=cinema.light.value.x;
    if(terrainRefine){
      // A squall roughens the water while its cloud cover suppresses glare.
      const gust=clamp(windAmt,0,1), storm=Math.max(rainAmt,.55*gust);
      uniforms.uSeaAmp.value=.94+.30*storm;
      uniforms.uSeaFoam.value=.86+.19*storm;
      uniforms.uSeaSpec.value=(.1+.9*day)*(1-.42*rainAmt);
      uniforms.uSeaChop.value=(gfxLv===2?1:.7)*(.48+.48*day+.24*storm);
      return;
    }
    uniforms.uSeaSpec.value=.1+.9*day;
    uniforms.uSeaChop.value=(gfxLv===2?1:.7)*(.48+.52*day);
  };
}

function terrainScene(meadow) {
  const {field:f,edge,distance,ledge,face,stream,valley,comparison}=meadow, scene=new T.Scene();
  const leafStart=leafs.length, shadeTargets=new Set();
  scene.background=new T.Color('#bfe9ef');
  scene.fog=new T.Fog('#d4efeb',19,43);
  const light=new T.DirectionalLight('#fff0d6',1.22);
  light.position.set(-14,20,7); light.castShadow=!gfxLow;
  if(islandStableSun)CURVE.sunFrustum=light.shadow.getFrustum();
  light.shadow.mapSize.setScalar(gfxLv===2?2048:1024);
  Object.assign(light.shadow.camera,{left:-24,right:24,top:24,bottom:-24,near:.5,far:65});
  light.shadow.camera.updateProjectionMatrix(); light.shadow.normalBias=.025; light.shadow.bias=-.00035;
  const fill=new T.HemisphereLight('#fffaff','#c5b790',.87);
  scene.add(light,fill);
  const geo=new T.PlaneGeometry(f.nx*f.step,f.nz*f.step,f.nx,f.nz);
  const pos=geo.attributes.position, col=new T.BufferAttribute(new Float32Array(pos.count*3),3);
  const layer=new Uint8Array(pos.count), bins=[[],[],[],[]];
  const c=new T.Color(), dirt=new T.Color('#dfad68'), sand=new T.Color('#fae3aa');
  const slate=new T.Color("#302942"),gravel=new T.Color('#baac78');
  const green=new T.Color('#72b957'), lime=new T.Color('#bedc64');
  for(let i=0;i<pos.count;i++) {
    const x=f.x0+i%(f.nx+1)*f.step, z=f.z0+Math.floor(i/(f.nx+1))*f.step;
    pos.setXYZ(i,x,f.values[i],z);
    const e=edge(x,z), n=hash(i,57), t=distance(x,z)+.12*Math.sin(z*3)+.21*n;
    const path=1-smooth(.62,1.14,t), shore=smooth(-3.3,-1.7,e);
    const pad=meadow.river?0:1-smooth(1.5,2.4,Math.hypot(x+1.6,z-8));
    c.copy(green).lerp(lime,.45+.25*Math.sin(x*.71+z*.54)+.18*Math.cos(z*1.2-x*.43));
    c.lerp(dirt,Math.max(path,pad)).lerp(sand,shore).multiplyScalar(.91+.12*n);
    if(meadow.hybrid){
      layer[i]=meadow.paint(c,pos,i,x,z,e,n);
      col.setXYZ(i,c.r,c.g,c.b);
      continue;
    }
    if(meadow.span && z>-8 && Math.abs(meadow.wall(x,z))<1.12 && path<.25) c.lerp(sand,.38+.18*n);
    // Expose rock where the outer banks become too steep for walking.
    const steep=meadow.span && (Math.abs(f.at(x+.32,z)-f.at(x-.32,z))>.68 ||
      Math.abs(f.at(x,z+.32)-f.at(x,z-.32))>.68);
    const bank=stream && stream.bank(x,z)<.28;
    if(bank) {
      c.lerp(sand,.76);
      if(meadow.river){
        const wet=1-smooth(.06,.32,f.values[i]-stream.level(z));
        c.multiplyScalar(1-.26*wet);
      }
      if(meadow.river && f.values[i]<stream.level(z))
        c.set('#52796b').multiplyScalar(.66+.48*n);
    }
    if(valley && valley.radius(x,z)<1.13){
      const r=valley.radius(x,z);
      c.set('#15445a').lerp(gravel,smooth(.46,.69,r)).multiplyScalar(.79+.23*n);
    }
    const rock=(comparison && e< -1.32 && meadow.wall(x,z)) || valley && face(x,z) || (meadow.river ? (z<-4 && Math.abs(f.at(x,z+.24)-f.at(x,z-.24))>.42) : ledge && (steep || face(x,z)) && e<-2.2);
    if(rock) {
      c.set('#bb7852').multiplyScalar(.86+.13*Math.sin(pos.getY(i)*5)+.12*n);
    }
    const hollow=valley && z< -5.3 && valley.cave.edge(x,z)<1.34;
    if(hollow) c.set('#695872').lerp(slate,smooth(.66,1.22,valley.cave.edge(x,z))).multiplyScalar(.83+.19*n);
    const trail=valley && valley.cave.ramp(x,z);
    if(trail) c.set('#dfb477').multiplyScalar(.92+n*.14);
    col.setXYZ(i,c.r,c.g,c.b); layer[i]=trail ? 1 : hollow || rock ? 3 : bank || shore>.5 || (valley && valley.radius(x,z)<1.13) ? 2 : Math.max(path,pad)>.5 ? 1 : 0;
  }
  geo.setAttribute('color',col); geo.computeVertexNormals();
  // Group by finish without splitting the shared normals or height samples.
  const ix=geo.index.array;
  for(let i=0;i<ix.length;i+=3) bins[layer[ix[i]]].push(ix[i],ix[i+1],ix[i+2]);
  let start=0;
  bins.forEach((b,i)=>{geo.addGroup(start,b.length,i);ix.set(b,start);start+=b.length;});
  const detailed=meadow.terraces && islandCinema && islandCoats && !gfxLow &&
    new URLSearchParams(location.search).get('surfaces')!=='previous';
  const names=['grass','soil','sand','stone'];
  const ground=new T.Mesh(geo,meadow.hybrid?terrainHillsideMaterials(geo,layer,names,detailed?meadow:null):names.map(k=>(comparison || meadow.river) && k==='grass'?terrainMeadowFinish(false):islandScatterFinish(k)));
  if(meadow.world?.yard?.study?.festival){
    // Use the swept snow channel only on terrain. Comparison finishes can
    // be shared with props, so keep the define local to this mesh.
    // The old finish normally shares MAT, including its rain response.
    const previous=!islandCoats&&MAT.clone();
    if(previous)meadow.wetGround=previous;
    ground.material=ground.material.map(source=>{
      const mat=islandCoats?source:previous;
      mat.defines={...source.defines,PIPS_SWEPT_GROUND:1};
      return mat;
    });
  }
  ground.receiveShadow=true; ground.castShadow=!gfxLow; scene.add(ground);
  if(meadow.rim?.pebbles)scene.add(meadow.pebbles=terrainPebbles(meadow.rim.pebbles));
  const paramsForTerrain=new URLSearchParams(location.search);
  if(mobileIsland && !gfxLow && paramsForTerrain.get('terrainDraw')!=='previous' && paramsForTerrain.get('tiles')!=='off'){
    // r128 shadow draws bypass object callbacks. Leave the sun range in
    // place and expose the camera range only during each colour draw.
    ground.userData.splitTerrain=true;
    ground.onBeforeRender=(renderer,scene,camera,geometry,material,group)=>{
      if(group?.eyeCount!=null){group.start=group.eyeStart;group.count=group.eyeCount;}
    };
    ground.onAfterRender=(renderer,scene,camera,geometry,material,group)=>{
      if(group?.sunCount!=null){group.start=group.sunStart;group.count=group.sunCount;}
    };
  }
  const sea=new T.Mesh(valley?valley.sea():new T.PlaneGeometry(200,200,(meadow.reach || meadow.discovery || detailed)?160:1,(meadow.reach || meadow.discovery || detailed)?160:1).rotateX(-Math.PI/2),
    islandTint('water',{color:'#45bfd1'}));
  if(meadow.world?.large){
    // Widen only the offshore rings. Retain the wave grid around every beach.
    const pos=sea.geometry.attributes.position,mid=meadow.world.mid;
    const spread=u=>mid+u+Math.sign(u)*.21*Math.max(0,Math.abs(u)-72)**2;
    for(let i=0;i<pos.count;i++) pos.setXYZ(i,spread(pos.getX(i)),0,spread(pos.getZ(i)));
  }
  sea.name='Ocean';scene.add(sea);
  if(meadow.terraces) sea.material.userData.noSnow=1;
  const ocean=detailed?terrainOcean(sea,meadow):null;
  // The cheap ocean still needs to advertise both movement limits.
  if(!ocean && meadow.world?.tide){
    const t=meadow.world.tide,p=sea.geometry.attributes.position,colors=new Float32Array(p.count*3);
    const tint=new T.Color();
    for(let i=0;i<p.count;i++){
      const d=t.band(p.getX(i),p.getZ(i));
      tint.set(d<.7?'#b9efd8':d<t.shallows?'#7ce4d0':Math.abs(d-t.breakers)<.62?'#8fdfe0':d<t.breakers?'#279eae':'#245078');
      tint.toArray(colors,3*i);
    }
    sea.geometry.setAttribute('color',new T.BufferAttribute(colors,3));
    sea.material.vertexColors=true;sea.material.color.set(0xffffff);
  }
  if(meadow.world?.tide?.clear) brookShellBed(scene,meadow);
  const obstacles=[];
  // Northwest trees are separate props. Keep their collision circles fixed
  // and fade only the tree between the camera and Pip. Never edit cached coats.
  const contacts=meadow.contacts=detailed && meadow.discovery &&
    new URLSearchParams(location.search).get('contacts')!=='previous'?terrainContacts(meadow,layer,col,piece):null;
  const trees=[];
  if(meadow.world) meadow.trees=trees;
  function place(g,x,z,r) {
    g.position.set(x,f.at(x,z),z); scene.add(g);
    if(r) obstacles.push([x,z,r]);
    if(contacts && r) contacts.trunk(x,z,r);
    if(meadow.terraces) g.traverse(o=>{if(o.isMesh && o.userData.y0===undefined) shadeTargets.add(o);});
    if(meadow.world && r){
      const box=new T.Box3().setFromObject(g);
      trees.push({g,x,z,block:obstacles[obstacles.length-1],top:box.max.y,radius:Math.min(1.5,(box.max.x-box.min.x)*.42),alpha:1,parts:null});
    }
    return g;
  }
  if(comparison) sea.position.y=-.8;
  if(meadow.reach) sea.position.y=-.56;
  if(meadow.terraces) sea.position.y=meadow.sea;
  if(!meadow.river && !comparison && !meadow.terraces && !meadow.reach){
    const tent=new T.Group(), fire=new T.Group();
    propTent(tent,1.25,.84,1.8,true); propFire(fire);
    place(tent,ledge?-8.2:-3,7.3,1.36).rotation.y=.52;
    place(fire,ledge?-7.7:-1.74,8.65,.55);
  }
  const parts=[],cliffParts=[];
  function piece(q,color,coat) {
    const i=parts.length; parts.push(fac(q,color,75+i)); islandTag(parts,i,coat);
    if(contacts && coat==='stone' && typeof color!=='function') contacts.stone(parts[i]);
    if(valley && coat==='stone') cliffParts.push(parts[i]);
  }
  if(ledge) {
    if(meadow.span) {
      // Cairns and buttercups repeat along each ramp. Leave a break in the
      // rocky lip at the bridge and at the jump, without fencing the canyon.
      for(const side of [-1,1]) {
        for(let i=0;i<32;i++) {
          const b=-7.6+i*.57;
          if(Math.abs(b)<1.55 || (side<0 && Math.abs(b-ledge.z)<1.15)) continue;
          const a=side*(.56-meadow.wall(side*.001,b)),r=.16+.18*hash(i,55);
          piece(stoneForm(r,360+i,false).scale(.9,.67,1.3).translate(a,f.at(a,b)-.015,b),
            i%3?'#ac7556':'#db9869','stone');
        }
        for(const [a,b] of [[7,-1.7],[7.24,-5.4],[6.6,-8.7],[2.65,-11.9]]) {
          const x=a*side,y=f.at(x,b);
          for(let j=0;j<3;j++)
            piece(stoneForm(.33-.064*j,500+j,false).scale(1,.49,1).translate(x,y+.08+.24*j,b),'#c3ab85','stone');
          for(let j=0;j<5;j++) {
            const u=x+side*(.28+hash(j,57)*.32),v=b+.85*hash(j,78)-.35;
            piece(new T.SphereGeometry(.103,6,4).scale(1,.76,1).translate(u,f.at(u,v)+.14,v),
              j%2?'#fff6bb':'#ffb528','petal');
          }
        }
      }
    }
    // Brass chevrons point into the gorge. A matching ring marks the landing.
    const {x,z,end}=ledge;
    for(const step of [0,-.46]) for(const side of [-1,1]) {
      const a=x+step,b=z+side*.19;
      piece(new T.BoxGeometry(.14,.08,.54).rotateY(-side*.72).translate(a,f.at(a,b)+.052,b),'#ffd04c','brass');
    }
    piece(new T.TorusGeometry(.58,.066,6,24).rotateX(Math.PI/2).translate(end,f.at(end,z)+.07,z),'#ffc54c','brass');
    // Layer broken sandstone along the two faces, keeping the jump corridor clear.
    if(!valley) for(let side of [-1,1]) for(let i=0;i<34;i++){
      const b=-6+i*.48;
      if(side<0 && Math.abs(b-z)<1.1) continue;
      const a=side*(side<0?3.2+.22*Math.sin((b-3)*.65):3.6+.55*Math.sin(b*.56));
      const lo=f.at(a-side*.7,b),hi=f.at(a+side*.7,b);
      if(hi-lo<1) continue;
      for(let k=0;k<3;k++){
        const h=(hi-lo)/3;
        piece(stoneForm(.55,300+i*3+k,false).scale(.84,h*1.18,1.26)
          .translate(a,lo+h*(k+.43),b),['#a15e46','#c37850','#df9c68'][k],'stone');
      }
    }
  }
  if(valley) valley.dress(piece,place);
  if(comparison || meadow.reach || meadow.terraces) meadow.dress(scene,piece,place);
  else if(meadow.river) meadow.river.dress(piece,place);
  else {
    const fx=ledge ? .1:1.2,fz=ledge?3:-9.8,fy=f.at(fx,fz);
    piece(new T.CylinderGeometry(.047,.075,2.75,8).translate(fx,fy+1.32,fz),'#905630','wood');
    piece(new T.SphereGeometry(.115,10,7).translate(fx,fy+2.73,fz),'#f8bc47','brass');
    for(let i=0;i<8;i++){
      const q=new T.BoxGeometry(.152,.69-.067*i,.045);
      q.translate(fx+.09+.15*i,fy+2.25+.075*Math.sin(i*.86),fz+.055*Math.sin(i));
      piece(q,i===2?'#ffeb9e':'#f15136','cloth');
    }
    // Keep the pass and the line of sight to the summit open.
    const grove=[[-6,4],[-8,2],[-9,-3],[-5,-6],[-8,-10],[-3,-12],[4,-12],
      [6,-7],[8,-6],[10,-3],[6,2],[9,4],[12,5],[5,10],[-8,10],[-11,7]];
    grove.forEach(([x,z],i)=>{
      if(ledge && (Math.abs(x)<7 || distance(x,z)<2 || edge(x,z)>-5 || Math.hypot(x+8,z-8)<3)) return;
      const g=propTree(i%3?'pine':'tree',513+i,1);
      g.scale.setScalar(.85+.42*hash(i,3));
      place(g,x,z,.64).rotation.y=i*2.39;
    });
    for(let i=0;i<75;i++){
      const x=hash(i,321)*34-17,z=hash(i,410)*32-16;
      if(ledge && (Math.abs(x)<5 || edge(x,z)>-5 || Math.hypot(x+7,z-8)<3)) continue;
      if(edge(x,z)>-1 || distance(x,z)<1.9 || Math.hypot(x+2,z-8)<3) continue;
      const r=.2+hash(i,233)*.56;
      const q=stoneForm(r,304+i,false).scale(1,.76,1);
      piece(q.translate(x,f.at(x,z)-.06,z),i%2?'#978e7a':'#ab9e86','stone');
      obstacles.push([x,z,r+.17]);
    }
  }
  // Small clumps share one batch. Sample the ground individually on slopes.
  if(meadow.river && !gfxLow) terrainPlants(scene,meadow);
  // terrainContacts already shades the turf before grass samples its roots.
  const patch=detailed?terrainGrass(scene,meadow,layer,col):null;
  const grass=patch?patch.mesh:staticGrass();
  function staticGrass(){
    const lush=(comparison || meadow.reach || meadow.terraces || meadow.river) && !gfxLow;
    const verts=[],colors=[],indices=[];
    const fieldPlan=meadow.world?.yard?.study;
    const landing=fieldPlan?.landing;
    for(let i=0;i<(landing?14500:lush?(gfxLv===2?17500:8800):gfxLow?1400:gfxLv===2?7600:4200);i++){
      const far=meadow.world && i%3;
      const x=far?hash(i,11)*2*meadow.world.span+meadow.world.lo:hash(i,11)*36-18,z=far?hash(i,13)*2*meadow.world.span+meadow.world.lo:hash(i,13)*32-16;
      if(meadow.world && meadow.world.village && meadow.world.village.inside(x,z)) continue;
      if(fieldPlan?.bare(x,z)||fieldPlan?.worn?.(x,z))continue;
      if(meadow.world && (!f.walkable(x,z,.85) || meadow.world.shore(x,z)>.18 || meadow.world.bank(x,z)<.27)) continue;
      if(valley && (valley.cave.ramp(x,z) || valley.radius(x,z)<1.08 || (z< -4.42 && valley.cave.edge(x,z)<1.37))) continue;
      if((comparison || meadow.reach || meadow.terraces) && (meadow.terrainWall||meadow.wall)(x,z)) continue;
      if(meadow.discovery && meadow.headwater(x,z)) continue;
      if(meadow.terraces && !meadow.world && (z>9.2 || (z<5.4 && f.at(x,z)<1.96))) continue;
      if(stream && stream.bank(x,z)<.15) continue;
      if(meadow.river && meadow.river.approach(x,z)) continue;
      if(ledge && (face(x,z)||Math.hypot(x-ledge.end,z-ledge.z)<1)) continue;
      if(edge(x,z)>(meadow.hybrid?-2.05:-2.8) || distance(x,z)<.9 || (!meadow.hybrid && !meadow.river && Math.hypot(x+1.7,z-8)<2)) continue;
      if(meadow.reach && (meadow.wetBank(x,z) || Math.sin(x*1.8+z*.73)<.05 || i%3)) continue;
      const y=f.at(x,z), h=(.09+.19*hash(i,121))*(landing?1+2.55*fieldPlan.height(x,z):1);
      if(lush){
        const size=h*(.84+.32*Math.sin(x*1.6+Math.sin(z*1.2))+.17*Math.cos(z*2.7));
        for(let k=0;k<3;k++){
          const a=i+k*2.1,dx=Math.sin(a)*.033,dz=Math.cos(a)*.033;
          const u=x+dz,v=z-dx,t=size*(1-k*.13);
          const j=verts.length/3;
          verts.push(u-dx,y-.025,v-dz,u+dx,y-.025,v+dz,
            u-dx*.65+dz,y+t*.58,v-dz*.65-dx,u+dx*.65+dz,y+t*.58,v+dz*.65-dx,
            u+dz*3,y+t,v-dx*3);
          indices.push(j,j+1,j+2,j+2,j+1,j+3,j+2,j+3,j+4);
          colors.push(.15,.32,.045,.15,.32,.045,.31,.57,.11,.31,.57,.11,.67,.87,.31);
        }
        continue;
      }
      for(let k=0;k<3;k++){
        const a=i+k*2.1,dx=Math.sin(a)*.045,dz=Math.cos(a)*.045;
        verts.push(x-dx,y-.025,z-dz,x+dx,y-.025,z+dz,x+dz*2,y+h*(1-k*.19),z-dx*2);
        colors.push(.23,.48,.12,.27,.54,.11,.73,.85,.25);
      }
      if(!landing&&i%39===0) {
        piece(new T.SphereGeometry(.086,5,3).scale(1,.66,1).translate(x,y+h*.81,z),
          ['#fff6df','#ffca42','#ff8869'][i%5%3],'petal');
      }
    }
    const blades=new T.BufferGeometry();
    if(meadow.world?.harbour)meadow.clearTurf=contains=>{
      const pos=blades.attributes.position;
      const stride=lush?15:9,saved=[];
      for(let i=0;i<pos.count;i+=stride){
        if(!contains(pos.getX(i),pos.getZ(i)))continue;
        for(let j=0;j<stride;j++){
          saved.push([i+j,pos.getY(i+j)]);pos.setY(i+j,-2);
        }
      }
      pos.needsUpdate=true;
      return ()=>{
        for(const [i,y] of saved)pos.setY(i,y);
        pos.needsUpdate=true;
      };
    };
    // Index only the clumps inside this swing once. Keep their rest tips
    // so the lean is absolute and repeated swings cannot drag the roots.
    if(landing)fieldPlan.gatherClumps=(x,z,r)=>{
      const pos=blades.attributes.position,stride=lush?15:9,tips=[];
      for(let i=0;i<pos.count;i+=stride){
        const y=pos.getY(i),u=pos.getX(i),v=pos.getZ(i);
        if(y<0||Math.hypot(u-x,v-z)>=r)continue;
        for(let j=i+1;j<i+stride;j++){
          const h=pos.getY(j)-y-.18;
          if(h>0)tips.push({j,u,v,h,x:pos.getX(j),y:pos.getY(j),z:pos.getZ(j)});
        }
      }
      return (fall,dx,dz)=>{
        for(const tip of tips){
          const t=fall(tip.u,tip.v),lean=2.6*t*(1-t)*tip.h;
          pos.setXYZ(tip.j,tip.x+dx*lean,tip.y-tip.h*t,tip.z+dz*lean);
        }
        if(tips.length)pos.needsUpdate=true;
      };
    };
    // A drawing only bends the picture: put back by position, never by height.
    if(landing)fieldPlan.lowerTurf=contains=>{
      if(!contains)return;
      const pos=blades.attributes.position,stride=lush?15:9,saved=[];
      for(let i=0;i<pos.count;i+=stride){
        const y=pos.getY(i);
        if(y<0||!contains(pos.getX(i),pos.getZ(i)))continue;
        for(let j=1;j<stride;j++){
          saved.push([i+j,pos.getY(i+j)]);pos.setY(i+j,y+(pos.getY(i+j)-y)*.3);
        }
      }
      pos.needsUpdate=true;
      return ()=>{
        for(const [i,y] of saved)pos.setY(i,y);
        pos.needsUpdate=true;
      };
    };
    if(landing)fieldPlan.shorten=(x,z,r)=>{
      const pos=blades.attributes.position,stride=lush?15:9;
      for(let i=0;i<pos.count;i+=stride){
        const y=pos.getY(i);
        if(y<0||Math.hypot(pos.getX(i)-x,pos.getZ(i)-z)>=r)continue;
        for(let j=1;j<stride;j++)pos.setY(i+j,Math.min(y+.18,pos.getY(i+j)));
      }
      pos.needsUpdate=true;
    };
    if(lush) blades.setIndex(indices);
    blades.setAttribute('position',new T.Float32BufferAttribute(verts,3));
    blades.setAttribute('color',new T.Float32BufferAttribute(colors,3)); blades.computeVertexNormals();
    const grass=new T.Mesh(blades,(comparison || meadow.river)?terrainMeadowFinish(true):islandScatterFinish('grass',T.DoubleSide));
    grass.receiveShadow=true; scene.add(grass);
    return grass;
  }
  if(meadow.terraces) meadow.install(ground,grass);
  // Register terrain and vegetation before adding water, pickups and actors.
  const sight=valley?terrainSight(scene,f):null;
  const falls=stream && stream.build(scene,f.at,piece,valley && valley.cave);
  const rocks=islandMix(parts,'stone',scene);
  if(meadow.optics){
    meadow.optics.receive(ground,false);
    meadow.optics.receive(rocks,true);
  }
  if(sight){sight.include(rocks);cliffParts.forEach(sight.cliff);}
  const climate=meadow.terraces ? terrainClimate(meadow,layer,col,grass,leafs.slice(leafStart),shadeTargets,rocks) : null;
  return {scene,ground,sea,light,fill,obstacles,falls,sight,patch,ocean,climate};
}

// A lab selects a single campaign biome season. Only repaint on changes.
// Ground and blade roots read the same colours. Keep the underlying trail,
// rock, river and sand finishes intact through repeated switches.
function terrainClimate(meadow,layer,col,grass,crowns,targets,rocks){
  const f=meadow.field, original=col.array.slice(), tint=new T.Color();
  targets.add(rocks);
  for(const crown of crowns) targets.delete(crown);
  const accept=o=>targets.has(o);
  let snowReady=false;
  const study=meadow.world?.yard?.study;
  if(study?.groves)study.packSnow=spots=>{
    study.findSpots=spots;
    if(snowReady&&zoneSeason==='winter')snowMask();
    else snowReady=false;
  };
  function snowMask(){
    const {W,box,map,tex}=SNX,plan=meadow.world?.yard?.study;
    box.set(f.x0,f.z0,f.nx*f.step,f.nz*f.step);
    for(let j=0;j<W;j++) for(let i=0;i<W;i++){
      const x=box.x+(i+.5)*box.z/W,z=box.y+(j+.5)*box.w/W;
      const water=meadow.world?meadow.world.surface(x,z):meadow.water;
      const y=f.at(x,z), shore=meadow.edge(x,z);
      // A low inland hollow is still dry land. Only use the river level
      // close to its channel. Leave compacted paths readable in the snow.
      const river=meadow.bank(x,z)<.35 ? smooth(water-.04,water+.08,y) : 1;
      const coast=shore>-5 ? smooth(meadow.sea,meadow.sea+.28,y) : 1;
      const trail=.62+.38*smooth(.28,.92,meadow.distance(x,z));
      // The market is swept each morning. Keep a soft rim of packed snow,
      // but remove the deep drift under crates, boots and the timber stage.
      const edge=plan?.festival?plan.plaza(x,z)+.022*Math.sin(x*3+z*2)+.016*Math.cos(z*5-x):2;
      const drift=smooth(.98,1.1,edge);
      const k=4*(j*W+i);
      map[k]=Math.round(255*river*coast*trail);
      map[k+2]=Math.round(map[k]*(.32+.68*smooth(.77,1.04,edge)));
      const bank=smooth(.16,.68,meadow.bank(x,z)),beach=1-smooth(-2.2,-1.3,shore);
      const shoulder=smooth(.38,1.18,meadow.distance(x,z));
      map[k+1]=f.walkable(x,z,.8) && !meadow.headwater(x,z) ?
        Math.round(255*river*coast*beach*bank*drift*(.23+.77*shoulder)) : 0;
    }
    // Pack the deep layer under small finds. Leave the snow colour and
    // tracks intact, just as on the market path. Touch only nearby texels.
    if(plan?.groves){
      const dx=box.z/W,dz=box.w/W;
      for(const [x,z] of plan.findSpots||[...plan.wood,...plan.stone]){
        const u=(x-box.x)/dx-.5,v=(z-box.y)/dz-.5;
        for(let i=Math.ceil(u-1.6/dx);i<=u+1.6/dx;i++)
          for(let j=Math.ceil(v-1.6/dz);j<=v+1.6/dz;j++){
            const k=4*(j*W+i)+1;
            map[k]=Math.round(map[k]*(.15+.85*smooth(.52,1.6,Math.hypot((i-u)*dx,(j-v)*dz))));
          }
      }
      // Everyone sweeps their own doorstep, so the step and the stones show.
      for(const {pos:[x,z]} of plan.homes)
        for(let i=Math.ceil((x-1.4-box.x)/dx-.5);i<=(x+1.4-box.x)/dx-.5;i++)
          for(let j=Math.ceil((z-box.y)/dz-.5);j<=(z+4.2-box.y)/dz-.5;j++){
            const k=4*(j*W+i)+1,u=box.x+(i+.5)*dx,v=box.y+(j+.5)*dz;
            map[k]=Math.round(map[k]*(.06+.94*smooth(.62,1.35,segD(u,v,x,z+1.5,x,z+2.75))));
          }
    }
    tex.needsUpdate=true;snowReady=true;
  }
  function select(s){
    zoneSeason=season=s;
    const paint=ISL.paintSeason(s),winter=s==='winter';
    paintCrowns(paint,crowns);
    const fl=FALL[s];fallMat.color.set(fl.c);fallMat.size=fl.size;
    // Autumn turf is ochre, to go with the amber crowns; what shows under snow is frosted.
    tint.set(paint==='autumn'&&turfRim?'#c9a94e':winter&&turfRim?'#b9bcae':GRASS[paint]);
    col.array.set(original);
    if(paint!=='spring') for(let i=0;i<layer.length;i++){
      if(layer[i]!==0) continue;
      const blend=winter&&turfRim?.8:.48;
      col.setXYZ(i,col.getX(i)*(1-blend)+tint.r*blend,col.getY(i)*(1-blend)+tint.g*blend,col.getZ(i)*(1-blend)+tint.b*blend);
    }
    if(winter&&turfRim){
      const cold=new T.Color('#8795ab');
      for(let i=0;i<layer.length;i++)if(layer[i]===3||layer[i]===1&&study?.ridge&&f.values[i]>.6)
        col.setXYZ(i,col.getX(i)*.25+cold.r*.75,col.getY(i)*.25+cold.g*.75,col.getZ(i)*.25+cold.b*.75);
    }
    col.needsUpdate=true;meadow.rim?.();if(meadow.pebbles)meadow.pebbles.visible=!winter;
    if(grass.geometry.isInstancedBufferGeometry) GR.tex.needsUpdate=true;
    grass.visible=!winter;
    meadow.world?.yard?.study?.plantSeason?.(s);
    if(winter && !snowReady) snowMask();
    if(!winter) {SNX.lx=null;pip.userData.snP=dog.g.userData.snP=null;}
    previewWeather(ZONE_WX[s][0],true);
  }
  function frame(dt,scene,focus,t,inside,overview,night){
    const out=!inside && !overview && !gfxLow;
    surfaceMoisture(dt,!inside,season==='winter',raining(),state.wx.k);
    const film=!inside && !gfxLow ? wet : 0;
    if(film!==islandFilm.value.x || islandFilm.value.y!==+!gfxLow) islandWeather(film,!gfxLow);
    if(meadow.wetGround)meadow.wetGround.roughness=MAT.roughness;
    SNX.u.uSnow.value=+(season==='winter' && !inside);
    SNX.mesh.visible=season==='winter' && out;
    if(SNX.mesh.visible){
      snxWindow(pip.position,f);
      snxTracks(dt,pip.position,f);
    }
    islandSeasonAir(dt,focus,t,out,night,dayFrac()>.68 && dayFrac()<.95,f.at);
    falling.position.y=snowPts.position.y=focus.y;
    seasonalDrift(dt,focus,t,out);
    weatherSnow(dt,out,focus,t);
    aoFrame(dt,scene,f.at,accept);
  }
  return {select,frame};
}

// Inspect a fixed time without ticking the campaign or its saves.
// The cloud material shares the game's shader but has its own uniform values.
function terrainAtmosphere(scene,light,fill,direction,initial,climate,sea,film,clearGreeting){
  const stops=[['day','Dag',.29],['dusk','Skymning',.62],['night','Natt',.8],['dawn','Gryning',.025]];
  let index=Math.max(0,stops.findIndex(s=>s[0]===initial));
  const dome=gfxLow?null:new T.Mesh(sky.geometry,sky.material.clone());
  const u=dome?dome.material.uniforms:T.UniformsUtils.clone(SKYU);
  if(dome){
    if(film)dome.material.fragmentShader=islandPatch(dome.material.fragmentShader,
      'col += vec3(st);','col += vec3(st * (1. - smoothstep(.45, .74, uCover)));');
    dome.renderOrder=sky.renderOrder;scene.add(dome);
  }
  // The lab boots fresh() with its own save key. The campaign dev bar
  // and the quick presets drive the same clock, including pause/resume.
  timeHold=true;
  state.clock=stops[index][2]*DAY;
  scene.add(shafts,motes,pollen,falling,snowPts,SNX.mesh);
  if(dome) scene.add(SUN_BALL.disk);
  function apply(overview=false,inside=false,t=0){
    const f=dayFrac(),night=skyPalette(f,u,light,fill);
    sunArc(f,direction);
    light.position.copy(light.target.position).addScaledVector(direction,1.6);
    scene.background.copy(u.hor.value);
    skyOvercast(u,light,fill,rainAmt,night,scene.background);
    skyPale(u,light,scene.background,night,snowAmt,mistAmt);
    islandOutdoorLight(light,fill,u.hor.value,true,night,rainAmt,snowAmt);
    islandAir(scene,u.hor.value,fogAmt,overview);
    islandSkyInputs(direction,light.color,u.top.value,u.hor.value);
    const day=(1-night)*(1-.68*rainAmt-.5*snowAmt);
    cinema.light.value.set(day,0,reduced?0:t,+!inside);
    if(islandCinema){
      islandKeyFill(light,fill,day,f,night,!inside,0);
      if(!inside) cinemaAir(scene,light,fill,day,overview);
      if(terrainRefine && !gfxLow && !inside && !overview){
        // Keep the near play area clear and bring the distant hills into the sky colour.
        const veil=Math.max(.56*rainAmt,fogAmt,.48*snowAmt);
        scene.fog.far=Math.max(scene.fog.near+9,scene.fog.far*(1-.23*veil));
        light.intensity*=1-.14*rainAmt;
        fill.intensity*=1+.06*rainAmt;
        // Open the near field in rain so the mayor remains readable.
        if(clearGreeting)scene.fog.far+=7*rainAmt*(1-fogAmt)*(1-night);
        if(film){
          // Preserve the weather fronts and moonlight. Recover sky bounce on
          // faces after the two daylight contrast passes above.
          const clear=day*(1-veil);
          scene.fog.near+=Math.min(5*clear,Math.max(0,scene.fog.far-scene.fog.near-9));
          scene.fog.far+=8*clear+5*rainAmt*(1-fogAmt);
          // Keep the next home readable. In rain the air is as dark as the clouds
          // behind it, so houses never glow in front of them.
          const open=(1-fogAmt)*Math.max(day,.7*night);scene.fog.near+=3.5*open;scene.fog.far+=9*open;
          scene.fog.color.lerp(rainAir,.88*rainAmt*(1-night));
          light.intensity*=1-.14*clear;
          fill.intensity*=1+.29*clear+.12*rainAmt*(1-night);
          fill.groundColor.lerp(islandWarm,.16*clear);
        }
      }
    }
    pipLamp.intensity=night*1.1;
    // Move the existing lantern clear of the hat brim, in Pip's local frame.
    if(film&&!gfxLow){
      pipLamp.position.set(0,1.66,.92);
      pipLamp.intensity*=.64;
    }
    fxLightAt(1,f,state.wx.k,inside,night);
    return night;
  }
  function frame(dt,focus,overview,inside,t,heightAt){
    if(!timeHold) state.clock=(state.clock+dt*clockRate())%DAY;
    if(!gfxLow){dynStep(dt,Math.min(fpsCap,60));fxResolution(fxUse('sharp'));}
    weatherWind(dt,state.wx,t);
    fogAmt=weatherFog(dayFrac(),!inside);
    meadowWind.value.set(WIND.x,WIND.z,reduced?0:t,reduced || gfxLow || inside || season==='winter'?0:.3+.7*WIND.g);
    const night=apply(overview,inside,t);
    climate.frame(dt,scene,focus,t,inside,overview,night);
    if(dome){
      // A portrait overview can put even the village beyond the 150 m sky
      // sphere. Draw the non-depth-writing sky first in these aerial views.
      dome.renderOrder=overview?-2:sky.renderOrder;
      if(islandStableSun){
        cam.updateMatrix();
        const o=CURVE.u.origin.value,dx=cam.position.x-o.x,dz=cam.position.z-o.z;
        const k=overview?0:CURVE.u.strength.value,side=CURVE.u.side.value;
        const h=Math.max(0,cam.position.y-sea.position.y+k*(side*dx*dx+dz*dz)),m=cam.matrix.elements;
        u.uSkyBend.value.set(2*k*side*dx,2*k*dz,4*k*h*side,4*k*h);
        u.uSkyAxis.value.set(-m[8],-m[10]).normalize();
      }
      skyDomeFrame(dt,dome,u,light,direction,night,reduced?0:t);
    }
    fxAmbient(dt,FX.k,!inside,overview || cam.position.y>22,light,focus,t,skyCover,heightAt);
    return night;
  }
  return {apply,frame,rewind(){state.clock=stops[index][2]*DAY;},get name(){return stops[index][0];},
    get label(){
      const f=dayFrac();
      return stops[f<.075?3:f<.53?0:f<.68?1:2][1];
    },next(){index=(index+1)%stops.length;state.clock=stops[index][2]*DAY;timeHold=true;}};
}

// Keep static beds in one draw per finish. Clusters follow the same curved
// bounds as the ground. Only send new transforms when a cluster enters or
// leaves the camera, including the return from a wide view.
function terrainBedView(mesh){
  const attr=mesh.instanceMatrix,cells=new Map();
  // Placement and undo use stable indices even when only a subset is drawn.
  // Refit after edits, including beds already cleared when the view starts.
  const bed=mesh.plantSource={array:attr.array.slice(),count:mesh.count,dirty:true};
  const all=bed.array;
  const transform=new T.Matrix4(),bounds=new T.Box3();
  mesh.geometry.computeBoundingBox();
  let clusters;
  function refit(){
    cells.clear();
    for(let i=0;i<bed.count;i++){
      transform.fromArray(all,i*16);
      const id=Math.floor(all[i*16+12]/5)*1024+Math.floor(all[i*16+14]/5);
      let cell=cells.get(id);
      if(!cell){cell={box:new T.Box3(),ids:[],seen:true};cells.set(id,cell);}
      cell.box.union(bounds.copy(mesh.geometry.boundingBox).applyMatrix4(transform));
      cell.ids.push(i*16);
    }
    clusters=Array.from(cells.values());
    for(const c of clusters){c.lo=c.box.min.y;c.hi=c.box.max.y;}
    bed.dirty=false;
  }
  attr.setUsage(T.DynamicDrawUsage);
  return function select(frustum){
    const o=CURVE.u.origin.value;
    let dirty=bed.dirty;
    if(dirty)refit();
    for(const c of clusters){
      const a=c.box.min,b=c.box.max;
      a.y=c.lo-Math.max(curveDrop(a.x,a.z),curveDrop(a.x,b.z),curveDrop(b.x,a.z),curveDrop(b.x,b.z));
      b.y=c.hi-curveDrop(clamp(o.x,a.x,b.x),clamp(o.z,a.z,b.z));
      const seen=!frustum || frustum.intersectsBox(c.box);
      if(seen!==c.seen){dirty=true;c.seen=seen;}
    }
    if(!dirty)return;
    let n=0;
    for(const c of clusters)if(c.seen)for(const i of c.ids){
      for(let j=0;j<16;j++)attr.array[n++]=all[i+j];
    }
    mesh.count=n/16;
    if(n){attr.updateRange.count=n;attr.needsUpdate=true;}
  };
}

// Keep the recorded route intact. Only step beside it on open ground.
// On a bridge, by the water or against a wall use Pip’s original footprint.
function terrainPupStep(m,q,next,p,dt,blocks){
  const support=m.support;
  const ground=support.layer(next)==='ground'&&support.layer(q)==='ground';
  let room=ground ? .84*(1-smooth(.14,.69,Math.abs(p.x-next.x))):0;
  // On the landing beach the same shelf supports both walkers. Tuck
  // back in before deep water and keep clear of the river mouths.
  const tide=m.world?.yard?.study?.landing && m.world.tide;
  const bank=m.bank(next.x,next.z),edge=m.edge(next.x,next.z);
  const wade=tide && edge> -4 && bank>2;
  const dry=smooth(.9,2.4,Math.min(-edge-1.6,bank));
  room*=wade?Math.max(dry,smooth(2,3.4,bank)*smooth(0,1.3,tide.shallows-tide.band(next.x,next.z))):dry;
  // Leave enough distance to tuck in gradually before a trunk or tent.
  for(let i=0;i<blocks.length && room>0;i++){
    const b=blocks[i],dx=next.x-b[0],dz=next.z-b[1],r=b[2]+.16;
    if(Math.abs(dx)>r+2||Math.abs(dz)>r+2)continue;
    room=Math.min(room,Math.max(0,(Math.sqrt(dx*dx+dz*dz)-r)*.56));
  }
  // Check the strip back to the footprint, not just the pup's own
  // slope. Two gentle lanes can diverge on opposite sides of a ledge.
  // Circular props are already covered above, so avoid rescanning them.
  if(room && (wade || m.field?.walkable)){
    for(let i=1;i<=6;i++){
      const side=i*.16,u=next.x-side,v=next.z;
      const h=m.travel(next,u,v);
      if(!Number.isFinite(h)||Math.abs(h-next.y)>.12||m.onDeck(u,v)){
        room=Math.min(room,Math.max(0,side-.24));break;
      }
      if(side>=room+.12)break;
    }
  }
  // Keep the entire step inside the speed budget. Stay level with the
  // footprint along Z, and spend only the remaining distance moving sideways.
  const limit=dt*5.2,dz=next.z-q.z,dx=next.x-q.x;
  if(room && Math.abs(dz)>limit && dx>=0 && dx<=room){
    // A catch-up frame can end partway to the next footprint. Preserve
    // the same lateral position until there is room to turn.
    const z=q.z+Math.sign(dz)*limit,y=support.step(q,q.x,z);
    if(Number.isFinite(y)&&!m.onDeck(q.x,z)&&Math.abs(y-q.y)<=.24&&
         (wade?tide.band(q.x,z)<=tide.shallows&&m.bank(q.x,z)>2:
          m.edge(q.x,z)<=-1.6&&y>support.water(q.x,z)+.06)){
      q.set(q.x,y,z);return -1;
    }
  }
  if(room && Math.abs(dz)<=limit){
    const lateral=Math.sqrt(limit*limit-dz*dz);
    // At a wall, keep walking parallel to it instead of alternating
    // between trying to move left and retreating toward the trail.
    const preferred=clamp(dx-room,-lateral,lateral);
    for(let i=0;i<3;i++){
      const shift=i===0?preferred:i===1?0:clamp(dx,-lateral,lateral);
      const offset=dx-shift;
      if(offset<0||offset>room+.001||(i&&shift===preferred))continue;
      const u=q.x+shift,v=next.z,h=support.step(q,u,v);
      if(Number.isFinite(h)&&!m.onDeck(u,v)&&Math.abs(h-q.y)<=.24&&
         (wade?tide.band(u,v)<=tide.shallows&&m.bank(u,v)>2:
          m.edge(u,v)<=-1.6&&h>support.water(u,v)+.06)){
        q.set(u,h,v);return Math.hypot(shift,dz);
      }
    }
  }
  // Retain unfinished footprints, including turns around a stump. A shortcut
  // directly to a later trail point can leave the pup trapped against it.
  const d=Math.hypot(dx,dz);
  if(d<=limit){q.copy(next);return d;}
  const u=q.x+dx*limit/d,v=q.z+dz*limit/d,h=support.step(q,u,v);
  if(Number.isFinite(h))q.set(u,h,v);
  else{
    // At a projecting corner first tuck back toward Pip's previous
    // X on this same row. This avoids walking into the face of the wall.
    const x=q.x+clamp(dx,-limit,limit),y=support.step(q,x,q.z);
    if(Math.abs(x-q.x)>1e-6&&Number.isFinite(y))q.set(x,y,q.z);
    else{
      // Probe progressively wider tangents for oblique corners.
      for(let i=1;i<=3;i++){
        const c=i===1 ? .866 : i===2 ? .5 : 0,s=i===1 ? .5 : i===2 ? .866 : 1;
        for(let side=-1;side<=1;side+=2){
          const a=q.x+(c*dx-side*s*dz)*limit/d;
          const b=q.z+(c*dz+side*s*dx)*limit/d;
          const height=support.step(q,a,b);
          if(Number.isFinite(height)){q.set(a,height,b);return -1;}
        }
      }
    }
  }
  return -1;
}

function terrainLab(asset) {
  const params=new URLSearchParams(location.search), flat=terrainMode==='flat';
  const mobileLook=mobileIsland && params.get('mobileLight')!=='previous';
  const lv=GFX_NAMES.indexOf(params.get('quality'));
  gfxLv=lv>=0?lv:2;
  gfxLow=gfxLv===0; fpsCap=60; p2LineMat.visible=!gfxLow;
  if(mobileIsland){
    if(!FPS_OPTS.includes(120))FPS_OPTS.splice(2,0,120);
    fpsCap=120;
    try{
      const fps=Number(localStorage.getItem('pips-fps'));
      if(FPS_OPTS.includes(fps))fpsCap=fps;
    }catch(_){}
  }
  renderer.shadowMap.enabled=!gfxLow; gfxApply();
  islandSharedFinishes();
  if(terrainMode==="cottage") return cottageLab(params,asset);
  const basin=terrainMode==='valley'?terrainValley(params):terrainMode==='river'?terrainRiver(params):null,river=basin && basin.river;
  const stream=basin?basin.stream:terrainMode==='falls'?terrainStream():null;
  const span=(!river && (stream || terrainMode==='bridge'))?terrainBridge():null;
  const reach=terrainMode==='reach'?terrainReach():null;
  const scale=asset?.bakery || (asset && params.get('opening')==='landing')?brookScale(params):0;
  const world=terrainMode==='northwest'?(harbourIsland(params,scale)||northwestMap(scale)):null;
  if(world?.yard?.study?.landing){
    world.yard.study.mayor=asset?.mayor;
    world.yard.study.neighbours=asset?.neighbours;
    world.yard.study.outfit=asset?.outfit;
  }
  const discovery=world || terrainMode==='discovery'?terrainDiscovery(world):null;
  const deckMap=discovery || reach;
  const terraces=discovery || (terrainMode==='terraces'?terrainTerraces():null);
  const compare=terrainMode==='compare', canyon=!!reach || !!terraces || compare || !!span || terrainMode==='canyon' || !!river;
  const rise=terrainRiseOptions.find(o=>o.id===params.get('rise'));
  let meadow=reach || terraces || (compare?terrainCompare(rise?rise.id:params.get('layout')||'free'):basin || (canyon?terrainCanyon(span,stream):terrainMeadow(flat)));
  let {scene,ground,sea,light,fill,obstacles,falls,sight,patch,ocean,climate}=terrainScene(meadow);
  const district=world && world.village?villageBuild(world.village,scene,meadow,obstacles,asset):null;
  const buildings=meadow.buildings=(world?.brook?.scale||world?.yard)?buildingView(scene):null;
  const homes=world?.brook?.scale?brookHomes(world.brook,scene,meadow,obstacles,asset,sight):null;
  const tide=world?.tide, grove=tide && params.has('grove') && !world.yard && !world.retreat && asset?.resources?brookGrove(asset.resources,scene,meadow,obstacles):null;
  let houseTest=null;
  if(world && world.lot){
    const {x,z}=world.lot,at=meadow.field.at,original=loopHouseModel('mason',1);
    original.position.set(x,at(x,z),z);scene.add(original);
    houseTest=cottageLot(scene,original,x,z,at);
    // The central blockers persist when the original house is selected.
    for(const dx of [-.54,0,.54]) for(const dz of [-.24,.24]) obstacles.push([x+dx,z+dz,.66]);
    const walls=[];
    for(const dx of [-1.76,-.88,0,.88,1.76]) for(const dz of [-1.33,-.44,.44,1.33]){
      const wall=[x+dx,z+dz,0];walls.push(wall);obstacles.push(wall);
    }
    const sync=()=>{for(const wall of walls) wall[2]=houseTest.model.root.visible?.73:0;};
    sync();
    const toggle=houseTest.button.onclick;
    houseTest.button.onclick=()=>{
      if(!houseTest.model.root.visible && Math.abs(p.x-x)<2.5 && Math.abs(p.z-z)<2.1) home();
      toggle();sync();
    };
  }
  if(discovery && world?.retreat) world.retreat.install(discovery);
  if(discovery) discovery.support=terrainSupport(discovery,obstacles);
  const trackSun=world && !gfxLow ? sunTracker(light,ground.userData.splitTerrain && islandStableSun?20:light.shadow.camera.right) : null;
  const sunlight=light.position.clone();
  const mapCentre=world && new T.Vector3(world.mid,2,world.mid);
  const mapRadius=world && Math.ceil(Math.SQRT2*world.span)+6;
  const valley=meadow.valley, inland=valley && valley.build(scene);
  const crossing=span && span.build(scene), footbridge=river && river.buildDeck(scene);
  const east=[0,1,0,-1], south=[1,0,-1,0];
  const sx=()=>river?east[river.side]:0, sz=()=>river?south[river.side]:1;
  let {at}=meadow.field;
  const p=pip.position, pup=dog.g, q=pup.position;
  const pupStep=!stridePrevious && !reduced && dog.kind==='dog' ? pupStride(dog,p,mobileLook) : null;
  scene.add(pip,pup); pup.visible=pip.visible=true;
  const goal=new T.Vector3(), focus=new T.Vector3(), dir=new T.Vector3();
  const shadows=[pip,pup].map((o,i)=>{
    const m=new T.Mesh(blobGeo,blobMat); m.scale.setScalar(i ? .73:.97); scene.add(m); return m;
  });
  const held=new Set();
  let vista=!!terraces && params.has('vista') && !params.has('wide');
  let lens=params.has('follow')?'standard':params.get('lens')==='curve'?'curve':'wide';
  let postcard=null;
  function followTerraces(){
    if(!vista) return;
    vista=false;
    if(postcard) postcard.setAttribute('aria-pressed','false');
  }
  let pointer=null, wide=params.has('wide'), tour=-1, rain=params.has('rain');
  let castPan=0;
  let close=canyon?params.get('camera')==='close':params.get('camera')!=='follow', lift=0, zoom=+close;
  if(valley || compare || terraces || reach) {close=false;zoom=0;}
  const fixed=!!reach || !!terraces || compare || params.get('camera')==='fixed';
  const valleyTilt=fixed || reduced || params.get('tilt')==='0' ? 0 : 10*Math.PI/180;
  const baseEye=new T.Vector3();
  const meter=valley && params.has('meter') ? document.createElement('output') : null;
  if(meter){
    meter.style.cssText='display:block!important;position:fixed;right:14px;top:15px;z-index:9999;pointer-events:none;background:#241c18cc;color:white;padding:8px 13px;border-radius:20px;font:bold 14px system-ui';
    document.body.appendChild(meter);
  }
  let last=0, elapsed=0;
  // A local shower shows wet ground and the dry return without affecting game weather.
  const drops=new Float32Array((gfxLow?0:450)*6);
  const localRain=terrainRefine && !!terraces && !gfxLow;
  const showerGeo=new T.BufferGeometry();
  showerGeo.setAttribute('position',new T.BufferAttribute(drops,3));
  const shower=new T.LineSegments(showerGeo,new T.LineBasicMaterial({color:0xe9f9ff,transparent:true,opacity:.43,depthWrite:false}));
  shower.frustumCulled=false; scene.add(shower);
  shower.name='Terrain shower';
  const rainLandings=localRain?new Float32Array(drops.length/2):null;
  if(rainLandings) rainLandings.fill(NaN);
  let rainClock=0;
  if(localRain) showerGeo.attributes.position.setUsage(T.DynamicDrawUsage);
  function rainFrame(dt){
    // Recycle a world-aligned field. The bottom of each streak ends on land
    // or water and flicks out briefly on impact, using the same two vertices.
    const amount=rainAmt, count=Math.round((gfxLv===2?450:285)*amount);
    showerGeo.setDrawRange(0,2*count);
    shower.material.opacity=.23+.20*amount;
    rainClock+=dt*(1.15+.62*amount);
    const drift=(.42+1.35*WIND.g)*amount,dx=WIND.x*drift,dz=WIND.z*drift;
    for(let i=0;i<6*count;i+=6){
      const a=hash(i,85)*22,b=hash(i,88)*22;
      const x=Math.fround(a+22*Math.round((p.x-a)/22)),z=Math.fround(b+22*Math.round((p.z-b)/22));
      const t=(rainClock+hash(i,87))%1,h=Math.max(0,1-t*1.08);
      const j=i/2;
      if(rainLandings[j]!==x || rainLandings[j+2]!==z){
        rainLandings[j]=x;rainLandings[j+2]=z;
        const water=meadow.bank(x,z)<0?(world?world.surface(x,z):meadow.water):meadow.sea;
        rainLandings[j+1]=Math.max(at(x,z),water);
      }
      const y=rainLandings[j+1];
      const k=h>0?.019+.014*amount:0, splash=h>0?0:(1-t)*.84;
      drops[i]=x-dx*h;drops[i+1]=y+.018+9*h;drops[i+2]=z-dz*h;
      drops[i+3]=drops[i]-dx*k+(i%12?splash:-splash);
      drops[i+4]=drops[i+1]+9*k+splash*.7;
      drops[i+5]=drops[i+2]-dz*k;
    }
    showerGeo.attributes.position.updateRange.count=6*count;
    showerGeo.attributes.position.needsUpdate=true;
  }
  const launch=new T.Vector3(), pad=meadow.ledge;
  let flight=-1, ready=false, landing=false;
  // Replay Pip's route a short distance behind. A straight line to Pip could
  // send the dog across a wall at a hairpin. Keep a reusable ring of steps.
  const trailSize=mobileLook?256:64;
  const trail=canyon?Array.from({length:trailSize},()=>new T.Vector3()):null;
  // Measure separation along the path. A single slow frame must not
  // halve the desired lag and drain the queue on a high-refresh screen.
  const trailMetres=mobileLook && pupStep?new Float64Array(trailSize):null;
  let tail=0,count=0,metres=0;
  const tapSteps=[];
  function home() {
    tapSteps.length=0;
    if(district) district.reset();
    if(postcard) followTerraces();
    if(falls && falls.steps) falls.steps.reset();
    p.set(0,at(0,8),8); pip.rotation.y=-.35;
    q.set(1,at(1,7.7),7.7); pup.rotation.y=-.5;
    if(canyon) {
      flight=-1; tail=count=0; landing=false;
      const start=last===0 && pad && params.has('jump')?pad:meadow.points[0];
      p.set(start.x,at(start.x,start.z),start.z);
      if(span && last===0 && params.has('cross')) p.set(-5.85,at(-5.85,0),0);
      if(span && last===0 && params.has('below')) p.set(0,at(0,-2),-2);
      if(stream && last===0 && params.has('shelf')) p.set(1.96,at(1.96,-5.1),-5.1);
      if(stream && last===0 && params.has('pool')) p.set(-.42,at(-.42,-.8),-.8);
      if(river && last===0 && params.has('bank')) p.set(river.left-.83,at(river.left-.83,river.station),river.station);
      if(river && last===0 && params.has('mouth')){
        const z=12.4,x=stream.center(z)-stream.width(z)-1.12;
        p.set(x,at(x,z),z);
      }
      if(reach){
        pip.rotation.y=Math.PI;
        if(last===0 && params.get('start')==='pool') p.set(5.17,at(5.17,-3.35),-3.35);
        if(last===0 && params.get('start')==='ford') p.set(5.36,at(5.36,-8.32),-8.32);
        if(last===0 && params.get('start')==='bend') p.set(-3.06,at(-3.06,6.65),6.65);
      }
      if(valley && last===0) valley.spawn(p);
      if(terraces && last===0){
        if(discovery) pip.rotation.y=Math.PI;
        const spot=discovery?{...(world?{crossing:[-3.4,5.25],slope:[6,-4.75],east:[32,22],west:[0,28],coast:[-10,0],beach:[33.5,-12]}:{}),valley:[4.8,7.56],river:[0,5.25],ford:[-5,4.8],falls:[2,.1],cave:[2,-4.5],summit:[4.4,-5.45]}[params.get('start')]:{river:[0,4.76],falls:[0,2.1],cave:[2,-4.5],summit:[4.4,-5.45],path:[-5,.3]}[params.get('start')];
        if(spot) p.set(spot[0],params.get('start')==='cave'?2:at(...spot),spot[1]);
      }
      if(world && world.brook && last===0){
        const b=world.brook,spot={...b.starts,bakery:[5.6,29.4],middle:[-1.1,21.6],lane:b.main[4],ridge:b.main[11],grove:b.lane[5]}[params.get('start')];
        if(spot) p.set(spot[0],at(...spot),spot[1]);
      }
      if(district) pip.rotation.y=Math.PI;
      if(district && world.village.study && params.get('start')==='bakery')
        p.set(4.3,at(4.3,22.4),22.4);
      if(houseTest){
        const {x,z}=world.lot;
        p.set(x+1.5,at(x+1.5,z+3.45),z+3.45);pip.rotation.y=Math.PI;
      }
      q.set(p.x-.55,at(p.x-.55,p.z+.6),p.z+.6);
      if(reach && last===0 && params.get('start')==='pool') q.set(4.62,at(4.62,-3.96),-3.96);
      if(reach && last===0 && params.get('start')==='bend') q.set(-2.39,at(-2.39,7.2),7.2);
      if(terraces && terraces.below(p)) q.set(p.x,2,p.z+.46);
      if(valley && valley.cave.onTop(p)) q.set(p.x,valley.cave.top.at(p.x,p.z+.42),p.z+.42);
    } else if(params.has('ridge') && tour===-1 && last===0) {
      p.set(0,at(0,-15),-15); q.set(1,at(1,-15),-15);
    }
    if(world?.yard){
      const [x,z]=world.yard.spawn;
      p.set(x,at(x,z),z);pip.rotation.y=Math.PI;
      const pupZ=world.yard.study?.inclines?z-.08:z+.52;
      q.set(x-.72,at(x-.72,pupZ),pupZ);tail=count=0;
    }
    if(world?.retreat && !world.yard){
      const deck=world.retreat;
      let [u,v]=({corner:[3.55,2.92],pier:[5.65,0],rear:[4.1,-2.8]})[params.get('spot')]||[.6,3.05];
      if(!Number.isFinite(deck.floor(...deck.point(u,v))))[u,v]=[3.55,2.92];
      const [x,z]=deck.point(u,v),[a,b]=deck.point(u-.55,v+.29);
      p.set(x,deck.floor(x,z),z);pip.rotation.y=deck.angle;q.set(a,deck.floor(a,b),b);
    }
    lift=0; focus.copy(p); goal.copy(p); tour=-1;
  }
  home();
  if(world?.retreat && !world.yard){
    sunPath='lr';
    const nav=document.createElement('nav');nav.id='retreatStages';
    nav.style.cssText='position:fixed;top:14px;left:50%;transform:translateX(-50%);background:#193238cc;padding:5px;border-radius:32px;display:flex;z-index:90';
    ['Stuga','Veranda','Brygga','↔'].forEach((label,i)=>{
      const b=document.createElement('button'),active=world.retreat.level===i+1;
      b.textContent=label;b.setAttribute('aria-label',i===3?'Vänd strandhuset':label);
      b.setAttribute('aria-pressed',String(active));
      b.style.cssText='border:0;border-radius:25px;padding:10px;font:bold 14px system-ui;color:'+(active?'#513929;background:#ffefc3':'white;background:transparent');
      b.onclick=()=>{params.set(i===3?'tilt':'level',i===3?(params.get('tilt')==='east'?'west':'east'):i+1);location.search=params.toString();};
      nav.appendChild(b);
    });document.body.appendChild(nav);
  }
  if(islandStableSun)sunPath='lr';
  const atmosphere=terraces?terrainAtmosphere(scene,light,fill,sunlight,params.get('time'),climate,sea,world?.yard?.study?.film,mobileLook && world?.yard?.study?.landing):null;
  if(district && params.get('clock')==='live') timeHold=false;
  if(climate){
    climate.select(SEASONS.includes(params.get('season'))?params.get('season'):'spring');
    snxKeep(pip);snxKeep(pup);
    heatHaze.id='terrainHeat';
    if(params.has('rain')) previewWeather(params.get('rain')==='light'?'rain':'heavy',true);
    rain=raining();
  }
  function weather() {
    if(atmosphere) return atmosphere.apply();
    islandWeather(rain&&!gfxLow?1:0,!gfxLow);
    if(sight) sight.weather();
    if(buildings) buildings.reveal.weather();
    light.intensity=rain ? .47:1.22; fill.intensity=rain ? .96:.87;
    fill.color.set(rain?'#c2dbfe':'#fffaff');
    scene.fog.color.set(rain?'#a1c0cc':'#d4efeb');
    scene.background.copy(scene.fog.color);
    islandSkyInputs(sunlight,light.color,fill.color,scene.fog.color);
    cinema.light.value.set(rain ? .4:1,0,0,+!gfxLow);
  }
  weather();
  // Keep the ordinary HUD and flat-plane input out of this isolated mode.
  document.body.classList.add('terrainLab');
  const bar=document.createElement('div'); bar.id='terrainControls';
  document.body.appendChild(bar);
  function control(label,icon,action) {
    const b=document.createElement('button'); b.type='button'; b.setAttribute('aria-label',label);
    b.innerHTML='<svg viewBox="0 0 32 32" width="30" height="30" aria-hidden="true">'+icon+'</svg>';
    b.onclick=action; bar.appendChild(b); return b;
  }
  const pressed=(b,on)=>b.setAttribute('aria-pressed',String(on));
  control('Till lägret','<path d="M3 26L18 5M29 26L14 5M4 25H28M12 25L16 17L20 25"/>',()=>{home();pressed(play,false);});
  const play=control('Följ stigen','<path d="M10 6L25 16L10 26Z" fill="currentColor"/>',()=>{
    if(tour>=0) { tour=-1; goal.copy(p); if(district) district.reset(); }
    else { if(district){wide=false;pressed(view,false);if(!timeHold) atmosphere.rewind();} home(); tour=1; }
    pressed(play,tour>=0);
  });
  const nearBtn=control('Nära '+morningName,'<circle cx="13" cy="13" r="8"/><path d="M19 19L27 27M9 13H17M13 9V17"/>',()=>{
    close=wide||!close; wide=false; pressed(view,false);pressed(nearBtn,close);
  });
  pressed(nearBtn,close&&!wide);
  const view=control('Översikt','<path d="M5 12V5H12M20 5H27V12M27 20V27H20M12 27H5V20"/><circle cx="16" cy="16" r="4"/>',()=>{followTerraces();wide=!wide;pressed(view,wide);pressed(nearBtn,close&&!wide);});
  pressed(view,wide);
  if(tide){
    tide.rings=terrainSwimRings(scene);
    if(grove){
      play.style.display='none';
      let seaView=params.get('start')==='tide';
      control('Växla mellan skog och hav','<path d="M3 11H28L22 5M29 21H4L10 27"/>',()=>{
        stopTour();held.clear();pointer=null;wide=false;pressed(view,false);
        seaView=!seaView;tail=count=0;
        const [x,z]=world.brook.starts[seaView?'tide':'resources'];
        p.set(x,at(x,z),z);pip.rotation.y=Math.PI;
        q.set(x-.55,at(x-.55,z+.6),z+.6);
        goal.copy(p);focus.copy(p);lift=0;
      });
    }
    const swim=control('Simring','<circle cx="16" cy="16" r="13"/><circle cx="16" cy="16" r="6"/><path d="M7 7L12 12M20 20L25 25M25 7L20 12M12 20L7 25"/>',()=>{
      // Removing the skill offshore strands Pip. Keep it until the return.
      if(tide.unlocked && tide.band(p.x,p.z)>tide.shallows) return;
      tide.unlocked=!tide.unlocked;pressed(swim,tide.unlocked);
    });
    pressed(swim,tide.unlocked);
    // Keep the study toggle out of the homestead toolbar.
    if(world.yard) swim.style.display='none';
    if(grove){
      let version=({previous:0,draft:1,b:2})[params.get('grove')]??3;
      function choose(index){
        version=index;grove.select(index);pressed(tree,index!==0);
        tree.setAttribute('aria-label',['Procedurmodeller','Blender original','Blender ljus','Blender vild'][index]);
        tree.querySelectorAll('circle').forEach((dot,i)=>dot.style.display=i<index?'':'none');
      }
      const tree=control('Blender-modeller','<path d="M16 3L6 17H10L4 24H28L22 17H26ZM16 24V25"/><circle cx="10" cy="29" r="1"/><circle cx="16" cy="29" r="1"/><circle cx="22" cy="29" r="1"/>',()=>{
        choose((version+1)%grove.roots.length);
      });
      choose(version);
    }
  }
  const clearing=grove && tide.clear && params.get('trail')!=='previous'?
    brookClearing(scene,meadow,obstacles,asset.resources,control,bar,!!ocean):null;
  if(district){
    if(district.stageButton){
      const advance=district.stageButton.onclick;
      district.stageButton.onclick=()=>{
        held.clear();pointer=null;stopTour();goal.copy(p);advance();
        if(meadow.support.blocked(p,p.x,p.z)) home();
      };
    }
    const toggleShadow=district.caster.onclick;
    district.caster.onclick=()=>{stopTour();goal.copy(p);toggleShadow();};
    const toggleDetail=district.detail.onclick;
    district.detail.onclick=()=>{stopTour();goal.copy(p);toggleDetail();};
    district.buttons.forEach((b,i)=>b.onclick=()=>{
      held.clear();pointer=null;home();pressed(play,false);district.select(district.keys[i]);
    });
  }
  const skyBtn=control('Våt mark','<path d="M16 4Q6 16 8 21A8.5 8.5 0 0 0 24 21Q26 16 16 4ZM12 20L14 23"/>',()=>{
    if(atmosphere) {previewWeather(raining() || snowAmt?'clear':'heavy',true);syncWeather();}
    else {rain=!rain;weather();pressed(skyBtn,rain);}
  });
  function syncWeather(){
    rain=raining();pressed(skyBtn,rain || state.wx.k==="snow");
    if(seasonBtn){
      seasonBtn.textContent=SEASON_SV[season];
      seasonBtn.setAttribute('aria-label','Byt årstid, nu '+seasonBtn.textContent);
      skyBtn.setAttribute('aria-label',season==='winter'?'Snöfall':'Regn');
    }
  }
  let seasonBtn=null;
  pressed(skyBtn,rain);
  let timeBtn=null,updateTimeLabel;
  if(atmosphere){
    const label=()=>{
      timeBtn.textContent=atmosphere.label;
      timeBtn.setAttribute('aria-label','Byt tid på dygnet, nu '+atmosphere.label);
    };
    updateTimeLabel=label;
    timeBtn=control('Byt tid på dygnet','',()=>{
      const resume=district && !timeHold;
      atmosphere.next();if(resume) timeHold=false;label();
    });
    timeBtn.className='terrainTime';label();
    document.body.classList.add('terrainSky');
    const dev=document.createElement('button');
    dev.id='terrainDev';dev.type='button';dev.textContent='DEV';
    dev.setAttribute('aria-label','Visa utvecklarverktygen');
    dev.onclick=()=>m2Dev(true);
    document.body.appendChild(dev);
    const row=document.createElement('div');
    seasonBtn=document.createElement('button');seasonBtn.type='button';
    seasonBtn.id='terrainSeason';
    seasonBtn.onclick=()=>{
      climate.select(SEASONS[(SEASONS.indexOf(season)+1)%SEASONS.length]);
      syncWeather();
    };
    row.appendChild(seasonBtn);document.querySelector('.m2bar').appendChild(row);
    wxBtn.addEventListener('click',syncWeather);
    syncWeather();
  }
  let grassBtn=null;
  if(patch){
    const label=()=>{
      grassBtn.textContent='Gräs '+patch.size;
      grassBtn.setAttribute('aria-label','Gräsyta '+patch.size+' × '+patch.size+' meter');
    };
    grassBtn=control('Gräs','',()=>{patch.next();label();});
    grassBtn.className='terrainTime terrainGrass';label();
  }
  const yard=world?.yard?brookYard(scene,meadow,obstacles,control,bar,(x,z)=>{
    held.clear();pointer=null;stopTour();wide=false;pressed(view,false);home();
    if(x!==undefined){p.set(x,at(x,z),z);goal.copy(p);focus.copy(p);q.set(x-.61,at(x-.61,z+.6),z+.6);}
  }):null;
  if(yard?.resumeHere){
    goal.copy(p);focus.copy(p);
    q.set(p.x-.61,at(p.x-.61,p.z+.6),p.z+.6);
  }
  const liveWeather=yard?.ui && !params.has('rain');
  if(liveWeather)state.wx.t=wxLen(state.wx.k);
  const morningMenu=!!world?.yard?.study?.days && !world.yard.study.lineup;
  const hasMenu=morningMenu||!!yard?.ui;
  if(hasMenu){
    // Practice rounds have no journal. Keep preferences separate from both games' progress.
    const prefs=yard.ui?yard.rules.s:{};
    function saveSettings(){
      if(yard.ui)return yard.saveSettings();
      try{localStorage.setItem('pips-morning-settings',JSON.stringify({
        sound:state.sound,ctrl:state.ctrl,closeCamera:close
      }));}catch(_){}
    }
    if(morningMenu){
      document.body.classList.add('morningMode');
      try{Object.assign(prefs,JSON.parse(localStorage.getItem('pips-morning-settings')));}catch(_){}
      state.sound=prefs.sound===true;Snd.set(state.sound);
      state.ctrl=prefs.ctrl==='tap'?'tap':'drag';
    }
    const runSample=params.has('practice') && params.get('spot')==='run' && params.get('phase')==='3';
    if(runSample && !reduced){
      // A disposable lap for comparing silhouettes. Use real steering and
      // collision checks. Any tap or arrow key takes over immediately.
      const lap=[[32.7,2.85],[32.4,3.35],[31.9,3.55],[26,3.55],[32.2,3.55],[32.7,3.1],[32.7,-8.6],[32.7,-2]];
      queueWalk(lap.concat(lap,lap).map(([x,z])=>new T.Vector3(x,at(x,z),z)));
    }
    close=runSample||!!prefs.closeCamera;
    zoom=+close;
    m2Connect({
      travelLab:morningMenu?(incline=false)=>location.assign(location.pathname+'?terrain=northwest&brook=1&mill=1&opening=landing&start=home&practice=1&projection=stable&days=1&season=summer&travel=1&nolog=1&quality='+GFX_NAMES[gfxLv]+(incline==='workshop'?'&workshop=1':incline?'&incline=1':'')):null,
      creator:morningMenu?creatorReopen:null,
      name:morningMenu?'Första morgonen':'West Bay',
      omit:['draw','grass','pay','rfog','rcam','again'],
      pause(){
        held.clear();pointer=null;stopTour();goal.copy(p);
        yard.hold(false);yard.ui?.menu(false);
      },
      save:saveSettings,
      camera:()=>close?2:1,
      changeCamera(){
        nearBtn.onclick();prefs.closeCamera=close;saveSettings();
      },
      graphics(i){
        // Terrain meshes and shadow buffers are built once at startup.
        // Save before recreating them and keep every mode and slot parameter.
        if(params.get('quality')===GFX_NAMES[i])return;
        if(params.has('practice')){weather();return;}
        saveSettings();
        const url=new URL(location.href);
        url.searchParams.set('quality',GFX_NAMES[i]);location.replace(url.href);
      }
    });
  }
  if(yard){
    meadow.walkToCampMark=(x,z)=>{
      stopTour();
      tapWalk(new T.Vector3(x,at(x,z),z));
    };
    for(const b of [play,grassBtn,timeBtn]) if(b) b.style.display='none';
    document.body.classList.add('yardMode');
  }
  if(district){
    // Changing conditions invalidates a timed lap. Resume live samples.
    for(const b of [view,skyBtn,seasonBtn,timeBtn,grassBtn]) if(b) b.addEventListener('click',()=>{
      stopTour();goal.copy(p);district.reset();
    });
  }
  function labUrl() {
    const url=new URL(location.href); url.searchParams.set('terrain',flat?'1':'flat');
    for(const [k,on] of [['wide',wide],['rain',rain]]) {
      if(on) url.searchParams.set(k,'1'); else url.searchParams.delete(k);
    }
    if(!fixed) url.searchParams.set('camera',close?'close':'follow');
    return url.href;
  }
  let tracks=null;
  const guide=span?control('Visa tasspår','<g fill="currentColor" stroke="none"><ellipse cx="16" cy="21" rx="9" ry="7"/><circle cx="6" cy="13" r="3"/><circle cx="13" cy="7" r="3"/><circle cx="21" cy="8" r="3"/><circle cx="27" cy="15" r="3"/></g>',()=>{
    if(!tracks) tracks=span.pawTrail(scene,at);
    else tracks.visible=!tracks.visible;
    pressed(guide,tracks.visible);
  }):null;
  if(guide) {pressed(guide,false);if(params.has('guide')) guide.onclick();}
  let turn=null;
  if(river){
    bar.className='riverControls';
    turn=control('Vrid kameran','<path d="M25 14A10 10 0 1 0 24 22M25 6V14H17"/>',()=>{
      river.side=(river.side+1)%4;lift=0;pointer=null;held.clear();
    });
    if(!valley){
      function variant(key,value){
        const url=new URL(location.href);
        url.searchParams.set(key,value);url.searchParams.set('side',river.sides[river.side]);
        url.searchParams.set('bank','1');url.searchParams.delete('mouth');url.searchParams.delete('pool');url.searchParams.delete('shelf');
        for(const [k,on] of [['wide',wide],['rain',rain]]) {
          if(on) url.searchParams.set(k,'1');else url.searchParams.delete(k);
        }
        url.searchParams.set('camera',close?'close':'follow');location.replace(url.href);
      }
      const icons={mixed:'M4 10Q10 5 16 10T28 10M5 22H9M14 20H18M23 18H27',ford:'M6 22H9M14 16H17M22 10H25',bridge:'M4 23V10M28 23V10M4 13Q16 20 28 13M4 18Q16 25 28 18',deep:'M3 11Q9 5 16 11T29 11M3 21Q9 15 16 21T29 21'};
      control('Byt övergång','<path d="'+icons[river.kind]+'"/>',()=>variant('crossing',river.kinds[(river.kinds.indexOf(river.kind)+1)%river.kinds.length]));
      const widthBtn=control('Bred flod','<path d="M3 16H29M10 9L3 16L10 23M22 9L29 16L22 23"/>',()=>variant('width',river.broad?'normal':'wide'));
      pressed(widthBtn,river.broad);
    }
  }
  if(reach){
    nearBtn.style.display='none';
    const panel=document.createElement('div'),build=document.createElement('button');
    panel.id='terrainCompare';build.type='button';build.textContent='Lås upp bron';
    panel.appendChild(build);document.body.appendChild(panel);
    play.style.display='none';
    build.onclick=()=>{
      if(reach.open) return;
      reach.unlock();goal.copy(p);build.textContent='Bron är öppen';
      build.disabled=true;play.style.display='grid';
    };
    reach.buildButton=build;
    const presets=[['standard','Kamera 2'],['wide','Vid'],['curve','Böjd']];
    const tabs=presets.map(([id,text])=>{
      const btn=document.createElement('button');
      btn.type='button';btn.textContent=text;panel.appendChild(btn);pressed(btn,id===lens);
      btn.onclick=()=>{
        lens=id;wide=false;pressed(view,false);
        tabs.forEach((tab,i)=>pressed(tab,presets[i][0]===lens));
      };
      return btn;
    });
    reach.tabs=tabs;
    reach.bendButton=control('Flodkrök','<path d="M5 4C29 5 1 25 25 28M13 4C37 5 9 23 29 20"/>',()=>{
      home();wide=false;pressed(view,false);held.clear();pointer=null;pressed(play,false);
      p.set(-3.06,at(-3.06,6.65),6.65);
      q.set(-2.39,at(-2.39,7.2),7.2);focus.copy(p);goal.copy(p);
    });
  }
  if(discovery){
    nearBtn.style.display='none';

  }else if(terraces){
    nearBtn.style.display='none';
    postcard=control('Vy över fallen','<path d="M2 25L12 8L19 19L23 13L30 25Z"/><circle cx="23" cy="7" r="3"/>',()=>{
      vista=!vista;wide=false;pressed(view,false);pressed(postcard,vista);
    });
    pressed(postcard,vista);
    const label=document.createElement('div');label.id='terrainCompare';
    const title=document.createElement('button');title.type='button';
    label.appendChild(title);document.body.appendChild(label);
    const stops=[[0,11,'Strand'],[0,7.96,'Äng +1'],[0,4.76,'Flod +2'],[0,2,'Vadställe'],[-5,.25,'Stig +2'],[2,-.55,'Grottfall +4'],[2,-4.5,'Grotta'],[4.4,-5.45,'Utsikt']];
    let index=({river:2,falls:3,path:4,cave:6,summit:7})[params.get('start')]||0;
    title.setAttribute('aria-label','Nästa plats');
    title.onclick=()=>{
      followTerraces();stopTour();held.clear();pointer=null;tail=count=0;
      const [x,z,name]=stops[index=(index+1)%stops.length];
      p.set(x,name==='Grotta'?2:at(x,z),z);q.set(x,name==='Grotta'?2:at(x,z+.45),z+.45);
      goal.copy(p);focus.copy(p);
    };
    terraces.status=()=>{
      const zone=terraces.below(p)?'Grotta':p.z>9.75?'Strand':p.z<5.3 && p.y<1.83?'Vadställe':'Mark';
      const caption=zone+'  ·  '+(p.y>=0?'+':'')+p.y.toFixed(1)+'   ›';
      if(title.textContent!==caption) title.textContent=caption;
    };
  }
  let compareUI=null,blocked=false;
  if(compare){
    nearBtn.style.display='none';
    const worlds=new Map([[meadow.layout,{meadow,scene,ground,light,fill,obstacles}]]);
    function showBlocked(){
      if(blocked && !meadow.mask){
        meadow.mask=terrainBlockedOverlay(meadow,obstacles);
        scene.add(meadow.mask);
      }
      if(meadow.mask) meadow.mask.visible=blocked;
    }
    const eye=control('Visa hinder','<path d="M2 16Q16 -3 30 16Q16 35 2 16Z"/><circle cx="16" cy="16" r="5"/>',()=>{
      blocked=!blocked;pressed(eye,blocked);showBlocked();
    });
    pressed(eye,false);
    function switchLayout(layout){
      if(layout===meadow.layout) return;
      if(!worlds.has(layout)){
        const other=terrainCompare(layout);
        worlds.set(layout,{meadow:other,...terrainScene(other)});
      }
      ({meadow,scene,ground,light,fill,obstacles}=worlds.get(layout));
      at=meadow.field.at;
      scene.add(pip,pup,shower,...shadows);
      stopTour();pointer=null;held.clear();tail=count=0;
      // Preserve the viewpoint whenever the other terrain has walkable ground.
      // If the player was on a slope that became a wall, snap to its nearest bank.
      for(const actor of [p,q]){
        if(meadow.wall(actor.x,actor.z)){
          let best=Infinity,bx=actor.x,bz=actor.z;
          for(let i=-12;i<=12;i++) for(let j=-12;j<=12;j++){
            const ds=i*i+j*j,x=actor.x+i*.2,z=actor.z+j*.2;
            if(ds<best && !meadow.wall(x,z) && obstacles.every(([a,b,r])=>Math.hypot(x-a,z-b)>=r)){
              best=ds;bx=x;bz=z;
            }
          }
          actor.set(bx,0,bz);
        }
        actor.y=at(actor.x,actor.z);
      }
      focus.copy(p);goal.copy(p);weather();showBlocked();
    }
    compareUI=terrainCompareUI(meadow.layout,switchLayout);
    compareUI.eye=eye;
  }
  if(valley && !params.has('dev')){
    for(const button of [nearBtn,turn,view]) button.style.display='none';
  } else if(valley) nearBtn.style.display='none';
  const floatBtn=valley?control('Simring','<circle cx="16" cy="16" r="12"/><circle cx="16" cy="16" r="6"/><path d="M8 8L12 12M20 20L24 24M8 24L12 20M20 12L24 8"/>',()=>{
    pressed(floatBtn,valley.toggle(p,q));
  }):null;
  if(inland) pressed(floatBtn,false);
  function canLeap() {
    return !!pad && flight<0 && Math.hypot(p.x-pad.x,p.z-pad.z)<.94 && p.x<=pad.x+.25;
  }
  const leap=pad?control('Hoppa ner','<path d="M4 23Q12 -6 26 24M17 21L26 25L29 16"/>',()=>{
    if(!canLeap()) return;
    stopTour(); pointer=null; held.clear(); launch.copy(p); flight=0;
    pip.rotation.y=Math.atan2(pad.end-p.x,pad.z-p.z);
  }):null;
  if(leap) {leap.style.display='none';leap.className='ledgeJump';}
  const hill=canyon?null:control('Höjdskillnader','<path d="M3 26L13 7L20 19L24 13L30 26ZM10 13L14 15L16 13"/>',()=>location.replace(labUrl()));
  if(hill) pressed(hill,!flat);
  const beds=mobileIsland && params.get('terrainDraw')!=='previous'?
    scene.children.filter(m=>m.userData.staticBed).map(terrainBedView):null;
  function drawScene(dt,frustum){
    if(beds)for(const select of beds)select(frustum);
    if(district && district.instances) return district.instances.draw(drawDistrict);
    if(district) return drawDistrict();
    drawWorld();
  }
  function drawDistrict(){return district.shadow.draw(drawWorld);}
  const compactLight=mobileLook && !gfxLow;
  function drawWorld(){
    if(atmosphere) fxCompose(scene,light,focus,buildings?.reveal.draw,compactLight);
    else if(sight) sight.draw();else renderer.render(scene,cam);
  }
  const tiles=world && params.get('tiles')!=='off' ?
    islandTilePass([ground,sea,meadow.riverMesh].filter(Boolean),drawScene,true) : null;
  function drawLab(){
    if(tiles && !wide) tiles(0,light);
    else drawScene();
  }
  // A review capture uses the real render buffer without the page controls.
  if(params.has('capture')) control('Spara bild','<path d="M4 10H10L12 6H20L22 10H28V26H4Z"/><circle cx="16" cy="18" r="5"/>',()=>{
    drawLab();
    const link=document.createElement('a'); link.href=canvas.toDataURL('image/png');
    link.download=flat?'Island-Flat.png':'Island-Hills.png'; link.click();
  });
  const canyonWalk=terrainMode==='bridge';
  const landings=canyonWalk?span.route.map(([x,z])=>[x,z,at(x,z)]):null;
  function tapWalk(hit){
    tapSteps.length=0;
    goal.copy(hit);
    if(canyonWalk){
      const route=terrainRoute(p,hit,landings,obstacles,(v,x,z)=>{
        for(const [a,b,r] of obstacles) if((x-a)**2+(z-b)**2<r*r) return NaN;
        return span.travel(v,x,z,meadow);
      },span.above);
      if(route) queueWalk(route);
      else if(span.above(p)!==span.above(hit)) goal.copy(p);
      return;
    }
    if(!discovery || (!meadow.onDeck(hit.x,hit.z) && meadow.bank(hit.x,hit.z)<0 && !(world?.shallows(hit.x,hit.z)>.89))) return;
    // A tap directly across a locked span should still reveal the lock.
    if(!meadow.deck.visible && meadow.locked.some(([a,b])=>
      Math.min(Math.hypot(p.x-a[0],p.z-a[1])+Math.hypot(hit.x-b[0],hit.z-b[1]),
        Math.hypot(p.x-b[0],p.z-b[1])+Math.hypot(hit.x-a[0],hit.z-a[1]))<.5)) return;
    const route=terrainRoute(p,hit,meadow.anchors,obstacles,meadow.support.step,meadow.support.layer);
    if(!route){
      // A missed route to the other floor must never send Pip into the
      // cliff beneath it. Keep ordinary directional walking for water.
      if(meadow.below(hit)!==meadow.below(p)) goal.copy(p);
      return;
    }
    queueWalk(route);
  }
  function queueWalk(route){
    for(let i=route.length-1;i>0;i--) tapSteps.push(route[i]);
    goal.copy(route[0]);
  }
  function stopTour(completed=false){ if(district&&!completed) district.reset();tapSteps.length=0; if(tour>=0) {tour=-1;pressed(play,false);} }
  function touch(e) {
    e.stopImmediatePropagation();
    if(yard?.visit || hasMenu && (gamePaused()||dressing))return;
    if(e.type==='pointerdown'&&yard?.dismissMap?.())return;
    if(yard?.ui?.dialog.open===true)return;
    if(yard?.planning){
      if(e.type==='pointerdown') wrap.setPointerCapture(e.pointerId);
      if(e.type==='pointerdown' || (e.type==='pointermove' && e.buttons)){
        const rect=canvas.getBoundingClientRect();
        ndc.set(2*(e.clientX-rect.left)/rect.width-1,1-2*(e.clientY-rect.top)/rect.height);
        ray.setFromCamera(ndc,cam);
        const point=ray.ray.at((2.43-ray.ray.origin.y)/ray.ray.direction.y,new T.Vector3());
        yard.locate(point.x,point.z);
      }
      return;
    }
    if(e.type==='pointerdown' && !pointer) {
      if(hasMenu && state.sound)Snd.init();
      stopTour(); pointer={id:e.pointerId,x:e.clientX,y:e.clientY,dx:0,dz:0};
      wrap.setPointerCapture(e.pointerId); goal.copy(p);
    }
    if(!pointer || e.pointerId!==pointer.id) return;
    if(e.type==='pointermove'){
      pointer.dx=e.clientX-pointer.x; pointer.dz=e.clientY-pointer.y;
    }
    if(e.type==='pointerup'||e.type==='pointercancel'||e.type==='lostpointercapture') {
      if(e.type==='pointerup' && (Math.hypot(pointer.dx,pointer.dz)<9 || (hasMenu && !dragMode()))){
        if(yard?.reelTap?.()){pointer=null;return;}
        const r=canvas.getBoundingClientRect();
        ndc.set(2*(e.clientX-r.left)/r.width-1,1-2*(e.clientY-r.top)/r.height);
        ray.setFromCamera(ndc,cam);
        if(yard?.baitTap?.(ray.ray)){pointer=null;return;}
        // A floor tap always stays on the lower trail, even through faded planks.
        const highHit=inland && (valley.above(p) || p.y>1.8) && ray.intersectObject(inland.high.mesh)[0];
        const deck=highHit || (footbridge?ray.intersectObject(footbridge)[0]:crossing && (span.above(p) || p.y>4) && ray.intersectObject(crossing.mesh)[0]);
        // The same screen ray can cross both floors. Only the active one accepts taps.
        if(inland && valley.cave.onTop(p)){
          const top=ray.intersectObject(inland.chamber.roof)[0];
          if(top){goal.copy(top.point);pointer=null;return;}
        }
        if(discovery){
          const hit=discovery.pick(ray.ray,p);
          if(hit && !yard?.tap(hit) && !clearing?.tap(hit)) tapWalk(hit);
          pointer=null;return;
        }
        if(terraces && terraces.below(p)){
          const point=ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),-2),new T.Vector3());
          if(point) goal.copy(point);
          pointer=null;return;
        }
        if(reach){
          const hit=reach.pick(ray.ray);
          if(hit) goal.copy(hit);
          pointer=null;return;
        }
        const groundHits=ray.intersectObject(ground);
        const cutaway=sight||buildings?.reveal;
        let hit=cutaway?(groundHits.find(h=>!cutaway.obscures(h.point)) || groundHits[0]):groundHits[0];
        if(inland){
          // Tap the visible surface, not the bed behind the crystal.
          const lake=ray.intersectObject(inland.water)[0];
          if(lake && (!hit || lake.distance<hit.distance)) hit=lake;
        }
        if(deck && (!hit || deck.distance<hit.distance)) {
          if(highHit) goal.set(deck.point.x,0,0);
          else if(footbridge) goal.set(deck.point.x,0,river.bridge.station);
          else {
            const x=clamp(deck.point.x,-span.end,span.end);
            tapWalk(new T.Vector3(x,span.height(x),clamp(deck.point.z,-span.rail,span.rail)));
          }
          pointer=null;return;
        }
        if(hit && meadow.edge(hit.point.x,hit.point.z)<-.4) tapWalk(hit.point);
      }
      pointer=null;
    }
  }
  for(const name of ['pointerdown','pointermove','pointerup','pointercancel','lostpointercapture'])
    wrap.addEventListener(name,touch,true);
  function key(e) {
    if(e.type==="keydown"&&document.querySelector(".riverGuide[open]"))return;
    const k=e.key.toLowerCase();
    if(hasMenu && (gamePaused()||dressing))return;
    const menuOpen=yard?.inventoryOpen||yard?.choosing;
    const packMove=menuOpen&&['a','d','w','s','arrowleft','arrowright','arrowup','arrowdown'].includes(k);
    if(!yard?.visit&&yard?.shortcut&&(packMove||(menuOpen&&k==='e')||(k==='m'&&yard.morning?.plan.days)||['escape','b','q','t','enter'].includes(k)||/^[1-9]$/.test(k))&&!e.metaKey&&!e.ctrlKey&&!e.altKey){
      if(e.type==='keydown'&&(!e.repeat||packMove))yard.shortcut(k);
      if(menuOpen||yard.inventoryOpen)held.clear();
      e.preventDefault();e.stopImmediatePropagation();return;
    }
    if(yard?.visit){
      if(yard.roomInput){if(!e.repeat||!['e','escape','enter'].includes(k))yard.roomInput(k,e.type==='keydown');}
      else if(e.type==='keydown' && !e.repeat && k==='escape')yard.exit.onclick();
      else if(e.type==='keydown' && !e.repeat && k==='e')yard.bed.onclick();
      else yard.roomKey(k,e.type==='keydown');
      e.preventDefault();e.stopImmediatePropagation();
      return;
    }
    if(yard?.ui && !gamePaused() && !dressing && !yard.ui.dialog.open && k==='escape' && e.type==='keydown' && !yard.planning){
      e.stopImmediatePropagation();m2Open();return;
    }

    if(yard?.ui && k==='b' && e.type==='keydown' && !e.repeat){yard.ui.toggle();e.preventDefault();return;}
    if(yard?.ui?.dialog.open===true)return;
    if(yard?.planning){
      if(e.type==='keydown' && (!e.repeat || k!=='e')) yard.planKey(k);
      e.preventDefault();return;
    }
    if((yard || clearing) && k==='e'){
      if(yard){if(!e.repeat) yard.hold(e.type==='keydown');}
      else if(e.type==='keydown' && !e.repeat) clearing.act();
      e.preventDefault();return;
    }
    if(!['a','d','w','s','arrowleft','arrowright','arrowup','arrowdown'].includes(k)) return;
    e.stopImmediatePropagation(); e.preventDefault();
    if(e.type==='keydown') {yard?.dismissMap?.();if(hasMenu && state.sound && !e.repeat)Snd.init();held.add(k);stopTour();goal.copy(p);} else held.delete(k);
  }
  window.addEventListener('keydown',key,true); window.addEventListener('keyup',key,true);
  window.addEventListener('blur',()=>{pointer=null;held.clear();goal.copy(p);stopTour();});
  function move(dt) {
    landing=false;
    if(flight>=0) {
      // Align on the painted mark first. Starting at the back of the
      // activation radius would otherwise clip the rim on the way down.
      const align=.28;
      flight=Math.min(align+.95,flight+dt);
      if(flight<align) {
        const t=flight/align;
        p.set(launch.x+(pad.x-launch.x)*t,0,launch.z+(pad.z-launch.z)*t);
        p.y=at(p.x,p.z);
      } else {
        const t=Math.min(1,(flight-align)/.95);
        const y=at(pad.x,pad.z);
        p.set(pad.x+(pad.end-pad.x)*t,y+(at(pad.end,pad.z)-y)*t*t+3.8*t*(1-t),pad.z);
        if(flight>=align+.95) {
          flight=-1;landing=true;p.set(pad.end,at(pad.end,pad.z),pad.z);goal.copy(p);
        }
      }
      return true;
    }
    const down=(a,b)=>Number(held.has(a)||held.has(b));
    let dx=down('d','arrowright')-down('a','arrowleft'), dz=down('s','arrowdown')-down('w','arrowup');
    if(pointer && (!hasMenu || dragMode()) && Math.hypot(pointer.dx,pointer.dz)>8) {dx=pointer.dx;dz=pointer.dz;}
    if(dx||dz) {
      tapSteps.length=0;
      if(river){const a=dx;dx=a*sz()+dz*sx();dz=dz*sz()-a*sx();}
      goal.copy(p);
    }
    else {
      if(tour>=0) {
        goal.copy(meadow.points[tour]);
        if(Math.hypot(goal.x-p.x,goal.z-p.z)<.1 && ++tour===meadow.points.length) stopTour(true);
      }
      while(tapSteps.length && Math.hypot(goal.x-p.x,goal.z-p.z)<.025) goal.copy(tapSteps.pop());
      dx=goal.x-p.x; dz=goal.z-p.z;
    }
    const l=Math.hypot(dx,dz); if(l<.015) return false;
    const dist=Math.min(dt*(tide?3.6-1.46*tide.stroke(p):3.6),l), x=p.x+dx/l*dist,z=p.z+dz/l*dist;
    // Keep speed measured along the hillside. Slide around trunks and the tent.
    const travel=valley || terraces || reach;
    const step=discovery?discovery.support.step:travel && travel.travel;
    const target=travel && step(p,x,z);
    const support=travel?(Number.isFinite(target)?target:p.y):river?river.surface(x,z):span && (span.above(p) || (p.y>4 && Math.abs(x)<=span.end && Math.abs(z)<=span.rail))?span.height(x):at(x,z);
    const scale=dist/Math.hypot(dist,support-p.y);
    let u=p.x+(x-p.x)*scale,v=p.z+(z-p.z)*scale;
    if(!discovery || !discovery.below(p)) for(const [ox,oz,r] of obstacles) {
      const d=Math.hypot(u-ox,v-oz);
      if(d<r && d>0) {u=ox+(u-ox)*r/d; v=oz+(v-oz)*r/d;}
    }
    let surface;
    if(travel){
      surface=step(p,u,v);
      if(!Number.isFinite(surface)){
        surface=step(p,u,p.z);
        if(Number.isFinite(surface) && Math.abs(u-p.x)>.0001) v=p.z;
        else {u=p.x;surface=step(p,u,v);}
        if(!Number.isFinite(surface)){tapSteps.length=0;goal.copy(p);return false;}
      }
    } else if(span) {
      surface=span.travel(p,u,v,meadow);
      if(!Number.isFinite(surface)) {
        surface=span.travel(p,u,p.z,meadow);
        if(Number.isFinite(surface) && Math.abs(u-p.x)>.0001) v=p.z;
        else {u=p.x;surface=span.travel(p,u,v,meadow);}
        if(!Number.isFinite(surface)) {goal.copy(p);return false;}
      }
    } else if(canyon && !meadow.clear(p.x,p.z,u,v)) {
      if(meadow.clear(p.x,p.z,p.x,v)) u=p.x;
      else if(meadow.clear(p.x,p.z,u,p.z)) v=p.z;
      else {goal.copy(p);return false;}
    }
    if((!tide && meadow.edge(u,v)>-.4) || Math.hypot(u-p.x,v-p.z)<.0001) {tapSteps.length=0;goal.copy(p);return false;}
    pip.rotation.y=Math.atan2(u-p.x,v-p.z);
    p.set(u,travel?surface:river?river.surface(u,v):span?surface:at(u,v),v);
    if(pointer || held.size) goal.copy(p);
    return true;
  }
  const beamHeight=(x,z)=>{
    const y=at(x,z);
    return meadow.edge(x,z)<-2 && y>1.91 ? y : NaN;
  };
  // First Morning sleep (terrain-market.js): the tent Pip sleeps in, filmed
  // from outside while the clock runs from evening to morning.
  const sleepEye=new T.Vector3(),sleepAim=new T.Vector3(),frameCorner=new T.Vector3();
  // Step back until the whole home and its mailbox fit this screen. The view
  // direction stays, so a wide window keeps the framing it already had.
  function homeRoom(owner,share){
    const plan=yard?.morning?.plan,home=plan?.homes.find(h=>h.owner===owner);
    if(!home)return 0;
    const [x,z]=home.pos,y=at(x,z),post=plan.posts?.[owner];
    const house=owner==='pip'&&plan.pipShelter?.name==='Pip cottage',wide=house?2.5:1.65,top=house?4.2:2.6;
    const tall=Math.tan(cam.fov*Math.PI/360),across=tall*cam.aspect;
    let back=0;
    const fit=(u,h,v)=>{
      frameCorner.set(u,y+h,v).applyMatrix4(cam.matrixWorldInverse);
      back=Math.max(back,Math.abs(frameCorner.x)/(across*share)+frameCorner.z,Math.abs(frameCorner.y)/(tall*.97)+frameCorner.z);
    };
    cam.updateMatrixWorld();
    for(const s of [-1,1]){fit(x+s*wide,1.8,z+1.55);fit(x+s*wide*.8,top,z);}
    if(post){fit(post[0]-.3,1,post[1]);fit(post[0]+.45,1.4,post[1]);fit(post[0]-.3,0,post[1]);}
    cam.translateZ(back);
    return back;
  }
  function tick(dt) {
    // Music from the furniture ends with the visit to a menu, not after it.
    if(hasMenu && (ED.on||gamePaused()))yard?.morning?.market?.player?.stop();
    if(hasMenu && ED.on){
      // The room is a separate scene at the origin, outside the curved island.
      CURVE.u.strength.value=0;
      edRender(dt);return;
    }
    if(hasMenu && gamePaused())return;
    if(yard?.ui?.dialog.open===true){held.clear();pointer=null;goal.copy(p);return;}
    yard?.checkpoint?.(dt);
    if(yard?.visit){
      held.clear();pointer=null;tapSteps.length=0;goal.copy(yard.visit.out||p);
      // Indoor phases draw the room. The night outside returns false and
      // carries on below with the island, its sky and this camera.
      if((['inside','settle','wake','craft','sale'].includes(yard.visit.phase)||yard.sleepView)&&yard.roomFrame(dt))return;
    }
    const asleep=yard?.sleepView;
    elapsed+=dt;
    if(reach) reach.tick(elapsed);
    if(!atmosphere && (river || compare || reach)) meadowWind.value.set(.82,.57,elapsed,reduced || gfxLow?0:.66);
    const placing=yard?.planning;
    if(placing){held.clear();pointer=null;goal.copy(p);stopTour();wide=false;vista=false;pressed(view,false);}
    if(yard?.finishing){tapSteps.length=0;goal.copy(p);}
    const moving=!yard?.visit && !placing && !yard?.finishing && move(dt);
    if(moving && vista) followTerraces();
    if(terraces){terraces.tick(p,q,elapsed,dt);if(!discovery) terraces.status();}
    if(compareUI) compareUI.update(p,blocked);
    pipWalk=moving?pipWalk+dt:0;
    const swing=reduced?0:Math.sin(pipWalk*11);
    for(const l of limbs) l.g.rotation.x=swing*(l.arm ? .45:.6)*l.s;
    pb.position.y=.045*Math.abs(swing); strideStep(dt,moving,!!yard?.carrying,!moving && !!yard?.building);
    const restSpot=yard?.dogTarget?.();
    const tx=restSpot?restSpot[0]:p.x,tz=restSpot?restSpot[1]:p.z;
    const gap=Math.hypot(tx-q.x,tz-q.z);
    if(restSpot){
      count=tail=0;
      if(gap>.12)walkTo(pup,tx,tz,dt,Math.min(5,(gap-.05)*11));
      q.y=at(q.x,q.z);
    }else if(canyon) {
      if(ready!==canLeap()) {
        ready=canLeap(); leap.style.display=ready?'grid':'none';
      }
      // Sample at display cadence even when one 120 Hz step is under .044 m.
      const beside=mobileLook && pupStep && discovery;
      const spacing=beside?0:.044;
      if(moving && count<trailSize && (!count || trail[(tail+count-1)%trailSize].distanceTo(p)>spacing || landing)){
        const slot=(tail+count)%trailSize,record=trail[slot].copy(p);
        if(beside){
          const last=trail[(slot+trailSize-1)%trailSize];
          metres=count?metres+Math.hypot(p.x-last.x,p.z-last.z):0;
          trailMetres[slot]=metres;
        }
        // Land alongside Pip without placing the two actors inside one another.
        if(landing || flight>.68) {
          record.z+=.88*smooth(.68,1.23,landing?1.23:flight);
          record.y+=at(p.x,record.z)-at(p.x,p.z);
        }
        count++;
      }
      const lagging=beside && metres-trailMetres[tail]>.86;
      if(count && (count>=trailSize-1 || lagging || gap>1.04 || (!(span && span.above(q)) && !(deckMap && deckMap.onDeck(q.x,q.z)) && !(valley && (valley.cave.onTop(q)||valley.above(q)||valley.radius(q.x,q.z)<1)) && q.y>(river?river.surface(q.x,q.z):at(q.x,q.z))+.001))){
        let budget=dt*5.2;
        do{
          const next=trail[tail];pup.rotation.y=Math.atan2(next.x-q.x,next.z-q.z);
          if(beside){
            const used=terrainPupStep(discovery,q,next,p,budget/5.2,obstacles);
            if(used<0)break;
            budget-=used;
          }else q.copy(next);
          tail=(tail+1)%trailSize; count--;
        }while(beside && count && metres-trailMetres[tail]>.86 && budget>1e-6);
      }
    } else if(gap>1.12) walkTo(pup,p.x,p.z,dt,Math.min(5,(gap-1)*11));
    if(!canyon) q.y=at(q.x,q.z);
    if(tide) tide.frame(p,q,moving,elapsed);
    if(liveWeather){
      const previous=state.wx.k;
      advanceForecast(dt,true);
      if(previous!==state.wx.k)syncWeather();
    }
    if(yard){
      const visiting=!!yard.visit;
      yard.frame(dt,wide || vista,elapsed,moving);
      if(!yard.finishing&&!yard.visit)world?.yard?.study?.ridge?.pose(p);
      if(yard.visit?.out&&!asleep){goal.copy(yard.visit.out);return;}
      if(visiting)goal.copy(p);
      if(yard.vaulting){goal.copy(p);count=tail=0;}
    }
    if(clearing) clearing.frame(dt,wide || vista);
    if(pupStep)pupStep(dt,elapsed,!!yard?.building,yard?.speaker,!!(yard?.speaker&&restSpot&&world?.yard?.study?.film),yard?.pupAction);
    else dog.legs.forEach((leg,i)=>leg.rotation.x=gap>(restSpot?.12:1.12)&&!reduced?Math.sin(elapsed*15+i%2*Math.PI)*.45:0);
    if(yard?.crossing)morningBound(yard.crossing);
    for(let i=0;i<2;i++){
      const v=i?q:p, m=shadows[i];
      if(i)m.visible=pup.visible&&!(yard?.crossing?.bound>0&&yard.crossing.bound<1);
      else if(yard?.ui||asleep)m.visible=pip.visible;
      m.position.copy(v);
      if(deckMap && deckMap.onDeck(v.x,v.z)){
        m.position.y=deckMap.deckY(v.z,v.x)+.022;
        if(world && v.x>10 && !deckMap.onIncline?.(v.x,v.z)) dir.set(deckMap.deckY(v.z,v.x-.12)-deckMap.deckY(v.z,v.x+.12),.24,0).normalize();
        else dir.set(0,.24,deckMap.deckY(v.z-.12,v.x)-deckMap.deckY(v.z+.12,v.x)).normalize();
        m.quaternion.setFromUnitVectors(T.Object3D.DefaultUp,dir);continue;
      }
      if(terraces && terraces.below(v)){m.position.y=v.y+.03;m.quaternion.identity();continue;}
      if(valley && valley.cave.onTop(v)){
        const sample=valley.cave.top.at;
        m.position.y+=.022;
        dir.set(sample(v.x-.12,v.z)-sample(v.x+.12,v.z),.24,sample(v.x,v.z-.12)-sample(v.x,v.z+.12)).normalize();
        m.quaternion.setFromUnitVectors(T.Object3D.DefaultUp,dir);continue;
      }
      if((valley && (valley.above(v)||valley.radius(v.x,v.z)<1)) || (river && river.onDeck(v.x,v.z))){m.position.y+=.022;m.quaternion.identity();continue;}
      if(span && span.above(v)) {
        m.position.y+=.022;
        dir.set(span.height(v.x-.12)-span.height(v.x+.12),.24,0).normalize();
        m.quaternion.setFromUnitVectors(T.Object3D.DefaultUp,dir);continue;
      }
      m.position.y=at(v.x,v.z)+.022;
      dir.set(at(v.x-.12,v.z)-at(v.x+.12,v.z),.24,at(v.x,v.z-.12)-at(v.x,v.z+.12)).normalize();
      m.quaternion.setFromUnitVectors(T.Object3D.DefaultUp,dir);
    }
    if(yard?.routePractice&&yard.crossing&&focus.distanceToSquared(yard.crossing.start)>4&&yard.crossing.time<=dt)focus.copy(yard.crossing.start);
    // While Pip goes through a door the camera waits on the doorstep, or the
    // roof would lift it into the sky.
    const stand=yard?.doorstep||p;
    focus.lerp(stand,1-Math.exp(-dt*10));
    if(wide) lift=0;
    const k=aspect<1?1.26:1;
    const scenic=deckMap && !wide && lens!=='standard';
    const fov=placing?46:wide?49:scenic?42:canyon?36:48;
    if(deckMap){
      CURVE.u.origin.value.set(p.x,0,p.z);
      CURVE.u.strength.value=wide || placing?0:lens==='curve'?.022:islandStableSun?.0085:CURVE_ALT.strength;
      CURVE.u.side.value=CURVE_ALT.side;
    }
    const farClip=wide && world?.large?Math.max(300,world.span*2.42/aspect+70):300;
    // With a 16-bit depth buffer the .5 m walking near plane can put
    // beach and sea in the same depth bin from a 155 m aerial view.
    const nearClip=wide && world?.large && params.get('wide')!=='village'
      ?world.span/Math.min(1,aspect):.5;
    if(cam.fov!==fov || cam.far!==farClip || cam.near!==nearClip){
      cam.near=nearClip;cam.far=farClip;cam.fov=fov;cam.updateProjectionMatrix();
    }
    if(placing){
      const d=Math.max(19,18/aspect);
      cam.position.set(31.5,2.43+d,2.01);cam.lookAt(31.5,2.43,2);
      scene.fog.near=d+8;scene.fog.far=d+36;
    }else if(wide) {
      const d=world?Math.max(76,70/aspect):discovery?Math.max(32,27/aspect):(valley?34:23)*Math.max(1,1/aspect);
      if(district){
        const height=Math.max(43,34/aspect);
        cam.position.set(0,height,39);cam.lookAt(0,2,26);scene.fog.near=height+6;scene.fog.far=height+36;
      }else if(world?.large && params.get('wide')!=='village'){
        const height=world.span*2.42/Math.min(1,aspect);
        cam.position.set(world.mid,height,world.mid+height*.09);cam.lookAt(world.mid,2,world.mid+1);
        scene.fog.near=height+12;scene.fog.far=height+55;
      }else if(world && world.brook){
        const big=world.brook.mill;
        const height=big?Math.max(51,72/aspect):Math.max(43,38/aspect);
        cam.position.set(big?15:0,height,39);cam.lookAt(big?15:0,3,big?24:25);
        scene.fog.near=height+6;scene.fog.far=height+40;
      }else if(world){
        cam.position.set(world.mid,d,world.mid+d*.18);cam.lookAt(world.mid,1,world.mid+2);
        scene.fog.near=d+12;scene.fog.far=d+55;
      }else{
        cam.position.set(sx()*d*.68,d,sz()*d*.68);cam.lookAt(0,1,discovery?2.3:0);scene.fog.near=d;scene.fog.far=d+35;
      }
    } else {
      // Keep north fixed. Orbit up around Pip rather than exposing the
      // underside of the hill or changing the direction of touch controls.
      // Match the normal outdoor Camera 2 pose in curveFrame, above local ground.
      if(!valley) zoom+=(+close-zoom)*(reduced?1:1-Math.exp(-dt*7));
      const alt=scenic?{pitch:aspect<1?26:23,dist:10.65,ahead:1.55}:CURVE_ALT, rad=alt.pitch*Math.PI/180, d=alt.dist*(aspect<1?1.15:1)*(houseTest?1+.31*houseTest.near(p):world?.retreat && scenic?1+.14*(1-smooth(5,11,Math.hypot(p.x-world.retreat.cx-3,p.z-world.retreat.cz))):1);
      const back=canyon?(d*Math.cos(rad)-alt.ahead)*(1-zoom*.33):(10.5-3.45*zoom)*k;
      const up=canyon?(.4+d*Math.sin(rad))*(1-zoom*.41):(8.8-4.55*zoom)*k;
      const villageView=world?.brook?.mill;
      const millView=villageView?1-smooth(4,10,Math.hypot(p.x-villageView.x,p.z-villageView.z)):0;
      const pan=(yard?.castOffset||0)*(1-smooth(.62,1.1,aspect));
      castPan+=(pan-castPan)*(reduced?1:1-Math.exp(-dt*8));
      // Show both the mitten and farthest plant in the practice garden.
      const garden=yard?.gardenPractice,closeTool=yard?.gardenClose&&aspect<.85;
      const portrait=yard?.magicPortrait||0;
      const frameScale=yard?.magicPractice?Math.max(.78-.12*portrait,(.56-.19*portrait)/aspect):yard?.axePractice?Math.max(.76,.44/aspect):garden?Math.max(.74,(closeTool?.42:.64)/aspect):1;
      const radius=Math.hypot(back,up)*frameScale*(1+.12*!!villageView+.24*millView+.15*Math.abs(castPan)), pitch=Math.atan2(up,back);
      // Protect the trail on both sides of Pip. Probe from the actual feet
      // (not the lagged focus) and leave headroom for the next walking step.
      let slope=0;
      if(!sight && !fixed && !flat && !(span && span.above(p))) for(let lane=-1;lane<=1;lane++) {
        const x=p.x+lane*.78*sz(), z=p.z-lane*.78*sx(), y=valley?Math.max(p.y,at(x,z)):at(x,z);
        for(let dz=.25;dz<=back;dz+=.25) {
          const t=dz/back;
          const h=at(x+(focus.x-x)*t+sx()*dz,z+sz()*dz);
          slope=Math.max(slope,(h-y)/dz);
        }
      }
      // Near a parallel wall an outer probe can hit the rim even when
      // the trail is open. Preserve forward visibility in the gorge.
      if(sight){
        baseEye.set(focus.x+sx()*back,focus.y+up,focus.z+sz()*back);
        const target=valleyTilt*sight.obstruction(p,baseEye);
        lift+=(target-lift)*(1-Math.exp(-dt*(target>lift?4:2.6)));
      } else if(discovery){
        const cave=!world?.harbour && p.y<2.6 && Math.abs(p.x-2)<1.2?smooth(.28,1.8,-p.z):0;
        const hollow=world?.harbour?0:1-smooth(.25,1.35,Math.hypot((p.x-4.8)/3.65,(p.z-7.56)/2.16));
        // The north beach drops two metres directly behind the camera.
        // Look over its bank without tilting inland views or river crossings.
        const shoreLift=world && p.z<world.lo+9 ? .29*world.shore(p.x,p.z) : 0;
        baseEye.set(focus.x,focus.y+radius*Math.sin(pitch),focus.z+radius*Math.cos(pitch));
        const roofs=buildings?buildings.lift(stand,baseEye,pitch):0;
        const need=Math.max(.39*cave,.18*hollow,shoreLift,roofs,yard?.fishingLift||0);
        lift=Math.max(shoreLift,lift+(need-lift)*(1-Math.exp(-dt*9)));
      } else {
        const need=Math.min(river ? .65:canyon ? .24:Math.PI,Math.max(0,Math.atan(slope+.13)-pitch));
        // Clear a ridge immediately, then ease back down to avoid crest jitter.
        lift=Math.max(need,lift+(need-lift)*(1-Math.exp(-dt*3)));
      }
      const groveLift=yard?.axePractice?.23:0,angle=pitch+lift+groveLift;
      cam.position.set(focus.x+castPan+(yard?.magicPractice?1.18-1.22*portrait:yard?.axePractice?.39:closeTool?.36:garden?1.12:0)+sx()*radius*Math.cos(angle),focus.y+radius*Math.sin(angle),focus.z+sz()*radius*Math.cos(angle));
      const aim=(canyon?rad-.08*zoom+lift+groveLift-(houseTest?.075*houseTest.near(p):0):angle-(.186-.065*zoom))-(yard?.magicPractice?.049-.079*portrait:0);
      cam.lookAt(cam.position.x-sx()*radius*Math.cos(aim),cam.position.y-radius*Math.sin(aim),cam.position.z-sz()*radius*Math.cos(aim));
      scene.fog.near=18*k;scene.fog.far=41*k;
    }
    if(scenic){
      scene.fog.near=aspect<1?22:19;scene.fog.far=39;
    }else if(vista && !terraces.below(p)){
      // Fixed developer vista. Return to the regular camera for cave exploration.
      cam.position.set(0,10,aspect<1?22:17);cam.lookAt(0,2.25,1.9);
      scene.fog.near=24;scene.fog.far=56;
    }
    if(asleep){
      // One slow move out from the tent door to the whole pitch under the sky.
      const {x,z,u,still}=asleep,y=at(x,z),out=still?.7:smooth(0,1,u),tall=aspect<1;
      const d=(tall?8.6:6.4)+(tall?4.6:3.8)*out;
      sleepEye.set(x+1.1+.9*out,y+1.35+1.15*out,z+d);
      sleepEye.y=Math.max(sleepEye.y,at(sleepEye.x,sleepEye.z)+1.1);
      sleepAim.set(x,y+1.25+.75*out,z-1);
      cam.position.copy(sleepEye);cam.lookAt(sleepAim);
      const room=homeRoom(yard.visit.owner,.94-.08*out);
      scene.fog.near=20+room;scene.fog.far=46+room;
    }else if(yard?.visit){
      const {x,z,phase,coast}=yard.visit;
      const y=coast?1.05:at(x,z),d=aspect<1?10:8;
      const mix=reduced?0:phase==='night'?1:1-smooth(0,1.45,yard.visit.time);
      const old=cam.position.clone(),orientation=cam.quaternion.clone();
      cam.position.set(x+1.15,y+2.55,z+d);
      cam.lookAt(x,y+1.5,z-1);
      const room=homeRoom(yard.visit.owner,.9)*mix;
      scene.fog.near+=room;scene.fog.far+=room;
      cam.position.lerp(old,1-mix);cam.quaternion.slerp(orientation,1-mix);
    }
    if(!asleep&&!wide&&!vista&&!placing)yard?.conversationView?.(dt,aspect);
    if(atmosphere) {
      const darkness=atmosphere.frame(dt,focus,placing || wide || vista,terraces.below(p),elapsed,beamHeight);
      if(houseTest) houseTest.frame(darkness);
      if(homes) homes(darkness,p,wide,reduced?0:dt);
      if(district) district.frame(darkness,p,wide);
      if(timeBtn.textContent!==atmosphere.label) updateTimeLabel();
    }
    if(patch) patch.frame(p,q,elapsed,placing || wide || terraces.below(p) || season==='winter');
    if(ocean) ocean(dt);
    if(trackSun){
      if(wide || (vista && !terraces.below(p))) trackSun(mapCentre,sunlight,mapRadius);
      else trackSun(focus,sunlight);
    }
    if(world) terrainTreeView(meadow.trees,p,cam.position,placing || wide || vista,dt);
    if(sight) sight.update(p,sx(),sz(),!wide,dt);
    if(buildings){
      const enabled=!(placing||wide||vista);
      buildings.reveal.update(stand,0,1,enabled,dt,enabled&&buildings.lift(stand,cam.position,0,.2)>0);
    }
    if(meter){
      const label='Lift '+(lift*180/Math.PI).toFixed(1)+'° · Cutout '+Math.round(sight.mix.value*100)+'%';
      if(meter.textContent!==label) meter.textContent=label;
    }
    if(inland){
      inland.tick(p,q,cam,elapsed,dt);
      inland.chamber.shade(p,cam,light,fill,rain);
    }
    if(falls) falls.tick(p,elapsed,dt,q);
    if(crossing) crossing.reveal(p,cam,dt);
    shower.visible=(liveWeather?rainAmt>.01:rain)&&!(terraces && terraces.below(p))&&!gfxLow && !(valley && valley.cave.below(p))&&!reduced;
    if(localRain && wide) shower.visible=false;
    if(shower.visible && localRain) rainFrame(dt);
    else if(shower.visible) {
      for(let i=0;i<drops.length;i+=6) {
        const x=p.x+hash(i,85)*22-11,z=p.z+hash(i,88)*20-11;
        const y=at(x,z)+9-((elapsed*10+hash(i,87)*9)%9);
        drops[i]=x; drops[i+1]=y; drops[i+2]=z;
        drops[i+3]=x-.04; drops[i+4]=y+.28; drops[i+5]=z;
      }
      showerGeo.attributes.position.needsUpdate=true;
    }
    if(yard?.project){cam.updateMatrixWorld();yard.project();}
    if(yard?.ui){
      cam.updateMatrixWorld();
      yard.ui.project(wide||vista||placing);
    }
    drawLab();
    if(atmosphere){
      const fps=fpsTick();
      if(fps!=null) M2.fps=fps;
    }
  }
  function frameLab(now) {
    // Preserve fractional time through display jitter. Rebase after stalls
    // so resuming from the background cannot trigger a catch-up burst.
    const interval=1000/fpsCap;
    if(now>=nextFrame-.6) {
      nextFrame=(Math.abs(now-nextFrame)>interval?now:nextFrame)+interval;
      tick(Math.min(.05,(now-last)/1000));last=now;
      if(district) district.measure(now,tour>=0);
      if(window.PipsBoot) window.PipsBoot.frame();
    }
    requestAnimationFrame(frameLab);
  }
  if(window.__farmTest) window.__farmTest.terrain={yard,obstacles,clearing,grove,tide,district,houseTest,tick,tapWalk,get scene(){return scene;},get meadow(){return meadow;},compareUI,play,home,skyBtn,timeBtn,seasonBtn,grassBtn,patch,atmosphere,view,nearBtn,goal,focus,leap,held,crossing,shadows,guide,falls,turn,footbridge,inland,floatBtn,sight};
  last=performance.now(); let nextFrame=last+1000/fpsCap; requestAnimationFrame(frameLab);
}
