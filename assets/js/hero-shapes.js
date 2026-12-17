/* Hero story shapes: the globe's dots regroup into a BMX bike, a pen nib and a paper plane.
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
    plane() {
      const N = [1.95, 0, 0], L = [-1.35, .34, 1.45], Rr = [-1.35, .34, -1.45], FL = [-1.2, .2, .2], FR = [-1.2, .2, -.2], K = [-1.0, -.62, 0], out = [];
      out.push(face(N, L, FL, SOFT, 1), face(N, Rr, FR, SOFT, 1), face(N, FL, K, CLAY, 1.5), face(N, FR, K, CLAY, 1.2));
      [[N, L], [N, Rr], [L, FL], [Rr, FR], [N, FL], [N, FR]].forEach(e => out.push(tube(...e, .014, INK, 0, 1.7)));
      [[N, K], [K, FL], [K, FR]].forEach(e => out.push(tube(...e, .014, CLAY, 0, 1.7)));
      out.forEach(o => { const f = o.at; o.at = (i, n) => { const q = f(i, n); return [q[0] * .92 + .1, q[1] * .92 + .42, q[2] * .92]; }; });
      const C = [[-.85, -.02], [-1.5, -.3], [-1.72, -.85], [-1.15, -1.3], [-.4, -1.15], [-.12, -.75], [-.42, -.55], [-.62, -.9], [-.2, -1.45], [.9, -1.75]];   // looping dashed trail
      const trail = t => { const k = t * (C.length - 1), i = Math.min(C.length - 2, Math.floor(k)), u = k - i, g = j => C[Math.max(0, Math.min(C.length - 1, j))];
        return [0, 1].map(d => { const [a, b, c, e] = [g(i - 1)[d], g(i)[d], g(i + 1)[d], g(i + 2)[d]]; return b + .5 * u * (c - a + u * (2 * a - 5 * b + 4 * c - e + u * (3 * (b - c) + e - a))); }); };
      out.push(path(t => { const D = 34, k = Math.floor(t * D); return trail((k + (t * D - k) * .55) / D); }, 4, .012, CLAY));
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
})();
