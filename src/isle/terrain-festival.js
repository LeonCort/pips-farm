// Leon's four First Morning fairs. The stage stays inside the existing tent
// footprint. Only the cloth and the two baskets change when the season turns.
function morningFestival(){
  const q=new URLSearchParams(location.search);
  return q.get('festival')!=='previous'&&q.get('heights')!=='previous';
}
const fairDays={
  spring:['#ee7289','#fff1cb',['00100','10101','01110','00100','01010']],
  summer:['#ffaf26','#fffbd7',['10101','01110','11011','01110','10101']],
  autumn:['#cd4923','#ffcc57',['00100','01110','11111','01110','00100']],
  winter:['#197792','#fffcec',['10101','01110','11111','01110','10101']]
};
function fairStage(plan,craft,house){
  const deck=craft(add=>{
    add(box(4.96,.21,3.04).translate(0,-.17,0),'#724335','boards');
    for(let i=-5;i<=5;i++)
      add(box(.451,.09,3.14).translate(i*.454,-.045,0),i%2?'#cd8343':'#e79c54','wood');
    for(const s of [-1,1]){
      add(box(.22,.26,.18).translate(s*2.26,-.14,1.52),'#995937','boards');
      add(cyl(.046,.046,.026,8).rotateX(1.57).translate(s*2.26,-.11,1.62),'#ffbd50','brass');
    }
    if(plan.office){
      add(box(1.84,.13,.48).translate(0,-.19,1.78),'#b57242','wood');
      add(box(1.3,.02,.46).translate(0,-.115,1.78),'#bb5d40','cloth');
    }
  });
  house.position.y+=.24;house.add(deck);
  const fairs={};
  plan.setFair=s=>{
    if(!fairs[s]){
      const [dye,thread,pattern]=fairDays[s];
      fairs[s]=craft((add,oval,limb)=>{
        for(const side of [-1,1]){
          const x=side*1.83;
          add(box(.54,.77,.045).translate(x,1.55,1.667),dye,'cloth');
          for(let j=-2;j<=2;j++)add(box(.098,.09-.025*Math.abs(j),.046).translate(x+j*.105,1.15,1.667),thread,'cloth');
          pattern.forEach((row,i)=>{
            for(let j=0;j<5;j++)if(row[j]==='1')add(box(.078,.078,.018).translate(x+(j-2)*.078,1.55+(2-i)*.078,1.7),thread,'cloth');
          });
          const u=side*2.22;
          add(cyl(.237,.18,.37,9).translate(u,.19,1.29),'#b56638','boards');
          for(const y of [.09,.324])add(cyl(.19+y*.17,.19+y*.17,.049,9).translate(u,y,1.29),'#ffe2a1','rope');
          for(let i=-1;i<=1;i++){
            const a=u+i*.145,h=i?.48:.64;
            if(s==='autumn'){
              for(let j=0;j<5;j++)oval(a+.06*Math.cos(j*1.257),h,1.32+.06*Math.sin(j*1.257),.086,.12,.086,j%2?'#ff8b21':'#e35215','petal');
              add(cyl(.022,.035,.1,5).translate(a,h+.13,1.32),'#50623b','wood');
            }else if(s==='winter'){
              add(cyl(.109,.17,.41,7).translate(a,h,1.32),'#176551','leaf');
              add(cyl(.018,.138,.26,7).translate(a,h+.214,1.32),'#e1faff','petal');
              oval(a,h,1.46,.065,.072,.062,'#e93136','petal');
            }else{
              limb(new T.Vector3(u,.3,1.3),new T.Vector3(a,h,1.44),.033,.02,'#458444','leaf');
              for(let j=0;j<5;j++)oval(a+.084*Math.sin(j*1.257),h+.084*Math.cos(j*1.257),1.44,.069,.074,.05,i?dye:thread,'petal');
              oval(a,h,1.485,.064,.064,.055,s==='spring'?'#ffb22b':'#9c4920','petal');
            }
          }
        }
      });
      house.add(fairs[s]);
    }
    for(const key in fairs)fairs[key].visible=key===s;
  };
  plan.setFair(season);
}

