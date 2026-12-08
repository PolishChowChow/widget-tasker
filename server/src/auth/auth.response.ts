import type { AccountUser } from './account-user.js';

/**
 * The app's Session (mobile/src/features/auth/types.ts) without `demo`: the token, who is
 * signed in and how they can sign in. Provider sign-in is not implemented yet, so
 * linkedProviders is always empty.
 */
export function toSessionResponse(user: AccountUser, token?: string) {
  return {
    ...(token ? { token } : {}),
    user: { name: user.name, email: user.email },
    linkedProviders: [] as string[],
    hasPassword: user.hasPassword,
  };
}
