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
import { DrawAlongControls } from '../components/DrawAlongControls';
import { KidHeading } from '../components/KidHeading';
import { SpeakButton } from '../components/SpeakButton';
import type { YTPlayer } from '../youtube';
import { GetReady } from './GetReady';

const ERRORS: Record<string, string> = {
  load: 'The video player could not load. Check the internet.',
  '101': 'This video can’t play here.',
  '150': 'This video can’t play here.',
  '100': 'This video is gone.',
};

/** How much slower "Slower" plays a follow-along video. */
const SLOWER_RATE = 0.75;
/** How far "Back" goes, in seconds. */
const BACK_SECONDS = 10;

/**
 * Plays one video of the session. A follow-along video (one that lists `supplies`, like a
 * draw-along) starts with the Get ready step, and gets big Pause, Back and Slower buttons below
 * the player. Its paused time is reported with `onPausedChange`, so it doesn't use up the session.
 */
export function PlayerScreen({
  session,
  settings,
  resume,
  onEnded,
  onRemember,
  onForget,
  onPausedChange,
}: {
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
  /** A follow-along video was paused (true) or plays again (false). */
  onPausedChange?: (paused: boolean) => void;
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
  // Follow-along videos: the Get ready step first, then our own buttons below the player.
  const supplies = video?.supplies?.length ? video.supplies : null;
  const [ready, setReady] = useState(!supplies);
  // The sample stand-in "plays" from the start; YouTube's player waits for the kid to press play.
  const [playing, setPlaying] = useState(Boolean(video?.sample));
  const [slow, setSlow] = useState(false);
  const player = useRef<YTPlayer | null>(null);
  // Once the video ends or the kid stops it, a late pause from the player is ignored.
  const over = useRef(false);
  useEffect(() => {
    if (!skipped) return;
    const t = setTimeout(() => setSkipped(0), 3000);
    return () => clearTimeout(t);
  }, [skipped]);
  const segments = useMemo(
    () => (settings.skipSponsors ? (video?.sponsor_segments ?? []) : []),
    [settings.skipSponsors, video],
  );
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
        <button type="button" className="btn btn-primary btn-big" onClick={() => onEnded(false)}>
          Next
        </button>
      </main>
    );
  }

  const offline = typeof navigator !== 'undefined' && !navigator.onLine && !video.sample;
  const resumed = startAt > range.start;

  /** The kid pressed Stop: remember the place, then leave. */
  const stop = () => {
    over.current = true;
    remember.current();
    onEnded(!offline && !error);
  };
  /** The video (or part) played to its end: next time starts from the top. */
  const ended = () => {
    over.current = true;
    onForget(id);
    onEnded(true);
  };
  /** Playing started or stopped, from our buttons or YouTube's own. Only follow-along pauses are reported. */
  const playingChanged = (now: boolean) => {
    if (over.current) return;
    setPlaying(now);
    if (supplies) onPausedChange?.(!now);
  };
  const playPause = () => {
    if (video.sample) return playingChanged(!playing);
    if (playing) player.current?.pauseVideo();
    else player.current?.playVideo();
  };
  const back = () => {
    const to = Math.max(range.start, position.current - BACK_SECONDS);
    position.current = to;
    if (video.sample) setSampleAt(to);
    else player.current?.seekTo(to, true);
  };
  const slower = () => {
    if (!video.sample) player.current?.setPlaybackRate(slow ? 1 : SLOWER_RATE);
    setSlow(!slow);
  };

  if (supplies && !ready) {
    return <GetReady video={{ ...video, supplies }} room={room} step={step} onReady={() => setReady(true)} />;
  }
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
          <span className="row gap-8 center-y">
            <Icon name="play" size={16} /> Carrying on from {formatPosition(startAt)}
          </span>
          <button type="button" className="btn btn-quiet" onClick={startOver}>
            <Icon name="refresh" size={18} /> Start over
          </button>
        </div>
      ) : null}

      <div className={`player-frame ${supplies ? 'with-controls' : ''}`}>
        {video.sample ? (
          <div className="sample-player sample-stage">
            <RoomIcon room={room} />
            <h2>Sample video</h2>
            <p>
              A real video plays here once the catalog has real entries. This one is {minutesOf(video.duration_s)}{' '}
              minutes long.
            </p>
            {video.part ? (
              <p data-testid="sample-range">
                Part {video.part.number} of {video.part.count}: plays from {formatPosition(range.start)} to{' '}
                {formatPosition(range.end)}
              </p>
            ) : null}
            <p data-testid="sample-position">At {formatPosition(sampleAt)}</p>
            {supplies ? (
              <p data-testid="sample-state">
                {playing ? 'Playing' : 'Paused'} · {slow ? 'Slower' : 'Normal speed'}
              </p>
            ) : null}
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
            <button type="button" className="btn btn-primary btn-big" onClick={() => onEnded(false)}>
              Next
            </button>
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
            onPlayer={(p) => (player.current = p)}
            onPlaying={playingChanged}
            onError={(code) => setError(ERRORS[String(code)] ?? 'This video can’t play right now.')}
            onSkip={() => setSkipped((n) => n + 1)}
          />
        )}
      </div>
      {supplies && !offline && !error ? (
        <DrawAlongControls playing={playing} slow={slow} onPlayPause={playPause} onBack={back} onSlow={slower} />
      ) : null}
      <p className="skip-note" role="status">
        {skipped ? (
          <>
            <Icon name="skip" size={16} /> Skipped a sponsor bit
          </>
        ) : null}
      </p>
      <p className="muted">{video.summary}</p>
      <div className="footer-note">
        <YouTubeNotice />
      </div>
    </main>
  );
}
