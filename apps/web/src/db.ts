import Dexie, { type Table } from 'dexie';
import {
  cleanHistory,
  cleanResume,
  localDay,
  type ActiveSession,
  type DailyUsage,
  type ResumeMap,
  type Settings,
  type TowerLevel,
  type WatchRecord,
} from '@geode/shared';

/** Everything lives in this browser's IndexedDB. Nothing is sent anywhere. */
interface KV {
  key: string;
  value: unknown;
}

class AppDB extends Dexie {
  kv!: Table<KV, string>;
  constructor() {
    // Storage keeps its pre-rename name so devices already set up keep their settings.
    super('kids-video');
    this.version(1).stores({ kv: 'key' });
  }
}

export const db = new AppDB();

async function get<T>(key: string): Promise<T | undefined> {
  return (await db.kv.get(key))?.value as T | undefined;
}
async function put(key: string, value: unknown) {
  try {
    await db.kv.put({ key, value });
  } catch {
    // Storage unavailable; the app keeps working for this visit.
  }
}

/** How many sessions were used today. The same shape the shared session rules use. */
export type Usage = DailyUsage;

/** Personal bests: "disks:player" → fewest moves. Player "" is the kid playing alone. */
export type Bests = Record<string, number>;

export interface Stored {
  settings?: Settings;
  usage: Usage;
  session?: ActiveSession;
  tower: TowerLevel;
  bests: Bests;
  history: WatchRecord[];
  /** Where the kid stopped videos partway, to pick up from next time. */
  resume: ResumeMap;
}

export async function loadAll(now: Date): Promise<Stored> {
  const [settings, usage, session, tower, bests, history, resume] = await Promise.all([
    get<Settings>('settings'),
    get<Usage>('usage'),
    get<ActiveSession>('session'),
    get<TowerLevel>('tower'),
    get<Bests>('bests'),
    get<unknown>('history'),
    get<unknown>('resume'),
  ]);
  const today = localDay(now);
  return {
    settings,
    usage: usage && usage.day === today ? usage : { day: today, sessions: 0 },
    session,
    tower: tower ?? { disks: 3, solvedInARow: 0 },
    bests: bests ?? {},
    history: cleanHistory(history),
    resume: cleanResume(resume),
  };
}

export const saveSettings = (s: Settings) => put('settings', s);
export const saveUsage = (u: Usage) => put('usage', u);
export const saveTower = (t: TowerLevel) => put('tower', t);
export const saveBests = (b: Bests) => put('bests', b);
/** What the kid watched, newest first. Saved on this device only. */
export const saveHistory = (h: WatchRecord[]) => put('history', h);
/** Where the kid stopped videos partway. Saved on this device only. */
export const saveResume = (r: ResumeMap) => put('resume', r);

/** A parent's "Clear history": forgets what was watched and where videos were stopped, together. */
export async function clearWatchData() {
  try {
    await db.transaction('rw', db.kv, async () => {
      await db.kv.put({ key: 'history', value: [] });
      await db.kv.put({ key: 'resume', value: {} });
    });
  } catch {
    // Storage unavailable; the app keeps working for this visit.
  }
}
/**
 * Wrong PIN tries, kept in storage so leaving the PIN screen or reloading the app doesn't
 * reset the wait. `waitUntil` is the time (in ms) the PIN pad opens again; 0 means no wait.
 */
export interface PinLockout {
  fails: number;
  waitUntil: number;
}
export async function loadPinLockout(): Promise<PinLockout> {
  try {
    const v = await get<PinLockout>('pinLockout');
    const fails = typeof v?.fails === 'number' && v.fails >= 0 ? v.fails : 0;
    const waitUntil = typeof v?.waitUntil === 'number' ? v.waitUntil : 0;
    return { fails, waitUntil };
  } catch {
    return { fails: 0, waitUntil: 0 };
  }
}
export const savePinLockout = (l: PinLockout) => put('pinLockout', l);

export async function saveSession(s: ActiveSession | undefined) {
  if (s) await put('session', s);
  else await db.kv.delete('session').catch(() => undefined);
}

/**
 * Saves a session change and the daily count together, all or nothing, so closing the app
 * mid-save can never leave a finished session uncounted (or counted twice).
 */
export async function saveSessionAndUsage(s: ActiveSession | undefined, u: Usage) {
  try {
    await db.transaction('rw', db.kv, async () => {
      if (s) await db.kv.put({ key: 'session', value: s });
      else await db.kv.delete('session');
      await db.kv.put({ key: 'usage', value: u });
    });
  } catch {
    // Storage unavailable; the app keeps working for this visit.
  }
}

/** Ask the browser not to clear our data when space runs low (matters most on iPad). */
export async function askToPersist() {
  try {
    if (navigator.storage?.persist && !(await navigator.storage.persisted())) await navigator.storage.persist();
  } catch {
    /* not supported; fine */
  }
}
