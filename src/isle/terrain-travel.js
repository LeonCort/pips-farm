// Leon's portable pole and ladder rehearsal. A crossing is a property of the
// ground ahead of the boots. Pickup locations never enter this query.
function morningCrossing(m,p,yaw,kind){
  const ridge=m.world.yard.study.ridge,at=m.field.at,pole=kind==='pole';
  const dry=(x,z)=>m.edge(x,z)<-2&&ridge.rung(x,z)<0&&Number.isFinite(m.support.step(p,x,z));
  if(!dry(p.x,p.z))return null;
  const water=(x,z)=>Math.min(m.bank(x,z),ridge.brook(x,z));
  if(pole&&water(p.x,p.z)>1.55)return null;
  const near=4;
  for(let i=0;i<=near*2;i++){
    const a=yaw+(i%2?1:-1)*Math.ceil(i/2)*.12,dx=Math.sin(a),dz=Math.cos(a);
    let enter=0,exit=0,lip=0;
    for(let j=1;j<=(pole?68:26);j++){
      const d=j*.1,x=p.x+dx*d,z=p.z+dz*d;
      if(m.edge(x,z)>-2||ridge.rung(x,z)>=0||m.support.blocked(p,x,z))break;
      const w=water(x,z),h=at(x,z)-p.y;
      if(pole){
        if(w<0){
          if(exit)break;
          if(!enter)enter=d;
          continue;
        }
        if(!enter){if(d>1.55||Math.abs(h)>.5)break;continue;}
        if(!exit)exit=d;
        if(exit-enter>5.05||exit-enter<1)break;
        if(w<.86)continue;
        if(Math.abs(h)>.19)break;
      }else{
        if(w<.36)break;
        if(!lip&&Math.abs(h)>.7)lip=d;
        if(!lip||d-lip<.78)continue;
        if(Math.abs(Math.abs(h)-1.5)>.06)break;
        // Both rails must bear on the same face, away from fixed rungs.
        const level=Math.min(p.y,p.y+h)>1?1:0;
        const u=p.x+dx*lip,v=p.z+dz*lip;
        if(Math.abs(ridge.rim(u,v,level))>.17||
          Math.abs(ridge.rim(u+dz*.37,v-dx*.37,level))>.25||
          Math.abs(ridge.rim(u-dz*.37,v+dx*.37,level))>.25)break;
      }
      if(!dry(x,z)||!dry(x+dz*.38,z-dx*.38)||!dry(x-dz*.38,z+dx*.38)||
        !dry(x-dx*.25,z-dz*.25)||!dry(x+dx*.24,z+dz*.24))break;
      const mid=pole?(enter+exit-.1)*.5:lip;
      const cx=p.x+dx*mid,cz=p.z+dz*mid;
      let side=0;
      for(const offset of [1,-1,.84,-.84,.64,-.64]){
        const a=x+dz*offset,b=z-dx*offset;
        if(dry(a,b)&&Math.abs(at(a,b)-at(x,z))<.08){side=offset;break;}
      }
      if(!side)break;
      return {side,crossing:true,kind,pos:[x,z],yaw:a,dx,dz,h,d,mid,cx,cz,
        surface:m.bank(cx,cz)<0?m.sea:p.y-.24};
    }
  }
  return null;
}

