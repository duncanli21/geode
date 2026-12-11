# Comment review, Dec 2026

A safety pass over every approved video, using what viewers say about it. Done on 2026-12-11.

## Why comments

The AI first passes so far read only a video's title and description. That misses what is said and
shown. Full transcripts aren't available within YouTube's terms: YouTube's API gives caption files
only to the channel that owns a video, and only TED-Ed of our large channels publishes transcripts
on its own site (whose terms forbid automated fetching). Viewer comments are the next best signal:
people often mention a scary scene, swearing or a stunt.

## How it was done

1. The top 30 comments (by relevance) for each of the 913 approved videos were fetched with the
   official YouTube Data API, about 1 quota unit per video. 229 videos have comments turned off,
   almost all of them made for kids (BBC Earth Kids, Crash Course Kids), so they had no comment
   signal.
2. Claude Haiku read each video's YouTube title, the start of its description and its comments, in
   ten batches run as subagents in a Claude Code session, and marked it ok, check or remove.
3. Claude (a larger model) sorted the flags: is the concern about the **video**, or only about
   **other viewers' comments**? Kids never see comments in Geode, so comment-only concerns don't
   count against a video.

The comments themselves were used only for this review and are not stored anywhere in the repo.

## Results

860 ok, 53 check, 0 remove. Of the 53:

**7 hidden** because the comments point to something in the video itself. The owner then put the
three copyable stunts (the rocket, human bowling and the strawberry DNA) back, judging them fine, and
rejected the other four:

| Video | Why |
| --- | --- |
| [The hairworm that steers a cricket](https://www.youtube.com/watch?v=YB6O7jS_VBM) (Deep Look) | Viewers describe the parasite scenes as gruesome and upsetting |
| [Untouched wild places on Earth](https://www.youtube.com/watch?v=T7oExc711xE) (BBC Earth) | Viewers describe a bear cub swept into rapids as harrowing |
| [Crabbing and fishing in Alaska](https://www.youtube.com/watch?v=Ae2CojnvNwg) (Outdoor Tom) | YouTube title says "Buried Alive", which the description doesn't explain |
| [Riding an amateur rocket into space](https://www.youtube.com/watch?v=Xg0FfxHPGXs) (Smithsonian Channel) | Amateur rocket and jetpack stunt kids might copy |
| [Human bowling and collisions](https://www.youtube.com/watch?v=ry32s-X5wBE) (Class CrunchLabs) | A stunt kids might copy, with nothing showing it was done safely |
| [Pulling DNA out of strawberries](https://www.youtube.com/watch?v=araeHtN_3Lk) (NileRed) | The presenter eats a mix made with rubbing alcohol |
| [Pilots answer 50 passenger questions](https://www.youtube.com/watch?v=9CGh1v-lWRs) (Captain Joe) | Viewers say some questions and answers are about sex |

**8 kept, about the video but judged fine** for the age they're shown to:

- Ordinary nature: mating and courtship (Deep Look bees and crickets, humpback whales, ferns), a
  triggerfish attacking a starfish, an expert diver handling sea snakes.
- 12+ only, by makers known for careful builds: colinfurze's hydraulic suit, Simone Giertz's
  matchstick table, Veritasium's aerogel.
- TED-Ed's "A teenager's life in ancient Rome" (12+) mentions an arranged betrothal to a young girl;
  accurate history, told plainly.

**38 kept, comment-only:** jokes, swearing, drug or sex jokes, or upsetting personal stories posted by
viewers under otherwise ordinary videos.

## What this can't do

Comments only hint. A video nobody complained about can still have a problem, and 229 videos had
no comments at all. Watching is still the real check.
