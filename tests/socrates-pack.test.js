'use strict';
// Pins the Socrates responsible-AI pack to the toy's rule and the page's text (INT-2026-12-19-003).
// What it covers: every entry in the pack's JSON blocks, the page quotes, the absence of numbers in the prose, and the
// skill's borrowed text and licence. What it cannot cover: what the tutor says in a conversation.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const toy = require('../site/shared/landing-toy.js');

const ROOT = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const pack = read('docs/learning/socrates-rai-pack.md');
const skill = read('.claude/skills/socrates-gremlin/SKILL.md');
const sw = (k) => ({ test: k.includes('T'), check: k.includes('C'), limit: k.includes('L'), stop: k.includes('S') });
const block = (name) => JSON.parse(pack.match(new RegExp('```json ' + name + '\\n([\\s\\S]*?)```'))[1]);
const at = (fates, p) => fates.map((x, i) => (p(x) ? i + 1 : 0)).filter(Boolean);
const ALL = ['', 'T', 'C', 'L', 'S', 'TC', 'TL', 'TS', 'CL', 'CS', 'LS', 'TCL', 'TCS', 'TLS', 'CLS', 'TCLS'];

const key = block('socrates-answer-key');
const facts = block('socrates-facts');
const exercises = block('socrates-exercises');
const says = block('socrates-page-says');

test('the answer key has each of the sixteen mixes exactly once, and every row equals the rule', () => {
  assert.deepStrictEqual(key.map((r) => r.mix).sort(), ALL.slice().sort());
  for (const r of key) {
    const f = toy.run(sw(r.mix));
    assert.deepStrictEqual(toy.simulate(sw(r.mix)), { harm: r.harm, people: r.people }, r.mix || 'none');
    assert.deepStrictEqual(at(f, toy.isHarm), r.harmed, (r.mix || 'none') + ' harmed');
    assert.deepStrictEqual(at(f, toy.toPeople), r.toPeople, (r.mix || 'none') + ' toPeople');
    assert.deepStrictEqual(at(f, (x) => /^fixed/.test(x)), r.fixed, (r.mix || 'none') + ' fixed');
    assert.deepStrictEqual(at(f, (x) => toy.kind(x) === 'held-false'), r.falseAlarms, (r.mix || 'none') + ' falseAlarms');
    assert.deepStrictEqual(f.map((x, i) => (toy.kind(x) === 'limit' && !toy.SEQ[i].wrong ? i + 1 : 0)).filter(Boolean), r.limitedRight, (r.mix || 'none') + ' limitedRight');
  }
});

test('every question-level fact holds in the rule', () => {
  assert.ok(facts.length >= 10);
  for (const x of facts) {
    if (x.fault) { assert.deepStrictEqual(at(toy.SEQ, (q) => q.fault === x.fault), x.qs, x.id); continue; }
    assert.strictEqual(toy.run(sw(x.mix))[x.q - 1], x.fate, x.id);
    if ('wasWrong' in x) assert.strictEqual(Boolean(toy.SEQ[x.q - 1].wrong), x.wasWrong, x.id);
  }
});

