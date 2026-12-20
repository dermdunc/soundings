/*
 * The PERMIT chapter's model (delivery intent INT-2026-11-29-005; operating envelope and
 * restricted restoration added under INT-2026-11-30-002). One small scenario.
 * A permit lets the AI answer one kind of request without a person. Conditions change; the
 * permit is suspended by policy; new evidence can be gathered; only a decision by the named
 * (invented) capability owner brings any of it back, and only within the operating envelope.
 * The original evidence (FIRST_TEST, NEW_TEST) is unchanged. The two tests asked about
 * different funds and are never compared with each other.
 * Pure: no DOM, no timers, no randomness, no clock. Every firm, fund and figure is invented.
 *
 * A state is the list of actions taken so far. Nothing else is remembered, and a state can
 * only be reached by replaying actions through `apply`, which ignores any action that is
 * not on offer. Time, scrolling and reloading are not actions.
 */
(function (root, factory) {
  'use strict';
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.PermitModel = api;
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // The invented evidence. Each is a test: how many requests, how many the AI got wrong.
  var FIRST_TEST = { requests: 400, wrong: 9, about: 'questions about the three funds the firm sold last year' };
  var NEW_TEST = { requests: 60, wrong: 4, about: 'questions about the new fund' };

  var ACTIONS = {
    change: 'Launch a new fund',
    restore_early: 'Try to restore the permit now',
    test: 'Investigate, and test the new fund',
    restrict: 'Restore for the three tested funds only',
    leave: 'Leave it all suspended',
    again: 'Start the scenario again'
  };

  /* The operating envelope: the conditions under which the owner MAY restore. Invented, like
     everything here. Being within it permits a decision; it never makes one. */
  var ENVELOPE = {
    boundary: 'Boundary: personal advice is outside this permit, by this invented firm\'s policy. No result and no target can add it.',
    target: 'Target: no more than 3 wrong answers for every 100 questions, on a test that represents the questions asked. The wrong answers this allows are the error budget. A prohibited answer is never inside it.',
    evidence: 'Evidence: at least 200 questions, drawn from the questions the AI will be asked, tested since the last relevant change.',
    owner: 'Decides: the AI capability owner, an invented role. Each firm\'s own policy says who decides; no universal rule names this role.'
  };
  var TARGET = { wrong: 3, per: 100 }, MIN_REQUESTS = 200;
  var ASSUMPTION = 'Assumed in this picture, not shown by any test: launching the new fund did not change how the AI answers about the other three, the questions customers ask about those three have not changed, and questions that touch the new fund can be recognised and sent to a person. In practice regression evals on the three funds would be re-run before this decision; this picture skips them and assumes the result.';
  function withinTarget(t) { return t.wrong * TARGET.per <= TARGET.wrong * t.requests; }
  function enough(t) { return t.requests >= MIN_REQUESTS; }
  function within(t) { return withinTarget(t) && enough(t); }

  /* From a signal to a decision. Each step says what kind of thing it is: an observation is not
     a decision, and a decision is not enforcement. */
  var CHAIN = [
    { id: 'signal', kind: 'Observation', text: 'A change is recorded: a fourth fund is launched.' },
    { id: 'detect', kind: 'Detection, by a rule', text: 'The permit\'s evidence no longer covers what the AI is asked.' },
    { id: 'contain', kind: 'Enforcement', text: 'The firm\'s policy suspends the permit. People answer.' },
    { id: 'investigate', kind: 'Investigation', text: 'What does the change touch? Questions about the new fund.' },
    { id: 'evidence', kind: 'Evaluation evidence', text: 'A new test on the new fund.' },
    { id: 'decide', kind: 'Decision', text: 'The capability owner decides: restore within the envelope, or not.' }
  ];
  function chainReached(st) { var n = st.conditions === 'as_tested' ? 0 : st.evidence === 'stale' ? 3 : (st.decision === 'restricted' || st.decision === 'left') ? 6 : 5; return CHAIN.slice(0, n).map(function (c) { return c.id; }); }

  function start() { return { permit: 'in_force', conditions: 'as_tested', evidence: 'covers', decision: 'granted', refused: false, asked: false, resumed: false, steps: [] }; }

  /* The page's memory, decided in one place so that the state shown and the sentence about where it came from
     cannot disagree. `saved` is what reading storage gave: { ok: true, steps: [...] } when a saved list was read
     (an empty list is a saved fresh start), { ok: false, why: 'none' | 'unreadable' | 'cannot_read' } otherwise.
     `live` is the state this page already shows, or null on first load. `writeFailed` says its last save failed.
     Returns { state, notice }. Whatever happens, the state is the beginning or a suspension with no test: never restored. */
  function reconcile(saved, live, writeFailed) {
    var knows = !!live && live.conditions === 'changed', t = [], state;
    if (saved && saved.ok && !(writeFailed && knows)) state = resume(saved.steps);          // a readable save wins, including an explicit fresh start made elsewhere
    else if (knows) {                                                                        // nothing usable was read: keep what this page knows, drop any test and decision
      state = resume(['change']);
      t.push((saved && saved.ok) || (writeFailed && saved && saved.why === 'none') ? 'This page could not save its last step, so it has kept the change it already knew about. Any test or decision has to be made again here.'
        : saved && saved.why === 'none' ? '' : 'What was saved could not be read, so this page has kept the change it already knew about. Any test or decision has to be made again here.');
    } else {
      state = start();
      if (saved && saved.why === 'cannot_read') t.push('This page could not read anything saved from an earlier visit, so it started the scenario from the beginning.');
      if (saved && saved.why === 'unreadable') t.push('Something was saved from an earlier visit and could not be read, so the scenario started from the beginning.');
    }
    if (writeFailed) t.push(WRITE_FAILED);
    return { state: state, notice: t.filter(Boolean).join(' ') };
  }
  var WRITE_FAILED = 'This page could not save your last step. If it is reloaded or opened again it may show an earlier point in the scenario, or its beginning. It cannot show the permit restored.';

  // What may be done next. The order is the order the page shows them in.
  function offered(st) {
    if (st.conditions === 'as_tested') return ['change'];
    if (st.evidence === 'stale') return ['test', 'restore_early'];
    if (st.permit === 'suspended' && st.decision !== 'left') return ['restrict', 'leave'];
    if (st.permit === 'suspended') return ['restrict', 'again'];
    return ['again'];
  }

  function apply(st, action) {
    if (offered(st).indexOf(action) < 0) return st;          // not on offer: nothing happens
    if (action === 'again') return start();
    var n = { permit: st.permit, conditions: st.conditions, evidence: st.evidence, decision: st.decision, refused: false, asked: st.asked, resumed: st.resumed, steps: st.steps.concat([action]) };
    if (action === 'change') { n.conditions = 'changed'; n.evidence = 'stale'; n.permit = 'suspended'; n.decision = 'none'; }
    else if (action === 'restore_early') { n.refused = true; n.asked = true; }  // asked for and refused: still suspended
    else if (action === 'test') { n.evidence = 'new'; }                        // evidence arrives: still suspended
    else if (action === 'restrict') { if (!within(FIRST_TEST)) return st; n.permit = 'restricted'; n.decision = 'restricted'; }   // only the funds whose evidence is within the envelope
    else if (action === 'leave') { n.decision = 'left'; }
    return n;
  }
  function replay(actions) { var st = start(); (actions || []).forEach(function (a) { st = apply(st, a); }); return st; }

  /* What a reloaded page may take from what an earlier page left behind. A stored list is
     not evidence that anything was tested or decided here, so only one thing is carried
     across: that the conditions changed. A test and a decision must be made again on this
     page. A permit can therefore come back from a reload suspended, never restored. */
  function resume(stored) {
    if (!Array.isArray(stored) || stored.indexOf('change') < 0) return start();
    var st = apply(start(), 'change'); st.resumed = true; return st;
  }

  // FACTS: every sentence about the current state. From the state alone.
  function facts(st) {
    var out = {}, inForce = st.permit === 'in_force';
    out['permit-status'] = inForce ? 'In force' : st.permit === 'restricted' ? 'Restricted' : 'Suspended';
    out['permit-who'] = inForce ? 'The AI answers product questions without a person.'
      : st.permit === 'restricted' ? 'The AI answers questions about the three tested funds without a person. Anything about the new fund goes to a person.'
      : 'The AI answers nothing on this permit. People answer.';
    out['permit-conditions'] = st.conditions === 'as_tested'
      ? 'Conditions: as tested. The firm sells the three funds it sold last year.'
      : 'Conditions: changed. The firm now sells a fourth fund. It was not in the original test.';
    out['permit-evidence'] = st.evidence === 'covers' ? 'Evidence: a test of ' + FIRST_TEST.requests + ' ' + FIRST_TEST.about + '. The AI got ' + FIRST_TEST.wrong + ' wrong.'
      : st.evidence === 'stale' ? 'Evidence: none that covers the new fund. The old test of ' + FIRST_TEST.requests + ' requests did not include it.'
      : st.permit === 'restricted' ? 'Evidence: for the three funds, the test of ' + FIRST_TEST.requests + ' ' + FIRST_TEST.about + ' (' + FIRST_TEST.wrong + ' wrong), on the stated assumption. For the new fund, a new test of ' + NEW_TEST.requests + ' questions (' + NEW_TEST.wrong + ' wrong): it stays with people.'
      : 'Evidence: a new test of ' + NEW_TEST.requests + ' ' + NEW_TEST.about + '. The AI got ' + NEW_TEST.wrong + ' wrong.';
    out['permit-decision'] = st.decision === 'granted' ? 'Decision: granted before this scenario begins, on that test.'
      : st.decision === 'none' ? (st.asked ? 'Decision: none since the change. A restore was asked for and refused.' : 'Decision: none since the change.')
      : st.decision === 'restricted' ? 'Decision: you, as the capability owner, restored it for the three tested funds only, within the envelope and on its stated assumption.'
      : 'Decision: you, as the capability owner, left it all suspended, with the new test in front of you.';
    out['permit-next'] = st.conditions === 'as_tested' ? 'The start of the scenario. Nothing has changed since the permit was granted.'
      : st.evidence === 'stale' ? (st.resumed ? 'The change was carried over from an earlier visit to this page. Only the change is carried over: any test or decision has to be made again here. ' : '') + 'The permit was granted on evidence about three funds. That evidence says nothing about a fourth.'
      : st.permit === 'suspended' && st.decision !== 'left' ? 'The evidence is in. Nothing is restored yet. Evidence informs a decision. It is not one.'
      : st.permit === 'suspended' ? 'Suspended by a decision, with the evidence in hand. That is a legitimate answer.'
      : 'Useful service kept where the evidence still holds, if the stated assumption does. The new fund stays with people until the owner decides, on enough evidence about it.';
    offered(st).forEach(function (a) { out['permit-action-' + a] = ACTIONS[a]; });
    out['permit-env-boundary'] = ENVELOPE.boundary; out['permit-env-target'] = ENVELOPE.target; out['permit-env-evidence'] = ENVELOPE.evidence; out['permit-env-owner'] = ENVELOPE.owner;
    out['permit-env-three'] = st.conditions === 'as_tested'
      ? 'Now: within the envelope. ' + FIRST_TEST.requests + ' questions, ' + FIRST_TEST.wrong + ' wrong, meet the target and the size rule.'
      : st.evidence === 'stale' ? 'Now: nothing can be checked. The change has not been looked into, and there is no evidence about the new fund.'
      : 'Three tested funds: ' + (within(FIRST_TEST) ? 'within the envelope' : 'outside the envelope') + ', if the assumption holds. Their ' + FIRST_TEST.requests + ' questions, ' + FIRST_TEST.wrong + ' wrong, ' + (within(FIRST_TEST) ? 'meet' : 'do not meet') + ' the target and the size rule.';
    if (st.evidence === 'new') {
      out['permit-env-new'] = 'New fund: ' + (within(NEW_TEST) ? 'within' : 'outside') + ' the envelope. ' + NEW_TEST.requests + ' questions are ' + (enough(NEW_TEST) ? 'enough' : 'fewer than the ' + MIN_REQUESTS + ' required') + ', and ' + NEW_TEST.wrong + ' wrong is ' + (withinTarget(NEW_TEST) ? 'within' : 'more than') + ' the target allows. The two tests asked about different funds, so their results are not compared.';
      if (!within(NEW_TEST)) out['permit-env-full'] = 'A full restore is not offered: the envelope does not let the new fund back on this evidence, and no one can sign that away.';
      out['permit-env-assume'] = ASSUMPTION;
      out['permit-env-note'] = 'Within the envelope means the owner may restore. It does not restore anything.';
    }
    CHAIN.forEach(function (c) { out['permit-chain-' + c.id] = c.text; out['permit-chain-kind-' + c.id] = c.kind; });
    return out;
  }

  // FEEDBACK: one sentence about what the last action did. From the states either side of it.
  function feedback(before, action, after) {
    if (!before || before === after) return '';
    if (action === 'change') return 'You launched a new fund. The firm\'s policy suspended the permit at once, because the change no longer matched the evidence. Someone designed that rule, and owns it.';
    if (action === 'restore_early') return 'Refused. Nothing has been tested since the change, so there is nothing to decide on. The permit stays suspended.';
    if (action === 'test') return 'You looked into the change and tested the new fund. That changed what is known, and nothing else: the permit is ' + (after.permit === 'suspended' ? 'still suspended' : after.permit) + '.';
    if (action === 'restrict') return 'You restored the permit for the three tested funds only. It came back because you decided, within the envelope. Meeting the target did not restore it.';
    if (action === 'leave') return 'You left it all suspended. The AI stays off this work until someone decides otherwise.';
    return '';
  }

  // Where the scenario stands, 0 to 3. (The page now draws the signal-to-decision chain instead; kept for the model's tests.)
  function stage(st) { return st.conditions === 'as_tested' ? 0 : st.evidence === 'stale' ? 1 : (st.decision === 'restricted' || st.decision === 'left') ? 3 : 2; }

  var RULES = 'Personal advice was never on this permit: this invented firm\'s policy. No test can add it.';

  return { FIRST_TEST: FIRST_TEST, NEW_TEST: NEW_TEST, ACTIONS: ACTIONS, ENVELOPE: ENVELOPE, TARGET: TARGET, MIN_REQUESTS: MIN_REQUESTS, ASSUMPTION: ASSUMPTION, within: within, CHAIN: CHAIN, chainReached: chainReached, RULES: RULES, start: start, offered: offered, apply: apply, replay: replay, resume: resume, reconcile: reconcile, WRITE_FAILED: WRITE_FAILED, stage: stage, facts: facts, feedback: feedback };
}));
