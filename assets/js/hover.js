/* =========================================================
   Closing "Let's talk" collage (index.html, section 09)
   - Mouse: stickers drift with the pointer (CSS reads --mx/--my).
   - Touch screens: there is no hover, so the collage opens by itself
     while the link is in view and closes when it leaves.
   Classic script, no dependencies; the page works without it.
   ========================================================= */
(function () {
  var link = document.querySelector('.hc-link');
  if (!link) return;
  var fine = matchMedia('(hover: hover) and (pointer: fine)').matches;

  if (fine) {
    var raf = 0, mx = 0, my = 0;
    link.addEventListener('pointermove', function (e) {
      var r = link.getBoundingClientRect();
      mx = e.clientX - (r.left + r.width / 2);
      my = e.clientY - (r.top + r.height / 2);
      if (!raf) raf = requestAnimationFrame(function () {
        raf = 0;
        link.style.setProperty('--mx', mx.toFixed(1));
        link.style.setProperty('--my', my.toFixed(1));
      });
    });
    link.addEventListener('pointerleave', function () {
      link.style.setProperty('--mx', 0); link.style.setProperty('--my', 0);
    });
  } else if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) {
      var e = es[es.length - 1];
      link.classList.toggle('open', e.isIntersecting);
    }, { threshold: .75 }).observe(link);
  }
})();
