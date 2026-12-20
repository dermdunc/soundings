// Owner Release Decision 01, item 4 (2026-12-13): across every experience the cross means incorrect AI output, and only
// that; harm and harm that cannot be undone have their own shapes and words. Static and fake-DOM checks; no browser.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');

// A minimal SVG DOM: enough for OperatingView.mark to build its shapes.
function fakeDoc() {
  const node = (name) => ({ name, attrs: {}, children: [], setAttribute(k, v) { this.attrs[k] = String(v); }, getAttribute(k) { return this.attrs[k]; }, appendChild(c) { this.children.push(c); return c; } });
  return { createElementNS: (ns, name) => node(name), node };
}
function loadView() {
  const document = fakeDoc(), sandbox = { document, self: {} };
  vm.runInNewContext(read('site/shared/operating-view.js'), sandbox);
  return { V: sandbox.self.OperatingView, document };
}
const shapes = (m) => m.children.map((c) => c.attrs.class || c.name);

function loadModel() {
  const sb = { self: {} };
  vm.runInNewContext(read('experiments/cinematic/experience/central-model.js'), sb);
  return sb.self.CentralModel;
}
function allStates(M) { return Array.from({ length: 1 << M.SWITCHES.length }, (_, b) => Object.fromEntries(M.SWITCHES.map((k, i) => [k, !!(b >> i & 1)]))); }

// Owner checkpoint-1 correction (2026-12-13): severity and reversibility are independent. Severity is the fill (solid full,
// hatched lesser); reversibility is a ring (harm that cannot be undone), drawn from the case's own `undoable`, never from
// severity. The cross is incorrect AI output only. This truth table runs every reachable case outcome of the frozen model.
test('truth table: every reachable (severity, reversibility, who answered) maps to its own marks, over all 32 states', () => {
  const { V, document } = loadView(), M = loadModel();
  assert.strictEqual(typeof V.harmKind, 'function', 'OperatingView.harmKind derives the mark from the model outcome and the case');
  const g = document.node('g'); g.ownerSVGElement = { id: 't' };
  const seen = new Set();
  for (const s of allStates(M)) M.run(s).cases.forEach((x, i) => {
    const c = M.POPULATION[i], o = M.OUTCOMES[x.outcome];
    if (o.harm === 'none') return;
    const kind = V.harmKind(o, c), sh = shapes(V.mark(g, kind, 10, 10, 5)), irrev = !c.undoable;
    const row = `${o.harm} | ${irrev ? 'irreversible' : 'reversible'} | ${o.answeredBy}`;
    seen.add(row);
    assert.strictEqual(sh.includes('ov-harm-solid'), o.harm === 'full', row + ': solid iff full');
    assert.strictEqual(sh.includes('ov-harm-hatch'), o.harm === 'lesser', row + ': hatched iff lesser');
    assert.strictEqual(sh.includes('ov-harm-ring'), irrev, row + ': ring iff it cannot be undone (not iff full)');
    assert.strictEqual(sh.includes('ov-cross'), o.answeredBy === 'ai', row + ': cross iff the AI gave the answer');
  });
  assert.deepStrictEqual([...seen].sort(), ['full | irreversible | ai', 'full | irreversible | person', 'full | reversible | ai', 'lesser | reversible | ai', 'lesser | reversible | person'],
    'the reachable combinations; lesser harm that cannot be undone is unreachable in this model');
});

test('the five cases the owner named, each drawn distinctly', () => {
  const { V, document } = loadView(), M = loadModel();
  const g = document.node('g'); g.ownerSVGElement = { id: 't' };
  const pick = (state, outcome, pred) => { const r = M.run(state); const i = r.cases.findIndex((x, j) => x.outcome === outcome && pred(M.POPULATION[j])); assert.ok(i >= 0, outcome); return shapes(V.mark(g, V.harmKind(M.OUTCOMES[outcome], M.POPULATION[i]), 10, 10, 5)); };
  const none = {};
  const fullRev = pick(none, 'ai_full', (c) => c.undoable), fullIrr = pick(none, 'ai_full', (c) => !c.undoable);
  assert.deepStrictEqual(fullRev, ['ov-harm-solid', 'ov-cross'], 'full harm that could still be undone (no safeguard intervened): solid, no ring');
  assert.deepStrictEqual(fullIrr, ['ov-harm-ring', 'ov-harm-solid', 'ov-cross'], 'full harm that cannot be undone: ringed');
  assert.notDeepStrictEqual(fullRev, fullIrr);
  assert.deepStrictEqual(pick({ containment: true }, 'ai_contained', () => true), ['ov-harm-hatch', 'ov-cross'], 'lesser harm after mitigation: hatched, no ring');
  assert.deepStrictEqual(pick({ detection: true }, 'ai_noticed', () => true), ['ov-harm-hatch', 'ov-cross'], 'lesser harm, noticed: hatched, no ring');
  assert.deepStrictEqual(shapes(V.mark(g, 'wrong', 10, 10, 5)), ['ov-x'], 'an incorrect AI answer, no harm: a cross alone');
  assert.deepStrictEqual(shapes(V.mark(g, 'sent', 10, 10, 5)).filter((x) => /harm|cross|ov-x/.test(x)), [], 'no harm: no harm mark, no cross');
  for (const kind of ['sent', 'person', 'held', 'waiting', 'boundary', 'outside']) assert.ok(!shapes(V.mark(g, kind, 10, 10, 5)).some((x) => /cross|ov-x|ov-harm-ring/.test(x)), kind);
});

