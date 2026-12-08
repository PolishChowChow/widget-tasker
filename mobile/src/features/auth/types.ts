export type ProviderId = 'google' | 'microsoft' | 'github';

export interface User {
  name: string;
  email?: string;
}

export interface Session {
  token: string;
  user: User;
  /** Sign-in methods attached to this account; the user can add more later in settings. */
  linkedProviders: ProviderId[];
  /** The account also signs in with its email and password (user.email). */
  hasPassword?: boolean;
  /** true for the local demo session (EXPO_PUBLIC_AUTH_MODE=mock). */
  demo: boolean;
}

/** What the OAuth provider gave us; the backend exchanges it for a session. */
export interface AuthorizationGrant {
  provider: ProviderId;
  code: string;
  codeVerifier?: string;
  redirectUri: string;
}
