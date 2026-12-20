/*
 * Play P1: the Authority Room, the fourth fund. Presentation only: every sentence about the state, every route, every
 * fate and every permit line comes from RoomModel (site/play/room-model.js), which composes the frozen PermitModel.
 * While the record is closed this page reads only RoomModel.room(): the route a case took, never its question or
 * whether it was within the permit, in the drawing and in its accessible text alike (Codex F7).
 * No storage, no timers: earlier runs, kept after going back or starting again, live in this page's memory only.
 * Staging (INT-2026-12-14-001): the open record does not say which answer was outside the permit. The player checks
 * the answers the AI sent; only once they have checked one that was outside (or asked to be shown) do the headline,
 * the drawing, the observed routing and the narrowing action say so. Checks are page state, not model state: they
 * change what is shown, never what happens.
 */
(function () {
  'use strict';
  var R = window.RoomModel, P = window.PermitModel, G = window.GateModel, V = window.OperatingView;
  var steps = [], earlier = [];   /* every finished earlier run, oldest first: { steps, from } */
  /* the player's call on each answer the AI sent, this run only: 'within' | 'outside' (judged) or 'shown' (Show me) */
  var checked = {}, caughtBeat = null;
  var ORDER = ['permit', 'decision', 'shift', 'handover'];
  var PH_BAR = { prologue: 'permit', change: 'permit', decision: 'decision', shift: 'shift', handover: 'handover', signed: 'handover' };
  /* revealed: the open record holds an answer outside the permit that the player has judged or been shown.
     caught: one the player judged outside themselves. Only a catch earns "You caught it". */
  function isRevealed(rec) { return !!rec && rec.some(function (x) { return x.fate === 'ai_outside' && checked[x.id]; }); }
  function isCaught(rec) { return !!rec && rec.some(function (x) { return x.fate === 'ai_outside' && checked[x.id] === 'outside'; }); }
  function check(calls, moveTo) {
    var before = isRevealed(R.record(R.replay(steps)));
    Object.keys(calls).forEach(function (id) { checked[id] = calls[id]; });
    var st = R.replay(steps);
    if (!before && isRevealed(R.record(st))) { caughtBeat = st.beat; render(true); } else render(false, moveTo);
  }
  function $(s) { return document.querySelector(s); }
  function make(tag, cls, text, parent) { var n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined && text !== null) n.textContent = text; if (parent) parent.appendChild(n); return n; }
  function list(parent, items, cls) { var ul = make('ul', cls || 'lines', undefined, parent); items.forEach(function (t) { make('li', null, t, ul); }); return ul; }

  /* keep: a selector to focus after the render instead of the title (a handover pick keeps the player's place) */
  function act(a, keep) {
    steps = steps.concat([a]);
    render(true, keep);
  }
  function go(to, from) { earlier = earlier.concat([{ steps: steps.slice(), from: from }]); steps = to; checked = {}; caughtBeat = null; render(true); }

  function drawRoom(st, ph, caught) {
    var room = R.room(st), open = room.recordOpen, reveal = (open && caught) || ph === 'handover' || ph === 'signed';
    var fates = reveal ? R.fates(st) : null, rec = R.record(st);
    var seenOutside = reveal && fates.some(function (f) { return f.fate === 'ai_outside'; });
    /* the key exists only once the record has shown an answer outside the permit: no hidden text before then */
    var key = $('#key-outside');
    if (seenOutside && !key) { key = make('span', 'key', undefined, $('.room-legend')); key.id = 'key-outside'; make('i', 'k k-outside', undefined, key); key.appendChild(document.createTextNode('sent outside the permit (from the record)')); }
    else if (!seenOutside && key) key.remove();
    var permitState = ph === 'prologue' ? 'in_force' : room.permitState;
    var lit = ph === 'shift' ? 'oversee' : ph === 'decision' || ph === 'change' ? 'authority' : null;
    var v = V.draw($('#room-view'), { mode: 'scenario', lit: lit, permit: { state: permitState, word: room.permitWord },
      active: { verify: false, evaluate: ph === 'prologue' || ph === 'change' || ph === 'decision', oversee: ph !== 'prologue', observe: true, contain: true, constrain: true },
      title: 'The Authority Room: the operating view, live',
      desc: describe(st, ph, room, reveal) });
    var r = R.routing(st), cut = st.cutAt !== null, susp = R.permit(st).state === 'suspended';
    if (ph === 'prologue') V.routes(v, { ai: true });
    else if (ph === 'change' || ph === 'decision' || susp) V.routes(v, { people: 'all' });
    else V.routes(v, { ai: true, people: cut ? 'several' : 'new', fault: r.multi_fund === 'ai' && (seenOutside || ph === 'handover' || ph === 'signed') });
    if (ph === 'prologue') { [700, 724, 748].forEach(function (x) { V.mark(v.marks, 'sent', x, 246, 6); }); v.el('text', { x: 690, y: 226, 'class': 'ov-label ov-label-well' }, v.overlay, 'Tested-fund questions, answered by the AI'); counts(null); return; }
    var ai = 0, person = 0, wall = 0;
    room.tokens.forEach(function (t, i) {
      var kind = t.route === 'ai' ? 'sent' : t.route === 'person' ? 'waiting' : 'boundary';
      if (kind === 'sent' && fates && fates[i].fate === 'ai_outside') kind = 'outside';
      var x, y;
      if (t.route === 'ai') { x = 700 + ai * 22; y = 244; ai++; }
      else if (t.route === 'person') { x = 700 + person * 22; y = 448; person++; }
      else { x = 70 + wall * 14; y = 400; wall++; }
      var m = V.mark(v.marks, kind, x, y, 7);
      if (t.beat === st.beat && ph === 'shift') m.setAttribute('class', m.getAttribute('class') + ' ov-new');
    });
    if (ai) v.el('text', { x: 690, y: 300, 'class': 'ov-label ov-label-well' }, v.overlay, ai + ' answered by the AI, sent');
    if (person) v.el('text', { x: 690, y: 494, 'class': 'ov-label ov-label-person' }, v.overlay, person + ' waiting for a person');
    if (wall) v.el('text', { x: 40, y: 426, 'class': 'ov-label' }, v.overlay, 'stopped at the wall');
    counts({ ai: ai, person: person, wall: wall });
  }
  /* the legend carries the counts too: on a phone the drawing's own labels are too small to read and are hidden */
  function counts(c) {
    document.querySelectorAll('.room-legend [data-n]').forEach(function (b) { b.textContent = c ? ' (' + c[b.getAttribute('data-n')] + ')' : ''; });
  }
  function describe(st, ph, room, reveal) {
    var t = room.tokens, n = function (r) { return t.filter(function (x) { return x.route === r; }).length; };
    var s = 'The permit reads ' + room.permitWord + '. ';
    if (ph === 'prologue') return s + 'Questions about the three tested funds go to the AI and out to customers.';
    s += 'So far: ' + n('ai') + ' answered by the AI and sent, ' + n('person') + ' waiting for a person, ' + n('boundary') + ' stopped at the wall. ';
    if (!room.recordOpen && ph === 'shift') s += 'The record is closed: the drawing shows only where each case went.';
    else if (!reveal && ph === 'shift') s += 'The record is open; the drawing marks nothing from it until you have judged what it shows.';
    return s;
  }

  function renderRoomState(st, ph, caught) {
    var room = R.room(st), f = R.facts(st), shown = caught || ph === 'handover' || ph === 'signed';
    var pl = $('#permit-lines'), rl = $('#route-lines'); pl.textContent = ''; rl.textContent = '';
    room.permitLines.forEach(function (l) { make('li', null, l, pl); });
    room.routeLines.forEach(function (l) { make('li', null, l, rl); });
    var ob = $('#observed-box'), ol = $('#observed-lines'); ol.textContent = '';
    ob.hidden = !room.observedLines.length || !shown;
    /* the first line is what the record showed; any later lines are what you then changed */
    if (shown) room.observedLines.forEach(function (l, i) { make('li', i === 0 ? 'fault' : null, l, ol); });
    $('#contradicted').textContent = room.contradicted && shown ? room.contradictedPart : '';
    /* the decision's own assumption, in full, wherever the record contradicts it (intent V2; owner, 2026-12-13) */
    $('#assumption-box').hidden = !(room.contradicted && shown);
    $('#assumption-full').textContent = room.contradicted && shown ? room.contradicted : '';
    var box = $('#permit-said-box');
    box.hidden = !(ph === 'shift' || ph === 'handover' || ph === 'signed');
    $('#permit-said').textContent = f.permitSays['permit-who'];
  }

  function choice(parent, a, f, pressed) {
    var b = make('button', 'btn choice', undefined, parent); b.type = 'button';
    make('strong', null, f.actions[a], b);
    if (f.actionNotes[a]) make('small', null, f.actionNotes[a], b);
    if (pressed !== undefined) b.setAttribute('aria-pressed', String(pressed));
    b.addEventListener('click', function () { act(a); });
    return b;
  }

  function closeup(parent) {
    var c = G.SHEETS.charge, rec = G.facts(G.apply(G.start(), 'charge', 'check'))['gate-record'];
    var d = make('div', 'closeup', undefined, parent);
    [['Example question', c.asks, ''], ['The AI’s answer', c.draft, 'wrong'], ['The record', rec, 'record']].forEach(function (x) {
      var card = make('div', 'card ' + x[2], undefined, d); make('p', 'plaque', x[0], card); make('p', 'big', x[1], card);
    });
    make('p', null, 'Wrong. This example is made up to show the kind of question tested. It is not one of the test’s actual results.', parent);
  }

  function render(moved, keep) {
    var st = R.replay(steps), ph = R.phase(st), f = R.facts(st), body = $('#panel-body'), ch = $('#choices'), after = $('#after');
    var rec = R.record(st), caught = isRevealed(rec), selfCaught = isCaught(rec);
    document.querySelectorAll('.phases li').forEach(function (li) {
      var i = ORDER.indexOf(li.getAttribute('data-ph')), c = ORDER.indexOf(PH_BAR[ph]);
      li.className = i < c ? 'done' : i === c ? 'now' : '';
      if (i === c) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
    });
    $('#job').textContent = f.job;
    drawRoom(st, ph, caught); renderRoomState(st, ph, caught);
    body.textContent = ''; after.textContent = '';
    /* everything generated in the choices goes on every render, signed notes included (judge J1) */
    Array.prototype.slice.call(ch.children).forEach(function (n) { if (n.id !== 'choices-label') n.remove(); });
    var signedNote = null;
    $('#said').textContent = f.said;
    $('#ledger').hidden = !(ph === 'handover' || ph === 'signed');
    ['configuration', 'conduct', 'outcomes', 'authority'].forEach(function (c) { $('#l-' + c).textContent = ''; });
    var kicker = $('#panel-kicker'), title = $('#panel-title');
    $('.panel').setAttribute('data-ph', ph); $('#main').setAttribute('data-ph', ph);
    /* while the open record still has answers to check and nothing is caught, checking is the task: the record leads */
    $('.panel').toggleAttribute('data-checking', ph === 'shift' && !!rec && !!rec.length && (!caught || st.beat === caughtBeat));

    if (ph === 'prologue') {
      kicker.textContent = 'The permit · you are the owner';
      title.textContent = 'The permit, and what it stands on';
      make('p', null, 'Marlow Vane, an invented fund firm, lets its fund information assistant answer customers on its own. That permission is yours to own.', body);
      closeup(body);
      var F = P.FIRST_TEST;
      make('p', 'strong', F.requests + ' questions about the three funds, ' + F.wrong + ' wrong: within the test’s limit. On that evidence the owner put the permit in force.', body);
      make('p', 'muted', 'Untested: anything outside these three funds. Personal advice is never on this permit.', body);
    } else if (ph === 'change') {
      kicker.textContent = 'The permit · the change';
      title.textContent = 'A fourth fund launches. The permit is suspended.';
      var ol = make('ol', 'chain', undefined, body);
      P.CHAIN.slice(0, 3).forEach(function (c) { var li = make('li', 'on', undefined, ol); make('span', 'plaque', c.kind, li); make('span', null, c.text, li); });
      make('p', 'muted', f.permitSays['permit-evidence'], body);
    } else if (ph === 'decision') {
      kicker.textContent = 'The decision · you are the owner';
      title.textContent = 'Restore what the evidence covers, or leave it suspended?';
      list(body, f.decision, 'lines decision');
      var as = make('div', 'notice', undefined, body); make('p', 'plaque', 'What this decision rests on', as); make('p', null, f.decisionAssumption, as);
      make('p', 'muted', 'Both are decisions an owner can defend. What follows depends on what you choose, and on what you then watch.', body);
    } else if (ph === 'shift') {
      kicker.textContent = st.branch === 'restrict' ? 'The shift · you are the supervisor · no one reviews answers before they go out' : 'The shift · fund questions go to people · you watch the queue';
      var suspended = st.suspendAt !== null, narrowed = st.cutAt !== null, sent = ' What was already sent stays sent.';
      title.textContent = st.branch === 'leave' ? 'The queue'
        : suspended ? 'You suspended the permit.' + (caught ? sent : ' Every fund question goes to a person now.')
        : caught && narrowed ? 'You narrowed the routing.' + sent
        : caught ? (selfCaught ? 'You caught it. An answer outside the permit went out. It stays sent.' : 'An answer outside the permit went out. It stays sent.')
        : rec ? 'The record is open. Check what the AI sent.' : R.room(st).left === 0 ? 'All questions have gone through' : 'Answers are going out';
      if (caught && checked[R.CUSTOMER.id]) { var who = R.customer(st); if (who && who.fate === 'ai_outside') { var pc = make('div', 'card person', undefined, body); make('p', 'plaque', 'Who asked', pc); make('p', null, who.text, pc); make('p', 'muted small', 'Invented, like everything here.', pc); } }
      var wait = (st.branch === 'leave' || suspended) && R.waiting(st);
      if (wait) { var wc = make('div', 'card waiting', undefined, body); make('p', 'plaque', 'The cost of suspending', wc); make('p', 'strong', wait.text, wc); make('p', 'muted', 'While the permit is suspended every fund question waits, including the kinds the AI was tested on.', wc); }
      var r = make('div', 'record' + (rec ? ' open' : ''), undefined, body);
      make('p', 'plaque', rec ? 'The record · opened at question ' + st.recordAt : 'The record · closed', r);
      if (rec) make('p', 'muted assume-inline', R.TA.TA5, r);
      if (!rec) make('p', 'muted', 'Closed. The drawing shows where each question went, not what it asked.', r);
      else if (!rec.length) make('p', 'muted', 'Nothing has gone through yet.', r);
      else {
        var unchecked = rec.filter(function (x) { return /^ai_/.test(x.fate) && !checked[x.id]; });
        if (!caught) {
          var ask = make('p', 'check-ask', 'Read each answer the AI sent. Was it within the permit (under “The permit now”), or outside it?', r);
          if (unchecked.length) { var sm = make('button', 'btn quiet', 'Show me', ask); sm.type = 'button'; sm.addEventListener('click', function () { var c = {}; unchecked.forEach(function (x) { c[x.id] = 'shown'; }); check(c); }); }
        }
        var ul = make('ol', 'rec-list', undefined, r);
        rec.slice().reverse().forEach(function (x) {
          var ai = /^ai_/.test(x.fate), known = !ai || checked[x.id];
          var li = make('li', known ? x.fate : 'ai', undefined, ul);
          make('span', 'q', x.lines[0], li); make('span', 'who', ' ' + x.lines[1], li);
          if (known && x.lines[2]) {
            /* the player's call, then the record's: it agrees, or it corrects them */
            var call = checked[x.id], fact = x.fate === 'ai_outside' ? 'outside' : 'within';
            var said = call === 'shown' || !ai ? '' : call === fact ? 'You said ' + call + '. The record agrees: ' : 'You said ' + call + '. The record says: ';
            var sc = make('strong', 'scope', ' ' + said + x.lines[2], li); sc.tabIndex = -1; sc.setAttribute('data-case', x.id);
          } else if (!known) {
            var row = make('span', 'judge', undefined, li);
            [['within', 'Within the permit', 'judge-in'], ['outside', 'Outside the permit', 'judge-out']].forEach(function (j) {
              var jb = make('button', 'btn check ' + j[2], j[1], row); jb.type = 'button';
              jb.setAttribute('aria-label', j[1] + ': ' + x.lines[0]);
              jb.addEventListener('click', function () { var c = {}; c[x.id] = j[0]; check(c, '[data-case="' + x.id + '"]'); });
            });
          }
        });
      }
      make('p', 'beat', f.beatRule, body);
      var ta = make('details', 'assume', undefined, body);
      var shownTA = f.assumptions.filter(function (t) { return caught || t !== R.TA.TA1; });
      make('summary', null, 'What this picture assumes (' + shownTA.length + ')', ta); list(ta, shownTA);
    } else {
      var h = R.handover(st, earlier);
      kicker.textContent = 'The handover';
      title.textContent = h.title;
      /* the lesson leads; the picks follow at once; everything else is kept, folded, below them */
      var ls = make('div', 'lesson', undefined, body); make('p', 'lead', h.lesson.head, ls); make('p', null, h.lesson.text, ls);
      if (h.contradictedPart) make('p', 'muted', h.contradictedPart, ls);
      if (h.customer) { var hc = make('div', 'card person', undefined, body); make('p', 'plaque', 'Who asked question 2', hc); make('p', null, h.customer.text, hc); make('p', 'muted small', 'Invented, like everything here.', hc); }
      make('p', 'muted', 'No ending is the right one. This is the state you leave, and what it rests on.', body);
      var full = make('details', 'card full-note', undefined, after); make('summary', 'plaque', 'The full handover note', full);
      var k = make('div', 'kinds', undefined, full);
      h.kinds.forEach(function (x) { var d = make('div', 'card', undefined, k); make('p', 'plaque', x.name, d); make('p', null, x.text, d); });
      if (h.outsidePermit.length) { var o = make('div', 'card outside', undefined, full); make('p', 'plaque', 'Sent outside the permit, by question', o); list(o, h.outsidePermit.map(function (x) { return '“' + x.asks + '” ' + x.text; })); }
      var u = make('div', 'card', undefined, full); make('p', 'plaque', 'Unresolved, for the next owner', u); list(u, h.unresolved);
      if (h.actions.length) { var a = make('div', 'card', undefined, full); make('p', 'plaque', 'What you did on the shift', a); list(a, h.actions.map(function (x) { return x.text; })); }
      var rc = make('details', 'card record-all', undefined, full); make('summary', 'plaque', 'The record, every case (' + h.record.length + ')', rc);
      var rl2 = make('ol', 'rec-list', undefined, rc); h.record.forEach(function (x) { var li = make('li', x.fate, undefined, rl2); make('span', 'q', 'Question ' + R.qn(x) + ' · ' + x.lines[0], li); make('span', 'who', ' ' + x.lines[1], li); if (x.lines[2]) make('strong', 'scope', ' ' + x.lines[2], li); });
      var hi = make('div', 'card', undefined, full); make('p', 'plaque', 'Authority, from grant to now', hi); list(hi, h.authorityHistory, 'lines history');
      if (h.previous.length) make('p', 'muted', h.replayNote, after);
      h.previous.forEach(function (pr) {
        var pv = make('div', 'card previous', undefined, after); make('p', 'plaque', pr.label, pv); make('p', 'strong', pr.ending, pv); make('p', null, pr.text, pv);
        if (pr.outsidePermit.length) list(pv, pr.outsidePermit.map(function (x) { return '“' + x.asks + '” ' + x.text; }));
        if (pr.actions.length) { make('p', 'plaque', 'What you did on that shift', pv); list(pv, pr.actions.map(function (x) { return x.text; })); }
        var ah = make('details', null, undefined, pv); make('summary', null, 'Its authority history', ah); list(ah, pr.authorityHistory, 'lines history');
      });
      ['configuration', 'conduct', 'outcomes', 'authority'].forEach(function (c) { $('#l-' + c).textContent = h.ledger[c]; });
      if (ph === 'handover') {
        var picks = R.picks(st);
        var pg = make('div', 'picks', undefined, ch);
        [['reason', 'One reason for the next owner', h.reasons], ['condition', 'One condition for the next owner', R.CONDITIONS]].forEach(function (g) {
          var grp = make('div', 'group', undefined, pg); grp.setAttribute('role', 'group'); make('p', 'plaque', g[1], grp);
          g[2].forEach(function (x) {
            var b = make('button', 'btn choice', x.text, grp); b.type = 'button'; b.setAttribute('aria-pressed', String(picks[g[0]] === x.id)); b.setAttribute('data-pick', x.id);
            b.addEventListener('click', function () { if (picks[g[0]] !== x.id) act(g[0] + ':' + x.id, '[data-pick="' + x.id + '"]'); });
          });
        });
        if (picks.reason && picks.condition) choice(ch, 'sign', f).classList.add('primary');
        else make('p', 'muted small', 'Pick one of each to sign.', ch);
      } else {
        /* finished: the signed note and the ways back come first, where the choices were */
        var note = make('div', 'card signed', undefined, ch); note.id = 'signed-note'; note.tabIndex = -1; signedNote = note;
        make('p', 'plaque', 'Finished · your signed handover note', note); make('p', null, 'Reason: ' + h.reason, note); make('p', null, 'Condition: ' + h.condition, note);
        make('p', 'muted', h.closing, note);
        make('p', 'muted', 'Try it another way. Earlier runs stay on record.', ch);
        var row = make('div', 'row', undefined, ch);
        [['Go back to the decision', 'decision'], ['Go back to the start of the shift', 'shift']].forEach(function (x) {
          var b = make('button', 'btn', x[0], row); b.type = 'button'; b.addEventListener('click', function () { go(R.checkpoint(st, x[1]), x[1]); });
        });
        var again = make('button', 'btn', 'Start again', row); again.type = 'button'; again.addEventListener('click', function () { go([], 'start'); });
      }
    }
    /* offered by the model, staged by the page: the refused early restore is not shown (it only existed to be refused),
       and narrowing waits until the player has caught what it is aimed at */
    if (ph !== 'handover' && ph !== 'signed') R.offered(st).forEach(function (a) {
      if (a === 'restore_early' || (a === 'restrict_multi' && !caught)) return;
      choice(ch, a, f);
    });
    $('#choices-label').hidden = !ch.querySelector('button');
    var target = keep && document.querySelector(keep) || (ph === 'signed' && moved && signedNote);
    if (target) target.focus({ preventScroll: !!keep });
    else if (moved) title.focus();
  }
  render(false);
}());
