import { Icon } from './Icon';
import { SpeakButton } from './SpeakButton';

/**
 * Big buttons below the player for following along: pause to finish a step, go back 10 seconds,
 * and play a little slower. They sit under YouTube's player, never on top of it, and YouTube's own
 * controls stay as they are.
 */
export function DrawAlongControls({
  playing,
  slow,
  onPlayPause,
  onBack,
  onSlow,
}: {
  playing: boolean;
  slow: boolean;
  onPlayPause: () => void;
  onBack: () => void;
  onSlow: () => void;
}) {
  return (
    <div className="draw-controls" role="group" aria-label="Draw-along buttons">
      <button type="button" className="btn btn-big" onClick={onPlayPause}>
        <Icon name={playing ? 'pause' : 'play'} size={22} /> {playing ? 'Pause' : 'Play'}
      </button>
      <button type="button" className="btn btn-big" onClick={onBack}>
        <Icon name="rewind" size={22} /> Back 10 seconds
      </button>
      <button type="button" className={`btn btn-big ${slow ? 'btn-primary' : ''}`} aria-pressed={slow} onClick={onSlow}>
        <Icon name="slow" size={22} /> Slower
      </button>
      <SpeakButton
        say={{ line: 'player.draw-buttons' }}
        label="Read aloud: what these buttons do"
        className="speak-big"
      />
    </div>
  );
}
