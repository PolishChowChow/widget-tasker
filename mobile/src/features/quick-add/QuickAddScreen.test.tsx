import { fireEvent, screen } from 'expo-router/testing-library';
import { tasksApi as mockApi } from '@/features/tasks/tasksApi';
import { renderApp } from '@/test/renderApp';
import { signInAs } from '@/test/signedIn';

jest.mock('@/features/tasks/tasksApi', () => {
  const actual = jest.requireActual('@/features/tasks/tasksApi');
  return { ...actual, tasksApi: actual.createMockTasksApi([]) };
});

beforeEach(async () => {
  await mockApi.clear('all');
});

it('widget "+" deep link (/add): validates, adds several, closes to the list', async () => {
  await signInAs();
  await renderApp('/add');
  const input = await screen.findByLabelText('Nazwa zadania');

  await fireEvent.press(screen.getByRole('button', { name: 'Dodaj kolejne' }));
  expect(screen.getByText('Nazwa musi mieć co najmniej 3 znaki.')).toBeTruthy();

  await fireEvent.changeText(input, 'Kup mleko');
  await fireEvent.press(screen.getByRole('button', { name: 'Dodaj kolejne' }));
  expect(await screen.findByText('✓ Kup mleko')).toBeTruthy();

  await fireEvent.changeText(screen.getByLabelText('Nazwa zadania'), 'Wynieś śmieci');
  await fireEvent.press(screen.getByRole('button', { name: 'Dodaj i zamknij' }));
  expect(await screen.findByRole('header', { name: /Twoje zadania/ })).toBeTruthy();
  expect(screen).toHavePathname('/');
  expect((await mockApi.list()).map((t) => t.name)).toEqual(['Kup mleko', 'Wynieś śmieci']);
});

it('signed out, the deep link leads to login', async () => {
  await renderApp('/add');
  expect(await screen.findByRole('header', { name: 'Zaloguj się' })).toBeTruthy();
});
