import { signInSchema, signUpSchema } from './auth.schemas.js';

describe('sign-up rules', () => {
  const parse = (body: unknown) => signUpSchema.safeParse(body);

  it('normalizes the email and names the account after it when no name is given', () => {
    expect(
      parse({ email: '  Ania.K@Example.com ', password: 'kawa z mlekiem' })
        .data,
    ).toEqual({
      email: 'ania.k@example.com',
      password: 'kawa z mlekiem',
      name: 'ania.k',
    });
    expect(
      parse({ name: '  Ania ', email: 'a@b.pl', password: 'kawa z mlekiem' })
        .data?.name,
    ).toBe('Ania');
  });

  it.each([
    ['too short', 'krótkie'],
    ['too long', 'x'.repeat(129)],
    ['the email itself', 'A@B.pl'],
    ['short in characters, long in UTF-16 units', '🍫🍫🍫🍫🍫🍫🍫'],
  ])('refuses a password that is %s', (_, password) => {
    expect(parse({ email: 'a@b.pl', password }).success).toBe(false);
  });

  it('accepts a passphrase without digits or symbols', () => {
    expect(parse({ email: 'a@b.pl', password: 'kawa z mlekiem' }).success).toBe(
      true,
    );
  });

  it('refuses a bad email and unknown fields', () => {
    expect(parse({ email: 'ania@', password: 'kawa z mlekiem' }).success).toBe(
      false,
    );
    expect(
      parse({ email: 'a@b.pl', password: 'kawa z mlekiem', role: 'admin' })
        .success,
    ).toBe(false);
  });
});

describe('sign-in rules', () => {
  it('accepts any non-empty password: old passwords must keep working', () => {
    expect(signInSchema.parse({ email: ' A@B.pl', password: 'x' })).toEqual({
      email: 'a@b.pl',
      password: 'x',
    });
  });

  it('refuses an empty or huge password', () => {
    expect(
      signInSchema.safeParse({ email: 'a@b.pl', password: '' }).success,
    ).toBe(false);
    expect(
      signInSchema.safeParse({ email: 'a@b.pl', password: 'x'.repeat(1025) })
        .success,
    ).toBe(false);
  });
});
