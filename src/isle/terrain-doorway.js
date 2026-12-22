// Doors that open. Leon, 2026-12-21: "doors open when Pip goes in and out of the
// house or tent. If it's a tent I want those flaps to open up and let him in. If
// it's a house I want him to open the door and then close the door. Then have a
// circle in transition while going to the next scene."
//
// A shelter keeps its moving parts on the geometry itself, because a pitched
// tent is a clone that shares the geometry of the one in the bag.

// A cloth panel whose every corner follows pose(a,b,open). a runs from the
// opening (0) to the side (1), b from the ground (0) to the top (1).
function hmCurtain(craft,s,cols,rows,pose,paint,coat='cloth'){
  const at=[],param=[],closed=(a,b)=>pose(a,b,0);
  const put=(...list)=>{for(const [i,j] of list){param.push(i/cols,j/rows);at.push(...closed(i/cols,j/rows));}};
  for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
    const a=[i,j],b=[i+1,j],c=[i,j+1],d=[i+1,j+1];
    if(s>0)put(a,b,c,b,d,c);else put(a,c,b,b,c,d);
  }
  const shape=new T.BufferGeometry();
  shape.setAttribute('position',new T.Float32BufferAttribute(at,3));shape.computeVertexNormals();
  const made=craft(add=>add(shape,(x,y,z,i)=>{
    // The colour callback counts triangles in the order they were built.
    const k=i*6;
    return new T.Color(paint((param[k]+param[k+2]+param[k+4])/3,(param[k+1]+param[k+3]+param[k+5])/3));
  },coat));
  let mesh=null;made.traverse(o=>{if(o.isMesh)mesh=o;});
  const g=mesh.geometry,pos=g.attributes.position,nor=g.attributes.normal,e=.012;
  if(pos.count*2!==param.length)throw Error('Curtain lost its corners');
  const u=new T.Vector3(),v=new T.Vector3(),o=new T.Vector3();
  let was=-1;
  g.hmPose=open=>{
    if(open===was)return;was=open;
    for(let i=0;i<pos.count;i++){
      const a=param[i*2],b=param[i*2+1],p=pose(a,b,open);
      pos.setXYZ(i,...p);
      // Smooth shading straight from the shape of the fold.
      const a2=a>.5?a-e:a+e,b2=b>.5?b-e:b+e;
      o.set(...p);u.set(...pose(a2,b,open)).sub(o).multiplyScalar(a>.5?-s:s);v.set(...pose(a,b2,open)).sub(o).multiplyScalar(b>.5?-1:1);
      u.cross(v);if(u.lengthSq()<1e-14)u.set(0,0,1);u.normalize();
      nor.setXYZ(i,u.x,u.y,u.z);
    }
    pos.needsUpdate=nor.needsUpdate=true;
  };
  g.hmParam=param;g.hmPose(0);g.computeBoundingSphere();g.boundingSphere.radius*=1.5;
  mesh.name='Door flap';
  return made;
}
const hmGather=(from,to,t)=>from+(to-from)*t;
// The two flaps of an A-frame tent. Tied back they flare out like curtains.
function hmTentFlaps(craft,hw,top,zf,cloth,coat){
  const g=new T.Group(),dw=hw*.44,dh=top*.74;
  for(const s of [-1,1])g.add(hmCurtain(craft,s,10,8,(a,b,t)=>{
    const w=hw*(1-b),lift=Math.sin(Math.PI*b);
    return [s*hmGather(dw*(1-b)*(a*1.05-(s>0?.04:0)),w*(.439+.315*a+.045*Math.sin(b*5)),t),
      hmGather(.016+b*dh*.99,.016+b*dh,t),
      zf+.03+(s>0?.008:0)+.014*(1-t)*Math.sin(a*8)*(1-b)+t*(.022*Math.sin(a*14)+.05)*lift+.2*Math.sin(Math.PI*t)*(1-b)*(1-a*.6)];
  },(a,b)=>a<.12||b<.1?'#fff1c9':cloth,coat));
  return g;
}
// An arched door of canvas, for the round and the square tent.
// spread: how far a tied flap reaches past the opening. Inside a porch it stays below 1.
function hmArchFlaps(craft,w,shoulder,z,cloth,trim,coat,spread=1.24){
  const g=new T.Group(),high=x=>shoulder+w*Math.sqrt(Math.max(0,1-Math.min(1,x/w)**2));
  for(const s of [-1,1])g.add(hmCurtain(craft,s,10,8,(a,b,t)=>{
    // Tied at a third of the height, so the cloth narrows there.
    const tie=1-.5*Math.exp(-(((b-.42)/.24)**2)),x0=w*(a*(s>0?1.07:1.02)-(s>0?.05:0)),x1=w*(spread-(spread<1?.34:.52)*(1-a)*tie);
    return [s*hmGather(x0,x1,t),.012+b*hmGather(high(Math.max(0,x0))*.985,high(Math.max(0,x0)*.4+w*.5)*.99,t),
      z+.012+(s>0?.006:0)+.01*(1-t)*Math.sin(a*9)*(1-b)+t*(.03+.018*Math.sin(a*15))+.15*Math.sin(Math.PI*t)*(1-b)*(1-a*.6)];
  },(a,b)=>a<.12||b<.1?trim:cloth,coat));
  return g;
}
// The workshop is a shop: its curtains always stand a little open.
function hmHallFlaps(craft){
  const g=new T.Group();
  for(const s of [-1,1])g.add(hmCurtain(craft,s,12,6,(a,b,open)=>{
    const t=.16+.84*open,left=hmGather(0,.47,t)*(1-.25*b*b),x=left+(.66-left)*a;
    return [s*x,.05+b*1.8,1.36+.035*Math.sin(a*19)*(.4+.6*t)+.16*Math.sin(Math.PI*open)*(1-b)*(1-a)];
  },(a,b)=>a<.09||b<.12?'#fff1c9':Math.floor(a*6)%2?'#e79a4b':'#f2b45f'));
  return g;
}
// Everything that moves in one shelter, as a single number from shut to open.
function hmDoorway(model){
  const parts=[];
  model?.traverseVisible(o=>{
    if(o.geometry?.hmPose)parts.push(o.geometry.hmPose);
    else if(o.name==='Door leaf')parts.push(t=>{o.rotation.y=-1.5*t;});
  });
  return {leaf:parts.length===1,moves:parts.length>0,set:t=>{for(const f of parts)f(t);}};
}

