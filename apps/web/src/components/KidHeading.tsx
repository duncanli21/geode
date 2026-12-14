import type { ReactNode } from 'react';
import { useAutoRead } from '../speech/reading';
import type { Utterance } from '../speech/speech';
import { PracticeHint } from './PracticeHint';
import { SpeakButton } from './SpeakButton';

/** A kid screen's main heading: speaker button, auto-read and practice hint in one place. */
export function KidHeading({
  children,
  say,
  sub,
  sayKey,
}: {
  children: ReactNode;
  say: Utterance | Utterance[];
  sub?: ReactNode;
  sayKey: string;
}) {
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
