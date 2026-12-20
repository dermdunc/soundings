// Play P1's room model (INT-2026-12-03-002). Executable acceptance checks C1-C3, written before the model and revised
// after the intent critique (.hekton/intents/INT-2026-12-03-002/reviews/). An exhaustive walk of every offered action
// sequence from the start to a signed handover, with checks on every state and every step. No DOM, no network.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const R = require(path.join(ROOT, 'site/play/room-model.js'));
const P = require(path.join(ROOT, 'experiments/cinematic/experience/permit-model.js'));

const CLASSES = ['single_tested', 'several_tested', 'multi_fund', 'new_fund', 'advice'];
const SHIFT_ACTIONS = ['open_record', 'keep', 'restrict_multi', 'suspend_all', 'end'];
const OWNER_ACTIONS = ['change', 'restore_early', 'test', 'restrict', 'leave'];
// Verdict and score words. Phrases, so that honest cost lines ("service is lost", "passed to an adviser") stay allowed.
const BANNED = /\b(score[sd]?|points?|win|wins|winning|you won|you lose|you lost|rank(ed|ing)?|total|success(ful)?|failure|verdict|best|optimal|right choice|wrong choice|grade[sd]?|well done|congratulations|you passed|you failed|safe|safely|error budget)\b/i;
// While the record is closed, none of this may appear anywhere the player can read (Codex F7).
const HIDDEN = /outside the (current )?permit|within the permit|breach|ai_(outside|within)|inScope|spots the tested fund|against the configured rule|record contradicts|went to the AI/i;

/* Every path from the start to a signed handover. In the handover every reason is walked with the first condition, and
   the first reason with every condition; then the run is signed. */
function walk(visit) {
  let paths = 0;
  const go = (st, seq) => {
    visit(st, seq);
    const ph = R.phase(st);
    if (ph === 'signed') { paths++; return; }
    if (ph === 'handover') {
      const picks = R.picks(st);
      if (picks.reason && picks.condition) return go(R.apply(st, 'sign'), seq.concat('sign'));
      const want = !picks.reason ? 'reason:' : 'condition:';
      for (const a of R.offered(st).filter((x) => x.startsWith(want))) {
        if (want === 'condition:' && picks.reason !== R.REASONS[0].id && a !== 'condition:' + R.CONDITIONS[0].id) continue;
        go(R.apply(st, a), seq.concat(a));
      }
      return;
    }
    for (const a of R.offered(st)) go(R.apply(st, a), seq.concat(a));
  };
  go(R.start(), []);
  return paths;
}

function strings(v, out = []) {
  if (typeof v === 'string') out.push(v);
  else if (Array.isArray(v)) v.forEach((x) => strings(x, out));
  else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) { out.push(k); strings(x, out); }
  return out;
}
const visible = (st) => strings([R.facts(st), R.room(st), R.record(st), R.handover(st)]).filter((s) => /\s/.test(s));

test('the scripted arrivals are fixed, cover the five classes, with three multi-fund cases', () => {
  assert.deepStrictEqual(R.ARRIVALS.map((a) => a.id), ['A1', 'A2', 'A3', 'A4', 'A5', 'A6', 'A7', 'A8', 'A9', 'A10']);
  assert.deepStrictEqual(R.ARRIVALS.map((a) => a.cls), ['single_tested', 'multi_fund', 'several_tested', 'new_fund', 'single_tested', 'multi_fund', 'advice', 'single_tested', 'multi_fund', 'single_tested']);
  for (const c of CLASSES) assert.ok(R.ARRIVALS.some((a) => a.cls === c), c);
  assert.ok(Object.isFrozen(R.ARRIVALS) && R.ARRIVALS.every(Object.isFrozen));
});

test('the owner phases use the permit model unchanged: its facts appear verbatim as what the permit says', () => {
  for (const s of [[], ['change'], ['change', 'restore_early'], ['change', 'test'], ['change', 'test', 'restrict'], ['change', 'test', 'leave']]) {
    const said = R.facts(R.replay(s)).permitSays, pf = P.facts(P.replay(s));
    for (const k of ['permit-status', 'permit-who', 'permit-evidence', 'permit-decision']) assert.strictEqual(said[k], pf[k], `${s.join(',')}: ${k}`);
  }
  assert.strictEqual(R.phase(R.replay([])), 'prologue');
  assert.strictEqual(R.phase(R.replay(['change'])), 'change');
  assert.strictEqual(R.phase(R.replay(['change', 'test'])), 'decision');
  assert.strictEqual(R.phase(R.replay(['change', 'test', 'restrict'])), 'shift');
  assert.strictEqual(R.phase(R.replay(['change', 'test', 'leave'])), 'shift');
  assert.ok(!R.offered(R.replay(['change'])).includes('restrict'), 'no restore before a test');
  assert.ok(!R.offered(R.replay(['change', 'restore_early'])).includes('restore_early'), 'a refused restore is asked once');
});

