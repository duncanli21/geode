import { describe, expect, it } from 'vitest';
import { cleanHistory, HISTORY_LIMIT, recordWatch, unwatchedFirst, watchedIds, watchedShelf, type WatchRecord } from './history';

const at = (ms: number) => new Date(ms);
const v = (id: string) => ({ id });

describe('watch history', () => {
  it('records the newest watch first', () => {
    let h: WatchRecord[] = [];
    h = recordWatch(h, 'a', at(1000));
    h = recordWatch(h, 'b', at(2000));
    expect(h).toEqual([{ id: 'b', at: 2000 }, { id: 'a', at: 1000 }]);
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
    expect(cleanHistory([{ id: 'a', at: 1 }, { id: 2, at: 3 }, null, { id: 'b' }, { id: 'c', at: 5, extra: true }]))
      .toEqual([{ id: 'c', at: 5 }, { id: 'a', at: 1 }]);
  });

  it('puts unwatched videos first and keeps each group in order', () => {
    const list = [v('a'), v('b'), v('c'), v('d')];
    expect(unwatchedFirst(list, watchedIds([{ id: 'a', at: 1 }, { id: 'c', at: 2 }])).map((x) => x.id)).toEqual(['b', 'd', 'a', 'c']);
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
