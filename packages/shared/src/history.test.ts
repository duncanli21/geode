import { describe, expect, it } from 'vitest';
import {
  cleanHistory,
  HISTORY_LIMIT,
  recordWatch,
  unwatchedFirst,
  watchedIds,
  watchedShelf,
  type WatchRecord,
} from './history';

const at = (ms: number) => new Date(ms);
const v = (id: string) => ({ id });

describe('watch history', () => {
  it('records the newest watch first', () => {
    let h: WatchRecord[] = [];
    h = recordWatch(h, 'a', at(1000));
    h = recordWatch(h, 'b', at(2000));
    expect(h).toEqual([
      { id: 'b', at: 2000 },
      { id: 'a', at: 1000 },
    ]);
  });

  it('keeps every watch, including repeats, for the parent list', () => {
    let h: WatchRecord[] = [];
    h = recordWatch(h, 'a', at(1));
    h = recordWatch(h, 'a', at(2));
    expect(h).toHaveLength(2);
  });

  it('drops the oldest watches past the limit', () => {
    let h: WatchRecord[] = [];
    for (let i = 0; i < HISTORY_LIMIT + 5; i++) h = recordWatch(h, `v${i}`, at(i));
    expect(h).toHaveLength(HISTORY_LIMIT);
    expect(h[0]!.id).toBe(`v${HISTORY_LIMIT + 4}`);
  });

  it('cleans broken storage', () => {
    expect(cleanHistory(undefined)).toEqual([]);
    expect(cleanHistory('nope')).toEqual([]);
    expect(
      cleanHistory([{ id: 'a', at: 1 }, { id: 2, at: 3 }, null, { id: 'b' }, { id: 'c', at: 5, extra: true }]),
    ).toEqual([
      { id: 'c', at: 5 },
      { id: 'a', at: 1 },
    ]);
  });

  it('puts unwatched videos first and keeps each group in order', () => {
    const list = [v('a'), v('b'), v('c'), v('d')];
    expect(
      unwatchedFirst(
        list,
        watchedIds([
          { id: 'a', at: 1 },
          { id: 'c', at: 2 },
        ]),
      ).map((x) => x.id),
    ).toEqual(['b', 'd', 'a', 'c']);
  });

  it('lists each watched video once on the shelf, most recent first, only if still allowed', () => {
    const h: WatchRecord[] = [
      { id: 'b', at: 5 },
      { id: 'gone', at: 4 },
      { id: 'a', at: 3 },
      { id: 'b', at: 2 },
    ];
    expect(watchedShelf(h, [v('a'), v('b'), v('c')]).map((x) => x.id)).toEqual(['b', 'a']);
  });
});

describe('watch history with parts', () => {
  // A video in three parts, and a whole video. Part ids are the video id plus "#n".
  const parts = [v('yt:sea#1'), v('yt:sea#2'), v('yt:sea#3')];
  const allowed = [...parts, v('yt:cats')];

  it('records each part on its own', () => {
    let h: WatchRecord[] = [];
    h = recordWatch(h, 'yt:sea#2', at(1));
    expect(watchedIds(h).has('yt:sea#2')).toBe(true);
    expect(watchedIds(h).has('yt:sea#1')).toBe(false);
    expect(watchedIds(h).has('yt:sea')).toBe(false);
  });

  it('keeps part ids when cleaning storage', () => {
    expect(cleanHistory([{ id: 'yt:sea#2', at: 1 }])).toEqual([{ id: 'yt:sea#2', at: 1 }]);
  });

  it('puts unwatched parts first in a room', () => {
    expect(unwatchedFirst(allowed, watchedIds([{ id: 'yt:sea#1', at: 1 }])).map((x) => x.id)).toEqual([
      'yt:sea#2',
      'yt:sea#3',
      'yt:cats',
      'yt:sea#1',
    ]);
  });

  it("shows a partly watched video's next unwatched part first on the shelf", () => {
    const h: WatchRecord[] = [
      { id: 'yt:cats', at: 3 },
      { id: 'yt:sea#1', at: 2 },
    ];
    expect(watchedShelf(h, allowed).map((x) => x.id)).toEqual(['yt:cats', 'yt:sea#2', 'yt:sea#1']);
  });

  it('offers the part after the furthest one watched, or else the first not watched', () => {
    expect(watchedShelf([{ id: 'yt:sea#2', at: 1 }], allowed).map((x) => x.id)).toEqual(['yt:sea#3', 'yt:sea#2']);
    expect(
      watchedShelf(
        [
          { id: 'yt:sea#3', at: 2 },
          { id: 'yt:sea#2', at: 1 },
        ],
        allowed,
      ).map((x) => x.id),
    ).toEqual(['yt:sea#1', 'yt:sea#3', 'yt:sea#2']);
  });

  it('lists only watched parts once a whole video is watched', () => {
    const h: WatchRecord[] = [
      { id: 'yt:sea#3', at: 3 },
      { id: 'yt:sea#1', at: 2 },
      { id: 'yt:sea#2', at: 1 },
    ];
    expect(watchedShelf(h, allowed).map((x) => x.id)).toEqual(['yt:sea#3', 'yt:sea#1', 'yt:sea#2']);
  });

  it('never offers a part the kid may not see', () => {
    expect(watchedShelf([{ id: 'yt:sea#1', at: 1 }], [v('yt:sea#1'), v('yt:cats')]).map((x) => x.id)).toEqual([
      'yt:sea#1',
    ]);
  });
});
