#!/usr/bin/env node
// Public release tooling for Soundings (subtitle: Engineering Trust). Audits a built site, and the film's media folder,
// and writes the manifests that the maintainer's own publisher (a private S3 and CloudFront setup, not in this
// repository) uploads. In plain Node because this repository has no build step.
//
//   film  --mp4 <film.mp4> --out <dir>
//        Assembles the Watch film's media folder: the v7.1 animatic (one landscape edition, 960 x 540, a labelled
//        preview) plus the committed poster, captions, scene stills and description from
//        experiments/publication/film3d/release-v71/. Writes nothing into an existing path.
//   media --source <dir> --out <file.json>
//        Audits a media folder (exactly the FILM_FILES) and writes its static-asset-manifest/1 media manifest.
//        Its release id comes from its own content, so the same film always makes the same release.
//   site  --source <built dir> --out <dir> (--release <s-id> | --check-only)
//        Audits a built launch site (allowlisted types, no inline script or style: the consumer's CSP; restricted
//        text) and writes <dir>/site plus <dir>/site.manifest.json pinning the approved film from
//        deploy/media-release.json at FILM_MOUNT. --check-only audits without needing an approved film.
//
// Nothing here talks to AWS. Upload is the publisher's job, run by the maintainer.
// Exit: 0 ok, 1 refused, 3 usage.
import { createHash } from 'node:crypto';
import { existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, realpathSync, statSync, writeFileSync, copyFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const SITE = 'engineering-trust';
export const ENVIRONMENT = 'production';
export const FILM_MOUNT = 'watch/media/';
// The v7.1 animatic (owner decision O1, 2026-12-13: a labelled preview, narrated in an AI voice) exists in one edition,
// landscape. One film, its poster, its captions and description, and nine stills (one per scene) that the Watch page
// shows under reduced motion. The v2 two-edition set (experiments/publication/film3d/release/) is kept unchanged.
export const FILM_SOURCE = 'experiments/publication/film3d/release-v71';
export const FILM_VIDEOS = ['engineering-trust-watch-v71.mp4'];
export const FILM_FILES = [
  'engineering-trust-watch-v71.json', 'engineering-trust-watch-v71.vtt',
  'engineering-trust-watch-v71.jpg', 'engineering-trust-watch-v71.mp4',
  ...Array.from({ length: 9 }, (_, i) => `engineering-trust-watch-v71-scene-${i + 1}.jpg`),
];
export const FILM_DESCRIPTION = 'engineering-trust-watch-v71.json';
export const LIVE_PATH_CACHE_CONTROL = 'public, max-age=0, must-revalidate, s-maxage=300';

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.mp4': 'video/mp4', '.jpg': 'image/jpeg', '.png': 'image/png',
  '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.vtt': 'text/vtt; charset=utf-8', '.woff2': 'font/woff2',
  '.md': 'text/markdown; charset=utf-8',
};
export const contentTypeOf = (p) => TYPES[path.extname(p)];
const isText = (p) => /\.(html|js|css|json|vtt|txt|md)$/.test(p);
/** The MIT licence requires its copyright notice, which carries this address, to travel with the Socrates files: the
 *  only address any published file may contain, and only in those files. */
export const NOTICE_EMAIL = { path: /^socrates\/files\/(SKILL|LICENSE-janestreet)\.md$/, address: 'opensource-contacts@janestreet.com' };

/** Text that must never be published from this lab. */
export const RESTRICTED_MARKERS = [
  [/\/Users\/|\/private\/tmp\/|\/home\/[a-z]/, 'a local file path'],
  [/(127\.0\.0\.1|localhost):\d{2,5}/, 'a local development address'],
  [/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/, 'an email address'],
  [/sourceMappingURL/, 'a source map reference'],
  [/AKIA[0-9A-Z]{16}|aws_secret_access_key|-----BEGIN [A-Z ]*PRIVATE KEY/i, 'a credential shape'],
  [/arn:aws[a-z-]*:/i, 'an AWS ARN'],
];

