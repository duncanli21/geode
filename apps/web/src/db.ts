import Dexie, { type Table } from 'dexie';
import {
  cleanPinLockout,
  STORED_KEYS,
  type Bests,
  type DailyUsage,
  type PinLockout,
  type StoredData,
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

const db = new AppDB();

async function get(key: string): Promise<unknown> {
  return (await db.kv.get(key))?.value;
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
export type { Bests };

/**
 * Everything the app keeps, exactly as stored, by key (missing keys are left out). Check it with
 * loadState from @geode/shared before using it: storage can hold anything.
 */
export async function loadRaw(): Promise<Record<string, unknown>> {
  const values = await Promise.all(STORED_KEYS.map((k) => get(k)));
  const raw: Record<string, unknown> = {};
  STORED_KEYS.forEach((k, i) => {
    if (values[i] !== undefined) raw[k] = values[i];
  });
  return raw;
}

/**
 * Saves the given keys all together, all or nothing, so closing the app mid-save can never
 * leave a finished session uncounted (or counted twice), or history cleared without its saved
 * positions. A key given as undefined (only the session can be) is deleted.
 */
export async function saveData(changes: Partial<StoredData>) {
  const keys = Object.keys(changes) as (keyof StoredData)[];
  if (keys.length === 0) return;
  try {
    await db.transaction('rw', db.kv, async () => {
      for (const key of keys) {
        const value = changes[key];
        if (value === undefined) await db.kv.delete(key);
        else await db.kv.put({ key, value });
      }
    });
  } catch {
    // Storage unavailable; the app keeps working for this visit.
  }
}

/**
 * Wrong PIN tries, kept in storage so leaving the PIN screen or reloading the app doesn't
 * reset the wait. See cleanPinLockout in @geode/shared.
 */
export type { PinLockout };
export async function loadPinLockout(): Promise<PinLockout> {
  try {
    return cleanPinLockout(await get('pinLockout'));
  } catch {
    return cleanPinLockout(undefined);
  }
}
export const savePinLockout = (l: PinLockout) => put('pinLockout', l);

/** Ask the browser not to clear our data when space runs low (matters most on iPad). */
export async function askToPersist() {
  try {
    if (navigator.storage?.persist && !(await navigator.storage.persisted())) await navigator.storage.persist();
  } catch {
    /* not supported; fine */
  }
}
