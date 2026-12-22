// Crowns for the island's trees, unfolded from crownModels (tools/crowns.py).
// Leon, 2026-12-21: closer to the two reference pictures, where a tree is a
// few round balls of small pointed leaves. ?trees=previous shows the old ones.
const crownsBefore=new URLSearchParams(location.search).get('trees')==='previous';
// Corners across and along a leaf, for the veins and the lighter rim.
const crownSpots=[[0,0],[-1,.4],[-.54,.6],[0,1],[.54,.6],[1,.4],[0,.46]];
const crownFaces=[[0,6,1],[1,6,2],[2,6,3],[3,6,4],[4,6,5],[5,6,0]];
// Low leaves out the notch beside each tip: a third fewer triangles.
const crownFacesLow=[[0,6,1],[1,6,3],[3,6,5],[5,6,0]];
function crownShape(kind,form,seed,mirror){
  const [balls,corners,sky]=crownModels[kind][form],p=hmBytes(corners,Int16Array),light=hmBytes(sky,Uint8Array);
  const pos=[],nor=[],fold=[],pivot=[],axis=[],spot=[],side=mirror?-1:1;
  const c=balls.map(b=>[b[0]*side*.001,b[1]*.001,b[2]*.001,b[3]*.001,b[4]*.001]);
  const at=[],n=new T.Vector3(),e=new T.Vector3(),f=new T.Vector3(),around=new T.Vector3();
  for(let i=0;i<7;i++)at.push(new T.Vector3());
  // Light a leaf mostly as part of its ball: soft and round, never faceted.
  function round(v){
    let best=9;
    for(const [x,y,z,r,q] of c){
      e.set(v.x-x,(v.y-y)/q,v.z-z);
      const d=Math.abs(e.length()-r);
      if(d<best){best=d;around.copy(e);}
    }
    return around.normalize();
  }
  const faces=gfxLow?crownFacesLow:crownFaces,ball=kind==='pine'?.6:.86;
  for(let i=0;i<light.length;i+=7){
    const leaf=i/7;
    at.forEach((v,k)=>v.set(p[(i+k)*3]*side*.001,p[(i+k)*3+1]*.001,p[(i+k)*3+2]*.001));
    const t=.02+.97*hash(seed,leaf+516),bright=.92+.15*hash(seed,leaf+442);
    axisOf.copy(at[3]).sub(at[0]).normalize();
    const ax=[Math.round(axisOf.x*127),Math.round(axisOf.y*127),Math.round(axisOf.z*127)];
    for(const face of faces){
      const order=mirror?[face[0],face[2],face[1]]:face,[a,b,d]=order;
      n.crossVectors(e.subVectors(at[b],at[a]),f.subVectors(at[d],at[a])).normalize();
      const nx=n.x,ny=n.y,nz=n.z;
      for(const k of order){
        const v=at[k],o=round(v);
        pos.push(v.x,v.y,v.z);
        n.set(nx*(1-ball)+o.x*ball,ny*(1-ball)+o.y*ball,nz*(1-ball)+o.z*ball).normalize();
        nor.push(n.x,n.y,n.z);
        // Measured sky, then a lift towards the tip where the leaf stands free.
        const s=light[i+k]/255;
        fold.push((.50+.62*Math.pow(s,.8))*(.86+.24*crownSpots[k][1])*bright,t);
        pivot.push(at[0].x,at[0].y,at[0].z);axis.push(...ax);
        spot.push(crownSpots[k][0]*127,crownSpots[k][1]*127);
      }
    }
  }
  // A dark, still ball behind the leaves closes every gap.
  for(const [x,y,z,r,q] of c){
    const ball=new T.SphereGeometry(r*.90,gfxLow?8:12,gfxLow?6:8),g=ball.toNonIndexed(),v=g.attributes.position,w=g.attributes.normal;
    for(let i=0;i<v.count;i++){
      pos.push(v.getX(i)+x,v.getY(i)*q+y,v.getZ(i)+z);nor.push(w.getX(i),w.getY(i),w.getZ(i));
      fold.push(.54,0);pivot.push(0,0,0);axis.push(0,0,0);spot.push(0,-127);
    }
    ball.dispose();g.dispose();
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));
  g.setAttribute('leafFold',new T.Float32BufferAttribute(fold,2));
  g.setAttribute('leafPivot',new T.Float32BufferAttribute(pivot,3));
  g.setAttribute('leafAxis',new T.Int8BufferAttribute(axis,3,true));
  g.setAttribute('leafSpot',new T.Int8BufferAttribute(spot,2,true));
  return g;
}
const axisOf=new T.Vector3();
function crownMesh(kind,form,seed,base,y0,y1,mirror){
  const g=crownShape(kind,form,seed,mirror),p=g.attributes.position,col=new Float32Array(p.count*3);
  // One tint for the whole leaf, never one per triangle.
  const step=3*(gfxLow?crownFacesLow:crownFaces).length;
  for(let i=0;i<p.count;i+=step){
    const k=leafY(base,p.getY(i),y0,y1,i);
    for(let j=i;j<Math.min(p.count,i+step);j++){col[j*3]=k.r;col[j*3+1]=k.g;col[j*3+2]=k.b;}
  }
  g.setAttribute('color',new T.BufferAttribute(col,3));
  return g;
}
// Midrib, side veins and a paler rim, drawn only while they are wider than a pixel.
const crownVeins=`
  if(vSpot.y>-.01){
    float across=abs(vSpot.x),soft=fwidth(vSpot.y)+.004;
    float near=1.-smoothstep(.035,.12,soft);
    float rib=1.-smoothstep(.028,.028+soft*1.5,across);
    float twig=abs(fract((vSpot.y-across*.62)*4.6)-.5);
    twig=(1.-smoothstep(.05,.05+soft*5.,twig))*step(.06,vSpot.y)*(1.-smoothstep(.45,.8,across));
    diffuseColor.rgb*=1.-near*(.20*rib+.085*twig);
    diffuseColor.rgb*=1.+.10*near*smoothstep(.0,.5,across)*(1.-twig);
  }
`;
