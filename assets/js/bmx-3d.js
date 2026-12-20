/* =========================================================
   How I lead · 3D BMX track in the hero's dot language
   window.BMX3D.mount(container, profilePath) → { set(progress) } | null
   - The track profile comes from the SVG path #trackLine (same humps,
     same checkpoints), extruded into a dotted 3D track with side walls,
     start and finish gates and a dot-grid ground.
   - The bike is the hero's dotted BMX (heroShape('bmx')) with a dotted
     rider on top; wheels turn with the distance ridden.
   - A camera follows the rider and slowly swings round as you scroll.
   The SVG stays in the page as the fallback (no WebGL, no JS, reduced motion).
   Needs three.js r128 (window.THREE) and hero-shapes.js.
   ========================================================= */
window.BMX3D = (() => {
  const SX = 1 / 55, BIKE = .3, CP = [.08, .47, .83];

  function mount(box, svgPath) {
    const T = window.THREE;
    if (!T || !window.heroShape || !svgPath) return null;
    const canvas = document.createElement('canvas');
    let ren;
    try { ren = new T.WebGLRenderer({ canvas, antialias: true, alpha: true }); } catch (e) { return null; }
    if (!ren.getContext()) return null;
    canvas.className = 'bmx3d';
    canvas.setAttribute('aria-hidden', 'true');
    box.appendChild(canvas);
    document.documentElement.classList.add('bmx3d-on');
    const dpr = Math.min(devicePixelRatio || 1, 2);
    ren.setPixelRatio(dpr);

    const scene = new T.Scene(), cam = new T.PerspectiveCamera(34, 2, .1, 80);
    const PAPER = new T.Color('#F4F1EA'), BASE = new T.Color('#B3A794'), GROUND = new T.Color('#CFC6B6'),
      INK = new T.Color('#1F1E1B'), CLAY = new T.Color('#C8643B'), SOFT = new T.Color('#A89C88');

    /* ---------- profile: SVG units → world ---------- */
    const L = svgPath.getTotalLength(), N = 600, prof = [];
    for (let i = 0; i <= N; i++) { const p = svgPath.getPointAtLength(i / N * L); prof.push({ x: (p.x - 600) * SX, y: (200 - p.y) * SX, t: i / N }); }
    const at = t => { const f = Math.min(Math.max(t, 0), 1) * N, i = Math.min(Math.floor(f), N - 1), k = f - i, a = prof[i], b = prof[i + 1];
      return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, ang: Math.atan2(b.y - a.y, b.x - a.x) }; };

    /* ---------- shared dot material ---------- */
    const tex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
      x.beginPath(); x.arc(32, 32, 28, 0, 7); x.fillStyle = '#fff'; x.fill(); const t = new T.CanvasTexture(c); return t; })();
    const U = { uPx: { value: 300 }, uProg: { value: 0 }, uTurn: { value: 0 }, uMap: { value: tex }, uClay: { value: CLAY } };
    const mat = (moving) => new T.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, vertexShader: `
      attribute vec3 aC; attribute float aS, aT, aW; uniform float uPx, uProg, uTurn; uniform vec3 uClay; varying vec3 vC;
      vec3 roll(vec3 p, float w) {
        if (w < .5 || w > 2.5) return p;
        vec2 o = w < 1.5 ? vec2(-1.16, -.72) : vec2(1.2, -.72);
        float a = -uTurn, s = sin(a), c = cos(a); vec2 q = p.xy - o;
        return vec3(o + vec2(c * q.x - s * q.y, s * q.x + c * q.y), p.z);
      }
      void main() {
        vec3 p = ${moving ? 'roll(position, aW)' : 'position'};
        float done = ${moving ? '0.' : 'step(0., aT) * step(aT, uProg)'};
        vC = mix(aC, uClay, done);
        vec4 mv = modelViewMatrix * vec4(p, 1.);
        gl_PointSize = aS * (1. + done * .12) * uPx / -mv.z; gl_Position = projectionMatrix * mv;
      }`, fragmentShader: `uniform sampler2D uMap; varying vec3 vC; void main() { float a = texture2D(uMap, gl_PointCoord).a; if (a < .45) discard; gl_FragColor = vec4(vC, 1.); }` });

    const cloud = (pts, moving) => {   // pts: [x,y,z, color, size, t, wheel]
      const n = pts.length, P = new Float32Array(n * 3), C = new Float32Array(n * 3), S = new Float32Array(n), Tt = new Float32Array(n), W = new Float32Array(n);
      pts.forEach((d, i) => { P.set([d[0], d[1], d[2]], i * 3); C.set([d[3].r, d[3].g, d[3].b], i * 3); S[i] = d[4]; Tt[i] = d[5]; W[i] = d[6] || 0; });
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('aC', new T.BufferAttribute(C, 3));
      g.setAttribute('aS', new T.BufferAttribute(S, 1)); g.setAttribute('aT', new T.BufferAttribute(Tt, 1)); g.setAttribute('aW', new T.BufferAttribute(W, 1));
      const o = new T.Points(g, mat(moving)); o.frustumCulled = false; scene.add(o); return o;
    };

    /* ---------- the world: ground, track, walls, gates ---------- */
    const world = [], HW = .78;
    // ground: dot grid that fades away from the track
    for (let x = -14; x <= 14; x += .22) for (let z = -7; z <= 3.2; z += .22) {
      const f = Math.min(1, Math.abs(z) / 6.5 + Math.max(0, Math.abs(x) - 10) / 4);
      if (Math.abs(z) < HW + .1 && x > prof[0].x - .2 && x < prof[N].x + .2) continue;
      world.push([x, 0, z, GROUND.clone().lerp(PAPER, f * .85), .03, -1]);
    }
    // track surface (lanes) and side walls, sampled by arc length
    let acc = 0;
    for (let i = 0; i < N; i++) {
      const a = prof[i], b = prof[i + 1]; acc += Math.hypot(b.x - a.x, b.y - a.y);
      if (acc < .07) continue; acc = 0;
      for (let z = -HW; z <= HW + 1e-6; z += HW / 5) world.push([a.x, a.y, z, Math.abs(z) > HW - .01 ? SOFT : BASE, Math.abs(z) > HW - .01 ? .042 : .03, a.t]);
      if (i % 2 === 0) for (let y = .12; y < a.y - .04; y += .14) [-HW, HW].forEach(z => world.push([a.x, y, z, GROUND, .03, -1]));
    }
    // gates: start, three checkpoints, finish (two dotted posts and a bar)
    const gate = (t, h, col, tag) => { const p = at(t);
      [-HW - .08, HW + .08].forEach(z => { for (let y = 0; y <= h; y += .075) world.push([p.x, p.y + y, z, col, .04, tag]); });
      for (let z = -HW; z <= HW; z += .075) world.push([p.x, p.y + h, z, col, .045, tag]);
    };
    gate(.012, .95, SOFT, -1);
    CP.forEach(t => gate(t, .7, BASE, t));
    // finish: checkered bar
    { const p = at(.985); [-HW - .08, HW + .08].forEach(z => { for (let y = 0; y <= 1.05; y += .075) world.push([p.x, p.y + y, z, INK, .04, -1]); });
      for (let r = 0; r < 3; r++) for (let k = 0, z = -HW; z <= HW; z += .1, k++) if ((k + r) % 2 === 0) world.push([p.x, p.y + 1.05 - r * .1, z, INK, .055, -1]); }
    cloud(world, false);

    /* ---------- the bike (hero shape) and a dotted rider ---------- */
    const bike = [], sh = window.heroShape('bmx', 2600), col = [INK, CLAY, SOFT];
    for (let i = 0; i < 2600; i++) bike.push([sh.pos[i * 3], sh.pos[i * 3 + 1], sh.pos[i * 3 + 2], col[sh.col[i]] || INK, .021, -1, sh.wheel[i] === 3 ? 0 : sh.wheel[i]]);
    const seg = (a, b, r, c, n) => { for (let i = 0; i < n; i++) { const k = (i + .5) / n, g = i * 2.39996, rr = r * Math.sqrt((i * .618) % 1);
      bike.push([a[0] + (b[0] - a[0]) * k + rr * Math.cos(g) * .4, a[1] + (b[1] - a[1]) * k + rr * Math.sin(g), a[2] + (b[2] - a[2]) * k + rr * Math.cos(g), c, .022, -1, 0]); } };
    const ball = (o, r, c, n) => { for (let i = 0; i < n; i++) { const y = 1 - 2 * (i + .5) / n, q = Math.sqrt(1 - y * y), g = i * 2.39996;
      bike.push([o[0] + r * q * Math.cos(g), o[1] + r * y, o[2] + r * q * Math.sin(g), c, .022, -1, 0]); } };
    // standing race position: feet on the pedals, hands on the grips
    const hip = [-.42, 1.02, 0], sh2 = [.2, 1.78, 0];
    [[-1, [.12, -.7, .16], [.05, .3, .2]], [1, [-.56, -.62, -.16], [-.22, .24, -.2]]].forEach(([s, foot, knee]) => {
      seg([hip[0], hip[1], s * -.15], knee, .1, INK, 70); seg(knee, foot, .08, INK, 70);
      seg([sh2[0], sh2[1], s * -.22], [.66, 1.24, s * -.46], .07, INK, 60);
    });
    seg(hip, sh2, .24, CLAY, 180);                       // jersey
    seg([sh2[0] + .06, sh2[1] + .04, 0], [.34, 2.02, 0], .07, INK, 18);
    ball([.42, 2.22, 0], .26, CLAY, 160);                // helmet
    seg([.5, 2.16, 0], [.78, 2.08, 0], .05, INK, 16);    // visor
    const rider = cloud(bike, true);
    rider.scale.setScalar(BIKE);
    const LIFT = 1.6;                                    // wheels touch the track

    /* ---------- motion ---------- */
    let prog = 0, shown = -1, visible = true, raf = 0, w = 0, h = 0;
    const camPos = new T.Vector3(), camLook = new T.Vector3(), tgtPos = new T.Vector3(), tgtLook = new T.Vector3();
    const resize = () => { w = box.clientWidth; h = canvas.clientHeight || 1; ren.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); U.uPx.value = h * .5 * dpr / Math.tan(cam.fov * Math.PI / 360) * .55; };
    const place = (p, snap) => {
      const q = at(p), ahead = at(p + .025);
      rider.position.set(q.x, q.y, 0);
      rider.rotation.z = q.ang;
      rider.position.x -= Math.sin(q.ang) * LIFT * BIKE; rider.position.y += Math.cos(q.ang) * LIFT * BIKE;
      U.uProg.value = p; U.uTurn.value = p * L * SX / (BIKE * .86);
      const swing = -.55 + p * 1.0, d = w < 600 ? 5.4 : 6.4;   // camera swings from rear three-quarter to side as you ride
      tgtPos.set(q.x + Math.sin(swing) * d - .4, q.y + 1.7 + (1 - p) * .5, Math.cos(swing) * d);
      tgtLook.set((q.x + ahead.x) / 2 + .5, Math.max(q.y, ahead.y) * .7 + .35, 0);
      if (snap) { camPos.copy(tgtPos); camLook.copy(tgtLook); }
    };
    const frame = () => {
      raf = 0;
      camPos.lerp(tgtPos, .12); camLook.lerp(tgtLook, .14);
      cam.position.copy(camPos); cam.lookAt(camLook);
      ren.render(scene, cam);
      if (visible && camPos.distanceToSquared(tgtPos) > 1e-5) raf = requestAnimationFrame(frame);
    };
    const kick = () => { if (!raf && visible) raf = requestAnimationFrame(frame); };
    resize(); place(0, true); frame();
    addEventListener('resize', () => { resize(); kick(); });
    if ('IntersectionObserver' in window) new IntersectionObserver(e => { visible = e[e.length - 1].isIntersecting; kick(); }).observe(box);

    return {
      set(p) { prog = Math.min(Math.max(p, 0), 1); if (Math.abs(prog - shown) < 1e-4) return; shown = prog; place(prog); kick(); }
    };
  }
  return { mount };
})();