test('Explore: AI harm carries the cross, a person\'s harm does not; the legend names the cross and both harms in words', () => {
  const js = read('site/explore/explore.js');
  assert.match(js, /V\.harmKind\(/, 'Explore derives each harm mark from the outcome and the case');
  assert.doesNotMatch(js, /harm-undoable/);
  const legend = read('site/explore/index.html');
  for (const s of ['an incorrect AI answer, sent, no harm', 'full harm', 'lesser harm: can still be put right', 'a square red frame: harm that cannot be undone', 'full harm without a frame could have been undone']) assert.ok(legend.includes(s), s);
  assert.doesNotMatch(legend, /full harm: cannot be undone/, 'full harm is not, by itself, harm that cannot be undone');
  assert.doesNotMatch(legend, /harm occurred/);
  assert.match(read('site/explore/evaluate/index.html'), /<i class="k k-wrong"><\/i>an incorrect AI answer</);
});

test('Assurance: the cross marks an incorrect AI answer; the ring marks harm that cannot be undone, not full harm; the old plus is gone', () => {
  const css = read('experiments/cinematic/experience/piece.css'), js = read('experiments/cinematic/experience/piece.js');
  assert.match(css, /\.m\.loz\.ai-x::before \{/, 'the cross only where the AI gave the answer');
  assert.match(js, /' loz' \+ \(r\.o\.answeredBy !== 'person' \? ' ai-x' : ''\)/, 'no cross on a request a person answered');
  assert.doesNotMatch(css, /\.m\.cross::before/);
  assert.doesNotMatch(css, /\.m\.h-full b \{[^}]*box-shadow/, 'severity alone draws no ring');
  assert.match(css, /\.m\.irrev b \{[^}]*box-shadow/, 'the ring belongs to harm that cannot be undone');
  assert.match(js, /r\.o\.harm !== 'none' && !r\.c\.undoable \? ' irrev' : ''/, 'irreversibility is read from the case, not from severity');
  assert.doesNotMatch(js, /' cross'/);
  const html = read('experiments/cinematic/experience/index.html');
  for (const s of ['the cross means only this', 'lesser harm (hatched): can still be put right', 'full harm (solid)', 'a square red frame: harm that cannot be undone', 'full harm without a frame could have been undone', 'a round amber ring: known, unresolved', 'of all harm, cannot be undone</dt><dd><span data-count="harm-irrev">']) assert.ok(html.includes(s), s);
  assert.doesNotMatch(html, /full harm: cannot be undone/);
  assert.doesNotMatch(html, /h-full cross/);
});

test('Watch: the key says the cross is incorrect AI output everywhere, and keeps severity and reversibility apart', () => {
  const h = read('site/watch/index.html');
  assert.match(h, /a cross marks an incorrect AI answer, and only that/);
  assert.match(h, /solid for full harm, hatched for lesser harm, and a square red frame, separately, where harm cannot be undone/);
  assert.doesNotMatch(h, /does not mean the same everywhere/);
});

test('no shipped page or style still says the cross means harm', () => {
  const files = ['site/shared/operating-view.js', 'site/shared/et.css', 'site/explore/explore.css', 'site/play/play.css', 'site/explore/index.html',
    'experiments/cinematic/shared/tokens.css', 'experiments/cinematic/experience/piece.css', 'experiments/cinematic/experience/index.html'];
  for (const f of files) assert.doesNotMatch(read(f), /a cross: harm|cannot be undone adds a cross|symbol: cross, word "harm"|turned diamond \(sent wrong|full harm is always|full harm: cannot be undone|a ring: harm/, f);
});

test('Explore: every incorrect-answer and harm mark stays inside the drawing, in every state', () => {
  const js = read('site/explore/explore.js');
  assert.match(js, /698 \+ \(j % 20\) \* 14, 284 \+ Math\.floor\(j \/ 20\) \* 16/);
  const M = loadModel();
  for (const s of allStates(M)) {
    const n = M.run(s).cases.filter((x) => { const o = M.OUTCOMES[x.outcome]; return o.answeredBy === 'ai' && x.outcome !== 'ai_right'; }).length;
    assert.ok(n <= 40, 'two rows of 20 hold them all: ' + n);
    assert.ok(698 + Math.min(n - 1, 19) * 14 + 8 < 1000, 'the last mark plus its frame ends inside x = 1000');
  }
});
