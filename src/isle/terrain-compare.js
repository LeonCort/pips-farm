// One set of landmarks, three ways to specify where Pip can travel.
// The logical levels are relative to the starting meadow. Sea is below it.
// Rise study uses C's original plan and footprint. All heights are relative
// to the meadow, so a change of rise also moves the pond bed and its surface.
const terrainRiseOptions=[
  {id:'1',label:'+1',steps:[1,1,1]},
  {id:'1.5',label:'+1,5',steps:[1.5,1.5,1.5]},
  {id:'2',label:'+2',steps:[2,2,2]},
  {id:'mixed',label:'Mix',steps:[1,1,2]}
];
function terrainCompare(layout){
  const study=terrainRiseOptions.find(o=>o.id===layout);
  const hybrid=!!study || layout==='hybrid',tiered=hybrid || layout==='tiers';
  const rises=[{x:-1.75,z:6},{x:2,z:0},{x:-1.5,z:-6}];
  let level=0;
  rises.forEach((r,i)=>{
    r.base=level;r.height=study?study.steps[i]:2;
    level+=r.height;
  });
  const pondLevel=rises[2].base;
  const walk=[[0,10],[-1.75,8.35],[-1.75,3.65],[2,2.4],[2,-2.4],[-1.5,-3.65],[-1.5,-8.4],[.65,-9.6]];
  const points=walk.map(([x,z])=>new T.Vector3(x,0,z));
  const edge=(x,z)=>Math.max(Math.abs(x)-9.8+.41*Math.sin(.82*z)+.27*Math.cos(z*1.52),
    Math.abs(z)-13.6+.47*Math.cos(x*1.13), Math.hypot(x*.94,z*.79)-12.3);
  const lake=(x,z)=>Math.hypot((x-4.9)/1.77,(z+3.06)/1.26);
  const tent=(x,z)=>Math.hypot(x+4.35,z-3.1);
  function distance(x,z){
    let best=Infinity;
    for(let i=1;i<walk.length;i++) best=Math.min(best,segD(x,z,...walk[i-1],...walk[i]));
    return best;
  }
  // Fade edge variation to zero near each named passage.
  function rim(r,x){
    return r.z+(!tiered?.77*Math.sin(x*.77+r.z)*smooth(1.35,4,Math.abs(x-r.x)):0)+smooth(1.3,3.7,Math.abs(x-r.x))*(.31*Math.sin(x*1.35+r.z)+.22*Math.cos(x*.86));
  }
  function sample(x,z){
    let y=0;
    for(const r of rises){
      const offset=Math.abs(x-r.x),along=rim(r,x)-z;
      if(tiered){
        const ramp=smooth(-2,2,along),wall=smooth(-.32,.32,along);
        // Tuck the turf back around the opening and let the shoulders
        // spread into the meadow at both ends of the incline.
        const side=hybrid?smooth(1,1.82,offset):smooth(1.13,1.68,offset);
        const rise=hybrid?smooth(-.59,.59,along+.09*Math.sin(x*3+r.z)*side):wall;
        y+=r.height*(ramp+(rise-ramp)*side);
      }else{
        const run=2.28-smooth(1.14,3.2,offset)*(.97+.42*Math.cos(x*1.26+r.z));
        y+=2*smooth(-run,run,along);
      }
    }
    const pond=lake(x,z);
    if(!tiered){
      const undulation=.22*Math.sin(x*.89+z*.37)+.19*Math.sin(z*1.44-x*.58);
      y+=undulation*smooth(.28,1.7,distance(x,z));
      // Local pads have to be levelled individually in the freeform version.
      y+=(2-y)*(1-smooth(1.46,2.2,tent(x,z)));
      y+=(4-y)*(1-smooth(1.05,1.48,pond));
    }
    if(hybrid){
      // Low rolling ground fades out over paths, tent foundations and water.
      const relief=.18*Math.sin(.93*x+.52*z)+.12*Math.cos(1.6*z-.6*x);
      y+=relief*smooth(.85,2.4,distance(x,z))*smooth(1.4,2.25,tent(x,z))*smooth(1.08,1.55,pond)
        *smooth(.62,1.62,Math.min(...rises.map(r=>Math.abs(z-rim(r,x)))));
    }
    if(pond<1.04) y+=(pondLevel-.88-y)*(1-smooth(.62,1.04,pond));
    return y+(-1.65-y)*smooth(-1.3,.55,edge(x,z));
  }
  const field=hybrid?terrainField(-12,-16,192,256,.125,sample):terrainField(-22,-22,176,176,.25,sample),at=field.at;
  function wall(x,z){
    if(edge(x,z)>-1.4 || lake(x,z)<1.07) return true;
    if(!tiered){
      const dx=at(x+.14,z)-at(x-.14,z),dz=at(x,z+.14)-at(x,z-.14);
      return Math.hypot(dx,dz)>.28*.96;
    }
    for(const r of rises){
      const side=Math.abs(x-r.x),along=Math.abs(z-rim(r,x));
      if(side>1 && along<(side<1.82?2.02:.66)) return true;
    }
    return false;
  }
  function clear(x,z,u,v){
    const n=Math.max(1,Math.ceil(Math.hypot(x-u,z-v)/.09));
    for(let i=1;i<=n;i++) if(wall(x+(u-x)*i/n,z+(v-z)*i/n)) return false;
    return true;
  }
  // Paint exposed soil on the terrain itself. Only the blocked face can
  // project outwards, leaving foot positions and the grassy crest intact.
  const trail=new T.Color('#c39053'),moss=new T.Color('#679535'),sand=new T.Color('#e3bd83');
  function paint(c,pos,i,x,z,e,n){
    const y=pos.getY(i),d=distance(x,z);
    const r=rises[clamp(Math.round((6-z)/6),0,2)];
    const along=z-rim(r,x),side=Math.abs(x-r.x);
    const worn=1-smooth(.34,.83,d+.065*Math.sin(4*z+2*x)+.07*n);
    const shore=smooth(-2.2,-1.28,e);
    c.set('#66a440').lerp(moss,.45+.25*Math.sin(x*1.35+z)+.2*Math.cos(z*2.15-x*.8))
      .lerp(trail,worn).lerp(sand,shore).multiplyScalar(.89+.14*n+.09*Math.sin(x*1.5+z*.55));
    if(lake(x,z)<1.07) {c.set('#527f70');return 3;}
    if(e< -1.32 && Math.abs(along)<1.96 && side>1){
      const h=(y-r.base)/r.height;
      const exposed=smooth(.008,.11,h)*(1-smooth(.82,.94,h))*smooth(1.04,1.47,side);
      const rib=Math.sin(6*x+.67*Math.sin(3*x)+r.z);
      if(exposed>0){
        const clay=new T.Color('#985333').lerp(sand,.54*smooth(.02,.72,h));
        clay.multiplyScalar((.89+.08*rib+.06*Math.sin(11*x+h)+.07*n)
          *(1-.29*smooth(.69,.85,h))*(1-.12*(1-smooth(.29,.34,h+.03*rib))));
        c.lerp(clay,exposed);
      }
      if(side>1.6 && Math.abs(along)<.63){
        const lip=smooth(.68,.92,h)*(1-smooth(.92,1,h));
        pos.setZ(i,z+(.17*lip+.036*rib*exposed)*smooth(1.6,2.2,side));
      }
      c.multiplyScalar(1-.27*(1-smooth(.39,1.16,Math.abs(along)))*smooth(1.15,1.8,side));
      if(exposed>.42) return 3;
    }
    return shore>.5?2:worn>.5?1:0;
  }
  function borders(scene){
    const pose=new T.Object3D();
    for(const [name,coat] of [['flower','petal'],['fern','leaf'],['moss','moss'],['clover','leaf']]){
      const count=gfxLow?24:gfxLv===2?128:68;
      const mesh=new T.InstancedMesh(woodlandPlant(name),islandScatterFinish(coat,T.DoubleSide),count);
      mesh.name='Hillside '+name;mesh.count=0;mesh.receiveShadow=true;mesh.frustumCulled=false;
      const seed=name.charCodeAt(1)+name.length;
      for(let i=0;i<4*count && mesh.count<count;i++){
        const r=rises[i%3],sign=i%2?1:-1;
        const shoulder=i%5===0;
        const x=shoulder?r.x+sign*(1.13+.48*hash(i,seed)):hash(i,seed)*16-8;
        const z=shoulder?r.z+(i%4<2?1:-1)*(1.55+.58*hash(i,7)):
          rim(r,x)+(i%4<2?1:-1)*(.57+1.6*Math.pow(hash(i,seed+20),3));
        if(edge(x,z)>-2 || distance(x,z)<.94 || lake(x,z)<1.15 || tent(x,z)<1.48) continue;
        if(!shoulder && wall(x,z) && Math.abs(x-r.x)<1.82) continue;
        woodlandPlace(mesh,pose,x,at(x,z)-.02,z,i*2.4,.74+.58*hash(i,89));
      }
      scene.add(mesh);
    }
  }
  function dress(scene,piece,place){
    const t=new T.Group();propTent(t,1.25,.84,1.8,true);place(t,-4.35,3.1,1.4).rotation.y=.39;
    const pond=new T.Mesh(new T.CircleGeometry(1,56).rotateX(-Math.PI/2).scale(1.86,1,1.33),
      islandTint('water',{color:'#1eacc6',transparent:true,opacity:.77}));
    pond.position.set(4.9,pondLevel-.15,-3.06);pond.receiveShadow=true;scene.add(pond);
    for(let i=0;i<27;i++){
      const a=i*2*Math.PI/27,x=4.9+1.79*Math.cos(a),z=-3.06+1.28*Math.sin(a);
      piece(stoneForm(.09+.11*hash(i,8),301+i,true).scale(1,.74,1).translate(x,at(x,z),z),'#958771','stone');
    }
    const trees=[[-6,9],[5.3,8.8],[-7.6,3],[6.9,3.8],[-5.7,-2.8],[-7.5,-3.6],[7.8,-3.5],[-5.8,-9],[5.35,-9.3],[3.75,-10.65],[-3.8,-11]];
    trees.forEach(([x,z],i)=>{
      const tree=propTree(i%3?'pine':'tree',610+i,1);
      tree.scale.setScalar(.68+.28*hash(i,65));place(tree,x,z,.59).rotation.y=i*1.92;
    });
    if(hybrid) borders(scene);
    for(const r of rises){
      if(tiered && !hybrid){
        // Keep a continuous turf lip over exposed strata. The opening at each
        // ramp is cut from the same rim as the collision boundary.
        const base=2*rises.indexOf(r);
        function band(left,right,profile,color,finish){
          const n=Math.ceil((right-left)/.36),geo=new T.PlaneGeometry(1,1,n,profile.length-1);
          const pos=geo.attributes.position;
          for(let j=0;j<=n;j++){
            const x=left+(right-left)*j/n,relief=.08*hash(j,base+33);
            profile.forEach(([h,d],k)=>{
              const z=rim(r,x)+d+relief;
              pos.setXYZ(k*(n+1)+j,x,base+h+.035*Math.sin(x*3.1+base),z);
            });
          }
          geo.computeVertexNormals();
          piece(geo,color,finish);
        }
        for(const [a,b] of [[-8,r.x-1.6],[r.x+1.6,8]]){
          band(a,b,[[1.94,.18],[1.68,.26],[.57,.34],[.32,.42],[-.12,.47]],
            (x,y)=>new T.Color(y-base<.55?'#a36749':'#d49463').multiplyScalar(.92+.07*Math.sin(x*5)+.07*(y-base)),'stone');
          band(a,b,[[1.98,-.45],[2.04,.04],[2,.26],[1.86,.34],[1.76,.18]],'#88b949','grass');
        }
      }
      for(let j=0;j<25;j++){
        const x=-8+j*.66+.24*hash(j,r.z),z=rim(r,x);
        if(Math.abs(x-r.x)<1.86 || edge(x,z)>-1.82 || !wall(x,z)) continue;
        if(tiered && hash(j,43+r.z)<.67) continue;
        const size=.21+.29*hash(j,16+r.z),front=z+(hybrid?.61:tiered?.44:.24);
        piece(stoneForm(size,310+j,false).scale(1.32,tiered?.67:1.55,.91)
          .translate(x,at(x,front),front),j%2?'#a88366':'#95715a','stone');
      }
      if(hybrid) continue;
      for(const sign of [-1,1]) for(const dir of [-1,1]){
        const x=r.x+sign*1.27,z=r.z+dir*2.08,y=at(x,z);
        for(let k=0;k<3;k++) piece(stoneForm(.245-.05*k,641+k,false).scale(1,.53,1)
          .translate(x,y+.08+k*.18,z),k===2?'#f0a12d':'#998067','stone');
        for(let j=0;j<5;j++) piece(new T.SphereGeometry(.083,6,4).scale(1,.65,1)
          .translate(x+sign*(.26+.26*hash(j,57)),y+.16,z+dir*.4*hash(j,15)),j%2?'#fff5b8':'#ffc630','petal');
      }
    }
    const y=at(.65,-10.25);
    piece(new T.CylinderGeometry(.047,.075,2.35,8).translate(.65,y+1.15,-10.25),'#905630','wood');
    piece(new T.SphereGeometry(.11,10,7).translate(.65,y+2.35,-10.25),'#f8bc47','brass');
    const flag=new T.PlaneGeometry(1,1,14,1),p=flag.attributes.position;
    for(let i=0;i<p.count;i++){
      const a=p.getX(i)+.5;
      p.setXYZ(i,.65+1.15*a,y+1.85+p.getY(i)*.78*(1-a)+.05*Math.sin(6*a),-10.25+.09*Math.sin(6*a));
    }
    piece(flag,'#f34d2b','cloth');
  }
  return {comparison:true,layout,hybrid,paint,tiered,field,points,edge,distance,clear,wall,dress};
}

