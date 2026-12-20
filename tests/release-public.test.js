// Release tooling for the Engineering Trust launch (scripts/release-public.mjs). No AWS, no network.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const REL = path.join(ROOT, 'experiments/publication/film3d/release-v71');
const V = 'engineering-trust-watch-v71';
const load = () => import(path.join(ROOT, 'scripts/release-public.mjs'));

// A minimal complete MP4: ftyp, moov and mdat boxes that tile the buffer.
function box(type, body = Buffer.alloc(0)) { const h = Buffer.alloc(8); h.writeUInt32BE(8 + body.length); h.write(type, 4, 'latin1'); return Buffer.concat([h, body]); }
const MP4 = Buffer.concat([box('ftyp', Buffer.from('isom')), box('moov'), box('mdat', Buffer.from([1, 2, 3]))]);
const JPG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0]);
// The committed v7.1 release files (description, captions, poster, stills) and a stand-in MP4 (the film is never committed).
function film(over = {}) {
  const f = {};
  for (const n of [`${V}.json`, `${V}.vtt`, `${V}.jpg`, ...Array.from({ length: 9 }, (_, i) => `${V}-scene-${i + 1}.jpg`)]) f[n] = fs.readFileSync(path.join(REL, n));
  f[`${V}.mp4`] = MP4;
  return Object.assign(f, over);
}

test('the committed poster, stills, captions and description with the film pass the film audit', async () => {
  const m = await load();
  assert.deepStrictEqual(m.auditFilm(film()), []);
});

test('the media release id follows the content: same files, same id; one byte changed, new id', async () => {
  const m = await load();
  const a = m.mediaManifest(film()), b = m.mediaManifest(film());
  assert.strictEqual(a.release_id, b.release_id);
  assert.match(a.release_id, /^m-[0-9a-f]{12}$/);
  assert.strictEqual(a.site, 'engineering-trust');
  assert.strictEqual(a.files.length, m.FILM_FILES.length);
  for (const x of a.files) assert.strictEqual(x.content_type, { '.jpg': 'image/jpeg', '.json': 'application/json; charset=utf-8', '.mp4': 'video/mp4', '.vtt': 'text/vtt; charset=utf-8' }[path.extname(x.path)]);
  const c = m.mediaManifest(film({ [`${V}.mp4`]: Buffer.concat([MP4.subarray(0, MP4.length - 1), Buffer.from([9])]) }));
  assert.notStrictEqual(a.release_id, c.release_id);
});

test('the film audit refuses what must not be published', async () => {
  const m = await load();
  const has = (files, re) => assert.ok(m.auditFilm(files).some((p) => re.test(p)), m.auditFilm(files).join('; '));
  const f = film(); delete f[`${V}.vtt`];
  has(f, /vtt: missing/);
  has(film({ [`${V}.mp4`]: Buffer.from('not a video') }), /not a complete MP4/);
  const g = film(); delete g[`${V}.mp4`];
  has(g, /v71\.mp4: missing/);
  has(film({ [`${V}-scene-5.jpg`]: Buffer.from('png?') }), /scene-5\.jpg: not a JPEG/);
  has(film({ [`${V}.jpg`]: Buffer.from('png?') }), /not a JPEG/);
  has(film({ 'extra.txt': Buffer.from('x') }), /extra\.txt: not allowed/);
  has(film({ 'engineering-trust-watch-landscape.mp4': MP4 }), /landscape\.mp4: not allowed/);
  has(film({ [`${V}.json`]: Buffer.from('{"disclosure":"A film."}') }), /disclosure must say/);
  has(film({ [`${V}.vtt`]: Buffer.from('WEBVTT\n\nsee /Users/someone/film') }), /local file path/);
  has(film({ [`${V}.vtt`]: Buffer.from('WEBVTT\n\nhttp://127.0.0.1:4420/x') }), /local development address/);
  has(film({ [`${V}.vtt`]: Buffer.from('WEBVTT\n\nwrite to someone@example.com') }), /email address/);
});

