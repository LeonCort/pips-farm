// Brook swimming study. Shore distance is shared by movement, the visible
// sea and the touch picker. Unlock state lasts for one preview session.
function brookTide(edge,bank){
  const clear=new URLSearchParams(location.search).get('tide')!=='previous';
  // Leave room for crest drift (.28) and feather (.32) before the
  // distance texture clamps, or the whole open ocean grows foam spots.
  const shallows=clear?4.2:2.2,breakers=clear?SEA.far-.7:6.4;
  function band(x,z){return edge(x,z)+.8;}
  const tide={shells:[],unlocked:false,clear,shallows,breakers,band,
    // Preserve the freshwater cuts. Only sand has a walk-in transition.
    depth(d){return .26+.32*smooth(0,clear?3.55:1.9,d)+.47*smooth(shallows,shallows+1.35,d);},
    step(x,z){
      const d=band(x,z);
      if(d>(tide.unlocked?breakers:shallows) || bank(x,z)<2) return NaN;
      return d<0?.12-.38*smooth(-.68,0,d):-tide.depth(d);
    },
    stroke(p){return smooth(.32,.79,-p.y-.26);},
    frame(p,q,moving,t){
      const swim=tide.stroke(p);
      if(band(q.x,q.z)>0) q.y=Math.max(q.y,-.52);
      for(let i=0;i<2;i++){
        const v=i?q:p,ring=tide.rings[i];
        ring.visible=tide.unlocked && band(v.x,v.z)>shallows;
        if(ring.visible) ring.position.set(v.x,-.14+(reduced?0:.027*Math.sin(t*3+i)),v.z);
      }
      if(!swim) return;
      const phase=reduced?0:t*(moving?6.6:3.1),reach=moving?.54:.19;
      pb.position.y=swim*(.035*Math.sin(phase*2)-.015);
      // Scull at rest. Lead with the shoulder, flex the elbow on recovery.
      for(const l of limbs){
        const beat=phase+(l.s<0?Math.PI:0);
        if(l.arm){
          l.g.rotation.z=-l.s*(.16+swim*(.76+.32*Math.sin(beat)));
          l.g.rotation.x=-swim*(.94+reach*Math.cos(beat));
          if(l.bend) l.bend(0,-.36-.18*Math.sin(beat),-.48);
        } else {
          l.g.rotation.x=swim*(.33+.36*Math.sin(beat));
          if(l.bend) l.bend(0,.48,.65);
        }
      }
    }};
  return tide;
}

// Matched camera and footings. The artist and runtime versions share the
// same collision circles, lighting and weather. Neither touches saved nodes.
function brookGrove(asset,scene,m,blocks){
  const roots=Array.from({length:4},()=>new T.Group());
  const plots=[['oak',-13.6,58.4,.48],['fir',-9.65,58.45,.46],
    ['outcrop',-12.86,60.65,.55],['bramble',-10.14,60.58,.48]];
  const shrub=new T.Group(),berries=new T.InstancedMesh(BERRY_GEO,berryMat,7);
  shrub.add(islandPiece(BUSH_GEOS[1],'leaf'),berries);
  berrySize({berries,fruit:Array.from({length:7},(_,i)=>new T.Vector3(.39*Math.cos(i*.9),.43+.08*Math.sin(4*i),.39*Math.sin(i*.9)))},1);
  const old=[propTree('tree',777,1),propTree('pine',778,1),islandPiece(ROCK_GEOS[2],'stone'),shrub];
  plots.forEach(([key,x,z,r],i)=>{
    const y=m.field.at(x,z),sets=['','B','C'].map(s=>islandPiece(asset[key+s],i===2?'stone':'leaf'));
    blocks.push([x,z,r]);
    [old[i],...sets].forEach((o,j)=>{
      o.position.set(x,y-.025,z);
      o.traverse(child=>{if(child.isMesh) child.castShadow=child.receiveShadow=true;});
      roots[j].add(o);
    });
  });
  scene.add(...roots);
  function select(index){roots.forEach((g,i)=>g.visible=i===index);}
  select(3);
  return {roots,select};
}

// A handful of scallops test visibility at several depths in the north cove.
// Individual fans lift off the bed when dug up. No campaign inventory.
function brookShellBed(scene,m){
  const t=m.world.tide,[cx,cz]=m.world.brook.starts.tide;
  for(const [dx,d,tint,angle] of [[-.85,1.2,'#ff8366',.7],[.78,2.1,'#fff6db',-.46],
    [1.32,2.45,'#f68792',.4],[-1.45,3.26,'#ffcb8a',-.9],[.48,3.1,'#ff9677',.18]]){
    const x=cx+dx;
    let z=cz;
    while(z>m.field.z0+.4 && t.band(x,z)<d) z-=.025;
    if(Math.abs(t.band(x,z)-d)>.1 || !Number.isFinite(t.step(x,z))) continue;
    const g=new T.PlaneGeometry(1,1,24,7),p=g.attributes.position;
    for(let i=0;i<p.count;i++){
      const a=(i%25-12)*.095,r=Math.floor(i/25)/7,rib=Math.cos(16*a);
      const l=(.04+.39*r)*(1+.042*rib);
      p.setXYZ(i,-l*Math.sin(a),.018+(.106+.018*rib)*Math.sin(r*2.85)*Math.cos(.96*a),.21-l*Math.cos(a));
    }
    g.rotateY(angle);g.translate(0,.006,0);
    const root=new T.Group(),cream=new T.Color('#fff5cc');
    const fan=fac(g,(u,y)=>new T.Color(tint).lerp(cream,.5*smooth(.06,.13,y)));
    islandMix([fan],'shell',root);
    root.position.set(x,m.field.at(x,z),z);
    scene.add(root);t.shells.push({obj:root,x,z});
  }

}
