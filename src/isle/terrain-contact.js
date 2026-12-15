// Dec 14: seat trees and outcrops in the soil. Bake into the existing
// colours before grass and season snapshots. No new texture or render pass.
function terrainContacts(m,layer,col,piece){
  const f=m.field,pitch=f.nx+1,paint=new T.Color(),moss=new T.Color('#6b853c'),sand=new T.Color('#dfa966');
  let roots=0,stones=0;
  function stamp(x,z,r,tree){
    const range=r*(tree?1.95:1.55),cx=(x-f.x0)/f.step,cz=(z-f.z0)/f.step,w=range/f.step;
    for(let j=Math.max(0,Math.ceil(cz-w));j<=Math.min(f.nz,cz+w);j++){
      for(let i=Math.max(0,Math.ceil(cx-w));i<=Math.min(f.nx,cx+w);i++){
        const k=i+j*pitch;
        if(layer[k]===1 || layer[k]===3) continue;
        const d=Math.hypot(i-cx,j-cz)/w;
        if(d>=1) continue;
        const fade=1-smooth(.16,1,d),noise=hash(i,j);
        paint.fromBufferAttribute(col,k);
        if(layer[k]===0) paint.lerp(moss,fade*(.17+.28*noise));
        paint.multiplyScalar(1-fade*(tree?.43:.37));
        col.setXYZ(k,paint.r,paint.g,paint.b);
      }
    }
  }
  function trunk(x,z,r){
    stamp(x,z,r,true);
    if(gfxLv!==2 || m.edge(x,z)>-3.8) return;
    for(let j=0;j<3;j++){
      const angle=hash(x,z)*6.28+j*2.094+.4*hash(j,x);
      const len=r*(1.15+.52*hash(z,j)),u=x+len*Math.cos(angle),v=z+len*Math.sin(angle);
      const a=new T.Vector3(x,f.at(x,z)+.12,z),b=new T.Vector3(u,f.at(u,v)-.045,v);
      if(Math.abs(b.y-a.y)>.39 || m.distance(u,v)<.9 || m.bank(u,v)<.24) continue;
      const axis=b.clone().sub(a),mid=a.lerp(b,.5);
      const q=new T.Quaternion().setFromUnitVectors(T.Object3D.DefaultUp,axis.normalize());
      piece(new T.CylinderGeometry(.026,.145,mid.distanceTo(b)*2,5,1,true)
        .applyMatrix4(new T.Matrix4().makeRotationFromQuaternion(q)).translate(mid.x,mid.y,mid.z),'#845438','bark');
      roots++;
    }
  }
  function stone(g){
    g.computeBoundingBox();
    const {min,max}=g.boundingBox,x=(max.x+min.x)/2,z=(max.z+min.z)/2,r=Math.max(max.x-min.x,max.z-min.z)/2;
    if(r<.16 || r>1.3 || m.bank(x,z)<.14 || m.edge(x,z)>-1.6 || Math.abs(min.y-f.at(x,z))>r*1.35) return;
    stamp(x,z,r,false);stones++;
    const beach=m.edge(x,z)>-4.8, p=g.attributes.position,c=g.attributes.color;
    for(let i=0;i<p.count;i++){
      const u=p.getX(i),v=p.getZ(i),h=p.getY(i)-f.at(u,v);
      const fade=1-smooth(-.04,.06+.38*r,h+.034*Math.sin(13*u+8*v));
      paint.fromBufferAttribute(c,i).lerp(beach?sand:moss,fade*(beach?.56:.35)).multiplyScalar(1-.13*fade);
      c.setXYZ(i,paint.r,paint.g,paint.b);
    }
  }
  return {trunk,stone,get roots(){return roots;},get stones(){return stones;}};
}