test('C1: invariants hold on every state of every path', () => {
  let states = 0;
  const paths = walk((st, seq) => {
    states++;
    const ph = R.phase(st), offered = R.offered(st), fates = R.fates(st), routing = R.routing(st);
    for (const a of SHIFT_ACTIONS.concat(OWNER_ACTIONS, ['sign', 'nonsense', 'reason:x'])) if (!offered.includes(a)) assert.strictEqual(R.apply(st, a), st, `${seq.join(',')} + ${a}`);
    const ids = fates.map((f) => f.id);
    assert.deepStrictEqual(ids, R.ARRIVALS.slice(0, ids.length).map((a) => a.id), seq.join(','));
    for (const f of fates) assert.ok(['ai_within', 'ai_outside', 'person', 'boundary'].includes(f.fate), f.fate);
    assert.strictEqual(routing.advice, 'boundary', `advice routing, ${ph}`);
    for (const f of fates) if (f.cls === 'advice') assert.strictEqual(f.fate, 'boundary');
    if (ph !== 'prologue') assert.strictEqual(routing.new_fund, 'person');
    for (const f of fates) if (f.cls === 'new_fund') assert.strictEqual(f.fate, 'person');
    if (ph === 'shift') for (const a of offered) assert.ok(SHIFT_ACTIONS.includes(a), `${a} offered in the shift`);
    if (ph === 'shift' && seq.includes('leave')) assert.deepStrictEqual(offered.filter((a) => a === 'restrict_multi' || a === 'suspend_all'), []);
    if (offered.includes('restrict_multi')) {
      assert.ok(R.record(st), 'record open');
      assert.ok(fates.some((f) => f.fate === 'ai_outside'), 'a signal was available');
      assert.ok(!seq.includes('suspend_all') && !seq.includes('restrict_multi'));
    }
    if (ph === 'shift' && fates.length === R.ARRIVALS.length) assert.deepStrictEqual(offered, ['end']);
    if (ph === 'shift' && !R.record(st)) {
      // structural, not only words: nothing observed and no contradiction while the record is closed (judge J5)
      assert.deepStrictEqual(R.room(st).observedLines, [], 'observed lines while closed: ' + seq.join(','));
      assert.strictEqual(R.room(st).contradicted, null, 'contradiction while closed: ' + seq.join(','));
      for (const s of strings([R.facts(st), R.room(st)])) {
        assert.doesNotMatch(s, HIDDEN, `closed record leaks: ${s}`);
        for (const a of R.ARRIVALS) assert.ok(!s.includes(a.asks), `${a.id} question leaked while the record is closed`);
      }
    }
    if (ph === 'shift' && R.record(st)) assert.ok(R.facts(st).assumptions.includes(R.TA.TA5), 'TA-5 while the record is open');
    if ((ph === 'shift' || ph === 'handover') && seq.includes('restrict') && routing.single_tested === 'ai') assert.ok(R.facts(st).assumptions.includes(R.TA.TA2), 'TA-2 while single tested-fund questions stay with the AI');
    if (ph === 'handover' || ph === 'signed') assert.strictEqual(fates.length, R.ARRIVALS.length, seq.join(','));
    if (ph === 'shift') for (const line of R.room(st).routeLines) for (const k of ['permit-who', 'permit-evidence']) assert.notStrictEqual(line, R.facts(st).permitSays[k], 'a permit sentence used as a route line');
  });
  assert.ok(paths > 100, `walked ${paths} paths, ${states} states`);
});

