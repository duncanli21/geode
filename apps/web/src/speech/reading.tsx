import { createContext, useContext, useEffect, type ReactNode } from 'react';
import type { ReadingMode } from '@geode/shared';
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
