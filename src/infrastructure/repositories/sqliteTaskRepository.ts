import { addDays, endOfDay, startOfDay } from 'date-fns';
import { rrulestr } from 'rrule';
import type { SQLiteDatabase } from 'expo-sqlite';
import type { CreateTaskInput, Task } from '../../domain/task';
import type { TaskRepository } from '../../domain/taskRepository';

type TaskRow = {
  id: string; title: string; description: string | null; status: Task['status']; priority: Task['priority'];
  project_id: string | null; scheduled_start: string | null; scheduled_end: string | null;
  deadline: string | null; recurrence_rule: string | null; created_at: string; updated_at: string;
  completed_at: string | null;
};

const mapTask = (row: TaskRow): Task => ({
  id: row.id, title: row.title, description: row.description, status: row.status, priority: row.priority,
  projectId: row.project_id, scheduledStart: row.scheduled_start, scheduledEnd: row.scheduled_end,
  deadline: row.deadline, recurrenceRule: row.recurrence_rule, createdAt: row.created_at,
  updatedAt: row.updated_at, completedAt: row.completed_at,
});

const createId = (): string => {
  if (typeof globalThis.crypto?.randomUUID === 'function') return globalThis.crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
};

const nextOccurrence = (startIso: string, recurrenceRule: string): string => {
  const start = new Date(startIso);
  const dtStart = start.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  return (rrulestr(`DTSTART:${dtStart}\nRRULE:${recurrenceRule}`).after(start, false) ?? addDays(start, 1)).toISOString();
};

export class SQLiteTaskRepository implements TaskRepository {
  constructor(private readonly db: SQLiteDatabase) {}

  async create(input: CreateTaskInput): Promise<Task> {
    const now = new Date().toISOString();
    const task: Task = { ...input, id: createId(), status: 'pending', projectId: null,
      createdAt: now, updatedAt: now, completedAt: null };
    await this.db.runAsync(
      `INSERT INTO tasks (id,title,description,status,priority,project_id,scheduled_start,scheduled_end,
       deadline,recurrence_rule,created_at,updated_at,completed_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      task.id, task.title, task.description, task.status, task.priority, task.projectId,
      task.scheduledStart, task.scheduledEnd, task.deadline, task.recurrenceRule,
      task.createdAt, task.updatedAt, task.completedAt
    );
    return task;
  }

  async listForDay(day: Date): Promise<Task[]> {
    const rows = await this.db.getAllAsync<TaskRow>(
      `SELECT * FROM tasks WHERE scheduled_start IS NULL OR (scheduled_start >= ? AND scheduled_start <= ?)
       ORDER BY status = 'completed', priority DESC, scheduled_start ASC`,
      startOfDay(day).toISOString(), endOfDay(day).toISOString()
    );
    return rows.map(mapTask);
  }

  async saveReminder(taskId: string, reminderAt: string, notificationId: string): Promise<void> {
    await this.db.runAsync(
      `INSERT INTO reminders (id, task_id, remind_at, notification_id, created_at)
       VALUES (?, ?, ?, ?, ?)`,
      createId(), taskId, reminderAt, notificationId, new Date().toISOString()
    );
  }

  async setCompleted(task: Task, completed: boolean): Promise<void> {
    const now = new Date().toISOString();
    if (completed && task.recurrenceRule && task.scheduledStart) {
      const nextStart = nextOccurrence(task.scheduledStart, task.recurrenceRule);
      const duration = task.scheduledEnd ? new Date(task.scheduledEnd).getTime() - new Date(task.scheduledStart).getTime() : null;
      const nextEnd = duration === null ? null : new Date(new Date(nextStart).getTime() + duration).toISOString();
      await this.db.withTransactionAsync(async () => {
        await this.db.runAsync(
          `INSERT INTO completion_history (id, task_id, occurrence_start, completed_at)
           VALUES (?, ?, ?, ?)`,
          createId(), task.id, task.scheduledStart, now
        );
        await this.db.runAsync(
          `UPDATE tasks SET scheduled_start = ?, scheduled_end = ?, status = 'pending',
           completed_at = NULL, updated_at = ? WHERE id = ?`,
          nextStart, nextEnd, now, task.id
        );
      });
      return;
    }
    await this.db.runAsync(
      'UPDATE tasks SET status = ?, completed_at = ?, updated_at = ? WHERE id = ?',
      completed ? 'completed' : 'pending', completed ? now : null, now, task.id
    );
  }

  async setPriority(taskId: string, priority: Task['priority']): Promise<void> {
    await this.db.runAsync(
      'UPDATE tasks SET priority = ?, updated_at = ? WHERE id = ?',
      priority, new Date().toISOString(), taskId
    );
  }
}
