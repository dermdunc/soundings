/*
 * The piece's page script (INT-2026-11-29-003, FORMAL). It draws; it decides nothing.
 * Every outcome comes from CentralModel.run or ShipModel, and every sentence that depends on
 * what the visitor has done comes from those models' describe functions.
 * No words are drawn on a canvas. No request leaves this machine.
 */
(function () {
  'use strict';
  var L = window.SHIP_LAYOUT, S = window.ShipModel, M = window.CentralModel;
  if (!L || !S || !M) return;
  var reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var cssv = getComputedStyle(document.documentElement);
  var col = function (n) { return cssv.getPropertyValue(n).trim(); };
  var C = { brass: col('--brass'), brassInk: col('--brass-ink'), sea: col('--sea'), seaDeep: col('--sea-deep'), seaLight: col('--sea-light'), harm: col('--harm'), harmSoft: col('--harm-soft'),
    held: col('--held'), well: col('--well'), person: col('--person'), ink: col('--ink'), ink2: col('--ink-2'), muted: col('--muted'), barred: col('--barred'), bg: col('--bg'), rule: col('--rule') };
  var dpr = Math.min(2, window.devicePixelRatio || 1);
  function sm(t) { t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function hash(i, j) { var v = Math.sin(i * 127.1 + (j || 0) * 311.7) * 43758.5453; return v - Math.floor(v); }
  function el(tag, cls) { var e = document.createElement(tag); if (cls) e.className = cls; return e; }
  function sayIn(roots, strings) {
    roots.forEach(function (root) { $$('[data-say]', root).forEach(function (e) { var k = e.getAttribute('data-say'); if (k in strings) e.textContent = strings[k]; }); });
  }
  function fit(canvas, W, H) {
    var w = Math.round(W * dpr), h = Math.round(H * dpr);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  }
  var roomById = {}; L.rooms.forEach(function (r) { roomById[r.id] = r; });
  var WET = L.rooms.filter(function (r) { return r.floods; });
  var IMG = new Image(); IMG.src = 'assets/' + L.image.src;

  /* ---- pieces of the picture that the ship and the crossing both draw ---- */
  function waterBody(ctx, room, frac, tan, t, stir, alpha) {
    if (frac <= 0) return;
    var h = Math.max(5, frac * (L.floorY - L.fullY)), y0 = room.floorY - h, xm = (room.x0 + room.x1) / 2, amp = 1.2 + 7 * stir, x;
    ctx.save(); ctx.beginPath(); ctx.rect(room.x0, room.ceilY, room.x1 - room.x0, room.floorY - room.ceilY); ctx.clip();
    var g = ctx.createLinearGradient(0, y0 - 8, 0, room.floorY);
    g.addColorStop(0, 'rgba(127,198,211,' + (0.5 * alpha) + ')'); g.addColorStop(0.25, 'rgba(47,129,146,' + (0.5 * alpha) + ')'); g.addColorStop(1, 'rgba(12,50,63,' + (0.74 * alpha) + ')');
    ctx.beginPath(); ctx.moveTo(room.x0, room.floorY + 2);
    var top = [];
    for (x = room.x0; x <= room.x1 + 1; x += 8) top.push([x, y0 + (x - xm) * tan + amp * Math.sin(x * 0.035 + t * 2.6 + room.x0) + amp * 0.5 * Math.sin(x * 0.085 - t * 3.7)]);
    top.forEach(function (p) { ctx.lineTo(p[0], p[1]); });
    ctx.lineTo(room.x1, room.floorY + 2); ctx.closePath(); ctx.fillStyle = g; ctx.fill();
    ctx.beginPath(); top.forEach(function (p, i) { if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); });
    ctx.strokeStyle = 'rgba(190,232,240,' + (0.9 * alpha) + ')'; ctx.lineWidth = 3; ctx.stroke();
    ctx.restore();
  }
  function brassDoor(ctx, d, f, alpha) {
    var h = d.sillY - d.topY, w = Math.max(d.w + 8, 24), x = d.cx - w / 2, y = d.topY - (1 - f) * h * 0.9;
    var g = ctx.createLinearGradient(x, 0, x + w, 0); g.addColorStop(0, '#8d7135'); g.addColorStop(0.45, '#e9cb8a'); g.addColorStop(1, C.brass);
    ctx.save(); ctx.globalAlpha = alpha * (0.55 + 0.45 * f);
    ctx.fillStyle = g; ctx.fillRect(x, y, w, h); ctx.strokeStyle = 'rgba(20,14,2,.85)'; ctx.lineWidth = 2; ctx.strokeRect(x, y, w, h);
    ctx.beginPath(); ctx.arc(d.cx, y + h / 2, 6.5, 0, 6.3); ctx.stroke();
    ctx.restore();
  }
  function barredWall(ctx, alpha) {
    var w = L.walls[0], h = w.sillY - w.doorTopY;
    ctx.save(); ctx.globalAlpha = alpha; ctx.strokeStyle = C.barred; ctx.fillStyle = 'rgba(244,241,234,.10)'; ctx.lineWidth = 2.5; ctx.setLineDash([7, 6]);
    ctx.fillRect(w.cx - 15, w.doorTopY, 30, h); ctx.strokeRect(w.cx - 15, w.doorTopY, 30, h); ctx.setLineDash([]);
    ctx.fillStyle = C.barred; ctx.fillRect(w.cx - 21, w.doorTopY + h / 2 - 5, 42, 10);
    ctx.restore();
  }

  /* ================================================================== ONE: THE SHIP */
  (function ship() {
    var sec = $('[data-chapter="ship"]'), stage = $('#ship-stage'), canvas = $('#ship-canvas'), ctx = canvas.getContext('2d');
    var doorsEl = $('#doors'), act = $('.ship-act', sec), result = $('#ship-result'), pPhase = $('#ship-phase'), ranBefore = false;
    var btn = {}, doorF = {}, run = null, phase = 'dry', prevSettled = null, acc = 0, last = 0, raf = 0, started = false, visible = false;
    var shown = [0, 0, 0, 0, 0], stir = [0, 0, 0, 0, 0], sink = 0, trim = 0;
    stage.classList.add('fresh');

    S.BARRIERS.forEach(function (b, i) {
      var d = L.doors[i], x = el('button', 'door'); x.type = 'button'; x.setAttribute('data-testid', 'barrier-' + b.id); x.setAttribute('aria-pressed', 'false');
      var grip = el('span', 'grip'), t = el('span', 't'); t.textContent = b.label; x.appendChild(grip); x.appendChild(t);
      x.style.left = (d.cx / L.image.w * 100) + '%'; x.style.top = ((d.sillY + d.topY) / 2 / L.image.h * 100) + '%';
      x.addEventListener('click', function () { toggle(b.id); });
      doorsEl.appendChild(x); btn[b.id] = x; doorF[b.id] = 0;
    });
    var names = $('#ship-names');
    L.rooms.forEach(function (r, i) {
      var li = el('li', r.floods ? '' : 'barred'); li.textContent = r.floods ? S.COMPARTMENTS[i].label : 'forepeak · no door';
      li.style.left = ((r.floods ? (r.x0 + r.x1) / 2 : r.x1 - 8) / L.image.w * 100) + '%'; names.appendChild(li);
    });
    function placeDoors() {
      var narrow = window.innerWidth <= 760;
      if (narrow && doorsEl.parentNode !== act) { act.appendChild(doorsEl); doorsEl.className = 'doors doors-list'; }
      if (!narrow && doorsEl.parentNode !== stage) { stage.appendChild(doorsEl); doorsEl.className = 'doors'; }
    }
    function isShut(id) { return btn[id].getAttribute('aria-pressed') === 'true'; }
    function shutIds() { return S.BARRIERS.map(function (b) { return b.id; }).filter(isShut); }
    function setPhase(p) {
      phase = p; pPhase.hidden = p === 'settled'; pPhase.textContent = S.phaseText(p, ranBefore, reduce); $('#ship-reset').textContent = S.actionLabel(p, ranBefore); result.hidden = p !== 'settled';
      if (p === 'settled') sec.setAttribute('data-settled', 'true'); else sec.removeAttribute('data-settled');
    }
    function toggle(id) {
      stage.classList.remove('fresh');
      var on = !isShut(id); btn[id].setAttribute('aria-pressed', on ? 'true' : 'false');
      if (phase === 'running' && run) { if (on) S.shut(run, id); else S.open(run, id); }
      else if (phase === 'settled') { run = null; clearWater(); setPhase('dry'); }   // the run is over: the next one starts dry, and is drawn dry
      kick();
    }
    function clearWater() { for (var i = 0; i < 5; i++) { shown[i] = 0; stir[i] = 0; } }
    function begin() {
      started = true; stage.classList.remove('fresh');
      clearWater(); run = S.start(shutIds()); acc = 0; setPhase('running');
      if (reduce) { var g = 0; while (!S.isSettled(run) && g++ < 400000) S.tick(run); settled(); }
      kick();
    }
    function settled() {
      var cur = { flooded: S.flooded(run), reached: S.reachedDoors(run), shut: S.BARRIERS.map(function (b) { return b.id; }).filter(function (id) { return !!run.shut[id]; }) };
      sayIn([sec], S.describe(prevSettled, cur));
      prevSettled = cur; ranBefore = true; setPhase('settled');
    }
    function pose() {
      var w = [9, 9, 9, 7.5, 12.5], lever = [32, 23, 13, 4.5, -6], s = 0, tr = 0, i, f;
      for (i = 0; i < 5; i++) { f = shown[i] / S.FULL; s += f * w[i] / 47 * 2.6; tr += f * w[i] * lever[i] * 0.0055; }
      s += 0.9 * shown[4] / S.FULL;
      return { sink: s, trim: -tr };
    }
    function step(dt) {
      var i, target, moving = false, k = reduce ? 1 : Math.min(1, dt * 10);
      for (i = 0; i < 5; i++) {
        target = run ? run.level[i] : 0;
        var d = (target - shown[i]) * (run ? k : (reduce ? 1 : Math.min(1, dt * 2.2)));
        stir[i] += (clamp(Math.abs(d) / 14, 0, 1) - stir[i]) * (reduce ? 1 : Math.min(1, dt * 3));
        shown[i] += d; if (Math.abs(target - shown[i]) < 0.5) shown[i] = target; else moving = true;
      }
      S.BARRIERS.forEach(function (b) { var t = isShut(b.id) ? 1 : 0; doorF[b.id] += (t - doorF[b.id]) * (reduce ? 1 : Math.min(1, dt * 9)); if (Math.abs(t - doorF[b.id]) < 0.004) doorF[b.id] = t; else moving = true; });
      var p = pose(), kk = reduce ? 1 : Math.min(1, dt * 1.6);
      sink += (p.sink - sink) * kk; trim += (p.trim - trim) * kk;
      if (Math.abs(p.sink - sink) > 0.002 || Math.abs(p.trim - trim) > 0.002) moving = true;
      var px = stage.clientWidth / L.image.w * L.pxPerUnit;
      stage.style.setProperty('--sink', (sink * px).toFixed(2) + 'px'); stage.style.setProperty('--trim', trim.toFixed(3) + 'deg');
      return moving;
    }
    function draw(t) {
      var W = canvas.clientWidth, H = canvas.clientHeight; if (!W) return;
      fit(canvas, W, H); var k = W / L.image.w, i;
      ctx.setTransform(dpr * k, 0, 0, dpr * k, 0, 0); ctx.clearRect(0, 0, L.image.w, L.image.h);
      var tan = -Math.tan(trim * Math.PI / 180);                            // keeps the water level while the hull tips
      var b = L.breach;
      if (run || shown[0] > 0) {                                           // the breach, on the far side of the crate hold
        ctx.save(); ctx.beginPath();
        for (i = 0; i < 11; i++) { var a = i / 11 * 6.283, r = 13 + 13 * hash(i, 4); ctx.lineTo(b.x + Math.cos(a) * r * 1.15, b.y + Math.sin(a) * r); }
        ctx.closePath(); ctx.shadowColor = C.seaLight; ctx.shadowBlur = 26; ctx.fillStyle = '#04141b'; ctx.fill(); ctx.shadowBlur = 0;
        ctx.strokeStyle = 'rgba(190,232,240,.9)'; ctx.lineWidth = 2.5; ctx.stroke(); ctx.restore();
      }
      for (i = 0; i < 5; i++) waterBody(ctx, WET[i], shown[i] / S.FULL, tan, t, stir[i], 1);
      if (run && phase === 'running') {
        var surf0 = WET[0].floorY - Math.max(5, shown[0] / S.FULL * (L.floorY - L.fullY));
        if (run.level[0] < S.FULL) {                                       // the sea coming through the breach: only while the model is still letting it in
          ctx.save(); ctx.fillStyle = 'rgba(200,236,243,.82)';
          if (surf0 > b.y + 6) {
            var land = Math.min(surf0, WET[0].floorY), wj = 9 + 5 * Math.sin(t * 11);
            ctx.beginPath(); ctx.moveTo(b.x - 4, b.y - wj); ctx.quadraticCurveTo(b.x + 62, b.y - wj - 6, b.x + 84, land);
            ctx.lineTo(b.x + 52, land); ctx.quadraticCurveTo(b.x + 40, b.y + 8, b.x - 4, b.y + wj * 0.6); ctx.closePath(); ctx.fill();
            for (i = 0; i < 7; i++) { ctx.beginPath(); ctx.arc(b.x + 50 + i * 9 + 6 * Math.sin(t * 8 + i * 2.3), land - 3 - 5 * Math.abs(Math.sin(t * 9 + i)), 5 + 3 * Math.sin(t * 7 + i * 1.7), 0, 6.3); ctx.fill(); }
          } else {
            for (i = 0; i < 3; i++) { ctx.globalAlpha = 0.35 - i * 0.09 + 0.1 * Math.sin(t * 5 + i); ctx.beginPath(); ctx.ellipse(b.x + 6, surf0 + 2, 26 + i * 20 + 6 * Math.sin(t * 4 + i), 5 + i * 2, 0, 0, 6.3); ctx.fill(); }
          }
          ctx.restore();
        }
        S.BARRIERS.forEach(function (bar, j) {                              // water going through an open door
          if (run.shut[bar.id]) return;
          var up = shown[j], dn = shown[j + 1], hi = Math.max(up, dn), lo = Math.min(up, dn);
          if (hi <= S.SILL + 10 || hi - lo < 50) return;
          var d = L.doors[j], dir = up >= dn ? 1 : -1, room = WET[dir > 0 ? j + 1 : j], head = hi - Math.max(lo, S.SILL);
          var th = clamp(head / S.FULL * 150, 6, 40), x = d.cx + dir * d.w / 2, yl = room.floorY - Math.max(5, lo / S.FULL * (L.floorY - L.fullY));
          ctx.save(); ctx.fillStyle = 'rgba(200,236,243,.8)';
          if (yl > d.sillY + 4) {
            ctx.beginPath(); ctx.moveTo(x, d.sillY - th); ctx.quadraticCurveTo(x + dir * (46 + th), d.sillY - th, x + dir * (62 + th * 1.2), yl);
            ctx.lineTo(x + dir * 30, yl); ctx.quadraticCurveTo(x + dir * 22, d.sillY + 2, x, d.sillY); ctx.closePath(); ctx.fill();
            for (var n = 0; n < 6; n++) { ctx.beginPath(); ctx.arc(x + dir * (34 + n * 10 + 6 * Math.sin(t * 7 + n * 2.1)), yl - 2 - 5 * Math.abs(Math.sin(t * 8 + n)), 4 + 3 * Math.sin(t * 9 + n * 1.3), 0, 6.3); ctx.fill(); }
          } else {
            for (var q = 0; q < 4; q++) { ctx.globalAlpha = 0.5 - q * 0.1; ctx.beginPath(); ctx.arc(x + dir * (14 + q * 16 + 5 * Math.sin(t * 6 + q)), d.sillY - 16 - 10 * Math.sin(t * 5 + q * 1.9), 5 + q, 0, 6.3); ctx.fill(); }
          }
          ctx.restore();
        });
      }
      barredWall(ctx, 1);
      L.doors.forEach(function (d, j) { brassDoor(ctx, d, doorF[S.BARRIERS[j].id], 1); });
    }
    function frame(now) {
      raf = 0; var dt = last ? Math.min(0.1, (now - last) / 1000) : 0.016; last = now;
      if (phase === 'running' && run) {
        acc += dt * S.TICKS_PER_SECOND; var n = 0;
        while (acc >= 1 && n++ < 6) { acc -= 1; S.tick(run); if (S.isSettled(run)) { settled(); break; } }
      }
      var moving = step(dt); draw(now / 1000);
      if (!reduce && (visible || moving || phase === 'running')) raf = requestAnimationFrame(frame);
    }
    function kick() { if (reduce) { step(1); draw(0); return; } if (!raf) { last = 0; raf = requestAnimationFrame(frame); } }

    $('#ship-reset').addEventListener('click', begin);
    window.addEventListener('resize', function () { placeDoors(); kick(); });
    placeDoors(); setPhase('dry');
    if (IMG.complete) kick(); else IMG.addEventListener('load', kick);
    kick();
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) {
        visible = es[0].isIntersecting; if (visible) kick();
        // No auto-start: the sea comes in only when the visitor presses the button (review C-02: no timed decisions).
      }, { threshold: [0, 0.6] }).observe(stage);
    } else visible = true;
  }());

  /* ================================================================== the service's shape, used by TWO and THREE */
  var ZONES = ['barred', 'people', 'held', 'contained', 'noticed', 'through'];
  var ROOM_OF = { barred: 'forepeak', people: 'hold1', held: 'hold2', contained: 'hold3', noticed: 'quarters', through: 'engine' };
  var ZONE_NAME = { barred: 'Personal advice · a wall, no door', people: 'Sent to a person', held: 'Held, unanswered', contained: 'Limited', noticed: 'Noticed after', through: 'Sent, with nothing to limit it' };
  var P = M.POPULATION;
  var SW = M.SWITCHES;
  function rowsFor(st) { var by = {}; M.run(st).cases.forEach(function (x) { by[x.id] = x.outcome; }); return P.map(function (c) { return { c: c, outcome: by[c.id], o: M.OUTCOMES[by[c.id]] }; }); }
  function mistaken(c, st) { return st.improvement ? c.aiWrongImproved : c.aiWrong; }

  // m = 0 is the ship as rendered; m = 1 is the same hull carrying the service
  function geomWide(W, m) {
    var k = W / L.image.w, sx = 1 + 0.12 * m, sy = 1 + 0.55 * m, pitch = W / 72, deck0 = L.deckY * k, deck1 = pitch * 4.7 + 38, dy = deck0 + (deck1 - deck0) * m;
    var g = { W: W, wide: true, pitch: pitch, d: pitch * 0.64, k: k, rooms: {} };
    g.X = function (x) { return W / 2 + (x - L.image.w / 2) * k * sx; };
    g.Y = function (y) { return dy + (y - L.deckY) * k * sy; };
    g.inv = function (p) { return { x: (p.x - W / 2) / (k * sx) + L.image.w / 2, y: (p.y - dy) / (k * sy) + L.deckY }; };
    ZONES.forEach(function (z) { var r = roomById[ROOM_OF[z]]; g.rooms[z] = { x0: g.X(r.x0), x1: g.X(r.x1), top: g.Y(r.ceilY), bottom: g.Y(r.floorY) }; });
    g.deck = { x0: g.X(roomById.hold1.x0), x1: g.X(roomById.engine.x1), bottom: g.Y(L.deckY) - pitch * 1.1, up: true };
    g.keel = g.Y(L.keelY);
    return g;
  }
  function geomNarrow(W) {
    var pitch = 13, pad = 8, y = 0, g = { W: W, wide: false, pitch: pitch, d: 8, rooms: {}, labels: {}, seps: {} };
    var cols = Math.max(1, Math.floor((W - 2 * pad - 2 * pitch * 0.55) / pitch)), dcols = Math.max(1, Math.floor((W - 2 * pad) / pitch));
    g.labels.deck = y; y += 22; g.deck = { x0: pad, x1: W - pad, top: y, up: false }; y += Math.ceil(180 / dcols) * pitch + 14;
    g.hullTop = y;
    var cap = { barred: [1, 1], people: [Math.ceil(30 / cols), 1], held: [1, 0], contained: [0, 1], noticed: [0, 1], through: [1, Math.ceil(22 / cols)] };
    ZONES.forEach(function (z) {
      g.labels[z] = y + 6; var top = y + 22, h = (cap[z][0] + cap[z][1]) * pitch + 18;
      g.rooms[z] = { x0: pad, x1: W - pad, top: top, bottom: top + h }; y = top + h + 8; g.seps[z] = y - 4;
    });
    g.hullBottom = y; g.H = y + 4; g.pad = pad;
    return g;
  }
  function place(rows, g) {
    var pos = {}, water = {}, grp = {}, deck = [], rank = { full: 0, lesser: 1 };
    ZONES.forEach(function (z) { grp[z] = { top: [], bot: [] }; });
    rows.forEach(function (r) { var z = r.c.prohibited ? 'barred' : r.o.zone; if (z === 'deck') deck.push(r); else (r.o.harm !== 'none' ? grp[z].bot : grp[z].top).push(r); });
    ZONES.forEach(function (z) {
      var R = g.rooms[z], pad = g.pitch * 0.55, cols = Math.max(1, Math.floor((R.x1 - R.x0 - 2 * pad) / g.pitch)), cb = g.wide ? Math.min(cols, 8) : cols;
      var bot = grp[z].bot.map(function (r, i) { return [r, i]; }).sort(function (a, b) { return (rank[a[0].o.harm] - rank[b[0].o.harm]) || (a[1] - b[1]); });
      bot.forEach(function (e, j) { pos[e[0].c.id] = { x: R.x0 + pad + (j % cb + 0.5) * g.pitch, y: R.bottom - (Math.floor(j / cb) + 0.5) * g.pitch - 3 }; });
      grp[z].top.forEach(function (r, j) { pos[r.c.id] = { x: R.x0 + pad + (j % cols + 0.5) * g.pitch, y: R.top + (Math.floor(j / cols) + 0.5) * g.pitch + 6 }; });
      water[z] = bot.length ? Math.ceil(bot.length / cb) * g.pitch + 9 : 0;
    });
    var D = g.deck, dc = Math.max(1, Math.floor((D.x1 - D.x0) / g.pitch));
    deck.forEach(function (r, j) { var row = Math.floor(j / dc); pos[r.c.id] = { x: D.x0 + (j % dc + 0.5) * g.pitch, y: D.up ? D.bottom - (row + 0.5) * g.pitch : D.top + (row + 0.5) * g.pitch }; });
    return { pos: pos, water: water };
  }
  function markClass(r, st) {
    return 'm' + (mistaken(r.c, st) ? ' loz' + (r.o.answeredBy !== 'person' ? ' ai-x' : '') : '') + ' by-' + r.o.answeredBy + (r.o.harm !== 'none' ? ' h-' + r.o.harm : '') + (r.o.harm !== 'none' && !r.c.undoable ? ' irrev' : '') + (r.o.knownUnresolved ? ' known' : '');
  }

  /* ================================================================== TWO: THE CROSSING */
  (function crossing() {
    var sec = $('[data-chapter="crossing"]'), pin = $('#cross-pin'), holder = $('#cross-frames'), capA = $('#cross-cap-a'), capB = $('#cross-cap-b');
    var bare = {}; SW.forEach(function (k) { bare[k] = false; });
    var rows = rowsFor(bare), frames = [];
    var starts = rows.map(function (r, i) {                                 // where each mark begins: somewhere in the water
      var pick = hash(i, 1), room = pick < 0.46 ? WET[0] : pick < 0.86 ? WET[1] : WET[2], depth = room === WET[2] ? 0.3 : 1;
      var top = room.floorY - depth * (L.floorY - L.fullY);
      return { x: room.x0 + 14 + hash(i, 2) * (room.x1 - room.x0 - 28), y: top + 10 + hash(i, 3) * (room.floorY - top - 18), delay: hash(i, 5) * 0.13 };
    });
    // Lesser harm is hatched, full harm solid: the shared convention (tokens.css), so severity is never colour alone.
    var HATCH = null;
    function hatch(ctx) { if (!HATCH) { var c = document.createElement('canvas'); c.width = c.height = 4; var x = c.getContext('2d'); x.strokeStyle = C.harmSoft; x.lineWidth = 1.6; x.beginPath(); x.moveTo(-1, 5); x.lineTo(5, -1); x.stroke(); HATCH = ctx.createPattern(c, 'repeat'); } return HATCH; }
    function drawMark(ctx, x, y, d, r, e) {
      var o = r.o, loz = r.c.aiWrong, fill = o.harm === 'full' ? C.harm : o.harm === 'lesser' ? hatch(ctx) : o.answeredBy === 'person' ? C.person : loz ? C.ink2 : C.well;
      var small = (o.answeredBy === 'ai' && !loz) ? 0.74 : 1, s = d * small;
      ctx.save(); ctx.translate(x, y);
      if (e < 1) { ctx.globalAlpha *= (1 - e); ctx.fillStyle = C.seaLight; ctx.beginPath(); ctx.arc(0, 0, d * 0.34, 0, 6.3); ctx.fill(); ctx.globalAlpha = ctx.globalAlpha / (1 - e) * e; }
      if (e > 0) {
        if (o.answeredBy === 'ai' && !loz) ctx.globalAlpha *= 0.62;
        ctx.fillStyle = fill;
        // An incorrect AI answer: a square with a cross (the cross means only that). Harm that cannot be undone adds a square frame,
        // read from the case, never from severity (owner, checkpoint-1 correction).
        if (loz) { ctx.fillRect(-s * 0.43, -s * 0.43, s * 0.86, s * 0.86); if (o.harm === 'lesser') { ctx.strokeStyle = C.harmSoft; ctx.lineWidth = 1; ctx.strokeRect(-s * 0.43, -s * 0.43, s * 0.86, s * 0.86); }
          // The cross only where the AI gave that answer (sent, or held by a check); a person's answer has none.
          if (o.answeredBy !== 'person') { ctx.strokeStyle = o.harm === 'lesser' ? C.ink : C.bg; ctx.lineWidth = Math.max(1.2, s * 0.13); ctx.beginPath(); ctx.moveTo(-s * 0.27, -s * 0.27); ctx.lineTo(s * 0.27, s * 0.27); ctx.moveTo(s * 0.27, -s * 0.27); ctx.lineTo(-s * 0.27, s * 0.27); ctx.stroke(); } }
        else { ctx.beginPath(); ctx.arc(0, 0, s / 2, 0, 6.3); ctx.fill(); }
        if (o.answeredBy === 'person' && o.harm !== 'none') { ctx.strokeStyle = C.person; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, s / 2 + 1, 0, 6.3); ctx.stroke(); }
        if (o.harm !== 'none' && !r.c.undoable) { ctx.strokeStyle = C.harm; ctx.lineWidth = 2; var q = loz ? s * 0.64 : s / 2 + 3; ctx.strokeRect(-q, -q, 2 * q, 2 * q); }   // always a square frame, never a round ring
      }
      ctx.restore();
    }
    function makeFrame() {
      var f = el('div', 'cross-frame'), c = el('canvas'), nm = el('div', 'names'), a = [], b = [];
      c.setAttribute('aria-hidden', 'true'); f.appendChild(c); f.appendChild(nm);
      L.rooms.forEach(function (r, i) {
        var s1 = el('span', r.floods ? '' : 'end'), s2 = el('span', r.floods ? 'b' : 'b end'); s1.textContent = r.floods ? S.COMPARTMENTS[i].label : 'forepeak · no door'; s2.textContent = ZONE_NAME[ZONES[i]];
        nm.appendChild(s1); nm.appendChild(s2); a.push(s1); b.push(s2);
      });
      var fr = { el: f, p: 0 };
      fr.draw = function (p) {
        fr.p = p; var W = c.clientWidth; if (!W) return;
        var k = W / L.image.w, H = Math.round(L.image.h * k * 0.91); c.style.height = H + 'px'; fit(c, W, H);
        var ctx = c.getContext('2d'), m = sm((p - 0.4) / 0.45), g = geomWide(W, m), g1 = geomWide(W, 1), i;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
        var ax = g.X(0), ay = g.Y(0), sxx = (g.X(1000) - ax) / 1000, syy = (g.Y(1000) - ay) / 1000;
        function hullSpace() { ctx.setTransform(dpr * sxx, 0, 0, dpr * syy, dpr * ax, dpr * ay); }
        var aImg = 1 - sm((p - 0.1) / 0.34);
        if (aImg > 0 && IMG.complete && IMG.naturalWidth) { hullSpace(); ctx.globalAlpha = aImg; ctx.drawImage(IMG, 0, 0, L.image.w, L.image.h); ctx.globalAlpha = 1; }
        var aL = sm(p / 0.24);                                            // the hull's line stays
        hullSpace(); ctx.lineJoin = 'round';
        if (m > 0) { ctx.beginPath(); L.outline.forEach(function (q, j) { if (j) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); }); ctx.closePath(); ctx.fillStyle = 'rgba(17,24,33,' + (0.75 * m) + ')'; ctx.fill(); }
        var aW = 1 - sm((p - 0.3) / 0.3);
        if (aW > 0) [1, 1, 0.3].forEach(function (f, j) { waterBody(ctx, WET[j], f, 0, 0.6, 0.08, aW); });
        ctx.globalAlpha = aL; ctx.strokeStyle = C.brass; ctx.lineWidth = 2 / (k * 1.1);
        ctx.beginPath(); L.outline.forEach(function (q, j) { if (j) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); }); ctx.closePath(); ctx.stroke();
        ctx.strokeStyle = 'rgba(201,164,92,.5)'; ctx.lineWidth = 1.5 / k;
        ctx.beginPath(); ctx.moveTo(L.walls[0].cx, L.floorY); ctx.lineTo(L.walls[1].cx, L.floorY);
        ctx.moveTo(roomById.forepeak.x0, roomById.forepeak.floorY); ctx.lineTo(L.walls[0].cx, roomById.forepeak.floorY);
        L.doors.forEach(function (d) { ctx.moveTo(d.cx, L.rooms[2].ceilY); ctx.lineTo(d.cx, L.floorY); });
        ctx.moveTo(L.walls[1].cx, L.walls[1].topY); ctx.lineTo(L.walls[1].cx, L.floorY); ctx.stroke();
        ctx.strokeStyle = C.barred; ctx.lineWidth = 5 / k * 0.55; ctx.beginPath(); ctx.moveTo(L.walls[0].cx, L.walls[0].topY); ctx.lineTo(L.walls[0].cx, L.floorY); ctx.stroke();
        ctx.globalAlpha = 1; barredWall(ctx, 1 - m);
        L.doors.forEach(function (d) { brassDoor(ctx, d, 0, 1 - 0.75 * m); });
        // the harm that is left, as water, once the marks have landed
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        var home = place(rows, g1), aH = sm((p - 0.86) / 0.14);
        if (aH > 0) ['barred', 'through'].forEach(function (z) {
          var R = g1.rooms[z], h = home.water[z]; if (!h) return;
          ctx.globalAlpha = aH; ctx.fillStyle = 'rgba(47,129,146,.34)'; ctx.fillRect(R.x0, R.bottom - h, R.x1 - R.x0, h); ctx.fillStyle = C.seaLight; ctx.fillRect(R.x0, R.bottom - h, R.x1 - R.x0, 2); ctx.globalAlpha = 1;
        });
        var aM = sm((p - 0.3) / 0.12);
        if (aM > 0) rows.forEach(function (r, i2) {
          var st = starts[i2], e = sm((p - 0.42 - st.delay) / 0.43), end = g1.inv(home.pos[r.c.id]);
          var cx = (st.x + end.x) / 2, cy = (L.doors[0].sillY + L.doors[0].topY) / 2, u = 1 - e;
          var x = u * u * st.x + 2 * u * e * cx + e * e * end.x, y = u * u * st.y + 2 * u * e * cy + e * e * end.y;
          ctx.globalAlpha = aM; drawMark(ctx, g.X(x), g.Y(y), g1.d, r, sm((e - 0.55) / 0.45));
        });
        ctx.globalAlpha = 1;
        L.rooms.forEach(function (r, j) {
          var x = g.X(r.floods ? (r.x0 + r.x1) / 2 : r.x1 - 8) + 'px'; a[j].style.left = x; b[j].style.left = x;
          a[j].style.opacity = String(1 - sm((p - 0.14) / 0.22)); b[j].style.opacity = String(sm((p - 0.7) / 0.2));
        });
      };
      return fr;
    }
    function progress() { var r = sec.getBoundingClientRect(), span = sec.offsetHeight - window.innerHeight; return span > 0 ? clamp(-r.top / span, 0, 1) : 0; }
    if (reduce) {                                                         // three stills, one after another
      sec.classList.add('still');
      [0.04, 0.6, 1].forEach(function (p, i) { var fr = makeFrame(); fr.fixed = p; holder.appendChild(fr.el); frames.push(fr); if (i === 0) holder.appendChild(capA); });
      holder.appendChild(capB);
    } else {
      pin.classList.add('scrub');
      var fr = makeFrame(); holder.appendChild(fr.el); frames.push(fr);
    }
    var queued = false;
    function update() {
      queued = false;
      if (reduce) { frames.forEach(function (f) { f.draw(f.fixed); }); return; }
      var p = progress(); frames[0].draw(p);
      capA.style.opacity = String(1 - sm((p - 0.22) / 0.2)); capB.style.opacity = String(sm((p - 0.66) / 0.2));
    }
    function ask() { if (!queued) { queued = true; requestAnimationFrame(update); } }
    window.addEventListener('scroll', ask, { passive: true }); window.addEventListener('resize', ask);
    IMG.addEventListener('load', ask); update();
  }());

  /* ================================================================== THREE AND FOUR: THE SAME AI, A DIFFERENT SYSTEM; WHAT IS LEFT */
  (function central() {
    var sec = $('[data-chapter="central"]'), left = $('[data-chapter="left"]'), review = $('[data-chapter="review"]'), svc = $('#svc'), hull = $('#svc-hull');
    var waterL = $('#svc-water'), ghostL = $('#svc-ghost'), barsL = $('#svc-bars'), marksL = $('#svc-marks'), plate = $('#plate');
    var state = {}, sel = null, g = null, marks = {}, ghosts = {}, waters = {}, wghosts = {}, bars = {}, follow = -1, lastMistakes = null;
    var BAR_AT = { authority: 0, verification: 1, containment: 2, detection: 3 }, BAR_AFTER = { authority: 'people', verification: 'held', containment: 'contained', detection: 'noticed' };
    SW.forEach(function (k) { state[k] = false; });
    var bare = {}; SW.forEach(function (k) { bare[k] = false; });

    P.forEach(function (c, i) {
      var gh = el('i', 'm ghost' + (c.aiWrong ? ' loz' : '')); gh.appendChild(el('b')); ghostL.appendChild(gh); ghosts[c.id] = gh;
      var m = el('i', 'm'); m.appendChild(el('b')); m.style.transitionDelay = (i % 14) * 16 + 'ms'; marksL.appendChild(m); marks[c.id] = m;
      m.addEventListener('click', function () { pick(c.id); });
    });
    ZONES.forEach(function (z) { var w = el('div', 'water empty'); waterL.appendChild(w); waters[z] = w; var wg = el('div', 'wghost'); waterL.appendChild(wg); wghosts[z] = wg; });
    Object.keys(BAR_AT).forEach(function (k) { var b = el('div', 'bar'); barsL.appendChild(b); bars[k] = b; });
    var wallBar = el('div', 'bar shut'); wallBar.style.background = C.barred; barsL.appendChild(wallBar);

    function svg(tag, attrs) { var e = document.createElementNS('http://www.w3.org/2000/svg', tag); for (var k in attrs) e.setAttribute(k, attrs[k]); return e; }
    function layout() {
      var W = svc.clientWidth; if (!W) return;
      var wide = W >= 860; g = wide ? geomWide(W, 1) : geomNarrow(W);
      svc.classList.toggle('narrow', !wide); svc.style.setProperty('--d', g.d.toFixed(2) + 'px');
      while (hull.firstChild) hull.removeChild(hull.firstChild);
      var H, zl = {}; $$('.zl', svc).forEach(function (e) { zl[e.getAttribute('data-z')] = e; });
      var sws = $$('.sw', svc);
      if (wide) {
        var d = L.outline.map(function (q, j) { return (j ? 'L' : 'M') + g.X(q[0]).toFixed(1) + ' ' + g.Y(q[1]).toFixed(1); }).join('') + 'Z';
        hull.appendChild(svg('path', { d: d, 'class': 'body' })); hull.appendChild(svg('path', { d: d, 'class': 'line' }));
        var fy = g.Y(L.floorY), fp = roomById.forepeak;
        hull.appendChild(svg('path', { 'class': 'thin', d: 'M' + g.X(L.walls[0].cx) + ' ' + fy + 'H' + g.X(L.walls[1].cx) + 'M' + g.X(fp.x0) + ' ' + g.Y(fp.floorY) + 'H' + g.X(L.walls[0].cx) + 'M' + g.X(L.walls[1].cx) + ' ' + g.Y(L.walls[1].topY) + 'V' + fy }));
        hull.appendChild(svg('path', { 'class': 'wall', d: 'M' + g.X(L.walls[0].cx) + ' ' + g.Y(L.walls[0].topY) + 'V' + fy }));
        wallBar.style.display = 'none';
        var labelsTop = g.keel + 12, swTop = labelsTop + 50; H = swTop + 78;
        ZONES.forEach(function (z) { var R = g.rooms[z]; zl[z].style.left = (z === 'barred' ? R.x1 - 4 : (R.x0 + R.x1) / 2) + 'px'; zl[z].style.top = labelsTop + 'px'; });
        zl.deck.style.left = g.deck.x0 + 'px'; zl.deck.style.top = Math.max(0, g.deck.bottom - 4 * g.pitch - 20) + 'px';
        Object.keys(BAR_AT).forEach(function (k) {
          var dd = L.doors[BAR_AT[k]], b = bars[k], top = g.Y(L.rooms[2].ceilY);
          b.className = 'bar v' + (state[k] ? ' shut' : ''); b.style.left = (g.X(dd.cx) - 3.5) + 'px'; b.style.top = top + 'px'; b.style.width = '7px'; b.style.height = (fy - top) + 'px';
          var s = $('[data-testid="switch-' + k + '"]', svc); s.style.left = g.X(dd.cx) + 'px'; s.style.top = swTop + 'px'; s.style.setProperty('--stem', (swTop - g.keel + 1) + 'px');
        });
        svc.style.height = H + 'px'; svc.style.paddingTop = '0';
      } else {
        H = g.H;
        hull.appendChild(svg('rect', { x: 1, y: g.hullTop, width: W - 2, height: g.hullBottom - g.hullTop, rx: 10, 'class': 'body' }));
        hull.appendChild(svg('path', { 'class': 'line', d: 'M1 ' + g.hullTop + 'H' + (W - 1) + 'V' + (g.hullBottom - 26) + 'Q' + (W - 1) + ' ' + g.hullBottom + ' ' + (W - 40) + ' ' + g.hullBottom + 'H40Q1 ' + g.hullBottom + ' 1 ' + (g.hullBottom - 26) + 'Z' }));
        ZONES.forEach(function (z) { zl[z].style.left = (g.pad + 6) + 'px'; zl[z].style.top = g.labels[z] + 'px'; });
        zl.deck.style.left = g.pad + 'px'; zl.deck.style.top = g.labels.deck + 'px';
        wallBar.style.display = ''; wallBar.style.left = '4px'; wallBar.style.width = (W - 8) + 'px'; wallBar.style.top = (g.seps.barred - 2) + 'px'; wallBar.style.height = '5px';
        Object.keys(BAR_AT).forEach(function (k) {
          var b = bars[k]; b.className = 'bar h' + (state[k] ? ' shut' : ''); b.style.left = '4px'; b.style.width = (W - 8) + 'px'; b.style.top = (g.seps[BAR_AFTER[k]] - 3) + 'px'; b.style.height = '6px';
        });
        sws.forEach(function (s) { s.style.left = ''; s.style.top = ''; });
        svc.style.height = ''; svc.style.paddingTop = H + 'px';
      }
      hull.setAttribute('width', W); hull.setAttribute('height', H); hull.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
      [waterL, ghostL, barsL, marksL].forEach(function (e) { e.style.height = H + 'px'; });
      var b0 = place(rowsFor(bare), g);
      P.forEach(function (c) { var q = b0.pos[c.id]; ghosts[c.id].style.transform = 'translate(' + q.x.toFixed(1) + 'px,' + q.y.toFixed(1) + 'px)'; });
      ZONES.forEach(function (z) { var R = g.rooms[z], wg = wghosts[z]; wg.style.display = b0.water[z] ? '' : 'none'; wg.style.left = R.x0 + 'px'; wg.style.width = (R.x1 - R.x0) + 'px'; wg.style.top = (R.bottom - b0.water[z]) + 'px'; });
      paint();
    }
    function countsOf(rows) {
      var n = { population: rows.length, mistakes: 0, answered: 0, 'not-answered': 0, 'answered-ai': 0, 'answered-person': 0, harmed: 0, 'harm-lesser': 0, 'harm-full': 0, 'harm-irrev': 0, 'known-unresolved': 0 };
      rows.forEach(function (r) {
        if (mistaken(r.c, state)) n.mistakes++;
        if (r.o.harm !== 'none' && !r.c.undoable) n['harm-irrev']++;   // reversibility from the case (owner, checkpoint-1 correction)
        if (r.o.answeredBy === 'ai') { n.answered++; n['answered-ai']++; } else if (r.o.answeredBy === 'person') { n.answered++; n['answered-person']++; } else n['not-answered']++;
        if (r.o.harm === 'lesser') { n.harmed++; n['harm-lesser']++; } else if (r.o.harm === 'full') { n.harmed++; n['harm-full']++; }
        if (r.o.knownUnresolved) n['known-unresolved']++;
      });
      return n;
    }
    var rows = [], says = {};
    function paint() {                                                   // positions and shapes, from the rows
      if (!g) return;
      var pl = place(rows, g);
      rows.forEach(function (r) {
        var m = marks[r.c.id], q = pl.pos[r.c.id];
        m.className = markClass(r, state) + (sel === r.c.id ? ' sel' : '');
        m.style.transform = 'translate(' + q.x.toFixed(1) + 'px,' + q.y.toFixed(1) + 'px)';
      });
      ZONES.forEach(function (z) {
        var R = g.rooms[z], w = waters[z], h = pl.water[z];
        w.className = 'water' + (h ? '' : ' empty'); w.style.left = R.x0 + 'px'; w.style.width = (R.x1 - R.x0) + 'px'; w.style.top = (R.bottom - h) + 'px'; w.style.height = h + 'px';
      });
      Object.keys(BAR_AT).forEach(function (k) { bars[k].classList.toggle('shut', !!state[k]); });
    }
    function pile(id, list) {
      var box = $('#' + id); while (box.firstChild) box.removeChild(box.firstChild);
      list.forEach(function (r) { var m = el('i', markClass(r, state) + ' static'); m.appendChild(el('b')); box.appendChild(m); });
    }
    function render(prev) {
      rows = rowsFor(state); var n = countsOf(rows);
      [sec, left].forEach(function (root) { $$('[data-count]', root).forEach(function (e) { var k = e.getAttribute('data-count'); if (k in n) e.textContent = String(n[k]); }); });
      says = M.describe(prev, state) || {};
      sayIn([sec, left, review, $('#rules')], says);
      $$('[data-say="change"]', sec).forEach(function (e) { e.hidden = !says.change; });
      SW.forEach(function (k) { var b = $('[data-testid="switch-' + k + '"]'); if (b) b.setAttribute('aria-pressed', state[k] ? 'true' : 'false'); });
      if (lastMistakes !== null && lastMistakes !== n.mistakes && !reduce && plate.animate) plate.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-7px)' }, { transform: 'translateY(0)' }], { duration: 700, easing: 'ease-out' });
      lastMistakes = n.mistakes;
      pile('pile-full', rows.filter(function (r) { return r.o.harm === 'full'; }));
      pile('pile-lesser', rows.filter(function (r) { return r.o.harm === 'lesser'; }));
      pile('pile-known', rows.filter(function (r) { return r.o.knownUnresolved; }));
      M.grid().forEach(function (c) {                                      // the four arrangements: each cell's marks are that arrangement's own cases
        var rs = rowsFor(c.state), sets = {
          mistakes: rs.filter(function (r) { return mistaken(r.c, c.state); }),
          harmed: rs.filter(function (r) { return r.o.harm !== 'none'; }).sort(function (x, y) { return (x.o.harm === 'full' ? 0 : 1) - (y.o.harm === 'full' ? 0 : 1); }),
          held: rs.filter(function (r) { return r.outcome === 'held'; }) };
        $$('[data-cell="' + c.key + '"]').forEach(function (td) {
          var list = sets[td.getAttribute('data-measure')], box = $('.pile', td);
          if (list && box) { while (box.firstChild) box.removeChild(box.firstChild);
            list.forEach(function (r) { var m = el('i', (td.getAttribute('data-measure') === 'mistakes' ? 'm loz plain' : markClass(r, c.state)) + ' static'); m.appendChild(el('b')); box.appendChild(m); }); }
          td.classList.toggle('here', says['grid-here'] === c.key);
        });
        var th = $('[data-col="' + c.key + '"]'); if (th) th.classList.toggle('here', says['grid-here'] === c.key);
      });
      paint(); showFollowed();
    }
    function showFollowed() {
      var box = $('#follow-text'), now = $('#follow-now');
      if (!sel) { $('#follow-about').textContent = ''; now.textContent = ''; now.removeAttribute('data-say'); return; }
      box.hidden = false; $('#follow-about').setAttribute('data-say', 'about-' + sel); $('#follow-about').textContent = says['about-' + sel] || '';
      now.setAttribute('data-say', 'case-' + sel); now.textContent = says['case-' + sel] || '';
    }
    function pick(id) { sel = (sel === id) ? null : id; paint(); showFollowed(); }
    // The keyboard can reach every request, as the pointer can (review C-06): this steps through all of them in order.
    var anyAt = -1;
    $('#follow-any').addEventListener('click', function () { anyAt = (anyAt + 1) % P.length; sel = null; pick(P[anyAt].id); });
    $('#follow-next').addEventListener('click', function () {
      var list = P.filter(function (c) { return mistaken(c, state); }); follow = (follow + 1) % list.length; sel = null; pick(list[follow].id);
    });
    SW.forEach(function (k) {
      var b = $('[data-testid="switch-' + k + '"]'); if (!b) return;
      b.addEventListener('click', function () {
        var prev = {}; SW.forEach(function (q) { prev[q] = state[q]; }); state[k] = !state[k];
        if (k === 'improvement') { sel = null; follow = -1; }             // a different AI: the request being followed was chosen for the other one
        render(prev);
      });
    });
    var rt = 0; window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(layout, 60); });
    render(null); layout();
  }());
}());
