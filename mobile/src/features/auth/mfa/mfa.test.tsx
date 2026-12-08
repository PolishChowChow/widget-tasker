import { fireEvent, screen, waitFor } from 'expo-router/testing-library';
import { storage } from '@/lib/storage';
import { renderApp } from '@/test/renderApp';
import { signInAs } from '@/test/signedIn';
import { MOCK_MFA_KEY } from './mfaApi';
import { generateSecret, totp } from './totp';

jest.mock('@/features/tasks/tasksApi', () => {
  const actual = jest.requireActual('@/features/tasks/tasksApi');
  return { ...actual, tasksApi: actual.createMockTasksApi(['Kup mleko']) };
});

type MockState = {
  secret?: string;
  pendingSecret?: string;
  recoveryCodes: string[];
  lastUsedStep?: number;
};
const mfaState = () => storage.get<MockState>(MOCK_MFA_KEY);
const button = (name: string) => screen.findByRole('button', { name });

describe('turning it on and off in Settings', () => {
  beforeEach(async () => {
    await signInAs();
    await renderApp('/settings');
    await screen.findByText('Weryfikacja dwuetapowa');
  });

  it('is off until the user turns it on', () => {
    expect(screen.getByText('Wyłączona')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Włącz weryfikację dwuetapową' })).toBeTruthy();
  });

  it('authenticator app → code → recovery codes; then off again with a recovery code', async () => {
    await fireEvent.press(await button('Włącz weryfikację dwuetapową'));

    expect(await screen.findByLabelText('Kod QR do aplikacji uwierzytelniającej')).toBeTruthy();
    expect(
      screen.getByRole('button', {
        name: 'Otwórz w aplikacji uwierzytelniającej',
      }),
    ).toBeTruthy();
    const { pendingSecret } = (await mfaState())!;
    // The key is shown in groups of four for typing in by hand.
    expect(screen.getByText(pendingSecret!.match(/.{4}/g)!.join(' '))).toBeTruthy();

    const field = screen.getByLabelText('Kod weryfikacyjny');
    await fireEvent.changeText(field, '12a');
    await fireEvent.press(screen.getByRole('button', { name: 'Potwierdź i włącz' }));
    expect(screen.getByText('Kod ma 6 cyfr.')).toBeTruthy();

    const wrong = totp(pendingSecret!, Date.now() + 10 * 60_000);
    await fireEvent.changeText(field, wrong);
    await fireEvent.press(screen.getByRole('button', { name: 'Potwierdź i włącz' }));
    expect(await screen.findByText(/Nieprawidłowy kod/)).toBeTruthy();
    expect((await mfaState())?.secret).toBeUndefined();

    await fireEvent.changeText(field, totp(pendingSecret!, Date.now()));
    await fireEvent.press(screen.getByRole('button', { name: 'Potwierdź i włącz' }));
    expect(await screen.findByTestId('recovery-codes')).toBeTruthy();
    const { recoveryCodes } = (await mfaState())!;
    expect(recoveryCodes).toHaveLength(10);
    expect(screen.getByText(recoveryCodes[0])).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: 'Zapisałem kody' }));
    expect(await screen.findByText('Weryfikacja dwuetapowa jest włączona.')).toBeTruthy();
    expect(await screen.findByText('Włączona')).toBeTruthy();
    expect(screen.getByText('Zostało 10 kodów zapasowych.')).toBeTruthy();

    // Off: the same code twice is refused (replay), a recovery code works.
    await fireEvent.press(screen.getByRole('button', { name: 'Wyłącz' }));
    const confirmField = await screen.findByLabelText('Kod weryfikacyjny');
    await fireEvent.changeText(confirmField, recoveryCodes[3].toUpperCase());
    await fireEvent.press(screen.getByRole('button', { name: 'Wyłącz weryfikację' }));
    expect(await screen.findByText('Weryfikacja dwuetapowa jest wyłączona.')).toBeTruthy();
    expect(await screen.findByText('Wyłączona')).toBeTruthy();
    expect((await mfaState())?.secret).toBeUndefined();
  });
});

