import { isAxiosError } from 'axios';
import { api } from '@/api/client';
import { env } from '@/config/env';
import { AppError } from '@/lib/errors';
import { storage } from '@/lib/storage';
import { type ExchangeResponse, toSignInResult } from '../authApi';
import { mockMfaBackend } from '../mfa/mfaApi';
import type { SignInResult } from '../mfa/types';
import { randomBytes } from '../mfa/totp';
import type { Session } from '../types';
import { equalBytes, fromHex, pbkdf2Sha1, toHex } from './pbkdf2';
import { displayName, normalizeEmail } from './validation';

/*
 * Signing in with an email address and a password, next to Google / Microsoft / GitHub.
 *
 * The app has the whole flow: create an account, sign in, the MFA step when it is on (same
 * challenge as for providers), and the account shown in Settings → linked accounts. With
 * EXPO_PUBLIC_AUTH_MODE=oauth the app calls the HTTP contract below, which the API implements
 * (server/src/auth: option A with scrypt, sessions as hashed opaque tokens, rate limits; MFA not
 * yet). With AUTH_MODE=mock the demo backend below keeps accounts on the device instead.
 *
 * ── HTTP contract (API v1, under /api/v1) ──────────────────────────────────────────────────
 *   POST /auth/password/sign-in  { email, password }
 *        → 200 Session, or 200 { mfaRequired: true, challengeToken, expiresAt } (see mfa/mfaApi.ts)
 *        → 401 wrong email OR password (one answer for both: no hint which accounts exist)
 *        → 429 too many attempts (Retry-After header)
 *   POST /auth/password/sign-up  { name, email, password }
 *        → 201 Session (or the MFA answer above, if the server requires MFA from day one)
 *        → 409 the email already has an account
 *        → 400 password rules: 8–128 characters, not the email itself, not a known breached one
 *   Session.hasPassword = true and user.email are set for accounts that have a password.
 *   Next steps, not used by the app yet:
 *   POST /auth/password/forgot   { email } → 202 always (the mail goes out only if the account exists)
 *   POST /auth/password/reset    { token, password } → 204, signs out every other session
 *   POST /auth/password          { email, password } (signed in) → 200 Session: a password for
 *                                an account created with a provider
 *
 * ── How the backend can implement it (NestJS) ──────────────────────────────────────────────
 * A. Accounts in the API (what the contract describes).
 *    - @nestjs/authentication (first-party) for the strategy and the session; a global guard so
 *      every route needs a session unless marked public.
 *    - Table users (id, email UNIQUE stored lower-case, name, password_hash NULL for provider-only
 *      accounts, email_verified_at, created_at) plus user_identities (user_id, provider, subject)
 *      for Google / Microsoft / GitHub, via a TypeORM migration. tasks gets a user_id column:
 *      today the list is shared by everyone who reaches the API.
 *    - Hashing: argon2id (`@node-rs/argon2`, OWASP: m=19 MiB, t=2, p=1), the parameters stored in
 *      the hash so they can be raised later (rehash on the next sign-in).
 *    - Timing: when no user has the email, still verify against a fixed dummy hash, so the
 *      answer takes as long as for a wrong password (no account enumeration by timing).
 *    - Rate limits with @nestjs/throttler: per IP and per email (e.g. 5 per 10 min), then 429.
 *    - Breached passwords: Have I Been Pwned "range" API (k-anonymity, only 5 hash characters
 *      leave the server) at sign-up and on password change.
 *    - Sessions: random opaque tokens stored hashed (sessions table, revocable), or a short JWT
 *      plus a rotating refresh token. Sign-out and password reset revoke them.
 *    - Email verification and reset links with @nestjs/mail: random single-use tokens, stored
 *      hashed, valid ~30 minutes.
 * B. Same as A with Node's built-in crypto.scrypt instead of argon2 (no native module to build
 *    in the Docker image): N=2^17, r=8, p=1, compared with crypto.timingSafeEqual.
 * C. An identity server (Keycloak, Authentik, Zitadel, Auth0, Supabase Auth). It stores the
 *    passwords and handles registration, verification, reset and MFA; the API only verifies its
 *    JWTs (JWKS). The app should then open its hosted sign-in page through authorize.ts like the
 *    other providers: posting the password to it directly (the "password grant") is deprecated.
 * D. No passwords at all: magic links or one-time codes by email (@nestjs/mail), or passkeys
 *    (@simplewebauthn/server). Nothing to leak or reuse; needs working mail / an HTTPS domain.
 * E. Firebase Authentication: the app signs in with the Firebase SDK, the API verifies the
 *    Firebase ID token (firebase-admin). Least code, ties accounts to Google's service.
 */

