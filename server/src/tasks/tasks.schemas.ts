import { z } from 'zod';

export const TASK_NAME_MIN = 3;
export const TASK_NAME_MAX = 60;

const taskName = z
  .string()
  .trim()
  .min(
    TASK_NAME_MIN,
    `Nazwa zadania musi mieć co najmniej ${TASK_NAME_MIN} znaki`,
  )
  .max(
    TASK_NAME_MAX,
    `Nazwa zadania może mieć najwyżej ${TASK_NAME_MAX} znaków`,
  );

export const taskIdSchema = z.guid();

export const createTaskSchema = z.strictObject({
  name: taskName,
});
export type CreateTask = z.infer<typeof createTaskSchema>;

export const updateTaskSchema = z
  .strictObject({ name: taskName, checked: z.boolean() })
  .partial()
  .refine((value) => Object.keys(value).length > 0, 'Nic do zmiany');
export type UpdateTask = z.infer<typeof updateTaskSchema>;

export const reorderTasksSchema = z.strictObject({
  ids: z
    .array(taskIdSchema)
    .min(1)
    .max(1000)
    .refine(
      (ids) => new Set(ids).size === ids.length,
      'Identyfikatory nie mogą się powtarzać',
    ),
});
export type ReorderTasks = z.infer<typeof reorderTasksSchema>;

export const clearTasksQuerySchema = z.object({
  /** true: remove only checked tasks; false: only unchecked; omitted: all. */
  checked: z.stringbool().optional(),
});
export type ClearTasksQuery = z.infer<typeof clearTasksQuerySchema>;
