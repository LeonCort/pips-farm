/* Reusable outdoor stone (Leon, 2026-12-14). Gameplay supplies the footprint.
   Local origin is the centre of the base. The cap stays level for landings.
   Existing batches own the finish, shadows and weather. No per-frame work. */
const stoneOutdoor = stonePass && islandFinish.surfaces && new URLSearchParams(location.search).get('art') !== 'previous';
const stoneBeds = {
  cliff:     ['#756657','#b49a7e','#d2b798','#c7bca4'],
  coast:     ['#50656b','#879b94','#c4c6a9','#ddd2ae'],
  mountain:  ['#534f59','#817b80','#aba6a0','#cec8bc'],
  waterfall: ['#303c55','#485771','#677887','#748a91']
};
function rockFormation({family,seed,w,d,h,strata=3,weathering=.65,low=gfxLow}) {
  const peak=family==='mountain', lip=family==='waterfall';
  const wear=clamp(weathering,0,1), beds=clamp(Math.round(strata),1,5);
  // A pair of rings at each bedding plane forms a recessed seam and a sunlit sill.
  // Low keeps the outer silhouette and omits the second ring at each seam.
  const rings=[[0,.94],[.09,1]];
  for(let k=1;k<beds;k++){
    const t=.1+.78*k/beds;
    rings.push([t,.91-.045*wear]);
    if(!low) rings.push([t+.045,.995]);
  }
  rings.push([.9,1],[1,peak ? .74:lip ? .81:.975]);
  const steps=low?4:8, n=4*steps, rows=rings.length, p=new Float32Array(3*(rows*n+2));
  const tilt=(hash(seed,320)-.5)*.11;
  for(let j=0;j<n;j++){
    const side=Math.floor(j/steps), u=j%steps, key=j*8/steps;
    const a=2*(u+(u ? .42*(hash(seed,key+21)-.5) : 0))/steps-1;
    const x=[a,1,-a,-1][side], z=[-1,a,1,-a][side];
    const split=hash(seed,key+61), seam=(hash(seed,key+112)-.5)*.066+x*tilt;
    const cut=u===0 ? (peak ? .24:.07+.07*wear) : (.025+.12*wear)*split*split;
    for(let b=0;b<rows;b++){
      const [t,r]=rings[b], top=b===rows-1;
      const y=t+seam*Math.sin(Math.PI*t);
      const radius=top&&!peak&&!lip ? r-(u===0 ? .025:0) :
        r*(1-cut-.035*hash(seed,150+b*32+key))*(peak?1-.83*y:1);
      const i=3*(b*n+j);
      p[i]=w*.5*(x*radius+(peak ? .23*y:0));
      p[i+1]=h*y;
      p[i+2]=d*.5*z*radius;
    }
  }
  p[p.length-2]=h;
  if(peak) p[p.length-3]=w*.115;
  const colors=stoneBeds[family];
  const geo=fac(stoneLoft(p,n,rows,0),(x,y,z,i)=>{
    const row=Math.floor(i/2)%rows, t=y/h;
    const cap=row===rows-1, ledge=row>=2 && !(row%2) && !low;
    const shade=cap ? (t>.5?3:0) : row===0 ? 0 : ledge || row===rows-2 ? 2 : 1;
    const c=tone(colors[shade],seed+i,.46);
    if(!cap) c.multiplyScalar(.78+.27*t+.08*Math.sin(6*x/w+4*z/d+seed));
    return c;
  },seed);
  geo.userData.coat='stone';
  return geo;
}
