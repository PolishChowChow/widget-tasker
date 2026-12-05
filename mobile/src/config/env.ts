// The ONLY place that reads process.env. Expo inlines EXPO_PUBLIC_* only for static
// `process.env.EXPO_PUBLIC_X` access, so every variable is read explicitly.

export type AuthMode = 'mock' | 'oauth';

function required(name: string, value: string | undefined): string {
  if (!value) throw new Error(`Brak zmiennej środowiskowej ${name} (sprawdź plik .env)`);
  return value;
}

export const env = {
  apiUrl: required('EXPO_PUBLIC_API_URL', process.env.EXPO_PUBLIC_API_URL),
  useMocks: process.env.EXPO_PUBLIC_USE_MOCKS === 'true',
  authMode: (process.env.EXPO_PUBLIC_AUTH_MODE === 'oauth' ? 'oauth' : 'mock') as AuthMode,
  /**
   * Two-step verification (each user still turns it on in Settings). Unset: on with the demo
   * sign-in, off with real OAuth until the backend has the MFA endpoints (features/auth/mfa).
   */
  mfa: process.env.EXPO_PUBLIC_MFA
    ? process.env.EXPO_PUBLIC_MFA === 'true'
    : process.env.EXPO_PUBLIC_AUTH_MODE !== 'oauth',
  oauth: {
    google: process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID ?? '',
    microsoft: process.env.EXPO_PUBLIC_MICROSOFT_CLIENT_ID ?? '',
    github: process.env.EXPO_PUBLIC_GITHUB_CLIENT_ID ?? '',
  },
};
