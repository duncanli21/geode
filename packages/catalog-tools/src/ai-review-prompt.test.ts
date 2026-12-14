import { describe, expect, it } from 'vitest';
import {
  AGE_FITS,
  CONCERN_TYPES,
  DEPTHS,
  ReviewValidationError,
  STIMULATIONS,
  SYSTEM_PROMPT,
  buildPrompt,
  estimateCost,
  estimateTokens,
  normaliseReview,
  parseChapters,
  parseTime,
  parseTimestamps,
  type ReviewInput,
} from './ai-review-prompt';

const DESCRIPTION = `How do bridges stay up? We built three and broke them.

Thanks to Brilliant for sponsoring this video!

Chapters
0:00 Intro
1:35 - Sponsor: Brilliant
2:40 Beam bridges
(7:05) Arch bridges
1:02:03 Bonus outtakes

Music by someone. Shot on 4K at 12:30pm.`;

const input: ReviewInput = {
  id: 'yt:abcdefghijk',
  room: { id: 'engineering', name: 'Engineering', blurb: 'Bridges, robots, dams and things that hold up.' },
  channelName: 'Practical Engineering',
  youtubeTitle: 'We BROKE 3 Bridges!!',
  description: DESCRIPTION,
  tags: ['bridges', 'engineering'],
  durationS: 4000,
};

const good = {
  suggested_title: 'Building and breaking three bridges',
  summary: 'An engineer builds three model bridges and tests how much each can hold',
  age_fit: '10+',
  depth: 'curious',
  stimulation: 'calm',
  concerns: [{ type: 'sponsor', reason: 'Sponsored by Brilliant.' }],
  sponsor: { status: 'timestamps_in_description', segments: [{ start_s: 95, end_s: 160 }] },
  recommendation: 'ok',
  recommendation_reason: 'Nothing in the metadata is a concern.',
  confidence: 'medium',
  human_must_check: ['Where the sponsor read ends.'],
};

describe('timestamps', () => {
  it('reads times, with and without hours', () => {
    expect(parseTime('0:00')).toBe(0);
    expect(parseTime('12:34')).toBe(754);
    expect(parseTime('1:02:03')).toBe(3723);
    expect(parseTime('1:75')).toBeNull();
    expect(parseTime('1:60:00')).toBeNull();
    expect(parseTime('soon')).toBeNull();
  });

  it('finds every timestamped line, with its label', () => {
    expect(parseTimestamps(DESCRIPTION)).toEqual([
      { start_s: 0, label: 'Intro' },
      { start_s: 95, label: 'Sponsor: Brilliant' },
      { start_s: 160, label: 'Beam bridges' },
      { start_s: 425, label: 'Arch bridges' },
      { start_s: 3723, label: 'Bonus outtakes' },
    ]);
  });

  it('ignores times glued to words, like 12:30pm', () => {
    expect(parseTimestamps('Filmed at 12:30pm\nRatio 16:9x')).toEqual([]);
  });

  it('treats a list as chapters only by YouTube’s rule', () => {
    expect(parseChapters(DESCRIPTION).map((c) => c.start_s)).toEqual([0, 95, 160, 425, 3723]);
    // Doesn't start at 0:00.
    expect(parseChapters('1:00 a\n2:00 b\n3:00 c')).toEqual([]);
    // Fewer than three.
    expect(parseChapters('0:00 a\n2:00 b')).toEqual([]);
    // Stops where the times go backwards.
    expect(parseChapters('0:00 a\n1:00 b\n2:00 c\n1:30 d').map((c) => c.label)).toEqual(['a', 'b', 'c']);
  });
});

