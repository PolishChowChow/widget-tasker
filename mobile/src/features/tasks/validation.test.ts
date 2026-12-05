import { en } from '@/i18n/en';
import { es } from '@/i18n/es';
import { pl } from '@/i18n/pl';
import { taskNameMessage, validateTaskName } from './validation';

describe('validateTaskName', () => {
  it.each([
    ['abc', null],
    ['a'.repeat(60), null],
    ['  abc  ', null],
    ['ab', 'tooShort'],
    ['   ab   ', 'tooShort'],
    ['a'.repeat(61), 'tooLong'],
  ])('%j → %s', (name, expected) => {
    expect(validateTaskName(name)).toBe(expected);
  });
});

describe('taskNameMessage', () => {
  it('uses the right plural in each language', () => {
    expect(taskNameMessage('tooShort', pl)).toBe('Nazwa musi mieć co najmniej 3 znaki.');
    expect(taskNameMessage('tooLong', pl)).toBe('Nazwa może mieć najwyżej 60 znaków.');
    expect(taskNameMessage('tooShort', en)).toBe('The name needs at least 3 characters.');
    expect(taskNameMessage('tooLong', es)).toBe('El nombre puede tener como máximo 60 caracteres.');
  });
});
