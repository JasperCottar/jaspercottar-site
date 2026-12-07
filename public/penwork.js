// Hand-drawn style gold penwork, drawn fresh on the page in the spirit of
// Jasper's lace bands: two wobbly border lines filled with small glyphs
// (spirals, eyes, suns, faces, chevrons, dots). Bands never overlap: rings
// around the artwork are spaced wider than they are thick.
(function () {
  var DPR = Math.min(window.devicePixelRatio || 1, 2);

  function rng(seed) {
    var s = seed >>> 0 || 1;
    return function () { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; };
  }

  function smoothNoise(r, n) { // n control values for low-frequency wobble
    var v = []; for (var i = 0; i < n; i++) v.push(r() * 2 - 1);
    return function (t) { // t in [0,1), wraps
      var x = t * n, i = Math.floor(x) % n, f = x - Math.floor(x), a = v[i], b = v[(i + 1) % n];
      f = f * f * (3 - 2 * f); return a + (b - a) * f;
    };
  }

  // polyline helpers
  function resample(pts, step, closed) {
    var out = [], acc = 0, segs = closed ? pts.concat([pts[0]]) : pts;
    out.push(segs[0]);
    for (var i = 1; i < segs.length; i++) {
      var a = segs[i - 1], b = segs[i], d = Math.hypot(b[0] - a[0], b[1] - a[1]), t = step - acc;
      while (t <= d) { out.push([a[0] + (b[0] - a[0]) * t / d, a[1] + (b[1] - a[1]) * t / d]); t += step; }
      acc = d - (t - step);
    }
    return out;
  }

  function roundedRect(x, y, w, h, rad, n) {
    var pts = [], per = 2 * (w + h - 4 * rad) + 2 * Math.PI * rad;
    for (var i = 0; i < n; i++) {
      var s = per * i / n, p;
      var segs = [[w - 2 * rad, function (u) { return [x + rad + u, y]; }],
        [Math.PI * rad / 2, function (u) { var a = -Math.PI / 2 + u / rad; return [x + w - rad + rad * Math.cos(a), y + rad + rad * Math.sin(a)]; }],
        [h - 2 * rad, function (u) { return [x + w, y + rad + u]; }],
        [Math.PI * rad / 2, function (u) { var a = u / rad; return [x + w - rad + rad * Math.cos(a), y + h - rad + rad * Math.sin(a)]; }],
        [w - 2 * rad, function (u) { return [x + w - rad - u, y + h]; }],
        [Math.PI * rad / 2, function (u) { var a = Math.PI / 2 + u / rad; return [x + rad + rad * Math.cos(a), y + h - rad + rad * Math.sin(a)]; }],
        [h - 2 * rad, function (u) { return [x, y + h - rad - u]; }],
        [Math.PI * rad / 2, function (u) { var a = Math.PI + u / rad; return [x + rad + rad * Math.cos(a), y + rad + rad * Math.sin(a)]; }]];
      for (var k = 0; k < segs.length; k++) { if (s <= segs[k][0]) { p = segs[k][1](s); break; } s -= segs[k][0]; }
      pts.push(p || [x + rad, y]);
    }
    return pts;
  }

  // glyphs drawn in a local cell: width cw (along band) x height ch (across)
  var glyphs = [
    function circDot(c, w, h, r) { var R = Math.min(w, h) * .32; c.beginPath(); c.arc(0, 0, R, 0, 7); c.stroke(); c.beginPath(); c.arc(0, 0, R * .28, 0, 7); c.fill(); },
    function rings(c, w, h, r) { var R = Math.min(w, h) * .36; for (var k = 1; k <= 3; k++) { c.beginPath(); c.arc(0, 0, R * k / 3, 0, 7); c.stroke(); } },
    function spiral(c, w, h, r) { var R = Math.min(w, h) * .38, dir = r() < .5 ? 1 : -1; c.beginPath(); for (var t = 0; t < 14; t += .25) { var rr = R * t / 14, a = t * dir; c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } c.stroke(); },
    function eye(c, w, h, r) { var a = w * .4, b = h * .26; c.beginPath(); c.moveTo(-a, 0); c.quadraticCurveTo(0, -b * 2, a, 0); c.quadraticCurveTo(0, b * 2, -a, 0); c.stroke(); c.beginPath(); c.arc(0, 0, b * .55, 0, 7); c.fill(); },
    function sun(c, w, h, r) { var R = Math.min(w, h) * .2; c.beginPath(); c.arc(0, 0, R, 0, 7); c.stroke(); for (var k = 0; k < 10; k++) { var a = k / 10 * 6.283; c.beginPath(); c.moveTo(Math.cos(a) * R * 1.35, Math.sin(a) * R * 1.35); c.lineTo(Math.cos(a) * R * 2, Math.sin(a) * R * 2); c.stroke(); } },
    function face(c, w, h, r) { var R = Math.min(w, h) * .36; c.beginPath(); c.ellipse(0, 0, R * .8, R, 0, 0, 7); c.stroke(); c.beginPath(); c.arc(-R * .3, -R * .2, R * .11, 0, 7); c.arc(R * .3, -R * .2, R * .11, 0, 7); c.fill(); c.beginPath(); c.arc(0, R * .25, R * .35, .3, 2.84); c.stroke(); },
    function chevrons(c, w, h, r) { var a = w * .35, b = h * .3; for (var k = -1; k <= 1; k++) { c.beginPath(); c.moveTo(-a + k * a * .6, -b); c.lineTo(k * a * .6, 0); c.lineTo(-a + k * a * .6, b); c.stroke(); } },
    function zig(c, w, h, r) { var a = w * .42, b = h * .28, n = 5; c.beginPath(); for (var k = 0; k <= n; k++) c.lineTo(-a + 2 * a * k / n, k % 2 ? -b : b); c.stroke(); },
    function tri(c, w, h, r) { var a = Math.min(w, h) * .34; c.beginPath(); c.moveTo(0, -a); c.lineTo(a * .9, a * .6); c.lineTo(-a * .9, a * .6); c.closePath(); c.stroke(); c.beginPath(); c.arc(0, a * .1, a * .18, 0, 7); c.fill(); },
    function dots(c, w, h, r) { var a = w * .36; for (var k = -2; k <= 2; k++) { c.beginPath(); c.arc(k * a / 2, (k % 2) * h * .12, Math.min(w, h) * .06, 0, 7); c.fill(); } },
    function hatch(c, w, h, r) { var a = w * .4, b = h * .32; for (var k = -3; k <= 3; k++) { c.beginPath(); c.moveTo(k * a / 3 - b * .4, -b); c.lineTo(k * a / 3 + b * .4, b); c.stroke(); } },
    function leaf(c, w, h, r) { var a = w * .4, b = h * .3; c.beginPath(); c.moveTo(-a, 0); c.quadraticCurveTo(0, -b * 2, a, 0); c.quadraticCurveTo(0, b * 2, -a, 0); c.stroke(); c.beginPath(); c.moveTo(-a, 0); c.lineTo(a, 0); c.stroke(); for (var k = -2; k <= 2; k++) { c.beginPath(); c.moveTo(k * a / 3, 0); c.lineTo(k * a / 3 + a * .2, -b * .7); c.stroke(); } },
    function diamond(c, w, h, r) { var a = w * .34, b = h * .34; c.beginPath(); c.moveTo(-a, 0); c.lineTo(0, -b); c.lineTo(a, 0); c.lineTo(0, b); c.closePath(); c.stroke(); c.beginPath(); c.moveTo(-a * .45, 0); c.lineTo(0, -b * .45); c.lineTo(a * .45, 0); c.lineTo(0, b * .45); c.closePath(); c.stroke(); },
    function wave(c, w, h, r) { var a = w * .44, b = h * .2; for (var j = -1; j <= 1; j += 2) { c.beginPath(); for (var t = 0; t <= 1.001; t += .05) c.lineTo(-a + 2 * a * t, j * b * .8 + Math.sin(t * 12.6) * b * .6); c.stroke(); } }
  ];

  function wobbleLine(c, pts, jitter, r) {
    c.beginPath();
    for (var i = 0; i < pts.length; i++) c.lineTo(pts[i][0] + (r() - .5) * jitter, pts[i][1] + (r() - .5) * jitter);
    c.stroke();
  }

  // draw one lace band along a centerline
  function band(c, center, width, r, closed) {
    var n = center.length, L = [], R = [], T = [];
    for (var i = 0; i < n; i++) {
      var a = center[(i - 1 + n) % n], b = center[(i + 1) % n];
      if (!closed) { a = center[Math.max(0, i - 1)]; b = center[Math.min(n - 1, i + 1)]; }
      var tx = b[0] - a[0], ty = b[1] - a[1], d = Math.hypot(tx, ty) || 1; tx /= d; ty /= d;
      var w = width * (0.9 + 0.2 * Math.sin(i * 0.05 + width));
      L.push([center[i][0] - ty * w / 2, center[i][1] + tx * w / 2]);
      R.push([center[i][0] + ty * w / 2, center[i][1] - tx * w / 2]);
      T.push([tx, ty, w]);
    }
    if (closed) { L.push(L[0]); R.push(R[0]); }
    c.lineWidth = 1.5 * DPR; wobbleLine(c, L, .8 * DPR, r); wobbleLine(c, R, .8 * DPR, r);
    c.lineWidth = .7 * DPR; wobbleLine(c, L, 1.6 * DPR, r);
    // cells
    var i = 0;
    while (i < n - 2) {
      var w = T[i][2], len = Math.max(2, Math.round(w * (0.7 + r() * 0.7) / (2 * DPR)));
      var j = Math.min(n - 1, i + len), m = Math.floor((i + j) / 2);
      if (r() < .55) { c.lineWidth = 1 * DPR; c.beginPath(); c.moveTo(L[j][0], L[j][1]); c.lineTo(R[j][0], R[j][1]); c.stroke(); }
      var cw = (j - i) * 2 * DPR, ang = Math.atan2(T[m][1], T[m][0]);
      c.save(); c.translate(center[m][0], center[m][1]); c.rotate(ang);
      c.lineWidth = 1.1 * DPR;
      glyphs[Math.floor(r() * glyphs.length)](c, cw * .9, w * .78, r);
      c.restore();
      i = j;
    }
  }

  function setup(cv) {
    var b = cv.getBoundingClientRect();
    cv.width = Math.max(1, Math.round(b.width * DPR)); cv.height = Math.max(1, Math.round(b.height * DPR));
    var c = cv.getContext('2d');
    var col = getComputedStyle(cv).color || '#d9c08a';
    c.strokeStyle = col; c.fillStyle = col; c.lineCap = 'round'; c.lineJoin = 'round';
    c.clearRect(0, 0, cv.width, cv.height);
    return c;
  }

  function drawAura(cv) {
    var c = setup(cv), r = rng(+cv.dataset.seed || 7);
    var host = cv.closest('.art'), img = host && host.querySelector('a img, :scope > img');
    if (!img) return;
    var hb = cv.getBoundingClientRect(), ib = img.getBoundingClientRect();
    var off = (+cv.dataset.offset || 20) * DPR, width = (+cv.dataset.width || 24) * DPR;
    var x = (ib.left - hb.left) * DPR - off, y = (ib.top - hb.top) * DPR - off;
    var w = ib.width * DPR + 2 * off, h = ib.height * DPR + 2 * off;
    var per = 2 * (w + h), n = Math.round(per / (2 * DPR));
    var pts = roundedRect(x, y, w, h, Math.min(w, h) * .12, n), wob = smoothNoise(r, 9);
    for (var i = 0; i < pts.length; i++) { // organic wobble outward/inward
      var t = i / pts.length, k = wob(t) * off * .25, cx = x + w / 2, cy = y + h / 2;
      var dx = pts[i][0] - cx, dy = pts[i][1] - cy, d = Math.hypot(dx, dy) || 1;
      pts[i] = [pts[i][0] + dx / d * k, pts[i][1] + dy / d * k];
    }
    band(c, pts, width, r, true);
  }

  function drawEdge(cv) {
    var c = setup(cv), r = rng(+cv.dataset.seed || 3), W = cv.width, H = cv.height;
    var width = (+cv.dataset.width || 34) * DPR, wob = smoothNoise(r, 7), pts = [];
    for (var y = -40 * DPR; y < H + 40 * DPR; y += 2 * DPR) pts.push([W / 2 + wob(y / H * .999) * (W / 2 - width), y]);
    band(c, pts, width, r, false);
  }

  function drawCrown(cv) {
    var c = setup(cv), r = rng(+cv.dataset.seed || 5), W = cv.width, H = cv.height, pts = [];
    for (var x = -20 * DPR; x < W + 20 * DPR; x += 2 * DPR) pts.push([x, H / 2 + Math.sin(x / (90 * DPR)) * H * .06]);
    band(c, pts, H * .86, r, false);
  }

  function drawAll() {
    document.querySelectorAll('canvas.pen-aura').forEach(drawAura);
    document.querySelectorAll('canvas.pen-edge').forEach(drawEdge);
    document.querySelectorAll('canvas.pen-crown').forEach(drawCrown);
  }
  var tmr, lastW = window.innerWidth;
  window.addEventListener('resize', function () {
    if (Math.abs(window.innerWidth - lastW) < 2) return; lastW = window.innerWidth;
    clearTimeout(tmr); tmr = setTimeout(drawAll, 200);
  });
  function go() {
    drawAll();
    var img = document.querySelector('.art a img');
    if (img && !img.complete) img.addEventListener('load', drawAll, { once: true });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(drawAll);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
  window.addEventListener('load', drawAll);
})();
