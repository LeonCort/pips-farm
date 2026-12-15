/* Leon, 14 Dec: two walks at the same XZ. The deck connects at the ends
   only. Underneath, keep the canyon's own collisions and floor picking. */
function terrainBridge(base=5.42){
  const end=5.25, rail=.87, width=1.19;
  const route=[[-6,8],[-5,4],[-5.85,1.5],[-5.85,0],[5.9,0],[6,-4],
    [5.8,-8],[4.5,-10.7],[1,-11],[0,-9],[.6,-4],[0,0],[-1.3,3]];
  const points=[new T.Vector3(-6,0,8)];
  for(let i=1;i<route.length;i++){
    const [x,z]=route[i-1],[u,v]=route[i],n=Math.ceil(Math.hypot(u-x,v-z)/.42);
    for(let j=1;j<=n;j++) points.push(new T.Vector3(x+(u-x)*j/n,0,z+(v-z)*j/n));
  }
  function height(x){return base+.54*Math.max(0,1-x*x/(end*end));}
  function approach(x,z,y){
    const blend=smooth(4.32,4.92,Math.abs(x))*(1-smooth(6.5,9,Math.abs(x)))*(1-smooth(1.35,4,Math.abs(z)));
    return y+(base-y)*blend;
  }
  function above(v){
    return Math.abs(v.x)<=end && Math.abs(v.z)<=rail && Math.abs(v.y-height(v.x))<.08;
  }
  function travel(v,x,z,meadow){
    const inside=Math.abs(x)<=end;
    if(above(v)){
      if(Math.abs(z)>rail) return NaN;
      return inside?height(x):meadow.field.at(x,z);
    }
    if(inside && Math.abs(v.x)>end && Math.abs(z)<=rail && Math.abs(v.z)<=rail)
      return height(x);
    if(inside && Math.abs(x)>2.65 && Math.abs(z)<width+.22) return NaN;
    return meadow.clear(v.x,v.z,x,z)?meadow.field.at(x,z):NaN;
  }
  function build(scene){
    const parts=[];
    function add(g,color,kind='wood'){
      const i=parts.length;parts.push(fac(g,color,217+i));islandTag(parts,i,kind);
    }
    function beam(x,u,offset,z,w,h,color,kind){
      const a=height(x),b=height(u);
      add(new T.BoxGeometry(Math.hypot(u-x,b-a),h,w).rotateZ(Math.atan2(b-a,u-x))
        .translate((x+u)/2,(a+b)/2+offset,z),color,kind);
    }
    const step=end/12;
    for(let i=-12;i<12;i++){
      const x=i*step;
      // Overlap bevels so picking rays cannot slip between angled boards.
      beam(x-.012,x+step+.012,-.073,0,width*2+.055*hash(i,6),.146,
        ['#ca8446','#dda364','#ce9156','#e1aa6c'][Math.abs(i)%4]);
      if(!gfxLow) for(const side of [-1,1])
        add(new T.CylinderGeometry(.035,.035,.02,6).translate(x+step/2,height(x+step/2),side*.91),'#66432e','brass');
    }
    for(const side of [-1,1]){
      const z=side*1.12;
      for(let i=-4;i<=4;i++){
        const x=i*step*3,y=height(x);
        add(new T.CylinderGeometry(.09,.125,1.46,8).translate(x,y+.34,z),'#814727');
        add(new T.CylinderGeometry(.113,.113,.11,8).translate(x,y+1,z),'#e9ad49','brass');
        if(i===4) continue;
        beam(x,x+3*step,-.27,z,.22,.29,'#79412b');
        beam(x,x+3*step,.87,z,.145,.134,'#a25c32');
        beam(x,x+3*step,.44,z,.058,.065,'#f5cb86','rope');
      }
    }
    const mesh=islandMix(parts,'wood',scene), original=mesh.material;
    // Keep the shared finish untouched when revealing the trail below.
    const veil=original.clone();
    veil.onBeforeCompile=original.onBeforeCompile;
    veil.customProgramCacheKey=original.customProgramCacheKey;
    veil.transparent=true;veil.depthWrite=false;
    mesh.castShadow=mesh.receiveShadow=!gfxLow;
    let opacity=1;
    function reveal(p,cam,dt){
      const dy=cam.position.y-p.y,t=dy>0?(height(p.x)-p.y)/dy:0;
      const intercept=p.z+(cam.position.z-p.z)*t;
      const hide=p.y<base-1 && Math.abs(p.x)<end &&
        ((t>0 && t<1.4 && Math.abs(intercept)<width+1.9) || Math.abs(p.z)<width+.65);
      const target=hide ? .033:1;
      opacity+=(target-opacity)*(reduced?1:1-Math.exp(-dt*13));
      if(Math.abs(target-opacity)<.005) opacity=target;
      veil.opacity=opacity;
      mesh.material=opacity===1?original:veil;
    }
    return {mesh,reveal};
  }
  // Optional picture hint. Leave the planks clear when the span fades.
  function pawTrail(scene,at){
    const verts=[];
    function dot(x,z,r){
      for(let j=0;j<8;j++) for(let k=-1;k<=1;k++){
        const a=(j+k)*Math.PI/4,d=k<0?0:r;
        const u=x+d*Math.sin(a),v=z+d*Math.cos(a);
        verts.push(u,at(u,v)+.031,v);
      }
    }
    function run(x,z,u,v){
      const len=Math.hypot(u-x,v-z),dx=(u-x)/len,dz=(v-z)/len;
      for(let i=0;i<Math.floor(len/.93);i++){
        const d=(i+.5)*.93,s=i%2 ? .13:-.13;
        const a=x+dx*d+dz*s,b=z+dz*d-dx*s;
        dot(a,b,.137);
        for(let j=-1;j<=1;j++){
          const f=.23-.055*Math.abs(j);
          dot(a+dx*f+dz*j*.144,b+dz*f-dx*j*.144,.062);
        }
      }
    }
    for(let i=1;i<route.length;i++) if(i!==4) run(...route[i-1],...route[i]);
    run(-5.85,0,-5,-10);run(-5,-10,1,-11);
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));
    const marks=new T.Mesh(geo,new T.MeshBasicMaterial({color:'#fff19c',side:T.DoubleSide,depthWrite:false}));
    scene.add(marks);return marks;
  }
  return {end,rail,width,height,approach,above,travel,points,build,pawTrail,route};
}
