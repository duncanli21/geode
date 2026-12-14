# Adding a video

## Watching an approved video

This is the most useful help right now, and you can do it from a phone.

None of the approved videos has been watched from start to finish for Geode yet. They were approved
from their titles, descriptions and channel research, most of them after an AI first pass
([how videos are chosen](how-videos-are-chosen.md)). To help:

1. Open a room's file in `catalog/videos/` and pick a video whose `decision` is `approved`. The
   11 characters after `yt:` in its `id` are the YouTube video ID, so the video is at
   `https://www.youtube.com/watch?v=` followed by those characters.
2. Watch all of it, with a kid aged 10 to 14 in mind.
3. Fill in the "I watched a video" issue form. Say whether it is fine as it is, or what should
   change: the age fit, the title or summary, when a sponsor read starts and ends, or whether it
   should come out.

Please leave out anything about your child.

## The quick way: the add-a-video tool

If you have a computer with the project set up (or ask Claude to do it), run:

    YOUTUBE_API_KEY=your-key pnpm add-video https://youtu.be/VIDEO_ID --room space

It asks YouTube about the video and refuses anything that can't go in Geode: Shorts, videos under
3 minutes, livestreams, private videos, age-restricted videos, and videos the creator won't let other
apps play. If the video is fine, it adds a **pending** entry to the room's file (and a channel file
on probation if the channel is new). Pending videos never show in the app.

Then a person checks the video (ideally by watching all of it; see
[how videos are chosen](how-videos-are-chosen.md) for how the batches so far were approved), writes a calm title and a one-sentence summary in place of the
`TODO`, sets the age fit, depth and stimulation, and changes `decision` to `approved`. The catalog
check refuses an approved video that still says `TODO`. Add `--dry-run` to check a video without
writing anything.

The key is read from the environment only. Never put it in a file in the repo.

## Finding candidates in bulk

    YOUTUBE_API_KEY=your-key pnpm shortlist --per-channel 3

For every real channel in the catalog, this adds its most-watched videos that are 3 to 40 minutes
long and pass the same checks, all as pending. Use `--channel yt:UC...` for one channel and
`--report file.json` to save the YouTube titles and descriptions for drafting.

`--max-minutes` sets the longest video it looks for. The default, 40, fits the default 45-minute
session. For longer videos, such as full documentaries, use a bigger number:

    YOUTUBE_API_KEY=your-key pnpm shortlist --channel yt:UC... --max-minutes 90

YouTube's search only sorts videos into length groups: "medium" (4 to 20 minutes) and "long" (over
20 minutes). With a limit over 20 minutes the tool searches both and drops anything over the limit.
That costs about 201 of the 10,000 free daily API units per channel; with `--max-minutes 20` or
less it searches only "medium", for about 101. The 3-minute minimum always holds. A video over 30
minutes gets parts drafted for it (see "Long videos in parts" below).

## AI help with reviewing

`pnpm ai-review` asks Claude to draft review notes for pending videos, to make a person's review
quicker. It is a helper, not a reviewer: **a person decides.** It can't replace watching. The deep pull
of December 2026 used the same kind of first pass, run as Claude Haiku subagents in a Claude Code
session instead of this script ([how videos are chosen](how-videos-are-chosen.md)).

**What it reads.** Only what we're allowed to read about a video:

- the title, description, tags and chapter timestamps, from the YouTube Data API
- a transcript the creator published themselves (say, on their website), if you saved it as a
  text file and pass it with `--transcript`

**What it can't see.** It never watches the video, and YouTube's API only gives captions to the
video's owner. So it can't detect swearing, what's on screen, or anything the creator didn't
describe. Every report says so. That's what the [transcript review](transcript-review.md) is for:
it reads captions and preview pictures on the owner's computer, and is the main check before a
video is approved. Its tools aren't in the repo.

**What you get.** A report in `.cache/ai-review/` with one table per room, like the
[December shortlist review](review/2026-12-shortlist.md), and details for each video:

- a calm suggested title and a one-sentence summary
- a suggested `age_fit`, `depth` and `stimulation`
- concerns, each with a type (sponsor, product promotion, violence, scary, mature themes,
  alcohol/drugs, dangerous to copy, language risk, misinformation risk, off-topic for its room,
  other) and a short reason
- sponsor segments, only where the description gives the times; otherwise "unknown"
- a recommendation (**ok**, **check** or **skip**), how confident it is, and what a person must
  still check by watching

A JSON copy is written next to it. **It never changes the catalog.** Copy what's useful into the
entry by hand, after watching.

