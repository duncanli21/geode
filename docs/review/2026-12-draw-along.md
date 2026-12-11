# Draw Along and Art review, Dec 2026

Found by a Claude subagent, then checked by Claude before merging (8 spot-checked against YouTube). On merge, the owner's
reviewer left out **Cartooning Club** (paid-club adverts in every description, most uploads are brand or horror-game
characters) and **rejected the preschool pizza lesson** (too young). That leaves 31 new draw-alongs and 15 new Art
videos. The owner approved the 31 draw-alongs on 2026-12-11, without watching; the 15 Art videos are still `pending`.

All new entries are `pending`, decided_by `draw-along-research`. Nothing was watched. Every video was re-checked with videos.list (public, embeddable, not live, not age-restricted, length in range) and its description was read; top 20 comments (order=relevance) were read where comments are on. Made-for-kids videos have comments off.

## Counts

**draw-along.json: 33 new** (+12 moved from art-and-drawing = 45 in the room)

| Channel | New | Moved in | Notes |
| --- | --- | --- | --- |
| Mark Crilley | 7 | 3 | wolf, dog, koi, dragon head, manga eye, 1-point background, chibi |
| Art for Kids Hub | 6 | 4 | picked its harder lessons (realistic wolf, sea turtle, ice dragon "advanced", landscape, car, arctic fox) |
| Circle Line Art School | 6 | 4 | perspective, Taj Mahal, glass of water, Celtic knot |
| Draw Stuff Real Easy (Shoo Rayner) | 5 | 0 | new channel |
| Alphonso Dunn | 4 | 0 | new channel, all 12+ |
| Draw So Cute | 2 | 0 | new channel |
| Cartooning Club | 2 | 0 | new channel |
| BBC Earth Kids | 1 | 1 | Earth Sketch Pad |

Difficulty of the 33 new: 14 easy, 14 medium, 5 challenge. Age: 29 at 10+, 4 at 12+ (Dunn). Brand characters: Toothless (new) plus Stitch (moved).

**art.json: 15 new** (TED-Ed 13, Smithsonian 2). With the 3 that stay, Art has 18: 13 at 10+, 5 at 12+, so both age bands have at least 8.

**moves.json** (the 16 existing): 12 to draw-along, 3 stay in Art (Starry Night maths, Sara Murphy, Painting a realistic eye), 1 elsewhere (Poetry explained, to world-and-cultures; see below).

**channels.json**: 4 new channels on probation. **channel-room-changes.json**: room changes for existing channels (Art for Kids Hub, Circle Line and BBC Earth Kids go to draw-along; Mark Crilley gets both rooms; Crash Course Kids loses art-and-drawing).

## Borderline, please look

- **Pizza, preschool lesson** (yt:1gTJQOChf94, still pending): a true draw-along, but made for preschoolers. I moved it to draw-along; consider rejecting it.
- **Painting a realistic eye** (yt:iybQwiJWToM): 4 min 53 s, under the 5-minute Draw Along minimum, so I kept it in Art as a technique demo. It could equally go to draw-along.
- **Poetry explained** (yt:klu7TNy-7qw): no room fits. The verse novel is about a Vietnamese refugee girl, so world-and-cultures is the nearest. A future "Words and Stories" room would suit it better, or drop it.
- **Shoo Rayner**: I chose @DrawStuffRealEasy (step-by-step lessons for kids, made for kids). @ShooRaynerDrawing is now mostly adult sketchbook and watercolour talk.
- **Earth Sketch Pad chicken** (BBC Earth Kids): jokey and fast ("in 3 minutes" style), so marked lively and easy.
- **Ice dragon, advanced** (Art for Kids Hub): 17 minutes; marked challenge.
- **Frida Kahlo, The Scream, Ghent Altarpiece**: set to 12+ (her bus accident and injuries; Munch's anguish; wars and theft).
- **History's most dangerous colours**: about poisons in paint (arsenic, lead, radium). Facts, not dangerous to copy; kept at 10+.
- **Supplies** come from the description where the creator lists them (Art for Kids Hub, Draw So Cute, Circle Line, Dunn); the rest are inferred. Art for Kids Hub draws straight in marker, so most of its lessons have no pencil.
- Comments: only casual swearing in a few adult viewers' comments on Crilley and Dunn videos (kids don't see comments). Nothing about the content itself.

## Checked and not picked (one line each)

- AFKH realistic tiger head, bald eagle head, beach landscape, panda: good, but left out to keep the channel mix.
- AFKH realistic tank, skull lessons, haunted house, zombie hand: military or spooky subjects.
- Crilley "How to draw people kissing" and "Glasses", "Hands": kissing not right for the room; the others left out for mix.
- Circle Line Eiffel Tower, atmospheric perspective landscape: Eiffel left out for mix; the landscape is a time-lapse with music, not narrated.
- Draw Stuff Real Easy Tower Bridge, humpback whale, Greek temple: fine, left out for mix. Vitruvian Man (nude figure), Walther PPK gun and President Trump: not picked on purpose.
- Draw So Cute horse: fine, left out for mix; most of the channel is brand characters.
- Alphonso Dunn rose, house: fine, left out for mix.
- Cartooning Club Spider-Man: fine; left out to keep brand characters few. Most of the channel's most-watched videos are horror-game monsters or brand tie-ins.
- BBC Earth Kids rabbit: the description makes a fart joke. Penguin and crab are under 5 minutes.
- TED-Ed: How ancient art influenced modern art, Is there a difference between art and craft, Why do we have museums (mentions freak shows), How we see colour (better in a science room): left out to keep to 15. Statue of David and "Why is this painting so shocking" (nudes), and the medieval "butt tuba" lesson: not picked on purpose.
- Smithsonian: The Last Supper (tied to The Da Vinci Code), Haiti oil-drum art (fine, left out for mix), Peggy Guggenheim and the art the Nazis stole (Nazi theft, war).

## Quota

808 of the 3,000 allowed units: 8 channel lookups, listing every upload of 8 channels and fetching their details (741), 2 videos.list re-checks and 57 commentThreads calls. No search.list. TED-Ed, Smithsonian and BBC Earth Kids candidates came from the deep pull's saved candidates.json, which cost nothing.