// Keep the comparison controls out of the game menu and all persistent preferences.
function terrainCompareUI(initial,switchLayout){
  const panel=document.createElement('div'),target=document.createElement('div');
  panel.id='terrainCompare';target.className='routeGoal';
  const study=terrainRiseOptions.some(o=>o.id===initial);
  const layouts=study?terrainRiseOptions.map(o=>o.id):['free','tiers','hybrid'];
  let levels;
  const tabs=layouts.map((layout,i)=>{
    const button=document.createElement('button');
    button.type='button';button.textContent=study?terrainRiseOptions[i].label:['A · Fri','B · Nivåer','C · Natur'][i];
    button.onclick=()=>select(layout);
    panel.appendChild(button);return button;
  });
  function select(layout){
    switchLayout(layout);
    const profile=terrainRiseOptions.find(o=>o.id===layout);
    if(profile) levels=profile.steps.reduce((s,n)=>[...s,s[s.length-1]+n],[0]).join('  →  ').replace(/\./g,',');
    tabs.forEach((b,i)=>b.setAttribute('aria-pressed',String(layouts[i]===layout)));
  }
  panel.appendChild(target);document.body.appendChild(panel);select(initial);
  function update(p,blocked){
    const reached=Math.hypot(p.x-.65,p.z+9.6)<1.02;
    const label=blocked?'Rött visar hinder':reached?'★  Framme!':levels || 'Hitta den röda flaggan';
    if(target.textContent!==label) target.textContent=label;
  }
  return {select,update};
}

