import {
  availability,
  clampLevel,
  endSession,
  finishVideo,
  itemsForRoom,
  longWatchToday,
  sessionMinutes,
  sessionsLeft,
  unwatchedFirst,
  videoPaused,
  videoResumed,
  visibleRooms,
  watchedIds,
  watchedShelf,
  watchNext,
} from '@geode/shared';
import { catalog, roomById, videoById } from './catalog';
import { WATCHED_SHELF } from './watched';
import { askToPersist } from './db';
import { ReadingProvider } from './speech/reading';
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
      return (
        <SetupDone onGuide={() => setView({ name: 'guide', back: view })} onStart={() => setView({ name: 'home' })} />
      );
    case 'gate':
      return (
        <ParentGate
          settings={settings}
          onCancel={() => setView({ name: 'home' })}
          onUnlock={() => setView({ name: 'settings' })}
        />
      );
    case 'settings':
      return (
        <SettingsScreen
          settings={settings}
          usage={usage}
          history={app.history}
          onClearHistory={app.clearHistory}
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
  // The limit for a session started now: longer for the day's first session on a long-watch day.
  const limit = {
    minutes: sessionMinutes(now, settings, usage.sessions),
    longWatch: longWatchToday(now, settings, usage.sessions),
  };

  // Watched videos go after unwatched ones in each room, and on the kid's Watched shelf, which
  // only lists videos from rooms the kid can open right now. A long video with parts is picked
  // part by part, and each part counts as watched on its own.
  const watched = watchedIds(app.history);
  const rooms = visibleRooms(catalog, settings);
  const shelf = watchedShelf(
    app.history,
    rooms.flatMap((r) => itemsForRoom(catalog, settings, r.id)),
  );
  /** A session started from the shelf belongs to the first video's room (for its try-this challenge). */
  const shelfRoomFor = (videoId: string) =>
    rooms.find((r) => videoById(videoId)?.rooms.includes(r.id))?.id ?? rooms[0]!.id;

  let kid: React.ReactNode;
  if (session?.phase === 'playing') {
    kid = (
      <PlayerScreen
        key={`${session.startedAt}-${session.index}`}
        session={session}
        settings={settings}
        resume={app.resume}
        onRemember={app.rememberStop}
        onForget={app.forgetStop}
        onEnded={(watched) => {
          if (watched) app.recordWatched(session.videoIds[session.index]!);
          app.applySession(finishVideo(session, new Date()));
        }}
        onPausedChange={(paused) => app.applySession((paused ? videoPaused : videoResumed)(session, new Date()))}
      />
    );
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
  } else if (view.name === 'room' && avail === 'ok' && roomById(view.roomId)) {
    kid = (
      <RoomScreen
        room={roomById(view.roomId)!}
        videos={unwatchedFirst(itemsForRoom(catalog, settings, view.roomId), watched)}
        watched={watched}
        settings={settings}
        sessionLimit={limit}
        onBack={() => setView({ name: 'home' })}
        onStart={(ids) => app.startRoomSession(view.roomId, ids)}
      />
    );
  } else if (view.name === 'watched' && avail === 'ok' && shelf.length) {
    kid = (
      <RoomScreen
        room={WATCHED_SHELF}
        videos={shelf}
        watched={watched}
        settings={settings}
        sessionLimit={limit}
        onBack={() => setView({ name: 'home' })}
        onStart={(ids) => app.startRoomSession(shelfRoomFor(ids[0]!), ids)}
      />
    );
  } else {
    kid = (
      <Home
        settings={settings}
        availability={avail}
        sessionsLeft={left}
        hasWatched={shelf.length > 0}
        onOpenWatched={() => setView({ name: 'watched' })}
        onOpenRoom={(roomId) => setView({ name: 'room', roomId })}
        onPickPalette={(palette) => app.updateSettings({ ...settings, palette })}
        onParent={() => setView({ name: 'gate' })}
      />
    );
  }

  return (
    <ReadingProvider value={{ mode: settings.readingMode, hintSeconds: settings.practiceHintSeconds }}>
      {kid}
    </ReadingProvider>
  );
}
