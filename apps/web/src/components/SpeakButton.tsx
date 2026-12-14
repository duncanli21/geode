import { useReading } from '../speech/reading';
import { speak, type Utterance } from '../speech/speech';
import { Icon } from './Icon';

/** Speaker button. Shown in Read to me and Help when tapped; hidden in Reading practice. */
export function SpeakButton({
  say,
  label = 'Read aloud',
  className = '',
}: {
  say: Utterance | Utterance[];
  label?: string;
  className?: string;
}) {
  const { mode } = useReading();
  if (mode === 'reading-practice') return null;
  return (
    <button
      type="button"
      className={`speak ${className}`}
      aria-label={label}
      onClick={(e) => {
        e.stopPropagation();
        speak(say);
      }}
    >
      <Icon name="speaker" size={20} />
    </button>
  );
}
