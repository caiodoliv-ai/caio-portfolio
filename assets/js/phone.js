/* =========================================================
   Phone motion (<= 900px). Native scroll, nothing pinned by script:
     1. Headings and blocks come in once
     2. Counters, greetings
     3. Scroll-linked: origins route, BMX rider (position: sticky + transforms)
     4. The dots: hero story and origins globe, one small WebGL renderer copied into two canvases
   MOBILE is set in main.js (phone width and motion allowed). Without it the page stays static.
   ========================================================= */
if (MOBILE) (() => {
  const $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const root = document.documentElement;

  const title = window.heroTitle ? window.heroTitle($('.hero h1')) : null;

  /* ---------------- 1. come in once ---------------- */
  const once = (els, fn, margin = '0px 0px -8% 0px') => {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { io.unobserve(e.target); fn(e.target); } }), { rootMargin: margin });
    els.forEach(e => io.observe(e));
  };
  const words = el => { let i = 0; const walk = n => [...n.childNodes].forEach(c => {
    if (c.nodeType === 3) { const f = document.createDocumentFragment();
      c.textContent.split(/(\s+)/).forEach(t => { if (!t) return; if (/^\s+$/.test(t)) return f.append(' ');
        const s = document.createElement('span'); s.className = 'fw'; s.style.setProperty('--i', i++); s.textContent = t; f.append(s); });
      c.replaceWith(f);
    } else if (c.nodeType === 1 && c.tagName !== 'BR') walk(c); }); walk(el); };
  const heads = $$('main section > h2, .path-head h2, .lead-head h2, .o-step h2');
  heads.forEach(h => { words(h); h.classList.add('fade'); });
  once(heads, h => h.classList.add('in'));
  const ups = $$('.stat, .tl-item, .lang, .col, .now .note, .now .ctas, .path-head .lead');
  ups.forEach(e => { e.classList.add('up'); e.style.setProperty('--i', [...e.parentElement.children].indexOf(e) % 4); });
  once(ups, e => e.classList.add('in'));
  const cards = $$('.track .spec'); cards.forEach((c, i) => { c.classList.add('up'); c.style.setProperty('--i', Math.min(i, 2) * 1.5); });
  once([$('#track')], () => cards.forEach(c => c.classList.add('in')), '0px 0px -15% 0px');

  /* ---------------- 2. counters and greetings ---------------- */
  once($$('[data-count]'), el => {
    const n = +el.dataset.count, end = el.innerHTML, pre = el.dataset.prefix || '', suf = el.dataset.suffix || '', t0 = performance.now();
    const step = t => { const k = clamp((t - t0) / 1400); if (k === 1) return void (el.innerHTML = end);
      el.textContent = pre + Math.round(n * (1 - (1 - k) ** 3)) + suf; requestAnimationFrame(step); };
    requestAnimationFrame(step);
  });
  const hi = $$('#hello span'); let h = 0; hi[0].classList.add('in');
  setInterval(() => { hi[h].classList.remove('in'); h = (h + 1) % hi.length; hi[h].classList.add('in'); }, 1800);

  /* ---------------- 3. scroll-linked ---------------- */
  const line = $('#trackLine'), rider = $('#rider'), svg = $('#trackSvg'), view = $('#bmxView'), prs = $$('.pr'), steps = $$('.o-step'), L = line.getTotalLength();
  line.style.strokeDasharray = L;
  const cps = [.08, .47, .83].map((f, i) => { const p = line.getPointAtLength(f * L);
    $('#checkpoints').insertAdjacentHTML('beforeend', `<g transform="translate(${p.x} ${p.y + 34})"><circle r="15" fill="#F4F1EA" stroke="#C8643B" stroke-width="2"/><text y="4.5" fill="#C8643B">0${i + 1}</text></g>`);
    return $('#checkpoints').lastElementChild; });
  let ride = 0, rideTo = 0, route = 0, routeTo = 0;
  const read = () => {
    const H = innerHeight, band = 56 + view.offsetHeight, mid = band + (H - band) * .4;
    // the rider reaches checkpoint i when principle i is at reading height below the track
    const c = prs.map(p => { const r = p.getBoundingClientRect(); return r.top + r.height / 2; });
    rideTo = c[0] > mid ? clamp(1 - (c[0] - mid) / (H * .4)) * .08 : c[1] > mid ? .08 + (mid - c[0]) / (c[1] - c[0]) * .39 : c[2] > mid ? .47 + (mid - c[1]) / (c[2] - c[1]) * .36 : .83 + clamp((mid - c[2]) / 160) * .17;
    const on = rideTo < .28 ? 0 : rideTo < .66 ? 1 : 2; prs.forEach((p, i) => p.classList.toggle('now-on', i === on));
    cps.forEach((g, i) => { const go = rideTo >= [.06, .45, .81][i]; g.firstElementChild.setAttribute('fill', go ? '#C8643B' : '#F4F1EA'); g.lastElementChild.setAttribute('fill', go ? '#F4F1EA' : '#C8643B'); });
    // origins: the route is drawn between the first and the last text
    const top = $('#slotOrigins').getBoundingClientRect().bottom, s = steps.map(e => { const r = e.getBoundingClientRect(); return r.top + r.height / 2 - (Math.max(top, 0) + H) / 2; });
    routeTo = clamp(-s[0] / (s[2] - s[0] || 1) * 1.15 - .1);
    const near = s.reduce((b, v2, i) => Math.abs(v2) < Math.abs(s[b]) ? i : b, 0); steps.forEach((e, i) => e.classList.toggle('now-on', i === near));
  };
  const drawRide = () => {
    const l = ride * L, a = line.getPointAtLength(l), b = line.getPointAtLength(Math.min(l + 2, L)), k = svg.clientHeight / 250, w = view.clientWidth;
    rider.setAttribute('transform', `translate(${a.x} ${a.y}) rotate(${Math.atan2(b.y - a.y, b.x - a.x) * 57.2958})`);
    line.style.strokeDashoffset = L - l;
    svg.style.transform = `translate3d(${clamp(w * .42 - a.x * k, w - 1200 * k, 0)}px,0,0)`;
  };
  addEventListener('scroll', read, { passive: true }); addEventListener('resize', read);

  /* ---------------- 4. the dots ---------------- */
  const gl = (() => { try { return dots(); } catch (e) { root.classList.remove('m3d'); return null; } })();
  function dots() {
    const T = window.THREE; if (!T || !window.heroDots || !window.GLOBE_LAND) return null;
    const D = Math.PI / 180, R = 2, LAND = window.GLOBE_LAND, buf = document.createElement('canvas');
    const ren = new T.WebGLRenderer({ canvas: buf, antialias: true, alpha: true, preserveDrawingBuffer: true });
    root.classList.add('m3d');
    const dpr = Math.min(devicePixelRatio || 1, 2); ren.setPixelRatio(1);
    const scene = new T.Scene(), cam = new T.PerspectiveCamera(32, 1, .1, 100); cam.position.z = 14;
    const ll = (lat, lon, r) => { const p = (90 - lat) * D, t = (lon + 180) * D; return new T.Vector3(-r * Math.sin(p) * Math.cos(t), r * Math.cos(p), r * Math.sin(p) * Math.sin(t)); };
    const C = n => new T.Color(n), COL = { dayBall: C('#EBE6DB'), nightBall: C('#2A2824'), dayDot: C('#A89B86'), nightDot: C('#A0927E'), clay: C('#C8643B') };
    const g = new T.Group(), tilt = new T.Group(), spin = new T.Group(); scene.add(g); g.add(tilt); tilt.add(spin);
    const ballMat = new T.MeshBasicMaterial({ color: COL.dayBall.clone() }), ball = new T.Mesh(new T.SphereGeometry(R * .985, 48, 36), ballMat); spin.add(ball);
    const land = [];
    for (let i = 0; i < LAND.length; i += 6) { const v = ll(parseInt(LAND.slice(i, i + 3), 36) / 10 - 90, parseInt(LAND.slice(i + 3, i + 6), 36) / 10 - 180, R * 1.002); land.push(v.x, v.y, v.z); }
    const HD = window.heroDots(land, 2, COL), U = HD.U; g.add(HD.points);

    // route João Pessoa → Verona
    const trip = new T.Group(); spin.add(trip);
    const A = ll(-7.12, -34.86, 1), B = ll(45.4, 10.89, 1), q = new T.Quaternion().setFromUnitVectors(A, B), path = [];
    for (let i = 0; i <= 60; i++) path.push(A.clone().applyQuaternion(new T.Quaternion().slerp(q, i / 60)).multiplyScalar(R * (1.01 + Math.sin(Math.PI * i / 60) * .25)));
    const curve = new T.CatmullRomCurve3(path), tube = new T.TubeGeometry(curve, 100, .022, 8, false), mat = new T.MeshBasicMaterial({ color: '#E08A62' });
    trip.add(new T.Mesh(tube, mat));
    const ballAt = (v, r, m) => { const b = new T.Mesh(new T.SphereGeometry(r, 16, 12), m); b.position.copy(v); trip.add(b); return b; };
    ballAt(A.clone().multiplyScalar(R * 1.01), .075, mat); const end = ballAt(B.clone().multiplyScalar(R * 1.01), .075, mat), light = ballAt(A, .1, new T.MeshBasicMaterial({ color: '#FFE3D2' }));
    const plane = window.routePlane(T); trip.add(plane);   // the dot becomes a plane over the ocean

    const slots = [$('#slotHero'), $('#slotOrigins')].map(el => ({ el, cv: $('canvas', el), seen: false }));
    slots.forEach(s => { s.cx = s.cv.getContext('2d'); new IntersectionObserver(e => s.seen = e[e.length - 1].isIntersecting).observe(s.el); });
    const size = () => slots.forEach(s => { s.w = s.cv.width = Math.round(s.cv.clientWidth * dpr); s.h = s.cv.height = Math.round(s.cv.clientHeight * dpr); });
    size(); let lw = innerWidth; addEventListener('resize', () => { if (innerWidth !== lw) { lw = innerWidth; size(); } });

    // drag sideways to turn the shape; vertical drags still scroll
    const aim = { x: 0, y: 0, tx: 0 }; let sx = null;
    slots[0].el.addEventListener('pointerdown', e => sx = e.clientX); addEventListener('pointermove', e => { if (sx !== null) aim.tx = clamp((e.clientX - sx) / innerWidth * 3, -1.6, 1.6); }, { passive: true });
    ['pointerup', 'pointercancel'].forEach(t => addEventListener(t, () => { sx = null; aim.tx = 0; }));

    const story = window.heroStory(HD, () => false, () => title && title.hop()), globeM = new T.Matrix4(), km = $('#km'); let drift = 0;
    const draw = (s, night) => {
      const W = Math.max(...slots.map(x => x.w)), H = Math.max(...slots.map(x => x.h));
      if (buf.width !== W || buf.height !== H) ren.setSize(W, H, false);
      ren.setViewport(0, H - s.h, s.w, s.h); ren.setScissor(0, H - s.h, s.w, s.h); ren.setScissorTest(true);
      cam.aspect = s.w / s.h; cam.updateProjectionMatrix(); ren.render(scene, cam);
      s.cx.clearRect(0, 0, s.w, s.h); s.cx.drawImage(buf, 0, 0, s.w, s.h, 0, 0, s.w, s.h);
    };
    return (dt, now) => {
      if (slots[0].seen) {
        drift = (drift + dt * 9) % 360;
        const st = story.tick(dt), m = st.globe, e = m * m * (3 - 2 * m); aim.x += (aim.tx - aim.x) * .1;
        const fit = slots[0].h / (slots[0].h - 60 * dpr);                       // the canvas is 30px taller on each side, for dots in flight
        g.scale.setScalar(1.86 / fit); trip.visible = false;
        tilt.rotation.x = 12 * D; spin.rotation.y = -Math.PI / 2 + (18 + drift) * D + aim.x * m;
        tilt.updateMatrix(); spin.updateMatrix(); globeM.multiplyMatrices(tilt.matrix, spin.matrix);
        HD.pose(U.uA.value, st.a, now, globeM, aim); HD.pose(U.uB.value, st.b, now, globeM, aim);
        U.uMix.value = st.mix; U.uTurn.value = now / 1000 * 1.5 % (Math.PI * 40); U.uPx.value = 370 * dpr; U.uDot.value.copy(COL.dayDot); ballMat.color.copy(COL.dayBall);
        ball.visible = e > .02; ball.scale.setScalar(Math.max(e, .02));
        draw(slots[0]); slots[0].back = [st.a, st.b, st.mix];
      }
      if (slots[1].seen) {
        g.scale.setScalar(1.86); trip.visible = true; ball.visible = true; ball.scale.setScalar(1);
        tilt.rotation.x = (-2 + 24 * route) * D; spin.rotation.y = -Math.PI / 2 - (-35 + 23 * route) * D;
        tilt.updateMatrix(); spin.updateMatrix(); globeM.multiplyMatrices(tilt.matrix, spin.matrix);
        HD.setShape(0, 0); HD.setShape(1, 0); U.uA.value.copy(globeM); U.uB.value.copy(globeM); U.uMix.value = 0; U.uPx.value = 330 * dpr; U.uDot.value.copy(COL.nightDot); ballMat.color.copy(COL.nightBall);
        tube.setDrawRange(0, Math.floor(tube.index.count * route / 6) * 6); light.visible = route > .01 && route < .99; light.position.copy(curve.getPoint(route)); light.scale.setScalar(Math.max(1 - (light.visible ? plane.fly(curve, route, .42) : 0), .001)); if (!light.visible) plane.visible = false; end.visible = route > .97;
        km.textContent = Math.round(7400 * route).toLocaleString('en-US') + ' km';
        draw(slots[1]);
        if (slots[0].back) { HD.setShape(0, slots[0].back[0]); HD.setShape(1, slots[0].back[1]); }   // hand the dots back to the hero
      }
    };
  }

  /* ---------------- loop: easing only, no layout reads ---------------- */
  let last = performance.now(), drawn = -1;
  read();
  requestAnimationFrame(function loop(now) {
    const dt = Math.min((now - last) / 1000, .05), k = 1 - Math.exp(-dt * 9); last = now;
    ride += (rideTo - ride) * k; route += (routeTo - route) * k; if (Math.abs(routeTo - route) < .002) route = routeTo;
    if (Math.abs(ride - drawn) > .0004) { drawn = ride; drawRide(); }
    if (gl) gl(dt, now);
    requestAnimationFrame(loop);
  });
})();
