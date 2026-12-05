import {
  base32Decode,
  base32Encode,
  generateRecoveryCodes,
  generateSecret,
  hotp,
  isRecoveryCode,
  matchTotp,
  normalizeRecoveryCode,
  otpauthUri,
  sha1,
  totp,
} from './totp';

const ascii = (s: string) => Uint8Array.from(s, (c) => c.charCodeAt(0));
const hex = (bytes: Uint8Array) => Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');

// The secret of the RFC 4226 / 6238 test vectors.
const RFC_KEY = ascii('12345678901234567890');
const RFC_SECRET = base32Encode(RFC_KEY);

describe('building blocks', () => {
  it('sha1 matches the FIPS 180 vectors', () => {
    expect(hex(sha1(ascii('abc')))).toBe('a9993e364706816aba3e25717850c26c9cd0d89d');
    expect(hex(sha1(ascii('')))).toBe('da39a3ee5e6b4b0d3255bfef95601890afd80709');
    expect(hex(sha1(ascii('a'.repeat(1000))))).toBe('291e9a6c66994949b57ba5e650361e98fc36b1ba');
  });

  it('base32 round-trips and matches RFC 4648', () => {
    expect(base32Encode(ascii('foobar'))).toBe('MZXW6YTBOI');
    expect(Array.from(base32Decode('mzxw 6ytb-oi=='))).toEqual(Array.from(ascii('foobar')));
    expect(RFC_SECRET).toBe('GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ');
    expect(() => base32Decode('A1')).toThrow();
  });
});

describe('codes', () => {
  it('HOTP matches RFC 4226, appendix D', () => {
    const expected = ['755224', '287082', '359152', '969429', '338314', '254676', '287922', '162583', '399871', '520489'];
    expect(expected.map((_, counter) => hotp(RFC_KEY, counter))).toEqual(expected);
  });

  it.each([
    [59, '94287082'],
    [1111111109, '07081804'],
    [1111111111, '14050471'],
    [1234567890, '89005924'],
    [2000000000, '69279037'],
    [20000000000, '65353130'],
  ])('TOTP matches RFC 6238 at %i s', (seconds, code) => {
    expect(totp(RFC_SECRET, seconds * 1000, 8)).toBe(code);
  });

  it('accepts one step of clock drift either way, no more', () => {
    const now = 1_700_000_000_000;
    const code = totp(RFC_SECRET, now);
    expect(matchTotp(RFC_SECRET, code, now)).toBe(Math.floor(now / 30_000));
    expect(matchTotp(RFC_SECRET, code, now + 30_000)).not.toBeNull();
    expect(matchTotp(RFC_SECRET, code, now - 30_000)).not.toBeNull();
    expect(matchTotp(RFC_SECRET, code, now + 90_000)).toBeNull();
    expect(matchTotp(RFC_SECRET, '000000', now)).toBeNull();
  });
});

describe('setup material', () => {
  it('secrets are 160 random bits', () => {
    const a = generateSecret();
    expect(a).toMatch(/^[A-Z2-7]{32}$/);
    expect(generateSecret()).not.toBe(a);
  });

  it('the otpauth link names the app and the account', () => {
    expect(otpauthUri('ABC', 'Ania Nowak')).toBe(
      'otpauth://totp/Widget%20Tasker%3AAnia%20Nowak?secret=ABC&issuer=Widget%20Tasker&algorithm=SHA1&digits=6&period=30',
    );
  });

  it('recovery codes are unique, readable and forgiving to type', () => {
    const codes = generateRecoveryCodes();
    expect(codes).toHaveLength(10);
    expect(new Set(codes).size).toBe(10);
    for (const code of codes) expect(code).toMatch(/^[a-z2-9]{4}-[a-z2-9]{4}$/);
    expect(normalizeRecoveryCode(' ABCD-2345 ')).toBe('abcd2345');
    expect(isRecoveryCode('ABCD 2345')).toBe(true);
    expect(isRecoveryCode('123456')).toBe(false);
  });
});
