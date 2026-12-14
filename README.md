![geode: crack open the good stuff.](docs/assets/readme-banner-dark.png)

**Geode is a free, open-source video app for kids aged 10 to 14: a calm alternative to YouTube.**
Kids pick a room, watch a short session of 2 to 4 videos with an optional puzzle break, and land on
a clear end screen. Parents set the limits behind a PIN.

**Why it exists.** YouTube has wonderful videos for curious kids, wrapped in a feed that is built to
keep them watching. Geode keeps the good videos and leaves out the feed. Every video comes from a channel
a person chose and was approved by a person, and every session ends.

**Try it.** Open <https://duncanli21.github.io/geode/> on a tablet or phone. It's an early test
version. You can also [run it on your own computer](#run-it).

**Help without coding.** You can do all of these from a phone:

- [Suggest a creator](https://github.com/duncanli21/geode/issues/new?template=suggest-a-creator.yml)
  whose videos would suit kids aged 10 to 14.
- [Report a video](https://github.com/duncanli21/geode/issues/new?template=report-a-video.yml)
  that isn't right for kids.
- [Watch a video and tell us what you found](https://github.com/duncanli21/geode/issues/new?template=watched-a-video.yml).
  This is the most useful help right now. The next paragraph says why.

**Where things stand (December 2026).** Early days. The catalog has 856 approved videos from 73
channels, and more waiting for a decision. **None has been watched from start to finish for Geode
yet.** 108 were approved one by one from drafts of their titles and descriptions. 717 came from
nine large channels such as BBC Earth, TED-Ed and NASA: an AI model sorted them from their titles
and descriptions, and the owner approved that whole set on trust in those channels. 95 more, for
the newer rooms, were drafted the same way as the first 108 and approved together. 31 draw-along
lessons were checked with their descriptions and viewer comments and approved together. Then every
approved video went through a transcript review: AI models read what each one says and looked at
preview frames from it, and 84 were taken out. That
[transcript review](docs/transcript-review.md) is now the main check for new videos too.
[How videos are chosen](docs/how-videos-are-chosen.md) has the details. Watching each video is the
next step, and [anyone can help](docs/adding-a-video.md#watching-an-approved-video).

## What a kid gets

- A short session that always ends. No autoplay, no recommendations, no endless feed, no streaks.
- Rooms by topic, such as Engineering, Animals and How Things Work. A room appears once it has at
  least 8 videos that suit the child's age, so some rooms stay hidden for now.
- Draw Along, a room for drawing with an artist: a Get ready step with pictures of what to fetch,
  big Pause, Back 10 seconds and Slower buttons below the video, and paused time that doesn't use
  up the session (up to 45 minutes).
- Screens that work without reading: speaker buttons, icons and pictures on every kid screen.
- Light and dark modes, and colour themes to pick for fun: Geode (the default), Calm, Ocean, Sunset
  and Galaxy.

## Privacy and ads

- No accounts, no analytics, no tracking. Settings and history stay on the device.
- Geode has no ads of its own. YouTube's player may show YouTube's own ads, and Geode never blocks,
  mutes or hides them: YouTube's rules for apps that embed its player don't allow it (and the player
  gives apps no signal that an ad is playing). Videos made for kids only get ads that aren't based on
  what the viewer watches. A browser signed in to YouTube Premium may play videos without ads, though
  the privacy-enhanced player doesn't always recognise Premium. Sponsor segments that are listed in
  the catalog are skipped, and parents can turn that off.
- Videos play in YouTube's privacy-enhanced embedded player. The room screen also loads video
  thumbnails from YouTube's image server (i.ytimg.com). YouTube is the only outside service Geode talks to.
- The project hosts only a list of video IDs with notes about each one. The app never downloads or
  stores video. To check videos, the [transcript review](docs/transcript-review.md) reads their
  captions and preview pictures on the reviewer's own computer; none of that is published.

## Run it

You need [Node.js 22](https://nodejs.org) and [pnpm](https://pnpm.io) 10.

```sh
pnpm install
pnpm dev                # app at http://localhost:5173, also reachable from a tablet on the same Wi-Fi
```

Other commands:

```sh
pnpm check              # catalog check, icon check, format check, lint and typecheck, unit tests and build
pnpm validate-catalog   # check every catalog file
YOUTUBE_API_KEY=... pnpm add-video <link> --room space     # add a video as pending
YOUTUBE_API_KEY=... pnpm shortlist                         # find more videos from catalog channels, as pending
YOUTUBE_API_KEY=... ANTHROPIC_API_KEY=... pnpm ai-review   # draft review notes for pending videos
pnpm format             # format the code with Prettier
pnpm lint               # format check, lint and typecheck
pnpm test               # unit tests (session and puzzle logic)
pnpm e2e                # browser tests: a full session, limits, quiet hours, accessibility, starting offline
pnpm build              # production build in apps/web/dist
```

The first time you run `pnpm e2e` you may need `pnpm --filter web exec playwright install chromium`.

## What's where

| Folder | What it holds |
| --- | --- |
| `apps/web/` | The kid and parent app (React + TypeScript, Vite, installable PWA) |
| `packages/shared/` | The logic the app runs: types, session rules, puzzle logic, PIN hashing and catalog filtering, with unit tests |
| `packages/catalog-tools/` | Tools that run on a computer, never in the app: the catalog checker and the add-video, shortlist and AI review tools, with unit tests |
| `catalog/rooms.json` | The 18 rooms as data: names, blurbs, icons, challenges, age bands and starting set, and games for Game Design |
| `catalog/channels/` | One file per channel |
| `catalog/videos/` | One file per room, listing its videos: approved, pending and rejected |
| `catalog/samples/` | Placeholder videos for the tests and offline previews; never shown on real tablets |
| `catalog/schema/` | JSON Schemas for the files above |
| `docs/` | Guides for contributors and the [decisions log](docs/decisions.md) |

## Deploying

This part is for maintainers, and for anyone hosting their own copy.

`.github/workflows/deploy.yml` publishes the app to GitHub Pages from `main`, at
<https://duncanli21.github.io/geode/>. Each push to `main` is published, but only after the CI
checks pass.

To host your own copy: set Settings → Pages → Source to **GitHub Actions**. A public repo then
publishes by itself. A private one also needs the repo variable `DEPLOY_TO_PAGES` set to `true`
(Settings → Secrets and variables → Actions → Variables).

The build uses relative paths, so the same files also work on other static hosts such as Cloudflare
Pages (build command `pnpm build`, output `apps/web/dist`).

## Ground rules

A few promises the project keeps, whatever else changes:

- No data collection: no analytics, tracking pixels, crash reporters or third-party SDKs beyond
  YouTube's player.
- Follow YouTube's terms in the app: never block, mute or hide YouTube ads, never download or re-host
  video in the app, use the official embedded player, show that the app uses YouTube's API and link Google's privacy policy.
- Review downloads stay private: the [transcript review](docs/transcript-review.md) reads captions
  and preview pictures on the reviewer's own computer, and never commits or publishes them.
- No engagement traps: no autoplay, countdowns, streaks, login rewards, random rewards, notifications or
  suggested videos.
- The session always ends. Puzzles count within the session.
- Kid screens work without reading.
- Accessible by default: real buttons and labels, 44 px targets, 4.5:1 contrast.
- No secrets in the client.

## Brand

The mark is a cracked-open stone with a play-button crystal inside. In the wordmark it takes the place
of the "o" in "geode", lowercase. The wordmark and headings are set in Bricolage Grotesque ExtraBold,
and text in Inter.

| Basalt | Amethyst | Lilac | Amber | Stone |
| --- | --- | --- | --- | --- |
| `#15111A` | `#6D3FE0` | `#B79CF0` | `#FFB340` | `#EDE6DA` |

The app icons and this banner are drawn by scripts, so they stay in step with the logo. See
[docs/brand.md](docs/brand.md) for how each colour is used and how to redraw them.

## Contributing

Suggestions, video reports, video reviews and code are all welcome. Start with [CONTRIBUTING.md](CONTRIBUTING.md),
and see the [roadmap](docs/roadmap.md) for what is planned.
Security problems go through [SECURITY.md](SECURITY.md), not public issues.

## License

- **Code:** [GNU Affero General Public License v3.0 or later](LICENSE). You can use, change and share
  Geode, including running it as a website, as long as you share your changes under the same license.
- **Catalog:** everything in [`catalog/`](catalog/) and the research and review notes in
  [`docs/research/`](docs/research/) and [`docs/review/`](docs/review/) are under
  [Creative Commons Attribution 4.0](catalog/LICENSE). Reuse the lists and notes anywhere, with credit
  to "the Geode contributors".

Video titles and channel names belong to their creators; the catalog only lists and links to them.
