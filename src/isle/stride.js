// Only the island remaster opts into these proportions. All other games and looks keep the shared builders.
const campPortrait=typeof location!=='undefined'&&['landing','green','cove'].includes(new URLSearchParams(location.search).get('opening'));
ISL.stride = {
  openSmile:campPortrait,
  look: { head: 1.115, line: 0, film: true },
  surface: () =>
    p2Surf(
      [
        [0, 0.63],
        [0.19, 0.63],
        [0.228, 0.64],
        [0.242, 0.666],
        [0.23, 0.7],
        [0.216, 0.724],
        [0.227, 0.757],
        [0.201, 0.86],
        [0.215, 0.98],
        [0.213, 1.055],
        [0.18, 1.113],
        [0.147, 1.14],
        [0.06, 1.17],
        [0, 1.18],
      ],
      0.91,
    ),
  bind: strideBind,
  arm: strideArm,
  beanie: strideBeanie,
  fringe: strideFringe,
  collar: strideCollar,
  trousers: strideTrousers,
  boot: strideBoot,
};
function strideFringe(L, hp) {
  let g;
  for (let j = 0; j < 5; j++) {
    const u = (j - 2) * 0.064;
    g = p2Ball(1, 0.052, 0.084 - 0.018 * Math.sin(j * 2), 0.034, 10, 7);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      let t = pos.getY(i) / 0.09;
      pos.setX(i, pos.getX(i) * (0.73 + 0.32 * t) + 0.019 * t * t);
    }
    g.rotateZ(0.56);
    g.translate(u, 0.24 + 0.015 * Math.cos(j * 2), 0.251 - u * u * 1.65);
    g.computeVertexNormals();
    p2Paint(g, hp(0.13, 0.31));
    L.push(g);
  }
}
function strideBoot(L, shoe, k, sole) {
  if(campPortrait){
    const ankle=p2Lathe([[.077,-.59],[.082,-.5],[.09,-.449],[.073,-.43]],14);
    L.push(p2Paint(ankle,p2G(shoe,-.59,-.43,.88,1.12)));
    sole(p2Mix(shoe,'#c19974',.5),.035);
    return;
  }
  let g;
  g = p2Lathe(
    [
      [0.081, -0.59],
      [0.08, -0.54],
      [0.078, -0.498],
      [0.083, -0.475],
      [0.091, -0.459],
      [0.092, -0.43],
      [0.085, -0.421],
      [0.068, -0.43],
    ],
    16,
  );
  p2Paint(g, p2G(shoe, -0.59, -0.36, 0.74, 1.22));
  p2Shade(g, (x, y, z) => 1 + 0.42 * Math.exp(-Math.pow((x + 0.05) / 0.025, 2)));
  p2Shade(g, (x, y) => (y < -0.405 && y > -0.43 ? 0.65 : 1));
  L.push(g);
  g = p2Lathe(
    [
      [0.08, -0.501],
      [0.089, -0.498],
      [0.091, -0.473],
      [0.081, -0.47],
    ],
    16,
  );
  p2Paint(g, p2G('#8e5333', -0.474, -0.435, 0.76, 1.14));
  L.push(g);
  g = p2Ball(1, 0.012, 0.017, 0.024, 8, 6);
  g.translate(k ? 0.088 : -0.088, -0.483, 0.016);
  p2Paint(g, p2G('#e8ac55', -0.473, -0.435, 0.75, 1.2));
  L.push(g);
  sole(p2Mix(shoe, '#a16a38', 0.46), 0.052);
}
function strideTrousers(L, bc, ss) {
  let g;
  g = p2Lathe(
    [
      [0, 0.045],
      [0.09, 0.025],
      [0.107, -0.048],
      [0.105, -0.095],
      [0.095, -0.14],
      [0.078, -0.195],
      [0.084, -0.221],
      [0.079, -0.235],
      [0.084, -0.252],
      [0.083, -0.27],
      [0.073, -0.29],
      [0.079, -0.315],
      [0.088, -0.35],
      [0.086, -0.374],
      [0.074, -0.411],
      [0.065, -0.46],
      [0, -0.48],
    ],
    14,
    0,
  );
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = -p.getY(i),
      th = Math.exp(-Math.pow((y - 0.11) / 0.081, 2)),
      calf = Math.exp(-Math.pow((y - 0.351) / 0.055, 2));
    p.setZ(
      i,
      p.getZ(i) * (1 + 0.12 * th + 0.085 * calf) +
        0.014 * th -
        0.021 * calf +
        0.014 * Math.exp(-Math.pow((y - 0.246) / 0.045, 2)),
    );
  }
  g.computeVertexNormals();
  p2Paint(g, p2G(bc, -0.46, 0, 0.76, 1.08));
  p2Shade(
    g,
    (x, y, z) => 1 - 0.1 * Math.exp(-Math.pow((y + 0.282) / 0.017, 2)) - 0.18 * Math.exp(-Math.pow((y + 0.069) / 0.045, 2)),
  );
  L.push(g);

  if (ss !== 'stovlar') {
    g = p2Lathe(
      [
        [0.07, -0.434],
        [0.099, -0.44],
        [0.104, -0.47],
        [0.099, -0.5],
        [0.07, -0.506],
        [0, -0.506],
      ],
      12,
      8,
    );
    p2Paint(g, p2G(p2Mix(bc, '#e6edf5', 0.34), -0.51, -0.43, 0.86, 1.02));
    L.push(g);
  }
}
function strideBeanie(top, col) {
  const crown = p2Lathe(
    [
      [0.27, 0.018],
      [0.305, 0.086],
      [0.293, 0.174],
      [0.255, 0.237],
      [0.177, 0.29],
      [0.074, 0.322],
      [0, 0.325],
    ],
    64,
    12,
  );
  const p = crown.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const t = p2S(0.07, 0.33, p.getY(i));
    const rib = 1 + 0.026 * Math.cos(16 * Math.atan2(p.getX(i), p.getZ(i)));
    p.setX(i, p.getX(i) * rib - 0.089 * t);
    p.setZ(i, p.getZ(i) * rib - 0.123 * t);
  }
  crown.computeVertexNormals();
  p2Paint(crown, p2G(col, 0.04, 0.32, 0.72, 1.14));
  p2Shade(
    crown,
    (x, y, z) =>
      1 +
      0.065 * Math.cos(10 * Math.atan2(x + 0.056 * p2S(0.07, 0.33, y), z + 0.106 * p2S(0.07, 0.33, y))) -
      0.22 * p2S(0.26, 0.32, y),
  );
  const fold = p2Lathe(
    [
      [0.26, -0.055],
      [0.301, -0.059],
      [0.332, -0.036],
      [0.333, 0.027],
      [0.322, 0.066],
      [0.293, 0.079],
      [0.271, 0.062],
    ],
    80,
    10,
  );
  p2Paint(fold, p2G(col, -0.055, 0.075, 0.69, 1.15));
  p2Rib(fold, 40, 0.016, 0.155);
  const welt = new T.TorusGeometry(0.331, 0.008, 5, 64);
  welt.rotateX(Math.PI / 2);
  welt.translate(0, 0.048, 0);
  p2Paint(welt, p2G('#ffe1a0', 0.037, 0.057, 0.78, 1.03));
  const tag = p2Ball(1, 0.052, 0.044, 0.014, 10, 6);
  tag.translate(0, 0.003, 0.335);
  tag.rotateY(-0.74);
  p2Paint(tag, p2G('#76422a', -0.04, 0.04, 0.65, 1.2));
  const pin = p2Ball(1, 0.021, 0.021, 0.008, 8, 6);
  pin.translate(0, 0.004, 0.35);
  pin.rotateY(-0.74);
  p2Paint(pin, p2G('#ffd780', -0.02, 0.02, 0.72, 1.1));
  const pom = p2Ball(0.093, 1.04, 0.94, 1, 14, 9);
  pom.translate(-0.093, 0.35, -0.124);
  p2Paint(pom, p2G(p2Mix(col, '#fff4d6', 0.55), 0.26, 0.43, 0.65, 1.12));
  for (const q of [crown, fold, pom, welt, tag, pin]) {
    q.rotateX(-0.2);
    q.translate(0, 0.222, -0.015);
    top.push(q);
  }
}
function strideArm(L, sleeve, cuff, skin, wide, bands, side, X) {
  const AP = [
    [0, 0.105],
    [0.055, 0.087],
    [0.084, 0.055],
    [0.099, 0.003],
    [0.094, -0.048],
    [0.083, -0.101],
    [0.069, -0.145],
    [0.073, -0.158],
    [0.064, -0.18],
    [0.065, -0.202],
    [0.078, -0.217],
    [0.079, -0.238],
    [0.076, -0.26],
    [0.066, -0.286],
    [0.077, -0.294],
    [0.068, -0.31],
  ];
  let g = p2Lathe(bands ? p2Rows(AP, p2Edges([-0.1, -0.22], 0.024)) : AP, 12, 0);
  const base = p2G(sleeve, -0.35, 0.08, 0.8, 1.05);
  p2Paint(
    g,
    bands
      ? (x, y, z, c) => {
          base(x, y, z, c);
          if (Math.abs(y + 0.1) < 0.024 || Math.abs(y + 0.22) < 0.024)
            c.lerp(bands, 1).multiplyScalar(0.86 + 0.18 * p2S(-0.35, 0.08, y));
        }
      : base,
  );
  {
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      let y = p.getY(i);
      p.setX(i, p.getX(i) + side * 0.054 * p2S(0.08, -0.16, y));
      p.setZ(i, p.getZ(i) * (0.94 + 0.16 * p2S(-0.13, 0.02, y)));
    }
    if (wide) g.scale(1 + wide * 10, 1, 1 + wide * 10);
    g.computeVertexNormals();
    p2Shade(
      g,
      (x, y, z) =>
        1 - 0.15 * Math.exp(-Math.pow((y + 0.185) / 0.018, 2)) - 0.23 * p2S(-0.2, -0.3, y) - 0.2 * p2S(0.01, -0.08, x * side),
    );
  }
  L.push(g);
  g = p2Lathe(
    [
      [0.06, -0.298],
      [0.073, -0.302],
      [0.077, -0.33],
      [0.073, -0.357],
      [0.06, -0.361],
    ],
    14,
    6,
  );
  g.translate(side * 0.054, 0, 0);
  p2Paint(g, p2G(cuff, -0.36, -0.3, 0.92, 1));
  L.push(g);
  g = p2Ball(0.065, 0.79, 1.12, 1.02, 12, 10);
  g.translate(side * 0.054, -0.406, 0.003);
  p2Paint(g, p2G(skin, -0.49, -0.34, 0.86, 1.12));
  p2Shade(g, (x, y) => 1 - 0.34 * p2S(-0.41, -0.35, y));
  L.push(g);
  g = p2Ball(0.03, 1, 1.15, 1, 8, 6);
  g.translate(side * 0.029, -0.389, 0.049);
  p2Paint(g, p2G(skin, -0.44, -0.37, 0.9, 1.02));
  (X || L).push(g);
}
function strideCollar(X) {
  const put = (g, c, y, h) => {
    p2Paint(g, p2G(c, y - h, y + h, 0.64, 1.12));
    X.push(g);
  };
  for (let i = 0; i < 2; i++) {
    const g = new T.TorusGeometry(0.181 - i * 0.009, 0.046, 8, 28);
    g.rotateX(Math.PI / 2);
    g.scale(1.09, 1, 0.95);
    g.rotateZ(i ? 0.13 : -0.11);
    g.translate(0, 1.083 + i * 0.046, -0.007);
    put(g, i ? '#39817e' : '#246463', 1.09 + i * 0.044, 0.048);
  }
}
function stridePack(S) {
  const X = [];
  const put = (g, c, y, h) => {
    p2Paint(g, p2G(c, y - h, y + h, 0.64, 1.12));
    X.push(g);
  };
  for (const s of [-1, 1]) {
    let g = S.strip(0.72, 1.106, 0.013, s * 0.72 - 0.108, s * 0.72 + 0.108, 3);
    put(g, '#73422a', 0.91, 0.19);
    g = S.strip(0.94, 0.985, 0.018, s * 0.72 - 0.112, s * 0.72 + 0.112, 3);
    put(g, '#ffbe54', 0.96, 0.025);
  }
  const straps = X.splice(0);
  const pad = (x, y, z, w, h, d, c) => {
    let g = p2Ball(1, 1, 1, 1, 16, 10),
      p = g.attributes.position;
    for (let i = 0; i < p.count; i++)
      for (let j = 0; j < 3; j++) {
        let v = p.array[i * 3 + j];
        p.array[i * 3 + j] = Math.sign(v) * Math.pow(Math.abs(v), 0.52);
      }
    g.computeVertexNormals();
    g.scale(w, h, d);
    g.translate(x, y, z);
    put(g, c, y, h);
  };
  pad(0, 0.866, -0.228, 0.189, 0.171, 0.098, '#74452f');
  pad(0, 0.857, -0.249, 0.174, 0.144, 0.097, '#226362');
  pad(0, 0.953, -0.287, 0.181, 0.078, 0.073, '#ad6237');
  pad(0, 0.867, -0.35, 0.028, 0.074, 0.016, '#613a2a');
  const patch = p2Compass({ z: () => 0.365 });
  patch.translate(0, -0.844, 0);
  patch.scale(0.49, 0.49, 1);
  patch.translate(0, 0.953, 0);
  X.push(patch);
  pad(0, 0.86, -0.369, 0.022, 0.021, 0.009, '#ffcc6c');
  for (const side of [-1, 1]) pad(0.155 * side, 0.833, -0.259, 0.045, 0.081, 0.065, '#975634');

  const group = new T.Group();
  p2Mesh(group, straps, 0);
  const bag = p2Mesh(group, X, 0);
  return { group, bag };
}
function strideScarf(parent) {
  const X = [];
  const put = (g, c, y, h) => {
    p2Paint(g, p2G(c, y - h, y + h, 0.64, 1.12));
    X.push(g);
  };
  // Folded knitted end over one shoulder, with a woven stripe.
  for (let j = 0; j < 3; j++) {
    const lo = [0, 0.78, 0.85][j],
      hi = [0.78, 0.85, 1][j];
    const g = new T.LatheGeometry(
      Array.from({ length: 10 }, (_, i) => new T.Vector2(0.055, lo + ((hi - lo) * i) / 9)),
      12,
    );
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const t = p.getY(i),
        x = p.getX(i),
        z = p.getZ(i);
      p.setXYZ(
        i,
        -0.111 - 0.143 * t + x * (1 - 0.18 * t),
        1.136 - 0.21 * t * t + 0.36 * x,
        -0.137 - 0.29 * t + 0.04 * t * t + z * 0.26 + 0.24 * x,
      );
    }
    g.computeVertexNormals();
    put(g, j === 1 ? '#efbd65' : '#338780', 1.02, 0.16);
  }
  const m = p2Mesh(parent, X, 0);
  const a = m.geometry.attributes.position,
    p = a.array.slice(),
    weight = new Float32Array(a.count);
  for (let i = 0; i < a.count; i++) weight[i] = p2S(0.14, 0.408, -a.getZ(i));
  a.setUsage(T.DynamicDrawUsage);
  return (f, b) => {
    for (let i = 0; i < a.count; i++) {
      const u = weight[i];
      a.setXYZ(i, p[i * 3] + 0.044 * f * u, p[i * 3 + 1] + 0.035 * b * u, p[i * 3 + 2] - 0.019 * b * u);
    }
    a.needsUpdate = true;
  };
}
function strideBind(r, ts) {
  r.pack = stridePack(ISL.stride.surface());
  pb.add(r.pack.group);
  r.pack.group.visible = false;
  if (ts === 'jacka') r.scarf = strideScarf(r.torso);
  limbs.forEach(strideRig);
  r.flap = strideSpring(155, 10);
  r.lift = strideSpring(365, 17);
  r.load = strideSpring(740, 32);
  r.sway = strideSpring(445, 26);
}
// Bounded integration keeps the cloth stable when the device misses frames.
function strideSpring(k, d) {
  let v = 0,
    x = 0;
  return (goal, dt) => {
    if (!dt) {
      x = v = 0;
      return 0;
    }
    while (dt > 0) {
      const t = Math.min(dt, 1 / 120);
      v += ((goal - x) * k - d * v) * t;
      x += v * t;
      dt -= t;
    }
    return x;
  };
}
// Leon, Dec 17. Keep the old walk available for a side-by-side playtest.
const morningPrevious=typeof location!=='undefined'&&new URLSearchParams(location.search).get('acting')==='previous';
const stridePrevious = typeof location !== 'undefined' && new URLSearchParams(location.search).get('motion') === 'previous';
function strideStep(dt, moving, carrying=false, building=false) {
  const r = PIP2.refs;
  if (!r || !r.p2Style) return;
  const bag = r.pack.group;
  const fill = ISL.stride.packFill;
  bag.visible = fill != null || !!state.isle.tools?.bag;
  if (fill != null) {
    // Stretch from the strap anchor. The torso and shoulder straps stay fixed.
    const mesh = r.pack.bag;
    const u = reduced ? fill : (r.fill ?? fill) + (fill - (r.fill ?? fill)) * Math.min(1, dt * 9);
    r.fill = u;
    mesh.scale.set(.9 + .32*u, .84 + .36*u, .86 + .58*u);
  }
  const packY = .94 * (1 - r.pack.bag.scale.y), packZ = .15 * (r.pack.bag.scale.z - 1);
  const yaw = pip.rotation.y,
    dyaw = yaw - (r.yaw ?? yaw);
  r.yaw = yaw;
  const travel = moving && r.lastX != null ? Math.hypot(pip.position.x-r.lastX,pip.position.z-r.lastZ) : 0;
  r.lastX=pip.position.x;r.lastZ=pip.position.z;
  r.contact=null;
  const blocked =
    reduced ||
    dressing ||
    riding() ||
    riding2() ||
    enSleep ||
    work ||
    GO.hold ||
    HR.busy ||
    SL.swim ||
    SL.dive ||
    SL.fly ||
    SCO.on ||
    ferryBusy() ||
    !r.torso.visible ||
    Math.abs(pb.rotation.x) > 0.05;
  if (blocked) {
    if (!r.active) return;
    // Give tools, beds, rides and the rain suit the undeformed bind pose.
    r.active = false;
    r.speed=r.bank=r.carry=0;
    pb.position.x = pb.position.z = 0;
    r.hg.position.x = r.hg.position.z = 0;
    r.hg.position.y=1.3;
    r.hg.rotation.set(0, 0, 0);
    r.torso.position.set(0, 0, 0);
    r.torso.rotation.set(0, 0, 0);
    bag.position.set(0, 0, 0);
    bag.rotation.set(0, 0, 0);
    r.pack.bag.position.set(0, packY, packZ);
    r.pack.bag.rotation.z = 0;
    for (const l of limbs) {
      l.bend(0, 0, 0);
      if (l.arm) {
        l.g.position.set(-l.s * 0.211, 1.042, 0);
        l.g.rotation.y=0;
        l.g.rotation.z = -l.s * 0.14;
      }
    }
    if (r.scarf) r.scarf(0, 0);
    for (const fn of [r.flap, r.lift, r.load, r.sway]) fn(0, 0);
    return;
  }
  r.active = true;
  const turn = Math.max(-1, Math.min(1, (Math.atan2(Math.sin(dyaw), Math.cos(dyaw)) * 0.11) / Math.max(0.001, dt)));
  if(stridePrevious)stridePose(r,moving);
  else if(building){
    // The construction pass supplies the joint angles after advancing its clock.
    r.speed=r.bank=0;
  }else if(r.rehearse){
    const speed=r.rehearse();
    strideRun(r,dt,speed>0,dt*speed,0,false);
  }else strideRun(r,dt,moving,travel,turn,carrying);
  bag.position.copy(r.torso.position);
  bag.rotation.copy(r.torso.rotation);
  const step = stridePrevious ? (moving ? Math.cos(22 * pipWalk - 0.44) : 0) : r.speed*Math.cos(4*Math.PI*((r.cycle||0)-.13)),
    tw = r.torso.rotation.y * 8;
  dt = Math.min(0.08, dt);
  if (r.scarf) r.scarf(r.flap(tw - turn, dt), r.lift(step, dt));
  if (bag.visible) {
    const l = r.load(step, dt),
      s = r.sway(tw + 0.55 * turn, dt);
    r.pack.bag.rotation.z = 0.048 * s;
    r.pack.bag.position.set(0.053 * s, packY + 0.014 * l, packZ - 0.008 * Math.abs(l));
  }
}
// Deform continuous sleeves and trousers using smooth weights across two joints.
function strideRig(l) {
  const g = l.g.children[0].geometry,
    a = g.attributes.position,
    n = g.attributes.normal;
  a.setUsage(T.DynamicDrawUsage);
  n.setUsage(T.DynamicDrawUsage);
  const p = a.array.slice(),
    v = n.array.slice(),
    w = new Float32Array(p.length),
    joint = l.arm ? 0.192 : 0.258,
    end = l.arm ? 0.35 : 0.516;
  for (let i = 0; i < p.length; i += 3) {
    const y = -p[i + 1],
      b = p2S(joint - 0.06, joint + 0.06, y),
      c = p2S(end - 0.066, end + 0.004, y);
    w[i] = 1 - b;
    w[i + 1] = b - c;
    w[i + 2] = c;
  }
  l.bend = (A, B, C) => {
    const ca = Math.cos(A),
      sa = Math.sin(A),
      cb = Math.cos(B),
      sb = Math.sin(B),
      cc = Math.cos(C),
      ss = Math.sin(C);
    const by = joint * (cb - ca),
      bz = joint * (sb - sa),
      cy = by + end * (cc - cb),
      cz = bz + end * (ss - sb);
    for (let i = 0; i < p.length; i += 3) {
      const f = w[i],
        h = w[i + 1],
        k = w[i + 2],
        co = ca * f + cb * h + cc * k,
        si = sa * f + sb * h + ss * k;
      a.array[i + 1] = co * p[i + 1] - si * p[i + 2] + by * h + cy * k;
      a.array[i + 2] = co * p[i + 2] + si * p[i + 1] + bz * h + cz * k;
      // At the hip the cloth follows the pelvis under the jacket, then releases into the thigh.
      if (!l.arm && a.array[i + 1] > -0.14) {
        const t = p2S(-0.14, -0.012, a.array[i + 1]),
          z = a.array[i + 2];
        a.array[i + 2] = z + (Math.min(0.083, Math.max(-0.083, z)) - z) * t;
        a.array[i] = p[i] * (1 - 0.29 * t);
      } else a.array[i] = p[i];
      n.array[i + 1] = co * v[i + 1] - si * v[i + 2];
      n.array[i + 2] = co * v[i + 2] + si * v[i + 1];
    }
    if (!l.arm) {
      const boot = WEAR.pip.boots?.[l.s > 0 ? 1 : 0];
      if (boot) {
        boot.rotation.x = C;
        boot.position.set(0, cy, cz);
      }
    }
    a.needsUpdate = n.needsUpdate = true;
  };
  l.g.children[0].frustumCulled = false;
}
function stridePose(r, w) {
  const t = time,
    h = r.hg,
    phase = pipWalk * 11,
    breath = Math.sin(t * 2.7),
    twist = w ? 0.115 * Math.cos(phase - 0.18) : 0.025 * breath;
  const hip = w ? 0.599 - 0.02 * Math.cos(2 * phase - 0.44) : 0.624 + 0.005 * breath;
  pb.position.set(w ? 0.019 * Math.sin(phase) : 0.014, (hip - 0.64) * pb.scale.y, 0);
  pb.rotation.set(0, 0, 0);
  const core = r.torso;
  core.rotation.set(w ? 0.084 : 0.022, twist, w ? 0.036 * Math.sin(phase) : -0.029);
  core.position.set(core.rotation.z * 0.86, 0, -core.rotation.x * 0.69);
  h.position.x = -core.rotation.z * 0.46;
  h.position.z = core.rotation.x * 0.6;
  h.rotation.set(
    -0.145 + (w ? 0.026 * Math.sin(2 * phase - 0.45) : 0.018 * breath),
    0.1 * Math.sin(t * 1.35) + twist * 0.19,
    0.028 * Math.sin(t * 1.65),
  );
  for (const l of limbs) {
    l.g.rotation.x = 0;
    if (l.arm) {
      const side = -l.s,
        drive = w ? side * Math.cos(phase - 0.23) : 0;
      l.g.position.z = 0.029 - twist * side * 0.2;
      l.g.position.y = 1.042 + side * core.rotation.z * 0.21;
      l.g.rotation.z = side * (0.178 + 0.035 * drive);
      const upper = 0.21 + drive * 0.45 + 0.035 * breath,
        lower = upper - (w ? 0.65 - 0.185 * drive : 0.42 + side * 0.083);
      l.bend(upper, lower, lower + 0.134);
      continue;
    }
    // Equal-length links solved from a planted ankle. Heel rises during swing, toes lift on approach.
    let f = (phase / (Math.PI * 2) + (l.s > 0 ? 0 : 0.5)) % 1,
      q = Math.max(0, (f - 0.5) * 2),
      swing = Math.sin(q * Math.PI),
      z = w ? (f < 0.5 ? 0.22 - 0.88 * f : -0.22 + 0.44 * q - 0.14 * Math.sin(q * 2 * Math.PI)) : l.s * 0.042;
    const foot = w ? 0.32 * swing * Math.cos(q * Math.PI) : 0;
    const rise = w ? 0.072 * swing * swing + 0.21 * Math.max(0, Math.sin(foot)) + 0.123 * Math.max(0, -Math.sin(foot)) : 0;
    const dy = hip - 0.126 - rise,
      bend = Math.acos(Math.min(1, Math.hypot(dy, z) / 0.516)),
      aim = -Math.atan2(z, dy);
    l.bend(aim - bend, aim + bend, foot);
  }
}

