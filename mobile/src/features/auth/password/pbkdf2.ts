// PBKDF2-HMAC-SHA1 (RFC 8018), one 20-byte block. Only for the demo backend that keeps accounts
// on the device: a real server uses argon2id (see passwordApi.ts), never this.
import { hmacSha1 } from '../mfa/totp';

const utf8 = (text: string) => new TextEncoder().encode(text);
export const toHex = (bytes: Uint8Array) => Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
export const fromHex = (hex: string) => new Uint8Array((hex.match(/../g) ?? []).map((h) => parseInt(h, 16)));

export function pbkdf2Sha1(password: string, salt: Uint8Array, iterations: number): Uint8Array {
  const key = utf8(password);
  const first = new Uint8Array(salt.length + 4);
  first.set(salt);
  first.set([0, 0, 0, 1], salt.length); // block index 1
  let u = hmacSha1(key, first);
  const out = u.slice();
  for (let i = 1; i < iterations; i++) {
    u = hmacSha1(key, u);
    for (let j = 0; j < out.length; j++) out[j] ^= u[j];
  }
  return out;
}

/** Compares without stopping at the first difference (no timing hint about how much matched). */
export function equalBytes(a: Uint8Array, b: Uint8Array): boolean {
  let diff = a.length ^ b.length;
  for (let i = 0; i < Math.min(a.length, b.length); i++) diff |= a[i] ^ b[i];
  return diff === 0;
}
