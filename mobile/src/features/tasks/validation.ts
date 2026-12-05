import type { Dictionary } from '@/i18n/pl';

// Same rules as the API (server/src/tasks/tasks.schemas.ts).
export const TASK_NAME_MIN = 3;
export const TASK_NAME_MAX = 60;

export type TaskNameProblem = 'tooShort' | 'tooLong';

/** What is wrong with the name, or null when it is valid. */
export function validateTaskName(raw: string): TaskNameProblem | null {
  const name = raw.trim();
  if (name.length < TASK_NAME_MIN) return 'tooShort';
  if (name.length > TASK_NAME_MAX) return 'tooLong';
  return null;
}

/** The problem as a message in the user's language. */
export function taskNameMessage(problem: TaskNameProblem, t: Dictionary): string {
  return problem === 'tooShort' ? t.validation.nameTooShort(TASK_NAME_MIN) : t.validation.nameTooLong(TASK_NAME_MAX);
}