// Aim the shin and thigh at an ankle target. Keep the sole clear as the toe tips.
function strideLeg(l,hip,z,lift,foot){
  const clearance=.21*Math.max(0,Math.sin(foot))+.123*Math.max(0,-Math.sin(foot));
  const dy=hip-.126-lift-clearance;
  const bend=Math.acos(Math.min(1,Math.hypot(dy,z)/.516)),aim=-Math.atan2(z,dy);
  l.bend(aim-bend,aim+bend,foot);
}

// Rotate the jacket about the hips, taking the shoulder sockets and head with it.
function strideBody(r,hip,lean,twist,roll,shift,nod,look){
  pb.position.set(shift,(hip-.64)*pb.scale.y,0);
  pb.rotation.set(0,0,0);
  const c=r.torso,h=r.hg;
  c.rotation.set(lean,twist,roll);
  c.position.set(.66*Math.sin(roll),.66*(1-Math.cos(lean)),-.66*Math.sin(lean));
  h.position.x=-.64*Math.sin(roll);
  h.position.z=.64*Math.sin(lean);
  h.position.y=1.3-.64*(1-Math.cos(lean));
  h.rotation.set(nod,look,-.4*roll);
  // The camp rig has detached head and arm roots. Rotate their bind offsets
  // about the very same hip pivot as the jacket, even on a deep cross-body swing.
  if(r.campStride&&!morningPrevious){
    c.position.set(0,-.66,0).multiply(pb.scale).applyQuaternion(c.quaternion).divide(pb.scale);
    c.position.y+=.66;
    c.updateMatrix();
    h.position.set(0,1.3,0).applyMatrix4(c.matrix);
  }
  for(const l of limbs){
    l.g.rotation.x=l.g.rotation.y=0;
    if(!l.arm)continue;
    const side=-l.s;
    if(r.campStride&&!morningPrevious)l.g.position.set(side*.211,1.042,0).applyMatrix4(c.matrix);
    else l.g.position.set(side*.211-.38*roll, .66+.382*Math.cos(lean)+side*.21*roll,
      .382*Math.sin(lean)-side*.21*Math.sin(twist));
  }
}