// Bake the small cut stitches once. Mipmaps dissolve them before they shimmer.
function fairGrain(){
  if(fairGrain.map)return fairGrain.map;
  const canvas=document.createElement('canvas');canvas.width=canvas.height=128;
  const c=canvas.getContext('2d');c.fillStyle='#808080';c.fillRect(0,0,128,128);
  for(let i=0;i<670;i++){
    const x=Math.floor(hash(i,302)*128),y=Math.floor(hash(i,412)*128);
    c.fillStyle=['#a39680','#626976','#878f88','#b1a792'][i%4];
    c.fillRect(x,y,1+i%3,1);
    if(i%5===0)c.fillRect(x+1,y+1,2,1);
  }
  const map=new T.CanvasTexture(canvas);map.wrapS=map.wrapT=T.RepeatWrapping;
  return fairGrain.map=map;
}
function fairWeave(c,wide){
  c.save();
  for(let y=0;y<1024;y+=64)for(let x=0;x<1024;x+=64){
    c.fillStyle=(x+y)%128?'#763c2911':'#fff8c915';c.fillRect(x,y,64,64);
    c.fillStyle='#ffeabe55';c.fillRect(x+24,y+31,16,3);c.fillRect(x+31,y+24,3,16);
  }
  c.translate(512,512);
  for(let k=0;k<4;k++){
    c.rotate(Math.PI/2);
    c.fillStyle='#48283655';c.fillRect(-456,-459,912,46);
    for(let x=-432;x<440;x+=48)for(let i=-2;i<=2;i++){
      c.fillStyle=i?'#fff5cecc':'#ffe6b4aa';
      c.fillRect(x+i*8,-438+(Math.abs(i)-1)*8,8,8);
    }
    if(wide)for(let x=-352;x<=352;x+=64){
      c.fillStyle='#ffedb2c0';c.fillRect(x-9,-385,18,6);c.fillRect(x-3,-391,6,18);
    }
  }
  c.restore();
}

