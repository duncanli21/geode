/**
 * Reading back what the app keeps in this browser's storage. Storage can hold anything: nothing
 * yet, a value saved by an older version, or a value broken by a crash or a bug. Every key goes
 * through a function here that turns whatever is there into a valid value, so a bad value can
 * never crash the app, unlock extra time, or lose a parent's settings.
 *
 * For each key the comment says which way it fails when the value is broken, and why. The rule:
 * when the safe answer can be worked out from what is stored, use it; when a limit is at stake
 * and it can't, the limit wins (a parent can give a session back; a kid can't take one).
 *
 * Valid values from any version come back unchanged. The keys and their shapes never change, so
 * tablets already in use keep everything.
 */
import type { AgeBand, Settings } from './types';
import {
  countIfDone,
  freshUsage,
  restoreSession,
  type ActiveSession,
  type DailyUsage,
  type SessionPhase,
} from './session';
import { MAX_DISKS, MIN_DISKS, type TowerLevel } from './hanoi';
import { cleanHistory, type WatchRecord } from './history';
import { cleanResume, type ResumeMap } from './resume';
import { SETTINGS_VERSION, upgradeSettings, type defaultSettings } from './settings';
import { localDay } from './time';

/** Personal bests: "disks:player" → fewest moves. Player "" is the kid playing alone. */
export type Bests = Record<string, number>;

/** The puzzle level a brand-new tablet starts on. */
export const FIRST_TOWER: TowerLevel = { disks: MIN_DISKS, solvedInARow: 0 };

/** Everything the app keeps in storage, one entry per storage key. */
export interface StoredData {
  /** Undefined until a parent has finished setup. */
  settings?: Settings;
  /** How many sessions were used today. */
  usage: DailyUsage;
  /** The session in progress, if there is one. */
  session?: ActiveSession;
  tower: TowerLevel;
  bests: Bests;
  /** What the kid watched, newest first. */
  history: WatchRecord[];
  /** Where the kid stopped videos partway, to pick up from next time. */
  resume: ResumeMap;
}

/** The storage keys, exactly as tablets already have them. Never rename one. */
export type StoredKey = keyof StoredData;
export const STORED_KEYS: readonly StoredKey[] = [
  'settings',
  'usage',
  'session',
  'tower',
  'bests',
  'history',
  'resume',
];

/** A brand-new tablet: nothing set up, nothing used today. The one place these defaults live. */
export function emptyData(today: string): StoredData {
  return { usage: freshUsage(today), tower: FIRST_TOWER, bests: {}, history: [], resume: {} };
}

/** Settings defaults for an age band (the starting rooms depend on the catalog, which the app knows). */
export type SettingsDefaults = (ageBand: AgeBand) => ReturnType<typeof defaultSettings>;

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
const isCount = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v) && v >= 0;
const isTime = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const isDay = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);

/**
 * settings. Saved settings without a PIN can't be used (the parent could never get back in), so
 * they count as no settings and setup runs again, as it always has. Anything else broken is
 * repaired value by value by upgradeSettings (through sanitizeSettings), keeping the PIN, and
 * settings from an older version are brought up to date. `rewrite` is true when they came from
 * another version, so the upgrade is saved and only happens once.
 */
export function loadSettings(saved: unknown, defaultsFor: SettingsDefaults): { settings?: Settings; rewrite: boolean } {
  if (!saved || typeof (saved as { pinHash?: unknown }).pinHash !== 'string') return { rewrite: false };
  const s = saved as Settings;
  const settings = upgradeSettings(s, defaultsFor(s.ageBand));
  return { settings, rewrite: s.settingsVersion !== SETTINGS_VERSION };
}

/**
 * usage. Fails closed. Nothing saved means nothing used. A count from an earlier (or any other)
 * day is a fresh day, as at midnight. But a record for today whose count can't be read, or a
 * record so broken its day can't be read, can't be trusted to say how much is left, so the day
 * counts as used up: `sessionsPerDay` sessions. A parent can give sessions back in settings.
 * Without settings (setup is about to run, with the parent there) it is a fresh day.
 * `repaired` is true when the record was broken, so the safe value gets saved.
 */
