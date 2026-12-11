# Contributing to Geode

Thanks for helping. Geode is a calm, free video app for kids aged 10 to 14. Every video in it was
picked by people, and nothing about a child ever leaves their device.

## Ways to help

- **Suggest a creator or a video.** Open an issue with the "Suggest a creator" form. You don't need
  to code.
- **Report a video.** If something in Geode isn't right for kids, use the "Report a video" form.
  Please don't include anything about your child.
- **Add or review videos.** See [docs/adding-a-video.md](docs/adding-a-video.md). It works from
  github.com on a phone.
- **Fix a bug or build something.** Open an issue first for anything bigger than a small fix, so we
  can agree on the approach.

## Ground rules

These come from the project's guardrails and aren't up for debate in a pull request:

- **No data collection.** No analytics, accounts, trackers or ads. Settings and history stay on the
  device.
- **Follow YouTube's API terms.** Use the official embedded player, never block or hide YouTube's
  ads, never download or re-host video, and check Made for Kids before embedding.
- **No engagement traps.** No autoplay, endless feeds, streaks or rewards for watching more.
  Sessions always end.
- **Kid screens work without reading** and pass the accessibility tests in light and dark mode.
- **No secrets in the code.** API keys live only in CI secrets or the environment.

## Working on the code

You need Node 22 and pnpm 10.

    pnpm install
    pnpm dev      # the app at http://localhost:5173
    pnpm check    # catalog check, lint, type check and unit tests
    pnpm e2e      # browser and accessibility tests

Before opening a pull request, run `pnpm check` and `pnpm e2e`. CI runs both.

- Keep commits small, with a clear message about what changed and why.
- Shared logic (sessions, puzzles, catalog rules) goes in `packages/shared` with unit tests.
- Write any words kids see plainly and calmly, and give fixed lines an id in
  `apps/web/src/lines.ts` so they can be read aloud.

## Licensing your contribution

By contributing, you agree that your code is shared under the project's
[AGPL-3.0-or-later](LICENSE) license, and catalog entries and reviews under
[CC BY 4.0](catalog/LICENSE).

## Code of conduct

Everyone taking part agrees to the [code of conduct](CODE_OF_CONDUCT.md).
