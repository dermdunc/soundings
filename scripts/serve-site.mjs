#!/usr/bin/env node
// Local preview of Soundings (site/), shaped like the real host so the checks mean something: the host's CSP, byte-range
// video (206, as CloudFront serves it) and the film's media mounted at /watch/media/ from a local folder that is never
// committed. 127.0.0.1 only. Nothing here is deployed.
//
//   node scripts/serve-site.mjs [port] --media <dir>      (default port 4440)
//   node scripts/serve-site.mjs [port] --root <built dir> [--media <dir>]
//        serves a launch build (scripts/build-launch.mjs) exactly as built: tokens and models come from the build, not
//        from their sources (INT-2026-12-13-001).
//
// <dir> holds the media release files (the FILM_FILES in scripts/release-public.mjs). /shared/tokens.css is served from
// experiments/cinematic/shared/tokens.css, the one source of the product's colours, until the launch build copies it.
import http from 'node:http';
import { createReadStream, existsSync, realpathSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = realpathSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'));
const ARGS0 = process.argv.slice(2);
const BUILT = ARGS0.includes('--root') ? realpathSync(ARGS0[ARGS0.indexOf('--root') + 1]) : null;
const SITE = BUILT || path.join(ROOT, 'site');
const TOKENS = path.join(ROOT, 'experiments/cinematic/shared/tokens.css');
// The teaching models Explore and Play read at runtime, served read-only from their one source, like tokens.css. Four of
// them are frozen while Watch depends on them (docs/design/ET-explore-play/model-freeze.md). An allow-list, not a folder.
const MODELS = ['central-model.js', 'control-model.js', 'gate-model.js', 'permit-model.js']
  .reduce((m, f) => Object.assign(m, { [`/models/${f}`]: path.join(ROOT, 'experiments/cinematic/experience', f) }), {});
const args = process.argv.slice(2);
const PORT = Number(args.find((a, i) => /^\d+$/.test(a) && args[i - 1] !== '--root' && args[i - 1] !== '--media') || 4440);
const MEDIA = args.includes('--media') ? realpathSync(args[args.indexOf('--media') + 1]) : null;
const CSP = "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data: blob:; media-src 'self'; connect-src 'self'; font-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.md': 'text/markdown; charset=utf-8',
  '.jpg': 'image/jpeg', '.png': 'image/png', '.mp4': 'video/mp4', '.vtt': 'text/vtt; charset=utf-8' };

function resolve(p) {
  if (!BUILT && p === '/shared/tokens.css') return TOKENS;
  if (!BUILT && MODELS[p]) return MODELS[p];
  if (p.startsWith('/watch/media/')) return MEDIA ? inside(MEDIA, p.slice('/watch/media/'.length)) : null;
  const f = inside(SITE, p.slice(1));
  if (f && existsSync(f) && statSync(f).isDirectory()) return inside(f, 'index.html');
  return f;
}
// Contained by real path too, so a symbolic link inside the folder cannot serve a file outside it (council review).
function inside(dir, rel) {
  const f = path.resolve(dir, rel);
  if (!(f === dir || f.startsWith(dir + path.sep))) return null;
  if (!existsSync(f)) return f;
  const real = realpathSync(f), base = realpathSync(dir);
  return real === base || real.startsWith(base + path.sep) ? f : null;
}

http.createServer((req, res) => {
  let p;
  try { p = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { res.writeHead(400); return res.end(); }
  if (p.includes('\0') || (req.method !== 'GET' && req.method !== 'HEAD')) { res.writeHead(400); return res.end(); }
  if (/^\/(watch|explore|play|fund-desk|assurance|methodology|toy|socrates)$/.test(p) || /^\/explore\/[a-z]+(\/notes)?$/.test(p)) { res.writeHead(301, { Location: p + '/' }); return res.end(); }
  const file = resolve(p);
  if (!file || !existsSync(file) || !statSync(file).isFile()) { res.writeHead(404, { 'Content-Type': 'text/plain' }); return res.end('Not found'); }
  const size = statSync(file).size, type = TYPES[path.extname(file)] || 'application/octet-stream';
  const head = { 'Content-Type': type, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': CSP, 'Accept-Ranges': 'bytes' };
  const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
  if (m && (m[1] || m[2])) {
    let a = m[1] ? Number(m[1]) : size - Number(m[2]), b = m[1] && m[2] ? Math.min(Number(m[2]), size - 1) : size - 1;
    if (a < 0) a = 0;
    if (a > b || a >= size) { res.writeHead(416, { 'Content-Range': `bytes */${size}` }); return res.end(); }
    res.writeHead(206, { ...head, 'Content-Range': `bytes ${a}-${b}/${size}`, 'Content-Length': b - a + 1 });
    return req.method === 'HEAD' ? res.end() : createReadStream(file, { start: a, end: b }).pipe(res);
  }
  res.writeHead(200, { ...head, 'Content-Length': size });
  return req.method === 'HEAD' ? res.end() : createReadStream(file).pipe(res);
}).on('error', (e) => { if (e.code === 'EADDRINUSE') { console.error(`Port ${PORT} is in use: node scripts/serve-site.mjs <port>`); process.exit(1); } throw e; })
  .listen(PORT, '127.0.0.1', () => console.log(`Soundings (local preview): http://127.0.0.1:${PORT}/` + (MEDIA ? '' : '  (no --media: the film will not load)')));
