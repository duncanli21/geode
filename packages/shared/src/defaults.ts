import type { PaletteId, Settings } from './types';
import { MAX_ROOMS_ON } from './catalog';

/** The project's name. Change it only here (and in apps/web/index.html's <title>). */
export const APP_NAME = 'Geode';

/** Where anyone can get the source code, as the AGPL asks of a running copy. Update it if the repo moves. */
export const SOURCE_URL = 'https://github.com/duncanli21/kids-yt-anti-slop';

/**
 * 2: sponsor skipping turned on by default.
 * 3: settings remember which rooms existed, so new default rooms turn on by themselves.
 */
export const SETTINGS_VERSION = 4;

/** The colour theme a new tablet starts with: the Geode brand colours (docs/brand.md). */
export const DEFAULT_PALETTE: PaletteId = 'geode';

/** The rooms the app had before settings remembered them (version 3). */
const ROOMS_BEFORE_V3 = ['engineering', 'space', 'animals', 'how-things-work', 'history', 'game-design'];

/**
 * Brings settings saved by an older version up to date. `defaults.rooms` is the starting set of
 * rooms for the kid's age band and `defaults.knownRooms` every room there is. A starting-set room
 * added since the settings were saved turns on, while fewer than 9 rooms are on.
 */
export function upgradeSettings<T extends Partial<Settings>>(saved: T, defaults: Omit<Settings, 'pinHash' | 'pinSalt' | 'ageBand'>): T & typeof defaults {
  const merged = { ...defaults, ...saved };
  const from = saved.settingsVersion ?? 1;
  if (from < 2) merged.skipSponsors = true;
  // Before version 4, Calm was the default, so a tablet still on Calm moves to the new default once.
  if (from < 4 && merged.palette === 'calm') merged.palette = DEFAULT_PALETTE;
  const known = new Set(saved.knownRooms ?? ROOMS_BEFORE_V3);
  const rooms = [...merged.rooms];
  for (const r of defaults.rooms) {
    if (!known.has(r) && !rooms.includes(r) && rooms.length < MAX_ROOMS_ON) rooms.push(r);
  }
  merged.rooms = rooms;
  merged.knownRooms = [...defaults.knownRooms];
  merged.settingsVersion = SETTINGS_VERSION;
  return merged;
}

export const LIMITS = {
  sessionsPerDay: { min: 1, max: 5 },
  videosPerSession: { min: 2, max: 4 },
  maxSessionMinutes: [30, 45, 60] as const,
  familyPlayers: 6,
};

/** Defaults from the settings reference in the design doc. */
export function defaultSettings(
  startingRooms: string[],
  defaultGames: string[],
  allRoomIds: string[] = startingRooms,
): Omit<Settings, 'pinHash' | 'pinSalt' | 'ageBand'> {
  return {
    rooms: [...startingRooms],
    readingMode: 'help-when-tapped',
    practiceHintSeconds: 30,
    largeText: false,
    theme: 'system',
    palette: DEFAULT_PALETTE,
    kidPicksColours: true,
    captions: true,
    depth: 'all',
    sessionsPerDay: 2,
    videosPerSession: 3,
    maxSessionMinutes: 45,
    quietHours: { enabled: true, start: '20:30', end: '07:00' },
    puzzles: { enabled: true, difficulty: 'auto', types: ['tower'] },
    scores: 'personal-bests',
    familyPlayers: [],
    takeawayPrompt: true,
    challenge: true,
    games: [...defaultGames],
    skipSponsors: true,
    knownRooms: [...allRoomIds],
    settingsVersion: SETTINGS_VERSION,
  };
}
