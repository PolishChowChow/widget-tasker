// Rules for the email + password forms. The server checks the same rules again: these only
// spare a round trip and give the message in the user's language.

export const PASSWORD_MIN = 8;
// Long passphrases are welcome; the limit only guards the hashing cost on the server.
export const PASSWORD_MAX = 128;
export const NAME_MAX = 60;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Emails compare case-insensitively and without surrounding spaces. */
export const normalizeEmail = (email: string) => email.trim().toLowerCase();

export type EmailProblem = 'emailRequired' | 'emailInvalid';
export type PasswordProblem = 'passwordRequired' | 'passwordTooShort' | 'passwordTooLong' | 'passwordIsEmail';

export function validateEmail(raw: string): EmailProblem | null {
  const value = raw.trim();
  if (!value) return 'emailRequired';
  return EMAIL.test(value) ? null : 'emailInvalid';
}

/**
 * NIST SP 800-63B: length matters, composition rules ("one digit, one symbol") do not, and
 * spaces are allowed. Signing in only checks that something was typed: an old account may
 * predate today's rules, and the server decides anyway.
 */
export function validatePassword(password: string, mode: 'signIn' | 'signUp', email = ''): PasswordProblem | null {
  if (!password) return 'passwordRequired';
  if (mode === 'signIn') return null;
  if ([...password].length < PASSWORD_MIN) return 'passwordTooShort';
  if ([...password].length > PASSWORD_MAX) return 'passwordTooLong';
  if (email && normalizeEmail(password) === normalizeEmail(email)) return 'passwordIsEmail';
  return null;
}

/** Name for a new account: what the user typed, or the part of the email before "@". */
export const displayName = (name: string, email: string) => name.trim().slice(0, NAME_MAX) || email.trim().split('@')[0];
