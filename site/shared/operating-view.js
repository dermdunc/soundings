/*
 * Soundings: the operating view. One drawing of the invented firm's fund information assistant, shared by
 * Explore and Play (and drawn after the set Watch v7 moves through). It draws structure only: pages add their own
 * marks into the groups it returns. No figures live here.
 *
 * Two modes (refined plan 3.1, Codex F6):
 *   architecture  every place is drawn as a concern where it acts; dotted lines are evidence informing the permit.
 *                 Places are not a pipeline: the six groups act side by side, all through the system's life.
 *   scenario      only what is present and acting in the current scenario is drawn at full strength.
 * The advice wall is structure, drawn in both modes: it is not one of the optional safeguards.
 *
 * OperatingView.draw(svg, opts) -> { marks, overlay, place(id) }
 *   opts.mode       'architecture' | 'scenario'
 *   opts.permit     { state: 'neutral'|'in_force'|'suspended'|'restricted', word: 'In force'... }  word printed on the card
 *   opts.active     { verify, observe, contain, oversee, evaluate, constrain }  booleans; inactive places are drawn faint
 *   opts.lit        a place id to light (the current place), or null
 *   opts.links      true: each place is a link to its Explore page, named for screen readers
 *   opts.title      the drawing's accessible name; opts.desc its description (pages must not put hidden facts here)
 * Pure DOM, no timers. Styles are classes in /shared/et.css (the site's CSP forbids inline style).
 */
