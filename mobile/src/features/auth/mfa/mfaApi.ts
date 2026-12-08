import { isAxiosError } from 'axios';
import { api } from '@/api/client';
import { env } from '@/config/env';
import { AppError } from '@/lib/errors';
import { storage } from '@/lib/storage';
import type { Session } from '../types';
import {
  generateRecoveryCodes,
  generateSecret,
  isTotpCode,
  matchTotp,
  normalizeRecoveryCode,
  otpauthUri,
} from './totp';
import type { MfaChallenge, MfaSetup, MfaStatus } from './types';

/*
 * Multi-factor authentication (MFA): optional, off until the user turns it on in Settings.
 *
 * The app does the whole flow: turning it on (authenticator app + recovery codes), turning it
 * off, new recovery codes, and the second step of sign-in. The backend has accounts and
 * sessions (server/src/auth) but no MFA yet, so with EXPO_PUBLIC_AUTH_MODE=mock a demo backend
 * on the device (below) plays the server, with real TOTP codes. With AUTH_MODE=oauth the app
 * calls the HTTP contract below, which the backend has to implement first. EXPO_PUBLIC_MFA=false hides MFA altogether.
 *
 * ── HTTP contract (API v1, under /api/v1) ──────────────────────────────────────────────────
 *   POST /auth/:provider/exchange   → 200 Session
 *                                   → 200 { mfaRequired: true, challengeToken, expiresAt }
 *   POST /auth/mfa/verify           { challengeToken, code }  → 200 Session
 *   GET  /auth/mfa                  → { enabled, recoveryCodesLeft }
 *   POST /auth/mfa/totp/setup       → { secret, otpauthUri }   (pending until confirmed)
 *   POST /auth/mfa/totp/confirm     { code } → { recoveryCodes: string[] }
 *   POST /auth/mfa/recovery-codes   { code } → { recoveryCodes: string[] }  (old ones stop working)
 *   POST /auth/mfa/disable          { code } → 204
 *   `code` is a 6-digit TOTP code or a recovery code (xxxx-xxxx).
 *   Errors: 401 wrong code, 410 challenge expired, 429 too many attempts.
 *
 * ── How the backend can implement it (NestJS) ──────────────────────────────────────────────
 * A. TOTP in the API (what this contract describes; recommended first step).
 *    - Sign-in: @nestjs/authentication (first-party) issues the session; when the user has MFA,
 *      the exchange endpoint returns a challenge instead: a token signed for that one purpose,
 *      valid ~5 minutes, carrying the user id and an attempt counter. Only /auth/mfa/verify
 *      accepts it, and no other guard does.
 *    - Codes: `otpauth` or `otplib` (RFC 6238, SHA-1, 30 s, 6 digits, ±1 step). Store the last
 *      used time step per user and refuse it again, so a code works once (replay).
 *    - Secret: encrypted at rest (AES-256-GCM, key from env / a secrets manager), never in
 *      logs or responses after setup. Pending setups expire after ~10 minutes.
 *    - Recovery codes: 10 random codes, stored hashed (argon2id or bcrypt), each used once.
 *    - Rate limit verify / confirm / disable with @nestjs/throttler (e.g. 5 per 5 min per user
 *      and per IP), and lock the challenge after 5 wrong codes.
 *    - Tables: user_mfa (user_id, secret_encrypted, enabled_at, last_used_step) and
 *      mfa_recovery_codes (user_id, code_hash, used_at), via a TypeORM migration.
 * B. Passkeys / WebAuthn (phishing-resistant: the key is bound to the domain).
 *    - `@simplewebauthn/server`: registration and authentication ceremonies, store credential
 *      id, public key and sign counter per user. The app side needs a native passkey module
 *      (react-native-passkey) and Digital Asset Links / an associated domain, and a real HTTPS
 *      domain, which a Tailscale-only host has to provide (MagicDNS + `tailscale cert`).
 *    - Can be the second factor, or replace OAuth sign-in entirely.
 * C. One-time codes by email or SMS.
 *    - 6 digits, hashed, valid 10 minutes, sent with @nestjs/mail or an SMS gateway (Twilio,
 *      SMSAPI). Simpler for users, weaker: SMS can be intercepted (SIM swap), mail is often
 *      the account being recovered. Reasonable as a fallback, not as the only factor.
 * D. Leave MFA to the sign-in provider.
 *    - Google, Microsoft and GitHub already have 2FA. The backend asks for it and checks the
 *      ID token: the `amr` claim (e.g. "mfa", "otp", "hwk") or `acr` (Microsoft Entra:
 *      Conditional Access requiring MFA). GitHub has no such claim, so it cannot be checked.
 *    - No codes of our own to store, but it depends on each provider's settings.
 * E. An identity server in front of the API (Keycloak, Authentik, Zitadel, Auth0).
 *    - It handles sign-in, TOTP, passkeys and recovery; the API only verifies its JWTs
 *      (JWKS). Most features, one more service to run and update.
 * F. Network level: Tailscale.
 *    - The API is reachable only through the tailnet, so a device already has to be in it.
 *      Tailscale SSO (with the identity provider's MFA) and device approval add a factor
 *      before any request arrives. Complements A–E, does not replace per-user MFA.
 */