// Diagnostic only. Sample the live movement rules, including prop footprints.
function terrainBlockedOverlay(meadow,obstacles){
  const vertices=[],step=.125;
  function vertex(x,z){vertices.push(x,meadow.field.at(x,z)+.04,z);}
  for(let x=-10;x<10;x+=step) for(let z=-14;z<14;z+=step){
    const u=x+step/2,v=z+step/2;
    if(meadow.edge(u,v)>.1) continue;
    if(!meadow.wall(u,v) && obstacles.every(([a,b,r])=>Math.hypot(u-a,v-b)>=r)) continue;
    vertex(x,z);vertex(x,z+step);vertex(x+step,z);
    vertex(x+step,z);vertex(x,z+step);vertex(x+step,z+step);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  const mask=new T.Mesh(geo,new T.MeshBasicMaterial({color:0xff2542,transparent:true,
    opacity:.53,depthTest:false,depthWrite:false,side:T.DoubleSide}));
  mask.renderOrder=100;
  return mask;
}

// Interpolate the named finishes through each triangle. A whole-triangle
// wetness switch leaves a sawtooth edge where dirt runs into wet grass.
// Where turf meets earth, sand or rock the corners of the grid hold a blurred
// mix of both. Leon's reference pictures (2026-12-21) show a crisp, ragged rim
// instead. Keep the pure colour of each side in every corner nearby, so the
// shader can cut the rim at the grain of the grass. ?rim=previous blurs again.
const turfRim=new URLSearchParams(location.search).get('rim')!=='previous';
function terrainRim(geo,original,field){
  const n=field.nx+1,m=field.nz+1,count=n*m,share=new Float32Array(count),near=[],dirt=new T.Color('#dcb074');
  // A faintly worn patch stays grass. A well-trodden line counts as a dirt path.
  for(let i=0;i<count;i++)share[i]=smooth(.22,.72,smooth(.02,.16,original[i*3+1]-original[i*3]));
  // The wear map is coarse. Round its corners before the grain cuts the edge.
  for(let pass=0;pass<2;pass++){
    const from=share.slice();
    for(let j=1;j<m-1;j++)for(let i=1;i<n-1;i++){
      const k=j*n+i;
      share[k]=.36*from[k]+.12*(from[k-1]+from[k+1]+from[k-n]+from[k+n])+.04*(from[k-n-1]+from[k-n+1]+from[k+n-1]+from[k+n+1]);
    }
  }
  // Drop thin streaks: a path needs earth on about a fifth of the metre around it.
  const thin=[];
  for(let j=0;j<m;j++)for(let i=0;i<n;i++){
    if(share[j*n+i]>.97)continue;
    let earth=0,all=0;
    for(let v=Math.max(0,j-5);v<=Math.min(m-1,j+5);v++)for(let u=Math.max(0,i-5);u<=Math.min(n-1,i+5);u++){
      all++;if(share[v*n+u]<.5)earth++;
    }
    if(earth<all*.21)thin.push(j*n+i,smooth(.12,.21,earth/all));
  }
  for(let i=0;i<thin.length;i+=2)share[thin[i]]+=(1-share[thin[i]])*(1-thin[i+1]);
  // Seasons repaint the same array later, so read the wear once, now.
  const wear=new Float32Array(count),worn=i=>wear[i];
  for(let i=0;i<count;i++)wear[i]=.72*smooth(-.05,.05,original[i*3+1]-original[i*3]);
  for(let j=0;j<m;j++)for(let i=0;i<n;i++){
    const k=j*n+i,s=share[k];
    let mixed=s>.03&&s<.97;
    for(let b=-3;b<=3&&!mixed;b++)for(let a=-3;a<=3;a++){
      const u=i+a,v=j+b;
      if(u>=0&&v>=0&&u<n&&v<m&&Math.abs(share[v*n+u]-s)>.03){mixed=true;break;}
    }
    if(mixed)near.push(k);
  }
  const turf=new T.BufferAttribute(new Uint8Array(count*4),4,true),earth=new T.BufferAttribute(new Uint8Array(count*4),4,true);
  geo.setAttribute('rimTurf',turf);geo.setAttribute('rimEarth',earth);
  // Small half-sunk pebbles gather where a path meets the grass. They are far
  // smaller and flatter than anything Pip can pick up.
  const pebbles=[];
  for(let j=2;j<m-2;j++)for(let i=2;i<n-2;i++){
    const k=j*n+i;
    if(share[k]>.5||share[k]<.08||wear[k]<.2||hash(i,j+811)>.34)continue;
    const p=geo.attributes.position,rise=Math.max(Math.abs(p.getY(k+1)-p.getY(k-1)),Math.abs(p.getY(k+n)-p.getY(k-n)));
    if(rise<.12)pebbles.push([p.getX(k),p.getY(k),p.getZ(k),i*31+j]);
  }
  // Called again whenever a season repaints the ground.
  paint.pebbles=pebbles;return paint;
  function paint(){
    const c=geo.attributes.color.array,g=turf.array,e=earth.array,byte=v=>Math.max(0,Math.min(255,Math.round(v*255)));
    for(let k=0;k<count;k++){
      const mud=share[k]<.5?worn(k):0;
      for(let q=0;q<3;q++)g[k*4+q]=e[k*4+q]=byte(c[k*3+q]*(1-mud)+(q?q>1?dirt.b:dirt.g:dirt.r)*mud);
      g[k*4+3]=byte(share[k]);e[k*4+3]=255;
    }
    for(const k of near){
      const i=k%n,j=(k-i)/n,a=[0,0,0,0],b=[0,0,0,0];
      for(let v=Math.max(0,j-4);v<=Math.min(m-1,j+4);v++)for(let u=Math.max(0,i-4);u<=Math.min(n-1,i+4);u++){
        const o=v*n+u,s=share[o],w=s>.9?1:s*s*.02,x=s<.1?1:(1-s)*(1-s)*.02,d=1/(1+(u-i)**2+(v-j)**2);
        const mud=worn(o);
        for(let q=0;q<3;q++){a[q]+=c[o*3+q]*w*d;b[q]+=(c[o*3+q]*(1-mud)+(q?q>1?dirt.b:dirt.g:dirt.r)*mud)*x*d;}
        a[3]+=w*d;b[3]+=x*d;
      }
      for(let q=0;q<3;q++){
        if(a[3]>.001)g[k*4+q]=byte(a[q]/a[3]);
        if(b[3]>.001)e[k*4+q]=byte(b[q]/b[3]);
      }
    }
    turf.needsUpdate=earth.needsUpdate=true;
  };
}
// One draw for every pebble on the island.
function terrainPebbles(spots){
  const g=new T.IcosahedronGeometry(1,0),p=g.attributes.position,v=new T.Vector3();
  for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);v.multiplyScalar(.9+.16*Math.sin(v.x*2.7+v.z*3.1));p.setXYZ(i,v.x,v.y*.62,v.z*.84);}
  g.computeVertexNormals();
  // Rounded by the water: light it as a smooth stone, not as facets.
  const o=g.attributes.normal;
  for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);v.y*=1.9;v.normalize();o.setXYZ(i,v.x,v.y,v.z);}
  g.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(p.count*3).fill(1),3));
  const list=gfxLow?spots.filter((_,i)=>i%2):spots,mesh=new T.InstancedMesh(g,islandScatterFinish('stone'),Math.max(1,list.length*2));
  const pose=new T.Object3D(),tone=new T.Color(),tones=['#cdbb9f','#b3a593','#dccdb0','#a3978d'];let n=0;
  for(const [x,y,z,s] of list)for(let k=0;k<1+(hash(s,3)>.55);k++){
    const r=.035+.05*hash(s,k+17)**2+(k?0:.012);
    pose.position.set(x+.24*(hash(s,k+5)-.5),y+r*.12,z+.24*(hash(s,k+9)-.5));
    pose.rotation.set(0,hash(s,k)*6.28,0);pose.scale.setScalar(r);pose.updateMatrix();
    mesh.setMatrixAt(n,pose.matrix);mesh.setColorAt(n++,tone.set(tones[Math.floor(hash(s,k+41)*4)]));
  }
  mesh.count=n;mesh.name='Path pebbles';mesh.receiveShadow=true;mesh.frustumCulled=false;
  return mesh;
}
function terrainHillsideMaterials(geo,layer,names,meadow){
  const rim=!!meadow&&turfRim&&islandCinema&&islandCoats;
  if(rim){
    meadow.rim=terrainRim(geo,geo.attributes.color.array,meadow.field);
    meadow.rim();
  }
  const beach=meadow && sandOn;
  if(beach){
    const p=geo.attributes.position, shore=new Float32Array(layer.length*2);
    for(let i=0;i<layer.length;i++){
      const d=-terrainShore(meadow,p.getX(i),p.getZ(i));
      shore[i*2]=d;
      shore[i*2+1]=layer[i]===2 && d<5 && p.getY(i)<1.6 ? 1:0;
    }
    geo.setAttribute('beach',new T.BufferAttribute(shore,2));
  }
  const stitch=!gfxLow&&meadow?.world?.yard?.study?.festival;
  const film=new Float32Array(layer.length*4);
  if(islandCoats){
    for(let i=0;i<layer.length;i++){
      const p=islandProfiles[names[layer[i]]];
      film.set([p.rough,p.gloss,p.absorb,layer[i]===3||meadow?.world?.yard?.study?.ridge&&layer[i]===1&&geo.attributes.position.getY(i)>.6?1:0],4*i);
    }
    geo.setAttribute('bankFilm',new T.BufferAttribute(film,4));
  }
  return names.map(name=>{
    if(!islandCoats) return islandScatterFinish(name);
    const m=islandSpecial(MAT.clone(),name);
    m.color.setScalar(1);
    m.customProgramCacheKey=()=> 'hillside-bank'+(stitch?'-fair':'')+(meadow?'-turf':'')+(beach?'-beach':'')+(rim?'-rim':'');
    m.onBeforeCompile=sh=>{
      sh.uniforms.uRainFilm=islandFilm;
      const vary='varying vec4 vBank; varying vec3 vHill;'+(rim?' varying vec4 vRimTurf,vRimEarth;':'')+'\n';
      sh.vertexShader=vary+'attribute vec4 bankFilm;'+(rim?' attribute vec4 rimTurf,rimEarth;':'')+'\n'+sh.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\n vBank=bankFilm; vHill=position;'+(rim?' vRimTurf=rimTurf; vRimEarth=rimEarth;':''));
      sh.fragmentShader=vary+'uniform vec2 uRainFilm;\n'+sh.fragmentShader
        .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n roughnessFactor=vBank.x-uRainFilm.x*vBank.y;')
        .replace('#include <color_fragment>',`
          #include <color_fragment>
          diffuseColor.rgb*=1.-uRainFilm.x*vBank.z${beach?'*(1.-vBeach.y)':''};
        `);
      if(!islandCinema) return;
      if(stitch){
        sh.uniforms.uStitch={value:fairGrain()};
        sh.fragmentShader='uniform sampler2D uStitch;\n'+sh.fragmentShader;
        if(!sh.fragmentShader.includes('#include <color_fragment>'))throw Error('Missing ground colour');
      }
      sh.uniforms.uTurf=cinema.turf;
      sh.uniforms.uPigment=cinema.pigment;
      sh.fragmentShader=meadowSurface()+'uniform sampler2D uTurf;\n'+sh.fragmentShader
        .replace('#include <color_fragment>',`
          #include <color_fragment>
          vec3 wash=texture2D(uPigment,vHill.xz*.08).rgb;
          vec3 stroke=texture2D(uTurf,vHill.xz*.17+.03*(wash.rg-.5)).rgb;
          float tuft=stroke.r-.5;
          ${stitch?'diffuseColor.rgb*=.5+texture2D(uStitch,vHill.xz*.19).rgb;':''}
          ${rim?`
          // The blades painted in the tile decide where the turf ends.
          float ragged=mix(texture2D(uTurf,vHill.xz*.43).r,texture2D(uTurf,vec2(vHill.x+.3*vHill.z,vHill.y*.6)*.5).r,vBank.w)-.5
            +.55*(wash.g-.5)+.16*(sin(vHill.x*2.3+1.4*sin(vHill.z*1.7))+sin(vHill.z*2.9-1.2*sin(vHill.x*1.9)))*(1.-vBank.w);
          float rimAt=vRimTurf.a+ragged*3.4*vRimTurf.a*(1.-vRimTurf.a);
          float rimSoft=clamp(fwidth(rimAt)*.8,.03,.4);
          float turfOn=smoothstep(.5-rimSoft,.5+rimSoft,rimAt);
          vec3 rimMix=mix(vRimEarth.rgb,vRimTurf.rgb,turfOn);
          // The mat of grass is thick: a thin shade on the earth, a lit lip above.
          rimMix*=1.-.17*(1.-turfOn)*smoothstep(.12,.5,rimAt)*step(.01,vRimTurf.a);
          rimMix*=1.+.10*turfOn*(1.-smoothstep(.5,.82,rimAt));
          diffuseColor.rgb*=rimMix/max(vColor,vec3(.004));
          float lawn=turfOn*smoothstep(.02,.16,vRimTurf.g-vRimTurf.r);
          `:'float lawn=smoothstep(.02,.16,vColor.g-vColor.r);'}
          diffuseColor.rgb*=mix(vec3(1.+.21*tuft),meadowTint(meadowGrowth(wash))*(1.+.65*tuft),lawn);
          // Sample in the plane of the bank to keep grain round on steep cuts.
          vec2 uvBank=vec2(vHill.x+.25*vHill.z,vHill.y);
          vec3 grain=texture2D(uPigment,uvBank*vec2(.21,.32)).rgb;
          float chips=texture2D(uTurf,uvBank*.32).r-.5;
          float seam=vHill.y+.07*sin(vHill.x*2.7)+.09*(grain.g-.5)+.028*chips;
          float bed=fract(seam*1.5);
          float panel=fract(vHill.x*1.36+.19*sin(3.*vHill.x)+.14*grain.b+.035*vHill.y);
          float shade=1.09+.22*chips+.32*(grain.r-.5)+.105*bed
            -.16*(1.-smoothstep(.0,.09,bed))-.115*(1.-smoothstep(.0,.075,panel));
          ${meadow?.world?.yard?.study?.ridge&&!gfxLow?`
          // The turf casts a narrow shadow on the cut. Reuse the bank grain
          // so the ledge follows the two level tops without another sampler.
          float belowLip=mod(2.07-vHill.y+.07*(grain.g-.5)+.024*chips,1.5);
          float cut=smoothstep(.6,.74,vHill.y)*(1.-smoothstep(3.47,3.55,vHill.y));
          shade*=1.-cut*(.31*(1.-smoothstep(.06,.24,belowLip))+.09*(1.-smoothstep(.0,.11,panel)));
          `:''}
          diffuseColor.rgb*=mix(vec3(1.),vec3(shade,shade*.97,shade*.91),vBank.w);
        `);
      if(!meadow) return;
      const nm='#include <normal_fragment_maps>';
      sh.fragmentShader=islandPatch(sh.fragmentShader,nm,`
        vec2 turfTilt=(stroke.gb-vec2(128./255.))*lawn*1.25;
        normal=normalize(normal+mat3(viewMatrix)*vec3(turfTilt.x,0.,turfTilt.y));
        ${nm}`);
      if(!beach) return;
      sh.uniforms.uSandDet=SAND.u.uSandDet;
      sh.uniforms.uSandLv={value:gfxLv};
      sh.uniforms.uSandFilm=islandFilm;
      const at='#include <begin_vertex>', rm='roughnessFactor=vBank.x-uRainFilm.x*vBank.y;';
      sh.vertexShader='attribute vec2 beach; varying vec2 vBeach;\n'+
        islandPatch(sh.vertexShader,at,at+'\n vBeach=beach;');
      sh.fragmentShader='varying vec2 vBeach; uniform sampler2D uSandDet; uniform float uSandLv; uniform vec2 uSandFilm;\n'+
        islandPatch(sh.fragmentShader,rm,rm+`
          vec2 sandTilt=vec2(0.);
          {
            vec2 vGw=vHill.xz;
            float vSandY=vHill.y-(${meadow.sea})-${meadow.world?.yard?.study?.ridge?'.21':'.45'};
            float sw=vBeach.y,lagS=sw,poolS=0.;
            vec4 sm=vec4(.25+.25*vBeach.x,sw,0.,1.);
            ${sandSurface()}
            ${meadow.world?.yard?.study?.ridge?'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.81,.49),sw*(.19+.23*smoothstep(-.05,.14,vSandY)));':''}
          }`);
      sh.fragmentShader=islandPatch(sh.fragmentShader,nm,
        'normal=normalize(normal+mat3(viewMatrix)*vec3(sandTilt.x,0.,sandTilt.y));\n'+nm);
    };
    return m;
  });
}
