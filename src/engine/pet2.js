/* The default look shares seven moving parts between the two companion designs.
   Build directly on the existing pivots so carried items and bags stay attached. */
function companionArt(d, meshes) {
  const cat = d.kind === 'cat', coat = cat ? '#ed933d' : '#df9947';
  const dark = cat ? '#ac5026' : '#914421', cream = '#fff0c9';
  const line = .008, B = [], H = [], face = [], tail = [];
  const ball = (x,y,z,w=10,h=7) => p2Ball(1,x,y,z,w,h);
  function paint(list,g,col,x=0,y=0,z=0,felt=1) {
    g.computeBoundingBox();
    const {min,max} = g.boundingBox;
    p2Paint(g, typeof col === 'function' ? col : p2G(col,min.y,max.y,.72,1.08));
    g.userData.felt = felt;
    list.push(g.translate(x,y,z));
  }
  function join(parent,list,detail) {
    const m = p2Mesh(parent,list,line,null,detail);
    meshes.push(m);
    return m;
  }
  const ivory = new T.Color(cream), stripe = new T.Color(dark);
  paint(B,ball(cat ? .139:.19,cat ? .136:.172,cat ? .26:.314,14,10),(x,y,z,c)=>{
    c.set(coat).lerp(ivory,1-p2S(-.11,-.025,y));
    if (cat) c.lerp(stripe,.76*p2S(.25,.95,Math.cos(z*47+5*y))*p2S(-.04,.073,y));
    c.multiplyScalar(.83+y*1.35);
  },0,cat ? .31:.38,-.02);
  paint(B,ball(cat ? .116:.162,cat ? .145:.186,.135),cream,0,cat ? .324:.408,cat ? .158:.18);
  join(d.body,B);

  // Broad cheeks, a narrowing blaze on the pup and three cinnamon tabby stripes.
  const skull = ball(cat ? .19:.198,cat ? .155:.181,cat ? .157:.179,28,16);
  const pos = skull.attributes.position;
  for(let i=0;i<pos.count;i++) pos.setX(i,pos.getX(i)*(1-.68*pos.getY(i)));
  skull.computeVertexNormals();
  paint(H,skull,(x,y,z,c)=>{
    c.set(coat);
    const a = Math.abs(x);
    if(cat) {
      const t = Math.min(a,Math.abs(a-.062-y*.15));
      c.lerp(stripe,(1-p2S(.009,.028,t))*p2S(.04,.105,y)*p2S(-.045,.04,z));
    } else {
      c.lerp(ivory,(1-p2S(.019,.046,a+.19*y))*p2S(.012,.115,z));
    }
    c.lerp(ivory,1-p2S(-.105,-.043,y+.17*a)).multiplyScalar(.91+.98*y);
  });
  for(const s of [-1,1]) {
    if(cat) {
      const ear = (r,h) => p2Lathe([[0,0],[r,.012],[r*.83,h*.44],[r*.24,h*.96],[0,h]],12,9)
        .scale(1,1,.6).rotateZ(-s*.34);
      paint(H,ear(.077,.16),coat,s*.093,.071,-.014);
      paint(face,ear(.048,.107),'#ef8780',s*.101,.094,.009);
    } else {
      const ear = p2Lathe([[0,-.153],[.084,-.116],[.088,-.049],[.061,.071],[.035,.112],[0,.12]],12,10);
      ear.scale(.62,1,1.12).rotateX(-.22).rotateZ(s*(s<0 ? .43:.28));
      paint(H,ear,dark,s*.194,.006,-.013);
      paint(face,ball(.034,.014,.013,10,6),cream,s*.095,.093,.122,.65);
    }
    const ex=s*(cat ? .083:.089), ey=cat ? .018:.023, ez=cat ? .14:.156;
    paint(face,ball(.036,.042,.024,12,8).rotateY(s*.48),'#312022',ex,ey,ez,0);
    paint(face,ball(.012,.012,.009,8,6),'#ffffff',ex+.005,ey+.015,ez+.019,0);
    paint(H,ball(cat ? .051:.064,cat ? .039:.053,cat ? .041:.063),cream,s*(cat ? .035:.042),-.049,cat ? .14:.162);
  }
  paint(face,ball(cat ? .023:.046,cat ? .017:.031,.026),cat?'#ae504c':'#352323',0,-.026,cat ? .179:.222,0);
  paint(face,ball(.021,.022,.012,10,6),'#ed7773',0,cat?-.082:-.098,cat ? .155:.19,.2);
  face[face.length-1].userData.coat = 'skin';
  const collar = new T.TorusGeometry(cat ? .143:.175,.024,7,20).rotateX(Math.PI/2+.24);
  paint(H,collar,cat?'#29899e':'#d93032',0,cat?-.115:-.134,-.047,.4);
  collar.userData.coat = 'leather';
  paint(face,ball(.039,.039,.018),'#ffbc32',0,cat?-.179:-.209,cat ? .1:.13,.08);
  face[face.length-1].userData.coat = 'gold';
  join(d.head,H,face);

  // Sweep one continuous tail through the wag pivot, with a rounded contrasting tip.
  const path = cat ? [[0,0,0],[0,.12,-.14],[0,.31,-.17],[.055,.405,-.14],[.122,.38,-.104]]
    : [[0,0,0],[0,.115,-.135],[0,.255,-.181],[0,.338,-.13]];
  const curve = new T.CatmullRomCurve3(path.map(p=>new T.Vector3(...p)));
  const rings = 16, sides = 8;
  const tube = new T.TubeGeometry(curve,rings,1,sides,false), p = tube.attributes.position;
  const point = new T.Vector3();
  for(let i=0;i<p.count;i++) {
    const t = Math.floor(i/(sides+1))/rings, center = curve.getPointAt(t);
    const radius = (cat ? .037:.043+.035*Math.sin(Math.PI*t)) * Math.sqrt(1-p2S(.86,1,t));
    point.fromBufferAttribute(p,i).sub(center).multiplyScalar(radius).add(center);
    p.setXYZ(i,point.x,point.y,point.z);
  }
  tube.computeVertexNormals();
  paint(tail,tube,(x,y,z,c)=>{
    c.set(coat).lerp(cat?stripe:ivory,cat ? Math.max(p2S(.317,.349,y),.8*p2S(.25,.93,Math.cos(y*41))) : p2S(.18,.217,y));
  });
  join(d.tail,tail).castShadow=false;
  d.legs.forEach(l=>{
    const foot=[], len=cat ? .22:.275, r=cat ? .047:.064;
    paint(foot,p2Lathe([[0,.04],[r,.015],[r*.94,-.079],[r*.78,-len+.034],[0,-len]],9,7),coat);
    paint(foot,ball(r*1.13,.037,r*1.49,9,6),cream,0,-len,.023);
    join(l,foot).castShadow=false;
  });
}

