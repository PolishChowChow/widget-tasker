import { z } from 'zod';

// The same rules as the app (mobile/src/features/auth/password/validation.ts).
export const EMAIL_MAX = 254;
export const NAME_MAX = 60;
export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 128;

/** Emails compare case-insensitively and without surrounding spaces. */
export const normalizeEmail = (email: string) => email.trim().toLowerCase();

const email = z
  .string()
  .trim()
  .max(EMAIL_MAX, 'Adres e-mail jest za długi')
  .pipe(z.email('To nie wygląda na poprawny adres e-mail'))
  .transform(normalizeEmail);

// Counted in Unicode code points, as NIST SP 800-63B and the app do (not UTF-16 units, not
// grapheme clusters): what matters is a minimum of entropy, not how the text renders.
// oxlint-disable-next-line typescript/no-misused-spread
const characters = (value: string) => [...value].length;

/**
 * NIST SP 800-63B: length matters, composition rules do not; spaces are allowed.
 * The rules apply when a password is chosen, never at sign-in: a password set under older
 * rules must keep working.
 */
export const signUpSchema = z
  .strictObject({
    name: z
      .string()
      .trim()
      .max(NAME_MAX, `Imię może mieć najwyżej ${NAME_MAX} znaków`)
      .optional(),
    email,
    password: z
      .string()
      .refine(
        (value) => characters(value) >= PASSWORD_MIN,
        `Hasło musi mieć co najmniej ${PASSWORD_MIN} znaków`,
      )
      .refine(
        (value) => characters(value) <= PASSWORD_MAX,
        `Hasło może mieć najwyżej ${PASSWORD_MAX} znaków`,
      ),
  })
  .refine((body) => normalizeEmail(body.password) !== body.email, {
    path: ['password'],
    message: 'Hasło nie może być adresem e-mail',
  })
  // No name: the part of the email before "@", as the app does.
  .transform((body) => ({
    ...body,
    name: body.name || body.email.split('@')[0].slice(0, NAME_MAX),
  }));
export type SignUp = z.infer<typeof signUpSchema>;

export const signInSchema = z.strictObject({
  email: z.string().trim().max(EMAIL_MAX).transform(normalizeEmail),
  // Only an upper bound: hashing a huge input is work an attacker could make us do.
  password: z.string().min(1, 'Podaj hasło').max(1024),
});
export type SignIn = z.infer<typeof signInSchema>;
