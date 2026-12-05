import type { AuthMode } from '@/config/env';

// authorize() reads env at call time through the module; each test loads it with a different env.
function loadAuthorize(authMode: AuthMode, clientIds: Partial<Record<'google' | 'microsoft' | 'github', string>> = {}) {
  let mod!: typeof import('./authorize');
  jest.isolateModules(() => {
    jest.doMock('@/config/env', () => ({
      env: { apiUrl: 'http://test.local/api', useMocks: false, authMode, mfa: false, oauth: { google: '', microsoft: '', github: '', ...clientIds } },
    }));
    // isolateModules needs a synchronous load, so a dynamic import() will not do here.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    mod = require('./authorize');
  });
  return mod;
}

afterEach(() => jest.dontMock('@/config/env'));

it('mock mode returns a demo grant without opening a browser', async () => {
  const { authorize } = loadAuthorize('mock');
  expect(await authorize('github')).toEqual({ provider: 'github', code: 'demo-github', redirectUri: 'mobile://oauth' });
});

it('oauth mode without a client ID names the missing variable', async () => {
  const { authorize } = loadAuthorize('oauth');
  // An AppError: the message is picked in the user's language when shown.
  await expect(authorize('google')).rejects.toMatchObject({
    code: 'providerNotConfigured',
    params: ['Google', 'EXPO_PUBLIC_GOOGLE_CLIENT_ID'],
  });
  await expect(authorize('microsoft')).rejects.toMatchObject({ params: ['Microsoft', 'EXPO_PUBLIC_MICROSOFT_CLIENT_ID'] });
});
