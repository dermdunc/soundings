// The product's Watch route (site/watch) and the v7.1 animatic it shows as a labelled preview (owner decision O1,
// 2026-12-13). Static checks; the browser evidence is in docs/launch/2026-12-13/evidence/watch/. No network.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const SITE = path.join(ROOT, 'site');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const load = () => import(path.join(ROOT, 'scripts/release-public.mjs'));
function walk(dir, rel = '') {
  const out = {};
  for (const n of fs.readdirSync(path.join(dir, rel)).sort()) {
    const r = rel ? `${rel}/${n}` : n;
    if (fs.statSync(path.join(dir, r)).isDirectory()) Object.assign(out, walk(dir, r)); else out[r] = fs.readFileSync(path.join(dir, r));
  }
  return out;
}
const text = (h) => h.replace(/<[^>]+>/g, ' ').replace(/&rsquo;|&#x27;|’/g, "'").replace(/&ldquo;|&rdquo;/g, '"').replace(/&pound;/g, '£').replace(/\s+/g, ' ');

test('every site file passes the release audit: the consumer CSP, no restricted text, no media', async () => {
  const m = await load();
  assert.deepStrictEqual(m.auditFiles(walk(SITE), (p) => !p.startsWith(m.FILM_MOUNT) && !/\.(mp4|vtt)$/.test(p)), []);
});

test('the Watch page asks only for files the media release carries', async () => {
  const m = await load();
  const refs = new Set([...(read('site/watch/index.html') + read('site/watch/watch.js')).matchAll(/media\/([\w.-]+)/g)].map((x) => x[1]));
  assert.ok(refs.size >= 12, [...refs].join(' '));
  for (const r of refs) assert.ok(m.FILM_FILES.includes(r), `${r} is not in FILM_FILES`);
  for (const f of m.FILM_FILES.filter((f) => !f.endsWith('.json'))) assert.ok(refs.has(f), `${f} is never used by the page`);
});

test('the transcript carries every storyboard-v71 caption, word for word, in order, one scene each', () => {
  const caps = [...read('experiments/publication/watch/storyboard-v71.md').matchAll(/^- caption: (.+)$/gm)].map((x) => x[1]);
  const html = read('site/watch/index.html'), page = text(html);
  let at = 0;
  for (const c of caps) { const i = page.indexOf(c, at); assert.ok(i >= 0, `missing or out of order: ${c}`); at = i + c.length; }
  assert.strictEqual(caps.length, 9);
  assert.strictEqual((html.match(/<p class="cap">/g) || []).length, 9);
  assert.deepStrictEqual([...html.matchAll(/data-src="media\/engineering-trust-watch-v71-scene-(\d)\.jpg"/g)].map((x) => Number(x[1])), [1, 2, 3, 4, 5, 6, 7, 8, 9]);
});

test('the page is truthful about the v7.1 animatic: a labelled preview, its length, its narration and the AI voice', () => {
  const html = read('site/watch/index.html'), js = read('site/watch/watch.js'), page = text(html);
  assert.match(page, /Watch · about 2 minutes 5 seconds/);
  assert.match(page, /Preview: an animatic, not the final film\./);
  assert.match(page, /placeholders/);
  assert.match(page, /narrated and captioned/);
  assert.match(page, /Narration: the author's voice, recreated with an AI voice model\./);
  assert.doesNotMatch(page, /no narration|89 seconds|89-second|Both editions/i);
  // One edition: no edition toggle, no portrait file
  assert.doesNotMatch(html + js, /data-edition|aria-pressed|portrait|engineering-trust-watch(-landscape)?\.(mp4|jpg|vtt)/);
  assert.match(html, /<track kind="captions" src="media\/engineering-trust-watch-v71\.vtt"/);
  assert.match(html, /preload="none"/);
  // reduced motion keeps leading with the stills, and "Read it instead" stays
  assert.match(js, /prefers-reduced-motion: reduce/);
  assert.match(html, /<a class="totext" href="#transcript">Read it instead<\/a>/);
});

// INT-2026-12-13-001: the launch navigation. Fund desk is not part of the launch (placeholder, excluded from the build).
test('every route carries the same five-route launch navigation and the disclosure', () => {
  for (const r of ['index.html', 'toy/index.html', 'watch/index.html', 'explore/index.html', 'play/index.html', 'methodology/index.html']) {
    const h = read(`site/${r}`);
    const links = [...h.matchAll(/<nav aria-label="Soundings">([\s\S]*?)<\/nav>/g)][0][1].match(/href="[^"]+"/g);
    assert.deepStrictEqual(links, ['href="/watch/"', 'href="/explore/"', 'href="/play/"', 'href="/assurance/"', 'href="/methodology/"'], r);
    assert.match(h, /Everything here is invented[^<]*not guidance or assurance/, r);
    assert.strictEqual((h.match(/aria-current="page"/g) || []).length, ['index.html', 'toy/index.html'].includes(r) ? 0 : 1, r);
  }
});
