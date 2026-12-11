import type { Settings } from './types';

/** The project's name. Change it only here (and in apps/web/index.html's <title>). */
export const APP_NAME = 'Curio';

/**
 * 2: sponsor skipping turned on by default.
 */
export const SETTINGS_VERSION = 2;

/** Brings settings saved by an older version up to date. */
export function upgradeSettings<T extends Partial<Settings>>(saved: T, defaults: Omit<Settings, 'pinHash' | 'pinSalt' | 'ageBand'>): T & typeof defaults {
  const merged = { ...defaults, ...saved };
  const from = saved.settingsVersion ?? 1;
  if (from < 2) merged.skipSponsors = true;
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
    settingsVersion: SETTINGS_VERSION,
  };
}