test('the site audit enforces the consumer CSP and keeps media out of site releases', async () => {
  const m = await load();
  const ok = (p) => !p.startsWith(m.FILM_MOUNT) && !/\.(mp4|vtt)$/.test(p);
  assert.deepStrictEqual(m.auditFiles({ 'index.html': Buffer.from('<script src="a.js"></script><link rel="stylesheet" href="a.css">'), 'a.js': Buffer.from('x.style.width = "1px"') }, ok), []);
  const has = (files, re) => assert.ok(m.auditFiles(files, ok).some((p) => re.test(p)), m.auditFiles(files, ok).join('; '));
  has({ 'index.html': Buffer.from('<script>alert(1)</script>') }, /inline script/);
  has({ 'index.html': Buffer.from('<p style="color:red">x</p>') }, /inline style/);
  has({ 'index.html': Buffer.from('<button onclick="go()">x</button>') }, /inline event handler/);
  has({ [`watch/media/${V}.mp4`]: MP4 }, /not allowed/);
});

test('a site manifest pins the film at its mount and refuses a malformed release id', async () => {
  const m = await load();
  const pin = { release_id: 'm-000000000000', manifest_sha256: '0'.repeat(64), mount: m.FILM_MOUNT };
  const s = m.siteManifest({ 'index.html': Buffer.from('<p>x</p>') }, 's-abc123-1-1', pin);
  assert.deepStrictEqual(s.requires, [pin]);
  assert.strictEqual(s.kind, 'site');
  assert.throws(() => m.siteManifest({}, 'release-1', pin), /s-<commit>/);
});

test('the captions are the narration: one cue per script-v71 card, word for word, in order, timed to the owner-voice build', () => {
  const S = require(path.join(ROOT, 'experiments/publication/film3d/script-v71.js'));
  const timing = fs.readFileSync(path.join(ROOT, 'experiments/publication/film3d/animatic-v71-timing.js'), 'utf8');
  const T = JSON.parse(timing.slice(timing.indexOf('{'), timing.lastIndexOf('}') + 1));
  const vtt = fs.readFileSync(path.join(REL, `${V}.vtt`), 'utf8');
  assert.match(vtt, /^WEBVTT\n/);
  assert.match(vtt, /v7\.1 animatic, a preview, not the final film/);
  const sec = (x) => { const [h, m, s] = x.split(':'); return 3600 * h + 60 * m + Number(s); };
  const cues = vtt.trim().split('\n\n').slice(2).map((c) => { const l = c.split('\n'); const [a, b] = l[1].split(' --> ').map(sec); return { n: Number(l[0]), a, b, text: l.slice(2).join(' ') }; });
  assert.strictEqual(cues.length, S.CARDS.length); // 38, the end card's two lines included
  cues.forEach((c, i) => {
    assert.strictEqual(c.n, i + 1);
    assert.strictEqual(c.text, S.CARDS[i][3].replace(/<[^>]+>/g, ''), `cue ${i + 1}`);
    assert.ok(Math.abs(c.a - T.cards[i].start) < 0.001, `cue ${i + 1} starts when the line is spoken`);
    assert.ok(c.b > T.cards[i].end, `cue ${i + 1} stays up until its words have finished`);
    if (i) assert.ok(c.a >= cues[i - 1].b, `cue ${i + 1} overlaps the one before`);
  });
  assert.ok(cues[cues.length - 1].b <= T.duration, 'the last cue ends inside the film');
  assert.strictEqual(cues[cues.length - 1].text, 'Responsible autonomy, engineered.');
});

