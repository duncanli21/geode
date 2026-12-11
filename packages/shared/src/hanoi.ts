import type { PuzzleDifficulty } from './types';

/** Each peg lists disk sizes from bottom to top. Bigger number, bigger disk. */
export type Pegs = number[][];

export const MIN_DISKS = 3;
export const MAX_DISKS = 5;

export function newTower(disks: number): Pegs {
  const first: number[] = [];
  for (let d = disks; d >= 1; d--) first.push(d);
  return [first, [], []];
}

function top(peg: number[] | undefined): number | undefined {
  return peg && peg.length ? peg[peg.length - 1] : undefined;
}

export function canMove(pegs: Pegs, from: number, to: number): boolean {
  if (from === to) return false;
  const disk = top(pegs[from]);
  if (disk === undefined) return false;
  const target = top(pegs[to]);
  return target === undefined || target > disk;
}

/** Returns the new pegs, or null if the move breaks the rules. */
export function move(pegs: Pegs, from: number, to: number): Pegs | null {
  if (!canMove(pegs, from, to)) return null;
  const disk = top(pegs[from])!;
  return pegs.map((p, i) => (i === from ? p.slice(0, -1) : i === to ? [...p, disk] : [...p]));
}

export function diskCount(pegs: Pegs): number {
  return pegs.reduce((a, p) => a + p.length, 0);
}

export function isSolved(pegs: Pegs): boolean {
  return pegs[2]!.length === diskCount(pegs);
}

/** Fewest moves possible: 2^n − 1. */
export function perfectMoves(disks: number): number {
  return 2 ** disks - 1;
}

/**
 * The best next move from any legal position toward all disks on the last peg.
 * Used by "Show me". Returns null when solved.
 */
export function nextBestMove(pegs: Pegs): [number, number] | null {
  const where = new Map<number, number>();
  pegs.forEach((p, i) => p.forEach((d) => where.set(d, i)));
  const n = diskCount(pegs);
  // Move disks 1..k onto `target`; return the first move needed, or null if already there.
  const firstMove = (k: number, target: number): [number, number] | null => {
    for (let d = k; d >= 1; d--) {
      const at = where.get(d)!;
      if (at !== target) {
        const other = 3 - at - target;
        // Smaller disks must first get out of the way, onto the third peg.
        return firstMove(d - 1, other) ?? [at, target];
      }
    }
    return null;
  };
  return firstMove(n, 2);
}

/** Quiet difficulty: two solves in a row → one more disk; a skip → one fewer. The kid never sees a level. */
export interface TowerLevel {
  disks: number;
  solvedInARow: number;
}

export function rangeFor(difficulty: PuzzleDifficulty): [number, number] {
  if (difficulty === 'easier') return [3, 3];
  if (difficulty === 'harder') return [4, 5];
  return [MIN_DISKS, MAX_DISKS];
}

export function clampLevel(level: TowerLevel, difficulty: PuzzleDifficulty): TowerLevel {
  const [lo, hi] = rangeFor(difficulty);
  return { ...level, disks: Math.min(hi, Math.max(lo, level.disks)) };
}

export function adaptLevel(level: TowerLevel, outcome: 'solved' | 'skipped', difficulty: PuzzleDifficulty): TowerLevel {
  let next: TowerLevel;
  if (outcome === 'solved') {
    const streak = level.solvedInARow + 1;
    next = streak >= 2 ? { disks: level.disks + 1, solvedInARow: 0 } : { disks: level.disks, solvedInARow: streak };
  } else {
    next = { disks: level.disks - 1, solvedInARow: 0 };
  }
  return clampLevel(next, difficulty);
}
