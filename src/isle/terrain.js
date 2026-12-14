/* Continuous terrain experiment (Leon, 2026-12-14). A reusable height grid in
   world metres. The painter and actors both use the same diagonal as PlaneGeometry.
   No dependency on area unlocks, the map origin, or the renderer's world bend. */
function terrainField(x0,z0,nx,nz,step,sample) {
  const pitch=nx+1, values=new Float32Array(pitch*(nz+1));
  for(let j=0;j<=nz;j++) for(let i=0;i<=nx;i++)
    values[j*pitch+i]=sample(x0+i*step,z0+j*step);
  function at(x,z) {
    const u=clamp((x-x0)/step,0,nx), v=clamp((z-z0)/step,0,nz);
    const i=Math.min(nx-1,Math.floor(u)), j=Math.min(nz-1,Math.floor(v));
    const s=u-i, t=v-j, k=j*pitch+i;
    const b=values[k+1], c=values[k+pitch];
    return s+t<=1 ? values[k]*(1-s-t)+b*s+c*t :
      values[k+pitch+1]*(s+t-1)+b*(1-t)+c*(1-s);
  }
  // Sample a foot-sized patch across both axes. Testing just the rise along
  // a step lets a diagonal approach zigzag up a cliff. Use the same physical
  // footprint on coarse and fine grids, independent of the frame interval.
  function walkable(x,z,grade=1){
    const r=.2, dx=at(x+r,z)-at(x-r,z), dz=at(x,z+r)-at(x,z-r);
    return dx*dx+dz*dz<=4*r*r*grade*grade;
  }
  return {x0,z0,nx,nz,step,values,at,walkable};
}

function terrainEdge(x,z) {
    return Math.hypot(x,z*1.12)-19+.72*Math.sin(x*.48+z*.18)+.58*Math.sin(z*.7-x*.16);
  }

/* The survey trail leads from a level camp through the saddle to the flag.
   The same line drives the earth colour, scatter exclusion and guided walk. */
function terrainMeadow(flat) {
  const trail=new T.CatmullRomCurve3([[0,8],[-1.6,5],[-3.4,2],[-2,-1],
    [1.8,-3],[3.3,-5],[2,-7.7],[.3,-9.4]].map(([x,z])=>new T.Vector3(x,0,z)));
  const points=trail.getPoints(48);
  function distance(x,z) {
    let d=10;
    for(let i=1;i<points.length;i++){
      const a=points[i-1], b=points[i];
      if(Math.abs(z-a.z)>d+1) continue;
      d=Math.min(d,segD(x,z,a.x,a.z,b.x,b.z));
    }
    return d;
  }
  const edge=terrainEdge;
  function mound(x,z,rx,rz) {return Math.exp(-x*x/(rx*rx)-z*z/(rz*rz));}
  const field=terrainField(-22,-22,176,176,.25,(x,z)=>{
    const e=edge(x,z);
    const base=.62-1.6*smooth(-2.2,1.3,e);
    if(flat || e>=-2.2) return base;
    const ridge=5.1*mound(x,z+9.4,6.8,5.6)+2.4*mound(x+8,z+3,4,6);
    const side=3.1*mound(x-9,z-2,4.7,6)+1.55*mound(x+10,z-7,5,4);
    const valley=.46*mound(x-2,z-1,3,3.8);
    const lawn=smooth(2.6,5.6,Math.hypot(x+1.5,z-8));
    return base+(ridge+side-valley)*lawn*(1-smooth(-7,-2.2,e));
  });
  return {field,edge,distance,points};
}

// Leon, 14 Dec: a safe lookout, a deliberate shortcut and a walk home.
// The north saddle unites both rims with the floor. Keep the floor above sea.
function terrainCanyon(span=null,stream=null) {
  const edge=terrainEdge;
  const points=span?span.points:new T.CatmullRomCurve3([[-6,8],[-5,4],[-5.7,0],[-6,-6],
    [-5,-10],[-2.5,-11],[0,-9],[.6,-4],[0,0],[-1.3,3]].map(([x,z])=>new T.Vector3(x,0,z))).getPoints(84);
  const ledge={x:-4.25,z:3,end:-1.3};
  function distance(x,z) {
    let d=segD(x,z,-5,4,ledge.x,ledge.z);
    if(span) d=Math.min(d,segD(x,z,-5.85,0,-5,-10),segD(x,z,-5,-10,0,-10.7));
    for(let i=1;i<points.length;i++){
      const a=points[i-1],b=points[i];
      if(span && Math.abs(x)<4.2 && a.z===0 && b.z===0) continue;
      if(Math.abs(z-a.z)<d+1) d=Math.min(d,segD(x,z,a.x,a.z,b.x,b.z));
    }
    return d;
  }
  function wall(x,z) {
    return Math.abs(x)-(x<0?3.2+.22*Math.sin((z-3)*.65):3.6+.55*Math.sin(z*.56));
  }
  function face(x,z) {return z>-9.5 && Math.abs(wall(x,z))<.55;}
  const field=terrainField(-22,-22,176,176,.25,(x,z)=>{
    const e=edge(x,z), rim=smooth(-10,-1,z)*smooth(-.32,.32,wall(x,z));
    const top=x<0?4.3:span?4.7:5.7+.6*Math.sin(z*.54);
    const y=.72-1.6*smooth(-2.2,1.3,e)+(1-smooth(-5,-2.2,e))*
      (rim*top+.13*Math.cos(x*1.1)*Math.sin(z*.73));
    const land=span?span.approach(x,z,y):y;
    return stream?stream.bed(x,z,land):land;
  });
  // Reject the whole swept footprint, including sideways motion and obstacle
  // pushes. Only the authored jump may cross this band, in one direction.
  function clear(x,z,u,v) {
    const n=Math.max(1,Math.ceil(Math.hypot(u-x,v-z)/.12));
    for(let i=1;i<=n;i++) {
      const a=x+(u-x)*i/n,b=z+(v-z)*i/n;
      if((stream && stream.blocked(a,b)) || edge(a,b)>-.55 || (b>-9.5 && Math.abs(wall(a,b))<.82)) return false;
      const h=field.at(a,b);
      for(let j=-1;j<=1;j+=2)
        if(Math.abs(field.at(a+j*.32,b)-h)>.34 || Math.abs(field.at(a,b+j*.32)-h)>.34) return false;
    }
    return true;
  }
  return {field,edge,points,distance,face,clear,ledge,span,wall,stream};
}
