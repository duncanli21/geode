import { useEffect, useMemo, useState } from 'react';
import { formatPosition, minutesOf, playRange, youtubeId, type ActiveSession, type Settings } from '@geode/shared';
import { roomById, videoById } from '../catalog';
import { Icon } from '../components/Icon';
import { RoomIcon } from '../components/RoomIcon';
import { YouTubePlayer } from '../components/YouTubePlayer';
import { YouTubeNotice } from '../components/YouTubeNotice';
import { KidHeading, SpeakButton } from '../reading';

const ERRORS: Record<string, string> = {
  load: 'The video player could not load. Check the internet.',
  '101': 'This video can’t play here.',
  '150': 'This video can’t play here.',
  '100': 'This video is gone.',
};

export function PlayerScreen({ session, settings, onEnded }: {
  session: ActiveSession;
  settings: Settings;
  /** `watched` is false when the video never played (unavailable, offline or an error). */
  onEnded: (watched: boolean) => void;
}) {
  const video = videoById(session.videoIds[session.index]!);
  const room = roomById(session.roomId);
  const [error, setError] = useState<string | null>(null);
  const [skipped, setSkipped] = useState(0);
  useEffect(() => {
    if (!skipped) return;
    const t = setTimeout(() => setSkipped(0), 3000);
    return () => clearTimeout(t);
  }, [skipped]);
  const segments = useMemo(() => (settings.skipSponsors ? video?.sponsor_segments ?? [] : []), [settings.skipSponsors, video]);
  const step = `Video ${session.index + 1} of ${session.videoIds.length}`;

  if (!video || !room) {
    // The catalog changed under an old session; treat it as finished.
    return (
      <main className="screen narrow">
        <p className="notice">This video is no longer available.</p>
        <button type="button" className="btn btn-primary btn-big" onClick={() => onEnded(false)}>Next</button>
      </main>
    );
  }

  const offline = typeof navigator !== 'undefined' && !navigator.onLine && !video.sample;
  // A part of a long video plays only its own stretch of the video.
  const range = playRange(video);

  return (
    <main className="screen">
      <div className="top-bar">
        <KidHeading
          sayKey={`play-${session.index}`}
          say={{ text: `${step}. ${video.title}.${video.part ? ` ${video.part.title}.` : ''}` }}
          sub={video.part ? `${step} · ${video.part.title}` : step}
        >
          <span style={{ fontSize: '1.5rem' }}>{video.title}</span>
        </KidHeading>
        <button type="button" className="btn" onClick={() => onEnded(!offline && !error)}>
          <Icon name="stop" size={18} /> Stop video
        </button>
      </div>

      <div className="player-frame">
        {video.sample ? (
          <div className="sample-player sample-stage">
            <RoomIcon room={room} />
            <h2>Sample video</h2>
            <p>A real video plays here once the catalog has real entries. This one is {minutesOf(video.duration_s)} minutes long.</p>
            {video.part ? (
              <p data-testid="sample-range">Part {video.part.number} of {video.part.count}: plays from {formatPosition(range.start)} to {formatPosition(range.end)}</p>
            ) : null}
            <div className="row gap-12 center-y">
              <button type="button" className="btn btn-primary btn-big" onClick={() => onEnded(true)}>
                <Icon name="check" size={20} /> Finish sample
              </button>
              <SpeakButton say={{ line: 'player.sample' }} />
            </div>
          </div>
        ) : offline || error ? (
          <div className="sample-player">
            <h2>{offline ? 'No internet right now' : error}</h2>
            <p>{offline ? 'Videos need the internet. Try again when you are back online.' : 'Press Next to go on.'}</p>
            <button type="button" className="btn btn-primary btn-big" onClick={() => onEnded(false)}>Next</button>
          </div>
        ) : (
          <YouTubePlayer
            videoId={youtubeId(video.id)}
            start={range.start}
            end={video.part ? range.end : undefined}
            captions={settings.captions}
            skipSegments={segments}
            onEnded={() => onEnded(true)}
            onError={(code) => setError(ERRORS[String(code)] ?? 'This video can’t play right now.')}
            onSkip={() => setSkipped((n) => n + 1)}
          />
        )}
      </div>
      <p className="skip-note" role="status">{skipped ? <><Icon name="skip" size={16} /> Skipped a sponsor bit</> : null}</p>
      <p className="muted">{video.summary}</p>
      <div className="footer-note">
        <YouTubeNotice />
      </div>
    </main>
  );
}
