// One set of landmarks, two ways to specify where Pip can travel.
// The logical levels are relative to the starting meadow. Sea is below it.
function terrainCompare(tiered){
  const rises=[{x:-1.75,z:6},{x:2,z:0},{x:-1.5,z:-6}];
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
        y+=2*(ramp+(wall-ramp)*smooth(1.13,1.68,offset));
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
    if(pond<1.04) y=3.12+(y-3.12)*smooth(.62,1.04,pond);
    return y+(-1.65-y)*smooth(-1.3,.55,edge(x,z));
  }
  const field=terrainField(-22,-22,176,176,.25,sample),at=field.at;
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
  function dress(scene,piece,place){
    const t=new T.Group();propTent(t,1.25,.84,1.8,true);place(t,-4.35,3.1,1.4).rotation.y=.39;
    const pond=new T.Mesh(new T.CircleGeometry(1,56).rotateX(-Math.PI/2).scale(1.86,1,1.33),
      islandTint('water',{color:'#1eacc6',transparent:true,opacity:.77}));
    pond.position.set(4.9,3.85,-3.06);pond.receiveShadow=true;scene.add(pond);
    for(let i=0;i<27;i++){
      const a=i*2*Math.PI/27,x=4.9+1.79*Math.cos(a),z=-3.06+1.28*Math.sin(a);
      piece(stoneForm(.09+.11*hash(i,8),301+i,true).scale(1,.74,1).translate(x,at(x,z),z),'#958771','stone');
    }
    const trees=[[-6,9],[5.3,8.8],[-7.6,3],[6.9,3.8],[-5.7,-2.8],[-7.5,-3.6],[7.8,-3.5],[-5.8,-9],[5.35,-9.3],[3.75,-10.65],[-3.8,-11]];
    trees.forEach(([x,z],i)=>{
      const tree=propTree(i%3?'pine':'tree',610+i,1);
      tree.scale.setScalar(.68+.28*hash(i,65));place(tree,x,z,.59).rotation.y=i*1.92;
    });
    for(const r of rises){
      if(tiered){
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
        const size=.21+.29*hash(j,16+r.z),front=z+(tiered?.44:.24);
        piece(stoneForm(size,310+j,false).scale(1.32,tiered?.67:1.55,.91)
          .translate(x,at(x,front),front),j%2?'#a88366':'#95715a','stone');
      }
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
  return {comparison:true,tiered,field,points,edge,distance,clear,wall,dress};
}

// Keep the A/B controls out of the game menu and all persistent preferences.
function terrainCompareUI(initial,switchLayout){
  const panel=document.createElement('div'),target=document.createElement('div');
  panel.id='terrainCompare';target.className='routeGoal';
  const tabs=[false,true].map(tiered=>{
    const button=document.createElement('button');
    button.type='button';button.textContent=tiered?'B · Nivåer':'A · Fri terräng';
    button.onclick=()=>select(tiered);
    panel.appendChild(button);return button;
  });
  function select(tiered){
    switchLayout(tiered);
    tabs.forEach((b,i)=>b.setAttribute('aria-pressed',String(!!i===tiered)));
  }
  panel.appendChild(target);document.body.appendChild(panel);select(initial);
  function update(p,blocked){
    const reached=Math.hypot(p.x-.65,p.z+9.6)<1.02;
    const label=blocked?'Rött visar hinder':reached?'★  Framme!':'Hitta den röda flaggan';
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
