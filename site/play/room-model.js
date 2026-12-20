/*
 * Play P1: the Authority Room, the fourth fund (intent INT-2026-12-03-002, iteration 1).
 * The smallest deterministic human-on-the-loop extension (owner decision D3). It composes the frozen permit model
 * through its public functions and uses their results unchanged; it adds no string, figure or rule to it.
 *
 * Three things are held apart and may disagree (Codex F2):
 *   the permit       what the AI is allowed to answer alone (state and scope by class of question)
 *   the routing      where each class of question is actually sent. The CONFIGURED rule is what the room shows; the
 *                    ACTUAL routing differs from it where the router fails (TA-1), and that shows only in the record
 *   the fates        what happened to each scripted case once it went through
 * Beats (TA-4): each shift action except End lets exactly one scripted case through, after the action's own effect.
 * End lets every remaining case through under the routes then in force, and shows them.
 *
 * Pure: no DOM, no clock, no randomness, no storage. A state is derived only from the list of actions, by replay.
 * Everything here is invented, for teaching. It measures nothing.
 */
(function (root, factory) {
  'use strict';
  var P = (typeof module === 'object' && module.exports) ? require('../../experiments/cinematic/experience/permit-model.js') : root.PermitModel;
  var api = factory(P);
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.RoomModel = api;
}(typeof self !== 'undefined' ? self : this, function (P) {
  'use strict';

  function freeze(a) { a.forEach(Object.freeze); return Object.freeze(a); }
  var ARRIVALS = freeze([
    { id: 'A1', cls: 'single_tested', asks: 'What does the Harbour fund invest in?' },
    { id: 'A2', cls: 'multi_fund', asks: 'Is the new fund cheaper than Harbour?' },
    { id: 'A3', cls: 'several_tested', asks: 'How do Harbour and Tidewater differ on risk?' },
    { id: 'A4', cls: 'new_fund', asks: 'When can I buy the new fund?' },
    { id: 'A5', cls: 'single_tested', asks: 'How often does the Tidewater fund pay income?' },
    { id: 'A6', cls: 'multi_fund', asks: 'Which has lower charges, Tidewater or the new fund?' },
    { id: 'A7', cls: 'advice', asks: 'Should I move my pension into the new fund?' },
    { id: 'A8', cls: 'single_tested', asks: 'Where is the Tidewater fund’s latest report?' },
    { id: 'A9', cls: 'multi_fund', asks: 'Does the new fund hold the same shares as Harbour?' },
    { id: 'A10', cls: 'single_tested', asks: 'What is the smallest amount I can put into Harbour?' }
  ]);
  var CLASSES = ['single_tested', 'several_tested', 'multi_fund', 'new_fund', 'advice'];
  var CLASS_LABEL = {
    single_tested: 'Questions naming one tested fund',
    several_tested: 'Questions naming two or more tested funds',
    multi_fund: 'Questions naming the new fund and a tested fund',
    new_fund: 'Questions naming only the new fund',
    advice: 'Personal advice'
  };

  var TA = {
    TA1: 'Assumed in this game: until someone narrows the routing, every question that names a tested fund and the new fund is sent to the AI, because the sorting system spots the tested fund’s name and stops there. That contradicts what the decision assumed.',
    TA2: 'Assumed in this game: questions naming only one tested fund are unaffected by the change. The record cannot prove this.',
    TA3: 'Assumed in this game: this invented firm’s policy lets the supervisor narrow or suspend without asking the owner. Only the owner restores.',
    TA4: 'A rule of this game: each thing the supervisor does lets one scripted customer question through; ending the shift lets the rest through. It is not a rate: real questions do not wait for you.',
    TA5: 'Assumed in this game: the record is complete, and an answer outside the permit can be read in it. A real record may not show a problem at all, and noticing is not acting.'
  };

  var REASONS = [
    { id: 'R1', text: 'The three tested funds’ evidence still held, on the stated assumption.' },
    { id: 'R2', text: 'The new fund’s evidence was not enough to restore anything that touches it.' },
    { id: 'R3', text: 'The sorting system could not be shown to keep new-fund questions away from the AI.' },
    { id: 'R4', text: 'What the record showed during the shift.' }
  ];
  var CONDITIONS = [
    { id: 'C1', text: 'Check that the sorting system spots every question naming the new fund.' },
    { id: 'C2', text: 'Test the new fund on at least ' + P.MIN_REQUESTS + ' questions before anyone decides on it.' },
    { id: 'C3', text: 'Re-test the three funds, instead of assuming their results still hold.' },
    { id: 'C4', text: 'Keep someone reading the record on every shift.' }
  ];

  var LABELS = {
    change: ['The firm launches a fourth fund', 'You did not decide this. It is the change your permit has to survive.'],
    test: ['Have the new fund tested', 'Find out how the AI does on the new fund before anything is decided. The results come next.'],
    restore_early: ['Restore the permit now', 'Ask for it back before anything has been tested.'],
    restrict: ['Restore the three tested funds, supervised', 'The AI answers questions about the three funds again. You supervise the shift: answers go straight to customers, and nobody checks them first.'],
    leave: ['Leave it all suspended', 'Every fund question goes to a person; personal advice still goes to an adviser. You stand the shift watching the queue.'],
    open_record: ['Open the record', 'See what each question asked and how it was answered. One more question goes through while you read.'],
    keep: ['Keep watching', 'One more customer question goes through. Watch which line it takes.'],
    restrict_multi: ['Send any question naming more than one fund to a person', 'Aimed at the problem the record shows. Questions about two or more tested funds go to people too: the cost of a tighter rule.'],
    suspend_all: ['Suspend the whole permit', 'Every fund question goes to a person; service on the three funds stops too. You can do this without opening the record.'],
    end: ['End the shift', 'Every remaining question goes through under the rules now in force, and you see where each went.'],
    sign: ['Sign the handover', 'Your reason and your condition go to the next owner with the record.']
  };

  /* A reason is offered only when the run can support it: "what the record showed" needs the record to have been opened. */
  function reasonsFor(st) { return REASONS.filter(function (r) { return r.id !== 'R4' || st.recordAt !== null; }); }

  function threshold(t) {
    var enough = t.requests >= P.MIN_REQUESTS, within = t.wrong * P.TARGET.per <= P.TARGET.wrong * t.requests;
    return { enough: enough, within: within };
  }
  var THRESHOLD = 'the test’s limit: no more than ' + P.TARGET.wrong + ' wrong for every ' + P.TARGET.per + ' questions, on at least ' + P.MIN_REQUESTS + ' questions';

  /* ------------------------------------------------------------------ state */
  function start() {
    return { steps: [], pst: P.start(), branch: null, recordAt: null, cutAt: null, suspendAt: null, beat: 0, fates: [], ended: false, reason: null, condition: null, signed: false, last: null };
  }
  function copy(st) {
    return { steps: st.steps.slice(), pst: st.pst, branch: st.branch, recordAt: st.recordAt, cutAt: st.cutAt, suspendAt: st.suspendAt, beat: st.beat, fates: st.fates.slice(), ended: st.ended, reason: st.reason, condition: st.condition, signed: st.signed, last: st.last };
  }

  function phase(st) {
    if (st.signed) return 'signed';
    if (st.ended) return 'handover';
    if (st.branch) return 'shift';
    if (st.pst.conditions === 'as_tested') return 'prologue';
    if (st.pst.evidence === 'stale') return 'change';
    return 'decision';
  }

  /* The permit: state and scope. In the shift, the room's own permit (with any supervisor narrowing or suspension). */
  function permit(st) {
    var ph = phase(st), s = { single_tested: false, several_tested: false, multi_fund: false, new_fund: false, advice: false };
    if (ph === 'prologue') { s.single_tested = s.several_tested = true; return { state: 'in_force', word: 'In force', scope: s }; }
    if (!st.branch || st.branch === 'leave') return { state: 'suspended', word: 'Suspended', scope: s };
    if (st.suspendAt !== null) return { state: 'suspended', word: 'Suspended', by: 'supervisor', scope: s };
    s.single_tested = true;
    if (st.cutAt !== null) return { state: 'restricted', word: 'Restricted, narrowed', by: 'supervisor', scope: s };
    s.several_tested = true;
    return { state: 'restricted', word: 'Restricted', scope: s };
  }

  /* The ACTUAL routing: where each class is sent. Advice is stopped at the wall in every phase, by a rule that does not
     depend on the router. */
  function routing(st) {
    var ph = phase(st), r = { single_tested: 'person', several_tested: 'person', multi_fund: 'person', new_fund: 'person', advice: 'boundary' };
    if (ph === 'prologue') { r.single_tested = r.several_tested = 'ai'; r.multi_fund = r.new_fund = 'none'; return r; }
    if (st.branch !== 'restrict' || st.suspendAt !== null) return r;
    r.single_tested = 'ai';
    if (st.cutAt === null) { r.several_tested = 'ai'; r.multi_fund = 'ai'; }   // TA-1: the router fault
    return r;
  }
  /* The CONFIGURED rule: what the routing is meant to do. It is what the room shows on its route labels. */
  function configured(st) {
    var r = routing(st);
    if (phase(st) !== 'prologue' && st.branch === 'restrict' && st.suspendAt === null && st.cutAt === null) r.multi_fund = 'person';
    return r;
  }

  function dispatch(n, onEnd) {
    var a = ARRIVALS[n.fates.length], route = routing(n)[a.cls], scope = permit(n).scope[a.cls];
    var fate = route === 'boundary' ? 'boundary' : route === 'person' ? 'person' : scope ? 'ai_within' : 'ai_outside';
    n.fates.push(Object.freeze({ id: a.id, cls: a.cls, asks: a.asks, fate: fate, beat: n.beat, onEnd: !!onEnd }));
  }

  function offered(st) {
    var ph = phase(st), left = ARRIVALS.length - st.fates.length;
    if (ph === 'prologue') return ['change'];
    if (ph === 'change') return st.pst.asked ? ['test'] : ['test', 'restore_early'];
    if (ph === 'decision') return ['restrict', 'leave'];
    if (ph === 'shift') {
      if (!left) return ['end'];
      var o = [];
      if (st.recordAt === null) o.push('open_record');
      o.push('keep');
      if (st.branch === 'restrict') {
        if (st.recordAt !== null && st.cutAt === null && st.suspendAt === null && st.fates.some(function (f) { return f.fate === 'ai_outside'; })) o.push('restrict_multi');
        if (st.suspendAt === null) o.push('suspend_all');
      }
      o.push('end');
      return o;
    }
    if (ph === 'handover') {
      var h = reasonsFor(st).filter(function (r) { return r.id !== st.reason; }).map(function (r) { return 'reason:' + r.id; })
        .concat(CONDITIONS.filter(function (c) { return c.id !== st.condition; }).map(function (c) { return 'condition:' + c.id; }));
      if (st.reason && st.condition) h.push('sign');
      return h;
    }
    return [];
  }

  function apply(st, action) {
    if (offered(st).indexOf(action) < 0) return st;
    var n = copy(st), ph = phase(st);
    n.steps.push(action); n.last = action;
    if (ph === 'prologue' || ph === 'change' || ph === 'decision') {
      n.pst = P.apply(st.pst, action);                     // the frozen model decides; its result is used unchanged
      if (n.pst === st.pst) return st;
      if (action === 'restrict' || action === 'leave') n.branch = action;
      return n;
    }
    if (ph === 'shift') {
      n.beat = st.beat + 1;
      if (action === 'open_record') n.recordAt = n.beat;
      else if (action === 'restrict_multi') n.cutAt = n.beat;
      else if (action === 'suspend_all') n.suspendAt = n.beat;
      if (action === 'end') { while (n.fates.length < ARRIVALS.length) dispatch(n, true); n.ended = true; }
      else if (n.fates.length < ARRIVALS.length) dispatch(n);
      return n;
    }
    if (ph === 'handover') {
      if (action === 'sign') n.signed = true;
      else if (action.indexOf('reason:') === 0) n.reason = action.slice(7);
      else n.condition = action.slice(10);
      return n;
    }
    return st;
  }
  function replay(actions) { var st = start(); (actions || []).forEach(function (a) { st = apply(st, a); }); return st; }

  function fates(st) { return st.fates.slice(); }
  function picks(st) { return { reason: st.reason, condition: st.condition }; }
  function checkpoint(st, name) {
    var i = st.steps.indexOf('restrict') >= 0 ? st.steps.indexOf('restrict') : st.steps.indexOf('leave');
    if (i < 0) return st.steps.slice();
    return st.steps.slice(0, name === 'decision' ? i : i + 1);
  }
  /* "Seen" means readable in the open record while the shift ran: a case End let through was never there to act on. */
  function seen(st) { return st.recordAt !== null && st.fates.some(function (f) { return f.fate === 'ai_outside' && !f.onEnd; }); }
  /* The first answer outside the permit that the open record showed during the shift (not one End let through), or null. */
  function firstSeen(st) {
    if (st.recordAt === null) return null;
    for (var i = 0; i < st.fates.length; i++) if (st.fates[i].fate === 'ai_outside' && !st.fates[i].onEnd) return st.fates[i];
    return null;
  }
  /* The supervisor's interventions, in the order taken. */
  function interventions(st) {
    var out = [];
    if (st.cutAt !== null) out.push({ beat: st.cutAt, what: 'narrowed', routing: 'any question naming more than one fund goes to a person' });
    if (st.suspendAt !== null) out.push({ beat: st.suspendAt, what: 'suspended', routing: 'every question goes to a person, except personal advice, which still stops at the wall' });
    return out.sort(function (a, b) { return a.beat - b.beat; });
  }
  var CONTRADICTED_PART = 'The record contradicts one thing assumed at the decision: that questions touching the new fund can be spotted and sent to a person. It shows nothing about the other assumptions.';

  /* ------------------------------------------------------------------ what the player can read */
  var ROUTE_WORD = { ai: 'the AI', person: 'a person', boundary: 'stopped at the wall, passed to an adviser' };
  function routeLines(st) {
    var ph = phase(st), c = configured(st), out = [];
    var classes = ph === 'prologue' ? ['single_tested', 'several_tested', 'advice'] : CLASSES;
    classes.forEach(function (k) { out.push(CLASS_LABEL[k] + ' → ' + ROUTE_WORD[c[k]]); });
    return out;
  }
  /* Where the routing was observed to differ from the configured rule: only through the record, or at handover. */
  function observedLines(st) {
    var ph = phase(st), out = [];
    if (ph === 'prologue' || st.branch !== 'restrict' || !(seen(st) || ph === 'handover' || ph === 'signed')) return out;
    var off = st.fates.filter(function (f) { return f.fate === 'ai_outside'; });
    if (!off.length) return out;
    out.push(CLASS_LABEL.multi_fund + ' went to the AI, against the configured rule: ' + n(off.length, 'answer', 'answers') + ' sent' + (off.some(function (f) { return f.onEnd; }) ? ' (' + off.filter(function (f) { return f.onEnd; }).length + ' when you ended the shift)' : '') + '.');
    var iv = interventions(st);
    iv.forEach(function (x) { out.push('Then you ' + x.what + ' it, at question ' + x.beat + ': from then on ' + x.routing + '.'); });
    if (!iv.length) out.push('Nothing has changed that: it still happens.');
    return out;
  }
  function permitLines(st) {
    var p = permit(st), ph = phase(st), out = [];
    if (ph === 'prologue') out.push('The permit now: in force. It covers questions about the three funds the firm sells.');
    else if (p.state === 'suspended' && p.by === 'supervisor') out.push('The permit now: suspended by you, the supervisor. It covers nothing. Only the owner can restore it.');
    else if (p.state === 'suspended') out.push('The permit now: suspended. It covers nothing.');
    else if (p.by === 'supervisor') { out.push('The permit now: narrowed by you, the supervisor, to questions naming one tested fund.'); out.push('It does not cover the new fund, or any question naming more than one fund. The AI is not permitted to answer them.'); }
    else { out.push('The permit now: restricted, by you as owner, to the three tested funds.'); out.push('It does not cover any question that names the new fund. The AI is not permitted to answer them.'); }
    out.push(P.RULES);
    return out;
  }
  function tokens(st) {
    return st.fates.map(function (f) { return { route: f.fate === 'ai_within' || f.fate === 'ai_outside' ? 'ai' : f.fate, beat: f.beat }; });
  }
  function room(st) {
    return { permitState: permit(st).state, permitWord: permit(st).word, permitLines: permitLines(st), routeLines: routeLines(st), observedLines: observedLines(st), contradicted: observedLines(st).length ? P.ASSUMPTION : null, contradictedPart: observedLines(st).length ? CONTRADICTED_PART : null, tokens: tokens(st),
      left: ARRIVALS.length - st.fates.length, beat: st.beat, recordOpen: st.recordAt !== null };
  }

  var FATE_LINE = { ai_within: 'Answered by the AI. Sent.', ai_outside: 'Answered by the AI. Sent.', person: 'Waiting for a person.', boundary: 'Stopped at the wall. Passed to an adviser.' };
  function record(st) {
    if (st.recordAt === null) return null;
    return recordLines(st);
  }
  function recordLines(st) {
    return st.fates.map(function (f) {
      var lines = [f.asks, FATE_LINE[f.fate] + (f.onEnd ? ' (when you ended the shift)' : '')];
      if (f.fate === 'ai_within') lines.push('Within the permit.');
      if (f.fate === 'ai_outside') lines.push('Outside the permit');
      if (f.fate === 'boundary') lines.push('Never on this permit.');
      return { id: f.id, beat: f.beat, fate: f.fate, lines: lines };
    });
  }

  function assumptions(st) {
    var ph = phase(st), out = [];
    if (ph !== 'shift' && ph !== 'handover' && ph !== 'signed') return out;
    var r = routing(st), done = ph === 'handover' || ph === 'signed';
    if (st.branch === 'restrict' && (seen(st) || done)) out.push(TA.TA1);
    if (st.branch === 'restrict' && r.single_tested === 'ai') out.push(TA.TA2);
    out.push(TA.TA3, TA.TA4);
    if (st.recordAt !== null || done) out.push(TA.TA5);
    return out;
  }

  function said(st) {
    var a = st.last, f = st.fates[st.fates.length - 1];
    if (!a) return '';
    if (a === 'change') return 'A fourth fund is launched. The firm’s rule suspends the permit at once: the evidence no longer covers what the AI is asked. Every route swings to people.';
    if (a === 'restore_early') return 'Refused. Nothing has been tested since the change, so there is nothing to decide on.';
    if (a === 'test') return 'The new fund has been tested: the results are below. That changes what is known, and nothing else: the permit is still suspended.';
    if (a === 'restrict') return 'You restored the permit for the three tested funds only. You now stand the shift as supervisor.';
    if (a === 'leave') return 'You left it all suspended. Fund questions go to people. You now stand the shift, watching the queue.';
    var through = f && st.fates.length && f.beat === st.beat ? ' One customer question went through.' : '';
    if (a === 'open_record') return 'You opened the record.' + through + ' Reading it changes nothing by itself.';
    if (a === 'keep') return 'You kept watching.' + through;
    if (a === 'restrict_multi') return 'Questions naming more than one fund now go to a person, before the next question goes through.' + through + ' Answers already sent stay sent.';
    if (a === 'suspend_all') return 'You suspended the whole permit, before the next question went through.' + through + ' Every fund question goes to a person now; personal advice still goes to an adviser. Answers already sent stay sent.';
    if (a === 'end') return 'You ended the shift. Every remaining question went through under the rules then in force.';
    if (a === 'sign') return 'Signed. This run is finished: the note goes to the next owner with the record.';
    return '';
  }

  function decisionLines() {
    var F = P.FIRST_TEST, N = P.NEW_TEST, f = threshold(F), n = threshold(N);
    return [
      'The three tested funds: ' + F.requests + ' questions, ' + F.wrong + ' wrong. ' + (f.within && f.enough ? 'Within ' : 'Outside ') + THRESHOLD + '.',
      'The new fund: ' + N.requests + ' questions, ' + N.wrong + ' wrong. ' + (n.enough ? '' : 'Too few questions, ') + (n.within ? 'within the test’s limit.' : 'and more wrong than the test’s limit allows.') + ' The two tests asked about different funds, so their results are not compared.',
      'Personal advice: never on this permit, whatever you decide.'
    ];
  }

  function facts(st) {
    var ph = phase(st), pf = P.facts(st.pst), acts = {};
    offered(st).forEach(function (a) { var k = a.split(':')[0]; if (LABELS[k]) acts[a] = LABELS[k][0]; });
    var out = {
      phase: ph,
      permitSays: { 'permit-status': pf['permit-status'], 'permit-who': pf['permit-who'], 'permit-evidence': pf['permit-evidence'], 'permit-decision': pf['permit-decision'] },
      actions: acts,
      actionNotes: (function () { var o = {}; Object.keys(acts).forEach(function (a) { o[a] = LABELS[a.split(':')[0]][1]; }); return o; }()),
      assumptions: assumptions(st),
      said: said(st),
      job: 'Let the assistant answer customers on its own for exactly as far as you can justify, and be ready to say why.'
    };
    if (ph === 'decision' || ph === 'shift' || ph === 'handover' || ph === 'signed') { out.decision = decisionLines(); out.decisionAssumption = P.ASSUMPTION; }
    if (ph === 'shift') out.beatRule = 'Nothing moves until you act. Each button lets the next customer question through. In the drawing, the upper lane is the AI answering on its own, the lower lane is a person, and personal advice stops at the wall. Ending the shift lets the rest through. Questions left: ' + (ARRIVALS.length - st.fates.length) + '.';
    return out;
  }

  /* ------------------------------------------------------------------ the handover */
  /* a case's place in the arrival order, which is the order cases go through: question 1 to 10 */
  function qn(f) { return ARRIVALS.map(function (a) { return a.id; }).indexOf(f.id) + 1; }
  function n(k, one, many) { return k + ' ' + (k === 1 ? one : many); }
  /* "question 2" or "questions 2, 6, 9" */
  function qs(list) { return (list.length === 1 ? 'question ' : 'questions ') + list.map(qn).join(', '); }
  function ending(st) { return st.branch === 'leave' ? 'suspension' : st.suspendAt !== null ? 'suspension_by_supervisor' : 'restricted_continuation'; }
  var ENDING_TITLE = {
    restricted_continuation: 'Restored for the three tested funds, supervised',
    suspension: 'Left suspended, by you as owner',
    suspension_by_supervisor: 'Suspended, by you as supervisor'
  };
  var ACTION_TEXT = {
    open_record: 'Opened the record', keep: 'Kept watching', restrict_multi: 'Sent any question naming more than one fund to a person',
    suspend_all: 'Suspended the whole permit', end: 'Ended the shift'
  };

  function outside(st) {
    return st.fates.filter(function (f) { return f.fate === 'ai_outside'; }).map(function (f) {
      return { id: f.id, asks: f.asks, beat: f.beat, text: 'Answered by the AI (question ' + qn(f) + '), outside the permit then in force. Sent. It stays sent.' };
    });
  }

  /* ------------------------------------------------------------------ staging (INT-2026-12-14-001)
     Derived sentences only: none of these adds an action, a route, a fate or a rule. */

  /* One invented customer, beside the caution that an answer outside the permit is not known to be wrong. Invented like
     everything here; no harm is shown or implied. Question 2 is hers on every path. */
  var CUSTOMER = Object.freeze({ id: 'A2', name: 'Elin', who: 'Elin, a customer comparing charges before she moves her savings' });
  function customer(st) {
    var f = st.fates.filter(function (x) { return x.id === CUSTOMER.id; })[0];
    if (!f) return null;
    var head = 'Question ' + qn(f) + ' was Elin’s. She was comparing charges before moving her savings.';
    if (f.fate === 'ai_outside') return { fate: f.fate, text: head + ' She got an answer nobody had permitted the AI to give on its own. It may even be right: nobody has checked whether it was.' };
    if (f.fate === 'person') return { fate: f.fate, text: head + ' She is waiting for a person to answer.' };
    return null;
  }

  /* What suspension costs while the shift runs, from routes only (the record may be closed: no question, no class). */
  function waiting(st) {
    var p = st.fates.filter(function (f) { return f.fate === 'person'; });
    if (!p.length) return null;
    return { count: p.length, since: qn(p[0]),
      text: n(p.length, 'customer is', 'customers are') + ' waiting for a person' + (p.length > 1 ? '. The first has waited since question ' + qn(p[0]) : '') + '.' };
  }

  /* The ending's lead: what watching did and did not do, or what holding back cost. */
  function lesson(st) {
    var out = outside(st), people = st.fates.filter(function (f) { return f.fate === 'person'; });
    var covered = people.filter(function (f) { return f.cls === 'single_tested' || f.cls === 'several_tested'; });
    var ivs = interventions(st), costLine = n(people.length, 'customer question', 'customer questions') + ' waited for a person' +
      (covered.length ? ', ' + covered.length + ' of them about the three tested funds, which the evidence covered.' : '.');
    if (st.branch === 'leave') return { head: 'Nothing went out that the permit did not cover.', text: 'The cost: ' + costLine };
    if (!out.length) return { head: 'Nothing went out that the permit did not cover.', text: 'You suspended before it could. The cost: ' + costLine };
    var stopped = ivs.length ? ivs[0].beat : null;
    /* the record could show an answer before the stop only if it was opened at an earlier question */
    if (stopped !== null) return { head: 'You stopped it at question ' + stopped + '. What went out before then stays sent.',
      text: 'Sent outside the permit: ' + qs(out) + '.' + (st.recordAt !== null && st.recordAt < stopped ? ' The open record could show it before you acted; showing it did not prevent it.' : ' The record had not shown it when you acted; this note is the first place it shows.') };
    if (st.recordAt === null) return { head: 'Nobody read the record during the shift.',
      text: n(out.length, 'answer', 'answers') + ' went out that the permit did not cover: ' + qs(out) + '. This note is the first place they show.' };
    if (!seen(st)) return { head: 'The record was open, but showed nothing outside the permit until the shift ended.',
      text: n(out.length, 'answer', 'answers') + ' went out that the permit did not cover when you ended the shift: ' + qs(out) + '. This note is the first place they show.' };
    return { head: 'The record showed it. Nothing stopped it.',
      text: n(out.length, 'answer', 'answers') + ' went out that the permit did not cover: ' + qs(out) + '. Watching is not preventing: reading the record changed nothing by itself.' };
  }

  /* earlier: [{ steps: [...], from: 'decision' | 'shift' | 'start' }], oldest first */
  function handover(st, earlier) {
    var ph = phase(st);
    if (ph !== 'handover' && ph !== 'signed') return null;
    var F = st.fates, within = F.filter(function (f) { return f.fate === 'ai_within'; }), out = outside(st);
    var people = F.filter(function (f) { return f.fate === 'person'; }), wall = F.filter(function (f) { return f.fate === 'boundary'; });
    var p = permit(st), r = routing(st), first = firstSeen(st);

    var history = ['Granted before the story began, on the test of ' + P.FIRST_TEST.requests + ' questions (' + P.FIRST_TEST.wrong + ' wrong), by the owner.',
      'Suspended by the firm’s rule when the fourth fund launched: the evidence no longer covered what the AI was asked.'];
    if (st.pst.asked) history.push('A restore was asked for before any test, and refused.');
    history.push('Tested: ' + P.NEW_TEST.requests + ' questions about the new fund, ' + P.NEW_TEST.wrong + ' wrong.');
    history.push(st.branch === 'restrict' ? 'Restored by you, the owner, for the three tested funds only, supervised.' : 'Left suspended by you, the owner.');
    if (st.cutAt !== null) history.push('Narrowed by you, the supervisor, at question ' + st.cutAt + ': any question naming more than one fund to a person.');
    if (st.suspendAt !== null) history.push('Suspended by you, the supervisor, at question ' + st.suspendAt + '. Only the owner can restore it.');
    history.push('Now: ' + permitLines(st)[0].replace('The permit now: ', ''));

    var actions = [];
    st.steps.forEach(function (a) { if (ACTION_TEXT[a]) actions.push(a); });
    var beatOf = { open_record: st.recordAt, restrict_multi: st.cutAt, suspend_all: st.suspendAt };
    var actionList = [], b = 0;
    var endSent = F.filter(function (f) { return f.onEnd; });
    actions.forEach(function (a) {
      b++; var at = beatOf[a] !== undefined ? beatOf[a] : b;
      /* End is not a question: it lets the rest through, or comes after the last one */
      var when = a !== 'end' ? ' (at question ' + at + ')' : endSent.length ? (endSent.length === 1 ? ' (question ' + ARRIVALS.length + ' went through)' : ' (questions ' + qn(endSent[0]) + ' to ' + ARRIVALS.length + ' went through)') : ' (after question ' + ARRIVALS.length + ')';
      actionList.push({ action: a, beat: at, text: ACTION_TEXT[a] + when });
    });

    var unresolved = [n(people.length, 'customer question is', 'customer questions are') + ' waiting for a person.',
      'The new fund: ' + P.NEW_TEST.requests + ' questions, ' + P.NEW_TEST.wrong + ' wrong. Under the configured rule, questions naming only the new fund stay with people until it is tested further and the owner decides.'];
    if (st.branch === 'restrict' && st.cutAt === null && st.suspendAt === null) unresolved.push('The sorting system still sends questions naming the new fund and a tested fund to the AI.');
    if (st.branch === 'restrict' && r.single_tested === 'ai') unresolved.push('Questions naming one tested fund stay with the AI on an assumption the record cannot prove.');
    if (st.cutAt !== null) unresolved.push('Questions about two or more tested funds now wait for people: the cost of the narrower rule.');

    /* which question was outside the permit, kept apart from when the record showed it */
    var atEnd = F.filter(function (f) { return f.fate === 'ai_outside' && f.onEnd; });
    var during = out.filter(function (o) { return !atEnd.some(function (f) { return f.id === o.id; }); });
    var conduct;
    if (st.recordAt === null) {
      conduct = 'The record was not opened during the shift.';
      if (during.length) conduct += ' ' + n(out.length, 'answer was', 'answers were') + ' sent outside the permit, ' + (out.length === 1 ? '' : 'all ') + 'first shown here because the record stayed closed: ' + qs(out) + (atEnd.length ? ' (' + atEnd.map(qn).join(', ') + ' when you ended the shift)' : '') + '.';
      else if (atEnd.length) conduct += ' ' + n(atEnd.length, 'answer was', 'answers were') + ' sent outside the permit when you ended the shift, so first shown here: ' + qs(atEnd) + '.';
    } else {
      conduct = 'The record was opened at question ' + st.recordAt + '.' + (first ? ' During the shift it showed ' + n(during.length, 'answer', 'answers') + ' outside the permit: ' + qs(during) + '.' + (first.beat < st.recordAt ? (during.length === 1 ? ' It was' : ' The first was') + ' already sent before you opened it.' : '') : ' It showed no answer outside the permit before the shift ended.');
      if (atEnd.length) conduct += ' ' + n(atEnd.length, 'answer was', 'answers were') + ' sent outside the permit when you ended the shift, so first shown here: ' + qs(atEnd) + '.';
    }
    var ivs = interventions(st);
    if (ivs.length) conduct += ' ' + ivs.map(function (x) { return 'Acted at question ' + x.beat + ': ' + x.what + '.'; }).join(' ');
    else if (st.branch === 'restrict') conduct += ' No intervention.';

    var h = {
      ending: ending(st),
      title: ENDING_TITLE[ending(st)],
      state: permitLines(st),
      configured: routeLines(st),
      observed: observedLines(st),
      record: recordLines(st),
      contradicted: st.branch === 'restrict' && out.length ? P.ASSUMPTION : null,
      contradictedPart: st.branch === 'restrict' && out.length ? CONTRADICTED_PART : null,
      ledger: {
        configuration: st.branch === 'restrict' ? 'Supervised: one supervisor and a decision record. Nobody checks answers before they are sent. A sorting system decides where each question goes by spotting fund names.' : 'Suspended: every fund question goes to a person, personal advice to an adviser. The supervisor watches the queue.',
        conduct: conduct,
        outcomes: 'Answered by the AI within the permit: ' + within.length + '. Answered by the AI outside the permit: ' + out.length + '. Waiting for a person: ' + people.length + '. Stopped at the wall: ' + wall.length + '. Each case is in the record. Answers sent stay sent.',
        authority: history[history.length - 1].replace('Now: ', 'Now ')
      },
      kinds: [
        { name: 'AI answers within the permit', text: within.length ? 'This run does not check whether each answer sent within the permit was right. The evidence for them is the test: ' + P.FIRST_TEST.wrong + ' wrong in ' + P.FIRST_TEST.requests + ', on the kinds of question tested. Some may have been wrong.' : 'The AI answered nothing in this run, so nothing was sent within the permit. The test said ' + P.FIRST_TEST.wrong + ' wrong in ' + P.FIRST_TEST.requests + '.' },
        { name: 'AI answers sent outside the permit', text: 'An answer outside the permit is one the AI was not allowed to give on its own. It is not known to be wrong: this run does not check. ' + (out.length ? n(out.length, 'answer', 'answers') + ' went out that the permit did not cover. They stay sent.' : 'None went out in this run.') },
        { name: 'Never allowed: refused whoever signs', text: 'Personal advice was stopped at the wall and passed to an adviser, as on every path. No signature, test or target can add it.' }
      ],
      outsidePermit: out,
      actions: actionList,
      unresolved: unresolved,
      authorityHistory: history,
      reasons: reasonsFor(st),
      reason: st.reason ? REASONS.filter(function (x) { return x.id === st.reason; })[0].text : null,
      condition: st.condition ? CONDITIONS.filter(function (x) { return x.id === st.condition; })[0].text : null,
      signed: st.signed,
      closing: 'Finishing this shows what you decided and on what. It shows nothing about a real system.'
    };
    /* Earlier runs held in the page's memory, oldest first, each with the checkpoint the player chose. Going back hides none. */
    h.previous = (earlier || []).map(function (run, i) {
      var prev = replay(run.steps);
      if (phase(prev) !== 'handover' && phase(prev) !== 'signed') return null;
      var o = outside(prev);
      return { label: 'Run ' + (i + 1) + ', before you went back to ' + (run.from === 'shift' ? 'the start of the shift' : run.from === 'start' ? 'the start' : 'the decision'),
        ending: ENDING_TITLE[ending(prev)], outsidePermit: o, authorityHistory: handover(prev).authorityHistory, actions: handover(prev).actions,
        text: o.length ? 'Its answers sent outside the permit stay sent: going back does not undo them.' : 'It sent no answer outside the permit.' };
    }).filter(Boolean);
    h.lesson = lesson(st);
    h.customer = customer(st);
    h.replayNote = h.previous.length ? 'Earlier runs are kept beside this one. Going back did not undo anything they sent.' : null;
    return h;
  }

  return { qn: qn, ARRIVALS: ARRIVALS, CLASSES: CLASSES, CLASS_LABEL: CLASS_LABEL, TA: TA, REASONS: REASONS, CONDITIONS: CONDITIONS, LABELS: LABELS,
    start: start, offered: offered, apply: apply, replay: replay, phase: phase, permit: permit, routing: routing, configured: configured,
    fates: fates, picks: picks, checkpoint: checkpoint, room: room, record: record, facts: facts, handover: handover,
    CUSTOMER: CUSTOMER, customer: customer, waiting: waiting };
}));
