// Videos marked data-play load and play only while on screen, muted and looping.
// With reduced motion they stay still with their controls showing instead.
(function () {
  var vids = document.querySelectorAll('video[data-play]');
  if (!vids.length) return;
  var still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  vids.forEach(function (v) {
    v.muted = true;
    if (still || !('IntersectionObserver' in window)) { v.controls = true; return; }
    new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) { var p = v.play(); if (p && p.catch) p.catch(function () { v.controls = true; }); }
        else v.pause();
      });
    }, { rootMargin: '200px 0px' }).observe(v);
  });
})();
