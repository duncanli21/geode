import { useState } from 'react';
import {
  canAddVideo,
  minutesOf,
  totalSeconds,
  type PartInfo,
  type PlayItem,
  type Room,
  type Settings,
} from '@geode/shared';
import { Icon } from '../components/Icon';
import { Still } from '../components/Still';
import { RoomIcon } from '../components/RoomIcon';
import { KidHeading } from '../components/KidHeading';
import { SpeakButton } from '../components/SpeakButton';
import { speak } from '../speech/speech';

/**
 * Which part of a long video a card is: a row of small bars with this part's bar filled in, and
 * the words, so it works without reading and without colour.
 */
function PartBadge({ part }: { part: PartInfo }) {
  return (
    <span className="part-tag">
      <svg width={part.count * 8} height={12} viewBox={`0 0 ${part.count * 8} 12`} aria-hidden="true" focusable="false">
        {Array.from({ length: part.count }, (_, i) => (
          <rect
            key={i}
            x={i * 8 + 1}
            y={2}
            width={6}
            height={8}
            rx={1.5}
            fill={i + 1 === part.number ? 'currentColor' : 'none'}
            stroke="currentColor"
            strokeWidth={1.5}
          />
        ))}
      </svg>
      Part {part.number} of {part.count}
    </span>
  );
}

/**
 * Pick videos for a session. Used for each room, and for the kid's Watched shelf (which passes
 * its own heading and list). Videos in `watched` get a "Watched" mark; in a room, the caller puts
 * them last. A long video with parts shows one card per part, each with a part badge.
 */
export function RoomScreen({
  room,
  videos,
  watched,
  settings,
  sessionLimit,
  onBack,
  onStart,
}: {
  room: Room;
  videos: PlayItem[];
  watched: Set<string>;
  settings: Settings;
  /** How long a session started now can run, and whether that makes it a long watch. */
  sessionLimit: { minutes: number; longWatch: boolean };
  onBack: () => void;
  onStart: (videoIds: string[]) => void;
}) {
  const [picked, setPicked] = useState<PlayItem[]>([]);
  const [notice, setNotice] = useState<'full' | 'too-long' | null>(null);
  const limit = settings.videosPerSession;
  const total = minutesOf(totalSeconds(picked));

  const toggle = (v: PlayItem) => {
    if (picked.some((p) => p.id === v.id)) {
      setPicked(picked.filter((p) => p.id !== v.id));
      setNotice(null);
      return;
    }
    const check = canAddVideo(picked, v, { videosPerSession: limit, maxSessionMinutes: sessionLimit.minutes });
    if (check.ok) {
      setPicked([...picked, v]);
      setNotice(null);
    } else if (check.reason !== 'already') {
      setNotice(check.reason);
      if (settings.readingMode === 'read-to-me')
        speak({ line: check.reason === 'full' ? 'room.full' : 'room.too-long' });
    }
  };

  const trayText =
    picked.length === 0 ? `Pick up to ${limit} videos` : `${picked.length} of ${limit} videos · ${total} min`;

  return (
    <main className="screen">
      <div className="top-bar">
        <div className="row gap-16 center-y">
          <button type="button" className="btn icon-btn" aria-label="Back to rooms" onClick={onBack}>
            <Icon name="back" />
          </button>
          <RoomIcon room={room} size={48} iconSize={26} radius={12} />
          <KidHeading
            sayKey={`room-${room.id}`}
            say={[
              { text: room.name },
              { line: 'room.pick' },
              ...(sessionLimit.longWatch ? [{ line: 'room.long-watch' as const }] : []),
            ]}
            sub={`Pick up to ${limit} videos.`}
          >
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
                    <span className="col" style={{ gap: 4 }}>
                      <span className="video-title">{v.title}</span>
                      {v.part ? <span className="muted small">{v.part.title}</span> : null}
                    </span>
                    <SpeakButton
                      say={{
                        text: `${v.title}.${v.part ? ` ${v.part.title}.` : ''} ${v.summary} ${mins} minutes.${seen ? ' You watched this one.' : ''}`,
                      }}
                      label={`Read aloud: ${v.title}`}
                    />
                  </div>
                  {v.part ? <PartBadge part={v.part} /> : null}
                  <div className="row between center-y gap-12" style={{ marginTop: 'auto' }}>
                    <span className="row gap-8 center-y">
                      <span className="muted">{mins} min</span>
                      {seen ? (
                        <span className="watched-tag">
                          <Icon name="check" size={14} /> Watched
                        </span>
                      ) : null}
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
          <span className="muted" data-testid="tray">
            {trayText}
          </span>
          {sessionLimit.longWatch ? (
            <span className="long-watch-tag" data-testid="long-watch">
              <Icon name="film" size={16} /> Long watch: up to {sessionLimit.minutes} min
            </span>
          ) : null}
          {notice ? (
            <span className="notice small" role="status">
              {notice === 'full' ? 'Your session is full.' : 'That would make the session too long.'}
            </span>
          ) : null}
        </div>
        <button
          type="button"
          className="btn btn-primary btn-big"
          disabled={picked.length === 0}
          onClick={() => onStart(picked.map((p) => p.id))}
        >
          <Icon name="play" size={20} /> Start{picked.length ? ` · ${total} min` : ''}
        </button>
      </div>
    </main>
  );
}
