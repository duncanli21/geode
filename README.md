<h1>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/readme-banner-dark.png">
    <img alt="Geode: crack open the good stuff. Reviewed videos for kids aged 10 to 14, in sessions that end." src="docs/assets/readme-banner-light.png" width="720">
  </picture>
</h1>

A free, open-source web app that gives kids aged 10 to 14 a calm, reviewed alternative to YouTube.
Kids pick a short session of 2 to 4 videos from topic rooms, take an optional puzzle break between
videos, and finish on a clear end screen. Parents control everything from a PIN-locked settings screen.

- No ads, no accounts, no tracking. Everything stays on the device.
- No autoplay, no recommendations, no endless feed, no streaks.
- Works without reading: speaker buttons, icons and pictures on every kid screen.
- Videos play in YouTube's own embedded player (privacy-enhanced mode). The project hosts only a
  reviewed list of video IDs. Creators' sponsor segments listed in the catalog are skipped; YouTube's
  own ads are never touched.
- Light and dark modes, and colour themes a kid can pick for fun: Geode (the default), Calm, Ocean,
  Sunset and Galaxy.
  New themes go in `apps/web/src/palettes.ts` and must pass the accessibility tests in both modes.

**Status:** Milestone 1. The catalog has 108 approved videos from 47 reviewed channels, with more
waiting for review. See [docs/adding-a-video.md](docs/adding-a-video.md) to add more.

## What's where

| Folder | What it holds |
| --- | --- |
| `apps/web/` | The kid and parent app (React + TypeScript, Vite, installable PWA) |
| `packages/shared/` | Types, session rules, puzzle logic, PIN hashing and the catalog checker, with unit tests |
| `catalog/rooms.json` | All 17 rooms: names, blurbs, icons, challenges, age bands and starting set, and games for Game Design |
| `catalog/channels/` | One file per reviewed channel |
| `catalog/videos/` | One file per room, listing its reviewed videos |
| `catalog/samples/` | Placeholder videos for the tests and offline previews; never shown on real tablets |
| `catalog/schema/` | JSON Schemas for the files above |
| `pipeline/` | Ingest and review scripts (Milestone 3, not built yet) |
| `docs/` | Guides for contributors and the [decisions log](docs/decisions.md) |

## Run it

You need [Node.js](https://nodejs.org) 20 or newer and [pnpm](https://pnpm.io) 10.

```sh
pnpm install
pnpm dev                # app at http://localhost:5173, also reachable from a tablet on the same Wi-Fi
```

Other commands:

```sh
pnpm validate-catalog   # check every catalog file
YOUTUBE_API_KEY=... pnpm add-video <link> --room space   # add a video for review
pnpm lint               # lint and typecheck
pnpm test               # unit tests (session and puzzle logic)
pnpm e2e                # browser tests: a full session, limits, quiet hours, accessibility
pnpm build              # production build in apps/web/dist
```

The first time you run `pnpm e2e` outside this setup you may need `pnpm --filter web exec playwright install chromium`.

## Deploying

`.github/workflows/deploy.yml` publishes `apps/web/dist` to GitHub Pages on every push to `main`.
Turn it on once in the repo's Settings → Pages → Source: **GitHub Actions**. The build uses relative
paths, so the same files also work on Cloudflare Pages (build command `pnpm build`, output
`apps/web/dist`).

## Ground rules

These are product rules, not style preferences:

- No data collection: no analytics, tracking pixels, crash reporters or third-party SDKs beyond the video embed.
- Follow YouTube's API terms: never block or hide YouTube ads, never download or re-host video, use the
  official embedded player, show that the app uses YouTube's API and link Google's privacy policy.
- No engagement traps: no autoplay, countdowns, streaks, login rewards, random rewards, notifications or
  suggested videos.
- The session always ends. Puzzles count within the session.
- Kid screens work without reading.
- Accessible by default: real buttons and labels, 44 px targets, 4.5:1 contrast.
- No secrets in the client.

## Brand

The mark is a cracked-open stone with a play-button crystal inside. The wordmark is Bricolage Grotesque
ExtraBold in lowercase, and the text face is Inter.

| Basalt | Amethyst | Lilac | Amber | Stone |
| --- | --- | --- | --- | --- |
| `#15111A` | `#6D3FE0` | `#B79CF0` | `#FFB340` | `#EDE6DA` |

The app icons and this banner are drawn by scripts, so they stay in step with the logo. See
[docs/brand.md](docs/brand.md) for how each colour is used and how to redraw them.

## Contributing

Suggestions, video reports and code are all welcome. Start with [CONTRIBUTING.md](CONTRIBUTING.md).
Security problems go through [SECURITY.md](SECURITY.md), not public issues.

## License

- **Code:** [GNU Affero General Public License v3.0 or later](LICENSE). You can use, change and share
  Geode, including running it as a website, as long as you share your changes under the same license.
- **Catalog:** everything in [`catalog/`](catalog/) and the research and review notes in
  [`docs/research/`](docs/research/) and [`docs/review/`](docs/review/) are under
  [Creative Commons Attribution 4.0](catalog/LICENSE). Reuse the lists and reviews anywhere, with credit
  to "the Geode contributors".

Video titles and channel names belong to their creators; the catalog only lists and links to them.
