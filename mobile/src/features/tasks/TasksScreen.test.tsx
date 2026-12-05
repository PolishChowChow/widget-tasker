import { fireEvent, screen } from 'expo-router/testing-library';
import { renderApp } from '@/test/renderApp';
import { signInAs } from '@/test/signedIn';
import { tasksApi as mockApi } from './tasksApi';

jest.mock('./tasksApi', () => {
  const actual = jest.requireActual('./tasksApi');
  return { ...actual, tasksApi: actual.createMockTasksApi([]) };
});

const names = () => screen.getAllByRole('button', { name: /^Edytuj zadanie: / }).map((el) => el.props.accessibilityLabel.replace('Edytuj zadanie: ', ''));

beforeEach(async () => {
  await mockApi.clear('all');
  for (const name of ['Kup mleko', 'Napisz raport', 'Zadzwoń do mamy']) await mockApi.create(name);
  await signInAs();
  await renderApp('/');
  await screen.findByText('Kup mleko');
});

it('dodaje zadanie i waliduje długość nazwy', async () => {
  const input = screen.getByLabelText('Nazwa nowego zadania');
  await fireEvent.changeText(input, 'ab');
  await fireEvent.press(screen.getByRole('button', { name: 'Dodaj zadanie' }));
  expect(screen.getByText('Nazwa musi mieć co najmniej 3 znaki.')).toBeTruthy();

  await fireEvent.changeText(input, 'Umyj auto');
  await fireEvent.press(screen.getByRole('button', { name: 'Dodaj zadanie' }));
  expect(await screen.findByText('Umyj auto')).toBeTruthy();
  expect((await mockApi.list()).map((t) => t.name)).toContain('Umyj auto');
});

it('odhacza pojedyncze zadanie', async () => {
  await fireEvent.press(screen.getByRole('checkbox', { name: 'Odhacz: Kup mleko' }));
  expect(await screen.findByRole('checkbox', { name: 'Odznacz: Kup mleko' })).toBeTruthy();
  expect(screen.getByText('1/3')).toBeTruthy();
  expect((await mockApi.list()).find((t) => t.name === 'Kup mleko')?.checked).toBe(true);
});

it('zmienia kolejność zadań', async () => {
  expect(screen.getByRole('button', { name: 'Przesuń wyżej: Kup mleko' })).toBeDisabled();
  await fireEvent.press(screen.getByRole('button', { name: 'Przesuń niżej: Kup mleko' }));
  await screen.findByRole('button', { name: 'Przesuń wyżej: Kup mleko', disabled: false });
  expect(names()).toEqual(['Napisz raport', 'Kup mleko', 'Zadzwoń do mamy']);
  expect((await mockApi.list()).map((t) => t.name)).toEqual(['Napisz raport', 'Kup mleko', 'Zadzwoń do mamy']);
});

it('edytuje zadanie w modalu', async () => {
  await fireEvent.press(screen.getByRole('button', { name: 'Edytuj zadanie: Napisz raport' }));
  const field = await screen.findByLabelText('Nazwa zadania');
  await fireEvent.changeText(field, 'x');
  await fireEvent.press(screen.getByRole('button', { name: 'Zapisz' }));
  expect(screen.getByText('Nazwa musi mieć co najmniej 3 znaki.')).toBeTruthy();

  await fireEvent.changeText(field, 'Napisz raport Q4');
  await fireEvent.press(screen.getByRole('button', { name: 'Zapisz' }));
  expect(await screen.findByText('Napisz raport Q4')).toBeTruthy();
  expect(screen.queryByLabelText('Nazwa zadania')).toBeNull();
});

it('czyści zrobione, a potem całą listę (z potwierdzeniem)', async () => {
  await fireEvent.press(screen.getByRole('checkbox', { name: 'Odhacz: Kup mleko' }));
  await screen.findByText('1/3');

  await fireEvent.press(screen.getByRole('button', { name: 'Wyczyść zrobione' }));
  await fireEvent.press(await screen.findByRole('button', { name: 'Usuń zrobione' }));
  await screen.findByText('0/2');
  expect(screen.queryByText('Kup mleko')).toBeNull();

  await fireEvent.press(screen.getByRole('button', { name: 'Wyczyść listę' }));
  await fireEvent.press(await screen.findByRole('button', { name: 'Wyczyść wszystko' }));
  expect(await screen.findByText('Czysto! ✨')).toBeTruthy();
  expect(await mockApi.list()).toEqual([]);
});

it('menu: zmiana motywu i przejście do ustawień', async () => {
  await fireEvent.press(screen.getByRole('button', { name: 'Otwórz menu' }));
  const dark = await screen.findByRole('radio', { name: 'Motyw: Ciemny' });
  await fireEvent.press(dark);
  expect(screen.getByRole('radio', { name: 'Motyw: Ciemny' })).toBeSelected();

  await fireEvent.press(screen.getByRole('button', { name: 'Ustawienia' }));
  expect(await screen.findByText('Odzyskiwanie hasła')).toBeTruthy();
  expect(screen).toHavePathname('/settings');
  // the choice is kept on the settings screen too
  expect(screen.getAllByRole('radio', { name: 'Motyw: Ciemny' }).at(-1)).toBeSelected();
});

it('menu: zmiana języka na angielski i hiszpański od razu tłumaczy aplikację', async () => {
  await fireEvent.press(screen.getByRole('button', { name: 'Otwórz menu' }));
  expect(await screen.findByRole('radio', { name: 'Język: Systemowy' })).toBeSelected();

  await fireEvent.press(screen.getByRole('radio', { name: 'Język: English' }));
  expect(await screen.findByRole('radio', { name: 'Language: English' })).toBeSelected();
  expect(screen.getByRole('radio', { name: 'Theme: Dark' })).toBeTruthy();
  expect(screen.getByRole('checkbox', { name: 'Check off: Kup mleko' })).toBeTruthy();

  await fireEvent.press(screen.getByRole('radio', { name: 'Language: Español' }));
  expect(await screen.findByRole('radio', { name: 'Idioma: Español' })).toBeSelected();
  await fireEvent.press(screen.getByRole('button', { name: 'Ajustes' }));
  expect(await screen.findByText('Cuentas vinculadas')).toBeTruthy();
});
