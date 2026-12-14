// What goes into the app when it is built: only approved videos, and no review-only fields.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { REVIEW_ONLY_FIELDS, shippedCatalog, type CatalogFiles } from './shipped-catalog';
import type { RoomsFile } from './types';

const roomsFile: RoomsFile = {
  rooms: [
    {
      id: 'space',
      name: 'Space',
      blurb: 'Stars and planets',
      challenges: ['Find the moon tonight'],
      ageBands: ['10-11', '12-14'],
      onByDefault: true,
      icon: { path: 'M1 1', tint: '#fff' },
    },
  ],
  games: [{ id: 'minecraft', name: 'Minecraft', defaultOn: true }],
};

const channel = (over: Record<string, unknown> = {}) => ({
  $schema: '../schema/channel.schema.json',
  id: 'yt:c',
  source: 'youtube',
  name: 'A channel',
  rooms: ['space'],
  age_band: '10-11',
  trust_tier: 'trusted',
  review_notes: 'Watched ten videos.',
  last_reviewed: '2026-12-01',
  ...over,
});

const video = (over: Record<string, unknown> = {}) => ({
  id: 'yt:aaaaaaaaaaa',
  type: 'video',
  source: 'youtube',
  channel: 'yt:c',
  title: 'A video',
  summary: 'A calm video.',
  duration_s: 600,
  rooms: ['space'],
  age_fit: '10+',
  depth: 'curious',
  stimulation: 'calm',
  sponsor_segments: [{ start_s: 10, end_s: 40 }],
  made_for_kids: false,
  decision: 'approved',
  decided_by: ['someone'],
  decided_at: '2026-12-01',
  reviews: ['2026-12-transcript'],
  review_notes: 'Private note.',
  ...over,
});

const files = (videos: Record<string, unknown>[], channels: Record<string, unknown>[] = [channel()]): CatalogFiles => ({
  rooms: roomsFile,
  channels,
  videoFiles: [{ $schema: '../schema/videos.schema.json', room: 'space', videos }],
});

const shippedIds = (videos: Record<string, unknown>[], channels?: Record<string, unknown>[]) =>
  shippedCatalog(files(videos, channels)).videos.map((v) => v.id);

describe('shippedCatalog', () => {
  it('keeps approved videos', () => {
    expect(shippedIds([video({ id: 'yt:approved000' })])).toEqual(['yt:approved000']);
  });

  it('drops rejected videos', () => {
    expect(shippedIds([video({ id: 'yt:rejected000', decision: 'rejected' })])).toEqual([]);
  });

  it('drops pending videos and videos with no decision', () => {
    const noDecision = video({ id: 'yt:nodecision0' });
    delete (noDecision as Record<string, unknown>).decision;
    expect(shippedIds([video({ id: 'yt:pending0000', decision: 'pending' }), noDecision])).toEqual([]);
  });

  it('drops anything whose decision is not exactly "approved"', () => {
    const odd = ['Approved', 'approved ', true, 1, null].map((decision, i) => video({ id: `yt:odd${i}`, decision }));
    expect(shippedIds(odd)).toEqual([]);
  });

  it('keeps videos from every room file, in file order', () => {
    const shipped = shippedCatalog({
      rooms: roomsFile,
      channels: [],
      videoFiles: [
        { room: 'a', videos: [video({ id: 'yt:a1' }), video({ id: 'yt:a2', decision: 'pending' })] },
        { room: 'b', videos: [video({ id: 'yt:b1' })] },
      ],
    });
    expect(shipped.videos.map((v) => v.id)).toEqual(['yt:a1', 'yt:b1']);
  });

  // Channels have no decision, only a trust tier, and the build does not look at it: an approved
  // video ships whatever its channel's tier, and even if its channel has no file. videosForRoom
  // (catalog.ts) is what keeps videos of removed or unknown channels off kids' screens.
  it('ships approved videos whatever their channel, and ships every channel', () => {
    const channels = [
      channel({ id: 'yt:trusted' }),
      channel({ id: 'yt:probation', trust_tier: 'probation' }),
      channel({ id: 'yt:removed', trust_tier: 'removed' }),
    ];
    const videos = [
      video({ id: 'yt:v-trusted', channel: 'yt:trusted' }),
      video({ id: 'yt:v-probation', channel: 'yt:probation' }),
      video({ id: 'yt:v-removed', channel: 'yt:removed' }),
      video({ id: 'yt:v-unknown', channel: 'yt:no-such-channel' }),
    ];
    const shipped = shippedCatalog(files(videos, channels));
    expect(shipped.videos.map((v) => v.id)).toEqual(['yt:v-trusted', 'yt:v-probation', 'yt:v-removed', 'yt:v-unknown']);
    expect(shipped.channels.map((c) => [c.id, c.trust_tier])).toEqual([
      ['yt:trusted', 'trusted'],
      ['yt:probation', 'probation'],
      ['yt:removed', 'removed'],
    ]);
  });

  it('takes every review-only field out of every channel and video', () => {
    const shipped = shippedCatalog(files([video()], [channel()]));
    expect(shipped.videos).toHaveLength(1);
    expect(shipped.channels).toHaveLength(1);
    for (const entry of [...shipped.channels, ...shipped.videos]) {
      for (const field of REVIEW_ONLY_FIELDS) expect(entry).not.toHaveProperty(field);
    }
  });

  it('passes every other field through unchanged', () => {
    const extras = {
      game: 'minecraft',
      parts: [{ title: 'One', start_s: 0, end_s: 300 }],
      supplies: ['pencil'],
      difficulty: 'easy',
      sample: true,
    };
    const shipped = shippedCatalog(files([video(extras)], [channel({ sample: true })]));
    const keep = (entry: Record<string, unknown>) =>
      Object.fromEntries(Object.entries(entry).filter(([key]) => !REVIEW_ONLY_FIELDS.includes(key)));
    expect(shipped.videos).toEqual([keep(video(extras))]);
    expect(shipped.channels).toEqual([keep(channel({ sample: true }))]);
  });

  it('ships the rooms and games from rooms.json as they are, and nothing else from the files', () => {
    const shipped = shippedCatalog(files([video()]));
    expect(Object.keys(shipped)).toEqual(['rooms', 'games', 'channels', 'videos']);
    expect(shipped.rooms).toEqual(roomsFile.rooms);
    expect(shipped.games).toEqual(roomsFile.games);
  });

  it('does not change the files it is given', () => {
    const given = files([video(), video({ decision: 'pending' })]);
    const before = structuredClone(given);
    shippedCatalog(given);
    expect(given).toEqual(before);
  });
});

