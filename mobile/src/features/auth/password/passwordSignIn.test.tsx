import { fireEvent, screen, waitFor } from 'expo-router/testing-library';
import type { Session } from '@/features/auth/types';
import { storage } from '@/lib/storage';
import { renderApp } from '@/test/renderApp';
import { MOCK_MFA_KEY } from '../mfa/mfaApi';
import { generateSecret, totp } from '../mfa/totp';
import { MOCK_ACCOUNTS_KEY, resetMockPasswordLimits } from './passwordApi';

jest.mock('@/features/tasks/tasksApi', () => {
  const actual = jest.requireActual('@/features/tasks/tasksApi');
  return { ...actual, tasksApi: actual.createMockTasksApi(['Kup mleko']) };
});

// Whole sign-in flows with the demo backend's delay and hashing: slower than unit tests.
jest.setTimeout(20_000);

const button = (name: string) => screen.getByRole('button', { name });
const field = (label: string) => screen.getByLabelText(label);

async function fill(values: Record<string, string>) {
  for (const [label, value] of Object.entries(values)) await fireEvent.changeText(field(label), value);
}

async function createAccount(email = 'ania@example.com', password = 'kawa z mlekiem', name = 'Ania') {
  await fireEvent.press(button('Nie masz konta? Załóż je'));
  await screen.findByRole('header', { name: 'Załóż konto' });
  await fill({ 'Jak się do Ciebie zwracać? (opcjonalnie)': name, 'Adres e-mail': email, Hasło: password });
  await fireEvent.press(button('Załóż konto'));
  await screen.findByText('Kup mleko', {}, { timeout: 5000 });
}

async function signOutFromSettings() {
  await fireEvent.press(button('Otwórz menu'));
  await fireEvent.press(await screen.findByRole('button', { name: 'Wyloguj się' }));
  await screen.findByRole('header', { name: 'Zaloguj się' });
}

beforeEach(async () => {
  resetMockPasswordLimits();
  await renderApp('/');
  await screen.findByRole('header', { name: 'Zaloguj się' });
});

it('creates an account with email and password and goes to the tasks', async () => {
  await createAccount();
  expect(screen).toHavePathname('/');
  expect(screen.getByText('Cześć, Ania 👋')).toBeTruthy();
  const session = await storage.get<Session>('session');
  expect(session).toMatchObject({ user: { name: 'Ania', email: 'ania@example.com' }, hasPassword: true, linkedProviders: [] });

  // The password itself is never stored: only a salted hash.
  const stored = JSON.stringify(await storage.get(MOCK_ACCOUNTS_KEY));
  expect(stored).not.toContain('kawa z mlekiem');
  expect(stored).toMatch(/"hash":"[0-9a-f]{40}"/);
});

it('checks the form before sending it', async () => {
  await fireEvent.press(button('Nie masz konta? Załóż je'));
  await screen.findByRole('header', { name: 'Załóż konto' });
  // The rules are shown before typing.
  expect(screen.getByText(/Co najmniej 8 znaków/)).toBeTruthy();

  await fireEvent.press(button('Załóż konto'));
  expect(await screen.findByText(/Podaj adres e-mail\./)).toBeTruthy();
  expect(screen.getByText(/Podaj hasło\./)).toBeTruthy();

  await fill({ 'Adres e-mail': 'ania@', Hasło: 'krótkie' });
  await fireEvent.press(button('Załóż konto'));
  expect(await screen.findByText(/To nie wygląda na poprawny adres e-mail\./)).toBeTruthy();
  expect(screen.getByText(/Hasło musi mieć co najmniej 8 znaków\./)).toBeTruthy();

  await fill({ 'Adres e-mail': 'ania@example.com', Hasło: 'ANIA@example.com' });
  await fireEvent.press(button('Załóż konto'));
  expect(await screen.findByText(/Hasło nie może być Twoim adresem e-mail\./)).toBeTruthy();
  expect(await storage.get(MOCK_ACCOUNTS_KEY)).toBeNull();
});

