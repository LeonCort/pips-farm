// Leon, Dec 19. Two level meadows upstream of the original fishing bank.
// The same rounded outlines drive the coloured cut, foot stops and ladders.
function morningHeadwaters(plan){
  const rise=terrainLevelY(2),base=.57,bridge=-5,clock={value:0};
  const shelves=[[-2,-17.95,22,5.15],[-1,-19.8,14,2.2]];
  const falls=[-10,4],ladders=[-5,0];
  function rim(x,z,i){
    const s=shelves[i],a=Math.abs(x-s[0])-s[2]+1.8,b=Math.abs(z-s[1])-s[3]+1.8;
    return Math.min(0,Math.max(a,b))+Math.hypot(Math.max(0,a),Math.max(0,b))-1.8+
      .32*Math.sin(x*.72+i)*smooth(1,3,Math.abs(x-ladders[i]))*smooth(1.5,3,Math.min(Math.abs(x+10),Math.abs(x-4)));
  }
  function brook(x,z){
    return Math.hypot(Math.min(Math.abs(x+10),Math.abs(x-4)),Math.max(0,-19.7-z,z+(x<0?8.1:10))) - 1.03;
  }
  function height(x,z){
    if(z> -8)return 0;
    return rise*(2-smooth(-.32,.32,rim(x,z,0))-smooth(-.32,.32,rim(x,z,1)))-(.43+.55*smooth(-11.8,-9,z))*(1-smooth(-.18,.24,brook(x,z)));
  }
  const deckClear=(x,z)=>Math.abs(x-bridge)<1.22&&z>-9.84&&z< -2.35;
  const span=(x,z)=>Math.abs(x-bridge)<.86&&z>=-9.4&&z<=-2.8;
  // The boots follow the ladder in front of the earth cut. Keep the
  // approach clear on both sides so a sideways step cannot leave midair.
  function rung(x,z){
    if(z< -18||z> -11)return -1;
    const i=z< -15?1:0,d=z-shelves[i][1]-shelves[i][3];
    return Math.abs(x-ladders[i])<=.44&&d>=-.34&&d<=.91?i:-1;
  }
  function floor(x,z,at){
    if(span(x,z))return .64;
    const i=rung(x,z);
    if(i<0)return at(x,z);
    const d=z-shelves[i][1]-shelves[i][3];
    return base+rise*(i+clamp((.88-d)/.82,0,1));
  }
  function pose(p){
    const i=rung(p.x,p.z);
    if(i<0||!PIP2.refs)return;
    const h=p.y-base-i*rise;
    if(h<.02||h>rise-.02)return;
    pip.rotation.y=Math.PI;
    const phase=reduced?0:Math.sin(h*Math.PI/.25);
    for(const l of limbs)if(l.bend){
      const step=l.s*phase;
      if(l.arm)l.bend(-1.68+.46*step,-2.16+.38*step,-1.7);
      else strideLeg(l,.64,.14,.12+.105*step,0);
    }
  }
  function blocked(x,z){
    if(z> -8)return false;
    if(brook(x,z)<.27)return true;
    if(rung(x,z)<0&&((Math.abs(x+5)<.65&&z>-12.8&&z< -11.9)||(Math.abs(x)<.65&&z>-17.6&&z< -16.7)))return true;
    for(let i=0;i<2;i++)if(Math.abs(rim(x,z,i))<.43&&
      (Math.abs(x-ladders[i])>.44||z<shelves[i][1]))return true;
    return false;
  }
  function paint(c,x,z,n){
    if(z> -8)return false;
    const margin=brook(x,z);
    if(margin>-.16&&margin<.22){
      c.set(margin<.02?'#825441':'#bd8456').multiplyScalar(.89+.18*n);
      return true;
    }
    for(let i=0;i<2;i++){
      const d=rim(x,z,i);
      if(Math.abs(d)>.34)continue;
      c.set(d<-.21?'#749e41':d<-.07?'#ffc985':d<.12?'#e79c63':'#b9714e')
        .multiplyScalar(.96+.067*Math.sin(5*x+3*z)+.045*n);
      return d>=-.21;
    }
    return false;
  }
  function dress(scene,piece){
    for(let i=0;i<2;i++){
      const x=ladders[i],z=shelves[i][1]+shelves[i][3],y=base+i*rise;
      for(const s of [-1,1]){
        piece(box(.12,rise+.56,.14).rotateX(-.42).translate(x+s*.49,y+.85,z+.16),'#93512b','wood');
        for(const h of [.16,1.58])piece(box(.145,.115,.16).rotateX(-.42).translate(x+s*.49,y+h,z+.16-(h-.85)*.45),'#ffc355','brass');
      }
      for(let j=0;j<6;j++)piece(box(1,.105,.15).translate(x,y+.15+j*.25,z+.51-j*.11),'#ffd184','wood');
    }
    for(let j=0;j<17;j++){
      const z=-9.3+j*.4;
      piece(box(1.94,.135,.385).translate(bridge,base,z),j%3?'#d18b4d':'#e9ad63','wood');
      if(j%4===0)for(const s of [-1,1]){
        piece(cyl(.09,.12,.87,8).translate(bridge+s*.94,base+.08,z),'#854629','wood');
        piece(cyl(.11,.11,.11,8).translate(bridge+s*.94,base+.43,z),'#ffce77','rope');
      }
    }
    for(const s of [-1,1])piece(box(.095,.095,6.65).translate(bridge+s*.94,base+.34,-6.1),'#aa602f','wood');
    // One indexed water skin. Bake bank depth and flow coordinates once.
    const xyz=[],uv=[],rgb=[],idx=[],color=new T.Color();
    function strip(rows,cols,point){
      const offset=xyz.length/3;
      for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
        point(i/cols,j/rows);
        if(i&&j){
          const k=offset+j*(cols+1)+i;
          idx.push(k-cols-2,k-1,k-cols-1,k-cols-1,k-1,k);
        }
      }
    }
    function vertex(x,y,z,u,v,tint){
      xyz.push(x,y,z);uv.push(u,v);color.set(tint).toArray(rgb,rgb.length);
    }
    // A clipped grid follows even the sharp elbow in the west.
    const nodes=new Map(),bankTint=new T.Color('#83e1ce'),wetBank=new T.Color('#287e82');
    function node(x,z){
      const key=x*1000+z;
      if(!nodes.has(key)){
        nodes.set(key,xyz.length/3);
        x*=.4;z*=.4;
        const d=plan.bank(x,z),mouth=smooth(-6,-2,plan.edge(x,z));
        vertex(x,-.205-.09*mouth,z,d,x< -21?z:x,'#286faa');
        color.lerp(bankTint,smooth(-1.86,-.54,d)).lerp(wetBank,.9*smooth(-.62,-.13,d)).toArray(rgb,rgb.length-3);
      }
      return nodes.get(key);
    }
    for(let x=-74;x<95;x++)for(let z=-30;z<70;z++){
      const a=x*.4+.2,b=z*.4+.2;
      if(plan.bank(a,b)>.36||plan.edge(a,b)>-2)continue;
      const k=node(x,z),l=node(x,z+1),r=node(x+1,z),q=node(x+1,z+1);
      idx.push(k,l,r,r,l,q);
    }
    for(const x of falls){
      const end=x<0?-8.1:-10;
      for(const [z,y] of [[-16.88,base+rise-.24],[-12.08,base-.24],[end,-.205]]){
        // Break up the impact line with scallops and a thinner wake.
        // Share the water draw and animate only the crests on Full/Ultra.
        // A connected, rolling cushion tapers into the current. The
        // water sheet hides its back edge and the near edge dips underwater.
        strip(7,30,(u,v)=>{
          const a=u*2-1,wave=Math.sin(19*a+z)+.53*Math.cos(32*a);
          const lip=.43-.16*a*a+.072*wave;
          const h=.16*(1-.46*a*a)*Math.sin(v*Math.PI)+.017*wave-.019;
          vertex(x+a*1.08,y+h,z-.19+lip*v*1.55,10+.042*wave+.2*a,Math.sin(v*Math.PI),
            v<.4?'#b4eaf3':v<.8?'#f4ffff':'#8fe0ea');
        });
        for(let j=0;j<(gfxLow?4:11);j++){
          const seed=j+Math.floor(10*z+x),r=.056+.087*hash(seed,13);
          const cx=x+(hash(seed,27)-.5)*1.84,cz=z+.28+hash(seed,31)*.43;
          strip(2,6,(u,v)=>{
            const a=u*Math.PI*2;
            vertex(cx+r*v*1.35*Math.cos(a),y+.044-.054*v,
              cz+r*v*.71*Math.sin(a),10+hash(seed,17),1-v,'#d7fafa');
          });
        }
        // Curved fragments, broken in the middle to keep the fish visible.
        if(!gfxLow)for(const side of [-1,1])strip(1,12,(u,v)=>{
          const a=.12+u*1.23,r=.82+.04*v*Math.sin(u*Math.PI);
          vertex(x+side*r*Math.sin(a),y+.018,z+r*Math.cos(a),12+side*.1,u,'#a8e8ec');
        });
        for(const s of [-1,1]){
          const seed=Math.round(x+z*4)+s;
          for(let j=0;j<(hash(seed,19)>.5?2:1);j++){
            const r=.16+.18*hash(j+seed,41);
            piece(stoneForm(r,92+j+seed,true).scale(1.12,.84,1).translate(x+s*(1.22+.24*j),
              y+(z===end?.08:.18),z-.19+.39*j+.24*hash(seed,87)),j?'#978376':'#625c5b','stone');
          }
        }
      }
      const rows=[[-20.65,3.33,.25],[-20.4,3.33,.77],[-19.8,3.33,1.03]];
      for(let i=1;i>=0;i--){
        const z=shelves[i][1]+shelves[i][3],y=base+i*rise-.24;
        rows.push([z-.52,y+rise,1.03],[z-.18,y+rise,1.04],[z+.03,y+rise-.045,1.06],[z+.22,y+rise-.14,1.08],
          [z+.36,y+rise-.32,1.09],[z+.58,y+.1,1.13],[z+.68,y,1.16],[z+1,y,1.03]);
      }
      rows.push([end-.48,.26,1.06],[end-.24,.14,1.07],[end,-.19,1.12]);
      strip(rows.length-1,12,(u,v)=>{
        const [z,y,w]=rows[Math.round(v*(rows.length-1))],s=2*u-1;
        vertex(x+s*w,y,z+.065*Math.sin(s*5+z),4+s,z-y,Math.abs(s)>.9?'#aff7ed':'#429fce');
      });
    }
    const geo=new T.BufferGeometry();
    for(const [key,data,n] of [['position',xyz,3],['uv',uv,2],['color',rgb,3]])geo.setAttribute(key,new T.Float32BufferAttribute(data,n));
    geo.setIndex(idx);geo.computeVertexNormals();
    const mat=islandTint('water',{vertexColors:true,side:T.DoubleSide});
    mat.userData.noSnow=1;
    if(!gfxLow){
      const old=mat.onBeforeCompile;
      mat.customProgramCacheKey=()=> 'morningCurrent';
      mat.onBeforeCompile=function(sh,r){
        old.call(this,sh,r);sh.uniforms.streamTime=clock;
        sh.vertexShader='uniform float streamTime; varying vec2 vStream;\n'+islandPatch(sh.vertexShader,'#include <begin_vertex>','#include <begin_vertex>\nvStream=uv; if(uv.x>11.) transformed.z+=.078*sin(streamTime*3.+uv.x*7.+uv.y); else if(uv.x>9.)transformed.y+=uv.y*.025*sin(streamTime*5.+uv.x*19.);');
        sh.fragmentShader='varying vec2 vStream; uniform float streamTime;\n'+islandPatch(sh.fragmentShader,'#include <color_fragment>',`#include <color_fragment>
          float a=vStream.x, b=vStream.y-streamTime*(a>2.?1.6:.53);
          float lines=sin(38.*a+sin(2.*b))+sin(17.*a+4.*b);
          if(a>2.) lines+=.6*sin(89.*a+2.*b)+.36*sin(151.*a+3.*b);
          float lace=smoothstep(1.52,1.98,lines);
          if(a>2.&&a<6.) lace+=.37*smoothstep(-.3,1.,sin(a*67.+.6*sin(b*3.)))*(.6+.4*sin(b*4.+a*7.));
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.85,1.,1.),lace*(a>2.?.48:.22)+.045);
        `);
      };
    }
    const water=new T.Mesh(geo,mat);water.receiveShadow=true;scene.add(water);
  }
  return {height,floor,pose,deckClear,span,blocked,paint,dress,brook,anchors:[[-5,-2.7],[-5,-9.6],[-5,-11.8],[-5,-13.6],[0,-16.6],[0,-18.4]],
    tick(p,q,t){clock.value=reduced?0:t;}};
}