// Advance by ground distance, not time held. One planted foot travels backwards
// at world speed. A short flight follows push-off before the opposite heel lands.
function strideRun(r,dt,moving,distance,turn,carrying){
  const speed=moving?Math.min(1,distance/Math.max(.0001,dt*3.6)):0;
  const chase=1-Math.exp(-dt*15),slow=1-Math.exp(-dt*10);
  r.speed=(r.speed||0)+(speed-(r.speed||0))*chase;
  r.bank=(r.bank||0)+((moving?turn:0)-(r.bank||0))*slow;
  r.carry=(r.carry||0)+((Number(carrying))-(r.carry||0))*chase;
  const w=r.speed,run=p2S(.42,.95,w),carry=r.carry,bank=r.bank*w;
  const span=1.24+.52*run,stance=.445-.185*run;
  const old=r.cycle||0;
  const cycle=r.cycle=(old+Math.min(distance,dt*4.4)/(span*pb.scale.y))%1;
  if(moving && w>.06)r.contact=cycle<.5?0:1;
  const pose=r.campStride?.(cycle,w,run);
  const dash=pose&&!morningPrevious?run:0;
  const phase=cycle*2*Math.PI,breath=Math.sin(time*2.7),stride=Math.sin(phase);
  const bounce=Math.cos(2*phase-2*Math.PI*stance);
  const hip=.624+.005*breath*(1-w)-w*(.039+(.019+.024*run+.022*dash)*bounce);
  const twist=.025*breath*(1-w)+w*(.104-.052*carry)*Math.cos(phase-.22);
  const lean=.022+w*(.088+.195*run+.113*dash)*(1-.68*carry)+.043*(speed-w);
  strideBody(r,hip,lean,twist+(pose&&!morningPrevious?pose.y*.45:0),
    .037*w*stride-.16*bank+(pose&&!morningPrevious?pose.z*.55:0),
    .014*(1-w)+.022*w*stride,-.145+.063*run+.026*w*Math.sin(phase*2-.5)+.018*breath*(1-w),
    .092*(1-w)*Math.sin(time*1.35)+.16*bank+.16*twist);
  if(pose){
    if(morningPrevious){
      r.torso.rotation.z+=pose.z*.55;
      r.torso.rotation.y+=pose.y*.45;
    }
    pose.set(0,0,0);
  }
  for(const l of limbs){
    if(l.arm){
      // A soft elbow, delayed wrist and unequal trailing hands keep the pose alive.
      const side=-l.s,drive=side*Math.cos(phase-.38),trail=run*(1-carry);
      const swing=.21+.034*breath+.45*w*drive;
      const back=1.18+.13*drive+.05*bounce-side*.12*bank;
      const upper=(swing+(back-swing)*trail)*(1-carry)-.48*carry;
      const lower=upper-(.42+side*.08)*(1-trail)-.17*trail-.33*carry;
      l.g.rotation.z=side*(.178+.24*trail+.06*drive*w-.26*carry);
      if(pose){
        const [arm,elbow,wrist]=l.chain;
        arm.rotation.x+=(1-w)*.22-side*.12*bank;
        elbow.rotation.x-=(1-w)*.36+dash*(.42+.2*drive);
        arm.rotation.x+=(-.48-arm.rotation.x)*carry;
        elbow.rotation.x+=(-.33-elbow.rotation.x)*carry;
        wrist.rotation.x=.12-.18*trail;
      }else l.bend(upper,lower,lower+.13-.19*trail+.07*w*Math.sin(phase-.65)*side);
      continue;
    }
    const f=(cycle+(l.s>0?0:.5))%1;
    const q=Math.max(0,(f-stance)/(1-stance)),arch=Math.sin(Math.PI*q);
    const reach=span*stance*.5;
    // Match the horizontal velocity on both sides of touchdown.
    const z=reach-span*f+span*q*q*(3-2*q);
    const foot=w*arch*((.34+.23*run)*Math.cos(Math.PI*q)+.13*run);
    const lift=w*arch*arch*(.07+.085*run+.084*dash);
    // Keep contact exact, releasing into the keyed passing pose in flight.
    const blend=pose?w*arch*arch*.58:0;
    const thigh=l.chain?.[0].rotation.x,knee=l.chain?.[1].rotation.x,ankle=l.chain?.[2].rotation.x;
    strideLeg(l,hip,l.s*.042*(1-w)+w*z,lift,foot);
    if(blend){
      const [a,b,c]=l.chain;
      a.rotation.x+=(thigh-a.rotation.x)*blend;
      b.rotation.x+=(knee-b.rotation.x)*blend;
      c.rotation.x+=(ankle-c.rotation.x)*blend;
    }
  }
}

