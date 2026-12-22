// Bake opposing light directions once. The sun can move without per-frame ray marching.
function islandCloudRelief(){
  const w=1024,h=256,z=new Float32Array(w*h),pixels=new Uint8Array(w*h*4);
  let seed=3412;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  function billow(cx,cy,rx,ry,front){
    for(let y=Math.max(0,Math.floor(cy-ry));y<Math.min(h,cy+ry);y++)
      for(let x=Math.floor(cx-rx);x<cx+rx;x++){
        const d=1-((x-cx)/rx)**2-((y-cy)/ry)**2;
        if(d<=0)continue;
        const i=y*w+(x&1023),a=front+Math.sqrt(d)*Math.min(rx,ry),b=z[i];
        z[i]=b?Math.max(a,b)+Math.max(0,7-Math.abs(a-b))**2/28:a;
      }
  }
  for(const [x,y,r] of [[45,58,43],[172,68,54],[259,91,67],[302,154,62],[352,79,51],[410,50,32],[448,42,18],[621,59,39],[701,116,69],[755,155,56],[797,80,54],[852,57,38],[944,45,24]]){
    billow(x,y,r*1.25,r,3);
    for(let j=0;j<20;j++){
      const a=rand()*6.283,t=.5+rand()*.48,k=r*(.19+rand()*.41),u=x+Math.cos(a)*r*t*1.11,v=y+Math.sin(a)*r*t*.84;
      billow(u,v,k*1.15,Math.min(k,Math.max(4,v-14)),r*(1-t)*.86+rand()*r*.33);
    }
  }
  function light(x,y,side,dx,dy){
    const height=z[y*w+x];let shadow=0;
    for(let t=4;t<100;t+=5){
      const row=y+Math.round(.73*t);if(row>=h)break;
      shadow=Math.max(shadow,(z[row*w+((x+t*side)&1023)]-height)/t);
    }
    const slope=(.54-side*dx-.82*dy)/Math.sqrt(1+dx*dx+dy*dy);
    return clamp(.38+.44*slope-.31*shadow,0,1);
  }
  for(let y=1;y<h-1;y++)for(let x=0;x<w;x++){
    const i=y*w+x;if(!z[i])continue;
    const dx=(z[y*w+((x+1)&1023)]-z[y*w+((x-1)&1023)])*.5,dy=(z[i+w]-z[i-w])*.5;
    const a=smooth(8,38,y)*(1-smooth(225,254,y));
    pixels.set([255*a*light(x,y,-1,dx,dy),255*a*light(x,y,1,dx,dy),a*Math.min(255,y*1.8),255*a],4*i);
  }
  for(const k of [4,4*w]){
    const src=pixels.slice();
    for(let i=k*2;i<src.length-2*k;i++)pixels[i]=(src[i-2*k]+4*src[i-k]+6*src[i]+4*src[i+k]+src[i+2*k])/16;
  }
  const tex=new T.DataTexture(pixels,w,h,T.RGBAFormat);
  tex.wrapS=T.RepeatWrapping;tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;
  tex.generateMipmaps=tex.needsUpdate=true;return tex;
}
Object.assign(SKYU,{
  uRelief:{value:islandCloudRelief()},uSkyBend:{value:new T.Vector4()},
  uSkyAxis:{value:new T.Vector2(0,-1)},uSkyWeather:{value:new T.Vector3()}
});
sky.material.fragmentShader=sky.material.fragmentShader
.replace('void main(){',`
uniform sampler2D uRelief;
uniform vec4 uSkyBend;
uniform vec2 uSkyAxis;
uniform vec3 uSkyWeather;
vec3 bank(vec3 skyColor,vec2 uv,float strength,vec3 shadow,vec3 light,float side){
  vec4 b=texture2D(uRelief,uv);b.rgb/=max(b.a,.035);
  float direct=mix(b.r,b.g,side);
  float tone=.07+.16*b.b+.32*direct+.21*smoothstep(.24,.57,direct)+.21*smoothstep(.55,.89,direct);
  return mix(skyColor,mix(shadow,light,tone),strength*b.a);
}
void main(){`)
.replace('float e = (d.y - uHz) / (1.0 - uHz);',`
float hz=uHz,radial=max(.001,length(d.xz));vec2 az=d.xz/radial;
if(uSkyBend.z>0.){
  float slope=-dot(uSkyBend.xy,az)-sqrt(dot(uSkyBend.zw,az*az));
  hz=clamp(slope*inversesqrt(1.+slope*slope),-.6,0.)-.01;
}
float e=(d.y-hz)/(1.-hz);`)
.replace(/\/\* clouds on a flat[\s\S]*?(?=\/\* stars behind)/,'')
.replace(/vec3 q = floor\(d \* 220\.0\);[^\n]*/,`vec2 cell=d.xz/(d.y+.55)*17.,id=floor(cell),jig=vec2(h2(id+3.1),h2(id+7.7))*.6-.3;
        // Round stars of different sizes. The old ones were square cells.
        float big=pow(h2(id+1.3),3.),far=length(fract(cell)-.5-jig),q0=.055+.085*big;
        vec3 q=vec3(id,id.x);
        float st=step(.52,h2(id+5.9))*(.45+.55*big)*(1.-smoothstep(q0*.45,q0,far))*uNight*smoothstep(.05,.3,e);`)
