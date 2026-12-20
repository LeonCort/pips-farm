// Leon's First Morning wardrobe. Each collectible has a fixed fabric and trim.
// IDs are stable for future shop grants.
const closetTypes={
  top:['Tröjor','T-shirt','Sjömanströja','Huvtröja'],
  blouse:['Blusar','Peter Pan-krage','Rosettblus','Tunika'],
  coat:['Jackor','Kofta','Regnrock','Dunjacka'],
  legs:['Byxor och kjolar','Jeans','Veckad kjol','Klockkjol'],
  shoes:['Skor','Gympaskor','Kängor','Gummistövlar'],
  hat:['Hattar','Solhatt','Keps','Basker'],
  specs:['Glasögon','Runda','Fyrkantiga','Kattögon']
};
// Each shelf offers three different silhouettes. Later the shop can grant
// individual IDs without changing a player's saved outfit or the tailoring.
const closetFabric={
  top:['d75b45','236caa','ea9827','298577','ab4775'],
  blouse:['7183c6','d26783','579d9a','8660b7','cc4760'],
  coat:['386792','d08a31','984f41','188572','407d49'],
  legs:['395782','81455e','34455b','36767d','a44362'],
  shoes:['c84445','336193','674338','773e87','d88416'],
  hat:['ecab43','b5404a','427579','683f80','287554'],
  specs:['35243a','a2383d','195981','8e4b26','73539a']
};
const closetCatalog=Object.keys(closetTypes).flatMap(type=>Array.from({length:15},(_,i)=>{
  const cut=Math.floor(i/5),print=i%5,shelf=(print+cut*2)%5;
  return {id:type+'-'+cut+'-'+print,type,cut,print,shelf,color:'#'+closetFabric[type][(print+cut)%5]};
}));
// The original knit lives on the rig and has no print sheet.
const closetBeanie={type:'hat',id:'hat-3-0',cut:3,print:0};
function closetRead(data){
  const clothes={};
  for(const item of closetCatalog)if(data?.[item.type]?.id===item.id)clothes[item.type]={id:item.id};
  if(data?.hat?.id===closetBeanie.id)clothes.hat={id:closetBeanie.id};
  if(clothes.blouse)delete clothes.top;
  return clothes;
}
function closetItem(look,type){
  const value=look.clothes[type];
  if(type==='hat'&&value?.id===closetBeanie.id)return closetBeanie;
  return value&&closetCatalog.find(x=>x.type===type&&x.id===value.id);
}
function closetSelect(look,type,item){
  const clothes=look.clothes;
  if(!item)delete clothes[type];
  else{
    clothes[type]={id:item.id};
    if(type==='top'||type==='blouse'){
      delete clothes[type==='top'?'blouse':'top'];
      if(closetItem(look,'coat')?.cut===2)delete clothes.coat;
    }
  }
}
function closetCloth(ctx,item,x,y,w,h,size){
  ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();
  ctx.fillStyle=item.color;ctx.fillRect(x,y,w,h);
  ctx.fillStyle='#fffbda';ctx.globalAlpha=.48;
  const unit=size/2;
  if(item.print===1||item.print===2){
    if(item.print===2)ctx.globalAlpha=.28;
    for(let i=0;i<h;i+=size)ctx.fillRect(x,y+i,w,size*.34);
    if(item.print===2)for(let i=0;i<w;i+=size)ctx.fillRect(x+i,y,size*.34,h);
  }else if(item.print){
    ctx.globalAlpha=.9;
    for(let j=0;j<h/size;j++)for(let i=0;i<w/size;i++){
      const u=x+(i+(j%2?.8:.3))*size,v=y+(j+.5)*size;
      if(item.print===4){
        for(let k=0;k<5;k++){
          const a=k*1.257;
          ctx.beginPath();ctx.arc(u+Math.cos(a)*unit*.35,v+Math.sin(a)*unit*.35,unit*.24,0,7);ctx.fill();
        }
        ctx.save();ctx.fillStyle='#ffbe36';ctx.beginPath();ctx.arc(u,v,unit*.22,0,7);ctx.fill();ctx.restore();
      }else{ctx.beginPath();ctx.arc(u,v,unit*.24,0,7);ctx.fill();}
    }
  }
  ctx.restore();
}
// The Blender atlas has the body above the sleeves. The trouser and boot
// occupy a single continuous surface below the knee (see tools/pip.py).
function closetPaint(ctx,kind,item,under,skin){
  const cream='#fff2cf',ink='#303046',gold='#ffd164',shade='#31223652';
  function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(x,y,w,h);}
  function dot(x,y,r,c){ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fill();}
  function path(points,c){
    ctx.fillStyle=c;ctx.beginPath();
    for(const [x,y] of points)ctx.lineTo(x,y);
    ctx.closePath();ctx.fill();
  }
  const cloth=(x,y,w,h,s=38)=>closetCloth(ctx,item,x,y,w,h,s);
  const cut=item.cut;
  if(kind==='legs'){
    if(cut){
      rect(0,0,512,383,'#38415a');
      rect(0,337,512,32,cream);
      rect(0,342,512,6,item.color);
      return;
    }
    if(item.print===1||item.print===3){
      // Corduroy and reinforced work trousers.
      rect(0,0,512,372,item.color);
      for(let x=0;x<512;x+=item.print===1?10:4)rect(x,0,3,372,'#fff5cd35');
      if(item.print===3){
        // Both legs share a UV island. Put reinforced patches at the
        // centre of each knee so neither side gets an inside pocket.
        path([[196,175],[316,175],[316,258],[299,273],[213,273],[196,258]],shade);
        for(let x=206;x<311;x+=13){
          rect(x,183,7,3,cream);rect(x,259,7,3,cream);
        }
        for(const x of [205,304])for(let y=192;y<258;y+=13)rect(x,y,3,7,cream);
      }
    }else cloth(0,0,512,372,56);
    rect(0,300,512,70,shade);
    for(const x of [128,384]){rect(x,0,6,340,shade);for(let y=0;y<330;y+=12)rect(x+7,y,2,6,cream);}
  }else if(kind==='shoes'){
    const top=[386,359,294][cut];
    if(cut===0)rect(0,356,512,36,cream);
    const accent=[ink,'#ca513a','#fdaf3f','#459f9b','#f48564'][item.print];
    if(item.print===4)cloth(0,top,512,512-top,46);
    else{
      rect(0,top,512,512-top,item.color);
      if(!cut){
        path([[0,top],[116,top],[204,473],[0,473]],accent);
        path([[512,top],[396,top],[308,473],[512,473]],accent);
        rect(0,458,512,10,ink);
      }else if(cut===1){
        rect(0,top,512,29,accent);
        for(let x=0;x<512;x+=12)dot(x,top+11,10,cream);
        rect(0,451,512,26,shade);
        for(let x=0;x<512;x+=11)rect(x,467,6,3,cream);
      }else{
        rect(0,top,512,33,accent);rect(0,461,512,20,accent);
        rect(0,334,512,5,cream);
      }
    }
    rect(0,top,512,10,cut===2?gold:cream);
    rect(0,479,512,33,cut===1?ink:cream);rect(0,495,512,5,shade);
    if(cut===0){
      path([[164,484],[176,457],[213,447],[299,447],[336,457],[348,484]],cream);
      for(const x of [38,352])path([[x,412],[x+49,419],[x+120,399],[x+106,416],[x+50,431]],cream);
    }
    if(cut!==2)for(let y=top+20;y<443;y+=21){
      for(const x of [226,286])dot(x,y,7,ink);
      rect(226,y-4,61,8,cream);
    }
    else for(const x of [128,384]){
      dot(x,348,24,cream);dot(x,348,16,gold);
    }
  }else{
    cloth(0,0,512,512);
    const blouse=item.type==='blouse',coat=item.type==='coat';
    if(coat&&!cut){
      for(let x=0;x<512;x+=6){rect(x,0,2,512,'#25142218');rect(x+2,0,2,512,'#fff3c526');}
    }
    const cuff=!coat&&!blouse&&!cut?372:473;
    if(cuff===372)rect(0,cuff,512,512-cuff,skin);
    rect(0,cuff-16,512,16,cream);
    rect(0,228,512,19,shade);rect(0,231,512,5,cream);
    for(let i=0;i<512;i+=10){
      rect(i,222,6,2,'#fff6d994');rect(i,cuff-21,6,2,'#fff6d994');
    }
    if(coat){
      if(cut<2){
        if(under){
          ctx.save();ctx.beginPath();ctx.rect(218,0,76,250);ctx.clip();
          closetPaint(ctx,'body',under,null,skin);ctx.restore();
        }else rect(218,0,76,250,cream);
        for(const x of [209,292])rect(x,0,11,248,cream);
      }else{
        for(let i=68;i<221;i+=50){rect(0,i,512,6,shade);rect(0,i+6,512,3,'#ffffff60');}
        rect(250,0,12,242,ink);
      }
      for(const x of [153,314]){
        rect(x,149,45,57,shade);rect(x,148,45,8,cream);dot(x+22,167,5,gold);
      }
      for(let y=88;y<235;y+=38)dot(cut<2?214:256,y,5,gold);
      if(cut===1){
        rect(0,210,209,12,gold);rect(303,210,209,12,gold);
        path([[163,0],[208,0],[216,94],[180,61]],shade);
        path([[349,0],[304,0],[296,94],[332,61]],shade);
        rect(0,424,512,10,gold);
      }
    }else if(blouse){
      rect(253,0,6,228,shade);
      for(let y=108;y<219;y+=31)dot(256,y,6,cream);
      if(cut===0){dot(230,56,26,shade);dot(282,56,26,shade);}
      if(cut===1)dot(256,71,14,shade);
      if(cut===2)for(let x=0;x<525;x+=20)dot(x,228,12,cream);
    }else if(cut===1){
      path([[155,0],[256,110],[357,0]],cream);path([[180,0],[256,80],[332,0]],ink);
      path([[235,91],[277,91],[268,117],[279,149],[256,139],[233,149],[244,117]],ink);
      path([[240,94],[272,94],[264,117],[273,142],[256,134],[239,142],[248,117]],'#ef5441');
      rect(246,108,20,7,gold);
    }else if(cut===2){
      path([[213,147],[299,147],[315,210],[197,210]],item.color);
      path([[207,143],[305,143],[317,213],[195,213]],'#33283e35');
      for(const x of [209,303])for(let i=0;i<6;i++)rect(x+(x<256?-1:1)*i*2,153+9*i,2,5,cream);
      for(const x of [235,277]){rect(x,55,5,58,cream);dot(x+2,112,5,gold);}
    }else{
      // Sunrise applique with a scalloped embroidered sea.
      dot(256,123,38,cream);dot(256,116,22,gold);
      for(let j=0;j<2;j++)for(let i=-2;i<=2;i++)dot(256+i*13,132+j*10+Math.abs(i)*2,9,j?'#317381':'#61b9b8');
    }
  }
}
// Accessory geometry is generated only when a choice changes. Merge the
// frames and bridge so a pair of glasses costs one draw.
function closetAccessory(type,item,parent){
  const parts=[],uv=[],cut=item.cut,hat=type==='hat';
  const fabric=document.createElement('canvas');fabric.width=fabric.height=256;
  const ctx=fabric.getContext('2d');
  closetCloth(ctx,item,0,0,256,224,32);
  ctx.fillStyle='#ffedc5';ctx.fillRect(0,224,256,16);
  ctx.fillStyle='#efaa39';ctx.fillRect(0,240,256,16);
  const map=new T.CanvasTexture(fabric);map.wrapS=T.RepeatWrapping;
  if(hat&&cut!==1){
    ctx.fillStyle='#ffe9ad38';
    for(let i=0;i<224;i+=4)ctx.fillRect(0,i,256,1);
    ctx.fillStyle='#44303724';
    for(let i=0;i<256;i+=5)ctx.fillRect(i,0,1,224);
  }
  function add(geo,trim=0,crown=false){
    const g=geo.index?geo.toNonIndexed():geo,t=g.attributes.uv;
    for(let i=0;i<t.count;i++){
      const u=t.getX(i),v=t.getY(i);
      if(trim)uv.push(.5,trim===1?.094:.031);
      else if(crown&&item.print===1){
        uv.push(u,.16+Math.min(.8,(g.attributes.position.getY(i)-.21)*2.65));
      }else if(crown&&g.attributes.position.getY(3*Math.floor(i/3))>[.405,.352,.355][cut]){
        const p=g.attributes.position;
        uv.push(.5+p.getX(i)*1.45,.56+p.getZ(i)*1.22);
      }else if(hat)uv.push(u*2,.14+.84*v);
      else uv.push(u,.47+.065*v);
    }
    parts.push(g);
  }
  // Loft the crown, turned brim and folded band together. Offset the crown
  // on the beret, and let the sunhat ripple over the temples.
  if(hat){
    function loft(rings,trim=0){
      const g=new T.LatheGeometry(rings.map(([r,y])=>new T.Vector2(r,y)),48),p=g.attributes.position;
      for(let i=0;i<p.count;i++){
        const x=p.getX(i),z=p.getZ(i),y=p.getY(i),a=Math.atan2(x,z);
        const rise=Math.max(0,y-.26),wave=Math.max(0,Math.hypot(x,z)-.302)*.23;
        p.setXYZ(i,x+(cut===2?rise*.35:0),y+(cut===2?-x*.105:cut===0?wave*Math.sin(3*a+.6):0),z*.986);
      }
      g.computeVertexNormals();g.rotateY(Math.PI);add(g,trim,true);
    }
    if(!cut){
      loft([[.27,.262],[.335,.26],[.395,.246],[.438,.249],[.449,.26],[.444,.271],[.408,.27],[.359,.277],[.317,.299],[.305,.318],[.302,.355],[.293,.389],[.277,.418],[.25,.44],[.21,.454],[.14,.46],[0,.465]]);
      loft([[.315,.297],[.319,.303],[.309,.344],[.302,.349]],1);
      loft([[.438,.249],[.45,.257],[.45,.264],[.444,.272]],1);
    }else if(cut===1){
      loft([[.296,.24],[.323,.25],[.325,.286],[.316,.337],[.301,.368],[.269,.399],[.211,.429],[.129,.446],[0,.453]]);
      // A rolled, two-layer visor with a shallow arched front lip.
      const bill=new T.PlaneGeometry(2,1,32,8),p=bill.attributes.position;
      for(let i=0;i<p.count;i++){
        const x=p.getX(i),j=Math.round((.5-p.getY(i))*8);
        const t=[0,.34,.7,.98,1,.97,.7,.34,0][j];
        p.setXYZ(i,.292*x,.294-.05*x*x-.06*t-[0,0,0,.002,.01,.019,.021,.022,.022][j],
          .117+(.177+.186*t)*Math.sqrt(1-x*x));
      }
      bill.computeVertexNormals();add(bill,1);
      const top=bill.clone();top.setIndex(Array.from(bill.index.array.slice(0,32*6*3)));
      top.translate(0,.002,0);add(top);
      loft([[.02,.448],[.029,.457],[.023,.469],[0,.472]],1);
    }else{
      loft([[.277,.234],[.318,.256],[.353,.292],[.364,.33],[.346,.374],[.294,.405],[.241,.427],[.166,.44],[.08,.451],[.024,.454],[.021,.479],[.014,.493],[0,.494]]);
      loft([[.28,.226],[.305,.231],[.318,.26],[.317,.27]],1);
    }
    // Small enamel daisy pinned to the band.
    const x=cut===1?0:.18,y=cut===1?.346:cut===2?.301:.326,z=cut===2?.28:cut===1?.315:.258;
    if(cut===1){
      add(new T.SphereGeometry(1,16,8).scale(.049,.046,.015).rotateX(-.32).translate(0,.351,.31),1);
    }
    if(!cut)for(let i=0;i<6;i++){
      const a=i*Math.PI/3,dx=.031*Math.cos(a);
      add(new T.SphereGeometry(1,8,6).scale(.025,.018,.012).rotateZ(a).translate(x+dx,y+.031*Math.sin(a),z-(cut===1?0:dx*.55)),1);
    }
    if(cut!==2)add(new T.SphereGeometry(.023,10,6).translate(x,y,z+.012),2);
  }else{
    for(const s of [-1,1]){
      const points=[];
      for(let j=0;j<40;j++){
        const a=j*Math.PI/20,c=Math.cos(a),b=Math.sin(a);
        const shape=v=>cut===1?Math.sign(v)*Math.pow(Math.abs(v),.57):v;
        const wing=cut===2?Math.max(0,c*.83+b*.56)**6:0;
        const x=.116+.089*shape(c)+.028*wing;
        points.push(new T.Vector3(s*x,.095+(cut===2?.069:.082)*shape(b)+.048*wing,.269-.55*x*x));
      }
      const tube=(pts,n,r,closed=false)=>new T.TubeGeometry(new T.CatmullRomCurve3(pts,closed),n,r,6,closed);
      const rim=tube(points,40,.011,true);
      // The lower half is polished metal on the two-tone frames.
      if(item.print===1||item.print===3){
        const t=rim.attributes.uv;
        for(let i=0;i<t.count;i++)t.setY(i,t.getX(i)>.5?0:1);
      }
      add(rim);
      add(tube([[.201,.119,.248],[.222,.125,.212],[.256,.121,.07],[.272,.088,-.01]].map(([x,y,z])=>new T.Vector3(s*x,y,z)),12,.009),item.print===4?2:0);
      add(new T.SphereGeometry(.014,8,5).translate(s*.204,.122,.248),2);
    }
    add(new T.TorusGeometry(.028,.009,6,12,Math.PI).translate(0,.096,.269),item.print===2?2:0);
    ctx.fillStyle=item.color;ctx.fillRect(0,0,256,224);
    if(item.print===1||item.print===3){ctx.fillStyle=item.print===1?'#ffc565':'#ffe6c5';ctx.fillRect(0,128,256,96);}
    if(item.print===2||item.print===4){
      ctx.fillStyle=item.print===2?'#48acb6':'#ffb784';
      for(let i=0;i<256;i+=32)ctx.fillRect(i,0,item.print===2?11:5,224);
    }
  }
  const mesh=merged(parts,islandTint(hat?(cut===2?'wool':'cloth'):'brass',{map,side:T.DoubleSide}),parent);
  mesh.geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));mesh.name='closet-'+type;
  return mesh;
}
// Draped trims follow the spine, independent of the sleeves. The profile
// curves forwards over the chest and drops behind the neck for the hood.
function closetTrim(item,parent){
  const hood=item.type==='top',bow=item.type==='blouse'&&item.cut===1;
  const parts=[],cream='#ffefc9';
  function fabric(g,color){
    const piece=g.index?g.toNonIndexed():g,c=new T.Color(color),values=[];
    for(let i=0;i<piece.attributes.position.count;i++)values.push(c.r,c.g,c.b);
    piece.setAttribute('color',new T.Float32BufferAttribute(values,3));parts.push(piece);
  }
  if(hood){
    const g=new T.LatheGeometry([[.095,.34],[.151,.36],[.187,.35],[.211,.33],[.222,.305],[.216,.284],[.197,.276],[.169,.28]].map(([r,y])=>new T.Vector2(r,y)),40);
    const p=g.attributes.position;
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),z=p.getZ(i),back=Math.max(0,-z/.22),t=i%8/7;
      p.setXYZ(i,x,p.getY(i)-back*back*(.05+.139*t)+.036*Math.max(0,z/.22),z*(z>0?.73:.89)-.061*back+.012);
    }
    g.computeVertexNormals();fabric(g,item.color);
  }else if(bow){
    for(const side of [-1,1]){
      const g=new T.PlaneGeometry(1,1,10,8),p=g.attributes.position;
      for(let i=0;i<p.count;i++){
        const f=p.getX(i)+.5,t=p.getY(i)*2;
        p.setXYZ(i,side*(.006+.086*f),.254+t*(.014+.032*f)+.008*f,
          .189+.02*Math.sin(f*Math.PI)-.022*f*f-.012*t*t);
      }
      g.computeVertexNormals();fabric(g,cream);
    }
    fabric(new T.SphereGeometry(.023,12,8).translate(0,.255,.202),'#efae3d');
  }else{
    for(const side of [-1,1]){
      const g=new T.PlaneGeometry(1,1,16,6),p=g.attributes.position;
      for(let i=0;i<p.count;i++){
        const t=p.getX(i)+.5,f=p.getY(i)+.5,a=item.type==='coat'?.45+t*.98:.018+t*1.41;
        const drop=item.type==='coat'?.104*(1-t):.077*Math.sin(Math.PI*Math.pow(t,.63));
        const y=.365-f*(.047+drop),r=.137+f*(.055+drop*.44)+.008*Math.sin(f*Math.PI);
        p.setXYZ(i,side*r*Math.sin(a),y,r*.82*Math.cos(a)+.018);
      }
      g.computeVertexNormals();fabric(g,item.type==='coat'?'#ffcd70':cream);
    }
  }
  const mesh=merged(parts,islandTint(hood?'wool':'cloth',{vertexColors:true,side:T.DoubleSide}),parent);
  islandUV(mesh.geometry,1);mesh.name='closet-trim';
  closetStride(mesh,parent);return mesh;
}
function closetSkirt(item,parent){
  const fabric=document.createElement('canvas');fabric.width=fabric.height=256;
  const ctx=fabric.getContext('2d');closetCloth(ctx,item,0,0,256,256,32);
  ctx.fillStyle='#fff0c1';ctx.fillRect(0,224,256,12);ctx.fillRect(0,248,256,8);
  const map=new T.CanvasTexture(fabric);map.wrapS=T.RepeatWrapping;map.repeat.x=3;
  const pleat=item.cut===1;
  const rings=pleat?[[.272,-.082],[.284,-.085],[.286,-.074],[.266,-.048],[.231,0],[.212,.049],[.19,.084]]:
    [[.293,-.095],[.313,-.1],[.316,-.089],[.29,-.06],[.257,-.014],[.222,.035],[.209,.09]];
  const g=new T.LatheGeometry(rings.map(([r,y])=>new T.Vector2(r,y)),80).rotateY(Math.PI);
  const p=g.attributes.position;
  for(let i=0;i<p.count;i++){
    const a=Math.atan2(p.getX(i),p.getZ(i)),f=1+Math.min(1,Math.max(0,(.06-p.getY(i))*10))*(pleat?.065*Math.cos(16*a):.032*Math.sin(8*a));
    p.setXYZ(i,p.getX(i)*f,p.getY(i)+.004*Math.sin(8*a),p.getZ(i)*f*.86);
  }
  g.computeVertexNormals();
  const skirt=new T.Mesh(g,islandTint('cloth',{map,side:T.DoubleSide}));
  skirt.name='closet-skirt';skirt.position.y=item.cut===1?-.103:-.123;
  closetStride(skirt,parent);
  skirt.castShadow=skirt.receiveShadow=true;parent.add(skirt);
  return skirt;
}
function closetStride(piece,joint){
  const scale=joint.userData.closetScale||1;
  piece.scale.y=1/scale;piece.position.y/=scale;
}
function closetFit({bones,parts},look,hair,fitHair){
  const jacket=parts.get('Jacket'),leg=parts.get('Leg.L'),jeans=parts.get('Jeans');
  const originals=[jacket,leg].map(o=>o.material.map.image);
  const accessories={},last={};
  const ao=jacket.geometry.attributes.color,quilt=ao.array.slice();
  const denim=jeans.geometry.attributes.color,blue=denim.array.slice();
  const waist=jeans.material.map,waistUV=jeans.geometry.attributes.uv,originalUV=waistUV.array.slice();
  const sheets=originals.map(()=>{const c=document.createElement('canvas');c.width=c.height=512;return c;});
  function sheet(i,active){
    const map=(i?leg:jacket).material.map;
    map.image=active?sheets[i]:originals[i];map.needsUpdate=true;
    const ctx=sheets[i].getContext('2d');ctx.drawImage(originals[i],0,0,512,512);return ctx;
  }
  function attach(type,item,parent){
    if(last[type]===item)return;
    last[type]=item;
    const old=accessories[type];
    if(old){
      parent.remove(old);old.geometry.dispose();old.material.map?.dispose();old.material.dispose();
      delete accessories[type];
    }
    if(item)accessories[type]=type==='legs'?closetSkirt(item,parent):
      type==='trim'?closetTrim(item,parent):closetAccessory(type,item,parent);
  }
  const locks=[...parts.values()].filter(o=>/^(Hair|Fringe)/.test(o.name)).map(o=>{
    const c=o.geometry.attributes.color;return [c,c.array.slice()];
  });
  // Refit the rest pose in X/Z only. In play the stride controller already
  // scaled Y, so read the original tailoring height from the atlas.
  const fits=[jacket,leg,parts.get('Leg.R')].map(o=>{
    const {position,normal,uv}=o.geometry.attributes;
    return {o,position,normal,uv,rest:position.array.slice(),normals:normal.array.slice()};
  });
  // Weld the duplicated UV boundaries for smoothing only, leaving the
  // authored weights and seams intact. Relax the quilted shoulder rings.
  const shoulder=fits[0],links=new Map(),vertices=[];
  for(let i=0;i<shoulder.position.count;i++){
    const key=shoulder.rest.slice(3*i,3*i+3).join();
    if(!links.has(key))links.set(key,{i,near:new Set()});
    vertices.push(links.get(key));
  }
  const indices=jacket.geometry.index.array;
  for(let i=0;i<indices.length;i+=3)for(let j=0;j<3;j++){
    const a=vertices[indices[i+j]],b=vertices[indices[i+(j+1)%3]];
    a.near.add(b.i);b.near.add(a.i);
  }
  function soften(){
    const p=shoulder.position;
    for(let pass=0;pass<4;pass++){
      for(const v of links.values()){
        let x=0,z=0;
        for(const i of v.near){x+=p.getX(i);z+=p.getZ(i);}
        const f=.54*Math.min(1,Math.max(0,(shoulder.rest[3*v.i+1]-.58)*16),Math.max(0,(Math.abs(p.getX(v.i))-.125)*16));
        v.x=p.getX(v.i)*(1-f)+x*f/v.near.size;
        v.z=p.getZ(v.i)*(1-f)+z*f/v.near.size;
      }
      for(let i=0;i<vertices.length;i++){p.setX(i,vertices[i].x);p.setZ(i,vertices[i].z);}
    }
  }
  function fit(shirt,shoes,legs){
    for(const {o,position,normal,uv,rest,normals} of fits){
      const body=o===jacket;
      const change=body?shirt&&!(shirt.type==='coat'&&shirt.cut===2):shoes||legs?.cut;
      if(body){
        if(change)for(let i=0;i<ao.array.length;i++)ao.array[i]=.82+.18*quilt[i];
        else ao.array.set(quilt);
        ao.needsUpdate=true;
      }
      for(let i=0;i<position.count;i++){
        let x=rest[i*3],z=rest[i*3+2],v=uv.getY(i);
        if(change&&body){
          // Armhole boundary vertices occur in both UV islands. Use the
          // torso calculation on both copies to keep the seam watertight.
          if(v>.515){
            const h=2*(1-v),side=x<0?-1:1,axis=side*(.249+.07*Math.max(0,1-h*1.52));
            const width=shirt.type==='top'&&!shirt.cut&&h<.51?.054:shirt.type==='blouse'&&shirt.cut===1?.084:.071;
            const radius=width+.01*Math.max(0,h-.6);
            const blend=Math.max(0,Math.min(1,(.96-h)*8,h*80));
            const f=1+blend*(radius/Math.max(.034,Math.hypot(x-axis,z))-1);
            x=axis+(x-axis)*f;z*=f;
          }else{
            const h=(rest[i*3+1]-.412)/.468,radius=Math.hypot(x,(z-.006)*1.25);
            const flare=shirt.type==='blouse'&&shirt.cut===2||shirt.type==='coat'&&shirt.cut===1;
            const target=.218+.01*Math.sin(h*4)+(flare?.055:0)*Math.max(0,1-h*2.6);
            const blend=Math.min(1,Math.max(0,(.74-h)*8));
            const f=1+blend*(target/Math.max(.15,radius)-1);
            x*=f;z=.006+(z-.006)*f;
          }
        }else if(change&&!body){
          const h=(1-v)*.48,axis=o===leg?-.106:.106;
          const f=shoes?.cut===2&&h<.212?1.12:legs?.cut&&h>.13?.84:shoes?.cut===0&&h<.12?.94:1;
          x=axis+(x-axis)*f;z*=f;
        }
        position.setX(i,x);position.setZ(i,z);
      }
      if(change&&body)soften();
      position.needsUpdate=true;
      if(change)o.geometry.computeVertexNormals();
      else{normal.array.set(normals);normal.needsUpdate=true;}
    }
  }
  function dress(){
    const get=k=>closetItem(look,k);
    const hat=get('hat'),legs=get('legs'),shoes=get('shoes'),coat=get('coat'),baseLayer=get('top')||get('blouse');
    const shirt=coat||baseLayer;
    const upper=[shirt?.id,baseLayer?.id,look.skin].join('/'),lower=[legs?.id,shoes?.id].join('/');
    const pattern=[shirt?.type,shirt?.cut,shoes?.cut,legs?.cut].join('/');
    if(last.pattern!==pattern){last.pattern=pattern;fit(shirt,shoes,legs);}
    if(last.upper!==upper){
      last.upper=upper;
      const ctx=sheet(0,!!shirt);
      if(shirt)closetPaint(ctx,'body',shirt,baseLayer,'#'+creatorSkin[look.skin]);
      // Wrap is transferred onto the torso by dressCampPip. Hide its material
      // without hiding the spine and arm children below it.
      for(const [name,o] of parts)if(/^(Wrap|ScarfEnd|Tassel)/.test(name)){
        if(name.startsWith('Tassel'))o.visible=!shirt;else o.material.visible=!shirt;
      }
    }
    if(last.lower!==lower){
      last.lower=lower;
      const below=sheet(1,!!(legs||shoes));
      if(legs)closetPaint(below,'legs',legs);
      if(shoes)closetPaint(below,'shoes',shoes);
      if(legs){
        denim.array.fill(.88);
        for(let i=0;i<waistUV.count;i++)waistUV.setXY(i,originalUV[2*i],.23*originalUV[2*i+1]);
        jeans.material.map=leg.material.map;
      }else{waistUV.array.set(originalUV);denim.array.set(blue);jeans.material.map=waist;}
      waistUV.needsUpdate=true;jeans.material.needsUpdate=true;denim.needsUpdate=true;
    }
    let trim=null;
    if(coat?.cut===1)trim=coat;
    else if(!coat?.cut&&baseLayer?.type==='blouse'&&baseLayer.cut<2)trim=baseLayer;
    else if(!coat&&baseLayer?.type==='top'&&baseLayer.cut===2)trim=baseLayer;
    attach('trim',trim,bones.Spine);
    attach('legs',legs?.cut?legs:null,bones.Hips);
    attach('hat',hat===closetBeanie?null:hat,bones.Skull);attach('specs',get('specs'),bones.Skull);
    if(fitHair){fitHair(look.cut,hat);return;}
    // Fitted liner clears the crown of the hat. Restore the exact previous
    // cut and dye when it comes off, including the original knitted cap.
    for(const [name,o] of parts)if(/^(Hair|Beanie|Pompom|Fringe)/.test(name))
      o.visible=hat?/^(Hair|Fringe)/.test(name):!look.cut;
    hair.visible=!!look.cut&&!hat;
    const tint=new T.Color('#'+creatorHair[look.hair]);
    for(const [base,original] of locks){
      if(hat){
        for(let i=0;i<base.count;i++){
          const v=original[3*i]/.42;
          base.setXYZ(i,tint.r*v,tint.g*v,tint.b*v);
        }
      }else base.array.set(original);
      base.needsUpdate=true;
    }
  }
  return dress;
}
// Silhouettes for the category buttons. Individual choices use the actual renders.
function closetIcon(k,cut=0,color='#c65e49'){
  const paths={
    top:['M5 10 18 4Q24 14 30 4L43 10 39 22 34 19V43H14V19L9 22Z','M3 12 16 5H32L45 12 41 36 34 34V43H14V34L7 36Z','M16 11Q14 1 24 2Q34 1 32 11L43 15 46 38 36 39 34 44H14L12 39 2 38 5 15Z'],
    blouse:['M14 8Q24 12 34 8Q49 12 39 25L34 21 38 43H10L14 21 9 25Q-1 12 14 8Z','M5 13 17 6H31L43 13 45 34 36 36 34 25 36 43H12L14 25 12 36 3 34Z','M16 5H32L45 20 38 26 33 21 41 43H7L15 21 10 26 3 20Z'],
    coat:['M15 5H33L43 12 46 37 37 39 35 33V43H13V33L11 39 2 37 5 12Z','M14 10Q13 1 24 2Q35 1 34 10L45 16 43 38 36 35 40 45H8L12 35 5 38 3 16Z','M14 6H34Q47 11 45 36L37 39 34 44H14L11 39 3 36Q1 11 14 6Z'],
    legs:['M11 5H37L40 43H27L24 20 21 43H8Z','M14 8H34L44 39 37 42 30 39 24 42 18 39 11 42 4 39Z','M14 6H34Q36 23 46 36Q24 48 2 36Q13 23 14 6Z'],
    shoes:['M4 23 14 25 19 15Q29 28 41 28L45 39H4Z','M5 11H25L28 25Q43 24 44 39H4Z','M6 4H26L24 26Q44 24 43 41H5Z'],
    hat:['M3 30 11 26 16 11Q24 7 32 11L37 26 45 30Q24 41 3 30Z','M3 29Q3 6 22 8Q36 8 37 25L46 32 26 30Z','M10 31Q-5 24 9 14Q23 3 41 16Q51 25 36 30L34 35 12 36Z'],
    specs:['M22 24A9 9 0 1 1 4 24A9 9 0 1 1 22 24M26 24A9 9 0 1 0 44 24A9 9 0 1 0 26 24','M4 16H21V32H4ZM27 16H44V32H27Z','M2 12Q20 16 21 23Q12 44 2 12ZM46 12Q28 16 27 23Q36 44 46 12Z']
  };
  const details={top:['M18 7Q24 18 30 7','M16 6 24 23 32 6','M16 35 19 27H29L32 35Z'],blouse:['M14 9Q17 22 24 12Q31 22 34 9','M17 10 31 18V10L17 18Z','M11 36H37'],coat:['M19 7 24 24 29 7M24 24V42','M14 12H34M24 13V44M14 30H19M29 30H34','M13 18H35M13 27H35M13 36H35'],shoes:['M5 35H43M17 28 23 22','M6 36H42M10 18H21M10 24H21','M7 10H25M6 36H41'],legs:['M11 11H37','M17 16 13 37M24 16V37M31 16 35 37','M9 33Q24 39 39 33'],hat:['M12 24Q24 28 36 24','M25 29 37 25','M22 10 21 5'],specs:['M22 23H26','M21 23H27','M21 23H27']};
  return '<svg viewBox="0 0 48 48" aria-hidden="true" stroke="#394547" stroke-width="2.5" stroke-linejoin="round"><path fill="'+(k==='specs'?'#d1f6ef':color)+'" d="'+paths[k][cut]+'"/><path fill="none" stroke="'+(k==='specs'?color:'#fff6d8')+'" stroke-width="3" d="'+details[k][cut]+'"/></svg>';
}
function closetSample(b,entry){
  b.dataset.item=entry.id;
  const image=document.createElement('span');
  image.className='sample';
  image.style.backgroundImage='url(assets/isle/wardrobe/'+entry.type+'.webp)';
  image.style.backgroundPosition=entry.print*25+'% '+entry.cut*50+'%';
  if(entry===closetBeanie){
    image.style.backgroundImage='url(assets/isle/wardrobe/beanie.webp)';
    image.style.backgroundSize='contain';
  }
  b.appendChild(image);
}
// Browse a small rail at a time. Choosing a shelf never changes the outfit.
function closetPanel(panel,look,rack,button,refresh){
  const {category,shelf}=rack,item=closetItem(look,category);
  const group=document.createElement('div');group.className='rack';panel.appendChild(group);
  if(!category){
    for(const [k,[label]] of Object.entries(closetTypes)){
      const worn=closetItem(look,k);
      button(group,label,()=>{
        rack.category=k;rack.shelf=worn?.shelf||0;refresh(false);
      },!!worn).innerHTML=closetIcon(k,worn?.cut,worn?.color||'#94a5a4');
    }
    return;
  }
  group.className='rail';
  const page=document.createElement('div');page.className='pages';panel.appendChild(page);
  function turn(delta){rack.shelf=(shelf+delta+5)%5;refresh(false);}
  button(page,'Förra sidan',()=>turn(-1),false).textContent='‹';
  const dots=document.createElement('span');page.appendChild(dots);
  for(let i=0;i<5;i++)dots.appendChild(document.createElement('i')).classList.toggle('here',i===shelf);
  button(page,'Nästa sida',()=>turn(1),false).textContent='›';
  for(const entry of closetCatalog){
    if(entry.type!==category||entry.shelf!==shelf)continue;
    const label=closetTypes[category][entry.cut+1]+' '+(entry.print+1);
    const b=button(group,label,()=>{closetSelect(look,category,entry);refresh(true);},item===entry);
    closetSample(b,entry);
  }
  button(group,'Ta av',()=>{closetSelect(look,category,null);refresh(true);},!item).textContent='×';
}
