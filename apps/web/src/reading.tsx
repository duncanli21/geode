import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { ReadingMode } from '@kids-video/shared';
import { Icon } from './components/Icon';
import { speak, stopSpeaking, type Utterance } from './speech';

interface Reading {
  mode: ReadingMode;
  hintSeconds: number;
}

const ReadingContext = createContext<Reading>({ mode: 'help-when-tapped', hintSeconds: 30 });

export function ReadingProvider({ value, children }: { value: Reading; children: ReactNode }) {
  return <ReadingContext.Provider value={value}>{children}</ReadingContext.Provider>;
}

export const useReading = () => useContext(ReadingContext);

/** Speaker button. Shown in Read to me and Help when tapped; hidden in Reading practice. */
export function SpeakButton({ say, label = 'Read aloud', className = '' }: { say: Utterance | Utterance[]; label?: string; className?: string }) {
  const { mode } = useReading();
  if (mode === 'reading-practice') return null;
  return (
    <button type="button" className={`speak ${className}`} aria-label={label} onClick={(e) => { e.stopPropagation(); speak(say); }}>
      <Icon name="speaker" size={20} />
    </button>
  );
}

/** Reads the screen's main line when it opens, in Read to me mode only. */
export function useAutoRead(say: Utterance | Utterance[] | null, key: string) {
  const { mode } = useReading();
  useEffect(() => {
    if (mode !== 'read-to-me' || !say) return;
    const t = setTimeout(() => speak(say), 250);
    return () => {
      clearTimeout(t);
      stopSpeaking();
    };
    // `key` decides when to re-read; `say` changes identity every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, key]);
}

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

/** A kid screen's main heading: speaker button, auto-read and practice hint in one place. */
export function KidHeading({ children, say, sub, sayKey }: { children: ReactNode; say: Utterance | Utterance[]; sub?: ReactNode; sayKey: string }) {
  useAutoRead(say, sayKey);
  return (
    <div className="kid-heading">
      <div className="row gap-12 center-y">
        <h1>{children}</h1>
        <SpeakButton say={say} />
        <PracticeHint say={say} />
      </div>
      {sub ? <p className="muted">{sub}</p> : null}
    </div>
  );
}
