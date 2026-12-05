import { dictionaries, languageFromLocale, LANGUAGES, resolveLanguage } from './languages';
import { pl } from './pl';

describe('resolveLanguage', () => {
  it('an explicit choice wins over the device', () => {
    expect(resolveLanguage('es', 'pl-PL')).toBe('es');
  });

  it('system follows the device when the app has its language', () => {
    expect(resolveLanguage('system', 'pl-PL')).toBe('pl');
    expect(resolveLanguage('system', 'es_419')).toBe('es');
    expect(resolveLanguage(undefined, 'EN-gb')).toBe('en');
  });

  it('falls back to English for other languages or no locale', () => {
    expect(resolveLanguage('system', 'de-DE')).toBe('en');
    expect(resolveLanguage('system', undefined)).toBe('en');
    expect(languageFromLocale('')).toBeNull();
  });
});

// TypeScript checks that every language has every key; this checks the values are filled in.
describe('dictionaries', () => {
  type Leaf = [path: string, value: unknown];
  const leaves = (node: object, prefix = ''): Leaf[] =>
    Object.entries(node).flatMap(([key, value]): Leaf[] =>
      value && typeof value === 'object' ? leaves(value, `${prefix}${key}.`) : [[`${prefix}${key}`, value]],
    );
  const sample = (fn: (...args: unknown[]) => unknown) => fn(...Array.from({ length: fn.length }, (_, i) => (i === 0 ? 2 : 5)));

  it.each(LANGUAGES)('%s: every text is non-empty, every function returns text', (language) => {
    const entries = leaves(dictionaries[language]);
    expect(entries.map(([path]) => path)).toEqual(leaves(pl).map(([path]) => path));
    for (const [path, value] of entries) {
      const text = typeof value === 'function' ? sample(value as (...args: unknown[]) => unknown) : value;
      expect([path, typeof text === 'string' && text.trim().length > 0]).toEqual([path, true]);
    }
  });

  it('Polish plurals', () => {
    expect(pl.tasks.confirmClearAllMessage(1)).toContain('1 zadanie.');
    expect(pl.tasks.confirmClearAllMessage(3)).toContain('3 zadania.');
    expect(pl.tasks.confirmClearAllMessage(5)).toContain('5 zadań.');
    expect(pl.tasks.confirmClearAllMessage(12)).toContain('12 zadań.');
    expect(pl.tasks.confirmClearAllMessage(22)).toContain('22 zadania.');
  });
});
