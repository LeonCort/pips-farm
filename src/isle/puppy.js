// Leon's Blender puppy. Keep the existing companion rig and all its item sockets.
if(new URLSearchParams(location.search).get('dog')!=='previous'){
  // Two portrait frames as on the residents. Project onto the sculpted muzzle
  // and forehead. Everything else samples white to retain its painted colour.
  let portrait;
  function paintPortrait(){
    const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=512;
    const c=canvas.getContext('2d');
    c.fillStyle='#fff';c.fillRect(0,0,1024,512);
    function oval(x,y,w,h,col,angle=0){
      c.fillStyle=col;c.beginPath();c.ellipse(x,y,w,h,angle,0,Math.PI*2);c.fill();
    }
    function curve(col,width,...p){
      c.strokeStyle=col;c.lineWidth=width;c.lineCap='round';c.beginPath();c.moveTo(p[0],p[1]);
      c.bezierCurveTo(...p.slice(2));c.stroke();
    }
    for(let i=0;i<2;i++){
      c.save();c.translate(256+512*i,256);
      c.fillStyle='#ce803e';c.fillRect(-220,-220,440,440);
      c.fillStyle='#fff0d3';c.beginPath();c.moveTo(-3,-155);
      c.bezierCurveTo(-46,-151,-20,-52,-27,34);c.lineTo(27,34);
      c.bezierCurveTo(20,-52,46,-151,3,-155);c.fill();
      oval(0,83,115,74,'#fff0d3');
      for(const s of [-1,1]){
        oval(121*s,30,20,10,'#e68860');
        curve('#73371f',12,53*s,-80,64*s,-89,79*s,-91,98*s,-75);
        if(i){curve('#411f1d',8,44*s,-13,62*s,-32,84*s,-32,105*s,-13);continue;}
        oval(s*75,-17,35,36,'#532422');
        oval(s*75,-14,32,33,'#fff9ec');
        oval(s*71,-13,27,30,'#7b4026');
        oval(s*70,-16,22,25,'#28171a');
        oval(s*70-8,-28,7,7,'#fff');
        oval(s*70+9,-6,3,3,'#ffdea6');
      }
      c.fillStyle='#4b2023';c.beginPath();c.moveTo(-78,59);
      c.bezierCurveTo(-36,89,36,89,78,59);c.bezierCurveTo(40,132,-40,132,-78,59);c.fill();
      oval(0,104,34,19,'#eb7471');
      curve('#ae4546',3,0,92,0,94,1,99,0,103);
      for(const s of [-1,1]){
        curve('#562c20',5,0,64,17*s,81,56*s,86,78*s,57);
        for(const [x,y] of [[43,48],[54,41],[57,53]])oval(s*x,y,2,2,'#b4845d');
      }
      curve('#562c20',4,0,38,0,47,0,55,0,64);
      c.fillStyle='#40211e';c.beginPath();c.moveTo(0,42);
      c.bezierCurveTo(-29,42,-55,-3,0,-3);c.bezierCurveTo(55,-3,29,42,0,42);c.fill();
      oval(-9,6,12,4,'#926354',-.12);
      c.restore();
    }
    return new T.CanvasTexture(canvas);
  }
  function mapPortrait(m,count){
    const g=m.geometry,p=g.attributes.position,uv=new Float32Array(p.count*2);
    // p2Merge expands the triangles. Keep each rear triangle entirely on plain fur.
    for(let i=0;i<count;i++){
      const k=i-i%3;
      if(p.getZ(k)+p.getZ(k+1)+p.getZ(k+2)<0){
        uv[2*i]=.43;uv[2*i+1]=.5;continue;
      }
      uv[2*i]=.25+p.getX(i)*1000/(1024*1.085);
      uv[2*i+1]=.5+(p.getY(i)-.007)*1000/(512*1.07);
    }
    g.setAttribute('uv',new T.BufferAttribute(uv,2));
    if(!portrait){
      const base=m.material;
      portrait=base.clone();portrait.onBeforeCompile=base.onBeforeCompile;
      portrait.customProgramCacheKey=()=>base.customProgramCacheKey()+'-puppy';
      portrait.map=paintPortrait();
    }
    m.material=portrait;
    m.onBeforeRender=()=>{portrait.map.offset.x=DOG2.d.asleep||(!reduced&&morningBlink(time+1.17)<.48)?.5:0;};
  }
  const previous=companionArt, oldProfile=new URLSearchParams(location.search).get('muzzle')==='previous';
  companionArt=function(d,meshes){
    if(d!==DOG2.d)return previous(d,meshes);
    const groups={body:[],head:[],tail:[],front:[],hind:[]},cream=new T.Color('#fff3db');
    for(const [part,coat,hex,name,points,index] of puppyData){
      const g=new T.BufferGeometry();
      const prior=oldProfile&&name==='Mask';
      g.setAttribute('position',new T.Float32BufferAttribute(prior?puppyPreviousMask[0]:points,3));
      g.scale(.0005,.0005,.0005);g.setIndex(prior?puppyPreviousMask[1]:index);g.computeVertexNormals();
      p2Paint(g,(x,y,z,c)=>{
        c.set('#'+hex);
        if(name==='Mask')c.set('#fff');
        if(name==='Saddle')c.lerp(cream,Math.max(1-p2S(.23,.29,y),p2S(.164,.25,z)*(1-p2S(.38,.47,y))));
        if(name==='Socks')c.lerp(cream,1-p2S(-.238,-.199,y));
        if(name==='Plume')c.lerp(cream,p2S(.105,.149,y));
      });
      g.userData.coat=coat;groups[part].push(g);
    }
    const add=(pivot,list)=>{const m=p2Mesh(pivot,list,0);m.castShadow=pivot===d.body||pivot===d.head;if(pivot===d.head)mapPortrait(m,list[0].index.count);meshes.push(m);};
    add(d.body,groups.body);add(d.head,groups.head);add(d.tail,groups.tail);
    // Ease the upper leg normals toward the barrel while retaining the moving joints.
    d.legs.forEach(l=>{
      const front=l.position.z>0,leg=(front?groups.front:groups.hind)[0].clone();
      const p=leg.attributes.position,n=leg.attributes.normal,v=new T.Vector3(),out=new T.Vector3();
      for(let i=0;i<p.count;i++){
        v.fromBufferAttribute(n,i);
        out.set(p.getX(i)+l.position.x,p.getY(i)-.06,(p.getZ(i)+l.position.z)*.32).normalize();
        v.lerp(out,.8*p2S(-.096,.04,p.getY(i))).normalize();
        n.setXYZ(i,v.x,v.y,v.z);
      }
      leg.translate(0,0,front?-.014:.016);add(l,[leg]);
    });
  };
  dog2Build();
}