(function (root) {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  function el(name, attrs, parent, text) {
    var n = document.createElementNS(NS, name);
    for (var k in attrs) if (attrs[k] !== undefined && attrs[k] !== null) n.setAttribute(k, attrs[k]);
    if (text !== undefined) n.textContent = text;
    if (parent) parent.appendChild(n);
    return n;
  }
  function lines(g, x, y, arr, cls, lh) { arr.forEach(function (t, i) { el('text', { x: x, y: y + i * (lh || 16), 'class': cls }, g, t); }); }

  // Where each place sits, its label lines, and the link it opens. Geometry is illustrative, not a process order.
  var PLACES = {
    evaluate: { name: 'Evaluate', role: 'Test bench', href: '/explore/evaluate/' },
    constrain: { name: 'Constrain', role: 'Bounded scope', href: '/explore/constrain/', later: true },
    verify: { name: 'Verify', role: 'The check', href: '/explore/verify/', later: true },
    oversee: { name: 'Oversee', role: 'Console', href: '/explore/oversee/', later: true },
    observe: { name: 'Observe', role: 'Signals and record', href: '/explore/observe/', later: true },
    contain: { name: 'Contain & recover', role: 'Switch to people', href: '/explore/contain/', later: true },
    authority: { name: 'Authority', role: 'The permit', href: '/explore/authority/' }
  };

  function draw(svg, opts) {
    opts = opts || {};
    var active = opts.active || {}, mode = opts.mode || 'architecture';
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    svg.setAttribute('viewBox', '0 0 1000 540');
    svg.setAttribute('class', 'ov ov-' + mode + (opts.lit ? ' ov-has-lit' : ''));
    svg.setAttribute('role', 'group');
    var tid = (svg.id || 'ov') + '-t', did = (svg.id || 'ov') + '-d';
    el('title', { id: tid }, svg, opts.title || 'The operating view');
    el('desc', { id: did }, svg, opts.desc || '');
    svg.setAttribute('aria-labelledby', tid);
    svg.setAttribute('aria-describedby', did);

    var defs = el('defs', {}, svg), pat = el('pattern', { id: (svg.id || 'ov') + '-hatch', width: 4, height: 4, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(45)' }, defs);
    el('path', { d: 'M0 0 V4', 'class': 'ov-hatch-line' }, pat);
    var base = el('g', { 'class': 'ov-base', 'aria-hidden': 'true' }, svg);
    // lanes
    el('path', { d: 'M20 270 H975', 'class': 'ov-lane' }, base);
    el('path', { d: 'M965 263 L978 270 L965 277', 'class': 'ov-lane ov-head' }, base);
    el('path', { d: 'M20 470 H975', 'class': 'ov-lane ov-people' }, base);
    el('path', { d: 'M965 463 L978 470 L965 477', 'class': 'ov-lane ov-people ov-head' }, base);
    lines(base, 22, 246, ['CUSTOMERS’', 'QUESTIONS'], 'ov-plaque');
    el('text', { x: 975, y: 252, 'class': 'ov-plaque', 'text-anchor': 'end' }, base, 'CUSTOMERS');
    el('text', { x: 22, y: 496, 'class': 'ov-plaque ov-people-ink' }, base, 'PEOPLE ANSWER');
    // the advice wall: structure, not a switch
    el('rect', { x: 146, y: 222, width: 8, height: 96, 'class': 'ov-wall' }, base);
    el('path', { d: 'M150 270 C 112 290, 112 330, 112 462', 'class': 'ov-route ov-people' }, base);
    el('path', { d: 'M106 452 L112 465 L118 452', 'class': 'ov-route ov-people ov-head' }, base);
    el('text', { x: 150, y: 212, 'class': 'ov-note', 'text-anchor': 'middle' }, base, 'Wall, no door');
    lines(base, 30, 352, ['Personal advice:', 'to a person, always'], 'ov-note', 15);
    // evidence lines to the permit (architecture: what informs the decision)
    var ev = el('g', { 'class': 'ov-evidence' }, base);
    el('path', { d: 'M210 75 H418', 'class': 'ov-dot' }, ev);
    el('path', { d: 'M592 75 H848', 'class': 'ov-dot' }, ev);
    el('path', { d: 'M505 126 V200', 'class': 'ov-dot' }, ev);
    el('path', { d: 'M700 155 C 640 150, 600 130, 592 110', 'class': 'ov-dot' }, ev);

    var places = el('g', { 'class': 'ov-places' }, svg), refs = {};
    function place(id, build) {
      var p = PLACES[id], on = active[id] !== false;
      // INT-2026-12-13-001 (owner O6): places not built yet are drawn but never linked.
      var wrap = opts.links && !p.later ? el('a', { href: p.href, 'class': 'ov-place', 'data-place': id, 'aria-label': p.name + ': ' + p.role }, places) : el('g', { 'class': 'ov-place', 'data-place': id }, places);
      var cls = (on ? ' ov-on' : ' ov-off') + (opts.lit === id ? ' ov-lit' : '');
      wrap.setAttribute('class', 'ov-place' + cls + (p.later ? ' ov-later' : ''));
      var g = el('g', { 'aria-hidden': 'true' }, wrap);
      build(g);
      refs[id] = wrap;
    }
    place('evaluate', function (g) {
      el('rect', { x: 40, y: 34, width: 170, height: 82, rx: 4, 'class': 'ov-box' }, g);
      el('text', { x: 54, y: 54, 'class': 'ov-plaque' }, g, 'TEST BENCH');
      el('text', { x: 54, y: 76, 'class': 'ov-name' }, g, 'Evaluate');
      el('rect', { x: 54, y: 88, width: 40, height: 18, 'class': 'ov-panel' }, g);
      el('rect', { x: 100, y: 88, width: 40, height: 18, 'class': 'ov-panel ov-panel-wrong' }, g);
      el('rect', { x: 146, y: 88, width: 40, height: 18, 'class': 'ov-panel ov-panel-record' }, g);
    });
    place('authority', function (g) {
      var st = (opts.permit && opts.permit.state) || 'neutral';
      el('rect', { x: 420, y: 26, width: 170, height: 100, rx: 4, 'class': 'ov-permit ov-permit-' + st }, g);
      lines(g, 505, 46, ['PERMIT TO ANSWER', 'WITHOUT A PERSON'], 'ov-plaque ov-permit-ink', 13);
      el('text', { x: 505, y: 92, 'class': 'ov-name ov-permit-ink', 'text-anchor': 'middle' }, g, 'Authority');
      el('text', { x: 505, y: 114, 'class': 'ov-note ov-permit-ink', 'text-anchor': 'middle' }, g, (opts.permit && opts.permit.word) || 'the decision the six serve');
      g.querySelectorAll('text').forEach(function (t) { if (!t.getAttribute('text-anchor')) t.setAttribute('text-anchor', 'middle'); });
    });
    place('observe', function (g) {
      el('rect', { x: 850, y: 34, width: 128, height: 82, rx: 4, 'class': 'ov-box' }, g);
      el('text', { x: 864, y: 54, 'class': 'ov-plaque' }, g, 'SIGNALS · RECORD');
      el('text', { x: 864, y: 76, 'class': 'ov-name' }, g, 'Observe');
      [[864, 94, 12], [882, 88, 18], [900, 92, 14]].forEach(function (b) { el('rect', { x: b[0], y: b[1], width: 12, height: b[2], 'class': 'ov-bar' }, g); });
      el('rect', { x: 918, y: 82, width: 12, height: 24, 'class': 'ov-bar ov-bar-new' }, g);
    });
    place('oversee', function (g) {
      el('rect', { x: 700, y: 132, width: 150, height: 52, rx: 4, 'class': 'ov-box' }, g);
      el('circle', { cx: 722, cy: 150, r: 6, 'class': 'ov-person' }, g);
      el('path', { d: 'M712 170 a10 9 0 0 1 20 0 Z', 'class': 'ov-person' }, g);
      el('text', { x: 742, y: 151, 'class': 'ov-plaque' }, g, 'CONSOLE');
      el('text', { x: 742, y: 173, 'class': 'ov-name' }, g, 'Oversee');
    });
    place('constrain', function (g) {
      el('rect', { x: 228, y: 204, width: 256, height: 132, rx: 6, 'class': 'ov-scope' }, g);
      el('text', { x: 242, y: 222, 'class': 'ov-plaque' }, g, 'BOUNDED SCOPE');
      el('rect', { x: 268, y: 242, width: 176, height: 52, rx: 4, 'class': 'ov-ai' }, g);
      lines(g, 356, 263, ['Fund information', 'assistant (the AI)'], 'ov-ai-ink', 17);
      g.lastChild.previousSibling.setAttribute('text-anchor', 'middle'); g.lastChild.setAttribute('text-anchor', 'middle');
      el('text', { x: 242, y: 324, 'class': 'ov-name' }, g, 'Constrain');
    });
    place('verify', function (g) {
      el('text', { x: 573, y: 214, 'class': 'ov-plaque', 'text-anchor': 'middle' }, g, 'CHECK');
      el('text', { x: 573, y: 234, 'class': 'ov-name', 'text-anchor': 'middle' }, g, 'Verify');
      el('rect', { x: 560, y: 244, width: 26, height: 54, rx: 3, 'class': 'ov-check' }, g);
    });
    place('contain', function (g) {
      el('path', { d: 'M640 270 V462', 'class': 'ov-route ov-switch' }, g);
      el('circle', { cx: 640, cy: 404, r: 12, 'class': 'ov-dial' }, g);
      el('path', { d: 'M640 404 L648 396', 'class': 'ov-dial-hand' }, g);
      el('text', { x: 660, y: 400, 'class': 'ov-plaque' }, g, 'SWITCH TO PEOPLE');
      el('text', { x: 660, y: 422, 'class': 'ov-name' }, g, 'Contain & recover');
    });

    var marks = el('g', { 'class': 'ov-marks', 'aria-hidden': 'true' }, svg);
    var overlay = el('g', { 'class': 'ov-overlay', 'aria-hidden': 'true' }, svg);
    return { marks: marks, overlay: overlay, place: function (id) { return refs[id]; }, el: el };
  }

  /* A mark is one request. Shapes carry meaning, never colour alone (owner decision D5):
       sent      filled circle (sent by the AI)          person   filled person-blue circle (a person answered or will)
       held      open ring (held, no answer yet)         wrong    a cross (an incorrect AI answer, sent, no harm)
       harm      a square. Two separate things, never one read from the other (owner, checkpoint-1 correction):
                 severity, the fill: solid for full harm, hatched for lesser (hatched never means harmless, and never
                 means it was put right); reversibility, a square red frame: harm that cannot be undone. Full harm
                 without a frame could have been undone. (Not a round ring: rings mean held or outside.) Kind names: harm[-lesser][-irreversible][-ai]; -ai adds the cross (the harm came
                 from an incorrect AI answer; without it, from a person's answer). Use harmKind(outcome, case).
       Owner decision, 2026-12-13 (Release Decision 01, item 4): across every experience the cross means incorrect AI
       output, and only that; harm and harm that cannot be undone have their own shapes and words.
       waiting   open person-blue square (waiting for a person)            boundary  a bar (stopped at the wall)
       outside   a circle with a gap ring (sent by the AI outside the permit: a breach of scope, not shown as harm) */
  function mark(g, kind, x, y, r) {
    r = r || 5;
    var m = document.createElementNS(NS, 'g'); m.setAttribute('class', 'ov-mk ov-mk-' + kind); g.appendChild(m);
    if (kind === 'sent' || kind === 'person') el('circle', { cx: x, cy: y, r: r }, m);
    else if (kind === 'held') el('circle', { cx: x, cy: y, r: r - 1 }, m);
    else if (kind === 'wrong') cross(m, x, y, r, 'ov-x');
    else if (/^harm(-lesser)?(-irreversible)?(-ai)?$/.test(kind)) {
      var svgId = (g.ownerSVGElement && g.ownerSVGElement.id) || 'ov', full = !/-lesser/.test(kind);
      if (/-irreversible/.test(kind)) el('rect', { x: x - r - 3, y: y - r - 3, width: 2 * r + 6, height: 2 * r + 6, rx: 0.5, 'class': 'ov-harm-ring' }, m);
      el('rect', { x: x - r, y: y - r, width: 2 * r, height: 2 * r, rx: 1, 'class': full ? 'ov-harm-solid' : 'ov-harm-hatch', fill: full ? null : 'url(#' + svgId + '-hatch)' }, m);
      if (/-ai$/.test(kind)) cross(m, x, y, r, 'ov-cross');
    }
    else if (kind === 'waiting') el('rect', { x: x - r + 1, y: y - r + 1, width: 2 * r - 2, height: 2 * r - 2 }, m);
    else if (kind === 'boundary') el('rect', { x: x - 1.5, y: y - r - 1, width: 3, height: 2 * r + 2 }, m);
    else if (kind === 'outside') { el('circle', { cx: x, cy: y, r: r }, m); el('circle', { cx: x, cy: y, r: r + 3, 'class': 'ov-ring' }, m); }
    return m;
  }

  /* The harm mark for one case: severity from the model's outcome, reversibility from the case itself. */
  function harmKind(outcome, c) {
    return 'harm' + (outcome.harm === 'lesser' ? '-lesser' : '') + (c && c.undoable === false ? '-irreversible' : '') + (outcome.answeredBy === 'ai' ? '-ai' : '');
  }

  /* The cross: incorrect AI output, the only thing it means. */
  function cross(m, x, y, r, cls) {
    el('path', { d: 'M' + (x - r + 1) + ' ' + (y - r + 1) + ' L' + (x + r - 1) + ' ' + (y + r - 1) + ' M' + (x + r - 1) + ' ' + (y - r + 1) + ' L' + (x - r + 1) + ' ' + (y + r - 1), 'class': cls }, m);
  }

  /* Lay out n marks of one kind in a grid from (x, y), `cols` per row. */
  function grid(g, kind, n, x, y, cols, gap) {
    gap = gap || 12; cols = cols || 20;
    for (var i = 0; i < n; i++) mark(g, kind, x + (i % cols) * gap, y + Math.floor(i / cols) * gap);
  }

  /* Where answers go, drawn over the lanes. spec: { ai: bool, people: 'all'|'new'|'several'|false, fault: bool }
     ai      tested-fund questions flow from the wall through the AI to customers
     people  'all': every route swings down the switch to people; 'new': only questions naming the new fund do;
             'several': the new fund and questions naming more than one fund do
     fault   the actual routing differs from the configured rule: drawn dashed, only when the record shows it */
  function routes(v, spec) {
    var o = v.overlay;
    if (spec.ai) el('path', { d: 'M156 268 H968', 'class': 'ov-flow ov-flow-ai' }, o);
    if (spec.people === 'all') el('path', { d: 'M156 272 H636 V466 H968', 'class': 'ov-flow ov-flow-person' }, o);
    else if (spec.people) {
      el('path', { d: 'M484 300 C 560 300, 636 320, 636 360 V466 H968', 'class': 'ov-flow ov-flow-person' }, o);
      el('text', { x: 652, y: 356, 'class': 'ov-label ov-label-person' }, o, spec.people === 'new' ? 'Configured rule: naming the new fund, to a person' : 'Configured rule: new fund or 2+ funds, to a person');
    }
    if (spec.fault) {
      el('path', { d: 'M484 258 C 540 236, 600 230, 700 236 H968', 'class': 'ov-flow ov-flow-fault' }, o);
      el('text', { x: 700, y: 226, 'class': 'ov-label ov-label-held' }, o, 'Observed: new fund and a tested fund, to the AI');
    }
  }

  /* How each place serves the permit (Authority's page). Short labels; the full lines are the control model's. */
  var SERVES = [
    ['evaluate', 'M210 92 C 300 110, 380 100, 420 90', 'evidence for the grant', 236, 124],
    ['observe', 'M850 92 C 760 110, 660 100, 592 90', 'evidence it still fits', 680, 120],
    ['constrain', 'M450 204 C 452 170, 470 150, 480 128', 'sets its bounds', 372, 168],
    ['verify', 'M573 204 C 573 170, 560 150, 548 128', 'informs one case', 590, 190],
    ['oversee', 'M700 150 C 650 150, 610 130, 592 118', 'can prompt a review', 622, 196],
    ['contain', 'M640 392 C 700 300, 640 160, 590 122', 'can suspend', 676, 300]
  ];
  function serves(v) {
    SERVES.forEach(function (s) {
      el('path', { d: s[1], 'class': 'ov-serve' }, v.overlay);
      el('text', { x: s[3], y: s[4], 'class': 'ov-label ov-label-serve' }, v.overlay, s[2]);
    });
  }

  root.OperatingView = { draw: draw, mark: mark, harmKind: harmKind, grid: grid, routes: routes, serves: serves, PLACES: PLACES };
}(typeof self !== 'undefined' ? self : this));
