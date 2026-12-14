import { describe, expect, it } from 'vitest';
import { checkCatalogLinks, type LoadedCatalog } from './catalog-checks';

const good = (): LoadedCatalog => ({
  rooms: {
    rooms: [
      {
        id: 'space',
        name: 'Space',
        blurb: 'b',
        challenges: ['c'],
        ageBands: ['10-11'],
        onByDefault: true,
        icon: { path: '', tint: '#FFFFFF' },
      },
    ],
    games: [],
  },
  channels: [
    {
      file: 'c.json',
      data: {
        id: 'yt:UCaaaaaaaaaaaaaaaaaaaaaa',
        source: 'youtube',
        name: 'C',
        rooms: ['space'],
        age_band: '10-11',
        trust_tier: 'trusted',
        review_notes: '',
        last_reviewed: '2026-12-10',
      },
    },
  ],
  videoFiles: [
    {
      file: 'space.json',
      name: 'space',
      data: {
        room: 'space',
        videos: [
          {
            id: 'yt:abcdefghijk',
            type: 'video',
            source: 'youtube',
            channel: 'yt:UCaaaaaaaaaaaaaaaaaaaaaa',
            title: 't',
            summary: 's',
            duration_s: 600,
            rooms: ['space'],
            age_fit: '10+',
            depth: 'intro',
            stimulation: 'calm',
            sponsor_segments: [{ start_s: 10, end_s: 20 }],
            made_for_kids: false,
            decision: 'approved',
            decided_by: ['r'],
            decided_at: '2026-12-10',
          },
        ],
      },
    },
  ],
});

describe('catalog link checks', () => {
  it('accepts a consistent catalog', () => {
    expect(checkCatalogLinks(good())).toEqual([]);
  });
  it('catches a missing channel, a bad room and a broken sponsor segment', () => {
    const c = good();
    const v = c.videoFiles[0]!.data.videos[0]!;
    v.channel = 'yt:UCbbbbbbbbbbbbbbbbbbbbbb';
    v.rooms = ['space', 'oceans'];
    v.sponsor_segments = [{ start_s: 30, end_s: 20 }];
    const problems = checkCatalogLinks(c);
    expect(problems.join('\n')).toMatch(/has no file/);
    expect(problems.join('\n')).toMatch(/unknown room "oceans"/);
    expect(problems.join('\n')).toMatch(/ends before it starts/);
  });
  it('requires samples to be clearly marked', () => {
    const c = good();
    c.videoFiles[0]!.data.videos[0]!.id = 'yt:SAMPLE-space-1';
    expect(checkCatalogLinks(c)).toHaveLength(1);
  });
  it('refuses approved videos that still have TODO text, but allows pending ones', () => {
    const c = good();
    const v = c.videoFiles[0]!.data.videos[0]!;
    v.summary = 'TODO: one plain sentence';
    expect(checkCatalogLinks(c).join('\n')).toMatch(/still says TODO/);
    v.decision = 'pending';
    expect(checkCatalogLinks(c)).toEqual([]);
  });
  it('checks parts: in order, covering the video, each 3 to 30 minutes', () => {
    const c = good();
    const v = c.videoFiles[0]!.data.videos[0]!;
    v.duration_s = 2700;
    v.sponsor_segments = [];
    v.parts = [
      { title: 'a', start_s: 0, end_s: 900 },
      { title: 'b', start_s: 900, end_s: 2700 },
    ];
    expect(checkCatalogLinks(c)).toEqual([]);
    v.parts = [
      { title: 'a', start_s: 0, end_s: 900 },
      { title: 'b', start_s: 800, end_s: 2600 },
    ];
    const problems = checkCatalogLinks(c).join('\n');
    expect(problems).toMatch(/yt:abcdefghijk\): part 2 starts at 800 s/);
    expect(problems).toMatch(/must cover the whole video/);
  });
  it('refuses approved videos whose review notes still say TODO', () => {
    const c = good();
    const v = c.videoFiles[0]!.data.videos[0]!;
    v.review_notes = 'TODO: check the part breaks';
    expect(checkCatalogLinks(c).join('\n')).toMatch(/review_notes still say TODO/);
    v.review_notes = 'Breaks checked while watching.';
    expect(checkCatalogLinks(c)).toEqual([]);
  });
  it('needs supplies on every video in a follow-along room', () => {
    const c = good();
    c.rooms!.rooms[0]!.followAlong = true;
    const v = c.videoFiles[0]!.data.videos[0]!;
    expect(checkCatalogLinks(c).join('\n')).toMatch(/follow-along room "space", so it needs "supplies"/);
    v.supplies = ['pencil', 'paper'];
    expect(checkCatalogLinks(c)).toEqual([]);
    // A rejected video never shows, so it doesn't need them.
    delete v.supplies;
    v.decision = 'rejected';
    expect(checkCatalogLinks(c)).toEqual([]);
  });
});
