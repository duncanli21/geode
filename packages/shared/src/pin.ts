/** The PIN is stored only as a salted PBKDF2 hash, never in plain text. */

const ITERATIONS = 100_000;

export function isValidPin(pin: string): boolean {
  return /^\d{4}$/.test(pin);
}

function toHex(bytes: ArrayBuffer | Uint8Array): string {
  return Array.from(bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function makeSalt(): string {
  return toHex(crypto.getRandomValues(new Uint8Array(16)));
}

export async function hashPin(pin: string, salt: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode(pin), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(salt), iterations: ITERATIONS },
    key,
    256,
  );
  return toHex(bits);
}

export async function verifyPin(pin: string, salt: string, hash: string): Promise<boolean> {
  if (!isValidPin(pin)) return false;
  return (await hashPin(pin, salt)) === hash;
}
