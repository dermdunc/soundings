// The landing page's hero toy (INT-2026-12-19-001/-002). An illustration, not a model: these tests pin the teaching
// properties the panel asked for (REV-0054..0056), so an edit to the sequence or the rule cannot quietly undo them.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const T = require('../site/shared/landing-toy.js');

const MIXES = Array.from({ length: 16 }, (_, m) => ({ test: !!(m & 1), check: !!(m & 2), limit: !!(m & 4), stop: !!(m & 8) }));
const key = (s) => ['test', 'check', 'limit', 'stop'].filter((k) => s[k]).map((k) => k[0].toUpperCase()).join('') || 'none';

test('no safeguards: 7 of 20 harmed; all four: 1 harmed, 9 answered by people', () => {
  assert.deepStrictEqual(T.simulate({}), { harm: 7, people: 0 });
  assert.deepStrictEqual(T.simulate({ test: true, check: true, limit: true, stop: true }), { harm: 1, people: 9 });
});

test('adding any safeguard to any mix lowers harm (no safeguard is ever pure cost)', () => {
  for (const m of MIXES) for (const k of ['test', 'check', 'limit', 'stop']) {
    if (m[k]) continue;
    const a = T.simulate(m).harm, b = T.simulate({ ...m, [k]: true }).harm;
    assert.ok(b < a, `${key(m)} + ${k}: ${a} -> ${b}`);
  }
});

test('every safeguard has a visible cost or limit: Check and Limit alone differ in what they send to people', () => {
  assert.notDeepStrictEqual(T.simulate({ check: true }), T.simulate({ limit: true }));
  for (const k of ['check', 'limit', 'stop']) assert.ok(T.simulate({ [k]: true }).people > 0, k);
  assert.ok(T.run({ check: true }).includes('held-false'), 'Check holds a right answer');
  assert.ok(T.run({ limit: true }).some((f, i) => f === 'limit' && !T.SEQ[i].wrong), 'Limit sends a right answer to a person');
  for (const m of MIXES) {   // the costs stay visible in every mix, not only alone (CRO, REV-0056)
    const fs = T.run(m).map(T.kind);
    if (m.check) assert.ok(fs.includes('held-false'), `${key(m)}: Check's false alarm not shown`);
    if (m.limit) assert.ok(fs.some((f, i) => f === 'limit' && !T.SEQ[i].wrong), `${key(m)}: Limit's cost not shown`);
    if (m.stop) assert.ok(fs.some((f, i) => /^stopped/.test(f) && !T.SEQ[i].wrong), `${key(m)}: Stop's cost not shown`);
  }
});

test('a stop starts only after harm, and the question already with the AI is still answered by it', () => {
  for (const m of MIXES.filter((x) => x.stop)) {
    const fs = T.run(m);
    fs.forEach((f, i) => {
      if (T.kind(f) !== 'stopped' && T.kind(f) !== 'stopped-last') return;
      const before = fs.slice(0, i);
      const lastHarm = before.map((x, j) => (x === 'harm-arm' ? j : -1)).filter((j) => j >= 0).pop();
      assert.ok(lastHarm !== undefined, `${key(m)} q${i + 1} stopped with no harm before it`);
      assert.ok(i - lastHarm > T.LAG, `${key(m)} q${i + 1} stopped inside the detection gap`);
      assert.ok(/-lag$/.test(fs[lastHarm + 1]), `${key(m)} q${lastHarm + 2} should be answered by the AI (detection gap)`);
    });
  }
});

test('a stop never takes credit for an undiagnosed fault: no stopped question carries a different, unrepaired fault', () => {
  for (const m of MIXES.filter((x) => x.stop)) {
    const fs = T.run(m), seen = new Set();
    fs.forEach((f, i) => {
      const q = T.SEQ[i];
      if (T.isHarm(f)) seen.add(q.fault);
      if (/^stopped/.test(T.kind(f)) && q.wrong) assert.ok(seen.has(q.fault), `${key(m)} q${i + 1}: fault ${q.fault} never caused harm, yet a stop covers it`);
    });
  }
});

