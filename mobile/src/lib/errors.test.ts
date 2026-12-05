import { AxiosError, AxiosHeaders } from 'axios';
import { en } from '@/i18n/en';
import { pl } from '@/i18n/pl';
import { AppError, getErrorMessage, isNetworkError } from './errors';

const httpError = (data: unknown, status = 400) =>
  new AxiosError('Request failed', 'ERR_BAD_REQUEST', undefined, undefined, {
    status,
    statusText: '',
    data,
    headers: {},
    config: { headers: new AxiosHeaders() },
  });

describe('getErrorMessage', () => {
  it('joins Nest validation messages and strips the field path', () => {
    const error = httpError({ message: ['name: Nazwa zadania musi mieć co najmniej 3 znaki', 'ids.0: Invalid'] });
    expect(getErrorMessage(error, pl.errors)).toBe('Nazwa zadania musi mieć co najmniej 3 znaki\nInvalid');
  });

  it('uses a string message (404 etc.)', () => {
    expect(getErrorMessage(httpError({ message: 'Nie znaleziono zadania' }, 404), pl.errors)).toBe('Nie znaleziono zadania');
  });

  it('no response means no connection, with the Tailscale hint in the user language', () => {
    const offline = new AxiosError('Network Error', 'ERR_NETWORK');
    expect(getErrorMessage(offline, pl.errors)).toBe(pl.errors.network);
    expect(getErrorMessage(offline, en.errors)).toContain('Tailscale');
  });

  it('app errors are translated by code', () => {
    expect(getErrorMessage(new AppError('lastProvider'), en.errors)).toBe(en.errors.lastProvider);
    expect(getErrorMessage(new AppError('providerNotConfigured', ['GitHub', 'EXPO_PUBLIC_GITHUB_CLIENT_ID']), pl.errors)).toBe(
      'Logowanie przez GitHub nie jest skonfigurowane (brak EXPO_PUBLIC_GITHUB_CLIENT_ID).',
    );
  });

  it('plain errors and unknown values', () => {
    expect(getErrorMessage(new Error('Boom'), pl.errors)).toBe('Boom');
    expect(getErrorMessage('???', pl.errors)).toBe('Coś poszło nie tak. Spróbuj ponownie.');
    expect(getErrorMessage(null, pl.errors, 'Własny komunikat')).toBe('Własny komunikat');
    expect(getErrorMessage(httpError({}, 500), pl.errors)).toBe('Request failed');
  });
});

describe('isNetworkError', () => {
  it('only when the server did not answer at all', () => {
    expect(isNetworkError(new AxiosError('Network Error', 'ERR_NETWORK'))).toBe(true);
    expect(isNetworkError(new AxiosError('timeout', 'ECONNABORTED'))).toBe(true);
    expect(isNetworkError(httpError({}, 500))).toBe(false);
    expect(isNetworkError(new AxiosError('canceled', 'ERR_CANCELED'))).toBe(false);
    expect(isNetworkError(new Error('Network Error'))).toBe(false);
  });
});
