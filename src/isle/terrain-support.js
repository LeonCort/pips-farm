// Dec 14: a world query for the terrain lab. Keep physical support, the
// visible surface (possibly water), and permission to take a step distinct.
// The caller owns the output so continuous movement needs no allocations.
function terrainSupport(m,blocks){
  const at=m.field.at;
  function water(x,z){
    if(m.headwater(x,z)) return m.water+terrainLevelY(x>0?4:2);
    if(m.bank(x,z)<0) return m.world?m.world.surface(x,z):m.water;
    return m.edge(x,z)>-1.48?m.sea:-Infinity;
  }
  // Two supports may share XZ. Identify them by the actor's current
  // height, never by which triangle happens to be closer to the camera.
  function layer(v){
    if(m.below(v)) return 'cave';
    return m.onDeck(v.x,v.z) && Math.abs(v.y-m.deckY(v.z,v.x))<.12?'deck':'ground';
  }
  function visible(v,x,z){
    if(m.below(v) && m.passage(x,z)) return m.floor(x,z);
    if(m.onDeck(x,z)) return m.deckY(z,x);
    return Math.max(at(x,z),water(x,z));
  }
  function blocked(v,x,z){
    if(m.below(v)) return false;
    for(let i=0;i<blocks.length;i++){
      const b=blocks[i],dx=x-b[0],dz=z-b[1];
      if(dx*dx+dz*dz<(b[2]-.00001)**2) return true;
    }
    return false;
  }
  function step(v,x,z){
    return blocked(v,x,z)?NaN:m.travel(v,x,z);
  }
  function sample(v,x,z,out){
    out.x=x;out.z=z;
    out.ground=at(x,z);
    out.water=water(x,z);
    out.y=step(v,x,z);
    out.walkable=Number.isFinite(out.y);
    out.depth=Math.max(0,out.water-out.ground);
    out.visible=visible(v,x,z);
    out.layer=out.walkable?layer(out):null;
    out.footDepth=out.walkable && out.layer==='ground'?Math.max(0,out.water-out.y):0;
    return out;
  }
  return {sample,step,blocked,water,layer,visible};
}
