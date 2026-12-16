import * as T from 'three';

export function createWorlds(canvas) {
  // Original geometry for the interactive portfolio study. One unit radius.
  const V = T.Vector3,
    C = T.Color,
    PI = Math.PI,
    tau = 2 * PI;
  let seed = 731;
  const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  function batch() {
    const p = [],
      c = [];
    function tri(a, b, d, k) {
      for (const q of [a, b, d]) {
        p.push(q.x, q.y, q.z);
        c.push(k.r, k.g, k.b);
      }
    }
    function build() {
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
      g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
      g.computeVertexNormals();
      return new T.Mesh(g, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }));
    }
    return { tri, build };
  }
  function forestWorld() {
    const { sin, cos, max, exp, sqrt } = Math,
      { tri, build } = batch();
    const valley = new V(0.18, 0.075, 0.98).normalize();
    const river = (y) => 0.025 - 0.29 * y + 0.078 * sin(10 * y - 0.55) + 0.017 * sin(22 * y);
    const sat = (x) => Math.max(0, Math.min(1, x));
    function land(n) {
      const { x, y, z } = n,
        d = n.distanceTo(valley) + 0.044 * sin(12 * x + 17 * y) + 0.021 * sin(23 * y - 13 * x),
        a = sin(6 * x + 3 * z) * cos(7 * y - 2 * z) + 0.42 * sin(15 * z + 9 * y) * sin(13 * x - 5 * y);
      const b = 0.57 * sin(27 * x + 12 * y) * cos(24 * z - 7 * y) + 0.43 * cos(44 * y + 21 * z - 9 * x);
      const ridge = sat((a + 0.27 * b - 0.52) * 1.9) * sat((d - 0.39) * 7);
      const bank = z > 0.24 && y > -0.05 && y < 0.89 ? exp(-((x - river(y)) ** 2) / 0.002) : 0;
      const r =
        0.983 +
        0.013 * a +
        0.006 * b +
        0.093 * ridge * (0.73 + 0.32 * b) +
        0.041 * exp(-((d - 0.319) ** 2) / 0.0018) -
        0.074 * sat((0.281 - d) * 10);
      return [r * (1 - bank) + (0.982 - 0.058 * sat((0.32 - d) * 9)) * bank, d, ridge, a, b, bank];
    }
    const geo = new T.IcosahedronGeometry(1, 38),
      pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i += 3) {
      const v = [0, 1, 2].map((j) => new V().fromBufferAttribute(pos, i + j).normalize());
      const n = v[0].clone().add(v[1]).add(v[2]).normalize(),
        [r, d, h, a, b] = land(n);
      const col = new C(
        d < 0.23
          ? 0x79462a
          : d < 0.35
            ? 0x605247
            : h > 0.68 && r > 1.04
              ? 0x9cacaa
              : h > 0.24
                ? 0x777875
                : a < -0.55
                  ? 0x3d5b42
                  : a < 0.03
                    ? 0x496440
                    : 0x687651,
      );
      for (const q of v) q.multiplyScalar(land(q)[0]);
      tri(...v, col.multiplyScalar(0.92 + 0.12 * b + 0.095 * rnd()));
    }
    geo.dispose();
    function point(x, y, e = 0) {
      const n = new V(x, y, sqrt(max(0, 1 - x * x - y * y))).normalize();
      return n.multiplyScalar(land(n)[0] + e);
    }
    let last;
    for (let i = 0; i <= 140; i++) {
      const y = 0.976 - (i * 0.92) / 140,
        x = river(y),
        w = 0.018 + 0.004 * sin(16 * y) + 0.046 * exp(-((y - 0.087) ** 2) / 0.0019);
      const row = [-1, 1].map((k) => point(x + k * w, y, 0.011));
      if (last) {
        const c = new C(0x214968);
        tri(last[0], row[0], last[1], c);
        tri(last[1], row[0], row[1], c);
      }
      last = row;
    }
    const up = new V(0, 1, 0),
      cone = new T.ConeGeometry(1, 1, 5),
      box = new T.BoxGeometry();
    function prop(g, n, height, sx, sy, sz, k, angle = 0) {
      const o = n.clone().multiplyScalar(land(n)[0] + height),
        q = new T.Quaternion().setFromUnitVectors(up, n);
      const scale = new V(sx, sy, sz),
        color = new C(k);
      const pt = (i) =>
        new V()
          .fromBufferAttribute(g.attributes.position, g.index.getX(i))
          .multiply(scale)
          .applyAxisAngle(up, angle)
          .applyQuaternion(q)
          .add(o);
      for (let i = 0; i < g.index.count; i += 3) tri(pt(i), pt(i + 1), pt(i + 2), color);
    }
    for (let i = 0; i < 2700; i++) {
      const n = new V(rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 2 - 1).normalize(),
        [, d, h, a, b, bank] = land(n);
      if (
        h > 0.15 ||
        bank > 0.12 ||
        d < 0.13 ||
        (d > 0.23 && d < 0.346) ||
        a + 0.48 * b > -0.15 ||
        rnd() > 0.6
      )
        continue;
      const s = 0.026 + 0.042 * rnd();
      prop(cone, n, 0.32 * s, 0.27 * s, s, 0.27 * s, 0x193628);
      prop(cone, n, 0.68 * s, 0.215 * s, 0.88 * s, 0.215 * s, rnd() < 0.5 ? 0x284a35 : 0x203f31);
    }
    for (let i = 0; i < 15; i++) {
      const a = i * 2.4,
        x = 0.183 + (0.055 + 0.128 * rnd()) * cos(a),
        y = 0.091 + (0.07 + 0.152 * rnd()) * sin(a);
      if (Math.abs(x - river(y)) < 0.06) continue;
      const n = point(x, y).normalize(),
        s = 0.023 + rnd() * 0.018;
      prop(box, n, 0.22 * s, s, 0.76 * s, 0.82 * s, 0xbe8352, a);
      prop(cone, n, 0.84 * s, 0.87 * s, 0.64 * s, 0.87 * s, 0x603d29, a);
    }
    box.dispose();
    cone.dispose();
    return build();
  }
  function fracturedWorld() {
    const { tri, build } = batch(),
      cells = new Map(),
      geo = new T.IcosahedronGeometry(1, 6),
      attr = geo.attributes.position;
    function cell(i) {
      let n = new V().fromBufferAttribute(attr, i),
        key = n
          .toArray()
          .map((x) => Math.round(x * 1e4))
          .join();
      if (!cells.has(key)) {
        n.add(new V(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).multiplyScalar(0.143)).normalize();
        cells.set(key, { n, pts: [] });
      }
      return cells.get(key);
    }
    for (let i = 0; i < attr.count; i += 3) {
      let t = [cell(i), cell(i + 1), cell(i + 2)],
        m = new V();
      t.forEach((v) => m.add(v.n));
      m.normalize();
      t.forEach((v) => v.pts.push(m));
    }
    geo.dispose();
    const marks = [],
      gap = new V(-0.24, 0.17, 1).normalize();
    for (const { n, pts } of cells.values()) {
      const distance = n.distanceTo(gap),
        cut = rnd();
      if (distance < 0.146 + cut * 0.073) continue;
      // Sample even the lost rim plates so the other worlds retain their seeded geometry.
      const intact = distance >= 0.27 + cut * 0.06;
      const x = (Math.abs(n.y) > 0.94 ? new V(1, 0, 0) : new V(0, 1, 0)).cross(n).normalize();
      const y = n.clone().cross(x),
        angle = (p) => Math.atan2(p.dot(y), p.dot(x));
      pts.sort((a, b) => angle(a) - angle(b));
      const jagged = [];
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i],
          b = pts[(i + 1) % pts.length],
          m = a.clone().add(b).normalize();
        const normal = new V().crossVectors(m, b.clone().sub(a)).normalize();
        for (let j = 0; j < 4; j++) {
          const phase = Math.sin(m.x * 103 + m.y * 81 - m.z * 137) * Math.sign(normal.x);
          const off = [0, 0.075, -0.034, 0.093][j] * phase;
          jagged.push(
            a
              .clone()
              .lerp(b, j / 4)
              .addScaledVector(normal, a.distanceTo(b) * off)
              .normalize(),
          );
        }
      }
      pts.splice(0, pts.length, ...jagged);
      const snow = Math.abs(n.y) > 0.942 + 0.048 * rnd(),
        h = 0.986 + 0.033 * rnd() + (snow ? 0.034 * rnd() : 0);
      const color = new C(snow ? 0xb1c3d5 : 0x35486a).multiplyScalar(0.77 + 0.39 * rnd());
      const top = n.clone().multiplyScalar(h + 0.008),
        k = 0.941 + 0.049 * rnd();
      const ring = pts.map((p) => n.clone().lerp(p, k).normalize().multiplyScalar(h)),
        inside = ring.map((p) => p.clone().setLength(0.835));
      const wall = color.clone().multiplyScalar(0.14),
        dark = new C(0x0b0c19);
      for (let j = 0; j < ring.length; j++) {
        let l = (j + 1) % ring.length,
          a = ring[j],
          b = ring[l],
          c = inside[j],
          d = inside[l];
        const shade = 0.955 + 0.075 * rnd();
        if (!intact) continue;
        tri(top, a, b, color.clone().multiplyScalar(shade));
        tri(a, c, b, wall);
        tri(b, c, d, wall);
        tri(n.clone().multiplyScalar(0.835), c, d, dark);
      }
      if (rnd() < 0.047 && intact && Math.abs(n.y) < 0.87) marks.push(top);
    }
    const g = build(),
      o = new T.Object3D();
    const tower = new T.InstancedMesh(
      new T.CylinderGeometry(0.009, 0.026, 0.069, 5),
      new T.MeshLambertMaterial({ color: 0xac8459 }),
      marks.length,
    );
    const lamp = new T.InstancedMesh(
      new T.OctahedronGeometry(0.009),
      new T.MeshBasicMaterial({ color: 0xffc072 }),
      marks.length,
    );
    marks.forEach((p, i) => {
      o.quaternion.setFromUnitVectors(new V(0, 1, 0), p.clone().normalize());
      o.position.copy(p).setLength(p.length() + 0.024);
      o.updateMatrix();
      tower.setMatrixAt(i, o.matrix);
      o.translateY(0.034);
      o.updateMatrix();
      lamp.setMatrixAt(i, o.matrix);
    });
    g.add(tower, lamp);
    // A .127 dark core plus two foreshortened arcs. The apparent edge stays circular as the camera moves.
    const lens = new T.Mesh(
      new T.SphereGeometry(0.184, 56, 36),
      new T.ShaderMaterial({
        uniforms: { visibility: { value: 1 } },
        transparent: true,
        depthWrite: false,
        vertexShader: `
   varying vec3 n,v;
   void main(){
    vec4 p=modelViewMatrix*vec4(position,1.);
    n=normalMatrix*normal;v=-p.xyz;
    gl_Position=projectionMatrix*p;
   }`,
        fragmentShader: `
   uniform float visibility;
   varying vec3 n,v;
   void main(){
    vec3 d=normalize(v),normal=normalize(n);
    vec3 q=normal-d*dot(normal,d);
    float r=length(q),aa=max(.003,fwidth(r)*.55);
    float a=atan(q.y,q.x+.0001);
    float rim=1.-smoothstep(.008,.021+aa,abs(r-.710));
    float arc=abs(r-.798-.048*sin(a+.52));
    float outer=1.-smoothstep(.002,.014+aa,arc);
    float beam=.58+.42*cos(a*2.+1.24);
    float halo=exp(-13.*abs(r-.727));
    vec3 col=vec3(.0004,.0004,.002)+vec3(.096,.085,.22)*halo;
    col+=mix(vec3(.27,.38,.77),vec3(1.,.78,.52),.5+.5*cos(a-2.3))*
         (rim*(.35+.72*beam)+outer*.54*beam);
    gl_FragColor=vec4(col,visibility*(1.-smoothstep(.834,1.,r)));
    #include <colorspace_fragment>
   }`,
      }),
    );
    lens.position.copy(gap).multiplyScalar(0.695);
    g.add(lens);
    return g;
  }
  function dunes(red) {
    const { tri, build } = batch(),
      g = new T.IcosahedronGeometry(1, 16),
      p = g.attributes.position;
    for (let i = 0; i < p.count; i += 3) {
      const v = [0, 1, 2].map((j) => new V().fromBufferAttribute(p, i + j));
      const deform = ({ x, y, z }) =>
        Math.sin(x * 11 - y * 5) * Math.sin(z * 14 + y * 11) + 0.41 * Math.cos(z * 24 + y * 8);
      const fault = ({ x, y, z }) => Math.abs(y - 0.28 * x + 0.035 * Math.sin(z * 21));
      const n = v[0].clone().add(v[1]).add(v[2]).normalize(),
        s = deform(n);
      const k = red
        ? fault(n) < 0.13
          ? 0x3a1e1b
          : s > 0.2
            ? 0x99452b
            : 0xb8552a
        : s > 0.5
          ? 0xac7747
          : 0xc18b50;
      for (const a of v)
        a.multiplyScalar(
          red ? 1 + deform(a) * 0.083 - 0.19 * Math.max(0, 1 - fault(a) * 8) : 1 + 0.018 * deform(a),
        );
      tri(...v, new C(k).multiplyScalar(0.94 + 0.12 * s + 0.06 * rnd()));
    }
    g.dispose();
    const mesh = build();
    if (!red)
      for (let i = 0; i < 12; i++) {
        const a = (i * PI) / 6,
          h = 0.075 + 0.145 * rnd(),
          b = new T.Mesh(
            new T.CylinderGeometry(0.04, 0.08, h, 5),
            new T.MeshLambertMaterial({ color: 0x4e3827 }),
          );
        b.position
          .set(Math.sin(a), 0.22 * Math.cos(a), Math.cos(a))
          .normalize()
          .multiplyScalar(0.98 + h * 0.5);
        b.quaternion.setFromUnitVectors(new V(0, 1, 0), b.position.clone().normalize());
        mesh.add(b);
      }
    return mesh;
  }
  // Diffuse limbs, stellar surface, wind belts and small dust motes
  const time = { value: 0 };
  function globe(isSun) {
    const vertexShader = `
 varying vec3 at,norm,world;
 void main(){
  at=position;
  norm=normalize(mat3(modelMatrix)*normal);
  world=(modelMatrix*vec4(position,1.)).xyz;
  gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
 }`;
    const fragmentShader = `
 varying vec3 at,norm,world;
 uniform float clock;
 uniform float visibility;
 uniform bool star;
 float hash(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
 float val(vec3 p){
  vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  vec2 j=vec2(0,1);
  return mix(mix(mix(hash(i),hash(i+j.yxx),f.x),mix(hash(i+j.xyx),hash(i+j.yyx),f.x),f.y),
    mix(mix(hash(i+j.xxy),hash(i+j.yxy),f.x),mix(hash(i+j.xyy),hash(i+j.yyy),f.x),f.y),f.z);
 }
 float fbm(vec3 a){return .53*val(a)+.26*val(2.13*a+2.)+.14*val(a*4.35+4.)+.07*val(a*8.17+11.);}
 void main(){
  vec3 p=normalize(at),n=normalize(norm);
  float edge=1.-max(0.,dot(n,normalize(cameraPosition-world)));
  vec3 col;
  if(star){
   float z=fbm(p*4.+.085*clock);
   float w=fbm(p*11.+3.*z);
   float h=1.-smoothstep(.0,.047,abs(w-.48));
   col=vec3(1.,.26+.51*z+.16*h,.019+.05*z+.18*h)+vec3(.2,.22,.07)*pow(edge,2.);
  }else{
   float day=clamp(.5+.5*dot(n,normalize(-world)),0.,1.);
   p.y+=.118*sin(p.x*3.3+p.z*2.+p.y*3.)+.18*fbm(p*3.5+clock*.009);
   float a=fbm(p*vec3(2.1,7.6,2.1)+vec3(clock*.011,0.,0.));
   float b=fbm(p*vec3(3.2,16.,3.2)+a*1.2);
   float wind=smoothstep(.11,.89,.58*a+.42*b);
   col=mix(vec3(.068,.117,.075),vec3(.267,.32,.145),wind)*(.56+.84*day);
   col+=vec3(.21,.53,.51)*pow(edge,3.8)*(.45+day)+vec3(.18,.4,.36)*pow(edge,10.);
  }
  gl_FragColor=vec4(col,visibility);
 }`;
    return new T.Mesh(
      new T.SphereGeometry(1, 96, 64),
      new T.ShaderMaterial({
        uniforms: { clock: time, star: { value: isSun }, visibility: { value: 1 } },
        vertexShader,
        fragmentShader,
      }),
    );
  }
  function halo(body, tint, intensity, spread) {
    const size = 256,
      can = canvas.ownerDocument.createElement('canvas');
    can.width = can.height = size;
    const ctx = can.getContext('2d'),
      g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
    for (let i = 0; i <= 80; i++) {
      const x = i / 80,
        a = Math.min(1, Math.exp(-Math.max(0, x * spread - 1) * (spread > 2 ? 1.22 : 10))) * (1 - x ** 9);
      g.addColorStop(x, 'rgba(255,255,255,' + a + ')');
    }
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
    const s = new T.Sprite(
      new T.SpriteMaterial({
        map: new T.CanvasTexture(can),
        color: new C(tint),
        opacity: intensity,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    );
    s.scale.setScalar(2 * spread);
    body.add(s);
  }
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(40, 1, 0.028, 340);
  const initialWidth = canvas.width,
    initialHeight = canvas.height;
  const attributes = { antialias: true, alpha: true };
  const context = canvas.getContext('webgl2', attributes) || canvas.getContext('webgl', attributes);
  if (!context) throw new Error('WebGL is unavailable');
  const renderer = new T.WebGLRenderer({ canvas, context, antialias: true });
  renderer.setClearColor(0x030408);
  renderer.setPixelRatio(Math.min(canvas.ownerDocument.defaultView?.devicePixelRatio ?? 1, 1.8));
  const sun = globe(true);
  sun.scale.setScalar(1.08);
  scene.add(sun);
  halo(sun, 0xff8423, 0.76, 5.5);
  halo(sun, 0xffaa41, 0.84, 1.6);
  scene.add(new T.AmbientLight(0xa8bbeb, 0.78), new T.PointLight(0xffe0b4, 3.15, 0, 0));
  const key = new T.DirectionalLight(0xfff1de, 0.66);
  key.position.set(-5, 6, 5);
  scene.add(key);
  const starMat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader: `attribute vec4 style; varying vec3 col;void main(){col=style.rgb;gl_PointSize=style.a;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 col;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(col,1.-smoothstep(.03,.5,d));}`,
  });
  const pts = [],
    tones = [];
  for (let i = 0; i < 19500; i++) {
    const v = new V().setFromSphericalCoords(95 + rnd() * 95, Math.acos(2 * rnd() - 1), rnd() * tau),
      s = rnd() ** 5,
      h = 0.36 + 0.57 * rnd();
    pts.push(v.x, v.y, v.z);
    tones.push(
      h,
      h * (0.8 + rnd() * 0.23),
      h * (0.69 + 0.53 * rnd()),
      (0.95 + s * 2.2) * renderer.getPixelRatio(),
    );
  }
  const stars = new T.BufferGeometry();
  stars.setAttribute('position', new T.Float32BufferAttribute(pts, 3));
  stars.setAttribute('style', new T.Float32BufferAttribute(tones, 4));
  scene.add(new T.Points(stars, starMat));
  const models = [globe(false), forestWorld(), fracturedWorld(), dunes(false)];
  // The vector lengths set orbital radii. From the Sun outward: Twins, Hearth, Hollow, Deep.
  const origins = [
    [5.07758, 4.13414, 16.44635],
    [4.3792, 0.44375, -7.849],
    [10.79807, -0.40675, -7.69803],
    [-2.058, -1.2746, 4.0096],
  ].map((v) => new V(...v));
  const radii = [1.568, 1.322, 1.531, 0.63],
    groups = [],
    routes = [],
    paths = [],
    satellites = [];
  models.forEach((m, i) => {
    const group = new T.Group();
    groups.push(group);
    group.position.copy(origins[i]);
    scene.add(group);
    group.add(m);
    m.scale.setScalar(radii[i]);
    halo(m, [0x74ebde, 0x4975bd, 0x382896, 0xffbc77][i], [0.74, 0.76, 0.34, 0.25][i], 1.48);
    const radial = origins[i],
      tangent = new V(radial.z, 0, -radial.x).normalize().multiplyScalar(radial.length()),
      path = [];
    // The render path and the moving body share exactly the same orbital plane.
    const sample = (v, a) =>
      v.copy(radial).multiplyScalar(Math.cos(a)).addScaledVector(tangent, Math.sin(a));
    paths.push(sample);
    for (let j = 0; j < 320; j++) path.push(sample(new V(), (j * tau) / 320));
    const ring = new T.LineLoop(
      new T.BufferGeometry().setFromPoints(path),
      new T.LineBasicMaterial({ color: 0xd5c7ae, transparent: true, opacity: 0.27, depthWrite: false }),
    );
    routes.push(ring);
    scene.add(ring);
    if (i === 1 || i === 2) {
      const moon = new T.Mesh(
        new T.IcosahedronGeometry(i === 1 ? 0.159 : 1, 2),
        i === 1
          ? new T.MeshLambertMaterial({ color: 0x978d81, flatShading: true })
          : new T.MeshBasicMaterial({ color: 0xdc6029 }),
      );
      if (i === 2) {
        moon.scale.setScalar(0.135);
        halo(moon, 0xff5422, 0.52, 3);
      }
      moon.position.set(1.73, 0.83, -0.37);
      group.add(moon);
      const offset = moon.position.clone(),
        axis = new V(-0.32, 0.94, 0.61).normalize();
      const side = new V().crossVectors(axis, offset).setLength(offset.length());
      satellites.push({ moon, offset, side, period: i === 1 ? 125 : 156 });
    }
  });
  const ember = dunes(true);
  ember.scale.setScalar(0.544);
  groups[3].add(ember);
  models[3].position.set(-1.125, 0.235, 0);
  ember.position.set(1.125, -0.235, 0);
  const grains = [],
    sand = new T.BufferGeometry();
  // A rounded triangle wave gives nearly constant flow between short turnarounds.
  // Its derivative and the particle displacement agree even at the 48 s seam.
  function sampleSand(seconds) {
    const phase = ((seconds % 48) * PI) / 24,
      k = 0.985;
    const h = k * Math.sin(phase),
      angle = Math.asin(h);
    const velocity = Math.cos(phase) / Math.sqrt(1 - h * h);
    const speed = Math.abs(velocity) < 1e-9 ? 0 : Math.abs(velocity);
    const ember = 0.5 + angle / (2 * Math.asin(k));
    return {
      direction: speed ? Math.sign(velocity) : 0,
      speed,
      offset: (angle * 24) / (PI * k),
      ash: 1 - ember,
      ember,
    };
  }
  // A shallow layer fills the valleys. Only its vertices move, leaving the
  // original planet silhouettes, orbital transforms and picking radii intact.
  function duneLayer(body, red) {
    const g = new T.IcosahedronGeometry(1, 18),
      p = g.attributes.position,
      filled = p.clone();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i);
      const r =
        (red ? 0.89 : 0.96) - 0.073 * y * y + 0.011 * Math.sin(13 * x + 3 * y) * Math.cos(15 * z + 6 * y);
      const high = r + (red ? 0.096 : 0.074);
      p.setXYZ(i, x * r, y * r, z * r);
      filled.setXYZ(i, x * high, y * high, z * high);
    }
    g.morphAttributes.position = [filled];
    const layer = new T.Mesh(
      g,
      new T.MeshLambertMaterial({ color: red ? 0xa45b32 : 0xc68d53, flatShading: true }),
    );
    body.add(layer);
    return layer;
  }
  const ashLayer = duneLayer(models[3], false),
    emberLayer = duneLayer(ember, true);
  const sandStyle = [],
    sandTravel = { value: 0 },
    pixelFocal = { value: 1 };
  // Dense fine grains, with loose groups of larger grains for visible motion.
  // All paths use a positive rate and a shared displacement, never two emitters.
  for (let i = 0; i < 9200; i++) {
    const r = rnd() ** 0.68;
    grains.push(rnd(), rnd() * tau, r);
    sandStyle.push(0.34 - 0.07 * r + 0.027 * rnd(), 0.66 + 0.52 * rnd(), 0.012 + 0.008 * rnd());
  }
  for (let i = 0; i < 110; i++) {
    const u = rnd(),
      a = rnd() * tau,
      r = 0.48 + 0.55 * rnd(),
      rate = 0.26 + 0.055 * rnd(),
      tint = 0.55 + 0.8 * rnd();
    for (let j = 0; j < 16; j++) {
      grains.push(u + 0.045 * rnd(), a + 0.33 * rnd(), r + 0.08 * rnd());
      sandStyle.push(rate, tint, 0.017 + 0.009 * rnd());
    }
  }
  sand.setAttribute('position', new T.Float32BufferAttribute(grains, 3));
  sand.setAttribute('style', new T.Float32BufferAttribute(sandStyle, 3));
  const sandAxis = ember.position.clone().sub(models[3].position),
    span = sandAxis.length();
  sand.boundingSphere = new T.Sphere(new V(), span * 0.5);
  const stream = new T.Points(
    sand,
    new T.ShaderMaterial({
      uniforms: {
        travel: sandTravel,
        focal: pixelFocal,
        span: { value: span },
        visibility: { value: 1 },
      },
      transparent: true,
      depthWrite: false,
      vertexShader: `
 attribute vec3 style;
 uniform float travel,focal,span;
 varying vec3 tint;
 varying float opacity;
 void main(){
  // Wrap at depth inside the two planets. The plume flares on both shores.
  float u=fract(position.x+travel*style.x);
  float shore=min(u,1.-u);
  float radius=mix(.37,.137,smoothstep(.06,.43,shore))*position.z;
  float a=position.y+.45*u;
  float x=mix(-span*.5+.28,span*.5-.19,u);
  vec3 p=vec3(x,radius*sin(a)-.025*sin(3.14159*u),radius*cos(a));
  vec4 view=modelViewMatrix*vec4(p,1.);
  gl_Position=projectionMatrix*view;
  gl_PointSize=clamp(focal*style.z/max(.01,-view.z),1.1,10.);
  float light=.5+.5*sin(a+.4);
  tint=mix(vec3(.41,.223,.123),vec3(.82,.56,.305),light)*style.y;
  opacity=.69*smoothstep(0.,.08,shore)*(1.-.45*smoothstep(.74,1.12,position.z));
 }`,
      fragmentShader: `
 uniform float visibility;
 varying vec3 tint;
 varying float opacity;
 void main(){
  vec2 d=gl_PointCoord-.5;
  gl_FragColor=vec4(tint,visibility*opacity*(1.-smoothstep(.05,.25,dot(d,d))));
 }`,
    }),
  );
  stream.quaternion.setFromUnitVectors(new V(1, 0, 0), sandAxis.normalize());
  stream.onBeforeRender = (renderer, scene, camera) => {
    pixelFocal.value = 0.5 * renderer.domElement.height * camera.projectionMatrix.elements[5];
  };
  groups[3].add(stream);
  function updateSand(seconds) {
    const state = sampleSand(seconds);
    sandTravel.value = state.offset;
    ashLayer.morphTargetInfluences[0] = state.ash;
    emberLayer.morphTargetInfluences[0] = state.ember;
    return state;
  }
  updateSand(time.value);

  // The host owns the canvas and may mount a new scene on the same WebGL context.
  let disposed = false;
  function dispose() {
    if (disposed) return;
    disposed = true;
    renderer.setAnimationLoop(null);
    const resources = new Set();
    scene.traverse((node) => {
      if (node.isInstancedMesh) resources.add(node);
      if (node.geometry) resources.add(node.geometry);
      if (!node.material) return;
      const materials = Array.isArray(node.material) ? node.material : [node.material];
      for (const material of materials) {
        if (resources.has(material)) continue;
        resources.add(material);
        for (const value of Object.values(material)) {
          if (value?.isTexture) resources.add(value);
        }
        for (const uniform of Object.values(material.uniforms ?? {})) {
          if (uniform.value?.isTexture) resources.add(uniform.value);
        }
      }
    });
    for (const resource of resources) resource.dispose();
    scene.clear();
    renderer.resetState();
    // Three r160 leaves canvas upload flags set after rendering halo sprites.
    // These flags are invalid for the next renderer's default 3D textures.
    const gl = renderer.getContext();
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    renderer.dispose();
    // Reusing a HiDPI drawing buffer as the next logical size doubles its scale.
    canvas.width = initialWidth;
    canvas.height = initialHeight;
  }
  return {
    scene,
    cam,
    renderer,
    models,
    ember,
    groups,
    routes,
    paths,
    satellites,
    sun,
    time,
    updateSand,
    radii,
    dispose,
  };
}
