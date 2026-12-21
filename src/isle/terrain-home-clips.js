// First Morning phase 6. Four small programmes from the island, painted in code
// on one shared canvas. u runs from 0 to 1 and the last frame meets the first.
const hmClips=(()=>{
  const W=256,H=144,TAU=Math.PI*2;
  const ease=(a,b,u)=>{const t=Math.min(1,Math.max(0,(u-a)/(b-a)));return t*t*(3-2*t);};
  // Up from a to b, held, and down again from c to d.
  const during=(a,b,c,d,u)=>ease(a,b,u)*(1-ease(c,d,u));
  const wave=(u,n=1,off=0)=>Math.sin(TAU*(u*n+off));
  function sky(g,...stops){
    const s=g.createLinearGradient(0,0,0,H);
    stops.forEach((c,i)=>s.addColorStop(i/(stops.length-1),c));
    g.fillStyle=s;g.fillRect(0,0,W,H);
  }
  function blob(g,x,y,rx,ry,c,turn=0){
    g.fillStyle=c;g.beginPath();g.ellipse(x,y,Math.max(.01,rx),Math.max(.01,ry),turn,0,TAU);g.fill();
  }
  function line(g,c,w,...p){
    g.strokeStyle=c;g.lineWidth=w;g.lineCap=g.lineJoin='round';g.beginPath();
    g.moveTo(p[0],p[1]);
    if(p.length===6)g.quadraticCurveTo(...p.slice(2));else for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);
    g.stroke();
  }
  // Rows of rounded waves. Each row slides a whole wave per round.
  function sea(g,y,colors,u,step=13){
    colors.forEach((c,i)=>{
      const top=y+i*step,wide=32,slide=(i%2?1:-1)*u*wide*2;
      g.fillStyle=c;g.beginPath();g.moveTo(-wide*2,H);
      for(let x=-wide*2+slide%wide;x<W+wide*2;x+=wide){g.lineTo(x,top);g.quadraticCurveTo(x+wide/2,top-7-i,x+wide,top);}
      g.lineTo(W+wide*3,H);g.fill();
    });
  }
  function palm(g,x,y,s,sway){
    g.save();g.translate(x,y);g.scale(s,s);
    line(g,'#8a5236',7,0,0,-3,-25,9+sway,-50);line(g,'#b77a48',3,-1,-3,-4,-25,8+sway,-49);
    g.translate(9+sway,-50);
    for(const [a,l] of [[-2.8,26],[-2.1,25],[-1.1,25],[-.35,27],[.35,20],[2.7,19]]){
      const r=a+sway*.02,ex=Math.cos(r)*l,ey=Math.sin(r)*l*.6+9;
      g.fillStyle=a<0?'#3f9a68':'#2f7f59';g.beginPath();g.moveTo(0,0);
      g.quadraticCurveTo(ex*.5,ey*.4-13,ex,ey);g.quadraticCurveTo(ex*.45,ey*.4,0,0);g.fill();
    }
    blob(g,-3,4,3.4,3.4,'#7c4527');blob(g,4,5,3.4,3.4,'#8f5230');
    g.restore();
  }
  const face=(g,x,y,s,blink)=>{
    for(const k of [-1,1])blob(g,x+k*7*s,y,1.9*s,blink?.5*s:2.4*s,'#61332a');
    g.strokeStyle='#61332a';g.lineWidth=1.7*s;g.lineCap='round';g.beginPath();g.arc(x,y+2.4*s,4*s,.25,Math.PI-.25);g.stroke();
  };
  // Day comes to the bay, and a fish cannot help jumping.
  function sunrise(g,u){
    const up=during(.04,.42,.86,.99,u),day=during(.06,.4,.84,.99,u);
    sky(g,'#34537f','#8a6a94','#e8a07e');g.globalAlpha=day;sky(g,'#6cc4de','#b9e6dc','#ffe9b2');g.globalAlpha=1;
    const sy=124-72*up;
    for(let i=0;i<10;i++){
      const a=i*TAU/10+u*TAU/5,r=29+2*wave(u,6);
      line(g,'#ffd873',5,128+Math.cos(a)*r,sy+Math.sin(a)*r,128+Math.cos(a)*(r+7),sy+Math.sin(a)*(r+7));
    }
    blob(g,128,sy,23,23,'#ffc545');blob(g,128,sy,19,19,'#ffd766');face(g,128,sy-1,1,u<.24||Math.abs(u-.6)<.012);
    for(const [x,y,s] of [[45,34,1],[212,24,.8]]){const d=x+8*wave(u);blob(g,d,y,17*s,7*s,'#fff8e6');blob(g,d-10*s,y+3,11*s,5*s,'#fff8e6');blob(g,d+11*s,y+3,12*s,5*s,'#fff8e6');}
    sea(g,90,['#4fb5b8','#3b9ca8','#2f8398'],u);
    const j=(u-.52)/.13;
    if(j>0&&j<1){
      const x=218-46*j,y=97-40*Math.sin(Math.PI*j);
      g.save();g.translate(x,y);g.rotate(Math.PI+1.1*(j-.5)*-2);
      blob(g,0,0,10,5.5,'#ef7f57');g.fillStyle='#d95f43';g.beginPath();g.moveTo(-8,0);g.lineTo(-17,-6);g.lineTo(-17,6);g.fill();blob(g,5,-1.5,1.4,1.4,'#4a2a28');g.restore();
    }
    for(const at of [.53,.65]){const k=(u-at)/.06;if(k>0&&k<1)for(const s of [-1,0,1])blob(g,(at<.6?218:172)+s*10*k,96-16*Math.sin(Math.PI*k)+Math.abs(s)*3,2,2.6,'#e8fbf7');}
    blob(g,18,146,64,26,'#f3d08c');palm(g,30,126,1,3*wave(u,2));
  }
  // A crab has the beach to itself, and dances.
  function crab(g,u){
    sky(g,'#7fd2dc','#c9efe2');sea(g,58,['#56bcc0','#46a9b4'],u,9);
    blob(g,128,152,200,72,'#f7dba0');blob(g,128,158,190,66,'#f2cd8a');
    for(const [x,y,c] of [[34,116,'#ef9d86'],[222,122,'#fff3d8'],[198,99,'#8fd0bf']]){blob(g,x,y,7,5,c);for(const k of [-1,0,1])line(g,'#b9775a',1,x,y+4,x+k*4,y-3);}
    const beat=u*16,hop=Math.abs(Math.sin(Math.PI*beat)),side=Math.round(Math.sin(TAU*(u*2+.125))),x=128+46*Math.sin(TAU*u*2)*.8;
    const y=104-9*hop,tilt=.12*wave(u,4),clap=u%.5>.375;
    blob(g,x,118,27-7*hop,5,'#d3a667');
    g.save();g.translate(x,y);g.rotate(tilt);
    for(const s of [-1,1]){
      for(let i=0;i<3;i++)line(g,'#c8492f',3.6,s*(15+i*3),4+i*3,s*(27+i*2),1+i*5-3*hop,s*(28+i*3),11+i*2);
      const up=clap?-33:-17-7*(s*wave(u,4)),out=clap?17:27;
      line(g,'#d9573a',5,s*17,-4,s*29,-10,s*out,up+4);
      blob(g,s*out,up,9,8,'#ef6f4c');g.fillStyle='#7fd2dc';g.beginPath();g.moveTo(s*out,up-1);g.lineTo(s*out-4,up-10);g.lineTo(s*out+4,up-10);g.fill();
      line(g,'#d9573a',3,s*7,-10,s*8,-19);blob(g,s*8,-20,4.4,4.4,'#fff9ea');blob(g,s*8+side,-20,2,2.4,'#4a2a28');
    }
    blob(g,0,0,23,15,'#e8623f');blob(g,-6,-6,9,4,'#f58a68');
    g.strokeStyle='#7a2c22';g.lineWidth=2;g.beginPath();g.arc(0,1,6,.2,Math.PI-.2);g.stroke();
    g.restore();
    for(let i=0;i<3;i++){const k=(u*4+i/3)%1;g.globalAlpha=Math.sin(Math.PI*k);line(g,'#fff6d8',2.4,64+i*64,74-22*k,64+i*64,64-22*k);blob(g,62+i*64,74-22*k,3.6,2.7,'#fff6d8');}
    g.globalAlpha=1;
  }
  // Rain, a sprout, a flower and a visitor.
  function flower(g,u){
    const wet=during(0,.04,.4,.5,u);
    sky(g,'#9edbe0','#e9f4cf');g.globalAlpha=.55*wet;sky(g,'#6f94a8','#a9c2bd');g.globalAlpha=1;
    blob(g,60,150,120,46,'#8cbc68');blob(g,205,152,110,42,'#79ad5d');blob(g,128,140,34,12,'#8a5a3a');blob(g,128,137,28,9,'#a06c45');
    const leave=1-ease(.94,1,u),stem=ease(.2,.52,u)*leave,open=ease(.52,.66,u)*leave,top=134-66*stem,lean=4*wave(u,2)*stem;
    if(stem>.02){
      line(g,'#4c8d47',5,128,135,126,134-33*stem,128+lean,top);
      for(const s of [-1,1]){const l=ease(.32+.06*(s>0),.5,u)*leave;blob(g,128+s*11*l,134-24*stem-s*5,12*l,5*l,'#5fa552',-s*.5);}
      for(let i=0;i<8;i++){const a=i*TAU/8+lean*.03,r=16*open;blob(g,128+lean+Math.cos(a)*r,top+Math.sin(a)*r,10*open,6.5*open,i%2?'#f08c6f':'#f6b25c',a);}
      blob(g,128+lean,top,5+6*open,5+6*open,open>.1?'#ffe08a':'#5fa552');if(open>.7)face(g,128+lean,top-1,.62,Math.abs(u-.8)<.012);
    }
    const cx=128-150*ease(.42,.62,u)+170*(1-ease(0,.1,u)),show=wet>.01||u<.62;
    if(show){for(const [x,y,r] of [[-26,0,17],[-4,-8,22],[22,-1,18],[0,5,27]])blob(g,cx+x,26+y,r,r*.62,'#f3f6ee');
      for(let i=0;i<9;i++){const k=(u*14+i*.37)%1;g.globalAlpha=wet*.9;line(g,'#4f9dbb',2.4,cx-34+i*8.5,42+82*k,cx-35+i*8.5,49+82*k);}g.globalAlpha=1;}
    // A bee in teal and yellow comes by, looks and flies on.
    const b=(u-.66)/.3;
    if(b>0&&b<1){
      const x=270-142*ease(0,.4,b)-150*ease(.66,1,b),y=44+7*Math.sin(b*TAU*3)-24*ease(.7,1,b);
      for(const s of [-1,1])blob(g,x+s*3,y-8,4,6.5+1.5*Math.sin(b*300+s),'#ffffffcc',s*.5);
      blob(g,x,y,10,7,'#ffc94f');line(g,'#2f6f6b',3,x+1,y-6,x+1,y+6);line(g,'#2f6f6b',3,x+6,y-4.5,x+6,y+4.5);blob(g,x-6,y-1,1.4,1.7,'#4a2a28');
    }
  }
  // The lighthouse keeps watch. A small boat finds its way home.
  function beacon(g,u){
    sky(g,'#1f2f57','#38527d','#7b7ea0');
    for(let i=0;i<22;i++){const x=(i*71+19)%W,y=(i*37+7)%70;g.globalAlpha=.45+.5*Math.abs(wave(u,2,i*.13));blob(g,x,y,1+(i%3)*.4,1+(i%3)*.4,'#fff3cd');}
    g.globalAlpha=1;blob(g,52,30,14,14,'#fff0c4');blob(g,58,26,13,13,'#27385f');
    const a=TAU*u*2,reach=Math.cos(a),lit=Math.sin(a);
    g.globalAlpha=.16+.3*Math.abs(reach);g.fillStyle='#ffe9a0';g.beginPath();g.moveTo(196,47);g.lineTo(196+reach*230,47+18*lit-13);g.lineTo(196+reach*230,47+18*lit+27);g.fill();g.globalAlpha=1;
    sea(g,100,['#2f5f86','#275276','#1f4465'],u);
    blob(g,204,126,62,25,'#4a4f63');blob(g,192,118,36,14,'#5d6277');
    g.fillStyle='#fff0d6';g.beginPath();g.moveTo(184,112);g.lineTo(188,57);g.lineTo(204,57);g.lineTo(208,112);g.fill();
    g.fillStyle='#e4694f';for(const [y,h] of [[68,11],[90,12]]){const k=(y-57)/55*4;g.beginPath();g.moveTo(188-k,y);g.lineTo(204+k,y);g.lineTo(205+k,y+h);g.lineTo(187-k,y+h);g.fill();}
    blob(g,196,48,9+3*Math.max(0,lit),9+3*Math.max(0,lit),'#ffe9a066');g.fillStyle='#ffd766';g.fillRect(190,41,12,14);
    g.fillStyle='#2f8f86';g.fillRect(185,55,22,4);g.beginPath();g.moveTo(187,41);g.quadraticCurveTo(196,27,205,41);g.fill();
    const x=-24+150*u,y=113+2*wave(u,5);
    g.save();g.translate(x,y);g.rotate(.06*wave(u,5,.2));g.globalAlpha=ease(0,.05,u)*(1-ease(.9,.99,u));
    g.fillStyle='#d98a4c';g.beginPath();g.moveTo(-18,0);g.lineTo(18,0);g.quadraticCurveTo(12,12,0,12);g.quadraticCurveTo(-12,12,-18,0);g.fill();
    line(g,'#8a5236',2.6,0,0,0,-28);g.fillStyle='#fff3d8';g.beginPath();g.moveTo(3,-27);g.quadraticCurveTo(20,-14,16,-4);g.lineTo(3,-4);g.fill();blob(g,-9,-5,3.2,3.2,'#ffd766');
    g.restore();g.globalAlpha=1;
  }
  const clips=[sunrise,crab,flower,beacon];
  return {count:clips.length,width:W,height:H,paint(g,i,u){g.save();g.globalAlpha=1;clips[i](g,u%1);g.restore();}};
})();
