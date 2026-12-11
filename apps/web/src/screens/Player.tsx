import { useEffect, useMemo, useRef, useState } from 'react';
import {
  formatPosition,
  minutesOf,
  playRange,
  resumePosition,
  youtubeId,
  type ActiveSession,
  type ResumeMap,
  type Settings,
} from '@geode/shared';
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

export function PlayerScreen({ session, settings, resume, onEnded, onRemember, onForget }: {
  session: ActiveSession;
  settings: Settings;
  /** Where videos were stopped partway, to carry on from. */
  resume: ResumeMap;
  /** `watched` is false when the video never played (unavailable, offline or an error). */
  onEnded: (watched: boolean) => void;
  /** The kid stopped partway, or left the app: remember where (or forget, if too near the start or end). */
  onRemember: (id: string, positionS: number, start: number, end: number) => void;
  /** The video ended, or the kid chose Start over: next time starts from the top. */
  onForget: (id: string) => void;
}) {
  const id = session.videoIds[session.index]!;
  const video = videoById(id);
  const room = roomById(session.roomId);
  // A part of a long video plays only its own stretch of the video.
  const range = video ? playRange(video) : { start: 0, end: 0 };
  // Carry on from where the kid stopped last time, if they stopped partway.
  const [startAt, setStartAt] = useState(() => resumePosition(resume, id, range.start, range.end) ?? range.start);
  // The latest place the player reported. It starts where playing starts.
  const position = useRef(startAt);
  // The stand-in player for samples has no clock of its own; this is where it pretends to be.
  const [sampleAt, setSampleAt] = useState(startAt);
  const [error, setError] = useState<string | null>(null);
  const [skipped, setSkipped] = useState(0);
  useEffect(() => {
    if (!skipped) return;
    const t = setTimeout(() => setSkipped(0), 3000);
    return () => clearTimeout(t);
  }, [skipped]);
  const segments = useMemo(() => (settings.skipSponsors ? video?.sponsor_segments ?? [] : []), [settings.skipSponsors, video]);
  const step = `Video ${session.index + 1} of ${session.videoIds.length}`;

  // Leaving the app mid-video (switching apps, locking the tablet) remembers the place too.
  const remember = useRef(() => onRemember(id, position.current, range.start, range.end));
  remember.current = () => onRemember(id, position.current, range.start, range.end);
  useEffect(() => {
    const onHide = () => document.visibilityState === 'hidden' && remember.current();
    document.addEventListener('visibilitychange', onHide);
    return () => document.removeEventListener('visibilitychange', onHide);
  }, []);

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
  const resumed = startAt > range.start;

  /** The kid pressed Stop: remember the place, then leave. */
  const stop = () => {
    remember.current();
    onEnded(!offline && !error);
  };
  /** The video (or part) played to its end: next time starts from the top. */
  const ended = () => {
    onForget(id);
    onEnded(true);
  };
  const startOver = () => {
    onForget(id);
    position.current = range.start;
    setStartAt(range.start);
    setSampleAt(range.start);
  };

  const headingSay = `${step}. ${video.title}.${video.part ? ` ${video.part.title}.` : ''}${resumed ? ' Carrying on where you left off.' : ''}`;

  return (
    <main className="screen">
      <div className="top-bar">
        <KidHeading
          sayKey={`play-${session.index}`}
          say={{ text: headingSay }}
          sub={video.part ? `${step} · ${video.part.title}` : step}
        >
          <span style={{ fontSize: '1.5rem' }}>{video.title}</span>
        </KidHeading>
        <button type="button" className="btn" onClick={stop}>
          <Icon name="stop" size={18} /> Stop video
        </button>
      </div>

      {resumed ? (
        <div className="row gap-12 center-y wrap resume-bar" role="status">
          <span className="row gap-8 center-y"><Icon name="play" size={16} /> Carrying on from {formatPosition(startAt)}</span>
          <button type="button" className="btn btn-quiet" onClick={startOver}>
            <Icon name="refresh" size={18} /> Start over
          </button>
        </div>
      ) : null}

      <div className="player-frame">
        {video.sample ? (
          <div className="sample-player sample-stage">
            <RoomIcon room={room} />
            <h2>Sample video</h2>
            <p>A real video plays here once the catalog has real entries. This one is {minutesOf(video.duration_s)} minutes long.</p>
            {video.part ? (
              <p data-testid="sample-range">Part {video.part.number} of {video.part.count}: plays from {formatPosition(range.start)} to {formatPosition(range.end)}</p>
            ) : null}
            <p data-testid="sample-position">At {formatPosition(sampleAt)}</p>
            <div className="row gap-12 center-y wrap" style={{ justifyContent: 'center' }}>
              <button type="button" className="btn btn-primary btn-big" onClick={ended}>
                <Icon name="check" size={20} /> Finish sample
              </button>
              {/* Stands in for watching partway, so the tests can stop in the middle. */}
              <button
                type="button"
                className="btn"
                onClick={() => {
                  position.current = Math.round((range.start + range.end) / 2);
                  setSampleAt(position.current);
                }}
              >
                <Icon name="skip" size={18} /> Skip to the middle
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
            start={startAt}
            end={video.part ? range.end : undefined}
            captions={settings.captions}
            skipSegments={segments}
            onEnded={ended}
            onProgress={(s) => (position.current = s)}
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
