import { AxiosError, AxiosHeaders } from 'axios';
import { api } from '@/api/client';
import { httpPasswordApi } from './passwordApi';
import { equalBytes, pbkdf2Sha1, toHex } from './pbkdf2';
import { displayName, validateEmail, validatePassword } from './validation';

const bytes = (text: string) => new TextEncoder().encode(text);

describe('PBKDF2-HMAC-SHA1 (demo backend)', () => {
  // RFC 6070 test vectors.
  it.each([
    [1, '0c60c80f961f0e71f3a9b524af6012062fe037a6'],
    [2, 'ea6c014dc72d6f8ccd1ed92ace1d41f0d8de8957'],
    [4096, '4b007901b765489abead49d926f721d065a429c1'],
  ])('%i iterations', (iterations, expected) => {
    expect(toHex(pbkdf2Sha1('password', bytes('salt'), iterations))).toBe(expected);
  });

  it('compares the whole hash', () => {
    expect(equalBytes(bytes('abc'), bytes('abc'))).toBe(true);
    expect(equalBytes(bytes('abc'), bytes('abd'))).toBe(false);
    expect(equalBytes(bytes('abc'), bytes('ab'))).toBe(false);
  });
});

describe('form rules', () => {
  it('email', () => {
    expect(validateEmail('  ')).toBe('emailRequired');
    expect(validateEmail('ania@')).toBe('emailInvalid');
    expect(validateEmail(' Ania@Example.com ')).toBeNull();
  });

  it('signing in only needs something typed; a new password needs 8+ characters, not the email', () => {
    expect(validatePassword('', 'signIn')).toBe('passwordRequired');
    expect(validatePassword('short', 'signIn')).toBeNull();
    expect(validatePassword('short', 'signUp')).toBe('passwordTooShort');
    expect(validatePassword('x'.repeat(129), 'signUp')).toBe('passwordTooLong');
    expect(validatePassword('Ania@Example.com', 'signUp', 'ania@example.com')).toBe('passwordIsEmail');
    // No composition rules: a passphrase of plain words is fine.
    expect(validatePassword('kawa z mlekiem', 'signUp', 'ania@example.com')).toBeNull();
  });

  it('counts characters, not UTF-16 units', () => {
    expect(validatePassword('🍫🍫🍫🍫🍫🍫🍫', 'signUp')).toBe('passwordTooShort');
  });

  it('a new account without a name is called by its email', () => {
    expect(displayName('  ', 'ania.k@example.com')).toBe('ania.k');
    expect(displayName(' Ania ', 'ania.k@example.com')).toBe('Ania');
  });
});

describe('HTTP contract (EXPO_PUBLIC_AUTH_MODE=oauth)', () => {
  const failWith = (status: number) =>
    new AxiosError('fail', 'ERR_BAD_REQUEST', undefined, undefined, {
      status,
      statusText: '',
      data: {},
      headers: {},
      config: { headers: new AxiosHeaders() },
    });

  afterEach(() => jest.restoreAllMocks());

  it('sign-in posts the credentials and answers with a session or an MFA challenge', async () => {
    const post = jest.spyOn(api, 'post');
    post.mockResolvedValueOnce({ data: { token: 't', user: { name: 'Ania', email: 'a@b.pl' }, linkedProviders: [], hasPassword: true } });
    expect(await httpPasswordApi.signIn({ email: ' a@b.pl ', password: 'pw' })).toMatchObject({
      kind: 'session',
      session: { token: 't', hasPassword: true, demo: false },
    });
    expect(post).toHaveBeenLastCalledWith('/auth/password/sign-in', { email: 'a@b.pl', password: 'pw' });

    post.mockResolvedValueOnce({ data: { mfaRequired: true, challengeToken: 'ch', expiresAt: 'x' } });
    expect(await httpPasswordApi.signIn({ email: 'a@b.pl', password: 'pw' })).toEqual({
      kind: 'mfa',
      challenge: { token: 'ch', expiresAt: 'x' },
    });
  });

  it('sign-up sends the name (or the email before "@")', async () => {
    const post = jest.spyOn(api, 'post').mockResolvedValue({ data: { token: 't', user: { name: 'ania' }, linkedProviders: [] } });
    await httpPasswordApi.signUp({ name: '', email: 'ania@b.pl', password: 'long enough' });
    expect(post).toHaveBeenCalledWith('/auth/password/sign-up', { name: 'ania', email: 'ania@b.pl', password: 'long enough' });
  });

  it.each([
    [401, 'invalidCredentials'],
    [409, 'emailTaken'],
    [404, 'passwordSignInUnavailable'],
    [429, 'tooManySignInAttempts'],
  ])('status %i becomes %s', async (status, code) => {
    jest.spyOn(api, 'post').mockRejectedValue(failWith(status));
    await expect(httpPasswordApi.signIn({ email: 'a@b.pl', password: 'pw' })).rejects.toMatchObject({ code });
  });
});