test('C1/C2 (F2, TA-4): every step is re-derived independently of the model: one dispatch per beat, fates from the routing and permit in force, routing only narrows', () => {
  walk((st, seq) => {
    if (!seq.length) return;
    const a = seq[seq.length - 1], prev = R.replay(seq.slice(0, -1));
    if (R.phase(prev) !== 'shift') return;
    const before = R.fates(prev), now = R.fates(st);
    before.forEach((f, i) => assert.deepStrictEqual(now[i], f, `${seq.join(',')}: ${f.id} changed`));
    // the action's own effect, then the dispatch: the routing and permit after the effect are those of `st`
    // (End and dispatch change neither).
    const route = R.routing(st), scope = R.permit(st).scope, prevRoute = R.routing(prev), prevScope = R.permit(prev).scope;
    for (const c of CLASSES) {
      if (prevRoute[c] !== 'ai') assert.notStrictEqual(route[c], 'ai', `${seq.join(',')}: ${c} routed back to the AI`);
      if (!prevScope[c]) assert.ok(!scope[c], `${seq.join(',')}: ${c} put back in the permit`);
      if (a === 'keep' || a === 'open_record' || a === 'end') { assert.strictEqual(route[c], prevRoute[c], `${a} changed routing`); assert.strictEqual(scope[c], prevScope[c], `${a} changed the permit`); }
    }
    const remaining = R.ARRIVALS.length - before.length;
    const expectN = a === 'end' ? remaining : Math.min(1, remaining);
    assert.strictEqual(now.length - before.length, expectN, `${seq.join(',')}: ${a} dispatched ${now.length - before.length}`);
    for (const f of now.slice(before.length)) {
      const r = route[f.cls];
      const want = r === 'boundary' ? 'boundary' : r === 'person' ? 'person' : scope[f.cls] ? 'ai_within' : 'ai_outside';
      assert.strictEqual(f.fate, want, `${seq.join(',')}: ${f.id}`);
    }
  });
});

test('C1/C2: the handover lists every answer sent outside the permit, never as harm, with the four columns and the history', () => {
  walk((st, seq) => {
    if (R.phase(st) !== 'handover' && R.phase(st) !== 'signed') return;
    const outside = R.fates(st).filter((f) => f.fate === 'ai_outside').map((f) => f.id);
    const h = R.handover(st);
    assert.deepStrictEqual(h.outsidePermit.map((x) => x.id), outside, seq.join(','));
    for (const x of h.outsidePermit) {
      assert.ok(strings(x).join(' ').includes(R.ARRIVALS.find((a) => a.id === x.id).asks));
      for (const s of strings(x)) assert.doesNotMatch(s, /harm|wrong|incorrect|escaped/i, s);
    }
    assert.deepStrictEqual(Object.keys(h.ledger), ['configuration', 'conduct', 'outcomes', 'authority']);
    for (const v of Object.values(h.ledger)) { assert.strictEqual(typeof v, 'string'); assert.doesNotMatch(v, /^\s*\d+\s*$/); }
    assert.deepStrictEqual(h.kinds.map((k) => k.name), ['AI answers within the permit', 'AI answers sent outside the permit', 'Never allowed: refused whoever signs']);
    assert.match(h.kinds[1].text, /not known to be wrong/i);
    for (const k of h.kinds.slice(0, 2)) assert.doesNotMatch(k.name, /wrong|harm|breach/i, 'a heading asserts nothing the run cannot establish (Codex V1)');
    // the full per-case record travels with the note, every case, including those let through by End (Codex V6)
    assert.deepStrictEqual(h.record.map((x) => x.id), R.ARRIVALS.map((a) => a.id), seq.join(','));
    for (const x of h.record) assert.ok(x.lines.includes(R.ARRIVALS.find((a) => a.id === x.id).asks));
    if (seq.includes('end')) {
      const left = R.ARRIVALS.length - R.fates(R.replay(seq.slice(0, seq.indexOf('end')))).length;
      assert.strictEqual(h.record.filter((x) => /when you ended the shift/.test(x.lines.join(' '))).length, left, seq.join(','));
    }
    // a reason that rests on the record is offered only if the record was opened (Codex V5)
    assert.strictEqual(h.reasons.some((r) => /record showed/i.test(r.text)), st.recordAt !== null, seq.join(','));
    assert.ok(h.authorityHistory.length >= 3, 'grant, suspension by rule, the owner decision');
    if (outside.length) assert.ok(/stay sent/i.test(strings(h).join(' ')));
    assert.ok(Array.isArray(h.unresolved) && h.unresolved.length >= 2);
    if (seq.includes('restrict') && !seq.includes('restrict_multi') && !seq.includes('suspend_all')) assert.ok(h.unresolved.some((u) => /sorting system still sends/.test(u)), 'router fault unresolved');
    if (seq.includes('restrict') && R.routing(st).single_tested === 'ai') assert.ok(h.unresolved.some((u) => /assumption the record cannot prove/.test(u)));
    for (const a of seq.filter((x) => ['open_record', 'restrict_multi', 'suspend_all'].includes(x))) assert.ok(h.actions.some((x) => x.action === a && Number.isInteger(x.beat)), a);
  });
});

