# Decisions log

Product decisions made by the project owner, newest first. The design doc is a starting point, not a
fixed spec; when a decision here differs from it, this log wins.

| Date | Decision | Notes |
| --- | --- | --- |
| 2026-12-11 | **17 rooms**, defined only as data (content expansion plan, milestone 1) | Parents turn on up to 9. A room stays hidden from a kid until it has 8 videos they could watch. Starting set: the 7 rooms with creators plus Life Skills and Art and Drawing; Vehicles and Machines and the "later" rooms start off. Every item has a `type` (only `video` so far). Changes from the plan: icons are SVG paths in the data rather than names, so a new room never needs code; the spoken line is the existing `blurb`. |
| 2026-12-11 | Licenses: **AGPL-3.0-or-later** for the code, **CC BY 4.0** for the catalog | AGPL means anyone running a changed Geode must publish their changes, so it can't quietly become an engagement-trap app. CC BY lets other projects reuse the reviews with credit. |
| 2026-12-11 | Host on **GitHub Pages** once the repo is public | Free for public repos; the deploy workflow is ready. |
| 2026-12-11 | The repo will be **public** | Ready; see docs/going-public.md. |
| 2026-12-11 | 108 recommended videos approved | On the owner's go-ahead, from Claude's drafts (docs/review/2026-12-shortlist.md). The suggested skips stay pending. |
| 2026-12-11 | An **Outdoors** room | Camping, cabins, hiking and wilderness skills. Primitive Technology moved here from Engineering. New rooms turn on by themselves on tablets set up earlier; a room a parent turned off stays off. |
| 2026-12-11 | The project is named **Geode** | Replaces the working names "Kids Video" and "Curio". The GitHub repo is to be renamed `geode` by the owner. |
| 2026-12-11 | Sponsor segments are skipped by default | Only creators' own sponsor reads listed in the catalog. YouTube's ads are never blocked or hidden. Parents can turn it off. |
| 2026-12-11 | Colour themes for fun: Calm, Ocean, Sunset, Galaxy | Kids pick from the home screen; parents can choose for them and hide the button. All available from the start; never earned or unlocked. |
| 2026-12-11 | Light and dark mode | Follows the device by default; parents can force either. |
| 2026-12-11 | The design doc is a starting point | Expect it to change as the design evolves. Guardrails (no data collection, YouTube's terms, no engagement traps) still hold. |
| 2026-12-10 | Milestone 1 scope from the build handoff | Web app first, no accounts, catalog in the repo, sessions not feeds. |

## Still open

| Question | Blocks |
| --- | --- |
| Who records the fixed voice lines | Replacing synthetic speech |
| How to get transcripts within YouTube's terms | AI review in the pipeline |
| Who pays for AI review once volume grows | Running the pipeline at scale |
| How often to refresh YouTube data in the catalog (YouTube's API policies limit how long some API data may be stored) | Keeping the public catalog within YouTube's terms |
| Should audio get its own daily limit, or share the video limit? (comment on the content expansion plan) | Building audio, later |