// The circle. It closes on Pip, rests a moment, shuts, and opens again in the
// next scene. The scene is only swapped while the screen is covered, so the
// first visit can take a frame longer to build without a visible jolt.
const hmIris=(()=>{
  let el=null,run=null,last=0,turn=0;
  const ink='#2b1838';
  function paint(x,y,r){
    el.style.background=r<=0?ink:'radial-gradient(circle at '+x.toFixed(1)+'px '+y.toFixed(1)+'px,transparent '+r.toFixed(1)+'px,#ffe2a5 '+(r+1.5).toFixed(1)+'px,'+ink+' '+(r+5).toFixed(1)+'px)';
  }
  function step(now,mine){
    // A newer circle has taken over. The frames of the old one end here.
    if(!run||mine!==turn)return;
    const dt=Math.min(.05,(now-last)/1000||0);last=now;run.time+=dt;
    const [x,y]=run.spot=run.point()||run.spot;
    const full=Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y))+8,small=Math.min(innerWidth,innerHeight)*.115;
    const u=Math.min(1,run.time/run.span);
    let r;
    if(run.closing)r=u<.62?full+(small-full)*smooth(0,1,u/.62):u<.8?small:small*(1-smooth(.8,1,u));
    else r=u<.24?small*smooth(0,.24,u):small+(full-small)*Math.pow((u-.24)/.76,2.1);
    paint(x,y,r);
    // Taps wait while the circle closes. Pip can walk again as soon as it opens.
    el.style.pointerEvents=run.closing?'auto':'none';
    if(u<1){requestAnimationFrame(n=>step(n,mine));return;}
    const done=run.then;run=null;
    if(!done)el.hidden=true;
    done?.();
  }
  function start(closing,point,span,then){
    // Never drop a scene change that is already on its way.
    if(run?.then)return false;
    if(!el){
      el=document.createElement('div');el.className='hmIris';el.setAttribute('aria-hidden','true');
      document.body.appendChild(el);
    }
    el.hidden=false;last=performance.now();
    run={closing,point,span,then,time:0,spot:[innerWidth/2,innerHeight/2]};
    const mine=++turn;requestAnimationFrame(n=>step(n,mine));
    return true;
  }
  return {
    get busy(){return !!run;},
    close:(point,then,span=.62)=>start(true,point,span,then),
    open:(point,span=.56)=>start(false,point,span,null)
  };
})();
// Pip's chest on the screen, for the middle of the circle.
const hmIrisPoint=new T.Vector3();
function hmPipOn(camera){
  pip.getWorldPosition(hmIrisPoint);hmIrisPoint.y+=.85;hmIrisPoint.project(camera);
  return [clamp((1+hmIrisPoint.x)/2,.04,.96)*innerWidth,clamp((1-hmIrisPoint.y)/2,.04,.96)*innerHeight];
}

