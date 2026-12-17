/* =========================================================
   Caio de Oliveira — personal site · main script
   Sections:
     1. Feature check (ANIM) and static fallback
     2. Smooth scroll, anchors, headline splitting
     3. Globe (three.js) that carries the origins story
     4. Pinned scenes: Origins, Career, How I lead
     5. Other scroll triggers: nav, night mode, reveals, counters
     6. Render loop
   See docs/ARCHITECTURE.md for how the pieces fit together.
   ========================================================= */
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
const isMobile = () => innerWidth <= 900;
const D = Math.PI / 180;
// Two motion modes:
//   ANIM   desktop/tablet (> 900px): pinned GSAP scroll scenes + globe
//   MOBILE phones (<= 900px): no pins; light reveal animations on the static layout
const LIBS = !!(window.gsap && window.ScrollTrigger && window.THREE);
const PHONE = matchMedia('(max-width: 900px)').matches;
const ANIM = LIBS && !REDUCED && !PHONE && innerHeight < (screen.height || 2000) * 2;
const MOBILE = PHONE && !REDUCED && 'IntersectionObserver' in window;
document.documentElement.classList.toggle('anim', ANIM);
document.documentElement.classList.toggle('m', MOBILE);
const TOUCH = !matchMedia('(pointer: fine)').matches;

// Diagnostics: open the site with #debug to see why animations are on or off.
if (location.hash === '#debug') {
  const why = REDUCED ? 'device asks for reduced motion (static layout)'
    : MOBILE ? 'mobile animations on' : ANIM ? 'desktop animations on'
    : !LIBS ? 'libraries not loaded' : 'viewport looks unusual';
  let gl = false; try { gl = !!document.createElement('canvas').getContext('webgl'); } catch (e) {}
  const d = document.createElement('div');
  d.style.cssText = 'position:fixed;left:8px;bottom:8px;z-index:9999;font:12px/1.4 monospace;background:#1F1E1B;color:#F4F1EA;padding:8px 10px;border-radius:8px;max-width:calc(100% - 16px)';
  d.textContent = `${why} · touch:${TOUCH} · webgl:${gl} · ${innerWidth}×${innerHeight} (screen ${screen.width}×${screen.height})`;
  addEventListener('DOMContentLoaded', () => document.body.appendChild(d)); if (document.body) document.body.appendChild(d);
}

