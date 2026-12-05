/**
 * The device's locale (e.g. "pl-PL"), read through Intl so no native module is needed:
 * Hermes takes it from Android, browsers from navigator.language. Its own module so tests
 * can pin it.
 */
export function deviceLocale(): string | undefined {
  try {
    return Intl.DateTimeFormat().resolvedOptions().locale;
  } catch {
    return undefined;
  }
}