test('with all four, the stop\u2019s repair is seen: a later return of the new fault is answered right by the AI', () => {
  const fs = T.run({ test: true, check: true, limit: true, stop: true });
  assert.ok(fs.includes('fixed-stop'));
  assert.ok(fs.includes('fixed-test'));
});

// Codex review (2026-12-19): tighter versions of the claims above, by fault identity rather than by event names.
test('Test has a limit: a fault nobody tested for still gets through with Test on', () => {
  const fs = T.run({ test: true });
  assert.ok(T.simulate({ test: true }).harm > 0);
  assert.ok(fs.some((f, i) => T.isHarm(f) && T.SEQ[i].fault && !T.SEQ[i].test), 'an untested fault harms despite Test');
});

test('the detection-gap question is not caught by the stop: it gets the same fate as with the AI running', () => {
  // (a check after the AI may still hold its answer: that is the check working, not the stop)
  for (const m of MIXES.filter((x) => x.stop)) {
    const fs = T.run(m);
    fs.forEach((f, i) => {
      if (!/-lag$/.test(f)) return;
      assert.ok(!/^stopped/.test(T.kind(f)), `${key(m)} q${i + 1}: ${f}`);
      assert.strictEqual(fs[i - 1], 'harm-arm', `${key(m)} q${i + 1}: a gap question must directly follow the harm that triggers the stop`);
    });
  }
});

test('a repair after a stop only ever fixes a fault that caused harm before that stop ended', () => {
  for (const m of MIXES) {
    const fs = T.run(m);
    fs.forEach((f, i) => {
      if (T.kind(f) !== 'fixed-stop') return;
      const q = T.SEQ[i];
      const harmAt = fs.findIndex((g, j) => j < i && T.isHarm(g) && T.SEQ[j].fault === q.fault);
      assert.ok(m.stop && harmAt >= 0, `${key(m)} q${i + 1}: fault ${q.fault} repaired without having caused harm`);
      assert.ok(fs.slice(harmAt, i).includes('stopped-last'), `${key(m)} q${i + 1}: repaired with no completed stop in between`);
    });
  }
  const all = T.run({ test: true, check: true, limit: true, stop: true });
  assert.deepStrictEqual(all.map((f, i) => (f === 'fixed-stop' ? i + 1 : 0)).filter(Boolean), [17, 19], 'the new fault\u2019s two returns');
});

// Owner, 2026-12-19: show that real safeguards overlap, rather than only say so (both reviewers flagged additivity).
test('safeguards overlap: gains do not simply add up', () => {
  const H = (m) => T.simulate(m).harm;
  const limitAlone = H({}) - H({ limit: true }), limitAfterCheck = H({ check: true }) - H({ check: true, limit: true });
  assert.ok(limitAfterCheck < limitAlone, `Limit saves ${limitAlone} alone and ${limitAfterCheck} after Check`);
  const sumOfSingles = ['test', 'check', 'limit', 'stop'].reduce((n, k) => n + (H({}) - H({ [k]: true })), 0);
  assert.ok(H({}) - H({ test: true, check: true, limit: true, stop: true }) < sumOfSingles, 'all four save less than the four singles added');
  const both = T.SEQ.findIndex((q) => q.wrong && q.risky && q.check);
  assert.ok(both >= 0, 'a question both Check and Limit would catch');
  assert.strictEqual(T.kind(T.run({ check: true, limit: true })[both]), 'limit', 'with both on, Limit takes it first; Check had it covered');
  assert.strictEqual(T.kind(T.run({ check: true })[both]), 'held', 'Check alone holds it');
  assert.strictEqual(T.kind(T.run({ limit: true })[both]), 'limit', 'Limit alone diverts it');
});