export function loadUsage(
  saved: unknown,
  today: string,
  sessionsPerDay: number | undefined,
): { usage: DailyUsage; repaired: boolean } {
  if (saved === undefined) return { usage: freshUsage(today), repaired: false };
  if (isObject(saved) && isDay(saved.day)) {
    if (saved.day !== today) return { usage: freshUsage(today), repaired: false };
    if (isCount(saved.sessions)) return { usage: saved as unknown as DailyUsage, repaired: false };
  }
  return { usage: { day: today, sessions: sessionsPerDay ?? 0 }, repaired: true };
}

const PHASES: readonly SessionPhase[] = ['playing', 'paused', 'done'];

/**
 * A saved session, checked field by field. Gives back the session itself when it is fine, a
 * repaired copy when only an optional field is broken, or undefined when it can't be used.
 * Broken optional fields are dropped in the stricter direction: no stored limit means the
 * parent's limit (never longer than a long watch), and broken paused time keeps nothing off the clock.
 */
export function cleanSession(saved: unknown): ActiveSession | undefined {
  if (!isObject(saved)) return undefined;
  const s = saved;
  const ids = s.videoIds;
  const usable =
    typeof s.roomId === 'string' &&
    Array.isArray(ids) &&
    ids.length > 0 &&
    ids.every((id) => typeof id === 'string') &&
    isCount(s.index) &&
    s.index < ids.length &&
    PHASES.includes(s.phase as SessionPhase) &&
    isTime(s.startedAt) &&
    isDay(s.day) &&
    typeof s.puzzleUsedThisPause === 'boolean' &&
    typeof s.counted === 'boolean';
  if (!usable) return undefined;
  const badMax = s.maxMinutes !== undefined && !(isTime(s.maxMinutes) && s.maxMinutes > 0);
  const badPaused = s.videoPausedMs !== undefined && !(isTime(s.videoPausedMs) && s.videoPausedMs >= 0);
  const badPausedAt = s.videoPausedAt !== undefined && !isTime(s.videoPausedAt);
  if (!badMax && !badPaused && !badPausedAt) return saved as unknown as ActiveSession;
  const fixed = { ...s };
  if (badMax) delete fixed.maxMinutes;
  if (badPaused) delete fixed.videoPausedMs;
  if (badPausedAt) delete fixed.videoPausedAt;
  return fixed as unknown as ActiveSession;
}

/**
 * session. A usable session from today carries on, unless it already finished and was counted
 * (restoreSession, unchanged). A session that can't carry on is deleted from storage.
 *
 * Fails closed on counting: a session that started but wasn't counted is counted now rather
 * than lost, since dropping it uncounted would hand back a session. That covers a broken session
 * record whose day is today or can't be read and which doesn't say it was counted, and a
 * finished, uncounted session (the app never saves one: a session is counted in the same save
 * that finishes it). A broken record from another day is just dropped, as an old session always is.
 * When `dayUsedUp` (usage was broken, so it already counts the whole day as used), nothing is added.
 * `rewrite` lists what must be saved: the session (deleted or changed) and, if counted, usage, together.
 */
export function loadSession(
  saved: unknown,
  usage: DailyUsage,
  dayUsedUp: boolean,
): { session?: ActiveSession; usage: DailyUsage; rewrite: StoredKey[] } {
  if (saved === undefined) return { usage, rewrite: [] };
  const today = usage.day;
  const clean = cleanSession(saved);
  if (!clean) {
    const s = isObject(saved) ? saved : {};
    const maybeToday = !isDay(s.day) || s.day === today;
    const uncounted = s.counted !== true;
    if (maybeToday && uncounted && !dayUsedUp) {
      return { usage: { day: today, sessions: usage.sessions + 1 }, rewrite: ['session', 'usage'] };
    }
    return { usage, rewrite: ['session'] };
  }
  const active = restoreSession(clean, today);
  if (!active) return { usage, rewrite: ['session'] };
  const counted = countIfDone(active, usage);
  if (counted.newlyCounted) {
    // Usage already counts the whole day when it was broken; the session is still marked counted.
    return { session: counted.session, usage: dayUsedUp ? usage : counted.usage, rewrite: ['session', 'usage'] };
  }
  return { session: active, usage, rewrite: active === saved ? [] : ['session'] };
}