// Every field the catalog schemas allow is either sent to tablets or review-only. A field added to
// a schema fails this test until someone puts it in one list or the other, so a new reviewers'
// field can't reach tablets by being forgotten. (The schemas don't allow fields they don't list.)
describe('catalog schema fields', () => {
  type Schema = { properties: Record<string, unknown>; additionalProperties?: boolean };
  const readSchema = (name: string) =>
    JSON.parse(readFileSync(new URL(`../../../catalog/schema/${name}`, import.meta.url), 'utf8')) as Schema & {
      $defs?: Record<string, Schema>;
      properties: Record<string, { items?: Schema }>;
    };
  const fields = (schema: Schema) => {
    expect(schema.additionalProperties).toBe(false);
    return Object.keys(schema.properties).sort();
  };
  const reviewOnlyOr = (shipped: string[], all: string[]) =>
    [...shipped, ...REVIEW_ONLY_FIELDS.filter((f) => all.includes(f))].sort();

  it('sorts every channel field', () => {
    const shipped = ['id', 'source', 'name', 'rooms', 'age_band', 'trust_tier', 'sample'];
    const all = fields(readSchema('channel.schema.json'));
    expect(all).toEqual(reviewOnlyOr(shipped, all));
  });

  it('sorts every video field', () => {
    const shipped = [
      'id',
      'type',
      'source',
      'channel',
      'title',
      'summary',
      'duration_s',
      'rooms',
      'age_fit',
      'depth',
      'stimulation',
      'sponsor_segments',
      'made_for_kids',
      'decision',
      'game',
      'parts',
      'supplies',
      'difficulty',
      'sample',
    ];
    const video = readSchema('videos.schema.json').$defs?.video;
    if (!video) throw new Error('videos.schema.json has no video definition');
    const all = fields(video);
    expect(all).toEqual(reviewOnlyOr(shipped, all));
  });

  // Rooms and games ship whole, with nothing taken out, so every field of theirs is sent to tablets.
  it('sorts every room and game field', () => {
    const rooms = readSchema('rooms.schema.json');
    const shipped: Record<string, string[]> = {
      rooms: [
        'id',
        'name',
        'blurb',
        'challenges',
        'ageBands',
        'onByDefault',
        'minItemsToShow',
        'icon',
        'gamesRoom',
        'followAlong',
      ],
      games: ['id', 'name', 'defaultOn'],
    };
    for (const [list, keep] of Object.entries(shipped)) {
      const item = rooms.properties[list]?.items;
      if (!item) throw new Error(`rooms.schema.json has no ${list} items`);
      expect(fields(item)).toEqual([...keep].sort());
    }
  });
});
