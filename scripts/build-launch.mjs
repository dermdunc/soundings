#!/usr/bin/env node
// Builds the Soundings site (subtitle: Engineering Trust; INT-2026-12-13-001) into one folder that `release-public.mjs site --source`
// can audit and that `serve-site.mjs --root` can preview. Plain file copies; no bundler, no network, no dependencies.
//
//   node scripts/build-launch.mjs --out <dir>              (refuses an existing path) the no-film edition, the default
//   node scripts/build-launch.mjs --out <dir> --with-film  only once deploy/media-release.json is approved
//
// Editions: the narrated film m-8e78fd842397 is narrated by a synthetic clone of the author's voice. It was held back
// (Release Decision 01, 2026-12-13) and approved and published by the owner on 2026-12-20; the live site is built with
// --with-film. The default build stays the no-film edition, so a local build never needs the film:
// Watch becomes a poster frame plus the full narration and scene text, and no built page refers to /watch/media/ at
// all (no video, captions or stills), so a preview neither ships nor requests the film. --with-film builds the page as
// it stands in site/watch/, which pins the media release; it refuses until the owner sets approved: true.
//
// What goes in, and nothing else:
//   site/**                         except the placeholder routes below (owner O6: unbuilt Explore places are unlinked
//                                   and not published; /fund-desk/ is a placeholder and not part of the launch)
//   shared/tokens.css               from experiments/cinematic/shared/tokens.css (the one source of colours)
//   models/<four>.js                the teaching models Explore and Play read, from experiments/cinematic/experience/
//   assurance/                      the Assurance walkthrough (experiments/cinematic/experience/) as it stands on this
//                                   branch: tag framework-slice2-f7fced9 plus the REV-0034 to REV-0036 fixes, the owner's
//                                   A1 to A3 terminology, and the control-map CSP fix (INT-2026-12-13-001), in its source.
//                                   The build adds four recorded edits to its index.html: noindex, the exploratory banner
//                                   and its stylesheet, the title, and the fund-desk door (not in this launch) as a non-link.
// Media for /watch/media/ is never copied here: it is a separate, owner-approved media release.
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const EXCLUDED_SITE = ['next/', 'play/next/', 'fund-desk/', 'shared/stub.css', 'explore/constrain/', 'explore/verify/', 'explore/oversee/', 'explore/observe/', 'explore/contain/'];
export const MODELS = ['central-model.js', 'control-model.js', 'gate-model.js', 'permit-model.js'];
const EXPERIENCE = path.join(ROOT, 'experiments/cinematic/experience');
const ASSURANCE_FILES = (dir) => readdirSync(dir).filter((f) => /\.(js|css|html)$/.test(f)).concat(['assets/layout.js', 'assets/ship.png']);

export const BANNER = '<p class="launch-banner"><strong>Alpha &middot; exploratory walkthrough.</strong> Reviewed by AI reviewers, not yet by the leaders it is written for. Part of <a href="/">Soundings</a> &middot; <a href="/methodology/">how it was made</a></p>';
export const DESK_DOOR_FROM = /<a class="desk-door wide" href="\.\.\/fund-desk\/" data-testid="open-fund-desk">([\s\S]*?)<span class="plaque">Go deeper<\/span>([\s\S]*?)<span>Follow one request[^<]*<\/span>\s*<\/a>/;
export const DESK_DOOR_TO = '<div class="desk-door wide" data-testid="open-fund-desk">$1<span class="plaque">Later</span>$2<span>A deeper case study that follows one request down the line of controls. It is not part of this preview.</span>\n  </div>';

