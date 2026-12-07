// High-definition viewer for art pages.
// The HD file only downloads when a visitor asks for it, so phones on
// mobile data keep the fast normal image. Without JavaScript the button
// and the artwork still link straight to the HD file.
(function () {
  var links = document.querySelectorAll('a[data-hd]');
  if (!links.length) return;

  var box, img, status, zoomed = false;

  function build() {
    box = document.createElement('div');
    box.className = 'hdv';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-label', 'High definition view');
    box.innerHTML =
      '<div class="hdv-bar"><span class="hdv-status"></span>' +
      '<span class="hdv-hint">Click or tap the picture to zoom</span>' +
      '<button type="button" class="hdv-close" aria-label="Close">&times;</button></div>' +
      '<div class="hdv-stage"><img alt=""></div>';
    document.body.appendChild(box);
    img = box.querySelector('img');
    status = box.querySelector('.hdv-status');
    box.querySelector('.hdv-close').addEventListener('click', close);
    img.addEventListener('click', toggleZoom);
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && box.classList.contains('open')) close();
    });
  }

  function toggleZoom(e) {
    var stage = box.querySelector('.hdv-stage');
    var r = img.getBoundingClientRect();
    var fx = (e.clientX - r.left) / r.width, fy = (e.clientY - r.top) / r.height;
    zoomed = !zoomed;
    box.classList.toggle('zoomed', zoomed);
    if (zoomed) {
      stage.scrollLeft = fx * img.offsetWidth - stage.clientWidth / 2;
      stage.scrollTop = fy * img.offsetHeight - stage.clientHeight / 2;
    }
  }

  function open(a) {
    if (!box) build();
    zoomed = false;
    box.classList.remove('zoomed', 'ready');
    status.textContent = 'Loading high definition (' + a.getAttribute('data-size') + ')…';
    img.alt = a.getAttribute('data-alt') || '';
    img.onload = function () {
      box.classList.add('ready');
      status.textContent = img.naturalWidth + ' × ' + img.naturalHeight + ' px';
    };
    img.onerror = function () { status.textContent = 'Could not load the HD image.'; };
    img.src = a.getAttribute('href');
    box.classList.add('open');
    document.documentElement.style.overflow = 'hidden';
    box.querySelector('.hdv-close').focus();
  }

  function close() {
    box.classList.remove('open');
    document.documentElement.style.overflow = '';
  }

  links.forEach(function (a) {
    a.addEventListener('click', function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return; // let new-tab clicks through
      e.preventDefault();
      open(a);
    });
  });
})();
