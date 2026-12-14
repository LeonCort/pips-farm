/* Island rock, bounce and moisture (Leon, 2026-12-14). Keep the old caves at ?stone=previous.
   No extra meshes or lights. Build each boulder in its own coordinates before the caller
   stretches it into a wall, shelf or pebble and merges it with its neighbours. */
const stonePass = new URLSearchParams(location.search).get('stone') !== 'previous';
function stoneForm(r, seed, shore) {
  /* Five uneven courses around a tilted split face. The narrow top bevel catches sky light.
     Keep one shared vertex per corner until expansion so the seeded seams always meet. */
  const n = shore ? 10 : 8, p = new Float32Array((5*n+2)*3);
  const phase = hash(seed, 81)*6.28, slope = .24*hash(seed, 82)-.12, lean = .26*hash(seed, 83)-.13;
  const cut = .69 + .22*hash(seed, 84), crown = .49 + .19*hash(seed, 85);
  const heights = [-.91,-.56,.12,.68,.91], widths = [.68,.96,1,.87,crown];
  for (let j=0; j<n; j++) {
    const a = (j+.26*hash(seed,j+90))*Math.PI*2/n, k = .91+.16*hash(seed,j+103);
    const x = Math.min(cut,Math.cos(a)*k), z = Math.sin(a)*k, seam = .25*(hash(seed,j+115)-.5);
    for (let b=0; b<5; b++) {
      const i = b*n+j, y = heights[b];
      const w = widths[b]*(.96+.08*hash(seed,i+130));
      p[i*3] = r*(x*w+lean*y);
      p[i*3+1] = r*(y+x*slope+seam*(b===2 ? 1 : .35));
      p[i*3+2] = r*z*w;
    }
  }
  p[15*n+1] = -.96*r; p[15*n+3] = lean*r; p[15*n+4] = .96*r;
  return stoneLoft(p,n,5,phase);
}

/* Both the cave and outdoor pieces use counterclockwise XZ rings, bottom up,
   then two cap centres. Share edges until fac() needs independent face colours. */
function stoneLoft(p,n,rows,phase) {
  const ix=[], end=rows*n, top=end-n;
  for(let j=0;j<n;j++){
    const t=(j+1)%n;
    for(let b=0;b<rows-1;b++){
      const i=b*n+j, next=b*n+t;
      ix.push(i,i+n,next, next,i+n,next+n);
    }
    ix.push(end,j,t,end+1,top+t,top+j);
  }
  const q = new T.BufferGeometry();
  q.setAttribute('position',new T.BufferAttribute(p,3)); q.setIndex(ix);
  if(phase) q.rotateY(phase);
  return q.toNonIndexed();
}

/* One local source per material. Radius is the water footprint, reach is the spray above it.
   Tint and strength describe indirect light. A dry emitter can use stoneBounce alone. */
function stoneSource(tint, reach) {
  return { uStonePool:{ value:new T.Vector4(0,0,0,0) }, uStoneTint:{ value:new T.Color(tint) },
    uStoneReach:{ value:reach }, uStoneGain:{ value:0 } };
}
const stoneLake = stoneSource('#4bbfff',.58), stoneFall = stoneSource('#51e7ce',1.45);
function stonePlace(src,x,y,z,r,gain) {
  src.uStonePool.value.set(x,y,z,r);
  src.uStoneGain.value = gain;
}
/* Diffuse return is strongest on faces turned towards the reflecting surface.
   Preserve cool crystal light even when the soil is warm. */
function stoneBounce(light, tint, weight, destination='totalEmissiveRadiance') {
  return destination+' += diffuseColor.rgb * ('+light+') * ('+tint+') * ('+weight+');';
}
// Shared contact response. The grotto supplies a live radial film, while
// outdoor receivers supply a baked bank mask minus the existing rain film.
function stoneFilm(amount,wetTint,wetRoughness){
  return `diffuseColor.rgb *= mix(vec3(1.),${wetTint},${amount});
          roughnessFactor = mix(roughnessFactor,min(${wetRoughness},roughnessFactor),${amount});`;
}
function stoneDamp(sh, src) {
  if (!stonePass) return;
  const nm = '#include <normal_fragment_maps>', em = '#include <emissivemap_fragment>';
  if (!sh.fragmentShader.includes(nm) || !sh.fragmentShader.includes(em)) throw Error('Island wet stone shader changed');
  // Persistent spray can saturate stone even when the island rain film is dry.
  const saturated = islandCoats ? islandProfiles.stone.saturatedRough : .19;
  Object.assign(sh.uniforms,src);
  sh.fragmentShader = 'uniform vec4 uStonePool; uniform vec3 uStoneTint; uniform float uStoneGain, uStoneReach;\n' +
    sh.fragmentShader.replace(nm, `
      float stoneReturn = 0.;
      if (uGrotLv > .5 && uStoneGain > .001) {
        vec3 delta = vGrotW - uStonePool.xyz;
        float edge = length(delta.xz) - uStonePool.w;
        if (edge < 1.65 && delta.y < uStoneReach * 1.6) {
          float grain = texture2D(uPigment, vGrotW.xz * .38 + delta.y * .17).g - .5;
          float film = (1. - smoothstep(.02,.85,edge + grain*.4)) *
            (1. - smoothstep(.05,uStoneReach,delta.y + grain*.24)) * uStoneGain;
          ${stoneFilm('film','vec3(.58,.71,.77)',saturated.toFixed(3))}
          stoneReturn = uStoneGain * (1.-smoothstep(.0,1.65,edge)) *
            (1.-smoothstep(.0,uStoneReach*1.6,delta.y)) * (.68 + grain*.25);
        }
      }
      `+nm).replace(em,em+`
      if (stoneReturn > 0.) {
        vec3 side = uStonePool.xyz - vGrotW;
        float face = max(0.,dot(inverseTransformDirection(normal,viewMatrix),side/max(.01,length(side))));
        ${stoneBounce('uStoneTint','1.','stoneReturn * (.32 + .68 * face)')}
      }`);
}
