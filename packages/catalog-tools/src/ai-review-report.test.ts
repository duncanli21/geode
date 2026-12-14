import { describe, expect, it } from 'vitest';
import { DID_NOT_WATCH, normaliseReview, type ReviewInput } from './ai-review-prompt';
import { renderJson, renderMarkdown, type ReviewResult } from './ai-review-report';

const space = { id: 'space', name: 'Space', blurb: 'Rockets, planets and what is out there.' };
const engineering = { id: 'engineering', name: 'Engineering', blurb: 'Bridges, robots, dams and things that hold up.' };

const bridges: ReviewInput = {
  id: 'yt:AAAAAAAAAAA',
  room: engineering,
  channelName: 'Practical Engineering',
  youtubeTitle: 'Why Bridges FALL DOWN | Part 1',
  description: '0:00 Intro\n1:35 Sponsor: Brilliant\n2:40 Beams\n9:00 Arches',
  tags: [],
  durationS: 900,
  transcript: 'Today we look at bridges.',
};
const rocket: ReviewInput = {
  id: 'yt:BBBBBBBBBBB',
  room: space,
  channelName: 'Rocket Channel',
  youtubeTitle: 'Rocket goes BOOM',
  description: 'Watch till the end!!',
  tags: [],
  durationS: 480,
};
const gone: ReviewInput = { ...rocket, id: 'yt:CCCCCCCCCCC', youtubeTitle: 'A deleted video', durationS: 300 };

const results: ReviewResult[] = [
  {
    input: rocket,
    review: normaliseReview(
      {
        suggested_title: 'A rocket test that ends in an explosion',
        summary: 'A team launches a test rocket, which blows up.',
        age_fit: '12+',
        depth: 'intro',
        stimulation: 'lively',
        concerns: [{ type: 'dangerous to copy', reason: 'Homemade rocket fuel is mentioned.' }],
        sponsor: { status: 'unknown', segments: [] },
        recommendation: 'check',
        recommendation_reason: 'Homemade fuel could be copied.',
        confidence: 'low',
        human_must_check: ['Whether it shows how to make the fuel.'],
      },
      rocket,
    ),
  },
  {
    input: bridges,
    review: normaliseReview(
      {
        suggested_title: 'Why some bridges fall down',
        summary: 'An engineer explains how beam and arch bridges carry weight',
        age_fit: '10+',
        depth: 'curious',
        stimulation: 'calm',
        concerns: [{ type: 'sponsor', reason: 'Brilliant | sponsor read at 1:35.' }],
        sponsor: { status: 'timestamps_in_description', segments: [{ start_s: 95, end_s: 160 }] },
        recommendation: 'ok',
        recommendation_reason: 'Nothing in the metadata is a concern.',
        confidence: 'high',
        human_must_check: [],
      },
      bridges,
    ),
  },
  { input: gone, error: 'YouTube returned nothing for it (deleted, private, or a wrong id)' },
];

const meta = {
  date: '2026-12-11',
  model: 'claude-haiku-5-5',
  usage: { input_tokens: 2400, output_tokens: 1500, cost_usd: 0.00099 },
};

describe('the AI review report', () => {
  const md = renderMarkdown(results, meta);

  it('says Claude didn’t watch, and that nothing is a decision', () => {
    expect(md).toContain(`> ${DID_NOT_WATCH}`);
    expect(md).toContain('**Nothing here is a decision**');
    expect(md.match(/Didn’t watch it\./g)).toHaveLength(2);
  });

  it('has one table per room, like the shortlist review', () => {
    expect(md).toContain(
      '## Space\n\n| | Video | Channel | Note |\n| --- | --- | --- | --- |\n| **check** | [A rocket test',
    );
    expect(md).toContain(
      '| ok | [Why some bridges fall down](https://www.youtube.com/watch?v=AAAAAAAAAAA) (15 min, 10+, calm) |',
    );
    expect(md).toContain('| **error** | [A deleted video]');
    // Creator text can't break a table row.
    expect(md).toContain('Brilliant \\| sponsor read at 1:35.');
  });

  it('matches the fixture', async () => {
    await expect(md).toMatchFileSnapshot('./__fixtures__/ai-review-report.md');
  });

  it('writes the same results as JSON', () => {
    const json = JSON.parse(renderJson(results, meta));
    expect(json.notice).toBe(DID_NOT_WATCH);
    expect(json.videos).toHaveLength(3);
    expect(json.videos[1]).toMatchObject({
      id: 'yt:AAAAAAAAAAA',
      used_transcript: true,
      review: { recommendation: 'ok' },
    });
    expect(json.videos[2].error).toMatch(/deleted/);
  });
});