// Construction lives on the same skeleton as running. Keep the feet planted
// while the knees take the impact. The lead shoulder carries the tool, the
// opposite hand steadies the work or cups the remaining seeds.
function strideWork(r,b,u,mallet,lead,pick){
  if(r.campStride&&!morningPrevious&&b.gesture==='cloth'&&b.id==='pitch')
    return morningAct(r,lead,null,morningKeys.pitch,u);
  const kind=b.gesture,seed=kind==='seed',water=kind==='water',dig=kind==='dig';
  const welcome=kind==='welcome',reach=seed||water||kind==='cloth'||welcome;
  const enter=p2S(0,.14,u),exit=1-p2S(.86,1,u),weight=enter*exit;
  // First reach starts the placement. Further beats follow actual component
  // times, including staggered boards and the separate seed/mound pairs.
  const elapsed=b.hit?b.time-b.impact:0;
  const beats=b.beats||1;
  const cursor=b.hit ? Math.min(beats,elapsed/(b.period||1.18)) : 0;
  const cycle=b.hit ? cursor%1 : u/.36;
  const contact=b.hit?(seed?.85:.70):1;
  const up=b.hit?.44:.64;
  const wind=p2S(0,up,cycle)*(1-p2S(up,contact,cycle));
  const hit=p2S(up,contact,cycle)*(b.hit?1-p2S(contact,1,cycle):1);
  const follow=b.hit && cursor<.26?1-p2S(0,.26,cycle):0;
  const force=(hit+follow)*weight;
  const sweep=beats>1?2*p2S(.35,beats-.3,cursor)-1:0;
  const aim=welcome?.32*weight*Math.sin((u-.56)*6):weight*(reach?.29*sweep:.11*sweep);
  const twist=aim+weight*(reach?.08-.17*wind:.31*wind-.17*force);
  const lean=.022+weight*(reach?.38+.13*force-.17*wind:.24+.23*force-(dig?.42:.34)*wind);
  const hip=.624-weight*(reach?.158+.048*force:.094+.082*force-.064*wind);
  strideBody(r,hip,lean,twist,weight*(.032-.05*wind),.035*weight,
    -.145+weight*(reach?.43:.29+.06*force-.12*wind),aim*1.26);
  r.pack.group.position.copy(r.torso.position);
  r.pack.group.rotation.copy(r.torso.rotation);
  for(const l of limbs){
    if(!l.arm){
      strideLeg(l,hip,l.s*(.042-.114*weight),0,0);
      continue;
    }
    const driver=l===lead,side=-l.s;
    l.g.rotation.z=side*(.178-weight*(driver?.195:.27));
    if(welcome){
      const cheer=.5+.5*Math.sin(2*Math.PI*(u-.45));
      l.g.rotation.z=side*(.178+weight*(.14+.27*cheer));
      l.bend(-.42*weight,-.2-1.42*weight,-.12-1.56*weight);
    }else if(driver && !reach){
      // Rigid grip: rotate around the shoulder, flex the elbow and translate
      // the mallet with the forearm so its handle stays inside the mitten.
      const joint=weight*(dig?0:.18+.57*wind);
      const angle=.21+weight*(-1.32-(dig?1.97:1.55)*wind+.37*force);
      l.g.rotation.x=angle;
      l.bend(joint,0,0);
      const tool=dig?pick:mallet;
      if(tool){
        tool.visible=weight>.04;
        if(tool.visible)strideGrip(l,tool,joint,0,0,dig?angle-.39*force:angle,0,dig?(r.campStride&&!morningPrevious?Math.PI/2:Math.PI):0,dig?.36:.326);
      }
    }else{
      const forward=driver?(seed?.58+.23*force:water?.92:.76):dig?1.1+1.12*wind:.57;
      const upper=.21-weight*(.21+forward);
      const curl=.42+side*.083+weight*(driver?.56*wind-.23*force:.44-.16*force);
      l.bend(upper,upper-curl,upper-curl+.12+.18*force);
    }
  }
}

