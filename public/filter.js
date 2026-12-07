// Collection filter: All / Available / Sold.
// Without JavaScript the buttons stay hidden and every work shows.
// index.html#sold or #available opens the page already filtered.
(function () {
  var bar = document.querySelector('.filters');
  if (!bar) return;
  var works = document.querySelectorAll('#collection .work[data-status]');
  var buttons = bar.querySelectorAll('button');
  bar.hidden = false;

  function show(f, fromHash) {
    if (['all', 'available', 'sold'].indexOf(f) < 0) f = 'all';
    works.forEach(function (w) {
      w.hidden = f !== 'all' && w.getAttribute('data-status') !== f;
    });
    buttons.forEach(function (b) {
      b.setAttribute('aria-pressed', b.getAttribute('data-f') === f ? 'true' : 'false');
    });
    if (!fromHash && history.replaceState) {
      history.replaceState(null, '', f === 'all' ? location.pathname + '#collection' : '#' + f);
    }
  }

  buttons.forEach(function (b) {
    b.addEventListener('click', function () { show(b.getAttribute('data-f')); });
  });

  var h = location.hash.slice(1);
  if (h === 'sold' || h === 'available') {
    show(h, true);
    document.getElementById('collection').scrollIntoView();
  }
})();
