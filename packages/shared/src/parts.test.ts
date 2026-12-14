import { describe, expect, it } from 'vitest';
import { checkParts, PART_MAX_S, PART_MIN_S, partItemId, playItems, playRange, splitItemId } from './parts';
import { LIMITS } from './settings';
import { youtubeId } from './catalog';
import type { VideoEntry } from './types';

const video = (over: Partial<VideoEntry> = {}): VideoEntry => ({
  id: 'yt:abcdefghijk',
  type: 'video',
  source: 'youtube',
  channel: 'yt:UC',
  title: 'Planet of the seas',
  summary: 's',
  duration_s: 2700,
  rooms: ['animals'],
  age_fit: '10+',
  depth: 'curious',
  stimulation: 'calm',
  sponsor_segments: [],
  made_for_kids: false,
  decision: 'approved',
  decided_by: ['r'],
  decided_at: '2026-12-11',
  ...over,
});
const three = [
  { title: 'Open ocean', start_s: 0, end_s: 900 },
  { title: 'Coral reefs', start_s: 900, end_s: 1800 },
  { title: 'The deep', start_s: 1800, end_s: 2700 },
];

describe('part limits', () => {
  it('are 3 minutes and the shortest session a parent can pick', () => {
    expect(PART_MIN_S).toBe(180);
    expect(PART_MAX_S).toBe(Math.min(...LIMITS.maxSessionMinutes) * 60);
  });
});

describe('checking parts', () => {
  it('accepts parts that follow on from each other and cover the video', () => {
    expect(checkParts(three, 2700)).toEqual([]);
  });

  it('catches overlaps, gaps and parts out of order', () => {
    expect(
      checkParts(
        [
          { title: 'a', start_s: 0, end_s: 1000 },
          { title: 'b', start_s: 900, end_s: 2700 },
        ],
        2700,
      ).join('\n'),
    ).toMatch(/part 2 starts at 900 s, before the part before it ends/);
    expect(
      checkParts(
        [
          { title: 'a', start_s: 0, end_s: 900 },
          { title: 'b', start_s: 1000, end_s: 2700 },
        ],
        2700,
      ).join('\n'),
    ).toMatch(/leaving a gap/);
    expect(checkParts([three[1]!, three[0]!, three[2]!], 2700).length).toBeGreaterThan(0);
  });

  it('needs the parts to start at 0:00 and end at the end of the video', () => {
    expect(
      checkParts(
        [
          { title: 'a', start_s: 60, end_s: 900 },
          { title: 'b', start_s: 900, end_s: 2700 },
        ],
        2700,
      ).join('\n'),
    ).toMatch(/part 1 starts at 60 s, leaving a gap after 0 s/);
    expect(checkParts(three, 2760).join('\n')).toMatch(/must cover the whole video/);
  });

  it('keeps every part between 3 and 30 minutes', () => {
    expect(
      checkParts(
        [
          { title: 'a', start_s: 0, end_s: 179 },
          { title: 'b', start_s: 179, end_s: 1500 },
        ],
        1500,
      ).join('\n'),
    ).toMatch(/part 1 is 179 s long; parts must be at least 180 s/);
    expect(
      checkParts(
        [
          { title: 'a', start_s: 0, end_s: 1801 },
          { title: 'b', start_s: 1801, end_s: 2700 },
        ],
        2700,
      ).join('\n'),
    ).toMatch(/part 1 is 1801 s long; parts must be at most 1800 s/);
    expect(
      checkParts(
        [
          { title: 'a', start_s: 0, end_s: 1800 },
          { title: 'b', start_s: 1800, end_s: 1980 },
        ],
        1980,
      ),
    ).toEqual([]);
  });

  it('catches a part that ends before it starts', () => {
    expect(
      checkParts(
        [
          { title: 'a', start_s: 0, end_s: 900 },
          { title: 'b', start_s: 900, end_s: 800 },
        ],
        800,
      ).join('\n'),
    ).toMatch(/part 2 ends before it starts/);
  });

  it('needs at least two parts', () => {
    expect(checkParts([{ title: 'a', start_s: 0, end_s: 900 }], 900).join('\n')).toMatch(/at least 2/);
  });
});

describe('part ids', () => {
  it('add the part number after a #', () => {
    expect(partItemId('yt:abcdefghijk', 2)).toBe('yt:abcdefghijk#2');
    expect(splitItemId('yt:abcdefghijk#2')).toEqual({ videoId: 'yt:abcdefghijk', part: 2 });
    expect(splitItemId('yt:abcdefghijk')).toEqual({ videoId: 'yt:abcdefghijk' });
  });

  it("give the video's own YouTube id for the player and stills", () => {
    expect(youtubeId('yt:abcdefghijk#3')).toBe('abcdefghijk');
    expect(youtubeId('yt:abcdefghijk')).toBe('abcdefghijk');
  });
});

describe('pickable items', () => {
  it('are the video itself when it has no parts', () => {
    const v = video({ duration_s: 600 });
    expect(playItems(v)).toEqual([v]);
    expect(playRange(v)).toEqual({ start: 0, end: 600 });
  });

  it('are one per part, each with its own id, title and length', () => {
    const items = playItems(video({ parts: three }));
    expect(items.map((i) => i.id)).toEqual(['yt:abcdefghijk#1', 'yt:abcdefghijk#2', 'yt:abcdefghijk#3']);
    expect(items[1]!.title).toBe('Planet of the seas, part 2 of 3');
    expect(items[1]!.duration_s).toBe(900);
    expect(items[1]!.part).toEqual({ number: 2, count: 3, title: 'Coral reefs', start_s: 900, end_s: 1800 });
    expect(playRange(items[1]!)).toEqual({ start: 900, end: 1800 });
    // The part list itself isn't carried along on each part.
    expect('parts' in items[1]!).toBe(false);
  });
});
