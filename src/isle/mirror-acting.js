// Leon's fitting-room reactions. Angles are local radians added to the
// freshly sampled Blender idle. See docs/ANIMATION.md for the acting beats.
function mirrorActing(bones,face,look){
  const {Spine:body,Skull:head,Hips:hips}=bones;
  const left=bones['Arm.L'],right=bones['Arm.R'],elbow=bones['Forearm.R'];
  const thigh=bones['Thigh.R'],knee=bones['Shin.R'],foot=bones['Ankle.R'];
  const support=bones['Thigh.L'],ankle=bones['Ankle.L'];
  const joints=Object.values(bones),last=joints.map(b=>b.quaternion.clone());
  const origin=new T.Vector3(),plant=new T.Vector3(),moved=new T.Vector3();
  let action='',skirt=null,blend=false,oldSide=0,oldFront=0;
  // Shear from the waistband so the hem follows the moving knee without
  // pulling the top edge out of the shirt. Release it before gameplay.
  function release(){
    if(!skirt)return;
    skirt.matrixAutoUpdate=true;
    skirt.updateMatrix();
    skirt=null;
  }
  function start(type){
    blend=!!action&&!!type;
    if(blend){
      origin.copy(hips.position);
      for(let i=0;i<joints.length;i++)last[i].copy(joints[i].quaternion);
    }
    oldSide=skirt?-skirt.matrix.elements[4]:0;
    oldFront=skirt?-skirt.matrix.elements[6]:0;
    release();
    action=type;
    if(type==='legs'||type==='shoes')skirt=hips.getObjectByName('closet-skirt');
  }
  // Sample the ankle in actor space, independent of the player's drag.
  function pivot(out){
    return out.copy(ankle.position).applyQuaternion(bones['Shin.L'].quaternion)
      .add(bones['Shin.L'].position).applyQuaternion(support.quaternion).add(support.position);
  }
  function apply(ms){
    if(!action)return false;
    const t=ms/(action==='shoes'?1480:action==='legs'?1320:action==='coat'?1370:action==='specs'?1050:1190);
    if(t>=1){release();action='';return false;}
    const glance=smooth(0,.17,t)-smooth(.51,.72,t);
    const show=smooth(.12,.37,t)-smooth(.68,.95,t);
    const twist=smooth(.32,.54,t)-smooth(.55,.78,t);
    const proud=smooth(.54,.73,t)-smooth(.76,1,t);
    const brim=!!look.clothes.hat;
    let side=0,front=0;
    if(action==='shoes'){
      // Roll onto the left foot. Counter-rotate its ankle and translate
      // the hips by the exact displacement, keeping the sole planted.
      const shift=smooth(.04,.23,t)-smooth(.78,1,t);
      // Let the shoulders and head catch up as the shoe lands.
      const land=smooth(.79,.88,t)-smooth(.88,1,t);
      const nod=smooth(.83,.91,t)-smooth(.91,1,t);
      body.rotation.x+=.12*land;
      head.rotation.x+=.16*nod;
      elbow.rotation.x-=.4*twist+.23*land;
      pivot(plant);
      side=.135*shift;front=.42*show;
      support.rotation.z+=.205*shift;
      ankle.rotation.z-=.205*shift;
      hips.position.add(plant.sub(pivot(moved)));
      body.rotation.x+=.18*glance-.08*proud;
      body.rotation.z+=.08*shift;
      head.rotation.x+=(brim?.205:.49)*glance-.13*proud;
      head.rotation.y+=.32*glance;
      // Keep the knee behind a rigid hem. Lead with the toe instead.
      thigh.rotation.x-=(skirt?.55:1.13)*show;
      thigh.rotation.z+=.2*shift+(skirt?.025:.03)*show;
      foot.rotation.z-=.2*shift;
      knee.rotation.x+=(skirt?.045:.79)*show;
      foot.rotation.x+=.16*show-.32*twist;
      foot.rotation.y+=.72*twist-.19*show;
      left.rotation.z-=.44*shift;
      right.rotation.z+=.43*show;
    }else if(action==='legs'){
      // Check the fit down one side, then show the opposite side.
      head.rotation.x+=(brim?.25:.43)*glance-.14*proud;
      head.rotation.y-=.36*glance;
      body.rotation.y+=.54*show-.92*twist;
      body.rotation.z+=.12*show-.2*twist;
      left.rotation.z-=(skirt?.88:.5)*show;
      right.rotation.z+=(skirt?.88:.35)*show;
      side=.19*show+.055*(smooth(.5,.65,t)-smooth(.7,.82,t));
      front=.19*twist;
      thigh.rotation.z+=(skirt?.22:.35)*show;
      thigh.rotation.x-=.33*twist;
      knee.rotation.x+=.55*twist;
      foot.rotation.y+=.36*show;
    }else if(action==='hat'||action==='specs'){
      const hat=action==='hat';
      head.rotation.y+=(hat?.58:.35)*show-(hat?1.05:.64)*twist;
      head.rotation.z+=(hat?.22:-.13)*show-.23*twist;
      head.rotation.x+=(hat?.26:.15)*glance-.14*proud;
      body.rotation.y+=.12*show-.22*twist;
      // Lift from the shoulder first, then fold the forearm by the temple.
      const reach=smooth(.07,.31,t)-smooth(.49,.74,t);
      const fold=reach*(2-reach);
      right.rotation.z+=(hat?1.57:1.37)*reach;
      right.rotation.x-=.64*fold;
      elbow.rotation.z+=1.06*fold;
      elbow.rotation.x-=1.12*fold;
    }else if(action==='off'){
      head.rotation.y+=.24*show-.48*twist;
      head.rotation.z+=.16*proud;
      head.rotation.x+=.18*glance;
    }else{
      // Check a sleeve, spread a blouse, or open both arms for a jacket.
      const coat=action==='coat',blouse=action==='blouse';
      body.rotation.y+=(blouse?-.45:.25)*show+(blouse?.76:-.52)*twist;
      head.rotation.x+=(brim?.2:.34)*glance-.17*proud;
      head.rotation.y+=(blouse?-.28:.44)*glance;
      head.rotation.z+=.14*proud;
      right.rotation.z+=(coat?1.06:blouse?.68:.88)*show;
      left.rotation.z-=(coat?1.06:blouse?.68:.22)*show;
      if(blouse){
        left.rotation.x-=.54*show;
        bones['Forearm.L'].rotation.x-=.98*show;
        right.rotation.z-=.47*show;
        head.rotation.z-=.18*glance;
      }
      right.rotation.x-=.35*show;
      elbow.rotation.x-=(coat?.17:.51)*show;
    }
    if(skirt){
      const carry=blend?1-smooth(0,.15,t):0;
      side+=(oldSide-side)*carry;front+=(oldFront-front)*carry;
      skirt.matrixAutoUpdate=false;
      skirt.matrix.set(1,-side,0,.08*side, 0,1,0,skirt.position.y, 0,-front,1,.08*front, 0,0,0,1);
      skirt.matrixWorldNeedsUpdate=true;
    }
    if(blend){
      const weight=1-smooth(0,.15,t);
      hips.position.lerp(origin,weight);
      for(let i=0;i<joints.length;i++)joints[i].quaternion.slerp(last[i],weight);
      if(!weight)blend=false;
    }
    // A smile while looking, surprise, then a short closed-eye grin.
    const wow=action!=='off'&&t>.42&&t<.6;
    face.offset.set(wow||t>.71&&t<.8?.5:0,wow?.5:0);
    return true;
  }
  return {start,apply};
}
