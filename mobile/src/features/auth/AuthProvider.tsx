import { useQueryClient } from '@tanstack/react-query';
import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { restoreTasks, TASKS_CACHE_KEY } from '@/features/tasks/tasksCache';
import { tasksKey } from '@/features/tasks/useTasks';
import { AppError } from '@/lib/errors';
import { storage } from '@/lib/storage';
import { authApi } from './authApi';
import { authorize } from './authorize';
import { mfaApi } from './mfa/mfaApi';
import type { MfaChallenge, SignInResult } from './mfa/types';
import { passwordApi, type PasswordCredentials, type SignUpDetails } from './password/passwordApi';
import { tokenStorage } from './tokenStorage';
import type { ProviderId, Session } from './types';

const KEY = 'session';

interface AuthContextValue {
  session: Session | null;
  isAuthenticated: boolean;
  isReady: boolean;
  /**
   * Returns false when the user cancelled the provider's window. With MFA on, it stops at
   * mfaChallenge: the session exists only after verifyMfa.
   */
  signIn: (provider: ProviderId) => Promise<boolean>;
  /** Email + password; like signIn, it may stop at mfaChallenge. */
  signInWithPassword: (credentials: PasswordCredentials) => Promise<void>;
  /** Creates the account and signs in. */
  signUpWithPassword: (details: SignUpDetails) => Promise<void>;
  mfaChallenge: MfaChallenge | null;
  /** Second step of sign-in: a TOTP or recovery code. */
  verifyMfa: (code: string) => Promise<void>;
  cancelMfa: () => void;
  linkAccount: (provider: ProviderId) => Promise<boolean>;
  unlinkAccount: (provider: ProviderId) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [session, setSession] = useState<Session | null>(null);
  const [isReady, setReady] = useState(false);
  // In memory only: closing the app half way means signing in again.
  const [mfaChallenge, setMfaChallenge] = useState<MfaChallenge | null>(null);

  useEffect(() => {
    void (async () => {
      const stored = await storage.get<Session>(KEY);
      if (stored) {
        tokenStorage.set(stored.token);
        // The last saved list is on screen at once (and offline); the API refreshes it.
        await restoreTasks(storage, queryClient, tasksKey).catch(() => {});
        setSession(stored);
      }
      setReady(true);
    })();
  }, [queryClient]);

  const persist = useCallback(async (next: Session | null) => {
    if (next) {
      tokenStorage.set(next.token);
      await storage.set(KEY, next);
    } else {
      tokenStorage.clear();
      await storage.remove(KEY);
    }
    setSession(next);
  }, []);

  // With MFA on, every way of signing in stops at the challenge: the session comes after the code.
  const finishSignIn = useCallback(
    async (result: SignInResult) => {
      if (result.kind === 'mfa') setMfaChallenge(result.challenge);
      else await persist(result.session);
    },
    [persist],
  );

  const signIn = useCallback(
    async (provider: ProviderId) => {
      const grant = await authorize(provider);
      if (!grant) return false;
      await finishSignIn(await authApi.signIn(grant));
      return true;
    },
    [finishSignIn],
  );

  const signInWithPassword = useCallback(
    async (credentials: PasswordCredentials) => finishSignIn(await passwordApi.signIn(credentials)),
    [finishSignIn],
  );

  const signUpWithPassword = useCallback(
    async (details: SignUpDetails) => finishSignIn(await passwordApi.signUp(details)),
    [finishSignIn],
  );

  const verifyMfa = useCallback(
    async (code: string) => {
      if (!mfaChallenge) throw new AppError('mfaChallengeExpired');
      await persist(await mfaApi.verify(mfaChallenge, code));
      setMfaChallenge(null);
    },
    [mfaChallenge, persist],
  );

  const cancelMfa = useCallback(() => setMfaChallenge(null), []);

  const linkAccount = useCallback(
    async (provider: ProviderId) => {
      if (!session) throw new AppError('notSignedIn');
      const grant = await authorize(provider);
      if (!grant) return false;
      await persist(await authApi.link(session, grant));
      return true;
    },
    [session, persist],
  );

  const unlinkAccount = useCallback(
    async (provider: ProviderId) => {
      if (!session) return;
      // The email + password counts as a way in too: a provider can go if the password stays.
      if (signInMethods(session) <= 1) {
        throw new AppError('lastProvider');
      }
      await persist(await authApi.unlink(session, provider));
    },
    [session, persist],
  );

  const signOut = useCallback(async () => {
    setMfaChallenge(null);
    // Best effort: offline or an expired token must not keep anyone signed in on the device.
    if (session) await authApi.signOut(session).catch(() => {});
    await persist(null);
    // No data of the previous user stays in memory or on the device.
    queryClient.clear();
    await storage.remove(TASKS_CACHE_KEY);
  }, [session, persist, queryClient]);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      isAuthenticated: session != null,
      isReady,
      signIn,
      signInWithPassword,
      signUpWithPassword,
      mfaChallenge,
      verifyMfa,
      cancelMfa,
      linkAccount,
      unlinkAccount,
      signOut,
    }),
    [session, isReady, signIn, signInWithPassword, signUpWithPassword, mfaChallenge, verifyMfa, cancelMfa, linkAccount, unlinkAccount, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/** How many ways the account has to sign in (providers + email/password). */
export const signInMethods = (session: Session) => session.linkedProviders.length + (session.hasPassword ? 1 : 0);

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth musi być użyty wewnątrz <AuthProvider>');
  return ctx;
}
