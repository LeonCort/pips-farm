/* A compass in warm sandstone around the campfire. Keep sandstone separate from the decorations.
   Append the fine detail last so quality changes only adjust the draw range. */
function makeCampArt() {
  const pieces = [], ends = [], tau = 2 * Math.PI;
  const add = (g, color, x, y, z) => pieces.push(fac(g.translate(x,y,z), color, pieces.length + 870));
  const stop = () => ends.push(pieces.reduce((n,g) => n + g.attributes.position.count, 0));
  const polar = (a,r,h) => [Math.sin(a)*r,h,Math.cos(a)*r];
  function tile(points, color) {
    const g = new T.BufferGeometry(), v = [];
    for (let j=2; j<points.length; j++) v.push(...points[0],...points[j-1],...points[j]);
    g.setAttribute('position',new T.Float32BufferAttribute(v,3));
    pieces.push(fac(g, () => new T.Color(color)));
  }
  const clay = ['#d7ad87','#e5c199','#f2d5ae','#dfb991','#eac69f'];
  add(new T.CylinderGeometry(1.94,1.96,0.014,64),'#ae785c',0,0.003,0);
  function course(r,R,n,offset,colors) {
    for(let i=0;i<n;i++){
      const a=(i+offset)*tau/n+0.009/r, b=(i+1+offset)*tau/n-0.009/r;
      const stone=colors[Math.floor(hash(i,n)*colors.length)];
      const h=.015+.005*hash(i,n+432), bevel=.014;
      const corners=(x,y,d,t)=>[polar(a+d,x,t),polar(a+d,y,t),polar(b-d,y,t),polar(b-d,x,t)];
      const cap=corners(r+bevel,R-bevel,bevel/R,h), foot=corners(r,R,0,.01);
      tile(cap,stone);
      for(let j=0;j<4;j++) {
        const k=(j+1)%4;
        tile([cap[j],foot[j],foot[k],cap[k]],j===1?'#ffe0ae':'#c48f65');
      }
    }
  }
  course(.29,.83,14,.5,clay);
  course(.86,1.23,21,0,clay);
  course(1.26,1.58,28,.5,clay);
  course(1.61,1.91,36,0,['#ce8054','#d99061','#dc9560']);
  for(let i=0;i<8;i++){
    const a=i*tau/8, tip=polar(a,i%2?1.18:1.52,.022), root=polar(a,.48,.022);
    tile([root,polar(a-.184,.83,.022),tip],'#438783');
    tile([root,tip,polar(a+.184,.83,.022)],'#72b6a2');
    const b=a+tau/16;
    tile([polar(b,1.59,.023),polar(b-.055,1.76,.023),polar(b,1.91,.023),polar(b+.055,1.76,.023)],'#fff0bb');
  }
  const plaza=islandMerge(pieces.splice(0),'stone',sc,1.3);
  plaza.castShadow=false; plaza.name='Compass paving';
  // Cotton pennants along the back of the campsite.
  const bunting = ['#ff664d','#ffcb45','#39b9b2','#fff0b0','#ef7770'];
  function garland(x,z,w,h) {
    for(const dx of [-w/2,w/2]){
      add(new T.CylinderGeometry(.036,.054,h,7),'#825339',x+dx,h/2,z); islandTag(pieces,pieces.length-1,'wood');
      add(new T.SphereGeometry(.078,7,5),'#ffc04c',x+dx,h+.03,z); islandTag(pieces,pieces.length-1,'brass');
    }
    const at = t => h-.29*Math.sin(Math.PI*t);
    for(let i=0;i<10;i++){
      const a=at(i/10), b=at((i+1)/10), mid=x+w*((i+.5)/10-.5);
      const turn=Math.atan2(b-a,w/10);
      add(new T.CylinderGeometry(.015,.015,Math.hypot(w/10,b-a)+.01,5).rotateZ(turn-Math.PI/2),'#704633',mid,(a+b)/2,z); islandTag(pieces,pieces.length-1,'rope');
      add(new T.ConeGeometry(.15,.295,4).rotateX(Math.PI).scale(1,1,.19).translate(0,-.15,0).rotateZ(turn),bunting[i%5],mid,(a+b)/2,z); islandTag(pieces,pieces.length-1,'cloth');
    }
  }
  garland(-2.51,-4.55,3.54,1.98);
  stop();

  // Flowers and fans of leaves hug the props, keeping walking routes readable.
  const beds=[[-4.34,-2.36],[-3.97,-2.08],[-2.15,-3.22],[-1.95,-3.05],
    [1.73,-2.4],[4.26,-1.92],[4.61,-1.68],[-2.36,2.25],[-4.66,1.69],
    [1.99,-4.36],[4.64,-4.51],[2.23,-4.27],[-1.31,2.52]];
  function bloom(x,z,k) {
    const h=.19+hash(k,56)*.13;
    for(let j=0;j<4;j++){
      const a=j*1.57+k;
      add(new T.OctahedronGeometry(1).scale(.074,.17,.052).rotateZ(.92).rotateY(a),
        ['#389362','#80bf3b','#509d33','#accf41'][j],x-.1*Math.cos(a),.105,z+.1*Math.sin(a));
    }
    add(new T.CylinderGeometry(.015,.02,h,4),'#498438',x,h/2,z);
    const petals=pieces.length;
    const color=['#fff9dc','#ff887a','#ffd447','#fffbeb','#b89aff'][k%5];
    for(let j=0;j<5;j++){
      const a=j*tau/5+k;
      add(new T.IcosahedronGeometry(.065).scale(1,.56,1).rotateX(.54),color,
        x+.075*Math.cos(a),h-.042*Math.sin(a),z+.066*Math.sin(a));
    }
    add(new T.IcosahedronGeometry(.052),'#ffb317',x,h+.033,z+.018);
    islandTag(pieces,petals,'petal');
  }
  // Break the outer seam in short patches, leaving entrances and compass tips clear.
  for(let i=0;i<16;i++){
    const a=(i+.49)*tau/16, r=1.98+.06*hash(i,811);
    if(Math.min(Math.abs(Math.cos(a)),Math.abs(Math.sin(a)))<.24) continue;
    for(let k=0;k<6;k++){
      const angle=a+.11*(hash(i,k+905)-.5);
      const [x,,z]=polar(angle,r+.09*(hash(k,i+321)-.5),0);
      const h=.07+.09*hash(i,k+144);
      if(k<2) { add(new T.IcosahedronGeometry(.05,0).scale(1.28,.55,.86).rotateY(angle),
        k?'#b69b76':'#98735a',x,hAt(x,z)+.017,z);
        islandTag(pieces,pieces.length-1,'stone'); }
      else add(new T.OctahedronGeometry(1).scale(.025,h,.013).rotateZ(.25+.55*hash(k,i)).rotateY(angle+1.57),
        ['#6b963f','#8fa741','#507b34'][k%3],x,hAt(x,z)+.36*h,z);
    }
  }
  // Worn flagstones in the dirt beyond the circular mosaic.
  const stones=pieces.length;
  for(const [a,count] of [[0,6],[Math.PI,5],[Math.PI/2,4]]) {
    for(let i=0;i<count;i++) {
      const d=2.2+i*.45, offset=(i%2 ? -.11 : .11);
      const x=Math.sin(a)*d+Math.cos(a)*offset, z=Math.cos(a)*d-Math.sin(a)*offset;
      const soil=hAt(x,z);
      add(new T.CylinderGeometry(.215,.237,.013,10).scale(1.38,1,.87).rotateY(a+.25*Math.sin(i)),
        '#8c694d',x,soil+.007,z);
      add(p2Lathe([[.206,-.023],[.206,.002],[.185,.019],[.13,.024],[0,.025]],9).scale(1.37,.78+.4*hash(i,a),.84).rotateY(a+.25*Math.sin(i)),
        ['#e8c599','#d9af83','#e5bf91'][i%3],x,soil+.021,z);
    }
  }
  islandTag(pieces,stones,'stone');
  beds.forEach(([x,z],i)=>bloom(x,z,i));
  stop();
  beds.forEach(([x,z],i)=>{
    bloom(x+.16,z-.16,i+2);
    bloom(x-.17,z-.12,i+3);
  });
  stop();
  const mesh=islandMix(pieces,'leaf');
  mesh.castShadow=false;
  const geo=mesh.geometry;
  mesh.name="Camp compass";
  return () => { if(geo.drawRange.count!==ends[gfxLv]) geo.setDrawRange(0,ends[gfxLv]); };
}
const campArtStep=makeCampArt();

// The island omits farm polish.js. Reuse its soft alpha map above paving and
// flagstones, excluding swimmers, mounted characters and pets with a wander blob.
function campContacts() {
  const mat=blobMat.clone();
  mat.opacity=.48;
  const make=(w,d)=>{
    const m=new T.Mesh(blobGeo,mat);
    m.scale.set(w,1,d); m.renderOrder=1; sc.add(m);
    return m;
  };
  const boots=make(.63,.55), paws=make(.56,.78);
  const place=(m,actor,allowed)=>{
    const p=actor.position;
    m.visible=allowed && actor.visible && Math.abs(p.y)<.22;
    if(!m.visible) return;
    const floor=hAt(p.x,p.z);
    m.visible=floor>-.12;
    m.position.set(p.x,floor+.063,p.z);
    m.rotation.y=actor.rotation.y;
  };
  return ()=>{
    const land=!inCave && !inHouse && !inBarn && !inStore && !ED.on && !ferryBusy();
    place(boots,pip,land && !enSleep && !SL.swim && !SL.dive && !SL.fly && !riding() && !riding2() && !HR.busy);
    place(paws,dog.g,land && state.pet!=='none' && !WANDER.some(w=>w.on && w.d===dog));
  };
}
const campContactStep=campContacts();
