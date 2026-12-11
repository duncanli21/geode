import { describe, expect, it } from 'vitest';
import {
  channelFileName,
  checkVideo,
  draftEntry,
  parseIsoDuration,
  parseYouTubeLink,
  shortTitle,
  type ApiVideo,
} from './youtube-check';

const ok: ApiVideo = {
  id: 'abcdefghijk',
  snippet: { title: 'How bridges hold up', channelId: 'UC' + 'x'.repeat(22), liveBroadcastContent: 'none' },
  contentDetails: { duration: 'PT12M5S' },
  status: { privacyStatus: 'public', embeddable: true, madeForKids: false },
};
const link = { id: 'abcdefghijk', shortsLink: false };

describe('parseYouTubeLink', () => {
  it.each([
    ['https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=10s', 'dQw4w9WgXcQ'],
    ['youtube.com/watch?v=dQw4w9WgXcQ', 'dQw4w9WgXcQ'],
    ['https://m.youtube.com/watch?v=dQw4w9WgXcQ', 'dQw4w9WgXcQ'],
    ['https://youtu.be/dQw4w9WgXcQ?si=abc', 'dQw4w9WgXcQ'],
    ['https://www.youtube.com/embed/dQw4w9WgXcQ', 'dQw4w9WgXcQ'],
    ['https://www.youtube.com/live/dQw4w9WgXcQ', 'dQw4w9WgXcQ'],
    ['dQw4w9WgXcQ', 'dQw4w9WgXcQ'],
  ])('reads %s', (input, id) => {
    expect(parseYouTubeLink(input)).toEqual({ id, shortsLink: false });
  });

  it('marks Shorts links', () => {
    expect(parseYouTubeLink('https://youtube.com/shorts/dQw4w9WgXcQ')).toEqual({ id: 'dQw4w9WgXcQ', shortsLink: true });
  });

  it.each(['https://example.com/watch?v=dQw4w9WgXcQ', 'https://youtube.com/watch?v=short', 'not a link', ''])(
    'rejects %s',
    (input) => expect(parseYouTubeLink(input)).toBeNull(),
  );
});

describe('parseIsoDuration', () => {
  it.each([
    ['PT15M33S', 933],
    ['PT1H', 3600],
    ['PT45S', 45],
    ['P1DT2H3M4S', 93784],
    ['P0D', 0],
  ])('%s is %i seconds', (iso, s) => expect(parseIsoDuration(iso)).toBe(s));

  it.each(['', 'P', 'PT', '15:33', 'PT1.5M'])('rejects %s', (iso) => expect(parseIsoDuration(iso)).toBeNull());
});

describe('checkVideo', () => {
  it('passes a normal public, embeddable video', () => {
    expect(checkVideo(ok, link)).toEqual({ blockers: [], warnings: [], durationS: 725 });
  });

  it('blocks Shorts, short videos, livestreams, private, unembeddable and age-restricted videos', () => {
    const bad: ApiVideo = {
      ...ok,
      snippet: { ...ok.snippet, liveBroadcastContent: 'live' },
      contentDetails: { duration: 'PT58S', contentRating: { ytRating: 'ytAgeRestricted' } },
      status: { privacyStatus: 'unlisted', embeddable: false },
    };
    const r = checkVideo(bad, { ...link, shortsLink: true });
    expect(r.blockers).toHaveLength(6);
  });

  it('warns about livestream replays, long titles, region limits and missing Made for Kids', () => {
    const v: ApiVideo = {
      ...ok,
      snippet: { ...ok.snippet, title: 'x '.repeat(40) },
      contentDetails: { duration: 'PT20M', regionRestriction: { blocked: ['DE'] } },
      status: { privacyStatus: 'public', embeddable: true },
      liveStreamingDetails: {},
    };
    const r = checkVideo(v, link);
    expect(r.blockers).toEqual([]);
    expect(r.warnings).toHaveLength(4);
  });
});

describe('drafts', () => {
  it('makes a pending entry that never shows until a person approves it', () => {
    const e = draftEntry(ok, checkVideo(ok, link), 'engineering', '2026-12-11');
    expect(e).toMatchObject({
      id: 'yt:abcdefghijk',
      channel: 'yt:UC' + 'x'.repeat(22),
      duration_s: 725,
      rooms: ['engineering'],
      decision: 'pending',
      made_for_kids: false,
    });
    expect(e.sample).toBeUndefined();
  });

  it('cuts long titles at a word', () => {
    const t = shortTitle('The Incredible Engineering Behind the Tallest Bridge in the Whole Entire World');
    expect(t.length).toBeLessThanOrEqual(60);
    expect(t).toBe('The Incredible Engineering Behind the Tallest Bridge in the');
  });

  it('names channel files safely', () => {
    expect(channelFileName('Practical Engineering!', 'UCabc')).toBe('practical-engineering.json');
    expect(channelFileName('日本', 'UCabc')).toBe('ucabc.json');
  });
});
