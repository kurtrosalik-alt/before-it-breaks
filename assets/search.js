(function () {
  var q = document.getElementById('q');
  var grid = document.getElementById('grid');
  var cards = Array.prototype.slice.call(grid.querySelectorAll('.card'));
  var chips = Array.prototype.slice.call(document.querySelectorAll('.chip-row .chip'));
  var count = document.getElementById('count');
  var empty = document.getElementById('empty');
  var room = '';
  var text = {};
  (window.FIXES || []).forEach(function (f) { text[f.slug] = f.text; });

  function slugOf(card) { return card.querySelector('h3 a').getAttribute('href').replace('fixes/', '').replace('.html', ''); }

  function apply() {
    var words = q.value.toLowerCase().split(/\s+/).filter(Boolean);
    var shown = 0;
    cards.forEach(function (c) {
      var t = text[slugOf(c)] || '';
      var okRoom = !room || (' ' + c.getAttribute('data-rooms') + ' ').indexOf(' ' + room + ' ') > -1;
      var okText = words.every(function (w) { return t.indexOf(w) > -1; });
      var show = okRoom && okText;
      c.hidden = !show;
      if (show) shown++;
    });
    count.textContent = shown + (shown === 1 ? ' fix' : ' fixes') + (room ? ' in ' + room : '');
    empty.hidden = shown !== 0;
    chips.forEach(function (ch) { ch.classList.toggle('is-on', ch.getAttribute('data-room') === room); });
  }

  chips.forEach(function (ch) {
    ch.addEventListener('click', function () { room = ch.getAttribute('data-room'); apply(); });
  });
  q.addEventListener('input', apply);
  q.form.addEventListener('submit', function (ev) { ev.preventDefault(); apply(); });

  var params = new URLSearchParams(location.search);
  if (params.get('room')) room = params.get('room');
  if (params.get('q')) q.value = params.get('q');
  apply();
})();
