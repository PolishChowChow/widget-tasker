import { api } from '@/api/client';
import { env } from '@/config/env';
import { mockMfaBackend } from './mfa/mfaApi';
import type { SignInResult } from './mfa/types';
import { PROVIDERS } from './providers';
import type { AuthorizationGrant, ProviderId, Session } from './types';

/**
 * Talks to the backend about identity. The backend has email + password accounts and sessions
 * (server/src/auth) but no provider sign-in yet, so the default (EXPO_PUBLIC_AUTH_MODE=mock)
 * keeps a local demo session. The HTTP variant documents the contract for the provider routes.
 */
export interface AuthApi {
  /** A session, or an MFA challenge when the account has a second factor (see mfa/mfaApi.ts). */
  signIn(grant: AuthorizationGrant): Promise<SignInResult>;
  link(session: Session, grant: AuthorizationGrant): Promise<Session>;
  unlink(session: Session, provider: ProviderId): Promise<Session>;
  /** Ends the session on the server, so the token stops working there too. */
  signOut(session: Session): Promise<void>;
}

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export const mockAuthApi: AuthApi = {
  async signIn(grant) {
    await delay(350);
    const session: Session = {
      token: `demo-token-${grant.provider}`,
      user: { name: `Gość (${PROVIDERS[grant.provider].label})` },
      linkedProviders: [grant.provider],
      demo: true,
    };
    const challenge = await mockMfaBackend.challengeFor(session);
    return challenge ? { kind: 'mfa', challenge } : { kind: 'session', session };
  },
  async link(session, grant) {
    await delay(250);
    if (session.linkedProviders.includes(grant.provider)) return session;
    return { ...session, linkedProviders: [...session.linkedProviders, grant.provider] };
  },
  async unlink(session, provider) {
    await delay(150);
    return { ...session, linkedProviders: session.linkedProviders.filter((p) => p !== provider) };
  },
  async signOut() {},
};

type SessionResponse = Omit<Session, 'demo'>;
/** What every sign-in endpoint answers (provider, email + password): a session or an MFA challenge. */
export type ExchangeResponse = SessionResponse | { mfaRequired: true; challengeToken: string; expiresAt: string };

export function toSignInResult(data: ExchangeResponse): SignInResult {
  if ('mfaRequired' in data) {
    return { kind: 'mfa', challenge: { token: data.challengeToken, expiresAt: data.expiresAt } };
  }
  return { kind: 'session', session: { ...data, demo: false } };
}

export const httpAuthApi: AuthApi = {
  async signIn(grant) {
    const { data } = await api.post<ExchangeResponse>(`/auth/${grant.provider}/exchange`, grant);
    return toSignInResult(data);
  },
  async link(session, grant) {
    const { data } = await api.post<SessionResponse>(`/auth/links/${grant.provider}`, grant);
    return { ...session, ...data };
  },
  async unlink(session, provider) {
    const { data } = await api.delete<SessionResponse>(`/auth/links/${provider}`);
    return { ...session, ...data };
  },
  async signOut() {
    await api.post('/auth/sign-out');
  },
};

export const authApi: AuthApi = env.authMode === 'mock' ? mockAuthApi : httpAuthApi;
