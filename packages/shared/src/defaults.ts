import type { PaletteId, Settings } from './types';
import { MAX_ROOMS_ON } from './catalog';
import { isValidClock } from './time';

/** The project's name. Change it only here (and in apps/web/index.html's <title>). */
export const APP_NAME = 'Geode';

/** Where anyone can get the source code, as the AGPL asks of a running copy. Update it if the repo moves. */
export const SOURCE_URL = 'https://github.com/duncanli21/geode';

/**
 * What changed in each settings version:
 * 2: sponsor skipping turned on by default.
 * 3: settings remember which rooms existed, so new default rooms turn on by themselves.
 * 4: the default colours changed from Calm to Geode, so tablets still on Calm move to Geode once.
 * 5: the long watch setting was added, off (sanitizeSettings fills it in for older settings).
 * 6: Vehicles, Mysteries and Dinosaurs joined the starting set.
 * 7: Draw Along joined the starting set in place of Art (see upgradeSettings).
 */
export const SETTINGS_VERSION = 7;

/** The colour theme a new tablet starts with: the Geode brand colours (docs/brand.md). */
export const DEFAULT_PALETTE: PaletteId = 'geode';

/** The rooms the app had before settings remembered them (version 3). */
const ROOMS_BEFORE_V3 = ['engineering', 'space', 'animals', 'how-things-work', 'history', 'game-design'];

/** Rooms that were already in the catalog but only started on by default in version 6, once they had enough videos. */
const ROOMS_ON_SINCE_V6 = ['vehicles-and-machines', 'mysteries-and-puzzles', 'dinosaurs-and-deep-time'];

/**
 * In version 7 the draw-alongs got a room of their own, Draw Along, which took the place of
 * Art (once "Art and Drawing") in the starting set.
 */
const DRAW_ALONG = 'draw-along';
const ART = 'art-and-drawing';

/**
 * Brings settings saved by an older version up to date. `defaults.rooms` is the starting set of
 * rooms for the kid's age band and `defaults.knownRooms` every room there is. A starting-set room
 * added since the settings were saved turns on, while fewer than MAX_ROOMS_ON rooms are on. So do
 * the rooms that joined the starting set in version 6. From before version 7, Draw Along takes
 * Art's place if Art is on, or else turns on like any new room.
 */
export function upgradeSettings<T extends Partial<Settings>>(saved: T, defaults: Omit<Settings, 'pinHash' | 'pinSalt' | 'ageBand'>): T & typeof defaults {
  // Fix anything broken first, so a bad saved value can never crash the app.
  const merged = sanitizeSettings(saved, defaults) as T & typeof defaults;
  const from = typeof saved.settingsVersion === 'number' ? saved.settingsVersion : 1;
  if (from < 2) merged.skipSponsors = true;
  // Before version 4, Calm was the default, so a tablet still on Calm moves to the new default once.
  if (from < 4 && merged.palette === 'calm') merged.palette = DEFAULT_PALETTE;
  // Before version 5 there was no long watch. It starts off; only a parent turns it on.
  if (from < 5) merged.longWatch = 'off';
  const known = new Set(Array.isArray(saved.knownRooms) ? merged.knownRooms : ROOMS_BEFORE_V3);
  const rooms = [...merged.rooms];
  // Draw Along takes Art's place, in the same spot, so the number of rooms on stays the same.
  const drawAlongNew = from < 7 && defaults.rooms.includes(DRAW_ALONG) && !rooms.includes(DRAW_ALONG);
  if (drawAlongNew && rooms.includes(ART)) rooms[rooms.indexOf(ART)] = DRAW_ALONG;
  for (const r of defaults.rooms) {
    const newlyOn = (from < 6 && ROOMS_ON_SINCE_V6.includes(r)) || (drawAlongNew && r === DRAW_ALONG);
    if ((!known.has(r) || newlyOn) && !rooms.includes(r) && rooms.length < MAX_ROOMS_ON) rooms.push(r);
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

// The allowed choices for each setting, used to check settings read back from storage.
const READING_MODES = ['read-to-me', 'help-when-tapped', 'reading-practice'] as const;
const HINT_SECONDS = [0, 10, 30] as const;
const THEMES = ['system', 'light', 'dark'] as const;
const PALETTE_IDS = ['geode', 'calm', 'ocean', 'sunset', 'galaxy'] as const;
const DEPTHS = ['intro-curious', 'all'] as const;
const SCORES = ['off', 'personal-bests', 'family'] as const;
const PUZZLE_DIFFICULTIES = ['auto', 'easier', 'harder'] as const;
const PUZZLE_TYPES = ['tower'] as const;
const AGE_BANDS = ['10-11', '12-14'] as const;
const LONG_WATCH = ['off', 'weekends', 'every-day'] as const;

/** `value` if it is one of `allowed`, otherwise `fallback`. */
function oneOf<T>(value: unknown, allowed: readonly T[], fallback: T): T {
  return allowed.includes(value as T) ? (value as T) : fallback;
}
/** A whole number between min and max, or `fallback` if it isn't a number at all. */
function clampNumber(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, Math.round(value)));
}
function bool(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback;
}
/** A list of text, or `fallback` if it isn't one. Non-text entries are dropped. */
function textList(value: unknown, fallback: string[]): string[] {
  return Array.isArray(value) ? value.filter((x): x is string => typeof x === 'string') : [...fallback];
}
function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Checks settings read back from storage and repairs anything that isn't a valid choice:
 * numbers are kept inside LIMITS, and an unknown option, a broken time or a missing list
 * goes back to its default. The PIN is kept as it was. Valid choices are never changed.
 */
