// Gentle movement for embellished art pages.
(function () {
  var calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Give each hanging coin its own size and rhythm so they don't swing in step.
  document.querySelectorAll('.emb-coins img').forEach(function (c, i) {
    var r = Math.sin(i * 12.9898) * 43758.5453; r = r - Math.floor(r);
    c.style.setProperty('--w', (26 + r * 18).toFixed(0) + 'px');
    c.style.setProperty('--d', (4.8 + r * 3).toFixed(2) + 's');
    c.style.setProperty('--delay', (-r * 6).toFixed(2) + 's');
  });

  // Reveal sections as they scroll into view.
  var rise = document.querySelectorAll('.emb-rise');
  if ('IntersectionObserver' in window && !calm) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px' });
    rise.forEach(function (el) { io.observe(el); });
  } else rise.forEach(function (el) { el.classList.add('in'); });

  if (calm) return;

  // The edge line work drifts slower than the page as you scroll.
  var edges = document.querySelectorAll('.emb-edge');
  var ticking = false;
  function drift() {
    var y = window.scrollY * -0.12;
    edges.forEach(function (e) {
      e.style.transform = (e.classList.contains('r') ? 'scaleX(-1) ' : '') + 'translateY(' + y.toFixed(1) + 'px)';
    });
    ticking = false;
  }
  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(drift); } }, { passive: true });
})();
