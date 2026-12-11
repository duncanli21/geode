// The parent PIN: what counts as a PIN, and that only a salted hash is stored.
import { describe, expect, it } from 'vitest';
import { hashPin, isValidPin, makeSalt, verifyPin } from './pin';

describe('PIN', () => {
  it('accepts only 4 digits', () => {
    expect(isValidPin('1234')).toBe(true);
    expect(isValidPin('123')).toBe(false);
    expect(isValidPin('12a4')).toBe(false);
  });
  it('stores a salted hash, not the PIN', async () => {
    const salt = makeSalt();
    const hash = await hashPin('4821', salt);
    expect(hash).not.toContain('4821');
    expect(hash).toHaveLength(64);
    expect(await verifyPin('4821', salt, hash)).toBe(true);
    expect(await verifyPin('4822', salt, hash)).toBe(false);
    expect(await hashPin('4821', makeSalt())).not.toBe(hash);
  });
});