// A tool's origin is the shoulder in the old rigid rig. Reconstruct the palm
// from the same elbow and wrist lengths as strideRig, then rotate around the
// centre of the leather wrap. All angles here are in Pip's local frame.
const strideGripPoint=new T.Vector3(),strideGripAxis=new T.Quaternion();
function strideGrip(l,tool,upper,lower,wrist,pitch,yaw,blade,grip=.36,gripFrame=null){
  const palm=strideGripPoint;
  // The GLB has its own bind lengths and cuff offsets. Compose the three
  // local joints directly so the tool stays on the mitten during axial turns.
  if(l.chain&&!morningPrevious){
    palm.set(-l.s*.054,-.056,.003);
    for(let i=2;i>=0;i--){
      const joint=l.chain[i];
      palm.applyQuaternion(joint.quaternion).add(joint.position);
    }
  }else palm.set((l.chain?l.chain[1].position.x+l.chain[2].position.x:0)-l.s*.054,
    -.192*Math.cos(upper)-.158*Math.cos(lower)-.056*Math.cos(wrist)-.003*Math.sin(wrist),
    -.192*Math.sin(upper)-.158*Math.sin(lower)-.056*Math.sin(wrist)+.003*Math.cos(wrist));
  // Normally the tool aims in body space. During a swap its frame travels
  // with the wrist. Apply either rotation before offsetting the handle.
  tool.rotation.set(pitch,yaw,0,'YXZ');
  tool.rotateY(blade);
  tool.quaternion.premultiply(gripFrame||strideGripAxis.copy(l.g.quaternion).invert());
  tool.position.set(0,grip*tool.scale.y,0).applyQuaternion(tool.quaternion).add(palm);
  tool.visible=true;
}

