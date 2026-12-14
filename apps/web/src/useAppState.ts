import { useCallback, useEffect, useLayoutEffect, useReducer, useRef, useState } from 'react';
import {
  appReducer,
  defaultRoomsFor,
  DEFAULT_PALETTE,
  defaultSettings,
  initialAppState,
  loadState,
  localDay,
  storedChanges,
  type ActiveSession,
  type AgeBand,
  type AppAction,
  type PuzzleResult,
  type Settings,
  type StoredData,
  type View,
} from '@geode/shared';
import { loadRaw, saveData } from './db';
import { stopSpeaking } from './speech/speech';
import { allRoomIds, catalog, defaultGames } from './catalog';
import { applyTheme } from './theme/theme';

export type { View };

/** Settings defaults for an age band, from this app's catalog. */
const settingsDefaults = (ageBand: AgeBand) =>
  defaultSettings(defaultRoomsFor(catalog, ageBand), defaultGames, allRoomIds);

/** Re-render on a timer so quiet hours and the session clock stay current. */
function useNow(ms = 20_000) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), ms);
    const onVisible = () => document.visibilityState === 'visible' && setNow(new Date());
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearInterval(t);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [ms]);
  return now;
}

/**
 * Everything the app remembers, and every way it changes. The changes themselves (when a session
 * is counted, when the day resets, what loading repairs) are appReducer and loadState in
 * @geode/shared, where they are tested; this hook only wires them to React and to storage.
 * Each change is saved to this browser's storage straight away, in one place.
 */
export function useAppState() {
  const now = useNow();
  const [state, dispatch] = useReducer(appReducer, undefined, () => initialAppState(localDay(new Date())));
  const { view, settings, usage, session } = state;

  // Saving: after each change, everything that changed is saved together, all or nothing (so a
  // finished session and the day's count are always saved as one). This runs as the change is
  // committed, before the browser paints, so a save starts as soon as it did when each handler
  // saved by itself. Nothing is saved until storage has been read.
  const saved = useRef<StoredData>(undefined);
  useLayoutEffect(() => {
    if (state.view.name === 'loading') return;
    const prev = saved.current;
    saved.current = state;
    if (prev) {
      const changes = storedChanges(prev, state);
      if (Object.keys(changes).length) void saveData(changes);
    }
  }, [state]);

  /** Go to another screen: stop any reading aloud and start at the top of the page. */
  const go = useCallback((action: AppAction) => {
    stopSpeaking();
    dispatch(action);
    window.scrollTo(0, 0);
  }, []);
  const setView = useCallback((v: View) => go({ type: 'navigate', view: v }), [go]);

  // Opening the app: read everything saved, check and tidy it up, and pick the first screen.
  useEffect(() => {
    let open = true;
    // If this browser blocks storage (some private modes), run from memory instead of getting stuck.
    void loadRaw()
      .catch(() => ({}))
      .then((raw) => {
        // React may open the app twice while developing; only the last one counts.
        if (!open) return;
        const { data, rewrite } = loadState(raw, new Date(), settingsDefaults);
        // Save what loading changed (upgraded settings, an ended or counted session), together.
        if (rewrite.length) void saveData(Object.fromEntries(rewrite.map((k) => [k, data[k]])));
        dispatch({ type: 'loaded', data });
      });
    return () => {
      open = false;
    };
  }, []);

  // The daily budget resets at local midnight (checked each time the clock above ticks).
  const today = localDay(now);
  useEffect(() => {
    dispatch({ type: 'newDay', today });
  }, [today, usage]);

  // Bigger text for the whole app when the parent turns it on.
  useEffect(() => {
    document.documentElement.classList.toggle('large-text', Boolean(settings?.largeText));
  }, [settings?.largeText]);

  // Colours: the parent's (or kid's) choice once there are settings.
  const theme = settings?.theme;
  const setupFirstRun = !settings && view.name === 'setup';
  const palette = settings?.palette;
  useEffect(() => {
    if (theme && palette) return applyTheme(theme, palette);
    // First run, before a parent has set anything: setup shows in the default colours.
    if (setupFirstRun) return applyTheme('system', DEFAULT_PALETTE);
  }, [theme, palette, setupFirstRun]);

  const updateSettings = useCallback((next: Settings) => dispatch({ type: 'updateSettings', settings: next }), []);

  /** Every session change goes through here, so a finished session is always counted exactly once. */
  const applySession = useCallback(
    (next: ActiveSession | undefined) => dispatch({ type: 'applySession', session: next }),
    [],
  );

  return {
    now,
    view,
    setView,
    settings,
    usage,
    session,
    tower: state.tower,
    bests: state.bests,
    history: state.history,
    resume: state.resume,
    updateSettings,
    applySession,
    /** A parent gives one session back for today. */
    giveBack: () => dispatch({ type: 'giveBack' }),
    /** The kid picked videos in a room. Starts only if a session is still allowed right now. */
    startRoomSession: (roomId: string, videoIds: string[]) =>
      go({ type: 'startRoomSession', roomId, videoIds, at: new Date() }),
    /** The kid tapped Done on the last screen: clear the session and go home. */
    finishSession: () => go({ type: 'finishSession' }),
    /** A puzzle on the pause screen ended: adjust the level, keep any new best, use up this pause's puzzle. */
    puzzleDone: (result: PuzzleResult) => dispatch({ type: 'puzzleDone', result }),
    /** A video ended, or the kid stopped it: remember it, so rooms show it after the unwatched ones. */
    recordWatched: (videoId: string) => dispatch({ type: 'recordWatched', videoId, at: new Date() }),
    /** The kid stopped a video (or part) at `positionS`: remember it to start there next time. */
    rememberStop: (id: string, positionS: number, start: number, end: number) =>
      dispatch({ type: 'rememberStop', id, positionS, start, end, at: new Date() }),
    /** A video (or part) ended, or the kid chose Start over: start it from the top next time. */
    forgetStop: (id: string) => dispatch({ type: 'forgetStop', id }),
    /** A parent cleared the watch history. Saved positions go too. */
    clearHistory: () => dispatch({ type: 'clearHistory' }),
  };
}
