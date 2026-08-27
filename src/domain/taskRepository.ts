import type { CreateTaskInput, Task } from './task';

export interface TaskRepository {
  create(input: CreateTaskInput): Promise<Task>;
  saveReminder(taskId: string, reminderAt: string, notificationId: string): Promise<void>;
  listForDay(day: Date): Promise<Task[]>;
  setCompleted(task: Task, completed: boolean): Promise<void>;
  setPriority(taskId: string, priority: Task['priority']): Promise<void>;
}