export function sanitizeSettings(saved: unknown, defaults: Omit<Settings, 'pinHash' | 'pinSalt' | 'ageBand'>): Partial<Settings> & typeof defaults {
  const s = isObject(saved) ? saved : {};
  const quiet = isObject(s.quietHours) ? s.quietHours : {};
  const puzzles = isObject(s.puzzles) ? s.puzzles : {};
  const clean: Partial<Settings> & typeof defaults = {
    ...defaults,
    ...(s as Partial<Settings>),
    rooms: textList(s.rooms, defaults.rooms),
    readingMode: oneOf(s.readingMode, READING_MODES, defaults.readingMode),
    practiceHintSeconds: oneOf(s.practiceHintSeconds, HINT_SECONDS, defaults.practiceHintSeconds),
    largeText: bool(s.largeText, defaults.largeText),
    theme: oneOf(s.theme, THEMES, defaults.theme),
    palette: oneOf(s.palette, PALETTE_IDS, defaults.palette),
    kidPicksColours: bool(s.kidPicksColours, defaults.kidPicksColours),
    captions: bool(s.captions, defaults.captions),
    depth: oneOf(s.depth, DEPTHS, defaults.depth),
    sessionsPerDay: clampNumber(s.sessionsPerDay, LIMITS.sessionsPerDay.min, LIMITS.sessionsPerDay.max, defaults.sessionsPerDay),
    videosPerSession: clampNumber(s.videosPerSession, LIMITS.videosPerSession.min, LIMITS.videosPerSession.max, defaults.videosPerSession),
    maxSessionMinutes: oneOf(s.maxSessionMinutes, LIMITS.maxSessionMinutes, defaults.maxSessionMinutes),
    longWatch: oneOf(s.longWatch, LONG_WATCH, defaults.longWatch),
    quietHours: {
      enabled: bool(quiet.enabled, defaults.quietHours.enabled),
      start: isValidClock(quiet.start) ? quiet.start : defaults.quietHours.start,
      end: isValidClock(quiet.end) ? quiet.end : defaults.quietHours.end,
    },
    puzzles: {
      enabled: bool(puzzles.enabled, defaults.puzzles.enabled),
      difficulty: oneOf(puzzles.difficulty, PUZZLE_DIFFICULTIES, defaults.puzzles.difficulty),
      types: Array.isArray(puzzles.types)
        ? puzzles.types.filter((t): t is (typeof PUZZLE_TYPES)[number] => PUZZLE_TYPES.includes(t))
        : [...defaults.puzzles.types],
    },
    scores: oneOf(s.scores, SCORES, defaults.scores),
    familyPlayers: textList(s.familyPlayers, defaults.familyPlayers).slice(0, LIMITS.familyPlayers),
    takeawayPrompt: bool(s.takeawayPrompt, defaults.takeawayPrompt),
    challenge: bool(s.challenge, defaults.challenge),
    games: textList(s.games, defaults.games),
    skipSponsors: bool(s.skipSponsors, defaults.skipSponsors),
    knownRooms: textList(s.knownRooms, defaults.knownRooms),
    settingsVersion: typeof s.settingsVersion === 'number' ? s.settingsVersion : 1,
  };
  // An unknown age band falls back to the younger one, which shows fewer videos.
  if ('ageBand' in s) clean.ageBand = oneOf(s.ageBand, AGE_BANDS, '10-11');
  return clean;
}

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
    longWatch: 'off',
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