if (ANIM) {
gsap.registerPlugin(ScrollTrigger);
// Touch devices: steady pins while the address bar moves and momentum scrolling is on
ScrollTrigger.config({ ignoreMobileResize: true });
if (TOUCH) ScrollTrigger.normalizeScroll(true);
// On touch, let each pinned scene settle on its key moments instead of flying past them
const snapTo = pts => TOUCH ? { snapTo: pts, inertia: false, directional: false, duration: { min: .25, max: .8 }, delay: .15, ease: 'power1.inOut' } : false;

/* ---------------- smooth scroll ---------------- */
let lenis = null;
if (window.Lenis && window.top === window.self && matchMedia('(pointer: fine)').matches) {
  lenis = window.__lenis = new Lenis({ lerp: .09 });
  lenis.on('scroll', ScrollTrigger.update);
  ScrollTrigger.addEventListener('refresh', () => lenis.resize());   // keep Lenis' scroll limit in sync with pin spacers
  gsap.ticker.add(t => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}
document.querySelectorAll('[data-go]').forEach(a => a.addEventListener('click', e => {
  const id = a.getAttribute('href'); if (!id || id[0] !== '#') return;
  e.preventDefault();
  const el = id === '#top' ? 0 : document.querySelector(id);
  lenis ? lenis.scrollTo(el, { duration: 1.6 }) : (el === 0 ? scrollTo(0, 0) : el.scrollIntoView());
}));

/* ---------------- split headings into words ---------------- */
function split(node) {
  [...node.childNodes].forEach(n => {
    if (n.nodeType === 3) {
      const frag = document.createDocumentFragment();
      n.textContent.split(/(\s+)/).forEach(part => {
        if (!part) return;
        if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
        const w = document.createElement('span'); w.className = 'w';
        const i = document.createElement('span'); i.textContent = part; w.appendChild(i); frag.appendChild(w);
      });
      n.replaceWith(frag);
    } else if (n.nodeType === 1 && n.tagName !== 'BR') split(n);
  });
}
document.querySelectorAll('.split').forEach(split);

/* ---------------- hello rotator ---------------- */
(() => {
  const words = [...document.querySelectorAll('#hello span')]; let i = 0;
  words.forEach((w, k) => gsap.set(w, { yPercent: k ? 100 : 0, opacity: k ? 0 : 1 }));
  setInterval(() => {
    const a = words[i], b = words[(i + 1) % words.length]; i = (i + 1) % words.length;
    gsap.to(a, { yPercent: -100, opacity: 0, duration: .8, ease: 'power3.inOut' });
    gsap.fromTo(b, { yPercent: 100, opacity: 0 }, { yPercent: 0, opacity: 1, duration: .8, ease: 'power3.inOut' });
  }, 1800);
})();

/* =================================================================
   GLOBE — one object that carries the origin story
   ================================================================= */
const LAND = window.GLOBE_LAND || "";   // dotted land points, see assets/js/globe-data.js
const R = 2;
const canvas = document.getElementById('globe');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(32, 1, .1, 100);
camera.position.set(0, 0, 14);
const root = new THREE.Group(), tilt = new THREE.Group(), spin = new THREE.Group();
root.add(tilt); tilt.add(spin); scene.add(root);

function ll(lat, lon, r = R) {
  const p = (90 - lat) * D, t = (lon + 180) * D;
  return new THREE.Vector3(-r * Math.sin(p) * Math.cos(t), r * Math.cos(p), r * Math.sin(p) * Math.sin(t));
}
const COL = {
  dayBall: new THREE.Color('#EBE6DB'), nightBall: new THREE.Color('#2A2824'),
  dayDot: new THREE.Color('#B3A794'), nightDot: new THREE.Color('#A0927E'),
  clay: new THREE.Color('#C8643B'), clay2: new THREE.Color('#E08A62')
};
const ballMat = new THREE.MeshBasicMaterial({ color: COL.dayBall.clone() });
const ball = new THREE.Mesh(new THREE.SphereGeometry(R * .985, 64, 48), ballMat); spin.add(ball);

const dotTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
  x.beginPath(); x.arc(32, 32, 28, 0, 7); x.fillStyle = '#fff'; x.fill(); return new THREE.CanvasTexture(c); })();
const pts = [];
for (let i = 0; i < LAND.length; i += 6) {
  const lat = parseInt(LAND.slice(i, i + 3), 36) / 10 - 90, lon = parseInt(LAND.slice(i + 3, i + 6), 36) / 10 - 180;
  const v = ll(lat, lon, R * 1.002); pts.push(v.x, v.y, v.z);
}
/* The same dots tell the hero story: globe → BMX → pen → paper plane → globe.
   Each dot flies from shape "a" to shape "b" while uMix goes 0 → 1 (see assets/js/hero-shapes.js). */
const LANDS = pts.length / 3, DOTS = LANDS * 3;   // three times the land dots: on the globe the extra ones sit on top of each other
const SHAPE = [{ pos: Float32Array.from({ length: DOTS * 3 }, (_, i) => pts[i % (LANDS * 3)]), col: new Float32Array(DOTS).fill(3), wheel: new Float32Array(DOTS) }]
  .concat(['bmx', 'pen', 'plane'].map(n => window.heroShape(n, DOTS)));
(() => {   // shuffle globe dots once, so continents dissolve evenly instead of south to north
  const p = SHAPE[0].pos; let r = 7;
  for (let i = DOTS - 1; i > 0; i--) { r = (r * 16807) % 2147483647; const j = r % (i + 1);
    for (let k = 0; k < 3; k++) { const t = p[i * 3 + k]; p[i * 3 + k] = p[j * 3 + k]; p[j * 3 + k] = t; } }
})();
const POSE = [[0, 0, 0], [.14, -.62, 0], [.08, -.3, 0], [.5, -.45, .3]];   // resting rotation of each shape
const dotGeo = new THREE.BufferGeometry();
const setShape = (k, i) => { dotGeo.setAttribute(k ? 'bPos' : 'position', new THREE.BufferAttribute(SHAPE[i].pos, 3));
  dotGeo.setAttribute(k ? 'bCol' : 'aCol', new THREE.BufferAttribute(SHAPE[i].col, 1)); dotGeo.setAttribute(k ? 'bWheel' : 'aWheel', new THREE.BufferAttribute(SHAPE[i].wheel, 1)); };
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
const dotCloud = new THREE.Points(dotGeo, dotMat); dotCloud.frustumCulled = false; root.add(dotCloud);

