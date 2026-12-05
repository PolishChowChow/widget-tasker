import {
  createTaskSchema,
  reorderTasksSchema,
  updateTaskSchema,
} from './tasks.schemas.js';

describe('tasks schemas', () => {
  describe('name (3–60 characters)', () => {
    it.each([
      ['abc', true],
      ['a'.repeat(60), true],
      ['ab', false],
      ['a'.repeat(61), false],
      ['   ab   ', false], // trimmed before the length check
      ['', false],
    ])('%j → valid: %s', (name, valid) => {
      expect(createTaskSchema.safeParse({ name }).success).toBe(valid);
    });

    it('trims the name', () => {
      expect(createTaskSchema.parse({ name: '  Kup mleko  ' }).name).toBe(
        'Kup mleko',
      );
    });

    it('rejects null and non-strings', () => {
      expect(createTaskSchema.safeParse({ name: null }).success).toBe(false);
      expect(createTaskSchema.safeParse({ name: 123 }).success).toBe(false);
    });
  });

  it('update accepts a partial body but not an empty one or unknown keys', () => {
    expect(updateTaskSchema.safeParse({ checked: true }).success).toBe(true);
    expect(updateTaskSchema.safeParse({}).success).toBe(false);
    expect(updateTaskSchema.safeParse({ checked: null }).success).toBe(false);
    expect(updateTaskSchema.safeParse({ position: 3 }).success).toBe(false);
  });

  it('reorder rejects duplicate ids', () => {
    const id = '5f0c2a8e-8a4f-4c2b-9a7e-1f2d3c4b5a69';
    expect(reorderTasksSchema.safeParse({ ids: [id] }).success).toBe(true);
    expect(reorderTasksSchema.safeParse({ ids: [id, id] }).success).toBe(false);
  });
});
