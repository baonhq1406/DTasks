export type TaskStatus = 'pending' | 'completed' | 'cancelled';
export type TaskPriority = 1 | 2 | 3 | 4;

export type Task = {
  id: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  projectId: string | null;
  scheduledStart: string | null;
  scheduledEnd: string | null;
  deadline: string | null;
  recurrenceRule: string | null;
  createdAt: string;
  updatedAt: string;
  completedAt: string | null;
};

export type CreateTaskInput = Pick<Task, 'title' | 'description' | 'priority' | 'scheduledStart' | 'scheduledEnd' | 'deadline' | 'recurrenceRule'>;