export interface MfaApi {
  status(session: Session): Promise<MfaStatus>;
  startSetup(session: Session): Promise<MfaSetup>;
  /** Turns MFA on once the code from the authenticator app matches. Returns recovery codes. */
  confirmSetup(session: Session, code: string): Promise<string[]>;
  regenerateRecoveryCodes(session: Session, code: string): Promise<string[]>;
  disable(session: Session, code: string): Promise<void>;
  /** Second step of sign-in. `code`: TOTP or recovery code. */
  verify(challenge: MfaChallenge, code: string): Promise<Session>;
}

// ── Demo backend (EXPO_PUBLIC_AUTH_MODE=mock) ─────────────────────────────────────────────────
// What the server would keep, kept on the device instead. It is not a security boundary (the
// secret sits next to the app), only a faithful stand-in so the flow can be used and tested.

export const MOCK_MFA_KEY = 'mock:mfa';
const CHALLENGE_TTL_MS = 5 * 60_000;
const MAX_ATTEMPTS = 5;

interface MockMfaState {
  secret?: string;
  pendingSecret?: string;
  recoveryCodes: string[];
  lastUsedStep?: number;
}

interface PendingSignIn {
  session: Session;
  expiresAt: number;
  attempts: number;
}

const pendingSignIns = new Map<string, PendingSignIn>();
const load = async () => (await storage.get<MockMfaState>(MOCK_MFA_KEY)) ?? { recoveryCodes: [] };
const save = (state: MockMfaState) => storage.set(MOCK_MFA_KEY, state);
const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Checks a TOTP or recovery code like the server would: each code works once. */
function consumeCode(state: MockMfaState, code: string, now: number): MockMfaState | null {
  if (!state.secret) return null;
  if (isTotpCode(code)) {
    const step = matchTotp(state.secret, code, now);
    if (step == null || (state.lastUsedStep != null && step <= state.lastUsedStep)) return null;
    return { ...state, lastUsedStep: step };
  }
  const recovery = normalizeRecoveryCode(code);
  const index = state.recoveryCodes.findIndex((c) => normalizeRecoveryCode(c) === recovery);
  if (index < 0) return null;
  return { ...state, recoveryCodes: state.recoveryCodes.filter((_, i) => i !== index) };
}

export const mockMfaBackend = {
  /** Used by the demo sign-in: with MFA on, it answers with a challenge instead of a session. */
  async challengeFor(session: Session, now = Date.now()): Promise<MfaChallenge | null> {
    if (!(await load()).secret) return null;
    const token = `mfa-challenge-${now}-${pendingSignIns.size}`;
    pendingSignIns.set(token, { session, expiresAt: now + CHALLENGE_TTL_MS, attempts: 0 });
    return { token, expiresAt: new Date(now + CHALLENGE_TTL_MS).toISOString() };
  },
};