/** The no-film edition of /watch/: each edit must apply exactly once, and nothing may refer to watch media after. */
const POSTER = '<figure class="player no-film" id="player">\n      <img src="/watch/poster-fallback.jpg" width="960" height="540" alt="A frame from the animatic: a ship&rsquo;s hold with crates, before the breach.">\n      <figcaption id="film-note">A still from the animatic&rsquo;s placeholder pictures. The film itself is not in this preview; it will appear here once it is approved.</figcaption>\n    </figure>';
export function adaptWatchNoFilm(html) {
  const steps = [
    [/<meta name="description" content="[^"]*">/, '<meta name="description" content="The story of a short film, as text: the same AI inside different systems, the controls around it, and the authority to let it act alone. Everything in it is invented.">'],
    [/<a class="skip" href="#main">Skip to the film<\/a>/, '<a class="skip" href="#main">Skip to the content</a>'],
    [/<p class="kicker">Watch · about 2 minutes 5 seconds<\/p>/, '<p class="kicker">Watch · the film as text</p>'],
    [/<p class="preview" id="preview-note">[\s\S]*?<\/p>/, '<p class="preview" id="preview-note"><strong>Preview without the film.</strong> The narrated animatic is not part of this preview: it is waiting for the author&rsquo;s approval. Below, every line of its narration and a description of each scene carry the same argument, word for word.</p>'],
    [/<figure class="player" id="player">[\s\S]*?<\/figure>/, POSTER],
    [/\n\s*<p class="film-missing"[\s\S]*?<\/p>/, ''],
    [/<div class="toolbar" id="toolbar">[\s\S]*?<\/div>/, '<div class="toolbar" id="toolbar">\n      <a class="totext" href="#transcript">Read the film as text</a>\n    </div>'],
    [/\n\s*<p class="reduced-note"[\s\S]*?<\/p>/, ''],
    [/This page and its film were checked by AI reviewers and automated tests; no person outside the project has reviewed them, and the film is a preview\./, 'This page was checked by AI reviewers and automated tests; no person outside the project has reviewed it. The film is not in this preview.'],
    [/\n<script src="watch\.js"><\/script>/, ''],
  ];
  for (const [re, to] of steps) {
    const n = (html.match(new RegExp(re.source, 'g')) || []).length;
    if (n !== 1) throw new Error(`watch/index.html: expected one match for ${re}, found ${n}`);
    html = html.replace(re, to);
  }
  const stills = /\n\s*<img alt="" data-src="media\/[^"]+" width="960" height="540">/g;
  if ((html.match(stills) || []).length !== 9) throw new Error('watch/index.html: expected nine transcript stills');
  html = html.replace(stills, '');
  if (/media\/|<video|<track|\.mp4|\.vtt|AI voice/i.test(html)) throw new Error('watch/index.html: the no-film edition still refers to the film or its media');
  return html;
}
/** The landing card and the methodology line about Watch, in the no-film edition. */
export const NO_FILM_PAGES = {
  'index.html': [
    [/<span class="gw-q" id="gw-watch-q">The same AI, inside different systems: a short narrated film\.<\/span>/,
      '<span class="gw-q" id="gw-watch-q">The same AI, inside different systems: the film&rsquo;s story, as text.</span>'],
  ],
  'toy/index.html': [
    [/<span class="what">A short narrated film\.<\/span><span class="tag">Preview animatic · about 2 min<\/span>/,
      '<span class="what">The film&rsquo;s story, as text.</span><span class="tag">Preview · the film as text</span>'],
    [/<span class="nx-play-glyph" aria-hidden="true"><\/span>/, ''],   // no film to play
  ],
  'methodology/index.html': [[/<li><strong>Watch<\/strong> is an animatic: placeholder pictures, ahead of a final render\. Its narration is the author&rsquo;s voice, recreated with an AI voice model\.<\/li>/,
    '<li><strong>Watch</strong> is, in this preview, the text of an animatic (placeholder pictures, ahead of a final render). The film itself is not included: it is waiting for the author&rsquo;s approval.</li>']],
};
function adaptOnce(rel, html, steps) {
  for (const [re, to] of steps) {
    const n = (html.match(new RegExp(re.source, 'g')) || []).length;
    if (n !== 1) throw new Error(`${rel}: expected one match for ${re}, found ${n}`);
    html = html.replace(re, to);
  }
  return html;
}