const CITY = { JPA: [-7.12, -34.86], VRN: [45.40, 10.89] };
const markers = {};
for (const k in CITY) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(.05, 16, 12), new THREE.MeshBasicMaterial({ color: COL.clay }));
  m.position.copy(ll(...CITY[k], R * 1.01)); spin.add(m); markers[k] = m;
}
const A = ll(...CITY.JPA, 1).normalize(), B = ll(...CITY.VRN, 1).normalize(), qAB = new THREE.Quaternion().setFromUnitVectors(A, B);
const routePts = [];
for (let i = 0; i <= 80; i++) { const t = i / 80; routePts.push(A.clone().applyQuaternion(new THREE.Quaternion().slerp(qAB, t)).multiplyScalar(R * (1.01 + Math.sin(Math.PI * t) * .3))); }
const curve = new THREE.CatmullRomCurve3(routePts);
const routeGeo = new THREE.TubeGeometry(curve, 140, .016, 8, false);
const route = new THREE.Mesh(routeGeo, new THREE.MeshBasicMaterial({ color: COL.clay2 }));
routeGeo.setDrawRange(0, 0); spin.add(route);
// the travelling light
const comet = new THREE.Group(); spin.add(comet);
comet.add(new THREE.Mesh(new THREE.SphereGeometry(.07, 16, 12), new THREE.MeshBasicMaterial({ color: 0xFFE3D2 })));
const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(224,138,98,.9)'); g.addColorStop(1, 'rgba(224,138,98,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, transparent: true, depthWrite: false }));
glow.scale.set(.6, .6, 1); comet.add(glow);

/* state driven by scroll */
const S = { x: .5, y: 0, scale: 1.2, lon: -18, lat: 12, idle: 1, dark: 0, route: 0, op: 1, labels: 0 };
function heroPose() { if (isMobile()) Object.assign(S, { x: 0, y: .42, scale: .9 }); else Object.assign(S, { x: .5, y: 0, scale: 1.2 }); }
heroPose();

/* ---------------- PINS FIRST, in page order ---------------- */
// 02 Origins
const ot = gsap.timeline({ scrollTrigger: { trigger: '#origins', start: 'top top', end: () => isMobile() ? '+=280%' : '+=260%', pin: true, scrub: 1, invalidateOnRefresh: true,
  snap: snapTo([0, .245, .578, .93, 1]) } });   // the three text steps
gsap.set('.o-step', { y: 30 });
ot.to(S, { x: 0, y: () => isMobile() ? .3 : .02, scale: () => isMobile() ? .95 : 1.55, lon: -35, lat: -7, idle: 0, labels: 1, duration: 1.2, ease: 'power2.inOut' }, 0)
  .to('[data-step="0"]', { opacity: 1, y: 0, duration: .5 }, .5)
  .to('[data-step="0"]', { opacity: 0, y: -20, duration: .4 }, 1.6)
  // end framed on the midpoint of the route, so João Pessoa and Verona are both in view
  .to(S, { route: 1, lon: -12, lat: 22, duration: 2.2, ease: 'power1.inOut' }, 1.5)
  .to('[data-step="1"]', { opacity: 1, y: 0, duration: .5 }, 2.0)
  .to('[data-step="1"]', { opacity: 0, y: -20, duration: .4 }, 3.4)
  .to('[data-step="2"]', { opacity: 1, y: 0, duration: .5 }, 3.8)
  .to({}, { duration: .8 }, 4.3);

// 04 Career — horizontal on desktop (native swipe on mobile)
const mm = gsap.matchMedia();
mm.add('(min-width: 901px)', () => {
  const track = document.getElementById('track');
  gsap.to(track, { x: () => -(track.scrollWidth - innerWidth), ease: 'none',
    scrollTrigger: { trigger: '#path', start: 'top top', end: () => '+=' + (track.scrollWidth - innerWidth), pin: true, scrub: 1, invalidateOnRefresh: true } });
});