export const mockMfaApi: MfaApi = {
  async status() {
    const state = await load();
    return { enabled: !!state.secret, recoveryCodesLeft: state.secret ? state.recoveryCodes.length : 0 };
  },
  async startSetup(session) {
    await delay(150);
    const state = await load();
    if (state.secret) throw new AppError('mfaAlreadyEnabled');
    const secret = generateSecret();
    await save({ ...state, pendingSecret: secret });
    return { secret, otpauthUri: otpauthUri(secret, session.user.email ?? session.user.name) };
  },
  async confirmSetup(_session, code) {
    await delay(150);
    const state = await load();
    if (!state.pendingSecret) throw new AppError('mfaSetupExpired');
    const step = isTotpCode(code) ? matchTotp(state.pendingSecret, code, Date.now()) : null;
    if (step == null) throw new AppError('mfaInvalidCode');
    const recoveryCodes = generateRecoveryCodes();
    await save({ secret: state.pendingSecret, recoveryCodes, lastUsedStep: step });
    return recoveryCodes;
  },
  async regenerateRecoveryCodes(_session, code) {
    await delay(150);
    const next = consumeCode(await load(), code, Date.now());
    if (!next) throw new AppError('mfaInvalidCode');
    const recoveryCodes = generateRecoveryCodes();
    await save({ ...next, recoveryCodes });
    return recoveryCodes;
  },
  async disable(_session, code) {
    await delay(150);
    if (!consumeCode(await load(), code, Date.now())) throw new AppError('mfaInvalidCode');
    await save({ recoveryCodes: [] });
  },
  async verify(challenge, code) {
    await delay(200);
    const pending = pendingSignIns.get(challenge.token);
    if (!pending || pending.expiresAt < Date.now()) {
      pendingSignIns.delete(challenge.token);
      throw new AppError('mfaChallengeExpired');
    }
    const next = consumeCode(await load(), code, Date.now());
    if (!next) {
      pending.attempts += 1;
      if (pending.attempts >= MAX_ATTEMPTS) {
        pendingSignIns.delete(challenge.token);
        throw new AppError('mfaTooManyAttempts');
      }
      throw new AppError('mfaInvalidCode');
    }
    await save(next);
    pendingSignIns.delete(challenge.token);
    return pending.session;
  },
};

// ── HTTP (EXPO_PUBLIC_AUTH_MODE=oauth): the contract above ───────────────────────────────────

/** The status codes of the contract, as messages in the user's language. */
async function call<T>(request: () => Promise<{ data: T }>): Promise<T> {
  try {
    return (await request()).data;
  } catch (error) {
    if (isAxiosError(error)) {
      const status = error.response?.status;
      if (status === 401) throw new AppError('mfaInvalidCode');
      if (status === 410) throw new AppError('mfaChallengeExpired');
      if (status === 429) throw new AppError('mfaTooManyAttempts');
    }
    throw error;
  }
}

type SessionResponse = Omit<Session, 'demo'>;

export const httpMfaApi: MfaApi = {
  status: () => call(() => api.get<MfaStatus>('/auth/mfa')),
  startSetup: () => call(() => api.post<MfaSetup>('/auth/mfa/totp/setup')),
  async confirmSetup(_session, code) {
    return (await call(() => api.post<{ recoveryCodes: string[] }>('/auth/mfa/totp/confirm', { code }))).recoveryCodes;
  },
  async regenerateRecoveryCodes(_session, code) {
    return (await call(() => api.post<{ recoveryCodes: string[] }>('/auth/mfa/recovery-codes', { code }))).recoveryCodes;
  },
  async disable(_session, code) {
    await call(() => api.post('/auth/mfa/disable', { code }));
  },
  async verify(challenge, code) {
    const data = await call(() =>
      api.post<SessionResponse>('/auth/mfa/verify', { challengeToken: challenge.token, code }),
    );
    return { ...data, demo: false };
  },
};

export const mfaApi: MfaApi = env.authMode === 'mock' ? mockMfaApi : httpMfaApi;
