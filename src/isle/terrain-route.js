// Leon, Dec 14: plan a short walk through several obstacles. No map-sized
// grid. The caller supplies links' landing points and a directed step test.
function terrainRoute(start,end,anchors,blocks,step,layer=()=>0){
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
  const direct=dist(start,end),limit=direct+12;
  if(!(direct>=.1 && direct<=16)) return null;
  const probe=new T.Vector3();
  function trace(a,b){
    const n=Math.ceil(dist(a,b)/.1);
    probe.copy(a);
    for(let i=1;i<=n;i++){
      const x=a.x+(b.x-a.x)*i/n,z=a.z+(b.z-a.z)*i/n;
      const y=step(probe,x,z);
      if(!Number.isFinite(y)) return false;
      probe.set(x,y,z);
    }
    return layer(probe)===layer(b);
  }
  if(trace(start,end)) return [end];
  const nodes=[start.clone(),end.clone()];
  function add(x,z,y){
    const v=new T.Vector3(x,y===undefined?start.y:y,z);
    if(dist(start,v)+dist(v,end)<=limit && nodes.length<84) nodes.push(v);
  }
  for(const [x,z,y] of anchors) add(x,z,y);
  // Tangents around nearby trunks. Keep clearance even along the chord.
  for(const [x,z,r] of blocks){
    if(segD(x,z,start.x,start.z,end.x,end.z)>r+1.6) continue;
    for(let i=0;i<8;i++) add(x+(r+.14)*Math.cos(i*Math.PI/4),z+(r+.14)*Math.sin(i*Math.PI/4));
  }
  const cost=new Float64Array(nodes.length).fill(Infinity),prev=new Int16Array(nodes.length);
  const closed=new Uint8Array(nodes.length);
  cost[0]=0;
  // A* over visible landing points. Prefer simple routes on ties. Bound
  // work on impossible taps as well as successful ones.
  let checks=0;
  for(;;){
    let k=-1,best=limit+.001;
    for(let i=0;i<nodes.length;i++){
      if(closed[i]) continue;
      const f=cost[i]+dist(nodes[i],end);
      if(f<best){best=f;k=i;}
    }
    if(k<0) return null;
    if(k===1){
      const path=[];
      for(let j=1;j;j=prev[j]) path.push(nodes[j]);
      return path.reverse();
    }
    closed[k]=1;
    const a=nodes[k];
    for(let i=1;i<nodes.length;i++){
      if(closed[i]) continue;
      const b=nodes[i],g=cost[k]+dist(a,b);
      if(g>=cost[i] || g+dist(b,end)>Math.min(limit,cost[1])) continue;
      if(++checks>320){
        // A verified route may already exist. Stop improving it.
        if(!Number.isFinite(cost[1])) return null;
        for(let j=2;j<nodes.length;j++) closed[j]=1;
        break;
      }
      if(!trace(a,b)) continue;
      cost[i]=g;prev[i]=k;b.y=probe.y;
    }
  }
}
