import type { AuthMode } from '../env';

export type { AuthMode };

export const env = {
  apiUrl: 'http://test.local/api',
  useMocks: false,
  authMode: 'mock' as AuthMode,
  mfa: true,
  oauth: { google: '', microsoft: '', github: '' },
};