// Tree trunks take a cross-body chop. Grass lets the blade travel all the
// way through. Load the back leg first, then unwind hips, elbow and edge.
function sickleTravel(contact,u){
  return p2S(contact-.24,contact+.235,u);
}
function strideSweep(r,b,u,lead,tool){
  const cut=b.gather==='sickle',at=b.contact;
  const enter=b.linked?1:p2S(0,.22,u),out=p2S(cut?.82:.855,1,u);
  const w=enter*(1-out),ready=b.link?out:0,stance=w+ready;
  const load=p2S(0,at-.25,u);
  const hips=p2S(at-.36,at+.10,u);
  const arm=p2S(at-.29,at+.14,u);
  // Cross centre at contact with speed still in the edge. Arrest the axe
  // earlier than the shoulders and let the sickle describe a longer arc.
  const trail=cut?.235:.105;
  const blade=cut?sickleTravel(at,u):p2S(at-.24,at+trail,u);
  const middle=p2S(-.24,trail,0);
  const arc=(blade-middle)/middle;
  const follow=p2S(at,at+trail,u);
  const back=load*(1-hips),thru=hips*w;
  const slash=r.campStride&&!morningPrevious&&cut?1:0;
  if(slash&&!reduced)r.expression?.(u>at-.045&&u<at+.045?1:u>.08&&u<at?2:0);
  const twist=w*((cut?-1.12:-.96)*back+(cut?1.12:.84)*hips-.18*load);
  const lean=.022+w*((cut?.45:.31)*load+.06*hips-(cut?.13+.32*slash:.24)*back);
  const hip=.624-w*((cut?.157:.096)*load+.05*hips-.045*back+.065*slash*Math.sin(Math.PI*hips));
  strideBody(r,hip,lean,twist,w*(.095*load-.17*hips),
    .014+w*(-.075*back-.046*load+.09*follow),
    -.145+w*load*(cut?.47:.29)-(.07+.24*slash)*back,twist*.31);
  pb.position.z=thru*Math.min(.31,Math.max(-.14,b.distance-(cut?.76:.96)))-.067*back;
  r.pack.group.position.copy(r.torso.position);
  r.pack.group.rotation.copy(r.torso.rotation);
  for(const l of limbs){
    if(!l.arm){
      strideLeg(l,hip,l.s*(.042-.142*stance),0,0);
      continue;
    }
    const side=-l.s;
    if(l!==lead){
      // The free hand gets out of the way ahead of the blade.
      const balance=.21-.58*stance+w*(-.62*back+1.23*hips);
      l.g.rotation.z=side*(.178+.24*stance+.32*thru);
      l.bend(balance,balance-.42-.31*stance,balance-.29-.4*stance);
      continue;
    }
    const coil=load*(1-arm);
    const upper=.21-.68*stance+w*(.23*coil-(cut?.23:.59)*arm);
    const lower=upper-.42+w*(-.24*coil+.26*arm-.27*follow);
    const wrist=lower+.13-.16*stance;
    l.g.rotation.y=w*(-1.31*coil+.8*(arm-p2S(-.29,.14,0))*load+(cut?.55:.28)*follow);
    l.g.rotation.z=side*(.178+.08*stance+w*(.82*coil-.30*arm));
    l.bend(upper,lower,wrist);
    const pitch=-1.05+w*((cut?.048:-.23)*load+.31*coil-.13*follow);
    const yaw=-.36*stance+w*load*((cut?.72:.51)+arc*(cut?1.78:1.98));
    // The camp machete has its curved cutting edge on +X. The axe
    // and curved sickle use +Z, so only those need a quarter turn.
    const roll=slash&&tool.name==='Camp machete'?0:Math.PI/2;
    if(stance>.035)strideGrip(l,tool,upper,lower,wrist,pitch,yaw,roll);
  }
}