const NUMBER_WORDS = /\b(two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|twice|half|double|pair|pairs)\b/i;
const pageSrc = (read('site/toy/index.html') + read('site/shared/landing-toy.js')).replace(/\\u2019/g, '\u2019');
const toySrc = read('site/shared/landing-toy.js').replace(/\\u2019/g, '\u2019');
const revealed = new Set(['', 'TCLS'].concat([...toySrc.matchAll(/\{ key: '([A-Z]*)', text:/g)].map((m) => m[1])));

test('every stop covers the same number of questions in every mix with Stop (fact ts-stop-length)', () => {
  for (const m of ALL.filter((k) => k.includes('S'))) {
    const runs = []; let n = 0;
    for (const f of toy.run(sw(m)).map(toy.kind)) { if (/^stopped/.test(f)) n++; else if (n) { runs.push(n); n = 0; } }
    if (n) runs.push(n);
    assert.ok(runs.length > 0, m + ' has no stop');
    for (const r of runs) assert.strictEqual(r, toy.SUSPEND_FOR, m + ' has a stop of ' + r);
  }
});

test('the skill and the pack are marked alpha and experimental, and the tutor tells the learner', () => {
  assert.match(skill.split('\n---\n')[0], /ALPHA, experimental learning medium/);
  assert.match(skill, /Status: alpha, experimental learning medium/);
  assert.match(skill, /\*\*Alpha notice\.\*\*/);
  assert.match(pack, /Status: alpha, experimental learning medium/);
});

test('the toy constants the pack relies on are unchanged', () => {
  assert.strictEqual(toy.SEQ.length, 20);
  assert.strictEqual(toy.LAG, 1);
  assert.strictEqual(toy.SUSPEND_FOR, 3);
  assert.deepStrictEqual([...revealed].sort(), ['', 'C', 'L', 'S', 'T', 'TCLS']);
});

const NAMES = { T: 'Test', C: 'Check', L: 'Limit', S: 'Stop' };
const mentions = (text, mix) => mix === '' ? /no safeguards/i.test(text) : mix === 'TCLS' ? /all.four/i.test(text) : [...mix].every((c) => text.includes(NAMES[c]));

test('exercises: known mixes and subskills, asks name their mixes, cited facts fit, every fact is used', () => {
  const mixes = new Set(ALL), factById = new Map(facts.map((f) => [f.id, f])), sayIds = new Set(says.map((x) => x.id));
  const subskills = new Set(['S1', 'S2', 'S3', 'S4', 'S5', 'S6', 'S7', 'S8', 'integrative']);
  const used = new Set();
  for (const e of exercises) {
    assert.ok(subskills.has(e.subskill), e.id + ' subskill');
    for (const m of e.given.concat(e.predict)) {
      assert.ok(mixes.has(m), e.id + ' unknown mix ' + m);
      assert.ok(mentions(e.ask, m), e.id + ' ask does not name mix ' + (m || 'none'));
    }
    for (const id of e.detail) {
      const f = factById.get(id);
      assert.ok(f, e.id + ' cites unknown fact ' + id);
      if (f.mix !== undefined) assert.ok(e.given.concat(e.predict).includes(f.mix), e.id + ' cites a fact about another mix: ' + id);
      used.add(id);
    }
    for (const id of e.echoes) assert.ok(sayIds.has(id), e.id + ' echoes unknown ' + id);
    for (const t of [e.ask, e.credit]) { assert.doesNotMatch(t, /\d/, e.id + ': ' + t); assert.doesNotMatch(t.replace(/all.four/gi, ''), NUMBER_WORDS, e.id + ': ' + t); }
  }
  for (const f of facts) {
    assert.ok(used.has(f.id), 'fact cited by no exercise: ' + f.id);
    assert.doesNotMatch(f.says, /\d/, f.id); assert.doesNotMatch(f.says.replace(/all.four/gi, ''), NUMBER_WORDS, f.id);
    if (f.mix !== undefined) assert.ok(mixes.has(f.mix), f.id + ' unknown mix');
    if (f.fate && /^limit/.test(f.fate)) assert.ok('wasWrong' in f, f.id + ' must say whether the AI was wrong');
  }
  const finals = new Set(exercises.filter((e) => e.use === 'final').map((e) => e.subskill));
  const loops = new Set(exercises.filter((e) => e.use === 'loop').map((e) => e.subskill));
  for (const sk of subskills) assert.ok(finals.has(sk), 'final assessment covers ' + sk);
  for (const sk of ['S1', 'S2', 'S3', 'S4', 'S5', 'S6', 'S7', 'S8']) assert.ok(loops.has(sk), 'teaching loop covers ' + sk);
});

test('learners predict only results they have not been shown, each once, in exercise order', () => {
  const seen = new Set(revealed);
  for (const e of exercises) {
    for (const m of e.given) assert.ok(seen.has(m), e.id + ' gives a result not yet shown or predicted: ' + (m || 'none'));
    assert.ok(e.predict.length <= 1, e.id + ' predicts more than one mix');
    for (const m of e.predict) { assert.ok(!seen.has(m), e.id + ' predicts a result already shown: ' + (m || 'none')); seen.add(m); }
  }
});

test('every subskill that is marked on a prediction gets at least two, so a miss can be made up (skill B2)', () => {
  const n = {};
  for (const e of exercises) if (e.predict.length) n[e.subskill] = (n[e.subskill] || 0) + e.predict.length;
  for (const [s, c] of Object.entries(n)) assert.ok(c >= 2, `${s} has only ${c} prediction(s)`);
  // the first prediction on each subskill comes in the loop, and a later one follows it in exercise order
  for (const s of Object.keys(n)) {
    const idx = exercises.map((e, i) => (e.subskill === s && e.predict.length ? i : -1)).filter((i) => i >= 0);
    assert.strictEqual(exercises[idx[0]].use, 'loop', s + ': first prediction must be a loop exercise');
    assert.ok(idx.length >= 2 && idx[1] > idx[0], s + ': no later prediction after the first');
  }
  assert.deepStrictEqual(Object.keys(n).sort(), ['S2', 'S3', 'S4', 'S5', 'S6']);
  // the tutor runs the loop, then the final: the array must be in that order
  const firstFinal = exercises.findIndex((e) => e.use === 'final');
  assert.ok(exercises.slice(firstFinal).every((e) => e.use === 'final'), 'a loop exercise comes after a final one');
  // every prediction names its figures, so a qualitative answer cannot pass for one
  for (const e of exercises) if (e.predict.length) assert.match(e.ask, /harmed and answered by people/, e.id + ' does not name the figures to predict');
});

test('every caption the toy can show is listed, and every listed text appears in the page source', () => {
  const listed = says.map((x) => x.text);
  for (const t of listed) assert.ok(pageSrc.includes(t), 'not on the page: ' + t);
  const shown = [...toySrc.matchAll(/sayOnce\(([^\n]*)\)/g)].flatMap((m) => [...m[1].matchAll(/'([A-Z][^']{15,})'/g)].map((x) => x[1]))
    .concat([...toySrc.matchAll(/\{ key: '[A-Z]*', text: '([^']+)'/g)].map((m) => m[1]));
  assert.ok(shown.length >= 15, 'found the toy captions');
  for (const t of shown) assert.ok(listed.includes(t), 'caption missing from socrates-page-says: ' + t);
  const byId = new Map(says.map((x) => [x.id, x.text]));
  for (const k of ['test', 'check', 'limit', 'stop']) {
    const m = read('site/toy/index.html').match(new RegExp('data-sw="' + k + '"[\\s\\S]*?id="nx-d-' + k + '">([^<]*)<'));
    assert.strictEqual(byId.get('sw-' + k), m[1], 'sw-' + k + ' is that switch\'s label');
  }
  for (const m of toySrc.matchAll(/\{ key: '([A-Z]*)', text: '([^']+)'/g)) assert.strictEqual(byId.get('tour-' + (m[1] || 'none')), m[2]);
  for (const m of toySrc.matchAll(/sayOnce\('([a-z-]+)', '([^']+)'/g)) {
    const id = says.find((x) => x.text === m[2]).id;
    assert.ok(id.startsWith(m[1]), m[2] + ' is listed under ' + id + ', not ' + m[1]);
  }
  assert.match(byId.get('limit-wrong'), /got wrong/); assert.match(byId.get('limit-right'), /got it right/);
  assert.strictEqual(byId.get('headline'), read('site/toy/index.html').match(/<h1[^>]*>([^<]*)</)[1]);
});

test('the prose carries no figures: numbers live only in the checked blocks', () => {
  const prose = pack.replace(/```[\s\S]*?```/g, '')
    .replace(/INT-\d{4}-\d{2}-\d{2}-\d{3}/g, '')
    .replace(/\b[SEF][1-9]\d?\b|Part B\d/g, '')
    .replace(/levels 0 to 5|level 4/gi, '')
    .replace(/^\d\. /gm, '')
    .replace(/\b20\b/g, '')
    .replace(/question 4 in its overlap captions/g, '');
  const left = prose.split('\n').filter((l) => /\d/.test(l) || NUMBER_WORDS.test(l.replace(/all.four|Four ways in/gi, '')));
  assert.deepStrictEqual(left, []);
});

test('the skill keeps Jane Street\'s text verbatim as Part A and their licence intact', () => {
  const lic = read('.claude/skills/socrates-gremlin/LICENSE-janestreet.md');
  const sha = (t) => crypto.createHash('sha256').update(t).digest('hex');
  // upstream LICENSE.md and socratic-tutor/SKILL.md, at github.com/janestreet/agent_skills commit 45a7e47ad18b692e0df94df5619bc38b482f3d51 (read and byte-compared 2026-12-19)
  assert.strictEqual(sha(lic), '92cd3e89e1331afd684eef3d4e98c3e53259f572cc57667b63da223f61ecbc84');
  assert.ok(skill.trimEnd().endsWith(lic.trimEnd()), 'the full notice closes SKILL.md');
  const start = skill.indexOf('### Socratic Tutor');
  const partA = skill.slice(start, skill.indexOf('\n---\n', start));
  assert.strictEqual(sha(partA.replace(/^#+ /gm, '# ').trim()), '0e1f557ea1ac0c64eedda4963a2e226441e8862406bb97e91b17b4e653945496');
});