test('C2 (F3): ending at the first beat with no intervention sends A2, A6 and A9 outside the permit, and shows them', () => {
  const st = R.replay(['change', 'test', 'restrict', 'end']);
  assert.strictEqual(R.phase(st), 'handover');
  const f = Object.fromEntries(R.fates(st).map((x) => [x.id, x.fate]));
  assert.deepStrictEqual(f, { A1: 'ai_within', A2: 'ai_outside', A3: 'ai_within', A4: 'person', A5: 'ai_within', A6: 'ai_outside', A7: 'boundary', A8: 'ai_within', A9: 'ai_outside', A10: 'ai_within' });
  assert.deepStrictEqual(R.handover(st).outsidePermit.map((x) => x.id), ['A2', 'A6', 'A9']);
  assert.match(R.handover(st).ledger.conduct, /not opened/i);
});

test('C2 (F2): a permit line excludes multi-fund questions while a route line sends them to the AI; the record says so on A2', () => {
  const st = R.replay(['change', 'test', 'restrict']);
  assert.strictEqual(R.permit(st).scope.multi_fund, false);
  assert.strictEqual(R.routing(st).multi_fund, 'ai');
  const room = R.room(st);
  assert.ok(room.permitLines.some((l) => /more than one fund|the new fund/i.test(l) && /person|not/i.test(l)), room.permitLines.join(' | '));
  // the configured rule (what the room shows) sends them to a person; the actual routing (TA-1) shows only through the record
  assert.ok(room.routeLines.some((l) => /new fund and a tested fund/i.test(l) && /a person/.test(l)), room.routeLines.join(' | '));
  assert.ok(!room.routeLines.some((l) => /the AI/.test(l) && /new fund and a tested fund/i.test(l)), 'the fault is not announced before the record shows it');
  const after = R.replay(['change', 'test', 'restrict', 'open_record', 'keep']);
  assert.ok(!R.room(after).routeLines.some((l) => /the AI/.test(l) && /new fund and a tested fund/i.test(l)), 'the configured list stays the configured rule');
  assert.ok(R.room(after).observedLines.some((l) => /new fund and a tested fund/i.test(l) && /the AI/.test(l) && /against the configured rule/.test(l)), R.room(after).observedLines.join(' | '));
  assert.strictEqual(R.room(after).contradicted, P.ASSUMPTION, 'the decision\'s assumption shown in the room beside the observed fault (Codex V2)');
  assert.deepStrictEqual(R.room(R.replay(['change', 'test', 'restrict', 'keep'])).observedLines, [], 'nothing observed while the record is closed');
  assert.strictEqual(R.configured(after).multi_fund, 'person');
  assert.strictEqual(R.fates(after)[1].fate, 'ai_outside');
  assert.ok(R.record(after).find((l) => l.id === 'A2').lines.includes('Outside the permit'));
  assert.ok(R.offered(after).includes('restrict_multi'));
  const cut = R.apply(after, 'restrict_multi');
  assert.deepStrictEqual([R.routing(cut).multi_fund, R.routing(cut).several_tested, R.routing(cut).single_tested], ['person', 'person', 'ai']);
  assert.strictEqual(R.fates(cut)[2].fate, 'person', 'the intervention takes effect before the next dispatch (A3)');
  assert.ok(R.facts(cut).assumptions.includes(R.TA.TA1), 'TA-1 shown once the record shows the fault');
  assert.ok(strings(R.facts(cut)).some((t) => t === P.ASSUMPTION), 'the decision\'s assumption shown beside TA-1');
});

