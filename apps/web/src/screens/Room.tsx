import { useState } from 'react';
import { canAddVideo, minutesOf, totalSeconds, type Room, type Settings, type VideoEntry } from '@geode/shared';
import { Icon } from '../components/Icon';
import { Still } from '../components/Still';
import { RoomIcon } from '../components/RoomIcon';
import { KidHeading, SpeakButton } from '../reading';
import { speak } from '../speech';

/**
 * Pick videos for a session. Used for each room, and for the kid's Watched shelf (which passes
 * its own heading and list). Videos in `watched` get a "Watched" mark; the caller puts them last.
 */
export function RoomScreen({ room, videos, watched, settings, onBack, onStart }: {
  room: Room;
  videos: VideoEntry[];
  watched: Set<string>;
  settings: Settings;
  onBack: () => void;
  onStart: (videoIds: string[]) => void;
}) {
  const [picked, setPicked] = useState<VideoEntry[]>([]);
  const [notice, setNotice] = useState<'full' | 'too-long' | null>(null);
  const limit = settings.videosPerSession;
  const total = minutesOf(totalSeconds(picked));

  const toggle = (v: VideoEntry) => {
    if (picked.some((p) => p.id === v.id)) {
      setPicked(picked.filter((p) => p.id !== v.id));
      setNotice(null);
      return;
    }
    const check = canAddVideo(picked, v, settings);
    if (check.ok) {
      setPicked([...picked, v]);
      setNotice(null);
    } else if (check.reason !== 'already') {
      setNotice(check.reason);
      if (settings.readingMode === 'read-to-me') speak({ line: check.reason === 'full' ? 'room.full' : 'room.too-long' });
    }
  };

  const trayText = picked.length === 0
    ? `Pick up to ${limit} videos`
    : `${picked.length} of ${limit} videos · ${total} min`;

  return (
    <main className="screen">
      <div className="top-bar">
        <div className="row gap-16 center-y">
          <button type="button" className="btn icon-btn" aria-label="Back to rooms" onClick={onBack}>
            <Icon name="back" />
          </button>
          <RoomIcon room={room} size={48} iconSize={26} radius={12} />
          <KidHeading sayKey={`room-${room.id}`} say={[{ text: room.name }, { line: 'room.pick' }]} sub={`Pick up to ${limit} videos.`}>
            {room.name}
          </KidHeading>
        </div>
      </div>

      {videos.length === 0 ? (
        <p className="notice">No videos here yet.</p>
      ) : (
        <ul className="video-grid" style={{ listStyle: 'none', padding: 0, margin: 0 }}>
          {videos.map((v) => {
            const on = picked.some((p) => p.id === v.id);
            const mins = minutesOf(v.duration_s);
            const seen = watched.has(v.id);
            return (
              <li key={v.id} className={`video-card ${on ? 'picked' : ''}`}>
                <Still video={v} room={room} />
                <div className="video-body">
                  <div className="row gap-12 between">
                    <span className="video-title">{v.title}</span>
                    <SpeakButton say={{ text: `${v.title}. ${v.summary} ${mins} minutes.${seen ? ' You watched this one.' : ''}` }} label={`Read aloud: ${v.title}`} />
                  </div>
                  <div className="row between center-y gap-12" style={{ marginTop: 'auto' }}>
                    <span className="row gap-8 center-y">
                      <span className="muted">{mins} min</span>
                      {seen ? <span className="watched-tag"><Icon name="check" size={14} /> Watched</span> : null}
                    </span>
                    <button
                      type="button"
                      className={`btn ${on ? 'btn-primary' : ''}`}
                      aria-pressed={on}
                      aria-label={on ? `Take out: ${v.title}` : `Add: ${v.title}`}
                      onClick={() => toggle(v)}
                    >
                      <Icon name={on ? 'check' : 'plus'} size={18} /> {on ? 'Added' : 'Add'}
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <div className="tray" aria-live="polite">
        <div className="col gap-8">
          <strong>Your session</strong>
          <span className="muted" data-testid="tray">{trayText}</span>
          {notice ? (
            <span className="notice small" role="status">
              {notice === 'full' ? 'Your session is full.' : 'That would make the session too long.'}
            </span>
          ) : null}
        </div>
        <button type="button" className="btn btn-primary btn-big" disabled={picked.length === 0} onClick={() => onStart(picked.map((p) => p.id))}>
          <Icon name="play" size={20} /> Start{picked.length ? ` · ${total} min` : ''}
        </button>
      </div>
    </main>
  );
}