/** The three edits to the walkthrough's page; each must apply exactly once or the build refuses. */
export function adaptAssurance(html) {
  const steps = [
    [/<link rel="stylesheet" href="piece\.css">/, '<link rel="stylesheet" href="piece.css">\n<link rel="stylesheet" href="/shared/banner.css">'],
    [/<title>([^<]+)<\/title>/, '<meta name="robots" content="noindex">\n<title>Assurance · $1 · Soundings</title>'],
    [/<body>\n/, `<body>\n${BANNER}\n`],
    [DESK_DOOR_FROM, DESK_DOOR_TO],
  ];
  for (const [re, to] of steps) {
    const n = (html.match(new RegExp(re.source, 'g')) || []).length;
    if (n !== 1) throw new Error(`assurance/index.html: expected one match for ${re}, found ${n}`);
    html = html.replace(re, to);
  }
  if (/fund-desk\//.test(html)) throw new Error('assurance/index.html still links the fund desk');
  return html;
}

function walk(dir, rel = '') {
  return readdirSync(path.join(dir, rel)).flatMap((f) => {
    const r = rel ? `${rel}/${f}` : f;
    return statSync(path.join(dir, r)).isDirectory() ? walk(dir, r) : [r];
  });
}

export function build(out, { withFilm = false } = {}) {
  if (existsSync(out)) throw new Error(`${out} exists; refusing to write into it`);
  if (withFilm && JSON.parse(readFileSync(path.join(ROOT, 'deploy/media-release.json'), 'utf8')).approved !== true) {
    throw new Error('--with-film: deploy/media-release.json is not approved; the film is not cleared for any build');
  }
  const put = (rel, from, text) => {
    const to = path.join(out, rel); mkdirSync(path.dirname(to), { recursive: true });
    if (text !== undefined) writeFileSync(to, text); else copyFileSync(from, to);
    return rel;
  };
  const written = [];
  const site = path.join(ROOT, 'site');
  for (const r of walk(site)) {
    if (r.split('/').pop() === '.DS_Store' || EXCLUDED_SITE.some((x) => r.startsWith(x))) continue;
    if (!withFilm && r === 'watch/watch.js') continue;   // the no-film edition has no player to drive
    if (!withFilm && r === 'watch/index.html') { written.push(put(r, null, adaptWatchNoFilm(readFileSync(path.join(site, r), 'utf8')))); continue; }
    if (!withFilm && NO_FILM_PAGES[r]) { written.push(put(r, null, adaptOnce(r, readFileSync(path.join(site, r), 'utf8'), NO_FILM_PAGES[r]))); continue; }
    written.push(put(r, path.join(site, r)));
  }
  written.push(put('shared/tokens.css', path.join(ROOT, 'experiments/cinematic/shared/tokens.css')));
  for (const m of MODELS) written.push(put(`models/${m}`, path.join(EXPERIENCE, m)));
  for (const f of ASSURANCE_FILES(EXPERIENCE)) {
    written.push(f === 'index.html'
      ? put('assurance/index.html', null, adaptAssurance(readFileSync(path.join(EXPERIENCE, f), 'utf8')))
      : put(`assurance/${f}`, path.join(EXPERIENCE, f)));
  }
  // Socrates (alpha, owner sign-off 2026-12-20): the skill, its MIT notice and the course, copied from their one source.
  for (const [to, from] of SOCRATES_FILES) written.push(put(`socrates/files/${to}`, path.join(ROOT, from)));
  for (const r of written.filter((x) => x.endsWith('.html'))) writeFileSync(path.join(out, r), markAlpha(r, readFileSync(path.join(out, r), 'utf8')));
  const unexpected = written.filter((r) => !ALLOWED.test(r));
  if (unexpected.length) throw new Error(`unexpected files in the build: ${unexpected.join(', ')}`);
  return written.sort();
}
/** The site-wide alpha mark (owner, 2026-12-20: "go live with an alpha mark"). Added by the build to every page that
 *  has no banner of its own (the walkthrough's and Socrates' already say alpha), so frozen source pages stay as they are. */
export const ALPHA_BANNER = '<p class="launch-banner" data-testid="alpha-mark"><strong>Alpha.</strong> An early, experimental release of Soundings: checked by AI reviewers and automated tests, not yet by the leaders it is written for. It will change, and parts of it may be wrong.</p>';
export function markAlpha(rel, html) {
  if (html.includes('class="launch-banner"')) return html;
  const body = html.match(/<body[^>]*>\n?/g) || [];
  if (body.length !== 1) throw new Error(`${rel}: expected one <body> tag for the alpha mark, found ${body.length}`);
  if (!html.includes('href="/shared/banner.css"')) {
    if ((html.match(/<\/head>/g) || []).length !== 1) throw new Error(`${rel}: expected one </head>`);
    html = html.replace('</head>', '<link rel="stylesheet" href="/shared/banner.css">\n</head>');
  }
  return html.replace(body[0], `${body[0].trimEnd()}\n${ALPHA_BANNER}\n`);
}
/** The Socrates downloads, served under /socrates/files/, and where each comes from. */
export const SOCRATES_FILES = [
  ['SKILL.md', '.claude/skills/socrates-gremlin/SKILL.md'],
  ['LICENSE-janestreet.md', '.claude/skills/socrates-gremlin/LICENSE-janestreet.md'],
  ['socrates-rai-pack.md', 'docs/learning/socrates-rai-pack.md'],
];
/** Every path the launch may publish (review fix: an allowlist, so a stray record or review file cannot ride along). */
export const ALLOWED = /^(index\.html|toy\/index\.html|methodology\/index\.html|watch\/(index\.html|watch\.(js|css)|poster-fallback\.jpg)|explore\/(index\.html|explore\.(js|css)|(evaluate|authority)\/(notes\/)?index\.html)|play\/(index\.html|play\.(js|css)|room-model\.js)|shared\/(tokens|product|et|launch|banner|landing|gateway)\.css|shared\/(operating-view|landing-toy|gateway)\.js|models\/(central|control|gate|permit)-model\.js|assurance\/([a-z-]+\.(js|css)|index\.html|assets\/(layout\.js|ship\.png))|socrates\/(index\.html|files\/(SKILL|LICENSE-janestreet|socrates-rai-pack)\.md))$/;

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2), i = args.indexOf('--out'), withFilm = args.includes('--with-film');
  if (i < 0 || !args[i + 1]) { console.error('usage: node scripts/build-launch.mjs --out <dir> [--with-film]'); process.exit(3); }
  try { const files = build(path.resolve(args[i + 1]), { withFilm }); console.log(`built ${files.length} files into ${args[i + 1]} (${withFilm ? 'with the film' : 'no-film edition'})`); }
  catch (e) { console.error(`refused: ${e.message}`); process.exit(1); }
}
