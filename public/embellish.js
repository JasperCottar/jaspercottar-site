// Gentle movement for embellished pages.
(function () {
  var calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function rnd(i, k) { var r = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return r - Math.floor(r); }

  // hanging things: each gets its own size, swing and rhythm
  document.querySelectorAll('.emb-hang img').forEach(function (c, i) {
    var r = rnd(i, 1), base = +(c.dataset.w || c.parentNode.dataset.w || 34), spread = +(c.parentNode.dataset.spread || .5);
    if (!c.style.width) c.style.width = (base * (1 - spread / 2 + r * spread)).toFixed(0) + 'px';
    c.style.setProperty('--d', (4.8 + r * 3).toFixed(2) + 's');
    c.style.setProperty('--delay', (-r * 6).toFixed(2) + 's');
  });

  // drifting things from <template data-float>
  var fx = document.querySelector('.emb-fx');
  document.querySelectorAll('template[data-float]').forEach(function (t, ti) {
    if (calm || !fx) return;
    var n = +t.dataset.n || 10, mode = t.dataset.float, smin = +t.dataset.min || 20, smax = +t.dataset.max || 60;
    var srcs = Array.prototype.slice.call(t.content.children);
    var dots = (t.dataset.dots || '').split(',').filter(Boolean);
    for (var i = 0; i < n; i++) {
      var r1 = rnd(i, ti + 2), r2 = rnd(i, ti + 5), r3 = rnd(i, ti + 9);
      var el;
      if (dots.length) {
        el = document.createElement('span');
        var sz = smin + r1 * (smax - smin);
        el.style.cssText = 'width:' + sz + 'px;height:' + sz + 'px;border-radius:50%;background:' + dots[i % dots.length] + ';box-shadow:0 0 ' + (sz * 1.5) + 'px ' + dots[i % dots.length];
      } else {
        el = srcs[i % srcs.length].cloneNode(true);
        el.style.width = (smin + r1 * (smax - smin)).toFixed(0) + 'px';
      }
      el.classList.add('fl');
      el.style.opacity = t.dataset.o || .7;
      var dur = (+t.dataset.d || 30) * (0.7 + r2 * 0.6), x = r3 * 100, delay = -r1 * dur;
      var spin = t.dataset.spin ? (r2 > .5 ? 1 : -1) * (+t.dataset.spin) : 0;
      var kf;
      if (mode === 'fall') kf = [{ transform: 'translate(' + x + 'vw,-12vh) rotate(0deg)' }, { transform: 'translate(' + (x + (r2 - .5) * 12) + 'vw,112vh) rotate(' + spin + 'deg)' }];
      else if (mode === 'rise') kf = [{ transform: 'translate(' + x + 'vw,112vh) rotate(0deg)' }, { transform: 'translate(' + (x + (r2 - .5) * 10) + 'vw,-12vh) rotate(' + spin + 'deg)' }];
      else { var y = 8 + r2 * (+t.dataset.band || 40); kf = [{ transform: 'translate(-20vw,' + y + 'vh)' }, { transform: 'translate(110vw,' + (y + (r3 - .5) * 6) + 'vh)' }]; }
      fx.appendChild(el);
      if (el.animate) el.animate(kf, { duration: dur * 1000, delay: delay * 1000, iterations: Infinity, easing: 'linear' });
    }
  });

  // fit the aura to the artwork image itself (not its padded panel)
  function fitAura() {
    document.querySelectorAll('.emb-aura').forEach(function (a) {
      var art = a.parentNode, img = art.querySelector('a img');
      if (!img) return;
      var ab = art.getBoundingClientRect(), ib = img.getBoundingClientRect();
      a.style.inset = 'auto';
      a.style.left = (ib.left - ab.left) + 'px'; a.style.top = (ib.top - ab.top) + 'px';
      a.style.width = ib.width + 'px'; a.style.height = ib.height + 'px';
    });
  }
  fitAura();
  window.addEventListener('load', fitAura);
  window.addEventListener('resize', fitAura);
  var aimg = document.querySelector('.art a img');
  if (aimg && !aimg.complete) aimg.addEventListener('load', fitAura);

  // reveal sections as they scroll into view
  var rise = document.querySelectorAll('.emb-rise');
  if ('IntersectionObserver' in window && !calm) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px' });
    rise.forEach(function (el) { io.observe(el); });
  } else rise.forEach(function (el) { el.classList.add('in'); });

  if (calm) return;
  // edges drift slower than the page as you scroll
  var edges = document.querySelectorAll('.emb-fx .edge');
  var ticking = false;
  function drift() {
    var y = window.scrollY * -0.12;
    edges.forEach(function (e) { e.style.translate = '0 ' + y.toFixed(1) + 'px'; });
    ticking = false;
  }
  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(drift); } }, { passive: true });
})();

// Live status: the admin console (/admin/) can mark a piece available, sold or
// digital. The page's own markup is the default; this brings it up to date.
(function () {
  var m = /(?:^|\s)emb-([a-z0-9-]+)/.exec(document.body.className), info = document.querySelector('.piece .info');
  if (!m || !info || !window.fetch) return;
  var slug = m[1], facts = info.querySelector('.facts'), wa = info.querySelector('a.wa');
  if (!facts || !wa) return;
  var shown = facts.querySelector('.price.sold') ? 'sold' : 'available';
  fetch('/api/pieces', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (list) {
    var p = list && list.find(function (x) { return x.slug === slug; });
    if (!p || p.status === shown) return;
    var title = info.querySelector('h1').firstChild.textContent.trim(), url = location.origin + '/art/' + slug;
    var ed = facts.querySelectorAll('dd')[1], edition = ed ? ed.innerHTML : 'Original, one of one';
    var icon = wa.querySelector('svg').outerHTML, note = info.querySelector('.sold-note'), small = info.querySelector('p.note');
    var msg, label, dt, dd;
    if (p.status === 'sold') {
      dt = 'Status'; dd = '<dd class="price sold"><i class="dot" aria-hidden="true"></i>Sold</dd>';
      label = 'Commission something similar';
      msg = 'Hello Jasper, I saw "' + title + '" (' + url + ') on your website. I know it has sold, and I would like to talk about a similar piece or a commission.';
      if (!note) { note = document.createElement('p'); note.className = 'sold-note'; facts.after(note); }
      note.textContent = 'This original is now in a private collection.';
    } else {
      if (note) note.remove();
      if (p.status === 'available') { dt = 'Price'; dd = '<dd class="price">Price on request</dd>'; label = 'Ask about this piece'; msg = 'Hello Jasper, I\'m interested in "' + title + '" (' + url + '). Is it available?'; }
      else { dt = 'Status'; dd = '<dd class="price">Digital · not yet printed</dd>'; label = 'Ask about a print'; msg = 'Hello Jasper, I saw "' + title + '" (' + url + '). Could I order a print of it?'; }
    }
    facts.innerHTML = '<dt>' + dt + '</dt>' + dd + '<dt>Edition</dt><dd>' + edition + '</dd>';
    wa.href = 'https://wa.me/254748177417?text=' + encodeURIComponent(msg);
    wa.innerHTML = icon + label;
    if (small) small.innerHTML = 'Opens WhatsApp with a message to Jasper, +254 748 177 417.' + (p.status === 'sold' ? ' <a href="../../commissions/index.html">How commissions work</a>' : '');
  }).catch(function () {});
})();