// 05 How I lead — the rider runs the track, principles change at checkpoints
(() => {
  const path = document.getElementById('trackLine'), rider = document.getElementById('rider'), L = path.getTotalLength();
  const view = document.getElementById('bmxView'), svg = document.getElementById('trackSvg');
  const prs = [...document.querySelectorAll('.pr')], dots = [...document.querySelectorAll('.dots i')];
  const CP = [.08, .47, .83];
  const cpG = document.getElementById('checkpoints');
  CP.forEach((f, i) => {
    const p = path.getPointAtLength(f * L);
    cpG.insertAdjacentHTML('beforeend', `<g transform="translate(${p.x} ${p.y + 34})"><circle r="15" fill="#F4F1EA" stroke="#C8643B" stroke-width="2" id="cp${i}"/><text y="4.5" fill="#C8643B">0${i + 1}</text></g>`);
  });
  path.style.strokeDasharray = L; path.style.strokeDashoffset = L;
  let cur = -1;
  const show = k => {
    if (k === cur) return; cur = k;
    prs.forEach((p, i) => gsap.to(p, { autoAlpha: i === k ? 1 : 0, y: i === k ? 0 : (i < k ? -16 : 16), duration: .45, ease: 'power2.out' }));
    dots.forEach((d, i) => d.classList.toggle('on', i <= k));
    CP.forEach((_, i) => document.getElementById('cp' + i).setAttribute('fill', i <= k ? '#C8643B' : '#F4F1EA'));
  };
  const st = { p: 0 };
  const draw = () => {
    const l = st.p * L, a = path.getPointAtLength(l), b = path.getPointAtLength(Math.min(l + 2, L));
    rider.setAttribute('transform', `translate(${a.x} ${a.y}) rotate(${Math.atan2(b.y - a.y, b.x - a.x) / D})`);
    path.style.strokeDashoffset = L - l;
    show(st.p < .4 ? 0 : st.p < .76 ? 1 : 2);
    if (isMobile()) {   // camera follows the rider
      const s = svg.getBoundingClientRect().width / 1200, vw = view.clientWidth;
      const x = gsap.utils.clamp(-(svg.getBoundingClientRect().width - vw), 0, vw * .4 - a.x * s);
      svg.style.transform = `translateX(${x}px)`;
    } else svg.style.transform = '';
  };
  show(0); draw();
  gsap.to(st, { p: 1, ease: 'none', onUpdate: draw,
    scrollTrigger: { trigger: '#lead', start: 'top top', end: () => isMobile() ? '+=300%' : '+=200%', pin: true, scrub: .6, invalidateOnRefresh: true, onRefresh: draw,
      snap: snapTo([0, .22, .58, .93, 1]) } });   // the three principles
})();

/* ---------------- everything else (after pins, so positions are right) ---------------- */
const box = el => (el = typeof el === 'string' ? document.querySelector(el) : el, el.parentElement.classList.contains('pin-spacer') ? el.parentElement : el);

// nav + progress
const nav = document.getElementById('nav');
ScrollTrigger.create({ start: 0, end: 'max', onUpdate: s => {
  document.getElementById('progress').style.transform = `scaleX(${s.progress})`;
  nav.classList.toggle('scrolled', s.scroll() > 40);
}});
document.querySelectorAll('.nav ul a').forEach(a => {
  ScrollTrigger.create({ trigger: box(a.getAttribute('href')), start: 'top 50%', end: 'bottom 50%', onToggle: s => a.classList.toggle('on', s.isActive) });
});

// night mode during the origins scene
ScrollTrigger.create({ trigger: box('#origins'), start: 'top 45%', end: 'bottom 35%',
  onToggle: s => { document.body.classList.toggle('night', s.isActive); gsap.to(S, { dark: s.isActive ? 1 : 0, duration: .6 }); } });

// the globe leaves after the origins
gsap.to(S, { op: 0, scale: () => isMobile() ? .7 : 1.1, labels: 0, ease: 'none',
  scrollTrigger: { trigger: '#numbers', start: 'top 85%', end: 'top 25%', scrub: true } });

