/* Leon, 14 Dec. A spring above the lower walk. Carve the bed before meshing
   so the bank, the walking guard and the water all follow the same bends. */
function terrainStream(){
  const start=-4.1, mouth=17, lip=-3.95, drop=-3.04, top=3.54;
  const center=z=>1.87+.28*Math.sin((z+3)*.65)-.066*Math.max(0,z+3);
  const width=z=>.62+.095*Math.cos(z*1.14)+.17*(1-smooth(-3.3,-1,z))+.36*smooth(11,16,z);
  const level=z=>.51-.017*(z-start)-.21*smooth(12,mouth,z);
  function bank(x,z){
    return Math.hypot(x-center(z),Math.min(0,z-start-.85))-width(z);
  }
  function bed(x,z,y){
    if(z>mouth || z<start-.5) return y;
    const d=bank(x,z);
    const cut=level(z)-.22+.46*smooth(-.32,.32,d);
    return y+(Math.min(y,cut)-y)*(1-smooth(.06,.33,d));
  }
  // The ledge behind the sheet is dry. Keep the floor guard independent of
  // the bridge above it. The near bank is also the natural end of a tap.
  function blocked(x,z){return z<mouth && bank(x,z)<.18;}
  function build(scene,at,piece){
    const x0=center(drop), pool=level(drop);
    // The lip projects from the east wall, leaving a pocket beneath it.
    for(let i=0;i<5;i++){
      const x=1.46+i*.5;
      piece(stoneForm(.67,814+i,false).scale(1.05,.48,.94).translate(x,top-.35,lip-.29),
        i%2?'#845a46':'#97664b','stone');
      piece(stoneForm(.45,524+i,false).scale(1.18,.32,1).translate(x,top-.08,lip-.45),'#78a949','grass');
    }
    // A spring pool connects the curtain to the rock face.
    piece(new T.SphereGeometry(1,20,8).scale(1.09,.105,.48)
      .translate(x0+.39,top-.045,lip-.265),'#5dccdc','water');
    for(let i=0;i<7;i++){
      const x=1.19+i*.35;
      piece(stoneForm(.32+.1*hash(i,44),701+i,false).scale(1,.93,1.12)
        .translate(x,top+.035,lip-.65),'#756347','stone');
    }
    for(let i=0;i<64;i++){
      const z=drop+.45+i*.276+.16*hash(i,94),side=i%2?1:-1;
      const x=center(z)+side*(width(z)+.055);
      if(z>14 || (side<0 && z<-.6 && z>-2)) continue;
      const r=.075+.147*hash(i,223), y=at(x,z);
      piece(stoneForm(r,854+i,true).scale(1,.75,1.3).translate(x,y,z),i%3?'#8f8372':'#b89f75','stone');
      if(!gfxLow && i%4===0) for(let j=0;j<3;j++){
        const a=x+side*(.14+j*.047),b=z+j*.055,h=.32+hash(i+j,92)*.27;
        piece(new T.ConeGeometry(.055,h,4).rotateZ(.33-j*.3).translate(a,at(a,b)+h*.4,b),'#699a44','grass');
      }
    }
    // A ribbon with a pale rim and a deeper centre. The sloping surface
    // terminates just below sea level, avoiding coplanar water at the mouth.
    function ribbon(rows,cols,fall){
      const geo=new T.PlaneGeometry(1,1,cols,rows), pos=geo.attributes.position;
      const colors=new T.BufferAttribute(new Float32Array(pos.count*3),3);
      const c=new T.Color(),foam=new T.Color('#cff9ec');
      for(let j=0;j<=rows;j++) for(let i=0;i<=cols;i++){
        const a=i/cols*2-1,t=j/rows,k=j*(cols+1)+i;
        if(fall){
          const z=lip+(drop-lip)*t;
          pos.setXYZ(k,x0+a*(.57+.07*t)+.026*Math.sin(13*t+4*a),
            top-(top-pool+.035)*t*t+.035*Math.cos(23*a),z+.04*Math.sin(18*a));
          c.set('#55cce2').lerp(foam,.18+.38*hash(i,7)+.4*smooth(.82,1,t));
        } else {
          const z=start+t*(mouth-start);
          pos.setXYZ(k,center(z)+a*(width(z)+.11),level(z),z);
          c.set('#168eaa').lerp(foam,.12+.53*Math.pow(Math.abs(a),3)+.09*Math.sin(z+4*a));
        }
        colors.setXYZ(k,c.r,c.g,c.b);
      }
      geo.setAttribute('color',colors);geo.computeVertexNormals();
      const m=islandTint('water',{vertexColors:true,side:T.DoubleSide,transparent:fall,opacity:fall ? .86:1,depthWrite:!fall});
      const mesh=new T.Mesh(geo,m);mesh.receiveShadow=!gfxLow;scene.add(mesh);return mesh;
    }
    const river=ribbon(100,8,false), sheet=ribbon(14,18,true);
    // One dynamic batch for streaks, foam and spray. Low keeps just the flow.
    const n=gfxLow?34:gfxLv===2?128:76;
    const geo=new T.BufferGeometry(),buf=new T.BufferAttribute(new Float32Array(n*18),3);
    geo.setAttribute('position',buf);
    const glints=new T.Mesh(geo,new T.MeshBasicMaterial({color:'#e4ffff',side:T.DoubleSide,transparent:true,opacity:.8,depthWrite:false}));
    glints.frustumCulled=false;glints.renderOrder=2;scene.add(glints);
    function flow(time){
      for(let i=0;i<n;i++){
        const a=hash(i,56)*2-1,t=(hash(i,39)+time*(i%3===0 ? .092:1.04))%1;
        let x,y,z,w,h,d;
        if(i%3===0){
          z=drop+t*18;x=center(z)+width(z)*a*.79;y=level(z)+.025;
          w=.014;h=-.004;d=.12+.21*hash(i,88);
        } else if(i%3===1){
          x=x0+a*.53;y=top-(top-pool)*t*t+.045;z=lip+(drop-lip)*t+.09;
          w=.013+.02*hash(i,15);h=-.13-.32*t;d=.072;
        } else {
          x=x0+a*.55;z=drop+.43*t;y=pool+.065+(gfxLow?0:1.34*t*(1-t)*hash(i,4));
          w=.038+.053*(1-t);h=.052;d=.04;
        }
        const k=i*6;
        buf.setXYZ(k,x-w,y,z);buf.setXYZ(k+1,x+w,y,z);buf.setXYZ(k+2,x+w,y+h,z+d);
        buf.setXYZ(k+3,x-w,y,z);buf.setXYZ(k+4,x+w,y+h,z+d);buf.setXYZ(k+5,x-w,y+h,z+d);
      }
      buf.needsUpdate=true;
    }
    flow(0);
    // A preview-only find. The regular reward manager belongs to the main
    // scene and writes campaign progress, so keep this discovery local.
    const gem=new T.Mesh(new T.OctahedronGeometry(.24),islandTint('gemstone',{color:'#ffb53c',emissive:0x874400}));
    scene.add(gem);
    const gx=1.96,gz=lip-1.11,gy=at(gx,gz);
    let found=false,age=0;
    function tick(p,time,dt){
      const behind=p.z<lip && p.z>lip-3.1 && Math.abs(p.x-x0)<1.36 && p.y<2;
      const alpha=behind ? .17:.86;
      sheet.material.opacity+=(alpha-sheet.material.opacity)*(reduced?1:1-Math.exp(-dt*12));
      glints.material.opacity=sheet.material.opacity;
      if(!reduced) flow(time);
      if(!found && Math.hypot(p.x-gx,p.z-gz)<.68 && p.y<2){
        found=true;Snd.play('secret');
      }
      if(found) age=Math.min(1,age+dt);
      const rise=reduced?0:Math.sin(age*Math.PI);
      gem.position.set(gx,gy+.63+1.1*rise+(reduced?0:.095*Math.sin(3*time)),gz);
      gem.scale.setScalar(1+rise*.75);
      if(!reduced) gem.rotation.y=time*1.5;
    }
    return {tick,sheet,river,found:()=>found};
  }
  return {bank,bed,blocked,build,center,level};
}
