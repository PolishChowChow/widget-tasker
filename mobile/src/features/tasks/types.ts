export interface Task {
  id: string;
  name: string;
  checked: boolean;
  position: number;
  createdAt: string;
  updatedAt: string;
}

export type TaskChanges = Partial<Pick<Task, 'name' | 'checked'>>;

/** Which tasks "clear" removes. */
export type ClearScope = 'checked' | 'all';