it('signs in with the right password only, with one message for a wrong email or password', async () => {
  await createAccount();
  await signOutFromSettings();

  await fill({ 'Adres e-mail': 'ANIA@example.com ', Hasło: 'kawa bez mleka' });
  await fireEvent.press(button('Zaloguj się'));
  expect(await screen.findByText('Nieprawidłowy e-mail lub hasło.', {}, { timeout: 5000 })).toBeTruthy();
  // The password is typed again from scratch, the email stays.
  expect(field('Hasło').props.value).toBe('');
  expect(field('Adres e-mail').props.value).toBe('ANIA@example.com ');

  await fill({ 'Adres e-mail': 'nikt@example.com', Hasło: 'kawa z mlekiem' });
  await fireEvent.press(button('Zaloguj się'));
  await waitFor(() => expect(field('Hasło').props.value).toBe(''), { timeout: 5000 });
  expect(screen.getByText('Nieprawidłowy e-mail lub hasło.')).toBeTruthy();

  await fill({ 'Adres e-mail': 'Ania@Example.com', Hasło: 'kawa z mlekiem' });
  await fireEvent.press(button('Zaloguj się'));
  expect(await screen.findByText('Kup mleko', {}, { timeout: 5000 })).toBeTruthy();
});

it('an email can have one account', async () => {
  await createAccount();
  await signOutFromSettings();
  await fireEvent.press(button('Nie masz konta? Załóż je'));
  await fill({ 'Adres e-mail': 'ANIA@example.com', Hasło: 'inne długie hasło' });
  await fireEvent.press(button('Załóż konto'));
  expect(await screen.findByText('Konto z tym adresem już istnieje. Zaloguj się.', {}, { timeout: 5000 })).toBeTruthy();
});

it('after five wrong passwords even the right one waits', async () => {
  await createAccount();
  await signOutFromSettings();
  for (let i = 0; i < 5; i++) {
    await fill({ 'Adres e-mail': 'ania@example.com', Hasło: `zgadywanie ${i}` });
    await fireEvent.press(button('Zaloguj się'));
    await waitFor(() => expect(field('Hasło').props.value).toBe(''), { timeout: 5000 });
  }
  await fill({ Hasło: 'kawa z mlekiem' });
  await fireEvent.press(button('Zaloguj się'));
  expect(await screen.findByText('Za dużo nieudanych prób. Spróbuj ponownie za kilka minut.')).toBeTruthy();
  expect(screen).toHavePathname('/login');
}, 20_000); // seven sign-ins with the demo delay

it('with MFA on, the password leads to the code screen, not to a session', async () => {
  await createAccount();
  await signOutFromSettings();
  const secret = generateSecret();
  await storage.set(MOCK_MFA_KEY, { secret, recoveryCodes: [] });

  await fill({ 'Adres e-mail': 'ania@example.com', Hasło: 'kawa z mlekiem' });
  await fireEvent.press(button('Zaloguj się'));
  await screen.findByText(/Potwierdź, że to Ty/, {}, { timeout: 5000 });
  expect(screen).toHavePathname('/mfa');
  expect(await storage.get('session')).toBeNull();

  await fireEvent.changeText(field('Kod weryfikacyjny'), totp(secret, Date.now()));
  await fireEvent.press(button('Zweryfikuj'));
  expect(await screen.findByText('Kup mleko', {}, { timeout: 5000 })).toBeTruthy();
});

it('in Settings the email account counts as a way in: Google can be unlinked', async () => {
  await createAccount();
  await fireEvent.press(button('Otwórz menu'));
  await fireEvent.press(await screen.findByRole('button', { name: /Ustawienia/ }));
  expect(await screen.findByText('E-mail i hasło')).toBeTruthy();
  expect(screen.getByText('ania@example.com')).toBeTruthy();

  await fireEvent.press(screen.getAllByRole('button', { name: 'Połącz' })[0]);
  expect(await screen.findByText('Połączono konto Google.')).toBeTruthy();
  const unlink = screen.getByRole('button', { name: 'Odłącz' });
  expect(unlink.props.accessibilityState?.disabled).toBeFalsy();
  await fireEvent.press(unlink);
  expect(await screen.findByText('Odłączono konto Google.')).toBeTruthy();
});

it('"Forgot your password?" opens the recovery form', async () => {
  await fireEvent.press(button('Nie pamiętasz hasła?'));
  expect(await screen.findByRole('header', { name: 'Odzyskiwanie hasła' })).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Wyślij link' })).toBeTruthy();
});
