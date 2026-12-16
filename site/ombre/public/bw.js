/* Yoly's before/after strip: dots that follow the swipe. Per-studio file. */
(function () {
  function init(wrap) {
    var track = wrap.querySelector('.bw-track');
    var dotsBox = wrap.querySelector('.bw-dots');
    if (!track || !dotsBox) return;
    var cards = Array.prototype.slice.call(track.children);
    var label = wrap.getAttribute('data-dot-label') || 'Foto';
    var dots = cards.map(function (card, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('aria-label', label + ' ' + (i + 1) + '/' + cards.length);
      b.addEventListener('click', function () {
        track.scrollTo({ left: card.offsetLeft - cards[0].offsetLeft, behavior: 'smooth' });
      });
      dotsBox.appendChild(b);
      return b;
    });
    var raf = 0;
    function update() {
      raf = 0;
      var x = track.scrollLeft, best = 0, bestD = Infinity;
      cards.forEach(function (c, i) {
        var d = Math.abs(c.offsetLeft - cards[0].offsetLeft - x);
        if (d < bestD) { bestD = d; best = i; }
      });
      if (track.scrollLeft + track.clientWidth >= track.scrollWidth - 4) best = cards.length - 1;
      dots.forEach(function (b, i) { b.setAttribute('aria-current', i === best ? 'true' : 'false'); });
    }
    track.addEventListener('scroll', function () { if (!raf) raf = requestAnimationFrame(update); }, { passive: true });
    update();
  }
  function run() { Array.prototype.forEach.call(document.querySelectorAll('[data-bw]'), init); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();
})();
