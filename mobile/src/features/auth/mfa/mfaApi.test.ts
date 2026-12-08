import { AxiosError, AxiosHeaders } from 'axios';
import { api } from '@/api/client';
import { httpAuthApi } from '../authApi';
import { httpMfaApi } from './mfaApi';

const grant = { provider: 'google' as const, code: 'c', redirectUri: 'mobile://' };
const failWith = (status: number) =>
  new AxiosError('fail', 'ERR_BAD_REQUEST', undefined, undefined, {
    status,
    statusText: '',
    data: {},
    headers: {},
    config: { headers: new AxiosHeaders() },
  });

afterEach(() => jest.restoreAllMocks());

describe('HTTP contract (EXPO_PUBLIC_AUTH_MODE=oauth)', () => {
  it('sign-in answers with a session, or with a challenge when MFA is on', async () => {
    const post = jest.spyOn(api, 'post');
    post.mockResolvedValueOnce({ data: { token: 't', user: { name: 'Ania' }, linkedProviders: ['google'] } });
    expect(await httpAuthApi.signIn(grant)).toMatchObject({ kind: 'session', session: { token: 't', demo: false } });

    post.mockResolvedValueOnce({ data: { mfaRequired: true, challengeToken: 'ch', expiresAt: '2026-12-04T10:05:00Z' } });
    expect(await httpAuthApi.signIn(grant)).toEqual({
      kind: 'mfa',
      challenge: { token: 'ch', expiresAt: '2026-12-04T10:05:00Z' },
    });
    expect(post).toHaveBeenLastCalledWith('/auth/google/exchange', grant);
  });

  it('verify sends the challenge with the code and returns the session', async () => {
    const post = jest
      .spyOn(api, 'post')
      .mockResolvedValue({ data: { token: 't2', user: { name: 'Ania' }, linkedProviders: ['google'] } });
    const session = await httpMfaApi.verify({ token: 'ch', expiresAt: '' }, '123456');
    expect(post).toHaveBeenCalledWith('/auth/mfa/verify', { challengeToken: 'ch', code: '123456' });
    expect(session).toMatchObject({ token: 't2', demo: false });
  });

  it.each([
    [401, 'mfaInvalidCode'],
    [410, 'mfaChallengeExpired'],
    [429, 'mfaTooManyAttempts'],
  ])('status %i becomes %s', async (status, code) => {
    jest.spyOn(api, 'post').mockRejectedValue(failWith(status));
    await expect(httpMfaApi.verify({ token: 'ch', expiresAt: '' }, '123456')).rejects.toMatchObject({ code });
  });

  it('sign-out ends the session on the server', async () => {
    const post = jest.spyOn(api, 'post').mockResolvedValue({ data: undefined });
    await httpAuthApi.signOut({ token: 't', user: { name: 'A' }, linkedProviders: [], demo: false });
    expect(post).toHaveBeenCalledWith('/auth/sign-out');
  });

  it('other errors pass through (e.g. no connection)', async () => {
    const offline = new AxiosError('Network Error', 'ERR_NETWORK');
    jest.spyOn(api, 'get').mockRejectedValue(offline);
    await expect(httpMfaApi.status({ token: 't', user: { name: 'A' }, linkedProviders: [], demo: false })).rejects.toBe(offline);
  });
});