// Going in and coming out, timed by hand. The door is open before Pip reaches
// it and shut before the circle has closed on it.
const hmEnterTime={open:[.17,.46],walk:[.36,.96],shut:[.95,1.22],iris:1.04};
const hmExitTime={open:[.02,.3],walk:[.28,.94],shut:[.88,1.16],all:1.18};
function hmDoorwalk(shelter,rise,at){
  const door=hmDoorway(shelter),rung=new Set();
  if(!door.moves)return null;
  // Two worn steps lead up to the cottage, one to the workshop floor.
  const height=(x,z,n)=>at(x,z)+rise*(1-smooth(-.3,.14,z-n.pos[1]));
  const cue=(key,go)=>{if(go&&!rung.has(key)){rung.add(key);brookSound(door.leaf?'door':'fabric',key);}};
  function between(p,n,from,to,u){
    p.x=from[0]+(to[0]-from[0])*u;p.z=from[1]+(to[1]-from[1])*u;p.y=height(p.x,p.z,n);
  }
  // A tent is low. Pip bows under the canvas and straightens up again (the canvas is lower than the hat).
  const bow=(n,way,part=1)=>{pip.rotation.x=door.leaf||rise?0:way*.78*part*Math.exp(-(((pip.position.z-n.pos[1]+.8)/.48)**2));};
  // Far enough in that the whole of Pip is behind the canvas.
  const inside=n=>[n.pos[0],n.pos[1]-(door.leaf?1.5:rise?1.9:1.75)];
  return {door,
    // The hand goes to the handle, or lifts the canvas, before anything moves.
    reach(b){
      const t=b.time,w=smooth(.0,.16,t)*(1-smooth(.34,.52,t));
      if(!w||!PIP2.refs?.active)return;
      for(const l of limbs)if(l.arm&&(!door.leaf||l.s<0)&&l.bend){
        l.g.rotation.z+=(l.s*(door.leaf?.1:-.12)-l.g.rotation.z)*w;
        l.bend(-1.18*w,-1.42*w,-1.36*w);
      }
    },
    enter(p,b){
      const t=b.time,k=hmEnterTime;
      door.set(smooth(...k.open,t)*(1-smooth(...k.shut,t)));
      cue(0,t>k.open[0]);cue(1,t>k.shut[0]);
      const u=smooth(...k.walk,t);
      between(p,b.n,[b.from.x,b.from.z],inside(b.n),u);bow(b.n,-1);
      return t>k.walk[0]&&t<k.walk[1];
    },
    exit(p,b){
      const t=b.time,k=hmExitTime;
      door.set(smooth(...k.open,t)*(1-smooth(...k.shut,t)));
      cue(0,t>k.open[0]);cue(1,t>k.shut[0]);
      const u=smooth(...k.walk,t);
      between(p,b.n,inside(b.n),[b.to.x,b.to.z],u);
      bow(b.n,1,smooth(.1,.3,t));
      if(u===1){p.y=b.to.y;pip.rotation.x=0;}
      return t>k.walk[0]&&t<k.walk[1];
    },
    rest(){door.set(0);pip.rotation.x=0;}
  };
}

// After dark every doorstep has a warm pool of light, as round the camp fire in
// Leon's night picture (2026-12-22). One additive draw for the whole village.
function hmDoorPools(scene,at,max=6){
  const n=64,data=new Uint8Array(n*n*4);
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const r=Math.hypot(i-31.5,j-31.5)/31.5,k=4*(j*n+i),v=Math.round(255*Math.pow(Math.max(0,1-r),1.7));
    data[k]=data[k+1]=data[k+2]=v;data[k+3]=255;
  }
  const map=new T.DataTexture(data,n,n,T.RGBAFormat);map.magFilter=map.minFilter=T.LinearFilter;map.needsUpdate=true;
  const mesh=new T.InstancedMesh(new T.PlaneGeometry(1,1,6,6).rotateX(-Math.PI/2),
    new T.MeshBasicMaterial({map,color:0x000000,transparent:true,depthWrite:false,fog:false,blending:T.AdditiveBlending}),max);
  mesh.name='Doorstep light';mesh.frustumCulled=false;mesh.count=0;mesh.visible=false;mesh.renderOrder=3;scene.add(mesh);
  const pose=new T.Object3D(),warm=new T.Color('#b8691f');let key='';
  // doors: x and z of each doorstep. night: 0 to 1.
  return (doors,night)=>{
    const now=doors.map(d=>d.map(v=>v.toFixed(2)).join()).join(';');
    if(now!==key){
      key=now;mesh.count=Math.min(max,doors.length);
      for(let i=0;i<mesh.count;i++){
        const [x,z]=doors[i];
        pose.position.set(x,at(x,z)+.34,z+1.05);pose.scale.set(5.6,1,5);pose.updateMatrix();
        mesh.setMatrixAt(i,pose.matrix);
      }
      mesh.instanceMatrix.needsUpdate=true;
    }
    mesh.visible=night>.02;
    mesh.material.color.copy(warm).multiplyScalar(night);
  };
}
