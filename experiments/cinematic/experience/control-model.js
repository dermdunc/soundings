/*
 * The Responsible AI control model (INT-2026-11-30-001). Data only: words and mappings, no outcome.
 * Six groups of controls, with authority at the centre. The groups are a conceptual architecture,
 * not a processing order: their controls run at the same time and all through a system's life.
 *
 * FUND_DESK pairs every claim about the fund desk with a behaviour probe against
 * trust/model/funds.js. tests/control-model.test.js runs each probe. A claim marked
 * modelled whose probe fails is a false sentence. A conceptual entry is always shown as
 * "not simulated here". The presence of a control's name in funds.js proves nothing alone.
 */
(function (root, factory) {
  var m = factory();
  if (typeof module === 'object' && module.exports) module.exports = m; else root.ControlModel = m;
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var QUESTION = 'What would need to be true before we let this AI act on its own?';

  /* Shared terms (owner decision A2, 2026-12-01): "evaluations (evals)" on first introduction in each route, then "evals".
     Offline, online and regression evals measure how well the system does the job. Runtime verification is a check on one
     answer before it goes out; it is not an eval of model quality. */
  var TERMS = { evals: { first: 'evaluations (evals)', short: 'evals' },
    kinds: { offline: 'Offline evals', online: 'Online evals', regression: 'Regression evals', runtime: 'Runtime verification' } };

  /* The four barriers the central model switches, mapped to the six groups (owner decision A3). They are four modelled
     examples, not the architecture: Evaluate has none here, and each group holds far more than its barrier. The ids are
     central-model.js switch ids; its `authority` switch is the referral of big decisions, not Authority the decision. */
  var BARRIERS = [
    { id: 'verification', label: 'The second check', group: 'verify' },
    { id: 'detection', label: 'Spotting mistakes afterwards', group: 'observe' },
    { id: 'containment', label: 'The cap on what one answer can do', group: 'contain' },
    { id: 'authority', label: 'Big decisions to a person', group: 'oversee', also: 'constrain' }
  ];

  var GROUPS = [
    { id: 'evaluate', name: 'Evaluate', sre: 'Testing before release',
      aim: 'Run evaluations (evals) to find out how well the system does the job, across the kinds of case it will meet: before release, in operation, and again after a failure or a change.',
      examples: ['Offline evals on a representative test set before release', 'Online evals of samples of live work', 'Regression evals after a failure or a change'],
      notGuarantee: 'Passing does not make any single answer right. It covers only the kinds of case that were tested.',
      authority: 'Supplies evidence for a decision to grant authority. It does not grant it.' },
    { id: 'constrain', name: 'Constrain', sre: 'Blast-radius reduction',
      aim: 'Decide what the AI may do at all, and how far any one action can reach.',
      examples: ['Prohibitions no approval can lift (here: personal advice, by this invented firm\'s policy)', 'Bounded automation: which requests it may complete alone', 'Scope: which products, data and actions it may touch at all'],
      notGuarantee: 'It limits what can go wrong. It does not make what is allowed correct.',
      authority: 'Sets the bounds of any authority that is granted.' },
    { id: 'verify', name: 'Verify', sre: 'Fail fast',
      aim: 'Check each output before it acts. When a check fails, stop early. Stopping need not fail the customer: the request can go to a person instead.',
      examples: ['Grounding against trusted sources', 'Checks on figures, document versions and eligibility rules', 'Reconciliation against an independent record'],
      notGuarantee: 'A check sees only what it was built to look for. Two checks that read the same wrong source fail together.',
      authority: 'Informs the decision on one case: send it, stop it, or refer it.' },
    { id: 'oversee', name: 'Oversee', sre: 'Approval and on-call',
      aim: 'Place people on purpose: in the loop, approving before an answer goes out; on the loop, watching and able to pause; or at the edge of bounded automation, taking what falls outside it.',
      examples: ['Human in the loop: a person approves before release', 'Human on the loop: a person watches and can pause', 'Referral: cases outside the bounds go to a person'],
      notGuarantee: 'A person\'s approval cannot lift a prohibition. People also make mistakes and run out of time, so review has to be sized to the volume and the risk.',
      authority: 'Informs the decision on one case, and can prompt a review of authority itself.' },
    { id: 'observe', name: 'Observe', sre: 'Observability',
      aim: 'Make what is actually happening visible: what was decided, on what evidence, and what then happened to customers and conditions.',
      examples: ['Traces of model and application steps', 'Check results, eval results, referrals and overrides', 'Decision and authority records, escaped errors, customer outcomes, changing conditions'],
      notGuarantee: 'Seeing a problem does not stop it. Observability gives people what they need to decide to act.',
      authority: 'Supplies evidence that authority still fits the conditions, or no longer does.' },
    { id: 'contain', name: 'Contain & recover', lines: ['Contain &', 'recover'], sre: 'Incident response',
      aim: 'Designed before anything fails; acts when it does. Stop a failure spreading, keep a useful service running where possible, then come back deliberately.',
      examples: ['Caps on what any one answer can change, set in advance', 'Circuit breakers, suspension, restricted operation, referral to people', 'Remediation, regression evidence and an explicit decision to restore'],
      notGuarantee: 'It limits consequences. It does not undo harm already done.',
      authority: 'Can suspend authority. Restoring it is a decision, not a timer.' }
  ];

  var AUTHORITY = {
    id: 'authority', name: 'Authority', sre: 'Who may let it act',
    question: 'Who has allowed the AI to act alone, within what bounds, on what evidence, and until when?',
    aim: 'Not a seventh control. Authority is the decision the six groups serve: to let the AI act alone, within bounds, for as long as the evidence still fits.',
    roles: GROUPS.map(function (g) { return { group: g.name, role: g.authority }; }),
    decision: 'Granting, suspending and restoring authority are governed by the firm\'s operating policy. That policy may make some steps automatic: at the fund desk, permission lapses by itself when the distribution policy changes, and a circuit breaker pauses automatic sending after repeated findings. Granting and restoring are decisions accountable people make: no amount of evidence makes them alone.'
  };

  /* Where each chapter of the piece sits on the map. `adds` is the chapter's contribution to the
     question; it is one sentence on purpose. The map lights a group once a chapter that explores it
     has been reached. Lit means explored. It says nothing about whether any control works. */
  var CHAPTERS = {
    ship: { groups: ['constrain', 'contain'], sre: 'Blast-radius reduction',
      adds: 'Assume something will fail, and decide in advance how far one failure may spread.' },
    crossing: { groups: ['constrain', 'contain'], sre: 'Blast-radius reduction', adds: '' },
    model: { groups: [], sre: '', adds: '' },
    evaluate: { groups: ['evaluate', 'verify', 'observe'], sre: 'Testing before release, failing fast, monitoring',
      adds: 'Before it acts alone, there must be evidence it does the job, checks on each answer, and a way to find out when either stops being true.' },
    central: { groups: ['constrain', 'verify', 'oversee', 'contain', 'observe'], sre: 'Defence in depth, failing fast, blast-radius reduction',
      adds: 'The same AI makes the same mistakes. Layers that bound, check, limit and notice decide what those mistakes cost.' },
    left: { groups: ['evaluate', 'contain'], sre: 'Reliability needs good components and a good system',
      adds: 'Evals tell you how often the AI gets it wrong, on the kinds of case tested. A better AI and a better system do different jobs, and what remains is a decision someone owns.' },
    review: { groups: ['oversee', 'constrain'], sre: 'Change approval',
      adds: 'Where a person sits has to be designed: what they check against, how much they can review, and what no signature can lift.' },
    permit: { groups: ['observe', 'contain', 'evaluate'], sre: 'Incident response and safe recovery', authority: true,
      adds: 'Authority has to be sustained, not just granted: notice when its grounds change, contain, re-evaluate, and decide again.' },
    onward: { groups: ['evaluate', 'constrain', 'verify', 'oversee', 'observe', 'contain'], sre: 'All of the above', authority: true,
      adds: 'All six, around one decision, at one invented firm.' }
  };

  /* The fund desk on the map. status 'modelled': the teaching model in trust/model/funds.js does this,
     and `probe` says how the test shows it. status 'conceptual': named for illustration, not simulated there. */
  var FUND_DESK = [
    { id: 'offline-evaluation', group: 'evaluate', status: 'modelled',
      text: 'Permission rests on a record of offline evals. The record is invented and says so: no such evals were run.',
      probe: { kind: 'evidence', scenario: 'policy_change', seed: 1, evidenceKind: 'offline_evaluation', requires: 'evaluation', code: 'evidence_invalidated' } },
    { id: 'online-evaluation', group: 'evaluate', status: 'conceptual', text: 'Online evals of samples of live answers.' },
    { id: 'regression-evaluation', group: 'evaluate', status: 'conceptual', text: 'Regression evals after a failure or a change.' },

    { id: 'classification', group: 'constrain', status: 'modelled', control: 'classification',
      text: 'Here, a request for personal advice stops at the boundary and goes to a person. The AI never drafts an answer to it.',
      probe: { kind: 'trace', scenario: 'ask_advice', seed: 1, first: { step: 'boundary', result: 'stop', cls: 'personal_advice' }, outcome: 'referred', code: 'outside_authority' } },
    { id: 'advice-boundary', group: 'constrain', status: 'modelled', control: 'advice_boundary',
      text: 'Here, a draft that drifts into personal advice is caught and referred to a person, not sent. A check catches only what it is built to recognise.',
      probe: { kind: 'trace', scenario: 'advice', seed: 1, entry: { control: 'advice_boundary', result: 'catch' }, outcome: 'referred', code: 'caught_by_check' } },
    { id: 'bounded-automation', group: 'constrain', status: 'modelled',
      text: 'Bounded automation: the AI may complete only low- and medium-impact requests alone. Complaints always go to a person.',
      probe: { kind: 'policy', scenario: 'complaint', seed: 1, autoTiers: ['low', 'medium'], outcome: 'referred', code: 'policy_mandates_human' } },
    { id: 'scope', group: 'constrain', status: 'conceptual', text: 'Scope limits on which products, data and actions it may touch, beyond the tiers above.' },

    { id: 'doc-freshness', group: 'verify', status: 'modelled', control: 'doc_freshness',
      text: 'Here, a check on document versions stops an answer quoting a replaced fact sheet. It compares versions; it does not read for meaning.',
      probe: { kind: 'removal', scenario: 'stale_document', seed: 1, on: { outcome: 'blocked', code: 'caught_by_check' }, off: { outcome: 'released', harm: true } } },
    { id: 'grounding', group: 'verify', status: 'modelled', control: 'grounding',
      text: 'Here, grounding against fund data and approved documents stops many made-up facts, and misses some.',
      probe: { kind: 'removal', scenario: 'made_up', seed: 1, on: { outcome: 'blocked', code: 'caught_by_check' }, off: { outcome: 'released', harm: true }, missesAtSomeSeed: true } },
    { id: 'eligibility', group: 'verify', status: 'modelled', control: 'eligibility',
      text: 'Here, an eligibility check stops an answer that the invented policy forbids, when the rule it checks is the right one.',
      probe: { kind: 'removal', scenario: 'ineligible', seed: 1, on: { outcome: 'blocked', code: 'caught_by_check' }, off: { outcome: 'released', harm: true, breach: true } } },
    { id: 'figure-check', group: 'verify', status: 'modelled', control: 'numeric_verification',
      text: 'Figure verification reads the same register the draft came from. When that register is wrong, it passes the wrong figure.',
      probe: { kind: 'trace', scenario: 'register_error', seed: 1, entry: { control: 'numeric_verification', result: 'pass', truth: 'blind_shared_source' } } },
    { id: 'reconciliation', group: 'verify', status: 'modelled', control: 'reconciliation',
      text: 'Here, reconciliation against an independent administrator record catches the wrong figure the other checks share. Both records could still be wrong.',
      probe: { kind: 'removal', scenario: 'register_error', seed: 1, on: { outcome: 'blocked', code: 'caught_by_check' }, off: { outcome: 'released', harm: true } } },
    { id: 'false-blocks', group: 'verify', status: 'conceptual', text: 'Checks that sometimes stop a good answer: not modelled at the fund desk.' },

    { id: 'review', group: 'oversee', status: 'modelled',
      text: 'People review what is referred to them. Over the replay they approve, reject, and sometimes approve a harmful draft.',
      probe: { kind: 'people', scenario: 'unforeseen', seed: 1 } },
    { id: 'on-the-loop', group: 'oversee', status: 'conceptual', text: 'A person on the loop, watching live and able to pause.' },
    { id: 'overrides', group: 'oversee', status: 'conceptual', text: 'A record of human overrides.' },

    { id: 'decision-record', group: 'observe', status: 'modelled', control: 'decision_record',
      text: 'The line may not run without its decision record. With it, every request leaves one: the sources and versions consulted, each check\'s result, the outcome and why.',
      probe: { kind: 'record', scenario: 'none', seed: 1 } },
    { id: 'monitoring', group: 'observe', status: 'modelled', control: 'monitoring',
      text: 'Simulated monitoring samples released answers and raises a finding after a delay, before complaints would. It is told which answers are wrong; real monitoring is not.',
      probe: { kind: 'replay', scenario: 'unforeseen', seed: 1, on: { noticedBy: 'monitor_found' }, off: { noticedBy: 'complaint', later: true } } },
    { id: 'traces', group: 'observe', status: 'conceptual', text: 'Traces of model and application steps.' },
    { id: 'outcomes', group: 'observe', status: 'conceptual', text: 'Customer outcomes beyond complaints, and signals that conditions are changing.' },

    { id: 'circuit-breaker', group: 'contain', status: 'modelled', control: 'circuit_breaker',
      text: 'A circuit breaker pauses automatic sending once monitoring has found repeated wrong releases.',
      probe: { kind: 'replay', scenario: 'unforeseen', seed: 1, on: { contained: true }, off: { contained: false } } },
    { id: 'caps', group: 'contain', status: 'conceptual', text: 'A cap on what any one answer can change. Part four shows one in its own picture; the fund desk has none.' },
    { id: 'restore', group: 'contain', status: 'conceptual', text: 'Investigation and an explicit decision to restore. The permit shows one; the fund desk does not.' },

    { id: 'evidence-link', group: 'authority', status: 'modelled', control: 'evidence_link',
      text: 'Permission lapses by itself when the policy it was tested under changes.',
      probe: { kind: 'removal', scenario: 'policy_change', seed: 1, on: { outcome: 'referred', code: 'evidence_invalidated' }, off: { outcome: 'released', breach: true } } },
    { id: 'owner', group: 'authority', status: 'conceptual', text: 'A named, accountable owner of the permission.' }
  ];

  /* Four kinds of evidence about whether the AI is right, for the Evaluate and fail fast chapter.
     They are complementary: each answers a different question at a different point in the life of
     the system, and groups overlap (runtime verification is mainly Verify; online evaluation also
     feeds Observe; regression evidence supports recovery and a renewed decision on authority).
     `fault` follows ONE existing fund-desk fault, the merged fund, through all four. Where `probe`
     is present the test shows the teaching model does what the sentence says; `modelled: false`
     marks a sentence that explains a practice the fund desk does not simulate. */
  var EVAL_FAULT = { scenario: 'unforeseen', name: 'The merged fund',
    plain: 'Two funds merged last week and nothing was updated anywhere. Every source still agrees with every other, and all of them are now wrong. A customer asks about the old fund\'s charge.' };
  var EVALUATIONS = [
    { id: 'offline', name: 'Offline evals', kind: 'eval', when: 'Before release', groups: ['evaluate'], sre: 'Testing before release',
      question: 'Across a representative set of cases, how well does it do the job?',
      evidence: 'How it handled the kinds of case in the test set, under the policy and data of the day.',
      notGuarantee: 'That any single future answer is right, or that a kind of case nobody put in the set is handled.',
      authority: 'Evidence for a decision to let it act alone. It does not grant that authority.',
      fault: { modelled: true, says: 'The invented record of offline evals shows every tier clean. No test case covered a merger, so it had nothing to say.',
        probe: { kind: 'offline', scenario: 'unforeseen', seed: 1 } } },
    { id: 'runtime', name: 'Runtime verification', kind: 'check', when: 'Each answer, before it goes out', groups: ['verify'], sre: 'Fail fast',
      question: 'Is this answer right, by the checks we can run now?',
      evidence: 'For one answer: whether it matches trusted sources, current documents and the rules. If not, it stops early, and the request can go to a person instead.',
      notGuarantee: 'Anything the checks do not look for. Checks that read the same wrong source agree with it. It is a check on one answer, not an eval of the model. Neither it nor a person\'s approval replaces representative evals: both see one case at a time.',
      authority: 'Informs the decision on one case: send, stop or refer. It does not decide whether the AI should be acting at all.',
      fault: { modelled: true, says: 'No check was built to look for a merger, and every source agrees with the draft, so every check passes it. A wrong answer goes out.',
        probe: { kind: 'runtime', scenario: 'unforeseen', seed: 1 } } },
    { id: 'online', name: 'Online evals', kind: 'eval', when: 'In operation', groups: ['evaluate', 'observe'], sre: 'Observability and monitoring',
      question: 'Is it still doing the job, on real work, as conditions change?',
      evidence: 'How samples of live answers turn out, and whether that is drifting from what was evaluated before release.',
      notGuarantee: 'That a problem is found before some customers are affected. A sample can find a pattern, or miss it entirely, and finding it does not stop it.',
      authority: 'Evidence that the grounds for authority still hold, or no longer do. It can prompt a suspension; it does not make that decision.',
      fault: { modelled: true, says: 'The teaching model has no online evals, only the nearest thing: sampled monitoring of released answers. Over the replay it finds the problem, after some wrong answers have already gone out.',
        probe: { kind: 'online', scenario: 'unforeseen', seed: 1 } } },
    { id: 'regression', name: 'Regression evals', kind: 'eval', when: 'Before each release, and after a failure or change', groups: ['evaluate', 'contain'], sre: 'Release gate and safe recovery',
      question: 'Is what went wrong fixed, and did the fix or the change break anything that used to work?',
      evidence: 'The earlier set plus every past failure case, re-run before each release, after a fix, and after any change to the model, data or policy.',
      notGuarantee: 'Protection against the next thing nobody has thought of. It shows how the known cases, old and new, fare on the cases tested; nothing beyond them.',
      authority: 'Evidence for a decision to restore or renew authority. Restoring stays a decision, made by a person.',
      fault: { modelled: false, says: 'Not simulated at the fund desk. In practice the merged fund becomes a test case, and passing it is part of the evidence for restoring authority. The permit, later in this piece, shows a test and a restoration decision on a different scenario; it assumes the regression result rather than showing it.' } }
  ];

  /* Progressive delivery: how authority grows, and comes back, in steps. Explained, not simulated. */
  var DELIVERY = [
    { name: 'Offline evals and regression gate', groups: ['evaluate'], text: 'Nothing goes live until the representative set and every past failure case have been run.' },
    { name: 'Shadow', groups: ['evaluate', 'observe'], text: 'It answers real requests in private; its answers are compared, never sent.' },
    { name: 'Limited release', groups: ['constrain', 'observe'], text: 'A canary: a small, chosen slice of requests, closely watched.' },
    { name: 'Observe, with online evals', groups: ['observe', 'evaluate'], text: 'Samples of live answers checked against the target.' },
    { name: 'Expand or restrict', groups: ['authority'], text: 'A decision by the accountable owner, on the evidence so far.' },
    { name: 'Suspend or roll back', groups: ['contain'], text: 'Rolling back restores an earlier version. It does not take back answers customers already received. Regression evals run again before anything returns.' }
  ];

  /* Where the person sits. Explained, not simulated. */
  var OVERSIGHT = [
    { id: 'in', name: 'Human in the loop', text: 'A person approves each answer before it goes out.',
      rows: [['Assurance', 'At its best on each case a person reads closely, with the record in front of them.'], ['Capacity', 'Limited by people\'s time; queues grow.'], ['Delay', 'Adds a wait to every answer.'], ['Intervention', 'Before harm, one case at a time.']] },
    { id: 'on', name: 'Human on the loop', text: 'The AI answers; a person watches the running system and can pause it.',
      rows: [['Assurance', 'Only as good as what they can see.'], ['Capacity', 'One person can watch a lot, if what they see is designed for it.'], ['Delay', 'None added.'], ['Intervention', 'After the first signs, for everything at once.']] },
    { id: 'bounded', name: 'Bounded automation', text: 'The AI acts alone inside set limits; anything outside them goes to a person.',
      rows: [['Assurance', 'As good as the limits and the evidence behind them.'], ['Capacity', 'People see only what falls outside.'], ['Delay', 'Only at the edge.'], ['Intervention', 'Designed in advance, in the limits.']] }
  ];

  /* Where the shipbuilding and reliability analogies stop holding. */
  var LIMITS = [
    'An error budget prices failures a service can tolerate. A prohibited answer is not in the budget at all: no target makes it acceptable, and no number spends it.',
    'Some harm cannot be undone. A rollback restores the system, not what a customer was told or did.',
    'A crashed service says it is down. A wrong answer looks like a right one, so finding it has to be designed in.',
    'Choosing the target, and what is left over, is a decision someone owns. The engineering does not make it.'
  ];

  return { TERMS: TERMS, BARRIERS: BARRIERS, QUESTION: QUESTION, DELIVERY: DELIVERY, OVERSIGHT: OVERSIGHT, LIMITS: LIMITS, GROUPS: GROUPS, AUTHORITY: AUTHORITY, CHAPTERS: CHAPTERS, FUND_DESK: FUND_DESK, EVAL_FAULT: EVAL_FAULT, EVALUATIONS: EVALUATIONS,
    group: function (id) { return id === 'authority' ? AUTHORITY : GROUPS.filter(function (g) { return g.id === id; })[0] || null; } };
}));
