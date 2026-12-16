// Brook swimming study. Shore distance is shared by movement, the visible
// sea and the touch picker. Unlock state lasts for one preview session.
function brookTide(edge,bank){
  const shallows=2.2,breakers=6.4;
  function band(x,z){return edge(x,z)+.8;}
  const tide={unlocked:false,shallows,breakers,band,
    // Preserve the freshwater cuts. Only sand has a walk-in transition.
    depth(d){return .26+.32*smooth(0,1.9,d)+.47*smooth(shallows,3.55,d);},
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
  const mixed=new T.Group(),native=new T.Group(),roots=[native,mixed];
  const plots=[['oak',-13.6,58.4,.48],['fir',-9.65,58.45,.46],
    ['outcrop',-12.86,60.65,.55],['bramble',-10.14,60.58,.48]];
  const shrub=new T.Group(),berries=new T.InstancedMesh(BERRY_GEO,berryMat,7);
  shrub.add(islandPiece(BUSH_GEOS[1],'leaf'),berries);
  berrySize({berries,fruit:Array.from({length:7},(_,i)=>new T.Vector3(.39*Math.cos(i*.9),.43+.08*Math.sin(4*i),.39*Math.sin(i*.9)))},1);
  const old=[propTree('tree',777,1),propTree('pine',778,1),islandPiece(ROCK_GEOS[2],'stone'),shrub];
  plots.forEach(([key,x,z,r],i)=>{
    const y=m.field.at(x,z),g=islandPiece(asset[key],i===2?'stone':'leaf');
    blocks.push([x,z,r]);
    [old[i],g].forEach((o,j)=>{
      o.position.set(x,y-.025,z);
      o.traverse(child=>{if(child.isMesh) child.castShadow=child.receiveShadow=true;});
      roots[j].add(o);
    });
  });
  scene.add(native,mixed);
  function select(on){native.visible=!on;mixed.visible=on;}
  select(true);
  return {roots,select};
}
