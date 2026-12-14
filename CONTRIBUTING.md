# Contributing to Geode

Thanks for helping. Geode is a calm, free video app for kids aged 10 to 14. A person approves every
video in it, though most were approved without being watched yet
([how videos are chosen](docs/how-videos-are-chosen.md)). Geode collects nothing about a child.

## Ways to help

- **Suggest a creator or a video.** Open an issue with the "Suggest a creator" form. You don't need
  to code.
- **Report a video.** If something in Geode isn't right for kids, use the "Report a video" form.
  Please don't include anything about your child.
- **Watch an approved video and tell us what you found.** This is the most useful help right now.
  The approved videos were approved from their titles, descriptions, viewer comments and research on
  their channels, mostly with an AI first pass. None has yet been watched from start to finish for Geode. Pick one, watch it, and
  use the "I watched a video" form. See
  [Watching an approved video](docs/adding-a-video.md#watching-an-approved-video).
- **Add videos.** See [docs/adding-a-video.md](docs/adding-a-video.md). It works from github.com on
  a phone.
- **Fix a bug or build something.** Open an issue first for anything bigger than a small fix, so we
  can agree on the approach.

## Ground rules

These are promises the project keeps, so a pull request can't change them:

- **No data collection.** No analytics, accounts or trackers, and no ads of Geode's own. Settings and
  history stay on the device.
- **Follow YouTube's terms in the app.** Use the official embedded player, never block, mute or hide
  YouTube's ads, never download or re-host video in the app, and check Made for Kids before embedding.
- **Review downloads stay private.** The [transcript review](docs/transcript-review.md) reads
  captions and preview pictures on the reviewer's own computer. They are never committed or
  published, and the tools that fetch them stay out of the repo and out of CI.
- **No engagement traps.** No autoplay, endless feeds, streaks or rewards for watching more.
  Sessions always end.
- **Kid screens work without reading** and pass the accessibility tests in light and dark mode.
- **No secrets in the code.** API keys live only in CI secrets or the environment.

## Working on the code

You need Node.js 22 and pnpm 10.

    pnpm install
    pnpm dev      # the app at http://localhost:5173
    pnpm format   # format the code with Prettier
    pnpm check    # catalog check, icon check, format check, lint, type check, unit tests and production build
    pnpm e2e      # browser and accessibility tests

Before opening a pull request, run `pnpm check` and `pnpm e2e`. CI runs both.

Prettier formats the code (settings in `.prettierrc.json`, skipped files in `.prettierignore`). Run
`pnpm format` before committing; `pnpm check` and CI fail on files it would change. The catalog data
and the Markdown docs are not formatted by it. One commit reformatted the whole repo; to keep
`git blame` pointing at the real change, run this once in your clone:

    git config blame.ignoreRevsFile .git-blame-ignore-revs

- Keep commits small, with a clear message about what changed and why.
- Shared logic (sessions, puzzles, catalog rules) goes in `packages/shared` with unit tests.
- A catalog field or enum value is described twice: in the JSON Schema in `catalog/schema/` (with a
  description for people adding videos) and in `packages/shared/src/types.ts`. Change both, and add
  the field or value to the tables in `packages/shared/src/catalog-schema.test.ts`. That test and the
  type check fail if the two sides disagree.
- Write any words kids see plainly and calmly, and give fixed lines an id in
  `apps/web/src/speech/lines.ts` so they can be read aloud.
- New colour themes go in `apps/web/src/theme/palettes.ts` and must pass the accessibility tests in light
  and dark mode.

## Licensing your contribution

By contributing, you agree that your code is shared under the project's
[AGPL-3.0-or-later](LICENSE) license, and catalog entries and review notes under
[CC BY 4.0](catalog/LICENSE).

## Code of conduct

Everyone taking part agrees to the [code of conduct](CODE_OF_CONDUCT.md).
