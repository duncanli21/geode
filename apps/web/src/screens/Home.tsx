import { useState } from 'react';
import { formatClock, visibleRooms, type Availability, type PaletteId, type Settings } from '@geode/shared';
import { ColoursPicker } from '../components/ColoursPicker';
import { catalog } from '../catalog';
import { Icon } from '../components/Icon';
import { RoomIcon } from '../components/RoomIcon';
import { KidHeading } from '../components/KidHeading';
import { SpeakButton } from '../components/SpeakButton';
import { YouTubeNotice } from '../components/YouTubeNotice';
import { WATCHED_SHELF } from '../watched';

export function Home({
  settings,
  availability,
  sessionsLeft,
  hasWatched,
  onOpenRoom,
  onOpenWatched,
  onParent,
  onPickPalette,
}: {
  settings: Settings;
  /** Whether the Watched shelf has anything on it. */
  hasWatched: boolean;
  onOpenWatched: () => void;
  onPickPalette: (id: PaletteId) => void;
  availability: Availability;
  sessionsLeft: number;
  onOpenRoom: (id: string) => void;
  onParent: () => void;
}) {
  const [picking, setPicking] = useState(false);
  const coloursButton = settings.kidPicksColours ? (
    <button type="button" className="btn icon-btn" aria-label="Colours" onClick={() => setPicking(true)}>
      <Icon name="palette" size={20} />
    </button>
  ) : null;
  const picker = picking ? (
    <ColoursPicker current={settings.palette} onPick={onPickPalette} onClose={() => setPicking(false)} />
  ) : null;
  const parentButton = (
    <button type="button" className="btn icon-btn" aria-label="Parent settings" onClick={onParent}>
      <Icon name="lock" size={20} />
    </button>
  );

  if (availability !== 'ok') {
    const quiet = availability === 'quiet';
    return (
      <main className="screen narrow">
        <div className="row between">
          <span />
          <div className="row gap-12">
            {coloursButton}
            {parentButton}
          </div>
        </div>
        {picker}
        <div className="col gap-24 center-y" style={{ textAlign: 'center', marginTop: '8vh' }}>
          <div className="big-check" aria-hidden="true">
            <Icon name={quiet ? 'moon' : 'sun'} size={36} />
          </div>
          <KidHeading
            sayKey={availability}
            say={
              quiet
                ? { line: 'quiet.title', text: `Videos come back at ${formatClock(settings.quietHours.end)}.` }
                : { line: 'out.title' }
            }
            sub={
              quiet
                ? `Videos come back at ${formatClock(settings.quietHours.end)}.`
                : 'Go build, draw, read or play outside.'
            }
          >
            {quiet ? 'Quiet time' : 'No more videos today'}
          </KidHeading>
        </div>
      </main>
    );
  }

  const rooms = visibleRooms(catalog, settings);
  const leftText = sessionsLeft === 1 ? '1 session left today' : `${sessionsLeft} sessions left today`;
  const pickText = `Pick a topic. Then pick up to ${settings.videosPerSession} videos.`;

  return (
    <main className="screen">
      <div className="top-bar">
        <KidHeading sayKey="home" say={[{ line: 'home.title' }, { text: leftText }]} sub={pickText}>
          Pick a room
        </KidHeading>
        <div className="row gap-12 center-y">
          <span className="pill">{leftText}</span>
          {coloursButton}
          {parentButton}
        </div>
      </div>
      {rooms.length === 0 ? (
        <p className="notice">No rooms are ready yet. A parent can turn on other rooms in settings.</p>
      ) : (
        <ul className="room-grid" style={{ listStyle: 'none', padding: 0, margin: 0 }}>
          {rooms.map((r) => (
            <li key={r.id} className="room-tile">
              <button type="button" className="room-open" onClick={() => onOpenRoom(r.id)}>
                <RoomIcon room={r} />
                <span className="room-name">{r.name}</span>
                <span className="room-blurb">{r.blurb}</span>
              </button>
              <SpeakButton say={{ text: `${r.name}. ${r.blurb}` }} label={`Read aloud: ${r.name}`} />
            </li>
          ))}
          {hasWatched ? (
            <li className="room-tile">
              <button type="button" className="room-open" onClick={onOpenWatched}>
                <RoomIcon room={WATCHED_SHELF} />
                <span className="room-name">{WATCHED_SHELF.name}</span>
                <span className="room-blurb">{WATCHED_SHELF.blurb}</span>
              </button>
              <SpeakButton
                say={{ text: `${WATCHED_SHELF.name}. ${WATCHED_SHELF.blurb}` }}
                label={`Read aloud: ${WATCHED_SHELF.name}`}
              />
            </li>
          ) : null}
        </ul>
      )}
      {picker}
      <div className="footer-note col gap-8">
        <p>No autoplay, no endless feed. Every video here comes from a channel people chose.</p>
        <YouTubeNotice />
      </div>
    </main>
  );
}