function morningTravel(scene,m,craft,gear,arm,place){
  const p=pip.position,plan=m.world.yard.study,at=m.field.at;
  const ladder=craft(add=>{
    for(const s of [-1,1]){
      add(box(.103,2.1,.11).translate(.34*s,1.05,0),'#bd6433','wood');
      for(const y of [.11,1.92]){
        add(box(.12,.19,.13).translate(.34*s,y,0),'#149687','cloth');
        add(cyl(.033,.033,.15,8).rotateX(1.57).translate(.34*s,y,0),'#ffcb55','brass');
      }
    }
    for(let i=0;i<6;i++)add(box(.64,.086,.115).translate(0,.19+i*.32,0),'#ffbd61','wood');
  });
  const shaft=craft(add=>{
    for(let i=0;i<12;i++)add(cyl(.049,.05,.302,9).translate(0,.15+.3*i,0),'#ffbf57','wood');
    for(const h of [.14,2.95,3.39])add(cyl(.064,.064,.24,10).translate(0,h,0),'#ef5533','cloth');
    for(const h of [.04,2.79,3.55])add(cyl(.069,.069,.073,10).translate(0,h,0),'#ffd15e','brass');
  });
  // A full shaft is 3.6 units before scaling. Use the same length at rest,
  // on the bank and in flight, with at most six percent give under load.
  const poleScale=.84,pickups=[];

  for(const kind of ['ladder','pole']){
    const pole=kind==='pole',model=pole?shaft:ladder;
    const tool=gear[kind]=model.clone();
    if(pole){tool.children[0].rotation.x=Math.PI;tool.children[0].position.y=3.6;}
    tool.visible=false;tool.scale.setScalar(pole?poleScale:.56);arm.g.add(tool);
    scene.add(model);model.visible=false;
    if(plan.workshop||plan.routes)continue;
    const pos=[plan.spawn[0]+(pole?1.39:.73),plan.spawn[1]-.12];
    const prop=place(tool.clone(),pos);prop.visible=true;prop.rotation.z=pole?-.24:.05;
    pickups.push({pickTravel:true,kind,pos,prop});
  }
  shaft.name='Vault shaft';ladder.name='Climbing ladder';gear.pole.name='Carried vault shaft';
  // Bend a private copy only. Carried and awarded poles share the straight mesh.
  const mesh=shaft.children[0];mesh.geometry=mesh.geometry.clone();
  const attr=mesh.geometry.attributes.position,rest=attr.array.slice();
  mesh.frustumCulled=false;
  function ring(color,r){
    const g=new T.Mesh(new T.RingGeometry(r-.065,r,36).rotateX(-Math.PI/2),
      new T.MeshBasicMaterial({color,side:T.DoubleSide,transparent:true,depthWrite:false}));
    scene.add(g);g.visible=false;return g;
  }
  const mark=ring('#fff59c',.48),splash=ring('#e5ffff',.57);

  const drop=new T.IcosahedronGeometry(.049,1),foam=new T.MeshBasicMaterial({color:'#e4ffff'});
  const spray=new T.InstancedMesh(drop,foam,gfxLow?5:11),matrix=new T.Matrix4();
  spray.visible=false;spray.frustumCulled=false;scene.add(spray);
  // Wait for a deliberate aim. Pan only as far as needed, then pull back
  // if the phone is narrower than the distance between the two banks.
  const pan=new T.Vector3(),want=new T.Vector3(),projected=new T.Vector3();
  let dwell=0,settle=0;
  function frame(dt,b){
    if(reduced)return;
    const crossing=b?.id==='crossing';
    settle=crossing?.32:Math.max(0,settle-dt);
    mark.scale.setScalar(1-smooth(0,.32,settle));
    dwell=mark.visible?dwell+dt:0;
    if(crossing){
      if(!b.pan)b.pan=pan.clone();
      pan.copy(b.pan).multiplyScalar(1-smooth(.16,.68,b.time/b.duration));
    }else{
      want.set(0,0,0);
      if(dwell>.12){
        cam.updateMatrixWorld();
        cam.worldToLocal(projected.copy(mark.position));
        const half=Math.tan(cam.fov*Math.PI/360),width=half*cam.aspect;
        const x=Math.abs(projected.x),back=Math.max(0,(x*.5+.76)/width+projected.z);
        const limit=(back-projected.z)*width-.72;
        want.x=Math.sign(projected.x)*Math.max(0,x-limit);
        want.y=Math.min(0,projected.y+(back-projected.z)*half*.78);
        want.z=back;
      }
      pan.lerp(want,1-Math.exp(-dt*6));
    }
    cam.position.add(want.copy(pan).applyQuaternion(cam.quaternion));
  }
  function aim(key,hidden){
    mark.visible=false;
    if(hidden)return null;
    for(const item of pickups)if(item.prop.visible&&Math.hypot(p.x-item.pos[0],p.z-item.pos[1])<1.6)return item;
    if(key!=='pole'&&key!=='ladder')return null;
    const n=morningCrossing(m,p,pip.rotation.y,key);
    if(n){mark.visible=true;mark.position.set(n.pos[0],p.y+n.h+.08,n.pos[1]);}
    return n;
  }
  const inverse=new T.Quaternion(),tip=new T.Vector3(),hand=new T.Vector3(),axis=new T.Vector3(),up=new T.Vector3(0,1,0);
  const centre=new T.Vector3(),half=new T.Vector3(),delta=new T.Vector3(),lower=new T.Vector3();
  // Fit a short section of the shaft inside both arms' reach. Solve in
  // rig coordinates, accounting for the different vertical bind scale.
  function gripPair(lead,pivot,arc,weight,currentPhase,azimuth){
    const other=lead.partner;
    centre.addVectors(lead.g.position,other.g.position).multiplyScalar(.5);
    centre.y+=.04+.095*arc;
    centre.z+=.32;
    pb.updateWorldMatrix(true,false);
    pb.worldToLocal(lower.copy(pivot));
    // Swing the water end forward around the wraps, keeping the same
    // hand above the other on the shaft even as it returns to carry.
    const angle=2.79*(1-smooth(0,.18,currentPhase)+smooth(.44,.83,currentPhase));
    const swing=1-smooth(.11,.18,currentPhase)+smooth(.49,.61,currentPhase);
    // Let the tip sweep over water before it arcs up onto the bank.
    const sweep=azimuth*(smooth(.46,.56,currentPhase)-smooth(.61,.79,currentPhase));
    lower.lerp(delta.set(Math.sin(sweep)*Math.sin(angle),-Math.cos(angle),Math.cos(sweep)*Math.sin(angle)).multiplyScalar(3).add(centre),swing);
    for(let i=0;i<5;i++){
      half.subVectors(centre,lower).normalize().multiplyScalar(.104);
      for(let j=0;j<2;j++){
        const l=j?other:lead;
        delta.subVectors(centre,l.g.position).addScaledVector(half,l===lead?1:-1);
        const length=delta.length();
        if(length>.395)centre.addScaledVector(delta,.395/length-1);
      }
    }
    hand.addVectors(centre,half);
    lower.subVectors(centre,half);
    if(weight<1){
      hand.lerp(delta.set(-lead.s*.38,.86,.27),1-weight);
      lower.lerp(delta.set(lead.s*.38,.69,.08),1-weight);
    }
    morningHands.reach(lead,hand);
    morningHands.reach(other,lower);
    lead.chain[2].updateWorldMatrix(true,false);
    lead.chain[2].localToWorld(hand.set(-lead.s*.054,-.056,.003));
  }
  // Brace the feet at the cliff, then raise both hands as the sections
  // open. Keep the final rail transform identical to a restored installation.
  function fit(site,f){
    const model=site.model,lift=smooth(.08,.89,f);
    model.scale.set(.7+.3*lift,.27+.73*lift,.7+.3*lift);
    model.rotation.x=.31*lift;
    if(reduced||!PIP2.refs?.active||!arm.chain)return;
    const r=PIP2.refs,reach=Math.sin(Math.PI*f),hip=.624-.12*reach*(1-lift);
    strideBody(r,hip,.26*reach,0,0,0,(.21-.48*lift)*reach,0);
    for(const l of limbs){
      if(l.arm)morningHands.reach(l,hand.set(-l.s*(.24+.085*reach),.67+reach*(.14+.44*lift),.06+.29*reach));
      else strideLeg(l,hip,0,0,0);
    }
    r.pack.group.position.copy(r.torso.position);r.pack.group.rotation.copy(r.torso.rotation);
  }
  function pose(b,phase){
    const {n}=b,s=n.fixed?n.origin:b.start,{dx,dz,d,h,cx,cz}=n,pole=n.kind==='pole',down=h<0;
    // Reserve the last third for the turn and retrieval. The dog completes
    // its bound before Pip steps back towards the edge.
    const u=pole||n.fixed?phase:Math.min(1,phase/.68);
    const lead=dx<-.45?arm.partner:arm,side=lead===arm?1:-1;
    const r=PIP2.refs,live=r?.active&&arm.chain&&!morningPrevious;
    const t=smooth(.16,.86,u),arc=4*t*(1-t),plant=smooth(0,.19,u)-smooth(.77,1,u);
    const dip=reduced?0:smooth(0,.15,u)-smooth(.15,.31,u)+smooth(.74,.87,u)-smooth(.87,1,u);
    const hip=.64-.15*dip;
    pip.rotation.y=n.yaw+(!pole&&down?Math.PI:0);
    if(pole){
      p.set(s.x+dx*d*t,s.y+h*t+(reduced?0:arc*(1.17+.28*smooth(.39,.61,u))),s.z+dz*d*t);
      const offset=Math.min(.48,n.mid*.17);
      const px=cx-dx*offset-side*.88*dz,pz=cz-dz*offset+side*.88*dx;
      tip.set(px,n.surface-.06,pz);
      const together=smooth(0,.14,u)-smooth(.855,.985,u);
      pip.rotation.y-=side*(.14+.94*Math.abs(dz))*(smooth(0,.14,u)-smooth(.57,.84,u));
      if(live){
        strideBody(r,hip,.34*dip-.25*arc,0,.06*arc,0,-.17*arc,.16*side);
        for(const l of limbs)if(!l.arm)strideLeg(l,hip,l.s*(.04+.21*arc),.18*arc,.37*arc);
        gripPair(lead,tip,arc,together,u,-side*(1.34-1.49*Math.abs(dz)));
      }else hand.set(p.x-.5*dz,p.y+1,p.z+.5*dx);
      // Spring free as the shaft straightens. Once airborne the line
      // between the two mittens guides the tip all the way to touchdown.
      const loaded=smooth(.11,.18,u)*(1-smooth(.46,.55,u));
      axis.subVectors(hand,tip);
      shaft.visible=u<1;
      shaft.scale.y=poleScale+loaded*clamp(axis.length()/3.37-poleScale,0,poleScale*.06);
      const grip=3.37-.64*(1-together);
      if(live){
        pb.localToWorld(lower.subVectors(centre,half));
        axis.subVectors(hand,lower).normalize().lerp(delta.set(-dx*.34,-.94,-dz*.34),1-together*together*together);
      }
      shaft.position.copy(hand).addScaledVector(axis.normalize(),-grip*shaft.scale.y);
      shaft.quaternion.setFromUnitVectors(up,axis);
      axis.set(dx-.68*side*dz,0,dz+.68*side*dx).normalize().applyQuaternion(inverse.copy(shaft.quaternion).invert());
      for(let i=0;i<attr.count;i++){
        const y=rest[i*3+1],bend=.31*smooth(.16,.44,u)*(1-smooth(.5,.62,u))*Math.sin(Math.PI*Math.min(1,y/(grip-.26)));
        attr.setXYZ(i,rest[i*3]+bend*axis.x,y,rest[i*3+2]+bend*axis.z);
      }
      attr.needsUpdate=true;
      const k=smooth(.15,.7,u);
      splash.visible=k>0&&k<1;splash.scale.setScalar(.38+1.54*k);
      splash.position.set(px,n.surface+.115,pz);
      splash.material.opacity=Math.sqrt(1-k);
      spray.visible=splash.visible&&!reduced;
      spray.position.copy(splash.position);
      if(spray.visible){
        for(let i=0;i<spray.count;i++){
          const a=2.4*i,r=.15+k*(.57+i%3*.15);
          spray.setMatrixAt(i,matrix.makeScale(1-k,2.1*(1-k),1-k)
            .setPosition(Math.sin(a)*r,4*k*(1-k)*(.25+.14*(i%4)),Math.cos(a)*r));
        }
        spray.instanceMatrix.needsUpdate=true;
      }
    }else{
      const sign=down?-1:1,base=s.y+Math.min(0,h);
      const climb=smooth(.19,.81,u),level=down?1-climb:climb;
      const approach=smooth(0,.2,u),exit=smooth(.8,1,u);
      const along=(n.mid-sign*(.94-.49*level))*approach;
      const dist=along+(d-along)*exit;
      p.set(s.x+dx*dist,base+1.5*level,s.z+dz*dist);
      if(n.fixed)p.lerp(b.start,1-approach);
      const turn=n.fixed?0:smooth(.68,.81,phase),reach=n.fixed?0:smooth(.76,.85,phase)-smooth(.855,.965,phase);
      const lift=smooth(.855,.985,phase);
      // Step off facing away on either bank, then turn to face the rail.
      // Coming down, turn out only after both boots clear the last rung.
      pip.rotation.y=n.yaw+Math.PI*(turn+(down?1-(n.fixed?smooth(.81,1,u):smooth(.53,.68,phase)):0));
      const lean=down?.36:.86,stoop=hip-(down?.09:.24)*reach;
      if(live){
        const beat=reduced?0:Math.sin(level*5*Math.PI)*plant;
        strideBody(r,stoop,.14*plant+lean*reach,.12*beat,.075*beat,0,
          -.18*plant+.32*reach,.32*Math.sin(Math.PI*turn));
        for(const l of limbs){
          if(l.arm){
            const hold=plant+reach;
            morningHands.reach(l,hand.set(-l.s*.32,.66+.43*hold+.18*beat*l.s-.39*reach,
              .07+.22*plant+.51*reach));
          }else strideLeg(l,stoop,.14*plant,.12*plant-.11*l.s*beat,0);
        }
      }
      if(!n.fixed){
        ladder.visible=phase<1;
        ladder.rotation.set(.31,n.yaw+(down?Math.PI:0),0,'YXZ');
        ladder.scale.setScalar((.01+.99*smooth(0,.17,u))*(1-.44*lift));
        ladder.position.set(cx-sign*dx*.61,base,cz-sign*dz*.61);
        if(phase>.76){
          // Pivot around the rung within reach, so collecting from above
          // pulls the ladder up over the lip instead of through the cliff.
          const rung=down?.83:1.79;
          tip.set(0,rung,0).applyQuaternion(ladder.quaternion).add(ladder.position);
          if(live){
            arm.chain[2].updateWorldMatrix(true,false);
            arm.chain[2].localToWorld(hand.set(-arm.s*.054,-.056,.003));
          }else hand.set(p.x+.32*dz,p.y+.72,p.z-.32*dx);
          if(live){
            const other=arm.partner.chain[2];
            other.updateWorldMatrix(true,false);
            other.localToWorld(lower.set(arm.s*.054,-.056,.003));
            hand.lerp(lower,.5*(1-smooth(.855,.92,phase)));
          }
          tip.lerp(hand,smooth(.805,.86,phase));
          ladder.rotation.set(-.31*sign+(.18+.31*sign)*lift,n.yaw+Math.PI-1.42*smooth(.855,.929,phase),0,'YXZ');
          ladder.position.copy(tip).sub(axis.set(0,(rung+(.83-rung)*lift)*ladder.scale.y,0).applyQuaternion(ladder.quaternion));
          if(!b.packed&&phase>=.855){b.packed=true;brookSound('basket');}
        }
      }
    }
    if(!b.hit&&u>=.18){brookSound(pole?'water':'basket');b.hit=true;}
    const k=smooth(.52,.98,u);
    if(!pole&&b.flank===undefined){
      // Keep the pup on the side it approached from on a return trip.
      const otherX=n.pos[0]-dz*n.side,otherZ=n.pos[1]+dx*n.side;
      b.flank=((b.pup.x-s.x)*dz-(b.pup.z-s.z)*dx)*n.side<0&&
        Number.isFinite(m.support.step(s,otherX,otherZ))&&Math.abs(at(otherX,otherZ)-s.y-h)<.08?-n.side:n.side;
    }
    const flank=b.flank??n.side;
    const q=dog.g.position;
    q.set(n.pos[0]+dz*flank,0,n.pos[1]-dx*flank);
    q.y=at(q.x,q.z);
    // Line up beside the takeoff before jumping so a trailing pup
    // never cuts diagonally across the ladder or the planted pole.
    const a=s.x+dz*flank,c=s.z-dx*flank;
    if(Number.isFinite(m.support.step(s,a,c))){
      axis.set(a,at(a,c),c).lerp(b.pup,1-smooth(0,.42,u));
      q.lerp(axis,1-k);
    }else q.lerp(b.pup,1-k);
    if(!reduced)q.y+=4*k*(1-k)*(pole?1.36:down?.59:1.24);
    b.bound=k;
    dog.g.rotation.y=n.yaw;
    if(u===1)p.set(n.pos[0],at(...n.pos),n.pos[1]);
  }
  // The mitten is inside a non-uniformly scaled rig. Measure the actual
  // world shaft axis, then scale about the grip so the palm stays put.
  function carryPole(tool){
    tool.updateWorldMatrix(true,false);
    const length=axis.setFromMatrixColumn(tool.matrixWorld,1).length();
    const scale=tool.scale.y*poleScale/length;
    tool.position.add(axis.set(0,.87*(tool.scale.y-scale),0).applyQuaternion(tool.quaternion));
    tool.scale.y=scale;
  }
  return {aim,pose,frame,carryPole,fit};
}

// Apply after normal gait has sampled the route so its planted stance
// cannot overwrite the tuck. The feet extend just before contact.
function morningBound(b){
  if(reduced||!dog.body)return;
  const k=b.bound,air=Math.sin(Math.PI*k);
  const descending=b.n.kind==='ladder'&&b.n.h<0;
  dog.g.rotation.y=b.n.yaw+(descending?.64*air*Math.sign(b.flank):0);
  dog.body.rotation.x=descending?.67*air:-.58*Math.sin(Math.PI*2*k);
  if(descending)dog.head.rotation.x=.22*air;
  dog.body.position.set(0,.06*air,0);
  for(const leg of dog.legs){
    leg.rotation.x=air*(leg.position.z>0?(descending?-1.44:-1.06):1.14);
    leg.scale.y=1-.27*air;
  }
}