test('a no-film release: refuses media and any reference to it, pins nothing, and is never bound to production', async () => {
  const m = await load();
  assert.deepStrictEqual(m.noFilmProblems({ 'watch/index.html': Buffer.from('<img src="/watch/poster-fallback.jpg">'), 'a.css': Buffer.from('p{}') }), []);
  for (const [files, re] of [
    [{ 'watch/media/x.jpg': Buffer.from('x') }, /media in a no-film release/],
    [{ 'x.mp4': MP4 }, /media in a no-film release/],
    [{ 'watch/index.html': Buffer.from('<video><source src="media/engineering-trust-watch-v71.mp4"></video>') }, /refers to the film/],
    [{ 'watch/watch.js': Buffer.from("var POSTER = 'media/engineering-trust-watch-v71.jpg';") }, /refers to the film/],
  ]) assert.ok(m.noFilmProblems(files).some((p) => re.test(p)), JSON.stringify(Object.keys(files)));
  const s = m.siteManifest({ 'index.html': Buffer.from('<p>x</p>') }, 's-abc123-1-1', null, 'preview');
  assert.strictEqual(s.environment, 'preview');
  assert.ok(!('requires' in s), 'a no-film manifest requires no media release');
});

test('the licence notice address passes only in the two Socrates files that carry it; any other address still fails', async () => {
  const m = await load();
  const any = () => true, notice = Buffer.from('Copyright (c) 2026 Jane Street Group, LLC <opensource-contacts@janestreet.com>\n');
  assert.deepStrictEqual(m.auditFiles({ 'socrates/files/LICENSE-janestreet.md': notice, 'socrates/files/SKILL.md': notice }, any), []);
  assert.match(m.auditFiles({ 'socrates/files/socrates-rai-pack.md': notice }, any).join('\n'), /an email address/);
  assert.match(m.auditFiles({ 'socrates/index.html': notice }, any).join('\n'), /an email address/);
  assert.match(m.auditFiles({ 'socrates/files/SKILL.md': Buffer.from('ask someone@example.org') }, any).join('\n'), /an email address/);
  assert.strictEqual(m.contentTypeOf('socrates/files/SKILL.md'), 'text/markdown; charset=utf-8');
});

test('the release audit refuses inline code in any quoting, javascript: URLs and files from other sites (council review)', async () => {
  const m = await load();
  const any = () => true, has = (html, re) => assert.match(m.auditFiles({ 'index.html': Buffer.from(html) }, any).join('\n'), re, html);
  has("<p style='color:red'>x</p>", /inline style/);
  has('<p style=color:red>x</p>', /inline style/);
  has("<b onclick='go()'>x</b>", /inline event handler/);
  has('<b onclick=go()>x</b>', /inline event handler/);
  has('<b ONCLICK = "go()">x</b>', /inline event handler/);
  has('<a href="javascript:alert(1)">x</a>', /javascript: URL/);
  has('<img src="https://tracker.example/p.gif" alt="">', /another site/);
  has('<script src="//cdn.example/x.js"></script>', /another site/);
  // bypasses the gateway review found (2026-12-20)
  has('<svg/onload=alert(1)>', /inline event handler/);
  has('<use xlink:href="javascript:alert(1)"/>', /javascript: URL/);
  has('<a href="&#106;avascript:alert(1)">x</a>', /javascript: URL/);
  has('<a href="java\tscript:alert(1)">x</a>', /javascript: URL/);
  has('<link rel=stylesheet href="https://cdn.example/x.css">', /another site/);
  has('<object data="https://x.example/a.swf"></object>', /another site/);
  has('<svg><use href="https://x.example/s.svg#a"/></svg>', /another site/);
  has('<img srcset="/a.jpg 1x, https://x.example/b.jpg 2x" alt="">', /another site/);
  has('<form action="https://x.example/collect"></form>', /another site/);
  // prose is not an attribute
  assert.deepStrictEqual(m.auditFiles({ 'index.html': Buffer.from('<p>Click\nonce = done; the house style = plain</p>') }, any), []);
  // what the site does use stays allowed: its own files and plain outbound links
  assert.deepStrictEqual(m.auditFiles({ 'index.html': Buffer.from('<a href="https://example.org/">read</a><img src="/watch/poster-fallback.jpg" alt=""><p class="x" data-on="1">online</p>') }, any), []);
});