**Running it.** You need a YouTube Data API key and an Anthropic API key, both in the environment
only. Never put either in a file in the repo.

    YOUTUBE_API_KEY=... ANTHROPIC_API_KEY=... pnpm ai-review

- `--room space` or `--video yt:VIDEO_ID` narrows it (it reviews every pending video by default).
- `--transcript yt:VIDEO_ID=transcript.txt` passes a creator-published transcript. Repeat it for
  more videos.
- `--out file.md` picks where the report goes (default `.cache/ai-review/ai-review-<date>.md`).
  That folder is never committed. To keep a report, write it to `docs/review/` with `--out`, or
  move it there, once a person has checked it.
- `--dry-run` prints exactly what would be sent to Claude, and a token estimate, without calling it.

It prints an estimated token count and cost first, then reviews one video at a time. It uses
Claude Haiku 5.5, the cheapest current Claude model: about $0.06 per 100 videos from metadata
alone, or about $0.11 per 100 with a typical transcript each. YouTube charges 1 of the 10,000
free daily quota units per 50 videos.

## By hand

You don't need to be a developer. You can do all of this on github.com, even from a phone.

### 1. Check the channel is in the catalog

Every video belongs to a channel, and a channel needs its own file before its videos go in.
Look in `catalog/channels/` for a file for the channel. If there isn't one, add a channel file
(see "Adding a channel" below) before adding its videos.

### 2. Find the video's ID

Open the video on YouTube. The ID is the 11 characters after `v=` in the link:

    https://www.youtube.com/watch?v=dQw4w9WgXcQ
                                    ^^^^^^^^^^^ this part

For a `youtu.be/...` link, it's the part after the slash.

### 3. Add an entry to the room's file

Open the file for the room in `catalog/videos/` (for example `space.json`), tap the pencil to edit,
and add an entry inside the `"videos": [ ... ]` list. Copy this and fill it in:

```json
{
  "id": "yt:VIDEO_ID_HERE",
  "type": "video",
  "source": "youtube",
  "channel": "yt:UC_CHANNEL_ID_FROM_THE_CHANNEL_FILE",
  "title": "Calm title, about 8 words",
  "summary": "One neutral sentence you write yourself. Never copy the video's description.",
  "duration_s": 960,
  "rooms": ["space"],
  "age_fit": "10+",
  "depth": "curious",
  "stimulation": "calm",
  "sponsor_segments": [],
  "made_for_kids": false,
  "decision": "approved",
  "decided_by": ["your-github-name"],
  "decided_at": "2026-12-10"
}
```

Put a comma between entries. What each field means:

