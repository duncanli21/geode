import { useCallback, useEffect, useState } from 'react';
import {
  adaptLevel,
  availability,
  countIfDone,
  defaultRoomsFor,
  DEFAULT_PALETTE,
  defaultSettings,
  emptyData,
  forgetPosition,
  giveBackSession,
  loadState,
  localDay,
  markPuzzleUsed,
  recordWatch,
  rememberPosition,
  rollUsage,
  sessionMinutes,
  startSession,
  type ActiveSession,
  type AgeBand,
  type PuzzleResult,
  type ResumeMap,
  type Settings,
  type TowerLevel,
  type WatchRecord,
} from '@geode/shared';
import {
  clearWatchData,
  loadRaw,
  saveBests,
  saveData,
  saveHistory,
  saveResume,
  saveSession,
  saveSessionAndUsage,
  saveSettings,
  saveTower,
  saveUsage,
  type Bests,
  type Usage,
} from './db';
import { stopSpeaking } from './speech/speech';
import { allRoomIds, catalog, defaultGames } from './catalog';
import { applyTheme } from './theme/theme';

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

/** Settings defaults for an age band, from this app's catalog. */
const settingsDefaults = (ageBand: AgeBand) => defaultSettings(defaultRoomsFor(catalog, ageBand), defaultGames, allRoomIds);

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
 * Everything the app remembers, and every way it changes. Each change is saved to this
 * browser's storage straight away. The rules themselves (when a session is counted, when the
 * day resets) live in @geode/shared, where they are tested; this hook only wires them to React.
 */
export function useAppState() {
  const now = useNow();
  const [view, setViewRaw] = useState<View>({ name: 'loading' });
  const [settings, setSettings] = useState<Settings>();
  const [first] = useState(() => emptyData(localDay(new Date())));
  const [usage, setUsage] = useState<Usage>(first.usage);
  const [session, setSession] = useState<ActiveSession | undefined>(first.session);
  const [tower, setTower] = useState<TowerLevel>(first.tower);
  const [bests, setBests] = useState<Bests>(first.bests);
  const [history, setHistory] = useState<WatchRecord[]>(first.history);
  const [resume, setResume] = useState<ResumeMap>(first.resume);

  /** Go to another screen: stop any reading aloud and start at the top of the page. */
  const setView = useCallback((v: View) => {
    stopSpeaking();
    setViewRaw(v);
    window.scrollTo(0, 0);
  }, []);

  // Opening the app: read everything saved, check and tidy it up, and pick the first screen.
  useEffect(() => {
    // If this browser blocks storage (some private modes), run from memory instead of getting stuck.
    void loadRaw().catch(() => ({})).then((raw) => {
      const { data, rewrite } = loadState(raw, new Date(), settingsDefaults);
      setUsage(data.usage);
      setTower(data.tower);
      setBests(data.bests);
      setHistory(data.history);
      setResume(data.resume);
      setSession(data.session);
      setSettings(data.settings);
      // Save what loading changed (upgraded settings, an ended or counted session), together.
      if (rewrite.length) void saveData(Object.fromEntries(rewrite.map((k) => [k, data[k]])));
      setViewRaw(!data.settings ? { name: 'setup' } : data.session ? { name: 'session' } : { name: 'home' });
    });
  }, []);

  // The daily budget resets at local midnight (checked each time the clock above ticks).
  const today = localDay(now);
  useEffect(() => {
    const rolled = rollUsage(usage, today);
    if (rolled !== usage) {
      setUsage(rolled);
      void saveUsage(rolled);
    }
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

  const updateSettings = useCallback((next: Settings) => {
    setSettings(next);
    void saveSettings(next);
  }, []);

  /** Every session change goes through here, so a finished session is always counted exactly once. */
  const applySession = useCallback(
    (next: ActiveSession | undefined) => {
      const r = countIfDone(next, usage);
      setSession(r.session);
      if (r.newlyCounted) {
        // Saved together, so closing the app mid-save can't leave it uncounted or counted twice.
        setUsage(r.usage);
        void saveSessionAndUsage(r.session, r.usage);
      } else {
        void saveSession(r.session);
      }
    },
    [usage],
  );

  /** A parent gives one session back for today. */
  const giveBack = () => {
    const u = giveBackSession(usage);
    setUsage(u);
    void saveUsage(u);
  };

  /**
   * The kid picked videos in a room. Starts only if a session is still allowed right now. The
   * session's time limit is fixed here: 90 minutes for a long watch, or the parent's limit.
   */
  const startRoomSession = (roomId: string, videoIds: string[]) => {
    const at = new Date();
    if (!settings || availability(at, settings, usage.sessions) !== 'ok') return setView({ name: 'home' });
    applySession(startSession(roomId, videoIds, at, sessionMinutes(at, settings, usage.sessions)));
    setView({ name: 'session' });
  };

  /** A video ended, or the kid stopped it: remember it, so rooms show it after the unwatched ones. */
  const recordWatched = (videoId: string) => {
    const next = recordWatch(history, videoId, new Date());
    setHistory(next);
    void saveHistory(next);
  };

  /**
   * The kid stopped a video (or part) at `positionS`: remember it to start there next time, or
   * forget any older position if it was too near the start or end. `start` and `end` are the
   * stretch the item plays (see playRange).
   */
  const rememberStop = (id: string, positionS: number, start: number, end: number) => {
    const next = rememberPosition(resume, id, positionS, start, end, new Date());
    setResume(next);
    void saveResume(next);
  };

  /** A video (or part) ended, or the kid chose Start over: start it from the top next time. */
  const forgetStop = (id: string) => {
    const next = forgetPosition(resume, id);
    if (next === resume) return;
    setResume(next);
    void saveResume(next);
  };

  /** A parent cleared the watch history. Saved positions go too. */
  const clearHistory = () => {
    setHistory([]);
    setResume({});
    void clearWatchData();
  };

  /** The kid tapped Done on the last screen: clear the session and go home. */
  const finishSession = () => {
    applySession(undefined);
    setView({ name: 'home' });
  };

  /** A puzzle on the pause screen ended: adjust the level, keep any new best, use up this pause's puzzle. */
  const puzzleDone = (r: PuzzleResult) => {
    if (!settings || !session) return;
    const level = adaptLevel(tower, r.outcome, settings.puzzles.difficulty);
    setTower(level);
    void saveTower(level);
    if (r.outcome === 'solved' && settings.scores !== 'off') {
      const key = `${r.disks}:${r.player}`;
      if (!bests[key] || r.moves < bests[key]) {
        const b = { ...bests, [key]: r.moves };
        setBests(b);
        void saveBests(b);
      }
    }
    applySession(markPuzzleUsed(session));
  };

  return {
    now,
    view,
    setView,
    settings,
    usage,
    session,
    tower,
    bests,
    history,
    resume,
    updateSettings,
    applySession,
    giveBack,
    startRoomSession,
    finishSession,
    puzzleDone,
    recordWatched,
    rememberStop,
    forgetStop,
    clearHistory,
  };
}
