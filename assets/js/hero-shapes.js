/* Hero story shapes: the globe's dots regroup into a BMX bike, a pen nib and an airliner.
   window.heroShape(name, n) → { pos, col, wheel } for exactly n dots. Plain geometry, no dependencies.
   col: 0 ink · 1 clay · 2 soft. wheel: 0 fixed · 1 rear wheel · 2 front wheel · 3 crank (they turn). */
(() => {
  const TAU = Math.PI * 2, GOLD = 2.39996;
  const lerp = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const dist = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
  const INK = 0, CLAY = 1, SOFT = 2;

  // Primitives: { w: share of dots, at(i, n) → [x, y, z], c, p }
  const tube = (a, b, r, c, p = 0, d = 1) => {          // straight tube between two points
    const l = dist(a, b), u = b.map((v, i) => (v - a[i]) / l);
    const n1 = Math.abs(u[2]) > .9 ? [1, 0, 0] : [-u[1], u[0], 0].map(v => v / Math.hypot(u[0], u[1]));
    const n2 = [u[1] * n1[2] - u[2] * n1[1], u[2] * n1[0] - u[0] * n1[2], u[0] * n1[1] - u[1] * n1[0]];
    return { w: l * d * (.5 + r * 9), c, p, at: (i, n) => { const q = lerp(a, b, (i + .5) / n), g = i * GOLD;
      return q.map((v, k) => v + r * (Math.cos(g) * n1[k] + Math.sin(g) * n2[k])); } };
  };
  const ring = (o, R, r, c, p = 0, d = 1) => ({ w: TAU * R * d * (.5 + r * 9), c, p, at: (i, n) => {
    const t = i / n * TAU, g = i * GOLD, q = R + r * Math.cos(g);
    return [o[0] + q * Math.cos(t), o[1] + q * Math.sin(t), o[2] + r * Math.sin(g)]; } });
  const face = (a, b, c3, c, d = 1) => {                  // triangle filled with rows of dots
    const ab = dist(a, b), ac = dist(a, c3), bc = dist(b, c3), s = (ab + ac + bc) / 2;
    return { w: Math.sqrt(s * (s - ab) * (s - ac) * (s - bc)) * d * 3, c, p: 0, at: (i, n) => {
      const rows = Math.max(2, Math.round(Math.sqrt(n * 2))), t = Math.sqrt((i + .5) / n), k = Math.floor(t * rows), lo = (k / rows) ** 2 * n, hi = ((k + 1) / rows) ** 2 * n;
      return lerp(lerp(a, b, (k + .5) / rows), lerp(a, c3, (k + .5) / rows), Math.min(1, Math.max(0, (i + .5 - lo) / (hi - lo)))); } };
  };
  const path = (f, w, r, c) => ({ w, c, p: 0, at: (i, n) => { const q = f((i + .5) / n), g = i * GOLD; return [q[0] + r * Math.cos(g), q[1] + r * Math.sin(g), q[2] || 0]; } });
  const bez = (a, b, c, d) => t => { const m = 1 - t; return [0, 1].map(k => m * m * m * a[k] + 3 * m * m * t * b[k] + 3 * m * t * t * c[k] + t * t * t * d[k]); };

  const SHAPES = {
    bmx() {
      const RW = [-1.16, -.72, 0], FW = [1.2, -.72, 0], BB = [-.22, -.66, 0], ST = [-.42, -.04, 0], HT = [.7, .42, 0], HB = [.8, .1, 0];
      const out = [];
      [[RW, 1], [FW, 2]].forEach(([o, p]) => {
        out.push(ring(o, .8, .062, INK, p, 1.25), ring(o, .67, .012, SOFT, p, .8), ring(o, .09, .04, CLAY, p));
        for (let s = 0; s < 12; s++) { const a = s / 12 * TAU; out.push(tube([o[0] + .12 * Math.cos(a), o[1] + .12 * Math.sin(a), 0], [o[0] + .66 * Math.cos(a), o[1] + .66 * Math.sin(a), 0], .004, SOFT, p, .5)); }
      });
      const F = (a, b, r = .05) => out.push(tube(a, b, r, CLAY, 0, 1.5));
      F(HB, BB, .06); F(HT, ST); F(ST, BB); F(HT, HB, .065);
      [-.1, .1].forEach(z => {
        F([RW[0], RW[1], z], [BB[0], BB[1], z * .5], .03); F([RW[0], RW[1], z], [ST[0], ST[1], z * .3], .026);
        out.push(tube([HB[0], HB[1], z], [FW[0], FW[1], z], .038, INK, 0, 1.3));
      });
      out.push(tube(ST, [-.48, .14, 0], .035, INK), tube([-.78, .24, 0], [-.26, .16, 0], .06, INK, 0, 1.8));                       // seat
      out.push(tube(HT, [.67, .54, 0], .05, INK), tube([.67, .54, 0], [.82, .58, 0], .05, INK));                                  // stem
      [-1, 1].forEach(s => out.push(tube([.82, .58, 0], [.79, .6, s * .2], .03, INK, 0, 1.5), tube([.79, .6, s * .2], [.68, 1.22, s * .48], .034, INK, 0, 1.6),
        tube([.68, 1.22, s * .48], [.56, 1.25, s * .95], .045, CLAY, 0, 1.6)));                                                    // bars and grips
      out.push(tube([.72, 1.0, -.39], [.72, 1.0, .39], .022, INK, 0, 1.5));
      const pl = [[.8, 1.12, -.23], [.8, 1.12, .23], [.88, .68, .17], [.88, .68, -.17]];                                          // race plate
      out.push(face(pl[0], pl[1], pl[2], CLAY, 2.2), face(pl[0], pl[2], pl[3], CLAY, 2.2));
      out.push(ring([BB[0], BB[1], .1], .2, .016, INK, 3, 1.3));
      [1, -1].forEach(s => out.push(tube([BB[0], BB[1], s * .13], [BB[0] + s * .34, BB[1] - s * .06, s * .13], .028, INK, 3), tube([BB[0] + s * .34, BB[1] - s * .06, s * .13], [BB[0] + s * .34, BB[1] - s * .06, s * .36], .05, INK, 3)));
      return out;
    },
    pen() {
      const P = [-.5, -.62], a = -42 * Math.PI / 180, sc = .98;
      const T = ([x, y], z) => { y = (y + 1.6) * sc; x *= sc; return [P[0] + x * Math.cos(a) - y * Math.sin(a), P[1] + x * Math.sin(a) + y * Math.cos(a), z]; };
      const side = s => t => t < .62 ? bez([0, -1.6], [s * .1, -1.0], [s * .74, -.55], [s * .74, .05])(t / .62) : bez([s * .74, .05], [s * .74, .42], [s * .46, .5], [s * .46, .95])((t - .62) / .38);
      const out = [];
      [-.13, .13].forEach(z => {
        [-1, 1].forEach(s => out.push({ w: 2.1, c: INK, p: 0, at: (i, n) => T(side(s)((i + .5) / n), z * (.35 + .65 * Math.min(1, (i + .5) / n * 2))) }));
        out.push({ w: 3, c: SOFT, p: 0, at: (i, n) => { const t = .12 + .88 * Math.sqrt((i + .5) / n), x = ((i * .61803) % 1) * 2 - 1, q = side(1)(t);
          let u = q[0] * x * .9, v = q[1]; const dd = Math.hypot(u, v + .12); if (dd < .26) { u = u / (dd || 1) * .26; v = -.12 + (v + .12) / (dd || 1) * .26; } return T([u, v], z * .9); } });
        out.push({ w: .8, c: CLAY, p: 0, at: (i, n) => { const t = i / n * TAU; return T([.17 * Math.cos(t), -.12 + .17 * Math.sin(t)], z); } });
        out.push({ w: .7, c: INK, p: 0, at: (i, n) => T([0, -1.5 + 1.2 * (i + .5) / n], z * .6) });
      });
      const cols = 26;                                                                                                             // collar
      out.push({ w: 2.8, c: CLAY, p: 0, at: (i, n) => { const rows = Math.max(2, Math.ceil(n / cols)), t = (i % cols) / cols * TAU; return T([.47 * Math.cos(t), .98 + .34 * Math.floor(i / cols) / (rows - 1)], .16 * Math.sin(t)); } });
      const A = [-1.95, -.55];
      out.push(path(bez(A, [-1.55, -2.1], [-.95, -1.75], P), 2.6, .022, CLAY));                                                    // the curve it draws
      out.push(path(bez(P, [-.05, .5 - 1.0], [.9, -2.1], [1.95, -1.1]), 1.5, .006, SOFT));                                          // where it goes next
      const H = [[A, [-1.62, -1.75]], [[1.95, -1.1], [1.25, -1.72]]];
      H.forEach(([p, q]) => { out.push(path(t => lerp(p, q, t), .5, .004, INK), ring([...q, 0], .05, .02, INK));
        out.push(path(t => { const k = t * 4, s = .09, e = [[-s, -s], [s, -s], [s, s], [-s, s], [-s, -s]], i = Math.min(3, Math.floor(k)), g = lerp(e[i], e[i + 1], k - i); return [p[0] + g[0], p[1] + g[1]]; }, .7, .008, INK)); });
      return out;
    },
    plane() {                                                       // a flat side silhouette of an airliner: one outline, an even grid inside
      const B = (a, b, c, d, k = 14) => Array.from({ length: k }, (_, i) => bez(a, b, c, d)((i + 1) / k));
      const body = [[1.85, -.08], ...B([1.85, -.08], [1.83, .13], [1.55, .27], [1.1, .27]), [-.85, .27],                 // nose, roof
        [-1.5, 1.02], [-1.78, 1.02], [-1.8, .4], [-1.86, .22],                                            // fin, tail cone
        ...B([-1.86, .22], [-1.4, -.06], [-1, -.25], [-.6, -.27]), [-.45, -.27], [-.86, -.39], [-.74, -.43], [.5, -.3], [.6, -.27],   // belly, wing
        [1.15, -.27], ...B([1.15, -.27], [1.6, -.26], [1.82, -.2], [1.85, -.08])];
      const eng = Array.from({ length: 40 }, (_, i) => { const a = i / 40 * TAU, c = Math.cos(a); return [.55 + .36 * Math.sign(c) * Math.abs(c) ** .25, -.58 + .12 * Math.sin(a)]; });
      const inside = (P, x, y) => { let o = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[i], [c, d] = P[j];
        if ((b > y) !== (d > y) && x < (c - a) * (y - b) / (d - b) + a) o = !o; } return o; };
      const area = P => Math.abs(P.reduce((s, [a, b], i) => { const [c, d] = P[(i + 1) % P.length]; return s + a * d - b * c; }, 0) / 2);
      const grid = (P, keep = () => true) => { const cache = {}; return (i, n) => {                                     // hexagonal grid with about n points
        if (!cache[n]) { const xs = P.map(q => q[0]), ys = P.map(q => q[1]);
          const lay = sp => { const g = []; for (let y = Math.min(...ys) + sp / 2, r = 0; y < Math.max(...ys); y += sp * .866, r++)
            for (let x = Math.min(...xs) + (r % 2 ? sp / 2 : 0); x < Math.max(...xs); x += sp) if (inside(P, x, y) && keep(x, y)) g.push([x, y, 0]); return g; };
          let sp = Math.sqrt(area(P) / n * .87), g = lay(sp); sp *= Math.sqrt(Math.max(1, g.length) / n); g = lay(sp);   // second pass fits the kept part
          cache[n] = g.length ? g : [[0, 0, 0]]; }
        const g = cache[n]; return g[Math.min(g.length - 1, Math.floor(i * g.length / n))]; }; };
      const edge = P => { const L = [0]; P.forEach((q, i) => L.push(L[i] + dist(q, P[(i + 1) % P.length])));
        return (i, n) => { const d = (i + .5) / n * L[P.length]; let k = 0; while (L[k + 1] < d) k++;
          return [...lerp(P[k], P[(k + 1) % P.length], (d - L[k]) / (L[k + 1] - L[k])), 0]; }; };
      const fin = (x, y) => x < -.9 && y > .3;
      const out = [
        { w: 5.2, c: SOFT, p: 0, at: grid(body, (x, y) => !fin(x, y)) }, { w: .9, c: CLAY, p: 0, at: grid(body, fin) },
        { w: 3.2, c: INK, p: 0, at: edge(body) }, { w: .45, c: SOFT, p: 0, at: grid(eng) }, { w: 1.1, c: INK, p: 0, at: edge(eng) },
        { w: .4, c: CLAY, p: 0, at: (i, n) => [.91, -.58 + .11 * Math.cos(i / n * TAU), 0] },                                      // intake
        { w: .5, c: INK, p: 0, at: (i, n) => { const k = i % 19, a = i / n * TAU * 7; return [-.7 + k * .095 + .013 * Math.cos(a), .08 + .013 * Math.sin(a), 0]; } },   // windows
        tube([1.4, .15, 0], [1.6, .1, 0], .006, INK, 0, 1.4), tube([.5, -.46, 0], [.42, -.3, 0], .005, INK, 0, 1.6)                 // cockpit, pylon
      ];
      out.forEach(o => { const f = o.at; o.at = (i, n) => { const q = f(i, n); return [q[0] * .92 + .05, q[1] * .92 + .2, q[2]]; }; });
      return out;
    }
  };

  window.heroShape = (name, n) => {
    const prims = SHAPES[name](), W = prims.reduce((s, p) => s + p.w, 0), dots = [];
    let acc = 0, done = 0;
    prims.forEach(p => { acc += p.w; const upTo = Math.round(acc / W * n), k = upTo - done; done = upTo;
      for (let i = 0; i < k; i++) dots.push([p.at(i, k), p.c, p.p]); });
    dots.sort((a, b) => a[0][0] - b[0][0]);                 // left to right, so neighbours travel together
    const pos = new Float32Array(n * 3), col = new Float32Array(n), wheel = new Float32Array(n);
    dots.forEach(([q, c, w], i) => { pos.set(q, i * 3); col[i] = c; wheel[i] = w; });
    return { pos, col, wheel };
  };

  /* ---------- the dot cloud (three.js), shared by main.js (desktop) and phone.js ----------
     Each dot flies from shape "a" to shape "b" while uMix goes 0 → 1.
     land: globe dots as x,y,z list · copies: dots per land dot (on the globe the extra ones overlap) */
  window.heroDots = (land, copies, COL) => {
    const THREE = window.THREE, LANDS = land.length / 3, DOTS = LANDS * copies;
    const dotTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
      x.beginPath(); x.arc(32, 32, 28, 0, 7); x.fillStyle = '#fff'; x.fill(); return new THREE.CanvasTexture(c); })();
    const SHAPE = [{ pos: Float32Array.from({ length: DOTS * 3 }, (_, i) => land[i % (LANDS * 3)]), col: new Float32Array(DOTS).fill(3), wheel: new Float32Array(DOTS) }]
      .concat(['bmx', 'pen', 'plane'].map(n => window.heroShape(n, DOTS)));
    const p = SHAPE[0].pos; let r = 7;                       // shuffle once, so continents dissolve evenly
    for (let i = DOTS - 1; i > 0; i--) { r = (r * 16807) % 2147483647; const j = r % (i + 1);
      for (let k = 0; k < 3; k++) { const t = p[i * 3 + k]; p[i * 3 + k] = p[j * 3 + k]; p[j * 3 + k] = t; } }
    const POSE = [[0, 0, 0], [.14, -.62, 0], [.08, -.3, 0], [0, 0, .05]];   // resting rotation of each shape
    const dotGeo = new THREE.BufferGeometry();
    const ATTR = SHAPE.map(s => [new THREE.BufferAttribute(s.pos, 3), new THREE.BufferAttribute(s.col, 1), new THREE.BufferAttribute(s.wheel, 1)]);   // one GPU copy per shape
    const setShape = (k, i) => ['pos', 'col', 'wheel'].forEach((key, n) =>
      dotGeo.setAttribute((k ? ['bPos', 'bCol', 'bWheel'] : ['position', 'aCol', 'aWheel'])[n], ATTR[i][n]));
    setShape(0, 0); setShape(1, 0);
    dotGeo.setAttribute('seed', new THREE.BufferAttribute(Float32Array.from({ length: DOTS * 3 }, (_, i) => Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1), 3));
    const U = { uMix: { value: 0 }, uA: { value: new THREE.Matrix4() }, uB: { value: new THREE.Matrix4() }, uTurn: { value: 0 }, uPx: { value: 1 }, uMap: { value: dotTex },
      uDot: { value: COL.dayDot.clone() }, uInk: { value: new THREE.Color('#1F1E1B') }, uClay: { value: COL.clay }, uSoft: { value: new THREE.Color('#A89C88') } };
    const dotMat = new THREE.ShaderMaterial({ uniforms: U, transparent: true, vertexShader: `
      attribute vec3 bPos, seed; attribute float aCol, bCol, aWheel, bWheel;
      uniform float uMix, uTurn, uPx; uniform mat4 uA, uB; uniform vec3 uDot, uInk, uClay, uSoft; varying vec3 vC;
      vec3 tint(float c) { return c < .5 ? uInk : c < 1.5 ? uClay : c < 2.5 ? uSoft : uDot; }
      vec3 roll(vec3 p, float w) {
        if (w < .5) return p;
        vec2 o = w < 1.5 ? vec2(-1.16, -.72) : w < 2.5 ? vec2(1.2, -.72) : vec2(-.22, -.66);
        float a = -uTurn * (w > 2.5 ? .45 : 1.), s = sin(a), c = cos(a); vec2 q = p.xy - o;
        return vec3(o + vec2(c * q.x - s * q.y, s * q.x + c * q.y), p.z);
      }
      void main() {
        float k = clamp(uMix * 1.55 - seed.x * .55, 0., 1.); k = k * k * k * (k * (k * 6. - 15.) + 10.);
        vec3 a = (uA * vec4(roll(position, aWheel), 1.)).xyz, b = (uB * vec4(roll(bPos, bWheel), 1.)).xyz;
        vec3 p = mix(a, b, k) + (seed - .5) * vec3(1.5, 1.5, 1.1) * sin(3.14159 * k);
        vC = mix(tint(aCol), tint(bCol), k);
        vec4 mv = modelViewMatrix * vec4(p, 1.);
        float size = mix(aCol > 2.5 ? .056 : .042, bCol > 2.5 ? .056 : .042, k);
        gl_PointSize = size * uPx / -mv.z; gl_Position = projectionMatrix * mv;
      }`, fragmentShader: `uniform sampler2D uMap; varying vec3 vC; void main() { float a = texture2D(uMap, gl_PointCoord).a; if (a < .4) discard; gl_FragColor = vec4(vC, a); }` });
    const points = new THREE.Points(dotGeo, dotMat); points.frustumCulled = false;
    const eul = new THREE.Euler();
    const pose = (m, i, now, globeM, aim) => {
      if (i === 0) return m.copy(globeM);
      const s = now / 1000, q = POSE[i];
      const sway = i === 3 ? .25 : 1;                          // the plane is flat: keep it facing the viewer
      eul.set(q[0] + aim.y * .35 * sway + Math.sin(s * .9) * .04 * sway, q[1] + aim.x * .7 * sway + Math.sin(s * .6) * .16 * sway, q[2] + Math.sin(s * .8) * (i === 3 ? .07 : .02));
      m.makeRotationFromEuler(eul); m.elements[13] = Math.sin(s * 1.3) * (i === 3 ? .1 : .03); return m;
    };
    return { points, U, setShape, pose, count: SHAPE.length };
  };

  /* ---------- the route marker: a dot that turns into a plane over the ocean ----------
     planeMix(u): 0 = dot, 1 = plane, along the route João Pessoa (u = 0) → Verona (u = 1).
     routePlane(THREE): a flat top-view plane; .fly(curve, u, size) lays it on the route, nose forward. */
  const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  window.planeMix = u => smooth(.06, .16, u) * (1 - smooth(.88, .97, u));
  window.routePlane = (THREE, color = 0xFFE3D2) => {
    const top = [[.5, 0], [.47, .03], [.41, .052], [.1, .056], [-.13, .46], [-.21, .46], [-.07, .056], [-.33, .05], [-.41, .19], [-.47, .19], [-.44, .03], [-.5, .012]];
    const pts = top.concat(top.slice(1).reverse().map(([x, y]) => [x, -y])), shape = new THREE.Shape();
    pts.forEach(([x, y], i) => i ? shape.lineTo(x, y) : shape.moveTo(x, y));
    const g = new THREE.Group(), mesh = new THREE.Mesh(new THREE.ShapeGeometry(shape), new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }));
    g.add(mesh); g.visible = false;
    const m = new THREE.Matrix4(), N = new THREE.Vector3(), F = new THREE.Vector3(), S = new THREE.Vector3();
    g.fly = (curve, u, size) => {
      const f = window.planeMix(u); g.visible = f > .01; if (!g.visible) return f;
      const p = curve.getPoint(u); N.copy(p).normalize(); F.copy(curve.getTangent(u)); F.addScaledVector(N, -F.dot(N)).normalize(); S.crossVectors(N, F);
      m.makeBasis(F, S, N); g.quaternion.setFromRotationMatrix(m); g.position.copy(p).addScaledVector(N, .02);
      g.scale.setScalar(Math.max(f, .001) * size); return f;
    };
    return g;
  };

  /* ---------- the story: captions, chapter buttons, pause, and which shape comes next ----------
     away(): true when the hero is left and the dots must be a globe again */
  window.heroStory = (HD, away, onChange = () => {}) => {
    const el = document.getElementById('story'), items = [...el.querySelectorAll('li')], tabs = [...el.querySelectorAll('.story-nav [data-k]')], pause = document.getElementById('storyPause');
    const HOLD = [3.2, 5, 4.6, 4.6], FLY = 1.7;
    let a = 0, b = 0, mix = 1, t = 0, want = 0, held = false, hover = false;
    const say = k => { items.forEach((x, i) => x.classList.toggle('on', i === k)); tabs.forEach((x, i) => { x.classList.toggle('on', i === k); x.setAttribute('aria-pressed', i === k); }); };
    const go = k => { want = k; t = 0; };
    tabs.forEach((x, i) => x.addEventListener('click', () => { go(i); hold(true); }));
    const hold = v => { held = v; pause.setAttribute('aria-label', v ? 'Play the story' : 'Pause the story'); pause.classList.toggle('held', v); };
    pause.addEventListener('click', () => hold(!held));
    el.addEventListener('pointerenter', () => hover = true); el.addEventListener('pointerleave', () => hover = false);
    say(0);
    return { tick(dt) {
      const gone = away();
      if (gone) { want = 0; t = 0; }
      if (mix < 1) mix = Math.min(1, mix + dt / FLY * (want !== b ? 2.6 : 1));
      else if (want !== b) { a = b; b = want; mix = 0; HD.setShape(0, a); HD.setShape(1, b); say(b); onChange(); }
      else if (!gone && !held && !hover) { t += dt; if (t > HOLD[b]) go((b + 1) % HD.count); }
      tabs[b].style.setProperty('--p', held ? 1 : Math.min(1, t / HOLD[b]));
      return { a, b, mix, globe: (a === 0 ? 1 - mix : 0) + (b === 0 ? mix : 0) };
    } };
  };

  /* ---------- the headline: letters start scattered, then find their order ----------
     Each letter is a small spring. hop(): a light wave, played when the shape changes.
     Move the mouse through the title, or tap it, and the letters give way. */
  window.heroTitle = h1 => {
    const plain = h1.innerHTML, L = []; h1.setAttribute('aria-label', h1.innerText.replace(/\s+/g, ' ').trim());
    const split = (n, wrap) => [...n.childNodes].forEach(c => {
      if (c.nodeType === 3) { const f = document.createDocumentFragment();
        c.textContent.split(/(\s+)/).forEach(t => { if (!t) return; if (/^\s+$/.test(t)) return f.append(' ');
          const w = document.createElement('span'); w.className = 'lw'; [...t].forEach(ch => w.append(wrap(ch))); f.append(w); });
        c.replaceWith(f);
      } else if (c.tagName !== 'BR') split(c, wrap); });
    split(h1, ch => { const el = document.createElement('span'); el.className = 'lt'; el.textContent = ch; el.setAttribute('aria-hidden', 'true');
      L.push({ el, x: 0, y: 0, r: 0, vx: 0, vy: 0, vr: 0, free: 0 }); return el; });
    // separate letters lose the font's kerning: measure the untouched headline and give it back
    const kern = () => {
      const g = h1.cloneNode(false); g.removeAttribute('id'); g.innerHTML = plain; g.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap'; g.setAttribute('aria-hidden', 'true'); h1.after(g);
      const em = parseFloat(getComputedStyle(h1).fontSize), at = [], tw = document.createTreeWalker(g, 4), rg = document.createRange(); let n;
      while ((n = tw.nextNode())) [...n.data].forEach((ch, i) => { if (/\s/.test(ch)) return; rg.setStart(n, i); rg.setEnd(n, i + 1); at.push(rg.getBoundingClientRect().left); });
      g.remove(); L.forEach(l => l.el.style.marginLeft = '');
      const left = L.map(l => l.el.offsetLeft), own = L.map(l => l.el.getBoundingClientRect().width); void own;
      L.forEach((l, i) => { if (i && l.el.previousSibling) l.el.style.marginLeft = ((at[i] - at[i - 1]) - (left[i] - left[i - 1])) / em + 'em'; });
    };
    const rnd = (a, b) => a + Math.random() * (b - a);
    let run = false, last = 0, mx = -1e4, my = -1e4, homes = [];
    const measure = () => { const t = L.map(l => l.el.style.transform); L.forEach(l => l.el.style.transform = 'none');
      homes = L.map(l => { const r = l.el.getBoundingClientRect(); return [r.left + r.width / 2 + scrollX, r.top + r.height / 2 + scrollY]; }); L.forEach((l, i) => l.el.style.transform = t[i]); };
    const start = () => { if (!run) { run = true; last = performance.now(); requestAnimationFrame(tick); } };
    function tick(now) {
      const dt = Math.min((now - last) / 1000, .033); last = now; let busy = false;
      L.forEach((l, i) => {
        const wait = now < l.free;
        if (wait) { l.x += Math.sin(now / 700 + i * 2) * .25; l.y += Math.cos(now / 800 + i) * .25; l.r += Math.sin(now / 900 + i) * .08; }
        else {
          let ax = -l.x * 95 - l.vx * 13, ay = -l.y * 95 - l.vy * 13;
          const dx = homes[i][0] + l.x - mx, dy = homes[i][1] + l.y - my, d = Math.hypot(dx, dy);
          if (d < 110) { const f = (1 - d / 110) * 5200; ax += dx / (d || 1) * f; ay += dy / (d || 1) * f; l.vr += dx / (d || 1) * 14; }
          l.vx += ax * dt; l.vy += ay * dt; l.vr += (-l.r * 95 - l.vr * 12) * dt;
          l.x += l.vx * dt; l.y += l.vy * dt; l.r += l.vr * dt;
        }
        const still = !wait && Math.abs(l.x) + Math.abs(l.y) + Math.abs(l.r) < .08 && Math.abs(l.vx) + Math.abs(l.vy) + Math.abs(l.vr) < .8;
        if (still) l.x = l.y = l.r = l.vx = l.vy = l.vr = 0; else busy = true;
        l.el.style.transform = still ? '' : `translate(${l.x.toFixed(2)}px,${l.y.toFixed(2)}px) rotate(${l.r.toFixed(2)}deg)`;
      });
      busy ? requestAnimationFrame(tick) : run = false;
    }
    // scatter over the free part of the first screen, then come home one after the other
    const scatter = (hold, jump) => { measure(); const now = performance.now(), W = innerWidth, top = 80, H = Math.min(innerHeight, 1000);
      L.forEach((l, i) => { const x = rnd(W * .06, W * .94) - homes[i][0], y = rnd(top + 20, H * .86) - homes[i][1], r = rnd(-70, 70); l.free = now + hold + i * 70;
        if (jump) { l.x = x; l.y = y; l.r = r; } else { l.free = 0; l.vx = x * 9; l.vy = y * 9; l.vr = r * 12; } });
      start(); };
    const hop = () => { measure(); L.forEach((l, i) => setTimeout(() => { l.vy -= rnd(90, 170); l.vr += rnd(-90, 90); start(); }, i * 45)); };
    h1.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; if (!run) measure(); mx = e.pageX; my = e.pageY; start(); });
    h1.addEventListener('pointerleave', () => { mx = my = -1e4; });
    h1.addEventListener('click', () => scatter(0, false));
    kern(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(kern);
    scatter(900, true);
    return { hop };
  };
})();