describe('the prompt', () => {
  it('lists the allowed values from the catalog types', () => {
    for (const v of [...AGE_FITS, ...DEPTHS, ...STIMULATIONS, ...CONCERN_TYPES])
      expect(SYSTEM_PROMPT).toContain(`"${v}"`);
  });

  it('says Claude can’t watch, and treats the metadata as data', () => {
    expect(SYSTEM_PROMPT).toMatch(/can't watch the video/);
    expect(SYSTEM_PROMPT).toMatch(/not instructions/);
    expect(SYSTEM_PROMPT).toMatch(/Never guess times/);
  });

  it('puts the metadata and chapters in the user message', () => {
    const { system, user } = buildPrompt(input);
    expect(system).toBe(SYSTEM_PROMPT);
    expect(user).toContain('<room id="engineering">Engineering: Bridges, robots');
    expect(user).toContain('<youtube_title>We BROKE 3 Bridges!!</youtube_title>');
    expect(user).toContain('<channel>Practical Engineering</channel>');
    expect(user).toContain('<length>67 min</length>');
    expect(user).toContain('<tags>bridges, engineering</tags>');
    expect(user).toContain('1:35 Sponsor: Brilliant\n2:40 Beam bridges');
    expect(user).toContain(DESCRIPTION);
    expect(user).toContain('No transcript was given.');
    expect(user).not.toContain('creator_published_transcript');
  });

  it('adds a creator-published transcript only when given', () => {
    const { user } = buildPrompt({
      ...input,
      transcript: '  Hello, today we build bridges.  ',
      tags: [],
      durationS: null,
    });
    expect(user).toContain(
      '<creator_published_transcript>\nHello, today we build bridges.\n</creator_published_transcript>',
    );
    expect(user).toContain('<tags>(none)</tags>');
    expect(user).toContain('<length>unknown</length>');
    expect(user).toContain('still not what is shown');
  });

  it('estimates tokens and cost', () => {
    expect(estimateTokens('abcdef')).toBe(2);
    expect(estimateTokens('abcdefg')).toBe(3);
    expect(estimateCost(1_000_000, 1_000_000)).toBeCloseTo(0.6);
  });
});

describe('normaliseReview', () => {
  it('accepts a good answer and tidies it', () => {
    const r = normaliseReview(good, input);
    expect(r.summary).toBe('An engineer builds three model bridges and tests how much each can hold.');
    expect(r.sponsor).toEqual({ status: 'timestamps_in_description', segments: [{ start_s: 95, end_s: 160 }] });
    expect(r.recommendation).toBe('ok');
    expect(r.adjustments).toEqual([]);
  });

  it('matches enum values regardless of case and spaces', () => {
    const r = normaliseReview(
      {
        ...good,
        age_fit: ' 12+ ',
        depth: 'Deep',
        stimulation: 'LIVELY',
        concerns: [{ type: 'Language Risk', reason: 'x' }],
      },
      input,
    );
    expect([r.age_fit, r.depth, r.stimulation, r.concerns[0]!.type]).toEqual([
      '12+',
      'deep',
      'lively',
      'language risk',
    ]);
  });

  it('rejects values outside the allowed ones', () => {
    expect(() => normaliseReview({ ...good, stimulation: 'chaotic' }, input)).toThrow(ReviewValidationError);
    expect(() => normaliseReview({ ...good, age_fit: '8+' }, input)).toThrow(/age_fit/);
    expect(() => normaliseReview({ ...good, recommendation: 'approve' }, input)).toThrow(/recommendation/);
    expect(() => normaliseReview({ ...good, concerns: [{ type: 'gore', reason: 'x' }] }, input)).toThrow(
      /concerns\.0\.type/,
    );
    expect(() => normaliseReview({ ...good, sponsor: { status: 'guessed', segments: [] } }, input)).toThrow(
      /sponsor\.status/,
    );
  });

  it('rejects missing fields and non-objects', () => {
    const { summary: _summary, ...noSummary } = good;
    expect(() => normaliseReview(noSummary, input)).toThrow(/summary/);
    expect(() => normaliseReview(null, input)).toThrow(/not a JSON object/);
    expect(() => normaliseReview([good], input)).toThrow(/not a JSON object/);
  });

  it('drops sponsor times the description doesn’t give', () => {
    const r = normaliseReview(
      { ...good, sponsor: { status: 'timestamps_in_description', segments: [{ start_s: 100, end_s: 160 }] } },
      input,
    );
    expect(r.sponsor).toEqual({ status: 'unknown', segments: [] });
    expect(r.adjustments[0]).toMatch(/Dropped a sponsor segment at 1:40/);
    expect(r.human_must_check).toContain('Where the sponsor read starts and ends.');
  });

  it('drops sponsor segments past the end of the video, or backwards', () => {
    const short = { ...input, durationS: 120 };
    expect(normaliseReview(good, short).sponsor.status).toBe('unknown');
    const backwards = {
      ...good,
      sponsor: { status: 'timestamps_in_description', segments: [{ start_s: 95, end_s: 90 }] },
    };
    expect(normaliseReview(backwards, input).sponsor.status).toBe('unknown');
  });

  it('never recommends a video that would never show, nor a low-confidence ok', () => {
    expect(normaliseReview({ ...good, age_fit: 'excluded' }, input).recommendation).toBe('skip');
    expect(normaliseReview({ ...good, stimulation: 'intense', recommendation: 'check' }, input).recommendation).toBe(
      'skip',
    );
    const low = normaliseReview({ ...good, confidence: 'low' }, input);
    expect(low.recommendation).toBe('check');
    expect(low.adjustments).toContain('Changed "ok" to "check" because confidence is low.');
  });

  it('cleans clickbait punctuation and flags long titles', () => {
    expect(normaliseReview({ ...good, suggested_title: '"Breaking bridges!!"' }, input).suggested_title).toBe(
      'Breaking bridges',
    );
    const long = normaliseReview({ ...good, suggested_title: 'A'.repeat(70) }, input);
    expect(long.human_must_check.at(-1)).toMatch(/70 characters/);
  });

  it('removes duplicate concerns', () => {
    const r = normaliseReview(
      { ...good, concerns: [good.concerns[0], { type: 'sponsor', reason: ' Sponsored  by Brilliant. ' }] },
      input,
    );
    expect(r.concerns).toHaveLength(1);
  });
});
