import { TaskUseCases } from '../../application/taskUseCases';
import type { CreateTaskInput, Task } from '../task';
import type { TaskRepository } from '../taskRepository';
import type { ReminderScheduler } from '../reminderScheduler';

class FakeTasks implements TaskRepository {
  created?: CreateTaskInput;
  savedReminder?: { taskId: string; reminderAt: string; notificationId: string };
  async create(input: CreateTaskInput): Promise<Task> {
    this.created = input;
    return { ...input, id: '1', status: 'pending', projectId: null, recurrenceRule: null,
      createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z', completedAt: null };
  }
  async listForDay(): Promise<Task[]> { return []; }
  async saveReminder(taskId: string, reminderAt: string, notificationId: string): Promise<void> {
    this.savedReminder = { taskId, reminderAt, notificationId };
  }
  async setCompleted(): Promise<void> {}
  async setPriority(): Promise<void> {}
}

class FakeReminders implements ReminderScheduler {
  async schedule(): Promise<string> { return 'notification-1'; }
}

class FailingReminders implements ReminderScheduler {
  async schedule(): Promise<string> { throw new Error('unavailable'); }
}

test('trims a task title before persistence', async () => {
  const repository = new FakeTasks();
  await new TaskUseCases(repository).create({ title: '  Đọc sách  ', description: null, priority: 2,
    scheduledStart: null, scheduledEnd: null, deadline: null, recurrenceRule: null });
  expect(repository.created?.title).toBe('Đọc sách');
});

test('schedules and persists an optional reminder', async () => {
  const repository = new FakeTasks();
  const reminderAt = '2026-08-28T02:00:00.000Z';
  await new TaskUseCases(repository, new FakeReminders()).create({
    title: 'Họp nhóm', description: null, priority: 2, scheduledStart: null,
    scheduledEnd: null, deadline: null, recurrenceRule: null,
  }, reminderAt);
  expect(repository.savedReminder).toEqual({ taskId: '1', reminderAt, notificationId: 'notification-1' });
});

test('still creates a task when the device cannot schedule its notification', async () => {
  const repository = new FakeTasks();
  const reminderAt = '2026-08-28T02:00:00.000Z';
  const task = await new TaskUseCases(repository, new FailingReminders()).create({
    title: 'Họp nhóm', description: null, priority: 2, scheduledStart: null,
    scheduledEnd: null, deadline: null, recurrenceRule: null,
  }, reminderAt);

  expect(task.title).toBe('Họp nhóm');
  expect(repository.savedReminder).toEqual({ taskId: '1', reminderAt, notificationId: 'pending' });
});
