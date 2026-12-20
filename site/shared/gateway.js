/*
 * Soundings gateway (owner, 2026-12-20): the sea behind the page.
 *
 * Draws dark water that deepens as you scroll, a seabed of contour lines, drifting motes, and sonar pings: one where
 * the pointer moves or taps, and one each time a sounding comes into view (which also reveals its card). A sounding
 * line drops with the reader and a depth gauge names the current depth. The Socrates exchange is "heard" line by line.
 *
 * Decoration only: every word is in the HTML, the canvas is aria-hidden, and without this script every card simply
 * shows. Under prefers-reduced-motion the sea is drawn once, still, and nothing pings or moves. No network, no
 * storage, no inline styles (custom properties are set through the CSSOM, which the site's CSP allows).
 */
(function () {
  'use strict';
  var doc = document.documentElement, body = document.body;
  var canvas = document.getElementById('gw-sea');
  if (!canvas || !canvas.getContext) return;
  var ctx = canvas.getContext('2d');
  var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  body.classList.add('gw-js');

  var W = 0, H = 0, DPR = 1, depth = 0, pings = [], motes = [], last = 0, running = true, raf = 0;

  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    if (!motes.length) for (var i = 0; i < 90; i++) motes.push({ x: Math.random(), y: Math.random(), r: Math.random() * 1.6 + .3, v: Math.random() * .25 + .05, p: Math.random() * 6.28 });
    if (still) draw(0);
  }

  function scrollDepth() {
    var max = Math.max(1, doc.scrollHeight - window.innerHeight);
    return Math.min(1, Math.max(0, window.scrollY / max));
  }

  function mix(a, b, t) { return Math.round(a + (b - a) * t); }

  function draw(t) {
    // water: from sea-blue near the surface to near-black in the deep
    var d = depth;
    var top = 'rgb(' + mix(18, 3, d) + ',' + mix(58, 7, d) + ',' + mix(74, 11, d) + ')';
    var bot = 'rgb(' + mix(6, 1, d) + ',' + mix(22, 3, d) + ',' + mix(30, 6, d) + ')';
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, top); g.addColorStop(1, bot);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

    // light from above, fading with depth
    var shaft = ctx.createRadialGradient(W * .3, -H * .2, 0, W * .3, -H * .2, H * 1.1);
    shaft.addColorStop(0, 'rgba(127,198,211,' + (0.22 * (1 - d)) + ')'); shaft.addColorStop(1, 'rgba(127,198,211,0)');
    ctx.fillStyle = shaft; ctx.fillRect(0, 0, W, H);

    // the seabed: contour lines that rise into view as you descend
    var rise = H * (1.05 - d * .55);
    for (var k = 0; k < 7; k++) {
      ctx.beginPath();
      var base = rise + k * 26, amp = 18 + k * 7, ph = k * 1.7 + t * 0.00006 * (k + 1);
      for (var x = 0; x <= W; x += 12) {
        var y = base + Math.sin(x * 0.006 + ph) * amp + Math.sin(x * 0.017 + ph * 1.9) * amp * .35;
        if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = 'rgba(201,164,92,' + (0.05 + k * 0.022) + ')';
      ctx.lineWidth = 1; ctx.stroke();
    }

    // motes drifting up through the water
    for (var i = 0; i < motes.length; i++) {
      var m = motes[i];
      if (!still) { m.y -= m.v * 0.0006 * 16; if (m.y < -0.02) { m.y = 1.02; m.x = Math.random(); } }
      var mx = (m.x + Math.sin(t * 0.0004 + m.p) * 0.006) * W, my = m.y * H;
      ctx.beginPath(); ctx.arc(mx, my, m.r, 0, 6.283);
      ctx.fillStyle = 'rgba(185,215,222,' + (0.12 + 0.18 * (1 - d)) + ')'; ctx.fill();
    }

    // sonar pings: rings that widen and fade, with a faint echo behind each
    for (var j = pings.length - 1; j >= 0; j--) {
      var p = pings[j], age = (t - p.t) / p.life;
      if (age >= 1) { pings.splice(j, 1); continue; }
      for (var e = 0; e < 2; e++) {
        var a = age - e * 0.16; if (a <= 0) continue;
        var r = p.max * (1 - Math.pow(1 - a, 3));
        ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 6.283);
        ctx.strokeStyle = (p.gold ? 'rgba(201,164,92,' : 'rgba(127,198,211,') + ((1 - a) * (e ? .25 : .7)) + ')';
        ctx.lineWidth = p.gold ? 2 : 1.4; ctx.stroke();
      }
    }
  }

  function ping(x, y, big, gold) {
    if (still) return;
    if (pings.length > 24) pings.shift();
    pings.push({ x: x, y: y, t: performance.now(), life: big ? 2600 : 1600, max: big ? Math.max(W, H) * .55 : 140, gold: !!gold });
  }

  function frame(t) {
    if (!running) return;
    draw(t);
    raf = requestAnimationFrame(frame);
  }

  // the line, the gauge and the reveals follow the scroll
  var line = document.getElementById('gw-line'), fill = document.getElementById('gw-fill'), label = document.getElementById('gw-depth');
  var stops = Array.prototype.slice.call(document.querySelectorAll('.gw-s'));
  function onScroll() {
    depth = scrollDepth();
    if (line) line.style.setProperty('--gw-line', (12 + depth * 80).toFixed(1) + 'vh');
    if (fill) fill.style.setProperty('--gw-fill', (depth * 100).toFixed(1) + '%');
    var name = 'Surface';
    for (var i = 0; i < stops.length; i++) {
      var top = stops[i].getBoundingClientRect().top;
      if (top < H * .6) name = stops[i].getAttribute('data-depth');
      if (top < H * .85) reveal(stops[i]);   // a jump past a card (link, find in page) still reveals it
    }
    if (label && label.textContent !== name) label.textContent = name;
    if (still) draw(0);
  }

  function reveal(el) {
    if (el.classList.contains('is-pinged')) return;
    el.classList.add('is-pinged');
    var r = el.getBoundingClientRect();
    ping(r.left + Math.min(r.width, 120) / 2, r.top + 40, true, el.classList.contains('gw-s-abyss'));
    if (el.classList.contains('gw-s-abyss')) hear();
  }

  // the Socrates exchange, one line at a time, like echoes returning
  function hear() {
    var lines = document.querySelectorAll('#gw-echoes .gw-echo');
    Array.prototype.forEach.call(lines, function (li, i) {
      setTimeout(function () { li.classList.add('is-heard'); }, still ? 0 : 500 + i * 1100);
    });
  }

  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { reveal(en.target); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -25% 0px', threshold: 0.15 });
    stops.forEach(function (s) { io.observe(s); });
  } else stops.forEach(reveal);

  // a reader who jumps (skip link, keyboard) to a card sees it at once
  document.addEventListener('focusin', function (e) {
    var s = e.target.closest && e.target.closest('.gw-s'); if (s) reveal(s);
  });

  window.addEventListener('pointermove', function (e) {
    var now = performance.now();
    if (now - last > 700) { last = now; ping(e.clientX, e.clientY, false, false); }
  }, { passive: true });
  window.addEventListener('pointerdown', function (e) { ping(e.clientX, e.clientY, true, true); }, { passive: true });
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', function () { resize(); onScroll(); });
  document.addEventListener('visibilitychange', function () {
    if (still) return;
    // one loop only: cancel the queued frame before starting again (review: tab switches multiplied the loop)
    cancelAnimationFrame(raf);
    running = !document.hidden;
    if (running) raf = requestAnimationFrame(frame);
  });

  resize(); onScroll();
  if (still) { stops.forEach(function (s) { s.classList.add('is-pinged'); }); hear(); draw(0); }
  else {
    raf = requestAnimationFrame(frame);
    setTimeout(function () { ping(W * .5, H * .45, true, true); }, 400);   // the first sounding
  }
})();
