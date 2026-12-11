# Decisions log

Product decisions made by the project owner, newest first. The design doc is a starting point, not a
fixed spec; when a decision here differs from it, this log wins.

| Date | Decision | Notes |
| --- | --- | --- |
| 2026-12-11 | **95 new-rooms videos approved**; rooms still need **8 videos** to open | On the owner's go-ahead, the ones Claude marked ok in docs/review/2026-12-new-rooms.md, approved together without watching. The owner chose to keep the minimum at 8 (not 4) so a kid can come back to a room and still find new videos. This opens Art and Drawing, and Vehicles once turned on. |
| 2026-12-11 | **Deep pull** from nine large, established channels, with an **AI first pass** | Every upload was listed (cheap on YouTube's quota), filtered, and the most-watched 150 per channel were sorted by Claude Haiku from titles and descriptions only, run as subagents in a Claude Code session, so no API key was needed. 717 ok videos were added, and the owner approved all of them on trust in these large channels, without watching; each keeps a note saying so. See docs/review/2026-12-deep-pull.md. |
| 2026-12-11 | A parent-only **long watch**, off by default | Parents choose Off, Weekends (Saturday and Sunday) or Every day. On those days the kid's first session can run up to 90 minutes, enough for a full documentary. The limit is fixed when the session starts. Sessions per day, videos per session, quiet hours, the pause between videos and the end of the session all still apply. The room tray shows "Long watch: up to 90 min" with a film icon, and the room's read-aloud says so. If a parent gives a session back and none are used, the next one is a long watch again. Settings version 5. |
| 2026-12-11 | **Carry on where you left off**, on the device only | When a kid stops a video or part more than 30 seconds in and more than 30 seconds before its end, the place is kept in the same on-device storage as the history. Next time it starts there, with a small "Start over" button. Watching to the end clears it, and so does a parent's Clear history. Leaving the app mid-video (switching apps, locking the tablet) keeps the place too. At most 100 places are kept. |
| 2026-12-11 | **Long videos in parts** | A catalog video can list `parts`, each played with the official player's start and end times. Each part is its own card with a part badge, counts against the session by its own length, and is recorded in the watch history on its own (as `videoId#2`). Parts are in order, cover the whole video, and are 3 to 30 minutes each, so every part fits the shortest session. The next part never plays by itself. The tools draft parts for videos over 30 minutes from the creator's chapters, or split evenly with a TODO note. On the Watched shelf, a partly watched video offers its next part first, and watched cards there now show the "Watched" mark so that part stands out. |
| 2026-12-11 | The shortlist tool looks for **videos up to 40 minutes** by default | Set with `--max-minutes`. It searches YouTube's "medium" and "long" length groups when the limit is over 20 minutes, and keeps the 3-minute minimum. 40 minutes fits the default 45-minute session. The add-a-video tool never had a length limit, so it has no flag. |
| 2026-12-11 | **Watch history**, on the device only | Watched videos move to the end of their room with a "Watched" mark, so nothing repeats by accident and rooms never run dry. The kid gets a Watched shelf on the home screen to pick favourites again. Parents see every watch with its date in settings, and can clear it. A video counts as watched when it ends or the kid stops it, not when it fails to play. |
| 2026-12-11 | The 108 approvals were made **without watching** | The owner approved them from Claude's drafts, which came from titles, descriptions and channel research. Watching each one from start to finish is the next step, and contributors can help (docs/adding-a-video.md). The docs and the app say "approved", not "reviewed", until that is done. |
| 2026-12-11 | Headings switch to **Bricolage Grotesque** | The wordmark face, in ExtraBold. Text stays in Inter. See docs/brand.md. |
| 2026-12-11 | The **Geode** brand, and a Geode colour theme as the default | Logo, colours and type are in docs/brand.md. Tablets that were on Calm, the old default, move to Geode once; any other pick is kept. |
| 2026-12-11 | **17 rooms**, defined only as data (content expansion plan, milestone 1) | Parents turn on up to 9. A room stays hidden from a kid until it has 8 videos they could watch. Starting set: the 7 rooms with creators plus Life Skills and Art and Drawing; Vehicles and Machines and the "later" rooms start off. Every item has a `type` (only `video` so far). Changes from the plan: icons are SVG paths in the data rather than names, so a new room never needs code; the spoken line is the existing `blurb`. |
| 2026-12-11 | Licenses: **AGPL-3.0-or-later** for the code, **CC BY 4.0** for the catalog | AGPL means anyone running a changed Geode must publish their changes, so it can't quietly become an engagement-trap app. CC BY lets other projects reuse the reviews with credit. |
| 2026-12-11 | Host on **GitHub Pages** once the repo is public | Free for public repos. The deploy workflow is ready and stays off until the owner turns it on (README, "Deploying"). |
| 2026-12-11 | The repo will be **public** | No secrets or API keys are in its history. |
| 2026-12-11 | 108 recommended videos approved | On the owner's go-ahead, from Claude's drafts (docs/review/2026-12-shortlist.md). The suggested skips stay pending. |
| 2026-12-11 | An **Outdoors** room | Camping, cabins, hiking and wilderness skills. Primitive Technology moved here from Engineering. New rooms turn on by themselves on tablets set up earlier; a room a parent turned off stays off. |
| 2026-12-11 | The project is named **Geode** | Replaces the working names "Kids Video" and "Curio". The GitHub repo was renamed from `kids-yt-anti-slop` to `geode` on 2026-12-11; old links redirect. |
| 2026-12-11 | Sponsor segments are skipped by default | Only creators' own sponsor reads listed in the catalog. YouTube's ads are never blocked or hidden. Parents can turn it off. |
| 2026-12-11 | Colour themes for fun: Calm, Ocean, Sunset, Galaxy | Geode joined them later as the default (see above). Kids pick from the home screen; parents can choose for them and hide the button. All available from the start; never earned or unlocked. |
| 2026-12-11 | Light and dark mode | Follows the device by default; parents can force either. |
| 2026-12-11 | The design doc is a starting point | Expect it to change as the design evolves. Guardrails (no data collection, YouTube's terms, no engagement traps) still hold. |
| 2026-12-10 | Milestone 1 scope from the build handoff | Web app first, no accounts, catalog in the repo, sessions not feeds. |

## Still open

| Question | Blocks |
| --- | --- |
| Who watches the 108 approved videos, and how a watched video is marked in the catalog | Calling the catalog "reviewed" |
| Keep loading video thumbnails from YouTube's image server (i.ytimg.com), or use local stills? Thumbnails mean the room screen contacts YouTube before any video plays | The privacy wording in the README and the About screen |
| Who records the fixed voice lines | Replacing synthetic speech |
| **Transcripts:** not available within YouTube's terms; AI review uses metadata and creator-published transcripts only. | Nothing now. `pnpm ai-review` (docs/adding-a-video.md) works this way |
| **Who pays for AI review** once volume grows. `pnpm ai-review` estimates about $0.06 per 100 videos from metadata (Claude Haiku 5.5), or about $0.11 per 100 with a creator-published transcript each | Running AI review regularly, or in the pipeline |
| How often to refresh YouTube data in the catalog (YouTube's API policies limit how long some API data may be stored) | Keeping the public catalog within YouTube's terms |
| Should audio get its own daily limit, or share the video limit? (comment on the content expansion plan) | Building audio, later |
