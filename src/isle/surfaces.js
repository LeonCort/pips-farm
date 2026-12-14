// Reversible per load. The comparison never changes a player's saved preferences.
const islandCinema = new URLSearchParams(location.search).get('render') !== 'classic';
/* Island surfaces. Keep the painted vertex palettes and bake four small,
   seamless height fields once. All instances share the textures. */
const islandSurfaces = new Map();
function islandGrain(kind,N) {
  const H = new Float32Array(N*N);
  const wave = t => Math.sin(2*Math.PI*t);
  for (let j=0; j<N; j++) for (let i=0; i<N; i++) {
    const u=i/N, v=j/N, grain = hash(i,j,214)-.5;
    const ring = u*7 + .25*wave(v) + .11*wave(v*3+u) + .09*wave(4*u+v);
    const warp = wave(14*u), weft = wave(14*v);
    const thread = N===256 ? .083*wave(47*u)*wave(45*v) : 0;
    H[j*N+i] = kind==='wood' ? .42*wave(ring)+.16*wave(3*ring)+.12*grain + (N===256 ? .076*wave(8*ring+wave(v*3)) : 0) :
      kind==='cloth' ? .27*(warp+weft)+.24*wave(7*u)*wave(7*v)*(warp-weft)+thread :
      kind==='metal' ? .08*wave(v*22+u)+.09*grain :
      .27*wave(3*u+wave(2*v))+.21*wave(6*v+wave(5*u))+.2*grain+.13*wave(13*v+9*u);
  }
  return H;
}
function islandMaterial(kind) {
  if (islandSurfaces.has(kind)) return islandSurfaces.get(kind);
  const N = typeof campCraft!=='undefined' && campCraft && (kind==='wood' || kind==='cloth') ? 256 : 128;
  const H=islandGrain(kind,N), pixels=new Uint8Array(N*N*4);
  const at = (i,j) => H[((j+N)%N)*N+(i+N)%N];
  const rough = islandFinish.surfaces ? islandFinishes[kind].rough : {cloth:.87, wood:.71, stone:.83, metal:.36}[kind];
  for (let j=0; j<N; j++) for (let i=0; i<N; i++) {
    const x = at(i-1,j)-at(i+1,j), y = at(i,j-1)-at(i,j+1);
    const k = 127/Math.hypot(x,y,1), p = 4*(j*N+i);
    pixels[p]=128+x*k; pixels[p+1]=128+y*k; pixels[p+2]=128+k;
    pixels[p+3]=255*clamp(rough-.15*at(i,j),.21,1);
  }
  const tex = new T.DataTexture(pixels,N,N,T.RGBAFormat);
  tex.wrapS=tex.wrapT=T.RepeatWrapping;
  tex.magFilter=T.LinearFilter; tex.minFilter=T.LinearMipmapLinearFilter;
  tex.generateMipmaps=true; tex.needsUpdate=true;
  const m = MAT.clone();
  m.userData.islandFinish=kind;
  m.normalMap=tex; m.normalScale.setScalar(kind==='cloth' ? .52 : .68);
  m.roughness=rough; m.metalness=kind==='metal' ? .48 : 0;
  m.onBeforeCompile = sh => {
    sh.uniforms.islandRelief={value:tex};
    sh.fragmentShader=islandPatch(sh.fragmentShader,'#include <common>', '#include <common>\nuniform sampler2D islandRelief;');
    sh.fragmentShader=islandPatch(sh.fragmentShader,'#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        float tooth = texture2D(islandRelief,vUv).a;
        diffuseColor.rgb *= 1.0 + (roughness - tooth)*.82;
        roughnessFactor = tooth;`);
  };
  if(islandFinish.surfaces) islandSurfaceFinish(m,kind);
  islandSurfaces.set(kind,m);
  return m;
}
/* Non-indexed pieces use one planar projection per triangle. Align the
   grain vertically on posts, and along the roof on horizontal faces. */
function islandUV(g, scale=1) {
  const p=g.attributes.position, uv=new Float32Array(2*p.count);
  const a=new T.Vector3(), b=new T.Vector3(), c=new T.Vector3();
  for(let i=0;i<p.count;i+=3) {
    a.fromBufferAttribute(p,i); b.fromBufferAttribute(p,i+1).sub(a);
    c.fromBufferAttribute(p,i+2).sub(a); b.cross(c);
    const x=Math.abs(b.x), y=Math.abs(b.y), z=Math.abs(b.z);
    for(let j=i;j<i+3;j++) {
      uv[j*2]=(x>z && x>y ? p.getZ(j) : p.getX(j))*scale;
      uv[j*2+1]=(y>=x && y>=z ? p.getZ(j) : p.getY(j))*scale;
    }
  }
  g.setAttribute('uv',new T.BufferAttribute(uv,2)); return g;
}
function islandMerge(list, kind, parent, scale) {
  if(islandCoats && list.some(g=>g.userData.coat)) return islandMix(list,kind,parent,scale);
  const m=merged(list,islandMaterial(kind),parent);
  islandUV(m.geometry,scale);
  return m;
}
/* Round, unequal lobes. Displacement is continuous at the UV seam. */
function islandCrown(r,seed,small=false) {
  const g=new T.SphereGeometry(r,small?7:12,small?4:7), p=g.attributes.position;
  const phase=hash(seed,57)*6.283;
  for(let i=0;i<p.count;i++) {
    const x=p.getX(i)/r, y=p.getY(i)/r, z=p.getZ(i)/r, a=Math.atan2(z,x);
    const lobe=Math.sin(4*a+phase+1.4*y)*(1-y*y);
    const k=1+.088*lobe+.055*Math.cos(x*3+z*2+phase);
    p.setXYZ(i,r*(x*k+.11*y*Math.cos(phase)),r*(y*(small?.68:1)+.07*lobe),r*(z*k+.09*y*Math.sin(phase)));
  }
  return g;
}
function islandShrub(seed = 1210) {
  // Four triangles per folded leaf, shared shading along the central ridge.
  const L = [islandCrown(0.31, seed).scale(1, 0.83, 1).translate(0, 0.34, 0)],
    v = [];
  for (let i = 0; i < 96; i++) {
    const a = i * 2.39996 + seed,
      h = (i + 0.5) / 96,
      d = Math.sqrt(1 - h * h),
      x = Math.sin(a),
      z = Math.cos(a),
      r = 0.305 + 0.035 * Math.sin(a * 3 + seed) + 0.035 * hash(seed, i),
      y = 0.18 + 0.4 * h + 0.04 * hash(i, seed),
      l = 0.15 + 0.085 * hash(i, 11),
      w = l * 0.41;
    function pt(t, s, j) {
      let u = r * d + l * t * (1 - 0.18 * h);
      return [x * u - z * w * s, y + l * (j + t * (0.28 + 0.57 * h) - 0.46 * t * t), z * u + x * w * s];
    }
    const b = pt(-0.35, 0, -0.32),
      m = pt(0.42, 0, 0.24),
      tip = pt(1, 0, 0.02),
      p = pt(0.42, 1, 0),
      q = pt(0.42, -1, 0);
    v.push(...b, ...p, ...m, ...m, ...p, ...tip, ...b, ...m, ...q, ...q, ...m, ...tip);
  }
  let g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(v, 3));
  L.push(g);
  return fac(
    mergeGeos(L),
    (x, y, z, i) =>
      leafY(
        i < 144 ? '#235639' : ['#467e36', '#4b9344', '#619e38', '#397946'][Math.floor(i / 4) % 4],
        y,
        0.06,
        0.74,
        i,
        0.35,
      ),
    seed,
  );
}
/* Small, cupped leaves with a broad shoulder and a narrower stem. */
function islandSpray(list,x,y,z,az,size) {
  for (const side of [-1,0,1]) {
    const l=size*(side ? .85 : 1);
    const g=new T.SphereGeometry(1,6,3), p=g.attributes.position;
    for(let i=0;i<p.count;i++) {
      const t=(p.getY(i)+1)*.5;
      p.setXYZ(i,p.getX(i)*l*(.27+.24*t),l*t,l*(.14*p.getZ(i)+.24*t*(1-t)));
    }
    g.rotateX(side ? 1.17 : .83); g.rotateY(az+side*.96);
    g.translate(x,y,z); list.push(g);
  }
}

// Broad, folded outer leaves break up the round core without a draw per leaf.
function crownFringe(list,x,y,z,r,seed) {
  const coords=[];
  for(let i=0;i<19;i++) {
    const a=seed+i*2.39996, h=.11+.85*hash(seed,i+8), d=Math.sqrt(1-h*h);
    const dx=Math.cos(a), dz=Math.sin(a), l=.38+.39*hash(seed,i+21);
    function at(t,w,lift) {
      const u=d*.72+t*l;
      return [x+r*(dx*u-dz*w),y+r*(h*.77+lift+.18*t-.24*t*t),z+r*(dz*u+dx*w)];
    }
    const root=at(0,0,-.11), left=at(.49,-.21,.06), right=at(.49,.21,.06);
    const mid=at(.58,0,.18), tip=at(1,0,.04);
    coords.push(...root,...right,...mid,...mid,...right,...tip,...root,...mid,...left,...left,...mid,...tip);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(coords,3));
  geo.computeVertexNormals(); list.push(geo);
}
function crownMaterial() {
  if(crownMaterial.shared) return crownMaterial.shared;
  const m=MAT.clone();
  if(islandCoats) {
    m.roughness=islandProfiles.leaf.rough;
    m.userData.islandFinish='leaf';
  }
  m.onBeforeCompile=sh=>{
    if(islandCoats) {
      sh.uniforms.uFinishFilm=islandFilm;
      const rm='#include <roughnessmap_fragment>';
      sh.fragmentShader='uniform vec2 uFinishFilm;\n'+islandPatch(sh.fragmentShader,rm,rm+`
        roughnessFactor-=uFinishFilm.x*${islandProfiles.leaf.gloss};
        diffuseColor.rgb*=1.-uFinishFilm.x*${islandProfiles.leaf.absorb};`);
    }
    sh.vertexShader='varying vec3 vBud;\n'+sh.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vBud=position;
    `);
    sh.fragmentShader='varying vec3 vBud;\n'+sh.fragmentShader
      .replace('#include <color_fragment>',`
        #include <color_fragment>
        float leafGreen=smoothstep(.03,.18,diffuseColor.g-diffuseColor.r);
        float leafHeight=smoothstep(.64,2.1,vBud.y);
        vec3 hue=mix(vec3(.44,.77,.89),vec3(1.19,1.05,.64),leafHeight);
        diffuseColor.rgb*=mix(vec3(1.),hue,leafGreen);
      `).replace('#include <aomap_fragment>',`
        #include <aomap_fragment>
        float wrap=1.-abs(dot(normal,normalize(vViewPosition)));
        reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.57,.53,.18)*wrap*wrap*uIslandLight.x*leafHeight;
        ${islandFinish.surfaces ? islandLeafFinish : ''}
      `);
  };
  crownMaterial.shared=m;
  return m;
}
