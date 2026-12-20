# Teaching-model freeze

Five files are frozen, byte for byte. The film (Watch) quotes their words and figures on screen, so an edit to any of
them, however small, could make the film say something its models no longer say. `tests/model-freeze.test.js` fails if
any of them changes.

| File | sha256 |
|---|---|
| `experiments/cinematic/experience/control-model.js` | `9e3db45d9a7591809dc2180d713f6ba9b20b809fff4956250408447d776e445b` |
| `experiments/cinematic/experience/permit-model.js` | `bb0987fc948d7f0fe600bbbff7f440dbfd79f37b170ad642ca6232ae79546dae` |
| `experiments/cinematic/experience/gate-model.js` | `c3e5879da9dd10374c3e37717cfccdec16e5b46cb8036d9d6b41f5c461ea1cc2` |
| `experiments/cinematic/experience/central-model.js` | `24ca09e540c38bf2cb012c4bdb8911c3961c90c0a34cc2bf3ea7133d8b0e589a` |
| `experiments/publication/watch/parent-v3.txt` | `1c56c61828ecbc0e14207794e568b26e47a91aaead00e31ff1fd30ded47b7a52` |

## How Explore and Play work around it

- Play's own behaviour lives in `site/play/room-model.js`, which calls the permit model through its public functions
  and uses their results unchanged. No new string, figure or rule goes into a frozen file.
- The site serves the frozen files read-only at `/models/<name>.js`, so there is one copy and no drift between copies.
- Where Explore needs wording the frozen files do not have, it is written in the page's own HTML.

## Changing a frozen file

Open an issue first: the film has to be checked against the change. If it goes ahead, update the hash in this table and
in `tests/model-freeze.test.js` in the same commit.
