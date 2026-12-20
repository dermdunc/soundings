/* Watch: the v7.1 animatic, a labelled preview in one edition (landscape, 16:9). Nothing autoplays. The poster and the
   film's metadata load only when the film is shown: under reduced motion the page leads with nine stills and their text,
   and the film is one button away. No inline script: the site's CSP. */
(function () {
  'use strict';
  var POSTER = 'media/engineering-trust-watch-v71.jpg';
  var $ = function (id) { return document.getElementById(id); };
  var v = $('film');
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function ready() { v.poster = POSTER; v.preload = 'metadata'; v.load(); }
  // If the film or its media cannot load, say so and show a still bundled with the page (not from the media release).
  function missing() { $('film-missing').hidden = false; $('player').hidden = true; $('fullscreen').hidden = true; }
  var src = v.querySelector('source');
  if (src) src.addEventListener('error', missing);
  v.addEventListener('error', missing);
  $('fullscreen').hidden = false;

  // Full screen: the standard API, or the iPhone's own video full screen. On phones, try to turn to landscape.
  $('fullscreen').addEventListener('click', function () {
    var lock = function () { try { if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(function () {}); } catch (e) { /* not supported */ } };
    if (v.requestFullscreen) v.requestFullscreen().then(lock).catch(function () {});
    else if (v.webkitEnterFullscreen) v.webkitEnterFullscreen();
  });
  if (!(document.fullscreenEnabled || v.webkitEnterFullscreen)) $('fullscreen').hidden = true;

  // At the end, move on to the next routes rather than leaving the viewer on a stopped frame.
  v.addEventListener('ended', function () {
    if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(function () {});
    $('onward-h').focus();
  });

  // Stills: loaded only when they are shown (reduced motion), so other viewers never download them.
  function loadStills() {
    Array.prototype.slice.call(document.querySelectorAll('.scenes img[data-src]')).forEach(function (img) {
      img.src = img.getAttribute('data-src'); img.removeAttribute('data-src'); img.loading = 'lazy';
    });
  }
  if (reduce) {
    // Nothing of the film is fetched until the viewer asks for it.
    document.body.classList.add('reduced');
    $('reduced-note').hidden = false;
    loadStills();
    $('show-film').addEventListener('click', function () { document.body.classList.remove('reduced'); $('reduced-note').hidden = true; ready(); v.focus(); });
  } else {
    ready();
  }
}());
