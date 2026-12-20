// The launch build (INT-2026-12-13-001). Builds into a temporary folder and checks it statically: what is in and out,
// the walkthrough's three recorded edits, and a crawl from / in which every internal link and asset resolves.
// No network, no browser.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

let built, out;
test.before(async () => {
  const { build } = await import('../scripts/build-launch.mjs');
  out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'et-launch-')), 'site');
  built = build(out);
});
const read = (r) => fs.readFileSync(path.join(out, r), 'utf8');

test('placeholders and unbuilt places are not published; the shell, models and walkthrough are', () => {
  for (const r of built) assert.ok(!/^(fund-desk|explore\/(constrain|verify|oversee|observe|contain))\//.test(r) && r !== 'shared/stub.css', r);
  for (const r of ['index.html', 'methodology/index.html', 'assurance/index.html', 'shared/tokens.css', 'models/permit-model.js', 'assurance/assets/ship.png']) assert.ok(built.includes(r), r);
  for (const r of built.filter((x) => x.endsWith('.html'))) assert.doesNotMatch(read(r), /Not built|placeholder for local review/i, r);
});

test('the walkthrough carries the exploratory banner and no link to the fund desk; nothing else in it changed', () => {
  const h = read('assurance/index.html');
  assert.match(h, /<p class="launch-banner"><strong>Alpha &middot; exploratory walkthrough\.<\/strong>/);
  assert.doesNotMatch(h, /href="[^"]*fund-desk/);
  for (const f of fs.readdirSync(path.join(__dirname, '../experiments/cinematic/experience')).filter((x) => /\.(js|css)$/.test(x))) {
    assert.ok(fs.readFileSync(path.join(out, 'assurance', f)).equals(fs.readFileSync(path.join(__dirname, '../experiments/cinematic/experience', f))), f);
  }
});

test('crawl from /: every page reachable by links, every internal href and src resolves in the build', () => {
  const resolveRef = (from, ref) => {
    const u = new URL(ref, 'https://et.invalid/' + from);
    if (u.origin !== 'https://et.invalid') return null; // external
    let p = decodeURIComponent(u.pathname).slice(1);
    if (p === '' || p.endsWith('/')) p += 'index.html';
    return p;
  };
  const seen = new Set(), queue = ['index.html'], missing = [];
  while (queue.length) {
    const page = queue.shift(); if (seen.has(page)) continue; seen.add(page);
    const h = read(page).replace(/<!--[\s\S]*?-->/g, '');
    for (const [, ref] of h.matchAll(/(?:href|src|data-src)="([^"#][^"]*)"/g)) {
      if (/^(data:|mailto:)/.test(ref)) continue;
      const p = resolveRef(page, ref); if (!p) continue;
      if (p.startsWith('watch/media/')) continue; // the separate media release
      if (!fs.existsSync(path.join(out, p))) missing.push(`${page} -> ${ref}`);
      else if (p.endsWith('.html')) queue.push(p);
    }
  }
  assert.deepStrictEqual(missing, []);
  for (const r of ['watch/index.html', 'explore/index.html', 'explore/evaluate/index.html', 'explore/authority/index.html', 'play/index.html', 'assurance/index.html', 'methodology/index.html', 'socrates/index.html', 'toy/index.html']) assert.ok(seen.has(r), `${r} not reachable from /`);
});

test('the toy page keeps its 400-word budget (owner O7 default), and the gateway stays as short', () => {
  const words = (r) => read(r).match(/<main[\s\S]*<\/main>/)[0].replace(/<[^>]+>/g, ' ').replace(/&[a-z]+;/g, ' ');
  for (const r of ['toy/index.html', 'index.html']) assert.ok(words(r).split(/\s+/).filter(Boolean).length <= 400, r);
  for (const re of [/never fails/, /Four ways in/, /What they can show/, /What they cannot show/, /Still unproven/, /what evidence would you need/i]) assert.match(words('toy/index.html'), re);
});

// Owner, Release Decision 01 (2026-12-13): the narrated film is not approved. The default build is the no-film edition.
test('no-film edition: no media file, and no built file refers to the film, its captions, its stills or the voice', () => {
  for (const r of built) assert.doesNotMatch(r, /^watch\/media\/|\.(mp4|m4v|webm|vtt|m4a|mp3|wav|aac|ogg)$/i, r);
  assert.ok(!built.includes('watch/watch.js'), 'no player script in the no-film edition');
  for (const r of built.filter((x) => /\.(html|js|css)$/.test(x))) assert.doesNotMatch(read(r), /watch\/media\/|media\/engineering-trust-watch|<video|<track|\.mp4\b|\.vtt\b|AI voice model/i, r);
  const w = read('watch/index.html');
  assert.match(w, /<strong>Preview without the film\.<\/strong>/);
  assert.match(w, /<img src="\/watch\/poster-fallback\.jpg"/);
  assert.strictEqual((w.match(/<p class="cap">/g) || []).length, 9, 'all nine scenes of narration are kept');
  assert.strictEqual((w.match(/<p class="pic">/g) || []).length, 9, 'all nine scene descriptions are kept');
  assert.match(read('toy/index.html'), /<span class="tag">Preview · the film as text<\/span>/);
  assert.match(read('index.html'), /the film&rsquo;s story, as text\./);
  assert.doesNotMatch(read('methodology/index.html'), /recreated with an AI voice/);
});

test('the film edition is refused until the owner approves the media release; once approved it builds with the player and the alpha mark', async () => {
  const { build } = await import('../scripts/build-launch.mjs');
  const dir = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'et-film-')), 'site');
  const approved = JSON.parse(fs.readFileSync(path.join(__dirname, '../deploy/media-release.json'), 'utf8')).approved === true;
  if (!approved) { assert.throws(() => build(dir, { withFilm: true }), /not approved/); return; }
  const files = build(dir, { withFilm: true });   // owner uploaded and approved m-8e78fd842397 on 2026-12-20
  assert.ok(files.includes('watch/watch.js'));
  const w = fs.readFileSync(path.join(dir, 'watch/index.html'), 'utf8');
  assert.match(w, /<video/);
  assert.match(w, /<strong>Alpha\.<\/strong>/);
});

