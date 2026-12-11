import { describe, expect, it } from 'vitest';
import { checkCatalogLinks, type LoadedCatalog } from './catalog-checks';

const good = (): LoadedCatalog => ({
  rooms: { rooms: [{ id: 'space', name: 'Space', blurb: 'b', challenges: ['c'], ageBands: ['10-11'], onByDefault: true, icon: { path: '', tint: '#FFFFFF' } }], games: [] },
  channels: [{ file: 'c.json', data: { id: 'yt:UCaaaaaaaaaaaaaaaaaaaaaa', source: 'youtube', name: 'C', rooms: ['space'], age_band: '10-11', trust_tier: 'trusted', review_notes: '', last_reviewed: '2026-12-10' } }],
  videoFiles: [{
    file: 'space.json', name: 'space', data: { room: 'space', videos: [{
      id: 'yt:abcdefghijk', type: 'video', source: 'youtube', channel: 'yt:UCaaaaaaaaaaaaaaaaaaaaaa', title: 't', summary: 's', duration_s: 600,
      rooms: ['space'], age_fit: '10+', depth: 'intro', stimulation: 'calm', sponsor_segments: [{ start_s: 10, end_s: 20 }],
      made_for_kids: false, decision: 'approved', decided_by: ['r'], decided_at: '2026-12-10',
    }] },
  }],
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
});
