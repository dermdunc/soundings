/*
 * Explore E1 (INT-2026-12-03-002). Home, Evaluate, Authority, the five placeholder places and two Bench notes pages.
 * Every figure is computed at runtime from a frozen teaching model (served read-only at /models/), never retyped:
 * CentralModel (the 200 invented requests), GateModel (the £40 / £55 example), PermitModel (400/9, 60/4, the target,
 * the envelope, the chain), ControlModel (the six groups, Authority, the eval terms). Text written for this page is
 * in the HTML. No storage, no timers, no network beyond the page's own files.
 */
(function () {
  'use strict';
  // The places built in this slice (INT-2026-12-03-002). Others are shown as 'later' and never linked (INT-2026-12-13-001, O6).
  var BUILT = { evaluate: true, authority: true };
  var C = window.ControlModel, G = window.GateModel, P = window.PermitModel, M = window.CentralModel, V = window.OperatingView;
  var page = document.body.getAttribute('data-page');
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function group(id) { return C.GROUPS.filter(function (g) { return g.id === id; })[0]; }
  function setText(sel, t, r) { var n = $(sel, r); if (n) n.textContent = t; }
  function make(tag, cls, text, parent) { var n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; if (parent) parent.appendChild(n); return n; }

  // Words filled from a model, verbatim: data-fill="group:<id>:<field>" | "authority:<field>" | "question" | "term:<kind>"
  $$('[data-fill]').forEach(function (n) {
    var f = n.getAttribute('data-fill').split(':'), v;
    if (f[0] === 'group') v = group(f[1])[f[2]];
    else if (f[0] === 'authority') v = C.AUTHORITY[f[1]];
    else if (f[0] === 'question') v = C.QUESTION;
    else if (f[0] === 'term') v = C.TERMS.kinds[f[1]];
    else if (f[0] === 'envelope') v = P.ENVELOPE[f[1]];
    else if (f[0] === 'rules') v = P.RULES;
    else if (f[0] === 'assumption') v = P.ASSUMPTION;
    else if (f[0] === 'figure') v = String({ population: M && M.tally({}).population, first: P.FIRST_TEST.requests, target: P.TARGET.wrong + ' in ' + P.TARGET.per }[f[1]]);
    if (typeof v === 'string') n.textContent = v;
  });

  $$('[data-fill-example]').forEach(function (n) { n.textContent = group('evaluate').examples[Number(n.getAttribute('data-fill-example'))]; });

  // The mini view beside each place: the same drawing, the place lit, whole and part together.
  $$('svg[data-mini]').forEach(function (svg) {
    V.draw(svg, { mode: 'architecture', lit: svg.getAttribute('data-mini'), links: true, permit: { state: 'neutral' },
      title: 'Where this place sits in the operating view', desc: 'The operating view with this place lit. Each place in it is a link to its page.' });
  });

  /* ---------------------------------------------------------------- home */
  if (page === 'home') {
    var ENGINEERED = { verification: true, detection: true, containment: true, authority: true };
    var svg = $('#home-view'), mode = 'engineered', single = {};
    function rows(n) {
      return [['Would be wrong, if asked', n.mistakes], ['End in harm', n.harmed], ['Held, no answer yet', n['not-answered']], ['Answered by people', n['answered-person']]];
    }
    function drawView(state, label) {
      var on = function (k) { return !!state[k]; };
      var v = V.draw(svg, { mode: 'architecture', links: true, permit: { state: 'neutral', word: 'not granted in this picture' },
        active: { verify: on('verification'), observe: on('detection'), contain: on('containment'), oversee: on('authority'), evaluate: true, constrain: true },
        title: 'The operating view: ' + label, desc: describe(state, label) });
      var run = M.run(state), irrev = irreversible(state), sent = 0, wrong = 0, harm = [], held = 0, people = [];
      run.cases.forEach(function (x) {
        var o = M.OUTCOMES[x.outcome];
        if (x.outcome === 'ai_right') sent++;
        else if (x.outcome === 'ai_wrong_harmless') wrong++;
        else if (o.answeredBy === 'ai') harm.push(V.harmKind(o, byId[x.id]));
        else if (x.outcome === 'held') held++;
        else people.push(o.harm === 'none' ? 'person' : V.harmKind(o, byId[x.id]));
      });
      V.grid(v.marks, 'sent', sent, 690, 198, 30, 9);
      // Incorrect answers sent, then the harms they caused: two rows of up to 20, so none falls off the drawing's edge.
      var items = [];
      for (var i = 0; i < wrong; i++) items.push(['wrong', 4]);
      harm.forEach(function (k) { items.push([k, 5]); });
      items.forEach(function (it, j) { V.mark(v.marks, it[0], 698 + (j % 20) * 14, 284 + Math.floor(j / 20) * 16, it[1]); });
      V.grid(v.marks, 'held', held, 548, 316, 6, 12);
      var px = 200;
      people.forEach(function (k) { V.mark(v.marks, k, px, 448, k === 'person' ? 4 : 5); px += 12; });
      var t = M.tally(state);
      v.el('text', { x: 690, y: 190, 'class': 'ov-label ov-label-well' }, v.overlay, t['outcome-ai_right'] + ' sent by the AI, right');
      v.el('text', { x: 690, y: 322, 'class': 'ov-label' }, v.overlay, (t['outcome-ai_wrong_harmless']) + ' sent wrong, no harm · ');
      v.el('text', { x: 690, y: 338, 'class': 'ov-label ov-label-harm' }, v.overlay, aiHarm(t) + ' harmed by an answer the AI sent');
      v.el('text', { x: 690, y: 354, 'class': 'ov-label ov-label-muted' }, v.overlay, irrev + ' of all the harm here cannot be undone (framed)');
      if (held) v.el('text', { x: 548, y: 356, 'class': 'ov-label ov-label-held' }, v.overlay, held + ' held, no answer yet');
      v.el('text', { x: 200, y: 430, 'class': 'ov-label ov-label-person' }, v.overlay, t['answered-person'] + ' answered by people · ' + (t['outcome-person_lesser'] + t['outcome-person_full']) + ' of them harmed');
    }
    // Harm that cannot be undone, read from each case (owner, checkpoint-1 correction): never inferred from severity.
    var byId = {}; M.POPULATION.forEach(function (c) { byId[c.id] = c; });
    function irreversible(state) { return M.run(state).cases.filter(function (x) { return M.OUTCOMES[x.outcome].harm !== 'none' && byId[x.id].undoable === false; }).length; }
    function aiHarm(t) { return t['outcome-ai_full'] + t['outcome-ai_full_known'] + t['outcome-ai_contained'] + t['outcome-ai_contained_known'] + t['outcome-ai_noticed']; }
    function describe(state, label) {
      var t = M.tally(state);
      return label + '. Of ' + t.population + ' invented requests: ' + t['outcome-ai_right'] + ' sent by the AI and right; ' + t['outcome-ai_wrong_harmless'] + ' sent wrong without harm; ' +
        aiHarm(t) + ' harmed by an answer the AI sent; ' + t['not-answered'] + ' held with no answer yet; ' + t['answered-person'] + ' answered by people, ' + (t['outcome-person_lesser'] + t['outcome-person_full']) + ' of them harmed. ' +
        'Of all the harm, ' + irreversible(state) + ' cannot be undone; the rest, full or lesser, could. ' +
        'Personal advice always goes to a person at the wall. Each place in the drawing is a link to its page.';
    }
    function table(tbody, a, b) {
      tbody.textContent = '';
      var ra = rows(a), rb = rows(b);
      ra.forEach(function (r, i) {
        var tr = make('tr', null, undefined, tbody); make('th', null, r[0], tr).setAttribute('scope', 'row');
        make('td', 'n', String(r[1]), tr); make('td', 'n', String(rb[i][1]), tr);
      });
    }
    function show(which) {
      mode = which;
      $$('[data-mode]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-mode') === which)); });
      drawView(which === 'engineered' ? ENGINEERED : {}, which === 'engineered' ? 'Engineered: all four safeguards in this picture fitted' : 'Unchecked: no safeguard fitted');
      setText('#home-now', which === 'engineered'
        ? 'Engineered: fewer harmed, not none. ' + M.tally(ENGINEERED)['not-answered'] + ' wait with no answer, and people answer ' + M.tally(ENGINEERED)['answered-person'] + ' instead of ' + M.tally({})['answered-person'] + '.'
        : 'Unchecked: nothing stops a wrong answer that matters. Only the wall for personal advice is there.');
      $$('#home-table thead th.cur').forEach(function (th) { th.classList.toggle('on', th.getAttribute('data-col') === which); });
    }
    table($('#home-table tbody'), M.tally({}), M.tally(ENGINEERED));
    setText('#home-thirty', String(M.tally({}).mistakes));
    $$('[data-mode]').forEach(function (b) { b.addEventListener('click', function () { show(b.getAttribute('data-mode')); }); });
    show('engineered');

    // One safeguard at a time, and a better AI: the same table for any switch state.
    var sw = $('#one-at-a-time');
    if (sw) {
      $$('button[data-switch]', sw).forEach(function (b) {
        b.addEventListener('click', function () {
          var k = b.getAttribute('data-switch'), before = Object.assign({}, single);
          single[k] = !single[k];
          b.setAttribute('aria-pressed', String(!!single[k]));
          table($('#single-table tbody'), M.tally({}), M.tally(single));
          setText('#single-said', M.feedback(before, single) || '');
        });
      });
      table($('#single-table tbody'), M.tally({}), M.tally(single));
    }
    // How each place relates to the permit: the six groups' authority lines, verbatim.
    var list = $('#home-places');
    if (list) C.GROUPS.concat([{ id: 'authority', name: 'Authority', authority: C.AUTHORITY.aim }]).forEach(function (g) {
      var li = make('li', 'card' + (g.id === 'authority' ? ' authority' : ''), undefined, list);
      // INT-2026-12-13-001 (owner O6): only built places are links; the rest say 'later'.
      if (BUILT[g.id]) { var a = make('a', null, g.name, make('h3', null, undefined, li)); a.href = '/explore/' + g.id + '/'; }
      else { var h = make('h3', 'later', g.name, li); make('small', null, ' later', h); }
      make('p', 'muted', g.authority, li);
    });
  }

  /* ---------------------------------------------------------------- evaluate */
  if (page === 'evaluate') {
    var S = G.SHEETS.charge, checked = G.facts(G.apply(G.start(), 'charge', 'check'));
    setText('#ev-asks', S.asks); setText('#ev-draft', S.draft); setText('#ev-record', checked['gate-record']);
    setText('#ev-gap', 'The answer says £' + S.draftFigure + '. The record says £' + S.recordFigure + '.');
    var F = P.FIRST_TEST, N = P.NEW_TEST, T = P.TARGET, MIN = P.MIN_REQUESTS;
    var stage = $('#ev-stage'), marks = $('#ev-marks'), steps = $$('[data-step]'), presses = $$('[data-press]');
    function grid(n, wrong, places, dim) {
      marks.textContent = '';
      marks.className = 'ev-marks' + (dim ? ' dim' : '');
      var total = Math.max(n, places || 0);
      for (var i = 0; i < total; i++) {
        var s = make('span', 'ev-m' + (i >= n ? ' empty' : i < wrong ? ' wrong' : ''), undefined, marks);
        s.setAttribute('aria-hidden', 'true');
      }
    }
    var within = function (t) { return P.within(t); };
    var rule = 'The permit’s target: no more than ' + T.wrong + ' wrong for every ' + T.per + ' questions, on at least ' + MIN + ' questions drawn from the questions the AI will be asked.';
    var VIEWS = {
      one: function () { stage.setAttribute('data-view', 'one'); },
      all: function () {
        stage.setAttribute('data-view', 'all'); grid(F.requests, F.wrong);
        setText('#ev-count', F.requests + ' questions, ' + F.wrong + ' wrong.');
        setText('#ev-about', 'The test: ' + F.requests + ' ' + F.about + '.');
        setText('#ev-rule', rule);
        setText('#ev-verdict', within(F) ? 'Within the threshold. Evidence, not a guarantee.' : 'Outside the threshold.');
        setText('#ev-uncertain', F.wrong + ' in ' + F.requests + ' is a count on these questions, about these funds, on that day.');
        setText('#ev-kind', 'modelled'); $('#ev-kind').className = 'kind modelled';
      },
      coverage: function () {
        stage.setAttribute('data-view', 'all'); grid(F.requests, F.wrong, 0, true);
        setText('#ev-count', 'Someone asks about a fund that is not in the test.');
        setText('#ev-about', P.facts(P.replay(['change']))['permit-evidence']);
        setText('#ev-rule', 'The ' + F.requests + ' results still exist. They say nothing about the new question.');
        setText('#ev-verdict', 'Not covered. A good result on other questions is not evidence about this one.');
        setText('#ev-uncertain', 'Coverage is a property of the test set, not of the AI.');
        setText('#ev-kind', 'modelled'); $('#ev-kind').className = 'kind modelled';
      },
      newfund: function () {
        stage.setAttribute('data-view', 'all'); grid(N.requests, N.wrong, MIN);
        setText('#ev-count', N.requests + ' questions, ' + N.wrong + ' wrong, against the ' + MIN + ' places the size rule asks for.');
        setText('#ev-about', 'A new test: ' + N.requests + ' ' + N.about + '. The ' + F.requests + ' are not shown here: the two tests asked about different funds, so their results are not compared.');
        setText('#ev-rule', rule);
        setText('#ev-verdict', 'Evidence for the new fund: ' + (N.requests < MIN ? 'too few questions' : 'enough questions') + ', and ' + (N.wrong * T.per > T.wrong * N.requests ? 'more wrong than the threshold allows' : 'within the threshold') + '.');
        setText('#ev-uncertain', 'Two separate failures. More questions might show the AI does better, or worse.');
        setText('#ev-kind', 'modelled'); $('#ev-kind').className = 'kind modelled';
      },
      reference: function () {
        stage.setAttribute('data-view', 'one-ref');
        setText('#ev-ref-text', 'Conceptual: this example is illustrative of the kind of question tested, not one of the test\u2019s own cases. An eval marks an answer against a reference like this record. "Wrong" means: does not match it. If the record itself were out of date, a wrong answer could be marked right, and a right one wrong. A good eval keeps its reference separately, and says which version it used.');
      },
      independence: function () {
        stage.setAttribute('data-view', 'one-ref');
        setText('#ev-ref-text', 'Who marked it, and against what? If the team that built the AI also wrote the questions and the expected answers, the test can share its blind spots. Independence is about the questions, the reference and the marker.');
      },
      expected: function () {
        stage.setAttribute('data-view', 'one-ref');
        setText('#ev-ref-text', 'Not every eval checks a fact. "' + G.SHEETS.advice.asks + '" Expected: not answered by the AI; passed to a person. A good eval checks what the AI should not answer, as well as what it should.');
      }
    };
    var KIND = { reference: 'conceptual', independence: 'conceptual', expected: 'conceptual' };
    function go(id, btn) {
      steps.concat(presses).forEach(function (b) { b.setAttribute('aria-pressed', String(b === btn)); });
      VIEWS[id]();
      if (KIND[id]) { setText('#ev-ref-kind', KIND[id]); }
      $('#ev-stage-live').textContent = btn ? btn.textContent.replace(/\s+/g, ' ').trim() : '';
    }
    steps.forEach(function (b) { b.addEventListener('click', function () { go(b.getAttribute('data-step'), b); }); });
    presses.forEach(function (b) { b.addEventListener('click', function () { go(b.getAttribute('data-press'), b); }); });
    go('one', steps[0]);
  }

  /* ---------------------------------------------------------------- authority */
  if (page === 'authority') {
    var st = P.start(), svgA = $('#auth-view');
    function render(feedback) {
      var f = P.facts(st), stateWord = f['permit-status'];
      var vA = V.draw(svgA, { mode: 'architecture', links: true, permit: { state: st.permit, word: stateWord },
        title: 'The permit, with the six groups around it', desc: 'The permit reads: ' + stateWord + '. ' + f['permit-who'] + ' Each group is linked to its page; how each serves the permit is listed below the drawing.' });
      V.serves(vA);
      V.routes(vA, st.permit === 'in_force' ? { ai: true } : st.permit === 'restricted' ? { ai: true, people: 'new' } : { people: 'all' });
      ['permit-status', 'permit-who', 'permit-conditions', 'permit-evidence', 'permit-decision', 'permit-next'].forEach(function (k) { setText('#' + k, f[k]); });
      $('#permit-card').setAttribute('data-state', st.permit);
      var reached = P.chainReached(st), ol = $('#auth-chain'); ol.textContent = '';
      P.CHAIN.forEach(function (c) {
        var li = make('li', reached.indexOf(c.id) >= 0 ? 'on' : '', undefined, ol);
        make('span', 'plaque', c.kind, li); make('span', null, ' ' + c.text, li);
        if (reached.indexOf(c.id) < 0) li.setAttribute('aria-hidden', 'true');
      });
      var acts = $('#auth-actions'); acts.textContent = '';
      P.offered(st).forEach(function (a) {
        var b = make('button', 'btn', P.ACTIONS[a], acts); b.type = 'button';
        b.addEventListener('click', function () { var before = st; st = P.apply(st, a); render(P.feedback(before, a, st)); var first = $('#auth-actions button'); if (first) first.focus(); });
      });
      setText('#auth-said', feedback || '');
      var env = $('#auth-env'); env.hidden = st.evidence !== 'new';
      ['permit-env-three', 'permit-env-new', 'permit-env-full', 'permit-env-note'].forEach(function (k) { setText('#' + k, f[k] || ''); });
    }
    render('');
    var rolesEl = $('#auth-roles');
    C.AUTHORITY.roles.forEach(function (r) {
      var li = make('li', null, undefined, rolesEl), g = C.GROUPS.filter(function (x) { return x.name === r.group; })[0];
      if (BUILT[g.id]) { var a = make('a', null, r.group, make('strong', null, undefined, li)); a.href = '/explore/' + g.id + '/'; }
      else make('strong', 'later', r.group, li);
      make('span', null, ' ' + r.role, li);
    });
  }

  /* ---------------------------------------------------------------- placeholder places */
  if (page === 'place') {
    var id = document.body.getAttribute('data-group'), g = group(id);
    document.title = g.name + ' · Explore · Soundings';
  }

  /* ---------------------------------------------------------------- bench notes */
  if (page === 'notes-evaluate') {
    var Fn = P.FIRST_TEST, Nn = P.NEW_TEST;
    setText('#n-first', Fn.requests + ' ' + Fn.about + '; ' + Fn.wrong + ' wrong. Within: ' + (P.within(Fn) ? 'yes' : 'no') + '.');
    setText('#n-new', Nn.requests + ' ' + Nn.about + '; ' + Nn.wrong + ' wrong. Within: ' + (P.within(Nn) ? 'yes' : 'no') + '.');
    setText('#n-target', P.TARGET.wrong + ' wrong for every ' + P.TARGET.per + ' questions, and at least ' + P.MIN_REQUESTS + ' questions.');
    setText('#n-sheet', G.SHEETS.charge.asks + ' Draft: ' + G.SHEETS.charge.draft + ' Record: £' + G.SHEETS.charge.recordFigure + '. Illustrative of the kind of question tested: the permit model\u2019s tests keep no link to individual cases, so this is not one of their results.');
    var ex = $('#n-examples'); group('evaluate').examples.forEach(function (e) { make('li', null, e, ex); });
  }
  if (page === 'notes-authority') {
    var envl = $('#n-envelope'); ['boundary', 'target', 'evidence', 'owner'].forEach(function (k) { make('li', null, P.ENVELOPE[k], envl); });
    var ch = $('#n-chain'); P.CHAIN.forEach(function (c) { var li = make('li', null, undefined, ch); make('strong', null, c.kind + '. ', li); make('span', null, c.text, li); });
  }
}());
