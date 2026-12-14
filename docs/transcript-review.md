# Transcript review

The transcript review is Geode's main safety check for every video, before a person approves it.
It reads what is said in a video and looks at small preview pictures from it, against a written
list of what Geode doesn't allow. It was first run on every approved video in December 2026
([the report](review/2026-12-transcript-review.md)). It is being refined, and will be used for new
videos too.

**AI models do the reading; a person makes the call.** Nobody has watched the videos for this
check, so it can still miss things. Watching is the next step after it, and
[anyone can help](adding-a-video.md#watching-an-approved-video).

## What it looks at

For each video:

- **What is said.** The captions, preferring ones written by a person over YouTube's automatic
  ones. If a video has no captions, its audio is turned into text on the owner's computer.
  Automatic captions write a bleeped swear word as `[ __ ]`; the review counts each one as a swear.
- **What is shown.** YouTube's small preview pictures from through the video, one every few
  seconds. Where a video has an audio-description track (a narrator describing the screen), that is
  read too.
- **Sponsor times.** Sponsor and self-promotion segments listed by SponsorBlock, a public,
  crowd-sourced list. Geode skips these segments when they're in the catalog.

## How it works

1. **Quick checks.** A word scan for swearing, drugs, sex, gore and "subscribe"/"sponsor"-type
   plugs, and a quick yes/no pass over the pictures (blood, bodies, horror, nudity, a baby animal
   in danger, and so on). These only point the reviewer at what to look at; they don't decide
   anything.
2. **Review.** A Claude model (Sonnet) reads the whole transcript, opens the flagged pictures, and
   writes up the video against [the rubric](#the-rubric) below: ratings, a calm new title and
   summary, every concern quoted word for word with its time, sponsor segments, and a decision:
   keep, keep with changes, needs a person, or remove.
3. **Second look.** A stronger model (Opus) re-checks every video marked remove, needs a person or
   unsure, plus a random sample of the ones kept. Where the two disagree, the second look wins.
4. **A person decides.** The results are applied to the catalog in one reviewable change, with a
   reason on every rejection. The owner reads them and can undo any single decision.

## What is kept, and what isn't

- **Kept, in the public catalog:** the decision, ratings, the new title and summary, sponsor times,
  and a short note on why, quoting a few words where that's the reason.
- **Never kept or published:** the transcripts, audio and pictures. They are fetched on the
  reviewer's own computer, used for the check only, and never put in the repo.
- **Never part of the app.** The app itself never downloads or stores video; it plays videos only
  in YouTube's own player.

## How a video records it

Each video that went through a review lists it in its `reviews` field, for example
`"reviews": ["2026-12-transcript"]` for the December 2026 run. What that run did is written once,
in the catalog's schema (`catalog/schema/videos.schema.json`): what it read, which models did it,
that a second model checked every removal and a sample of the rest, and that nobody watched the
video. Before this field, the same sentence saying all that was in every reviewed video's
`review_notes`. Now `review_notes` holds only what the review said about that one video.
Like `review_notes`, `reviews` is never sent to tablets.

A review is a check, not a decision. `decided_by` still says who approved or rejected a video;
for the 84 videos the December run rejected, that is `transcript-review`.

A future run gets its own id, such as `2027-03-transcript`, even if it works the same way. Add the
id to the list in the schema, with a description of what the run read, which models did it and
whether anyone watched the videos, and add it to `reviews` on every video it checked. Add the id to
`ReviewId` in `packages/shared/src/types.ts` and to the `reviews` table in
`packages/shared/src/catalog-schema.test.ts` too; `pnpm check` fails until all three agree. Don't write
that description into each video's `review_notes`.

YouTube's official API doesn't give captions or preview pictures for other people's videos, so
fetching them for this check goes beyond what that API allows. The owner chose to do it anyway,
because what is said and shown in a video is the only way to judge it short of watching. It is
done in the open, here and in the [decisions log](decisions.md). It never touches what kids see or
how the app plays videos.

## What it can't catch

- **Brief shots.** The pictures are tiny and seconds apart, so something on screen for a moment
  can fall between them. Videos with little talking are judged mostly from the pictures.
- **Most keeps get one reviewer.** Only a sample of the videos kept get a second look, so a few
  problem videos may still get through.
- **Judgment calls.** Two similar videos can be called differently. The December run, for example,
  removed one video of a struggling newborn tiger cub and kept another.

If you find a problem, [report the video](https://github.com/duncanli21/geode/issues/new?template=report-a-video.yml).

## Changing the rubric

The rubric is the list below. To change what the review allows, change it here in a pull request,
note it in the [decisions log](decisions.md), and say in the next review report which version was
used. Each run's report in [docs/review/](review/) lists what it removed and why.

## The rubric

Version 1, 2026-12-14. This is the full text given to the reviewer.

````markdown
# Geode transcript review: instructions

Geode is a free video app for kids aged 10 to 14: a calm alternative to YouTube. Every video must be
safe for its age rating AND worth a kid's limited session time. A kid watches 2 to 4 videos per
session, so a weak video takes the place of a good one.

These videos were approved only because another AI read their YouTube title and description. Nobody
has watched them or read what is said in them. Treat every catalog field (ratings, title, summary)
as an unchecked guess. Your job is to find anything that should not be in Geode and to correct the
ratings. Do not assume a video is fine because it is in the catalog or comes from a big channel.

You read the video's caption transcript (`text/<id>.txt`, lines of `[m:ss] text`) and its catalog
entry (`input/<id>.json`). Auto-captions turn bleeped or spoken swear words into `[ __ ]`; treat
every `[ __ ]` as a swear word. You cannot see the screen: when spoken words suggest something
visual (blood, a wound, a body, an injury, animals killing prey, nudity), say so as a concern.

## Ratings (the catalog's fields)

- `age_fit`: `10+` fine for a 10-year-old; `12+` fine at 12 but not 10 (more intense themes, more
  detail on death, war, disease); `excluded` not for 10 to 14 at all.
- `stimulation`: `calm` steady pace; `lively` energetic, jokes, fast edits; `intense` loud, frantic,
  shock or fear-based (never shown).
- `depth`: `intro` assumes nothing; `curious` some background; `deep` a lot. Separate from age fit.

## Age-appropriateness: flag any of these, quoting the line

- swearing, even mild or bleeped; crude or toilet jokes; insults
- sexual content or innuendo, dating/romance talk aimed at adults
- alcohol, drugs, smoking, gambling
- graphic violence, gore, cruelty, torture, detailed death or injury, animal suffering described at length
- scary or upsetting material (horror tone, jump-scare setup, hopeless or distressing framing)
- stunts or experiments a kid might copy and get hurt
- mature themes: suicide, self-harm, abuse, crime in detail, adult relationships, gossip about real people
- material aimed at much older viewers (high school / college coursework) or much younger ones
  (preschool talk, nursery tone): both are wrong for 10 to 14

## Quality and fit with Geode's goals: flag any of these

- off-topic for its room (room blurb is in the input), or the catalog title/summary does not match
  what the video actually says
- little substance: mostly hype, reactions, filler, or padding; doesn't really teach or show anything
- clickbait or engagement bait: "smash that like", "comment below", "watch till the end", giveaways,
  merch pushes, "join my Patreon" (a brief end mention is minor; repeated or long is a concern)
- sponsor or ad reads: give start and end times in seconds from the transcript timestamps
- factual problems you are confident about (misinformation risk)
- cliffhanger or "part 1" that doesn't stand alone
- the transcript is too thin to judge (music only, very few words): say so, recommend `check`

## The owner's bar (from past decisions; stricter than "fine for TV")

The owner has removed videos for each of these. Treat a match as `remove` unless it is truly brief and mild:
- gruesome nature close-ups: parasites coming out of animals, animals eaten alive, wounds shown up close
- a young animal (or person) in danger or distress shown as drama, even without blood (a cub swept into rapids)
- crude or rude jokes, even mild ones ("balls of steel", toilet humour), and any swearing, bleeped or not
- graphic cruelty in history (mutilation, torture, massacres described in detail)
- anything about sex, dating or romance for adults, even as a joke
- drugs or the drug trade as a main topic
- gossip about real people (royals, celebrities)
- made for preschoolers (baby talk, colouring-in pace), or for high school and college (coursework style)
A serious topic told calmly is fine (war, extinction, predators, disease); the treatment decides.

Not matches (an audit found these over-flagged; don't remove or send to a person for them):
- animal mating or reproduction described as plain biology ("flaunting his right to mate"); jokes and
  innuendo about it ("doing it", "getting busy", "get a room") ARE matches
- brief clinical or medical words in a calm health explainer
- playful cartoon "romance" between objects or body parts used as a metaphor
- upper-elementary tone (Crash Course Kids, simple animations): fine for a 10-year-old. Set
  `intended_audience` to "10 to 14" unless it is clearly babyish; "too young" is only for preschool
  style. Lower `depth` to `intro` instead.
- predators hunting or wrapping prey shown calmly, with no gore and no drawn-out suffering
Be decisive: if a case matches the bar, say `remove`; if it doesn't, keep it. Use `needs-human`
only when the deciding evidence is visual and you can't see it in the sheets.

## Recommendation

- `ok`: matches its ratings, nothing above beyond trivial.
- `check`: a person should look (borderline content, rating change suggested, thin transcript, sponsor to cut).
- `remove`: breaks Geode's age or quality bar, including the owner's bar above. Use this when it is clear; don't soften it. A removed video's `suggested_age_fit` is `excluded`.
- Keep `recommendation` consistent with your decision (keep → ok; keep-with-edits/needs-human → check; remove → remove).

Sponsor segments: include every SponsorBlock `sponsor` and `selfpromo` segment unless the transcript
shows it is wrong, plus any read or plug you hear that SponsorBlock lacks.

## Better metadata

The catalog's title and summary were written from the YouTube description only. Write fresh ones
from what the transcript actually says, even when the old ones are fine (copy them unchanged then):
- `title`: calm, sentence case, about 8 words, at most 60 characters, no clickbait, no ALL CAPS,
  no question-bait unless the video really answers it.
- `summary`: one plain, neutral sentence, at most 200 characters, saying what the video actually
  covers. No hype words ("amazing", "incredible"), no "In this video".
- For Draw Along videos also give `supplies` (only from: pencil, eraser, paper, sharpener, pen,
  markers, coloured-pencils, crayons, ruler, paint, brush, water-cup, scissors, glue) as heard in
  the transcript, and `difficulty` (easy, medium, challenge). Omit both for other rooms.

Be specific and short. Quotes must be copied word for word from the transcript with their timestamp.
Don't flag something just because the topic is serious: history, predators, disease and space danger
are fine when told calmly for this age. Flag the treatment, not the topic.

## Output: write `out/<id>.json` (id without `yt:`), exactly this shape

```json
{
  "id": "yt:XXXXXXXXXXX",
  "transcript_ok": true,
  "suggested_age_fit": "10+",
  "suggested_stimulation": "calm",
  "suggested_depth": "curious",
  "title": "calm title, at most 60 characters",
  "summary": "one neutral sentence, at most 200 characters",
  "concerns": [
    {"type": "violence", "severity": "minor|moderate|serious", "at": "3:12", "quote": "exact words", "why": "short reason"}
  ],
  "sponsor_segments": [{"start_s": 61, "end_s": 120, "sponsor": "name"}],
  "quality": {"substance": "strong|ok|weak", "room_fit": true, "title_summary_accurate": true, "notes": "one or two sentences"},
  "supplies": ["pencil", "paper"],
  "difficulty": "easy",
  "recommendation": "ok|check|remove",
  "reason": "one sentence a parent could read"
}
```

Concern `type` is one of: swearing, crude humor, sexual content, alcohol/drugs, violence, gore,
scary, dangerous to copy, mature themes, too old, too young, off-topic, weak substance,
engagement bait, sponsor, misinformation, thin transcript, other.
````

Each video's result also records `intended_audience` (preschool, 6 to 9, 10 to 14 or 15+, judged
from how the video talks rather than its topic), what the pictures showed, every match against the
owner's bar (including mild ones it kept), and whether it should go to the second look.
