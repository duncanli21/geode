/**
 * Every way the app's state changes, as one pure reducer. It is built from the rules in the
 * other modules (session, history, resume, hanoi) and adds no rules of its own, except which
 * screen to show after a change. The web app runs it with useReducer and saves what changed
 * (storedChanges) after each change. A reducer must stay pure: React may run it twice.
 */
import type { PuzzleResult, Settings } from './types';
import {
  availability,
  countIfDone,
  giveBackSession,
  markPuzzleUsed,
  rollUsage,
  sessionMinutes,
  startSession,
  type ActiveSession,
} from './session';
import { adaptLevel } from './hanoi';
import { recordWatch } from './history';
import { forgetPosition, rememberPosition } from './resume';
import { emptyData, STORED_KEYS, type StoredData } from './stored';

/** Which screen is showing. `back` is where the guide and about pages return to. */
export type View =
  | { name: 'loading' }
  | { name: 'setup' }
  | { name: 'setup-done' }
  | { name: 'home' }
  | { name: 'room'; roomId: string }
  | { name: 'watched' }
  | { name: 'session' }
  | { name: 'gate' }
  | { name: 'settings' }
  | { name: 'guide'; back: View }
  | { name: 'about'; back: View };

/**
 * What the app holds: everything it saves, and the screen showing. The screen is never saved;
 * it lives here because some changes move to another screen at the same time.
 */
export interface AppState extends StoredData {
  view: View;
}

export type AppAction =
  /** Storage was read and checked (see loadState). Only acted on while loading. */
  | { type: 'loaded'; data: StoredData }
  /** Go to another screen. */
  | { type: 'navigate'; view: View }
  /** The clock ticked: the daily budget resets when it is a new day. */
  | { type: 'newDay'; today: string }
  /** Setup finished, or a parent (or the kid, for colours) changed a setting. */
  | { type: 'updateSettings'; settings: Settings }
  /** The session changed (a video ended, paused, Watch next, End session). */
  | { type: 'applySession'; session: ActiveSession | undefined }
  /** A parent gives one session back for today. */
  | { type: 'giveBack' }
  /** The kid picked videos in a room and tapped Start, at `at`. */
  | { type: 'startRoomSession'; roomId: string; videoIds: string[]; at: Date }
  /** The kid tapped Done on the last screen. */
  | { type: 'finishSession' }
  /** A puzzle on the pause screen ended. */
  | { type: 'puzzleDone'; result: PuzzleResult }
  /** A video ended, or the kid stopped it, at `at`. */
  | { type: 'recordWatched'; videoId: string; at: Date }
  /** The kid stopped an item at `positionS`; `start` and `end` are the stretch it plays (see playRange). */
  | { type: 'rememberStop'; id: string; positionS: number; start: number; end: number; at: Date }
  /** An item ended, or the kid chose Start over. */
  | { type: 'forgetStop'; id: string }
  /** A parent cleared the watch history. Saved positions go too. */
  | { type: 'clearHistory' };

/** Before storage is read: a brand-new tablet, on the loading screen. */
export function initialAppState(today: string): AppState {
  return { view: { name: 'loading' }, ...emptyData(today) };
}

/**
 * The first screen after loading: setup without usable settings, then a session in progress
 * if there is one, otherwise home.
 */
export function firstView(data: StoredData): View {
  if (!data.settings) return { name: 'setup' };
  return data.session ? { name: 'session' } : { name: 'home' };
}

/** Every session change goes through here, so a finished session is always counted exactly once. */
function withSession(state: AppState, next: ActiveSession | undefined): AppState {
  const r = countIfDone(next, state.usage);
  return { ...state, session: r.session, usage: r.usage };
}

/**
 * The next state. Gives back the same state when nothing changes, and keeps every part that
 * didn't change as the same object, so storedChanges can tell what to save.
 */
export function appReducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case 'loaded':
      if (state.view.name !== 'loading') return state;
      return { ...action.data, view: firstView(action.data) };

    case 'navigate':
      return { ...state, view: action.view };

    case 'newDay': {
      const usage = rollUsage(state.usage, action.today);
      return usage === state.usage ? state : { ...state, usage };
    }

    case 'updateSettings':
      return { ...state, settings: action.settings };

    case 'applySession':
      return withSession(state, action.session);

    case 'giveBack':
      return { ...state, usage: giveBackSession(state.usage) };

    case 'startRoomSession': {
      const { settings, usage } = state;
      // Starts only if a session is still allowed right now; otherwise back home.
      if (!settings || availability(action.at, settings, usage.sessions) !== 'ok')
        return { ...state, view: { name: 'home' } };
      // A session needs at least one video (startSession throws without one); the room never offers Start without one.
      if (action.videoIds.length === 0) return state;
      // The session's time limit is fixed here: 90 minutes for a long watch, or the parent's limit.
      const minutes = sessionMinutes(action.at, settings, usage.sessions);
      return {
        ...withSession(state, startSession(action.roomId, action.videoIds, action.at, minutes)),
        view: { name: 'session' },
      };
    }

    case 'finishSession':
      return { ...withSession(state, undefined), view: { name: 'home' } };

    case 'puzzleDone': {
      const { settings, session } = state;
      if (!settings || !session) return state;
      const r = action.result;
      const tower = adaptLevel(state.tower, r.outcome, settings.puzzles.difficulty);
      let bests = state.bests;
      if (r.outcome === 'solved' && settings.scores !== 'off') {
        const key = `${r.disks}:${r.player}`;
        if (!bests[key] || r.moves < bests[key]) bests = { ...bests, [key]: r.moves };
      }
      // One puzzle per pause.
      return withSession({ ...state, tower, bests }, markPuzzleUsed(session));
    }

    case 'recordWatched':
      return { ...state, history: recordWatch(state.history, action.videoId, action.at) };

    case 'rememberStop': {
      const resume = rememberPosition(state.resume, action.id, action.positionS, action.start, action.end, action.at);
      return resume === state.resume ? state : { ...state, resume };
    }

    case 'forgetStop': {
      const resume = forgetPosition(state.resume, action.id);
      return resume === state.resume ? state : { ...state, resume };
    }

    case 'clearHistory':
      return { ...state, history: [], resume: {} };
  }
}

/**
 * What changed between two states, by storage key: everything to save, together. A session
 * that ended comes back as `session: undefined`, meaning delete it. Keys are compared by
 * identity, which appReducer keeps for every part it didn't change.
 */
export function storedChanges(prev: StoredData, next: StoredData): Partial<StoredData> {
  const changes: Partial<Record<keyof StoredData, unknown>> = {};
  for (const key of STORED_KEYS) if (prev[key] !== next[key]) changes[key] = next[key];
  return changes as Partial<StoredData>;
}
