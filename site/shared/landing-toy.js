/*
 * Soundings landing page: the hero toy (INT-2026-12-19-001, promoted by INT-2026-12-19-002).
 *
 * An ILLUSTRATION, not a model of anything real. Twenty invented questions, the same every round
 * (sequence chosen in the second panel round, REV-0056; docs/launch/2026-12-19/landing-next-panel-review.md):
 *   q3          wrong; the per-answer check catches it
 *   q4          wrong AND risky, and the check catches it too: Check and Limit OVERLAP here, so with both on, one of them
 *               saves nothing extra on it (Limit alone saves 2 harms, only 1 more once Check is on)
 *   q6, q20     risky but right: Limit's cost, a person answers anyway
 *   q8          a known fault: pre-launch testing fixes it
 *   q9, 17, 19  something changed: one new fault nobody tested for, coming back until it is repaired
 *   q14         wrong AND risky: only limiting the AI's authority saves it
 *   q15         right, but the check holds it: Check's cost, a false alarm
 * Stop: nobody sees harm coming. The AI is stopped only once a wrong answer has LANDED with a customer. The one
 * question already with the AI by then (past its door) is still answered by it (the detection gap); the next 3 wait for a person, and
 * the faults behind the harm are repaired before the AI resumes. Stated assumption: the repair, not the stop itself,
 * is what saves the fault's later returns; in this toy a repair happens only during a stop. Switching Stop off ends a suspension.
 * Properties checked by tests/landing-toy.test.js: no safeguards 7 harmed; all four 1 harmed, 9 answered by people;
 * removing any one of the four raises harm; safeguards overlap, so their gains do not simply add up; a stop never
 * covers a question with a different, undiagnosed fault.
 *
 * Marks: the shared grammar (OperatingView.mark, /shared/et.css): sent (circle), wrong (cross: incorrect AI output
 * only), harm-ai (solid square with the cross), held (open ring), waiting (open square), person (blue circle).
 * No mark shows harm that was avoided: no real firm can see that (owner, 2026-12-19). The pinned no-safeguards
 * round in the strip carries the comparison instead.
 * Question i's customer place sits directly above its people place. No inline styles (CSP): movement is the SVG
 * transform attribute.
 */
