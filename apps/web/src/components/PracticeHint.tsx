import { useEffect, useState } from 'react';
import { useReading } from '../speech/reading';
import { speak, type Utterance } from '../speech/speech';
import { Icon } from './Icon';

/** In Reading practice, a quiet hint button appears after the delay the parent chose. */
export function PracticeHint({ say }: { say: Utterance | Utterance[] }) {
  const { mode, hintSeconds } = useReading();
  const [show, setShow] = useState(false);
  useEffect(() => {
    if (mode !== 'reading-practice' || !hintSeconds) return;
    const t = setTimeout(() => setShow(true), hintSeconds * 1000);
    return () => clearTimeout(t);
  }, [mode, hintSeconds]);
  if (!show) return null;
  return (
    <button type="button" className="btn btn-quiet hint" onClick={() => speak(say)}>
      <Icon name="bulb" size={20} /> Hint
    </button>
  );
}
