export interface ReminderScheduler {
  schedule(taskId: string, title: string, reminderAt: string): Promise<string>;
}
