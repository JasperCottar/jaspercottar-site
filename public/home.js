// Home page: the featured piece, the Collection of Works book and the DHL calculator.
// The pieces come from /api/pieces (statuses set in the admin console at /admin/),
// falling back to the lists in the page itself:
//  - available works are the links in #works
//  - sold works are the <li>s in #sold-list (newest last), digital works in #digital-list
// The book has three parts: Ready to Collect, Prints in Waiting, Private Collections.
// Without JavaScript the lists show as simple lists instead of the book.
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var wait = function (ms) { return new Promise(function (r) { setTimeout(r, reduced ? 0 : ms); }); };
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); };
  var WA = function (t) { return 'https://wa.me/254748177417?text=' + encodeURIComponent(t); };
  var WAICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2c-1.5 0-3-.4-4.3-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Z"/></svg>';

  /* ---------- The pieces: defaults from this page, live statuses from /api/pieces ---------- */
  // Each piece is { slug, t, d, w, h, img, href, status: available|digital|sold, commission, next, wip }.
  // The lists in index.html are the defaults (and what shows without JavaScript).
  // The admin console (/admin/) stores changes; /api/pieces returns them merged in.
  function fromPage() {
    var out = [].slice.call(document.querySelectorAll('#works .work')).map(function (a) {
      var im = a.querySelector('img');
      return { slug: a.dataset.slug, t: a.querySelector('.t').textContent, d: '', w: +im.getAttribute('width'), h: +im.getAttribute('height'),
        img: 'img/' + a.dataset.slug, href: a.getAttribute('href'), status: 'available' };
    });
    var read = function (sel, status) {
      [].slice.call(document.querySelectorAll(sel + ' li')).forEach(function (li) {
        var a = li.querySelector('a');
        out.push({ slug: li.dataset.slug, w: +li.dataset.w, h: +li.dataset.h, next: !!li.dataset.next, wip: !!li.dataset.wip, commission: !!li.dataset.commission,
          img: li.dataset.img || ('img/' + li.dataset.slug), href: a ? a.getAttribute('href') : '',
          t: li.querySelector('b').textContent, d: li.querySelector('p').textContent, status: status });
      });
    };
    read('#sold-list', 'sold'); read('#digital-list', 'digital');
    return out;
  }
  // pieces moved into a section by the admin go after the ones already there, in the order they were moved
  function group(pieces, status) {
    var here = pieces.filter(function (p) { return p.status === status; });
    var stay = here.filter(function (p) { return !p.changed; });
    var moved = here.filter(function (p) { return p.changed; }).sort(function (a, b) { return a.changed - b.changed; });
    return stay.concat(moved);
  }

  var loaded = window.fetch ? fetch('/api/pieces', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }) : Promise.resolve(null);
  loaded.then(function (live) {
    var pieces = live && live.length ? live : fromPage();
    var avail = group(pieces, 'available'), digital = group(pieces, 'digital'), sold = group(pieces, 'sold');
    if (live) { renderWorks(avail); renderPicker(avail); }
    feature(avail);
    bookSetup(avail, digital, sold);
    calcSetup();
  });

  /* ---------- Available now: rebuilt from the live statuses ---------- */
  function renderWorks(avail) {
    var box = $('works'); if (!box) return;
    box.innerHTML = avail.map(function (p) {
      return '<a class="work" data-slug="' + esc(p.slug) + '" href="' + esc(p.href || '#collection-of-works') + '"><div class="frame"><img src="' + esc(p.img) + '-sm.jpg" alt="' + esc(p.t) + ' by Jasper Cottar" width="' + p.w + '" height="' + p.h + '" loading="lazy"></div><div class="cap"><span class="t">' + esc(p.t) + '</span><span class="m">Price on request</span></div></a>';
    }).join('');
  }
  function renderPicker(avail) {
    var sel = $('c-piece'); if (!sel) return;
    sel.innerHTML = '<option value="">Any available piece</option>' + avail.map(function (p) { return '<option value="' + esc(p.slug) + '">' + esc(p.t) + '</option>'; }).join('');
  }

  /* ---------- Featured piece: every available piece gets a turn each week ---------- */
  var FEATURE_START = Date.UTC(2026, 11, 7, 19);   // Mon 7 Dec 2026, 22:00 Nairobi
  var FEATURE_FIRST = 'young-lion';
  function feature(av) {
    var fig = $('feat'); if (!fig) return;
    var img = fig.querySelector('img');
    av = av.filter(function (p) { return p.href; });
    if (av.length) {
      var start = Math.max(0, av.findIndex(function (p) { return p.slug === FEATURE_FIRST; }));
      var n = Math.floor((Date.now() - FEATURE_START) / (7 * 864e5 / av.length));
      var pick = av[(((start + n) % av.length) + av.length) % av.length];
      var cur = fig.querySelector('figcaption b').textContent;
      if (pick.t !== cur) {
        img.removeAttribute('srcset');
        img.width = pick.w; img.height = pick.h;
        img.src = pick.img + '-sm.jpg';
        img.srcset = pick.img + '-sm.jpg 800w, ' + pick.img + '.jpg 2000w';
        img.alt = pick.t + ' by Jasper Cottar';
        fig.querySelector('a').href = pick.href;
        fig.querySelector('figcaption b').textContent = pick.t;
      }
    }
    var show = function () { img.classList.add('on'); };
    if (img.complete && img.naturalWidth) show(); else { img.addEventListener('load', show); img.addEventListener('error', show); }
  }

  /* ---------- Collection of Works: three parts ---------- */
  function bookSetup(avail, digital, sold) {
  var book = $('book'), stage = $('stage');
  if (!book) return;
  avail.forEach(function (p) { p.kind = 'available'; });
  digital.forEach(function (p) { p.kind = 'digital'; });
  sold.forEach(function (p) { p.kind = 'sold'; });
  var latest = sold.length ? sold[sold.length - 1].slug : null;
  var PARTS = {
    available: { no: 'PART ONE', name: 'Ready to Collect', list: avail,
      lede: function (n) { return n + (n === 1 ? ' original' : ' originals') + ', finished, framed and looking for a home.'; },
      more: 'Every one is one of one. Ask Jasper about a piece, a viewing in Nairobi, or delivery abroad.',
      btn: ['Ask about a piece', 'Hello Jasper, I would like to ask about one of your available originals.'] },
    digital: { no: 'PART TWO', name: 'Prints in Waiting', list: digital,
      lede: function (n) { return n + ' pieces finished on screen and not yet printed.'; },
      more: 'Every one of these can become a print, and the ones marked <span class="tag">Next to print</span> are already queued. Ask Jasper about sizes.',
      btn: ['Ask about prints', 'Hello Jasper, I would like to ask about prints of your digital works.'] },
    sold: { no: 'PART THREE', name: 'Private Collections', list: sold,
      lede: function (n) { return n + (n === 1 ? ' original' : ' originals') + ' now living in homes and collections.'; },
      more: 'When a piece sells, it is bound in here. Jasper also takes commissions in the same spirit.',
      btn: ['Commission a piece', 'Hello Jasper, I saw your Collection of Works and would like to talk about a commission.'] }
  };
  var entries = [];
  ['available', 'digital', 'sold'].forEach(function (k) {
    if (!PARTS[k].list.length) return;
    entries.push({ kind: 'part', part: k, t: PARTS[k].name });
    entries = entries.concat(PARTS[k].list);
  });
  var all = avail.concat(digital, sold);
  var prevB = $('prev'), nextB = $('next'), pos = $('pos');
  var cur = 0, single = false, busy = false;
  stage.hidden = false; prevB.parentNode.hidden = false; document.querySelector('.booksec .hint').hidden = false;

  var cover = function () {
    var bits = [];
    if (avail.length) bits.push(avail.length + ' ready to collect');
    if (digital.length) bits.push(digital.length + ' prints in waiting');
    if (sold.length) bits.push(sold.length + ' in private collections');
    return '<div class="face front cloth"><span class="stitch"></span><p class="k">JASPER COTTAR</p><h3>Collection of Works</h3><p class="n">' + bits.join('<br>') + '</p></div>';
  };
  var backCover = '<div class="face back cloth"><span class="stitch"></span><p class="k">NAIROBI, KENYA</p></div>';
  var art = function (p) { return '<div class="plate"><button type="button" data-slug="' + esc(p.slug) + '" aria-label="Lift ' + esc(p.t) + ' off the page"><img src="' + esc(p.img) + '-sm.jpg" alt="' + esc(p.t) + ' by Jasper Cottar" width="' + p.w + '" height="' + p.h + '" loading="lazy"></button></div>'; };
  var stText = function (p) {
    return p.kind === 'sold' ? '<i class="dot"></i>' + (p.commission ? 'Commission' : 'Sold') + ' · in a private collection'
      : p.kind === 'available' ? 'Original · available · price on request'
      : 'Digital · not yet printed' + (p.wip ? ' · work in progress' : '');
  };
  var status = function (p) {
    if (p.kind === 'sold') return '<p class="st">' + stText(p) + '</p>';
    if (p.kind === 'available') return '<p class="st av">' + stText(p) + '</p>';
    return '<p class="st dig">Digital · not yet printed' + (p.next ? ' <span class="tag">Next to print</span>' : '') + (p.wip ? ' <span class="tag">Work in progress</span>' : '') + '</p>';
  };
  var askLink = function (p) {
    if (p.kind === 'digital') return [WA('Hello Jasper, I saw "' + p.t + '" in your Collection of Works. Could I order a print of it?'), 'Ask about a print →'];
    if (p.kind === 'available') return [WA('Hello Jasper, I\'m interested in "' + p.t + '". Is it available?'), 'Ask about this piece →'];
    return null;
  };
  var link = function (p) {
    if (p.href) return '<a href="' + esc(p.href) + '">Read its story →</a>';
    var a = askLink(p);
    return a ? '<a href="' + a[0] + '" target="_blank" rel="noopener">' + a[1] + '</a>' : '';
  };
  var words = function (p) {
    var list = PARTS[p.kind].list, i = list.indexOf(p);
    return '<div class="words"><p class="no">' + PARTS[p.kind].name + ' · ' + (i + 1) + ' of ' + list.length + '</p><h4>' + esc(p.t) + '</h4>' + status(p) + (p.d ? '<p>' + esc(p.d) + '</p>' : '') + link(p) + '</div>';
  };
  // chapter pages before each part
  var partLeft = function (e) { var P = PARTS[e.part]; return '<div class="part"><p class="k">' + P.no + '</p><h4>' + P.name + '</h4><span class="rule"></span><p>' + P.lede(P.list.length) + '</p></div>'; };
  var partRight = function (e) { var P = PARTS[e.part]; return '<div class="part"><p>' + P.more + '</p><a class="gold-pill" href="' + WA(P.btn[1]) + '" target="_blank" rel="noopener">' + WAICON + P.btn[0] + '</a></div>'; };
  var leftOf = function (e) { return e.kind === 'part' ? partLeft(e) : art(e); };
  var rightOf = function (e) { return e.kind === 'part' ? partRight(e) : words(e); };
  var ribbon = function (p) { return p.slug === latest ? '<span class="new">Latest</span>' : ''; };
  var pg = function (side, inner) { return '<div class="face ' + side + ' pg"><span class="grain"></span>' + inner + '</div>'; };
  var endLeft = function () { return '<div class="endp"><h4>The next page</h4><p>Each original is one of one. When a piece sells, it is bound in here.</p></div><div class="folio">' + (entries.length * 2 + 1) + '</div>'; };
  var endRight = function () { return '<div class="endp"><div class="slot">Next page</div><h4>Commission yours</h4><p>A new work, made in the same spirit.</p><a class="gold-pill" href="' + WA('Hello Jasper, I saw your Collection of Works and would like to talk about a commission.') + '" target="_blank" rel="noopener">' + WAICON + 'Message Jasper</a></div>'; };

  function leaves() {
    var L = [];
    if (single) {
      L.push({ f: cover(), b: pg('back', '') });
      entries.forEach(function (p, i) {
        var inner = p.kind === 'part' ? partLeft(p) + partRight(p) : '<div class="combo">' + art(p) + words(p) + '</div>' + ribbon(p);
        L.push({ f: pg('front', inner + '<div class="folio">' + (i + 1) + '</div>'), b: pg('back', '') });
      });
      L.push({ f: pg('front', endRight()), b: backCover });
      return L;
    }
    // leaf k: front = right page of spread k, back = left page of spread k+1
    L.push({ f: cover(), b: pg('back', entries.length ? leftOf(entries[0]) + '<div class="folio">1</div>' : endLeft()) });
    entries.forEach(function (p, i) {
      L.push({ f: pg('front', rightOf(p) + (p.kind === 'part' ? '' : ribbon(p)) + '<div class="folio">' + (i * 2 + 2) + '</div>'),
        b: pg('back', i + 1 < entries.length ? leftOf(entries[i + 1]) + '<div class="folio">' + (i * 2 + 3) + '</div>' : endLeft()) });
    });
    L.push({ f: pg('front', endRight()), b: backCover });
    return L;
  }

  // a small fixed wobble per leaf, so the pages never line up perfectly
  var wob = function (i) { return ((Math.sin(i * 12.9898 + 1) * 43758.5453) % 1) * 0.7; };
  var leafEls = function () { return [].slice.call(book.querySelectorAll('.leaf')); };

  function build() {
    single = stage.clientWidth < 640;
    stage.classList.toggle('single', single);
    book.innerHTML = '<div class="shadow"></div>' + leaves().map(function (l) { return '<div class="leaf">' + l.f + l.b + '</div>'; }).join('');
    cur = Math.min(cur, leafEls().length - 1);
    place(true);
  }

  function place(instant) {
    var ls = leafEls();
    ls.forEach(function (l, i) {
      var flipped = i < cur, d = flipped ? cur - 1 - i : i - cur;
      if (instant) l.style.transition = 'none';
      l.classList.toggle('flipped', flipped);
      l.style.transform = 'rotateY(' + (flipped ? -180 : 0) + 'deg) translateZ(' + (flipped ? d * 1.6 - 1 : 1 - d * 1.6) + 'px) rotateZ(' + wob(i).toFixed(2) + 'deg)';
      if (instant) { void l.offsetWidth; l.style.transition = ''; }
      var faces = l.querySelectorAll(':scope > .face');
      faces[0].inert = i !== cur; faces[1].inert = single || i !== cur - 1;   // keyboard only reaches the open pages
    });
    book.classList.toggle('closed', cur === 0);
    prevB.disabled = cur === 0; nextB.disabled = cur >= ls.length - 1;
    pos.textContent = cur === 0 ? 'Cover' : cur === ls.length - 1 ? 'The next page' : entries[cur - 1].t;
  }

  function go(to) {
    to = Math.max(0, Math.min(leafEls().length - 1, to));
    if (to === cur) return;
    cur = to; place(false);
  }
  function riffle(to, gap) {
    var step = function () {
      if (cur === to) return Promise.resolve();
      go(cur + (cur < to ? 1 : -1));
      return wait(gap).then(step);
    };
    return step();
  }

  prevB.addEventListener('click', function () { if (!busy) go(cur - 1); });
  nextB.addEventListener('click', function () { if (!busy) go(cur + 1); });
  book.addEventListener('keydown', function (e) {
    if (busy || e.target !== book) return;
    if (e.key === 'ArrowRight') { go(cur + 1); e.preventDefault(); }
    if (e.key === 'ArrowLeft') { go(cur - 1); e.preventDefault(); }
  });
  var sx = null;
  book.addEventListener('pointerdown', function (e) { sx = e.clientX; });
  book.addEventListener('pointerup', function (e) {
    if (sx === null || busy) return;
    var dx = e.clientX - sx; sx = null;
    if (Math.abs(dx) > 40) return go(cur + (dx < 0 ? 1 : -1));
    if (e.target.closest('a,button')) return;
    var f = e.target.closest('.face');
    if (f) go(cur + (f.classList.contains('back') && !single ? -1 : 1));
  });
  book.addEventListener('click', function (e) { var b = e.target.closest('.plate button'); if (b && !busy) lift(b); });

  // first time the book comes into view: it opens and turns to the newest page
  var opened = false;
  new IntersectionObserver(function (es, ob) {
    if (es[0].isIntersecting && !opened) {
      ob.disconnect(); opened = true; busy = true;
      wait(500).then(function () { return riffle(Math.min(2, leafEls().length - 1), 420); }).then(function () { busy = false; });
    }
  }, { threshold: 0.4 }).observe(book);

  /* ---------- a painting comes alive: it lifts off the tilted page and straightens ---------- */
  var alive = $('alive'), pic = alive.querySelector('.alive-pic'), picImg = pic.querySelector('img');
  var from = null, fromBtn = null;
  var PRINTED = 'saturate(.8) sepia(.2) brightness(.9)';
  var tilt = function () { return single ? 'rotateX(24deg) rotateZ(-2deg)' : 'rotateX(30deg) rotateZ(-2.4deg)'; };
  function fit(p) {
    var W = innerWidth, H = innerHeight - 90, s = Math.min(W * 0.9 / p.w, H * 0.86 / p.h), w = p.w * s, h = p.h * s;
    return { left: (W - w) / 2, top: Math.max(14, (H - h) / 2 + 8), width: w, height: h };
  }
  function setBox(b, t) { pic.style.left = b.left + 'px'; pic.style.top = b.top + 'px'; pic.style.width = b.width + 'px'; pic.style.height = b.height + 'px'; pic.style.transform = t; }
  function lift(btn) {
    var p = all.find(function (x) { return x.slug === btn.dataset.slug; }), r = btn.querySelector('img').getBoundingClientRect();
    fromBtn = btn;
    picImg.src = p.img + '.jpg'; picImg.alt = p.t + ' by Jasper Cottar';
    alive.querySelector('.alive-info b').textContent = p.t;
    alive.querySelector('.alive-info span').innerHTML = stText(p);
    var al = alive.querySelector('.alive-info a');
    var ask = askLink(p);
    al.hidden = !p.href && !ask;
    if (p.href) { al.href = p.href; al.textContent = 'Read its story →'; al.removeAttribute('target'); }
    else if (ask) { al.href = ask[0]; al.textContent = ask[1]; al.target = '_blank'; al.rel = 'noopener'; }
    var h = r.width * p.h / p.w;
    from = { left: r.left, top: r.top + (r.height - h) / 2, width: r.width, height: h };
    alive.classList.add('open'); pic.style.transition = 'none'; pic.style.filter = PRINTED;
    setBox(from, tilt()); btn.style.visibility = 'hidden';
    void pic.offsetWidth; pic.style.transition = '';
    alive.classList.add('on'); pic.style.filter = 'none';
    setBox(fit(p), 'rotateX(0deg) rotateZ(0deg) translateZ(40px)');
    wait(900).then(function () { alive.classList.add('live'); });
    alive.querySelector('.alive-x').focus();
  }
  function drop() {
    if (!alive.classList.contains('open')) return;
    alive.classList.remove('live', 'on');
    pic.style.transition = ''; pic.style.filter = PRINTED;
    setBox(from, tilt());
    wait(850).then(function () { alive.classList.remove('open'); fromBtn.style.visibility = ''; fromBtn.focus(); });
  }
  alive.querySelector('.alive-x').addEventListener('click', drop);
  alive.querySelector('.alive-bg').addEventListener('click', drop);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') drop(); });
  alive.addEventListener('pointermove', function (e) {
    if (!alive.classList.contains('live') || reduced) return;
    var x = e.clientX / innerWidth - 0.5, y = e.clientY / innerHeight - 0.5;
    pic.style.transition = 'transform .25s ease-out';
    pic.style.transform = 'rotateY(' + (x * 8).toFixed(2) + 'deg) rotateX(' + (-y * 8).toFixed(2) + 'deg) translateZ(40px)';
  });

  var rw = stage.clientWidth;
  new ResizeObserver(function () { if (Math.abs(stage.clientWidth - rw) > 40 && !busy) { rw = stage.clientWidth; build(); } }).observe(stage);
  build();
  }

  /* ---------- DHL calculator: size weight = L x W x H / 5000, rounded up to 0.5 kg ---------- */
  function calcSetup() {
    var form = $('calc'); if (!form) return;
    var PACKING_CM = 10;   // added to each side of the frame for the crate
    function calc() {
      var v = function (id) { return parseFloat($(id).value) || 0; };
      var w = v('c-w'), h = v('c-h'), d = v('c-d'), kg = v('c-kg'), ok = w && h && d;
      var L = w + PACKING_CM * 2, H = h + PACKING_CM * 2, D = d + PACKING_CM * 2;
      var vol = L * H * D / 5000, charge = Math.ceil(Math.max(vol, kg) * 2) / 2;
      $('o-size').textContent = ok ? L + ' × ' + H + ' × ' + D + ' cm' : 'Enter the framed size';
      $('o-vol').textContent = ok ? vol.toFixed(1) + ' kg' : '–';
      $('o-kg').textContent = ok ? charge.toFixed(1) + ' kg' : '–';
      var warn = $('o-warn');
      warn.hidden = !(ok && (charge > 70 || Math.max(L, H, D) > 300));
      warn.textContent = 'This is larger than DHL Express takes as one parcel. Jasper will arrange freight instead.';
      var sel = $('c-piece'), piece = sel.value ? sel.options[sel.selectedIndex].text : '', to = $('c-to').value.trim();
      $('o-wa').href = WA('Hello Jasper, I would like a DHL delivery quote' + (piece ? ' for "' + piece + '"' : '') + (to ? ' to ' + to : '') +
        '. Framed size ' + w + ' × ' + h + ' × ' + d + ' cm' + (kg ? ', about ' + kg + ' kg' : '') + '. The calculator says DHL will charge for ' + charge.toFixed(1) + ' kg.');
    }
    form.addEventListener('input', calc);
    form.addEventListener('submit', function (e) { e.preventDefault(); });
    calc();
  }
})();
