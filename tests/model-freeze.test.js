// The teaching-model freeze (owner decision D4, docs/design/ET-explore-play/model-freeze.md). The five files Watch
// production checks against must stay byte-identical while the freeze is in force. Lifting the freeze updates the
// hashes here and in model-freeze.md in the same commit. No network, no browser.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');

const ROOT = path.join(__dirname, '..');
const FROZEN = {
  'experiments/cinematic/experience/control-model.js': '9e3db45d9a7591809dc2180d713f6ba9b20b809fff4956250408447d776e445b',
  'experiments/cinematic/experience/permit-model.js': 'bb0987fc948d7f0fe600bbbff7f440dbfd79f37b170ad642ca6232ae79546dae',
  'experiments/cinematic/experience/gate-model.js': 'c3e5879da9dd10374c3e37717cfccdec16e5b46cb8036d9d6b41f5c461ea1cc2',
  'experiments/cinematic/experience/central-model.js': '24ca09e540c38bf2cb012c4bdb8911c3961c90c0a34cc2bf3ea7133d8b0e589a',
  'experiments/publication/watch/parent-v3.txt': '1c56c61828ecbc0e14207794e568b26e47a91aaead00e31ff1fd30ded47b7a52',
};

test('the five frozen files are byte-identical to the recorded hashes', () => {
  for (const [f, want] of Object.entries(FROZEN)) {
    const got = createHash('sha256').update(fs.readFileSync(path.join(ROOT, f))).digest('hex');
    assert.strictEqual(got, want, `${f} changed while frozen (model-freeze.md)`);
  }
});

test('the freeze record lists the same hashes', () => {
  const doc = fs.readFileSync(path.join(ROOT, 'docs/design/ET-explore-play/model-freeze.md'), 'utf8');
  // each path and its hash on the same table row
  for (const [f, want] of Object.entries(FROZEN)) assert.ok(doc.split('\n').some((l) => l.includes('`' + f + '`') && l.includes(want)), f);
  // Only in the private working copy: a shorter public freeze record kept under public/ must list the same hashes.
  const pub = path.join(ROOT, 'public/docs/design/ET-explore-play/model-freeze.md');
  if (fs.existsSync(pub)) {
    const p = fs.readFileSync(pub, 'utf8');
    for (const [f, want] of Object.entries(FROZEN)) assert.ok(p.split('\n').some((l) => l.includes('`' + f + '`') && l.includes(want)), `public: ${f}`);
  }
});
