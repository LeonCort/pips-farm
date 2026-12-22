// Small, reusable pieces in model space. They join the existing material
// batches, so stripes, seams and fasteners do not require individual draws.
const campCraft=islandCinema && new URLSearchParams(location.search).get('art')!=='previous';
function craftBeam(list,w,h,d,x,y,z,color,angle=0) {
  const b=Math.min(w,h,d)*.18, a=w/2-b, c=h/2-b;
  const path=new T.Shape();
  path.moveTo(-a,-c); path.lineTo(a,-c); path.lineTo(a,c); path.lineTo(-a,c); path.closePath();
  const g=new T.ExtrudeGeometry(path,{depth:d-2*b,bevelSegments:1,bevelSize:b,bevelThickness:b});
  g.translate(0,0,b-d/2).rotateZ(angle).translate(x,y,z);
  list.push(fac(g,prCol(color)));
}
function craftCord(list,points,r,color) {
  const line=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
  list.push(fac(new T.TubeGeometry(line,points.length+1,r,5,false),prCol(color)));
}
// A shared canvas print uses model-space UVs so it stays on the cloth as
// the panel bows. Printing over seams avoids overlapping decal geometry.
function campPrint(mesh,top,zf) {
  const geo=mesh.geometry, pos=geo.attributes.position, uv=new Float32Array(pos.count*2);
  for(let i=0;i<pos.count;i++) {
    uv[2*i]=.5+pos.getZ(i)/(zf*.94);
    uv[2*i+1]=.5+(pos.getY(i)/top-.51)/.46;
  }
  geo.setAttribute('printUV',new T.BufferAttribute(uv,2));
  if(!campPrint.shared) {
    const tile=document.createElement('canvas');
    tile.width=tile.height=256;
    const c=tile.getContext('2d');
    c.translate(128,128);
    for(const [r,color] of [[121,'#ffe39a'],[111,'#126568']]) {
      c.fillStyle=color; c.beginPath(); c.arc(0,0,r,0,Math.PI*2); c.fill();
    }
    c.strokeStyle='#ffda87'; c.lineWidth=2; c.setLineDash([6,5]);
    c.beginPath(); c.arc(0,0,102,0,Math.PI*2); c.stroke();
    for(let i=0;i<8;i++) {
      for(const wing of [-1,1]) {
        c.fillStyle=wing<0?'#ffc04a':'#fff6d4';
        c.beginPath(); c.moveTo(0,0); c.lineTo(wing*23,22);
        c.lineTo(0,i%2?62:99); c.closePath(); c.fill();
      }
      c.rotate(Math.PI/4);
    }
    c.fillStyle='#be4c2b'; c.beginPath(); c.arc(0,0,12,0,Math.PI*2); c.fill();
    const tex=new T.CanvasTexture(tile), mat=mesh.material.clone();
    const apply=mesh.material.onBeforeCompile;
    mat.customProgramCacheKey=()=> 'camp-compass';
    mat.onBeforeCompile=sh=>{
      apply(sh);
      sh.uniforms.campInk={value:tex};
      sh.vertexShader='attribute vec2 printUV; varying vec2 vPrint;\n'+sh.vertexShader.replace(
        '#include <begin_vertex>','#include <begin_vertex>\n vPrint=printUV;');
      sh.fragmentShader='uniform sampler2D campInk; varying vec2 vPrint;\n'+sh.fragmentShader.replace(
        '#include <color_fragment>',`
          #include <color_fragment>
          vec4 ink=texture2D(campInk,vPrint);
          diffuseColor.rgb=mix(diffuseColor.rgb,ink.rgb,ink.a);
        `);
    };
    campPrint.shared=mat;
  }
  mesh.material=campPrint.shared;
}
function tentTrim(cloth,wood,sideP,hw,top,zf,nx,ny,live) {
  for(const s of [-1,1]) {
    const dir=[s*nx,ny,0];
    const panel=(a,b,h)=>sideP(s,(a-.5)*zf*2,b,h);
    for(const [lo,hi,col] of [[.016,.138,'#197778'],[.139,.158,'#ffe9a8'],[.89,.985,'#bb4935']])
      prGrid(cloth,(a,b)=>panel(a,lo+(hi-lo)*b,.019),16,2,dir,prCol(col),0);
    const edge=[];
    for(let k=0;k<=8;k++) edge.push(sideP(s,zf+.012,k/8,.026));
    craftCord(cloth,edge,.024,'#ffecad');
    // Folded door curtains flare out to their ties. A live tent hangs its own.
    if(!live)prGrid(cloth,(a,b)=>{
      const w=hw*(1-b);
      return [s*w*(.439+.315*a+.045*Math.sin(b*5)),b*top*.74,
        zf+.05+(.022*Math.sin(a*14)+.05)*Math.sin(Math.PI*b)];
    },10,6,[0,0,1],(x,y)=>new T.Color('#fff1bd').multiplyScalar(.84+.14*Math.cos(x*35)),0);
    craftBeam(wood,.12,.064,.13,s*hw*.348,top*.334,zf+.09,'#187673',s*.34);
  }
  craftBeam(wood,.13,.08,.105,0,top+.035,zf+.076,'#166567');
}
// A bowed, striped awning. The scallops end above the top row of portraits.
function craftAwning(cloth,wood,metal) {
  const palette=['#d94131','#ffedb9'];
  for(let i=0;i<9;i++) {
    const x=(i-4)*.26, paint=prCol(palette[i%2]);
    const roof=(u,v)=>[x+(u-.5)*.26,1.96-.19*v-.073*Math.sin(v*Math.PI)+
      .029*Math.sin(u*Math.PI)*Math.sin(v*Math.PI),-.25+.68*v];
    prGrid(cloth,roof,4,6,[0,1,.3],paint,i);
    const hem=(u,v)=>[x+(u-.5)*.26,1.77-v*(.067+.083*Math.sin(u*Math.PI)),
      .43+.023*Math.sin(v*Math.PI)];
    prGrid(cloth,hem,6,2,[0,0,1],paint,i);
    craftCord(cloth,Array.from({length:7},(_,k)=>hem(k/6,1)),.012,'#ffd470');
  }
  for(const s of [-1,1]) {
    craftBeam(wood,.135,1.88,.16,s*.969,.96,-.015,'#98512e');
    craftBeam(wood,.10,.46,.115,s*1.038,1.56,0,'#c98448',-s*.46);
    craftBeam(wood,.17,.22,.19,s*.969,.19,-.015,'#187878');
    for(const y of [.68,1.41]) metal.push(fac(new T.SphereGeometry(.044,7,4).scale(1,1,.5).translate(s*.966,y,.078),'#f8bc58',3060+s+y));
  }
  craftBeam(wood,2.14,.10,.16,0,.61,-.006,'#9b532c');
  craftBeam(wood,2.16,.11,.14,0,1.50,-.006,'#99532c');
  craftBeam(wood,2.38,.074,.09,0,1.945,-.24,'#975637');
}
// A shingle with a rounded exposed end and a flat hidden lap. Local +Z
// points down the roof on the positive slope, and -Z on the opposite slope.
function craftShingle(w,d,side) {
  const shape=new T.Shape(), a=w/2, b=d/2, r=Math.min(a*.84,b*.72);
  shape.moveTo(-a,b); shape.lineTo(a,b); shape.lineTo(a,-b+r);
  shape.quadraticCurveTo(a,-b,a-r,-b); shape.lineTo(-a+r,-b);
  shape.quadraticCurveTo(-a,-b,-a,-b+r); shape.closePath();
  const g=new T.ExtrudeGeometry(shape,{depth:.038,curveSegments:2,bevelEnabled:false});
  g.translate(0,0,-.019).rotateX(-Math.PI/2);
  if(side<0) g.rotateY(Math.PI);
  return g;
}
function kennelTrim(boards,metal) {
  craftBeam(boards,.43,.185,.058,0,.818,.519,'#126666');
  for(const s of [-1,1]) {
    craftBeam(boards,.91,.093,.106,s*.338,.922,.605,'#ffdea2',-s*.655);
    craftBeam(boards,.094,.59,.105,s*.47,.35,.47,'#ffe5ac');
    metal.push(fac(new T.SphereGeometry(.028,7,4).translate(s*.47,.55,.53),'#eba54b',458));
  }
  craftBeam(boards,.14,.102,1.31,0,1.203,0,'#1b5261');
  craftBeam(boards,.58,.055,.25,0,.05,.611,'#a8643d');
}
