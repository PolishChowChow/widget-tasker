import type { Task } from './task.entity.js';

export interface TaskResponse {
  id: string;
  name: string;
  checked: boolean;
  position: number;
  createdAt: string;
  updatedAt: string;
}

export function toTaskResponse(task: Task): TaskResponse {
  return {
    id: task.id,
    name: task.name,
    checked: task.checked,
    position: task.position,
    createdAt: task.createdAt.toISOString(),
    updatedAt: task.updatedAt.toISOString(),
  };
}
