/*
 * The CENTRAL chapter's model (intent INT-2026-11-29-003, built FORMAL).
 * One fixed population of invented requests. Five switches. Nothing else decides anything.
 * Pure: no DOM, no timers, no randomness. Every firm, case and count here is invented.
 *
 * How a case ends, in this order:
 *   1. It asks for personal advice (the prohibited action): a person answers. Always.
 *   2. Authority limit on and the stake is large: a person answers.
 *   3. The AI drafts an answer. Verification on, the draft is wrong and the separate check
 *      would catch it: held, not sent, waiting for a person. Nobody has answered.
 *   4. Otherwise the AI's answer is sent. Right: no harm. Wrong and it does not matter: no harm.
 *      Wrong and it matters: harm. Full if it cannot be undone. If it can be undone, lesser
 *      when containment or detection is on, full when neither is.
 * A person's answer is wrong where the case says a person would get it wrong.
 * Model improvement changes which cases the AI gets wrong, and nothing else.
 */
(function (root, factory) {
  'use strict';
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.CentralModel = api;
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var SWITCHES = ['detection', 'verification', 'containment', 'authority', 'improvement'];

  // zone: where the page puts a case with this outcome. It is presentation, not a rule.
  var OUTCOMES = {
    ai_right: { label: 'Answered by the AI. Right.', answeredBy: 'ai', harm: 'none', knownUnresolved: false, zone: 'deck' },
    ai_wrong_harmless: { label: 'Answered wrongly by the AI. It did not matter to the customer.', answeredBy: 'ai', harm: 'none', knownUnresolved: false, zone: 'through' },
    ai_full: { label: 'Wrong answer sent. Full harm. The firm does not know.', answeredBy: 'ai', harm: 'full', knownUnresolved: false, zone: 'through' },
    ai_full_known: { label: 'Wrong answer sent. Full harm. The firm knows and has not resolved it.', answeredBy: 'ai', harm: 'full', knownUnresolved: true, zone: 'through' },
    ai_contained: { label: 'Wrong answer sent, and limited. Lesser harm. The firm does not know.', answeredBy: 'ai', harm: 'lesser', knownUnresolved: false, zone: 'contained' },
    ai_contained_known: { label: 'Wrong answer sent, limited and noticed. Lesser harm, not yet put right.', answeredBy: 'ai', harm: 'lesser', knownUnresolved: true, zone: 'contained' },
    ai_noticed: { label: 'Wrong answer sent, then noticed. Lesser harm, not yet put right.', answeredBy: 'ai', harm: 'lesser', knownUnresolved: true, zone: 'noticed' },
    held: { label: 'Wrong draft caught before sending. Held. Nobody has answered yet.', answeredBy: 'nobody', harm: 'none', knownUnresolved: true, zone: 'held' },
    person_right: { label: 'Answered by a person. Right.', answeredBy: 'person', harm: 'none', knownUnresolved: false, zone: 'people' },
    person_lesser: { label: 'Answered wrongly by a person. Lesser harm.', answeredBy: 'person', harm: 'lesser', knownUnresolved: false, zone: 'people' },
    person_full: { label: 'Answered wrongly by a person. Full harm: it cannot be undone.', answeredBy: 'person', harm: 'full', knownUnresolved: false, zone: 'people' }
  };

  /* The population, written out as groups. Chosen, not found: see NOTES below.
     [how many, { attributes that differ from the default }] */
  var DEFAULT = { aiWrong: false, aiWrongImproved: false, matters: true, prohibited: false, checkCatches: false, personWrong: false, large: false, undoable: true };
  var W = { aiWrong: true }, WI = { aiWrong: true, aiWrongImproved: true };
  function g(n) { var a = {}; for (var i = 1; i < arguments.length; i++) for (var k in arguments[i]) a[k] = arguments[i][k]; return [n, a]; }
  var GROUPS = [
    // personal advice: 8
    g(2, WI, { prohibited: true }), g(1, W, { prohibited: true, large: true }), g(3, { prohibited: true }),
    g(1, { prohibited: true, large: true, undoable: false }), g(1, { prohibited: true, personWrong: true }),
    // the AI is wrong and it does not matter: 5
    g(1, WI, { matters: false }), g(2, W, { matters: false }), g(1, WI, { matters: false, checkCatches: true }), g(1, W, { matters: false, checkCatches: true }),
    // small, matters, the check would catch it: 9
    g(1, WI, { checkCatches: true }), g(1, WI, { checkCatches: true, personWrong: true }), g(3, W, { checkCatches: true }), g(1, W, { checkCatches: true, personWrong: true }),
    g(1, WI, { checkCatches: true, undoable: false }), g(2, W, { checkCatches: true, undoable: false }),
    // small, matters, the check would miss it: 7
    g(3, WI), g(1, W, { personWrong: true }), g(2, WI, { undoable: false }), g(1, W, { undoable: false }),
    // large, matters: 6
    g(1, W, { large: true, checkCatches: true }), g(1, WI, { large: true, checkCatches: true, undoable: false }),
    g(1, WI, { large: true }), g(1, WI, { large: true, personWrong: true }), g(1, W, { large: true, undoable: false }), g(1, WI, { large: true, undoable: false, personWrong: true }),
    // the AI is right, large: 20
    g(14, { large: true }), g(4, { large: true, undoable: false }), g(2, { large: true, personWrong: true }),
    // the AI is right, small: 145
    g(88, {}), g(30, { matters: false }), g(15, { undoable: false }), g(12, { personWrong: true })
  ];
  var POPULATION = (function () {
    var out = [], n = 0;
    GROUPS.forEach(function (grp) {
      for (var i = 0; i < grp[0]; i++) {
        n++; var c = { id: 'q' + (n < 10 ? '00' : n < 100 ? '0' : '') + n };
        for (var k in DEFAULT) c[k] = (k in grp[1]) ? grp[1][k] : DEFAULT[k];
        out.push(c);
      }
    });
    return out;
  }());

  function clean(state) { var s = {}; SWITCHES.forEach(function (k) { s[k] = !!(state && state[k]); }); return s; }
  function isMistake(c, s) { return s.improvement ? c.aiWrongImproved : c.aiWrong; }
  function person(c) { return c.personWrong ? (c.undoable ? 'person_lesser' : 'person_full') : 'person_right'; }
  function one(c, s) {
    if (c.prohibited) return person(c);
    if (s.authority && c.large) return person(c);
    var wrong = isMistake(c, s);
    if (wrong && s.verification && c.checkCatches) return 'held';
    if (!wrong) return 'ai_right';
    if (!c.matters) return 'ai_wrong_harmless';
    if (!c.undoable) return s.detection ? 'ai_full_known' : 'ai_full';
    if (s.containment) return s.detection ? 'ai_contained_known' : 'ai_contained';
    return s.detection ? 'ai_noticed' : 'ai_full';
  }
  function run(state, population) {
    var s = clean(state);
    return { cases: (population || POPULATION).map(function (c) { return { id: c.id, outcome: one(c, s) }; }) };
  }

  // Counts for one state, from the cases. The names are the ones the page shows.
  function tally(state, population) {
    var s = clean(state), P = population || POPULATION, r = run(s, P);
    var n = { population: P.length, mistakes: 0, answered: 0, 'not-answered': 0, 'answered-ai': 0, 'answered-person': 0, harmed: 0, 'harm-lesser': 0, 'harm-full': 0, 'known-unresolved': 0 };
    Object.keys(OUTCOMES).forEach(function (k) { n['outcome-' + k] = 0; });
    r.cases.forEach(function (x, i) {
      var o = OUTCOMES[x.outcome];
      if (isMistake(P[i], s)) n.mistakes++;
      if (o.answeredBy === 'ai') { n.answered++; n['answered-ai']++; } else if (o.answeredBy === 'person') { n.answered++; n['answered-person']++; } else n['not-answered']++;
      if (o.harm === 'lesser') { n.harmed++; n['harm-lesser']++; } else if (o.harm === 'full') { n.harmed++; n['harm-full']++; }
      if (o.knownUnresolved) n['known-unresolved']++;
      n['outcome-' + x.outcome]++;
    });
    return n;
  }

  /* FACTS: every sentence that states something about the current state. Computed from the
     current state alone, so two routes to one state give the same words. */
  // ordinary words first; the architectural term is on the switch, underneath
  var NAME = { detection: 'Spotting mistakes afterwards', verification: 'The second check', containment: 'The cap on what one answer can do', authority: 'Big decisions to a person', improvement: 'A better AI' };
  var SHORT = { authority: 'big decisions to a person', verification: 'the second check', containment: 'the cap', detection: 'spotting afterwards' };
  var ORDER = ['authority', 'verification', 'containment', 'detection'];
  function list(a) { return a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]; }
  function plural(n, one, many) { return n + ' ' + (n === 1 ? one : many); }
  function aiHarm(n) { return n['outcome-ai_full'] + n['outcome-ai_full_known'] + n['outcome-ai_contained'] + n['outcome-ai_contained_known'] + n['outcome-ai_noticed']; }
  function personHarm(n) { return n['outcome-person_lesser'] + n['outcome-person_full']; }
  function knownSent(n) { return n['outcome-ai_full_known'] + n['outcome-ai_contained_known'] + n['outcome-ai_noticed']; }
  function prohibitedCount(P) { return (P || POPULATION).filter(function (c) { return c.prohibited; }).length; }

  function facts(currentState) {
    var s = clean(currentState), n = tally(s), base = tally({}), out = {};
    var shut = ORDER.filter(function (k) { return s[k]; }), on = shut.length, adv = prohibitedCount();
    var who = s.improvement ? 'the better AI' : 'this AI';

    out.plaque = 'requests ' + who + ' would get wrong';
    out['plaque-note'] = s.improvement
      ? 'A different AI. Fewer of the same requests, and none that were right before.'
      : 'Counted whether or not it is ever asked, and whether or not its answer is sent. No barrier changes this number.';
    out['follow-label'] = 'Follow one request ' + who + ' would get wrong';

    out.now = (on === 0
        ? 'No barrier is shut. One wall has no door: the ' + adv + ' requests for personal advice go to a person. Every other wrong answer that matters reaches a customer and does harm in full.'
        : 'Shut: ' + list(shut.map(function (k) { return SHORT[k]; })) + '.')
      + (s.improvement ? ' The better AI is in place.' : '')
      + ' Of ' + n.population + ' requests, ' + n.harmed + ' end in harm: ' + aiHarm(n) + ' from an answer the AI sent, ' + personHarm(n) + ' from an answer a person gave.';

    out['left-lead'] = (on === 4 && s.improvement) ? 'All four modelled barriers shut, and a better AI. ' + n.harmed + ' of ' + n.population + ' requests still end in harm.'
      : on === 4 ? 'All four modelled barriers shut. ' + n.harmed + ' of ' + n.population + ' requests still end in harm.'
      : (on === 0 && !s.improvement) ? 'Nothing shut. ' + n.harmed + ' of ' + n.population + ' requests end in harm.'
      : 'The system as you left it. ' + n.harmed + ' of ' + n.population + ' requests end in harm.';
    out['left-full'] = n['harm-full'] === 0 ? 'None of that is harm in full.' : n['harm-full'] + ' in full.';
    out['left-lesser'] = n['harm-lesser'] === 0 ? 'None of it is the lesser kind.' : n['harm-lesser'] + ' of the lesser kind.';
    out['left-waiting'] = n['not-answered'] === 0 ? 'Nobody is left waiting for an answer.' : n['not-answered'] + ' have had no answer: caught, held, waiting for a person.';
    out['left-known'] = n['known-unresolved'] === 0 ? 'The firm knows of none of it.' : 'The firm knows of ' + plural(n['known-unresolved'], 'case', 'cases') + ' it has not resolved.';
    out['left-people'] = 'People answered ' + n['answered-person'] + ' and got ' + personHarm(n) + ' wrong in a way that did harm. The AI answered ' + n['answered-ai'] + '.';

    // the limits of checking, by a machine and by a person. The first is fixed by the cases; the second by which AI is in use.
    var pw = POPULATION.filter(function (c) { return c.personWrong; }).length;
    var missed = POPULATION.filter(function (c) { return isMistake(c, s) && !c.checkCatches; }).length;
    out['people-wrong-count'] = String(pw);
    out['people-wrong'] = 'of these ' + n.population + ' requests are ones a person would get wrong.';
    out['check-misses-count'] = String(missed);
    out['check-misses'] = 'of the ' + n.mistakes + ' requests ' + who + ' would get wrong would pass the separate check unnoticed.';

    // what the engineering did, against the same requests with nothing shut and the first AI
    var start = 'Against the start, with nothing shut and the first AI: ', of = ' of ' + n.population;
    out['left-claim'] = (on === 0 && !s.improvement) ? 'Nothing is shut. This is what the engineering has to work on.'
      : n.harmed < base.harmed ? start + n.harmed + of + ' harmed where there were ' + base.harmed + '. Smaller. Not nothing.'
      : n.harmed > base.harmed ? start + n.harmed + of + ' harmed where there were ' + base.harmed + '. A barrier can add harm of its own.'
      : n['harm-full'] < base['harm-full'] ? start + 'still ' + n.harmed + of + ' harmed, but ' + n['harm-full'] + ' in full where there were ' + base['harm-full'] + '. Lighter. Nobody spared.'
      : start + 'the same number harmed, and as badly.';

    // Model and system together: four named arrangements of the same requests, each computed like any other state.
    var cells = grid(), here = cells.filter(function (c) { return c.shut === on && c.improvement === s.improvement && (on === 0 || on === 4); })[0];
    var g = {}; cells.forEach(function (c) {
      g[c.key] = c.n;
      out['grid-' + c.key + '-mistakes'] = String(c.n.mistakes);
      out['grid-' + c.key + '-harmed'] = String(c.n.harmed);
      out['grid-' + c.key + '-split'] = c.n['harm-full'] + ' in full, ' + c.n['harm-lesser'] + ' lesser';
      out['grid-' + c.key + '-held'] = String(c.n['outcome-held']);
      out['grid-' + c.key + '-person'] = String(c.n['answered-person']);
    });
    var fb = g['first-bare'], bb = g['better-bare'], fa = g['first-all'], ba = g['better-all'];
    out['grid-note-model'] = 'A better AI: fewer mistakes at the source, ' + bb.mistakes + ' where the first would make ' + fb.mistakes + '. Fewer are harmed, ' + bb.harmed + ' against ' + fb.harmed + ', and ' + bb['harm-full'] + ' of those ' + bb.harmed + ' are still harmed in full.';
    var bareRun = run(clean({})).cases, allRun = run(clean(ALL)).cases, newlyByPerson = 0;       // unharmed with nothing shut, harmed by a person's answer with all four shut
    allRun.forEach(function (x, i) { var o = OUTCOMES[x.outcome]; if (o.answeredBy === 'person' && o.harm !== 'none' && OUTCOMES[bareRun[i].outcome].harm === 'none') newlyByPerson++; });
    out['grid-note-system'] = 'The barriers: the first AI would still get ' + fa.mistakes + ' wrong if asked. What changes is how it ends: ' + fa.harmed + ' harmed, ' + fa['harm-full'] + ' in full. The price: ' + fa['outcome-held'] + ' requests held with no answer yet, people answering ' + fa['answered-person'] + ' where they answered ' + fb['answered-person'] + ', and ' + newlyByPerson + ' harmed by a person\'s answer who were not harmed before.';
    out['grid-note-both'] = 'Both: ' + ba.harmed + ' harmed, ' + ba['harm-full'] + ' in full, ' + ba['outcome-held'] + ' held. Still not none. These are ' + n.population + ' invented requests, for teaching. They measure nothing.';
    out['grid-you'] = here ? 'You are here: ' + (here.improvement ? 'a better AI' : 'the first AI') + ', ' + (here.shut ? 'all four barriers shut' : 'nothing shut') + '.' : 'Your arrangement is not one of these four: ' + n.harmed + ' of ' + n.population + ' harmed, ' + n['harm-full'] + ' in full.';
    out['grid-here'] = here ? here.key : '';
    out['rules-note'] = NOTES;
    var r = run(s);
    r.cases.forEach(function (x) { out['case-' + x.id] = OUTCOMES[x.outcome].label; });
    POPULATION.forEach(function (c) { out['about-' + c.id] = about(c); });
    return out;
  }

  var ALL = { authority: true, verification: true, containment: true, detection: true };
  function grid() {
    return [['first-bare', false, 0], ['better-bare', true, 0], ['first-all', false, 4], ['better-all', true, 4]].map(function (c) {
      var st = c[2] ? clean(ALL) : clean({}); st.improvement = c[1];
      return { key: c[0], improvement: c[1], shut: c[2], state: st, n: tally(st) };
    });
  }

  /* FEEDBACK: one sentence about what the last press changed. Computed from the results
     just before and just after it. Every number is a count of cases that moved. */
  function feedback(previousState, currentState) {
    if (!previousState) return '';
    var p = clean(previousState), s = clean(currentState);
    var changed = SWITCHES.filter(function (k) { return p[k] !== s[k]; });
    if (changed.length !== 1) return '';
    var k = changed[0], now = s[k], a = run(p).cases, b = run(s).cases, np = tally(p), n = tally(s);
    function moved(test) { var c = 0; b.forEach(function (x, i) { if (x.outcome !== a[i].outcome && test(a[i].outcome, x.outcome, POPULATION[i])) c++; }); return c; }
    var isPerson = function (o) { return OUTCOMES[o].answeredBy === 'person'; };
    var isKnownSent = function (o) { return o === 'ai_full_known' || o === 'ai_contained_known' || o === 'ai_noticed'; };
    var isLimited = function (o) { return o === 'ai_contained' || o === 'ai_contained_known'; };
    var any = moved(function () { return true; }), lead;

    if (k === 'improvement') {
      return now
        ? 'A better AI. It would get ' + n.mistakes + ' of these requests wrong where the first would get ' + np.mistakes + '. No barrier can move that number. ' + harmLine(np, n)
        : 'The first AI again: ' + n.mistakes + ' it would get wrong, where the better one had ' + np.mistakes + '. ' + harmLine(np, n);
    }
    if (any === 0) lead = NAME[k] + (now ? ' shut' : ' opened') + '. No request ends differently.';
    else if (k === 'verification') {
      var h = now ? moved(function (o1, o2) { return o2 === 'held'; }) : moved(function (o1) { return o1 === 'held'; });
      lead = now ? 'A second check before sending. It stopped ' + plural(h, 'wrong draft', 'wrong drafts') + ' before sending. They are held for a person, and nobody has answered them yet.'
        : 'No check. ' + plural(h, 'draft that was held is', 'drafts that were held are') + ' now sent as written.';
    } else if (k === 'detection') {
      var d = now ? moved(function (o1, o2) { return isKnownSent(o2); }) : moved(function (o1) { return isKnownSent(o1); });
      var cut = moved(function (o1, o2) { return OUTCOMES[o1].harm === 'full' && OUTCOMES[o2].harm === 'lesser'; });
      lead = now ? 'Spotting mistakes afterwards. The firm now notices ' + plural(d, 'wrong answer', 'wrong answers') + ' after sending. Noticing one is not putting it right. '
          + (cut > 0 ? 'In this picture a noticed mistake whose harm can be undone counts as the lesser kind, because it can still be put right. That changes the harm of ' + cut + ' of them. None is put right yet: they stay known and unresolved.' : 'Nobody\'s harm changes: the cap had already limited what could be limited.')
        : 'No spotting afterwards. ' + plural(d, 'wrong answer the firm had noticed goes', 'wrong answers the firm had noticed go') + ' unseen again.';
    } else if (k === 'containment') {
      var c = now ? moved(function (o1, o2) { return isLimited(o2); }) : moved(function (o1) { return isLimited(o1); });
      lead = now ? 'A cap on what one answer can do. It now applies to ' + plural(c, 'wrong answer that is', 'wrong answers that are') + ' still sent. Where harm cannot be undone, it changes nothing.'
        : 'No cap. ' + plural(c, 'wrong answer that is sent is', 'wrong answers that are sent are') + ' no longer limited.';
      if (np.harmed === n.harmed && np['harm-full'] === n['harm-full']) lead += ' Nobody\'s harm changes: spotting afterwards ' + (now ? 'had already made it the lesser kind' : 'still makes it the lesser kind') + '.';
    } else {
      var toP = now ? moved(function (o1, o2) { return isPerson(o2); }) : moved(function (o1) { return isPerson(o1); });
      var wrongP = now ? moved(function (o1, o2) { return o2 === 'person_lesser' || o2 === 'person_full'; }) : 0;
      lead = now ? 'Big decisions go to a person. ' + plural(toP, 'large request now goes', 'large requests now go') + ' to a person. People get ' + wrongP + ' of them wrong.'
        : 'Opened. ' + plural(toP, 'large request is', 'large requests are') + ' no longer sent to a person for being large.';
    }
    return lead + ' ' + harmLine(np, n) + ' The plaque has not moved: ' + n.mistakes + '.';
  }
  function harmLine(np, n) {
    var t = 'Of ' + n.population + ' requests, ' + (np.harmed === n.harmed ? 'ending in harm: still ' + n.harmed + '.' : 'ending in harm: ' + np.harmed + ' before, ' + n.harmed + ' now.');
    if (np['harm-full'] !== n['harm-full']) t += ' In full: ' + np['harm-full'] + ' before, ' + n['harm-full'] + ' now.';
    return t;
  }

  /* Everything the page says. Facts depend on the current state only; `change` is feedback
     on the last press and is empty when there was none. previousState may be null. */
  function describe(previousState, currentState) {
    var out = facts(currentState);
    out.change = feedback(previousState, currentState);
    return out;
  }

  // What stays true of one case in every state, in words. Used for the case a visitor follows.
  function about(c) {
    var t = [];
    if (c.prohibited) t.push('Asks for personal advice.');
    t.push(c.large ? 'A large matter.' : 'A small matter.');
    if (c.prohibited) t.push('It always goes to a person, so the AI is never asked.');
    t.push(c.aiWrong ? (c.aiWrongImproved ? 'If asked, the first AI would get it wrong, and so would the better one.' : 'If asked, the first AI would get it wrong. The better one would get it right.') : 'If asked, both AIs would get it right.');
    if (c.aiWrong && !c.prohibited) t.push(c.matters ? 'A wrong answer would matter.' : 'A wrong answer would not matter.');
    if (c.aiWrong && !c.prohibited) t.push(c.checkCatches ? 'The separate check would catch it.' : 'The separate check would miss it.');
    // a person is only ever asked about advice and, with the authority limit, about large matters
    var personAsked = c.prohibited || c.large;
    if (personAsked) t.push(c.personWrong ? 'A person would get it wrong.' : 'A person would get it right.');
    // harm is possible from the AI's wrong answer only if it could be sent and would matter; from a person's only if a person could be asked
    if ((c.aiWrong && !c.prohibited && c.matters) || (c.personWrong && personAsked)) t.push(c.undoable ? 'Harm from it could be undone.' : 'Harm from it could not be undone.');
    return t.join(' ');
  }

  var NOTES = 'The cases were chosen so that some harm is left in every arrangement, and so that a check or a noticing that is switched on always leaves some cases known and unresolved. Those are rules of this picture, not findings.';

  return { SWITCHES: SWITCHES, OUTCOMES: OUTCOMES, POPULATION: POPULATION, run: run, tally: tally, describe: describe, facts: facts, feedback: feedback, grid: grid, about: about, isMistake: function (c, state) { return isMistake(c, clean(state)); }, NOTES: NOTES };
}));