test('Socrates (alpha, owner sign-off 2026-12-20): its page says alpha, and its three files are the repo copies, licence notice intact', async () => {
  const { SOCRATES_FILES } = await import('../scripts/build-launch.mjs');
  const h = read('socrates/index.html');
  assert.match(h, /<p class="launch-banner" data-testid="alpha-banner"><strong>Alpha, experimental learning medium\.<\/strong>/);
  assert.match(h, /not an assessment of anyone/);
  assert.match(h, /data-testid="answer-key-note"><strong>Do not open the course file\.<\/strong> It holds the answer key/);
  assert.match(read('toy/index.html'), /<a href="\/socrates\/">Socrates<\/a>, an alpha, experimental tutor/);
  assert.match(read('index.html'), /<a class="gw-soc-main" href="\/socrates\/">Start with Socrates<\/a>/);
  assert.strictEqual(SOCRATES_FILES.length, 3);
  for (const [to, from] of SOCRATES_FILES) {
    assert.ok(fs.readFileSync(path.join(out, 'socrates/files', to)).equals(fs.readFileSync(path.join(__dirname, '..', from))), to);
    assert.ok(h.includes(`href="/socrates/files/${to}" download="${to}"`), `${to} not offered on the page`);
  }
  for (const f of ['SKILL.md', 'LICENSE-janestreet.md']) assert.match(read(`socrates/files/${f}`), /Copyright \(c\) 2026 Jane Street Group, LLC[\s\S]*Permission is hereby granted/);
  assert.match(read('socrates/files/SKILL.md'), /Status: alpha, experimental learning medium/);
});

test('every built page carries an alpha mark, exactly one banner, and the banner stylesheet (owner, 2026-12-20)', () => {
  for (const r of built.filter((x) => x.endsWith('.html'))) {
    const h = read(r);
    assert.strictEqual((h.match(/class="launch-banner"/g) || []).length, 1, `${r}: banners`);
    assert.match(h, /<p class="launch-banner"[^>]*><strong>Alpha[ .,&]/, `${r}: no alpha mark`);
    assert.ok(h.includes('href="/shared/banner.css"'), `${r}: no banner stylesheet`);
  }
});