// reveals
if (!REDUCED) {
  gsap.from('.hero .w>span', { yPercent: 115, duration: 1.2, ease: 'power4.out', stagger: .08, delay: .15 });
  gsap.to('.hero .rv', { opacity: 1, y: 0, duration: 1.1, ease: 'power3.out', stagger: .1, delay: .5 });
  gsap.utils.toArray('.split').filter(el => !el.closest('.hero')).forEach(el => gsap.from(el.querySelectorAll('.w>span'), {
    yPercent: 115, duration: 1.1, ease: 'power4.out', stagger: .06, scrollTrigger: { trigger: el, start: 'top 85%' } }));
  gsap.utils.toArray('.rv').filter(el => !el.closest('.hero')).forEach(el => gsap.to(el, {
    opacity: 1, y: 0, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 90%' } }));
  // mobile career cards: scale-in as they enter
  mm.add('(max-width: 900px)', () => {
    gsap.from('.spec', { scale: .9, opacity: 0, duration: .9, ease: 'power3.out', stagger: .12, scrollTrigger: { trigger: '#track', start: 'top 85%' } });
  });
} else gsap.set('.rv', { opacity: 1, y: 0 });

// counters
document.querySelectorAll('[data-count]').forEach(el => {
  const n = +el.dataset.count, pre = el.dataset.prefix || '', suf = el.dataset.suffix || '', plus = !el.hasAttribute('data-plain');
  const o = { v: 0 }; el.innerHTML = pre + '0' + suf;
  ScrollTrigger.create({ trigger: el, start: 'top 88%', once: true, onEnter: () =>
    gsap.to(o, { v: n, duration: 1.8, ease: 'power2.out', onUpdate: () => el.innerHTML = pre + Math.round(o.v) + suf + (plus ? '<sup>+</sup>' : '') }) });
});

// scope bars grow from the baseline, one after the other
gsap.from('.scopeline i', { scaleY: () => isMobile() ? 1 : 0, scaleX: () => isMobile() ? 0 : 1, duration: 1.1, ease: 'power3.out', stagger: .15, scrollTrigger: { trigger: '.scopeline', start: 'top 85%' } });

// the journey continues — dotted line draws towards the contacts
(() => {
  const p = document.getElementById('journeyLine'), dot = document.getElementById('journeyDot'), L = p.getTotalLength(), st = { k: 0 };
  const draw = () => { const a = p.getPointAtLength(st.k * L); dot.setAttribute('cx', a.x); dot.setAttribute('cy', a.y); document.getElementById('jcr').setAttribute('width', a.x + 10); };
  draw();
  gsap.to(st, { k: 1, ease: 'none', onUpdate: draw, scrollTrigger: { trigger: '#now', start: 'top 80%', end: 'top 10%', scrub: 1 } });
})();

addEventListener('load', () => ScrollTrigger.refresh());
// Keep scroll scenes in sync when the layout changes after load (web fonts, images, panel resizes)
(() => {
  let lastH = 0, t;
  const tr = document.getElementById('track');
  const measure = () => document.querySelector('main').getBoundingClientRect().height + tr.scrollWidth * 1000;
  ScrollTrigger.addEventListener('refresh', () => { lastH = measure(); });
  const later = () => { clearTimeout(t); t = setTimeout(() => ScrollTrigger.refresh(), 150); };
  if (window.ResizeObserver) new ResizeObserver(() => { if (Math.abs(measure() - lastH) > 4) later(); }).observe(document.querySelector('main'));
  if (window.ResizeObserver) new ResizeObserver(() => { if (Math.abs(measure() - lastH) > 4) later(); }).observe(tr);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(later);
})();

/* ---------------- hero story: which shape the dots are in ---------------- */
const story = (() => {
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
    const away = scrollY > innerHeight * .22;                // the origins scene always needs the globe
    if (away) { want = 0; t = 0; }
    if (mix < 1) mix = Math.min(1, mix + dt / FLY * (want !== b ? 2.6 : 1));
    else if (want !== b) { a = b; b = want; mix = 0; setShape(0, a); setShape(1, b); say(b); }
    else if (!away && !held && !hover) { t += dt; if (t > HOLD[b]) go((b + 1) % SHAPE.length); }
    tabs[b].style.setProperty('--p', held ? 1 : Math.min(1, t / HOLD[b]));
    return { a, b, mix, globe: (a === 0 ? 1 - mix : 0) + (b === 0 ? mix : 0) };
  } };
})();
const aim = { x: 0, y: 0, tx: 0, ty: 0 };
addEventListener('pointermove', e => { aim.tx = e.clientX / innerWidth - .5; aim.ty = e.clientY / innerHeight - .5; }, { passive: true });
const eul = new THREE.Euler(), globeM = new THREE.Matrix4();
function pose(m, i, now) {
  if (i === 0) return m.copy(globeM);
  const s = now / 1000, p = POSE[i];
  eul.set(p[0] + aim.y * .35 + Math.sin(s * .9) * .04, p[1] + aim.x * .7 + Math.sin(s * .6) * .16, p[2] + Math.sin(s * .8) * (i === 3 ? .07 : .02));
  m.makeRotationFromEuler(eul); m.elements[13] = Math.sin(s * 1.3) * (i === 3 ? .1 : .03); return m;
}

/* ---------------- render loop ---------------- */
const KM = 7400; // great-circle João Pessoa → Verona, approx.
const kmEl = document.getElementById('km');
const tags = { JPA: document.getElementById('tagJPA'), VRN: document.getElementById('tagVRN') };
const v = new THREE.Vector3();
let drift = 0, last = performance.now();
function size() { renderer.setSize(innerWidth, innerHeight, false); U.uPx.value = innerHeight * .5 * renderer.getPixelRatio(); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
size();
let lastW = innerWidth;
addEventListener('resize', () => { size(); if (Math.abs(innerWidth - lastW) > 40) { lastW = innerWidth; ScrollTrigger.refresh(); } });
ScrollTrigger.addEventListener('refreshInit', () => { if (scrollY < innerHeight * .5) heroPose(); });

function toScreen(obj, out) {
  obj.getWorldPosition(v); const front = v.clone().sub(root.position).normalize().dot(camera.position.clone().sub(v).normalize());
  v.project(camera); out.x = (v.x * .5 + .5) * innerWidth; out.y = (-v.y * .5 + .5) * innerHeight; out.front = front; return out;
}
function place(el, o, show) {
  el.style.opacity = show && o.front > .15 ? 1 : 0;
  const x = Math.min(o.x + 12, innerWidth - el.offsetWidth - 10);
  el.style.transform = `translate(${x}px,${o.y - 28}px)`;
}

function frame(now) {
  const dt = Math.min((now - last) / 1000, .05); last = now;
  if (!REDUCED) drift += dt * 6 * S.idle;
  // keep the idle spin within ±180° so leaving the hero never needs a long catch-up turn
  if (S.idle > .999) drift = ((drift + 180) % 360 + 360) % 360 - 180;
  const h = Math.tan(camera.fov * D / 2) * camera.position.z, w = h * camera.aspect;
  root.position.set(S.x * w, S.y * h, 0);
  root.scale.setScalar(S.scale);
  tilt.rotation.x = S.lat * D;
  // the idle drift fades out with S.idle, so the origins scene always lands on the same pose
  spin.rotation.y = -Math.PI / 2 - (S.lon - drift * S.idle) * D;
  ballMat.color.copy(COL.dayBall).lerp(COL.nightBall, S.dark);
  U.uDot.value.copy(COL.dayDot).lerp(COL.nightDot, S.dark);
  const st = story.tick(dt), g = gsap.parseEase('power2.inOut')(st.globe);
  aim.x += (aim.tx - aim.x) * .05; aim.y += (aim.ty - aim.y) * .05;
  tilt.updateMatrix(); spin.updateMatrix(); globeM.multiplyMatrices(tilt.matrix, spin.matrix);
  pose(U.uA.value, st.a, now); pose(U.uB.value, st.b, now);
  U.uMix.value = st.mix; U.uTurn.value = now / 1000 * 1.5 % (Math.PI * 40);
  ball.visible = g > .02; ball.scale.setScalar(Math.max(g, .02));
  canvas.style.opacity = S.op;
  canvas.style.visibility = S.op < .01 ? 'hidden' : 'visible';

  routeGeo.setDrawRange(0, Math.floor(routeGeo.index.count * S.route / 6) * 6);
  comet.visible = S.route > .005 && S.route < .995;
  if (comet.visible) { comet.position.copy(curve.getPoint(S.route)); glow.scale.setScalar(.5 + Math.sin(now / 160) * .08); }
  markers.JPA.visible = markers.VRN.visible = S.labels > .2;

  const o = {};
  place(tags.JPA, toScreen(markers.JPA, o), S.labels > .5 && S.op > .5);
  place(tags.VRN, toScreen(markers.VRN, o), S.labels > .5 && S.route > .9 && S.op > .5);
  kmEl.textContent = Math.round(KM * S.route).toLocaleString('en-US') + ' km';

  if (S.op > .01) renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
} // end ANIM

/* =================================================================
   7. Phone mode — "the CV in your pocket": one column, no scenes.
      Only a light fade on section heads; career cards swipe sideways.
   ================================================================= */
if (MOBILE) {
  const heads = [...document.querySelectorAll('main h2, main section > .eyebrow, .path-head .eyebrow, .lead-head .eyebrow')];
  heads.forEach(h => h.classList.add('fade'));
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
  heads.forEach(h => io.observe(h));
}