/** Every problem found in a set of files; empty means they may be written. */
export function auditFiles(files, allowed) {
  const problems = [];
  const paths = Object.keys(files).sort();
  if (paths.length === 0) problems.push('the release is empty');
  for (const p of paths) {
    if (!allowed(p)) { problems.push(`${p}: not allowed in this release`); continue; }
    if (!contentTypeOf(p)) problems.push(`${p}: no known content type`);
    if (p.endsWith('.map')) problems.push(`${p}: source maps are never published`);
    if (!isText(p)) continue;
    let text;
    try { text = new TextDecoder('utf-8', { fatal: true }).decode(files[p]); } catch { problems.push(`${p}: not UTF-8 text`); continue; }
    if (NOTICE_EMAIL.path.test(p)) text = text.split(`<${NOTICE_EMAIL.address}>`).join('<licence notice address>');
    for (const [re, what] of RESTRICTED_MARKERS) if (re.test(text)) problems.push(`${p}: contains ${what}`);
    if (p.endsWith('.html')) {
      // The consumer's CSP allows script-src 'self' and style-src 'self' only: inline code would silently not run.
      if (/<script(?![^>]*\bsrc=)[^>]*>\s*\S/i.test(text)) problems.push(`${p}: inline script (the site's CSP blocks it)`);
      // Attributes are read inside tags only, in any quoting or none (council review 2026-12-20: single-quoted and
      // unquoted attributes slipped past; prose such as "style = plain" must not trip it). The CSP stays the backstop:
      // this check catches mistakes that would silently break a page, it is not a sanitiser.
      if (/<style[\s>]/i.test(text)) problems.push(`${p}: inline style (the site's CSP blocks it)`);
      const tags = text.replace(/<!--[\s\S]*?-->/g, '').match(/<[a-z][^>]*>/gi) || [];
      const attr = (name) => new RegExp(`[\\s/"']${name}\\s*=`, 'i');
      const value = (names) => new RegExp(`[\\s/"'](?:${names})\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]*))`, 'gi');
      const val = (m) => (m[1] ?? m[2] ?? m[3] ?? '').trim();
      const plain = (v) => v.replace(/&#x?[0-9a-f]+;?|&[a-z]+;|[\u0000-\u0020]/gi, (m) => (/^&#/.test(m) ? String.fromCharCode(parseInt(m.replace(/[&#x;]/gi, ''), /x/i.test(m) ? 16 : 10)) : '')).toLowerCase();
      for (const t of tags) {
        if (attr('style').test(t)) problems.push(`${p}: inline style (the site's CSP blocks it)`);
        if (attr('on[a-z]+').test(t)) problems.push(`${p}: inline event handler (the site's CSP blocks it)`);
        for (const m of t.matchAll(value('href|xlink:href|src|action|formaction|data'))) if (plain(val(m)).startsWith('javascript:')) problems.push(`${p}: javascript: URL (the site's CSP blocks it)`);
        // The pages load only their own files. Outbound links (<a href>) are fine; anything fetched from elsewhere is not.
        const fetches = /^<a[\s>]/i.test(t) ? 'src|srcset|data-src|poster|data' : 'src|srcset|data-src|poster|data|href|xlink:href|action|formaction';
        const srcset = (t.match(/[\s"']srcset\s*=\s*("[^"]*"|'[^']*')/i) || [, ''])[1];
        if ([...t.matchAll(value(fetches))].some((m) => /^(https?:)?\/\//i.test(val(m))) || /(^|,)\s*["']?\s*(https?:)?\/\//i.test(srcset)) problems.push(`${p}: loads a file from another site (the site's CSP blocks it)`);
      }
    }
  }
  return problems;
}

/** True when the bytes are a complete MP4: top-level boxes that tile the file, starting with ftyp, holding moov and mdat. */
export function isMp4(b) {
  const view = new DataView(b.buffer, b.byteOffset, b.byteLength), seen = [];
  let at = 0;
  while (at + 8 <= b.length) {
    let size = view.getUint32(at), header = 8;
    const type = String.fromCharCode(...b.subarray(at + 4, at + 8));
    if (size === 1) { if (at + 16 > b.length) return false; size = Number(view.getBigUint64(at + 8)); header = 16; }
    else if (size === 0) size = b.length - at;
    if (size < header || at + size > b.length || !/^[\x20-\x7e]{4}$/.test(type)) return false;
    seen.push(type); at += size;
  }
  return at === b.length && seen[0] === 'ftyp' && seen.includes('moov') && seen.includes('mdat');
}
const isJpeg = (b) => b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;

/** The film's media release: exactly the FILM_FILES, real MP4s and JPEGs, the disclosure in the description. */
export function auditFilm(files) {
  const problems = [
    ...FILM_FILES.filter((f) => !(f in files)).map((f) => `${f}: missing (the film needs its video, poster, stills, captions and description)`),
    ...auditFiles(files, (p) => FILM_FILES.includes(p)),
  ];
  for (const v of FILM_VIDEOS) if (files[v] && !isMp4(files[v])) problems.push(`${v}: not a complete MP4 file`);
  for (const j of FILM_FILES.filter((f) => f.endsWith('.jpg'))) if (files[j] && !isJpeg(files[j])) problems.push(`${j}: not a JPEG image`);
  const desc = files[FILM_DESCRIPTION];
  if (desc) {
    try {
      const d = JSON.parse(Buffer.from(desc).toString('utf8'));
      if (!/invented/i.test(d.disclosure || '') || !/not guidance or assurance/i.test(d.disclosure || '')) problems.push(`${FILM_DESCRIPTION}: the disclosure must say the content is invented and not guidance or assurance`);
    } catch { problems.push(`${FILM_DESCRIPTION}: not JSON`); }
  }
  return problems;
}

const listing = (files, sha256, cache) => Object.keys(files).sort((a, b) => (a < b ? -1 : a > b ? 1 : 0))
  .map((p) => ({ path: p, sha256: sha256(files[p]), size: files[p].length, content_type: contentTypeOf(p), cache_control: cache(p) }));
export const serialise = (v) => JSON.stringify(v, null, 1) + '\n';
export const sha256 = (b) => createHash('sha256').update(b).digest('hex');

export function mediaManifest(files) {
  const entries = listing(files, sha256, () => LIVE_PATH_CACHE_CONTROL);
  const id = `m-${sha256(Buffer.from(entries.map((f) => `${f.sha256}  ${f.path}\n`).join(''))).slice(0, 12)}`;
  return { schema: 'static-asset-manifest/1', kind: 'media', site: SITE, environment: ENVIRONMENT, release_id: id, files: entries };
}

/** The no-film edition (owner, Release Decision 01, 2026-12-13): no media file, and no page or script that refers to
    the film mount or to any audio, video or captions file, so the release neither carries nor requests the film. */
export function noFilmProblems(files) {
  const problems = [];
  for (const [p, b] of Object.entries(files)) {
    if (p.startsWith(FILM_MOUNT) || /\.(mp4|m4v|mov|webm|vtt|m4a|mp3|wav|aac|ogg|oga|flac)$/i.test(p)) { problems.push(`${p}: media in a no-film release`); continue; }
    if (isText(p) && /watch\/media\/|(^|["'(\s\/])media\/[^"')\s]+\.(mp4|vtt|jpg)|\.(mp4|vtt)\b|<video|<audio|<track/i.test(b.toString('utf8'))) problems.push(`${p}: refers to the film or its media in a no-film release`);
  }
  return problems;
}
export function siteManifest(files, releaseId, pin, environment = ENVIRONMENT) {
  if (!/^s-[A-Za-z0-9-]{1,100}$/.test(releaseId)) throw new Error('site release ids look like s-<commit>-<run>-<attempt>');
  return {
    schema: 'static-asset-manifest/1', kind: 'site', site: SITE, environment, release_id: releaseId,
    files: listing(files, sha256, (p) => (/^assets\/.+-[A-Za-z0-9_-]{8}\.[a-z0-9]+$/.test(p) ? 'public, max-age=31536000, immutable' : LIVE_PATH_CACHE_CONTROL)),
    ...(pin ? { requires: [pin] } : {}),
  };
}

function listFiles(dir) {
  const out = {};
  const walk = (rel) => {
    for (const n of readdirSync(path.join(dir, rel)).sort()) {
      const r = rel ? `${rel}/${n}` : n, st = lstatSync(path.join(dir, r));
      if (st.isSymbolicLink()) throw new Refused([`${r}: symbolic links are refused`]);
      if (st.isDirectory()) walk(r); else out[r] = readFileSync(path.join(dir, r));
    }
  };
  walk('');
  return out;
}
class Refused extends Error { constructor(problems) { super('refused'); this.problems = problems; } }

function main(argv) {
  const root = realpathSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'));
  const [cmd, ...args] = argv;
  const opt = (n) => (args.includes(`--${n}`) ? args[args.indexOf(`--${n}`) + 1] : undefined);
  const usage = (m) => { console.error(m); process.exit(3); };
  const refuse = (problems) => { console.log(`REFUSED: ${problems.length} problem(s)`); for (const p of problems) console.log(`  ${p}`); process.exit(1); };
  try {
    if (cmd === 'film') {
      const mp4 = opt('mp4'), out = opt('out');
      if (!mp4 || !out) usage('usage: release-public.mjs film --mp4 <film.mp4> --out <dir>');
      if (existsSync(out)) usage(`refusing to write into an existing path: ${out}`);
      const rel = path.join(root, FILM_SOURCE);
      mkdirSync(out, { recursive: true });
      copyFileSync(mp4, path.join(out, FILM_VIDEOS[0]));
      for (const f of FILM_FILES.filter((f) => !f.endsWith('.mp4'))) copyFileSync(path.join(rel, f), path.join(out, f));
      const problems = auditFilm(listFiles(out));
      if (problems.length) refuse(problems);
      console.log(`film folder ready: ${out} (${FILM_FILES.length} files); next: release-public.mjs media --source ${out} --out <manifest.json>`);
    } else if (cmd === 'media') {
      const source = opt('source'), out = opt('out');
      if (!source || !out) usage('usage: release-public.mjs media --source <dir> --out <file.json>');
      if (!existsSync(source) || !statSync(source).isDirectory()) usage(`not a folder: ${source}`);
      if (existsSync(out)) usage(`refusing to overwrite ${out}`);
      const files = listFiles(source), problems = auditFilm(files);
      if (problems.length) refuse(problems);
      const text = serialise(mediaManifest(files));
      writeFileSync(out, text, { flag: 'wx' });
      console.log(JSON.stringify({ result: 'audit passed', manifest: out, mediaId: JSON.parse(text).release_id, publisherManifestSha256: sha256(text) }));
    } else if (cmd === 'site') {
      const source = opt('source'), out = opt('out'), releaseId = opt('release'), checkOnly = args.includes('--check-only'), noFilm = args.includes('--no-film');
      const environment = opt('environment') || (noFilm ? 'preview' : ENVIRONMENT);
      if (!source || !out || (!releaseId && !checkOnly)) usage('usage: release-public.mjs site --source <built dir> --out <dir> (--release <s-id> | --check-only) [--no-film [--environment preview]]');
      if (!/^[a-z][a-z0-9-]{0,30}$/.test(environment)) usage(`not an environment id: ${environment}`);
      if (noFilm && environment === ENVIRONMENT) usage('a no-film release is a preview: it is never bound to the production environment');
      if (existsSync(out)) usage(`refusing to write into an existing path: ${out}`);
      const media = JSON.parse(readFileSync(path.join(root, 'deploy/media-release.json'), 'utf8'));
      if (!checkOnly && !noFilm && media.approved !== true) refuse(['deploy/media-release.json is not approved: the site would pin no film (use --no-film for a preview without it, or --check-only to audit only)']);
      const files = listFiles(source);
      const problems = auditFiles(files, (p) => !p.startsWith(FILM_MOUNT) && !p.startsWith('_release/') && !/\.(mp4|vtt)$/.test(p));
      if (noFilm) problems.push(...noFilmProblems(files));
      if (!files['index.html']) problems.push('index.html: missing');
      if (problems.length) refuse(problems);
      for (const [p, b] of Object.entries(files)) { mkdirSync(path.dirname(path.join(out, 'site', p)), { recursive: true }); writeFileSync(path.join(out, 'site', p), b, { flag: 'wx' }); }
      if (checkOnly) { console.log(`audit passed: ${Object.keys(files).length} files in ${out}/site (check only: no manifest written)`); return; }
      const pin = noFilm ? null : { release_id: media.mediaId, manifest_sha256: media.publisherManifestSha256, mount: FILM_MOUNT };
      const text = serialise(siteManifest(files, releaseId, pin, environment));
      writeFileSync(path.join(out, 'site.manifest.json'), text, { flag: 'wx' });
      console.log(`audit passed; wrote ${out}/site (${Object.keys(files).length} files) and site.manifest.json, sha256 ${sha256(text)}, environment ${environment}, ${pin ? `pinning ${pin.release_id}` : 'no film (requires nothing)'}`);
    } else usage('usage: release-public.mjs film|media|site ... (see the header of scripts/release-public.mjs)');
  } catch (e) { if (e instanceof Refused) refuse(e.problems); throw e; }
}
if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) main(process.argv.slice(2));