// The chest starts the swing, then the elbow opens and the wrist catches up.
// Contact uses the same normalized time as the resource, sound and chips.
function strideGather(r,b,u,lead,tool){
  const kind=b.gather,pick=kind==='pick',hand=kind==='hand';
  if(kind==='sickle'||(kind==='axe' && !b.low))return strideSweep(r,b,u,lead,tool);
  const at=b.contact,top=pick?.49:.4;
  const enter=b.linked?1:p2S(0,hand?.32:.22,u),out=p2S(hand?.74:.83,1,u);
  const w=enter*(1-out),ready=b.link?out:0,wind=p2S(0,top,u);
  const swing=p2S(pick?.535:.405,at,u);
  const drive=p2S(pick?.47:.33,at,u);
  const hit=p2S(at-.08,at,u)*(1-p2S(at,at+.2,u));
  const lift=p2S(at,at+.19,u);
  const pull=p2S(.08,at,u)*(1-p2S(at+.02,.97,u));
  const low=b.low,reach=hand?pull:drive*w;
  const highRock=pick && b.n?.kind==='boulder';
  const coil=pick?.21:.47;
  const back=wind*(1-drive)*w,finish=Math.sin(Math.PI*lift)*w;
  const twist=w*(hand?.19*pull-.21*back:coil*(drive*1.6-.74))-ready*coil*.74;
  // Keep the find below the jacket. The old recoil put the palm at
  // Pip's mouth and read as a bite, especially when picking up apples.
  const collect=hand&&r.campStride&&!morningPrevious;
  const pocket=collect?p2S(at,.86,u)*(1-p2S(.86,1,u)):0;
  const pride=collect?.32*pocket:0;
  if(collect&&!reduced)r.expression?.(u>.1&&u<at?2:0);
  const crouch=hand?.376*pull:(pick?.072:low?.13:.085)*reach+.043*hit*w;
  const hip=.624-crouch+.018*back-.036*(collect?0:finish)+.072*pride;
  const lean=.022+(hand?.99*pull-.16*back:(pick?.26:low?.44:.32)*reach-.205*back)+.085*(collect?0:finish)-.32*pride;
  strideBody(r,hip,lean,twist,w*(.055-.096*reach)+ready*.055,.014-.052*reach,
    -.145-.61*pride+w*(hand?.53:.19+.14*drive)+ready*.19,twist*.34);
  // A short weight transfer keeps the hand close to a distant pickup.
  pb.position.z=reach*Math.min(.31,Math.max(-.12,b.distance-(hand?.47:1.04)));
  r.pack.group.position.copy(r.torso.position);
  r.pack.group.rotation.copy(r.torso.rotation);
  for(const l of limbs){
    if(!l.arm){
      strideLeg(l,hip,l.s*(.042-.126*(w+ready)),0,0);
      continue;
    }
    const side=-l.s,driver=l===lead;
    l.g.rotation.z=side*(.178+ready*(driver?.08:.25)+w*(driver?(hand?-.82:.08-.31*drive):.25));
    if(collect&&!driver){
      const balance=.21+.66*pull+.12*pocket;
      l.bend(balance,balance-.42,balance-.29);
    }else if(collect){
      const upper=.21-.72*pull+.13*pocket;
      const lower=upper-.42+.31*pull-.46*pocket;
      l.g.rotation.z=side*(.178-.82*pull+.08*pocket);
      l.bend(upper,lower,lower+.13-.25*pull);
    }else if(!driver){
      const balance=.21-.55*ready-w*(.55+.45*wind-.74*drive);
      l.bend(balance,balance-.42-.42*(w+ready),balance-.29-.47*(w+ready));
    }else if(hand){
      // Fold the elbow after grasping, drawing the find back to the chest.
      const upper=.21-w*(.52+.20*pull)+.55*back-.31*finish,lower=upper-.42+w*(.31*pull-.88*lift);
      l.bend(upper,lower,lower+.13-.25*pull);
    }else{
      const high=pick?-2.67:-2.34;
      const recoil=.15*Math.sin(Math.PI*lift);
      const end=pick?(highRock?-1.49:-1.14):-.94;
      const upper=.21-.68*ready+w*(-.68+(high+.47)*wind*(1-drive)+(end+.47)*drive-recoil);
      const lower=upper-.42+w*(.21*drive-.37*wind*(1-drive));
      const wrist=lower+.13-.16*(w+ready);
      l.bend(upper,lower,wrist);
      // The leading edge is +Z on the axe and both ends of the pick.
      // Roll it under the handle on descent. A sickle cuts sideways instead.
      const raise=pick?-3.54:-3.21;
      const aim=pick?(highRock?-1.91:-1.59):-1.35;
      const pitch=-1.05+(raise+1.05)*wind*(1-swing)+(aim+1.05)*swing-.24*recoil-.32*lift;
      const yaw=.43*drive-.29*wind*(1-drive);
      if(w+ready>.035)strideGrip(l,tool,upper,lower,wrist,-1.05+(pitch+1.05)*(1-out),yaw*(1-out),Math.PI);
    }
  }
}
