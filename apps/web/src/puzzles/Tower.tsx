import { useState } from 'react';
import {
  isSolved,
  move,
  newTower,
  nextBestMove,
  perfectMoves,
  type Pegs,
  type PuzzleResult,
  type ScoresMode,
} from '@geode/shared';
import { Icon } from '../components/Icon';
import { SpeakButton } from '../components/SpeakButton';
import type { Bests } from '../db';

const PEG_NAMES = ['left', 'middle', 'right'];

/** Tower of Hanoi. Pure visual logic, no reading needed. */
export function Tower({
  disks,
  scores,
  players,
  bests,
  onDone,
}: {
  disks: number;
  scores: ScoresMode;
  players: string[];
  bests: Bests;
  onDone: (r: PuzzleResult) => void;
}) {
  const [pegs, setPegs] = useState<Pegs>(() => newTower(disks));
  const [held, setHeld] = useState(-1);
  const [moves, setMoves] = useState(0);
  const [msg, setMsg] = useState('Tap a peg to pick up its top disk.');
  const [hint, setHint] = useState<[number, number] | null>(null);
  const [status, setStatus] = useState<'playing' | 'solved' | 'who' | 'skipped'>('playing');

  const perfect = perfectMoves(disks);
  const familyMode = scores === 'family' && players.length > 0;
  const myBest = bests[`${disks}:`];
  const over = status !== 'playing';

  const finishSolved = (m: number) => {
    let text = `Solved in ${m} moves.`;
    if (scores !== 'off') {
      if (m === perfect) text = `Perfect! ${perfect} moves is the fewest possible.`;
      else if (!familyMode && (!myBest || m < myBest)) text = `New personal best: ${m} moves! Can you hit ${perfect}?`;
      else text = `Solved in ${m} moves. Can you hit ${perfect}?`;
    }
    setMsg(text);
    if (familyMode) setStatus('who');
    else {
      setStatus('solved');
      onDone({ outcome: 'solved', disks, moves: m, player: '' });
    }
  };

  const tap = (i: number) => {
    if (over) return;
    setHint(null);
    if (held === -1) {
      if (pegs[i]!.length) {
        setHeld(i);
        setMsg('Now tap the peg where it goes.');
      }
      return;
    }
    if (held === i) {
      setHeld(-1);
      setMsg('Tap a peg to pick up its top disk.');
      return;
    }
    const next = move(pegs, held, i);
    setHeld(-1);
    if (!next) {
      setMsg('That disk is too big for there. Try another peg.');
      return;
    }
    const m = moves + 1;
    setPegs(next);
    setMoves(m);
    if (isSolved(next)) finishSolved(m);
    else setMsg('Nice. Pick up the next disk.');
  };

  const showMe = () => {
    const m = nextBestMove(pegs);
    if (!m) return;
    setHeld(-1);
    setHint(m);
    setMsg(`Try moving the top disk from the ${PEG_NAMES[m[0]]} peg to the ${PEG_NAMES[m[1]]} peg.`);
  };

  const startOver = () => {
    setPegs(newTower(disks));
    setHeld(-1);
    setMoves(0);
    setHint(null);
    setMsg('Tap a peg to pick up its top disk.');
  };

  const skip = () => {
    setStatus('skipped');
    setHeld(-1);
    setHint(null);
    setMsg('Skipped. That is fine.');
    onDone({ outcome: 'skipped', disks, moves, player: '' });
  };

  const pickPlayer = (name: string) => {
    setStatus('solved');
    onDone({ outcome: 'solved', disks, moves, player: name });
  };

  const maxWidth = 100;
  return (
    <section className="card tower" aria-labelledby="tower-title">
      <div className="row between center-y gap-12">
        <div className="row gap-12 center-y">
          <span className="prompt-icon">
            <Icon name="tower" />
          </span>
          <h2 id="tower-title">Brain break</h2>
        </div>
        <SpeakButton say={{ line: 'puzzle.how' }} label="How to play" />
      </div>
      <p className="muted small">Move the tower to the right peg. Big disks never sit on small ones.</p>

      <div className="pegs">
        {pegs.map((p, i) => {
          const top = p[p.length - 1];
          const cls = [
            'peg',
            held === i ? 'held' : '',
            hint?.[0] === i ? 'hint-from' : '',
            hint?.[1] === i ? 'hint-to' : '',
          ].join(' ');
          return (
            <button
              key={i}
              type="button"
              className={cls}
              disabled={over}
              aria-pressed={held === i}
              aria-label={`${PEG_NAMES[i]} peg, ${p.length} ${p.length === 1 ? 'disk' : 'disks'}${top ? `, top disk size ${top}` : ''}`}
              onClick={() => tap(i)}
            >
              {p.map((d, k) => (
                <span
                  key={d}
                  className={`disk ${held === i && k === p.length - 1 ? 'lifted' : ''}`}
                  style={{ width: `${30 + (d / 5) * (maxWidth - 30)}%`, background: `var(--disk-${d})` }}
                />
              ))}
            </button>
          );
        })}
      </div>

      <p className={`puzzle-msg ${status === 'solved' || status === 'who' ? 'win' : ''}`} aria-live="polite">
        {msg}
      </p>

      {scores !== 'off' ? (
        <div className="score-row" data-testid="tower-score">
          <span>
            Moves <b>{moves}</b>
          </span>
          {!familyMode ? (
            <span>
              Best <b>{myBest ?? '—'}</b>
            </span>
          ) : null}
          <span>
            Perfect <b>{perfect}</b>
          </span>
        </div>
      ) : null}

      {status === 'who' ? (
        <div className="col gap-8">
          <strong>Who solved it?</strong>
          <div className="row gap-8 wrap">
            {players.map((p) => (
              <button key={p} type="button" className="btn" onClick={() => pickPlayer(p)}>
                {p}
              </button>
            ))}
            <button type="button" className="btn btn-quiet" onClick={() => pickPlayer('')}>
              Don’t save
            </button>
          </div>
        </div>
      ) : null}

      {familyMode && status !== 'who' ? <FamilyBoard disks={disks} players={players} bests={bests} /> : null}

      {!over ? (
        <div className="row gap-8 wrap">
          <button type="button" className="btn" onClick={showMe}>
            <Icon name="eye" size={18} /> Show me
          </button>
          <button type="button" className="btn" onClick={startOver} disabled={moves === 0}>
            <Icon name="refresh" size={18} /> Start over
          </button>
          <button type="button" className="btn btn-quiet" onClick={skip}>
            <Icon name="skip" size={18} /> Skip
          </button>
        </div>
      ) : null}
    </section>
  );
}

function FamilyBoard({ disks, players, bests }: { disks: number; players: string[]; bests: Bests }) {
  const rows = players
    .map((p) => ({ p, best: bests[`${disks}:${p}`] }))
    .filter((r) => r.best !== undefined)
    .sort((a, b) => a.best! - b.best!);
  if (!rows.length) return null;
  return (
    <div className="col gap-8">
      <strong>Family best, {disks} disks</strong>
      <ol style={{ margin: 0, paddingLeft: '1.3em' }}>
        {rows.map((r) => (
          <li key={r.p}>
            {r.p}: {r.best} moves
          </li>
        ))}
      </ol>
    </div>
  );
}
