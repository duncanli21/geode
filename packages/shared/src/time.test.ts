import { describe, expect, it } from 'vitest';
import { dayNumber, formatPosition, localDay, minutesOf } from './time';

describe('localDay', () => {
  it('uses the device calendar, padding months and days', () => {
    expect(localDay(new Date(2026, 0, 5, 9))).toBe('2026-01-05');
    expect(localDay(new Date(2026, 11, 31, 23, 59))).toBe('2026-12-31');
  });
  it('changes at local midnight, not before', () => {
    expect(localDay(new Date(2026, 11, 10, 23, 59, 59))).toBe('2026-12-10');
    expect(localDay(new Date(2026, 11, 11, 0, 0, 0))).toBe('2026-12-11');
  });
});

describe('dayNumber', () => {
  it('counts days since 1 January 1970', () => {
    expect(dayNumber('1970-01-01')).toBe(0);
    expect(dayNumber('1970-01-02')).toBe(1);
    expect(dayNumber('2026-12-10')).toBe(20_797);
  });
  it('goes up by exactly one a day, across months, years and leap days', () => {
    expect(dayNumber('2026-12-11') - dayNumber('2026-12-10')).toBe(1);
    expect(dayNumber('2027-01-01') - dayNumber('2026-12-31')).toBe(1);
    expect(dayNumber('2028-03-01') - dayNumber('2028-02-28')).toBe(2);
    // Days when clocks change for summer time are still one day apart.
    expect(dayNumber('2026-03-09') - dayNumber('2026-03-08')).toBe(1);
    expect(dayNumber('2026-10-26') - dayNumber('2026-10-25')).toBe(1);
  });
  it('is the same all local day: early morning and late evening give the same number', () => {
    const morning = new Date(2026, 11, 10, 0, 5);
    const night = new Date(2026, 11, 10, 23, 55);
    expect(dayNumber(localDay(morning))).toBe(dayNumber(localDay(night)));
    expect(dayNumber(localDay(new Date(2026, 11, 11, 0, 5)))).toBe(dayNumber(localDay(night)) + 1);
  });
  it('gives 0 for text that is not a day instead of a broken number', () => {
    expect(dayNumber('')).toBe(0);
    expect(dayNumber('yesterday')).toBe(0);
    expect(dayNumber('2026-1-5')).toBe(0);
  });
});

describe('minutesOf', () => {
  it('rounds to whole minutes and never shows less than 1', () => {
    expect(minutesOf(0)).toBe(1);
    expect(minutesOf(29)).toBe(1);
    expect(minutesOf(90)).toBe(2);
    expect(minutesOf(600)).toBe(10);
  });
});

describe('formatPosition', () => {
  it('writes a place in a video like YouTube does', () => {
    expect(formatPosition(0)).toBe('0:00');
    expect(formatPosition(905)).toBe('15:05');
    expect(formatPosition(3723)).toBe('1:02:03');
  });
});
