# AI review drafts, 2026-12-11

`pnpm ai-review` asked Claude (`claude-haiku-5-5`) to draft a calm title, a summary, the age fit, depth and
stimulation, and any concerns for each pending video. **Nothing here is a decision**, and the catalog has not
been changed. A person watches each video, then edits its entry by hand.

> Claude didn't watch this video. It read only the title, description, tags and chapter list (and a creator-published transcript, where one was given). It can’t detect swearing, on-screen content or anything the creator didn’t describe.

Recommendations: **ok** means nothing in the metadata is a concern; **check** names something to look at;
**skip** means the metadata alone suggests it doesn’t belong. The table shows the suggested title.

This run used 2,400 input and 1,500 output tokens (about $0.0010).

## Space

| | Video | Channel | Note |
| --- | --- | --- | --- |
| **check** | [A rocket test that ends in an explosion](https://www.youtube.com/watch?v=BBBBBBBBBBB) (8 min, 12+, lively) | Rocket Channel | dangerous to copy: Homemade rocket fuel is mentioned. (confidence low) [details](#video-bbbbbbbbbbb) |
| **error** | [A deleted video](https://www.youtube.com/watch?v=CCCCCCCCCCC) (5 min) | Rocket Channel | No AI draft: YouTube returned nothing for it (deleted, private, or a wrong id) [details](#video-ccccccccccc) |

## Engineering

| | Video | Channel | Note |
| --- | --- | --- | --- |
| ok | [Why some bridges fall down](https://www.youtube.com/watch?v=AAAAAAAAAAA) (15 min, 10+, calm) | Practical Engineering | sponsor: Brilliant \| sponsor read at 1:35. (confidence high) [details](#video-aaaaaaaaaaa) |

## Details

<a id="video-bbbbbbbbbbb"></a>
### A rocket test that ends in an explosion

- Video: [Rocket goes BOOM](https://www.youtube.com/watch?v=BBBBBBBBBBB) (`yt:BBBBBBBBBBB`), Rocket Channel, room space
- Read: title, description, tags. Didn’t watch it.
- Recommendation: **check**, confidence low. Homemade fuel could be copied.
- Suggested: title “A rocket test that ends in an explosion”; age_fit `12+`, depth `intro`, stimulation `lively`
- Summary: A team launches a test rocket, which blows up.
- Concerns:
  - dangerous to copy: Homemade rocket fuel is mentioned.
- Sponsor segments: unknown (the description gives no times).
- A person must still check:
  - Watch it all: swearing and on-screen content can’t be seen from metadata.
  - Whether it shows how to make the fuel.

<a id="video-ccccccccccc"></a>
### A deleted video

- Video: [A deleted video](https://www.youtube.com/watch?v=CCCCCCCCCCC) (`yt:CCCCCCCCCCC`), Rocket Channel, room space
- **No AI draft:** YouTube returned nothing for it (deleted, private, or a wrong id). Review it by hand.

<a id="video-aaaaaaaaaaa"></a>
### Why some bridges fall down

- Video: [Why Bridges FALL DOWN | Part 1](https://www.youtube.com/watch?v=AAAAAAAAAAA) (`yt:AAAAAAAAAAA`), Practical Engineering, room engineering
- Read: title, description, tags, creator-published transcript. Didn’t watch it.
- Recommendation: **ok**, confidence high. Nothing in the metadata is a concern.
- Suggested: title “Why some bridges fall down”; age_fit `10+`, depth `curious`, stimulation `calm`
- Summary: An engineer explains how beam and arch bridges carry weight.
- Concerns:
  - sponsor: Brilliant | sponsor read at 1:35.
- Sponsor segments (from the description’s timestamps): 1:35–2:40 (`{ "start_s": 95, "end_s": 160 }`)
- A person must still check:
  - Watch it all: swearing and on-screen content can’t be seen from metadata.