/**
 * tower. A broken level starts again from the first (easiest) one: it only sets how many disks
 * the next puzzle has. Disks are kept inside MIN_DISKS to MAX_DISKS (as every puzzle already
 * clamps them), and a broken streak starts again from 0.
 */
export function loadTower(saved: unknown): TowerLevel {
  if (!isObject(saved) || typeof saved.disks !== 'number' || !Number.isInteger(saved.disks)) return FIRST_TOWER;
  const disks = Math.min(MAX_DISKS, Math.max(MIN_DISKS, saved.disks));
  const solvedInARow = isCount(saved.solvedInARow) ? saved.solvedInARow : 0;
  if (disks === saved.disks && solvedInARow === saved.solvedInARow) return saved as unknown as TowerLevel;
  return { disks, solvedInARow };
}

/**
 * bests. Only entries with a real move count (a whole number above 0) are kept; a broken one is
 * dropped, so the next solve sets it again. Only scores are at stake.
 */
export function loadBests(saved: unknown): Bests {
  if (!isObject(saved)) return {};
  const entries = Object.entries(saved).filter(
    (e): e is [string, number] => typeof e[1] === 'number' && Number.isInteger(e[1]) && e[1] > 0,
  );
  if (entries.length === Object.keys(saved).length) return saved as Bests;
  return Object.fromEntries(entries);
}

/**
 * Wrong PIN tries (the pinLockout key, used by the parent gate). `waitUntil` is when the PIN pad
 * opens again, in ms; 0 means no wait. Fails open, as it always has: a broken record means no
 * wait. The wait is short, and failing closed could keep a parent out of settings.
 */
export interface PinLockout {
  fails: number;
  waitUntil: number;
}
export function cleanPinLockout(saved: unknown): PinLockout {
  const v = isObject(saved) ? saved : {};
  const fails = typeof v.fails === 'number' && v.fails >= 0 ? v.fails : 0;
  const waitUntil = typeof v.waitUntil === 'number' ? v.waitUntil : 0;
  return { fails, waitUntil };
}

/**
 * Reads everything saved (`raw`, by storage key; missing keys are simply absent) into valid
 * values for `now`. history and resume keep only well-formed entries (cleanHistory, cleanResume).
 * `rewrite` lists the keys to save straight away because loading changed them in a way that
 * matters: upgraded settings, a session that ended or was counted, and broken usage.
 */
export function loadState(
  raw: Partial<Record<string, unknown>>,
  now: Date,
  defaultsFor: SettingsDefaults,
): { data: StoredData; rewrite: StoredKey[] } {
  const today = localDay(now);
  const settings = loadSettings(raw.settings, defaultsFor);
  const usage = loadUsage(raw.usage, today, settings.settings?.sessionsPerDay);
  const session = loadSession(raw.session, usage.usage, usage.repaired && settings.settings !== undefined);
  const rewrite = new Set<StoredKey>(session.rewrite);
  if (settings.rewrite) rewrite.add('settings');
  if (usage.repaired) rewrite.add('usage');
  return {
    data: {
      settings: settings.settings,
      usage: session.usage,
      session: session.session,
      tower: loadTower(raw.tower),
      bests: loadBests(raw.bests),
      history: cleanHistory(raw.history),
      resume: cleanResume(raw.resume),
    },
    rewrite: STORED_KEYS.filter((k) => rewrite.has(k)),
  };
}