export interface PasswordCredentials {
  email: string;
  password: string;
}

export interface SignUpDetails extends PasswordCredentials {
  name: string;
}

export interface PasswordApi {
  signIn(credentials: PasswordCredentials): Promise<SignInResult>;
  signUp(details: SignUpDetails): Promise<SignInResult>;
}

// ── Demo backend (EXPO_PUBLIC_AUTH_MODE=mock) ─────────────────────────────────────────────────
// Accounts kept on the device, the password stored only as a salted PBKDF2 hash. It is a
// stand-in for the server so the flow can be used and tested, not a security boundary.

export const MOCK_ACCOUNTS_KEY = 'mock:accounts';
const ITERATIONS = 2000;
const MAX_FAILURES = 5;
const LOCK_MS = 10 * 60_000;

interface MockAccount {
  name: string;
  email: string;
  salt: string;
  hash: string;
  iterations: number;
}

type MockAccounts = Record<string, MockAccount>;

const failures = new Map<string, { count: number; until: number }>();
const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const loadAccounts = async () => (await storage.get<MockAccounts>(MOCK_ACCOUNTS_KEY)) ?? {};

function hashPassword(password: string, salt = randomBytes(16)) {
  return { salt: toHex(salt), hash: toHex(pbkdf2Sha1(password, salt, ITERATIONS)), iterations: ITERATIONS };
}

// The demo session for an account; the MFA state (mock:mfa) is the device's, as for providers.
async function startSession(account: MockAccount): Promise<SignInResult> {
  const session: Session = {
    token: `demo-token-password-${account.hash.slice(0, 12)}`,
    user: { name: account.name, email: account.email },
    linkedProviders: [],
    hasPassword: true,
    demo: true,
  };
  const challenge = await mockMfaBackend.challengeFor(session);
  return challenge ? { kind: 'mfa', challenge } : { kind: 'session', session };
}

/** Forget the demo's failed-attempt counters (tests). */
export const resetMockPasswordLimits = () => failures.clear();

export const mockPasswordApi: PasswordApi = {
  async signIn({ email, password }, now = Date.now()) {
    await delay(300);
    const key = normalizeEmail(email);
    const failed = failures.get(key);
    if (failed && failed.count >= MAX_FAILURES && failed.until > now) throw new AppError('tooManySignInAttempts');

    const account = (await loadAccounts())[key];
    // No such account: hash anyway, so the answer takes as long as for a wrong password.
    const check = account ?? { ...hashPassword(password), hash: '' };
    const actual = pbkdf2Sha1(password, fromHex(check.salt), check.iterations);
    if (!account || !equalBytes(actual, fromHex(account.hash))) {
      const count = failed && failed.until > now ? failed.count + 1 : 1;
      failures.set(key, { count, until: now + LOCK_MS });
      throw new AppError('invalidCredentials');
    }
    failures.delete(key);
    return startSession(account);
  },

  async signUp({ name, email, password }) {
    await delay(300);
    const key = normalizeEmail(email);
    const accounts = await loadAccounts();
    if (accounts[key]) throw new AppError('emailTaken');
    const account: MockAccount = { name: displayName(name, email), email: email.trim(), ...hashPassword(password) };
    await storage.set(MOCK_ACCOUNTS_KEY, { ...accounts, [key]: account });
    return startSession(account);
  },
};

// ── HTTP (EXPO_PUBLIC_AUTH_MODE=oauth) ────────────────────────────────────────────────────────

async function call(request: () => Promise<{ data: ExchangeResponse }>): Promise<SignInResult> {
  try {
    return toSignInResult((await request()).data);
  } catch (error) {
    if (isAxiosError(error)) {
      const status = error.response?.status;
      if (status === 401) throw new AppError('invalidCredentials');
      // The API is older than this app version: it has no password endpoints yet.
      if (status === 404) throw new AppError('passwordSignInUnavailable');
      if (status === 409) throw new AppError('emailTaken');
      if (status === 429) throw new AppError('tooManySignInAttempts');
    }
    throw error;
  }
}

export const httpPasswordApi: PasswordApi = {
  signIn: ({ email, password }) => call(() => api.post('/auth/password/sign-in', { email: email.trim(), password })),
  signUp: ({ name, email, password }) =>
    call(() => api.post('/auth/password/sign-up', { name: displayName(name, email), email: email.trim(), password })),
};

export const passwordApi: PasswordApi = env.authMode === 'mock' ? mockPasswordApi : httpPasswordApi;
