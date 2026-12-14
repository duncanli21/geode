import { videoById } from '../catalog';
import { Icon } from './Icon';
import { SpeakButton } from './SpeakButton';

/** Whether the video at `index` of a session was a follow-along video (it lists supplies). */
export function wasFollowAlong(videoIds: string[], index: number): boolean {
  return Boolean(videoById(videoIds[index] ?? '')?.supplies?.length);
}

/**
 * After a follow-along video: a gentle nudge to show the drawing to someone at home. Nothing is
 * photographed or saved; it stays on paper.
 */
export function ShowDrawing() {
  return (
    <div className="card prompt-card" data-testid="show-drawing">
      <span className="prompt-icon">
        <Icon name="picture" />
      </span>
      <p className="grow" style={{ margin: 0, alignSelf: 'center' }}>
        Show your drawing to someone at home.
      </p>
      <SpeakButton say={{ line: 'after.show-drawing' }} label="Read aloud: show your drawing" />
    </div>
  );
}