(function () {
  'use strict';
  var N = 20, LAG = 1, SUSPEND_FOR = 3, SPAWN_MS = 700, SPEED = 400, KEEP_ROUNDS = 3;
  var SEQ = [];
  for (var i = 0; i < N; i++) SEQ.push({});
  SEQ[2] = { wrong: true, check: true, fault: 'a' };
  SEQ[3] = { wrong: true, risky: true, check: true, fault: 'x' };   // the overlap: Check and Limit both catch it
  SEQ[5] = { risky: true };
  SEQ[7] = { wrong: true, test: true, fault: 't' };
  SEQ[8] = { wrong: true, fault: 'n' };
  SEQ[13] = { wrong: true, risky: true, fault: 'r' };
  SEQ[14] = { checkFalse: true };
  SEQ[16] = { wrong: true, fault: 'n' };
  SEQ[18] = { wrong: true, fault: 'n' };
  SEQ[19] = { risky: true };

  /* ---------- the rule: pure given (sw, st); used for the drawing, the table and the tests ---------- */
  function answer(q, sw, st) {
    if (sw.limit && q.risky) return 'limit';
    var wrong = q.wrong && !(sw.test && q.test) && !(q.fault && st.fixed.indexOf(q.fault) >= 0);
    if (!wrong) {
      if (sw.check && q.checkFalse) return 'held-false';
      if (q.wrong) return sw.test && q.test ? 'fixed-test' : 'fixed-stop';
      return 'sent';
    }
    if (sw.check && q.check) return 'held';
    return 'harm';
  }
  function fate(q, sw, st) {
    if (!sw.stop) { st.lag = 0; st.suspend = 0; st.causes = []; }
    if (st.suspend > 0) {
      if (--st.suspend === 0) { st.fixed = st.fixed.concat(st.causes); st.causes = []; return 'stopped-last'; }
      return 'stopped';
    }
    if (st.lag > 0) {   // already with the AI when the harm landed: the AI answers it
      st.lag--;
      var g = answer(q, sw, st);
      if (g === 'harm') st.causes.push(q.fault);
      if (st.lag === 0) st.suspend = SUSPEND_FOR;
      return g === 'harm' ? 'harm-lag' : g + '-lag';
    }
    var f = answer(q, sw, st);
    if (f === 'harm' && sw.stop) { st.causes.push(q.fault); st.lag = LAG; return 'harm-arm'; }
    return f;
  }
  function newState() { return { lag: 0, suspend: 0, causes: [], fixed: [] }; }
  function kind(f) { return f.replace(/-(lag|arm)$/, ''); }   // 'harm-arm' -> 'harm', 'sent-lag' -> 'sent'
  function isHarm(f) { return kind(f) === 'harm'; }
  function toPeople(f) { return /^(limit|stopped|stopped-last|held|held-false)$/.test(kind(f)); }
  function run(sw) { var st = newState(); return SEQ.map(function (q) { return fate(q, sw, st); }); }
  function simulate(sw) {
    var r = { harm: 0, people: 0 };
    run(sw).forEach(function (f) { if (isHarm(f)) r.harm++; if (toPeople(f)) r.people++; });
    return r;
  }
  var BASE = run({});
  var api = { SEQ: SEQ, fate: fate, run: run, simulate: simulate, isHarm: isHarm, toPeople: toPeople, kind: kind, LAG: LAG, SUSPEND_FOR: SUSPEND_FOR };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }   // node tests
  window.SoundingsToy = api;

  var OV = window.OperatingView, NS = 'http://www.w3.org/2000/svg';
  var svg = document.getElementById('nx-svg');
  if (!OV || !svg) return;

  /* ---------- the drawing ---------- */
  function el(name, attrs, parent, text) {
    var n = document.createElementNS(NS, name);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (text !== undefined) n.textContent = text;
    (parent || svg).appendChild(n);
    return n;
  }
  var Y = 100, LANE = 214, FORK = 110, DOOR = 150, AI_OUT = 270, GATE = 340, ZONE = 470;
  var base = el('g', { 'class': 'nx-base' });
  el('line', { x1: 24, y1: Y, x2: ZONE, y2: Y, 'class': 'nx-flow' }, base);
  el('line', { x1: FORK, y1: LANE, x2: ZONE, y2: LANE, 'class': 'nx-flow nx-flow-people' }, base);
  el('line', { x1: FORK, y1: Y, x2: FORK, y2: LANE, 'class': 'nx-drop nx-drop-fork' }, base);
  el('line', { x1: DOOR, y1: Y, x2: DOOR, y2: LANE, 'class': 'nx-drop nx-drop-stop' }, base);
  el('line', { x1: GATE, y1: Y, x2: GATE, y2: LANE, 'class': 'nx-drop nx-drop-gate' }, base);
  el('text', { x: 24, y: Y + 28, 'class': 'nx-lbl' }, base, 'Questions');

  var forkG = el('g', { 'class': 'nx-safe', 'data-safe': 'limit' }, base);
  el('path', { d: 'M' + FORK + ' ' + (Y - 10) + ' l10 10 l-10 10 l-10 -10 z', 'class': 'nx-node' }, forkG);
  el('text', { x: FORK, y: Y - 20, 'class': 'nx-lbl nx-mid' }, forkG, 'Limit');
  var gateG = el('g', { 'class': 'nx-safe', 'data-safe': 'check' }, base);
  el('rect', { x: GATE - 3, y: Y - 20, width: 6, height: 40, rx: 2, 'class': 'nx-node' }, gateG);
  el('text', { x: GATE, y: Y - 30, 'class': 'nx-lbl nx-mid' }, gateG, 'Check');
  var testG = el('g', { 'class': 'nx-safe', 'data-safe': 'test' }, base);
  el('text', { x: 215, y: Y - 38, 'class': 'nx-lbl nx-mid' }, testG, 'Tested');
  var stopG = el('g', { 'class': 'nx-safe', 'data-safe': 'stop' }, base);
  el('text', { x: 222, y: Y + 46, 'class': 'nx-lbl nx-mid' }, stopG, 'Can be stopped');

  el('rect', { x: ZONE, y: 52, width: 240, height: 92, rx: 6, 'class': 'nx-zone' }, base);
  el('text', { x: ZONE + 12, y: 70, 'class': 'nx-lbl nx-lbl-zone' }, base, 'Customers');
  el('rect', { x: ZONE, y: 164, width: 240, height: 88, rx: 6, 'class': 'nx-zone' }, base);
  el('text', { x: ZONE + 12, y: 182, 'class': 'nx-lbl nx-lbl-zone' }, base, 'People');
  var harmCount = el('text', { x: ZONE + 228, y: 70, 'class': 'nx-count nx-end' }, base, '');
  var peopleCount = el('text', { x: ZONE + 228, y: 182, 'class': 'nx-count nx-end' }, base, '');

  var tokens = el('g', { 'class': 'nx-tokens' });
  var top = el('g', { 'class': 'nx-top' });
  el('rect', { x: 160, y: Y - 28, width: 110, height: 56, rx: 6, 'class': 'nx-ai-box' }, top);
  el('text', { x: 215, y: Y + 8, 'class': 'nx-ai-name nx-mid' }, top, 'AI');
  var stamp = el('g', { 'class': 'nx-stamp' }, top);
  el('rect', { x: 166, y: Y - 13, width: 98, height: 26, rx: 2 }, stamp);
  el('text', { x: 215, y: Y + 5, 'class': 'nx-mid' }, stamp, 'Suspended');
  var tagTest = el('text', { x: 215, y: Y - 54, 'class': 'nx-tag nx-mid' }, top, 'fault fixed by testing');
  var tagStop = el('text', { x: 215, y: Y - 54, 'class': 'nx-tag nx-mid' }, top, 'repaired during the stop');

  /* ---------- state ---------- */
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var sw = { test: false, check: false, limit: false, stop: false };
  var round, running = false, clock = 0, last = null, history = [], roundNo = 0;
  var live = document.getElementById('nx-live'), doLine = document.getElementById('nx-do');
  var playBtn = document.getElementById('nx-play'), stepBtn = document.getElementById('nx-step');
  var againBtn = document.getElementById('nx-again'), roundsBox = document.getElementById('nx-rounds');

  var NAMES = { T: 'Test', C: 'Check', L: 'Limit', S: 'Stop' };
  function mixKey() { return (sw.test ? 'T' : '') + (sw.check ? 'C' : '') + (sw.limit ? 'L' : '') + (sw.stop ? 'S' : ''); }
  function mixWords(key) { return key ? key.split('').map(function (c) { return NAMES[c]; }).join(', ') + ' on' : 'no safeguards'; }
  function newRound() {
    while (tokens.firstChild) tokens.removeChild(tokens.firstChild);
    round = { next: 0, spawnAt: clock + 300, st: newState(), flying: [], harm: 0, ppl: 0, done: false, said: {},
      armsPending: 0, firstMix: null, changedAt: null, out: [], overlap: false, holdUntil: 0 };
    setCounts(); svg.classList.remove('is-suspended');
    againBtn.hidden = true; againBtn.classList.remove('is-ready');
  }
  function setCounts() {
    harmCount.textContent = round.harm ? round.harm + ' harmed' : '';
    peopleCount.textContent = round.ppl ? round.ppl + ' answered by people' : '';
  }
  function say(t) { live.textContent = t; }
  function sayOnce(key, t) {
    if (round.said[key] || tour) return;   // during the guided round, its captions own the line
    if (clock < round.holdUntil && key !== 'stopped') return;   // let the overlap line be read; this one may come later
    round.said[key] = true; say(t);
  }
  function slot(zone, i) { return [ZONE + 22 + (i % 10) * 22, (zone === 'c' ? 96 : 206) + Math.floor(i / 10) * 26]; }

  function spawn() {
    var i = round.next++, key = mixKey();
    if (i === 0) round.firstMix = key;
    else if (key !== round.firstMix && round.changedAt === null) round.changedAt = i + 1;
    var f = fate(SEQ[i], sw, round.st), k = kind(f), S = [24, Y], c = slot('c', i), p = slot('p', i), pts, gate = -1;
    if (k === 'sent' || k === 'fixed-test' || k === 'fixed-stop' || k === 'harm')
      pts = [[S, 'q'], [[AI_OUT, Y], k === 'harm' ? 'wrong' : 'sent'], [c, k === 'harm' ? 'harm-ai' : 'sent']];
    else if (k === 'held' || k === 'held-false')
      pts = [[S, 'q'], [[AI_OUT, Y], k === 'held' ? 'wrong' : 'sent'], [[GATE, Y], 'held'], [[GATE, LANE], 'held'], [p, 'person']];
    else if (k === 'limit')
      pts = [[S, 'q'], [[FORK, Y], 'q'], [[FORK, LANE], 'waiting'], [p, 'person']];
    else {   // stopped: approach the AI's door, wait there until the harm that stopped it has landed
      pts = [[S, 'q'], [[DOOR - 16, Y], 'q'], [[DOOR, Y], 'waiting'], [[DOOR, LANE], 'waiting'], [p, 'person']];
      gate = 1;
    }
    var g = el('g', { 'class': 'nx-token' }, tokens);
    var t = { g: g, pts: pts, seg: 0, d: 0, kind: null, f: f, k: k, i: i, gate: gate, arms: f === 'harm-arm', lag: /-lag$/.test(f), checkOn: sw.check };   // switches apply from the next question
    if (t.arms) round.armsPending++;
    draw(t, 'q'); move(t, S[0], S[1]);
    round.flying.push(t);
  }
  function draw(t, mark) {
    if (t.kind === mark) return;
    t.kind = mark;
    while (t.g.firstChild) t.g.removeChild(t.g.firstChild);
    if (mark === 'q') el('circle', { cx: 0, cy: 0, r: 3.5, 'class': 'nx-q' }, t.g);
    else OV.mark(t.g, mark, 0, 0, mark === 'harm-ai' ? 7 : 6);
  }
  function move(t, x, y) { t.g.setAttribute('transform', 'translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ')'); }

  function reached(t, k) {   // token t has arrived at waypoint k
    draw(t, t.pts[k][1]);
    var at = t.pts[k][0];
    if (at[0] === AI_OUT && t.k === 'fixed-test') { flash(tagTest); sayOnce('fixed-test', 'Testing caught a fault you knew to look for. A new fault will still get through.'); }
    if (at[0] === AI_OUT && t.k === 'fixed-stop') { flash(tagStop); sayOnce('fixed-stop', 'The fault behind the stop was repaired while people answered, so the AI got this one right. Real repairs can take far longer.'); }
    if (at[0] === AI_OUT && t.lag) {
      if (t.k === 'harm') sayOnce('lag', 'A second wrong answer was already with the AI before the first harm was seen. Nobody can stop what is already under way.');
      else sayOnce('lag', 'This question was already with the AI when the harm was seen, so the AI answered it.');
    }
    if (at[0] === GATE && at[1] === Y) {
      if (t.k === 'held') sayOnce('held', 'The check held a wrong answer. A person answers instead.');
      else sayOnce('held-false', 'The check also held a right answer: a false alarm costs a person\u2019s time.');
    }
    if (t.k === 'limit' && at[0] === FORK && at[1] === Y && t.checkOn && SEQ[t.i].check)
    { round.overlap = true;
      sayOnce('overlap', 'Limit sent this risky question to a person, but the check would have caught it too. Safeguards overlap, so their gains do not simply add up.');
      if (!reduce) round.holdUntil = clock + 3500; }
    else if (t.k === 'limit' && at[0] === FORK && at[1] === Y)
      sayOnce('limit' + (SEQ[t.i].wrong ? 'w' : 'r'), SEQ[t.i].wrong ? 'A risky question the AI would have got wrong went to a person.' : 'A risky question went to a person, though the AI would have got it right.');
    if (at[0] === DOOR && at[1] === Y && /^stopped/.test(t.k)) sayOnce('stopcost', 'While the AI is stopped, every question waits for a person, right or wrong.');
    if (t.k === 'stopped-last' && at[0] === DOOR && at[1] === LANE && round.armsPending === 0) svg.classList.remove('is-suspended');
    if (k === t.pts.length - 1) land(t);
  }
  function land(t) {
    if (t.k === 'harm') {
      round.harm++;
      if (t.arms) {
        round.armsPending--;
        if (sw.stop) svg.classList.add('is-suspended');
        sayOnce('stopped', 'A wrong answer reached a customer. Only now can the AI be stopped: people take the next questions.');
      } else if (!t.lag) sayOnce('harm', 'A wrong answer reached a customer.');
    }
    if (toPeople(t.f)) round.ppl++;
    round.out[t.i] = t.k === 'harm' ? 'h' : toPeople(t.f) ? 'p' : 'a';
    setCounts();
  }
  function finish(t) {   // jump to the end (reduced motion, or Step)
    for (var k = t.seg + 1; k < t.pts.length; k++) reached(t, k);
    var e = t.pts[t.pts.length - 1][0]; move(t, e[0], e[1]); t.seg = t.pts.length - 1; t.done = true;
  }
  function advance(t, dist) {
    while (dist > 0 && t.seg < t.pts.length - 1) {
      if (t.seg === t.gate && round.armsPending > 0) { dist = 0; break; }   // nobody stops the AI before the harm lands
      var a = t.pts[t.seg][0], b = t.pts[t.seg + 1][0];
      var len = Math.hypot(b[0] - a[0], b[1] - a[1]), left = len - t.d;
      if (dist < left) { t.d += dist; dist = 0; }
      else { dist -= left; t.seg++; t.d = 0; reached(t, t.seg); }
    }
    var p = t.pts[t.seg][0];
    if (t.seg < t.pts.length - 1) {
      var q = t.pts[t.seg + 1][0], L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, r = t.d / L;
      move(t, p[0] + (q[0] - p[0]) * r, p[1] + (q[1] - p[1]) * r);
    } else { move(t, p[0], p[1]); t.done = true; }
  }

  function verdict() {
    var mixed = round.changedAt !== null, key = round.firstMix;
    var head = 'Round over: ' + round.harm + ' harmed, ' + round.ppl + ' answered by people. ';
    var tail = mixed
      ? 'Mixed round: you changed safeguards at question ' + round.changedAt + '. Run it again to see one mix from the start.'
      : key === 'TCLS'
        ? 'A fault nobody tested for still got through once; the stop bought time to repair it.'
        : key === '' ? 'Now switch a safeguard on, then run it again.' : 'Change the mix and run it again.';
    var lap = round.overlap && !mixed ? 'Check and Limit overlapped on question 4: together they saved less than apart. ' : '';
    say(head + lap + tail);
    if (key !== '' || mixed) {   // the no-safeguards round is pinned already
      history.unshift({ key: mixed ? null : key, harm: round.harm, ppl: round.ppl, out: round.out.slice() });
      if (history.length > KEEP_ROUNDS) history.pop();
    }
    renderRounds();
    var hadFocus = document.activeElement === playBtn || document.activeElement === stepBtn;
    againBtn.hidden = false; playBtn.hidden = true; stepBtn.hidden = true;
    if (hadFocus) againBtn.focus();
    doLine.textContent = 'Change the safeguards, then press Run again.';
    if (tour) tourRoundOver();
  }

  /* past rounds: each a 20-place miniature of the customers (top) and people (bottom), the baseline pinned first */
  function mini(out) {
    var s = document.createElementNS(NS, 'svg');
    s.setAttribute('viewBox', '0 0 90 18'); s.setAttribute('class', 'nx-mini'); s.setAttribute('aria-hidden', 'true');
    for (var j = 0; j < N; j++) {
      var o = out[j], col = j % 10, row = Math.floor(j / 10);
      var x = col * 9 + 1, y = row * 9 + 1;
      if (o === 'h') el('rect', { x: x, y: y, width: 7, height: 7, rx: 1, 'class': 'nx-cell is-harm' }, s);
      else el('circle', { cx: x + 3.5, cy: y + 3.5, r: o === 'p' ? 3.3 : 2, 'class': 'nx-cell ' + (o === 'p' ? 'is-person' : 'is-ai') }, s);
    }
    return s;
  }
  function entry(label, h, pinned) {
    var li = document.createElement('li');
    if (pinned) li.className = 'is-base';
    var lab = document.createElement('span'); lab.className = 'nx-rlab'; lab.textContent = label;
    var res = document.createElement('span'); res.className = 'nx-res';
    res.textContent = h.harm + ' harmed \u00b7 ' + h.ppl + ' to people';
    li.appendChild(lab); li.appendChild(mini(h.out)); li.appendChild(res);
    return li;
  }
  var baseRow = (function () {
    var r = simulate({});
    return { harm: r.harm, ppl: r.people, out: BASE.map(function (f) { return isHarm(f) ? 'h' : toPeople(f) ? 'p' : 'a'; }) };
  })();
  function renderRounds() {
    var list = roundsBox.querySelector('ol');
    while (list.firstChild) list.removeChild(list.firstChild);
    list.appendChild(entry('No safeguards', baseRow, true));
    history.forEach(function (h, n) {
      var li = entry(h.key === null ? 'Mixed' : h.key.split('').map(function (c) { return NAMES[c]; }).join(' + '), h, false);
      if (n === 0) li.classList.add('is-latest');
      list.appendChild(li);
    });
    roundsBox.hidden = false;
  }

  function endCheck() {
    if (!round.done && round.next >= N && round.flying.every(function (t) { return t.done; })) { round.done = true; verdict(); }
  }
  function tick(now) {
    var dt = last === null ? 0 : Math.min(now - last, 60);
    last = now;
    if (running && !round.done) {
      clock += dt;
      if (round.next < N && clock >= round.spawnAt) { spawn(); round.spawnAt = clock + SPAWN_MS / pace; }
      round.flying.forEach(function (t) { if (!t.done) advance(t, SPEED * pace * dt / 1000); });
      endCheck();
    }
    requestAnimationFrame(tick);
  }
  function step() {
    if (round.done) return;
    round.flying.forEach(function (t) { if (!t.done) finish(t); });
    if (round.next < N) {
      spawn();
      var t = round.flying[round.flying.length - 1];
      if (t.arms && round.next < N) {   // in real time the next question is already with the AI when this harm lands
        spawn(); var u = round.flying[round.flying.length - 1];
        finish(t); finish(u);   // the harm lands, then the AI's answer to the question it already had
      } else finish(t);
    }
    endCheck();
  }
  function startRound() {
    newRound(); roundNo++;
    if (!reduce) { playBtn.hidden = false; setRunning(true); } else if (!tour) { stepBtn.hidden = false; step(); }
  }
  function runAgain() {
    var hadFocus = document.activeElement === againBtn;
    endTour(false);
    startRound();
    say('Round ' + (roundNo + 1) + ': ' + mixWords(mixKey()) + '.');
    doLine.textContent = 'Watch where the wrong answers go.';
    if (hadFocus) (reduce ? stepBtn : playBtn).focus();
  }

  /* ---------- "Show me": a guided round for a first-time visitor (owner, 2026-12-19) ----------
     Six rounds of the same rule and drawing, faster: none, each safeguard alone, then all four. One caption each.
     Any switch, Pause, Step or Run again hands control back. Reduced motion: each round is shown whole and the
     visitor presses Next. */
  var TOUR = [
    { key: '', text: 'No safeguards: every wrong answer goes straight to a customer.' },
    { key: 'T', text: 'Test it first: the fault you knew to look for is fixed before launch. A new fault still gets through.' },
    { key: 'C', text: 'Check each answer: it holds some wrong answers, and one right one, a false alarm that costs a person\u2019s time.' },
    { key: 'L', text: 'Limit what it may do: risky questions go to a person, right or wrong.' },
    { key: 'S', text: 'Stop it fast: the AI can be stopped only after harm lands. People cover while the fault is repaired.' },
    { key: 'TCLS', text: 'All four: Check and Limit overlap on question 4, so the gains do not simply add up, and a fault nobody tested for still gets through once.' },
  ];
  var tour = null, pace = 1, tourBtn = document.getElementById('nx-tour');
  function setSwitches(key) {
    document.querySelectorAll('.nx-sw').forEach(function (b) {
      var k = b.getAttribute('data-sw'), on = key.indexOf(k[0].toUpperCase()) >= 0;
      sw[k] = on; b.setAttribute('aria-pressed', String(on)); svg.classList.toggle('sw-' + k, on);
    });
    svg.classList.remove('is-suspended');
  }
  function tourStep() {
    tour.i++;
    if (tour.i >= TOUR.length) { endTour(true); return; }
    var s = TOUR[tour.i];
    setSwitches(s.key);
    doLine.textContent = 'Guided round ' + (tour.i + 1) + ' of ' + TOUR.length + ': ' + mixWords(s.key) + '.';
    say(s.text);
    startRound();
    if (reduce) { while (!round.done) step(); }
  }
  function tourRoundOver() {
    var s = TOUR[tour.i];
    say(s.text + ' Result: ' + round.harm + ' harmed, ' + round.ppl + ' answered by people.');
    againBtn.hidden = true;
    var more = tour.i + 1 < TOUR.length;
    doLine.textContent = 'Guided round ' + (tour.i + 1) + ' of ' + TOUR.length + (more ? (reduce ? ': press Next.' : ': the next starts shortly.') : ': that was the last.');
    if (reduce) { tourBtn.textContent = tour.i + 1 < TOUR.length ? 'Next' : 'Finish'; }
    else tour.timer = setTimeout(tourStep, more ? 3200 : 4500);
  }
  function startTour() {
    endTour(false);
    tour = { i: -1, timer: null }; pace = reduce ? 1 : 2.5;
    tourBtn.textContent = reduce ? 'Next' : 'Stop the tour';
    tourStep();
  }
  function endTour(finished) {
    if (!tour) return;
    clearTimeout(tour.timer); tour = null; pace = 1;
    tourBtn.textContent = 'Show me';
    if (finished) {
      doLine.textContent = 'Your turn: change the safeguards, then press Run again.';
      say('That was the guided round. All four are still on: switch some off and press Run again.');
      againBtn.hidden = false;
    }
  }
  tourBtn.addEventListener('click', function () {
    if (!tour) startTour();
    else if (reduce) tourStep();
    else { endTour(false); setRunning(false); doLine.textContent = 'Tour stopped. Change the safeguards, or press Play.'; }
  });

  function flash(n) { n.classList.remove('is-on'); void n.getBBox(); n.classList.add('is-on'); }

  /* ---------- controls ---------- */
  document.querySelectorAll('.nx-sw').forEach(function (b) {
    b.addEventListener('click', function () {
      endTour(false);   // the visitor takes over; the round carries on at normal pace
      var k = b.getAttribute('data-sw');
      sw[k] = !sw[k];
      b.setAttribute('aria-pressed', String(sw[k]));
      svg.classList.toggle('sw-' + k, sw[k]);
      if (k === 'stop' && !sw.stop) {   // a stop switched off mid-flight: nothing waits for a harm to land
        svg.classList.remove('is-suspended');
        if (round) {   // and the rule forgets the pending stop at once (repairs already made stay made)
          round.armsPending = 0; round.flying.forEach(function (t) { t.arms = false; });
          round.st.lag = 0; round.st.suspend = 0; round.st.causes = [];
        }
      }
      if (round.done) {   // build the next mix at leisure; nothing restarts until Run again
        doLine.textContent = 'Next round: ' + mixWords(mixKey()) + '. Press Run again.';
        againBtn.classList.add('is-ready');
      } else doLine.textContent = round.next === 0 ? 'Applies to this round.' : 'Applies from the next question.';
    });
  });
  function setRunning(on) {
    running = on;
    playBtn.textContent = on ? 'Pause' : 'Play';
    stepBtn.hidden = on;
  }
  playBtn.addEventListener('click', function () { endTour(false); setRunning(!running); });
  stepBtn.addEventListener('click', function () { endTour(false); step(); });
  againBtn.addEventListener('click', runAgain);

  var all = simulate({ test: true, check: true, limit: true, stop: true });
  if (reduce) {   // no movement and no timed questions: the visitor steps
    advance = function (t) { finish(t); };
    stepBtn.hidden = false;
    say('Press Step to send the next question. Switch a safeguard on first, or after.');
  } else {
    playBtn.hidden = false; setRunning(true);
    say('In this invented round, ' + baseRow.harm + ' of ' + N + ' questions end in harm with no safeguards. With all four, ' + all.harm + ' still does, and people answer ' + all.people + '.');
  }

  newRound();
  requestAnimationFrame(tick);
})();