/* ---------- the dog, second pass: the same treatment as Pip (smooth merged shapes, painted fur shading, outline, felt) ----------
   The rig is untouched: the same g / body / head / tail / legs groups, so following, barking, sleeping, petting and the
   dressing-room clone work as before. The old meshes stay in place, hidden, so look 1 can still show the old dog. */
const DOG2 = { d: dog, old: [], cur: [] };
[DOG2.d.body, DOG2.d.head, DOG2.d.tail].concat(DOG2.d.legs).forEach((gr) => gr.children.forEach((c) => { if (c.isMesh) DOG2.old.push(c); }));
function dog2Build() {
  const d = DOG2.d, look = P2_LOOKS[PIP2.v], on = !!look;
  DOG2.cur.forEach((m) => { m.parent.remove(m); m.traverse((o) => { if (o.isMesh && o.geometry) o.geometry.dispose(); }); }); DOG2.cur = [];
  DOG2.old.forEach((m) => { m.visible = !on; });
  if (PIP2.v === 2) {
    PIP2.skin = null; PIP2.fd = 1; companionArt(d,DOG2.cur);
  } else if (on) {
    PIP2.skin = null; PIP2.fd = 1; const ln = look.line * 0.8, C = '#dba65c', D = '#b9783c', Lc = '#f3d39c', keep = (m) => { DOG2.cur.push(m); return m; };
    /* fur: the coat colour, shading to the light belly colour underneath */
    const fur = (col, y0, y1, belly) => { const a = new T.Color(col), b = new T.Color(Lc); return (x, y, z, c) => { const q = Math.max(0, Math.min(1, (y - y0) / (y1 - y0))); c.copy(a); if (belly) c.lerp(b, belly * (1 - p2S(0.05, 0.5, q))); c.multiplyScalar(0.8 + 0.26 * q); }; };
    let g, L = [], X = [];
    g = p2Ball(0.2, 0.95, 0.85, 1.45, 18, 12); g.translate(0, 0.38, -0.02); p2Paint(g, fur(C, 0.21, 0.55, 0.7)); L.push(g);
    g = p2Ball(0.155, 1, 1.05, 0.9, 14, 10); g.translate(0, 0.42, 0.2); p2Paint(g, fur(Lc, 0.26, 0.58, 0)); L.push(g);
    g = p2Ball(0.13, 1, 1, 0.9, 12, 8); g.translate(0, 0.4, -0.24); p2Paint(g, fur(C, 0.27, 0.53, 0.4)); L.push(g);
    keep(p2Mesh(d.body, L, ln));
    L = []; X = [];
    g = p2Ball(0.168, 1, 0.95, 1, 18, 14); p2Paint(g, fur(C, -0.16, 0.16, 0)); L.push(g);
    g = p2Ball(0.1, 0.9, 0.68, 1, 12, 10); g.translate(0, -0.045, 0.13); p2Paint(g, fur(Lc, -0.12, 0.03, 0)); L.push(g);
    g = p2Ball(0.034, 1.25, 0.85, 1, 10, 8); g.translate(0, -0.008, 0.226); p2Paint(g, p2G('#2a2220', -0.04, 0.03, 0.9, 1.5)); g.userData.felt = 0.1; X.push(g);
    [-1, 1].forEach((s) => { g = p2Ball(0.08, 0.42, 1.3, 0.9, 10, 10); g.rotateZ(s * 0.3); g.translate(s * 0.158, -0.045, -0.02); p2Paint(g, fur(D, -0.16, 0.06, 0)); L.push(g); });
    g = new T.TorusGeometry(0.135, 0.026, 8, 18); g.rotateX(Math.PI / 2 + 0.25); g.translate(0, -0.13, -0.04); p2Paint(g, p2G('#d8423a', -0.17, -0.09, 0.82, 1.06)); g.userData.felt = 0.5; L.push(g);
    g = p2Lathe([[0, -0.008], [0.03, -0.008], [0.034, 0], [0.03, 0.008], [0, 0.008]], 12, 0); g.rotateX(Math.PI / 2); g.translate(0, -0.2, 0.092); p2Paint(g, p2G('#f2c14a', -0.24, -0.16, 0.86, 1.1)); g.userData.felt = 0.1; X.push(g);
    keep(p2Mesh(d.head, L, ln, null, X));
    [-1, 1].forEach((s) => { const e = new T.Mesh(new T.SphereGeometry(0.027, 10, 8), ink); e.position.set(s * 0.07, 0.035, 0.14); d.head.add(e); keep(e);
      const hl = new T.Mesh(new T.SphereGeometry(0.009, 6, 4), p2White); hl.position.set(0.008, 0.01, 0.021); e.add(hl); });
    L = []; for (let k = 0; k < 4; k++) { g = p2Ball(0.058 - k * 0.007, 0.8, 0.8, 1.35, 10, 8); g.translate(0, k * 0.035, -0.05 - k * 0.075); p2Paint(g, fur(k > 1 ? Lc : C, k * 0.035 - 0.05, k * 0.035 + 0.05, 0)); L.push(g); }
    keep(p2Mesh(d.tail, L, ln)).castShadow = false;
    d.legs.forEach((l) => { L = []; g = p2Lathe([[0, 0.03], [0.04, 0.02], [0.05, -0.02], [0.046, -0.16], [0.042, -0.26], [0, -0.275]], 10, 10); p2Paint(g, fur(C, -0.3, 0.03, 0)); L.push(g);
      g = p2Ball(0.05, 1, 0.62, 1.32, 10, 8); g.translate(0, -0.278, 0.016); p2Paint(g, fur(Lc, -0.31, -0.25, 0)); L.push(g); keep(p2Mesh(l, L, ln)).castShadow = false; });
  }
  /* the dressing room keeps a posed copy of the pet: make it copy the new look */
  try { if (ED.dog && ED.dogKind === 'dog') { ED.sc.remove(ED.dog.g); ED.dog = null; ED.dogKind = null; if (ED.on) edPetClone(); } } catch (e) {}
}
{ const s0 = pip2Set; pip2Set = function (v) { s0(v); dog2Build(); }; }
dog2Build();
if (window.__farmTest && window.__p2) window.__p2.dshot = (ang, dist) => { const c = new T.PerspectiveCamera(30, 1, 0.1, 100), p = DOG2.d.g.position; c.position.set(p.x + Math.sin(ang) * dist, 0.9, p.z + Math.cos(ang) * dist); c.lookAt(p.x, 0.4, p.z); const r0 = DOG2.d.g.rotation.y; DOG2.d.g.rotation.y = 0; DOG2.d.g.updateMatrixWorld(true); const s = renderer.getSize(new T.Vector2()); c.aspect = s.x / s.y; c.updateProjectionMatrix(); renderer.render(sc, c); const u = canvas.toDataURL('image/png'); DOG2.d.g.rotation.y = r0; return u; };
