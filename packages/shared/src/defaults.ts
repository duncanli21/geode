import type { Settings } from './types';

/** The project's name. Change it only here (and in apps/web/index.html's <title>). */
export const APP_NAME = 'Geode';

/** Where anyone can get the source code, as the AGPL asks of a running copy. Update it if the repo moves. */
export const SOURCE_URL = 'https://github.com/duncanli21/kids-yt-anti-slop';

/**
 * 2: sponsor skipping turned on by default.
 * 3: settings remember which rooms existed, so new rooms turn on by themselves.
 */
export const SETTINGS_VERSION = 3;

/** The rooms the app had before settings remembered them (version 3). */
const ROOMS_BEFORE_V3 = ['engineering', 'space', 'animals', 'how-things-work', 'history', 'game-design'];

/** Brings settings saved by an older version up to date. `defaults.rooms` is every room there is now. */
export function upgradeSettings<T extends Partial<Settings>>(saved: T, defaults: Omit<Settings, 'pinHash' | 'pinSalt' | 'ageBand'>): T & typeof defaults {
  const merged = { ...defaults, ...saved };
  const from = saved.settingsVersion ?? 1;
  if (from < 2) merged.skipSponsors = true;
  const known = new Set(saved.knownRooms ?? ROOMS_BEFORE_V3);
  const added = defaults.rooms.filter((r) => !known.has(r) && !merged.rooms.includes(r));
  merged.rooms = [...merged.rooms, ...added];
  merged.knownRooms = [...defaults.rooms];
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
export function defaultSettings(allRoomIds: string[], defaultGames: string[]): Omit<Settings, 'pinHash' | 'pinSalt' | 'ageBand'> {
  return {
    rooms: [...allRoomIds],
    readingMode: 'help-when-tapped',
    practiceHintSeconds: 30,
    largeText: false,
    theme: 'system',
    palette: 'calm',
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
