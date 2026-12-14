# Transcript review, Dec 2026

A second look at every approved video, this time using what is actually said and shown in it. Done on 2026-12-11 to 2026-12-14. **Nobody watched these videos;** models read their transcripts and looked at YouTube's preview frames. This catches far more than the title-and-description passes, but it is not a substitute for watching.

## How it was done

1. **Download.** For each of the 940 approved videos, yt-dlp fetched one English caption track (written by a person where there was one, otherwise YouTube's automatic one). The 121 videos with no captions had their audio transcribed on the owner's own computer with Voxtral Mini, a speech-to-text model. Some channels (Deep Look, BBC) publish an audio-description track that says what is on screen; 22 of those were transcribed too. yt-dlp also fetched YouTube's storyboard images (the small previews shown when you hover over the progress bar: grids of 25 frames, one every 2 to 10 seconds), and SponsorBlock, a public crowd-sourced database, gave the times of sponsor reads. Transcripts, audio and frames stayed on that computer and are not in the repo.

2. **Cheap checks.** A word scan (swearing, bleeped words, drugs, gore, "subscribe", "Patreon") and a quick image check that answered yes/no questions about the frames (blood, an animal being eaten, nudity, horror, weapons, dangerous stunts, an animal in danger, a preschool look and so on). These only pointed the reviewer at things to check.

3. **Review.** Claude Sonnet 5.5 read each full transcript, opened the flagged frame sheets plus two more, and followed a written rubric. The rubric includes **the owner's bar**, written from the owner's past rejections: no swearing (even mild or bleeped), no crude or toilet jokes, no sex, dating or mating jokes, no close-ups of animals being eaten alive, no young animals in danger told as drama, no detailed cruelty in history, no gossip about real people, and nothing pitched at preschoolers or at high-school and college courses. Serious topics told calmly are fine. It also wrote a fresh title and summary from what the video actually says, re-rated age, depth and stimulation, listed sponsor segments, and checked Draw Along supplies.

4. **Second look.** Claude Opus 5.5 re-checked every video Sonnet removed, sent to a person or was unsure about, plus a random 8% of the rest: 210 videos in all. Where they disagreed, Opus's call was used.

Before the full run the method was tested on 120 videos, including six the owner had already rejected (the reviewer wasn't told which). Cheaper models (Claude Haiku) missed too much and were dropped. The rubric was adjusted twice after Opus found Sonnet removing fine videos for plain biology, clinical words or a young-sounding tone.

## What changed

- **84 videos rejected** (below). Each keeps a `review_notes` line saying why.
- **850 videos updated**: new titles and summaries written from the transcript, corrected age, depth and stimulation ratings, sponsor and self-promotion segments to skip, and corrected supplies and difficulty for Draw Along. Every reviewed video's `review_notes` now describes this review.
- **6 videos need a person** to watch them (below); they stay approved for now.
- **25 videos may be in the wrong room** (below). Rooms were not changed.

## How well the reviewer did

Opus disagreed with Sonnet's decision on 28 of the 210 videos it checked; 14 of those mattered (a fine video removed, or a problem video kept). Mistakes went both ways. Because only 8% of the videos Sonnet kept were checked, a few problem videos are probably still in the catalog. The frames are small and seconds apart, so a brief shot can be missed, and videos with little talking were judged mostly from the frames.

## Rejected

### Animals (40)

| Video | Channel | Why |
| --- | --- | --- |
| [A baby elephant's first bath](https://www.youtube.com/watch?v=iwSfc-6dCR8) (4 min) | BBC Earth Kids | Days-old calf exhausted and at risk of dying in mud for about 90 seconds is young-animal distress as drama. |
| [A cheetah cub climbs a big tree](https://www.youtube.com/watch?v=AnnrfbYAwBE) (7 min) | BBC Earth Kids | Cub stuck and crying for its mother as the plot matches the young-animal-in-distress rule, plus young-child story tone. |
| [A day in the life of a lion pride](https://www.youtube.com/watch?v=bIPd3AV6LRg) (7 min) | BBC Earth Kids | Gentle but made for preschoolers: a toddler-voiced cub counts his family 'to practice my numbers', giggles at tickles and asks for piggybacks, with almost no lion facts; frames are calm. |
| [A leopard family looks for a new home](https://www.youtube.com/watch?v=Cp1sSt_G4uo) (7 min) | BBC Earth Kids | CBeebies-style cub-voice story ('best mama in the whole wide world', 'Are we there yet?') with almost no facts is made for preschoolers; the frames show no peril. |
| [A lion cub falls in the water](https://www.youtube.com/watch?v=3zkEG40pKBs) (7 min) | BBC Earth Kids | Voiced first-person cub story with little real teaching and a cub falling into a hippo pool crying 'Somebody help me. Please.' (4:00) matches the owner's young-animal-in-distress and too-young bars. |
| [A look at the world of baby animals](https://www.youtube.com/watch?v=bjRpNYq8Ts0) (39 min) | BBC Earth Kids | A duckling swept away in rapids while its parents search frantically (14:00-17:00, confirmed in the sheets) is the owner's own young-animal-in-danger example, so remove. |
| [A millipede and a beetle](https://www.youtube.com/watch?v=s5ocDRUFUIE) (5 min) | Deep Look | Long close-up of a beetle clamping onto and sawing the head off a living millipede, followed by the headless body and severed head, matches the owner's gruesome-close-up bar. |
| [A shy leopard cub learns to climb](https://www.youtube.com/watch?v=pmPxaAnXmH4) (7 min) | BBC Earth Kids | BBC Earth Kids episode with baby-voiced cubs ('Yippee! Today we're learning to climb', 'Mama, watch me') and almost no real information is pitched well below 10 to 14, so remove is right. |
| [Animals thought to be extinct](https://www.youtube.com/watch?v=e_TjrqWTV5s) (12 min) | SciShow | 'before getting it on with their partners' (10:49) is mating slang of the same kind as the owner's 'getting busy' example, so remove is correct per the bar despite otherwise strong content. |
| [Bringing extinct animals back](https://www.youtube.com/watch?v=y-0mT4oQH3o) (10 min) | SciShow | Solid de-extinction science, but pregnancy/seduction jokes ('only 7 lady goats got knocked up' 3:05, 'put on a little Barry White' 4:30) are innuendo about mating, which the owner's bar removes. |
| [Cheetah and lion cubs play](https://www.youtube.com/watch?v=c7HnDjy5ZPc) (7 min) | BBC Earth Kids | BBC Earth Kids cub-voiced pretend play ('Peek-a-boo!', 'wheelie plant', 'Na, na, na') is made for preschoolers and teaches almost nothing; the sheets show only playful chasing. |
| [Cheetah cubs find a nap spot](https://www.youtube.com/watch?v=-SInGoFL_yc) (7 min) | BBC Earth Kids | BBC Earth Kids storybook narrated by a cub with baby words ('willyphant', 'I love you, Mama') is preschool-style and fits the owner's bar for removal; Sonnet's call and frame read (no peril or gore) are right. |
| [Do animals fart](https://www.youtube.com/watch?v=-L21RLbe27Y) (4 min) | BBC Earth Kids | Remove is right: the whole video is built on fart jokes (presenters keeping a fart tally on a 'Fart Chart', 'this end... this end', 'their bum'), which the owner's bar excludes despite some real methane science. |
| [Eight baby orangutans who love mischief](https://www.youtube.com/watch?v=q_Bx0ujY7b0) (20 min) | Smithsonian Channel | 4:14-6:37 tells a 4-year-old and 8-year-old orangutan story as dating soap ('new female companion', possessive ex, 'kiss', 'fooling around', 'male coercion'), which is romance framing, not plain biology, so remove is ri… |
| [Filming a pack of Arctic wolves](https://www.youtube.com/watch?v=jgTiiRBLcAo) (5 min) | BBC Earth Kids | The vivid 'gaping hole in its ribcage... gurgling and wheezing' wound, with the wolf shown, plus a muskox 'slowly brought down' over many hours, match the owner's wound and drawn-out-suffering bar, even though the hunt… |
| [Giant otter pups learn toilet habits](https://www.youtube.com/watch?v=JUUE4vqadiQ) (4 min) | BBC Earth Kids | The latrine biology is real, but the whole short clip is played as toilet-humour puns ('Toilet training. Otter style.', 'almighty stink'), it has little substance and it ends on a teaser. |
| [Grizzly bears catch salmon](https://www.youtube.com/watch?v=TSSPDwAQLXs) (3 min) | BBC Earth | Frames 05-06 show repeated close-ups of bloody torn salmon in bears' mouths, matching the gruesome nature bar. |
| [How strong is a crocodile bite](https://www.youtube.com/watch?v=rigg7De5378) (5 min) | BBC Earth Kids | A calf in a crocodile attack plus joking narration over a death roll that rips off flesh matches the owner bar on young animals in danger and animals eaten, so this should be removed, not kept. |
| [How strong spider silk is](https://www.youtube.com/watch?v=v5Tm0zOpNfw) (5 min) | BBC Earth Kids | 'All this from their butts' (0:30) plus mating-as-dating innuendo 'If it's a thumbs up, he just got lucky' (4:00) match the owner's crude-humour and romance-joke bar; frames show only brief, gore-free predator shots. |
| [Jerusalem crickets drum for mates](https://www.youtube.com/watch?v=mHbwC-AIyTE) (4 min) | Deep Look | The mating jokes "hook up and things escalate" and "straight out of the Kama Sutra" (2:29) are innuendo, which is a clear match for the owner bar. |
| [Little lions play hide and seek](https://www.youtube.com/watch?v=Zgc5MuKO1ys) (7 min) | BBC Earth Kids | Voiced-cub hide-and-seek story with counting is preschool style per owner bar. |
| [Mountain hares and playful otters](https://www.youtube.com/watch?v=jpvv3N0ymss) (10 min) | BBC Earth Kids | Otherwise gentle hare and otter film, but the presenter's 'I am bloody freezing' (6:30) is swearing, and the owner's bar removes any swearing. |
| [Newborn Amur leopards](https://www.youtube.com/watch?v=V6474g6E834) (6 min) | BBC Earth Kids | The 'will these two virgins even know what to do' joke is mating innuendo under the owner's bar, so remove stands. |
| [Oak moth caterpillars on silk](https://www.youtube.com/watch?v=fv16qtBBdJI) (4 min) | Deep Look | Lovely, clean macro footage, but 'get down to business' at 0:40 is the same mating innuendo as 'getting busy', which the rubric lists as a match, so remove holds; the case is close and the wasp segment is not graphic. |
| [Penguin chicks stand up to a petrel](https://www.youtube.com/watch?v=IvkfpgjBt5k) (4 min) | BBC Earth | Whole clip is penguin chicks stalked and one grabbed by a giant petrel (0:46), a young animal in danger shown as drama per the owner bar. |
| [Penguin moments](https://www.youtube.com/watch?v=eklKUHyI9gI) (27 min) | BBC Earth Kids | Long BBC compilation with extended young-animal-in-peril drama (lost chicks, 'desperation can turn to violence' kidnapping at 4:30, 'it will perish' at 5:30, abandoned eggs and 'will he be too late?' at 10:00-12:00); th… |
| [Rare giant snail eats an earthworm](https://www.youtube.com/watch?v=ubNm5M2-LAc) (3 min) | BBC Earth | Sheets 06 and 08 show a long close-up of a live earthworm being engulfed and swallowed, framed as 'revolting table manners': the owner's 'animals eaten alive' close-up rule, not calm hunting. |
| [Solar-powered flatworms](https://www.youtube.com/watch?v=Tc49xi1ZjTc) (5 min) | Deep Look | Strong Deep Look science and the cut-worm frames are clean, but the 0:52-1:14 'they don't have a butt... poop goes out through their mouth, so you wouldn't want to kiss one' joke is the toilet humour the owner removes,… |
| [The insect behind a red dye](https://www.youtube.com/watch?v=JuGfWVBjOxU) (5 min) | Deep Look | "They get busy" (1:50) is the exact mating joke the owner bar lists, so remove it even though the rest is a strong, calm explainer. |
| [The most painful insect stings](https://www.youtube.com/watch?v=3NHJjEFk32c) (13 min) | SciShow | Strong science, but the 4:26 'get a room' innuendo is a sexual joke of the kind the owner removes (like 'balls of steel'), on top of a pain-and-torture listicle framing, so remove is a fair call. |
| [The western yellowjacket](https://www.youtube.com/watch?v=yF61-E-Jq20) (4 min) | Deep Look | About ten seconds of close-up wasps stripping a raw, flesh-exposed mouse carcass 'down to the bone' (2:11) matches the owner's gruesome-nature-close-up bar; the jokes Sonnet cited are not matches. |
| [Tigers and dogs playing together](https://www.youtube.com/watch?v=ER59mBAkltU) (4 min) | BBC Earth Kids | Context-free fragment of a cub-care show mostly about paw-print fundraising; weak substance justifies removal. |
| [Top orangutan jungle school clips](https://www.youtube.com/watch?v=dOSbiVHUHF0) (28 min) | Smithsonian Channel | A 28-minute clickbait countdown compilation that keeps showing young orphaned orangutans in distress as drama: three-year-old Beni beaten 'squeaking in pain' (15:14), Luthy bullied to eerie music (16:53-17:12), youngste… |
| [Twin tiger cubs are born](https://www.youtube.com/watch?v=SR6X-j55eEA) (4 min) | BBC Earth | A newborn tiger cub that is not breathing for about two minutes is played as suspense, with anxious keepers and the sac shown on camera; this matches the young-animal-in-distress rule, so remove. |
| [Two rescued animals learn to swim](https://www.youtube.com/watch?v=mxJKdjcdTj0) (12 min) | The Urban Rescue Ranch | Pervasive poop and fart jokes plus jokes about relatives running off with women clearly break the crude-humour bar. |
| [What the fox says](https://www.youtube.com/watch?v=nuw6YBn6pnk) (4 min) | SciShow | "looking for some sexy time" (1:13) and "everybody knows what's up" (1:34) are mating innuendo jokes, an explicit owner-bar match. |
| [Why bee hives have no king](https://www.youtube.com/watch?v=uKP3lc9SOaA) (4 min) | MinuteEarth | Repeated innuendo ('abdomen of steel'/'abs of steel' echoing 'balls of steel', 'enthusiastic party poppers', 'ahem, body count') matches the owner's bar exactly, plus a ~60 s Opera ad, so remove is right. |
| [Why cats do strange things](https://www.youtube.com/watch?v=50feMMYsFWY) (25 min) | SciShow | The 'come back to my burrow and make a little something-something' mating innuendo plus butt/pee jokes match the owner's bar. |
| [Why do cats purr](https://www.youtube.com/watch?v=7KowU4tPi7Q) (3 min) | SciShow | The spoken 'Crap! I'm dying!' (0:46) is swearing under the owner's no-swearing bar, so remove is right, but Sonnet's age_fit and audience fields are inconsistent and some secondary flags overreach. |
| [Why young male lions need lionesses](https://www.youtube.com/watch?v=D7y-OgOXlPc) (3 min) | Smithsonian Channel | The sheets show a long sequence of the lioness pinning a struggling waterbuck after a disturbing-scenes warning card: this is drawn-out suffering, not calm hunting, so remove. |

### Art (1)

| Video | Channel | Why |
| --- | --- | --- |
| [The woman who inspired artists in Paris](https://www.youtube.com/watch?v=IplXimG5nUc) (4 min) | Smithsonian Channel | Calling her 'sexy' (1:38) and wondering about an affair with Picasso (2:36) is adult romance and gossip about real people, both on the owner's bar, and there is little actual art content, so remove is right. |

### Dinosaurs and Deep Time (6)

| Video | Channel | Why |
| --- | --- | --- |
| [Facts about human evolution](https://www.youtube.com/watch?v=ROwKq3kxPEA) (13 min) | SciShow | Good SciShow content, but the 10:19 'get it on with each other' and 10:37 'great night within a cave' sex innuendo plus 'beat the crap out of each other' clearly hit the owner's bar; the frames show only fossils and the… |
| [Learn about dinosaurs](https://www.youtube.com/watch?v=3UqTN9Pw5NA) (38 min) | BBC Earth Kids | 38-minute kill-focused compilation (massacre, cannibalism, hatchlings preyed on, nesting parents buried alive) with a misleading catalog title; remove is correct. |
| [The biggest dinosaur ever](https://www.youtube.com/watch?v=3QUK8gN1oSY) (4 min) | BBC Earth | Sheets confirm a dramatised CGI Skorpiovenator roaring at a nest and carrying a hatchling in its jaws; this matches the young-animal-in-danger rule despite the calm growth facts that follow, so remove. |
| [The fastest, weirdest and fiercest dinosaurs](https://www.youtube.com/watch?v=-2PSwzLuwb0) (15 min) | BBC Earth Kids | Fart, bum and butt gags plus repeated insults between characters match the owner's crude-humour bar; cartoon fighting itself is bloodless. |
| [Which dinosaur was the fiercest](https://www.youtube.com/watch?v=bh0SAXwHajY) (6 min) | BBC Earth Kids | Remove holds: a wrestling-style dino fight with a fart/bum toilet joke (1:30-2:00) and a light insult, carrying only a handful of facts. |
| [Which dinosaur was the weirdest](https://www.youtube.com/watch?v=qY45ATnG8vg) (6 min) | BBC Earth Kids | Gag-heavy cartoon pageant with an insult and a butt joke and little teaching; under the owner's bar it is a remove, not a human check. |

### Engineering (7)

| Video | Channel | Why |
| --- | --- | --- |
| [A coffee table made of 20,000 matches](https://www.youtube.com/watch?v=DCTNlh-3hKw) (14 min) | Simone Giertz | Four [ __ ] swears (2:53, 3:10, 10:25, 11:19) match the owner's no-swearing bar; the sponsor and Patreon plugs are secondary. |
| [A robot battle with trick-shot friends](https://www.youtube.com/watch?v=P4gNS0Iiu0Q) (19 min) | Mark Rober | Cut-off swear at 0:19 and repeated fart-spray gag (7:42-8:01) meet the owner bar on swearing and crude jokes, plus long CrunchLabs plugs. |
| [Floating weightless for 7 minutes](https://www.youtube.com/watch?v=u9pkjHWAZLs) (6 min) | Simone Giertz | Uncensored 'fucking' (1:42, 3:35) and 'motherfuckers' (4:24), 'GODDAMN GRAVITY' title card, 'queef' and 'asstronaut' merch plug: clear removal. |
| [How astronauts use the shuttle toilet](https://www.youtube.com/watch?v=m1wwzwvfsC0) (8 min) | NASA | Remove is right, but because it is rambling astronaut-training footage with frank anatomical and waste-handling detail aimed at adult crew, not because it is a joke video. |
| [Human bowling and collisions](https://www.youtube.com/watch?v=ry32s-X5wBE) (5 min) | Class CrunchLabs | The 3:48 'Damn you, liar.' is a clear spoken swear, so removal under the owner's any-swearing bar is right, and it also ends on an unresolved 'help me figure out what the heck just happened' cliffhanger. |
| [Maglev challenge with a guest](https://www.youtube.com/watch?v=Syv7aVEdZZ0) (7 min) | Class CrunchLabs | A GeoGuessr banter bonus clip with 'Damn it' at 1:13, wrongly cataloged as a maglev engineering challenge and with little teaching, so remove. |
| [Season review](https://www.youtube.com/watch?v=s__sgOHWNIA) (4 min) | Crash Course Kids | A Crash Course Kids season-finale recap that only lists topics from past episodes, mostly life and earth science, so it teaches little on its own and barely fits Engineering. |

### Game Design (5)

| Video | Channel | Why |
| --- | --- | --- |
| [101 Minecraft building tips](https://www.youtube.com/watch?v=L-QDus6rq6Y) (17 min) | Grian | A rapid list of 101 Minecraft decorating tricks with a subscribe plea at the end; it says nothing about how games are made, so it does not fit Game Design and is weak for the session, and removal is right. |
| [50 mistakes I make in Minecraft](https://www.youtube.com/watch?v=8H3NuWeHAXY) (15 min) | Mumbo Jumbo | Blooper list off-topic for Game Design, with 'moron' and rants insulting commenters; remove is correct. |
| [How designers protect players from themselves](https://www.youtube.com/watch?v=7L8vAGGitr8) (12 min) | Game Maker's Toolkit | Strong design essay but swearing (crap x2, son of a mother) plus DOOM/Devil May Cry gore clips break the owner bar. |
| [Kind pranks to play on friends in Minecraft](https://www.youtube.com/watch?v=BlkmrwqttJs) (17 min) | Grian | Grian's list of in-game pranks (trapping a friend in an obsidian spawn box, swapping their pet, 'deny it') is harmless but off-topic for Game Design and mostly goofing, so removal is right. |
| [Wildlife of Planet Zoo](https://www.youtube.com/watch?v=8Qhol9AN13M) (8 min) | BBC Earth Kids | The played-up 'most aggressive, wait for it, pooper' hippo gag matches the owner's toilet-humour bar, and the video is animal trivia that doesn't fit the Game Design room. |

### History (6)

| Video | Channel | Why |
| --- | --- | --- |
| [A Roman shipwreck and the early universe](https://www.youtube.com/watch?v=o0A9M5wHBA4) (31 min) | SciShow | The Jessica Rabbit 'indescribably hot' joke is sexual innuendo that the owner's bar removes even as a joke, and the 31-minute run with a dense particle-physics half and two ad reads offers no reason to make an exception. |
| [A brief history of toilets](https://www.youtube.com/watch?v=0dYk99S98Jc) (5 min) | TED-Ed | Calm sanitation history, but the sheets confirm a recurring smiling cartoon poop mascot plus winks ('Groom's... intimate relationship', the 'crap' pun), so the treatment is toilet humour under the owner's bar. |
| [An American family and British society](https://www.youtube.com/watch?v=jJzhR2u34r4) (4 min) | Smithsonian Channel | A Smithsonian excerpt built around a romance hook ('fall madly in love') and social climbing that stops mid-story at 3:56 without teaching much, so remove is fair even though some of Sonnet's concerns are overflags. |
| [Catherine the Great, part 1](https://www.youtube.com/watch?v=r1-OC_4cx_o) (8 min) | Extra History | A 24-year-old cousin secretly kissing and proposing to 14-year-old Sophia, told with a wink (4:02), within a matchmaking story that ends on a part-1 cliffhanger, fails the owner's no-romance and stand-alone bar, so remo… |
| [Four sisters in ancient Rome](https://www.youtube.com/watch?v=RQMgLxVxsrw) (9 min) | TED-Ed | Calm TED-Ed animation, but cartoon nude mixed bathing on screen, prostitutes, betrothed ten-year-olds, a pregnant 15-year-old and slaves awaiting whipping and torture add up to a clear miss on the owner's bar. |
| [Rome and the First Punic War](https://www.youtube.com/watch?v=EbBHk_zLTmY) (9 min) | Extra History | 'The wit and the stones' (7:39) is the 'balls of steel' idiom the owner removed; add the Charlie Sheen cigarette 'WINNING' meme (sheet 06), 'freakin'', and a 43 s sponsor intro, and remove is correct. |

### How Things Work (5)

| Video | Channel | Why |
| --- | --- | --- |
| [Can your environment affect your DNA](https://www.youtube.com/watch?v=kp1bZEUgqVI) (9 min) | SciShow | Unbleeped 'damn' (7:04), 'all hell breaks loose' and a childbirth 'pass a dictionary through that little pipe' joke match the owner's no-swearing/no-crude-jokes bar, so remove is correct. |
| [How the desert's moving rocks move](https://www.youtube.com/watch?v=JFFhD5HeByM) (14 min) | Physics Girl | Strong science story, but the 'Goldilocks on cocaine' drug joke (12:22) and the cut-off 'this is bull okay' (13:37) are crude remarks under the owner's bar, on top of an 86 s BetterHelp therapy ad (284-370 s). |
| [Is water always recycled?](https://www.youtube.com/watch?v=o_bbQ0m3wuM) (5 min) | Crash Course Kids | The pee joke isn't a one-off: it is the hook (0:00), comes back at 2:30, 3:00 and 3:30 ('George Washington's pee'), and a 'glass of no pee' title card makes it a running toilet-humour bit, so remove under the owner's ba… |
| [The highest pH on Earth](https://www.youtube.com/watch?v=GrPQv6QEI8Y) (4 min) | SciShow | Coursework-level chemistry with a confirmed pH ratio error, weak room fit and a marijuana end-card promo justify remove. |
| [Why some people have red hair](https://www.youtube.com/watch?v=QNJkcr7u2TY) (4 min) | SciShow | Remove is right: the opening line 'redheads take a lot crap' is swearing under the owner's bar, and the intro's flippant 'burning ginger virgins' and 'fat of a flame-haired man' jokes add to it despite solid MC1R geneti… |

### Life Skills (6)

| Video | Channel | Why |
| --- | --- | --- |
| [Bloopers and outtakes](https://www.youtube.com/watch?v=UpBqeT_HGH0) (4 min) | Crash Course Kids | Bloopers reel with no lesson, filed in Life Skills where it has no fit; remove for weak substance and room, not for 'Oh, God'. |
| [Eight traits of successful people](https://www.youtube.com/watch?v=NOl0v54DaXo) (7 min) | TED-Ed | Remove is right: 'old farts over 60' is a crude joke under the owner's bar and the talk is mostly the speaker's own story with the eight traits only listed at the end, a poor fit for Life Skills. |
| [How to unclog a toilet](https://www.youtube.com/watch?v=BsPDMKmZ6hU) (6 min) | Dad, how do I? | Under the owner's strict no-swearing/toilet-humour bar the 0:38 'crap' plus the 0:18 'flushed' toilet pun justify removal, though the how-to itself is useful and this is close to the line. |
| [Outtakes and blunders](https://www.youtube.com/watch?v=dysoXOCJ0Zc) (4 min) | Crash Course Kids | Removal is right on quality and room fit (a four-minute blooper reel with no teaching, filed in Life Skills), not on age. |
| [The language of lying](https://www.youtube.com/watch?v=H0-WkpmTPrM) (6 min) | TED-Ed | Remove is right under the owner's bar: it quotes a president's 'sexual relations' denial and spends ~40s on John Edwards denying fathering a baby, real-person adult scandals used as main examples. |
| [Why do we dream?](https://www.youtube.com/watch?v=2W85Dwxx218) (6 min) | TED-Ed | Solid TED-Ed dream-theory survey, but the attractive-neighbour/reproductive-instinct joke with 'FLIRT' and 'LUST' visuals matches the owner's adult-romance bar, and it doesn't fit the Life Skills room. |

### Mysteries and Puzzles (1)

| Video | Channel | Why |
| --- | --- | --- |
| [The Fibonacci sequence in nature](https://www.youtube.com/watch?v=wTlw7fNcO-0) (3 min) | SciShow | Incestuous bunnies and taking turns quips are mating innuendo jokes, a clear owner-bar match. |

### Outdoors (4)

| Video | Channel | Why |
| --- | --- | --- |
| [How ferns reproduce](https://www.youtube.com/watch?v=waMtqP1U6-8) (4 min) | Deep Look | The 'doing it' (0:37) and 'getting busy' (2:44) jokes are brief but deliberate sex innuendo, the kind of mild joke the owner has removed before, and the video is in the wrong room as well, so remove holds even though so… |
| [Sledding and camping in the mountains](https://www.youtube.com/watch?v=tHLsiHvOPto) (13 min) | Outdoor Tom | A rambling family vlog of a cabin sleepover and sledding with mostly chatter, unclear audio and no outdoor skills taught, plus a vomit joke and a like-and-subscribe ending; too weak for the Outdoors room. |
| [The wildlife of Yellowstone](https://www.youtube.com/watch?v=OmtH_3gSVBE) (38 min) | BBC Earth | Remove is right: a long close-up feeding sequence on a bloody elk carcass, a mating innuendo joke at 31:55 ('other important bits of anatomy'), and a 37-minute wildlife film that doesn't fit the Outdoors camping/skills… |
| [Three days fishing from the shore](https://www.youtube.com/watch?v=AvZPW4N12D0) (18 min) | Outdoor Tom | Removal is right: a rambling family vlog with little teaching, plus a 10:04-10:21 close-up of gill lice 'wiggling', a fish being killed ('Bonk it?') and filleting on the beach, which match the owner's gruesome-close-up… |

### Space (1)

| Video | Channel | Why |
| --- | --- | --- |
| [Tour of the station's modules](https://www.youtube.com/watch?v=-1OTSbIzcwI) (28 min) | NASA | This is a 28-minute internal stowage report full of jargon, with no teaching value for kids: remove because it is weak and would take the place of a better video. |

### Vehicles and Machines (1)

| Video | Channel | Why |
| --- | --- | --- |
| [Could a passenger land a plane?](https://www.youtube.com/watch?v=lw6mjVIdbbc) (16 min) | Captain Joe | An unbleeped 'Oh, shit!' at 5:43 is a clear match for the owner's no-swearing bar, so remove is right even though the rest is a calm simulator walkthrough. |

### World and Cultures (1)

| Video | Channel | Why |
| --- | --- | --- |
| [What makes something Kafkaesque?](https://www.youtube.com/watch?v=wkPR4Rcf4ww) (5 min) | TED-Ed | Remove is right: abstract literature-seminar analysis (vernacular, tragicomic, Arendt's 'tyranny without a tyrant') with a bleak tone and an animated starving hunger artist, in the wrong room. |

## Needs a person

| Video | Room | Why |
| --- | --- | --- |
| [The biggest frog that ever lived](https://www.youtube.com/watch?v=5nCPbPPrQxQ) (7 min) | Dinosaurs and Deep Time | Strong PBS Eons science; the one 'hell of a weird frog' (0:00) and a recurring painted frog-swallowing-baby-dinosaur illustration (no gore) are genuine owner-bar judgment calls, so needs-human is right. |
| [The medic who refused to carry a gun](https://www.youtube.com/watch?v=b8AggbAVSNQ) (16 min) | History | Captions end at 1:05 of 15:33 and the sheets show repeated cartoon blood, a slashed bloody face and bodies on the battlefield, so a person must watch the narration before keeping it. |
| [How Leonardo da Vinci changed the world](https://www.youtube.com/watch?v=kMf8hFBJylA) (9 min) | History | First three minutes are clean and the sponsor segment (522-560s) is correctly listed, but the unreviewed remainder means a person must watch it before keeping. |
| [How stress affects your body](https://www.youtube.com/watch?v=v-t1Z5-oPtU) (5 min) | Life Skills | Calm, accurate TED-Ed explainer; the single clinical 'sexual dysfunction' word (3:53) is the only owner-bar issue and a human call is reasonable, frames are benign cartoons. |
| [Hiking alone in Nepal](https://www.youtube.com/watch?v=iMvgjOhdAl8) (15 min) | Outdoors | Only about 8 stray lines over 15 minutes and no storyboard, so the content can't be judged and a person must watch it. |
| [Poetry explained](https://www.youtube.com/watch?v=klu7TNy-7qw) (7 min) | World and Cultures | Calm, safe lesson on poetry terms aimed at the young end of the age range, and a literature lesson doesn't belong in World and Cultures, so a person should decide whether to move it or drop it, as Sonnet said. |

## Maybe in the wrong room

| Video | Now in | Note |
| --- | --- | --- |
| [Exploring how computers work](https://www.youtube.com/watch?v=QZwneRb-zqA) | Game Design | A clear step-by-step build from switches to an arithmetic unit, including two's complement. It is a series opener in the wrong room. |
| [Animals of Pokemon](https://www.youtube.com/watch?v=UTnRjFs_-Jk) | Game Design | Friendly nature explainer using Pokemon as a hook; it covers little on how games are made. Transcript has auto-speech errors (Ulm for olm, Alt for Charmander). |
| [Playing as animals in games](https://www.youtube.com/watch?v=n8xKxQOuWFQ) | Game Design | Good animal facts, but the room is about how games are made; Animals is a better fit. Predator threats to babies are described calmly. |
| [Game theory and decision making](https://www.youtube.com/watch?v=MHS-htjGgSY) | Game Design | Clear explanation with good examples, but the topic is decision maths rather than game design, and the Shapley section is fairly abstract for 10 to 12. |
| [What makes a hero?](https://www.youtube.com/watch?v=Hhk4N9A0oCA) | History | Good storytelling lesson, but fictional myth structure sits poorly in History (real stories of people). Content itself is calm and clean. |
| [LRO photographs Apollo landing sites](https://www.youtube.com/watch?v=PTeM4ZqEKR4) | History | Short, calm clip: one scientist's remarks then labelled lunar images (descent stage, rover tracks, footprints). Little teaching for the time spent; better plac… |
| [How folding paper can get you to the Moon](https://www.youtube.com/watch?v=AmFMJC45f1Q) | How Things Work | Clear, calm thought experiment about doubling. Short and mainly about the maths; it fits a maths room better than How Things Work. |
| [Why only Earth has fire](https://www.youtube.com/watch?v=_GLb0s-FfZU) | How Things Work | A rich, calm explainer linking combustion chemistry to Earth history. It touches how fire works but mostly tells deep-time history, so Dinosaurs and Deep Time… |
| [The problem with willpower](https://www.youtube.com/watch?v=2MDNvKXdLEM) | How Things Work | Clear, calm science-of-science explainer, but it is psychology research methods rather than how everyday machinery works; room fit is loose. |
| [How to forget things on purpose](https://www.youtube.com/watch?v=eR4EuCdnPEc) | How Things Work | Good explanation of memory research but it is brain science, only loosely 'how things work'. Rats get a small foot shock, told calmly. |
| [Plato's allegory of the cave](https://www.youtube.com/watch?v=1RWOpQXTltA) | Life Skills | Well-made, calm explainer; abstract for 10 to 12. Better in a thinking or history room than Life Skills. |
| [Why is it so hard to escape poverty?](https://www.youtube.com/watch?v=D9N7QaIOkG8) | Life Skills | Calm and thoughtful, but it is public-policy economics and not about useful things a kid can do. |
| [Character traits in stories](https://www.youtube.com/watch?v=WrUX6j9MwUY) | Life Skills | Clear, well-made explainer of character traits with a worked example; it is literature study rather than a practical life skill, and the example novel carries… |
| [Slime molds that solve problems](https://www.youtube.com/watch?v=Nx3Uu1hfl6Q) | Mysteries and Puzzles | Title and summary suggest problem-solving, but the video is about how slime molds move; fits Mysteries and Puzzles loosely. |
| [Giant water lilies clear their rivals](https://www.youtube.com/watch?v=SM-Ilh2lHZk) | Outdoors | Short nature clip with sparse narration. Room 'Outdoors' is about camping and wild skills, so the fit is loose. |
| [How land absorbs the Sun's energy](https://www.youtube.com/watch?v=7vTfyAMu6G4) | Outdoors | Clear upper-elementary explainer, but earth science rather than camping or wild skills; a science or space room fits better. |
| [How Earth's spheres interact](https://www.youtube.com/watch?v=YkrAIz_Ha6E) | Outdoors | Title said four spheres; it covers two. Simple upper-elementary tone; fits Earth science better than Outdoors. |
| [Getting plants that grow elsewhere](https://www.youtube.com/watch?v=FNOqZVv-qso) | Outdoors | The catalog title suggests growing plants elsewhere, but the video is about adapting to missing resources like water; it is a weak match for the Outdoors room… |
| [Fixing water shortages](https://www.youtube.com/watch?v=UYROQW9IDIg) | Outdoors | A clear, upper-elementary look at water engineering. It fits a science or engineering room better than Outdoors, which is for camping and wild skills. |
| [Investigating how plants respond](https://www.youtube.com/watch?v=La0m_ocR7cQ) | Outdoors | Clear, friendly upper-elementary science explainer with real examples. Plant science is only a loose fit for the Outdoors room. |
| [Why a straight line runs through Scotland](https://www.youtube.com/watch?v=2F5zkuXJNn8) | Outdoors | Good short geology explainer, but the Outdoors room is about camping and wild skills, so it fits loosely; a science or Earth room would suit better. |
| [Why we do not throw trash into volcanoes](https://www.youtube.com/watch?v=Q1blQRrM4TA) | Outdoors | Good short explainer, but it is about volcanoes and waste, not camping or wilderness skills; fits an earth-science room better. Brief Patreon thanks at the end. |
| [Why the Rocky Mountains are in the wrong place](https://www.youtube.com/watch?v=WD1UUMpMPVY) | Outdoors | Solid explainer of an open geology debate, but dense with terms like orogeny and transpression, so 12+ and deep; doesn't fit the Outdoors room's camping and sk… |
| [How the immune system fights bacteria](https://www.youtube.com/watch?v=zQGOcOUBi6s) | Space | Good clear animation but belongs in a science or body room, not Space. Last minute is an outro plug. |
| [Choosing the best solution](https://www.youtube.com/watch?v=lSdaf8_Mr8E) | Vehicles and Machines | Clear upper-elementary lesson that stands alone after a short recap, but it fits a general STEM room better than Vehicles and Machines. |

## Where Opus overruled Sonnet

| Video | Sonnet | Opus (used) | Mattered | Note |
| --- | --- | --- | --- | --- |
| [A 500-million-year-old hexagon mystery](https://www.youtube.com/watch?v=Pz1fccY3S84) | remove | keep-with-edits | yes | A strong, calm fossil mystery whose poop mentions are brief, biology-based and mild, so keep it and cut the 570-648 s podcast/Patreon outro. |
| [A Roman shipwreck and the early universe](https://www.youtube.com/watch?v=o0A9M5wHBA4) | keep-with-edits | remove | yes | The Jessica Rabbit 'indescribably hot' joke is sexual innuendo that the owner's bar removes even as a joke, and the 31-minute run with a dense particle-physics half and two ad rea… |
| [A frog defends its eggs from wasps](https://www.youtube.com/watch?v=_9EzJtx4cyw) | remove | keep | yes | Calm BBC glass frog parental-care clip with no gore or drawn-out suffering, a listed non-match; keep at 10+. |
| [A tour of the space station laboratory](https://www.youtube.com/watch?v=doN4t5NKW-k) | remove | keep | yes | Sunita Williams' calm ISS tour explains the space toilet as practical science, not as jokes; that is the topic, not toilet humour, so keep at 10+ (the owner may still want to chec… |
| [Architecture and building structures](https://www.youtube.com/watch?v=DkJLbCCI6Zs) | remove | keep | yes | Crash Course Kids engineering-process lesson; burping is passing, mild, self-directed silliness rather than a crude joke, which the bar's 'truly brief and mild' exception covers,… |
| [Frogs that freeze and survive](https://www.youtube.com/watch?v=pLPeehsXAr4) | remove | keep | yes | The much awaited pee pays off the urine-as-antifreeze biology, brief and mild, not toilet humour; keep at 10+. |
| [How an Arctic squirrel survives winter](https://www.youtube.com/watch?v=5Aficf_A6aY) | remove | keep | yes | Calm BBC Earth hibernation-and-spring clip with plain mating biology; removing it over a single 'first date' phrase throws out a clearly fine video (refresh title/summary to menti… |
| [How artificial sweeteners work](https://www.youtube.com/watch?v=dS5TmfOwBnw) | remove | keep | yes | Calm-to-lively 25-minute SciShow compilation on sugar, corn syrup, sweeteners, lead and the sugar-hyperactivity myth; one stray 'spazzy' doesn't outweigh strong, room-fitting scie… |
| [How strong is a crocodile bite](https://www.youtube.com/watch?v=rigg7De5378) | keep | remove | yes | A calf in a crocodile attack plus joking narration over a death roll that rips off flesh matches the owner bar on young animals in danger and animals eaten, so this should be remo… |
| [Top orangutan jungle school clips](https://www.youtube.com/watch?v=dOSbiVHUHF0) | keep | remove | yes | A 28-minute clickbait countdown compilation that keeps showing young orphaned orangutans in distress as drama: three-year-old Beni beaten 'squeaking in pain' (15:14), Luthy bullie… |
| [Where pilots and cabin crew sleep on planes](https://www.youtube.com/watch?v=1venL93QmXA) | remove | keep-with-edits | yes | Six solid minutes on crew rest bunks and pilot rest-time maths; once the sponsor/giveaway segments are cut, only a brief subscribe ask and a dated 'pretty flight attendant' remark… |
| [Why do we dream?](https://www.youtube.com/watch?v=2W85Dwxx218) | keep-with-edits | remove | yes | Solid TED-Ed dream-theory survey, but the attractive-neighbour/reproductive-instinct joke with 'FLIRT' and 'LUST' visuals matches the owner's adult-romance bar, and it doesn't fit… |
| [Why is it so hard to escape poverty?](https://www.youtube.com/watch?v=D9N7QaIOkG8) | remove | keep | yes | Calm 4.7-minute TED-Ed explainer on welfare traps and universal basic income; demanding but story-led, fine for 12+ (depth deep), with a weak but tolerable Life Skills fit. |
| [Why mercury is a liquid](https://www.youtube.com/watch?v=LaNlfOCn0Uc) | remove | keep-with-edits | yes | An accurate, calm, strong explainer of why mercury is liquid fits How Things Work for curious 12-14 year olds at depth 'deep'; keep it and trim the Patreon selfpromo at 679-701 s. |
| [A boat motor powered by a drill](https://www.youtube.com/watch?v=Y7JlwriI37g) | keep-with-edits | keep | no | Calm, swear-free maker video (rescue a sunken rowboat, build a drill-powered outboard, test it on the lake); frames settle what the music-only captions can't, so keep at 10+. |
| [A teenager's life in ancient Rome](https://www.youtube.com/watch?v=juWYhMoDTN0) | keep-with-edits | keep | no | Calm TED-Ed Roman day-in-life; drinking, slavery and betrothal are told as history, 12+ fits, keep. |
| [A young gorilla makes a hard decision](https://www.youtube.com/watch?v=MWY6Dy3eoho) | needs-human | keep | no | Calm BBC Earth Kids clip about a young male leaving his troop; the single mating reference is mild animal-behaviour context and frames show nothing explicit, so keep at 10+. |
| [Can you swim in a jelly pool?](https://www.youtube.com/watch?v=DPZzrlFCD_I) | keep-with-edits | keep | no | Harmless Mark Rober heat-transfer build; the snot simile is a description, not a crude joke, so keep. |
| [Deep-sea creatures we just discovered](https://www.youtube.com/watch?v=MMwpkO9hPbQ) | keep-with-edits | keep | no | Strong, calm deep-sea science; the single 'presumably having a good time' aside (3:20) is truly brief and mild and the sperm/anus mentions are plain biology, so it should simply b… |
| [How Leonardo da Vinci changed the world](https://www.youtube.com/watch?v=kMf8hFBJylA) | keep-with-edits | needs-human | no | First three minutes are clean and the sponsor segment (522-560s) is correctly listed, but the unreviewed remainder means a person must watch it before keeping. |
| [Macaques steal food from squirrels](https://www.youtube.com/watch?v=fZn2Y9E6TtI) | keep-with-edits | keep | no | Calm food-competition clip with no gore or animal in peril; the frames settle what the sparse narration leaves out, so it can be kept as is. |
| [Red crabs march to spawn](https://www.youtube.com/watch?v=AtXDcw34lqI) | keep-with-edits | keep | no | BBC red crab migration clip; the robber crab predation is calm crab-on-crab feeding without gore or drawn-out suffering, which the rubric lists as not a bar match, so it can stay… |
| [Sun bears facts](https://www.youtube.com/watch?v=U_WH4E_b4GU) | keep-with-edits | keep | no | Empty transcript just means no narration; the sheets show all 14 gentle on-screen sun bear facts with a keeper at a Laos sanctuary, so this is a plain keep. |
| [The ocean's layers and habitats](https://www.youtube.com/watch?v=gReciwVEAxI) | keep | keep-with-edits | no | Safe and accurate enough for 10+, but it is in the wrong room and on the young side, so it should be moved rather than kept as-is. |
| [Using trials to improve solutions](https://www.youtube.com/watch?v=3X9lnUAjlGM) | needs-human | keep-with-edits | no | Clear, calm 3-minute lesson on isolating one variable and running trials; fine for 10+, only depth should drop to intro. |
| [Waterproofing a hand with aerogel](https://www.youtube.com/watch?v=GcdB5bFwio4) | keep-with-edits | keep | no | A strong Veritasium aerogel demo; the blowtorch-on-finger segment has a disclaimer and can't really be copied, and the shirtless pool shots are swim trunks only, so keep it at 12+… |
| [Which dinosaur was the weirdest](https://www.youtube.com/watch?v=qY45ATnG8vg) | needs-human | remove | no | Gag-heavy cartoon pageant with an insult and a butt joke and little teaching; under the owner's bar it is a remove, not a human check. |
| [Why do we cry? The three types of tears](https://www.youtube.com/watch?v=keMF8YzQoRM) | needs-human | keep | no | Accurate, gentle explanation of basal, reflex and emotional tears; the eye-meets-onion 'breakup' is a kid-level metaphor with nothing adult in it, so it should be kept at 10+. |
