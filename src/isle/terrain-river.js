/* Leon, 14 Dec. One channel, three crossing rules, two widths. Keep all
   distances in the river's own frame so rotating the view cannot change play. */
function terrainRiver(params,shape=null){
  const kinds=['mixed','ford','bridge','deep'], sides=['north','east','south','west'];
  const kind=kinds.includes(params.get('crossing'))?params.get('crossing'):'mixed';
  const broad=params.get('width')==='wide', station=3;
  // Stations are measured downstream. Outside marked crossings the channel is deep.
  const mixed=kind==='mixed', ford=mixed || kind==='ford', deck=mixed || kind==='bridge';
  const bridgeZ=mixed?9:station;
  const crossings=[];
  if(ford) crossings.push({type:'ford',z:station});
  if(deck) crossings.push({type:'bridge',z:bridgeZ});
  const stream=terrainStream({crossings,broad,mixed});
  function span(z){
    const mid=stream.center(z),half=stream.width(z)+.72;
    return {mid,half,left:mid-half,right:mid+half,station:z};
  }
  const {mid,left,right}=span(station), bridge=span(bridgeZ);
  const aprons=crossings.map(c=>span(c.z));
  const source=stream.center(-3.04);
  // Round the two spits where the river valley opens into the island shelf.
  // Use this same coastline for beach colour, vegetation and foot clearance.
  function edge(x,z){
    const coast=terrainEdge(x,z);
    if(z<=11.4) return coast;
    const inlet=-.75-1.42*stream.bank(x,z);
    const overlap=Math.max(0,1.9-Math.abs(coast-inlet));
    const joined=Math.max(coast,inlet)+overlap*overlap/7.6;
    return coast+(joined-coast)*smooth(11.4,13,z);
  }
  // Cut a shelf into the foot of the ridge. Its crest continues upstream
  // behind the lip, and the eastern buttress carries the cantilever.
  function mountain(x,z){
    const dx=x-source;
    const crest=1-smooth(-7.1,-5.64,z+.16*Math.sin(x*1.6));
    const shoulder=1-smooth(5.2,9.7,Math.abs(dx));
    const buttress=1-smooth(.73,1.67,Math.hypot(dx-2.27,(z+5.25)*.74));
    const ridge=crest*shoulder*(1-smooth(10,14,-z));
    return Math.max(buttress,ridge)*(2.92+.84*smooth(.75,3.8,Math.abs(dx))+.21*Math.sin(x*1.26+z*.5));
  }
  const field=terrainField(-22,-22,176,176,.25,(x,z)=>{
    const e=terrainEdge(x,z),fade=1-smooth(-5,-1,e);
    let y=.73-1.6*smooth(-2.2,1.3,e)+fade*(mountain(x,z)+.09*Math.sin(x*.9)*Math.cos(z*.75));
    for(const {station,half,mid} of aprons){
      const apron=(1-smooth(1.05,1.8,Math.abs(z-station)))*(1-smooth(half+.2,half+1.4,Math.abs(x-mid)));
      y+=(.74-y)*apron;
    }
    if(shape) y=shape(x,z,y);
    const cut=stream.bed(x,z,y);
    if(z<=11.4) return cut;
    const shelf=.73-1.6*smooth(-2.2,1.3,edge(x,z));
    return cut+(shelf-cut)*smooth(11.4,16,z);
  });
  const points=[new T.Vector3(-.6,0,-.7),new T.Vector3(left-.83,0,station)];
  if(kind!=='deep') points.push(new T.Vector3(right+.86,0,station));
  else points.push(new T.Vector3(left-1.1,0,8));
  if(mixed) points.push(new T.Vector3(bridge.right+.86,0,bridgeZ),new T.Vector3(bridge.left-.86,0,bridgeZ));
  function distance(x,z){
    let d=Infinity;
    for(let i=1;i<points.length;i++){
      const a=points[i-1],b=points[i];
      d=Math.min(d,segD(x,z,a.x,a.z,b.x,b.z));
    }
    return d;
  }
  function onDeck(x,z){return deck && Math.abs(z-bridgeZ)<=.71 && x>=bridge.left && x<=bridge.right;}
  function approach(x,z){
    return deck && Math.abs(z-bridgeZ)<1.23 && x>bridge.left-.28 && x<bridge.right+.28;
  }
  function surface(x,z){return onDeck(x,z) ? .79:field.at(x,z);}
  function clear(x,z,u,v){
    const n=Math.max(1,Math.ceil(Math.hypot(u-x,v-z)/.1));
    for(let i=1;i<=n;i++){
      const a=x+(u-x)*i/n,b=z+(v-z)*i/n;
      if(edge(a,b)>-.65 || mountain(a,b)>.14) return false;
      if(deck && a>=bridge.left && a<=bridge.right && Math.abs(b-bridgeZ)<1.17 && !onDeck(a,b)) return false;
      if(stream.blocked(a,b) && !onDeck(a,b)) return false;
    }
    return true;
  }
  function dress(piece,place){
    // Tie the overhang into the hillside with full-height strata. Keep the
    // left opening clear so the player can find the space behind the sheet.
    for(let i=0;i<13;i++){
      const x=source+(i-6)*.92,z=-6.32+.14*Math.sin(i);
      if(shape && Math.abs(x-source)<1.76) continue;
      const h=shape?Math.max(3.42,field.at(x,z-1)):field.at(x,z-1);
      for(let j=0;j<3;j++){
        const r=.77+.14*hash(i,j);
        piece(stoneForm(r,330+i*3+j,false).scale(1.08,h*.29,.83)
          .translate(x,h*(.18+j*.32),z),['#876956','#aa7957','#c49366'][j],'stone');
      }
      piece(stoneForm(.78,731+i,false).scale(1.1,.38,1.2).translate(x,h-.04,z-.12),'#87aa43','grass');
    }
    for(let j=0;j<4;j++){
      const x=source+2.03+.09*Math.sin(j),z=-4.63;
      piece(stoneForm(.92,902+j,false).scale(1.04,.83,1.18).translate(x,.85+j*.82,z),
        ['#89664e','#996d50','#b47a51','#bf905f'][j],'stone');
    }
    for(const [x,z] of [[-3,-8],[-1,-9],[5,-8],[6,-10],[8,-6],[-5,-4],[9,4],[-7,6]]){
      if(shape && z< -6 && x>=-1 && x<=6) continue;
      if(shape && (x===9 || x===-7)) continue;
      const tree=propTree('pine',Math.floor(560+x*3+z),1);
      tree.scale.setScalar(.68+.33*hash(x,z));place(tree,x,z,.59);
    }
    if(ford){
      // Alternating stones, low enough to wade between, break at the banks.
      // Smaller submerged gravel makes the depth legible through the surface.
      for(let i=0;i<(gfxLow?16:56);i++){
        const z=station+1.78*(hash(i,93)-.5),x=mid+(right-left-1.8)*(hash(i,62)-.5);
        const r=.038+.075*hash(i,41);
        piece(stoneForm(r,167+i,true).scale(1.3,.46,1).translate(x,field.at(x,z),z),
          ['#9e8669','#646d63','#c3ab80'][i%3],'stone');
      }
      const n=Math.ceil((right-left)/.52);
      for(let i=0;i<=n;i++){
        const x=left+(right-left)*i/n,z=station+.18*Math.sin(i*2);
        piece(stoneForm(.18+.05*hash(i,77),82+i,true).scale(1,.32,.82).translate(x,Math.max(field.at(x,z),stream.level(z))+.01,z),['#ad936f','#927e6a','#b2a183'][i%3],'stone');
      }
    }
  }
  function buildDeck(scene){
    if(!deck) return null;
    const {mid,left,right,half,station}=bridge;
    const parts=[];
    function add(g,color,coat='wood'){
      const i=parts.length;parts.push(fac(g,color,100+i));islandTag(parts,i,coat);
    }
    const n=Math.ceil(2*half/.38),step=2*half/n;
    // A continuous dark lining takes taps in the seams between boards.
    add(new T.BoxGeometry(2*half,.045,1.98).translate(mid,.76,station),'#744728');
    for(let i=0;i<n;i++) add(new T.BoxGeometry(step-.008,.135,2.01).translate(left+step*(i+.5),.7225,station),
      ['#b57140','#ce9552','#dbab6c'][i%3]);
    for(const side of [-1,1]){
      const z=station+.93*side;
      add(new T.BoxGeometry(2*half,.21,.16).translate(mid,.59,z),'#73452b');
      add(new T.BoxGeometry(2*half,.076,.085).translate(mid,1.34,z),'#edce96','rope');
      for(const x of [left,mid,right]){
        add(new T.CylinderGeometry(.085,.13,1.38,8).translate(x,.81,z),'#804929');
        add(new T.CylinderGeometry(.103,.105,.11,8).translate(x,1.46,z),'#f8bc47','brass');
      }
    }
    return islandMix(parts,'wood',scene);
  }
  const river={kind,broad,bridge,station,mid,left,right,deck,ford,surface,approach,onDeck,buildDeck,dress,sides,kinds,
    side:Math.max(0,sides.indexOf(params.get('side')))};
  return {river,stream,field,edge,points,distance,clear};
}
