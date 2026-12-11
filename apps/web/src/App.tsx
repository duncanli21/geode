import { useCallback, useEffect, useState } from 'react';
import {
  adaptLevel,
  availability,
  clampLevel,
  defaultRoomsFor,
  DEFAULT_PALETTE,
  defaultSettings,
  upgradeSettings,
  endSession,
  sessionsLeft,
  SETTINGS_VERSION,
  finishVideo,
  localDay,
  markPuzzleUsed,
  startSession,
  watchNext,
  type ActiveSession,
  type Settings,
  type TowerLevel,
} from '@geode/shared';
import { askToPersist, loadAll, saveBests, saveSession, saveSessionAndUsage, saveSettings, saveTower, saveUsage, type Bests, type Usage } from './db';
import { ReadingProvider } from './reading';
import { stopSpeaking } from './speech';
import { allRoomIds, catalog, defaultGames } from './catalog';
import { applyTheme } from './theme';
import { Setup, SetupDone } from './screens/Setup';
import { Home } from './screens/Home';
import { RoomScreen } from './screens/Room';
import { PlayerScreen } from './screens/Player';
import { PauseScreen } from './screens/Pause';
import { DoneScreen } from './screens/Done';
import { ParentGate } from './screens/ParentGate';
import { SettingsScreen } from './screens/Settings';
import { LockdownGuide } from './screens/LockdownGuide';
import { About } from './screens/About';
import { ErrorBoundary } from './components/ErrorBoundary';

export type View =
  | { name: 'loading' }
  | { name: 'setup' }
  | { name: 'setup-done' }
  | { name: 'home' }
  | { name: 'room'; roomId: string }
  | { name: 'session' }
  | { name: 'gate' }
  | { name: 'settings' }
  | { name: 'guide'; back: View }
  | { name: 'about'; back: View };

export interface PuzzleResult {
  outcome: 'solved' | 'skipped';
  disks: number;
  moves: number;
  player: string;
}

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

/** The whole app, inside a safety net that shows a calm screen if something breaks. */
export function App() {
  return (
    <ErrorBoundary>
      <GeodeApp />
    </ErrorBoundary>
  );
}

