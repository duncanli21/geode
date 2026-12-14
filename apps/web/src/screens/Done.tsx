import { dayNumber, minutesOf, videosReached, type ActiveSession, type Settings } from '@geode/shared';
import { roomById, videoById } from '../catalog';
import { Icon } from '../components/Icon';
import { KidHeading } from '../components/KidHeading';
import { SpeakButton } from '../components/SpeakButton';
import { ShowDrawing, wasFollowAlong } from '../components/ShowDrawing';

/** The clear end. Nothing here leads to more video. */
export function DoneScreen({
  session,
  settings,
  sessionsLeft,
  onFinish,
}: {
  session: ActiveSession;
  settings: Settings;
  sessionsLeft: number;
  onFinish: () => void;
}) {
  const room = roomById(session.roomId);
  const watched = videosReached(session);
  const minutes = session.videoIds.slice(0, watched).reduce((a, id) => a + (videoById(id)?.duration_s ?? 0), 0);
  const summary = `You watched ${watched} ${watched === 1 ? 'video' : 'videos'}, about ${minutesOf(minutes)} minutes.`;
  const leftText =
    sessionsLeft === 0
      ? 'No sessions left today.'
      : sessionsLeft === 1
        ? '1 session left today.'
        : `${sessionsLeft} sessions left today.`;
  // A different challenge each day, the same one all (local) day. session.day is the kid's
  // own calendar day when the session started, so the challenge changes at their midnight.
  const day = dayNumber(session.day);
  // The last video reached was a draw-along: a gentle nudge to show the drawing.
  const drew = wasFollowAlong(session.videoIds, watched - 1);
  const challenge =
    settings.challenge && room?.challenges.length ? room.challenges[day % room.challenges.length] : null;

  return (
    <main className="screen narrow">
      <div className="col gap-16 center-y" style={{ textAlign: 'center' }}>
        <div className="big-check" aria-hidden="true">
          <Icon name="check" size={36} />
        </div>
        <KidHeading
          sayKey="done"
          say={[{ line: 'done.title' }, { text: summary }, ...(drew ? [{ line: 'after.show-drawing' as const }] : [])]}
          sub={summary}
        >
          Session complete
        </KidHeading>
      </div>

      {drew ? <ShowDrawing /> : null}

      {settings.takeawayPrompt ? (
        <div className="card prompt-card">
          <span className="prompt-icon">
            <Icon name="chat" />
          </span>
          <div className="col gap-8 grow">
            <h2>Tell someone</h2>
            <p>One cool thing you learned. Say it out loud.</p>
          </div>
          <SpeakButton say={{ line: 'done.takeaway' }} label="Read aloud: tell someone" />
        </div>
      ) : null}

      {challenge ? (
        <div className="card prompt-card">
          <span className="prompt-icon">
            <Icon name="hand" />
          </span>
          <div className="col gap-8 grow">
            <h2>Try this</h2>
            <p>{challenge}</p>
          </div>
          <SpeakButton say={{ text: `Try this. ${challenge}` }} label="Read aloud: try this" />
        </div>
      ) : null}

      <p className="muted" style={{ textAlign: 'center' }} data-testid="sessions-left">
        {leftText}
      </p>
      <button type="button" className="btn btn-primary btn-big" onClick={onFinish}>
        <Icon name="check" size={20} /> Done
      </button>
    </main>
  );
}
