// Explore E1 and Play P1 in the site shell (INT-2026-12-03-002, C4 and C5). Static checks; the rendered runs are in
// docs/design/ET-explore-play/checkpoint-1/. No network, no browser.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const ROUTES = ['explore/index.html', 'explore/evaluate/index.html', 'explore/authority/index.html', 'explore/evaluate/notes/index.html',
  'explore/authority/notes/index.html', 'explore/constrain/index.html', 'explore/verify/index.html', 'explore/oversee/index.html',
  'explore/observe/index.html', 'explore/contain/index.html', 'play/index.html'];

test('every new route carries the product navigation, the disclosure, one current route and loads only its own files', () => {
  for (const r of ROUTES) {
    const h = read(`site/${r}`);
    const nav = h.match(/<nav aria-label="Soundings">([\s\S]*?)<\/nav>/)[1];
    assert.deepStrictEqual(nav.match(/href="[^"]+"/g), ['href="/watch/"', 'href="/explore/"', 'href="/play/"', 'href="/assurance/"', 'href="/methodology/"'], r);
    assert.match(nav, r.startsWith('play') ? /href="\/play\/" aria-current="page"/ : /href="\/explore\/" aria-current="page"/, r);
    assert.match(h, /Everything here is invented[^<]*not guidance or assurance/, r);
    for (const src of [...h.matchAll(/(?:src|href)="(\/[^"]+\.(?:js|css))"/g)].map((m) => m[1])) {
      const file = src === '/shared/tokens.css' ? 'experiments/cinematic/shared/tokens.css' : src.startsWith('/models/') ? 'experiments/cinematic/experience/' + src.slice(8) : 'site' + src;
      assert.ok(fs.existsSync(path.join(ROOT, file)), `${r}: ${src} does not exist`);
    }
  }
});

test('every Explore place page carries the seven-word place bar with the current place marked', () => {
  const places = ['evaluate', 'constrain', 'verify', 'oversee', 'observe', 'contain', 'authority'];
  for (const r of ROUTES.filter((x) => x.startsWith('explore/'))) {
    const bar = read(`site/${r}`).match(/<nav class="places"[^>]*>([\s\S]*?)<\/nav>/)[1];
    // INT-2026-12-13-001 (owner O6): the built places are links; the five unbuilt ones are named, marked 'later', never linked.
    assert.deepStrictEqual([...bar.matchAll(/href="\/explore\/([a-z]+)\/"/g)].map((m) => m[1]), ['evaluate', 'authority'], r);
    assert.strictEqual((bar.match(/<span class="later"[^>]*>[^<]+<small>later<\/small><\/span>/g) || []).length, 5, r);
    const cur = r.split('/')[1];
    assert.strictEqual((bar.match(/aria-current="page"/g) || []).length, places.includes(cur) ? 1 : 0, r);
  }
});

test('the local preview serves only the four teaching models, read-only, from their one source', () => {
  const s = read('scripts/serve-site.mjs');
  assert.match(s, /\['central-model\.js', 'control-model\.js', 'gate-model\.js', 'permit-model\.js'\]/);
  assert.doesNotMatch(s, /writeFile|appendFile/);
});

test('no figure is typed into the Explore or Play pages: the counts come from the models at runtime', () => {
  for (const r of ROUTES) {
    const text = read(`site/${r}`).replace(/<script[\s\S]*?<\/script>|<[^>]+>/g, ' ');
    for (const n of ['400', '60', '200', '23', '34', '30', '3 in 100', '£40', '£55', '9 wrong', '4 wrong']) assert.ok(!new RegExp('(^|[^\\d])' + n + '($|[^\\d])').test(text), `${r} types the figure ${n}`);
  }
  // and in the scripts' sentences (Codex V9): figures come from the model exports, never a literal in copy
  for (const f of ['site/explore/explore.js', 'site/play/play.js']) {
    const quoted = [...read(f).replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/^\s*\/\/.*$/gm, ' ').matchAll(/'([^'\\]*(?:\\.[^'\\]*)*)'/g)].map((m) => m[1]).join(' | ');
    for (const n of [/\b400\b/, /\b200\b/, /\b3 in 100\b/, /£4\d|£5\d/]) assert.doesNotMatch(quoted, n, f);
  }
});

test('Play never quotes the permit model\'s error-budget sentence; Explore quotes it only with its limit line', () => {
  for (const f of fs.readdirSync(path.join(ROOT, 'site/play'), { recursive: true }).filter((x) => fs.statSync(path.join(ROOT, 'site/play', x)).isFile())) assert.doesNotMatch(read(`site/play/${f}`), /error budget|envelope:target|ENVELOPE\.target/i, f);
  for (const r of ['explore/authority/index.html', 'explore/authority/notes/index.html']) {
    const h = read(`site/${r}`);
    if (/envelope:target|id="n-envelope"/.test(h)) assert.match(h, /<span data-fill="figure:target"><\/span> is a threshold on a test(\.|,)[^<]*(not a live budget|A live error budget would need)/, r);
  }
});

test('the five unbuilt places say so, and fill their lines verbatim from the control model', () => {
  for (const g of ['constrain', 'verify', 'oversee', 'observe', 'contain']) {
    const h = read(`site/explore/${g}/index.html`);
    assert.match(h, /Not built in this slice/);
    for (const f of ['aim', 'notGuarantee', 'authority']) assert.match(h, new RegExp(`data-fill="group:${g}:${f}"`), `${g} ${f}`);
  }
});

test('INT-2026-12-13-001: no built page links to an unbuilt place, and the drawing never links one', () => {
  for (const r of ROUTES.filter((x) => !/^explore\/(constrain|verify|oversee|observe|contain)\//.test(x))) {
    assert.doesNotMatch(read(`site/${r}`), /href="\/explore\/(constrain|verify|oversee|observe|contain)\/"/, r);
  }
  const ov = read('site/shared/operating-view.js');
  for (const g of ['constrain', 'verify', 'oversee', 'observe', 'contain']) assert.match(ov, new RegExp(`${g}: \\{[^}]*later: true`), g);
  assert.match(ov, /opts\.links && !p\.later \?/);
  assert.match(read('site/explore/explore.js'), /var BUILT = \{ evaluate: true, authority: true \};/);
});
