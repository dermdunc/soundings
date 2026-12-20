# Soundings: engineering trust in AI

[![Soundings: take a sounding. Interactive pieces on responsible AI for leaders; everything in them is invented.](docs/brand/social-preview.png)](https://soundings.theagentictekton.com/)

> **Alpha.** An early, experimental release: checked by AI reviewers and automated tests, not yet by the leaders it is
> written for. It will change, and parts of it may be wrong.

Soundings is a set of small interactive pieces for non-technical executives about responsible AI as an engineering
discipline: an AI will get things wrong, so what matters is where each wrong answer goes next. Live at
**https://soundings.theagentictekton.com**.

**Everything in it is invented:** the firm, its funds, its rules and every figure. It is a teaching piece, not
guidance or assurance. The models behind it are small, deterministic teaching models, not measurements of any real
system.

## What is here

| Path | What it is |
|---|---|
| `site/` | The site: the gateway (`site/index.html`), the safeguards toy (`site/toy/`), Watch (the film's page), Explore, Play, Socrates and Methodology |
| `experiments/cinematic/experience/` | The Assurance walkthrough and the teaching models Explore and Play read |
| `experiments/publication/` | The film's script, timing, storyboard text, captions, poster and stills (the video itself is not in this repository) |
| `scripts/` | `build-launch.mjs` (builds the site), `serve-site.mjs` (serves it locally), `release-public.mjs` (audits a build for release) |
| `tests/` | The tests: the models, the pages' text against the models, the build and the release audit |
| `.claude/skills/socrates-gremlin/`, `docs/learning/` | **Socrates**, an alpha Socratic tutor for Claude Code, and its course |

## Run it

You need a current Node.js (tested with Node 26). There is nothing to install.

```sh
node scripts/build-launch.mjs --out dist      # the no-film edition
node scripts/serve-site.mjs 4440 --root dist   # then open http://127.0.0.1:4440/
npm test
```

The default build is the no-film edition: Watch shows the film as text. `--with-film` builds the page with its player
(it refuses unless `deploy/media-release.json` is approved), but the video itself is served from a separate media
release on the live site and is not in this repository.

## Socrates (alpha)

A set of instructions that turns Claude Code into a strict tutor on the ideas behind Soundings, using the toy as its
answer key. The tested setup is the one on the [Socrates page](https://soundings.theagentictekton.com/socrates/): an
empty folder holding the three files, then *Socrates, teach me responsible AI using the Soundings pack.* A clone of
this repository has the same files at the same paths, but that setup has not been tried. It has only been tried by
simulated learners, and the course file holds the answer key, so do not read it first.

## How it was made

Soundings was built with AI coding agents, directed and reviewed by one person, under the idea it teaches: an agent
gets bounded authority, its work is checked by something other than itself, and a person stays accountable for what
ships. The Methodology page (`site/methodology/index.html`) says what that did and did not show.

Comments in the code cite decisions and reviews by id (for example `INT-2026-12-13-001`, `REV-0046`, "owner
decision A3", "Codex F2"), and some name files that are not here (under `docs/` or `experiments/`, or the scripts
that drew the ship and rendered the film). Those are the
project's private working notes and earlier prototypes, and they are not published; the references are kept so the
code's history stays honest. Nothing in this repository needs them to build, run or test.

The release script's upload step targets the maintainer's own hosting and is not reusable as is.

## Licence

MIT, see [LICENSE](LICENSE). The Socrates skill builds on Jane Street's `socratic-tutor` skill, also MIT: its Part A is
their text, unchanged apart from the frontmatter and heading levels; Part B, the course and the answer key are ours.
Their notice is in `.claude/skills/socrates-gremlin/LICENSE-janestreet.md` and at the end of the skill.

The images were made for this project by its own code; none comes from elsewhere. **Not covered by this licence:** the
narrated film and the author's voice, including the synthetic voice model that narrates it. All rights reserved.

"Engineering Trust" is Soundings' subtitle and the film's title, which is why it appears in file names and the code.