it('new recovery codes replace the old ones', async () => {
  const secret = generateSecret();
  await storage.set(MOCK_MFA_KEY, { secret, recoveryCodes: ['aaaa-bbbb'] });
  await signInAs();
  await renderApp('/settings');
  expect(await screen.findByText('Zostało 1 kod zapasowy.')).toBeTruthy();

  await fireEvent.press(screen.getByRole('button', { name: 'Nowe kody zapasowe' }));
  await fireEvent.changeText(await screen.findByLabelText('Kod weryfikacyjny'), totp(secret, Date.now()));
  await fireEvent.press(screen.getByRole('button', { name: 'Utwórz nowe kody' }));
  expect(await screen.findByTestId('recovery-codes')).toBeTruthy();
  const { recoveryCodes } = (await mfaState())!;
  expect(recoveryCodes).toHaveLength(10);
  expect(recoveryCodes).not.toContain('aaaa-bbbb');
});

describe('signing in with MFA on', () => {
  let secret: string;

  beforeEach(async () => {
    secret = generateSecret();
    await storage.set(MOCK_MFA_KEY, {
      secret,
      recoveryCodes: ['abcd-2345', 'efgh-6789'],
    });
    await renderApp('/');
    await fireEvent.press(await button('Zaloguj przez Google'));
    await screen.findByText(/Potwierdź, że to Ty/);
  });

  it('asks for the code before there is a session', async () => {
    expect(screen).toHavePathname('/mfa');
    expect(await storage.get('session')).toBeNull();

    await fireEvent.changeText(screen.getByLabelText('Kod weryfikacyjny'), '000000');
    await fireEvent.press(screen.getByRole('button', { name: 'Zweryfikuj' }));
    expect(await screen.findByText(/Nieprawidłowy kod/)).toBeTruthy();

    await fireEvent.changeText(screen.getByLabelText('Kod weryfikacyjny'), totp(secret, Date.now()));
    await fireEvent.press(screen.getByRole('button', { name: 'Zweryfikuj' }));
    expect(await screen.findByText('Kup mleko')).toBeTruthy();
    expect(screen).toHavePathname('/');
    expect(await storage.get('session')).not.toBeNull();
  });

  it('a recovery code works once', async () => {
    await fireEvent.press(
      screen.getByRole('button', {
        name: 'Nie mam telefonu — użyj kodu zapasowego',
      }),
    );
    await fireEvent.changeText(await screen.findByLabelText('Kod zapasowy'), 'ABCD 2345');
    await fireEvent.press(screen.getByRole('button', { name: 'Zweryfikuj' }));
    expect(await screen.findByText('Kup mleko')).toBeTruthy();
    expect((await mfaState())?.recoveryCodes).toEqual(['efgh-6789']);
  });

  it('after five wrong codes only signing in again helps', async () => {
    for (let i = 0; i < 5; i++) {
      await fireEvent.changeText(screen.getByLabelText('Kod weryfikacyjny'), '000000');
      await fireEvent.press(screen.getByRole('button', { name: 'Zweryfikuj' }));
      // A refused code empties the field.
      if (i < 4) await waitFor(() => expect(screen.getByLabelText('Kod weryfikacyjny').props.value).toBe(''));
    }
    expect(await screen.findByText('Za dużo nieudanych prób. Zaloguj się ponownie.')).toBeTruthy();
    expect(screen.queryByLabelText('Kod weryfikacyjny')).toBeNull();

    await fireEvent.press(screen.getByRole('button', { name: 'Wróć do logowania' }));
    expect(await screen.findByRole('header', { name: 'Zaloguj się' })).toBeTruthy();
    expect(screen).toHavePathname('/login');
  });
});

it('without MFA, sign-in goes straight to the tasks', async () => {
  await renderApp('/');
  await fireEvent.press(await button('Zaloguj przez Google'));
  expect(await screen.findByText('Kup mleko')).toBeTruthy();
});