// A single atlas for the stone apron, with a worn central lane and two
// stitched bands. Leave soil between the outside stones and the meadow.
function fairCourt(plan,place){
  const [x,z]=plan.host,canvas=document.createElement('canvas');
  canvas.width=canvas.height=gfxLow?512:1024;
  const c=canvas.getContext('2d'),map=new T.CanvasTexture(canvas);
  c.scale(canvas.width/1024,canvas.height/1024);
  map.anisotropy=gfxLow?1:4;
  const mat=islandTint('stone',{map,alphaTest:.45});
  mat.defines={...mat.defines,PIPS_SWEPT_GROUND:1};
  // Subdivide to follow the same world curvature as the terrain below.
  const floor=place(new T.Mesh(new T.PlaneGeometry(12,6,30,15).rotateX(-Math.PI/2),mat),[x,z+.85]);
  floor.position.y+=.012;floor.receiveShadow=true;floor.name='Fair paving';
  // Bevels, chips and joints are painted once per season, never per frame.
  function stone(u,v,w,h,dye,seed){
    const r=4+hash(seed,12)*4;
    c.beginPath();c.moveTo(u+r,v);c.lineTo(u+w-r,v+1);c.lineTo(u+w,v+r);
    c.lineTo(u+w-1,v+h-r);c.lineTo(u+w-r,v+h);c.lineTo(u+r,v+h-1);
    c.lineTo(u,v+h-r);c.lineTo(u+1,v+r);c.closePath();
    c.fillStyle=dye;c.fill();
    c.lineWidth=2;c.strokeStyle='#713b294a';c.stroke();
    c.fillStyle='#ffefb566';c.fillRect(u+r,v+3,w-2*r,3);
    for(let i=0;i<18;i++){
      c.fillStyle=i%2?'#77382519':'#fff4c322';
      c.fillRect(u+6+hash(i,seed+7)*(w-16),v+7+hash(seed,i)*(h-16),2+i%6,3+i%3);
    }
  }
  let current;
  plan.pave=s=>{
    if(current===s)return;
    current=s;
    const [dye,thread,pattern]=fairDays[s];
    c.clearRect(0,0,1024,1024);
    for(let row=0;row<10;row++){
      const y=86+row*85;
      for(let j=-6;j<=6;j++){
        const seed=17*row+j+6,u=512+82*j+(row%2?41:0);
        if(Math.abs(u-512)>440||row>7&&Math.abs(u-512)>385||row===9&&Math.abs(u-512)>295)continue;
        const path=Math.abs(u-512)<110,edge=row===8||Math.abs(u-512)>375;
        if(!path&&!edge&&Math.abs(u-512)>310&&hash(seed,32)<.23)continue;
        const palette=path?['#e3ac72','#e9b77d','#dd9e65']:edge?['#ba794c','#c68c5d','#cc9165']:['#cd9059','#d69c66','#d6995e'];
        stone(u-39,y+hash(seed,81)*4,80,81,palette[seed%3],seed);
        if(edge&&!path){
          c.fillStyle='#fff0c399';c.fillRect(u-19,y+40,38,6);
        }
      }
    }
    for(const side of [-1,1]){
      const a=512+side*208;
      // Small paired inlays echo the hanging standards without indicating
      // an extra destination between the player and the mayor.
      pattern.forEach((row,i)=>{
        for(let j=0;j<5;j++)if(row[j]==='1'){
          c.fillStyle=i===2&&j===2?thread:dye;
          // Small set tiles with cut corners.
          const l=a+13*(j-2)-6,m=620+i*26;
          c.beginPath();c.moveTo(l+3,m);c.lineTo(l+9,m);c.lineTo(l+12,m+5);c.lineTo(l+12,m+19);c.lineTo(l+9,m+24);c.lineTo(l+3,m+24);c.lineTo(l,m+19);c.lineTo(l,m+5);c.closePath();c.fill();
        }
      });
      for(let j=0;j<58;j++){
        const u=512+side*(120+hash(j,41+side)*291),v=800+hash(j,76)*148-75*Math.sin(j*.33);
        // Fallen petals, each turned its own way.
        c.save();c.translate(u+4,v+2);c.rotate(hash(j,19)*6.28);c.fillStyle=j%3?dye:thread;
        for(const q of [-.42,.42]){c.beginPath();c.ellipse(4,q*7,7,3.6,q,0,6.29);c.fill();}
        c.restore();
      }
    }
    map.needsUpdate=true;
    arrived=false;t=2;
    if(shower)shower.visible=false;
  };
  let arrived=false,t=2;
  const pose=new T.Object3D(),a=new T.Color(),b=new T.Color();
  const shower=!reduced&&!gfxLow?place(new T.InstancedMesh(new T.PlaneGeometry(.105,.077),
    new T.MeshBasicMaterial({side:T.DoubleSide}),32),[x,z]):null;
  if(shower){shower.visible=false;shower.frustumCulled=false;}
  plan.welcomeFair=(dt,p)=>{
    if(islandCoats){
      const wetness=islandFilm.value.x,profile=islandProfiles.stone;
      mat.roughness=profile.rough-wetness*profile.gloss;
      mat.color.setScalar(1-wetness*profile.absorb);
    }
    if(!shower)return;
    if(!arrived&&Math.hypot(p.x-x,p.z-z)<5.4){
      arrived=true;t=0;
      const [dye,thread]=fairDays[current];
      a.set(dye);b.set(thread);
      for(let i=0;i<shower.count;i++)shower.setColorAt(i,i%3?a:b);
      shower.instanceColor.needsUpdate=true;
    }
    if(t>=1.6)return;
    t+=dt;
    shower.visible=t<1.6;
    for(let i=0;i<shower.count;i++){
      const f=clamp((t-.24*hash(i,17))/1.34,0,1),side=i%2?1:-1;
      pose.position.set(side*(2.18+f*(hash(i,48)*3.2-1.22)),.73*(1-f)+(4.3+hash(i,6)*3)*f*(1-f),-1.5+f*(1+4*hash(i,34)));
      pose.rotation.set(f*9+i,i+f*5,side*7*f);
      pose.scale.setScalar(smooth(0,.1,f)*(1-smooth(.74,1,f)));
      pose.updateMatrix();shower.setMatrixAt(i,pose.matrix);
    }
    shower.instanceMatrix.needsUpdate=true;
  };
  plan.pave(season);
}
