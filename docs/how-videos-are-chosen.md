# How videos are chosen

This page says plainly how the videos in Geode got there. It is kept up to date with each batch.

## The short version

Every video comes from a YouTube channel that a person chose, and every video was approved by a
person before it could show in the app. **None of them has been watched from start to finish for
Geode yet.** Approvals were first made from each video's title and description, research on its
channel and, for most videos, a first pass by an AI model. In December 2026 every approved video
then went through a [transcript review](transcript-review.md): AI models read what is said in it and
looked at preview frames from it, against a written rubric. That is now the main check before any
new video is approved. Watching them is still the next step, and
[anyone can help](adding-a-video.md#watching-an-approved-video).

## The batches so far (December 2026)

| Batch | Videos approved | How they were picked | How they were approved |
| --- | --- | --- | --- |
| [Starter shortlist](review/2026-12-shortlist.md) | 108 | Each starter channel's most-watched videos, 4 to 20 minutes long, that passed the automatic checks | Claude drafted the titles, summaries and ratings from YouTube's title and description. The owner read the drafts and approved them one by one, without watching. |
| [Deep pull](review/2026-12-deep-pull.md) | 717 | Every upload of nine large, established channels (BBC Earth, BBC Earth Kids, TED-Ed, PBS Eons, Deep Look, Crash Course Kids, SciShow, Smithsonian Channel, NASA) was listed and filtered by length and title words. Claude Haiku sorted the 150 most-watched per channel from the title and description, and only the ones it marked ok, that also passed a second word check, were kept. | The owner approved all of them together, on trust in these channels, without looking at each one. |
| [Draw Along and Art](review/2026-12-draw-along.md) | 31 | Step-by-step drawing lessons from 7 channels, and art lessons from TED-Ed and Smithsonian. Claude checked each with the YouTube API, read its description and top comments, and listed its supplies. | The owner approved the 31 draw-alongs together, without watching. The 15 Art videos are waiting. |
| [New rooms](review/2026-12-new-rooms.md) | 95 | 23 newly researched channels, checked against their real YouTube accounts. Their most-watched 4 to 20 minute videos that passed the automatic checks. Claude drafted titles, summaries and ratings from the title and the start of the description, and marked each ok or skip. | The owner approved the 95 marked ok together, without watching. The 19 skips stay pending. |

In the catalog, each video that went through the December transcript review lists it in its
`reviews` field, and its `review_notes` say what that review found. None has been watched.

## Taken out after a second look

On 2026-12-11 the owner took out the main CrashCourse channel (made for high school and college
students, so older than Geode's 10 to 14) and the First Opium War video (the drug trade). That
removed 4 approved videos. A scan of every approved video's YouTube title and description for
words about drugs and alcohol found nothing else on those topics. Crash Course Kids is a separate
channel and stays. Three Smithsonian Channel clips about royal money and gossip were taken out of
History too, and four videos still waiting for a decision were rejected: three OverSimplified
videos (crude jokes) and one on punishments in the Congo Free State (graphic cruelty).

## Comment review

On 2026-12-11 every approved video also went through a [comment review](review/2026-12-comment-review.md):
Claude Haiku read the top viewer comments from YouTube's API, looking for signs of scary scenes,
swearing, sexual content or stunts kids might copy. 7 videos were flagged; the owner rejected 4 and kept the 3 copyable stunts.

## Transcript review

From 2026-12-11 to 2026-12-14 every approved video went through a
[transcript review](review/2026-12-transcript-review.md). Its captions (or, where there were none,
a transcript made from its audio on the owner's computer) and YouTube's small preview frames were
read by Claude Sonnet, against a written rubric that includes the owner's own bar: no swearing,
crude or toilet jokes, sex or dating jokes, gruesome animal close-ups, young animals in danger as
drama, or videos pitched at preschoolers or college students. Claude Opus checked every removal and
a sample of the rest. 84 videos were rejected, 6 were left for a person to watch, and most of the
others got new titles and summaries written from what the video says, corrected ratings, and
sponsor segments to skip. Nobody watched the videos, and a brief shot between preview frames can
still be missed. [Transcript review](transcript-review.md) explains the process, what is and isn't
kept, and the full rubric.

## What every video has passed

Before any video can be added, a tool checks it with YouTube's API and refuses it if it is a Short,
under 3 minutes, a livestream, private, age-restricted, or not allowed to play inside other apps.
The app then never shows a video marked as intense, or one rated for older kids to a younger kid.

## What an AI first pass can and can't do

This section is about the first passes from titles and descriptions, which now only shortlist
videos. The [transcript review](transcript-review.md) goes further: it reads what is said in each
video and looks at frames from it.

The AI reads only a video's title, description and tags (and a transcript the creator published,
where there is one). It never watches the video. It can catch topics, sponsors named in the
description, and videos in the wrong room. It can't catch swearing, what is on screen, or anything
the creator didn't describe. That is why watching still matters.

## If you find a problem

[Report a video](https://github.com/duncanli21/geode/issues/new?template=report-a-video.yml) and it
will be looked at and taken out if it isn't right for kids.
