import { fireEvent, screen } from 'expo-router/testing-library';
import { renderApp } from '@/test/renderApp';
import { signInAs } from '@/test/signedIn';
import { validateRecoveryContact } from './PasswordRecoveryForm';

jest.mock('@/features/tasks/tasksApi', () => {
  const actual = jest.requireActual('@/features/tasks/tasksApi');
  return { ...actual, tasksApi: actual.createMockTasksApi([]) };
});

describe('validateRecoveryContact', () => {
  it.each([
    ['email', 'ania@example.com', null],
    ['email', 'ania@', 'emailInvalid'],
    ['email', '', 'emailRequired'],
    ['phone', '', 'phoneRequired'],
    ['phone', '+48 600 700 800', null],
    ['phone', '600-700-800', null],
    ['phone', '12ab', 'phoneInvalid'],
  ] as const)('%s %j → %s', (channel, value, expected) => {
    expect(validateRecoveryContact(channel, value)).toBe(expected);
  });
});

describe('ustawienia', () => {
  beforeEach(async () => {
    await signInAs();
    await renderApp('/settings');
    await screen.findByText('Połączone konta');
  });

  it('pozwala dołączyć konto GitHub później i je odłączyć', async () => {
    expect(screen.getByRole('button', { name: 'Odłącz' })).toBeDisabled(); // only Google: cannot remove the last one
    await fireEvent.press(screen.getAllByRole('button', { name: 'Połącz' }).at(-1)!); // GitHub is last
    expect(await screen.findByText('Połączono konto GitHub.')).toBeTruthy();
    expect(screen.getAllByRole('button', { name: 'Odłącz' })).toHaveLength(2);

    await fireEvent.press(screen.getAllByRole('button', { name: 'Odłącz' })[1]);
    expect(await screen.findByText('Odłączono konto GitHub.')).toBeTruthy();
  });

  it('odzyskiwanie hasła: walidacja e-maila i telefonu, bez wysyłki', async () => {
    await fireEvent.press(screen.getByRole('button', { name: 'Wyślij link' }));
    expect(screen.getByText('Podaj adres e-mail.')).toBeTruthy();

    await fireEvent.changeText(screen.getByLabelText('Adres e-mail'), 'ania@example.com');
    await fireEvent.press(screen.getByRole('button', { name: 'Wyślij link' }));
    expect(screen.getByText('Wkrótce dostępne')).toBeTruthy();

    await fireEvent.press(screen.getByRole('radio', { name: 'Telefon' }));
    await fireEvent.changeText(screen.getByLabelText('Numer telefonu'), '12');
    await fireEvent.press(screen.getByRole('button', { name: 'Wyślij kod SMS' }));
    expect(screen.getByText('Podaj numer w formacie +48 600 700 800.')).toBeTruthy();
  });

  it('dostępność: rozmiar tekstu i ograniczenie animacji', async () => {
    await fireEvent.press(screen.getByRole('radio', { name: 'Bardzo duży' }));
    expect(screen.getByRole('radio', { name: 'Bardzo duży' })).toBeSelected();
    await fireEvent(screen.getByRole('switch', { name: 'Ogranicz animacje' }), 'valueChange', true);
    expect(screen.getByRole('switch', { name: 'Ogranicz animacje' })).toBeChecked();
  });

  it('wylogowanie z ustawień', async () => {
    await fireEvent.press(screen.getByRole('button', { name: 'Wyloguj się' }));
    expect(await screen.findByRole('header', { name: 'Zaloguj się' })).toBeTruthy();
  });
});
