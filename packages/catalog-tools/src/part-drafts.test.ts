import { describe, expect, it } from 'vitest';
import { CHAPTER_SPLIT_NOTE, draftParts, EVEN_SPLIT_NOTE, parseChapters } from './part-drafts';
import { checkParts } from '@geode/shared';

/** A description with chapters at the given minutes. */
const withChapters = (minutes: number[]) =>
  [
    'A film about the sea.',
    '',
    ...minutes.map((m, i) => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}:00 Chapter ${i + 1}`),
    '',
    'Thanks for watching!',
  ].join('\n');

describe('reading chapters', () => {
  it('reads timestamps at the start of lines', () => {
    expect(parseChapters('0:00 Intro\n2:30 - Reefs\n1:02:03 The deep')).toEqual([
      { start_s: 0, title: 'Intro' },
      { start_s: 150, title: 'Reefs' },
      { start_s: 3723, title: 'The deep' },
    ]);
  });

  it('reads timestamps at the end of lines too', () => {
    expect(parseChapters('Intro 0:00\nReefs - 2:30\nThe deep (10:00)').map((c) => c.start_s)).toEqual([0, 150, 600]);
  });

  it("follows YouTube's rules: at least three, starting at 0:00, in order, 10 seconds apart", () => {
    expect(parseChapters('0:00 a\n5:00 b')).toEqual([]);
    expect(parseChapters('0:05 a\n5:00 b\n9:00 c')).toEqual([]);
    expect(parseChapters('0:00 a\n9:00 b\n5:00 c')).toEqual([]);
    expect(parseChapters('0:00 a\n0:05 b\n5:00 c')).toEqual([]);
    expect(parseChapters('No chapters here at all.')).toEqual([]);
  });
});

describe('drafting parts', () => {
  it('leaves videos of 30 minutes or less whole', () => {
    expect(draftParts(1800, withChapters([0, 10, 20]))).toBeNull();
  });

  it('groups chapters into as few parts of 10 to 25 minutes as it can, as evenly as it can', () => {
    // 50 minutes, chapters every 5 minutes: two parts of 25 minutes.
    const d = draftParts(3000, withChapters([0, 5, 10, 15, 20, 25, 30, 35, 40, 45]))!;
    expect(d.note).toBe(CHAPTER_SPLIT_NOTE);
    expect(d.parts.map((p) => [p.start_s, p.end_s])).toEqual([
      [0, 1500],
      [1500, 3000],
    ]);
    expect(d.parts.map((p) => p.title)).toEqual(['Chapter 1', 'Chapter 6']);
    expect(checkParts(d.parts, 3000)).toEqual([]);
  });

  it('uses more parts when the chapters force it', () => {
    // 58 minutes with breaks at 12, 30 and 41. No two or three parts stay within 25 minutes each
    // (30 to 58 is 28), so it takes four: 12, 18, 11 and 17 minutes.
    const d = draftParts(58 * 60, withChapters([0, 12, 30, 41]))!;
    expect(d.parts.map((p) => p.start_s / 60)).toEqual([0, 12, 30, 41]);
    expect(d.parts.every((p) => p.end_s - p.start_s >= 600 && p.end_s - p.start_s <= 1500)).toBe(true);
    expect(checkParts(d.parts, 58 * 60)).toEqual([]);
  });

  it('splits evenly at about 15 minutes, with a TODO note, when there are no chapters', () => {
    const d = draftParts(2700, 'Just a description.')!;
    expect(d.note).toBe(EVEN_SPLIT_NOTE);
    expect(d.note).toMatch(/TODO/);
    expect(d.parts.map((p) => [p.start_s, p.end_s])).toEqual([
      [0, 900],
      [900, 1800],
      [1800, 2700],
    ]);
    expect(d.parts.map((p) => p.title)).toEqual(['Part 1', 'Part 2', 'Part 3']);
  });

  it("splits evenly when the chapters can't make parts of 10 to 25 minutes", () => {
    // One chapter break near the very start is no help.
    const d = draftParts(2400, withChapters([0, 1, 2]))!;
    expect(d.note).toBe(EVEN_SPLIT_NOTE);
    expect(checkParts(d.parts, 2400)).toEqual([]);
  });

  it('always drafts valid parts, whatever the length', () => {
    for (let s = 1801; s < 4 * 3600; s += 337) {
      const d = draftParts(s, '')!;
      expect(checkParts(d.parts, s)).toEqual([]);
    }
  });

  it('keeps part titles within 60 characters', () => {
    const long = 'A very long chapter name that goes on and on about the deep sea and its creatures';
    const d = draftParts(3000, `0:00 ${long}\n25:00 ${long}\n40:00 End`)!;
    expect(d.parts.every((p) => p.title.length <= 60)).toBe(true);
  });
});
