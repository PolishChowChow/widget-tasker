import { isAxiosError } from 'axios';
import type { Dictionary } from '@/i18n/pl';

type ErrorTexts = Dictionary['errors'];
type SimpleErrorCode = { [K in keyof ErrorTexts]: ErrorTexts[K] extends string ? K : never }[keyof ErrorTexts];

/** An error the app raises itself: the code picks the message in the user's language. */
export class AppError extends Error {
  constructor(
    readonly code: SimpleErrorCode | 'providerNotConfigured',
    readonly params: string[] = [],
  ) {
    super(code);
    this.name = 'AppError';
  }
}

/** No answer from the server at all: offline, VPN (Tailscale) down, server unreachable. */
export function isNetworkError(error: unknown): boolean {
  return isAxiosError(error) && !error.response && error.code !== 'ERR_CANCELED';
}

/** A message fit for the user, from an API (Nest) error, an AppError or anything else. */
export function getErrorMessage(error: unknown, texts: ErrorTexts, fallback = texts.generic): string {
  if (error instanceof AppError) {
    const text = texts[error.code];
    return typeof text === 'function' ? text(error.params[0] ?? '', error.params[1] ?? '') : text;
  }
  if (isAxiosError(error)) {
    if (isNetworkError(error)) return texts.network;
    // Validation messages come from the server as they are (it has its own language).
    const message = (error.response?.data as { message?: unknown } | undefined)?.message;
    if (Array.isArray(message)) return message.map(stripPath).join('\n');
    if (typeof message === 'string') return message;
  }
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

// Nest/Zod messages look like "name: Nazwa zadania musi mieć...".
const stripPath = (value: unknown) => String(value).replace(/^[\w.]+: /, '');
