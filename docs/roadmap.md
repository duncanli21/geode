# Roadmap

What we plan to add to Geode, and roughly in what order. The [decisions log](decisions.md) records
what's already decided and the questions still open. This page is about the work.

- **Now:** being worked on, or next to start.
- **Next:** planned for after that.
- **Later:** wanted, but not yet planned in detail.
- **Not doing:** ideas that break Geode's ground rules, so they're turned down for good.

To suggest something, [open an issue](https://github.com/duncanli21/geode/issues/new/choose). When
work starts on an item, link its issue or pull request next to it. When it's finished, delete it here
and add a line to the decisions log if a decision was made along the way.

## Now

### Videos
- **Watch the 940 approved videos.** None has been watched yet; most were approved after an AI first
  pass ([how videos are chosen](how-videos-are-chosen.md)). Anyone can help; see
  [Adding a video](adding-a-video.md#watching-an-approved-video).
- **Decide the pending videos:** the suggested skips (19 from the new-rooms batch, 33 from the first
  batch). They stay hidden until then.
- **Fill the rooms that are still thin.** Music, Sports, Jobs, World and Food have under 8 approved
  videos for at least one age band, so they stay hidden even when turned on. A room needs 8 so a kid
  can come back to it and still find something new.
- **Decide the 15 Art videos** waiting in the [Draw Along and Art review](review/2026-12-draw-along.md).
  Art has only 3 approved, so it stays hidden until more are approved.
- **Try AI help on the pending videos.** `pnpm ai-review` drafts notes from each video's metadata
  for a person to check ([how](adding-a-video.md#ai-help-with-reviewing)). It needs an Anthropic
  API key first, and a decision on who pays once it runs often.

### Testing
- **Beta test with a few families** on <https://duncanli21.github.io/geode/>. Collect what they find
  as GitHub issues.

## Next

### Puzzles
These are the puzzles that appear between videos. The picks come from a brainstorm of 15 ideas in
December 2026.
- **Make puzzle results work for any puzzle.** Today they're shaped around the Tower of Hanoi. This
  comes first.
- **Build five new puzzles:**
  1. Trail Maze: find the way through a maze.
  2. Pipes: turn tiles to connect the water.
  3. Symbol Sudoku: sudoku with shapes, on 4×4 and 6×6 grids.
  4. Program the Rover: line up arrows to drive a rover.
  5. Balance: hang weights so a beam sits level.
- **Update the Settings text** to say which puzzles are coming. It currently promises chess and
  checkers, which the brainstorm suggests changing to chess puzzles and dropping checkers.

### Privacy and YouTube's terms
- **Thumbnails.** Choose between loading them from YouTube's image server and using local stills
  that don't contact YouTube.
- **A YouTube Premium option for parents.** A parent-only setting, off by default, for families who
  pay for YouTube Premium, so videos play without ads. Geode's player uses YouTube's privacy-enhanced
  domain (youtube-nocookie.com), which may not recognise a Premium sign-in, so the setting would switch
  the player to youtube.com and explain how to sign in to YouTube in the device's browser. Geode would
  never see the account or the password; YouTube handles the sign-in. First check that Premium really
  removes ads in an embedded player, and spell out the privacy trade-off for parents: with the setting
  on, YouTube can link what's watched in Geode to that Google account.
- **Refresh catalog data.** Set how often YouTube data in the catalog gets refreshed, to stay within
  YouTube's limits on keeping API data.

### Videos
- **Mark watched videos in the catalog,** so the app can tell watched videos from approved ones.

## Later

### Puzzles
- Night Sky, One Line, then the other ideas from the brainstorm.
- Chess puzzles ("checkmate in one or two"), instead of full chess games.

### Follow-along rooms
Rooms where a kid doesn't just watch but does the thing alongside the video, so they learn real
skills. Draw Along is the first. Each one reuses the same parts: a "Get ready" checklist of what's
needed, big buttons under the player, and paused time not counting toward the session.
- **Learn Music.** The kid picks their instrument (keyboard, ukulele, guitar, recorder, drums,
  singing) and sees beginner lessons for it. Tools: loop a short section to practise it, slow down,
  and a metronome. A tuner would need the microphone, so first decide whether that's acceptable
  (it would stay on the device).
- **Cook Along.** Simple recipes with an ingredients and equipment checklist, and a clear
  "ask a grown-up" sign on steps with knives, the hob or the oven.
- **Fold and Make:** origami, paper models and simple crafts, where "show that step again" matters most.
- **Code Along:** building small Scratch projects step by step (griffpatch already makes these).
- **Move Along:** stretching, yoga, juggling and simple sports drills, with a timer.
- **Other ideas to check:** knots, card and coin tricks, solving a Rubik's cube, hand lettering,
  sign language basics, simple at-home science experiments (with safety notes).
- **Shared tools to build once:** jump between steps (from the video's chapters), repeat a section,
  slower speed, a "needs a grown-up" badge, and a simple timer.

### More kinds of things to watch
- Audio, read-alongs and live events. The catalog already gives every item a `type` for this. First
  decide whether audio gets its own daily limit.

### Voice
- Recorded voice lines, to replace the device's built-in speech. First decide who records them.

### Review pipeline
- **Build the daily ingest and AI pre-screen** (Milestone 3). It isn't built yet. For now, videos
  are added one at a time with `pnpm add-video` ([how](adding-a-video.md)). Its checks live in
  `packages/catalog-tools/src/youtube-check.ts`, so the pipeline can reuse them.
- Run the [transcript review](transcript-review.md) on every new video before approval, and keep
  refining its rubric. Next: a bigger second-look sample of the videos it keeps, and consistent
  calls on similar videos (such as the two tiger-cub videos).
- Run the metadata-only AI drafts (`pnpm ai-review`) as a shortlist step, once who pays is decided.
- Act on the transcript review's leftovers: the 6 videos left for a person to watch, and the 25
  it suggests moving to another room.
- Make the [comment review](review/2026-12-comment-review.md) a repeatable tool, and run it on new
  videos before they're approved. It was done once by hand in December 2026. Videos made for kids
  have comments turned off, so they get no signal from it.

## Not doing

These break Geode's [ground rules](../README.md#ground-rules), so they won't be built:
- Accounts, sign-ins, analytics, or anything else that sends information about a child off the device.
- Autoplay, endless feeds, recommendations, streaks, badges, or rewards for watching more.
- Blocking or hiding YouTube's ads.
- Downloading or re-hosting videos.
- Leaderboards or online play in puzzles.
