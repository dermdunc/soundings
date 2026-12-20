# Contributing

Soundings has one maintainer. Issues are read, but there is no promise of a reply time; silence is not a no.

## What is most useful

- **A number that does not match its model.** Every figure on a page should come from a model at runtime or match a
  test. If you find one that does not, say where.
- **Something a non-technical reader misreads.** The audience is executives, not engineers. Say what you took a
  page to mean and what made you read it that way.
- **Anything that reads as real guidance.** Soundings must never name a real regulation, regulator or measured rate
  as advice. Report any place that does.

## Where a fix usually goes

Most fixes land in `site/` (the pages, their scripts and styles). The teaching models are in
`experiments/cinematic/experience/`: five of them are frozen because the film quotes them, and any model change needs an
issue first. Questions and ideas are welcome as a blank issue; there is a template for proposals too.

## Pull requests

Small and focused, with a test that fails before the change and passes after it. Run `npm test` first. Open an issue
before anything large, and before changing a teaching model: the film depends on the frozen ones
(`docs/design/ET-explore-play/model-freeze.md`).

## Using an AI coding assistant

That is fine, on three conditions. Say so in the PR. A human submits the PR and can answer for every line of it. And no
assistant adds sign-off or certification lines on anyone's behalf. [AGENTS.md](AGENTS.md) has the short version for
the assistant itself.

By contributing you agree that your contribution is licensed under the MIT licence in [LICENSE](LICENSE).
