import type { CreateTaskInput, Task } from '../domain/task';
import type { TaskRepository } from '../domain/taskRepository';
import type { ReminderScheduler } from '../domain/reminderScheduler';

export class TaskUseCases {
  constructor(private readonly tasks: TaskRepository, private readonly reminders?: ReminderScheduler) {}

  async create(input: CreateTaskInput, reminderAt: string | null = null): Promise<Task> {
    const task = await this.tasks.create({ ...input, title: input.title.trim() });
    if (reminderAt && this.reminders) {
      let notificationId = 'pending';
      try {
        notificationId = await this.reminders.schedule(task.id, task.title, reminderAt);
      } catch {
        // The task remains usable when the OS or Expo Go cannot schedule a
        // notification. Persisting it as pending allows a development build
        // to reconcile the notification later.
      }
      await this.tasks.saveReminder(task.id, reminderAt, notificationId);
    }
    return task;
  }

  listForDay(day: Date): Promise<Task[]> {
    return this.tasks.listForDay(day);
  }

  complete(task: Task): Promise<void> {
    return this.tasks.setCompleted(task, task.status !== 'completed');
  }

  toggleImportant(task: Task): Promise<void> {
    return this.tasks.setPriority(task.id, task.priority === 4 ? 2 : 4);
  }
}
