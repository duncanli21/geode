import { availability, clampLevel, endSession, finishVideo, sessionsLeft, watchNext } from '@geode/shared';
import { askToPersist } from './db';
import { ReadingProvider } from './reading';
import { useAppState } from './useAppState';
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

export type { View } from './useAppState';

/** The whole app, inside a safety net that shows a calm screen if something breaks. */
export function App() {
  return (
    <ErrorBoundary>
      <GeodeApp />
    </ErrorBoundary>
  );
}

/** Picks the screen to show. What the app remembers, and how it changes, is in useAppState. */
function GeodeApp() {
  const app = useAppState();
  const { now, view, setView, settings, usage, session } = app;

  if (view.name === 'loading') return <div className="screen" aria-busy="true" />;

  // No usable settings (first run, or saved settings without a PIN): the parent sets up first.
  if (view.name === 'setup' || !settings) {
    return (
      <Setup
        onDone={(s) => {
          app.updateSettings(s);
          void askToPersist();
          setView({ name: 'setup-done' });
        }}
        onGuide={() => setView({ name: 'guide', back: { name: 'setup' } })}
      />
    );
  }

  // Parent screens.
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
          onChange={app.updateSettings}
          onGiveBack={app.giveBack}
          onLock={() => setView(session ? { name: 'session' } : { name: 'home' })}
          onGuide={() => setView({ name: 'guide', back: view })}
          onAbout={() => setView({ name: 'about', back: view })}
        />
      );
    case 'guide':
      return <LockdownGuide onBack={() => setView(view.back)} />;
    case 'about':
      return <About onBack={() => setView(view.back)} />;
  }

  // Kid screens. A session in progress always comes first, whatever screen was asked for.
  const avail = availability(now, settings, usage.sessions);
  const left = sessionsLeft(settings.sessionsPerDay, usage.sessions);

  let kid: React.ReactNode;
  if (session?.phase === 'playing') {
    kid = <PlayerScreen session={session} settings={settings} onEnded={() => app.applySession(finishVideo(session))} />;
  } else if (session?.phase === 'paused') {
    kid = (
      <PauseScreen
        session={session}
        settings={settings}
        now={now}
        tower={clampLevel(app.tower, settings.puzzles.difficulty)}
        bests={app.bests}
        onWatchNext={() => app.applySession(watchNext(session, new Date(), settings))}
        onEnd={() => app.applySession(endSession(session))}
        onPuzzleDone={app.puzzleDone}
      />
    );
  } else if (session) {
    kid = <DoneScreen session={session} settings={settings} sessionsLeft={left} onFinish={app.finishSession} />;
  } else if (view.name === 'room' && avail === 'ok') {
    kid = (
      <RoomScreen
        roomId={view.roomId}
        settings={settings}
        onBack={() => setView({ name: 'home' })}
        onStart={(ids) => app.startRoomSession(view.roomId, ids)}
      />
    );
  } else {
    kid = (
      <Home
        settings={settings}
        availability={avail}
        sessionsLeft={left}
        onOpenRoom={(roomId) => setView({ name: 'room', roomId })}
        onPickPalette={(palette) => app.updateSettings({ ...settings, palette })}
        onParent={() => setView({ name: 'gate' })}
      />
    );
  }

  return <ReadingProvider value={{ mode: settings.readingMode, hintSeconds: settings.practiceHintSeconds }}>{kid}</ReadingProvider>;
}