function GeodeApp() {
  const now = useNow();
  const [view, setViewRaw] = useState<View>({ name: 'loading' });
  const [settings, setSettings] = useState<Settings>();
  const [usage, setUsage] = useState<Usage>({ day: localDay(new Date()), sessions: 0 });
  const [session, setSession] = useState<ActiveSession>();
  const [tower, setTower] = useState<TowerLevel>({ disks: 3, solvedInARow: 0 });
  const [bests, setBests] = useState<Bests>({});

  const setView = useCallback((v: View) => {
    stopSpeaking();
    setViewRaw(v);
    window.scrollTo(0, 0);
  }, []);

  useEffect(() => {
    // If this browser blocks storage (some private modes), run from memory instead of getting stuck.
    const empty = { usage: { day: localDay(new Date()), sessions: 0 }, tower: { disks: 3, solvedInARow: 0 }, bests: {} };
    void loadAll(new Date()).catch(() => empty).then((s: Awaited<ReturnType<typeof loadAll>>) => {
      setUsage(s.usage);
      setTower(s.tower);
      setBests(s.bests);
      let active = s.session;
      // A session from an earlier day, or one already finished and counted, is cleared on open:
      // the kid starts at home. (A finished session was counted in the same save that ended it.)
      if (active && (active.day !== s.usage.day || (active.phase === 'done' && active.counted))) {
        active = undefined;
        void saveSession(undefined);
      }
      setSession(active);
      // Saved settings without a PIN can't be used (the parent could never get back in), so
      // they count as no settings and setup runs again.
      const saved = s.settings && typeof s.settings.pinHash === 'string' ? s.settings : undefined;
      // Settings saved by an older version get defaults for anything added since, and anything
      // broken is repaired. If that changed them, save them so the upgrade only happens once.
      const upgraded = saved
        ? upgradeSettings(saved, defaultSettings(defaultRoomsFor(catalog, saved.ageBand), defaultGames, allRoomIds))
        : undefined;
      if (saved && upgraded && saved.settingsVersion !== SETTINGS_VERSION) void saveSettings(upgraded);
      setSettings(upgraded);
      setViewRaw(!upgraded ? { name: 'setup' } : active ? { name: 'session' } : { name: 'home' });
    });
  }, []);

  // The daily budget resets at local midnight.
  const today = localDay(now);
  useEffect(() => {
    if (usage.day !== today) {
      const u = { day: today, sessions: 0 };
      setUsage(u);
      void saveUsage(u);
    }
  }, [today, usage.day]);

  useEffect(() => {
    document.documentElement.classList.toggle('large-text', Boolean(settings?.largeText));
  }, [settings?.largeText]);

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
      if (next && next.phase === 'done' && !next.counted) {
        next = { ...next, counted: true };
        const u = { day: usage.day, sessions: usage.sessions + 1 };
        setUsage(u);
        setSession(next);
        void saveSessionAndUsage(next, u);
        return;
      }
      setSession(next);
      void saveSession(next);
    },
    [usage],
  );

  if (view.name === 'loading') return <div className="screen" aria-busy="true" />;

  if (view.name === 'setup' || !settings) {
    return (
      <Setup
        onDone={(s) => {
          updateSettings(s);
          void askToPersist();
          setView({ name: 'setup-done' });
        }}
        onGuide={() => setView({ name: 'guide', back: { name: 'setup' } })}
      />
    );
  }

  const parentViews = () => {
    switch (view.name) {
      case 'setup-done':
        return <SetupDone onGuide={() => setView({ name: 'guide', back: view })} onStart={() => setView({ name: 'home' })} />;
      case 'gate':
        return <ParentGate settings={settings} onCancel={() => setView({ name: 'home' })} onUnlock={() => setView({ name: 'settings' })} />;
      case 'settings':
        return (
          <SettingsScreen
            settings={settings}
            usage={usage}
            onChange={updateSettings}
            onGiveBack={() => {
              const u = { ...usage, sessions: Math.max(0, usage.sessions - 1) };
              setUsage(u);
              void saveUsage(u);
            }}
            onLock={() => setView(session ? { name: 'session' } : { name: 'home' })}
            onGuide={() => setView({ name: 'guide', back: view })}
            onAbout={() => setView({ name: 'about', back: view })}
          />
        );
      case 'guide':
        return <LockdownGuide onBack={() => setView(view.back)} />;
      case 'about':
        return <About onBack={() => setView(view.back)} />;
      default:
        return null;
    }
  };

  const parent = parentViews();
  if (parent) return parent;

  const avail = availability(now, settings, usage.sessions);
  const openParent = () => setView({ name: 'gate' });

  let kid: React.ReactNode;
  if (session) {
    if (session.phase === 'playing') {
      kid = <PlayerScreen session={session} settings={settings} onEnded={() => applySession(finishVideo(session))} />;
    } else if (session.phase === 'paused') {
      kid = (
        <PauseScreen
          session={session}
          settings={settings}
          now={now}
          tower={clampLevel(tower, settings.puzzles.difficulty)}
          bests={bests}
          onWatchNext={() => applySession(watchNext(session, new Date(), settings))}
          onEnd={() => applySession(endSession(session))}
          onPuzzleDone={(r: PuzzleResult) => {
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
          }}
        />
      );
    } else {
      kid = (
        <DoneScreen
          session={session}
          settings={settings}
          sessionsLeft={sessionsLeft(settings.sessionsPerDay, usage.sessions)}
          onFinish={() => {
            applySession(undefined);
            setView({ name: 'home' });
          }}
        />
      );
    }
  } else if (view.name === 'room' && avail === 'ok') {
    kid = (
      <RoomScreen
        roomId={view.roomId}
        settings={settings}
        onBack={() => setView({ name: 'home' })}
        onStart={(ids) => {
          if (availability(new Date(), settings, usage.sessions) !== 'ok') return setView({ name: 'home' });
          applySession(startSession(view.roomId, ids, new Date()));
          setView({ name: 'session' });
        }}
      />
    );
  } else {
    kid = (
      <Home
        settings={settings}
        availability={avail}
        sessionsLeft={sessionsLeft(settings.sessionsPerDay, usage.sessions)}
        onOpenRoom={(roomId) => setView({ name: 'room', roomId })}
        onPickPalette={(palette) => updateSettings({ ...settings, palette })}
        onParent={openParent}
      />
    );
  }

  return <ReadingProvider value={{ mode: settings.readingMode, hintSeconds: settings.practiceHintSeconds }}>{kid}</ReadingProvider>;
}
