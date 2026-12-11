import { describe, expect, it } from 'vitest';
import { adaptLevel, canMove, isSolved, move, newTower, nextBestMove, perfectMoves, type Pegs } from './hanoi';

describe('Tower of Hanoi', () => {
  it('starts with all disks on the first peg', () => {
    expect(newTower(3)).toEqual([[3, 2, 1], [], []]);
  });

  it('never lets a big disk sit on a small one', () => {
    let p: Pegs = newTower(3);
    p = move(p, 0, 2)!;
    expect(canMove(p, 0, 2)).toBe(false);
    expect(move(p, 0, 2)).toBeNull();
    expect(canMove(p, 1, 0)).toBe(false); // empty peg
    expect(canMove(p, 0, 0)).toBe(false);
  });

  it('knows the perfect score', () => {
    expect(perfectMoves(3)).toBe(7);
    expect(perfectMoves(5)).toBe(31);
  });

  for (const n of [3, 4, 5]) {
    it(`"Show me" solves ${n} disks in the perfect number of moves`, () => {
      let p = newTower(n);
      let moves = 0;
      while (!isSolved(p)) {
        const m = nextBestMove(p)!;
        p = move(p, m[0], m[1])!;
        expect(p).not.toBeNull();
        moves++;
      }
      expect(moves).toBe(perfectMoves(n));
      expect(nextBestMove(p)).toBeNull();
    });
  }

  it('"Show me" recovers from a messy position', () => {
    // 3 on peg 1, 2 on peg 3, 1 on peg 2: a legal but off-path position.
    let p: Pegs = [[3], [1], [2]];
    let guard = 0;
    while (!isSolved(p) && guard++ < 50) {
      const m = nextBestMove(p)!;
      p = move(p, m[0], m[1])!;
    }
    expect(isSolved(p)).toBe(true);
    expect(guard).toBeLessThan(10);
  });

  it('gets quietly harder after two solves and easier after a skip', () => {
    let l = { disks: 3, solvedInARow: 0 };
    l = adaptLevel(l, 'solved', 'auto');
    expect(l.disks).toBe(3);
    l = adaptLevel(l, 'solved', 'auto');
    expect(l.disks).toBe(4);
    l = adaptLevel(l, 'skipped', 'auto');
    expect(l).toEqual({ disks: 3, solvedInARow: 0 });
    l = adaptLevel(l, 'skipped', 'auto');
    expect(l.disks).toBe(3); // never below 3
  });

  it('stays inside the parent setting', () => {
    expect(adaptLevel({ disks: 5, solvedInARow: 1 }, 'solved', 'auto').disks).toBe(5);
    expect(adaptLevel({ disks: 3, solvedInARow: 1 }, 'solved', 'easier').disks).toBe(3);
    expect(adaptLevel({ disks: 3, solvedInARow: 0 }, 'skipped', 'harder').disks).toBe(4);
  });
});
