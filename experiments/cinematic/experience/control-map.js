/*
 * The recurring control map and the evaluation cards (INT-2026-11-30-001). Presentation only:
 * every word comes from control-model.js; nothing here computes an outcome.
 *
 * A compartment's lamp is lit once the visitor has reached a chapter that explores that group.
 * Lit means explored. It says nothing about whether any control works, whether the system is
 * safe, or whether authority is granted. Nothing is stored: a fresh visit starts unlit.
 * The groups are drawn side by side with no arrows and no numbers: they are not a sequence.
 */
(function () {
  'use strict';
  var CM = window.ControlModel;
  if (!CM) return;
  var NS = 'http://www.w3.org/2000/svg';
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function sv(tag, attrs, text) { var e = document.createElementNS(NS, tag); for (var k in attrs) e.setAttribute(k, attrs[k]); if (text != null) e.textContent = text; return e; }
  var explored = {};

  /* ------------------------------------------------------------ geometry */
  var X0 = 100, X1 = 1070, W = (X1 - X0) / 6, TOP = 184, BOT = 342;
  var HULL = 'M60 172 H1080 L1150 158 C1136 250 1104 312 1058 352 H132 C96 332 70 272 60 172 Z';

  function draw(host, mode) {
    var chapter = (host.closest('[data-chapter]') || { getAttribute: function () { return ''; } }).getAttribute('data-chapter');
    var focus = mode === 'mini' && CM.CHAPTERS[chapter] ? CM.CHAPTERS[chapter] : null;
    var fig = el('figure', 'cmap cmap-' + mode);
    var svg = sv('svg', { viewBox: '0 0 1200 ' + (mode === 'mini' ? 370 : 380), role: 'group', 'aria-label': 'The control map: six groups of controls in the hull, authority on the bridge at the centre. Use the arrow keys to move between them; Enter opens one.' });
    var defs = sv('defs', {}); var cp = sv('clipPath', { id: 'hull-clip-' + mode + '-' + chapter }); cp.appendChild(sv('path', { d: HULL })); defs.appendChild(cp); svg.appendChild(defs);
    var gid = 'sea-' + mode + '-' + chapter, lg = sv('linearGradient', { id: gid });
    // Classes, not a style attribute: the site's CSP (style-src 'self') blocks style attributes (INT-2026-12-13-001).
    [[0, 'sea-stop-clear'], [.18, 'sea-stop-half'], [.82, 'sea-stop-half'], [1, 'sea-stop-clear']].forEach(function (s) { lg.appendChild(sv('stop', { offset: s[0], class: s[1] })); });
    defs.appendChild(lg);
    svg.appendChild(sv('rect', { x: 0, y: 300, width: 1200, height: 70, fill: 'url(#' + gid + ')', class: 'sea' }));
    svg.appendChild(sv('line', { x1: 20, y1: 300, x2: 1180, y2: 300, class: 'waterline' }));
    svg.appendChild(sv('path', { d: HULL, class: 'hull' }));
    var inner = sv('g', { 'clip-path': 'url(#hull-clip-' + mode + '-' + chapter + ')' }); svg.appendChild(inner);

    CM.GROUPS.forEach(function (g, i) {
      var x = X0 + i * W, cx = x + W / 2;
      var on = focus ? focus.groups.indexOf(g.id) >= 0 : false;
      var comp = sv('g', { class: 'comp' + (focus ? (on ? ' focus' : ' dim') : ''), 'data-group': g.id, tabindex: i === 0 ? 0 : -1, role: 'button', 'aria-label': g.name + (on ? ', explored in this part' : '') + '. Open its card.' });
      comp.appendChild(sv('rect', { x: x + 3, y: TOP, width: W - 6, height: BOT - TOP, class: 'room' }));
      comp.appendChild(sv('circle', { cx: cx, cy: TOP + 20, r: 8, class: 'lamp' }));
      var lines = g.lines || [g.name], ny = lines.length > 1 ? 238 : 252;
      lines.forEach(function (t, k) { comp.appendChild(sv('text', { x: cx, y: ny + k * 28, class: 'name' }, t)); });
      wrap(g.sre, 15).forEach(function (t, k) { comp.appendChild(sv('text', { x: cx, y: 290 + k * 17, class: 'sre' }, t)); });
      if (mode === 'desk') pins(comp, g.id, cx, 330);
      inner.appendChild(comp);
    });
    for (var b = 1; b < 6; b++) inner.appendChild(sv('line', { x1: X0 + b * W, y1: TOP - 6, x2: X0 + b * W, y2: 370, class: 'bulkhead' }));
    svg.appendChild(sv('line', { x1: 60, y1: 172, x2: 1150, y2: 172, class: 'deck' }));

    var aOn = focus && focus.authority;
    var br = sv('g', { class: 'comp bridge' + (focus ? (aOn ? ' focus' : ' dim') : ''), 'data-group': 'authority', tabindex: -1, role: 'button', 'aria-label': 'Authority, at the centre: the decision the six groups serve. Open its card.' });
    br.appendChild(sv('path', { d: 'M500 172 V70 H700 V172 Z', class: 'room' }));
    br.appendChild(sv('rect', { x: 512, y: 82, width: 176, height: 18, class: 'windows' }));
    br.appendChild(sv('circle', { cx: 600, cy: 56, r: 8, class: 'lamp' }));
    br.appendChild(sv('text', { x: 600, y: 134, class: 'name' }, 'Authority'));
    br.appendChild(sv('text', { x: 600, y: 160, class: 'sre' }, 'the decision the six serve'));
    if (mode === 'desk') pins(br, 'authority', 600, 91, true);
    svg.insertBefore(br, inner.nextSibling);
    fig.appendChild(svg);

    var chips = el('ul', 'cmap-chips'); chips.setAttribute('aria-label', 'The control map as a list');
    [CM.AUTHORITY].concat(CM.GROUPS).forEach(function (g) {
      var li = el('li'), btn = el('button', 'chip' + (g.id === 'authority' ? ' centre' : ''), g.id === 'authority' ? 'Authority · at the centre' : g.name); btn.type = 'button'; btn.setAttribute('data-group', g.id);
      if (focus && (g.id === 'authority' ? aOn : focus.groups.indexOf(g.id) >= 0)) btn.classList.add('focus');
      btn.tabIndex = g.id === 'authority' ? 0 : -1;
      li.appendChild(btn); chips.appendChild(li);
    });
    fig.appendChild(chips);
    if (mode === 'mini' && focus && focus.adds) {
      var adds = el('figcaption', 'adds');
      adds.appendChild(el('span', 'plaque', 'Toward the answer'));
      adds.appendChild(el('span', 'line', focus.adds));
      adds.appendChild(el('span', 'sreline', 'SRE: ' + focus.sre));
      fig.appendChild(adds);
    }
    if (mode !== 'mini') {
      var cap = el('figcaption', 'quiet');
      cap.textContent = mode === 'desk'
        ? 'Filled pins: controls the fund desk\'s teaching model actually runs. Hollow pins: named for illustration, not simulated there. A lit lamp means you have explored that idea here, nothing more.'
        : 'Not a sequence: these controls work side by side, all through a system\'s life. A lit lamp means you have explored that idea in this piece. It says nothing about whether a control works.';
      fig.appendChild(cap);
    }
    fig.addEventListener('click', function (e) { var t = e.target.closest('[data-group]'); if (t) open(t.getAttribute('data-group'), mode === 'desk', t); });
    fig.addEventListener('keydown', function (e) {
      var t = e.target.closest('[data-group]'); if (!t) return;
      if (t.tagName.toLowerCase() === 'g' && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); open(t.getAttribute('data-group'), mode === 'desk', t); return; }
      var step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key], set = Array.prototype.slice.call(t.parentNode.closest('svg, ul').querySelectorAll('[data-group]'));
      if (!step && e.key !== 'Home' && e.key !== 'End') return;
      e.preventDefault();
      var i = set.indexOf(t), j = e.key === 'Home' ? 0 : e.key === 'End' ? set.length - 1 : (i + step + set.length) % set.length;
      set.forEach(function (n, k) { n.setAttribute('tabindex', k === j ? '0' : '-1'); }); set[j].focus();
    });
    host.appendChild(fig);
  }

  function wrap(t, n) {   // at most two lines of about n characters, split at a space
    if (t.length <= n) return [t];
    var w = t.split(' '), a = '', i = 0;
    while (i < w.length && (a + ' ' + w[i]).trim().length <= Math.max(n, t.length / 2 + 2)) { a = (a + ' ' + w[i]).trim(); i++; }
    return [a, w.slice(i).join(' ')];
  }
  function pins(parent, gid, cx, y, small) {
    var items = CM.FUND_DESK.filter(function (i) { return i.group === gid; }), gap = 22, x = cx - (items.length - 1) * gap / 2;
    items.forEach(function (it, k) { parent.appendChild(sv('circle', { cx: x + k * gap, cy: y, r: small ? 6 : 7, class: 'pin ' + it.status })); });
  }

  function paint() {
    $$('.cmap [data-group]').forEach(function (n) { n.classList.toggle('lit', !!explored[n.getAttribute('data-group')]); });
  }

  /* ------------------------------------------------------------ the card */
  var card = el('div', 'cmap-card'); card.setAttribute('role', 'dialog'); card.setAttribute('aria-modal', 'false'); card.setAttribute('aria-labelledby', 'cmap-card-h'); card.hidden = true;
  document.body.appendChild(card);
  var opener = null;
  function section(dl, term, body) { dl.appendChild(el('dt', 'plaque', term)); var dd = el('dd'); if (typeof body === 'string') dd.textContent = body; else dd.appendChild(body); dl.appendChild(dd); }
  function list(items) { var ul = el('ul'); items.forEach(function (t) { if (typeof t === 'string') ul.appendChild(el('li', '', t)); else ul.appendChild(t); }); return ul; }
  function open(id, withDesk, from) {
    var g = CM.group(id); if (!g) return;
    opener = from || null; card.innerHTML = '';
    if (opener && opener.parentNode) { Array.prototype.forEach.call(opener.parentNode.closest('svg, ul').querySelectorAll('[data-group]'), function (n) { n.setAttribute('tabindex', n === opener ? '0' : '-1'); }); }
    var close = el('button', 'ghostbtn cmap-close', 'Close'); close.type = 'button'; close.addEventListener('click', shut);
    var h = el('h3', '', g.name); h.id = 'cmap-card-h'; h.tabIndex = -1;
    card.appendChild(close); card.appendChild(h);
    card.appendChild(el('p', 'plaque', id === 'authority' ? 'At the centre. Not a seventh control' : 'Reliability engineering: ' + g.sre));
    var dl = el('dl');
    if (id === 'authority') {
      section(dl, 'The question', g.question);
      section(dl, 'What it is', g.aim);
      section(dl, 'What each group contributes', list(g.roles.map(function (r) { var li = el('li'); li.appendChild(el('b', '', r.group + '. ')); li.appendChild(document.createTextNode(r.role)); return li; })));
      section(dl, 'Who decides', g.decision);
    } else {
      section(dl, 'What it is for', g.aim);
      section(dl, 'Real controls, for example', list(g.examples));
      section(dl, 'What it does not guarantee', g.notGuarantee);
      section(dl, 'Its part in the authority decision', g.authority);
    }
    if (withDesk) {
      var items = CM.FUND_DESK.filter(function (i) { return i.group === id; });
      section(dl, 'At the fund desk', list(items.map(function (i) { var li = el('li', 'desk-' + i.status); li.appendChild(el('span', 'tag', i.status === 'modelled' ? 'In the teaching model' : 'Not simulated here')); li.appendChild(document.createTextNode(' ' + i.text)); return li; })));
    }
    var where = Object.keys(CM.CHAPTERS).filter(function (c) { var ch = CM.CHAPTERS[c]; return c !== 'onward' && c !== 'crossing' && (id === 'authority' ? ch.authority : ch.groups.indexOf(id) >= 0); });
    if (where.length) {
      var p = el('p', 'quiet'); p.appendChild(document.createTextNode('Where you meet it here: '));
      where.forEach(function (c, k) { var sec = document.getElementById(c); var a = el('a', '', sec ? (sec.querySelector('h1,h2') || {}).textContent : c); a.href = '#' + c; a.addEventListener('click', shut); p.appendChild(a); if (k < where.length - 1) p.appendChild(document.createTextNode(' · ')); });
      dl.appendChild(p);
    }
    card.appendChild(dl);
    card.hidden = false; h.focus();
  }
  function shut() { card.hidden = true; if (opener && opener.focus) opener.focus(); opener = null; }
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !card.hidden) shut(); });

  /* ------------------------------------------------------------ the evaluation cards */
  $$('[data-evals]').forEach(function (host) {
    var name = function (gid) { return CM.group(gid).name; };
    // The term's first visible use on the journey (owner decision A2; review C-04), from the shared model, not retyped.
    var first = CM.TERMS.evals.first;
    host.appendChild(el('p', 'lede evals-intro', first.charAt(0).toUpperCase() + first.slice(1) + ' test how well the AI does the job: offline before release, online on live work, and regression after any change. Runtime verification is different: a check on one answer before it goes out, not an eval of the model.'));
    var row = el('div', 'evals');
    CM.EVALUATIONS.forEach(function (e) {
      var a = el('article', 'eval'); a.setAttribute('data-eval', e.id);
      a.appendChild(el('p', 'plaque', e.when));
      a.appendChild(el('h3', '', e.name));
      var tags = el('p', 'groups'); e.groups.forEach(function (g) { tags.appendChild(el('span', 'gtag', name(g))); }); tags.appendChild(el('span', 'gtag sre', 'SRE: ' + e.sre)); a.appendChild(tags);
      a.appendChild(el('p', 'ask', e.question));
      var dl = el('dl');
      section(dl, 'Does not guarantee', e.notGuarantee);
      a.appendChild(dl);
      var more = el('details', 'more'); more.appendChild(el('summary', '', 'The evidence it gives, and its part in authority'));
      more.appendChild(el('p', '', e.evidence)); more.appendChild(el('p', '', e.authority)); a.appendChild(more);
      var f = el('div', 'fault'); f.hidden = true;
      f.appendChild(el('span', 'tag ' + (e.fault.modelled ? 'modelled' : 'conceptual'), e.fault.modelled ? 'In the teaching model' : 'Not simulated here'));
      f.appendChild(el('p', '', e.fault.says)); a.appendChild(f);
      row.appendChild(a);
    });
    var bar = el('div', 'eval-follow');
    var btn = el('button', 'brass', 'Follow one fault through all four'); btn.type = 'button'; btn.setAttribute('aria-pressed', 'false'); btn.setAttribute('data-testid', 'eval-follow');
    var story = el('p', 'quiet'); story.hidden = true; story.textContent = CM.EVAL_FAULT.name + '. ' + CM.EVAL_FAULT.plain;
    btn.addEventListener('click', function () {
      var on = btn.getAttribute('aria-pressed') !== 'true'; btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      btn.textContent = on ? 'Hide the fault' : 'Follow one fault through all four';
      story.hidden = !on; $$('.fault', row).forEach(function (n) { n.hidden = !on; });
    });
    bar.appendChild(btn); bar.appendChild(story);
    host.appendChild(row); host.appendChild(bar);
  });

  /* ------------------------------------------------------------ progressive delivery, oversight, analogy limits */
  var gname = function (gid) { return CM.group(gid).name; };
  $$('[data-delivery]').forEach(function (host) {
    var ol = el('ol', 'delivery');
    CM.DELIVERY.forEach(function (d) {
      var li = el('li'); li.appendChild(el('b', '', d.name));
      var tags = el('span', 'groups'); d.groups.forEach(function (g) { tags.appendChild(el('span', 'gtag' + (g === 'authority' ? ' centre' : ''), g === 'authority' ? 'Authority decision' : gname(g))); }); li.appendChild(tags);
      li.appendChild(el('span', 'txt', d.text)); ol.appendChild(li);
    });
    host.appendChild(ol);
  });
  $$('[data-oversight]').forEach(function (host) {
    var row = el('div', 'oversight');
    var PICS = {
      in: '<line x1="40" y1="40" x2="262" y2="40"/><rect x="10" y="25" width="50" height="30" rx="3"/><rect x="140" y="20" width="60" height="40" rx="20" class="p"/><rect x="262" y="25" width="74" height="30" rx="3"/><text x="35" y="45">AI</text><text x="170" y="45">Person</text><text x="299" y="45">Customer</text>',
      on: '<line x1="40" y1="60" x2="262" y2="60"/><line x1="170" y1="30" x2="170" y2="55" class="dash"/><rect x="10" y="45" width="50" height="30" rx="3"/><rect x="140" y="2" width="60" height="30" rx="15" class="p"/><rect x="262" y="45" width="74" height="30" rx="3"/><text x="35" y="65">AI</text><text x="170" y="22">Person</text><text x="299" y="65">Customer</text><text x="210" y="45" class="s">can pause</text>',
      bounded: '<rect x="80" y="8" width="180" height="56" rx="4" class="bound"/><line x1="60" y1="36" x2="262" y2="36"/><line x1="160" y1="64" x2="160" y2="82" class="dash"/><rect x="10" y="21" width="50" height="30" rx="3"/><rect x="262" y="21" width="74" height="30" rx="3"/><rect x="130" y="78" width="60" height="24" rx="12" class="p"/><text x="35" y="41">AI</text><text x="299" y="41">Customer</text><text x="160" y="94">Person</text><text x="170" y="22" class="s">inside the limits</text>'
    };
    CM.OVERSIGHT.forEach(function (o) {
      var a = el('article', 'ov'); a.setAttribute('data-ov', o.id);
      a.appendChild(el('h3', '', o.name));
      var pic = document.createElementNS(NS, 'svg'); pic.setAttribute('viewBox', '0 0 340 106'); pic.setAttribute('aria-hidden', 'true'); pic.innerHTML = PICS[o.id]; a.appendChild(pic);
      a.appendChild(el('p', '', o.text));
      var more = el('details', 'more'); more.appendChild(el('summary', '', 'Assurance, capacity, delay, intervention'));
      var dl = el('dl'); o.rows.forEach(function (r) { section(dl, r[0], r[1]); }); more.appendChild(dl); a.appendChild(more);
      row.appendChild(a);
    });
    host.appendChild(row);
  });
  $$('[data-limits]').forEach(function (host) {
    var d = el('details', 'more limits'); d.appendChild(el('summary', '', 'Where the analogy breaks'));
    var ul = el('ul'); CM.LIMITS.forEach(function (t) { ul.appendChild(el('li', '', t)); }); d.appendChild(ul); host.appendChild(d);
  });

  /* ------------------------------------------------------------ the maps, and what has been explored */
  $$('[data-map]').forEach(function (host) { draw(host, host.getAttribute('data-map')); });
  var secs = $$('section[data-chapter]'), queued = false;
  function mark() {
    queued = false; var mid = window.innerHeight * 0.4, changed = false;
    secs.forEach(function (s) {
      var ch = CM.CHAPTERS[s.getAttribute('data-chapter')];
      if (!ch || s.getBoundingClientRect().top > mid || s.getAttribute('data-chapter') === 'onward') return;
      ch.groups.forEach(function (g) { if (!explored[g]) { explored[g] = true; changed = true; } });
      // The bridge's lamp is never lit: a lit authority lamp would read as authority granted.
    });
    if (changed) paint();
  }
  window.addEventListener('scroll', function () { if (!queued) { queued = true; requestAnimationFrame(mark); } }, { passive: true });
  mark();
}());
