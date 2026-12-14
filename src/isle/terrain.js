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
  return {x0,z0,nx,nz,step,values,at};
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
  function edge(x,z) {
    return Math.hypot(x,z*1.12)-19+.72*Math.sin(x*.48+z*.18)+.58*Math.sin(z*.7-x*.16);
  }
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