.replace('col = mix(col, cc, a);',`
float rain=uSkyWeather.x,snow=uSkyWeather.y,warm=uSkyWeather.z;
float cover=max(smoothstep(.2,.98,uCover),max(rain,snow)*.94),side=smoothstep(-.65,.65,uSun.x);
vec3 sunset=mix(vec3(.94,.56,.39),vec3(.83,.62,.48),rain);
col=mix(col,sunset,warm*.61*(1.-smoothstep(.0,.155,e)));
vec3 shade=mix(vec3(.46,.61,.8),vec3(.115,.155,.235),cover);
shade=mix(shade,vec3(.235,.24,.335),warm*.73);
vec3 bright=mix(vec3(1.,.985,.93),vec3(.57,.63,.72),rain);
bright=mix(bright,sunset,warm);
shade=mix(shade,vec3(.40,.49,.62),snow*.86);
bright=mix(bright,vec3(.91,.94,1.),snow*.83);
shade=mix(shade,top*.68,uNight);bright=mix(bright,hor*.64+vec3(.028,.035,.075),uNight);
float x=atan(d.x,-d.z)*.63661977+.5,y=(d.y-uHz)/max(.7,radial)*2.55,lowY=y;
if(uSkyBend.z>0.)lowY=(d.y-hz)*2.55/max(.64,radial*mix(1.,max(.72,dot(az,uSkyAxis)),.68));
float wind=.011*uWind.x+.004*uWind.y;
vec2 p=vec2(x+wind,y);
vec2 jitter=vec2(vn(p*vec2(67.,18.)),vn(p*vec2(87.,22.)+17.))-.5;
jitter+=.36*(vec2(vn(p*vec2(180.,45.)),vn(p*vec2(215.,53.)+9.))-.5);
p+=jitter*vec2(.009,.036);
float haze=smoothstep(.008,.072,e),bankY=p.y+lowY-y,towers=p.x-(1.-cover)*.055*sin(12.56637*p.x);
col=bank(col,vec2(p.x*2.+.46-wind,bankY*3.1),(.26+.3*cover)*haze,shade,bright,side);
col=bank(col,vec2(p.x+.36+wind*.4,(p.y-.32)*1.78),.38*cover,shade,bright,side);
col=bank(col,vec2(towers,(mix(p.y,bankY,.68)-.066)*mix(2.85,1.31,cover)),haze*(.66+.30*cover),shade,bright,side);
col=bank(col,vec2(p.x*2.-.1+wind*.6,bankY*2.9),.43*cover*haze,mix(shade,hor,.38),bright,side);`);
skyFrag=sky.material.fragmentShader;
