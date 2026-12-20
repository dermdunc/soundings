/* Marks which part of the piece is on screen in the side list. Presentation only: it reads
   scroll position and writes a class and aria-current. It shows no fact about any model. */
(function () {
  'use strict';
  var links = Array.prototype.slice.call(document.querySelectorAll('.acts a'));
  if (!links.length) return;
  var secs = links.map(function (a) { return document.getElementById(a.getAttribute('href').slice(1)); });
  var queued = false;
  function mark() {
    queued = false; var mid = window.innerHeight * 0.4, at = 0;
    secs.forEach(function (s, i) { if (s && s.getBoundingClientRect().top <= mid) at = i; });
    links.forEach(function (a, i) { a.classList.toggle('here', i === at); if (i === at) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
  }
  window.addEventListener('scroll', function () { if (!queued) { queued = true; requestAnimationFrame(mark); } }, { passive: true });
  window.addEventListener('resize', mark); mark();
}());
