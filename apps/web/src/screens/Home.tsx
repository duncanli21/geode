import { formatClock, visibleRooms, type Availability, type Settings } from '@kids-video/shared';
import { catalog } from '../catalog';
import { Icon } from '../components/Icon';
import { KidHeading, SpeakButton } from '../reading';
import { YouTubeNotice } from '../components/YouTubeNotice';

export function Home({ settings, availability, sessionsLeft, onOpenRoom, onParent }: {
  settings: Settings;
  availability: Availability;
  sessionsLeft: number;
  onOpenRoom: (id: string) => void;
  onParent: () => void;
}) {
  const parentButton = (
    <button type="button" className="btn icon-btn" aria-label="Parent settings" onClick={onParent}>
      <Icon name="lock" size={20} stroke="#4F5F64" />
    </button>
  );

  if (availability !== 'ok') {
    const quiet = availability === 'quiet';
    return (
      <main className="screen narrow">
        <div className="row between">
          <span />
          {parentButton}
        </div>
        <div className="col gap-24 center-y" style={{ textAlign: 'center', marginTop: '8vh' }}>
          <div className="big-check" aria-hidden="true">
            <Icon name={quiet ? 'moon' : 'sun'} size={36} />
          </div>
          <KidHeading
            sayKey={availability}
            say={quiet ? { line: 'quiet.title', text: `Videos come back at ${formatClock(settings.quietHours.end)}.` } : { line: 'out.title' }}
            sub={quiet ? `Videos come back at ${formatClock(settings.quietHours.end)}.` : 'Go build, draw, read or play outside.'}
          >
            {quiet ? 'Quiet time' : 'No more videos today'}
          </KidHeading>
        </div>
      </main>
    );
  }

  const rooms = visibleRooms(catalog, settings).slice(0, 9);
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
          {parentButton}
        </div>
      </div>
      {rooms.length === 0 ? (
        <p className="notice">No rooms are turned on. A parent can turn some on in settings.</p>
      ) : (
        <ul className="room-grid" style={{ listStyle: 'none', padding: 0, margin: 0 }}>
          {rooms.map((r) => (
            <li key={r.id} className="room-tile">
              <button type="button" className="room-open" onClick={() => onOpenRoom(r.id)}>
                <span className="room-icon" style={{ background: r.icon.tint }}>
                  <Icon path={r.icon.path} size={30} stroke="#234F4B" width={1.6} />
                </span>
                <span className="room-name">{r.name}</span>
                <span className="room-blurb">{r.blurb}</span>
              </button>
              <SpeakButton say={{ text: `${r.name}. ${r.blurb}` }} label={`Read aloud: ${r.name}`} />
            </li>
          ))}
        </ul>
      )}
      <div className="footer-note col gap-8">
        <p>No autoplay, no endless feed. Every video here was picked by people.</p>
        <YouTubeNotice />
      </div>
    </main>
  );
}
