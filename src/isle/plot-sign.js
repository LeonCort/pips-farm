// Permanent price on the timber. Only the nearby inventory readout faces the camera.
function plotPriceBoard(s) {
  const kinds = costKinds(s), canvas = document.createElement('canvas');
  const w = canvas.width = 144*kinds.length+40, h = canvas.height = 120;
  const x = canvas.getContext('2d');
  const wood = x.createLinearGradient(0,0,0,h);
  wood.addColorStop(0,'#bc854f'); wood.addColorStop(.52,'#965c34'); wood.addColorStop(1,'#774626');
  x.fillStyle = wood; x.fillRect(0,0,w,h);
  x.lineJoin = x.lineCap = 'round';
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '900 62px system-ui';
  kinds.forEach((t,i)=>{
    const a=20+i*144;
    x.save(); x.shadowColor='#f2cc97'; x.shadowOffsetY=2;
    isleIcon(x,t,a+33,60,1.34); x.restore();
    const label=String(signCost(s)[t]);
    x.strokeStyle='#4b2d1c'; x.lineWidth=7; x.strokeText(label,a+104,61,78);
    x.fillStyle='#ffeac6'; x.fillText(label,a+104,59,78);
  });
  // Grain runs through the pigment, even across the numerals.
  for(let i=0;i<110;i++){
    const y=hash(i,6)*h, a=hash(i,4)*(w+110)-110;
    x.strokeStyle=i%3?'#51270f21':'#ffdba824'; x.lineWidth=1+hash(i,8)*2;
    x.beginPath(); x.moveTo(a,y); x.quadraticCurveTo(a+58,y-8*hash(i,1),a+122,y+2); x.stroke();
  }
  for(const a of [17,w-17]) for(const y of [26,93]){
    x.fillStyle='#d89d60'; x.beginPath(); x.arc(a,y+2,6,0,7); x.fill();
    x.fillStyle='#472e21'; x.beginPath(); x.arc(a,y,6,0,7); x.fill();
  }
  const width=.34+.41*kinds.length, r=width/2;
  const edge=new T.Shape();
  edge.moveTo(-r+.026,-.197); edge.lineTo(-r,-.15); edge.lineTo(-r+.009,.04);
  edge.lineTo(-r+.04,.05); edge.lineTo(-r,.064); edge.lineTo(-r+.025,.196);
  edge.lineTo(.1,.208); edge.lineTo(r-.025,.193); edge.lineTo(r,.16);
  edge.lineTo(r-.01,-.11); edge.lineTo(r-.049,-.117); edge.lineTo(r-.008,-.13);
  edge.lineTo(r-.023,-.208); edge.closePath();
  const geo=new T.ExtrudeGeometry(edge,{depth:.07,bevelSegments:1,bevelSize:.014,bevelThickness:.014});
  const {position,uv}=geo.attributes;
  for(let i=0;i<position.count;i++){
    const u=.5+position.getX(i)/width;
    uv.setXY(i,u,position.getZ(i)>.07 ? .5+position.getY(i)/.44 : .02);
  }
  const map=new T.CanvasTexture(canvas);
  const board=new T.Mesh(geo,islandSpecial(new T.MeshStandardMaterial({map,roughness:.96,metalness:0}),'boards'));
  board.castShadow=board.receiveShadow=true;
  board.position.set(0,.99,.123); board.rotation.set(-.4,0,.035*Math.sin(s.x+s.z));
  s.g.add(board); return board;
}

function plotStatusKey(s) {
  return costKinds(s).map(t=>Math.min(signCost(s)[t],paidN(s,t)+haveN(t))).join(',');
}

function plotStatus(s) {
  const kinds=costKinds(s);
  if(!s.cv2){
    s.cv2=document.createElement('canvas'); s.cv2.width=144*kinds.length+32; s.cv2.height=102;
    s.tex2=new T.CanvasTexture(s.cv2); s.sm.material.map=s.tex2;
    s.sm.material.depthTest=false; s.sm.renderOrder=990; s.sm.material.needsUpdate=true;
    s.sm.scale.set(.46*s.cv2.width/102,.46,1);
  }
  const x=s.cv2.getContext('2d'), w=s.cv2.width;
  x.clearRect(0,0,w,102);
  const glass=x.createLinearGradient(0,6,0,88);
  glass.addColorStop(0,'#fff2cce0'); glass.addColorStop(1,'#ffcf98bc');
  x.beginPath(); x.roundRect(5,6,w-10,82,39);
  x.fillStyle=glass; x.fill(); x.strokeStyle='#fff5de'; x.lineWidth=3; x.stroke();
  x.beginPath(); x.moveTo(w/2-12,88); x.lineTo(w/2,100); x.lineTo(w/2+12,88);
  x.fillStyle='#ffedcd'; x.fill();
  kinds.forEach((t,i)=>{
    const a=16+i*144, total=signCost(s)[t], available=paidN(s,t)+haveN(t);
    isleIcon(x,t,a+33,47,1.23);
    x.textAlign='center'; x.textBaseline='middle';
    x.font=available>=total?'900 57px system-ui':'800 42px system-ui';
    x.fillStyle=available>=total?'#235e30':'#542917';
    x.fillText(available>=total?'✓':available+'/'+total,a+104,47,78);
  });
  s.tex2.needsUpdate=true; s.smKey=plotStatusKey(s);
}

function disposePlotSign(s) {
  if(!s.board) return;
  s.board.geometry.dispose(); s.board.material.map.dispose(); s.board.material.dispose();
  if(s.tex2) s.tex2.dispose();
  if(s.tex) s.tex.dispose();
  s.sm.material.dispose(); s.sp.material.dispose();
}