| Field | What to put |
| --- | --- |
| `id` | `yt:` plus the 11-character video ID |
| `type` | Always `video` for now. Audio, read-alongs and live events come later |
| `channel` | The `id` from the channel's file in `catalog/channels/` |
| `title` | A calm title for kids, not the clickbait one. At most 60 characters |
| `summary` | One plain sentence about what happens in the video |
| `duration_s` | Length in seconds (16 minutes = 960). Must be at least 180 |
| `rooms` | Room ids from `catalog/rooms.json`. The first one should match this file |
| `age_fit` | How safe it is: `10+`, `12+`, or `excluded` (never shown) |
| `depth` | How much it assumes kids already know: `intro`, `curious` or `deep` |
| `stimulation` | `calm`, `lively`, or `intense` (never shown) |
| `sponsor_segments` | Sponsor reads, like `[{ "start_s": 95, "end_s": 160 }]`, or `[]` |
| `made_for_kids` | YouTube's "Made for Kids" setting, `true` or `false`. It isn't shown on the watch page; YouTube's Data API reports it, and the review pipeline (Milestone 3) will fill it in automatically. Until then, use `false` unless you know otherwise |
| `decision` | `approved` to show it. `pending` or `rejected` keep it hidden |
| `decided_by` | Your GitHub name |
| `decided_at` | Today's date, as `YYYY-MM-DD` |
| `game` | Only for Game Design videos about one game, like `"minecraft"` |
| `parts` | Optional. Splits a long video into parts. See "Long videos in parts" below |
| `supplies` | What a kid needs to follow along, shown as picture cards before the video, like `["pencil", "eraser", "paper"]`. Any of: `pencil`, `eraser`, `paper`, `sharpener`, `pen`, `markers`, `coloured-pencils`, `crayons`, `ruler`, `paint`, `brush`, `water-cup`, `scissors`, `glue`. Required for every video in a follow-along room, such as Draw Along |
| `difficulty` | Optional, for follow-along videos: `easy`, `medium` or `challenge`. Shown calmly before the video |
| `reviews` | Leave it out when adding a video. Lists the catalog-wide reviews a video went through, like `["2026-12-transcript"]`; whoever runs a review fills it in. Never sent to tablets. See [transcript review](transcript-review.md#how-a-video-records-it) |
| `review_notes` | Optional notes for reviewers. Never sent to tablets. An approved video's notes can't say `TODO` |

Age fit and depth are separate on purpose: a video can be advanced (`deep`) and still fine for a 10-year-old (`10+`).

### Long videos in parts

A video longer than a kid's session can never be picked whole. Parents choose 30, 45 or 60-minute
sessions, so a 50-minute documentary only fits if it is split into parts. Each part becomes its own
card in the room, such as "Planet of the seas, part 2 of 3", and plays only its own stretch of the
video in YouTube's player. Each part counts as watched on its own, and the next part never starts
by itself.

```json
"duration_s": 2700,
"parts": [
  { "title": "The open ocean", "start_s": 0, "end_s": 900 },
  { "title": "Coral reefs", "start_s": 900, "end_s": 1800 },
  { "title": "Into the deep", "start_s": 1800, "end_s": 2700 }
]
```

The catalog check makes sure that:

- there are at least 2 parts, in order, each starting where the one before ends (no gaps, no overlaps)
- the first starts at 0 and the last ends at `duration_s`, so together they cover the whole video
- each part is at least 3 minutes (180 s) and at most 30 minutes (1800 s), the shortest session

Pick breaks at natural pauses, and give each part a short, calm title (at most 60 characters).

The add-a-video and shortlist tools draft parts for any video over 30 minutes. They group the
creator's chapters (the timestamps in the description) into parts of about 10 to 25 minutes. With
no usable chapters they split the video evenly, at about 15-minute marks, and add a `review_notes`
entry starting with `TODO`. Move the breaks to sensible points while watching, then remove the note:
the catalog check won't let the video be approved until you do.

### 4. Save as a pull request

Commit the change to a new branch and open a pull request. The automatic checks will tell you
if anything is wrong, in plain words, like:

    catalog/videos/space.json: videos[4] (yt:abc...): channel "yt:UC..." has no file in catalog/channels

Fix it in the same pull request until the checks pass. Merging the pull request is the decision log.

## Sample videos

`catalog/samples/` holds placeholder videos (ids like `yt:SAMPLE-space-1`, marked `"sample": true`)
that play a stand-in player instead of YouTube. Real tablets never see them. The browser tests and
offline previews use them, by building with `VITE_SAMPLE_CATALOG=true`. A room the tests use needs
at least 8 sample videos rated `10+`, or it stays hidden like any room with too few videos.

## Rooms

Rooms are data: add or change one in `catalog/rooms.json` and the app picks it up, with no code
change. Each room has a name, a one-line `blurb` (read aloud to kids), a few off-screen
`challenges`, the `ageBands` it suits, whether it is `onByDefault`, and an icon drawn as an SVG path
on a 24×24 grid with a soft `tint`.

A room's or game's `id` never changes once it has shipped, even when its name does (Art still has
the id `art-and-drawing`), because saved settings, the video and channel files, and the file names
in `catalog/videos/` all use it.

- Parents turn on up to 12 rooms. A new tablet starts with the `onByDefault` rooms for its age band.
- A room stays hidden from a kid until it has 8 videos they could watch (their age, depth and
  games settings count). Set `minItemsToShow` to change that for one room.
- A room with `"followAlong": true` (Draw Along) is for videos a kid follows along with. Every
  video in it must list its `supplies`; the app then shows a Get ready step before it, big Pause,
  Back and Slower buttons below the player, and keeps paused time off the session clock (up to 45
  minutes a session).

## Adding a channel

Create a new file in `catalog/channels/`, named after the channel (for example `catalog/channels/real-engineering.json`):

```json
{
  "id": "yt:UC_CHANNEL_ID",
  "source": "youtube",
  "name": "Channel name",
  "rooms": ["engineering"],
  "age_band": "10-11",
  "trust_tier": "probation",
  "review_notes": "What you checked and found, in a sentence or two.",
  "last_reviewed": "2026-12-10"
}
```

The channel ID starts with `UC` and is 24 characters long. On the channel's page, open the
channel description ("more"), then "Share channel" → "Copy channel ID". New channels start on `probation`.

## Checking on your computer (optional)

    pnpm install
    pnpm validate-catalog