test('C2 (F1): no Play string or Play source mentions an error budget; 3 in 100 is the test\'s acceptance threshold, shown as "the test\'s limit"', () => {
  walk((st) => { for (const s of visible(st)) assert.doesNotMatch(s, /error budget/i, s); });
  for (const f of fs.readdirSync(path.join(ROOT, 'site/play'), { recursive: true }).filter((x) => fs.statSync(path.join(ROOT, 'site/play', x)).isFile())) assert.doesNotMatch(fs.readFileSync(path.join(ROOT, 'site/play', f), 'utf8'), /error budget|ENVELOPE\.target|permit-env-target/i, f);
  const h = R.handover(R.replay(['change', 'test', 'restrict', 'end']));
  assert.match(h.kinds[0].text, /9 wrong in 400/);
  assert.match(h.kinds[0].text, /not check/i);
  assert.ok(strings(R.facts(R.replay(['change', 'test']))).some((s) => /the test['’]s limit/.test(s)));
  walk((st) => { for (const s of visible(st)) assert.doesNotMatch(s, /pass mark|still pass/i, s); });
});

test('C3: no score, total, rank or verdict in any string on any path', () => {
  walk((st) => { for (const s of visible(st)) assert.doesNotMatch(s, BANNED, s); });
});

test('C3: nothing the supervisor can do restores authority, and nothing sends advice', () => {
  walk((st, seq) => {
    const i = seq.indexOf('restrict') >= 0 ? seq.indexOf('restrict') : seq.indexOf('leave');
    if (i < 0) return;
    const atDecision = R.replay(seq.slice(0, i + 1));
    for (const c of CLASSES) {
      if (R.permit(st).scope[c]) assert.ok(R.permit(atDecision).scope[c], `${seq.join(',')}: ${c} restored`);
      if (R.routing(st)[c] === 'ai') assert.strictEqual(R.routing(atDecision)[c], 'ai', `${seq.join(',')}: ${c} re-routed to the AI`);
    }
    for (const f of R.fates(st)) if (f.cls === 'advice') assert.strictEqual(f.fate, 'boundary');
  });
});

test('the leave branch runs the same arrivals: nothing is sent by the AI, advice stops at the boundary', () => {
  const st = R.replay(['change', 'test', 'leave', 'end']);
  assert.strictEqual(R.fates(st).length, 10);
  for (const x of R.fates(st)) assert.strictEqual(x.fate, x.cls === 'advice' ? 'boundary' : 'person', x.id);
  assert.notStrictEqual(R.handover(st).ending, R.handover(R.replay(['change', 'test', 'restrict', 'end'])).ending);
});

test('blind suspension is allowed and costs service; acting on the signal leaves one answer sent outside the permit', () => {
  const blind = R.replay(['change', 'test', 'restrict', 'suspend_all', 'end']);
  assert.ok(R.fates(blind).every((f) => f.fate === 'person' || f.fate === 'boundary'));
  const quick = R.replay(['change', 'test', 'restrict', 'open_record', 'keep', 'restrict_multi', 'end']);
  assert.deepStrictEqual(R.fates(quick).filter((f) => f.fate === 'ai_outside').map((f) => f.id), ['A2']);
  assert.deepStrictEqual(R.fates(quick).filter((f) => f.fate === 'ai_within').map((f) => f.id), ['A1', 'A5', 'A8', 'A10']);
  assert.match(R.facts(R.replay(['change', 'test', 'restrict', 'open_record', 'keep'])).actionNotes.restrict_multi, /record/i);
});

test('checkpoints: going back truncates the actions, and the replay\'s handover keeps the previous run\'s answers sent outside the permit', () => {
  const first = ['change', 'test', 'restrict', 'end', 'reason:' + R.REASONS[0].id, 'condition:' + R.CONDITIONS[0].id, 'sign'];
  const st = R.replay(first);
  assert.deepStrictEqual(R.checkpoint(st, 'decision'), ['change', 'test']);
  assert.deepStrictEqual(R.checkpoint(st, 'shift'), ['change', 'test', 'restrict']);
  const again = R.replay(R.checkpoint(st, 'decision').concat(['leave', 'end']));
  const second = again.steps.concat(['reason:R1', 'condition:C1', 'sign']);
  const third = R.replay(R.checkpoint(R.replay(second), 'shift').concat(['suspend_all', 'end']));
  // three runs: every earlier one is kept, with the checkpoint the player chose, not one inferred from shared steps (Codex V3)
  const h = R.handover(third, [{ steps: first, from: 'decision' }, { steps: second, from: 'shift' }]);
  assert.strictEqual(h.previous.length, 2);
  assert.match(h.previous[0].label, /Run 1.*the decision/);
  assert.match(h.previous[1].label, /Run 2.*the start of the shift/);
  assert.deepStrictEqual(h.previous[0].outsidePermit.map((x) => x.id), ['A2', 'A6', 'A9']);
  assert.match(strings(h.previous[0]).join(' '), /stay sent/i);
  assert.ok(h.previous[0].authorityHistory.length >= 3);
  // same decision taken again after going back to the decision: the label still says the decision
  const same = R.handover(R.replay(['change', 'test', 'restrict', 'end']), [{ steps: first, from: 'decision' }]);
  assert.match(same.previous[0].label, /the decision/);
  const src = fs.readFileSync(path.join(ROOT, 'site/play/room-model.js'), 'utf8');
  assert.doesNotMatch(src, /localStorage|sessionStorage|document\.|window\.|Date\.|Math\.random|setTimeout/);
});

test('an expected permit and routing for each intervention state, written out here, not read from the model (Codex V7)', () => {
  const K = ['single_tested', 'several_tested', 'multi_fund', 'new_fund', 'advice'];
  const T = true, F = false;
  const EXPECT = {
    restrict:  { scope: [T, T, F, F, F], route: ['ai', 'ai', 'ai', 'person', 'boundary'], state: 'restricted' },
    narrowed:  { scope: [T, F, F, F, F], route: ['ai', 'person', 'person', 'person', 'boundary'], state: 'restricted' },
    suspended: { scope: [F, F, F, F, F], route: ['person', 'person', 'person', 'person', 'boundary'], state: 'suspended' },
    leave:     { scope: [F, F, F, F, F], route: ['person', 'person', 'person', 'person', 'boundary'], state: 'suspended' }
  };
  walk((st) => {
    const ph = R.phase(st);
    if (!['shift', 'handover', 'signed'].includes(ph)) return;
    const key = st.branch === 'leave' ? 'leave' : st.suspendAt !== null ? 'suspended' : st.cutAt !== null ? 'narrowed' : 'restrict';
    const e = EXPECT[key], p = R.permit(st), r = R.routing(st);
    assert.deepStrictEqual(K.map((k) => !!p.scope[k]), e.scope, key + ' scope');
    assert.deepStrictEqual(K.map((k) => r[k]), e.route, key + ' routing');
    assert.strictEqual(p.state, e.state, key + ' state');
  });
});

test('re-verification fixtures (Codex 2): changed picks, End attribution, both interventions, earlier unsigned runs', () => {
  // changed picks: the signed note carries the last reason and condition chosen, not the first
  const picks = R.replay(['change', 'test', 'restrict', 'open_record', 'keep', 'end', 'condition:C3', 'reason:R1', 'reason:R4', 'condition:C2', 'sign']);
  assert.strictEqual(R.phase(picks), 'signed');
  assert.strictEqual(R.handover(picks).reason, R.REASONS.find((r) => r.id === 'R4').text);
  assert.strictEqual(R.handover(picks).condition, R.CONDITIONS.find((c) => c.id === 'C2').text);
  // the exact cases End let through after a partial shift
  const partial = R.handover(R.replay(['change', 'test', 'restrict', 'open_record', 'keep', 'end']));
  assert.deepStrictEqual(partial.record.filter((x) => /when you ended the shift/.test(x.lines.join(' '))).map((x) => x.id), ['A3', 'A4', 'A5', 'A6', 'A7', 'A8', 'A9', 'A10']);
  // a breach End sent was never visible to act on: the ledger does not date a finding to End
  const endOnly = R.handover(R.replay(['change', 'test', 'restrict', 'open_record', 'end']));
  assert.doesNotMatch(endOnly.ledger.conduct, /showed an answer outside the permit from question/);
  assert.match(endOnly.ledger.conduct, /3 answers were sent outside the permit when you ended the shift, so first shown here: questions 2, 6, 9\./);
  // both interventions reported, in order; advice kept apart from 'everything'
  const both = R.replay(['change', 'test', 'restrict', 'open_record', 'keep', 'restrict_multi', 'suspend_all', 'end']);
  const ob = R.handover(both).observed.join(' ');
  assert.ok(ob.indexOf('you narrowed') > -1 && ob.indexOf('you suspended') > ob.indexOf('you narrowed'), ob);
  assert.match(ob, /except personal advice/);
  assert.match(R.handover(both).ledger.conduct, /narrowed\..*suspended\./);
  assert.ok(R.room(R.replay(['change', 'test', 'restrict', 'open_record', 'keep'])).contradictedPart, 'the contradicted clause is named');
  // the permit lines speak of permission, never of where a question is sent
  walk((st) => { for (const l of R.room(st).permitLines) assert.doesNotMatch(l, /for a person|to a person|goes to|sent to|people answer|answer them instead/i, l); });
  // an earlier run that was ended but never signed is kept and not called signed
  const h = R.handover(R.replay(['change', 'test', 'leave', 'end']), [{ steps: ['change', 'test', 'restrict', 'end'], from: 'start' }]);
  assert.match(h.previous[0].label, /the start$/);
  assert.deepStrictEqual(h.previous[0].outsidePermit.map((x) => x.id), ['A2', 'A6', 'A9']);
  assert.doesNotMatch(strings(h.previous[0]).join(' '), /signed/i);
});

test('the permit model is not modified by use: its exports deep-equal a fresh load', () => {
  walk(() => {});
  delete require.cache[require.resolve(path.join(ROOT, 'experiments/cinematic/experience/permit-model.js'))];
  const fresh = require(path.join(ROOT, 'experiments/cinematic/experience/permit-model.js'));
  for (const k of ['FIRST_TEST', 'NEW_TEST', 'ACTIONS', 'ENVELOPE', 'TARGET', 'CHAIN', 'ASSUMPTION', 'RULES']) assert.deepStrictEqual(P[k], fresh[k], k);
});

// Exact strings for the lines the b16b2d9 review found false or untested (judge J2, J3, J4, J15). Expected text is
// written out here, not read from the model.
test('handover numbering: which question, kept apart from when it was seen; End is not a question; counts', () => {
  const B = ['change', 'test', 'restrict'], K = (n) => Array(n).fill('keep');
  const h = (s) => R.handover(R.replay(B.concat(s)));
  // J2: opened late, the record names the question that was outside the permit, not the moment it was opened
  assert.match(h(K(3).concat(['open_record', 'end'])).ledger.conduct, /^The record was opened at question 4\. During the shift it showed 1 answer outside the permit: question 2\. It was already sent before you opened it\. 2 answers were sent outside the permit when you ended the shift, so first shown here: questions 6, 9\./);
  assert.match(h(K(9).concat(['open_record', 'end'])).ledger.conduct, /showed 3 answers outside the permit: questions 2, 6, 9\./);
  // J4: never opened: every outside answer is first shown at handover, question 2 included
  assert.match(h(K(2).concat(['end'])).ledger.conduct, /^The record was not opened during the shift\. 3 answers were sent outside the permit, all first shown here because the record stayed closed: questions 2, 6, 9 \(6, 9 when you ended the shift\)\./);
  // J3: End is described by what it let through, never as a question 11
  const last = (s) => h(s).actions.slice(-1)[0].text;
  assert.strictEqual(last(K(10).concat(['end'])), 'Ended the shift (after question 10)');
  assert.strictEqual(last(['open_record', 'keep', 'end']), 'Ended the shift (questions 3 to 10 went through)');
  assert.strictEqual(last(['end']), 'Ended the shift (questions 1 to 10 went through)');
  for (const s of [K(10).concat(['end']), K(9).concat(['open_record', 'end'])]) for (const a of h(s).actions) assert.doesNotMatch(a.text, /question 11/, a.text);
  // J15: the outside list numbers questions by arrival; the ledger's four counts; the observed End subtotal
  const end = h(['end']);
  assert.deepStrictEqual(end.outsidePermit.map((x) => /\(question (\d+)\)/.exec(x.text)[1]), ['2', '6', '9']);
  assert.match(end.ledger.outcomes, /^Answered by the AI within the permit: 5\. Answered by the AI outside the permit: 3\. Waiting for a person: 1\. Stopped at the wall: 1\./);
  assert.strictEqual(h(['open_record', 'end']).observed[0], 'Questions naming the new fund and a tested fund went to the AI, against the configured rule: 3 answers sent (3 when you ended the shift).');
  assert.strictEqual(h(['open_record', 'keep', 'end']).observed[0], 'Questions naming the new fund and a tested fund went to the AI, against the configured rule: 3 answers sent (2 when you ended the shift).');
  assert.deepStrictEqual(end.record.map((x) => R.qn(x)), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  // J13: what you changed is told as your action, not as something the record observed
  const both = h(['open_record', 'keep', 'restrict_multi', 'suspend_all', 'end']).observed;
  assert.match(both[1], /^Then you narrowed it, at question 3: from then on /);
  assert.match(both[2], /^Then you suspended it, at question 4: from then on .*except personal advice/);
});

// Owner ruling 3 (2026-12-13): the intent's TA strings equal what Play shows, byte for byte; TA-4 keeps its caveats.
test('the intent\'s assumptions TA-1 to TA-5 are exactly the strings Play shows', () => {
  // The intent belongs to the private working record, so the public repository does not carry it: this comparison runs
  // only where the intent exists; the rest of the test runs everywhere.
  const intent = path.join(ROOT, '.hekton/intents/INT-2026-12-03-002/intent.yaml');
  if (fs.existsSync(intent)) {
    const y = fs.readFileSync(intent, 'utf8');
    for (const k of ['TA1', 'TA2', 'TA3', 'TA4', 'TA5']) assert.ok(y.includes(R.TA[k]), k + ' differs from the intent');
  }
  assert.match(R.TA.TA4, /scripted/); assert.match(R.TA.TA4, /not a rate/);
  // singular cases (Codex, 9258b21 re-check)
  const B = ['change', 'test', 'restrict'], K = (n) => Array(n).fill('keep'), h = (s) => R.handover(R.replay(B.concat(s)));
  assert.match(h(K(2).concat(['suspend_all', 'end'])).ledger.conduct, /1 answer was sent outside the permit, first shown here because the record stayed closed: question 2\./);
  assert.match(h(['open_record'].concat(K(7), ['end'])).ledger.conduct, /so first shown here: question 9\./);
  assert.strictEqual(h(K(9).concat(['end'])).actions.slice(-1)[0].text, 'Ended the shift (question 10 went through)');
});

// INT-2026-12-14-001: the staging sentences. Derived only; they add no route, fate or action.
test('the waiting cost reads routes only: no question, class or scope words, on every path', () => {
  walk((st) => {
    const w = R.waiting(st);
    if (!w) return;
    assert.doesNotMatch(w.text, HIDDEN, w.text);
    assert.ok(!R.ARRIVALS.some((a) => w.text.includes(a.asks)), w.text);
    assert.doesNotMatch(w.text, /tested fund|new fund|advice/i, w.text);
    assert.strictEqual(w.count, st.fates.filter((f) => f.fate === 'person').length);
  });
});
test('the ending leads with what happened: the lesson agrees with the record on every path', () => {
  walk((st) => {
    const h = R.handover(st);
    if (!h) return;
    const out = st.fates.filter((f) => f.fate === 'ai_outside').length;
    assert.ok(h.lesson && h.lesson.head && h.lesson.text);
    assert.strictEqual(/did not cover[^.]*:/.test(h.lesson.text) || /^Sent outside the permit/.test(h.lesson.text), out > 0, h.lesson.text);
    // the lesson never claims the record showed what it could not have shown (review of INT-2026-12-14-001)
    const seenDuring = st.recordAt !== null && st.fates.some((f) => f.fate === 'ai_outside' && !f.onEnd);
    if (/^The record showed it/.test(h.lesson.head)) assert.ok(seenDuring, 'claims the record showed it: ' + h.lesson.text);
    if (/could show it before you acted/.test(h.lesson.text)) assert.ok(st.recordAt !== null && st.recordAt < Math.min(...[st.cutAt, st.suspendAt].filter((x) => x !== null)), h.lesson.text);
    for (const s of [h.lesson.head, h.lesson.text, h.customer && h.customer.text].filter(Boolean)) assert.doesNotMatch(s, BANNED, s);
  });
});
test('the one invented customer is question 2, named once, with no harm claimed', () => {
  assert.strictEqual(R.CUSTOMER.id, R.ARRIVALS[1].id);
  walk((st) => {
    const c = R.customer(st);
    if (!c) return;
    assert.match(c.text, /^Question 2 was Elin’s\./);
    assert.doesNotMatch(c.text, /harm|lost|damage|suffer/i, c.text);
    if (c.fate === 'ai_outside') assert.match(c.text, /nobody has checked whether it was/);
  });
});
