import { useMemo } from 'react';
import { useSQLiteContext } from 'expo-sqlite';
import { TaskUseCases } from '../application/taskUseCases';
import { SQLiteTaskRepository } from '../infrastructure/repositories/sqliteTaskRepository';
import { ExpoReminderScheduler } from '../infrastructure/notifications/expoReminderScheduler';

export function useTaskUseCases(): TaskUseCases {
  const db = useSQLiteContext();
  return useMemo(() => new TaskUseCases(new SQLiteTaskRepository(db), new ExpoReminderScheduler()), [db]);
}
